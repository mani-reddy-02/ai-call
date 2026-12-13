import Link from "next/link";
import { ArrowRight, Ear, FlaskConical, Mic2, Users } from "lucide-react";
import { AudioShowcase } from "@/components/voices/AudioShowcase";
import { EnhanceWidget } from "@/components/voices/EnhanceWidget";
import { btnClass } from "@/components/ui/Primitives";

export default async function VoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const initialLang = params.lang ?? "hindi";

  return (
    <div className="bg-grid-subtle">
      <section className="py-12 sm:py-20 text-center">
        <div className="mx-auto max-w-[960px] px-5 sm:px-6">
          <div className="t-eyebrow text-brand-600">Voices</div>
          <h1 className="mt-3 text-[38px] sm:text-[56px] font-bold tracking-[-0.035em] leading-[1.07]">
            India&apos;s most <span className="text-brand-600">natural-sounding</span> voices.
          </h1>
          <p className="mt-4 text-[17px] text-muted max-w-[620px] mx-auto">
            We auditioned 600+ voices, onboarded native speakers in every language and tuned for thousands of calls,
            until callers stopped noticing.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/#build" className={btnClass("brand", "lg", "rounded-full px-6")}>
              Start free <ArrowRight size={16} />
            </Link>
            <a href="#catalog" className={btnClass("secondary", "lg", "rounded-full px-6")}>
              Hear them
            </a>
          </div>

          <div className="mt-12 rounded-[28px] border border-line bg-paper shadow-lift p-6 sm:p-8 text-left">
            <div className="t-eyebrow text-center text-brand-700">How we built them</div>
            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  icon: Users,
                  stat: "600+",
                  title: "Voices auditioned",
                  desc: "From across India: accents, ages, pace and warmth.",
                },
                {
                  icon: Mic2,
                  stat: "7",
                  title: "Languages, native-reviewed",
                  desc: "Native speakers onboarded for every language we speak.",
                },
                {
                  icon: FlaskConical,
                  stat: "1000s",
                  title: "Test calls, tuned",
                  desc: "Pace, pauses and pronunciation adjusted call by call.",
                },
                {
                  icon: Ear,
                  stat: "Human",
                  title: "Conversation, studied",
                  desc: "How people take turns, interrupt, agree and hang up.",
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="text-center">
                    <span className="mx-auto grid place-items-center w-11 h-11 rounded-2xl bg-brand-600 text-white shadow-card">
                      <Icon size={18} />
                    </span>
                    <div className="mt-4 text-[28px] font-bold tracking-tight text-ink">{step.stat}</div>
                    <div className="mt-1 text-[14px] font-semibold text-ink">{step.title}</div>
                    <p className="mt-1 text-[13px] text-muted leading-snug">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="catalog" className="py-12 sm:py-16 bg-paper border-y border-line">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
          <h2 className="text-[28px] sm:text-[36px] font-semibold tracking-tight mb-6">
            Explore voices across 7 languages &amp; 8 industries
          </h2>
          <AudioShowcase initialLang={initialLang} />
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-[920px] px-5 sm:px-6">
          <div className="text-center mb-8">
            <div className="t-eyebrow text-brand-600">Script polish</div>
            <h2 className="mt-2 text-[28px] sm:text-[38px] font-semibold tracking-tight">
              Natural phrasing, automatically enhanced.
            </h2>
            <p className="mt-2 text-[15.5px] text-muted">
              Toggle Enhance to see how LeadUp applies respectful honorifics, lakh/crore numbers, and local phrasing.
            </p>
          </div>
          <EnhanceWidget />
        </div>
      </section>
    </div>
  );
}
