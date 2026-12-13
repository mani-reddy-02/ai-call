"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { PRICING_FAQS } from "@/data/pricing";
import { cx } from "@/components/ui/Primitives";

export function ChannelLineSimulator() {
  const [channels, setChannels] = useState(3);
  const hoursFor1000 = Math.max(1, Math.round(18 / channels));
  const monthly = channels * 649;

  return (
    <div className="rounded-[24px] border border-line bg-paper shadow-lift p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="t-eyebrow text-brand-600">What&apos;s a channel?</div>
          <h3 className="mt-1.5 text-[22px] sm:text-[26px] font-semibold tracking-tight">
            One channel = one call at a time.
          </h3>
          <p className="mt-1 text-[14.5px] text-muted max-w-[460px]">
            Your number comes with one line. Add channels to talk to more people at once, on the same number.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-full border border-line bg-canvas p-1.5">
          <button
            type="button"
            aria-label="Fewer channels"
            onClick={() => setChannels((c) => Math.max(1, c - 1))}
            disabled={channels <= 1}
            className="grid place-items-center w-9 h-9 rounded-full bg-paper border border-line text-ink disabled:opacity-40 cursor-pointer"
          >
            <Minus size={15} />
          </button>
          <span className="px-2 text-[14px] font-semibold tabular-nums">
            {channels} {channels === 1 ? "channel" : "channels"}
          </span>
          <button
            type="button"
            aria-label="More channels"
            onClick={() => setChannels((c) => Math.min(8, c + 1))}
            disabled={channels >= 8}
            className="grid place-items-center w-9 h-9 rounded-full bg-paper border border-line text-ink disabled:opacity-40 cursor-pointer"
          >
            <Plus size={15} />
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-canvas/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[13px]">
          <span className="font-mono font-medium text-ink">+91 80••• ••214 · your number</span>
          <span className="text-brand-700 font-semibold">
            = {channels} {channels === 1 ? "call" : "calls"} at the same time
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {Array.from({ length: 8 }, (_, idx) => {
            const lineNum = idx + 1;
            const active = lineNum <= channels;
            return (
              <button
                key={lineNum}
                type="button"
                onClick={() => setChannels(lineNum)}
                className={cx(
                  "rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer",
                  active
                    ? "border-brand-300 bg-paper shadow-card"
                    : "border-dashed border-line-2 bg-transparent text-faint hover:border-brand-300",
                )}
              >
                <div className="text-[12px] font-semibold text-ink">Line {lineNum}</div>
                <div className={cx("text-[11.5px] mt-0.5", active ? "text-ok font-medium" : "text-faint")}>
                  {active ? "On a call" : "Add"}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3 text-[13.5px]">
          <span className="text-ink-2">
            A 1,000-contact list takes <strong className="text-ink">~{hoursFor1000} hrs</strong>
          </span>
          <span className="font-semibold text-ink">
            Number + channels / month: <span className="font-mono text-brand-700">₹{monthly.toLocaleString("en-IN")}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function MonthlyCostEstimator() {
  const [calls, setCalls] = useState(2000);
  const [avgMin, setAvgMin] = useState(1.5);
  const [tier, setTier] = useState<"standard" | "premium">("standard");

  const rate = tier === "standard" ? 5 : 6.8;
  const talkCost = Math.round(calls * avgMin * rate);
  const total = talkCost + 649;
  const perCall = Math.round(total / calls);

  return (
    <div className="rounded-[24px] border border-line bg-paper shadow-lift p-5 sm:p-7 grid lg:grid-cols-[1.2fr_1fr] gap-6 items-center">
      <div className="grid gap-5">
        <div>
          <div className="flex items-center justify-between text-[14px] font-medium mb-2">
            <label htmlFor="calc-calls">Connected calls per month</label>
            <span className="font-mono font-semibold text-ink">{calls.toLocaleString("en-IN")}</span>
          </div>
          <input
            id="calc-calls"
            type="range"
            min={200}
            max={20000}
            step={200}
            value={calls}
            onChange={(e) => setCalls(Number(e.target.value))}
            className="w-full accent-brand-600 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[14px] font-medium mb-2">
            <label htmlFor="calc-mins">Average minutes per call</label>
            <span className="font-mono font-semibold text-ink">{avgMin.toFixed(1)}</span>
          </div>
          <input
            id="calc-mins"
            type="range"
            min={0.5}
            max={5}
            step={0.5}
            value={avgMin}
            onChange={(e) => setAvgMin(Number(e.target.value))}
            className="w-full accent-brand-600 cursor-pointer"
          />
        </div>

        <div>
          <div className="text-[14px] font-medium mb-2">Voice tier</div>
          <div role="radiogroup" aria-label="Voice tier" className="grid grid-cols-2 gap-2.5">
            {[
              { id: "standard", label: "Standard ₹5/min" },
              { id: "premium", label: "Premium ₹6.8/min" },
            ].map((item) => {
              const selected = tier === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTier(item.id as "standard" | "premium")}
                  className={cx(
                    "rounded-xl border px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors cursor-pointer",
                    selected
                      ? "border-brand-600 bg-brand-50 text-brand-800"
                      : "border-line bg-paper text-ink-2 hover:bg-canvas",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div
        className="rounded-2xl p-5 sm:p-6 text-white"
        style={{ background: "radial-gradient(130% 140% at 0% 0%, #2C1B53 0%, #1B1031 65%, #0E0820 100%)" }}
      >
        <div className="text-[12.5px] text-white/60">Estimated per month</div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-[34px] font-semibold tracking-tight font-mono">
            ₹{total.toLocaleString("en-IN")}
          </span>
          <span className="text-[13px] text-white/60">+ GST</span>
        </div>

        <dl className="mt-5 grid gap-2.5 border-t border-white/10 pt-4 text-[13.5px]">
          <div className="flex justify-between">
            <dt className="text-white/60">Talk time</dt>
            <dd className="font-mono font-medium">₹{talkCost.toLocaleString("en-IN")}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">Business number</dt>
            <dd className="font-mono font-medium">₹649</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">Per call</dt>
            <dd className="font-mono font-medium">₹{perCall}</dd>
          </div>
        </dl>

        <p className="mt-4 text-[12px] text-white/55">
          An estimate. You only pay for connected talk time; top up whenever you need to.
        </p>
      </div>
    </div>
  );
}

export function PricingFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div id="faq" className="grid gap-2.5">
      {PRICING_FAQS.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div key={item.q} className="rounded-2xl border border-line bg-paper overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              aria-expanded={open}
              className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-ink hover:bg-canvas/60 transition-colors cursor-pointer"
            >
              <span>{item.q}</span>
              <span className="text-muted text-[18px] leading-none">{open ? "−" : "+"}</span>
            </button>
            {open && <div className="px-5 pb-4 text-[14px] leading-relaxed text-muted">{item.a}</div>}
          </div>
        );
      })}
    </div>
  );
}
