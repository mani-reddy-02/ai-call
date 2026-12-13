"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Clock,
  FileSpreadsheet,
  Megaphone,
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  Webhook,
  Zap,
} from "lucide-react";
import { AppFrame, Chip, IntegrationBadge, LiveDot, btnClass, cx } from "@/components/ui/Primitives";

function useFlow(durations: number[]) {
  const [step, setStep] = useState(durations.length - 1);
  const [running, setRunning] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStep(0);
          setRunning(true);
          obs.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setStep((s) => (s >= durations.length - 1 ? 0 : s + 1));
    }, durations[step]);
    return () => clearTimeout(timer);
  }, [running, step, durations]);

  return { ref, step };
}

function FlowShell({
  innerRef,
  header,
  children,
}: {
  innerRef: React.RefObject<HTMLDivElement | null>;
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      ref={innerRef}
      className="relative rounded-[28px] p-1.5 shadow-stage"
      style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.02))" }}
    >
      <div
        className="relative overflow-hidden rounded-[22px] text-white p-5 sm:p-7"
        style={{ background: "radial-gradient(130% 140% at 0% 0%, #2C1B53 0%, #1B1031 58%, #0E0820 100%)" }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-[20%] w-[460px] h-[460px] rounded-full opacity-30"
          style={{ background: "radial-gradient(closest-side, #9B72F0, transparent)" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3 mb-6">{header}</div>
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}

function Stage({
  n,
  label,
  on,
  active,
  children,
}: {
  n: number;
  label: string;
  on: boolean;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cx(
        "relative rounded-2xl border p-3 transition-[opacity,border-color,box-shadow,transform] duration-500",
        active
          ? "border-brand-300/70 bg-white/[0.07] shadow-[0_0_0_4px_rgba(140,102,228,0.15)] -translate-y-0.5"
          : on
            ? "border-white/12 bg-white/[0.04]"
            : "border-white/[0.06] bg-white/[0.02] opacity-40",
      )}
    >
      <div className="flex items-center gap-2 mb-2.5">
        <span
          className={cx(
            "grid place-items-center w-5 h-5 rounded-full text-[11px] font-semibold",
            on ? "bg-brand-500 text-white" : "bg-white/10 text-white/50",
          )}
        >
          {n}
        </span>
        <span className="text-[12.5px] font-semibold text-white/85">{label}</span>
      </div>
      {children}
    </div>
  );
}

function ResultRow({
  icon,
  tone,
  title,
  desc,
}: {
  icon: React.ReactNode;
  tone: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-black/25 border border-white/10 px-2.5 py-2">
      <span
        className="grid place-items-center w-7 h-7 rounded-lg shrink-0"
        style={{ background: `${tone}26`, color: tone }}
      >
        {icon}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[12px] font-semibold text-white">{title}</span>
        <span className="block text-[11px] text-white/50 truncate">{desc}</span>
      </span>
      <Check size={13} strokeWidth={3} className="ml-auto text-ok shrink-0" />
    </div>
  );
}

export function InstantLeadsFlow() {
  const { ref, step } = useFlow([1600, 1500, 2200, 2400, 4200]);

  return (
    <FlowShell
      innerRef={ref}
      header={
        <>
          <div className="flex items-center gap-2 text-[13px] text-white/60">
            <Zap size={14} className="text-gold-300" /> Enquiry <span className="text-white/30">→</span> first ring
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block w-[220px] h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-400 to-gold-300 transition-[width] duration-700"
                style={{ width: step === 0 ? "4%" : step === 1 ? "40%" : "100%" }}
              />
            </div>
            <span className="font-mono text-[20px] font-semibold tabular-nums w-[52px] text-right">
              {step === 0 ? "0s" : step === 1 ? "0.4s" : "18s"}
            </span>
          </div>
        </>
      }
    >
      <div className="grid lg:grid-cols-4 gap-3 lg:gap-4">
        <Stage n={1} label="Lead fills your Instagram form" on={step >= 0} active={step === 0}>
          <div className="rounded-xl bg-white text-ink overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-line">
              <span className="grid place-items-center w-5 h-5 rounded-md bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#515BD4] text-white text-[10px] font-bold">
                IG
              </span>
              <div className="leading-tight">
                <div className="text-[12px] font-semibold">nestrealty</div>
                <div className="text-[11px] text-muted">Sponsored</div>
              </div>
            </div>
            <div className="px-3 py-2.5 grid gap-1.5">
              <div className="text-[12px] font-semibold">Get the price list</div>
              <div className="rounded-md border border-line px-2 py-1">
                <div className="text-[11px] text-muted leading-none">Name</div>
                <div className="text-[11.5px] font-medium leading-tight mt-0.5">Priya Sharma</div>
              </div>
              <div className="rounded-md border border-line px-2 py-1">
                <div className="text-[11px] text-muted leading-none">Phone</div>
                <div className="text-[11.5px] font-medium leading-tight mt-0.5">+91 98••• ••437</div>
              </div>
              <div
                className={cx(
                  "mt-1 h-7 rounded-md grid place-items-center text-[11.5px] font-semibold transition-colors",
                  step >= 1 ? "bg-ok text-white" : "bg-[#0095F6] text-white",
                )}
              >
                {step >= 1 ? (
                  <span className="inline-flex items-center gap-1">
                    <Check size={12} strokeWidth={3} /> Submitted
                  </span>
                ) : (
                  "Submit"
                )}
              </div>
            </div>
          </div>
        </Stage>

        <Stage n={2} label="LeadUp gets it instantly" on={step >= 1} active={step === 1}>
          <div className="rounded-xl bg-black/30 border border-white/10 p-3 font-mono text-[11.5px] leading-relaxed">
            <div className="text-white/40">POST /lead-intake/…</div>
            <div className="mt-1.5">
              <span className="text-brand-300">name</span>: <span className="text-gold-200">&quot;Priya Sharma&quot;</span>
            </div>
            <div>
              <span className="text-brand-300">phone</span>: <span className="text-gold-200">&quot;+9198…437&quot;</span>
            </div>
            <div>
              <span className="text-brand-300">interest</span>: <span className="text-gold-200">&quot;2BHK, Baner&quot;</span>
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-ok/20 text-[#7FE0B5] px-2 py-0.5 font-sans text-[11px] font-medium">
              <Check size={11} strokeWidth={3} /> 202 Accepted · queued
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-white/50">
            <IntegrationBadge kind="meta" size={13} /> via Meta Lead Ads
          </div>
        </Stage>

        <Stage n={3} label="Her phone rings in 18 seconds" on={step >= 2} active={step === 2 || step === 3}>
          <div className="rounded-xl bg-black/30 border border-white/10 p-3">
            <div className="flex items-center gap-2.5">
              <span className="relative grid place-items-center w-9 h-9 rounded-full bg-brand-500 text-white text-[13px] font-semibold">
                M
                {(step === 2 || step === 3) && (
                  <span aria-hidden="true" className="absolute -inset-1 rounded-full border border-brand-300/70 animate-breathe" />
                )}
              </span>
              <div className="leading-tight min-w-0">
                <div className="text-[12.5px] font-semibold">Meera · AI telecaller</div>
                <div className="text-[11px] text-white/50">
                  {step >= 3 ? "Connected · Hindi + English" : "Calling Priya…"}
                </div>
              </div>
              <PhoneCall size={15} className={cx("ml-auto", step >= 3 ? "text-ok" : "text-gold-300")} />
            </div>
            <div className={cx("mt-2.5 grid gap-1.5 transition-opacity duration-300", step >= 3 ? "opacity-100" : "opacity-30")}>
              <div className="self-start max-w-[95%] rounded-xl rounded-bl-sm bg-white/[0.09] px-2.5 py-1.5 text-[11.5px] leading-snug">
                Namaste Priya ji! Aapne abhi Baner 2BHK ki enquiry ki thi…
              </div>
              <div className="justify-self-end max-w-[85%] rounded-xl rounded-br-sm bg-brand-500/45 px-2.5 py-1.5 text-[11.5px] leading-snug">
                Haan, Saturday visit ho sakta hai?
              </div>
            </div>
          </div>
        </Stage>

        <Stage n={4} label="Booked, and synced everywhere" on={step >= 4} active={step === 4}>
          <div className="grid gap-1.5">
            <ResultRow icon={<CalendarCheck size={14} />} tone="#149E6A" title="Site visit booked" desc="Sat, 11:00 AM" />
            <ResultRow
              icon={<IntegrationBadge kind="whatsapp" size={14} />}
              tone="#25D366"
              title="WhatsApp sent"
              desc="Location + brochure"
            />
            <ResultRow icon={<FileSpreadsheet size={14} />} tone="#188038" title="Row added" desc="Google Sheets" />
            <ResultRow icon={<Webhook size={14} />} tone="#A483EC" title="call.ended webhook" desc="Pushed to your CRM" />
          </div>
        </Stage>
      </div>
    </FlowShell>
  );
}

export function InboundFlow() {
  const { ref, step } = useFlow([1800, 1500, 2600, 2400, 4200]);
  const ringing = step === 0;

  return (
    <FlowShell
      innerRef={ref}
      header={
        <>
          <div className="flex items-center gap-2 text-[13px] text-white/60">
            <Clock size={14} className="text-gold-300" /> Tuesday, 10:42 PM · your office is closed
          </div>
          <span
            className={cx(
              "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12.5px] font-semibold",
              ringing ? "bg-gold-500/20 text-gold-200" : "bg-ok/20 text-[#7FE0B5]",
            )}
          >
            <span className={cx("w-1.5 h-1.5 rounded-full", ringing ? "bg-gold-300 animate-pulse-dot" : "bg-ok")} />
            {ringing ? "Ringing…" : "Answered on the 1st ring"}
          </span>
        </>
      }
    >
      <div className="grid lg:grid-cols-4 gap-3 lg:gap-4">
        <Stage n={1} label="A customer calls your number" on active={ringing}>
          <div className="rounded-xl bg-white text-ink p-3 text-center">
            <span className="relative mx-auto grid place-items-center w-12 h-12 rounded-full bg-[#E1F6EC] text-ok">
              <PhoneIncoming size={20} />
              {ringing && (
                <span aria-hidden="true" className="absolute -inset-1.5 rounded-full border-2 border-ok/40 animate-breathe" />
              )}
            </span>
            <div className="mt-2 text-[12.5px] font-semibold">+91 98••• ••512</div>
            <div className="text-[11px] text-muted">calling Nest Realty</div>
            <div className="mt-2 rounded-md bg-canvas px-2 py-1 text-[11px] text-ink-2">+91 80••• ••214 · your number</div>
          </div>
        </Stage>

        <Stage n={2} label="Answered instantly, 24/7" on={step >= 1} active={step === 1}>
          <div className="rounded-xl bg-black/30 border border-white/10 p-3">
            <div className="flex items-center gap-2.5">
              <span className="grid place-items-center w-9 h-9 rounded-full bg-brand-500 text-white text-[13px] font-semibold">
                M
              </span>
              <div className="leading-tight">
                <div className="text-[12.5px] font-semibold">Meera picked up</div>
                <div className="text-[11px] text-white/50">0 s on hold · no IVR menu</div>
              </div>
            </div>
            <div className="mt-2.5 rounded-xl rounded-bl-sm bg-white/[0.09] px-2.5 py-1.5 text-[11.5px] leading-snug">
              Namaste! Nest Realty se Meera bol rahi hoon. Kaise madad karun?
            </div>
          </div>
        </Stage>

        <Stage n={3} label="Talks in the caller's language" on={step >= 2} active={step === 2 || step === 3}>
          <div className="rounded-xl bg-black/30 border border-white/10 p-3 flex flex-col gap-1.5">
            <div className="self-end max-w-[92%] rounded-xl rounded-br-sm bg-brand-500/45 px-2.5 py-1.5 text-[11.5px] leading-snug">
              Baner wale 2BHK ka price kya hai?
            </div>
            <div className="self-start max-w-[92%] rounded-xl rounded-bl-sm bg-white/[0.09] px-2.5 py-1.5 text-[11.5px] leading-snug">
              ₹85 lakh se shuru. Saturday site visit rakh doon?
            </div>
            <div className="self-end max-w-[92%] rounded-xl rounded-br-sm bg-brand-500/45 px-2.5 py-1.5 text-[11.5px] leading-snug">
              Haan, 11 baje.
            </div>
          </div>
        </Stage>

        <Stage n={4} label="Booked, or handed to you" on={step >= 4} active={step === 4}>
          <div className="grid gap-1.5">
            <ResultRow icon={<CalendarCheck size={14} />} tone="#149E6A" title="Site visit booked" desc="Sat, 11:00 AM" />
            <ResultRow
              icon={<IntegrationBadge kind="whatsapp" size={14} />}
              tone="#25D366"
              title="WhatsApp sent"
              desc="Location + timing"
            />
            <ResultRow
              icon={<PhoneForwarded size={14} />}
              tone="#A483EC"
              title="Hot caller? Transferred"
              desc="Straight to your team"
            />
          </div>
        </Stage>
      </div>
    </FlowShell>
  );
}

export function CampaignsMonitorCard() {
  return (
    <AppFrame
      title="Campaigns"
      right={
        <Chip tone="ok">
          <LiveDot tone="ok" /> Running
        </Chip>
      }
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[16px] font-semibold text-ink">Festive offer · past enquiries</div>
            <div className="text-[13px] text-muted mt-0.5">1,240 contacts · 10:00–19:00 · Hindi + English</div>
          </div>
          <Chip tone="brand">12 calls at a time</Chip>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-[13px] mb-2">
            <span className="font-medium text-ink">768 of 1,240 called</span>
            <span className="font-mono text-muted">~43 min left</span>
          </div>
          <div className="h-2.5 rounded-full bg-canvas overflow-hidden flex">
            <div className="bg-ok h-full" style={{ width: "13%" }} />
            <div className="bg-brand-500 h-full" style={{ width: "18%" }} />
            <div className="bg-line-2 h-full" style={{ width: "28%" }} />
            <div className="bg-gold-300 h-full" style={{ width: "3%" }} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatBox label="Interested" count="96" pct="13%" tone="text-ok" />
          <StatBox label="Call back" count="141" pct="18%" tone="text-brand-600" />
          <StatBox label="Not interested" count="212" pct="28%" tone="text-ink-2" />
          <StatBox label="No answer · retrying" count="319" pct="42%" tone="text-warn" />
        </div>
      </div>
    </AppFrame>
  );
}

function StatBox({ label, count, pct, tone }: { label: string; count: string; pct: string; tone: string }) {
  return (
    <div className="rounded-xl border border-line bg-canvas/50 p-3">
      <div className="text-[11.5px] text-muted truncate">{label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className={cx("text-[20px] font-semibold font-mono", tone)}>{count}</span>
        <span className="text-[12px] text-faint">{pct}</span>
      </div>
    </div>
  );
}

const CHANNEL_TABS = [
  {
    id: "instant",
    label: "Instant leads",
    sub: "Call every enquiry in 30s",
    icon: Zap,
    headline: "Catch every lead while they still remember your ad.",
    bullets: [
      "Triggered by Meta Lead Ads, website forms, or API webhook",
      "Calls in under 30 seconds in the lead's preferred language",
      "Books calendar slots and dispatches WhatsApp confirmations mid-call",
    ],
    ctaLabel: "Explore instant leads",
    ctaHref: "/product/instant-leads",
  },
  {
    id: "campaigns",
    label: "Bulk campaigns",
    sub: "Work through your lists",
    icon: Megaphone,
    headline: "Hand over the list. Get back the interested ones.",
    bullets: [
      "As many calls at once as you have channels",
      "Calling hours, pacing and auto-retry",
      "Edit settings while it's running",
    ],
    ctaLabel: "Explore bulk campaigns",
    ctaHref: "/product/campaigns",
  },
  {
    id: "inbound",
    label: "Inbound",
    sub: "Answer your number 24/7",
    icon: PhoneIncoming,
    headline: "Zero missed calls, zero IVR press-1 trees.",
    bullets: [
      "Answers on the 1st ring in all 7 Indian languages",
      "Looks up caller history and remembers repeat callers",
      "Transfers hot callers straight to your human sales team",
    ],
    ctaLabel: "Explore inbound",
    ctaHref: "/product/inbound",
  },
] as const;

export function ChannelTabsSection() {
  const [activeId, setActiveId] = useState<"instant" | "campaigns" | "inbound">("campaigns");
  const active = CHANNEL_TABS.find((t) => t.id === activeId) ?? CHANNEL_TABS[1];

  return (
    <section className="py-16 sm:py-24 bg-canvas/70 border-y border-line">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
        <div className="t-eyebrow text-brand-600">One LeadUp employee, every channel</div>
        <h2 className="mt-2 text-[30px] sm:text-[40px] font-semibold tracking-tight leading-[1.12] max-w-[680px]">
          New leads, old lists, incoming calls. Same employee.
        </h2>

        <div
          role="tablist"
          aria-label="Channels"
          className="mt-7 grid sm:grid-cols-3 gap-2.5 p-1.5 rounded-2xl bg-paper border border-line shadow-card"
        >
          {CHANNEL_TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = tab.id === activeId;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={selected}
                type="button"
                onClick={() => setActiveId(tab.id)}
                className={cx(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors cursor-pointer",
                  selected ? "bg-ink text-white" : "hover:bg-canvas text-ink",
                )}
              >
                <span
                  className={cx(
                    "grid place-items-center w-9 h-9 rounded-lg shrink-0",
                    selected ? "bg-white/10 text-brand-300" : "bg-brand-50 text-brand-600",
                  )}
                >
                  <Icon size={17} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14.5px] font-semibold">{tab.label}</span>
                  <span className={cx("block text-[12.5px] truncate", selected ? "text-white/65" : "text-muted")}>
                    {tab.sub}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid lg:grid-cols-[1fr_1.35fr] gap-8 items-center">
          <div>
            <h3 className="text-[24px] sm:text-[30px] font-semibold tracking-tight leading-snug">{active.headline}</h3>
            <ul className="mt-5 grid gap-3 text-[15px] text-ink-2">
              {active.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <span className="grid place-items-center w-5 h-5 rounded-full bg-ok-soft text-ok shrink-0 mt-0.5">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7">
              <Link href={active.ctaHref} className={btnClass("secondary", "lg", "rounded-full")}>
                {active.ctaLabel} <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          <div>
            {activeId === "campaigns" ? (
              <CampaignsMonitorCard />
            ) : activeId === "instant" ? (
              <InstantLeadsFlow />
            ) : (
              <InboundFlow />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
