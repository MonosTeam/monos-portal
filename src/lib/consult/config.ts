// Brand & marketing consultation portals (one per client, e.g. Omar).
// Shared by server and browser code: never put secrets here. The access code is stored only as a SHA-256 hash.

export type Field =
  | { type: "text" | "url" | "email" | "number"; id: string; label: string; hint?: string; required?: boolean; placeholder?: string }
  | { type: "textarea"; id: string; label: string; hint?: string; required?: boolean; placeholder?: string; rows?: number }
  | { type: "select"; id: string; label: string; hint?: string; required?: boolean; options: string[] }
  | { type: "chips"; id: string; label: string; hint?: string; required?: boolean; options: string[]; max?: number; other?: boolean }
  | { type: "repeat"; id: string; label: string; hint?: string; min: number; max: number; itemLabel: string; fields: Field[] }
  | { type: "files"; id: string; label: string; hint?: string };

export type Section = { id: string; title: string; intro?: string; fields: Field[] };

export type LockedSection = { id: string; title: string; blurb: string; unlocksWhen: string };

export type ConsultClient = {
  slug: string;
  clientName: string;
  businessLabel: string;
  logins: string[]; // emails or client IDs that may sign in (lower case)
  accessCodeSha256: string;
  formDueISO: string;
  meetingStartISO: string;
  meetingEndISO: string;
  meetingTitle: string;
  host: string;
  locked: LockedSection[];
};

export const CONSULT_CLIENTS: Record<string, ConsultClient> = {
  omar: {
    slug: "omar",
    clientName: "Omar",
    businessLabel: "Brand & Marketing Consultation",
    logins: ["omar"],
    accessCodeSha256: "af8dfc5446c064152b173a7a0eea8d1e99ce2d885ef8da685bc43bf2e6d488c0",
    formDueISO: "2026-12-13T18:00:00Z", // Sun 13 Dec 2026, 6pm UK (GMT)
    meetingStartISO: "2026-12-15T10:00:00Z", // Tue 15 Dec 2026, 10:00 UK
    meetingEndISO: "2026-12-15T10:45:00Z",
    meetingTitle: "Brand & Marketing Consultation with Aisha Ansari",
    host: "Aisha Ansari, Founder & CEO, MONOS Group",
    locked: [
      { id: "brand-strategy", title: "Brand Strategy", blurb: "Positioning, brand pillars, messaging and tone of voice built from your answers.", unlocksWhen: "Unlocks after your consultation" },
      { id: "marketing-plan", title: "Marketing Plan & 90-Day Roadmap", blurb: "Channel priorities, campaigns, budget split and the KPIs we will track.", unlocksWhen: "Unlocks after your consultation" },
      { id: "content-plan", title: "Content & Social Calendar", blurb: "Content pillars, post ideas, hooks and a posting rhythm for your channels.", unlocksWhen: "Unlocks when your plan is approved" },
      { id: "group-strategy", title: "Your Brands Together", blurb: "How your other businesses can cross-promote and share audiences.", unlocksWhen: "Unlocks when your plan is approved" },
      { id: "next-steps", title: "Next Steps & Proposal", blurb: "Recommended services, timeline and how MONOS can deliver it with you.", unlocksWhen: "Unlocks after your consultation" },
    ],
  },
  // MONOS-only test portal used to check the flow end to end. Never share.
  "monos-test": {
    slug: "monos-test",
    clientName: "Test",
    businessLabel: "Brand & Marketing Consultation (TEST)",
    logins: ["monos-test"],
    accessCodeSha256: "63b9551c6b4503d3c9fcc8574f15f7900d2a91b1d498a21d5c81d3bccdae1e0b",
    formDueISO: "2026-12-13T18:00:00Z",
    meetingStartISO: "2026-12-15T10:00:00Z",
    meetingEndISO: "2026-12-15T10:45:00Z",
    meetingTitle: "TEST consultation",
    host: "Aisha Ansari",
    locked: [],
  },
};

const VALUES = ["Trust", "Quality", "Innovation", "Community", "Faith", "Family", "Luxury", "Affordability", "Sustainability", "Speed", "Craftsmanship", "Transparency", "Fun", "Boldness", "Care", "Heritage", "Excellence", "Inclusivity"];
const CHANNELS = ["Instagram", "TikTok", "Facebook", "LinkedIn", "YouTube", "X / Twitter", "Pinterest", "Snapchat", "Google Business Profile", "Email newsletter", "WhatsApp / Broadcast", "Website / SEO", "Paid ads (Meta)", "Paid ads (Google)", "Influencers / UGC", "Events / pop-ups", "PR / press", "Word of mouth", "Partnerships"];
const KPIS = ["Followers", "Engagement", "Reach / views", "Website traffic", "Leads / enquiries", "Bookings", "Sales / revenue", "Email subscribers", "Cost per lead", "Return on ad spend", "Repeat customers", "Reviews"];

export const FORM: Section[] = [
  {
    id: "about",
    title: "You & the business",
    intro: "The basics, so Aisha walks in knowing exactly where the business is today.",
    fields: [
      { type: "text", id: "full_name", label: "Your full name", required: true },
      { type: "text", id: "role", label: "Your role", placeholder: "Founder, Director, Co-owner…" },
      { type: "text", id: "business_name", label: "Business name (or working name)", required: true },
      { type: "select", id: "stage", label: "Where is the business right now?", required: true, options: ["Idea / planning", "Pre-launch", "Launched, under 1 year", "1 to 3 years", "3+ years"] },
      { type: "text", id: "launch_date", label: "Launch date (actual or planned)" },
      { type: "textarea", id: "one_liner", label: "Describe the business in one or two sentences", required: true, rows: 3 },
      { type: "textarea", id: "offer", label: "Products or services you sell, with price points", required: true, rows: 4, placeholder: "e.g. Signature package £X, monthly membership £Y…" },
      { type: "select", id: "model", label: "Who do you sell to?", options: ["Consumers (B2C)", "Businesses (B2B)", "Both"] },
      { type: "text", id: "locations", label: "Where do you trade? (cities, UK-wide, international, online)" },
      { type: "text", id: "team", label: "Team size and who handles marketing today" },
    ],
  },
  {
    id: "goals",
    title: "Goals",
    intro: "Where you want this business to be. Be ambitious and specific.",
    fields: [
      { type: "textarea", id: "goals_2y", label: "Your goals for this business in the next 2 years", required: true, rows: 5, placeholder: "Revenue, locations, team, product launches, brand recognition…" },
      { type: "textarea", id: "goals_12m", label: "What must happen in the next 12 months?", rows: 3 },
      { type: "textarea", id: "goals_90d", label: "Your #1 priority for the next 90 days", required: true, rows: 3 },
      { type: "text", id: "revenue_target", label: "Revenue or sales target (optional)" },
      { type: "textarea", id: "meeting_outcome", label: "What would make Tuesday's consultation a huge win for you?", required: true, rows: 3 },
    ],
  },
  {
    id: "challenges",
    title: "Challenges",
    intro: "Honest answers here get you the most useful strategy.",
    fields: [
      { type: "textarea", id: "challenges", label: "The biggest challenges the business is facing right now", required: true, rows: 5 },
      { type: "textarea", id: "marketing_headache", label: "Your biggest marketing frustration", rows: 3 },
      { type: "textarea", id: "worked", label: "Marketing you've tried that WORKED (and why you think it worked)", rows: 3 },
      { type: "textarea", id: "failed", label: "Marketing you've tried that DIDN'T work", rows: 3 },
      { type: "textarea", id: "constraints", label: "Any constraints we should know about? (time, budget, compliance, staffing, seasonality)", rows: 3 },
    ],
  },
  {
    id: "audience",
    title: "Your audience",
    intro: "Who you want to reach, so every message speaks to them.",
    fields: [
      { type: "textarea", id: "ideal_customer", label: "Describe your ideal customer", required: true, rows: 4, placeholder: "Who they are, what they do, what they care about" },
      { type: "text", id: "age_range", label: "Main age range" },
      { type: "select", id: "gender", label: "Audience gender split", options: ["Mostly women", "Mostly men", "Mixed"] },
      { type: "textarea", id: "pain_points", label: "What problem do you solve for them, or what do they desire?", rows: 3 },
      { type: "textarea", id: "objections", label: "Why do people hesitate to buy? (price, trust, timing…)", rows: 3 },
      { type: "chips", id: "audience_channels", label: "Where does your audience spend time online?", options: CHANNELS, other: true },
    ],
  },
  {
    id: "brand",
    title: "Brand",
    intro: "How the brand should look, sound and feel.",
    fields: [
      { type: "chips", id: "values", label: "Brand values (pick up to 5)", options: VALUES, max: 5, other: true },
      { type: "text", id: "personality", label: "3 words that describe your brand personality", required: true },
      { type: "textarea", id: "story", label: "Your story: why did you start this business?", rows: 4 },
      { type: "textarea", id: "usp", label: "What makes you different from competitors?", required: true, rows: 3 },
      { type: "select", id: "tone", label: "Tone of voice", options: ["Premium & refined", "Friendly & warm", "Bold & energetic", "Expert & authoritative", "Playful & fun", "Calm & caring", "Not sure yet"] },
      { type: "textarea", id: "admired", label: "Brands you admire in ANY industry, and why", rows: 3 },
      { type: "textarea", id: "visual_likes", label: "Visual style you love / hate (colours, fonts, photo style)", rows: 3 },
      { type: "chips", id: "assets_have", label: "Brand assets you already have", options: ["Logo", "Colour palette", "Fonts", "Brand guidelines", "Professional photos", "Video content", "Website", "Packaging", "None yet"] },
    ],
  },
  {
    id: "competitors",
    title: "Competitors",
    intro: "Add at least 3 competitors or brands in your space whose marketing you rate.",
    fields: [
      {
        type: "repeat", id: "competitors", label: "Competitors", min: 3, max: 8, itemLabel: "Competitor",
        fields: [
          { type: "text", id: "name", label: "Brand name", required: true },
          { type: "url", id: "website", label: "Website link" },
          { type: "text", id: "socials", label: "Social links / handles", placeholder: "instagram.com/… , tiktok.com/@…" },
          { type: "text", id: "reason1", label: "Reason 1 you like their marketing", required: true },
          { type: "text", id: "reason2", label: "Reason 2 you like their marketing", required: true },
          { type: "text", id: "reason3", label: "Reason 3 you like their marketing", required: true },
          { type: "text", id: "weakness", label: "What they do badly, or the gap you could fill" },
        ],
      },
    ],
  },
  {
    id: "marketing",
    title: "Current marketing & budget",
    intro: "What's running today and what resources we can plan around.",
    fields: [
      { type: "url", id: "website", label: "Current website (if any)" },
      { type: "text", id: "instagram", label: "Instagram handle & followers", placeholder: "@handle · 1,200" },
      { type: "text", id: "tiktok", label: "TikTok handle & followers" },
      { type: "text", id: "facebook", label: "Facebook page" },
      { type: "text", id: "linkedin", label: "LinkedIn" },
      { type: "text", id: "youtube", label: "YouTube / other socials" },
      { type: "text", id: "email_list", label: "Email / WhatsApp list size" },
      { type: "chips", id: "channels_now", label: "Channels you use now", options: CHANNELS, other: true },
      { type: "select", id: "ads", label: "Paid advertising experience", options: ["Never run ads", "Tried boosting posts", "Run ads occasionally", "Run ads regularly"] },
      { type: "select", id: "budget", label: "Monthly marketing budget", required: true, options: ["Under £250", "£250 to £500", "£500 to £1,000", "£1,000 to £2,500", "£2,500 to £5,000", "£5,000+", "Not sure yet"] },
      { type: "select", id: "time", label: "Time you can give to marketing each week", options: ["Under 2 hours", "2 to 5 hours", "5 to 10 hours", "10+ hours", "I want it done for me"] },
      { type: "select", id: "on_camera", label: "Comfortable appearing on camera?", options: ["Yes, love it", "Sometimes", "Prefer not", "Someone else in the team will"] },
      { type: "chips", id: "kpis", label: "What results matter most? (KPIs)", options: KPIS, other: true },
    ],
  },
  {
    id: "other_businesses",
    title: "Your other businesses",
    intro: "Drop in your other brands so we can spot cross-promotion and shared audiences.",
    fields: [
      {
        type: "repeat", id: "other_businesses", label: "Other businesses", min: 0, max: 8, itemLabel: "Business",
        fields: [
          { type: "text", id: "brand", label: "Brand name", required: true },
          { type: "text", id: "what", label: "What it does" },
          { type: "url", id: "website", label: "Website link" },
          { type: "text", id: "instagram", label: "Instagram" },
          { type: "text", id: "tiktok", label: "TikTok" },
          { type: "text", id: "other_links", label: "Other links (Facebook, LinkedIn, YouTube…)" },
          { type: "textarea", id: "notes", label: "Notes (your role, audience overlap, what's working)", rows: 2 },
        ],
      },
    ],
  },
  {
    id: "uploads",
    title: "Uploads & links",
    intro: "Anything that helps Aisha prepare. Everything stays private to you and MONOS.",
    fields: [
      { type: "files", id: "files", label: "Logo, brand assets, photos, menus, pitch deck, past campaigns", hint: "Images, PDFs, docs or videos. Up to 50MB each." },
      { type: "textarea", id: "links", label: "Links to folders or anything else (Google Drive, Dropbox, Canva…)", rows: 3 },
      { type: "textarea", id: "anything_else", label: "Anything else Aisha should know before Tuesday?", rows: 4 },
    ],
  },
];

export type Answers = Record<string, unknown>;

export function requiredMissing(answers: Answers): string[] {
  const missing: string[] = [];
  for (const s of FORM) {
    for (const f of s.fields) {
      if (f.type === "repeat") {
        const rows = (answers[f.id] as Record<string, string>[] | undefined) ?? [];
        const filled = rows.filter((r) => Object.values(r ?? {}).some((v) => String(v ?? "").trim()));
        if (filled.length < f.min) missing.push(`${s.title}: at least ${f.min} ${f.itemLabel.toLowerCase()}s`);
        filled.forEach((r, i) => f.fields.forEach((sf) => {
          if ("required" in sf && sf.required && !String(r[sf.id] ?? "").trim()) missing.push(`${f.itemLabel} ${i + 1}: ${sf.label}`);
        }));
      } else if ("required" in f && f.required) {
        const v = answers[f.id];
        const empty = Array.isArray(v) ? v.length === 0 : !String(v ?? "").trim();
        if (empty) missing.push(`${s.title}: ${f.label}`);
      }
    }
  }
  return missing;
}

export function fmtUK(iso: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...opts }).format(new Date(iso));
}
