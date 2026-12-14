import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/authServer";
import { getDb } from "@/lib/db";
import { type AgentRow, type CallRow, finalizeCall } from "@/lib/callEngine";
import {
  getSarvamKeyStatus,
  runSarvamAgentTurn,
  sarvamSpeechToText,
  sarvamTextToSpeech,
} from "@/lib/sarvam";

export async function POST(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    let callId = "";
    let callerText = "";
    let sttProvider: "sarvam-saaras" | "fallback" | "text" = "text";

    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      callId = String(form.get("callId") ?? "");
      const files = [
        ...form.getAll("files").filter((f): f is File => f instanceof File),
        ...form.getAll("file").filter((f): f is File => f instanceof File),
      ];
      if (files.length > 0) {
        const parts: string[] = [];
        for (let i = 0; i < files.length; i++) {
          const stt = await sarvamSpeechToText({
            file: files[i],
            filename: files[i].name || `caller-${i}.wav`,
            languageCode: "unknown",
            workspaceId: auth.user.uid,
          });
          sttProvider = stt.provider;
          if (stt.transcript.trim()) parts.push(stt.transcript.trim());
        }
        callerText = parts.join(" ").trim();
        if (!callerText) {
          return NextResponse.json(
            {
              error:
                sttProvider === "sarvam-saaras"
                  ? "Didn't catch any speech — check your mic and try speaking again."
                  : "Sarvam API key is not configured for voice transcription. Add SARVAM_API_KEY in .env.local or type your message.",
            },
            { status: 422 },
          );
        }
      }
    } else {
      const body = (await req.json()) as { callId?: string; text?: string };
      callId = body.callId ?? "";
      callerText = (body.text ?? "").trim();
    }

    if (!callId || !callerText) {
      return NextResponse.json({ error: "callId and caller input are required" }, { status: 400 });
    }

    const db = getDb();
    const callRef = db.collection("calls").doc(callId);
    const callSnap = await callRef.get();
    if (!callSnap.exists || callSnap.data()?.workspace_id !== auth.user.uid) {
      return NextResponse.json({ error: "Call not found" }, { status: 404 });
    }
    const call = callSnap.data() as CallRow;

    const agentSnap = await db.collection("agents").doc(call.agent_id).get();
    if (!agentSnap.exists || agentSnap.data()?.workspace_id !== auth.user.uid) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }
    const agent = agentSnap.data() as AgentRow;

    const history = JSON.parse(call.transcript_json || "[]") as Array<{
      role: "ai" | "caller";
      text: string;
      at?: string;
    }>;
    const existingFields = JSON.parse(call.extracted_fields_json || "{}") as Record<string, string>;
    const existingActions = JSON.parse(call.actions_taken_json || "[]") as Array<{
      name: string;
      detail: string;
      at?: string;
    }>;

    const turn = await runSarvamAgentTurn({
      agent: {
        name: agent.name,
        language_code: agent.language_code,
        system_prompt: agent.system_prompt,
        objectives: JSON.parse(agent.objectives_json || "[]") as string[],
        tools: JSON.parse(agent.tools_json || "[]") as string[],
        knowledge_base: agent.knowledge_base,
      },
      callerName: call.caller_name,
      history: history.map((h) => ({ role: h.role, text: h.text })),
      callerText,
      workspaceId: auth.user.uid,
    });

    const now = new Date().toISOString();
    const nextTranscript = [
      ...history,
      { role: "caller" as const, text: callerText, at: now },
      { role: "ai" as const, text: turn.reply, at: now },
    ];
    const nextFields = { ...existingFields, ...turn.extractedFields };
    const nextActions = [...existingActions, ...turn.toolCalls.map((t) => ({ ...t, at: now }))];

    const elapsedSec = Math.max(
      18,
      Math.round((Date.now() - new Date(call.started_at).getTime()) / 1000) || nextTranscript.length * 12,
    );

    await callRef.update({
      transcript_json: JSON.stringify(nextTranscript),
      extracted_fields_json: JSON.stringify(nextFields),
      actions_taken_json: JSON.stringify(nextActions),
      outcome: turn.outcome,
      duration_sec: elapsedSec,
    });

    let audioBase64: string | null = null;
    let ttsProvider: "sarvam-bulbul-v3" | "client-synth" = "client-synth";
    if ((await getSarvamKeyStatus(auth.user.uid)).configured) {
      try {
        const tts = await sarvamTextToSpeech({
          text: turn.reply,
          languageCode: agent.language_code,
          speaker: agent.speaker,
          workspaceId: auth.user.uid,
        });
        audioBase64 = tts.audioBase64;
        ttsProvider = tts.provider;
      } catch (err) {
        console.error("[sarvam] TTS fallback:", err);
      }
    }

    let finalCall: CallRow | null = null;
    if (turn.shouldEndCall) {
      finalCall = await finalizeCall({
        callId: call.id,
        outcome: turn.outcome,
        durationSec: elapsedSec,
      });
    }

    const updatedCall = finalCall ?? ((await callRef.get()).data() as CallRow);
    return NextResponse.json({
      callerText,
      reply: turn.reply,
      audioBase64,
      audioMimeType: audioBase64 ? "audio/wav" : null,
      providers: {
        stt: sttProvider,
        llm: turn.provider,
        tts: ttsProvider,
      },
      toolCalls: turn.toolCalls,
      extractedFields: nextFields,
      outcome: turn.outcome,
      ended: turn.shouldEndCall,
      call: updatedCall,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Voice turn failed" },
      { status: 500 },
    );
  }
}
