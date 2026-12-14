import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/authServer";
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
  workspace_id: string;
  campaign_id: string;
  name: string;
  phone: string;
  metadata_json: string;
  status: string;
  attempts: number;
  created_at: string;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const db = getDb();
    const campRef = db.collection("campaigns").doc(id);
    const campSnap = await campRef.get();
    if (!campSnap.exists || campSnap.data()?.workspace_id !== auth.user.uid) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }
    const campaign = campSnap.data() as CampaignRow;

    const agentSnap = await db.collection("agents").doc(campaign.agent_id).get();
    if (!agentSnap.exists || agentSnap.data()?.workspace_id !== auth.user.uid) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }
    const agent = agentSnap.data() as AgentRow;

    const contactsSnap = await db.collection("contacts").where("campaign_id", "==", campaign.id).get();
    const allContacts = contactsSnap.docs.map((d) => d.data() as ContactRow);
    const pending = allContacts
      .filter((c) => c.status === "queued" || c.status === "retry_scheduled")
      .sort((a, b) => (a.created_at || "").localeCompare(b.created_at || ""))
      .slice(0, campaign.concurrency);

    if (pending.length === 0) {
      await campRef.update({ status: "completed" });
      const finalCamp = (await campRef.get()).data();
      return NextResponse.json({ campaign: finalCamp, processed: 0 });
    }

    await campRef.update({ status: "running" });

    const objectives = JSON.parse(agent.objectives_json || "[]") as string[];
    const tools = JSON.parse(agent.tools_json || "[]") as string[];

    let interestedDelta = 0;
    let callbackDelta = 0;
    let notInterestedDelta = 0;
    let retryDelta = 0;

    for (let idx = 0; idx < pending.length; idx++) {
      const contact = pending[idx];
      const now = new Date().toISOString();
      const metadata = JSON.parse(contact.metadata_json || "{}") as Record<string, string>;
      const callerText = metadata.interest
        ? `Hello, I am ${contact.name}. Calling regarding ${metadata.interest}.`
        : `Hello, this is ${contact.name}.`;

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
        workspaceId: auth.user.uid,
      });

      const callId = newId("call");
      const transcript = [
        { role: "ai", text: agent.greeting, at: now },
        { role: "caller", text: callerText, at: now },
        { role: "ai", text: turn.reply, at: now },
      ];
      const durationSec = 30;

      await db.collection("calls").doc(callId).set({
        id: callId,
        workspace_id: auth.user.uid,
        agent_id: agent.id,
        campaign_id: campaign.id,
        contact_id: contact.id,
        direction: "outbound",
        caller_name: contact.name,
        caller_phone: contact.phone,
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

      const ctRef = db.collection("contacts").doc(contact.id);
      if (turn.outcome === "interested" || turn.outcome === "site_visit_booked") {
        interestedDelta++;
        await ctRef.update({ status: "completed", attempts: contact.attempts + 1 });
      } else if (turn.outcome === "callback") {
        callbackDelta++;
        if (contact.attempts < 1) {
          retryDelta++;
          await ctRef.update({
            status: "retry_scheduled",
            attempts: contact.attempts + 1,
            next_retry_at: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
          });
        } else {
          await ctRef.update({ status: "completed", attempts: contact.attempts + 1 });
        }
      } else {
        notInterestedDelta++;
        await ctRef.update({ status: "completed", attempts: contact.attempts + 1 });
      }
    }

    const updatedContactsSnap = await db.collection("contacts").where("campaign_id", "==", campaign.id).get();
    const remainingCount = updatedContactsSnap.docs.filter((d) => {
      const s = d.data().status as string;
      return s === "queued" || s === "retry_scheduled";
    }).length;

    await campRef.update({
      called_count: campaign.called_count + pending.length,
      interested_count: campaign.interested_count + interestedDelta,
      callback_count: campaign.callback_count + callbackDelta,
      not_interested_count: campaign.not_interested_count + notInterestedDelta,
      retry_count: campaign.retry_count + retryDelta,
      status: remainingCount === 0 ? "completed" : "running",
    });

    const updated = (await campRef.get()).data();
    return NextResponse.json({ campaign: updated, processed: pending.length });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Campaign batch failed" },
      { status: 500 },
    );
  }
}
