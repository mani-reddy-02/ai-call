import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, newId } from "@/lib/db";
import { getSarvamKeyStatus } from "@/lib/sarvam";

export async function GET() {
  try {
    const db = getDb();
    const workspace = db.prepare("SELECT * FROM workspaces WHERE id = 'ws_default'").get() as
      | {
          id: string;
          name: string;
          owner_name: string;
          owner_email: string;
          phone_number: string;
          credit_balance_paise: number;
          created_at: string;
        }
      | undefined;

    const transactions = db
      .prepare("SELECT * FROM wallet_transactions WHERE workspace_id = 'ws_default' ORDER BY created_at DESC LIMIT 30")
      .all();

    const webhooks = db
      .prepare("SELECT * FROM webhook_deliveries WHERE workspace_id = 'ws_default' ORDER BY delivered_at DESC LIMIT 20")
      .all();

    const sarvam = getSarvamKeyStatus();
    return NextResponse.json({
      workspace: workspace
        ? {
            ...workspace,
            credits: Number((workspace.credit_balance_paise / 100).toFixed(2)),
          }
        : null,
      sarvam: {
        configured: sarvam.configured,
        source: sarvam.source,
        masked: sarvam.masked,
      },
      transactions,
      webhooks,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to load workspace" },
      { status: 500 },
    );
  }
}

const PatchSchema = z.object({
  topupInr: z.number().min(50).max(100000).optional(),
  sarvamApiKey: z.string().optional(),
  workspaceName: z.string().min(1).max(80).optional(),
});

export async function PATCH(req: Request) {
  try {
    const body = PatchSchema.parse(await req.json());
    const db = getDb();
    const now = new Date().toISOString();

    if (body.topupInr) {
      const paise = Math.round(body.topupInr * 100);
      db.prepare("UPDATE workspaces SET credit_balance_paise = credit_balance_paise + ? WHERE id = 'ws_default'").run(
        paise,
      );
      db.prepare(
        `INSERT INTO wallet_transactions (id, workspace_id, type, amount_inr, description, call_id, created_at)
         VALUES (?, 'ws_default', 'topup', ?, ?, NULL, ?)`,
      ).run(newId("tx"), body.topupInr, `Wallet top-up (₹${body.topupInr})`, now);
    }

    if (body.workspaceName) {
      db.prepare("UPDATE workspaces SET name = ? WHERE id = 'ws_default'").run(body.workspaceName);
    }

    if (body.sarvamApiKey !== undefined) {
      const cleaned = body.sarvamApiKey.trim();
      if (cleaned) {
        db.prepare(
          `INSERT INTO workspace_settings (key, value, updated_at) VALUES ('sarvam_api_key', ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        ).run(cleaned, now);
      } else {
        db.prepare("DELETE FROM workspace_settings WHERE key = 'sarvam_api_key'").run();
      }
    }

    return GET();
  } catch {
    return NextResponse.json({ error: "Invalid workspace update" }, { status: 400 });
  }
}
