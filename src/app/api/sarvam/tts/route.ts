import { NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalAuth } from "@/lib/authServer";
import { getSarvamKeyStatus, sarvamTextToSpeech } from "@/lib/sarvam";

const Schema = z.object({
  text: z.string().min(1).max(2400),
  languageCode: z.string().default("hi-IN"),
  speaker: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = Schema.parse(await req.json());
    const user = await getOptionalAuth(req);
    const { configured } = await getSarvamKeyStatus(user?.uid);
    if (!configured) {
      return NextResponse.json(
        { configured: false, error: "SARVAM_API_KEY is not configured. Add it in Workspace Settings or .env.local." },
        { status: 412 },
      );
    }
    const tts = await sarvamTextToSpeech({
      text: body.text,
      languageCode: body.languageCode,
      speaker: body.speaker,
      workspaceId: user?.uid,
    });
    return NextResponse.json({ configured: true, ...tts });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "TTS failed" },
      { status: 500 },
    );
  }
}
