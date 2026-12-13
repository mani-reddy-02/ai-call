import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ChannelLineSimulator, MonthlyCostEstimator, PricingFaq } from "@/components/pricing/PricingInteractive";
import { PRICING_INCLUDED, PRICING_RULES, PRICING_TIERS } from "@/data/pricing";
import { Chip, btnClass, cx } from "@/components/ui/Primitives";

export default function PricingPage() {
  return (
    <div className="bg-grid-subtle">
      <section className="py-12 sm:py-20">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6 text-center">
          <div className="t-eyebrow text-brand-600">Pricing</div>
          <h1 className="mt-3 text-[38px] sm:text-[56px] font-bold tracking-[-0.035em] leading-[1.07]">
            Pay for talk time. <span className="text-muted">Nothing else.</span>
          </h1>
          <p className="mt-4 text-[17px] text-muted max-w-[600px] mx-auto">
            No monthly subscription and no setup fee. Pick a voice tier, top up when you need to, and your credits
            never expire.
          </p>

          <div className="mt-10 grid md:grid-cols-3 gap-4 text-left">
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

          <p className="mt-5 text-[13px] text-muted">50 free credits on signup · No card required · Prices exclude GST</p>

          <div className="mt-12 grid md:grid-cols-3 gap-5 text-left">
            {PRICING_RULES.map((rule) => (
              <div key={rule.num} className="rounded-2xl border border-line bg-paper p-5 shadow-card">
                <div className="font-mono text-[12px] text-brand-600 font-semibold">{rule.num}</div>
                <h3 className="mt-2 text-[17px] font-semibold text-ink">{rule.title}</h3>
                <p className="mt-1 text-[14px] text-muted leading-relaxed">{rule.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-paper border-y border-line">
        <div className="mx-auto max-w-[1000px] px-5 sm:px-6 grid gap-10">
          <div>
            <div className="t-eyebrow text-brand-600">Numbers &amp; channels</div>
            <h2 className="mt-2 text-[28px] sm:text-[36px] font-semibold tracking-tight">
              Your number, and how many calls it takes at once.
            </h2>
            <div className="mt-6 grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-line bg-canvas/50 p-5">
                <div className="text-[15px] font-semibold text-ink">Business number</div>
                <div className="mt-1 font-mono text-[22px] font-bold text-ink">
                  ₹649 <span className="text-[13px] font-normal text-muted">/ month · from credits, excl. GST</span>
                </div>
                <ul className="mt-4 grid gap-2 text-[13.5px] text-ink-2">
                  <li>• Your own dedicated +91 number</li>
                  <li>• Includes 1 channel</li>
                  <li>• DLT-registered, KYC in your name</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-line bg-canvas/50 p-5">
                <div className="text-[15px] font-semibold text-ink">Extra channel</div>
                <div className="mt-1 font-mono text-[22px] font-bold text-ink">
                  ₹649 <span className="text-[13px] font-normal text-muted">/ month · from credits, excl. GST</span>
                </div>
                <ul className="mt-4 grid gap-2 text-[13.5px] text-ink-2">
                  <li>• +1 call at a time on your number</li>
                  <li>• Add or remove any month</li>
                  <li>• Works for instant, bulk and inbound</li>
                </ul>
              </div>
            </div>
          </div>

          <ChannelLineSimulator />

          <div>
            <div className="t-eyebrow text-brand-600">Estimate</div>
            <h2 className="mt-2 mb-5 text-[28px] sm:text-[36px] font-semibold tracking-tight">
              What would a month cost you?
            </h2>
            <MonthlyCostEstimator />
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-[900px] px-5 sm:px-6 grid gap-12">
          <div className="rounded-[24px] border border-line bg-paper p-6 sm:p-8 shadow-card">
            <div className="t-eyebrow text-brand-600">Every tier includes</div>
            <h2 className="mt-2 text-[26px] sm:text-[32px] font-semibold tracking-tight">No feature gates.</h2>
            <ul className="mt-6 grid sm:grid-cols-2 gap-3 text-[14.5px] text-ink-2">
              {PRICING_INCLUDED.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="grid place-items-center w-5 h-5 rounded-full bg-ok-soft text-ok shrink-0">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="t-eyebrow text-brand-600 mb-3">Questions</div>
            <PricingFaq />
          </div>
        </div>
      </section>
    </div>
  );
}
