import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const PatchSchema = z.object({
  name: z.string().min(1).max(60).optional(),
  languageCode: z.string().optional(),
  speaker: z.string().optional(),
  voiceTier: z.enum(["standard", "premium"]).optional(),
  channel: z.enum(["instant", "campaigns", "inbound"]).optional(),
  systemPrompt: z.string().optional(),
  greeting: z.string().optional(),
  webhookUrl: z.string().optional(),
  status: z.enum(["active", "paused"]).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = PatchSchema.parse(await req.json());
    const db = getDb();
    const existing = db.prepare("SELECT * FROM agents WHERE id = ?").get(id);
    if (!existing) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

    db.prepare(
      `UPDATE agents
       SET name = COALESCE(?, name),
           language_code = COALESCE(?, language_code),
           speaker = COALESCE(?, speaker),
           voice_tier = COALESCE(?, voice_tier),
           channel = COALESCE(?, channel),
           system_prompt = COALESCE(?, system_prompt),
           greeting = COALESCE(?, greeting),
           webhook_url = COALESCE(?, webhook_url),
           status = COALESCE(?, status)
       WHERE id = ?`,
    ).run(
      body.name ?? null,
      body.languageCode ?? null,
      body.speaker ?? null,
      body.voiceTier ?? null,
      body.channel ?? null,
      body.systemPrompt ?? null,
      body.greeting ?? null,
      body.webhookUrl ?? null,
      body.status ?? null,
      id,
    );

    const updated = db.prepare("SELECT * FROM agents WHERE id = ?").get(id);
    return NextResponse.json({ agent: updated });
  } catch {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const info = db.prepare("DELETE FROM agents WHERE id = ?").run(id);
  if (info.changes === 0) return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
