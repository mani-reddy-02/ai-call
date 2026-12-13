import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, randomUUID } from "node:crypto";

const DATA_DIR = join(process.cwd(), "data");
const LEGACY_DB_PATH = join(DATA_DIR, "outpero.sqlite");
const DB_PATH = join(DATA_DIR, "leadup.sqlite");

const globalForDb = globalThis as unknown as { __leadupDb?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (globalForDb.__leadupDb) return globalForDb.__leadupDb;
  mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(DB_PATH) && existsSync(LEGACY_DB_PATH)) {
    try {
      copyFileSync(LEGACY_DB_PATH, DB_PATH);
    } catch {
      // If another dev handle has legacy DB busy, initialize fresh leadup.sqlite cleanly
    }
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  migrate(db);
  seedDefaults(db);
  globalForDb.__leadupDb = db;
  return db;
}

function migrate(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS workspaces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      owner_email TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      credit_balance_paise INTEGER NOT NULL DEFAULT 5000,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workspace_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      language_code TEXT NOT NULL,
      speaker TEXT NOT NULL,
      voice_tier TEXT NOT NULL DEFAULT 'standard',
      channel TEXT NOT NULL DEFAULT 'instant',
      system_prompt TEXT NOT NULL,
      greeting TEXT NOT NULL,
      objectives_json TEXT NOT NULL,
      tools_json TEXT NOT NULL,
      lead_secret TEXT NOT NULL,
      webhook_url TEXT NOT NULL DEFAULT '',
      retry_policy TEXT NOT NULL DEFAULT 'Auto-retry twice later the same day',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      agent_id TEXT NOT NULL,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      concurrency INTEGER NOT NULL DEFAULT 4,
      calling_hours TEXT NOT NULL DEFAULT '10:00–19:00',
      total_contacts INTEGER NOT NULL DEFAULT 0,
      called_count INTEGER NOT NULL DEFAULT 0,
      interested_count INTEGER NOT NULL DEFAULT 0,
      callback_count INTEGER NOT NULL DEFAULT 0,
      not_interested_count INTEGER NOT NULL DEFAULT 0,
      retry_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
      FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      campaign_id TEXT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'queued',
      attempts INTEGER NOT NULL DEFAULT 0,
      next_retry_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS calls (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      agent_id TEXT NOT NULL,
      campaign_id TEXT,
      contact_id TEXT,
      direction TEXT NOT NULL DEFAULT 'outbound',
      caller_name TEXT NOT NULL,
      caller_phone TEXT NOT NULL,
      language_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'connected',
      duration_sec INTEGER NOT NULL DEFAULT 0,
      credits_used REAL NOT NULL DEFAULT 0,
      outcome TEXT NOT NULL DEFAULT 'in_progress',
      summary TEXT NOT NULL DEFAULT '',
      extracted_fields_json TEXT NOT NULL DEFAULT '{}',
      actions_taken_json TEXT NOT NULL DEFAULT '[]',
      transcript_json TEXT NOT NULL DEFAULT '[]',
      started_at TEXT NOT NULL,
      ended_at TEXT,
      FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
      FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wallet_transactions (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      type TEXT NOT NULL,
      amount_inr REAL NOT NULL,
      description TEXT NOT NULL,
      call_id TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS webhook_deliveries (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      call_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      target_url TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      status_code INTEGER,
      response_body TEXT,
      delivered_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      business TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      business_type TEXT NOT NULL,
      business_size TEXT NOT NULL,
      calls_per_month TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

function seedDefaults(db: DatabaseSync) {
  const existing = db.prepare("SELECT id FROM workspaces LIMIT 1").get();
  if (existing) return;

  const now = new Date().toISOString();
  const wsId = "ws_default";
  db.prepare(
    `INSERT INTO workspaces (id, name, owner_name, owner_email, phone_number, credit_balance_paise, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(wsId, "Nest Realty", "Aman", "founder@nestrealty.in", "+91 80456 78214", 5000, now);

  db.prepare(
    `INSERT INTO wallet_transactions (id, workspace_id, type, amount_inr, description, call_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(`tx_${randomUUID().slice(0, 8)}`, wsId, "credit_grant", 50, "50 free signup credits", null, now);

  const agentId = "ag_meera_realty";
  db.prepare(
    `INSERT INTO agents (
      id, workspace_id, slug, name, language_code, speaker, voice_tier, channel,
      system_prompt, greeting, objectives_json, tools_json, lead_secret, webhook_url, retry_policy, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    agentId,
    wsId,
    "nest-realty-leads",
    "Meera",
    "hi-IN",
    "priya",
    "standard",
    "instant",
    "You are Meera, a polite and natural-sounding AI telecaller for Nest Realty. Speak naturally in conversational Hindi/Hinglish (or match the caller's Indian language), ask concise one-question-at-a-time prompts to qualify 2BHK/3BHK interest, end-use vs investment, and budget, and offer to book a Saturday 11 AM site visit and send the Google Maps pin on WhatsApp.",
    "नमस्ते! मैं Meera, Nest Realty से बोल रही हूँ। आपने हमारे 2BHK प्रोजेक्ट के लिए enquiry की थी — क्या हम दो मिनट बात कर सकते हैं?",
    JSON.stringify([
      "Qualify property preference (2BHK/3BHK & locality)",
      "Ask purpose (self-use vs investment) and approximate budget",
      "Book a site visit slot and trigger WhatsApp location pin",
    ]),
    JSON.stringify(["send_whatsapp", "book_calendar", "update_crm", "transfer_call"]),
    `sec_${randomBytes(12).toString("hex")}`,
    "",
    "Auto-retry twice later the same day",
    "active",
    now,
  );

  const campId = "camp_festive_enquiries";
  db.prepare(
    `INSERT INTO campaigns (
      id, workspace_id, agent_id, name, status, concurrency, calling_hours,
      total_contacts, called_count, interested_count, callback_count, not_interested_count, retry_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(campId, wsId, agentId, "Festive offer · past enquiries", "draft", 4, "10:00–19:00", 5, 0, 0, 0, 0, 0, now);

  const seedContacts = [
    { name: "Priya Sharma", phone: "+919820011437", interest: "2BHK, Baner" },
    { name: "Aman Verma", phone: "+919811122210", interest: "2BHK, Sector 150" },
    { name: "Srinivas Rao", phone: "+919000144418", interest: "3BHK, Kondapur" },
    { name: "Karthik Raman", phone: "+919444155735", interest: "2BHK, Velachery" },
    { name: "Rohit Kulkarni", phone: "+919822099904", interest: "2BHK, Wakad" },
  ];
  const insertContact = db.prepare(
    `INSERT INTO contacts (id, workspace_id, campaign_id, name, phone, metadata_json, status, attempts, next_retry_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const c of seedContacts) {
    insertContact.run(
      `ct_${randomUUID().slice(0, 8)}`,
      wsId,
      campId,
      c.name,
      c.phone,
      JSON.stringify({ interest: c.interest }),
      "queued",
      0,
      null,
      now,
    );
  }
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return `${base || "agent"}-${randomBytes(2).toString("hex")}`;
}

export function newId(prefix: string): string {
  return `${prefix}_${randomUUID().slice(0, 10)}`;
}
