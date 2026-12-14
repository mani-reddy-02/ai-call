import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getDb } from "@/lib/db";
import { getFirebaseAdminStatus } from "@/lib/firebaseAdmin";
import { BULBUL_V3_SPEAKERS, LANGUAGE_META, VOICE_TIER_RATES_PAISE } from "@/lib/sarvamConstants";

export { BULBUL_V3_SPEAKERS, LANGUAGE_META, VOICE_TIER_RATES_PAISE };

const SARVAM_BASE = "https://api.sarvam.ai";

function cleanKey(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^["']|["']$/g, "").trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readEnvLocalKey(): string | null {
  try {
    const p = join(process.cwd(), ".env.local");
    if (!existsSync(p)) return null;
    const line = readFileSync(p, "utf8")
      .split(/\r?\n/)
      .find((l) => l.startsWith("SARVAM_API_KEY="));
    return line ? cleanKey(line.slice("SARVAM_API_KEY=".length)) : null;
  } catch {
    return null;
  }
}

export async function getSarvamKeyStatus(workspaceId?: string): Promise<{
  apiKey: string | null;
  configured: boolean;
  source: "env" | "settings" | "none";
  masked: string | null;
}> {
  if (workspaceId && getFirebaseAdminStatus().configured) {
    try {
      const db = getDb();
      const snap = await db.collection("workspaces").doc(workspaceId).get();
      const dbKey = cleanKey((snap.data() as { sarvam_api_key?: string } | undefined)?.sarvam_api_key);
      if (dbKey) {
        return {
          apiKey: dbKey,
          configured: true,
          source: "settings",
          masked: `${dbKey.slice(0, 6)}••••${dbKey.slice(-4)}`,
        };
      }
    } catch {
      // Ignore Firestore read issues during early boot
    }
  }
  const envKey = readEnvLocalKey() ?? cleanKey(process.env.SARVAM_API_KEY);
  if (envKey && envKey !== "your_sarvam_api_key_here") {
    return {
      apiKey: envKey,
      configured: true,
      source: "env",
      masked: `${envKey.slice(0, 6)}••••${envKey.slice(-4)}`,
    };
  }
  return { apiKey: null, configured: false, source: "none", masked: null };
}

async function callSarvamStt(params: {
  apiKey: string;
  file: Blob;
  filename: string;
  model: string;
  languageCode: string;
}) {
  const form = new FormData();
  form.append("file", params.file, params.filename);
  form.append("model", params.model);
  form.append("language_code", params.languageCode || "unknown");
  if (params.model.startsWith("saaras")) {
    form.append("mode", "transcribe");
  }

  return fetch(`${SARVAM_BASE}/speech-to-text`, {
    method: "POST",
    headers: {
      "api-subscription-key": params.apiKey,
    },
    body: form,
    signal: AbortSignal.timeout(25_000),
  });
}

export async function sarvamSpeechToText(params: {
  file: Blob;
  filename: string;
  languageCode: string;
  workspaceId?: string;
}): Promise<{ transcript: string; languageCode: string; provider: "sarvam-saaras" | "fallback"; warning?: string }> {
  const { apiKey } = await getSarvamKeyStatus(params.workspaceId);
  if (!apiKey) {
    return {
      transcript: "",
      languageCode: params.languageCode,
      provider: "fallback",
      warning: "SARVAM_API_KEY is not configured.",
    };
  }

  const primaryModel = process.env.SARVAM_STT_MODEL || "saaras:v4";
  let res = await callSarvamStt({
    apiKey,
    file: params.file,
    filename: params.filename,
    model: primaryModel,
    languageCode: params.languageCode || "unknown",
  });

  if (!res.ok && primaryModel !== "saaras:v3") {
    res = await callSarvamStt({
      apiKey,
      file: params.file,
      filename: params.filename,
      model: "saaras:v3",
      languageCode: params.languageCode || "unknown",
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Sarvam STT failed (${res.status}): ${errText.slice(0, 240)}`);
  }

  let data = (await res.json()) as { transcript?: string; language_code?: string };
  let transcript = (data.transcript ?? "").trim();

  // If caller spoke another language (e.g. English while Telugu was selected), retry once with auto-detect
  if (!transcript && params.languageCode && params.languageCode !== "unknown") {
    const retryRes = await callSarvamStt({
      apiKey,
      file: params.file,
      filename: params.filename,
      model: primaryModel,
      languageCode: "unknown",
    });
    if (retryRes.ok) {
      data = (await retryRes.json()) as { transcript?: string; language_code?: string };
      transcript = (data.transcript ?? "").trim();
    }
  }

  return {
    transcript,
    languageCode: data.language_code ?? params.languageCode,
    provider: "sarvam-saaras",
  };
}

export async function sarvamTextToSpeech(params: {
  text: string;
  languageCode: string;
  speaker?: string;
  workspaceId?: string;
}): Promise<{ audioBase64: string; mimeType: string; speaker: string; provider: "sarvam-bulbul-v3" }> {
  const { apiKey } = await getSarvamKeyStatus(params.workspaceId);
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is not configured");
  }
  const meta = LANGUAGE_META[params.languageCode] ?? LANGUAGE_META["hi-IN"];
  const speaker = params.speaker || meta.defaultSpeaker;
  const model = process.env.SARVAM_TTS_MODEL || "bulbul:v3";

  const res = await fetch(`${SARVAM_BASE}/text-to-speech`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": apiKey,
    },
    body: JSON.stringify({
      text: params.text.slice(0, 2400),
      language_code: params.languageCode,
      model,
      speaker,
    }),
    signal: AbortSignal.timeout(25_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Sarvam TTS failed (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as { audios?: string[] };
  const audioBase64 = data.audios?.[0];
  if (!audioBase64) {
    throw new Error("Sarvam TTS returned empty audio array");
  }
  return {
    audioBase64,
    mimeType: "audio/wav",
    speaker,
    provider: "sarvam-bulbul-v3",
  };
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function sarvamChat(params: {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  workspaceId?: string;
}): Promise<{ content: string; model: string; provider: "sarvam-llm" }> {
  const { apiKey } = await getSarvamKeyStatus(params.workspaceId);
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is not configured");
  }

  const model = process.env.SARVAM_CHAT_MODEL || "sarvam-105b-conversations";
  const endpoint = `${SARVAM_BASE}/v2/chat/completions`;

  const callEndpoint = async (url: string, modelName: string) =>
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: modelName,
        messages: params.messages,
        temperature: params.temperature ?? 0.4,
        max_tokens: params.maxTokens ?? 700,
      }),
      signal: AbortSignal.timeout(30_000),
    });

  let res = await callEndpoint(endpoint, model);
  if (res.status === 404 || res.status === 400) {
    res = await callEndpoint(`${SARVAM_BASE}/v1/chat/completions`, "sarvam-m");
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Sarvam Chat failed (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content ?? "";
  return { content, model: data.model ?? model, provider: "sarvam-llm" };
}

export function extractJsonObject<T>(raw: string): T | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

export interface AgentTurnResult {
  reply: string;
  toolCalls: Array<{ name: string; detail: string }>;
  extractedFields: Record<string, string>;
  outcome: "in_progress" | "interested" | "site_visit_booked" | "callback" | "not_interested";
  shouldEndCall: boolean;
  provider: "sarvam-llm" | "local-fallback";
}

export async function runSarvamAgentTurn(params: {
  agent: {
    name: string;
    language_code: string;
    system_prompt: string;
    objectives: string[];
    tools: string[];
    knowledge_base?: string[];
  };
  callerName: string;
  history: Array<{ role: "ai" | "caller"; text: string }>;
  callerText: string;
  callerMetadata?: Record<string, string>;
  workspaceId?: string;
}): Promise<AgentTurnResult> {
  const { apiKey } = await getSarvamKeyStatus(params.workspaceId);
  const langLabel = (LANGUAGE_META[params.agent.language_code] ?? LANGUAGE_META["hi-IN"]).label;

  if (apiKey) {
    try {
      const system = [
        params.agent.system_prompt,
        `Language: Speak naturally in ${langLabel} (${params.agent.language_code}) matching realistic Indian telecalling cadence (polite honorifics like ji/andi/garu/sir as appropriate). Keep replies concise (1–2 short spoken sentences).`,
        `Caller: ${params.callerName}${params.callerMetadata ? ` (${JSON.stringify(params.callerMetadata)})` : ""}`,
        `Objectives: ${params.agent.objectives.join("; ")}`,
        ...(params.agent.knowledge_base?.length
          ? [`Business Knowledge & Facts: ${params.agent.knowledge_base.join(" | ")}`]
          : []),
        `Available mid-call tools: ${params.agent.tools.join(", ")}`,
        `Respond STRICTLY as a JSON object with keys:
{
  "reply": "spoken reply text in ${langLabel}",
  "toolCalls": [{"name": "send_whatsapp|book_calendar|update_crm|transfer_call", "detail": "short description"}],
  "extractedFields": {"key": "value"},
  "outcome": "in_progress|interested|site_visit_booked|callback|not_interested",
  "shouldEndCall": boolean
}`,
      ].join("\n\n");

      const messages: ChatMessage[] = [
        { role: "system", content: system },
        ...params.history.map((h) => ({
          role: (h.role === "ai" ? "assistant" : "user") as "assistant" | "user",
          content: h.text,
        })),
        { role: "user", content: params.callerText },
      ];

      const res = await sarvamChat({
        messages,
        temperature: 0.45,
        maxTokens: 450,
        workspaceId: params.workspaceId,
      });
      const parsed = extractJsonObject<{
        reply?: string;
        toolCalls?: Array<{ name: string; detail: string }>;
        extractedFields?: Record<string, string>;
        outcome?: AgentTurnResult["outcome"];
        shouldEndCall?: boolean;
      }>(res.content);

      if (parsed?.reply) {
        return {
          reply: parsed.reply,
          toolCalls: Array.isArray(parsed.toolCalls) ? parsed.toolCalls : [],
          extractedFields: parsed.extractedFields ?? {},
          outcome: parsed.outcome ?? "in_progress",
          shouldEndCall: Boolean(parsed.shouldEndCall),
          provider: "sarvam-llm",
        };
      }
      const replyMatch = res.content.match(/"reply"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      if (replyMatch?.[1]) {
        return {
          reply: replyMatch[1].replace(/\\"/g, '"').replace(/\\n/g, " ").trim(),
          toolCalls: [],
          extractedFields: {},
          outcome: "in_progress",
          shouldEndCall: false,
          provider: "sarvam-llm",
        };
      }
      if (res.content.trim() && !res.content.trim().startsWith("{")) {
        return {
          reply: res.content.trim().slice(0, 400),
          toolCalls: [],
          extractedFields: {},
          outcome: "in_progress",
          shouldEndCall: false,
          provider: "sarvam-llm",
        };
      }
    } catch (err) {
      console.error("[sarvam] agent turn error, using fallback:", err);
    }
  }

  return buildFallbackTurn(params.agent, params.callerName, params.callerText, params.history.length);
}

function buildFallbackTurn(
  agent: { name: string; language_code: string },
  callerName: string,
  callerText: string,
  turnCount: number,
): AgentTurnResult {
  const lower = callerText.toLowerCase();
  const extracted: Record<string, string> = {};
  const tools: Array<{ name: string; detail: string }> = [];

  const budgetMatch = callerText.match(/(\d+\s*(?:lakh|lac|l|cr|crore|k|thousand))/i);
  if (budgetMatch) extracted.Budget = budgetMatch[1];
  if (lower.includes("2bhk") || lower.includes("3bhk")) {
    extracted.Interest = lower.includes("3bhk") ? "3BHK" : "2BHK";
  }

  if (lower.includes("not interested") || lower.includes("nahi") || lower.includes("no thanks")) {
    return {
      reply:
        agent.language_code === "hi-IN"
          ? `कोई बात नहीं ${callerName} जी, समय देने के लिए धन्यवाद। आपका दिन शुभ हो!`
          : `No problem at all, ${callerName}. Thank you for your time — have a great day!`,
      toolCalls: [{ name: "update_crm", detail: "Tagged as Not Interested" }],
      extractedFields: extracted,
      outcome: "not_interested",
      shouldEndCall: true,
      provider: "local-fallback",
    };
  }

  if (
    lower.includes("saturday") ||
    lower.includes("book") ||
    lower.includes("visit") ||
    lower.includes("whatsapp") ||
    lower.includes("yes") ||
    lower.includes("haan") ||
    turnCount >= 3
  ) {
    tools.push(
      { name: "book_calendar", detail: "Slot booked · Sat, 11:00 AM" },
      { name: "send_whatsapp", detail: "Location & details sent" },
      { name: "update_crm", detail: "Lead qualified & synced" },
    );
    extracted["Booked slot"] = "Sat, 11:00 AM";
    return {
      reply:
        agent.language_code === "hi-IN"
          ? `बढ़िया ${callerName} जी! मैंने Saturday सुबह 11 बजे का slot confirm कर दिया है और WhatsApp पर location भेज दी है।`
          : `Great, ${callerName}! I've confirmed Saturday 11:00 AM and sent the location details on WhatsApp.`,
      toolCalls: tools,
      extractedFields: extracted,
      outcome: "site_visit_booked",
      shouldEndCall: true,
      provider: "local-fallback",
    };
  }

  if (lower.includes("later") || lower.includes("busy") || lower.includes("baad")) {
    tools.push({ name: "update_crm", detail: "Callback scheduled for 5:00 PM" });
    return {
      reply:
        agent.language_code === "hi-IN"
          ? `जी बिल्कुल ${callerName} जी, मैं आज शाम 5 बजे दोबारा call कर लूँगी। धन्यवाद!`
          : `Sure ${callerName}, I'll schedule a callback for 5:00 PM today. Talk soon!`,
      toolCalls: tools,
      extractedFields: extracted,
      outcome: "callback",
      shouldEndCall: true,
      provider: "local-fallback",
    };
  }

  tools.push({ name: "update_crm", detail: "Captured caller preference" });
  return {
    reply:
      agent.language_code === "hi-IN"
        ? `समझ गई ${callerName} जी। क्या इस Saturday सुबह 11 बजे visit या call schedule कर दें? मैं details WhatsApp कर देती हूँ।`
        : `Got it, ${callerName}. Would Saturday at 11:00 AM work to schedule this? I can send the details on WhatsApp right away.`,
    toolCalls: tools,
    extractedFields: extracted,
    outcome: "interested",
    shouldEndCall: false,
    provider: "local-fallback",
  };
}
