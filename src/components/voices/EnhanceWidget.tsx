"use client";

import React, { useState } from "react";
import { Sparkles, WandSparkles } from "lucide-react";
import { ENHANCE_SAMPLES } from "@/data/languages";
import { cx } from "@/components/ui/Primitives";

export function EnhanceWidget() {
  const [idx, setIdx] = useState(0);
  const [enhanced, setEnhanced] = useState(true);
  const item = ENHANCE_SAMPLES[idx];

  return (
    <div className="rounded-[28px] border border-line bg-paper shadow-lift overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-line bg-canvas/60">
        <div role="tablist" aria-label="Language" className="flex items-center gap-1 p-1 rounded-xl bg-paper border border-line">
          {ENHANCE_SAMPLES.map((s, i) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={i === idx}
              type="button"
              onClick={() => setIdx(i)}
              className={cx(
                "h-8 px-3 rounded-lg text-[13.5px] font-medium transition-colors cursor-pointer",
                i === idx ? "bg-ink text-white" : "text-muted hover:text-ink",
              )}
            >
              {s.tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setEnhanced((v) => !v)}
          aria-pressed={enhanced}
          className={cx(
            "inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13.5px] font-semibold transition-colors cursor-pointer",
            enhanced ? "text-white" : "bg-paper border border-line text-ink-2 hover:border-brand-300",
          )}
          style={
            enhanced
              ? {
                  background: "linear-gradient(135deg,#7C5CFF,#5B3BE0)",
                  boxShadow: "0 8px 18px -8px rgba(91,59,224,0.7)",
                }
              : undefined
          }
        >
          <WandSparkles size={15} /> {enhanced ? "Enhanced" : "Enhance"}
        </button>
      </div>

      <div className="p-5 sm:p-7">
        <div className="t-eyebrow text-[10.5px] text-faint mb-2">
          {enhanced ? "After Enhance" : "Your script line"}
        </div>
        <p className="text-[19px] sm:text-[22px] leading-snug tracking-tight text-ink min-h-[64px]">
          {enhanced
            ? item.after.map((part, i) =>
                typeof part === "string" ? (
                  <span key={i}>{part}</span>
                ) : (
                  <mark key={i} className="bg-brand-100 text-brand-800 rounded-md px-1 font-medium">
                    {part.add}
                  </mark>
                ),
              )
            : item.before}
        </p>

        <div className="mt-6 pt-5 border-t border-line">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-2 mb-3">
            <Sparkles size={14} className="text-brand-500" /> Rules Enhance applies in {item.tab}
          </div>
          <ul className="flex flex-wrap gap-2">
            {[...item.rules, "Money in lakh & crore", "Dates said the local way"].map((rule) => (
              <li
                key={rule}
                className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-[13px] text-brand-800"
              >
                {rule}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
