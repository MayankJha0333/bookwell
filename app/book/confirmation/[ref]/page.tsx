"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "@/components/gsap";
import { Nav } from "@/components/SiteChrome";
import { Avatar, Toaster } from "@/components/ui";
import { downloadIcs } from "@/lib/ics";
import { findByRef, getServices, getStaff, useDataVersion } from "@/lib/store";
import { fmtDayLong, fmtDur, fmtTime, money } from "@/lib/utils";

export default function ConfirmationPage() {
  const params = useParams<{ ref: string }>();
  const version = useDataVersion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const booking = useMemo(
    () => (mounted ? findByRef(decodeURIComponent(params.ref)) : undefined),
    [mounted, params.ref, version]
  );
  const services = useMemo(() => (mounted ? getServices() : []), [mounted]);
  const person = useMemo(
    () => (booking ? getStaff().find((s) => s.id === booking.staffId) : undefined),
    [booking]
  );

  const scope = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!booking || !scope.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(".pop-seal", { scale: 0, rotate: -20 }, { scale: 1, rotate: 0, duration: 0.7, ease: "back.out(1.8)" })
        .fromTo(".pop-check", { strokeDashoffset: 48 }, { strokeDashoffset: 0, duration: 0.5 }, "-=0.25")
        .fromTo(".pop-item", { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.09 }, "-=0.2")
        .fromTo(
          ".pop-spark",
          { scale: 0, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: "back.out(2)" },
          "-=0.8"
        );
    }, scope);
    return () => ctx.revert();
  }, [booking]);

  const svcNames = booking
    ? booking.serviceIds
        .map((id) => services.find((s) => s.id === id)?.name)
        .filter(Boolean)
        .join(" + ")
    : "";

  return (
    <div className="min-h-screen">
      <Nav />
      <Toaster />
      <main className="mx-auto max-w-2xl px-5 pb-28 pt-32" ref={scope}>
        {!mounted ? null : !booking ? (
          <div className="card-surface p-10 text-center">
            <p className="font-display text-2xl">Booking not found</p>
            <p className="mt-2 text-sm text-sub">
              This reference doesn't exist on this device's demo database.
            </p>
            <Link href="/book" className="btn-primary mt-6">
              Make a booking
            </Link>
          </div>
        ) : (
          <>
            {/* seal */}
            <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
              {[
                "-left-4 top-1",
                "-right-5 top-6",
                "left-0 -bottom-2",
                "right-1 -top-3",
              ].map((pos, i) => (
                <svg key={i} className={`pop-spark absolute ${pos} h-4 w-4 text-gold`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M12 3c1 5 3.5 7.5 9 9-5.5 1.5-8 4-9 9-1-5-3.5-7.5-9-9 5.5-1.5 8-4 9-9Z" />
                </svg>
              ))}
              <div className="pop-seal flex h-20 w-20 items-center justify-center rounded-full bg-sage shadow-lift">
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
                  <path
                    className="pop-check"
                    d="M8 17.5 14.5 24 26 11"
                    stroke="white"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="48"
                    strokeDashoffset="48"
                  />
                </svg>
              </div>
            </div>

            <div className="pop-item mt-8 text-center" style={{ visibility: "hidden" }}>
              <p className="eyebrow">You're booked</p>
              <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">
                See you soon, {booking.customerName.split(" ")[0]}.
              </h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-sub">
                Your reference is{" "}
                <span className="rounded-md bg-gold/10 px-2 py-0.5 font-mono text-[13px] font-semibold tracking-wider text-gold">
                  {booking.ref}
                </span>
                {" "}— a confirmation email is on its way.
              </p>
            </div>

            {/* details card */}
            <div className="pop-item card-surface mt-9 overflow-hidden" style={{ visibility: "hidden" }}>
              <div className="border-b border-line/70 bg-gold/[0.06] px-7 py-4 text-center font-display text-lg italic text-gold">
                {fmtDayLong(new Date(booking.start))}
              </div>
              <div className="grid gap-6 p-7 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] uppercase tracking-widest2 text-sub">Service</p>
                  <p className="mt-1.5 font-display text-xl font-semibold leading-snug">{svcNames}</p>
                  <p className="mt-1 text-sm text-sub">
                    {fmtTime(new Date(booking.start))} – {fmtTime(new Date(booking.end))} ·{" "}
                    {fmtDur(Math.round((+new Date(booking.end) - +new Date(booking.start)) / 60000))}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-widest2 text-sub">Specialist</p>
                  <div className="mt-2 flex items-center gap-3">
                    {person ? <Avatar name={person.name} hue={person.hue} size={40} /> : null}
                    <div>
                      <p className="font-medium">{person?.name}</p>
                      <p className="text-xs text-sub">{person?.role}</p>
                    </div>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-widest2 text-sub">Where</p>
                  <p className="mt-1.5 text-sm">1200 Meridian Avenue, Suite 4</p>
                  <p className="text-xs text-sub">Arrive 5 minutes early — tea's on us.</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-widest2 text-sub">Total</p>
                  <p className="mt-1.5 font-display text-2xl font-semibold text-gold">
                    {money(booking.price)}
                  </p>
                  <p className="text-xs text-sub">Pay at the studio</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 border-t border-line/70 px-7 py-5">
                <button
                  onClick={() => person && downloadIcs(booking, services, person.name)}
                  className="btn-ghost !py-2.5 !text-[11px]"
                >
                  Add to calendar (.ics)
                </button>
                <Link href="/book" className="btn-ghost !py-2.5 !text-[11px]">
                  Book another
                </Link>
                <Link href="/admin/calendar" className="btn-ghost !py-2.5 !text-[11px]">
                  View on admin calendar →
                </Link>
              </div>
            </div>

            {/* email preview — what Resend would send in production */}
            <div className="pop-item mt-9" style={{ visibility: "hidden" }}>
              <p className="mb-3 text-center text-[11px] uppercase tracking-widest2 text-sub">
                Confirmation email · sent to {booking.email}
              </p>
              <div className="overflow-hidden rounded-2xl border border-line shadow-card">
                <div className="flex items-center gap-1.5 border-b border-line bg-card px-4 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-terra/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-gold/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-sage/60" />
                  <span className="ml-3 text-xs text-sub">
                    Lumière — Your appointment is confirmed ({booking.ref})
                  </span>
                </div>
                <div className="bg-bg px-8 py-8 text-center">
                  <p className="font-display text-2xl font-semibold italic">Lumière</p>
                  <p className="mt-4 text-sm leading-relaxed text-sub">
                    Hi {booking.customerName.split(" ")[0]}, your{" "}
                    <span className="text-ink">{svcNames}</span> with{" "}
                    <span className="text-ink">{person?.name}</span> is confirmed for
                  </p>
                  <p className="mt-3 font-display text-xl font-semibold">
                    {fmtDayLong(new Date(booking.start))} · {fmtTime(new Date(booking.start))}
                  </p>
                  <span className="mt-5 inline-block rounded-full bg-ink px-6 py-2.5 text-[11px] uppercase tracking-widest2 text-bg">
                    Manage booking
                  </span>
                  <p className="mt-5 text-[11px] leading-relaxed text-sub/70">
                    Ref {booking.ref} · Free cancellation up to 24h before ·
                    You'll get a reminder the day before.
                  </p>
                </div>
              </div>
              <p className="mt-3 text-center text-[11px] text-sub/70">
                In the production build this is a real email (Resend / SendGrid) plus a
                24h-before reminder via cron.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
