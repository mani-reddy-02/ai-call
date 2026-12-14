import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, newId } from "@/lib/db";

const ContactSchema = z.object({
  name: z.string().min(1),
  business: z.string().optional().default(""),
  email: z.string().email(),
  phone: z.string().min(5),
  businessType: z.string().min(1),
  businessSize: z.string().min(1),
  numberOfCalls: z.string().min(1),
  challenge: z.string().optional().default(""),
  _hp: z.string().optional().default(""),
});

export async function POST(req: Request) {
  try {
    const body = ContactSchema.parse(await req.json());
    if (body._hp) {
      return NextResponse.json({ ok: true, ignored: true });
    }
    const db = getDb();
    const id = newId("inq");
    const now = new Date().toISOString();
    await db.collection("contact_inquiries").doc(id).set({
      id,
      name: body.name,
      business: body.business,
      email: body.email,
      phone: body.phone,
      business_type: body.businessType,
      business_size: body.businessSize,
      calls_per_month: body.numberOfCalls,
      message: body.challenge,
      created_at: now,
    });
    return NextResponse.json({
      ok: true,
      id,
      receivedAt: now,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid contact submission" }, { status: 400 });
  }
}
