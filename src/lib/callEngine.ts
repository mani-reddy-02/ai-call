import { getDb, newId } from "@/lib/db";
import { VOICE_TIER_RATES_PAISE } from "@/lib/sarvam";

export interface CallRow {
  id: string;
  workspace_id: string;
  agent_id: string;
  campaign_id: string | null;
  contact_id: string | null;
  direction: string;
  caller_name: string;
  caller_phone: string;
  language_code: string;
  status: string;
  duration_sec: number;
  credits_used: number;
  outcome: string;
  summary: string;
  extracted_fields_json: string;
  actions_taken_json: string;
  transcript_json: string;
  started_at: string;
  ended_at: string | null;
}

export interface AgentRow {
  id: string;
  workspace_id: string;
  slug: string;
  name: string;
  language_code: string;
  speaker: string;
  voice_tier: string;
  channel: string;
  system_prompt: string;
  greeting: string;
  objectives_json: string;
  tools_json: string;
  lead_secret: string;
  webhook_url: string;
  retry_policy: string;
  status: string;
  created_at: string;
}

export async function finalizeCall(params: {
  callId: string;
  outcome: string;
  durationSec: number;
  summary?: string;
}): Promise<CallRow | null> {
  const db = getDb();
  const call = db.prepare("SELECT * FROM calls WHERE id = ?").get(params.callId) as CallRow | undefined;
  if (!call) return null;

  const agent = db.prepare("SELECT * FROM agents WHERE id = ?").get(call.agent_id) as AgentRow | undefined;
  const tier = agent?.voice_tier === "premium" ? "premium" : "standard";
  const ratePaisePerMin = VOICE_TIER_RATES_PAISE[tier];
  const billedSec = Math.max(15, params.durationSec);
  const chargePaise = call.ended_at ? 0 : Math.round((billedSec / 60) * ratePaisePerMin);
  const chargeInr = Number((chargePaise / 100).toFixed(2));
  const now = new Date().toISOString();

  const transcript = JSON.parse(call.transcript_json) as Array<{ role: string; text: string }>;
  const extracted = JSON.parse(call.extracted_fields_json) as Record<string, string>;
  const actions = JSON.parse(call.actions_taken_json) as Array<{ name: string; detail: string }>;

  const autoSummary =
    params.summary ||
    `${call.caller_name} (${call.caller_phone}) · ${params.outcome.replace(/_/g, " ")}. ` +
      (Object.keys(extracted).length
        ? `Captured: ${Object.entries(extracted)
            .map(([k, v]) => `${k}=${v}`)
            .join(", ")}.`
        : `${transcript.length} conversational turns.`);

  db.prepare(
    `UPDATE calls
     SET status = 'completed',
         outcome = ?,
         duration_sec = ?,
         credits_used = credits_used + ?,
         summary = ?,
         ended_at = COALESCE(ended_at, ?)
     WHERE id = ?`,
  ).run(params.outcome, billedSec, chargeInr, autoSummary, now, call.id);

  if (chargePaise > 0) {
    db.prepare("UPDATE workspaces SET credit_balance_paise = MAX(0, credit_balance_paise - ?) WHERE id = ?").run(
      chargePaise,
      call.workspace_id,
    );
    db.prepare(
      `INSERT INTO wallet_transactions (id, workspace_id, type, amount_inr, description, call_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      newId("tx"),
      call.workspace_id,
      "call_charge",
      -chargeInr,
      `${agent?.name ?? "AI"} call with ${call.caller_name} (${billedSec}s @ ₹${(ratePaisePerMin / 100).toFixed(1)}/min)`,
      call.id,
      now,
    );
  }

  const updated = db.prepare("SELECT * FROM calls WHERE id = ?").get(call.id) as unknown as CallRow;

  // Dispatch call.ended webhook if configured (or log internal webhook event)
  const payload = {
    event: "call.ended",
    call_id: updated.id,
    agent_id: updated.agent_id,
    agent_slug: agent?.slug ?? null,
    caller_name: updated.caller_name,
    caller_phone: updated.caller_phone,
    outcome: updated.outcome,
    duration_sec: updated.duration_sec,
    credits_used: updated.credits_used,
    summary: updated.summary,
    extracted_fields: extracted,
    actions_taken: actions,
    ended_at: updated.ended_at,
  };

  if (agent?.webhook_url && /^https?:\/\//i.test(agent.webhook_url)) {
    let statusCode: number | null = null;
    let respText = "";
    try {
      const resp = await fetch(agent.webhook_url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-LeadUp-Event": "call.ended" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
      statusCode = resp.status;
      respText = (await resp.text()).slice(0, 300);
    } catch (e) {
      respText = e instanceof Error ? e.message : "Webhook delivery failed";
    }
    db.prepare(
      `INSERT INTO webhook_deliveries (id, workspace_id, call_id, event_type, target_url, payload_json, status_code, response_body, delivered_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      newId("wh"),
      call.workspace_id,
      call.id,
      "call.ended",
      agent.webhook_url,
      JSON.stringify(payload),
      statusCode,
      respText,
      now,
    );
  } else {
    db.prepare(
      `INSERT INTO webhook_deliveries (id, workspace_id, call_id, event_type, target_url, payload_json, status_code, response_body, delivered_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      newId("wh"),
      call.workspace_id,
      call.id,
      "call.ended",
      "internal://event-log",
      JSON.stringify(payload),
      200,
      "Logged locally (configure webhook_url on agent for HTTP delivery)",
      now,
    );
  }

  return updated;
}
