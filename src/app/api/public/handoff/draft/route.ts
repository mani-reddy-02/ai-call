import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalAuth } from "@/lib/authServer";
import { ensureWorkspaceForUser, getDb, newId, slugify } from "@/lib/db";
import {
  LANGUAGE_META,
  extractJsonObject,
  getSarvamKeyStatus,
  sarvamChat,
} from "@/lib/sarvam";

const Schema = z.object({
  description: z.string().min(4),
  channel: z.enum(["instant", "campaigns", "inbound"]).default("instant"),
  language: z.string().default("hi-IN"),
  answers: z.array(z.object({ fact: z.string(), answer: z.string() })).default([]),
});

export async function POST(req: Request) {
  try {
    const body = Schema.parse(await req.json());
    const user = await getOptionalAuth(req);
    const langMeta = LANGUAGE_META[body.language] ?? LANGUAGE_META["hi-IN"];
    const outcome =
      body.answers.find((a) => a.fact === "primary_outcome")?.answer ?? "Sync outcome to CRM & WhatsApp";
    const retry = body.answers.find((a) => a.fact === "retry_policy")?.answer ?? "Auto-retry later the same day";

    let agentName = "Meera";
    let greeting = `${langMeta.greeting}! Main ${agentName} bol rahi hoon — regarding your recent enquiry. Kya hum 2 minute baat kar sakte hain?`;
    let systemPrompt = `You are ${agentName}, an AI telecalling employee speaking ${langMeta.label} (${body.language}). Job: ${body.description.trim()}. Primary outcome: ${outcome}.`;
    let objectives = [
      body.description.trim(),
      `Primary action: ${outcome}`,
      `Follow-up rule: ${retry}`,
    ];
    let sampleReply =
      "Confirmed — I have scheduled the slot and shared the details on WhatsApp. Anything else I can help with?";
    let mode: "sarvam-llm" | "local-fallback" = "local-fallback";

    const sarvamStatus = await getSarvamKeyStatus(user?.uid);
    if (sarvamStatus.configured) {
      try {
        const res = await sarvamChat({
          messages: [
            {
              role: "system",
              content: `You compile an Indian AI telecalling agent configuration. Return STRICT JSON:
{
  "agentName": "short Indian first name",
  "greeting": "natural 1-sentence opening line in ${langMeta.label}",
  "systemPrompt": "concise persona and call instructions",
  "objectives": ["obj1", "obj2", "obj3"],
  "sampleReply": "natural closing confirmation line in ${langMeta.label}"
}`,
            },
            {
              role: "user",
              content: `Brief: ${body.description}\nLanguage: ${langMeta.label} (${body.language})\nChannel: ${body.channel}\nOutcome: ${outcome}\nRetry: ${retry}`,
            },
          ],
          temperature: 0.4,
          maxTokens: 500,
          workspaceId: user?.uid,
        });
        const parsed = extractJsonObject<{
          agentName?: string;
          greeting?: string;
          systemPrompt?: string;
          objectives?: string[];
          sampleReply?: string;
        }>(res.content);
        if (parsed?.greeting) {
          agentName = parsed.agentName || agentName;
          greeting = parsed.greeting;
          systemPrompt = parsed.systemPrompt || systemPrompt;
          if (Array.isArray(parsed.objectives) && parsed.objectives.length > 0) objectives = parsed.objectives;
          sampleReply = parsed.sampleReply || sampleReply;
          mode = "sarvam-llm";
        }
      } catch (err) {
        console.error("[sarvam] draft fallback:", err);
      }
    }

    const agentId = newId("ag");
    const slug = slugify(`${agentName}-${body.channel}`);
    const tools = ["send_whatsapp", "book_calendar", "update_crm", "call.ended webhook"];
    let saved = false;

    if (user) {
      await ensureWorkspaceForUser({ uid: user.uid, email: user.email, name: user.name });
      const db = getDb();
      const secret = `sec_${randomBytes(12).toString("hex")}`;
      const now = new Date().toISOString();

      await db.collection("agents").doc(agentId).set({
        id: agentId,
        workspace_id: user.uid,
        slug,
        name: agentName,
        language_code: body.language,
        speaker: langMeta.defaultSpeaker,
        voice_tier: "standard",
        channel: body.channel,
        system_prompt: systemPrompt,
        greeting,
        objectives_json: JSON.stringify(objectives),
        tools_json: JSON.stringify(["send_whatsapp", "book_calendar", "update_crm", "transfer_call"]),
        lead_secret: secret,
        webhook_url: "",
        retry_policy: retry,
        status: "active",
        created_at: now,
      });
      saved = true;
    }

    const token = `draft_${randomBytes(4).toString("hex")}`;

    return NextResponse.json({
      token,
      agentId: saved ? agentId : undefined,
      slug,
      saved,
      mode,
      draft: {
        agentId: saved ? agentId : undefined,
        slug,
        agentName,
        voiceId: langMeta.defaultSpeaker,
        language: langMeta.label,
        channel: body.channel,
        tier: "Standard",
        ratePerMin: "₹5 / min",
        greeting,
        objectives,
        tools,
        sampleReply,
      },
    });
  } catch {
    return NextResponse.json({ detail: "Invalid draft payload" }, { status: 400 });
  }
}
