"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { getFirebaseAuth } from "@/lib/firebaseClient";
import { btnClass } from "@/components/ui/Primitives";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, configured } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/app");
    }
  }, [authLoading, user, router]);

  const bootstrapAndGo = async () => {
    const token = await getFirebaseAuth().currentUser?.getIdToken();
    if (token) {
      await fetch("/api/auth/bootstrap", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
    }
    router.push("/app");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      setError("Firebase client keys are not configured in .env.local.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
      await bootstrapAndGo();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    if (!configured) {
      setError("Firebase client keys are not configured in .env.local.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(getFirebaseAuth(), provider);
      await bootstrapAndGo();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="py-12 sm:py-20 bg-grid-subtle">
      <div className="mx-auto max-w-[460px] px-5 sm:px-6">
        <div className="text-center mb-8">
          <div className="t-eyebrow text-brand-600">Welcome back</div>
          <h1 className="mt-2 text-[32px] sm:text-[40px] font-bold tracking-tight">Sign in to LeadUp</h1>
          <p className="mt-2 text-[15px] text-muted">
            Access your AI telecalling agents, live calls, campaigns, and wallet.
          </p>
        </div>

        <div className="rounded-[24px] border border-line bg-paper shadow-lift p-6 sm:p-8 grid gap-4">
          {!configured && (
            <div className="rounded-xl border border-warn/30 bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
              Firebase Web config (`NEXT_PUBLIC_FIREBASE_*`) is missing in <code>.env.local</code>.
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid gap-4">
            <label className="grid gap-1.5 text-[13.5px] font-medium text-ink-2">
              Work email
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full h-11 rounded-xl border border-line bg-paper pl-10 pr-3.5 text-[15px] text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                />
              </div>
            </label>

            <label className="grid gap-1.5 text-[13.5px] font-medium text-ink-2">
              Password
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 rounded-xl border border-line bg-paper pl-10 pr-3.5 text-[15px] text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={busy}
              className={btnClass("brand", "lg", "w-full rounded-full mt-1")}
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <>Sign in <ArrowRight size={15} /></>}
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-line" />
            <span className="mx-3 text-[12px] text-faint uppercase">or</span>
            <div className="flex-grow border-t border-line" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className={btnClass("secondary", "lg", "w-full rounded-full")}
          >
            Continue with Google
          </button>

          <p className="text-center text-[13.5px] text-muted mt-1">
            New to LeadUp?{" "}
            <Link href="/register" className="font-semibold text-brand-700 hover:underline">
              Create your workspace
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
