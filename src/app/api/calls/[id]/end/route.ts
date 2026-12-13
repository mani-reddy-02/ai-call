import { NextResponse } from "next/server";
import { z } from "zod";
import { finalizeCall } from "@/lib/callEngine";

const EndSchema = z.object({
  outcome: z.string().default("interested"),
  durationSec: z.number().min(1).default(45),
  summary: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = EndSchema.parse(await req.json());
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
