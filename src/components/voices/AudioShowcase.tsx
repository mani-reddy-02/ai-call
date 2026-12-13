"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Languages, Pause, PhoneIncoming, PhoneOutgoing, Play, Sparkles } from "lucide-react";
import { CALL_CLIPS, VOICE_INDUSTRIES, VOICE_LANG_TABS, VoiceClip, buildWaveformBars } from "@/data/voices";
import { cx } from "@/components/ui/Primitives";

function formatClock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

const LANG_TO_BCP47: Record<string, string> = {
  hindi: "hi-IN",
  telugu: "te-IN",
  tamil: "ta-IN",
  kannada: "kn-IN",
  malayalam: "ml-IN",
  marathi: "mr-IN",
  english: "en-IN",
};

const VOICE_TO_SARVAM: Record<string, string> = {
  P01: "priya",
  P02: "pooja",
  P06: "kavya",
  P07: "rahul",
  P09: "rohan",
};

const SAMPLE_SCRIPT: Record<string, string> = {
  hindi: "नमस्ते जी! मैं Meera बोल रही हूँ। आपकी enquiry के बारे में दो मिनट बात कर सकते हैं?",
  telugu: "నమస్కారం అండీ! నేను మీరా మాట్లాడుతున్నాను. మీ enquiry గురించి రెండు నిమిషాలు మాట్లాడొచ్చా?",
  tamil: "வணக்கம் சார்! நான் மீரா பேசுகிறேன். உங்கள் enquiry பற்றி இரண்டு நிமிடம் பேசலாமா?",
  kannada: "ನಮಸ್ಕಾರ! ನಾನು ಮೀರಾ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ. ನಿಮ್ಮ enquiry ಬಗ್ಗೆ ಎರಡು ನಿಮಿಷ ಮಾತನಾಡಬಹುದಾ?",
  malayalam: "നമസ്കാരം! ഞാൻ മീരയാണ്. നിങ്ങളുടെ enquiry-യെ കുറിച്ച് രണ്ട് മിനിറ്റ് സംസാരിക്കാമോ?",
  marathi: "नमस्कार जी! मी मीरा बोलतेय. तुमच्या enquiry बद्दल दोन मिनिटे बोलू शकतो का?",
  english: "Hello! This is Meera calling regarding your recent enquiry. Do you have two quick minutes?",
};

/** Synthesize a clean speech-cadence preview WAV locally so playback works 100% offline. */
function buildPreviewWavUrl(clip: VoiceClip): string {
  const sampleRate = 16000;
  const previewSecs = 6;
  const totalSamples = sampleRate * previewSecs;
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, totalSamples * 2, true);

  let seed = 0;
  for (const ch of clip.key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const syllablePhase = (t * 4.2) % 1;
    const pauseGate = Math.sin(t * 1.4) > -0.55 ? 1 : 0.08;
    const env = Math.sin(syllablePhase * Math.PI) * pauseGate;
    const f0 = clip.baseHz * (1 + 0.08 * Math.sin(t * 3.1 + (seed % 7)));
    const sample =
      (0.55 * Math.sin(2 * Math.PI * f0 * t) +
        0.25 * Math.sin(2 * Math.PI * f0 * 2 * t) +
        0.12 * Math.sin(2 * Math.PI * f0 * 3 * t)) *
      env *
      0.22;
    view.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(sample * 32767))), true);
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

export function AudioShowcase({ initialLang = "hindi" }: { initialLang?: string }) {
  const [lang, setLang] = useState(
    VOICE_LANG_TABS.some((t) => t.id === initialLang) ? initialLang : "hindi",
  );
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlsRef = useRef<Map<string, string>>(new Map());
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      audioRef.current?.pause();
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const stopAudio = () => {
    audioRef.current?.pause();
    setPlayingKey(null);
    setProgress(0);
  };

  const togglePlay = async (clip: VoiceClip) => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener("timeupdate", () => {
        const el = audioRef.current;
        if (el && el.duration) setProgress(el.currentTime / el.duration);
      });
      audioRef.current.addEventListener("ended", () => {
        setPlayingKey(null);
        setProgress(0);
      });
    }
    const el = audioRef.current;
    if (playingKey === clip.key) {
      el.pause();
      setPlayingKey(null);
      return;
    }
    let url = blobUrlsRef.current.get(clip.key);
    if (!url) {
      try {
        const ttsRes = await fetch("/api/sarvam/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: SAMPLE_SCRIPT[clip.lang] ?? SAMPLE_SCRIPT.english,
            languageCode: LANG_TO_BCP47[clip.lang] ?? "hi-IN",
            speaker: VOICE_TO_SARVAM[clip.voice] ?? "priya",
          }),
        });
        if (ttsRes.ok) {
          const tts = (await ttsRes.json()) as { audioBase64?: string };
          if (tts.audioBase64) {
            const bin = atob(tts.audioBase64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
          }
        }
      } catch {
        // Fallback below
      }
      if (!url) {
        url = buildPreviewWavUrl(clip);
      }
      blobUrlsRef.current.set(clip.key, url);
    }
    el.src = url;
    setProgress(0);
    el.play()
      .then(() => setPlayingKey(clip.key))
      .catch(() => setPlayingKey(null));
  };

  const scrollCard = (nextIdx: number) => {
    const container = carouselRef.current;
    if (!container) return;
    const clamped = Math.max(0, Math.min(nextIdx, container.children.length - 1));
    const child = container.children[clamped] as HTMLElement | undefined;
    if (child) {
      container.scrollTo({
        left: child.offsetLeft - (container.clientWidth - child.offsetWidth) / 2,
        behavior: "smooth",
      });
    }
  };

  const items = VOICE_INDUSTRIES.map((ind) => ({
    ind,
    clip: CALL_CLIPS.find((c) => c.lang === lang && c.industry === ind.id)!,
  }));

  const activeLangMeta = VOICE_LANG_TABS.find((t) => t.id === lang) ?? VOICE_LANG_TABS[0];

  return (
    <div>
      <div className="flex justify-start mb-5 sm:mb-6">
        <div className="sm:hidden">
          <label className="relative inline-flex items-center gap-2.5 h-12 pl-4 pr-3.5 rounded-full border border-line bg-paper shadow-card text-ink">
            <Languages size={16} className="text-brand-600 shrink-0" />
            <span className="text-[15px] font-semibold">{activeLangMeta.tab}</span>
            {activeLangMeta.tab !== activeLangMeta.name && (
              <span className="text-[13px] text-muted">{activeLangMeta.name}</span>
            )}
            <span className="ml-1 text-[12.5px] text-faint">· {VOICE_LANG_TABS.length} languages</span>
            <ChevronDown size={16} className="text-muted shrink-0" />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => {
                stopAudio();
                setLang(e.target.value);
                setSlideIdx(0);
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              {VOICE_LANG_TABS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tab === t.name ? t.name : `${t.tab} · ${t.name}`}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div
          role="tablist"
          aria-label="Language"
          className="hidden sm:flex items-center gap-1 p-1 rounded-2xl bg-paper border border-line shadow-card max-w-full"
        >
          {VOICE_LANG_TABS.map((t) => {
            const selected = t.id === lang;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={selected}
                type="button"
                onClick={() => {
                  stopAudio();
                  setLang(t.id);
                  setSlideIdx(0);
                }}
                className={cx(
                  "shrink-0 h-9 px-3.5 rounded-xl text-[14px] font-medium transition-colors cursor-pointer",
                  selected ? "bg-ink text-white" : "text-muted hover:text-ink hover:bg-canvas",
                )}
              >
                {t.tab}
              </button>
            );
          })}
        </div>
      </div>

      <div
        ref={carouselRef}
        onScroll={() => {
          const el = carouselRef.current;
          const first = el?.firstElementChild as HTMLElement | null;
          if (!el || !first) return;
          setSlideIdx(Math.round(el.scrollLeft / (first.offsetWidth + 12)));
        }}
        className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 overflow-x-auto sm:overflow-visible snap-x snap-mandatory scroll-none -mx-5 px-5 sm:mx-0 sm:px-0 scroll-px-5"
      >
        {items.map(({ ind, clip }) => {
          const isPlaying = playingKey === clip.key;
          const bars = buildWaveformBars(clip.key, 40);
          return (
            <button
              key={clip.key}
              type="button"
              onClick={() => togglePlay(clip)}
              aria-pressed={isPlaying}
              className={cx(
                "lift group shrink-0 w-[84%] sm:w-auto snap-center text-left rounded-2xl border p-4 cursor-pointer",
                isPlaying
                  ? "border-brand-300 bg-paper shadow-lift"
                  : "border-line bg-paper hover:border-line-2 hover:shadow-card",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="t-eyebrow text-[11px] text-muted">{ind.label}</span>
                <span className="font-mono text-[12px] text-faint">
                  {isPlaying ? formatClock(progress * clip.secs) : formatClock(clip.secs)}
                </span>
              </div>

              <div className="mt-2.5 text-[14.5px] font-medium leading-snug text-ink min-h-[40px]">{ind.job}</div>

              <div className="mt-3 flex items-center gap-2 text-[12.5px] text-muted">
                <span className="grid place-items-center w-6 h-6 rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold">
                  {clip.agent[0]}
                </span>
                <span className="truncate">
                  <span className="text-ink-2 font-medium">{clip.agent}</span> · Voice{" "}
                  <span className="font-mono">{clip.voice}</span>
                </span>
                <span className="ml-auto inline-flex items-center gap-1 shrink-0 rounded-md bg-canvas px-1.5 py-0.5 text-[11px] text-muted">
                  {clip.direction === "inbound" ? <PhoneIncoming size={11} /> : <PhoneOutgoing size={11} />}
                  {clip.direction === "inbound" ? "Inbound" : "Outbound"}
                </span>
              </div>

              <div className="mt-3.5 flex items-center gap-3">
                <span
                  className={cx(
                    "grid place-items-center w-9 h-9 rounded-full shrink-0 transition-colors",
                    isPlaying ? "bg-brand-600 text-white" : "bg-ink text-white group-hover:bg-brand-600",
                  )}
                >
                  {isPlaying ? (
                    <Pause size={14} fill="currentColor" />
                  ) : (
                    <Play size={14} fill="currentColor" className="ml-0.5" />
                  )}
                </span>
                <span className="flex items-center gap-[2px] h-7 flex-1" aria-hidden="true">
                  {bars.map((h, i) => (
                    <span
                      key={i}
                      className={cx(
                        "flex-1 rounded-full transition-colors",
                        isPlaying && i / bars.length <= progress ? "bg-brand-500" : "bg-line-2",
                      )}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sm:hidden mt-4 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous call"
          onClick={() => scrollCard(slideIdx - 1)}
          disabled={slideIdx === 0}
          className="grid place-items-center w-11 h-11 rounded-full border border-line bg-paper text-ink shadow-card disabled:opacity-35"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Calls">
          {items.map(({ ind }, i) => (
            <button
              key={ind.id}
              type="button"
              role="tab"
              aria-selected={i === slideIdx}
              aria-label={ind.label}
              onClick={() => scrollCard(i)}
              className="grid place-items-center w-5 h-10"
            >
              <span
                className={cx(
                  "block h-1.5 rounded-full transition-all duration-300",
                  i === slideIdx ? "w-5 bg-brand-600" : "w-1.5 bg-line-2",
                )}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Next call"
          onClick={() => scrollCard(slideIdx + 1)}
          disabled={slideIdx === items.length - 1}
          className="grid place-items-center w-11 h-11 rounded-full border border-line bg-paper text-ink shadow-card disabled:opacity-35"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <p className="text-[13.5px] text-muted text-center mt-5">
        <Sparkles size={14} className="inline-block align-[-2px] mr-1.5 text-brand-500" />
        <span className="font-medium text-ink-2">Fun fact:</span> both sides of these calls are AI. The “customer” is an
        LeadUp voice too.
      </p>
    </div>
  );
}
