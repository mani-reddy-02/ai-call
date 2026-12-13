import Link from "next/link";
import {
  ArrowRight,
  Brain,
  CalendarCheck,
  Check,
  Code2,
  PhoneForwarded,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { HowItWorks } from "@/components/simulators/HowItWorks";
import { AudioShowcase } from "@/components/voices/AudioShowcase";
import { ChannelTabsSection } from "@/components/simulators/ChannelSimulators";
import { PRICING_TIERS } from "@/data/pricing";
import { Chip, IntegrationBadge, btnClass, cx } from "@/components/ui/Primitives";

export default function HomePage() {
  return (
    <>
      <HeroSection />

      <HowItWorks />

      {/* Hear our voices */}
      <section id="hear" className="py-16 sm:py-24 border-t border-line bg-page">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div className="t-eyebrow text-brand-600">Hear our voices</div>
              <h2 className="mt-2 text-[30px] sm:text-[40px] font-semibold tracking-tight leading-[1.12]">
                Listen to real sample calls across 7 languages.
              </h2>
            </div>
            <Link href="/voices" className={btnClass("secondary", "md", "rounded-full")}>
              Browse all voices <ArrowRight size={15} />
            </Link>
          </div>
          <AudioShowcase />
        </div>
      </section>

      <ChannelTabsSection />

      {/* Agentic tools */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
          <div className="t-eyebrow text-brand-600">Agentic, not just talking</div>
          <h2 className="mt-2 text-[30px] sm:text-[40px] font-semibold tracking-tight leading-[1.12]">
            India&apos;s best voices. Now with hands.
          </h2>
          <p className="mt-3 text-[17px] text-muted max-w-[600px]">
            While she talks, she works: books, sends, looks things up and hands over, mid-call.
          </p>

          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: <IntegrationBadge kind="whatsapp" size={18} />,
                title: "WhatsApp",
                badge: "Location sent",
                desc: "Sends brochures, payment links, or Google Maps pins while still on the phone.",
              },
              {
                icon: <CalendarCheck size={18} className="text-ok" />,
                title: "Google Calendar",
                badge: "Booked Sat, 11:00",
                desc: "Checks real slot availability and books appointments directly onto your calendar.",
              },
              {
                icon: <IntegrationBadge kind="hubspot" size={18} />,
                title: "Your CRM",
                badge: "Lead fetched",
                desc: "Reads lead context before dialing and writes back outcomes, notes, and tags.",
              },
              {
                icon: <Code2 size={18} className="text-brand-600" />,
                title: "Custom API",
                badge: "EMI ₹1.04L/mo",
                desc: "Calls your internal pricing, loan eligibility, or inventory APIs mid-conversation.",
              },
              {
                icon: <PhoneForwarded size={18} className="text-brand-600" />,
                title: "Call transfer",
                badge: "Sent to your team",
                desc: "Warm-transfers qualified high-intent callers straight to a live rep.",
              },
              {
                icon: <Brain size={18} className="text-brand-600" />,
                title: "Caller memory",
                badge: "Remembered Rahul",
                desc: "Recalls prior calls, language preference, and promised follow-ups automatically.",
              },
            ].map((item) => (
              <div key={item.title} className="lift rounded-2xl border border-line bg-paper p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="grid place-items-center w-9 h-9 rounded-xl bg-canvas border border-line">
                    {item.icon}
                  </span>
                  <Chip tone="ok">{item.badge}</Chip>
                </div>
                <h3 className="mt-4 text-[17px] font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Built in */}
      <section className="py-16 sm:py-24 bg-canvas/70 border-y border-line">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
          <div className="t-eyebrow text-brand-600">Built in</div>
          <h2 className="mt-2 text-[30px] sm:text-[40px] font-semibold tracking-tight leading-[1.12]">
            Built in, so you don&apos;t have to.
          </h2>

          <div className="mt-8 grid md:grid-cols-2 gap-4">
            <div className="lift rounded-2xl border border-line bg-paper p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-semibold">Numbers in 5 mins</h3>
                <Chip tone="ok">KYC done · IVRS-ready</Chip>
              </div>
              <p className="mt-2 text-[14px] text-muted">
                Complete digital KYC and get an IVRS-ready business number.
              </p>
              <div className="mt-4 grid gap-2 font-mono text-[13px]">
                {["1  +91 88521 •••••", "2  +91 90758 •••••", "3  +91 70412 •••••"].map((num) => (
                  <div key={num} className="rounded-xl border border-line bg-canvas/60 px-3.5 py-2 text-ink-2">
                    {num}
                  </div>
                ))}
              </div>
            </div>

            <div className="lift rounded-2xl border border-line bg-paper p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-semibold">Auto-retries</h3>
                <RefreshCw size={17} className="text-brand-600" />
              </div>
              <p className="mt-2 text-[14px] text-muted">
                Busy, no answer or “call me later”: handled on its own.
              </p>
              <ul className="mt-4 grid gap-2 text-[13.5px]">
                <li className="rounded-xl border border-line bg-canvas/60 px-3.5 py-2 text-muted">
                  10:00 AM · Call 1 — Busy
                </li>
                <li className="rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-2 text-brand-800">
                  Auto-scheduled for 5:00 PM
                </li>
                <li className="rounded-xl border border-[#C7EBD9] bg-ok-soft/60 px-3.5 py-2 text-ok font-medium">
                  5:00 PM · Call 2 — Connected · site visit booked
                </li>
              </ul>
            </div>

            <div className="lift rounded-2xl border border-line bg-paper p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-semibold">Trust &amp; compliance</h3>
                <ShieldCheck size={18} className="text-ok" />
              </div>
              <p className="mt-2 text-[14px] text-muted">
                DLT-registered numbers and consent checks, built in. Every business number is verified in your name with
                respectful calling hours enforced automatically.
              </p>
            </div>

            <div className="lift rounded-2xl border border-line bg-paper p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-semibold">Never drops the ball</h3>
                <UserCheck size={18} className="text-brand-600" />
              </div>
              <ul className="mt-3 grid sm:grid-cols-2 gap-2 text-[13.5px] text-ink-2">
                {[
                  "Recovers mid-call",
                  "Never calls anyone twice",
                  "Steady under load",
                  "Auto-pause on carrier refusals",
                  "Spend floor on every call",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check size={14} className="text-ok shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* For developers */}
      <section id="developers" className="py-16 sm:py-24">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6 grid lg:grid-cols-[1fr_1.1fr] gap-8 items-center">
          <div>
            <div className="t-eyebrow text-brand-600">For developers</div>
            <h2 className="mt-2 text-[30px] sm:text-[40px] font-semibold tracking-tight leading-[1.12]">
              Build on LeadUp with our API.
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              Send leads in with one request, get every call&apos;s outcome, recording, transcript, and structured
              fields back by webhook.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/product/instant-leads" className={btnClass("primary", "lg", "rounded-full")}>
                Explore API flow <ArrowRight size={16} />
              </Link>
              <Link href="/contact" className={btnClass("secondary", "lg", "rounded-full")}>
                Talk to engineering
              </Link>
            </div>
          </div>

          <div
            className="rounded-2xl p-5 sm:p-6 text-white shadow-stage font-mono text-[13px] leading-relaxed"
            style={{ background: "radial-gradient(130% 140% at 0% 0%, #2C1B53 0%, #1B1031 65%, #0E0820 100%)" }}
          >
            <div className="flex items-center justify-between text-[11.5px] text-white/50 pb-3 border-b border-white/10">
              <span>Send a lead</span>
              <span>HTTP · JSON</span>
            </div>
            <pre className="mt-4 overflow-x-auto text-[12.5px]">
              <code>{`POST /lead-intake/{slug}
X-LeadUp-Lead-Secret: ••••••

{
  "phone": "+9198•••••210",
  "name": "Rahul"
}`}</code>
            </pre>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ok/20 text-[#7FE0B5] px-3 py-1.5 font-sans text-[12.5px] font-medium">
              <Check size={14} strokeWidth={3} /> 202 Accepted · calling in 30s
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Summary */}
      <section className="py-16 sm:py-24 bg-canvas/70 border-y border-line">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
          <div className="text-center max-w-[640px] mx-auto">
            <div className="t-eyebrow text-brand-600">Pricing</div>
            <h2 className="mt-2 text-[30px] sm:text-[42px] font-semibold tracking-tight leading-[1.1]">
              Pay for talk time. Nothing else.
            </h2>
            <p className="mt-3 text-[16px] text-muted">
              One credit is one rupee. Pick a voice per employee, top up when you need to, and your credits never
              expire.
            </p>
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-4">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.id}
                className={cx(
                  "lift rounded-2xl border bg-paper p-6 flex flex-col justify-between",
                  tier.featured ? "border-brand-400 shadow-lift ring-1 ring-brand-200" : "border-line shadow-card",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[16px] font-semibold text-ink">{tier.name}</span>
                    {tier.badge && <Chip tone="brand">{tier.badge}</Chip>}
                  </div>
                  {tier.prefix && <div className="mt-3 text-[12px] text-muted">{tier.prefix}</div>}
                  <div className={cx("flex items-baseline gap-1", tier.prefix ? "mt-0.5" : "mt-4")}>
                    <span className="text-[38px] font-bold tracking-tight text-ink">{tier.price}</span>
                    <span className="text-[15px] text-muted">{tier.unit}</span>
                  </div>
                  <p className="mt-2.5 text-[14px] text-muted leading-relaxed">{tier.desc}</p>
                </div>

                <div className="mt-6">
                  <Link
                    href={tier.href}
                    className={btnClass(tier.featured ? "brand" : "secondary", "lg", "w-full rounded-full")}
                  >
                    {tier.cta} <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-muted">
            <span>50 free credits, no card</span>
            <span>·</span>
            <span>No setup or base fee</span>
            <span>·</span>
            <span>Business number ₹649/month</span>
            <span>·</span>
            <span>Prices exclude GST</span>
          </div>

          <div className="mt-6 text-center">
            <Link href="/pricing" className={btnClass("ghost", "md", "rounded-full text-brand-700 font-semibold")}>
              See full pricing <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-[920px] px-5 sm:px-6 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-[12.5px] font-medium text-brand-700">
            <Sparkles size={13} /> 50 free credits on signup
          </div>
          <h2 className="mt-4 text-[32px] sm:text-[46px] font-bold tracking-tight leading-[1.1]">
            Your first employee can be calling leads today.
          </h2>
          <p className="mt-3 text-[17px] text-muted">
            Start with 50 free credits. No card, no setup fee. Pay per minute after that.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/#build" className={btnClass("brand", "lg", "rounded-full px-7")}>
              Start free <ArrowRight size={16} />
            </Link>
            <Link href="/contact" className={btnClass("secondary", "lg", "rounded-full px-7")}>
              Talk to us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
