"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone, PhoneCall, PhoneIncoming, Play, Zap } from "lucide-react";
import { BUILDER_LANGUAGES } from "@/data/languages";
import { HeroBuilder } from "@/components/hero/HeroBuilder";
import { cx } from "@/components/ui/Primitives";

const HERO_CARDS = [
  {
    id: "instant" as const,
    href: "/product/instant-leads",
    title: "Instant leads",
    desc: "Calls new enquiries within 30 seconds",
    icon: Zap,
  },
  {
    id: "campaigns" as const,
    href: "/product/campaigns",
    title: "Bulk campaigns",
    desc: "Works through lists, many calls at once",
    icon: Megaphone,
  },
  {
    id: "inbound" as const,
    href: "/product/inbound",
    title: "Inbound",
    desc: "Answers your number, day and night",
    icon: PhoneIncoming,
  },
];

export function HeroSection() {
  const [greetIdx, setGreetIdx] = useState(1); // నమస్కారం default
  const [selectedChannel, setSelectedChannel] = useState<"instant" | "campaigns" | "inbound" | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      setGreetIdx((i) => (i + 1) % BUILDER_LANGUAGES.length);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  const greeting = BUILDER_LANGUAGES[greetIdx];

  return (
    <section className="relative overflow-hidden bg-grid-subtle pt-10 pb-16 sm:pt-14 sm:pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(60% 60% at 50% 0%, rgba(140, 102, 228, 0.14) 0%, rgba(252, 252, 253, 0) 100%)",
        }}
      />

      <div className="relative mx-auto max-w-[1000px] px-5 sm:px-6 text-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-line bg-paper px-3.5 py-1.5 shadow-card text-[13px]">
          <span className="grid place-items-center w-6 h-6 rounded-full bg-brand-600 text-white">
            <PhoneCall size={12} />
          </span>
          <span key={greeting.code} className="font-semibold text-ink animate-word-in">
            {greeting.greeting}
          </span>
          <span className="text-line-2">|</span>
          <span className="text-muted">Speaks 7 Indian languages</span>
          <span className="text-line-2">|</span>
          <a
            href="#hear"
            className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800"
          >
            <Play size={11} fill="currentColor" /> Hear a call
          </a>
        </div>

        <h1 className="mt-6 text-[40px] sm:text-[60px] font-bold tracking-[-0.035em] leading-[1.06] text-ink">
          AI telecalling software.
        </h1>
        <p className="mt-3 text-[20px] sm:text-[26px] font-semibold tracking-tight text-muted">
          India&apos;s most <span className="text-brand-600">natural-sounding</span> voice agents.
        </p>

        <div className="mt-8 grid sm:grid-cols-3 gap-3 text-left max-w-[820px] mx-auto">
          {HERO_CARDS.map((card) => {
            const Icon = card.icon;
            const active = selectedChannel === card.id;
            return (
              <div
                key={card.id}
                className={cx(
                  "lift rounded-2xl border bg-paper p-3.5 shadow-card flex items-start gap-3 transition-colors",
                  active ? "border-brand-400 ring-2 ring-brand-100" : "border-line",
                )}
              >
                <button
                  type="button"
                  onClick={() => setSelectedChannel(active ? null : card.id)}
                  className="grid place-items-center w-9 h-9 rounded-xl bg-brand-50 text-brand-600 shrink-0 cursor-pointer"
                  aria-label={`Select ${card.title}`}
                >
                  <Icon size={16} />
                </button>
                <div className="min-w-0">
                  <Link href={card.href} className="block text-[14px] font-semibold text-ink hover:text-brand-700">
                    {card.title}
                  </Link>
                  <p className="text-[12.5px] text-muted leading-snug mt-0.5">{card.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-left">
          <HeroBuilder selectedChannel={selectedChannel} />
        </div>

        <div className="mt-7 flex flex-col items-center gap-1.5 text-[13.5px] text-muted">
          <div>
            <strong className="text-ink font-semibold">Trusted by 5,000+</strong> businesses
          </div>
          <p className="text-[12.5px] text-faint">50 free credits · No card required · From ₹5 per minute</p>
        </div>
      </div>
    </section>
  );
}
