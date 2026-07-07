"use client";

/**
 * Client-side persistence layer for the demo.
 * localStorage plays the role of the database; `createBooking` re-validates
 * against the freshest data right before "insert" — mirroring the Postgres
 * exclusion constraint described in lib/engine.ts. Cross-tab `storage` events
 * keep two open tabs consistent (open admin + booking side by side to watch
 * the double-booking rejection live).
 */

import { useEffect, useState } from "react";
import type {
  Booking,
  BookingStatus,
  Customer,
  Service,
  Settings,
  Staff,
  TimeOff,
} from "./types";
import {
  DEFAULT_SETTINGS,
  SEED_SERVICES,
  SEED_STAFF,
  seedBookings,
  seedTimeOff,
} from "./data";
import { validateNoConflict } from "./engine";
import { addMin, dayKey, genId, genRef } from "./utils";

const K = {
  bookings: "bw_bookings_v1",
  patches: "bw_booking_patches_v1",
  settings: "bw_settings_v1",
  svc: "bw_service_patches_v1",
  staff: "bw_staff_patches_v1",
  timeoffExtra: "bw_timeoff_extra_v1",
  timeoffRemoved: "bw_timeoff_removed_v1",
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  emit();
}

/* ---------------- change notification ---------------- */

function emit() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("bw:data"));
  }
}

/** re-render subscriber components whenever demo data changes (incl. other tabs) */
export function useDataVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const bump = () => setV((x) => x + 1);
    window.addEventListener("bw:data", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("bw:data", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);
  return v;
}

/* ---------------- settings ---------------- */

export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(K.settings, {}) };
}

export function saveSettings(patch: Partial<Settings>) {
  write(K.settings, { ...read<Partial<Settings>>(K.settings, {}), ...patch });
}

/* ---------------- services & staff (seed + local overrides) ---------------- */

type PatchMap<T> = Record<string, Partial<T>>;

export function getServices(): Service[] {
  const patches = read<PatchMap<Service>>(K.svc, {});
  return SEED_SERVICES.map((s) => ({ ...s, ...patches[s.id] }));
}

export function patchService(id: string, patch: Partial<Service>) {
  const patches = read<PatchMap<Service>>(K.svc, {});
  patches[id] = { ...patches[id], ...patch };
  write(K.svc, patches);
}

export function getStaff(): Staff[] {
  const patches = read<PatchMap<Staff>>(K.staff, {});
  return SEED_STAFF.map((s) => ({ ...s, ...patches[s.id] }));
}

export function patchStaff(id: string, patch: Partial<Staff>) {
  const patches = read<PatchMap<Staff>>(K.staff, {});
  patches[id] = { ...patches[id], ...patch };
  write(K.staff, patches);
}

/* ---------------- time off ---------------- */

export function getTimeOff(now = new Date()): TimeOff[] {
  const removed = new Set(read<string[]>(K.timeoffRemoved, []));
  const extra = read<TimeOff[]>(K.timeoffExtra, []);
  return [...seedTimeOff(now).filter((t) => !removed.has(t.id)), ...extra];
}

export function addTimeOff(t: Omit<TimeOff, "id">) {
  const extra = read<TimeOff[]>(K.timeoffExtra, []);
  extra.push({ ...t, id: genId() });
  write(K.timeoffExtra, extra);
}

export function removeTimeOff(id: string) {
  const extra = read<TimeOff[]>(K.timeoffExtra, []);
  if (extra.some((t) => t.id === id)) {
    write(
      K.timeoffExtra,
      extra.filter((t) => t.id !== id)
    );
  } else {
    const removed = read<string[]>(K.timeoffRemoved, []);
    write(K.timeoffRemoved, [...removed, id]);
  }
}

/* ---------------- bookings ---------------- */

let seedCache: { key: string; list: Booking[] } | null = null;

function seeds(now: Date): Booking[] {
  const key = dayKey(now);
  if (!seedCache || seedCache.key !== key) {
    seedCache = { key, list: seedBookings(now) };
  }
  return seedCache.list;
}

export function getBookings(now = new Date()): Booking[] {
  const patches = read<PatchMap<Booking>>(K.patches, {});
  const seeded = seeds(now).map((b) =>
    patches[b.id] ? { ...b, ...patches[b.id] } : b
  );
  const own = read<Booking[]>(K.bookings, []);
  return [...seeded, ...own].sort((a, b) => a.start.localeCompare(b.start));
}

export interface NewBookingInput {
  customerName: string;
  email: string;
  phone: string;
  notes?: string;
  staffId: string;
  serviceIds: string[];
  start: Date;
  durationMin: number;
  bufferMin: number;
  price: number;
}

export type CreateResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: "conflict"; conflict: Booking };

/**
 * The "transaction". Reads the freshest state, runs the overlap check
 * (our stand-in for the DB exclusion constraint), and only then inserts.
 */
export function createBooking(input: NewBookingInput): CreateResult {
  const fresh = getBookings();
  const check = validateNoConflict(fresh, {
    staffId: input.staffId,
    start: input.start,
    durationMin: input.durationMin,
    bufferMin: input.bufferMin,
  });
  if (!check.ok) return { ok: false, reason: "conflict", conflict: check.conflict };

  const booking: Booking = {
    id: genId(),
    ref: genRef(),
    customerName: input.customerName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    notes: input.notes?.trim() || undefined,
    staffId: input.staffId,
    serviceIds: input.serviceIds,
    start: input.start.toISOString(),
    end: addMin(input.start, input.durationMin).toISOString(),
    bufferMin: input.bufferMin,
    status: "confirmed",
    price: input.price,
    createdAt: new Date().toISOString(),
  };

  const own = read<Booking[]>(K.bookings, []);
  own.push(booking);
  write(K.bookings, own);
  return { ok: true, booking };
}

export function patchBooking(id: string, patch: Partial<Booking>) {
  const own = read<Booking[]>(K.bookings, []);
  const idx = own.findIndex((b) => b.id === id);
  if (idx >= 0) {
    own[idx] = { ...own[idx], ...patch };
    write(K.bookings, own);
  } else {
    const patches = read<PatchMap<Booking>>(K.patches, {});
    patches[id] = { ...patches[id], ...patch };
    write(K.patches, patches);
  }
}

export function setBookingStatus(id: string, status: BookingStatus) {
  patchBooking(id, { status });
}

export type RescheduleResult =
  | { ok: true }
  | { ok: false; reason: "conflict"; conflict: Booking };

export function rescheduleBooking(
  id: string,
  start: Date,
  staffId?: string
): RescheduleResult {
  const all = getBookings();
  const existing = all.find((b) => b.id === id);
  if (!existing) return { ok: true };
  const durationMin = Math.round(
    (new Date(existing.end).getTime() - new Date(existing.start).getTime()) /
      60_000
  );
  const target = staffId ?? existing.staffId;
  const check = validateNoConflict(all, {
    staffId: target,
    start,
    durationMin,
    bufferMin: existing.bufferMin,
    ignoreBookingId: id,
  });
  if (!check.ok) return { ok: false, reason: "conflict", conflict: check.conflict };
  patchBooking(id, {
    start: start.toISOString(),
    end: addMin(start, durationMin).toISOString(),
    staffId: target,
    status: "confirmed",
  });
  return { ok: true };
}

export function findByRef(ref: string): Booking | undefined {
  return getBookings().find(
    (b) => b.ref.toLowerCase() === ref.toLowerCase()
  );
}

/* ---------------- customers (derived) ---------------- */

export function getCustomers(now = new Date()): Customer[] {
  const map = new Map<string, Customer>();
  for (const b of getBookings(now)) {
    const key = b.email;
    const c =
      map.get(key) ??
      ({
        email: b.email,
        name: b.customerName,
        phone: b.phone,
        bookings: [],
        visits: 0,
        noShows: 0,
        totalSpent: 0,
      } as Customer);
    c.bookings.push(b);
    if (b.status === "completed") {
      c.visits += 1;
      c.totalSpent += b.price;
      if (!c.lastVisit || b.start > c.lastVisit) c.lastVisit = b.start;
    }
    if (b.status === "no-show") c.noShows += 1;
    if (!c.firstVisit || b.start < c.firstVisit) c.firstVisit = b.start;
    map.set(key, c);
  }
  return [...map.values()].sort((a, b) => b.bookings.length - a.bookings.length);
}

export function resetDemo() {
  if (typeof window === "undefined") return;
  Object.values(K).forEach((k) => window.localStorage.removeItem(k));
  emit();
}
