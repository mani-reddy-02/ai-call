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

      {/* Agentic tools — clean 2-column specification list */}
      <section className="py-14 sm:py-20 border-t border-line">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6 grid lg:grid-cols-[0.9fr_1.3fr] gap-10 items-start">
          <div>
            <div className="t-eyebrow text-brand-600">Mid-call actions</div>
            <h2 className="mt-2 text-[28px] sm:text-[36px] font-semibold tracking-tight leading-[1.12]">
              Works while she talks.
            </h2>
            <p className="mt-3 text-[16px] text-muted leading-relaxed">
              Every AI employee can trigger real tools mid-conversation — sending WhatsApp links, booking calendar
              slots, or syncing your CRM before hanging up.
            </p>
          </div>

          <div className="divide-y divide-line border-y border-line">
            {[
              {
                icon: <IntegrationBadge kind="whatsapp" size={16} />,
                title: "WhatsApp",
                detail: "Sends brochures, payment links, or Google Maps pins mid-call.",
              },
              {
                icon: <CalendarCheck size={16} className="text-ok" />,
                title: "Google Calendar",
                detail: "Checks live slot availability and books appointments directly.",
              },
              {
                icon: <IntegrationBadge kind="hubspot" size={16} />,
                title: "CRM & Sheets",
                detail: "Reads lead context before dialing and writes back structured outcomes.",
              },
              {
                icon: <Code2 size={16} className="text-brand-600" />,
                title: "Custom APIs",
                detail: "Queries your pricing, loan eligibility, or inventory endpoints live.",
              },
              {
                icon: <PhoneForwarded size={16} className="text-brand-600" />,
                title: "Warm Call Transfer",
                detail: "Routes qualified high-intent callers straight to a live rep.",
              },
              {
                icon: <Brain size={16} className="text-brand-600" />,
                title: "Caller Memory",
                detail: "Recalls prior calls, language preference, and promised follow-ups.",
              },
            ].map((item) => (
              <div key={item.title} className="py-3.5 flex items-start gap-3.5">
                <span className="mt-0.5 grid place-items-center w-8 h-8 rounded-lg bg-canvas border border-line shrink-0">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold text-ink">{item.title}</div>
                  <div className="text-[13.5px] text-muted">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Built in — clean 3-column specification strip */}
      <section className="py-14 sm:py-20 bg-canvas/70 border-y border-line">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-line bg-paper p-5">
              <div className="flex items-center justify-between text-[13px] text-ok font-medium">
                <span>+91 Business Numbers</span>
                <ShieldCheck size={16} />
              </div>
              <h3 className="mt-2 text-[17px] font-semibold text-ink">KYC &amp; DLT-ready</h3>
              <p className="mt-1.5 text-[13.5px] text-muted leading-relaxed">
                Dedicated Indian numbers verified in your business name with respectful calling hours enforced.
              </p>
            </div>

            <div className="rounded-xl border border-line bg-paper p-5">
              <div className="flex items-center justify-between text-[13px] text-brand-600 font-medium">
                <span>Auto-retries</span>
                <RefreshCw size={15} />
              </div>
              <h3 className="mt-2 text-[17px] font-semibold text-ink">Busy &amp; callback handling</h3>
              <p className="mt-1.5 text-[13.5px] text-muted leading-relaxed">
                Reschedules unanswered or “call me later” leads automatically without duplicate dialing.
              </p>
            </div>

            <div className="rounded-xl border border-line bg-paper p-5">
              <div className="flex items-center justify-between text-[13px] text-brand-600 font-medium">
                <span>Reliability</span>
                <UserCheck size={16} />
              </div>
              <h3 className="mt-2 text-[17px] font-semibold text-ink">Built for real volume</h3>
              <p className="mt-1.5 text-[13.5px] text-muted leading-relaxed">
                Recovers mid-call, enforces spend floors, and logs every transcript and webhook delivery.
              </p>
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

          <div className="rounded-2xl p-5 sm:p-6 bg-stage text-white shadow-stage border border-[#2D2B27] font-mono text-[13px] leading-relaxed">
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
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-[820px] px-5 sm:px-6 text-center">
          <h2 className="text-[30px] sm:text-[42px] font-bold tracking-tight leading-[1.1]">
            Your first AI telecaller can be live today.
          </h2>
          <p className="mt-3 text-[16px] text-muted">
            Start with 50 free credits. No card, no setup fee. Pay per minute after that.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className={btnClass("brand", "lg", "rounded-full px-7")}>
              Create workspace <ArrowRight size={16} />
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
