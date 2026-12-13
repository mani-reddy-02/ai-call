export const VOICE_TIER_RATES_PAISE = {
  standard: 500, // ₹5 / min
  premium: 680, // ₹6.8 / min
} as const;

export const LANGUAGE_META: Record<string, { label: string; greeting: string; defaultSpeaker: string }> = {
  "hi-IN": { label: "Hindi", greeting: "नमस्ते", defaultSpeaker: "priya" },
  "te-IN": { label: "Telugu", greeting: "నమస్కారం", defaultSpeaker: "kavitha" },
  "ta-IN": { label: "Tamil", greeting: "வணக்கம்", defaultSpeaker: "kavya" },
  "kn-IN": { label: "Kannada", greeting: "ನಮಸ್ಕಾರ", defaultSpeaker: "shreya" },
  "ml-IN": { label: "Malayalam", greeting: "നമസ്കാരം", defaultSpeaker: "pooja" },
  "mr-IN": { label: "Marathi", greeting: "नमस्कार", defaultSpeaker: "neha" },
  "en-IN": { label: "English", greeting: "Hello", defaultSpeaker: "simran" },
};

export const BULBUL_V3_SPEAKERS = [
  { id: "priya", label: "Priya (Female · Warm)", gender: "F" },
  { id: "neha", label: "Neha (Female · Expressive)", gender: "F" },
  { id: "pooja", label: "Pooja (Female · Calm)", gender: "F" },
  { id: "simran", label: "Simran (Female · Crisp)", gender: "F" },
  { id: "kavya", label: "Kavya (Female · Friendly)", gender: "F" },
  { id: "kavitha", label: "Kavitha (Female · South Indian)", gender: "F" },
  { id: "shreya", label: "Shreya (Female · Clear)", gender: "F" },
  { id: "ritu", label: "Ritu (Female · Conversational)", gender: "F" },
  { id: "shubh", label: "Shubh (Male · Default)", gender: "M" },
  { id: "rahul", label: "Rahul (Male · Consultative)", gender: "M" },
  { id: "rohan", label: "Rohan (Male · Energetic)", gender: "M" },
  { id: "amit", label: "Amit (Male · Assuring)", gender: "M" },
] as const;
