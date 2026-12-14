import { NextResponse } from "next/server";
import { getAdminAuth, getFirebaseAdminStatus } from "@/lib/firebaseAdmin";

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
}

export async function requireAuth(req: Request): Promise<
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; response: NextResponse }
> {
  const adminStatus = getFirebaseAdminStatus();
  if (!adminStatus.configured) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Firebase Admin is not configured (${adminStatus.missing.join(", ")} missing in .env.local).`,
          code: "firebase_admin_unconfigured",
        },
        { status: 503 },
      ),
    };
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    return {
      ok: true,
      user: {
        uid: decoded.uid,
        email: decoded.email ?? "",
        name: (decoded.name as string | undefined) ?? decoded.email?.split("@")[0] ?? "User",
      },
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid or expired session token" }, { status: 401 }),
    };
  }
}

export async function getOptionalAuth(req: Request): Promise<AuthenticatedUser | null> {
  const adminStatus = getFirebaseAdminStatus();
  if (!adminStatus.configured) return null;
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return null;
  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email ?? "",
      name: (decoded.name as string | undefined) ?? decoded.email?.split("@")[0] ?? "User",
    };
  } catch {
    return null;
  }
}
