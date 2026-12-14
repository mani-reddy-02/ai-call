import { randomBytes, randomUUID } from "node:crypto";
import { getAdminFirestore } from "@/lib/firebaseAdmin";

export function getDb() {
  return getAdminFirestore();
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

export interface WorkspaceDoc {
  id: string;
  name: string;
  owner_name: string;
  owner_email: string;
  phone_number: string;
  credit_balance_paise: number;
  sarvam_api_key?: string;
  created_at: string;
}

export async function ensureWorkspaceForUser(params: {
  uid: string;
  name?: string;
  businessName?: string;
  email?: string;
  phone?: string;
}): Promise<WorkspaceDoc> {
  const db = getDb();
  const ref = db.collection("workspaces").doc(params.uid);
  const snap = await ref.get();
  if (snap.exists) {
    return snap.data() as WorkspaceDoc;
  }

  const now = new Date().toISOString();
  const ownerName = params.name?.trim() || params.email?.split("@")[0] || "Owner";
  const doc: WorkspaceDoc = {
    id: params.uid,
    name: params.businessName?.trim() || `${ownerName}'s Workspace`,
    owner_name: ownerName,
    owner_email: params.email?.trim() || "",
    phone_number: params.phone?.trim() || "",
    credit_balance_paise: 5000, // ₹50 free signup credits
    created_at: now,
  };

  await ref.set(doc);
  const txId = newId("tx");
  await db.collection("wallet_transactions").doc(txId).set({
    id: txId,
    workspace_id: params.uid,
    type: "credit_grant",
    amount_inr: 50,
    description: "50 free signup credits",
    call_id: null,
    created_at: now,
  });

  return doc;
}
