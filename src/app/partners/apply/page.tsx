import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { btnClass } from "@/components/ui/Primitives";

export default function PartnersPage() {
  return (
    <div className="py-12 sm:py-20 bg-grid-subtle">
      <div className="mx-auto max-w-[820px] px-5 sm:px-6">
        <div className="t-eyebrow text-brand-600">Partners</div>
        <h1 className="mt-2 text-[36px] sm:text-[50px] font-bold tracking-tight leading-[1.08]">
          Deploy AI telecalling for your clients.
        </h1>
        <p className="mt-4 text-[17px] text-muted leading-relaxed">
          Agencies, CRM implementers, and voice consultants use LeadUp to automate lead response and qualification
          across Indian businesses.
        </p>

        <div className="mt-8 rounded-[24px] border border-line bg-paper p-6 sm:p-8 shadow-lift">
          <h2 className="text-[20px] font-semibold text-ink">Partner benefits</h2>
          <ul className="mt-4 grid gap-3 text-[15px] text-ink-2">
            {[
              "Manage multiple client workspaces from one partner portal",
              "Dedicated onboarding support for custom CRM & WhatsApp workflows",
              "Volume pricing and recurring revenue share",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="grid place-items-center w-5 h-5 rounded-full bg-ok-soft text-ok shrink-0">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/contact" className={btnClass("brand", "lg", "rounded-full px-6")}>
              Apply via contact <ArrowRight size={16} />
            </Link>
            <Link href="/voices" className={btnClass("secondary", "lg", "rounded-full px-6")}>
              Hear sample calls
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
