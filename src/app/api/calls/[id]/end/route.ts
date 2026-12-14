import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/authServer";
import { finalizeCall } from "@/lib/callEngine";
import { getDb } from "@/lib/db";

const EndSchema = z.object({
  outcome: z.string().default("interested"),
  durationSec: z.number().min(1).default(45),
  summary: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const body = EndSchema.parse(await req.json());
    const db = getDb();
    const callSnap = await db.collection("calls").doc(id).get();
    if (!callSnap.exists || callSnap.data()?.workspace_id !== auth.user.uid) {
      return NextResponse.json({ error: "Call not found" }, { status: 404 });
    }

    const updated = await finalizeCall({
      callId: id,
      outcome: body.outcome,
      durationSec: body.durationSec,
      summary: body.summary,
    });
    if (!updated) return NextResponse.json({ error: "Call not found" }, { status: 404 });
    return NextResponse.json({ call: updated });
  } catch {
    return NextResponse.json({ error: "Could not end call" }, { status: 400 });
  }
}
