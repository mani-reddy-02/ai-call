import React from "react";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const BTN_VARIANTS = {
  primary:
    "bg-ink text-white hover:bg-ink-2 shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_1px_2px_rgba(0,0,0,0.2)]",
  brand:
    "bg-brand-600 text-white hover:bg-brand-700 shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_8px_20px_-8px_rgba(122,80,220,0.7)]",
  secondary:
    "bg-paper text-ink border border-line hover:border-line-2 hover:bg-canvas shadow-card",
  ghost: "text-ink-2 hover:text-ink hover:bg-canvas",
  onStage: "bg-white/[0.07] text-white border border-white/15 hover:bg-white/[0.12]",
} as const;

const BTN_SIZES = {
  sm: "h-8 px-3 text-[13px] rounded-lg gap-1.5",
  md: "h-10 px-4 text-[14px] rounded-[10px] gap-2",
  lg: "h-12 px-5 text-[15px] rounded-xl gap-2",
} as const;

export function btnClass(
  variant: keyof typeof BTN_VARIANTS = "primary",
  size: keyof typeof BTN_SIZES = "md",
  extra?: string,
) {
  const sizeTokens =
    extra && /(^|\s)rounded-/.test(extra)
      ? BTN_SIZES[size]
          .split(" ")
          .filter((token) => !token.startsWith("rounded-"))
          .join(" ")
      : BTN_SIZES[size];
  return cx(
    "btn inline-flex items-center justify-center font-medium whitespace-nowrap transition-[background-color,border-color,color,transform,translate,box-shadow] duration-200 active:scale-[0.98] select-none cursor-pointer",
    (variant === "primary" || variant === "brand") &&
      "btn-fill magnet hover:shadow-[0_14px_30px_-12px_rgba(91,59,224,0.7)]",
    BTN_VARIANTS[variant],
    sizeTokens,
    extra,
  );
}

export function LiveDot({ tone = "ok" }: { tone?: "ok" | "brand" | "warn" }) {
  return (
    <span className="relative inline-flex w-2 h-2">
      <span
        className={cx(
          "absolute inset-0 rounded-full animate-pulse-dot",
          tone === "ok" ? "bg-ok" : tone === "brand" ? "bg-brand-500" : "bg-warn",
        )}
      />
    </span>
  );
}

const CHIP_TONES = {
  neutral: "bg-canvas text-ink-2 border-line",
  brand: "bg-brand-50 text-brand-700 border-brand-100",
  ok: "bg-ok-soft text-ok border-[#C7EBD9]",
  warn: "bg-[#FBF0E2] text-warn border-[#F1DDBF]",
  info: "bg-[#E5EEFA] text-info border-[#CFDFF3]",
} as const;

export function Chip({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof CHIP_TONES;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11.5px] font-medium leading-none",
        CHIP_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 font-semibold tracking-[0.03em] text-[15px] text-ink select-none", className)}>
      <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0" />
      <span>LeadUp</span>
    </span>
  );
}

export function AppFrame({
  title,
  children,
  className,
  right,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className={cx("swing", className)}>
      <div className="tilt h-full flex flex-col rounded-2xl border border-line bg-paper shadow-lift overflow-hidden">
        <div className="flex items-center gap-3 h-11 px-4 border-b border-line bg-paper">
          <span className="hidden sm:flex gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-line" />
            <span className="w-2.5 h-2.5 rounded-full bg-line" />
            <span className="w-2.5 h-2.5 rounded-full bg-line" />
          </span>
          <BrandWordmark className="text-[11px] shrink-0 ml-1" />
          {title && (
            <>
              <span className="text-line-2 -mx-1">/</span>
              <span className="min-w-0 text-[13px] text-muted font-medium truncate">{title}</span>
            </>
          )}
          {right && <span className="ml-auto shrink-0 whitespace-nowrap">{right}</span>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function IntegrationBadge({
  kind,
  size = 15,
}: {
  kind: "whatsapp" | "meta" | "gcal" | "sheets" | "hubspot" | "zoho";
  size?: number;
}) {
  const map = {
    whatsapp: { bg: "#25D366", label: "W" },
    meta: { bg: "#0668E1", label: "M" },
    gcal: { bg: "#4285F4", label: "31" },
    sheets: { bg: "#188038", label: "S" },
    hubspot: { bg: "#FF7A59", label: "H" },
    zoho: { bg: "#E42527", label: "Z" },
  } as const;
  const item = map[kind];
  return (
    <span
      aria-hidden="true"
      className="inline-grid place-items-center rounded-[4px] font-bold text-white shrink-0 leading-none"
      style={{
        width: size,
        height: size,
        background: item.bg,
        fontSize: Math.max(8, Math.round(size * 0.58)),
      }}
    >
      {item.label}
    </span>
  );
}
