"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Loader2,
  Megaphone,
  Mic,
  PhoneCall,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { type MicSession, startPcmMicRecorder } from "@/lib/browserMic";
import { LANGUAGE_META } from "@/lib/sarvamConstants";
import { Chip, btnClass, cx } from "@/components/ui/Primitives";

export interface TrainedAgent {
  id: string;
  slug: string;
  name: string;
  language_code: string;
  speaker: string;
  voice_tier: "standard" | "premium";
  channel: string;
  system_prompt: string;
  greeting: string;
  objectives_json: string;
  tools_json: string;
  knowledge_base?: string[];
  lead_secret: string;
  webhook_url: string;
  status: string;
}

interface FollowUpQuestion {
  id: string;
  fact: string;
  prompt: string;
  options: string[];
}

export function VoiceAgentTrainer({
  existingAgent,
  onAgentReady,
  onTestCall,
  onLaunchCampaign,
  onClose,
}: {
  existingAgent?: TrainedAgent | null;
  onAgentReady: (agent: TrainedAgent) => Promise<void> | void;
  onTestCall: (agentId: string) => void;
  onLaunchCampaign: (agentId: string, name: string, contactsText: string) => Promise<void>;
  onClose?: () => void;
}) {
  const { authFetch } = useAuth();
  const [step, setStep] = useState<"speak" | "questions" | "ready">("speak");
  const [micState, setMicState] = useState<"idle" | "recording" | "transcribing">("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [detectedLang, setDetectedLang] = useState(existingAgent?.language_code || "hi-IN");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<FollowUpQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Array<{ fact: string; prompt: string; answer: string }>>([]);

  const [createdAgent, setCreatedAgent] = useState<TrainedAgent | null>(null);
  const [numbersText, setNumbersText] = useState("");
  const [campaignBusy, setCampaignBusy] = useState(false);

  const recRef = useRef<MicSession | null>(null);

  useEffect(() => {
    return () => {
      recRef.current?.cancel();
    };
  }, []);

  const toggleRecord = async (target: "main" | "question") => {
    setError(null);
    if (micState === "recording") {
      setMicState("transcribing");
      try {
        const rec = recRef.current;
        recRef.current = null;
        if (!rec) return;
        const wavChunks = await rec.stop();
        const form = new FormData();
        wavChunks.forEach((chunk, i) => form.append("files", chunk, `train-${i}.wav`));
        const res = await authFetch("/api/agents/voice-train", { method: "POST", body: form });
        const data = (await res.json()) as {
          transcript?: string;
          detectedLanguageCode?: string;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || "Could not transcribe voice.");
        const text = (data.transcript || "").trim();
        if (!text) throw new Error("No speech detected — please try again.");

        if (target === "main") {
          setTranscript((prev) => (prev ? `${prev} ${text}` : text));
          if (data.detectedLanguageCode) setDetectedLang(data.detectedLanguageCode);
        } else {
          submitQuestionAnswer(text);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Microphone capture failed.");
      } finally {
        setMicState("idle");
        setElapsedSec(0);
      }
      return;
    }

    try {
      setElapsedSec(0);
      recRef.current = await startPcmMicRecorder({
        onElapsedSec: (s) => setElapsedSec(s),
      });
      setMicState("recording");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setError(
        msg === "mic-denied"
          ? "Microphone permission denied. Allow mic access or type below."
          : "Microphone unavailable in this browser. Type your instructions below.",
      );
    }
  };

  const analyzeOrUpdate = async (skipQuestions = false) => {
    const clean = transcript.trim();
    if (clean.length < 4) {
      setError("Speak into the microphone (or type a short description) first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch("/api/agents/voice-train", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: existingAgent ? "update" : "analyze",
          transcript: clean,
          detectedLanguageCode: detectedLang,
          skipQuestions,
          existingAgentId: existingAgent?.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process instructions");

      if (data.needsFollowUp && Array.isArray(data.questions) && data.questions.length > 0) {
        setQuestions(data.questions);
        setQIdx(0);
        setAnswers([]);
        setStep("questions");
      } else if (data.agent) {
        setCreatedAgent(data.agent);
        setStep("ready");
        await onAgentReady(data.agent);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not train agent");
    } finally {
      setBusy(false);
    }
  };

  const createWithAnswers = async (finalAnswers: Array<{ fact: string; prompt: string; answer: string }>) => {
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch("/api/agents/voice-train", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          transcript: transcript.trim(),
          detectedLanguageCode: detectedLang,
          answers: finalAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create agent");
      setCreatedAgent(data.agent);
      setStep("ready");
      await onAgentReady(data.agent);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Creation failed");
    } finally {
      setBusy(false);
    }
  };

  const submitQuestionAnswer = (answerText: string) => {
    const q = questions[qIdx];
    if (!q) return;
    const next = [...answers.filter((a) => a.fact !== q.fact), { fact: q.fact, prompt: q.prompt, answer: answerText }];
    setAnswers(next);
    if (qIdx + 1 >= questions.length) {
      void createWithAnswers(next);
    } else {
      setQIdx(qIdx + 1);
    }
  };

  const handleQuickCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdAgent || !numbersText.trim()) return;
    setCampaignBusy(true);
    try {
      await onLaunchCampaign(createdAgent.id, `${createdAgent.name} · Voice Campaign`, numbersText);
      setNumbersText("");
    } finally {
      setCampaignBusy(false);
    }
  };

  const langLabel = (LANGUAGE_META[detectedLang] ?? LANGUAGE_META["hi-IN"]).label;

  return (
    <div className="rounded-[22px] p-6 sm:p-8 bg-stage text-white shadow-stage border border-[#2D2B27] relative overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[12px] font-medium text-brand-200">
            <Sparkles size={13} /> {existingAgent ? `Train ${existingAgent.name} by Voice` : "Voice-Guided Setup · Any Language"}
          </div>
          <h2 className="mt-3 text-[24px] sm:text-[30px] font-bold tracking-tight">
            {step === "speak"
              ? existingAgent
                ? `Tell ${existingAgent.name} what to learn or change`
                : "Just speak what you want your AI caller to do"
              : step === "questions"
                ? "Quick follow-up so your agent sounds sharp"
                : `${createdAgent?.name} is trained and ready to call`}
          </h2>
          <p className="mt-1.5 text-[14.5px] text-white/70 max-w-[680px]">
            {step === "speak"
              ? "Speak in Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, or English. Example: “Call property leads, tell them about our 2BHK & 3BHK flats starting ₹65L, and book site visits.”"
              : step === "questions"
                ? "Tap an option or click the microphone to answer by voice."
                : "Test a live call right now or paste phone numbers to start calling."}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice trainer"
            className="grid place-items-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2.5 text-[13.5px] text-rose-100">
          {error}
        </div>
      )}

      {step === "speak" && (
        <div className="mt-6 grid gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={micState === "transcribing" || busy}
              onClick={() => void toggleRecord("main")}
              className={cx(
                "inline-flex items-center gap-2.5 h-12 px-6 rounded-full font-semibold text-[15px] transition-all cursor-pointer",
                micState === "recording"
                  ? "bg-rose-500 hover:bg-rose-600 text-white ring-4 ring-rose-400/30"
                  : "bg-white text-ink hover:bg-brand-50",
              )}
            >
              {micState === "recording" ? (
                <>
                  <Square size={16} fill="currentColor" /> Stop recording ({elapsedSec}s)
                </>
              ) : micState === "transcribing" ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Listening &amp; detecting language…
                </>
              ) : (
                <>
                  <Mic size={17} /> Speak in any language
                </>
              )}
            </button>

            {transcript && (
              <Chip className="bg-white/15 text-white border-white/20">Detected: {langLabel}</Chip>
            )}
          </div>

          <textarea
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Your spoken words will appear here (or you can type directly)..."
            className="w-full rounded-2xl bg-white/[0.08] border border-white/15 px-4 py-3 text-[15px] text-white placeholder:text-white/40 outline-none focus:border-brand-300"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy || micState !== "idle" || transcript.trim().length < 4}
              onClick={() => void analyzeOrUpdate(false)}
              className={btnClass("brand", "lg", "rounded-full px-6")}
            >
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Training agent…
                </>
              ) : existingAgent ? (
                "Update Agent by Voice"
              ) : (
                "Train & Build Agent"
              )}
            </button>
          </div>
        </div>
      )}

      {step === "questions" && questions[qIdx] && (
        <div className="mt-6 rounded-2xl bg-white/[0.07] border border-white/15 p-5 grid gap-4">
          <div className="flex items-center justify-between text-[12px] text-white/60">
            <span>
              Question {qIdx + 1} of {questions.length}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void createWithAnswers(answers)}
              className="underline hover:text-white cursor-pointer"
            >
              Skip &amp; Create Now
            </button>
          </div>

          <div className="text-[18px] font-semibold">{questions[qIdx].prompt}</div>

          <div className="flex flex-wrap gap-2">
            {questions[qIdx].options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={busy}
                onClick={() => submitQuestionAnswer(opt)}
                className="rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2 text-[13.5px] font-medium text-white cursor-pointer transition-colors"
              >
                {opt}
              </button>
            ))}

            <button
              type="button"
              disabled={busy || micState === "transcribing"}
              onClick={() => void toggleRecord("question")}
              className={cx(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-semibold cursor-pointer",
                micState === "recording" ? "bg-rose-500 text-white" : "bg-white text-ink hover:bg-brand-50",
              )}
            >
              {micState === "recording" ? (
                <>
                  <Square size={13} fill="currentColor" /> Stop ({elapsedSec}s)
                </>
              ) : micState === "transcribing" ? (
                <>
                  <Loader2 size={13} className="animate-spin" /> Transcribing…
                </>
              ) : (
                <>
                  <Mic size={14} /> Answer by voice
                </>
              )}
            </button>
          </div>

          {busy && (
            <div className="flex items-center gap-2 text-[13.5px] text-brand-200">
              <Loader2 size={15} className="animate-spin" /> Building your AI telecaller in Firestore…
            </div>
          )}
        </div>
      )}

      {step === "ready" && createdAgent && (
        <div className="mt-6 grid lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-white/[0.08] border border-white/15 p-5 grid gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center w-8 h-8 rounded-full bg-ok text-white">
                  <Check size={16} strokeWidth={3} />
                </span>
                <div>
                  <div className="font-semibold text-[16px]">{createdAgent.name}</div>
                  <div className="text-[12px] text-white/60">
                    {(LANGUAGE_META[createdAgent.language_code] ?? LANGUAGE_META["hi-IN"]).label} · {createdAgent.speaker}
                  </div>
                </div>
              </div>
              <Chip className="bg-ok/20 text-[#7FE0B5] border-ok/30">Active</Chip>
            </div>

            <div className="rounded-xl bg-black/25 border border-white/10 p-3 text-[13px] text-white/90">
              <span className="text-white/50 text-[11px] uppercase block mb-1">Opening Greeting</span>
              “{createdAgent.greeting}”
            </div>

            <button
              type="button"
              onClick={() => onTestCall(createdAgent.id)}
              className="inline-flex items-center justify-center gap-2 h-11 rounded-full bg-white text-ink font-semibold text-[14px] hover:bg-brand-50 cursor-pointer"
            >
              <PhoneCall size={15} /> Test Call Now
            </button>
          </div>

          <form
            onSubmit={handleQuickCampaign}
            className="rounded-2xl bg-white/[0.08] border border-white/15 p-5 grid gap-3"
          >
            <div className="flex items-center gap-2 text-[15px] font-semibold">
              <Megaphone size={16} className="text-brand-300" /> Add Numbers to Call
            </div>
            <textarea
              rows={3}
              required
              value={numbersText}
              onChange={(e) => setNumbersText(e.target.value)}
              placeholder={"Name, +9198XXXXXXXX, 2BHK Enquiry\nName 2, +9198XXXXXXXX, 3BHK Enquiry"}
              className="w-full rounded-xl bg-black/25 border border-white/15 px-3 py-2 text-[13px] font-mono text-white placeholder:text-white/40 outline-none"
            />
            <button
              type="submit"
              disabled={campaignBusy || !numbersText.trim()}
              className={btnClass("brand", "md", "rounded-full")}
            >
              {campaignBusy ? <Loader2 size={14} className="animate-spin" /> : "Launch Call List"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
