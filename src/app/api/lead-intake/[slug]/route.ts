import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, newId } from "@/lib/db";
import { type AgentRow, finalizeCall } from "@/lib/callEngine";
import { runSarvamAgentTurn } from "@/lib/sarvam";

const LeadSchema = z.object({
  phone: z.string().min(5),
  name: z.string().min(1).default("New Lead"),
  interest: z.string().optional(),
  budget: z.string().optional(),
  city: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const db = getDb();
    const agentSnap = await db.collection("agents").where("slug", "==", slug).limit(1).get();
    if (agentSnap.empty) {
      return NextResponse.json({ error: "Unknown lead-intake slug" }, { status: 404 });
    }
    const agent = agentSnap.docs[0].data() as AgentRow;

    const providedSecret = req.headers.get("x-leadup-lead-secret") ?? "";
    if (providedSecret !== agent.lead_secret) {
      return NextResponse.json({ error: "Invalid X-LeadUp-Lead-Secret" }, { status: 401 });
    }

    const body = LeadSchema.parse(await req.json());
    const now = new Date().toISOString();
    const callId = newId("call");

    const metadata: Record<string, string> = {};
    if (body.interest) metadata.Interest = body.interest;
    if (body.budget) metadata.Budget = body.budget;
    if (body.city) metadata.City = body.city;

    const callerOpening = body.interest
      ? `Hello, I just submitted an enquiry for ${body.interest}.`
      : "Hello, I just submitted an enquiry on your website.";

    const turn = await runSarvamAgentTurn({
      agent: {
        name: agent.name,
        language_code: agent.language_code,
        system_prompt: agent.system_prompt,
        objectives: JSON.parse(agent.objectives_json || "[]") as string[],
        tools: JSON.parse(agent.tools_json || "[]") as string[],
      },
      callerName: body.name,
      history: [{ role: "ai", text: agent.greeting }],
      callerText: callerOpening,
      callerMetadata: metadata,
      workspaceId: agent.workspace_id,
    });

    const transcript = [
      { role: "ai", text: agent.greeting, at: now },
      { role: "caller", text: callerOpening, at: now },
      { role: "ai", text: turn.reply, at: now },
    ];
    const durationSec = 30;

    await db.collection("calls").doc(callId).set({
      id: callId,
      workspace_id: agent.workspace_id,
      agent_id: agent.id,
      campaign_id: null,
      contact_id: null,
      direction: "outbound",
      caller_name: body.name,
      caller_phone: body.phone,
      language_code: agent.language_code,
      status: "connected",
      duration_sec: durationSec,
      credits_used: 0,
      outcome: turn.outcome,
      summary: "",
      extracted_fields_json: JSON.stringify({ ...metadata, ...turn.extractedFields }),
      actions_taken_json: JSON.stringify(turn.toolCalls),
      transcript_json: JSON.stringify(transcript),
      started_at: now,
      ended_at: null,
    });

    await finalizeCall({ callId, outcome: turn.outcome, durationSec });

    return NextResponse.json(
      {
        status: "accepted",
        message: "Queued for instant call (<30s SLA)",
        call_id: callId,
        agent_slug: agent.slug,
        outcome: turn.outcome,
      },
      { status: 202 },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid lead intake payload" },
      { status: 400 },
    );
  }
}
