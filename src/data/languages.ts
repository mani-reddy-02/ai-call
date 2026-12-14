export const BUILDER_LANGUAGES = [
  { code: "hi-IN", label: "Hindi", greeting: "नमस्ते" },
  { code: "te-IN", label: "Telugu", greeting: "నమస్కారం" },
  { code: "ta-IN", label: "Tamil", greeting: "வணக்கம்" },
  { code: "kn-IN", label: "Kannada", greeting: "ನಮಸ್ಕಾರ" },
  { code: "ml-IN", label: "Malayalam", greeting: "നമസ്കാരം" },
  { code: "mr-IN", label: "Marathi", greeting: "नमस्कार" },
  { code: "en-IN", label: "English", greeting: "Hello" },
] as const;

export const HERO_PLACEHOLDERS = [
  "Call every new 2BHK enquiry within 30 seconds in Hindi, confirm budget, and book a Saturday site visit...",
  "Follow up with 500 past clinic patients in Telugu for annual health checkup slots...",
  "Answer inbound calls on our support line in Tamil, check order status, and send payment links on WhatsApp...",
];

export const HERO_TRY_PRESETS = [
  {
    chip: "Real estate site visits",
    job: "Call every new Meta lead within 30 seconds, qualify 2BHK/3BHK budget, and book a Saturday 11 AM site visit.",
  },
  {
    chip: "Clinic appointment reminders",
    job: "Remind patients about tomorrow's dental appointment, confirm attendance, or reschedule to the next available slot.",
  },
  {
    chip: "EMI & renewal follow-up",
    job: "Politely remind customers about upcoming policy renewals and send the UPI payment link on WhatsApp.",
  },
];

export const CONVERSATION_DEMOS = [
  {
    code: "hi-IN",
    tab: "Hindi",
    lang: "Hindi",
    city: "Pune",
    area: "Baner",
    lead: "Priya Sharma",
    initials: "PS",
    phone: "+91 98200 ••437",
    summary: "Interested in a 2BHK in Baner for self-use with ~₹90L budget. Site visit confirmed for Saturday 11:00 AM; Google Maps pin sent on WhatsApp.",
    lines: [
      { who: "ai" as const, text: "नमस्ते Priya जी! मैं Meera, Nest Realty से बोल रही हूँ। आपने Baner 2BHK के लिए enquiry की थी?" },
      { who: "caller" as const, text: "हाँ जी, मुझे खुद के रहने के लिए देखना था। Budget around 90 lakh है।" },
      { who: "ai" as const, text: "बहुत बढ़िया। क्या इस Saturday सुबह 11 बजे site visit schedule कर दें? मैं WhatsApp पर location भेज देती हूँ।" },
      { who: "caller" as const, text: "हाँ, Saturday 11 AM ठीक रहेगा।" },
    ],
  },
  {
    code: "te-IN",
    tab: "Telugu",
    lang: "Telugu",
    city: "Hyderabad",
    area: "Kondapur",
    lead: "Srinivas Rao",
    initials: "SR",
    phone: "+91 90001 ••418",
    summary: "Looking for a 2BHK in Kondapur around ₹90L for family stay. Confirmed Saturday 11:00 AM site visit and received WhatsApp location.",
    lines: [
      { who: "ai" as const, text: "నమస్కారం Srinivas గారు! నేను Meera, Nest Realty నుండి మాట్లాడుతున్నాను." },
      { who: "caller" as const, text: "నమస్కారం, మాకు Kondapur లో 2BHK కావాలి, budget 90 lakhs వరకు ఉంది." },
      { who: "ai" as const, text: "అలాగే అండీ. ఈ Saturday ఉదయం 11 గంటలకు site visit book చేయమంటారా? WhatsApp లో pin పంపిస్తున్నాను." },
      { who: "caller" as const, text: "సరే అండీ, book చేయండి." },
    ],
  },
  {
    code: "ta-IN",
    tab: "Tamil",
    lang: "Tamil",
    city: "Chennai",
    area: "Velachery",
    lead: "Karthik Raman",
    initials: "KR",
    phone: "+91 94441 ••735",
    summary: "Qualified for 2BHK in Velachery (~₹90L). Booked Saturday 11:00 AM visit and triggered WhatsApp brochure.",
    lines: [
      { who: "ai" as const, text: "வணக்கம் Karthik சார்! நான் Meera, Nest Realty-ல இருந்து பேசுகிறேன்." },
      { who: "caller" as const, text: "வணக்கம், Velachery-ல 2BHK பாக்குறோம், budget 90 லட்சம் வரைக்கும்." },
      { who: "ai" as const, text: "சரி சார்! இந்த சனிக்கிழமை காலை 11 மணிக்கு site visit fix பண்ணலாமா? WhatsApp-ல location அனுப்புறேன்." },
      { who: "caller" as const, text: "ஓகே, சனிக்கிழமை 11 மணிக்கு வரேன்." },
    ],
  },
  {
    code: "en-IN",
    tab: "English",
    lang: "English",
    city: "Bengaluru",
    area: "Whitefield",
    lead: "Ananya Nair",
    initials: "AN",
    phone: "+91 98450 ••112",
    summary: "Confirmed 2BHK interest in Whitefield (~₹90L) for self-use. Booked Saturday 11:00 AM visit and sent WhatsApp pin.",
    lines: [
      { who: "ai" as const, text: "Hello Ananya! I'm Meera calling from Nest Realty regarding your 2BHK enquiry." },
      { who: "caller" as const, text: "Hi Meera, yes we're looking in Whitefield around 90 lakhs to move in." },
      { who: "ai" as const, text: "Got it! Would Saturday at 11:00 AM work for a site visit? I've just sent the pin on WhatsApp." },
      { who: "caller" as const, text: "Saturday 11 AM works great, thanks!" },
    ],
  },
];

export const ENHANCE_SAMPLES = [
  {
    id: "hi",
    tab: "Hindi",
    before: "Hello, your flat price is 9000000 and visit is on 14/12 at 11 AM.",
    after: [
      "नमस्ते ",
      { add: "जी" },
      ", इस फ़्लैट की क़ीमत ",
      { add: "नब्बे लाख रुपये" },
      " है और आपकी साइट विज़िट ",
      { add: "इस शनिवार सुबह ग्यारह बजे" },
      " तय की गई है।",
    ],
    rules: ["Polite 'जी' honorific", "Natural Devanagari phrasing"],
  },
  {
    id: "te",
    tab: "Telugu",
    before: "Sir, your EMI due is 15000 on 5th. Pay now.",
    after: [
      "నమస్కారం ",
      { add: "అండీ" },
      ", మీ ",
      { add: "పదిహేను వేల రూపాయల" },
      " EMI గడువు ",
      { add: "ఐదవ తేదీన" },
      " ఉంది. దయచేసి WhatsApp లింక్ ద్వారా చెల్లించండి.",
    ],
    rules: ["Respectful 'అండీ' cadence", "Spoken Telugu numbers"],
  },
  {
    id: "en",
    tab: "English (IN)",
    before: "Your total is 1250000 and appointment is at 16:30.",
    after: [
      "Hello! Your total comes to ",
      { add: "twelve lakh fifty thousand rupees" },
      ", and your appointment is confirmed for ",
      { add: "four-thirty PM" },
      ".",
    ],
    rules: ["Indian numbering system", "12-hour spoken clock"],
  },
];
