"use client";

import React, { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { btnClass, cx } from "@/components/ui/Primitives";

const BUSINESS_TYPES = ["Real Estate", "Clinic", "Coaching", "D2C", "Legal", "SaaS", "E-commerce", "Other"];
const BUSINESS_SIZES = [
  "Solo (1 person)",
  "2-10 employees",
  "11-50 employees",
  "51-200 employees",
  "200+ employees",
];
const CALL_VOLUMES = ["Under 1,000", "1,000 - 5,000", "5,000 - 20,000", "20,000 - 50,000", "50,000+"];

const INPUT_CLASS =
  "w-full h-11 rounded-xl border border-line bg-paper px-3.5 text-[15px] text-ink placeholder:text-faint outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100 transition";

function SelectField({ name, label, options }: { name: string; label: string; options: string[] }) {
  return (
    <label className="grid gap-1.5 text-[13.5px] font-medium text-ink-2">
      {label}
      <select name={name} required defaultValue="" className={cx(INPUT_CLASS, "pr-9")}>
        <option value="" disabled>
          Select
        </option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function ContactPage() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const entries = Object.fromEntries(new FormData(e.currentTarget).entries());
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...entries, challenge: entries.message }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="py-12 sm:py-20 bg-grid-subtle">
      <div className="mx-auto max-w-[760px] px-5 sm:px-6">
        <div className="text-center mb-8">
          <div className="t-eyebrow text-brand-600">Contact</div>
          <h1 className="mt-2 text-[34px] sm:text-[46px] font-bold tracking-tight">Talk to us</h1>
          <p className="mt-2 text-[16px] text-muted">
            Tell us about your call volume and languages — our team replies within one working day.
          </p>
        </div>

        {status === "sent" ? (
          <div className="rounded-[24px] border border-line bg-paper shadow-lift p-8 text-center">
            <span className="mx-auto grid place-items-center w-12 h-12 rounded-full bg-ok-soft text-ok">
              <Check size={22} strokeWidth={3} />
            </span>
            <h2 className="mt-4 text-[22px] font-semibold tracking-tight">Thanks, we&apos;ll be in touch.</h2>
            <p className="mt-1 text-[15px] text-muted">Usually within one working day.</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="rounded-[24px] border border-line bg-paper shadow-lift p-6 sm:p-8 grid gap-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="grid gap-1.5 text-[13.5px] font-medium text-ink-2">
                Name
                <input name="name" required autoComplete="name" className={INPUT_CLASS} placeholder="Your name" />
              </label>
              <label className="grid gap-1.5 text-[13.5px] font-medium text-ink-2">
                Business
                <input name="business" autoComplete="organization" className={INPUT_CLASS} placeholder="Company name" />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="grid gap-1.5 text-[13.5px] font-medium text-ink-2">
                Work email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className={INPUT_CLASS}
                  placeholder="you@company.com"
                />
              </label>
              <label className="grid gap-1.5 text-[13.5px] font-medium text-ink-2">
                Phone
                <input
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  className={INPUT_CLASS}
                  placeholder="+91 98xxx xxxxx"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <SelectField name="businessType" label="Business type" options={BUSINESS_TYPES} />
              <SelectField name="businessSize" label="Business size" options={BUSINESS_SIZES} />
              <SelectField name="numberOfCalls" label="Calls per month" options={CALL_VOLUMES} />
            </div>

            <label className="grid gap-1.5 text-[13.5px] font-medium text-ink-2">
              What should your AI employee do?
              <textarea
                name="message"
                rows={4}
                className={cx(INPUT_CLASS, "h-auto py-3 resize-none")}
                placeholder="e.g. Call 5,000 old enquiries a month in Hindi and Marathi and book site visits."
              />
            </label>

            <input name="_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={status === "sending"}
                className={btnClass("brand", "lg", "rounded-full disabled:opacity-60")}
              >
                {status === "sending" ? (
                  "Sending…"
                ) : (
                  <>
                    Send <ArrowRight size={16} />
                  </>
                )}
              </button>
              {status === "error" && (
                <span className="text-[13.5px] text-[#C7434A]">Couldn&apos;t send. Email support@leadup.com instead.</span>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
