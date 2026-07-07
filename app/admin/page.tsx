"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import BookingDrawer from "@/components/BookingDrawer";
import { CountUp, gsap } from "@/components/gsap";
import { Avatar, EmptyState, StatusBadge } from "@/components/ui";
import { getBookings, getServices, getStaff, useDataVersion } from "@/lib/store";
import type { Booking } from "@/lib/types";
import { addDays, cn, fmtTime, money, sameDay, startOfDay } from "@/lib/utils";

const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function AdminDashboard() {
  const version = useDataVersion();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState<Booking | null>(null);
  useEffect(() => setMounted(true), []);

  const bookings = useMemo(() => (mounted ? getBookings() : []), [mounted, version]);
  const services = useMemo(() => (mounted ? getServices() : []), [mounted, version]);
  const staff = useMemo(() => (mounted ? getStaff() : []), [mounted, version]);

  const now = new Date();
  const today = startOfDay(now);

  const stats = useMemo(() => {
    const weekStart = addDays(today, -((today.getDay() + 6) % 7));
    const weekEnd = addDays(weekStart, 7);
    const in30 = addDays(today, -30);

    let todayCount = 0, weekRevenue = 0, upcoming = 0, noShows = 0, done = 0;
    for (const b of bookings) {
      const s = new Date(b.start);
      if (sameDay(s, today) && b.status !== "cancelled") todayCount++;
      if (s >= weekStart && s < weekEnd && (b.status === "completed" || b.status === "confirmed"))
        weekRevenue += b.price;
      if (b.status === "confirmed" && s >= now && s <= addDays(now, 7)) upcoming++;
      if (s >= in30 && s <= now) {
        if (b.status === "no-show") noShows++;
        if (b.status === "completed" || b.status === "no-show") done++;
      }
    }
    return {
      todayCount,
      weekRevenue,
      upcoming,
      noShowRate: done ? Math.round((noShows / done) * 100) : 0,
    };
  }, [bookings, today, now]);

  const todays = useMemo(
    () =>
      bookings
        .filter((b) => sameDay(new Date(b.start), today) && b.status !== "cancelled")
        .sort((a, b) => a.start.localeCompare(b.start)),
    [bookings, today]
  );

  if (!mounted) return null;

  return (
    <div className="mx-auto max-w-6xl">
      <BookingDrawer booking={open} onClose={() => setOpen(null)} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">
            Good {now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "afternoon" : "evening"}.
          </h1>
        </div>
        <Link href="/admin/calendar" className="btn-ghost !py-2.5 !text-[11px]">
          Open calendar →
        </Link>
      </div>

      {/* KPIs */}
      <div className="mt-7 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: "Appointments today", v: stats.todayCount, suffix: "" },
          { label: "Booked revenue this week", v: stats.weekRevenue, prefix: "$" },
          { label: "Upcoming · next 7 days", v: stats.upcoming },
          { label: "No-show rate · 30 days", v: stats.noShowRate, suffix: "%" },
        ].map((k, i) => (
          <div key={k.label} className="card-surface p-5">
            <CountUp
              to={k.v}
              prefix={k.prefix ?? ""}
              suffix={k.suffix ?? ""}
              duration={1.1 + i * 0.15}
              className="font-display text-4xl font-semibold"
            />
            <p className="mt-1.5 text-[11px] uppercase tracking-widest2 text-sub">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-3.5 grid gap-3.5 lg:grid-cols-[1.05fr_0.95fr]">
        {/* today schedule */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Today's schedule</h2>
            <span className="chip">{todays.length} appointments</span>
          </div>
          <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1 slim-scroll">
            {todays.length === 0 ? (
              <EmptyState title="Nothing booked today" sub="Walk-ins can be added with + New booking." />
            ) : (
              todays.map((b) => {
                const person = staff.find((s) => s.id === b.staffId);
                const past = new Date(b.end) < now;
                return (
                  <button
                    key={b.id}
                    onClick={() => setOpen(b)}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-xl border border-line/60 bg-bg px-4 py-3 text-left transition hover:border-gold/60",
                      past && "opacity-60"
                    )}
                  >
                    <div className="w-[74px] shrink-0">
                      <p className="font-display text-lg font-semibold leading-none">
                        {fmtTime(new Date(b.start))}
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-sub">
                        {Math.round((+new Date(b.end) - +new Date(b.start)) / 60000)} min
                      </p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{b.customerName}</p>
                      <p className="truncate text-xs text-sub">
                        {b.serviceIds.map((id) => services.find((s) => s.id === id)?.name).join(" + ")}
                      </p>
                    </div>
                    {person ? <Avatar name={person.name} hue={person.hue} size={30} /> : null}
                    <StatusBadge status={b.status} />
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-3.5">
          <RevenueChart bookings={bookings} />
          <Heatmap bookings={bookings} />
        </div>
      </div>
    </div>
  );
}

/* ---------------- revenue bars (last 14 days) ---------------- */

function RevenueChart({ bookings }: { bookings: Booking[] }) {
  const box = useRef<HTMLDivElement | null>(null);
  const today = startOfDay(new Date());

  const days = useMemo(() => {
    const xs: Array<{ d: Date; v: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(today, -i);
      const v = bookings
        .filter(
          (b) =>
            sameDay(new Date(b.start), d) &&
            (b.status === "completed" || b.status === "confirmed")
        )
        .reduce((a, b) => a + b.price, 0);
      xs.push({ d, v });
    }
    return xs;
  }, [bookings, today]);

  const max = Math.max(...days.map((x) => x.v), 1);

  useEffect(() => {
    if (!box.current) return;
    const bars = box.current.querySelectorAll("[data-bar]");
    gsap.fromTo(
      bars,
      { scaleY: 0 },
      { scaleY: 1, duration: 0.9, stagger: 0.045, ease: "power3.out", delay: 0.2 }
    );
  }, [days]);

  return (
    <div className="card-surface p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-xl font-semibold">Booked revenue</h2>
        <span className="text-[11px] uppercase tracking-widest2 text-sub">last 14 days</span>
      </div>
      <div ref={box} className="mt-5 flex h-36 items-end gap-1.5">
        {days.map((x, i) => (
          <div key={i} className="group relative flex h-full flex-1 flex-col justify-end" title={`${x.d.toLocaleDateString()} · ${money(x.v)}`}>
            <div
              data-bar
              className={cn(
                "w-full origin-bottom rounded-t-md transition-colors",
                sameDay(x.d, today) ? "bg-gold" : "bg-gold/35 group-hover:bg-gold/70"
              )}
              style={{ height: `${Math.max((x.v / max) * 100, 3)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] uppercase tracking-wider text-sub">
        <span>{days[0].d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
        <span className="text-gold">today</span>
      </div>
    </div>
  );
}

/* ---------------- busiest hours heatmap ---------------- */

function Heatmap({ bookings }: { bookings: Booking[] }) {
  const today = startOfDay(new Date());
  const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

  const grid = useMemo(() => {
    const g: number[][] = Array.from({ length: 7 }, () => HOURS.map(() => 0));
    const from = addDays(today, -28);
    for (const b of bookings) {
      const s = new Date(b.start);
      if (s < from || s > new Date() || b.status === "cancelled") continue;
      const row = (s.getDay() + 6) % 7;
      const col = HOURS.indexOf(s.getHours());
      if (col >= 0) g[row][col]++;
    }
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, today]);

  const max = Math.max(...grid.flat(), 1);

  return (
    <div className="card-surface p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-xl font-semibold">Busiest times</h2>
        <span className="text-[11px] uppercase tracking-widest2 text-sub">last 4 weeks</span>
      </div>
      <div className="mt-5 space-y-1">
        {grid.map((row, ri) => (
          <div key={ri} className="flex items-center gap-1">
            <span className="w-8 text-[10px] uppercase tracking-wider text-sub">{WD[ri]}</span>
            {row.map((v, ci) => (
              <div
                key={ci}
                title={`${WD[ri]} ${HOURS[ci]}:00 · ${v} bookings`}
                className="h-5 flex-1 rounded-[5px]"
                style={{
                  background:
                    v === 0
                      ? "rgb(var(--line) / 0.35)"
                      : `rgb(var(--gold) / ${0.2 + (v / max) * 0.75})`,
                }}
              />
            ))}
          </div>
        ))}
        <div className="flex items-center gap-1 pt-1">
          <span className="w-8" />
          {HOURS.map((h) => (
            <span key={h} className="flex-1 text-center text-[9px] text-sub">
              {h > 12 ? h - 12 : h}{h >= 12 ? "p" : "a"}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
