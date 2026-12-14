import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/authServer";
import { getDb, newId } from "@/lib/db";
import type { AgentRow } from "@/lib/callEngine";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const db = getDb();
  const [campSnap, contactSnap, agentsSnap] = await Promise.all([
    db.collection("campaigns").where("workspace_id", "==", auth.user.uid).get(),
    db.collection("contacts").where("workspace_id", "==", auth.user.uid).get(),
    db.collection("agents").where("workspace_id", "==", auth.user.uid).get(),
  ]);

  const agentMap = new Map<string, AgentRow>();
  for (const d of agentsSnap.docs) {
    const a = d.data() as AgentRow;
    agentMap.set(a.id, a);
  }

  const campaigns = campSnap.docs
    .map((d) => {
      const c = d.data() as { agent_id: string; created_at: string; [k: string]: unknown };
      const ag = agentMap.get(c.agent_id);
      return {
        ...c,
        agent_name: ag?.name,
        language_code: ag?.language_code,
      };
    })
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));

  const contacts = contactSnap.docs
    .map((d) => d.data() as { created_at: string; [k: string]: unknown })
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
    .slice(0, 100);

  return NextResponse.json({ campaigns, contacts });
}

const CreateSchema = z.object({
  name: z.string().min(2).max(100),
  agentId: z.string(),
  concurrency: z.number().min(1).max(20).default(4),
  callingHours: z.string().default("10:00–19:00"),
  contacts: z
    .array(
      z.object({
        name: z.string().min(1),
        phone: z.string().min(5),
        interest: z.string().optional(),
      }),
    )
    .min(1),
});

export async function POST(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const body = CreateSchema.parse(await req.json());
    const db = getDb();
    const agentSnap = await db.collection("agents").doc(body.agentId).get();
    if (!agentSnap.exists || agentSnap.data()?.workspace_id !== auth.user.uid) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    const id = newId("camp");
    const now = new Date().toISOString();

    const campaign = {
      id,
      workspace_id: auth.user.uid,
      agent_id: body.agentId,
      name: body.name,
      status: "draft",
      concurrency: body.concurrency,
      calling_hours: body.callingHours,
      total_contacts: body.contacts.length,
      called_count: 0,
      interested_count: 0,
      callback_count: 0,
      not_interested_count: 0,
      retry_count: 0,
      created_at: now,
    };

    const batch = db.batch();
    batch.set(db.collection("campaigns").doc(id), campaign);

    for (const c of body.contacts) {
      const ctId = newId("ct");
      batch.set(db.collection("contacts").doc(ctId), {
        id: ctId,
        workspace_id: auth.user.uid,
        campaign_id: id,
        name: c.name,
        phone: c.phone,
        metadata_json: JSON.stringify({ interest: c.interest ?? "" }),
        status: "queued",
        attempts: 0,
        next_retry_at: null,
        created_at: now,
      });
    }

    await batch.commit();
    return NextResponse.json({ campaign }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid campaign payload" }, { status: 400 });
  }
}
