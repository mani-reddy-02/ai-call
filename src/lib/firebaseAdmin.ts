import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

function readEnvVar(name: string): string | undefined {
  const fromProc = process.env[name]?.trim();
  if (fromProc) return fromProc;
  try {
    const p = join(process.cwd(), ".env.local");
    if (!existsSync(p)) return undefined;
    const line = readFileSync(p, "utf8")
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${name}=`));
    if (!line) return undefined;
    const raw = line.slice(name.length + 1).trim();
    return raw.replace(/^["']|["']$/g, "").trim() || undefined;
  } catch {
    return undefined;
  }
}

export function getFirebaseAdminStatus(): {
  configured: boolean;
  projectId: string;
  missing: string[];
} {
  const projectId =
    readEnvVar("FIREBASE_PROJECT_ID") ||
    readEnvVar("NEXT_PUBLIC_FIREBASE_PROJECT_ID") ||
    "ai-calling-b4835";
  const clientEmail = readEnvVar("FIREBASE_CLIENT_EMAIL");
  const privateKey = readEnvVar("FIREBASE_PRIVATE_KEY");
  const missing: string[] = [];
  if (!clientEmail) missing.push("FIREBASE_CLIENT_EMAIL");
  if (!privateKey) missing.push("FIREBASE_PRIVATE_KEY");
  return {
    configured: missing.length === 0,
    projectId,
    missing,
  };
}

function getAdminApp(): App {
  if (getApps().length > 0) return getApps()[0]!;

  const projectId =
    readEnvVar("FIREBASE_PROJECT_ID") ||
    readEnvVar("NEXT_PUBLIC_FIREBASE_PROJECT_ID") ||
    "ai-calling-b4835";
  const clientEmail = readEnvVar("FIREBASE_CLIENT_EMAIL");
  const privateKeyRaw = readEnvVar("FIREBASE_PRIVATE_KEY");

  if (!clientEmail || !privateKeyRaw) {
    throw new Error(
      "Firebase Admin credentials are not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env.local.",
    );
  }

  const privateKey = privateKeyRaw.replace(/\\n/g, "\n");
  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
    projectId,
  });
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminFirestore(): Firestore {
  const db = getFirestore(getAdminApp());
  return db;
}
