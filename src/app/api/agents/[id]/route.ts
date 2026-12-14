import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/authServer";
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
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const body = PatchSchema.parse(await req.json());
    const db = getDb();
    const ref = db.collection("agents").doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.workspace_id !== auth.user.uid) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.languageCode !== undefined) updates.language_code = body.languageCode;
    if (body.speaker !== undefined) updates.speaker = body.speaker;
    if (body.voiceTier !== undefined) updates.voice_tier = body.voiceTier;
    if (body.channel !== undefined) updates.channel = body.channel;
    if (body.systemPrompt !== undefined) updates.system_prompt = body.systemPrompt;
    if (body.greeting !== undefined) updates.greeting = body.greeting;
    if (body.webhookUrl !== undefined) updates.webhook_url = body.webhookUrl;
    if (body.status !== undefined) updates.status = body.status;

    if (Object.keys(updates).length > 0) {
      await ref.update(updates);
    }

    const updated = (await ref.get()).data();
    return NextResponse.json({ agent: updated });
  } catch {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const db = getDb();
  const ref = db.collection("agents").doc(id);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.workspace_id !== auth.user.uid) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }
  await ref.delete();
  return NextResponse.json({ ok: true });
}
