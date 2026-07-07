"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "./gsap";
import { Avatar, StatusBadge, toast } from "./ui";
import { daySlots } from "@/lib/engine";
import {
  getBookings,
  getServices,
  getSettings,
  getStaff,
  getTimeOff,
  rescheduleBooking,
  setBookingStatus,
} from "@/lib/store";
import type { Booking, BookingStatus } from "@/lib/types";
import { cn, dayKey, fmtDay, fmtDayLong, fmtTime, money, startOfDay } from "@/lib/utils";

export default function BookingDrawer({
  booking,
  onClose,
}: {
  booking: Booking | null;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement | null>(null);
  const [resched, setResched] = useState(false);

  useEffect(() => {
    setResched(false);
    if (booking && panel.current) {
      gsap.fromTo(
        panel.current,
        { xPercent: 100 },
        { xPercent: 0, duration: 0.5, ease: "power3.out" }
      );
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booking, onClose]);

  const services = useMemo(() => getServices(), []);
  const staff = useMemo(() => getStaff(), []);
  if (!booking) return null;

  const person = staff.find((s) => s.id === booking.staffId);
  const svcNames = booking.serviceIds
    .map((id) => services.find((s) => s.id === id)?.name)
    .filter(Boolean)
    .join(" + ");

  const setStatus = (s: BookingStatus) => {
    setBookingStatus(booking.id, s);
    toast(
      s === "cancelled"
        ? "Booking cancelled — the slot is open again"
        : `Marked ${s}`
    , s === "cancelled" ? "info" : "success");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] dark:bg-black/60" onClick={onClose} />
      <div
        ref={panel}
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-line bg-card shadow-lift slim-scroll"
      >
        {/* header */}
        <div className="flex items-start justify-between gap-3 border-b border-line/70 p-6">
          <div>
            <p className="font-mono text-xs tracking-wider text-gold">{booking.ref}</p>
            <h3 className="mt-1 font-display text-2xl font-semibold leading-tight">{svcNames}</h3>
            <p className="mt-1 text-sm text-sub">{fmtDayLong(new Date(booking.start))}</p>
            <p className="text-sm text-sub">
              {fmtTime(new Date(booking.start))} – {fmtTime(new Date(booking.end))}
              <span className="text-sub/60"> · +{booking.bufferMin} min buffer</span>
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-sub transition hover:border-terra hover:text-terra">
            <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" /></svg>
          </button>
        </div>

        <div className="flex-1 space-y-6 p-6">
          <div className="flex items-center justify-between">
            <StatusBadge status={booking.status} />
            <span className="font-display text-2xl font-semibold text-gold">{money(booking.price)}</span>
          </div>

          {/* customer */}
          <div className="card-surface !rounded-xl p-4">
            <p className="text-[11px] uppercase tracking-widest2 text-sub">Customer</p>
            <p className="mt-1.5 font-medium">{booking.customerName}</p>
            <p className="text-sm text-sub">{booking.email}</p>
            <p className="text-sm text-sub">{booking.phone}</p>
            {booking.notes ? (
              <p className="mt-2 rounded-lg bg-bg px-3 py-2 text-sm italic text-sub">"{booking.notes}"</p>
            ) : null}
          </div>

          {/* provider */}
          <div className="flex items-center gap-3">
            {person ? <Avatar name={person.name} hue={person.hue} size={40} /> : null}
            <div>
              <p className="text-sm font-medium">{person?.name}</p>
              <p className="text-xs text-sub">{person?.role}</p>
            </div>
          </div>

          {/* status actions */}
          <div>
            <p className="mb-2 text-[11px] uppercase tracking-widest2 text-sub">Update status</p>
            <div className="grid grid-cols-2 gap-2">
              {booking.status !== "confirmed" && (
                <button onClick={() => setStatus("confirmed")} className="rounded-xl border border-sage/50 py-2.5 text-xs font-medium uppercase tracking-wider text-sage transition hover:bg-sage/10">
                  Re-confirm
                </button>
              )}
              {booking.status === "confirmed" && (
                <button onClick={() => setStatus("completed")} className="rounded-xl border border-gold/50 py-2.5 text-xs font-medium uppercase tracking-wider text-gold transition hover:bg-gold/10">
                  Mark completed
                </button>
              )}
              {booking.status === "confirmed" && (
                <button onClick={() => setStatus("no-show")} className="rounded-xl border border-terra/50 py-2.5 text-xs font-medium uppercase tracking-wider text-terra transition hover:bg-terra/10">
                  No-show
                </button>
              )}
              {booking.status !== "cancelled" && (
                <button onClick={() => setStatus("cancelled")} className="rounded-xl border border-line py-2.5 text-xs font-medium uppercase tracking-wider text-sub transition hover:border-terra hover:text-terra">
                  Cancel booking
                </button>
              )}
            </div>
            {booking.status === "confirmed" ? (
              <p className="mt-2 text-[11px] text-sub/70">
                Cancelling frees the slot for customers instantly.
              </p>
            ) : null}
          </div>

          {/* reschedule */}
          <div>
            <button
              onClick={() => setResched((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-sm transition hover:border-gold"
            >
              <span className="font-medium">Reschedule</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cn("transition", resched && "rotate-90")}>
                <path d="M9 5l7 7-7 7" strokeLinecap="round" />
              </svg>
            </button>
            {resched ? <Reschedule booking={booking} onDone={onClose} /> : null}
          </div>

          <p className="text-[11px] text-sub/60">
            Booked {fmtDay(new Date(booking.createdAt))} · In production, status
            changes trigger cancellation / reschedule emails automatically.
          </p>
        </div>
      </div>
    </div>
  );
}

function Reschedule({ booking, onDone }: { booking: Booking; onDone: () => void }) {
  const [dateStr, setDateStr] = useState(() => dayKey(new Date(booking.start)));
  const [pick, setPick] = useState<Date | null>(null);

  const slots = useMemo(() => {
    const staff = getStaff().find((s) => s.id === booking.staffId);
    if (!staff) return [];
    const date = startOfDay(new Date(`${dateStr}T12:00:00`));
    return daySlots({
      date,
      staff,
      serviceIds: booking.serviceIds,
      services: getServices(),
      // exclude this booking so its own time shows as available
      bookings: getBookings().filter((b) => b.id !== booking.id),
      timeOff: getTimeOff(),
      settings: { ...getSettings(), leadTimeMin: 0 },
    });
  }, [dateStr, booking]);

  function apply() {
    if (!pick) return;
    const res = rescheduleBooking(booking.id, pick);
    if (!res.ok) {
      toast("Conflict — that time was just taken", "error");
      setPick(null);
      return;
    }
    toast(`Moved to ${fmtDay(pick)} ${fmtTime(pick)}`);
    onDone();
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-line/70 bg-bg p-4">
      <input type="date" className="input" value={dateStr} onChange={(e) => { setDateStr(e.target.value); setPick(null); }} />
      {slots.length === 0 ? (
        <p className="text-sm text-sub">No open times for {booking.customerName.split(" ")[0]}'s specialist this day.</p>
      ) : (
        <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto slim-scroll">
          {slots.map((s) => (
            <button
              key={s.start.toISOString()}
              onClick={() => setPick(s.start)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs transition",
                pick?.getTime() === s.start.getTime()
                  ? "border-gold bg-gold text-white"
                  : "border-line hover:border-gold hover:text-gold"
              )}
            >
              {fmtTime(s.start)}
            </button>
          ))}
        </div>
      )}
      <button onClick={apply} disabled={!pick} className="btn-primary w-full !py-2.5 !text-[11px]">
        Confirm new time
      </button>
    </div>
  );
}
