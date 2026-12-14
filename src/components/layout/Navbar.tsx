"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, LogOut, Megaphone, Menu, PhoneIncoming, X, Zap } from "lucide-react";
import { NAV_LINKS, PRODUCT_LINKS } from "@/data/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { BrandWordmark, btnClass, cx } from "@/components/ui/Primitives";

function ProductIcon({ name }: { name: "zap" | "megaphone" | "phone-incoming" }) {
  if (name === "zap") return <Zap size={16} className="text-brand-600" />;
  if (name === "megaphone") return <Megaphone size={16} className="text-brand-600" />;
  return <PhoneIncoming size={16} className="text-brand-600" />;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [productOpen, setProductOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProductOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProductOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-2 pointer-events-none">
      <div className="mx-auto max-w-[1160px] pointer-events-auto">
        <div className="flex items-center justify-between gap-4 h-14 px-4 sm:px-5 rounded-full border border-line bg-paper/90 backdrop-blur-md shadow-card">
          <div className="flex items-center gap-6">
            <Link href="/" aria-label="LeadUp home" className="shrink-0">
              <BrandWordmark />
            </Link>

            <nav aria-label="Main" className="hidden md:flex items-center gap-1">
              <div ref={dropdownRef} className="relative">
                <button
                  type="button"
                  aria-expanded={productOpen}
                  onClick={() => setProductOpen((v) => !v)}
                  className={cx(
                    "inline-flex items-center gap-1 h-9 px-3 rounded-full text-[13.5px] font-medium transition-colors cursor-pointer",
                    productOpen ? "bg-canvas text-ink" : "text-ink-2 hover:text-ink hover:bg-canvas",
                  )}
                >
                  Product
                  <ChevronDown
                    size={14}
                    className={cx("transition-transform duration-200", productOpen && "rotate-180")}
                  />
                </button>

                {productOpen && (
                  <div className="absolute left-0 top-[calc(100%+10px)] w-[330px] rounded-2xl border border-line bg-paper shadow-lift p-2 grid gap-1">
                    {PRODUCT_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setProductOpen(false)}
                        className="flex items-start gap-3 rounded-xl p-2.5 hover:bg-canvas transition-colors"
                      >
                        <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-50 border border-brand-100 shrink-0 mt-0.5">
                          <ProductIcon name={item.iconName} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13.5px] font-semibold text-ink">{item.label}</span>
                          <span className="block text-[12px] text-muted leading-snug mt-0.5">{item.desc}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center h-9 px-3 rounded-full text-[13.5px] font-medium text-ink-2 hover:text-ink hover:bg-canvas transition-colors"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/#developers"
                className="inline-flex items-center h-9 px-3 rounded-full text-[13.5px] font-medium text-ink-2 hover:text-ink hover:bg-canvas transition-colors"
              >
                API
              </Link>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <Link
                  href="/app"
                  className={btnClass("brand", "sm", "h-9 px-4 rounded-full text-[13.5px]")}
                >
                  Workspace <ArrowRight size={14} />
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13.5px] font-medium text-ink-2 hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
                >
                  <LogOut size={14} /> Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center h-9 px-3.5 rounded-full text-[13.5px] font-medium text-ink-2 hover:text-ink hover:bg-canvas transition-colors"
                >
                  Sign in
                </Link>
                <Link href="/register" className={btnClass("brand", "sm", "h-9 px-4 rounded-full text-[13.5px]")}>
                  Start free <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden grid place-items-center w-9 h-9 rounded-full hover:bg-canvas text-ink"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden mt-2 rounded-2xl border border-line bg-paper shadow-lift p-4 grid gap-2">
            <div className="t-eyebrow text-[10.5px] text-faint px-2 pt-1">Product</div>
            {PRODUCT_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-canvas text-[14px] font-medium"
              >
                <ProductIcon name={item.iconName} />
                {item.label}
              </Link>
            ))}
            <div className="border-t border-line my-1" />
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="px-2 py-2 rounded-xl hover:bg-canvas text-[14px] font-medium text-ink-2"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 flex gap-2">
              {user ? (
                <>
                  <Link
                    href="/app"
                    onClick={() => setMobileOpen(false)}
                    className={btnClass("brand", "md", "flex-1 rounded-full")}
                  >
                    Workspace <ArrowRight size={15} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                    className={btnClass("secondary", "md", "rounded-full")}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className={btnClass("secondary", "md", "flex-1 rounded-full")}
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className={btnClass("brand", "md", "flex-1 rounded-full")}
                  >
                    Start free <ArrowRight size={15} />
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
