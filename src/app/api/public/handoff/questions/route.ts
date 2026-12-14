import { NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalAuth } from "@/lib/authServer";
import { extractJsonObject, getSarvamKeyStatus, sarvamChat } from "@/lib/sarvam";

const Schema = z.object({
  brief: z.string().min(4),
  channel: z.enum(["instant", "campaigns", "inbound"]).optional(),
  language: z.string().default("hi-IN"),
});

interface QuestionItem {
  id: string;
  fact: string;
  prompt: string;
  options: string[];
}

export async function POST(req: Request) {
  try {
    const body = Schema.parse(await req.json());
    const user = await getOptionalAuth(req);
    const known = [
      { fact: "language", value: body.language },
      ...(body.channel ? [{ fact: "channel", value: body.channel }] : []),
    ];

    const sarvamStatus = await getSarvamKeyStatus(user?.uid);
    if (sarvamStatus.configured) {
      try {
        const res = await sarvamChat({
          messages: [
            {
              role: "system",
              content:
                "You design Indian AI telecalling workflows. Given a user's brief, return STRICT JSON: { \"questions\": [ { \"id\": \"q1\", \"fact\": \"primary_outcome\", \"prompt\": \"...\", \"options\": [\"...\", \"...\", \"...\"] } ] } with 2 short multiple-choice clarifying questions.",
            },
            {
              role: "user",
              content: `Brief: ${body.brief}\nLanguage: ${body.language}\nChannel: ${body.channel ?? "instant"}`,
            },
          ],
          temperature: 0.3,
          maxTokens: 350,
          workspaceId: user?.uid,
        });
        const parsed = extractJsonObject<{ questions?: QuestionItem[] }>(res.content);
        if (parsed?.questions && parsed.questions.length > 0) {
          return NextResponse.json({ questions: parsed.questions.slice(0, 3), known, mode: "sarvam-llm" });
        }
      } catch (err) {
        console.error("[sarvam] questions fallback:", err);
      }
    }

    const lower = body.brief.toLowerCase();
    const questions: QuestionItem[] = [
      {
        id: "q_goal",
        fact: "primary_outcome",
        prompt: lower.includes("renewal") || lower.includes("emi")
          ? "How should payment reminders be completed?"
          : "What should happen when the caller is interested?",
        options: [
          "Book a calendar appointment or site visit",
          "Send a payment/location link on WhatsApp",
          "Transfer the live call to my team",
          "Log details to Google Sheets / CRM",
        ],
      },
      {
        id: "q_retry",
        fact: "retry_policy",
        prompt: "How should unreachable leads be handled?",
        options: [
          "Auto-retry twice later the same day",
          "Retry up to 3 times across 2 days",
          "Try once and mark as no-answer",
        ],
      },
    ];

    return NextResponse.json({ questions, known, mode: "local-fallback" });
  } catch {
    return NextResponse.json({ questions: [], known: [] });
  }
}
