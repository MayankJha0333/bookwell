"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Nav, Footer } from "@/components/SiteChrome";
import { CountUp, Reveal, SplitWords, useGsap, gsap } from "@/components/gsap";
import { Avatar, SectionTitle, ServiceMotif, Toaster } from "@/components/ui";
import { daySlotsForStaffChoice } from "@/lib/engine";
import { getBookings, getServices, getSettings, getStaff, getTimeOff } from "@/lib/store";
import type { Service, Slot, Staff } from "@/lib/types";
import { addDays, fmtDur, fmtTime, money, startOfDay } from "@/lib/utils";

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const TESTIMONIALS = [
  { q: "Booked at midnight, confirmed instantly, reminded the day before. The appointment itself was somehow even better.", n: "Charlotte M.", s: "Hot Stone Ceremony" },
  { q: "Amara understood my hair in one consultation. And I love that I can rebook the exact slot I like every month.", n: "Priya R.", s: "Signature Cut" },
  { q: "The gold facial is absurd in the best way. Walked out glowing and my next visit was already on my calendar.", n: "Isabella R.", s: "24k Gold Facial" },
  { q: "As someone who forgets everything — the reminder emails have saved me three times now.", n: "Daniel K.", s: "Deep Tissue" },
  { q: "Clean, calm, zero waiting. You can tell the schedule actually works — nobody is ever stacked up at the desk.", n: "Grace N.", s: "Lumière Pedicure" },
];

export default function Landing() {
  const scope = useGsap(() => {
    // hero orchestration
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.fromTo(".hero-eyebrow", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7 }, 0.15)
      .fromTo(".hero-sub", { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8 }, 0.75)
      .fromTo(".hero-cta", { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08 }, 0.9)
      .fromTo(".hero-art", { autoAlpha: 0, scale: 0.94, y: 30 }, { autoAlpha: 1, scale: 1, y: 0, duration: 1.3, ease: "power4.out" }, 0.35)
      .fromTo(".hero-float", { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.15, ease: "back.out(1.4)" }, 1.05);

    // slow parallax on the aura orbs
    gsap.to(".orb-a", {
      yPercent: -18, ease: "none",
      scrollTrigger: { trigger: ".hero-art", start: "top bottom", end: "bottom top", scrub: 1.2 },
    });
    gsap.to(".orb-b", {
      yPercent: 22, ease: "none",
      scrollTrigger: { trigger: ".hero-art", start: "top bottom", end: "bottom top", scrub: 1.2 },
    });
  });

  return (
    <div ref={scope}>
      <Nav />
      <Toaster />
      <main className="relative z-10">
        <Hero />
        <MarqueeStrip />
        <Services />
        <Experience />
        <Team />
        <Testimonials />
        <CtaBand />
      </main>
      <Footer />
    </div>
  );
}

/* ---------------- hero ---------------- */

function Hero() {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      {/* ambient wash */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-gold/10 blur-3xl" />
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="hero-eyebrow eyebrow" style={{ visibility: "hidden" }}>
            Beauty & Wellness Studio · Est. 2019
          </p>
          <h1 className="mt-5 font-display text-[13vw] font-semibold leading-[0.98] tracking-tight sm:text-7xl lg:text-[84px]">
            <SplitWords text="An hour that is" delay={0.3} />
            <br />
            <SplitWords
              text="entirely yours."
              delay={0.65}
              wordClassName="italic text-gold"
            />
          </h1>
          <p className="hero-sub mt-6 max-w-md text-[15px] leading-relaxed text-sub" style={{ visibility: "hidden" }}>
            Hair, skin, massage and nails on Meridian Avenue. Live availability,
            instant confirmation, a reminder the day before — and a schedule
            engineered so you never wait.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/book" className="hero-cta btn-primary" style={{ visibility: "hidden" }}>
              Book an appointment
            </Link>
            <a href="#services" className="hero-cta btn-ghost" style={{ visibility: "hidden" }}>
              Explore services
            </a>
          </div>
          <div className="hero-cta mt-10 flex items-center gap-3 text-xs text-sub" style={{ visibility: "hidden" }}>
            <span className="flex -space-x-2">
              {[38, 152, 20, 268].map((h) => (
                <span
                  key={h}
                  className="h-7 w-7 rounded-full border-2 border-bg"
                  style={{ background: `radial-gradient(120% 120% at 25% 20%, hsl(${h} 45% 62%), hsl(${h} 38% 34%))` }}
                />
              ))}
            </span>
            <span>
              <strong className="text-ink">4 specialists</strong> · booked{" "}
              <strong className="text-ink">12,400+</strong> times
            </span>
          </div>
        </div>

        <HeroArt />
      </div>
    </section>
  );
}

function HeroArt() {
  return (
    <div className="hero-art relative mx-auto h-[480px] w-full max-w-[420px] sm:h-[540px]" style={{ visibility: "hidden" }}>
      {/* arch frame */}
      <div className="absolute inset-0 overflow-hidden rounded-arch border border-line bg-card shadow-lift">
        <div className="orb-a absolute -left-16 top-8 h-64 w-64 rounded-full bg-gold/25 blur-2xl" />
        <div className="orb-b absolute -right-20 bottom-4 h-72 w-72 rounded-full bg-sage/30 blur-2xl" />
        <div className="absolute right-10 top-24 h-24 w-24 rounded-full bg-terra/20 blur-xl" />
        {/* botanical line art */}
        <svg viewBox="0 0 200 260" className="absolute inset-x-0 bottom-0 mx-auto h-[75%] text-ink/60" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
          <path d="M100 250C100 190 96 130 100 60" />
          <path d="M100 200c-26-4-44-22-48-48 26 4 44 22 48 48ZM100 200c26-4 44-22 48-48-26 4-44 22-48 48Z" />
          <path d="M100 150c-22-4-36-18-40-40 22 4 36 18 40 40ZM100 150c22-4 36-18 40-40-22 4-36 18-40 40Z" />
          <path d="M100 104c-16-3-27-14-30-30 16 3 27 14 30 30ZM100 104c16-3 27-14 30-30-16 3-27 14-30 30Z" />
          <path d="M100 60c-3-14 2-25 12-32 3 14-2 25-12 32Z" />
        </svg>
        <div className="absolute inset-x-8 top-8 flex items-start justify-between font-display italic text-ink/50">
          <span className="text-sm">est.</span>
          <span className="text-sm">MMXIX</span>
        </div>
      </div>

      {/* floating: live next openings — real engine output */}
      <NextOpenings />

      {/* floating: rating */}
      <div className="hero-float absolute -right-3 top-10 rounded-2xl border border-line bg-card px-4 py-3 shadow-lift sm:-right-8" style={{ visibility: "hidden" }}>
        <div className="flex items-center gap-1 text-gold">
          {Array.from({ length: 5 }).map((_, i) => (
            <svg key={i} width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2.8 14.9 8.7l6.5.9-4.7 4.5 1.1 6.4L12 17.5l-5.8 3 1.1-6.4L2.6 9.6l6.5-.9L12 2.8Z" />
            </svg>
          ))}
        </div>
        <p className="mt-1 text-xs text-sub">4.9 · 1,180 reviews</p>
      </div>
    </div>
  );
}

/** genuinely computed from the availability engine — not hardcoded */
function NextOpenings() {
  const [slots, setSlots] = useState<{ label: string; items: Slot[] } | null>(null);

  useEffect(() => {
    const services = getServices();
    const allStaff = getStaff().filter((s) => s.active);
    const settings = getSettings();
    const bookings = getBookings();
    const timeOff = getTimeOff();
    const svc = services.find((s) => s.id === "svc-facial") ?? services[0];

    for (let i = 0; i < 7; i++) {
      const date = addDays(startOfDay(new Date()), i);
      const found = daySlotsForStaffChoice({
        date,
        serviceIds: [svc.id],
        services,
        bookings,
        timeOff,
        settings,
        staffChoice: "any",
        allStaff,
      });
      if (found.length) {
        setSlots({
          label: i === 0 ? "today" : i === 1 ? "tomorrow" : WD[date.getDay()],
          items: found.slice(0, 3),
        });
        return;
      }
    }
  }, []);

  return (
    <div className="hero-float absolute -left-3 bottom-12 w-56 rounded-2xl border border-line bg-card p-4 shadow-lift sm:-left-10" style={{ visibility: "hidden" }}>
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-sage" />
        </span>
        <p className="text-[11px] uppercase tracking-widest2 text-sub">
          Next openings {slots?.label ?? "…"}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {slots
          ? slots.items.map((s) => (
              <span key={s.start.toISOString()} className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-1 text-xs font-medium text-gold">
                {fmtTime(s.start)}
              </span>
            ))
          : [0, 1, 2].map((i) => (
              <span key={i} className="h-6 w-16 animate-pulse rounded-full bg-line/50" />
            ))}
      </div>
      <p className="mt-2.5 text-[11px] leading-snug text-sub">
        Computed live from working hours − existing bookings
      </p>
    </div>
  );
}

/* ---------------- marquee ---------------- */

function MarqueeStrip() {
  const words = ["Hair", "Skin", "Massage", "Nails", "Color", "Ritual"];
  const row = [...words, ...words, ...words];
  return (
    <div className="border-y border-line/70 bg-card/60 py-5">
      <div className="flex overflow-hidden">
        <div className="animate-marquee flex shrink-0 items-center gap-8 pr-8">
          {[...row, ...row].map((w, i) => (
            <span key={i} className="flex items-center gap-8 whitespace-nowrap">
              <span className="font-display text-2xl italic text-sub/80">{w}</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-gold" strokeWidth="1.5">
                <path d="M12 3c1 5 3.5 7.5 9 9-5.5 1.5-8 4-9 9-1-5-3.5-7.5-9-9 5.5-1.5 8-4 9-9Z" />
              </svg>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- services ---------------- */

function Services() {
  const [services, setServices] = useState<Service[]>([]);
  useEffect(() => setServices(getServices().filter((s) => s.active)), []);

  return (
    <section id="services" className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
      <Reveal>
        <SectionTitle
          eyebrow="The menu"
          title="Services worth clearing an afternoon for"
          sub="Every duration below is real — it drives the open slots you'll see when you book. No 'call to confirm', no surprises."
        />
      </Reveal>
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((s, i) => (
          <Reveal key={s.id} delay={(i % 4) * 0.08}>
            <Link
              href={`/book?service=${s.id}`}
              className="group flex h-full flex-col rounded-2xl border border-line/70 bg-card p-6 shadow-card transition duration-300 hover:-translate-y-1.5 hover:border-gold/60 hover:shadow-lift"
            >
              <div className="flex items-start justify-between">
                <ServiceMotif
                  motif={s.motif}
                  className="h-11 w-11 text-gold transition duration-500 group-hover:rotate-[10deg] group-hover:scale-110"
                />
                <span className="chip">{s.category}</span>
              </div>
              <h3 className="mt-5 font-display text-[22px] font-semibold leading-tight">
                {s.name}
              </h3>
              <p className="mt-1.5 text-[13px] italic text-sub">{s.tagline}</p>
              <div className="mt-auto flex items-end justify-between pt-6">
                <span className="text-xs uppercase tracking-wider text-sub">
                  {fmtDur(s.durationMin)}
                </span>
                <span className="font-display text-2xl font-semibold text-gold">
                  {money(s.price)}
                </span>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest2 text-ink/70 transition group-hover:text-gold">
                Book this
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------------- experience / stats ---------------- */

function Experience() {
  const steps = [
    {
      n: "01",
      t: "Choose your ritual",
      d: "Pick one service or stack several — durations add up automatically and the engine finds a window that fits all of it.",
    },
    {
      n: "02",
      t: "Pick a real time",
      d: "You only ever see genuinely open slots: working hours minus existing bookings, breaks and cleanup buffers. What you tap is yours.",
    },
    {
      n: "03",
      t: "Just show up",
      d: "Instant confirmation with your reference, a calendar invite, and a reminder the day before. The desk already knows you're coming.",
    },
  ];
  return (
    <section id="experience" className="border-y border-line/60 bg-card/50">
      <div className="mx-auto grid max-w-6xl gap-14 px-5 py-24 sm:py-32 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <SectionTitle
              eyebrow="How it works"
              title="Booking that respects your time"
              sub="Most salons make you call. Ours runs on a scheduling engine that cannot double-book — the same slot can't be sold twice, even if two people tap it at the same second."
            />
          </Reveal>
          <Reveal delay={0.15}>
            <Link href="/book" className="btn-primary mt-9">
              Try it — it takes a minute
            </Link>
          </Reveal>
        </div>
        <div className="space-y-4">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1}>
              <div className="group flex gap-6 rounded-2xl border border-line/70 bg-bg p-7 transition hover:border-gold/50">
                <span className="font-display text-4xl font-semibold italic text-gold/70 transition group-hover:text-gold">
                  {s.n}
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold">{s.t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-sub">{s.d}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="border-t border-line/60">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-10 px-5 py-14 text-center md:grid-cols-4">
          {[
            { to: 12400, suffix: "+", label: "appointments hosted" },
            { to: 4.9, decimals: 1, suffix: "★", label: "average rating" },
            { to: 38, suffix: "%", label: "fewer no-shows with reminders" },
            { to: 0, suffix: "", label: "double-bookings. ever." },
          ].map((s) => (
            <div key={s.label}>
              <CountUp
                to={s.to}
                suffix={s.suffix}
                decimals={s.decimals ?? 0}
                className="font-display text-5xl font-semibold text-ink"
              />
              <p className="mt-2 text-[11px] uppercase tracking-widest2 text-sub">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- team ---------------- */

function Team() {
  const [staff, setStaff] = useState<Staff[]>([]);
  useEffect(() => setStaff(getStaff().filter((s) => s.active)), []);

  return (
    <section id="team" className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
      <Reveal>
        <SectionTitle
          eyebrow="The specialists"
          title="Four people worth waiting for — except you won't have to"
          sub="Each specialist keeps their own hours, services and days off. The booking engine knows all of it."
        />
      </Reveal>
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {staff.map((p, i) => (
          <Reveal key={p.id} delay={(i % 4) * 0.08}>
            <div className="group flex h-full flex-col rounded-2xl border border-line/70 bg-card p-6 text-center shadow-card transition duration-300 hover:-translate-y-1.5 hover:shadow-lift">
              <Avatar name={p.name} hue={p.hue} size={84} className="mx-auto ring-4 ring-bg transition duration-500 group-hover:scale-105" />
              <h3 className="mt-5 font-display text-xl font-semibold">{p.name}</h3>
              <p className="text-[11px] uppercase tracking-widest2 text-gold">{p.role}</p>
              <p className="mt-3 text-[13px] italic text-sub">{p.specialty}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-1">
                {WD.map((d, wi) =>
                  p.hours[wi as keyof typeof p.hours] ? (
                    <span key={d} className="rounded-md bg-sage/10 px-1.5 py-0.5 text-[10px] font-medium text-sage">
                      {d}
                    </span>
                  ) : null
                )}
              </div>
              <Link
                href={`/book?staff=${p.id}`}
                className="btn-ghost mt-6 !px-4 !py-2 !text-[11px]"
              >
                Book with {p.name.split(" ")[0]}
              </Link>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------------- testimonials ---------------- */

function Testimonials() {
  const row = [...TESTIMONIALS, ...TESTIMONIALS];
  return (
    <section className="overflow-hidden border-y border-line/60 bg-card/50 py-20">
      <Reveal className="mx-auto max-w-6xl px-5">
        <SectionTitle eyebrow="Word of mouth" title="What regulars say" center />
      </Reveal>
      <div className="mt-12 flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
        <div className="animate-marquee flex shrink-0 gap-5 pr-5" style={{ animationDuration: "60s" }}>
          {[...row, ...row].map((t, i) => (
            <figure key={i} className="w-[320px] shrink-0 rounded-2xl border border-line/70 bg-bg p-6 shadow-card">
              <svg width="22" height="16" viewBox="0 0 24 18" className="text-gold/60" fill="currentColor">
                <path d="M0 18C0 8 4 2 10.5 0l1 2C7 4 5 7 4.8 10H10v8H0Zm13.5 0c0-10 4-16 10.5-18l1 2c-4.5 2-6.5 5-6.7 8h5.2v8H13.5Z" />
              </svg>
              <blockquote className="mt-4 text-[14px] leading-relaxed text-ink/90">
                {t.q}
              </blockquote>
              <figcaption className="mt-4 text-xs text-sub">
                <span className="font-medium text-ink">{t.n}</span> · {t.s}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- cta ---------------- */

function CtaBand() {
  return (
    <section className="relative overflow-hidden bg-inverse py-28 text-center text-inverse-ink">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/15 blur-3xl" />
      <div className="relative mx-auto max-w-2xl px-5">
        <Reveal>
          <p className="eyebrow">No calls. No waiting. No double-bookings.</p>
          <h2 className="mt-4 font-display text-5xl font-semibold italic leading-tight sm:text-6xl">
            Ready when
            <span className="text-champagne"> you are.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-inverse-ink/60">
            Pick a service, see this week's real openings, and hold your slot in
            under a minute.
          </p>
          <Link
            href="/book"
            className="mt-9 inline-flex items-center gap-2 rounded-full bg-champagne px-8 py-4 text-[13px] font-medium uppercase tracking-[0.18em] text-inverse transition hover:bg-gold hover:text-white"
          >
            Book your appointment
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
