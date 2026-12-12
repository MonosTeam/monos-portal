import { requireConsultClient } from "@/lib/consult/server";

const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c } = await requireConsultClient(slug);
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MONOS Technology//Consultation//EN", "BEGIN:VEVENT",
    `UID:consult-${slug}@monostechnology.co.uk`, `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(c.meetingStartISO)}`, `DTEND:${stamp(c.meetingEndISO)}`,
    `SUMMARY:${c.meetingTitle}`, c.location ? `LOCATION:${c.location}` : "",
    `DESCRIPTION:Your MONOS brand & marketing consultation${c.location ? ` at ${c.location}` : ""}. Details in your portal.`,
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="monos-consultation.ics"` } });
}
