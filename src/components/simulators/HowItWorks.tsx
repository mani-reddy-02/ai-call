"use client";

import React, { useState } from "react";
import { BatteryFull, Check, FileSpreadsheet, MapPin, PhoneCall, Wifi } from "lucide-react";
import { CONVERSATION_DEMOS } from "@/data/languages";
import { AppFrame, Chip, IntegrationBadge, LiveDot, cx } from "@/components/ui/Primitives";

export function HowItWorks() {
  const [idx, setIdx] = useState(0);
  const demo = CONVERSATION_DEMOS[idx];

  return (
    <section id="how-it-works" className="py-16 sm:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="t-eyebrow text-brand-600">How it works</div>
            <h2 className="mt-2 text-[30px] sm:text-[40px] font-semibold tracking-tight leading-[1.12]">
              Natural calls, structured outcomes.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Call language"
            className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-paper border border-line shadow-card"
          >
            {CONVERSATION_DEMOS.map((item, i) => {
              const selected = i === idx;
              return (
                <button
                  key={item.code}
                  role="tab"
                  aria-selected={selected}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={cx(
                    "h-9 px-3 rounded-xl text-[13.5px] font-medium transition-colors cursor-pointer",
                    selected ? "bg-ink text-white" : "text-muted hover:text-ink hover:bg-canvas",
                  )}
                >
                  {item.tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid lg:grid-cols-[360px_1fr] gap-6 items-stretch">
          {/* Simulated Phone Call UI */}
          <div
            className="rounded-[28px] p-4 sm:p-5 text-white shadow-stage flex flex-col"
            style={{
              background: "radial-gradient(130% 140% at 0% 0%, #2C1B53 0%, #1B1031 58%, #0E0820 100%)",
            }}
          >
            <div className="flex items-center justify-between text-[11.5px] text-white/75 px-1">
              <span className="font-mono font-medium">9:41</span>
              <span className="flex items-center gap-1.5">
                <Wifi size={12} />
                <BatteryFull size={14} />
              </span>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/[0.06] border border-white/10 p-3">
              <span className="grid place-items-center w-10 h-10 rounded-full bg-brand-500 text-white text-[13px] font-semibold shrink-0">
                NR
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold truncate">Nest Realty</div>
                <div className="text-[11.5px] text-white/60 flex items-center gap-1">
                  <span>1:08</span>
                  <span>·</span>
                  <MapPin size={11} />
                  <span>{demo.city}</span>
                </div>
              </div>
              <span className="ml-auto grid place-items-center w-8 h-8 rounded-full bg-ok/20 text-[#7FE0B5]">
                <PhoneCall size={14} />
              </span>
            </div>

            <div className="mt-4 flex-1 flex flex-col gap-2 text-[12.5px] leading-snug">
              {demo.lines.map((line, lineIdx) => (
                <div
                  key={`${demo.code}-${lineIdx}`}
                  className={cx(
                    "max-w-[92%] rounded-2xl px-3 py-2",
                    line.who === "ai"
                      ? "self-start rounded-bl-sm bg-white/[0.09] text-white/95"
                      : "self-end rounded-br-sm bg-brand-500/45 text-white",
                  )}
                >
                  {line.text}
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11.5px] text-[#7FE0B5]">
              <span className="inline-flex items-center gap-1.5">
                <IntegrationBadge kind="whatsapp" size={14} />
                Location sent on WhatsApp
              </span>
              <Check size={13} strokeWidth={3} />
            </div>
          </div>

          {/* CRM Extraction AppFrame */}
          <AppFrame
            title="Conversations"
            right={
              <Chip tone="ok">
                <LiveDot tone="ok" /> Site visit booked
              </Chip>
            }
          >
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
              <div>
                <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-line">
                  <span className="grid place-items-center w-11 h-11 rounded-full bg-brand-50 text-brand-700 font-semibold text-[14px]">
                    {demo.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[16px] font-semibold text-ink">{demo.lead}</div>
                    <div className="text-[13px] text-muted">
                      {demo.phone} · Meta ad · {demo.city}
                    </div>
                  </div>
                  <Chip tone="brand" className="ml-auto">
                    {demo.lang} + English
                  </Chip>
                </div>

                <div className="mt-5 grid sm:grid-cols-2 gap-3">
                  <FieldCard label="Interest" value={`Looking for 2BHK, ${demo.area}`} />
                  <FieldCard label="Purpose" value="To live in" />
                  <FieldCard label="Budget" value="~₹90L" />
                  <FieldCard label="Site visit" value="Sat, 11:00 AM" highlight />
                </div>

                <div className="mt-5 rounded-xl bg-canvas border border-line p-4">
                  <div className="t-eyebrow text-[10.5px] text-faint mb-1.5">Call summary</div>
                  <p className="text-[14px] leading-relaxed text-ink-2">{demo.summary}</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-2.5 pt-4 border-t border-line">
                <SyncPill
                  icon={<IntegrationBadge kind="whatsapp" size={15} />}
                  title="WhatsApp"
                  desc="Location sent mid-call"
                />
                <SyncPill
                  icon={<FileSpreadsheet size={15} className="text-[#188038]" />}
                  title="Google Sheets"
                  desc="Row added"
                />
                <SyncPill
                  icon={<IntegrationBadge kind="hubspot" size={15} />}
                  title="Your CRM"
                  desc="Lead updated"
                />
              </div>
            </div>
          </AppFrame>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-paper px-5 py-3.5 text-[13px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">Leads from</span>
            {["Meta Lead Ads", "Google Sheets", "Website forms", "Webhooks & Pabbly", "Custom API"].map((src) => (
              <Chip key={src}>{src}</Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">Outcomes to</span>
            {["WhatsApp", "Google Calendar", "Sheets & CRM"].map((dst) => (
              <Chip key={dst} tone="brand">
                {dst}
              </Chip>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function FieldCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      className={cx(
        "rounded-xl border px-3.5 py-2.5",
        highlight ? "border-[#C7EBD9] bg-ok-soft/50" : "border-line bg-paper",
      )}
    >
      <div className="text-[11.5px] text-muted">{label}</div>
      <div className="text-[14px] font-semibold text-ink mt-0.5">{value}</div>
    </div>
  );
}

function SyncPill({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-canvas/60 px-3 py-2">
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[12.5px] font-semibold text-ink">{title}</span>
        <span className="block text-[11.5px] text-muted truncate">{desc}</span>
      </span>
      <Check size={13} strokeWidth={3} className="ml-auto text-ok shrink-0" />
    </div>
  );
}
