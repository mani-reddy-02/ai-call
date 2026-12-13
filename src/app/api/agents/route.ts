import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, newId, slugify } from "@/lib/db";
import { LANGUAGE_META } from "@/lib/sarvam";

export async function GET() {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM agents WHERE workspace_id = 'ws_default' ORDER BY created_at DESC").all();
  return NextResponse.json({ agents: rows });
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
  try {
    const body = CreateSchema.parse(await req.json());
    const db = getDb();
    const id = newId("ag");
    const slug = slugify(body.name);
    const meta = LANGUAGE_META[body.languageCode] ?? LANGUAGE_META["hi-IN"];
    const speaker = body.speaker || meta.defaultSpeaker;
    const secret = `sec_${randomBytes(12).toString("hex")}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO agents (
        id, workspace_id, slug, name, language_code, speaker, voice_tier, channel,
        system_prompt, greeting, objectives_json, tools_json, lead_secret, webhook_url, retry_policy, status, created_at
      ) VALUES (?, 'ws_default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    ).run(
      id,
      slug,
      body.name,
      body.languageCode,
      speaker,
      body.voiceTier,
      body.channel,
      body.systemPrompt,
      body.greeting,
      JSON.stringify(body.objectives),
      JSON.stringify(body.tools),
      secret,
      body.webhookUrl,
      body.retryPolicy,
      now,
    );

    const agent = db.prepare("SELECT * FROM agents WHERE id = ?").get(id);
    return NextResponse.json({ agent }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid agent payload" }, { status: 400 });
  }
}
