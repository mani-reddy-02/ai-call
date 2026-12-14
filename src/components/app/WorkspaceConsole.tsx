"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bot,
  Check,
  KeyRound,
  Loader2,
  Megaphone,
  MessageSquareText,
  Mic,
  PhoneCall,
  PhoneOff,
  Play,
  Plus,
  Send,
  Square,
  Volume2,
  Wallet,
  Webhook,
  Zap,
} from "lucide-react";
import { BULBUL_V3_SPEAKERS, LANGUAGE_META } from "@/lib/sarvamConstants";
import { type MicSession, startPcmMicRecorder } from "@/lib/browserMic";
import { useAuth } from "@/components/auth/AuthProvider";
import { AppFrame, Chip, LiveDot, btnClass, cx } from "@/components/ui/Primitives";

interface WorkspaceData {
  workspace: {
    id: string;
    name: string;
    owner_name: string;
    owner_email: string;
    phone_number: string;
    credits: number;
  } | null;
  sarvam: {
    configured: boolean;
    source: "env" | "settings" | "none";
    masked: string | null;
  };
  transactions: Array<{
    id: string;
    type: string;
    amount_inr: number;
    description: string;
    created_at: string;
  }>;
  webhooks: Array<{
    id: string;
    call_id: string;
    event_type: string;
    target_url: string;
    status_code: number | null;
    response_body: string | null;
    delivered_at: string;
  }>;
}

interface AgentItem {
  id: string;
  slug: string;
  name: string;
  language_code: string;
  speaker: string;
  voice_tier: "standard" | "premium";
  channel: string;
  system_prompt: string;
  greeting: string;
  objectives_json: string;
  tools_json: string;
  lead_secret: string;
  webhook_url: string;
  status: string;
}

interface CallItem {
  id: string;
  agent_id: string;
  agent_name?: string;
  direction: string;
  caller_name: string;
  caller_phone: string;
  language_code: string;
  status: string;
  duration_sec: number;
  credits_used: number;
  outcome: string;
  summary: string;
  extracted_fields_json: string;
  actions_taken_json: string;
  transcript_json: string;
  started_at: string;
  ended_at: string | null;
}

interface CampaignItem {
  id: string;
  agent_id: string;
  agent_name?: string;
  name: string;
  status: string;
  concurrency: number;
  calling_hours: string;
  total_contacts: number;
  called_count: number;
  interested_count: number;
  callback_count: number;
  not_interested_count: number;
  retry_count: number;
}

export function WorkspaceConsole({ initialAgentId }: { initialAgentId?: string }) {
  const router = useRouter();
  const { user, loading: authLoading, authFetch } = useAuth();
  const [tab, setTab] = useState<"live-call" | "agents" | "campaigns" | "conversations" | "wallet">("live-call");
  const [ws, setWs] = useState<WorkspaceData | null>(null);
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [calls, setCalls] = useState<CallItem[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Live Call state
  const [selectedAgentId, setSelectedAgentId] = useState<string>(initialAgentId ?? "");
  const [callerName, setCallerName] = useState("");
  const [callerPhone, setCallerPhone] = useState("");
  const [activeCall, setActiveCall] = useState<CallItem | null>(null);
  const [turnInput, setTurnInput] = useState("");
  const [turnBusy, setTurnBusy] = useState(false);
  const [lastProviders, setLastProviders] = useState<{ stt?: string; llm?: string; tts?: string } | null>(null);
  const [recording, setRecording] = useState(false);
  const mediaRecRef = useRef<MicSession | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // New Agent modal/form state
  const [showNewAgent, setShowNewAgent] = useState(false);
  const [newAgentName, setNewAgentName] = useState("");
  const [newAgentLang, setNewAgentLang] = useState("hi-IN");
  const [newAgentSpeaker, setNewAgentSpeaker] = useState("priya");
  const [newAgentTier, setNewAgentTier] = useState<"standard" | "premium">("standard");
  const [newAgentPrompt, setNewAgentPrompt] = useState("");
  const [newAgentGreeting, setNewAgentGreeting] = useState("");
  const [newAgentWebhook, setNewAgentWebhook] = useState("");

  // New Campaign state
  const [showNewCamp, setShowNewCamp] = useState(false);
  const [campName, setCampName] = useState("");
  const [campContactsText, setCampContactsText] = useState("");
  const [runningCampId, setRunningCampId] = useState<string | null>(null);

  // Settings / API key input
  const [sarvamInput, setSarvamInput] = useState("");
  const [intakeResult, setIntakeResult] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4000);
  };

  const refreshAll = useCallback(async () => {
    if (!user) return;
    try {
      const [wRes, aRes, cRes, campRes] = await Promise.all([
        authFetch("/api/workspace"),
        authFetch("/api/agents"),
        authFetch("/api/calls"),
        authFetch("/api/campaigns"),
      ]);
      const parseSafe = async (res: Response) => {
        const txt = await res.text();
        if (!txt) throw new Error(`API ${res.url} returned empty response (${res.status})`);
        const parsed = JSON.parse(txt);
        if (!res.ok) throw new Error(parsed.error || `API error (${res.status})`);
        return parsed;
      };
      const [wJson, aJson, cJson, campJson] = await Promise.all([
        parseSafe(wRes),
        parseSafe(aRes),
        parseSafe(cRes),
        parseSafe(campRes),
      ]);
      setWs(wJson);
      setAgents(aJson.agents ?? []);
      setCalls(cJson.calls ?? []);
      setCampaigns(campJson.campaigns ?? []);
      if (!selectedAgentId && (aJson.agents?.length ?? 0) > 0) {
        setSelectedAgentId(initialAgentId || aJson.agents[0].id);
      }
      if (!selectedCallId && (cJson.calls?.length ?? 0) > 0) {
        setSelectedCallId(cJson.calls[0].id);
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : "Failed to load workspace data");
    } finally {
      setLoading(false);
    }
  }, [authFetch, initialAgentId, selectedAgentId, selectedCallId, user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      router.replace("/login");
      return;
    }
    void refreshAll();
  }, [authLoading, refreshAll, router, user]);

  const playBase64Wav = (b64: string) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
    if (!audioPlayerRef.current) audioPlayerRef.current = new Audio();
    audioPlayerRef.current.src = url;
    audioPlayerRef.current.play().catch(() => {});
  };

  const startLiveCall = async () => {
    if (!selectedAgentId) {
      notify("Create or select an AI agent first.");
      return;
    }
    if (!callerName.trim() || !callerPhone.trim()) {
      notify("Enter caller name and phone number to start a call.");
      return;
    }
    setTurnBusy(true);
    try {
      const res = await authFetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: selectedAgentId,
          callerName: callerName.trim(),
          callerPhone: callerPhone.trim(),
          direction: "web_test",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start call");
      setActiveCall(data.call);
      setLastProviders(null);

      // Speak greeting via Sarvam TTS if configured
      const ttsRes = await authFetch("/api/sarvam/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: data.agent.greeting,
          languageCode: data.agent.language_code,
          speaker: data.agent.speaker,
        }),
      });
      if (ttsRes.ok) {
        const tts = await ttsRes.json();
        if (tts.audioBase64) playBase64Wav(tts.audioBase64);
      }
      await refreshAll();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not start call");
    } finally {
      setTurnBusy(false);
    }
  };

  const sendTextTurn = async (textOverride?: string) => {
    const text = (textOverride ?? turnInput).trim();
    if (!activeCall || !text) return;
    setTurnBusy(true);
    if (!textOverride) setTurnInput("");
    try {
      const res = await authFetch("/api/sarvam/voice-turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callId: activeCall.id, text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Turn failed");
      setActiveCall(data.call);
      setLastProviders(data.providers);
      if (data.audioBase64) playBase64Wav(data.audioBase64);
      if (data.ended) notify(`Call completed (${data.outcome}) & billed to wallet.`);
      await refreshAll();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Turn failed");
    } finally {
      setTurnBusy(false);
    }
  };

  const toggleMicTurn = async () => {
    if (!activeCall) return;
    if (recording) {
      setRecording(false);
      setTurnBusy(true);
      try {
        const rec = mediaRecRef.current;
        mediaRecRef.current = null;
        if (!rec) return;
        const wavChunks = await rec.stop();
        const form = new FormData();
        form.append("callId", activeCall.id);
        form.append("file", wavChunks[0], "caller.wav");
        form.append("languageCode", activeCall.language_code);
        const res = await authFetch("/api/sarvam/voice-turn", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Voice turn failed");
        setActiveCall(data.call);
        setLastProviders(data.providers);
        if (data.audioBase64) playBase64Wav(data.audioBase64);
        await refreshAll();
      } catch (e) {
        notify(e instanceof Error ? e.message : "Mic capture failed");
      } finally {
        setTurnBusy(false);
      }
      return;
    }

    try {
      mediaRecRef.current = await startPcmMicRecorder();
      setRecording(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      notify(msg === "mic-denied" ? "Microphone access denied." : "Microphone unavailable.");
    }
  };

  const endActiveCall = async () => {
    if (!activeCall) return;
    setTurnBusy(true);
    try {
      const res = await authFetch(`/api/calls/${activeCall.id}/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome: activeCall.outcome === "in_progress" ? "interested" : activeCall.outcome,
          durationSec: Math.max(25, activeCall.duration_sec || 35),
        }),
      });
      const data = await res.json();
      setActiveCall(data.call);
      notify("Call ended, credits deducted & webhook logged.");
      await refreshAll();
    } finally {
      setTurnBusy(false);
    }
  };

  const createAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newAgentName,
        languageCode: newAgentLang,
        speaker: newAgentSpeaker,
        voiceTier: newAgentTier,
        channel: "instant",
        systemPrompt: newAgentPrompt,
        greeting: newAgentGreeting,
        objectives: ["Qualify caller intent", "Book appointment or callback", "Sync CRM & WhatsApp"],
        webhookUrl: newAgentWebhook,
      }),
    });
    if (res.ok) {
      const { agent } = await res.json();
      setShowNewAgent(false);
      setSelectedAgentId(agent.id);
      notify(`Created agent ${agent.name} (${agent.slug})`);
      await refreshAll();
    }
  };

  const testLeadIntake = async (agent: AgentItem) => {
    setIntakeResult(null);
    const res = await fetch(`/api/lead-intake/${agent.slug}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-LeadUp-Lead-Secret": agent.lead_secret,
      },
      body: JSON.stringify({
        name: "Priya Sharma",
        phone: "+919820011437",
        interest: "2BHK, Baner",
        budget: "₹90L",
      }),
    });
    const data = await res.json();
    setIntakeResult(JSON.stringify(data, null, 2));
    notify(`Lead intake fired for ${agent.slug} -> ${data.outcome}`);
    await refreshAll();
  };

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = campContactsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, phone, interest] = line.split(",").map((s) => s.trim());
        return { name: name || "Lead", phone: phone || "+919800000000", interest: interest || "" };
      });
    const res = await authFetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: campName,
        agentId: selectedAgentId || agents[0]?.id,
        concurrency: 4,
        contacts: lines,
      }),
    });
    if (res.ok) {
      setShowNewCamp(false);
      notify("Campaign created in Firestore.");
      await refreshAll();
    }
  };

  const runCampaignBatch = async (id: string) => {
    setRunningCampId(id);
    try {
      const res = await authFetch(`/api/campaigns/${id}/run`, { method: "POST" });
      const data = await res.json();
      notify(`Processed ${data.processed ?? 0} calls in campaign batch.`);
      await refreshAll();
    } finally {
      setRunningCampId(null);
    }
  };

  const topUpWallet = async (amount: number) => {
    await authFetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topupInr: amount }),
    });
    notify(`Added ₹${amount} credits to wallet.`);
    await refreshAll();
  };

  const saveSarvamKey = async (e: React.FormEvent) => {
    e.preventDefault();
    await authFetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sarvamApiKey: sarvamInput }),
    });
    setSarvamInput("");
    notify("Updated Sarvam API key setting.");
    await refreshAll();
  };

  const activeCallTranscript = activeCall
    ? (JSON.parse(activeCall.transcript_json) as Array<{ role: "ai" | "caller"; text: string }>)
    : [];
  const activeCallFields = activeCall ? (JSON.parse(activeCall.extracted_fields_json) as Record<string, string>) : {};
  const activeCallActions = activeCall
    ? (JSON.parse(activeCall.actions_taken_json) as Array<{ name: string; detail: string }>)
    : [];
  const selectedCall = calls.find((c) => c.id === selectedCallId) ?? calls[0] ?? null;

  if (authLoading || (!user && loading)) {
    return (
      <div className="py-24 text-center text-muted flex flex-col items-center gap-3">
        <Loader2 size={24} className="animate-spin text-brand-600" />
        <span>Loading your workspace…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-20 bg-grid-subtle">
        <div className="mx-auto max-w-[460px] px-5 text-center rounded-[24px] border border-line bg-paper p-8 shadow-lift">
          <h1 className="text-[24px] font-bold">Sign in to access your workspace</h1>
          <p className="mt-2 text-[14.5px] text-muted">
            Create an account or sign in to manage your AI agents, calls, and credits.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login" className={btnClass("brand", "md", "rounded-full px-6")}>
              Sign in
            </Link>
            <Link href="/register" className={btnClass("secondary", "md", "rounded-full px-6")}>
              Create account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12 bg-grid-subtle min-h-[calc(100vh-140px)]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Top Workspace Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="t-eyebrow text-brand-600">Workspace</span>
              <Chip tone={ws?.sarvam.configured ? "ok" : "warn"}>
                {ws?.sarvam.configured ? `Sarvam AI connected (${ws.sarvam.source})` : "Sarvam AI fallback mode"}
              </Chip>
            </div>
            <h1 className="mt-1 text-[26px] sm:text-[32px] font-bold tracking-tight">
              {ws?.workspace?.name ?? "LeadUp"} · Voice Agent Console
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-line bg-paper px-4 py-2 shadow-card flex items-center gap-3">
              <Wallet size={16} className="text-brand-600" />
              <div className="leading-tight">
                <div className="text-[11px] text-muted">Wallet credits</div>
                <div className="font-mono text-[15px] font-bold text-ink">
                  ₹{ws?.workspace?.credits?.toFixed(2) ?? "50.00"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void topUpWallet(500)}
                className="ml-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 px-2.5 py-1 text-[12px] font-semibold cursor-pointer"
              >
                +₹500
              </button>
            </div>
          </div>
        </div>

        {toast && (
          <div className="mb-4 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-[13.5px] font-medium text-brand-800 flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)} className="text-xs underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl border border-line bg-paper shadow-card mb-6">
          {[
            { id: "live-call", label: "Live Sarvam Call", icon: PhoneCall },
            { id: "agents", label: `Agents & API (${agents.length})`, icon: Bot },
            { id: "campaigns", label: `Campaigns (${campaigns.length})`, icon: Megaphone },
            { id: "conversations", label: `Conversations (${calls.length})`, icon: MessageSquareText },
            { id: "wallet", label: "Wallet & Sarvam Key", icon: KeyRound },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={cx(
                  "inline-flex items-center gap-2 h-10 px-4 rounded-xl text-[13.5px] font-medium transition-colors cursor-pointer",
                  active ? "bg-ink text-white" : "text-ink-2 hover:bg-canvas",
                )}
              >
                <Icon size={15} />
                {item.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-line bg-paper p-12 text-center text-muted">
            <Loader2 size={24} className="animate-spin mx-auto mb-2 text-brand-600" />
            Loading SQLite workspace…
          </div>
        ) : tab === "live-call" ? (
          <div className="grid lg:grid-cols-[360px_1fr] gap-6 items-start">
            {/* Call Controls */}
            <div className="rounded-2xl border border-line bg-paper p-5 shadow-card grid gap-4">
              <div>
                <label className="block text-[12.5px] font-semibold text-ink-2 mb-1.5">AI Employee</label>
                <select
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  disabled={activeCall?.status === "connected"}
                  className="w-full h-10 rounded-xl border border-line bg-paper px-3 text-[14px]"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({LANGUAGE_META[a.language_code]?.label ?? a.language_code} · {a.speaker})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-[12.5px] font-medium text-ink-2">
                  Caller Name
                  <input
                    value={callerName}
                    onChange={(e) => setCallerName(e.target.value)}
                    disabled={activeCall?.status === "connected"}
                    className="mt-1 w-full h-10 rounded-xl border border-line px-3 text-[13.5px]"
                  />
                </label>
                <label className="text-[12.5px] font-medium text-ink-2">
                  Phone
                  <input
                    value={callerPhone}
                    onChange={(e) => setCallerPhone(e.target.value)}
                    disabled={activeCall?.status === "connected"}
                    className="mt-1 w-full h-10 rounded-xl border border-line px-3 text-[13.5px]"
                  />
                </label>
              </div>

              {activeCall?.status === "connected" ? (
                <button
                  type="button"
                  onClick={() => void endActiveCall()}
                  disabled={turnBusy}
                  className="h-11 rounded-full bg-[#E5484D] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
                >
                  <PhoneOff size={16} /> End call &amp; bill
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startLiveCall()}
                  disabled={turnBusy || !selectedAgentId}
                  className={btnClass("brand", "lg", "w-full rounded-full")}
                >
                  <PhoneCall size={16} /> Start Sarvam Voice Call
                </button>
              )}

              {lastProviders && (
                <div className="rounded-xl bg-canvas border border-line p-3 text-[12px] text-ink-2 grid gap-1">
                  <div className="font-semibold text-ink">Last turn pipeline</div>
                  <div>STT: {lastProviders.stt}</div>
                  <div>LLM: {lastProviders.llm}</div>
                  <div>TTS: {lastProviders.tts}</div>
                </div>
              )}

              {!ws?.sarvam.configured && (
                <div className="rounded-xl border border-[#F1DDBF] bg-[#FBF0E2] p-3 text-[12.5px] text-warn">
                  Running in local fallback mode. Add your{" "}
                  <button type="button" onClick={() => setTab("wallet")} className="underline font-semibold cursor-pointer">
                    SARVAM_API_KEY
                  </button>{" "}
                  for live Saaras STT, Sarvam-105B LLM, and Bulbul v3 speech.
                </div>
              )}
            </div>

            {/* Live Call Stage + Extracted Data */}
            <AppFrame
              title={activeCall ? `Live Call · ${activeCall.caller_name}` : "Live Voice Sandbox"}
              right={
                activeCall ? (
                  <Chip tone={activeCall.status === "connected" ? "ok" : "brand"}>
                    <LiveDot tone={activeCall.status === "connected" ? "ok" : "brand"} />{" "}
                    {activeCall.status === "connected" ? "Connected" : activeCall.outcome.replace(/_/g, " ")}
                  </Chip>
                ) : (
                  <Chip>Ready</Chip>
                )
              }
            >
              <div className="p-5 sm:p-6 grid gap-5">
                {!activeCall ? (
                  <div className="py-12 text-center text-muted">
                    <Volume2 size={28} className="mx-auto text-brand-500 mb-2" />
                    <p className="text-[15px] font-medium text-ink">Click &ldquo;Start Sarvam Voice Call&rdquo; to talk to your agent</p>
                    <p className="text-[13px] mt-1">
                      Supports microphone WAV speech-to-text, live LLM turn-taking, mid-call CRM/WhatsApp tools, and
                      Bulbul v3 audio playback.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="max-h-[300px] overflow-y-auto grid gap-2.5 pr-1">
                      {activeCallTranscript.map((line, i) => (
                        <div
                          key={i}
                          className={cx(
                            "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed",
                            line.role === "ai"
                              ? "justify-self-start bg-canvas border border-line text-ink"
                              : "justify-self-end bg-brand-600 text-white",
                          )}
                        >
                          <div className="text-[10.5px] opacity-60 mb-0.5 uppercase font-mono">
                            {line.role === "ai" ? "AI Telecaller" : activeCall.caller_name}
                          </div>
                          {line.text}
                        </div>
                      ))}
                    </div>

                    {activeCall.status === "connected" && (
                      <div className="grid gap-2.5 pt-3 border-t border-line">
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            "Haan ji, Saturday 11 baje site visit book kar dijiye.",
                            "Budget 90 lakh ke around hai.",
                            "Abhi busy hoon, 5 baje call kijiyega.",
                          ].map((quick) => (
                            <button
                              key={quick}
                              type="button"
                              disabled={turnBusy}
                              onClick={() => void sendTextTurn(quick)}
                              className="rounded-full border border-line bg-canvas hover:bg-brand-50 px-3 py-1 text-[12px] text-ink-2 cursor-pointer"
                            >
                              {quick}
                            </button>
                          ))}
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleMicTurn()}
                            disabled={turnBusy}
                            className={cx(
                              "h-11 px-4 rounded-full inline-flex items-center gap-2 text-[13.5px] font-semibold cursor-pointer shrink-0",
                              recording ? "bg-[#E5484D] text-white" : "bg-brand-50 text-brand-700 border border-brand-200",
                            )}
                          >
                            {recording ? <Square size={14} fill="currentColor" /> : <Mic size={16} />}
                            {recording ? "Stop & Send" : "Speak"}
                          </button>

                          <input
                            value={turnInput}
                            onChange={(e) => setTurnInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void sendTextTurn();
                            }}
                            placeholder="Or type caller response…"
                            className="flex-1 h-11 rounded-full border border-line px-4 text-[14px] outline-none focus:border-brand-400"
                          />

                          <button
                            type="button"
                            disabled={turnBusy || !turnInput.trim()}
                            onClick={() => void sendTextTurn()}
                            className={btnClass("primary", "md", "h-11 px-5 rounded-full")}
                          >
                            {turnBusy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-line">
                      <div>
                        <div className="t-eyebrow text-[10.5px] text-faint mb-2">Extracted CRM fields</div>
                        <div className="flex flex-wrap gap-1.5">
                          {Object.keys(activeCallFields).length === 0 ? (
                            <span className="text-[12.5px] text-muted">None extracted yet</span>
                          ) : (
                            Object.entries(activeCallFields).map(([k, v]) => (
                              <Chip key={k} tone="brand">
                                {k}: {v}
                              </Chip>
                            ))
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="t-eyebrow text-[10.5px] text-faint mb-2">Mid-call actions executed</div>
                        <div className="grid gap-1">
                          {activeCallActions.length === 0 ? (
                            <span className="text-[12.5px] text-muted">Waiting for tool triggers</span>
                          ) : (
                            activeCallActions.map((act, idx) => (
                              <div key={idx} className="text-[12.5px] text-ok flex items-center gap-1.5">
                                <Check size={13} strokeWidth={3} />
                                <span className="font-semibold">{act.name}</span>
                                <span className="text-muted">· {act.detail}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </AppFrame>
          </div>
        ) : tab === "agents" ? (
          <div className="grid gap-5">
            <div className="flex justify-between items-center">
              <h2 className="text-[20px] font-semibold">AI Telecalling Employees &amp; Lead Intake Endpoints</h2>
              <button
                type="button"
                onClick={() => setShowNewAgent((v) => !v)}
                className={btnClass("brand", "md", "rounded-full")}
              >
                <Plus size={15} /> New Agent
              </button>
            </div>

            {showNewAgent && (
              <form onSubmit={createAgent} className="rounded-2xl border border-line bg-paper p-5 shadow-lift grid gap-4">
                <div className="grid sm:grid-cols-4 gap-3">
                  <label className="text-[13px] font-medium">
                    Name
                    <input
                      required
                      value={newAgentName}
                      onChange={(e) => setNewAgentName(e.target.value)}
                      className="mt-1 w-full h-10 rounded-xl border border-line px-3"
                    />
                  </label>
                  <label className="text-[13px] font-medium">
                    Language
                    <select
                      value={newAgentLang}
                      onChange={(e) => setNewAgentLang(e.target.value)}
                      className="mt-1 w-full h-10 rounded-xl border border-line px-3"
                    >
                      {Object.entries(LANGUAGE_META).map(([code, m]) => (
                        <option key={code} value={code}>
                          {m.label} ({code})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[13px] font-medium">
                    Sarvam Bulbul v3 Speaker
                    <select
                      value={newAgentSpeaker}
                      onChange={(e) => setNewAgentSpeaker(e.target.value)}
                      className="mt-1 w-full h-10 rounded-xl border border-line px-3"
                    >
                      {BULBUL_V3_SPEAKERS.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[13px] font-medium">
                    Voice Tier
                    <select
                      value={newAgentTier}
                      onChange={(e) => setNewAgentTier(e.target.value as "standard" | "premium")}
                      className="mt-1 w-full h-10 rounded-xl border border-line px-3"
                    >
                      <option value="standard">Standard (₹5/min)</option>
                      <option value="premium">Premium (₹6.8/min)</option>
                    </select>
                  </label>
                </div>

                <label className="text-[13px] font-medium">
                  Greeting Line
                  <input
                    required
                    value={newAgentGreeting}
                    onChange={(e) => setNewAgentGreeting(e.target.value)}
                    className="mt-1 w-full h-10 rounded-xl border border-line px-3"
                  />
                </label>

                <label className="text-[13px] font-medium">
                  System Prompt / Script Instructions
                  <textarea
                    required
                    rows={3}
                    value={newAgentPrompt}
                    onChange={(e) => setNewAgentPrompt(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line p-3"
                  />
                </label>

                <label className="text-[13px] font-medium">
                  Webhook URL (optional `call.ended` receiver)
                  <input
                    value={newAgentWebhook}
                    onChange={(e) => setNewAgentWebhook(e.target.value)}
                    placeholder="https://your-crm.example.com/webhooks/leadup"
                    className="mt-1 w-full h-10 rounded-xl border border-line px-3"
                  />
                </label>

                <div className="flex gap-2">
                  <button type="submit" className={btnClass("brand", "md", "rounded-full")}>
                    Save Agent
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewAgent(false)}
                    className={btnClass("secondary", "md", "rounded-full")}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              {agents.map((ag) => (
                <div key={ag.id} className="rounded-2xl border border-line bg-paper p-5 shadow-card flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-[17px]">{ag.name}</div>
                      <Chip tone="brand">
                        {LANGUAGE_META[ag.language_code]?.label ?? ag.language_code} · {ag.speaker}
                      </Chip>
                    </div>
                    <p className="mt-2 text-[13.5px] text-muted line-clamp-2">{ag.greeting}</p>
                    <div className="mt-3 rounded-xl bg-canvas border border-line p-3 font-mono text-[11.5px] text-ink-2">
                      <div>POST /api/lead-intake/{ag.slug}</div>
                      <div className="text-muted mt-0.5 truncate">X-LeadUp-Lead-Secret: {ag.lead_secret}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAgentId(ag.id);
                        setTab("live-call");
                      }}
                      className={btnClass("primary", "sm", "rounded-full")}
                    >
                      <PhoneCall size={13} /> Test Call
                    </button>
                    <button
                      type="button"
                      onClick={() => void testLeadIntake(ag)}
                      className={btnClass("secondary", "sm", "rounded-full")}
                    >
                      <Zap size={13} /> Fire Lead Intake API
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {intakeResult && (
              <div className="rounded-2xl border border-line bg-ink text-white p-4 font-mono text-[12px]">
                <div className="text-brand-300 mb-1">Lead Intake 202 Response:</div>
                <pre className="overflow-x-auto">{intakeResult}</pre>
              </div>
            )}
          </div>
        ) : tab === "campaigns" ? (
          <div className="grid gap-5">
            <div className="flex justify-between items-center">
              <h2 className="text-[20px] font-semibold">Bulk Campaigns</h2>
              <button
                type="button"
                onClick={() => setShowNewCamp((v) => !v)}
                className={btnClass("brand", "md", "rounded-full")}
              >
                <Plus size={15} /> New Campaign
              </button>
            </div>

            {showNewCamp && (
              <form onSubmit={createCampaign} className="rounded-2xl border border-line bg-paper p-5 shadow-lift grid gap-4">
                <label className="text-[13px] font-medium">
                  Campaign Name
                  <input
                    required
                    value={campName}
                    onChange={(e) => setCampName(e.target.value)}
                    className="mt-1 w-full h-10 rounded-xl border border-line px-3"
                  />
                </label>
                <label className="text-[13px] font-medium">
                  Contacts (Name, Phone, Interest — one per line)
                  <textarea
                    rows={4}
                    value={campContactsText}
                    onChange={(e) => setCampContactsText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line p-3 font-mono text-[12.5px]"
                  />
                </label>
                <div className="flex gap-2">
                  <button type="submit" className={btnClass("brand", "md", "rounded-full")}>
                    Create Campaign
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-4">
              {campaigns.map((c) => {
                const pct = c.total_contacts > 0 ? Math.round((c.called_count / c.total_contacts) * 100) : 0;
                return (
                  <div key={c.id} className="rounded-2xl border border-line bg-paper p-5 shadow-card">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-[16.5px] font-semibold text-ink">{c.name}</div>
                        <div className="text-[13px] text-muted">
                          Agent: {c.agent_name} · {c.total_contacts} contacts · {c.concurrency} concurrent channels
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Chip tone={c.status === "completed" ? "ok" : "brand"}>{c.status}</Chip>
                        <button
                          type="button"
                          disabled={runningCampId === c.id || c.status === "completed"}
                          onClick={() => void runCampaignBatch(c.id)}
                          className={btnClass("primary", "sm", "rounded-full disabled:opacity-50")}
                        >
                          {runningCampId === c.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Play size={13} />
                          )}
                          Run Batch
                        </button>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-[12.5px] mb-1.5">
                        <span>
                          {c.called_count} of {c.total_contacts} called
                        </span>
                        <span className="font-mono">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-canvas overflow-hidden">
                        <div className="h-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[13px]">
                      <div className="rounded-xl bg-canvas px-3 py-2">
                        Interested: <strong className="text-ok">{c.interested_count}</strong>
                      </div>
                      <div className="rounded-xl bg-canvas px-3 py-2">
                        Callback: <strong className="text-brand-700">{c.callback_count}</strong>
                      </div>
                      <div className="rounded-xl bg-canvas px-3 py-2">
                        Not interested: <strong>{c.not_interested_count}</strong>
                      </div>
                      <div className="rounded-xl bg-canvas px-3 py-2">
                        Retries queued: <strong className="text-warn">{c.retry_count}</strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : tab === "conversations" ? (
          <div className="grid lg:grid-cols-[340px_1fr] gap-5 items-start">
            <div className="rounded-2xl border border-line bg-paper p-2 shadow-card grid gap-1 max-h-[600px] overflow-y-auto">
              {calls.length === 0 ? (
                <div className="p-6 text-center text-[13.5px] text-muted">No calls yet. Start one in Live Call or Fire Lead Intake.</div>
              ) : (
                calls.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCallId(c.id)}
                    className={cx(
                      "rounded-xl p-3 text-left transition-colors cursor-pointer",
                      selectedCall?.id === c.id ? "bg-brand-50 border border-brand-200" : "hover:bg-canvas",
                    )}
                  >
                    <div className="flex items-center justify-between text-[13.5px] font-semibold">
                      <span>{c.caller_name}</span>
                      <span className="font-mono text-[12px] text-muted">₹{c.credits_used.toFixed(2)}</span>
                    </div>
                    <div className="text-[12px] text-muted mt-0.5">
                      {c.agent_name} · {c.outcome.replace(/_/g, " ")} · {c.duration_sec}s
                    </div>
                  </button>
                ))
              )}
            </div>

            {selectedCall && (
              <AppFrame
                title={`Conversation · ${selectedCall.caller_name}`}
                right={<Chip tone="ok">{selectedCall.outcome.replace(/_/g, " ")}</Chip>}
              >
                <div className="p-5 grid gap-4">
                  <div className="rounded-xl bg-canvas border border-line p-3.5 text-[13.5px] text-ink-2">
                    <strong>Summary:</strong> {selectedCall.summary || "In progress"}
                  </div>
                  <div className="grid gap-2 max-h-[320px] overflow-y-auto">
                    {(JSON.parse(selectedCall.transcript_json) as Array<{ role: string; text: string }>).map((t, i) => (
                      <div
                        key={i}
                        className={cx(
                          "rounded-xl px-3.5 py-2 text-[13.5px] max-w-[88%]",
                          t.role === "ai" ? "bg-canvas border border-line justify-self-start" : "bg-brand-600 text-white justify-self-end",
                        )}
                      >
                        {t.text}
                      </div>
                    ))}
                  </div>
                </div>
              </AppFrame>
            )}
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Sarvam API Key Setup */}
            <div className="rounded-2xl border border-line bg-paper p-6 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[18px] font-semibold">Sarvam AI Voice Agent Configuration</h2>
                <Chip tone={ws?.sarvam.configured ? "ok" : "warn"}>
                  {ws?.sarvam.configured ? `Active (${ws.sarvam.masked})` : "Not set"}
                </Chip>
              </div>
              <p className="text-[13.5px] text-muted leading-relaxed">
                Connects <code className="font-mono text-ink">saaras:v4</code> (Speech-to-Text),{" "}
                <code className="font-mono text-ink">sarvam-105b-conversations</code> (LLM), and{" "}
                <code className="font-mono text-ink">bulbul:v3</code> (Text-to-Speech) across all 7 Indian languages.
              </p>

              <form onSubmit={saveSarvamKey} className="mt-4 flex gap-2">
                <input
                  type="password"
                  value={sarvamInput}
                  onChange={(e) => setSarvamInput(e.target.value)}
                  placeholder="Enter SARVAM_API_KEY (stored locally in SQLite)"
                  className="flex-1 h-10 rounded-xl border border-line px-3 text-[13.5px]"
                />
                <button type="submit" className={btnClass("brand", "md", "rounded-xl")}>
                  Save Key
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-line">
                <h3 className="text-[14px] font-semibold mb-2 flex items-center gap-1.5">
                  <Webhook size={14} className="text-brand-600" /> Recent `call.ended` Webhooks
                </h3>
                <div className="grid gap-2 max-h-[220px] overflow-y-auto text-[12px]">
                  {(ws?.webhooks ?? []).map((w) => (
                    <div key={w.id} className="rounded-xl border border-line bg-canvas/60 px-3 py-2">
                      <div className="flex justify-between font-mono">
                        <span>{w.event_type}</span>
                        <span className="text-ok">HTTP {w.status_code ?? "ERR"}</span>
                      </div>
                      <div className="text-muted truncate mt-0.5">{w.target_url}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Wallet Ledger */}
            <div className="rounded-2xl border border-line bg-paper p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-[18px] font-semibold">Credits &amp; Billing Ledger</h2>
                  <p className="text-[13px] text-muted">1 credit = ₹1 · billed per connected second</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void topUpWallet(500)}
                    className={btnClass("secondary", "sm", "rounded-full")}
                  >
                    +₹500
                  </button>
                  <button
                    type="button"
                    onClick={() => void topUpWallet(2000)}
                    className={btnClass("brand", "sm", "rounded-full")}
                  >
                    +₹2,000
                  </button>
                </div>
              </div>

              <div className="grid gap-2 max-h-[340px] overflow-y-auto text-[13px]">
                {(ws?.transactions ?? []).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5"
                  >
                    <span className="text-ink-2">{tx.description}</span>
                    <span
                      className={cx(
                        "font-mono font-semibold shrink-0",
                        tx.amount_inr >= 0 ? "text-ok" : "text-ink",
                      )}
                    >
                      {tx.amount_inr >= 0 ? `+₹${tx.amount_inr.toFixed(2)}` : `-₹${Math.abs(tx.amount_inr).toFixed(2)}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
