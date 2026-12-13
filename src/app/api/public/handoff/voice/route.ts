import { NextResponse } from "next/server";
import { getSarvamKeyStatus, sarvamSpeechToText } from "@/lib/sarvam";

const SAMPLE_BY_LANG: Record<string, string> = {
  "hi-IN":
    "Call every new real estate enquiry within 30 seconds in Hindi, confirm their budget and 2BHK preference, and book a Saturday site visit.",
  "te-IN":
    "Call new leads in Telugu, ask whether they want a home to stay in or invest, and send the site location on WhatsApp.",
  "ta-IN":
    "Follow up Tamil enquiries politely, verify their preferred slot, and book a showroom test drive.",
  "kn-IN":
    "Remind Kannada-speaking patients about tomorrow's clinic appointment and reschedule anyone who cannot attend.",
  "ml-IN":
    "Call Malayalam leads, confirm order details for cash-on-delivery, and tag confirmed deliveries.",
  "mr-IN":
    "Call past Marathi enquiries with a festive offer and route interested callers to our sales team.",
  "en-IN":
    "Call new inbound leads within 30 seconds, qualify their budget and timeline, and schedule a demo call.",
};

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const language = String(formData.get("language") ?? "hi-IN");
    const files = formData.getAll("files").filter((f): f is File => f instanceof File);
    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

    if (files.length === 0) {
      return NextResponse.json({ detail: "No audio captured from microphone." }, { status: 400 });
    }

    if (getSarvamKeyStatus().configured) {
      try {
        const transcripts: string[] = [];
        for (let i = 0; i < files.length; i++) {
          const stt = await sarvamSpeechToText({
            file: files[i],
            filename: files[i].name || `voice-${i}.wav`,
            languageCode: language,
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
    }

    return NextResponse.json({
      transcript: SAMPLE_BY_LANG[language] ?? SAMPLE_BY_LANG["hi-IN"],
      bytesReceived: totalBytes,
      chunks: files.length,
      mode: "local-fallback",
    });
  } catch {
    return NextResponse.json({ detail: "Couldn't read voice upload." }, { status: 400 });
  }
}
