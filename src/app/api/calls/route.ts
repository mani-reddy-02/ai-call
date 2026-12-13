import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, newId } from "@/lib/db";
import type { AgentRow } from "@/lib/callEngine";

export async function GET() {
  const db = getDb();
  const calls = db
    .prepare(
      `SELECT calls.*, agents.name as agent_name, agents.speaker as agent_speaker, agents.voice_tier as voice_tier
       FROM calls
       LEFT JOIN agents ON agents.id = calls.agent_id
       WHERE calls.workspace_id = 'ws_default'
       ORDER BY calls.started_at DESC
       LIMIT 40`,
    )
    .all();
  return NextResponse.json({ calls });
}

const StartSchema = z.object({
  agentId: z.string(),
  callerName: z.string().default("Aman Verma"),
  callerPhone: z.string().default("+91 98••• ••210"),
  direction: z.enum(["outbound", "inbound", "web_test"]).default("web_test"),
});

export async function POST(req: Request) {
  try {
    const body = StartSchema.parse(await req.json());
    const db = getDb();
    const agent = db.prepare("SELECT * FROM agents WHERE id = ?").get(body.agentId) as AgentRow | undefined;
    if (!agent) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

    const callId = newId("call");
    const now = new Date().toISOString();
    const initialTranscript = [{ role: "ai", text: agent.greeting, at: now }];

    db.prepare(
      `INSERT INTO calls (
        id, workspace_id, agent_id, campaign_id, contact_id, direction,
        caller_name, caller_phone, language_code, status, duration_sec, credits_used,
        outcome, summary, extracted_fields_json, actions_taken_json, transcript_json, started_at, ended_at
      ) VALUES (?, 'ws_default', ?, NULL, NULL, ?, ?, ?, ?, 'connected', 0, 0, 'in_progress', '', '{}', '[]', ?, ?, NULL)`,
    ).run(
      callId,
      agent.id,
      body.direction,
      body.callerName,
      body.callerPhone,
      agent.language_code,
      JSON.stringify(initialTranscript),
      now,
    );

    const call = db.prepare("SELECT * FROM calls WHERE id = ?").get(callId);
    return NextResponse.json({ call, agent }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not start call" }, { status: 400 });
  }
}
