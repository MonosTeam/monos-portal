// Brand & marketing consultation portals (one per client, e.g. Omar).
// Shared by server and browser code: never put secrets here. Each client's login email lives in storage (state.json), set from /admin/consultations.

export type Field =
  | { type: "text" | "url" | "email" | "number"; id: string; label: string; hint?: string; required?: boolean; placeholder?: string }
  | { type: "textarea"; id: string; label: string; hint?: string; required?: boolean; placeholder?: string; rows?: number }
  | { type: "select" | "choice"; id: string; label: string; hint?: string; required?: boolean; options: string[] }
  | { type: "chips"; id: string; label: string; hint?: string; required?: boolean; options: string[]; min?: number; max?: number; other?: boolean }
  | { type: "repeat"; id: string; label: string; hint?: string; min: number; max: number; itemLabel: string; fields: Field[] }
  | { type: "files"; id: string; label: string; hint?: string };

export type Section = { id: string; title: string; intro?: string; fields: Field[] };

export type LockedSection = { id: string; title: string; blurb: string; unlocksWhen: string };

export type ConsultClient = {
  slug: string;
  clientName: string;
  businessLabel: string;
  formDueISO: string;
  meetingStartISO: string;
  meetingEndISO: string;
  meetingTitle: string;
  host: string;
  location?: string; // in-person venue; empty means an online call
  locked: LockedSection[];
};

export const CONSULT_CLIENTS: Record<string, ConsultClient> = {
  omar: {
    slug: "omar",
    clientName: "Omar",
    businessLabel: "Brand & Marketing Consultation",
    formDueISO: "2026-12-14T11:00:00Z", // Mon 14 Dec 2026, 11am UK (GMT)
    meetingStartISO: "2026-12-15T10:00:00Z", // Tue 15 Dec 2026, 10:00 UK, in person
    meetingEndISO: "2026-12-15T10:45:00Z",
    meetingTitle: "Brand & Marketing Consultation with Aisha Ansari",
    host: "Aisha Ansari, Founder & CEO, MONOS Group",
    location: "Sofia Patisserie",
    locked: [
      { id: "brand-strategy", title: "Brand Strategy", blurb: "Positioning, brand pillars, messaging and tone of voice built from your answers.", unlocksWhen: "Unlocks after payment" },
      { id: "marketing-plan", title: "Marketing Plan & 90-Day Roadmap", blurb: "Channel priorities, campaigns, budget split and the KPIs we will track.", unlocksWhen: "Unlocks after payment" },
      { id: "content-plan", title: "Content & Social Calendar", blurb: "Content pillars, post ideas, hooks and a posting rhythm for your channels.", unlocksWhen: "Unlocks as your plan is delivered" },
      { id: "group-strategy", title: "Your Brands Together", blurb: "How your other businesses can cross-promote and share audiences.", unlocksWhen: "Unlocks as your plan is delivered" },
      { id: "next-steps", title: "Action Plan & Next Steps", blurb: "Your step-by-step actions, timeline and what MONOS delivers next.", unlocksWhen: "Unlocks after payment" },
    ],
  },
  // MONOS-only test portal used to check the flow end to end. Never share.
  "monos-test": {
    slug: "monos-test",
    clientName: "Test",
    businessLabel: "Brand & Marketing Consultation (TEST)",
    formDueISO: "2026-12-13T18:00:00Z",
    meetingStartISO: "2026-12-15T10:00:00Z",
    meetingEndISO: "2026-12-15T10:45:00Z",
    meetingTitle: "TEST consultation",
    host: "Aisha Ansari",
    locked: [],
  },
};

const VALUES = ["Trust", "Quality", "Innovation", "Community", "Faith", "Family", "Luxury", "Affordability", "Sustainability", "Speed", "Craftsmanship", "Transparency", "Fun", "Boldness", "Care", "Heritage", "Excellence", "Inclusivity"];
const CHANNELS = ["Instagram", "TikTok", "Facebook", "LinkedIn", "YouTube", "Snapchat", "Google / SEO", "Email / WhatsApp list", "Paid ads", "Influencers / UGC", "Events / pop-ups", "PR / press", "Word of mouth"];
const TACTICS = ["Instagram posts", "Reels / TikToks", "Paid ads", "Influencers", "Word of mouth", "Events / pop-ups", "Email / WhatsApp", "Google / SEO", "Flyers / print", "Offers & discounts", "Nothing yet"];
const KPIS = ["Followers", "Engagement", "Reach / views", "Website traffic", "Leads / enquiries", "Bookings", "Sales / revenue", "Email subscribers", "Repeat customers", "Reviews"];

// Kept short and mostly tap-to-answer: clients are time-poor. About 8 minutes.
export const FORM: Section[] = [
  {
    id: "about",
    title: "The business",
    intro: "Quick basics. Tap the answers that fit.",
    fields: [
      { type: "text", id: "full_name", label: "Your name", required: true },
      { type: "text", id: "business_name", label: "Business name", required: true },
      { type: "choice", id: "stage", label: "Where is the business right now?", required: true, options: ["Idea / planning", "Pre-launch", "Under 1 year", "1 to 3 years", "3+ years"] },
      { type: "choice", id: "industry", label: "Industry", options: ["Food & drink", "Beauty & wellness", "Fashion & retail", "Health & fitness", "Property & trades", "Professional services", "Events & hospitality", "Education & coaching", "Tech & apps", "Charity & community", "Other"] },
      { type: "choice", id: "model", label: "Who do you sell to?", options: ["Consumers", "Businesses", "Both"] },
      { type: "chips", id: "where", label: "Where do you trade?", options: ["One town / city", "Regional", "UK-wide", "International", "Online"] },
      { type: "text", id: "offer", label: "What do you sell, in one line?", placeholder: "e.g. Premium burgers, from £9" },
    ],
  },
  {
    id: "goals",
    title: "Goals & challenges",
    intro: "Pick what matters most. Add a note only if you want to.",
    fields: [
      { type: "chips", id: "goals_2y", label: "Your goals for the next 2 years", hint: "Pick up to 3", required: true, max: 3, other: true, options: ["Grow revenue", "More customers / bookings", "Open more locations", "Launch new products or services", "Build a recognised brand", "Grow social following", "Sell online", "Wholesale / stockists", "Go national or international", "Build a team", "Investment or sale"] },
      { type: "text", id: "goals_note", label: "Any numbers in mind? (optional)", placeholder: "e.g. £500k turnover, 3 sites, 50k followers" },
      { type: "choice", id: "priority_90d", label: "Your #1 priority for the next 90 days", required: true, options: ["More sales or bookings now", "Launch the brand", "Grow social media", "Fix the branding / look", "Get a website live", "Ads that actually work", "A clear marketing plan"] },
      { type: "chips", id: "challenges", label: "Biggest challenges right now", hint: "Pick up to 3", required: true, max: 3, other: true, options: ["Not enough customers", "Low brand awareness", "Posting inconsistently", "Don't know what to post", "No time for marketing", "Small budget", "Ads not converting", "Website not converting", "Standing out from competitors", "Pricing / profit", "Staffing", "Cash flow"] },
      { type: "chips", id: "worked", label: "Marketing that has WORKED for you", options: TACTICS },
      { type: "chips", id: "failed", label: "Marketing that DIDN'T work", options: TACTICS },
      { type: "chips", id: "meeting_outcome", label: "What would make our consultation a win?", hint: "Pick up to 2", required: true, max: 2, options: ["A clear brand direction", "A 90-day marketing plan", "Content ideas I can use now", "Advice on ads & budget", "How to link my businesses", "Honest feedback"] },
    ],
  },
  {
    id: "audience",
    title: "Audience & brand",
    intro: "Who you're for and how you want to come across.",
    fields: [
      { type: "chips", id: "age_range", label: "Your customers' ages", options: ["Under 18", "18 to 24", "25 to 34", "35 to 44", "45 to 54", "55+"] },
      { type: "choice", id: "gender", label: "Mostly…", options: ["Women", "Men", "Mixed"] },
      { type: "chips", id: "customer_type", label: "Your ideal customers are…", hint: "Pick up to 3", max: 3, other: true, options: ["Families", "Young professionals", "Students", "Parents", "Business owners", "Faith communities", "Luxury buyers", "Budget-conscious", "Locals", "Tourists / visitors", "Corporate clients"] },
      { type: "chips", id: "values", label: "Brand values", hint: "Pick up to 5", max: 5, options: VALUES },
      { type: "chips", id: "personality", label: "Your brand feels…", hint: "Pick up to 3", required: true, max: 3, options: ["Premium", "Friendly", "Bold", "Playful", "Trustworthy", "Expert", "Modern", "Traditional", "Warm", "Edgy", "Calm", "Inspiring"] },
      { type: "chips", id: "assets_have", label: "What you already have", options: ["Logo", "Colours & fonts", "Brand guidelines", "Pro photos", "Video content", "Website", "Packaging", "Nothing yet"] },
      { type: "text", id: "usp", label: "What makes you different? (one line, optional)" },
    ],
  },
  {
    id: "competitors",
    title: "Competitors",
    intro: "3 brands whose marketing you rate. Just a name, a link and 3 taps each.",
    fields: [
      {
        type: "repeat", id: "competitors", label: "Competitors", min: 3, max: 6, itemLabel: "Competitor",
        fields: [
          { type: "text", id: "name", label: "Brand name", required: true },
          { type: "text", id: "link", label: "Website or Instagram link", placeholder: "https:// or @handle" },
          { type: "chips", id: "reasons", label: "3 reasons you like their marketing", required: true, min: 3, max: 3, options: ["Great visuals & branding", "Strong video content", "Posts consistently", "Funny / entertaining", "Engaged community", "Clever offers", "Influencer collabs", "Great storytelling", "Premium feel", "Great website", "Clear message", "Good ads", "Customer content (UGC)"] },
        ],
      },
    ],
  },
  {
    id: "marketing",
    title: "Marketing & budget",
    intro: "What's running today and what we can plan around.",
    fields: [
      { type: "text", id: "website", label: "Website (if any)", placeholder: "https://" },
      { type: "text", id: "instagram", label: "Instagram", placeholder: "@handle" },
      { type: "text", id: "tiktok", label: "TikTok / other social", placeholder: "@handle" },
      { type: "chips", id: "channels_now", label: "Channels you use now", options: CHANNELS },
      { type: "choice", id: "budget", label: "Monthly marketing budget", required: true, options: ["Under £250", "£250 to £500", "£500 to £1k", "£1k to £2.5k", "£2.5k to £5k", "£5k+", "Not sure yet"] },
      { type: "choice", id: "time", label: "Time you can give each week", options: ["Under 2 hours", "2 to 5 hours", "5+ hours", "Do it for me"] },
      { type: "choice", id: "on_camera", label: "Happy to be on camera?", options: ["Yes", "Sometimes", "Prefer not", "Someone else will"] },
      { type: "chips", id: "kpis", label: "Results that matter most", hint: "Pick up to 3", max: 3, options: KPIS },
    ],
  },
  {
    id: "other_businesses",
    title: "Other businesses & uploads",
    intro: "Optional. Add your other brands, plus any logo or files you'd like Aisha to see.",
    fields: [
      {
        type: "repeat", id: "other_businesses", label: "Other businesses", min: 0, max: 6, itemLabel: "Business",
        fields: [
          { type: "text", id: "brand", label: "Brand name", required: true },
          { type: "text", id: "link", label: "Website or social link", placeholder: "https:// or @handle" },
          { type: "text", id: "what", label: "What it does (a few words)" },
        ],
      },
      { type: "files", id: "files", label: "Logo, photos, menu or deck", hint: "Optional. Images, PDFs or videos up to 50MB each." },
      { type: "textarea", id: "anything_else", label: "Anything else Aisha should know? (optional)", rows: 3 },
    ],
  },
];

export type Answers = Record<string, unknown>;

function isEmpty(f: Field, v: unknown) {
  if (Array.isArray(v)) return v.length < (f.type === "chips" && f.min ? f.min : 1);
  return !String(v ?? "").trim();
}

export function requiredMissing(answers: Answers, sections: Section[] = FORM): string[] {
  const missing: string[] = [];
  for (const s of sections) {
    for (const f of s.fields) {
      if (f.type === "repeat") {
        const rows = Array.isArray(answers[f.id]) ? (answers[f.id] as Record<string, unknown>[]) : [];
        const filled = rows.filter((r) => Object.values(r ?? {}).some((v) => (Array.isArray(v) ? v.length > 0 : String(v ?? "").trim())));
        if (filled.length < f.min) missing.push(`${s.title}: at least ${f.min} ${f.itemLabel.toLowerCase()}s`);
        filled.forEach((r, i) => f.fields.forEach((sf) => {
          if ("required" in sf && sf.required && isEmpty(sf, (r as Record<string, unknown>)[sf.id])) missing.push(`${f.itemLabel} ${i + 1}: ${sf.label}`);
        }));
      } else if ("required" in f && f.required) {
        if (isEmpty(f, answers[f.id])) missing.push(`${s.title}: ${f.label}`);
      }
    }
  }
  return missing;
}

export function fmtUK(iso: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...opts }).format(new Date(iso));
}
