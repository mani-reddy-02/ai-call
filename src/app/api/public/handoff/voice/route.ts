import { NextResponse } from "next/server";
import { getOptionalAuth } from "@/lib/authServer";
import { getSarvamKeyStatus, sarvamSpeechToText } from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const language = String(formData.get("language") ?? "hi-IN");
    const files = formData.getAll("files").filter((f): f is File => f instanceof File);
    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

    if (files.length === 0) {
      return NextResponse.json({ detail: "No audio captured from microphone." }, { status: 400 });
    }

    const user = await getOptionalAuth(req);
    const sarvamStatus = await getSarvamKeyStatus(user?.uid);
    if (!sarvamStatus.configured) {
      return NextResponse.json(
        {
          detail: "Sarvam API key is not configured. Please type your brief or configure SARVAM_API_KEY.",
          mode: "unconfigured",
        },
        { status: 412 },
      );
    }

    try {
      const transcripts: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const stt = await sarvamSpeechToText({
          file: files[i],
          filename: files[i].name || `voice-${i}.wav`,
          languageCode: language,
          workspaceId: user?.uid,
        });
        if (stt.transcript.trim()) transcripts.push(stt.transcript.trim());
      }
      const joined = transcripts.join(" ").trim();
      return NextResponse.json({
        transcript: joined,
        empty: joined.length === 0,
        bytesReceived: totalBytes,
        chunks: files.length,
        mode: "sarvam-saaras",
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Sarvam speech-to-text request failed.";
      return NextResponse.json({ detail, mode: "sarvam-error" }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ detail: "Couldn't read voice upload." }, { status: 400 });
  }
}
