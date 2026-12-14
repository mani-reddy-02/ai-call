"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Globe,
  Loader2,
  Mic,
  PhoneCall,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { BUILDER_LANGUAGES, HERO_PLACEHOLDERS, HERO_TRY_PRESETS } from "@/data/languages";
import { type MicSession, startPcmMicRecorder } from "@/lib/browserMic";
import { useAuth } from "@/components/auth/AuthProvider";
import { Chip, btnClass, cx } from "@/components/ui/Primitives";

interface Question {
  id: string;
  fact: string;
  prompt: string;
  options: string[];
}

interface KnownFact {
  fact: string;
  value: string;
}

interface AgentDraft {
  agentId?: string;
  slug?: string;
  agentName: string;
  voiceId: string;
  language: string;
  channel: string;
  tier: string;
  ratePerMin: string;
  greeting: string;
  objectives: string[];
  tools: string[];
  sampleReply: string;
}

type BuilderPhase = null | "asking" | "questions" | "drafting" | "ready" | "failed";

export function HeroBuilder({
  selectedChannel,
}: {
  selectedChannel: "instant" | "campaigns" | "inbound" | null;
}) {
  const { user, authFetch } = useAuth();
  const [langCode, setLangCode] = useState("hi-IN");
  const [brief, setBrief] = useState("");
  const [focused, setFocused] = useState(false);
  const [phIdx, setPhIdx] = useState(0);
  const [phText, setPhText] = useState(HERO_PLACEHOLDERS[0]);
  const [phMode, setPhMode] = useState<"type" | "hold" | "delete">("hold");

  const [err, setErr] = useState<string | null>(null);
  const [phase, setPhase] = useState<BuilderPhase>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [known, setKnown] = useState<KnownFact[]>([]);
  const [answers, setAnswers] = useState<Array<{ fact: string; answer: string }>>([]);
  const [qStep, setQStep] = useState(0);
  const [draft, setDraft] = useState<AgentDraft | null>(null);
  const [draftToken, setDraftToken] = useState<string | null>(null);

  const [voiceState, setVoiceState] = useState<"idle" | "recording" | "working">("idle");
  const [recordingSec, setRecordingSec] = useState(0);
  const recorderRef = useRef<MicSession | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const currentLang = BUILDER_LANGUAGES.find((l) => l.code === langCode) ?? BUILDER_LANGUAGES[0];

  useEffect(() => {
    if (brief || focused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const full = HERO_PLACEHOLDERS[phIdx];
    let timer: ReturnType<typeof setTimeout>;
    if (phMode === "hold") {
      timer = setTimeout(() => setPhMode("delete"), 2600);
    } else if (phMode === "delete") {
      timer = phText.length
        ? setTimeout(() => setPhText((t) => t.slice(0, -1)), 16)
        : setTimeout(() => {
            setPhIdx((i) => (i + 1) % HERO_PLACEHOLDERS.length);
            setPhMode("type");
          }, 250);
    } else {
      timer =
        phText.length < full.length
          ? setTimeout(() => setPhText(full.slice(0, phText.length + 1)), 34)
          : setTimeout(() => setPhMode("hold"), 0);
    }
    return () => clearTimeout(timer);
  }, [brief, focused, phIdx, phMode, phText]);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, Math.round(0.4 * window.innerHeight))}px`;
  }, [brief]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
    };
  }, []);

  const generateDraft = async (
    nextBrief: string,
    nextAnswers: Array<{ fact: string; answer: string }>,
    nextKnown: KnownFact[],
  ) => {
    setErr(null);
    setPhase("drafting");
    try {
      const res = await authFetch("/api/public/handoff/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: nextBrief,
          channel: selectedChannel ?? "instant",
          language: langCode,
          answers: nextAnswers.filter((a) => a.answer.trim()),
          known: nextKnown,
        }),
      });
      if (!res.ok) throw new Error("Couldn't build draft right now.");
      const data = await res.json();
      setDraft(data.draft);
      setDraftToken(data.token);
      setPhase("ready");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Draft failed");
      setPhase("failed");
    }
  };

  const handleBuild = async () => {
    const trimmed = brief.trim();
    if (trimmed.length < 8) {
      setErr("Describe the calls in a sentence or two first.");
      textareaRef.current?.focus();
      return;
    }
    setErr(null);
    setPhase("asking");
    try {
      const res = await authFetch("/api/public/handoff/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brief: trimmed.slice(0, 1500),
          channel: selectedChannel ?? "instant",
          language: langCode,
          kinds: ["choice", "multi", "text"],
        }),
      });
      const data = res.ok ? await res.json() : { questions: [], known: [] };
      const qs: Question[] = data.questions ?? [];
      const kn: KnownFact[] = data.known ?? [];
      setQuestions(qs);
      setKnown(kn);
      setAnswers([]);
      setQStep(0);
      if (qs.length > 0) {
        setPhase("questions");
      } else {
        await generateDraft(trimmed, [], kn);
      }
    } catch {
      await generateDraft(trimmed, [], []);
    }
  };

  const handleAnswer = (answerText: string) => {
    const q = questions[qStep];
    if (!q) return;
    const next = [...answers.filter((a) => a.fact !== q.fact), ...(answerText ? [{ fact: q.fact, answer: answerText }] : [])];
    setAnswers(next);
    if (qStep + 1 >= questions.length) {
      void generateDraft(brief.trim(), next, known);
    } else {
      setQStep(qStep + 1);
    }
  };

  const toggleVoiceInput = async () => {
    setErr(null);
    if (voiceState === "recording") {
      setVoiceState("working");
      try {
        const rec = recorderRef.current;
        recorderRef.current = null;
        if (!rec) return;
        const wavChunks = await rec.stop();
        const form = new FormData();
        wavChunks.forEach((chunk, i) => form.append("files", chunk, `voice-${i}.wav`));
        form.append("language", langCode);
        const res = await authFetch("/api/public/handoff/voice", { method: "POST", body: form });
        const data = (await res.json()) as { transcript?: string; detail?: string; empty?: boolean };
        if (!res.ok) {
          throw new Error(data.detail || "Voice transcription failed");
        }
        if (data.empty || !data.transcript?.trim()) {
          setErr("Didn't catch any speech — check your microphone and try speaking again.");
        } else {
          const text = data.transcript.trim();
          setBrief((prev) => (prev ? `${prev.trim()} ${text}` : text));
        }
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Could not process voice clip.");
      } finally {
        setVoiceState("idle");
        setRecordingSec(0);
      }
      return;
    }

    try {
      setRecordingSec(0);
      const rec = await startPcmMicRecorder({
        onElapsedSec: (sec) => setRecordingSec(sec),
      });
      recorderRef.current = rec;
      setVoiceState("recording");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg === "mic-denied") {
        setErr("Allow the microphone to describe it by voice, or type it instead.");
      } else if (msg === "mic-unsupported") {
        setErr("This browser can't record audio here. Please type it instead.");
      } else {
        setErr("Could not access microphone.");
      }
    }
  };

  const resetBuilder = () => {
    setPhase(null);
    setErr(null);
    setDraft(null);
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  return (
    <div id="build" className="mt-8 rounded-[28px] p-1.5 shadow-stage bg-paper border border-line">
      <div
        className="relative overflow-hidden rounded-[22px] text-white p-5 sm:p-7"
        style={{
          background: "radial-gradient(130% 140% at 0% 0%, #2C1B53 0%, #1B1031 58%, #0E0820 100%)",
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-[15%] w-[420px] h-[420px] rounded-full opacity-25"
          style={{ background: "radial-gradient(closest-side, #9B72F0, transparent)" }}
        />

        {phase === null ? (
          <div className="relative flex flex-col">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[19px] sm:text-[21px] font-semibold tracking-tight">
              <label htmlFor="brief">What should your AI telecaller do?</label>
              <span className="relative inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-brand-300 hover:bg-white/10 transition-colors">
                <span aria-hidden="true" className="inline-flex items-center gap-1">
                  <span className="text-white/50 font-normal">in</span> {currentLang.label}{" "}
                  <ChevronDown size={16} />
                </span>
                <select
                  aria-label="Language of the calls"
                  value={langCode}
                  onChange={(e) => setLangCode(e.target.value)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-ink"
                >
                  {BUILDER_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </span>
            </div>

            <div className="relative mt-4 rounded-2xl bg-white/[0.07] border border-white/12 focus-within:border-brand-400 focus-within:bg-white/[0.09] transition-colors">
              <textarea
                id="brief"
                ref={textareaRef}
                value={brief}
                onChange={(e) => {
                  setBrief(e.target.value);
                  setErr(null);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                maxLength={1500}
                rows={3}
                placeholder={phText}
                className="block w-full resize-none min-h-[7.5rem] sm:min-h-[8.5rem] scroll-none rounded-2xl bg-transparent px-4 py-3.5 text-[15.5px] sm:text-[16px] leading-relaxed text-white placeholder:text-white/40 outline-none"
              />
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[12.5px]">
              <span className="text-white/45 mr-1">Try:</span>
              {HERO_TRY_PRESETS.map((preset) => (
                <button
                  key={preset.chip}
                  type="button"
                  onClick={() => {
                    setBrief(preset.job);
                    setErr(null);
                  }}
                  className="rounded-full border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] px-3 py-1 text-white/85 transition-colors cursor-pointer"
                >
                  {preset.chip}
                </button>
              ))}
            </div>

            {err && <p className="mt-3 text-[13px] text-[#ff9aa2]">{err}</p>}

            <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => void toggleVoiceInput()}
                disabled={voiceState === "working"}
                className={cx(
                  "flex items-center gap-3 rounded-2xl border px-3.5 py-2 text-left transition-colors cursor-pointer",
                  voiceState === "recording"
                    ? "border-[#E5484D] bg-[#E5484D]/15"
                    : "border-white/15 bg-white/[0.05] hover:bg-white/[0.10]",
                )}
              >
                <span
                  className={cx(
                    "relative grid place-items-center w-9 h-9 rounded-full shrink-0",
                    voiceState === "recording" ? "bg-[#E5484D] text-white" : "bg-brand-500 text-white",
                  )}
                >
                  {voiceState === "working" ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : voiceState === "recording" ? (
                    <Square size={14} fill="currentColor" />
                  ) : (
                    <Mic size={16} />
                  )}
                </span>
                <span>
                  <span className="block text-[13.5px] font-semibold text-white">
                    {voiceState === "recording"
                      ? `Listening (${recordingSec}s)… click to stop`
                      : voiceState === "working"
                        ? "Transcribing with Sarvam AI…"
                        : "Describe it by voice"}
                  </span>
                  <span className="block text-[11.5px] text-white/55">Speak in your language. We’ll write it up.</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleBuild()}
                className={btnClass("secondary", "lg", "rounded-full font-semibold px-6")}
              >
                Build my employee <ArrowRight size={16} />
              </button>
            </div>
          </div>
        ) : phase === "asking" || phase === "drafting" ? (
          <div className="relative py-12 text-center">
            <Loader2 size={28} className="animate-spin mx-auto text-brand-300" />
            <p className="mt-3 text-[16px] font-medium text-white">
              {phase === "asking" ? "Understanding your call workflow…" : "Generating your AI employee draft…"}
            </p>
            <p className="mt-1 text-[13px] text-white/55">Language: {currentLang.label}</p>
          </div>
        ) : phase === "questions" && questions[qStep] ? (
          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <span className="t-eyebrow text-brand-300">
                Question {qStep + 1} of {questions.length}
              </span>
              <div className="flex items-center gap-3 text-[12.5px]">
                <button
                  type="button"
                  onClick={() => void generateDraft(brief.trim(), answers, known)}
                  className="text-white/60 hover:text-white cursor-pointer"
                >
                  Skip &amp; build draft
                </button>
                <button type="button" onClick={resetBuilder} className="text-white/60 hover:text-white cursor-pointer">
                  Edit brief
                </button>
              </div>
            </div>

            <h3 className="mt-3 text-[20px] sm:text-[22px] font-semibold text-white">{questions[qStep].prompt}</h3>

            <div className="mt-4 grid sm:grid-cols-2 gap-2.5">
              {questions[qStep].options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(opt)}
                  className="rounded-xl border border-white/15 bg-white/[0.06] hover:bg-brand-500/30 hover:border-brand-300 px-4 py-3 text-left text-[14px] font-medium text-white transition-colors cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>

            {qStep > 0 && (
              <button
                type="button"
                onClick={() => setQStep((s) => Math.max(0, s - 1))}
                className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-white/65 hover:text-white cursor-pointer"
              >
                <ArrowLeft size={14} /> Back
              </button>
            )}
          </div>
        ) : phase === "ready" && draft ? (
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="grid place-items-center w-9 h-9 rounded-full bg-ok/20 text-[#7FE0B5]">
                  <Sparkles size={16} />
                </span>
                <div>
                  <div className="text-[16px] font-semibold text-white">
                    {draft.agentName} · Ready in {draft.language}
                  </div>
                  <div className="text-[12px] text-white/55">
                    Voice {draft.voiceId} · {draft.tier} ({draft.ratePerMin}) · Draft {draftToken}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={resetBuilder}
                className="rounded-full border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] px-3.5 py-1.5 text-[12.5px] font-medium text-white cursor-pointer"
              >
                Edit brief
              </button>
            </div>

            <div className="mt-4 grid lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-black/25 border border-white/10 p-4">
                <div className="t-eyebrow text-[10.5px] text-brand-300">Opening line</div>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-white">{draft.greeting}</p>
                <div className="t-eyebrow text-[10.5px] text-white/45 mt-4">Call objectives</div>
                <ul className="mt-2 grid gap-1.5 text-[13px] text-white/80">
                  {draft.objectives.map((obj) => (
                    <li key={obj} className="flex items-start gap-2">
                      <Check size={14} className="text-ok shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl bg-black/25 border border-white/10 p-4 flex flex-col justify-between">
                <div>
                  <div className="t-eyebrow text-[10.5px] text-gold-300">Mid-call actions &amp; tools</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {draft.tools.map((tool) => (
                      <Chip key={tool} className="bg-white/10 text-white border-white/15">
                        {tool}
                      </Chip>
                    ))}
                  </div>
                  <div className="mt-4 rounded-xl bg-white/[0.06] border border-white/10 p-3 text-[12.5px] text-white/80">
                    <div className="flex items-center gap-1.5 text-[#7FE0B5] font-medium mb-1">
                      <Volume2 size={13} /> Sample AI response
                    </div>
                    {draft.sampleReply}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <span className="text-[12px] text-white/55 inline-flex items-center gap-1.5">
                    <Globe size={13} />{" "}
                    {draft.agentId ? `Saved to workspace (${draft.slug ?? draftToken})` : `Draft ready (${draftToken})`}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="#hear"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 text-white px-3.5 py-2 text-[12.5px] font-medium hover:bg-white/10 transition-colors"
                    >
                      Samples
                    </a>
                    <a
                      href={user ? (draft.agentId ? `/app?agent=${draft.agentId}` : "/app") : "/register"}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white text-ink px-4 py-2 text-[13px] font-semibold hover:bg-brand-50 transition-colors"
                    >
                      <PhoneCall size={14} /> {user ? "Open & test with Sarvam AI" : "Sign up & launch"}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative py-8 text-center">
            <p className="text-[15px] text-[#ff9aa2]">{err ?? "Could not build draft."}</p>
            <button
              type="button"
              onClick={resetBuilder}
              className="mt-4 rounded-full bg-white text-ink px-4 py-2 text-[13px] font-semibold cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
