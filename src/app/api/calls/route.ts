import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/authServer";
import { getDb, newId } from "@/lib/db";
import type { AgentRow, CallRow } from "@/lib/callEngine";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const db = getDb();
  const [callsSnap, agentsSnap] = await Promise.all([
    db.collection("calls").where("workspace_id", "==", auth.user.uid).get(),
    db.collection("agents").where("workspace_id", "==", auth.user.uid).get(),
  ]);

  const agentMap = new Map<string, AgentRow>();
  for (const doc of agentsSnap.docs) {
    const a = doc.data() as AgentRow;
    agentMap.set(a.id, a);
  }

  const calls = callsSnap.docs
    .map((doc) => {
      const c = doc.data() as CallRow;
      const ag = agentMap.get(c.agent_id);
      return {
        ...c,
        agent_name: ag?.name,
        agent_speaker: ag?.speaker,
        voice_tier: ag?.voice_tier,
      };
    })
    .sort((a, b) => (b.started_at || "").localeCompare(a.started_at || ""))
    .slice(0, 40);

  return NextResponse.json({ calls });
}

const StartSchema = z.object({
  agentId: z.string(),
  callerName: z.string().min(1),
  callerPhone: z.string().min(3),
  direction: z.enum(["outbound", "inbound", "web_test"]).default("web_test"),
});

export async function POST(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const body = StartSchema.parse(await req.json());
    const db = getDb();
    const agentSnap = await db.collection("agents").doc(body.agentId).get();
    if (!agentSnap.exists || agentSnap.data()?.workspace_id !== auth.user.uid) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }
    const agent = agentSnap.data() as AgentRow;

    const callId = newId("call");
    const now = new Date().toISOString();
    const initialTranscript = [{ role: "ai", text: agent.greeting, at: now }];

    const call: CallRow = {
      id: callId,
      workspace_id: auth.user.uid,
      agent_id: agent.id,
      campaign_id: null,
      contact_id: null,
      direction: body.direction,
      caller_name: body.callerName.trim(),
      caller_phone: body.callerPhone.trim(),
      language_code: agent.language_code,
      status: "connected",
      duration_sec: 0,
      credits_used: 0,
      outcome: "in_progress",
      summary: "",
      extracted_fields_json: "{}",
      actions_taken_json: "[]",
      transcript_json: JSON.stringify(initialTranscript),
      started_at: now,
      ended_at: null,
    };

    await db.collection("calls").doc(callId).set(call);
    return NextResponse.json({ call, agent }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not start call" }, { status: 400 });
  }
}
