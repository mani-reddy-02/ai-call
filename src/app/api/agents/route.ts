import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/authServer";
import { getDb, newId, slugify } from "@/lib/db";
import { LANGUAGE_META } from "@/lib/sarvam";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const db = getDb();
  const snap = await db.collection("agents").where("workspace_id", "==", auth.user.uid).get();
  const agents = snap.docs
    .map((d) => d.data() as { created_at: string; [k: string]: unknown })
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));

  return NextResponse.json({ agents });
}

const CreateSchema = z.object({
  name: z.string().min(1).max(60),
  languageCode: z.string().default("hi-IN"),
  speaker: z.string().optional(),
  voiceTier: z.enum(["standard", "premium"]).default("standard"),
  channel: z.enum(["instant", "campaigns", "inbound"]).default("instant"),
  systemPrompt: z.string().min(4),
  greeting: z.string().min(4),
  objectives: z.array(z.string()).default([]),
  tools: z.array(z.string()).default(["send_whatsapp", "book_calendar", "update_crm"]),
  webhookUrl: z.string().optional().default(""),
  retryPolicy: z.string().optional().default("Auto-retry twice later the same day"),
});

export async function POST(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const body = CreateSchema.parse(await req.json());
    const db = getDb();
    const id = newId("ag");
    const slug = slugify(body.name);
    const meta = LANGUAGE_META[body.languageCode] ?? LANGUAGE_META["hi-IN"];
    const speaker = body.speaker || meta.defaultSpeaker;
    const secret = `sec_${randomBytes(12).toString("hex")}`;
    const now = new Date().toISOString();

    const agent = {
      id,
      workspace_id: auth.user.uid,
      slug,
      name: body.name,
      language_code: body.languageCode,
      speaker,
      voice_tier: body.voiceTier,
      channel: body.channel,
      system_prompt: body.systemPrompt,
      greeting: body.greeting,
      objectives_json: JSON.stringify(body.objectives),
      tools_json: JSON.stringify(body.tools),
      lead_secret: secret,
      webhook_url: body.webhookUrl,
      retry_policy: body.retryPolicy,
      status: "active",
      created_at: now,
    };

    await db.collection("agents").doc(id).set(agent);
    return NextResponse.json({ agent }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid agent payload" }, { status: 400 });
  }
}
