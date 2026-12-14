import { FieldValue } from "firebase-admin/firestore";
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
  knowledge_base?: string[];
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
  const callRef = db.collection("calls").doc(params.callId);
  const callSnap = await callRef.get();
  if (!callSnap.exists) return null;
  const call = callSnap.data() as CallRow;

  const agentSnap = await db.collection("agents").doc(call.agent_id).get();
  const agent = agentSnap.exists ? (agentSnap.data() as AgentRow) : undefined;
  const tier = agent?.voice_tier === "premium" ? "premium" : "standard";
  const ratePaisePerMin = VOICE_TIER_RATES_PAISE[tier];
  const billedSec = Math.max(15, params.durationSec);
  const chargePaise = call.ended_at ? 0 : Math.round((billedSec / 60) * ratePaisePerMin);
  const chargeInr = Number((chargePaise / 100).toFixed(2));
  const now = new Date().toISOString();

  const transcript = JSON.parse(call.transcript_json || "[]") as Array<{ role: string; text: string }>;
  const extracted = JSON.parse(call.extracted_fields_json || "{}") as Record<string, string>;
  const actions = JSON.parse(call.actions_taken_json || "[]") as Array<{ name: string; detail: string }>;

  const autoSummary =
    params.summary ||
    `${call.caller_name} (${call.caller_phone}) · ${params.outcome.replace(/_/g, " ")}. ` +
      (Object.keys(extracted).length
        ? `Captured: ${Object.entries(extracted)
            .map(([k, v]) => `${k}=${v}`)
            .join(", ")}.`
        : `${transcript.length} conversational turns.`);

  const updatedFields: Partial<CallRow> = {
    status: "completed",
    outcome: params.outcome,
    duration_sec: billedSec,
    credits_used: Number((call.credits_used + chargeInr).toFixed(2)),
    summary: autoSummary,
    ended_at: call.ended_at || now,
  };
  await callRef.update(updatedFields);

  if (chargePaise > 0) {
    const wsRef = db.collection("workspaces").doc(call.workspace_id);
    await db.runTransaction(async (tx) => {
      const wsSnap = await tx.get(wsRef);
      const current = (wsSnap.data()?.credit_balance_paise as number | undefined) ?? 0;
      tx.update(wsRef, {
        credit_balance_paise: Math.max(0, current - chargePaise),
        updated_at: FieldValue.serverTimestamp(),
      });
    });

    const txId = newId("tx");
    await db.collection("wallet_transactions").doc(txId).set({
      id: txId,
      workspace_id: call.workspace_id,
      type: "call_charge",
      amount_inr: -chargeInr,
      description: `${agent?.name ?? "AI"} call with ${call.caller_name} (${billedSec}s @ ₹${(ratePaisePerMin / 100).toFixed(1)}/min)`,
      call_id: call.id,
      created_at: now,
    });
  }

  const updated: CallRow = { ...call, ...updatedFields };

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

  const whId = newId("wh");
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
    await db.collection("webhook_deliveries").doc(whId).set({
      id: whId,
      workspace_id: call.workspace_id,
      call_id: call.id,
      event_type: "call.ended",
      target_url: agent.webhook_url,
      payload_json: JSON.stringify(payload),
      status_code: statusCode,
      response_body: respText,
      delivered_at: now,
    });
  } else {
    await db.collection("webhook_deliveries").doc(whId).set({
      id: whId,
      workspace_id: call.workspace_id,
      call_id: call.id,
      event_type: "call.ended",
      target_url: "internal://event-log",
      payload_json: JSON.stringify(payload),
      status_code: 200,
      response_body: "Logged locally (configure webhook_url on agent for HTTP delivery)",
      delivered_at: now,
    });
  }

  return updated;
}
