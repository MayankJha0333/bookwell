/**
 * Availability-engine smoke test.
 * Run: npx tsx scripts/smoke.ts
 */
import {
  daySlots,
  daySlotsForStaffChoice,
  validateNoConflict,
} from "../lib/engine";
import { DEFAULT_SETTINGS, SEED_SERVICES, SEED_STAFF } from "../lib/data";
import type { Booking } from "../lib/types";
import { addMin, fmtTime, onDate } from "../lib/utils";

let failures = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) console.log(`  ✓ ${name}`);
  else {
    failures++;
    console.error(`  ✗ ${name} ${extra}`);
  }
}

// next Tuesday (Amara works Tue 09:00–18:00)
const day = new Date();
day.setHours(0, 0, 0, 0);
day.setDate(day.getDate() + ((2 - day.getDay() + 7) % 7 || 7));
const now = onDate(day, "07:00"); // 2h lead time → earliest bookable 09:00

const amara = SEED_STAFF.find((s) => s.id === "stf-amara")!;
const cut = SEED_SERVICES.find((s) => s.id === "svc-cut")!; // 60 min + 10 buffer

const base = {
  date: day,
  staff: amara,
  serviceIds: [cut.id],
  services: SEED_SERVICES,
  timeOff: [],
  settings: DEFAULT_SETTINGS,
  now,
};

console.log("\n1. Working hours");
{
  const slots = daySlots({ ...base, bookings: [] });
  const first = slots[0]?.start;
  const last = slots[slots.length - 1];
  check("slots exist on a working day", slots.length > 0);
  check("first slot at opening (09:00)", first?.getHours() === 9 && first?.getMinutes() === 0);
  check(
    "last slot leaves room for service + buffer before close (≤16:50)",
    !!last && addMin(last.start, cut.durationMin + cut.bufferMin) <= onDate(day, "18:00"),
    last ? `last=${fmtTime(last.start)}` : ""
  );
  const monday = new Date(day);
  monday.setDate(day.getDate() - 1);
  check("day off → zero slots", daySlots({ ...base, date: monday, bookings: [] }).length === 0);
}

console.log("\n2. Existing booking blocks span + buffer");
{
  const bk: Booking = {
    id: "x1", ref: "T-1", customerName: "T", email: "t@t.t", phone: "1",
    staffId: amara.id, serviceIds: [cut.id],
    start: onDate(day, "10:00").toISOString(),
    end: onDate(day, "11:00").toISOString(),
    bufferMin: 10, status: "confirmed", price: 68, createdAt: now.toISOString(),
  };
  const slots = daySlots({ ...base, bookings: [bk] });
  const times = slots.map((s) => fmtTime(s.start));
  check("10:00 gone", !times.includes("10:00 AM"));
  check("overlap-before gone (9:15 would run into 10:00)", !times.includes("9:15 AM"));
  check("9:00 survives only if it clears with buffer", !times.includes("9:00 AM")); // 9:00+60+10=10:10 overlaps
  check("blocked until 11:10 → 11:00 gone", !times.includes("11:00 AM"));
  check("11:15 open again", times.includes("11:15 AM"), `got: ${times.slice(0, 6).join(", ")}`);
}

console.log("\n3. Database-style conflict validation");
{
  const existing: Booking = {
    id: "x2", ref: "T-2", customerName: "T", email: "t@t.t", phone: "1",
    staffId: amara.id, serviceIds: [cut.id],
    start: onDate(day, "14:00").toISOString(),
    end: onDate(day, "15:00").toISOString(),
    bufferMin: 10, status: "confirmed", price: 68, createdAt: now.toISOString(),
  };
  const overlap = validateNoConflict([existing], {
    staffId: amara.id, start: onDate(day, "14:30"), durationMin: 60, bufferMin: 10,
  });
  check("overlapping insert rejected", !overlap.ok);
  const adjacent = validateNoConflict([existing], {
    staffId: amara.id, start: onDate(day, "15:15"), durationMin: 60, bufferMin: 10,
  });
  check("insert after buffer accepted (15:15 ≥ 15:10)", adjacent.ok);
  const otherStaff = validateNoConflict([existing], {
    staffId: "stf-sofia", start: onDate(day, "14:30"), durationMin: 60, bufferMin: 10,
  });
  check("same time, different provider accepted", otherStaff.ok);
  const cancelled = validateNoConflict(
    [{ ...existing, status: "cancelled" }],
    { staffId: amara.id, start: onDate(day, "14:30"), durationMin: 60, bufferMin: 10 }
  );
  check("cancelled bookings don't block", cancelled.ok);
}

console.log("\n4. Time off & lead time");
{
  const slots = daySlots({
    ...base,
    bookings: [],
    timeOff: [{
      id: "to", staffId: amara.id,
      start: onDate(day, "09:00").toISOString(),
      end: onDate(day, "12:00").toISOString(),
      reason: "PTO",
    }],
  });
  check("no slots during time off", slots.every((s) => s.start >= onDate(day, "12:00")));

  const lateNow = onDate(day, "15:30"); // lead 120 → earliest 17:30, but last viable start is 16:50
  const leadSlots = daySlots({ ...base, bookings: [], now: lateNow });
  check("lead time pushes past close → no slots", leadSlots.length === 0);
}

console.log("\n5. 'Any available' merge");
{
  const merged = daySlotsForStaffChoice({
    date: day,
    serviceIds: [cut.id], // Amara + Sofia both cut... Sofia off Tue? hours 2:null → check
    services: SEED_SERVICES,
    bookings: [],
    timeOff: [],
    settings: DEFAULT_SETTINGS,
    now,
    staffChoice: "any",
    allStaff: SEED_STAFF,
  });
  check("merged slots exist", merged.length > 0);
  check(
    "sorted ascending",
    merged.every((s, i) => i === 0 || merged[i - 1].start <= s.start)
  );
  const multi = merged.filter((s) => s.staffIds.length > 1);
  console.log(`  (info) ${merged.length} merged slots, ${multi.length} with 2+ free providers`);
}

console.log(failures === 0 ? "\nALL CHECKS PASSED ✓\n" : `\n${failures} FAILURES ✗\n`);
process.exit(failures === 0 ? 0 : 1);
