import Link from "next/link";
import { FOOTER_COLUMNS } from "@/data/navigation";
import { BrandWordmark } from "@/components/ui/Primitives";

export function Footer() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-6 py-14 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
          <div>
            <BrandWordmark />
            <p className="mt-4 text-[13.5px] leading-relaxed text-muted max-w-[240px]">
              AI employees that make your business calls: every lead, every list, in seven Indian languages.
            </p>
            <a
              href="mailto:support@leadup.com"
              className="mt-4 inline-block text-[13.5px] font-medium text-ink-2 hover:text-brand-600 transition-colors"
            >
              support@leadup.com
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <div className="text-[12.5px] font-semibold text-ink">{col.title}</div>
                <ul className="mt-3 grid gap-2 text-[13px] text-muted">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="hover:text-ink transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-wrap items-center justify-between gap-4 text-[12.5px] text-muted">
          <div className="flex flex-wrap items-center gap-4">
            <span>© 2026 LeadUp</span>
            <Link href="/contact" className="hover:text-ink">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-ink">
              Privacy
            </Link>
            <Link href="/pricing" className="hover:text-ink">
              Refunds
            </Link>
          </div>
          <div className="flex items-center gap-3 text-[12px] text-faint">
            <span>Local prototype build</span>
            <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-ink-2 font-medium">
              7 Indian Languages
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
