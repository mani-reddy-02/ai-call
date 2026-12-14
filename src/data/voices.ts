export interface VoiceClip {
  key: string;
  lang: string;
  industry: string;
  agent: string;
  voice: string;
  direction: "inbound" | "outbound";
  secs: number;
  baseHz: number;
}

export const VOICE_LANG_TABS: Array<{ id: string; tab: string; name: string }> = [
  { id: "hindi", tab: "Hindi", name: "हिन्दी" },
  { id: "telugu", tab: "Telugu", name: "తెలుగు" },
  { id: "tamil", tab: "Tamil", name: "தமிழ்" },
  { id: "kannada", tab: "Kannada", name: "ಕನ್ನಡ" },
  { id: "malayalam", tab: "Malayalam", name: "മലയാളം" },
  { id: "marathi", tab: "Marathi", name: "मराठी" },
  { id: "english", tab: "English", name: "English (IN)" },
];

export const VOICE_INDUSTRIES = [
  { id: "real-estate", label: "Real Estate", job: "Qualifies 2BHK enquiry & books site visit" },
  { id: "healthcare", label: "Healthcare", job: "Confirms clinic appointment & shares prep" },
  { id: "edtech", label: "EdTech", job: "Follows up webinar signups & books counseling" },
  { id: "bfsi", label: "BFSI & Loans", job: "Checks loan eligibility & sends KYC link" },
] as const;

const VOICE_PROFILES = [
  { agent: "Priya", voice: "P01", direction: "outbound" as const, secs: 42, baseHz: 215 },
  { agent: "Pooja", voice: "P02", direction: "outbound" as const, secs: 36, baseHz: 205 },
  { agent: "Kavya", voice: "P06", direction: "inbound" as const, secs: 48, baseHz: 222 },
  { agent: "Rahul", voice: "P07", direction: "outbound" as const, secs: 39, baseHz: 132 },
];

export const CALL_CLIPS: VoiceClip[] = VOICE_LANG_TABS.flatMap((langTab, lIdx) =>
  VOICE_INDUSTRIES.map((ind, iIdx) => {
    const profile = VOICE_PROFILES[(lIdx + iIdx) % VOICE_PROFILES.length];
    return {
      key: `${langTab.id}-${ind.id}`,
      lang: langTab.id,
      industry: ind.id,
      agent: profile.agent,
      voice: profile.voice,
      direction: profile.direction,
      secs: profile.secs,
      baseHz: profile.baseHz,
    };
  }),
);

export function buildWaveformBars(seedKey: string, count = 40): number[] {
  let seed = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    seed ^= seedKey.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const norm = ((seed >>> 0) % 100) / 100;
    bars.push(Math.round(22 + norm * 72));
  }
  return bars;
}
