export interface PricingTier {
  id: string;
  name: string;
  badge?: string;
  prefix?: string;
  price: string;
  unit: string;
  desc: string;
  cta: string;
  href: string;
  featured?: boolean;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "standard",
    name: "Standard voice",
    price: "₹5",
    unit: "/ min",
    desc: "Natural Indian voices across all 7 languages. Great for lead qualification, reminders, and follow-ups.",
    cta: "Start with 50 free credits",
    href: "/app",
  },
  {
    id: "premium",
    name: "Premium voice",
    badge: "Most popular",
    price: "₹6.8",
    unit: "/ min",
    desc: "Ultra-expressive studio-tuned voices with lower latency and warmer conversational cadence.",
    cta: "Try in workspace",
    href: "/app",
    featured: true,
  },
  {
    id: "enterprise",
    name: "High volume",
    prefix: "Starting from",
    price: "Custom",
    unit: "",
    desc: "Dedicated concurrency pools, custom CRM integrations, and volume per-minute rates for 50k+ mins/mo.",
    cta: "Talk to us",
    href: "/contact",
  },
];

export const PRICING_RULES = [
  {
    num: "01",
    title: "1 credit = ₹1",
    desc: "Simple rupee-denominated credits. Top up anytime and use them across any AI employee.",
  },
  {
    num: "02",
    title: "Credits never expire",
    desc: "No monthly seat fees or use-it-or-lose-it expiry. Your balance stays until you use it.",
  },
  {
    num: "03",
    title: "Pay only for talk time",
    desc: "Unanswered or failed dials cost ₹0. You are only billed for connected conversation seconds.",
  },
];

export const PRICING_INCLUDED = [
  "All 7 Indian languages included",
  "Instant lead intake API & webhooks",
  "Bulk campaign dialer & auto-retries",
  "WhatsApp, Calendar & CRM tool calls",
  "Live transcripts & structured extraction",
  "DLT-ready business number support",
];

export const PRICING_FAQS = [
  {
    q: "How does billing per second work?",
    a: "Calls are metered per second after a 15-second minimum connected floor. Unanswered calls are never billed.",
  },
  {
    q: "Do I need a credit card to start?",
    a: "No. Every new workspace starts with ₹50 (50 free credits) so you can test live calls and campaigns right away.",
  },
  {
    q: "Can I use my own Sarvam AI key?",
    a: "Yes. You can configure your Sarvam AI subscription key directly in the Workspace → Wallet & Sarvam AI tab or in .env.local.",
  },
  {
    q: "How much does a dedicated +91 business number cost?",
    a: "Dedicated DLT-registered +91 numbers with 1 concurrent channel are ₹649/month, deducted from your credit balance.",
  },
];
