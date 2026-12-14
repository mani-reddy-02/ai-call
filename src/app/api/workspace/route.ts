import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/authServer";
import { ensureWorkspaceForUser, getDb, newId } from "@/lib/db";
import { getSarvamKeyStatus } from "@/lib/sarvam";

async function loadWorkspacePayload(uid: string, userEmail: string, userName: string) {
  const db = getDb();
  const workspace = await ensureWorkspaceForUser({ uid, email: userEmail, name: userName });

  const txSnap = await db.collection("wallet_transactions").where("workspace_id", "==", uid).get();
  const transactions = txSnap.docs
    .map((d) => d.data() as { created_at: string; [k: string]: unknown })
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
    .slice(0, 30);

  const whSnap = await db.collection("webhook_deliveries").where("workspace_id", "==", uid).get();
  const webhooks = whSnap.docs
    .map((d) => d.data() as { delivered_at: string; [k: string]: unknown })
    .sort((a, b) => (b.delivered_at || "").localeCompare(a.delivered_at || ""))
    .slice(0, 20);

  const sarvam = await getSarvamKeyStatus(uid);
  return {
    workspace: {
      id: workspace.id,
      name: workspace.name,
      owner_name: workspace.owner_name,
      owner_email: workspace.owner_email,
      phone_number: workspace.phone_number,
      credit_balance_paise: workspace.credit_balance_paise,
      created_at: workspace.created_at,
      credits: Number(((workspace.credit_balance_paise ?? 0) / 100).toFixed(2)),
    },
    sarvam: {
      configured: sarvam.configured,
      source: sarvam.source,
      masked: sarvam.masked,
    },
    transactions,
    webhooks,
  };
}

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const data = await loadWorkspacePayload(auth.user.uid, auth.user.email, auth.user.name);
    return NextResponse.json(data);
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
  phoneNumber: z.string().max(30).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const body = PatchSchema.parse(await req.json());
    const db = getDb();
    const uid = auth.user.uid;
    await ensureWorkspaceForUser({ uid, email: auth.user.email, name: auth.user.name });
    const wsRef = db.collection("workspaces").doc(uid);
    const now = new Date().toISOString();

    if (body.topupInr) {
      const paise = Math.round(body.topupInr * 100);
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(wsRef);
        const current = (snap.data()?.credit_balance_paise as number | undefined) ?? 0;
        tx.update(wsRef, { credit_balance_paise: current + paise });
      });
      const txId = newId("tx");
      await db.collection("wallet_transactions").doc(txId).set({
        id: txId,
        workspace_id: uid,
        type: "topup",
        amount_inr: body.topupInr,
        description: `Wallet top-up (₹${body.topupInr})`,
        call_id: null,
        created_at: now,
      });
    }

    const updates: Record<string, unknown> = {};
    if (body.workspaceName) updates.name = body.workspaceName;
    if (body.phoneNumber !== undefined) updates.phone_number = body.phoneNumber.trim();
    if (body.sarvamApiKey !== undefined) {
      const cleaned = body.sarvamApiKey.trim();
      updates.sarvam_api_key = cleaned || FieldValue.delete();
    }

    if (Object.keys(updates).length > 0) {
      await wsRef.update(updates);
    }

    const data = await loadWorkspacePayload(uid, auth.user.email, auth.user.name);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Invalid workspace update" }, { status: 400 });
  }
}
