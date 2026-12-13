import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { CampaignsMonitorCard, InboundFlow, InstantLeadsFlow } from "@/components/simulators/ChannelSimulators";
import { btnClass } from "@/components/ui/Primitives";

const PRODUCTS = {
  "instant-leads": {
    eyebrow: "Instant leads",
    title: "Call every new enquiry in under 30 seconds.",
    subtitle:
      "Connect Meta Lead Ads, website forms, or your CRM webhook. LeadUp dials immediately in the caller's language.",
    points: [
      "Sub-30s trigger from Meta Lead Ads, Typeform, Webflow, or custom webhooks",
      "Qualifies budget, timeline, and intent before booking calendar slots",
      "Sends WhatsApp location & brochure mid-call",
    ],
  },
  campaigns: {
    eyebrow: "Bulk campaigns",
    title: "Hand over the list. Get back the interested ones.",
    subtitle:
      "Upload CSVs or connect Google Sheets to call thousands of leads concurrently with automatic retry schedules.",
    points: [
      "Dial up to as many calls simultaneously as your channel pool allows",
      "Enforce DND/DLT calling windows and automatic callback retries",
      "Live outcome breakdown with CSV/webhook export",
    ],
  },
  inbound: {
    eyebrow: "Inbound",
    title: "Answer your business number on the 1st ring, 24/7.",
    subtitle:
      "Replace rigid IVR menus with an AI employee who handles FAQs, qualifies leads, books appointments, or transfers warm callers.",
    points: [
      "0 seconds on hold — even after hours or on weekends",
      "Speaks Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, and English",
      "Warm transfers high-intent callers straight to your sales team",
    ],
  },
} as const;

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = PRODUCTS[slug as keyof typeof PRODUCTS];
  if (!item) notFound();

  return (
    <div className="py-12 sm:py-20 bg-grid-subtle">
      <div className="mx-auto max-w-[1120px] px-5 sm:px-6">
        <div className="max-w-[740px]">
          <div className="t-eyebrow text-brand-600">{item.eyebrow}</div>
          <h1 className="mt-3 text-[36px] sm:text-[52px] font-bold tracking-tight leading-[1.08]">{item.title}</h1>
          <p className="mt-4 text-[17px] text-muted leading-relaxed">{item.subtitle}</p>
          <ul className="mt-6 grid gap-2.5 text-[15px] text-ink-2">
            {item.points.map((p) => (
              <li key={p} className="flex items-start gap-2.5">
                <span className="grid place-items-center w-5 h-5 rounded-full bg-ok-soft text-ok shrink-0 mt-0.5">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/#build" className={btnClass("brand", "lg", "rounded-full px-6")}>
              Build this employee <ArrowRight size={16} />
            </Link>
            <Link href="/pricing" className={btnClass("secondary", "lg", "rounded-full px-6")}>
              See pricing
            </Link>
          </div>
        </div>

        <div className="mt-12">
          {slug === "instant-leads" ? (
            <InstantLeadsFlow />
          ) : slug === "campaigns" ? (
            <CampaignsMonitorCard />
          ) : (
            <InboundFlow />
          )}
        </div>
      </div>
    </div>
  );
}
