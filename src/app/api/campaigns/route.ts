import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, newId } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const campaigns = db
    .prepare(
      `SELECT campaigns.*, agents.name as agent_name, agents.language_code as language_code
       FROM campaigns
       LEFT JOIN agents ON agents.id = campaigns.agent_id
       WHERE campaigns.workspace_id = 'ws_default'
       ORDER BY campaigns.created_at DESC`,
    )
    .all();

  const contacts = db
    .prepare("SELECT * FROM contacts WHERE workspace_id = 'ws_default' ORDER BY created_at DESC LIMIT 100")
    .all();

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
  try {
    const body = CreateSchema.parse(await req.json());
    const db = getDb();
    const id = newId("camp");
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO campaigns (
        id, workspace_id, agent_id, name, status, concurrency, calling_hours,
        total_contacts, called_count, interested_count, callback_count, not_interested_count, retry_count, created_at
      ) VALUES (?, 'ws_default', ?, ?, 'draft', ?, ?, ?, 0, 0, 0, 0, 0, ?)`,
    ).run(id, body.agentId, body.name, body.concurrency, body.callingHours, body.contacts.length, now);

    const insContact = db.prepare(
      `INSERT INTO contacts (id, workspace_id, campaign_id, name, phone, metadata_json, status, attempts, next_retry_at, created_at)
       VALUES (?, 'ws_default', ?, ?, ?, ?, 'queued', 0, NULL, ?)`,
    );
    for (const c of body.contacts) {
      insContact.run(newId("ct"), id, c.name, c.phone, JSON.stringify({ interest: c.interest ?? "" }), now);
    }

    const campaign = db.prepare("SELECT * FROM campaigns WHERE id = ?").get(id);
    return NextResponse.json({ campaign }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid campaign payload" }, { status: 400 });
  }
}
