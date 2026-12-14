import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/authServer";
import { ensureWorkspaceForUser } from "@/lib/db";

const Schema = z.object({
  name: z.string().optional(),
  businessName: z.string().optional(),
  phone: z.string().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const body = Schema.parse(await req.json().catch(() => ({})));
    const workspace = await ensureWorkspaceForUser({
      uid: auth.user.uid,
      name: body.name || auth.user.name,
      businessName: body.businessName,
      email: auth.user.email,
      phone: body.phone,
    });
    return NextResponse.json({ workspace });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to initialize workspace" },
      { status: 500 },
    );
  }
}
