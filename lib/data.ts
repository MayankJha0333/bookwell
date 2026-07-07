import type {
  Booking,
  Service,
  Staff,
  TimeOff,
  Settings,
  Weekday,
} from "./types";
import {
  addDays,
  addMin,
  dayKey,
  hashStr,
  mulberry32,
  onDate,
  startOfDay,
} from "./utils";

export const DEFAULT_SETTINGS: Settings = {
  businessName: "Lumière Beauty & Wellness",
  leadTimeMin: 120,
  maxAdvanceDays: 60,
  cancellationHours: 24,
  slotStepMin: 15,
};

export const SEED_SERVICES: Service[] = [
  {
    id: "svc-cut",
    name: "Signature Cut & Finish",
    tagline: "Precision cutting, tailored to you",
    description:
      "A full consultation, precision cut and couture blow-dry finish with our master stylists.",
    durationMin: 60,
    bufferMin: 10,
    price: 68,
    category: "Hair",
    motif: "shears",
    active: true,
  },
  {
    id: "svc-color",
    name: "Gloss & Color Ritual",
    tagline: "Dimension, shine, depth",
    description:
      "Full color or balayage with bond-protecting gloss treatment and styled finish.",
    durationMin: 120,
    bufferMin: 15,
    price: 148,
    category: "Hair",
    motif: "petal",
    active: true,
  },
  {
    id: "svc-deep",
    name: "Deep Tissue Massage",
    tagline: "Release what the week left behind",
    description:
      "Slow, firm pressure targeting chronic tension through the back, neck and shoulders.",
    durationMin: 60,
    bufferMin: 15,
    price: 95,
    category: "Massage",
    motif: "stone",
    active: true,
  },
  {
    id: "svc-hotstone",
    name: "Hot Stone Ceremony",
    tagline: "Warm basalt, total stillness",
    description:
      "Ninety minutes of heated basalt stones and long, grounding strokes. Our most-loved ritual.",
    durationMin: 90,
    bufferMin: 15,
    price: 135,
    category: "Massage",
    motif: "steam",
    active: true,
  },
  {
    id: "svc-facial",
    name: "Radiance Facial",
    tagline: "Glass-skin glow in 45 minutes",
    description:
      "Double cleanse, enzyme exfoliation, lymphatic massage and a bespoke finishing mask.",
    durationMin: 45,
    bufferMin: 10,
    price: 88,
    category: "Skin",
    motif: "lotus",
    active: true,
  },
  {
    id: "svc-gold",
    name: "24k Gold Sculpt Facial",
    tagline: "Lift, sculpt, illuminate",
    description:
      "Micro-current sculpting with 24k gold leaf mask. Red-carpet skin, zero downtime.",
    durationMin: 75,
    bufferMin: 10,
    price: 145,
    category: "Skin",
    motif: "sparkle",
    active: true,
  },
  {
    id: "svc-mani",
    name: "Classic Manicure",
    tagline: "Clean lines, perfect polish",
    description:
      "Shape, cuticle care, hand massage and flawless polish in the shade of your choice.",
    durationMin: 45,
    bufferMin: 5,
    price: 42,
    category: "Nails",
    motif: "polish",
    active: true,
  },
  {
    id: "svc-pedi",
    name: "Lumière Pedicure",
    tagline: "An hour that feels like a holiday",
    description:
      "Warm soak, exfoliation, extended foot massage and perfect polish — in our lounge chairs.",
    durationMin: 60,
    bufferMin: 10,
    price: 58,
    category: "Nails",
    motif: "leaf",
    active: true,
  },
];

const H = (start: string, end: string) => ({ start, end });

export const SEED_STAFF: Staff[] = [
  {
    id: "stf-amara",
    name: "Amara Okafor",
    role: "Master Stylist",
    specialty: "Precision cuts · Balayage",
    bio: "Fifteen years behind the chair in Lagos, London and New York. Amara believes a great cut should grow out as beautifully as it starts.",
    serviceIds: ["svc-cut", "svc-color"],
    hue: 38,
    hours: {
      0: null,
      1: null,
      2: H("09:00", "18:00"),
      3: H("09:00", "18:00"),
      4: H("09:00", "20:00"),
      5: H("09:00", "18:00"),
      6: H("10:00", "16:00"),
    },
    active: true,
  },
  {
    id: "stf-elena",
    name: "Elena Petrova",
    role: "Senior Esthetician",
    specialty: "Sculpting facials · Skin health",
    bio: "Paris-trained, obsessed with skin barriers and lymphatic work. Elena's gold facial has a six-week waitlist for a reason.",
    serviceIds: ["svc-facial", "svc-gold"],
    hue: 152,
    hours: {
      0: null,
      1: H("10:00", "19:00"),
      2: H("10:00", "19:00"),
      3: H("10:00", "19:00"),
      4: H("10:00", "19:00"),
      5: H("10:00", "17:00"),
      6: null,
    },
    active: true,
  },
  {
    id: "stf-maya",
    name: "Maya Lindström",
    role: "Massage Therapist",
    specialty: "Deep tissue · Hot stone",
    bio: "Licensed therapist with a background in sports recovery. Maya reads tension like a map and works it out street by street.",
    serviceIds: ["svc-deep", "svc-hotstone"],
    hue: 20,
    hours: {
      0: null,
      1: H("09:00", "17:00"),
      2: H("09:00", "17:00"),
      3: null,
      4: H("09:00", "17:00"),
      5: H("09:00", "17:00"),
      6: H("09:00", "14:00"),
    },
    active: true,
  },
  {
    id: "stf-sofia",
    name: "Sofia Reyes",
    role: "Nail Artist & Stylist",
    specialty: "Nail artistry · Express styling",
    bio: "Editorial nail artist turned salon favorite. Sofia's chrome finishes end up on more mood boards than most magazines.",
    serviceIds: ["svc-mani", "svc-pedi", "svc-cut"],
    hue: 268,
    hours: {
      0: H("11:00", "17:00"),
      1: null,
      2: null,
      3: H("10:00", "18:00"),
      4: H("10:00", "18:00"),
      5: H("10:00", "18:00"),
      6: H("10:00", "18:00"),
    },
    active: true,
  },
];

/** Time off generated relative to "today" so the demo always looks alive */
export function seedTimeOff(now = new Date()): TimeOff[] {
  const t = startOfDay(now);
  return [
    {
      id: "to-1",
      staffId: "stf-amara",
      start: onDate(addDays(t, 1), "13:00").toISOString(),
      end: onDate(addDays(t, 1), "14:00").toISOString(),
      reason: "Lunch block",
    },
    {
      id: "to-2",
      staffId: "stf-elena",
      start: onDate(addDays(t, 4), "10:00").toISOString(),
      end: onDate(addDays(t, 4), "19:00").toISOString(),
      reason: "Training day",
    },
    {
      id: "to-3",
      staffId: "stf-maya",
      start: onDate(addDays(t, 2), "09:00").toISOString(),
      end: onDate(addDays(t, 2), "11:00").toISOString(),
      reason: "Physio appointment",
    },
  ];
}

const CUSTOMER_POOL = [
  ["Charlotte Meyer", "charlotte.meyer@gmail.com", "+1 (555) 014-2231"],
  ["Priya Raghavan", "priya.ragh@gmail.com", "+1 (555) 019-8842"],
  ["Daniel Kim", "d.kim.nyc@gmail.com", "+1 (555) 016-7710"],
  ["Isabella Rossi", "bella.rossi@outlook.com", "+1 (555) 012-3345"],
  ["Noah Fischer", "noah.fischer@gmail.com", "+1 (555) 018-6620"],
  ["Amira Haddad", "amira.hdd@gmail.com", "+1 (555) 013-9098"],
  ["Grace Nakamura", "grace.nkm@gmail.com", "+1 (555) 015-4412"],
  ["Lucas Moreau", "lucas.moreau@icloud.com", "+1 (555) 017-8821"],
  ["Zoe Anderson", "zoe.and@gmail.com", "+1 (555) 011-2299"],
  ["Mateo Alvarez", "mateo.alv@gmail.com", "+1 (555) 010-7734"],
  ["Hannah Weiss", "hannah.weiss@gmail.com", "+1 (555) 019-1187"],
  ["Oliver Chen", "oliver.chen@outlook.com", "+1 (555) 014-5561"],
  ["Freya Johansson", "freya.jo@gmail.com", "+1 (555) 013-3308"],
  ["Ethan Wright", "ethan.wright@gmail.com", "+1 (555) 016-9942"],
  ["Leila Farouk", "leila.farouk@icloud.com", "+1 (555) 012-8873"],
  ["Julian Baptiste", "jbaptiste@gmail.com", "+1 (555) 018-2216"],
] as const;

/**
 * Deterministic seed bookings for a window around "today".
 * Same day always generates the same bookings, so the demo calendar
 * is stable within a day and always looks busy.
 */
export function seedBookings(now = new Date()): Booking[] {
  const out: Booking[] = [];
  const today = startOfDay(now);

  for (let offset = -14; offset <= 13; offset++) {
    const day = addDays(today, offset);
    const wd = day.getDay() as Weekday;

    SEED_STAFF.forEach((staff, si) => {
      const hours = staff.hours[wd];
      if (!hours) return;

      const rnd = mulberry32(hashStr(dayKey(day) + staff.id));
      const target = 2 + Math.floor(rnd() * 3); // 2–4 bookings per staff-day
      const placed: Array<[number, number]> = [];

      for (let b = 0; b < target; b++) {
        const svcId =
          staff.serviceIds[Math.floor(rnd() * staff.serviceIds.length)];
        const svc = SEED_SERVICES.find((s) => s.id === svcId)!;
        const open = onDate(day, hours.start).getTime();
        const close = onDate(day, hours.end).getTime();
        const need = (svc.durationMin + svc.bufferMin) * 60_000;
        if (close - open < need) continue;

        // try a few times to place without overlap on a 15-min grid
        let ok = false;
        let start = 0;
        for (let attempt = 0; attempt < 8 && !ok; attempt++) {
          const latest = close - need;
          const steps = Math.floor((latest - open) / (15 * 60_000));
          start = open + Math.floor(rnd() * (steps + 1)) * 15 * 60_000;
          const end = start + need;
          ok = placed.every(([ps, pe]) => end <= ps || start >= pe);
        }
        if (!ok) continue;
        placed.push([start, start + need]);

        const ci = Math.floor(rnd() * CUSTOMER_POOL.length);
        const [cName, cEmail, cPhone] = CUSTOMER_POOL[ci];

        const isPast = start < now.getTime();
        const r = rnd();
        const status = isPast
          ? r < 0.82
            ? "completed"
            : r < 0.92
              ? "no-show"
              : "cancelled"
          : r < 0.94
            ? "confirmed"
            : "cancelled";

        const startD = new Date(start);
        out.push({
          id: `seed-${dayKey(day)}-${staff.id}-${b}`,
          ref: `LMR-${hashStr(`${dayKey(day)}${staff.id}${b}`)
            .toString(36)
            .slice(0, 6)
            .toUpperCase()}`,
          customerName: cName,
          email: cEmail,
          phone: cPhone,
          staffId: staff.id,
          serviceIds: [svc.id],
          start: startD.toISOString(),
          end: addMin(startD, svc.durationMin).toISOString(),
          bufferMin: svc.bufferMin,
          status,
          price: svc.price,
          createdAt: addDays(startD, -3 - Math.floor(rnd() * 10)).toISOString(),
          seed: true,
        });
      }
    });
  }
  return out;
}
