export interface ProductNavItem {
  label: string;
  desc: string;
  href: string;
  iconName: "zap" | "megaphone" | "phone-incoming";
}

export const PRODUCT_LINKS: ProductNavItem[] = [
  {
    label: "Instant leads",
    desc: "Call every new enquiry in under 30 seconds.",
    href: "/product/instant-leads",
    iconName: "zap",
  },
  {
    label: "Bulk campaigns",
    desc: "Work through lists with concurrent dialing and auto-retries.",
    href: "/product/campaigns",
    iconName: "megaphone",
  },
  {
    label: "Inbound",
    desc: "Answer your business number on the 1st ring, 24/7.",
    href: "/product/inbound",
    iconName: "phone-incoming",
  },
];

export const NAV_LINKS = [
  { label: "Voices", href: "/voices" },
  { label: "Pricing", href: "/pricing" },
  { label: "Partners", href: "/partners/apply" },
];

export const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Instant leads", href: "/product/instant-leads" },
      { label: "Bulk campaigns", href: "/product/campaigns" },
      { label: "Inbound", href: "/product/inbound" },
      { label: "Workspace", href: "/app" },
    ],
  },
  {
    title: "Voices",
    links: [
      { label: "Hindi", href: "/voices?lang=hindi" },
      { label: "Telugu", href: "/voices?lang=telugu" },
      { label: "Tamil", href: "/voices?lang=tamil" },
      { label: "All 7 languages", href: "/voices" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Lead intake API", href: "/#developers" },
      { label: "Webhooks", href: "/app" },
      { label: "Sarvam AI setup", href: "/app" },
    ],
  },
  {
    title: "Pricing",
    links: [
      { label: "Standard & Premium", href: "/pricing" },
      { label: "Cost estimator", href: "/pricing#faq" },
      { label: "Business numbers", href: "/pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Contact us", href: "/contact" },
      { label: "Partner program", href: "/partners/apply" },
      { label: "Start free", href: "/app" },
    ],
  },
];
