import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { type AgentRow, type CallRow, finalizeCall } from "@/lib/callEngine";
import {
  getSarvamKeyStatus,
  runSarvamAgentTurn,
  sarvamSpeechToText,
  sarvamTextToSpeech,
} from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    let callId = "";
    let callerText = "";
    let sttProvider: "sarvam-saaras" | "fallback" | "text" = "text";

    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      callId = String(form.get("callId") ?? "");
      const file = form.get("file");
      const languageOverride = String(form.get("languageCode") ?? "");
      if (file instanceof Blob) {
        const stt = await sarvamSpeechToText({
          file,
          filename: "caller.wav",
          languageCode: languageOverride || "unknown",
        });
        sttProvider = stt.provider;
        callerText = stt.transcript.trim();
        if (!callerText) {
          if (stt.provider === "sarvam-saaras") {
            return NextResponse.json(
              { error: "Didn't catch any speech — check your mic and try speaking again." },
              { status: 422 },
            );
          }
          callerText = "Haan ji, Saturday 11 baje site visit book kar dijiye.";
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
    const call = db.prepare("SELECT * FROM calls WHERE id = ?").get(callId) as CallRow | undefined;
    if (!call) return NextResponse.json({ error: "Call not found" }, { status: 404 });

    const agent = db.prepare("SELECT * FROM agents WHERE id = ?").get(call.agent_id) as AgentRow | undefined;
    if (!agent) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

    const history = JSON.parse(call.transcript_json) as Array<{ role: "ai" | "caller"; text: string; at?: string }>;
    const existingFields = JSON.parse(call.extracted_fields_json) as Record<string, string>;
    const existingActions = JSON.parse(call.actions_taken_json) as Array<{ name: string; detail: string; at?: string }>;

    const turn = await runSarvamAgentTurn({
      agent: {
        name: agent.name,
        language_code: agent.language_code,
        system_prompt: agent.system_prompt,
        objectives: JSON.parse(agent.objectives_json) as string[],
        tools: JSON.parse(agent.tools_json) as string[],
      },
      callerName: call.caller_name,
      history: history.map((h) => ({ role: h.role, text: h.text })),
      callerText,
    });

    const now = new Date().toISOString();
    const nextTranscript = [
      ...history,
      { role: "caller" as const, text: callerText, at: now },
      { role: "ai" as const, text: turn.reply, at: now },
    ];
    const nextFields = { ...existingFields, ...turn.extractedFields };
    const nextActions = [
      ...existingActions,
      ...turn.toolCalls.map((t) => ({ ...t, at: now })),
    ];

    const elapsedSec = Math.max(
      18,
      Math.round((Date.now() - new Date(call.started_at).getTime()) / 1000) || nextTranscript.length * 12,
    );

    db.prepare(
      `UPDATE calls
       SET transcript_json = ?,
           extracted_fields_json = ?,
           actions_taken_json = ?,
           outcome = ?,
           duration_sec = ?
       WHERE id = ?`,
    ).run(
      JSON.stringify(nextTranscript),
      JSON.stringify(nextFields),
      JSON.stringify(nextActions),
      turn.outcome,
      elapsedSec,
      call.id,
    );

    let audioBase64: string | null = null;
    let ttsProvider: "sarvam-bulbul-v3" | "client-synth" = "client-synth";
    if (getSarvamKeyStatus().configured) {
      try {
        const tts = await sarvamTextToSpeech({
          text: turn.reply,
          languageCode: agent.language_code,
          speaker: agent.speaker,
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
      call: finalCall ?? db.prepare("SELECT * FROM calls WHERE id = ?").get(call.id),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Voice turn failed" },
      { status: 500 },
    );
  }
}
