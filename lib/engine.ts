/**
 * BookWell availability engine.
 *
 * Open slots = working hours − existing bookings − time off − buffers,
 * respecting lead time and the booking window.
 *
 * In production this pairs with a Postgres exclusion constraint so overlapping
 * bookings are rejected at the database level:
 *
 *   ALTER TABLE bookings ADD CONSTRAINT no_double_booking
 *   EXCLUDE USING gist (
 *     staff_id WITH =,
 *     tstzrange(start_at, blocked_until) WITH &&
 *   ) WHERE (status IN ('confirmed'));
 *
 * `validateNoConflict` mirrors that constraint client-side for this demo.
 */

import type {
  Booking,
  Service,
  Settings,
  Slot,
  Staff,
  TimeOff,
  Weekday,
} from "./types";
import { addMin, onDate, sameDay, startOfDay } from "./utils";

export function overlaps(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
) {
  return aStart < bEnd && bStart < aEnd;
}

/** total service minutes + the buffer blocked after the appointment */
export function bookingSpan(serviceIds: string[], services: Service[]) {
  const chosen = serviceIds
    .map((id) => services.find((s) => s.id === id))
    .filter(Boolean) as Service[];
  const durationMin = chosen.reduce((a, s) => a + s.durationMin, 0);
  const bufferMin = chosen.reduce((a, s) => Math.max(a, s.bufferMin), 0);
  const price = chosen.reduce((a, s) => a + s.price, 0);
  return { durationMin, bufferMin, price, services: chosen };
}

export function staffCanDo(staff: Staff, serviceIds: string[]) {
  return staff.active && serviceIds.every((id) => staff.serviceIds.includes(id));
}

/** the interval a booking blocks on the calendar (service + buffer) */
export function blockedRange(b: Booking): [number, number] {
  return [
    new Date(b.start).getTime(),
    addMin(new Date(b.end), b.bufferMin).getTime(),
  ];
}

const BLOCKING: Booking["status"][] = ["confirmed", "completed"];

export interface SlotQuery {
  date: Date;
  staff: Staff;
  serviceIds: string[];
  services: Service[];
  bookings: Booking[];
  timeOff: TimeOff[];
  settings: Settings;
  now?: Date;
}

/** All open start times for one provider on one day. */
export function daySlots(q: SlotQuery): Slot[] {
  const now = q.now ?? new Date();
  const { durationMin, bufferMin } = bookingSpan(q.serviceIds, q.services);
  if (!durationMin || !staffCanDo(q.staff, q.serviceIds)) return [];

  const wd = q.date.getDay() as Weekday;
  const hours = q.staff.hours[wd];
  if (!hours) return [];

  // booking window
  const dayStart = startOfDay(q.date).getTime();
  const horizon = addMin(now, q.settings.maxAdvanceDays * 24 * 60).getTime();
  if (dayStart > horizon) return [];
  const earliest = addMin(now, q.settings.leadTimeMin).getTime();

  const open = onDate(q.date, hours.start).getTime();
  const close = onDate(q.date, hours.end).getTime();
  const step = q.settings.slotStepMin * 60_000;
  const blockMs = (durationMin + bufferMin) * 60_000;

  const busy: Array<[number, number]> = [
    ...q.bookings
      .filter(
        (b) => b.staffId === q.staff.id && BLOCKING.includes(b.status)
      )
      .map(blockedRange),
    ...q.timeOff
      .filter((t) => t.staffId === q.staff.id)
      .map(
        (t) =>
          [new Date(t.start).getTime(), new Date(t.end).getTime()] as [
            number,
            number,
          ]
      ),
  ];

  const slots: Slot[] = [];
  for (let t = open; t + blockMs <= close; t += step) {
    if (t < earliest) continue;
    const tEnd = t + blockMs;
    if (busy.some(([bs, be]) => overlaps(t, tEnd, bs, be))) continue;
    slots.push({
      start: new Date(t),
      end: new Date(t + durationMin * 60_000),
      staffIds: [q.staff.id],
    });
  }
  return slots;
}

/** Open slots for a day across providers ("any available" merges by time). */
export function daySlotsForStaffChoice(
  q: Omit<SlotQuery, "staff"> & { staffChoice: Staff | "any"; allStaff: Staff[] }
): Slot[] {
  const pool =
    q.staffChoice === "any"
      ? q.allStaff.filter((s) => staffCanDo(s, q.serviceIds))
      : [q.staffChoice];

  const byTime = new Map<number, Slot>();
  for (const staff of pool) {
    for (const slot of daySlots({ ...q, staff })) {
      const key = slot.start.getTime();
      const existing = byTime.get(key);
      if (existing) existing.staffIds.push(staff.id);
      else byTime.set(key, slot);
    }
  }
  return [...byTime.values()].sort(
    (a, b) => a.start.getTime() - b.start.getTime()
  );
}

/** which days in a range have at least one slot (for calendar dots) */
export function daysWithAvailability(
  days: Date[],
  q: Omit<SlotQuery, "staff" | "date"> & {
    staffChoice: Staff | "any";
    allStaff: Staff[];
  }
): Set<string> {
  const ok = new Set<string>();
  for (const date of days) {
    if (daySlotsForStaffChoice({ ...q, date }).length > 0) {
      ok.add(startOfDay(date).toISOString());
    }
  }
  return ok;
}

export interface ConflictCheck {
  staffId: string;
  start: Date;
  durationMin: number;
  bufferMin: number;
  ignoreBookingId?: string;
}

/**
 * The demo's stand-in for the database exclusion constraint.
 * Re-run against the FRESHEST booking list immediately before insert.
 */
export function validateNoConflict(
  bookings: Booking[],
  c: ConflictCheck
): { ok: true } | { ok: false; conflict: Booking } {
  const start = c.start.getTime();
  const end = addMin(c.start, c.durationMin + c.bufferMin).getTime();
  for (const b of bookings) {
    if (b.staffId !== c.staffId) continue;
    if (b.id === c.ignoreBookingId) continue;
    if (!BLOCKING.includes(b.status)) continue;
    const [bs, be] = blockedRange(b);
    if (overlaps(start, end, bs, be)) return { ok: false, conflict: b };
  }
  return { ok: true };
}

/** load-balance "any available": provider with fewest bookings that day */
export function pickStaffForSlot(
  slot: Slot,
  bookings: Booking[]
): string {
  if (slot.staffIds.length === 1) return slot.staffIds[0];
  const counts = new Map(slot.staffIds.map((id) => [id, 0]));
  for (const b of bookings) {
    if (!counts.has(b.staffId)) continue;
    if (!BLOCKING.includes(b.status)) continue;
    if (sameDay(new Date(b.start), slot.start)) {
      counts.set(b.staffId, (counts.get(b.staffId) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => a[1] - b[1])[0][0];
}
