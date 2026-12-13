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
    const agent = db.prepare("SELECT * FROM agents WHERE slug = ?").get(slug) as AgentRow | undefined;
    if (!agent) return NextResponse.json({ error: "Unknown lead-intake slug" }, { status: 404 });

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

    const simulatedCallerLine = body.interest
      ? `Haan ji, maine ${body.interest} ke liye abhi form bhara tha. Saturday 11 baje visit rakh dijiye.`
      : "Haan ji, details WhatsApp par bhej dijiye aur callback schedule kar dein.";

    const turn = await runSarvamAgentTurn({
      agent: {
        name: agent.name,
        language_code: agent.language_code,
        system_prompt: agent.system_prompt,
        objectives: JSON.parse(agent.objectives_json) as string[],
        tools: JSON.parse(agent.tools_json) as string[],
      },
      callerName: body.name,
      history: [{ role: "ai", text: agent.greeting }],
      callerText: simulatedCallerLine,
      callerMetadata: metadata,
    });

    const transcript = [
      { role: "ai", text: agent.greeting, at: now },
      { role: "caller", text: simulatedCallerLine, at: now },
      { role: "ai", text: turn.reply, at: now },
    ];
    const durationSec = 38;

    db.prepare(
      `INSERT INTO calls (
        id, workspace_id, agent_id, campaign_id, contact_id, direction,
        caller_name, caller_phone, language_code, status, duration_sec, credits_used,
        outcome, summary, extracted_fields_json, actions_taken_json, transcript_json, started_at, ended_at
      ) VALUES (?, 'ws_default', ?, NULL, NULL, 'outbound', ?, ?, ?, 'connected', ?, 0, ?, '', ?, ?, ?, ?, NULL)`,
    ).run(
      callId,
      agent.id,
      body.name,
      body.phone,
      agent.language_code,
      durationSec,
      turn.outcome,
      JSON.stringify({ ...metadata, ...turn.extractedFields }),
      JSON.stringify(turn.toolCalls),
      JSON.stringify(transcript),
      now,
    );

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
