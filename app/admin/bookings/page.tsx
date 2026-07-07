"use client";

import { useEffect, useMemo, useState } from "react";
import BookingDrawer from "@/components/BookingDrawer";
import { Avatar, EmptyState, StatusBadge } from "@/components/ui";
import { getBookings, getServices, getStaff, useDataVersion } from "@/lib/store";
import type { Booking, BookingStatus } from "@/lib/types";
import { cn, fmtDay, fmtTime, money, sameDay, startOfDay } from "@/lib/utils";

type Range = "upcoming" | "today" | "past" | "all";

export default function BookingsPage() {
  const version = useDataVersion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState<BookingStatus | "all">("all");
  const [staffId, setStaffId] = useState("all");
  const [svcId, setSvcId] = useState("all");
  const [range, setRange] = useState<Range>("upcoming");
  const [limit, setLimit] = useState(25);
  const [open, setOpen] = useState<Booking | null>(null);

  const bookings = useMemo(() => (mounted ? getBookings() : []), [mounted, version]);
  const services = useMemo(() => (mounted ? getServices() : []), [mounted, version]);
  const staff = useMemo(() => (mounted ? getStaff() : []), [mounted, version]);

  const filtered = useMemo(() => {
    const now = new Date();
    const today = startOfDay(now);
    const needle = q.trim().toLowerCase();
    const xs = bookings.filter((b) => {
      const s = new Date(b.start);
      if (range === "upcoming" && s < now) return false;
      if (range === "past" && s >= now) return false;
      if (range === "today" && !sameDay(s, today)) return false;
      if (status !== "all" && b.status !== status) return false;
      if (staffId !== "all" && b.staffId !== staffId) return false;
      if (svcId !== "all" && !b.serviceIds.includes(svcId)) return false;
      if (
        needle &&
        ![b.customerName, b.email, b.phone, b.ref]
          .join(" ")
          .toLowerCase()
          .includes(needle)
      )
        return false;
      return true;
    });
    return xs.sort((a, b) =>
      range === "past"
        ? b.start.localeCompare(a.start)
        : a.start.localeCompare(b.start)
    );
  }, [bookings, q, status, staffId, svcId, range]);

  useEffect(() => setLimit(25), [q, status, staffId, svcId, range]);

  if (!mounted) return null;

  const selectCls = "input !w-auto !py-2 !text-sm";

  return (
    <div className="mx-auto max-w-6xl">
      <BookingDrawer booking={open} onClose={() => setOpen(null)} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Bookings</p>
          <h1 className="mt-1 font-display text-3xl font-semibold">All appointments</h1>
        </div>
        <span className="chip">{filtered.length} results</span>
      </div>

      {/* filters */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sub" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <input
            className="input !w-60 !py-2 !pl-9 !text-sm"
            placeholder="Search name, email, ref…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="flex rounded-xl border border-line p-0.5">
          {(["upcoming", "today", "past", "all"] as Range[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                "rounded-[10px] px-3.5 py-1.5 text-xs capitalize transition",
                range === r ? "bg-ink text-bg" : "text-sub hover:text-ink"
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value as BookingStatus | "all")}>
          <option value="all">Any status</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="no-show">No-show</option>
        </select>
        <select className={selectCls} value={staffId} onChange={(e) => setStaffId(e.target.value)}>
          <option value="all">Any specialist</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select className={selectCls} value={svcId} onChange={(e) => setSvcId(e.target.value)}>
          <option value="all">Any service</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* table */}
      <div className="card-surface mt-5 overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState title="No bookings match" sub="Try widening the filters or clearing the search." />
        ) : (
          <div className="overflow-x-auto slim-scroll">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-line/70 text-left text-[10px] uppercase tracking-widest2 text-sub">
                  <th className="px-5 py-3.5 font-medium">When</th>
                  <th className="px-4 py-3.5 font-medium">Customer</th>
                  <th className="px-4 py-3.5 font-medium">Service</th>
                  <th className="px-4 py-3.5 font-medium">Specialist</th>
                  <th className="px-4 py-3.5 font-medium">Price</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 text-right font-medium">Ref</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, limit).map((b) => {
                  const person = staff.find((s) => s.id === b.staffId);
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setOpen(b)}
                      className="cursor-pointer border-b border-line/40 transition last:border-0 hover:bg-gold/[0.05]"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="font-medium">{fmtDay(new Date(b.start))}</span>
                        <span className="ml-2 text-sub">{fmtTime(new Date(b.start))}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium">{b.customerName}</p>
                        <p className="text-xs text-sub">{b.email}</p>
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3.5 text-sub">
                        {b.serviceIds.map((id) => services.find((s) => s.id === id)?.name).join(" + ")}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="flex items-center gap-2">
                          {person ? <Avatar name={person.name} hue={person.hue} size={24} /> : null}
                          <span className="text-sub">{person?.name.split(" ")[0]}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium">{money(b.price)}</td>
                      <td className="px-4 py-3.5"><StatusBadge status={b.status} /></td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-sub">{b.ref}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {filtered.length > limit ? (
        <div className="mt-5 text-center">
          <button onClick={() => setLimit((l) => l + 25)} className="btn-ghost !py-2.5 !text-[11px]">
            Show more ({filtered.length - limit} left)
          </button>
        </div>
      ) : null}
    </div>
  );
}
