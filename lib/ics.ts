import type { Booking, Service } from "./types";

function icsDate(iso: string) {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

export function buildIcs(b: Booking, services: Service[], staffName: string) {
  const names = b.serviceIds
    .map((id) => services.find((s) => s.id === id)?.name)
    .filter(Boolean)
    .join(" + ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BookWell//Lumiere//EN",
    "BEGIN:VEVENT",
    `UID:${b.ref}@lumiere.studio`,
    `DTSTAMP:${icsDate(b.createdAt)}`,
    `DTSTART:${icsDate(b.start)}`,
    `DTEND:${icsDate(b.end)}`,
    `SUMMARY:${names} — Lumière Beauty & Wellness`,
    `DESCRIPTION:With ${staffName}. Booking ref ${b.ref}.`,
    "LOCATION:1200 Meridian Avenue\\, Suite 4",
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

export function downloadIcs(b: Booking, services: Service[], staffName: string) {
  const blob = new Blob([buildIcs(b, services, staffName)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lumiere-${b.ref}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
