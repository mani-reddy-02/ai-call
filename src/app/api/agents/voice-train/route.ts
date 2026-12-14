import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/authServer";
import type { AgentRow } from "@/lib/callEngine";
import { ensureWorkspaceForUser, getDb, newId, slugify } from "@/lib/db";
import {
  LANGUAGE_META,
  extractJsonObject,
  getSarvamKeyStatus,
  sarvamChat,
  sarvamSpeechToText,
} from "@/lib/sarvam";

const JsonActionSchema = z.object({
  action: z.enum(["analyze", "create", "update"]),
  transcript: z.string().min(3),
  detectedLanguageCode: z.string().default("hi-IN"),
  skipQuestions: z.boolean().optional().default(false),
  existingAgentId: z.string().optional(),
  answers: z
    .array(
      z.object({
        fact: z.string(),
        prompt: z.string().optional(),
        answer: z.string(),
      }),
    )
    .optional()
    .default([]),
});

interface FollowUpQuestion {
  id: string;
  fact: string;
  prompt: string;
  options: string[];
}

interface CompiledAgent {
  name: string;
  languageCode: string;
  speaker: string;
  greeting: string;
  systemPrompt: string;
  objectives: string[];
  knowledgeBase: string[];
}

function normalizeLangCode(code?: string): string {
  if (!code) return "hi-IN";
  if (LANGUAGE_META[code]) return code;
  const prefix = code.split("-")[0]?.toLowerCase();
  const match = Object.keys(LANGUAGE_META).find((k) => k.toLowerCase().startsWith(prefix || ""));
  return match || "hi-IN";
}

async function compileAgentWithLlm(params: {
  transcript: string;
  detectedLanguageCode: string;
  answers: Array<{ fact: string; prompt?: string; answer: string }>;
  workspaceId: string;
  existingAgent?: AgentRow;
}): Promise<CompiledAgent> {
  const fallbackLang = normalizeLangCode(params.existingAgent?.language_code || params.detectedLanguageCode);
  const langMeta = LANGUAGE_META[fallbackLang] ?? LANGUAGE_META["hi-IN"];
  const answerSummary = params.answers
    .filter((a) => a.answer.trim())
    .map((a) => `${a.fact}: ${a.answer}`)
    .join("\n");

  const sarvamStatus = await getSarvamKeyStatus(params.workspaceId);
  if (sarvamStatus.configured) {
    try {
      const modeText = params.existingAgent
        ? `Update an existing AI telecalling agent (${params.existingAgent.name}, language ${params.existingAgent.language_code}).
Existing systemPrompt: ${params.existingAgent.system_prompt}
Existing greeting: ${params.existingAgent.greeting}
Existing objectives: ${params.existingAgent.objectives_json}
Existing knowledgeBase: ${JSON.stringify(params.existingAgent.knowledge_base ?? [])}
Merge the owner's new spoken instructions/facts into the updated agent without losing existing capabilities.`
        : `Create a brand new AI telecalling employee from the business owner's spoken description.
Default language if the owner did not request another language: ${langMeta.label} (${fallbackLang}).
Valid languageCode values: ${Object.keys(LANGUAGE_META).join(", ")}.`;

      const res = await sarvamChat({
        messages: [
          {
            role: "system",
            content: `${modeText}

Return STRICT JSON only:
{
  "name": "short friendly Indian agent name",
  "languageCode": "one of ${Object.keys(LANGUAGE_META).join("|")}",
  "greeting": "natural 1-sentence opening line in the target language",
  "systemPrompt": "clear, polite telecalling instructions covering persona, qualifying questions, objection handling, and closing goal",
  "objectives": ["obj 1", "obj 2", "obj 3"],
  "knowledgeBase": ["key business fact, pricing, offer, or location detail 1", "fact 2"]
}`,
          },
          {
            role: "user",
            content: `Owner spoke (${params.detectedLanguageCode}): ${params.transcript}${
              answerSummary ? `\n\nFollow-up answers:\n${answerSummary}` : ""
            }`,
          },
        ],
        temperature: 0.35,
        maxTokens: 700,
        workspaceId: params.workspaceId,
      });

      const parsed = extractJsonObject<Partial<CompiledAgent>>(res.content);
      if (parsed?.systemPrompt && parsed?.greeting) {
        const finalLang = normalizeLangCode(parsed.languageCode || fallbackLang);
        const finalMeta = LANGUAGE_META[finalLang] ?? langMeta;
        return {
          name: parsed.name?.trim() || params.existingAgent?.name || "Meera",
          languageCode: finalLang,
          speaker: params.existingAgent?.speaker || finalMeta.defaultSpeaker,
          greeting: parsed.greeting.trim(),
          systemPrompt: parsed.systemPrompt.trim(),
          objectives:
            Array.isArray(parsed.objectives) && parsed.objectives.length > 0
              ? parsed.objectives
              : ["Qualify caller requirement", "Answer product/pricing questions", "Book visit or callback"],
          knowledgeBase: Array.isArray(parsed.knowledgeBase)
            ? parsed.knowledgeBase.filter((k) => typeof k === "string" && k.trim())
            : [params.transcript.trim()],
        };
      }
    } catch (err) {
      console.error("[voice-train] LLM compile fallback:", err);
    }
  }

  return {
    name: params.existingAgent?.name || "Meera",
    languageCode: fallbackLang,
    speaker: params.existingAgent?.speaker || langMeta.defaultSpeaker,
    greeting:
      params.existingAgent?.greeting ||
      `${langMeta.greeting}! Main ${params.existingAgent?.name || "Meera"} bol rahi hoon — kya hum 2 minute baat kar sakte hain?`,
    systemPrompt: params.existingAgent
      ? `${params.existingAgent.system_prompt}\n\nAdditional instructions from owner: ${params.transcript}`
      : `You are an AI telecalling assistant speaking ${langMeta.label} (${fallbackLang}). Owner instructions: ${params.transcript}. ${
          answerSummary ? `Additional details: ${answerSummary}.` : ""
        } Ask one concise question at a time, qualify the caller politely, and guide them to purchase or book an appointment.`,
    objectives: [
      params.transcript.slice(0, 120),
      ...params.answers.filter((a) => a.answer.trim()).map((a) => `${a.fact}: ${a.answer}`),
    ],
    knowledgeBase: [...(params.existingAgent?.knowledge_base ?? []), params.transcript.trim()],
  };
}

export async function POST(req: Request) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const contentType = req.headers.get("content-type") ?? "";

  // 1. Voice-to-text transcription in ANY language
  if (contentType.includes("multipart/form-data")) {
    try {
      const form = await req.formData();
      const files = form.getAll("files").filter((f): f is File => f instanceof File);
      if (files.length === 0) {
        return NextResponse.json({ error: "No audio captured from microphone." }, { status: 400 });
      }

      const sarvamStatus = await getSarvamKeyStatus(auth.user.uid);
      if (!sarvamStatus.configured) {
        return NextResponse.json(
          { error: "SARVAM_API_KEY is not configured. Add it in .env.local to use voice training." },
          { status: 412 },
        );
      }

      const transcripts: string[] = [];
      let detectedLanguageCode = "hi-IN";
      for (let i = 0; i < files.length; i++) {
        const stt = await sarvamSpeechToText({
          file: files[i],
          filename: `train-${i}.wav`,
          languageCode: "unknown",
          workspaceId: auth.user.uid,
        });
        if (stt.languageCode && stt.languageCode !== "unknown") {
          detectedLanguageCode = normalizeLangCode(stt.languageCode);
        }
        if (stt.transcript.trim()) transcripts.push(stt.transcript.trim());
      }

      const transcript = transcripts.join(" ").trim();
      if (!transcript) {
        return NextResponse.json(
          { error: "Didn't catch any speech — please speak clearly and try again." },
          { status: 422 },
        );
      }

      return NextResponse.json({
        transcript,
        detectedLanguageCode,
        languageLabel: (LANGUAGE_META[detectedLanguageCode] ?? LANGUAGE_META["hi-IN"]).label,
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Voice transcription failed" },
        { status: 500 },
      );
    }
  }

  // 2. Analyze / Create / Update agent
  try {
    const body = JsonActionSchema.parse(await req.json());
    const db = getDb();
    await ensureWorkspaceForUser({ uid: auth.user.uid, email: auth.user.email, name: auth.user.name });

    if (body.action === "update" && body.existingAgentId) {
      const ref = db.collection("agents").doc(body.existingAgentId);
      const snap = await ref.get();
      if (!snap.exists || snap.data()?.workspace_id !== auth.user.uid) {
        return NextResponse.json({ error: "Agent not found" }, { status: 404 });
      }
      const existing = snap.data() as AgentRow;
      const compiled = await compileAgentWithLlm({
        transcript: body.transcript,
        detectedLanguageCode: body.detectedLanguageCode,
        answers: body.answers,
        workspaceId: auth.user.uid,
        existingAgent: existing,
      });

      await ref.update({
        system_prompt: compiled.systemPrompt,
        greeting: compiled.greeting,
        objectives_json: JSON.stringify(compiled.objectives),
        knowledge_base: compiled.knowledgeBase,
      });

      const updated = (await ref.get()).data();
      return NextResponse.json({ agent: updated, updated: true });
    }

    if (body.action === "analyze" && !body.skipQuestions) {
      const sarvamStatus = await getSarvamKeyStatus(auth.user.uid);
      if (sarvamStatus.configured) {
        try {
          const res = await sarvamChat({
            messages: [
              {
                role: "system",
                content: `A business owner just spoke into their microphone to set up an AI telecalling agent.
Check if key details are missing (e.g. business/project name, pricing or offer, what qualifies a buyer, or desired outcome like booking a visit vs sending a purchase/payment link).
If details are missing, return 2 or 3 short, easy multiple-choice questions (which they can tap or answer by voice).
Return STRICT JSON:
{
  "needsFollowUp": true,
  "questions": [
    { "id": "q1", "fact": "business_details", "prompt": "short question?", "options": ["option 1", "option 2", "option 3"] }
  ]
}
If the owner already gave all details clearly, set "needsFollowUp": false and "questions": [].`,
              },
              {
                role: "user",
                content: `Owner transcript (${body.detectedLanguageCode}): ${body.transcript}`,
              },
            ],
            temperature: 0.3,
            maxTokens: 450,
            workspaceId: auth.user.uid,
          });

          const parsed = extractJsonObject<{ needsFollowUp?: boolean; questions?: FollowUpQuestion[] }>(res.content);
          if (parsed?.needsFollowUp && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
            return NextResponse.json({
              needsFollowUp: true,
              questions: parsed.questions.slice(0, 3),
            });
          }
        } catch (err) {
          console.error("[voice-train] analyze fallback:", err);
        }
      } else if (body.transcript.trim().length < 90) {
        return NextResponse.json({
          needsFollowUp: true,
          questions: [
            {
              id: "q_offer",
              fact: "product_and_price",
              prompt: "What is your project/business name and starting price?",
              options: ["2BHK/3BHK starting ₹50L+", "Starting ₹1Cr+", "Custom / Tell on call"],
            },
            {
              id: "q_goal",
              fact: "primary_outcome",
              prompt: "When a customer is interested, what should the AI do?",
              options: [
                "Book a site visit / appointment",
                "Send purchase / payment link on WhatsApp",
                "Transfer call to me",
              ],
            },
          ],
        });
      }
    }

    // Create new agent in Firestore
    const compiled = await compileAgentWithLlm({
      transcript: body.transcript,
      detectedLanguageCode: body.detectedLanguageCode,
      answers: body.answers,
      workspaceId: auth.user.uid,
    });

    const id = newId("ag");
    const slug = slugify(compiled.name);
    const secret = `sec_${randomBytes(12).toString("hex")}`;
    const now = new Date().toISOString();

    const agent: AgentRow = {
      id,
      workspace_id: auth.user.uid,
      slug,
      name: compiled.name,
      language_code: compiled.languageCode,
      speaker: compiled.speaker,
      voice_tier: "standard",
      channel: "outbound",
      system_prompt: compiled.systemPrompt,
      greeting: compiled.greeting,
      objectives_json: JSON.stringify(compiled.objectives),
      tools_json: JSON.stringify(["send_whatsapp", "book_calendar", "update_crm", "transfer_call"]),
      knowledge_base: compiled.knowledgeBase,
      lead_secret: secret,
      webhook_url: "",
      retry_policy: "Auto-retry twice later the same day",
      status: "active",
      created_at: now,
    };

    await db.collection("agents").doc(id).set(agent);
    return NextResponse.json({ needsFollowUp: false, agent }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Voice training failed" },
      { status: 400 },
    );
  }
}
