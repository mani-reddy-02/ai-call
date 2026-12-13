import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db";
import { type AgentRow, finalizeCall } from "@/lib/callEngine";
import { runSarvamAgentTurn } from "@/lib/sarvam";

interface CampaignRow {
  id: string;
  workspace_id: string;
  agent_id: string;
  name: string;
  status: string;
  concurrency: number;
  total_contacts: number;
  called_count: number;
  interested_count: number;
  callback_count: number;
  not_interested_count: number;
  retry_count: number;
}

interface ContactRow {
  id: string;
  name: string;
  phone: string;
  metadata_json: string;
  status: string;
  attempts: number;
}

const SIMULATED_CALLER_OPENERS = [
  "Haan ji boliye, Saturday 11 baje site visit book kar dijiye.",
  "Abhi meeting mein hoon, shaam 5 baje call kijiyega please.",
  "Interested hoon, budget 90 lakh ke aas-paas hai. WhatsApp pe details bhej dein?",
  "Abhi requirement nahi hai, thank you.",
];

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    const campaign = db.prepare("SELECT * FROM campaigns WHERE id = ?").get(id) as CampaignRow | undefined;
    if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

    const agent = db.prepare("SELECT * FROM agents WHERE id = ?").get(campaign.agent_id) as AgentRow | undefined;
    if (!agent) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

    const pending = db
      .prepare(
        `SELECT * FROM contacts
         WHERE campaign_id = ? AND status IN ('queued', 'retry_scheduled')
         ORDER BY created_at ASC
         LIMIT ?`,
      )
      .all(campaign.id, campaign.concurrency) as unknown as ContactRow[];

    if (pending.length === 0) {
      db.prepare("UPDATE campaigns SET status = 'completed' WHERE id = ?").run(campaign.id);
      return NextResponse.json({ campaign: db.prepare("SELECT * FROM campaigns WHERE id = ?").get(id), processed: 0 });
    }

    db.prepare("UPDATE campaigns SET status = 'running' WHERE id = ?").run(campaign.id);

    const objectives = JSON.parse(agent.objectives_json) as string[];
    const tools = JSON.parse(agent.tools_json) as string[];

    let interestedDelta = 0;
    let callbackDelta = 0;
    let notInterestedDelta = 0;
    let retryDelta = 0;

    for (let idx = 0; idx < pending.length; idx++) {
      const contact = pending[idx];
      const now = new Date().toISOString();
      const metadata = JSON.parse(contact.metadata_json) as Record<string, string>;
      const callerText = SIMULATED_CALLER_OPENERS[(contact.attempts + idx) % SIMULATED_CALLER_OPENERS.length];

      const turn = await runSarvamAgentTurn({
        agent: {
          name: agent.name,
          language_code: agent.language_code,
          system_prompt: agent.system_prompt,
          objectives,
          tools,
        },
        callerName: contact.name,
        history: [{ role: "ai", text: agent.greeting }],
        callerText,
        callerMetadata: metadata,
      });

      const callId = newId("call");
      const transcript = [
        { role: "ai", text: agent.greeting, at: now },
        { role: "caller", text: callerText, at: now },
        { role: "ai", text: turn.reply, at: now },
      ];
      const durationSec = 42 + ((idx * 17) % 35);

      db.prepare(
        `INSERT INTO calls (
          id, workspace_id, agent_id, campaign_id, contact_id, direction,
          caller_name, caller_phone, language_code, status, duration_sec, credits_used,
          outcome, summary, extracted_fields_json, actions_taken_json, transcript_json, started_at, ended_at
        ) VALUES (?, 'ws_default', ?, ?, ?, 'outbound', ?, ?, ?, 'connected', ?, 0, ?, '', ?, ?, ?, ?, NULL)`,
      ).run(
        callId,
        agent.id,
        campaign.id,
        contact.id,
        contact.name,
        contact.phone,
        agent.language_code,
        durationSec,
        turn.outcome,
        JSON.stringify({ ...metadata, ...turn.extractedFields }),
        JSON.stringify(turn.toolCalls),
        JSON.stringify(transcript),
        now,
      );

      await finalizeCall({ callId, outcome: turn.outcome, durationSec });

      if (turn.outcome === "interested" || turn.outcome === "site_visit_booked") {
        interestedDelta++;
        db.prepare("UPDATE contacts SET status = 'completed', attempts = attempts + 1 WHERE id = ?").run(contact.id);
      } else if (turn.outcome === "callback") {
        callbackDelta++;
        if (contact.attempts < 1) {
          retryDelta++;
          db.prepare(
            "UPDATE contacts SET status = 'retry_scheduled', attempts = attempts + 1, next_retry_at = ? WHERE id = ?",
          ).run(new Date(Date.now() + 4 * 3600 * 1000).toISOString(), contact.id);
        } else {
          db.prepare("UPDATE contacts SET status = 'completed', attempts = attempts + 1 WHERE id = ?").run(contact.id);
        }
      } else {
        notInterestedDelta++;
        db.prepare("UPDATE contacts SET status = 'completed', attempts = attempts + 1 WHERE id = ?").run(contact.id);
      }
    }

    const remaining = db
      .prepare("SELECT COUNT(*) as cnt FROM contacts WHERE campaign_id = ? AND status IN ('queued', 'retry_scheduled')")
      .get(campaign.id) as { cnt: number };

    db.prepare(
      `UPDATE campaigns
       SET called_count = called_count + ?,
           interested_count = interested_count + ?,
           callback_count = callback_count + ?,
           not_interested_count = not_interested_count + ?,
           retry_count = retry_count + ?,
           status = ?
       WHERE id = ?`,
    ).run(
      pending.length,
      interestedDelta,
      callbackDelta,
      notInterestedDelta,
      retryDelta,
      remaining.cnt === 0 ? "completed" : "running",
      campaign.id,
    );

    const updated = db.prepare("SELECT * FROM campaigns WHERE id = ?").get(id);
    return NextResponse.json({ campaign: updated, processed: pending.length });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Campaign batch failed" },
      { status: 500 },
    );
  }
}
