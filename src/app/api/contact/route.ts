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

export async function GET() {
  const db = getDb();
  const inquiries = db.prepare("SELECT * FROM contact_inquiries ORDER BY created_at DESC LIMIT 30").all();
  return NextResponse.json({ inquiries });
}

export async function POST(req: Request) {
  try {
    const body = ContactSchema.parse(await req.json());
    if (body._hp) {
      return NextResponse.json({ ok: true, ignored: true });
    }
    const db = getDb();
    const id = newId("inq");
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO contact_inquiries (
        id, name, business, email, phone, business_type, business_size, calls_per_month, message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      body.name,
      body.business,
      body.email,
      body.phone,
      body.businessType,
      body.businessSize,
      body.numberOfCalls,
      body.challenge,
      now,
    );
    return NextResponse.json({
      ok: true,
      id,
      receivedAt: now,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid contact submission" }, { status: 400 });
  }
}
