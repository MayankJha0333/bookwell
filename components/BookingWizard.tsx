"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { gsap } from "./gsap";
import { Nav } from "./SiteChrome";
import {
  Avatar,
  ServiceMotif,
  Skeleton,
  Spinner,
  Toaster,
  toast,
} from "./ui";
import {
  bookingSpan,
  daySlotsForStaffChoice,
  pickStaffForSlot,
  staffCanDo,
} from "@/lib/engine";
import { DEFAULT_SETTINGS } from "@/lib/data";
import {
  createBooking,
  getBookings,
  getServices,
  getSettings,
  getStaff,
  getTimeOff,
  useDataVersion,
} from "@/lib/store";
import type { Slot } from "@/lib/types";
import {
  addDays,
  cn,
  fmtDay,
  fmtDur,
  fmtTime,
  money,
  startOfDay,
} from "@/lib/utils";

const STEPS = ["Service", "Specialist", "Time", "Details", "Review"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function BookingWizard() {
  const params = useSearchParams();
  const router = useRouter();
  const version = useDataVersion();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  /* live domain data — recomputes when anything changes (even in another tab) */
  const services = useMemo(
    () => (mounted ? getServices().filter((s) => s.active) : []),
    [mounted, version]
  );
  const staff = useMemo(
    () => (mounted ? getStaff().filter((s) => s.active) : []),
    [mounted, version]
  );
  const settings = useMemo(
    () => (mounted ? getSettings() : DEFAULT_SETTINGS),
    [mounted, version]
  );
  const bookings = useMemo(() => (mounted ? getBookings() : []), [mounted, version]);
  const timeOff = useMemo(() => (mounted ? getTimeOff() : []), [mounted, version]);

  /* wizard state */
  const [step, setStep] = useState(0);
  const [svcIds, setSvcIds] = useState<string[]>([]);
  const [staffChoice, setStaffChoice] = useState<"any" | string>("any");
  const [date, setDate] = useState<Date>(() => startOfDay(new Date()));
  const [slot, setSlot] = useState<Slot | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState(false);

  /* preselect via ?service= & ?staff= */
  useEffect(() => {
    if (!mounted) return;
    const s = params.get("service");
    if (s && getServices().some((x) => x.id === s && x.active)) setSvcIds([s]);
    const st = params.get("staff");
    if (st && getStaff().some((x) => x.id === st && x.active)) setStaffChoice(st);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  const span = useMemo(() => bookingSpan(svcIds, services), [svcIds, services]);
  const eligible = useMemo(
    () => staff.filter((s) => svcIds.length && staffCanDo(s, svcIds)),
    [staff, svcIds]
  );

  /* keep choices coherent */
  useEffect(() => {
    if (staffChoice !== "any" && !eligible.some((s) => s.id === staffChoice)) {
      setStaffChoice("any");
    }
    setSlot(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svcIds]);

  useEffect(() => setSlot(null), [staffChoice, date]);

  const days = useMemo(
    () =>
      mounted
        ? Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i))
        : [],
    [mounted]
  );

  const chosenStaff = useMemo(
    () => (staffChoice === "any" ? "any" : staff.find((s) => s.id === staffChoice) ?? "any"),
    [staffChoice, staff]
  ) as "any" | (typeof staff)[number];

  const slotsByDay = useMemo(() => {
    if (!mounted || !svcIds.length) return new Map<string, Slot[]>();
    const map = new Map<string, Slot[]>();
    for (const d of days) {
      map.set(
        d.toDateString(),
        daySlotsForStaffChoice({
          date: d,
          serviceIds: svcIds,
          services,
          bookings,
          timeOff,
          settings,
          staffChoice: chosenStaff,
          allStaff: staff,
        })
      );
    }
    return map;
  }, [mounted, days, svcIds, services, bookings, timeOff, settings, chosenStaff, staff]);

  const slots = slotsByDay.get(date.toDateString()) ?? [];

  /* if the picked slot vanished (someone else booked it), drop it */
  useEffect(() => {
    if (!slot) return;
    const still = slots.some((s) => s.start.getTime() === slot.start.getTime());
    if (!still) {
      setSlot(null);
      toast("That time is no longer available — times refreshed.", "info");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots]);

  /* step transition animation */
  const stepBox = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (stepBox.current) {
      gsap.fromTo(
        stepBox.current,
        { autoAlpha: 0, x: 26 },
        { autoAlpha: 1, x: 0, duration: 0.55, ease: "power3.out" }
      );
    }
    if (barRef.current) {
      gsap.to(barRef.current, {
        width: `${(step / (STEPS.length - 1)) * 100}%`,
        duration: 0.6,
        ease: "power3.inOut",
      });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const canNext =
    step === 0
      ? svcIds.length > 0
      : step === 1
        ? true
        : step === 2
          ? !!slot
          : true;

  function validateDetails() {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Please enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email";
    if (form.phone.replace(/\D/g, "").length < 7) e.phone = "Enter a valid phone number";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (step === 3 && !validateDetails()) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function confirm() {
    if (!slot || submitting) return;
    setSubmitting(true);
    setConflict(false);
    await new Promise((r) => setTimeout(r, 850)); // simulated network

    /* try the least-loaded free provider first; the store re-validates
       against the freshest data — the demo's "exclusion constraint" */
    const fresh = getBookings();
    const first = pickStaffForSlot(slot, fresh);
    const order = [first, ...slot.staffIds.filter((id) => id !== first)];

    for (const staffId of order) {
      const res = createBooking({
        customerName: form.name,
        email: form.email,
        phone: form.phone,
        notes: form.notes,
        staffId,
        serviceIds: svcIds,
        start: slot.start,
        durationMin: span.durationMin,
        bufferMin: span.bufferMin,
        price: span.price,
      });
      if (res.ok) {
        router.push(`/book/confirmation/${res.booking.ref}`);
        return;
      }
    }

    /* every provider got taken between selection and confirm */
    setSubmitting(false);
    setConflict(true);
    setSlot(null);
    setStep(2);
    toast("That time was just booked by someone else — times refreshed.", "error");
  }

  return (
    <div className="min-h-screen">
      <Nav />
      <Toaster />
      <main className="mx-auto max-w-6xl px-5 pb-28 pt-28">
        {/* header + progress */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Reserve your time</p>
          <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">
            Book an appointment
          </h1>
        </div>

        <div className="mx-auto mt-10 max-w-2xl">
          <div className="relative h-px bg-line">
            <div ref={barRef} className="absolute -top-px h-[3px] rounded-full bg-gold" style={{ width: 0 }} />
          </div>
          <div className="mt-3 flex justify-between">
            {STEPS.map((s, i) => (
              <button
                key={s}
                onClick={() => i < step && setStep(i)}
                className={cn(
                  "text-[10px] font-medium uppercase tracking-widest2 transition sm:text-[11px]",
                  i === step ? "text-gold" : i < step ? "text-ink hover:text-gold" : "text-sub/50"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {!mounted ? (
          <div className="mx-auto mt-12 grid max-w-2xl gap-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : (
          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_330px]">
            <div ref={stepBox}>
              {step === 0 && (
                <ServiceStep services={services} svcIds={svcIds} setSvcIds={setSvcIds} />
              )}
              {step === 1 && (
                <StaffStep
                  eligible={eligible}
                  staffChoice={staffChoice}
                  setStaffChoice={setStaffChoice}
                />
              )}
              {step === 2 && (
                <TimeStep
                  days={days}
                  date={date}
                  setDate={setDate}
                  slots={slots}
                  slotsByDay={slotsByDay}
                  slot={slot}
                  setSlot={setSlot}
                  conflict={conflict}
                  staff={staff}
                />
              )}
              {step === 3 && <DetailsStep form={form} setForm={setForm} errors={errors} />}
              {step === 4 && (
                <ReviewStep
                  services={services}
                  svcIds={svcIds}
                  staff={staff}
                  staffChoice={staffChoice}
                  slot={slot}
                  span={span}
                  form={form}
                  settings={settings}
                />
              )}

              {/* nav buttons */}
              <div className="mt-10 flex items-center justify-between">
                <button
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className={cn("btn-ghost", step === 0 && "invisible")}
                >
                  Back
                </button>
                {step < STEPS.length - 1 ? (
                  <button onClick={next} disabled={!canNext} className="btn-primary">
                    Continue
                  </button>
                ) : (
                  <button onClick={confirm} disabled={submitting || !slot} className="btn-primary min-w-[220px]">
                    {submitting ? (
                      <>
                        <Spinner /> Holding your slot…
                      </>
                    ) : (
                      "Confirm booking"
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* sticky summary */}
            <aside className="hidden lg:block">
              <Summary
                services={services}
                svcIds={svcIds}
                staff={staff}
                staffChoice={staffChoice}
                slot={slot}
                span={span}
                settings={settings}
              />
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

/* ================= steps ================= */

function ServiceStep({
  services,
  svcIds,
  setSvcIds,
}: {
  services: ReturnType<typeof getServices>;
  svcIds: string[];
  setSvcIds: (v: string[]) => void;
}) {
  const toggle = (id: string) =>
    setSvcIds(svcIds.includes(id) ? svcIds.filter((x) => x !== id) : [...svcIds, id]);

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">Choose your services</h2>
      <p className="mt-1 text-sm text-sub">
        Pick one or stack several — they'll be scheduled back-to-back.
      </p>
      <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
        {services.map((s) => {
          const on = svcIds.includes(s.id);
          return (
            <button
              key={s.id}
              onClick={() => toggle(s.id)}
              className={cn(
                "group relative flex flex-col rounded-2xl border bg-card p-5 text-left transition duration-300",
                on
                  ? "border-gold shadow-lift ring-1 ring-gold/40"
                  : "border-line/70 shadow-card hover:-translate-y-0.5 hover:border-gold/50"
              )}
            >
              <div className="flex items-start justify-between">
                <ServiceMotif motif={s.motif} className={cn("h-9 w-9 transition", on ? "text-gold" : "text-sub group-hover:text-gold")} />
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border text-[10px] transition",
                    on ? "border-gold bg-gold text-white" : "border-line text-transparent"
                  )}
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M4 12.5 10 18 20 6" />
                  </svg>
                </span>
              </div>
              <span className="mt-4 font-display text-lg font-semibold leading-tight">{s.name}</span>
              <span className="mt-2 flex items-center justify-between text-xs text-sub">
                <span>{fmtDur(s.durationMin)}</span>
                <span className="font-display text-lg font-semibold text-gold">{money(s.price)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StaffStep({
  eligible,
  staffChoice,
  setStaffChoice,
}: {
  eligible: ReturnType<typeof getStaff>;
  staffChoice: string;
  setStaffChoice: (v: "any" | string) => void;
}) {
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">Choose your specialist</h2>
      <p className="mt-1 text-sm text-sub">
        Only specialists trained in your selected services are shown.
      </p>
      <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
        <button
          onClick={() => setStaffChoice("any")}
          className={cn(
            "flex items-center gap-4 rounded-2xl border bg-card p-5 text-left transition duration-300",
            staffChoice === "any"
              ? "border-gold shadow-lift ring-1 ring-gold/40"
              : "border-line/70 shadow-card hover:border-gold/50"
          )}
        >
          <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full border border-dashed border-gold/60 text-gold">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 3c1 5 3.5 7.5 9 9-5.5 1.5-8 4-9 9-1-5-3.5-7.5-9-9 5.5-1.5 8-4 9-9Z" />
            </svg>
          </span>
          <span>
            <span className="block font-display text-lg font-semibold">First available</span>
            <span className="mt-0.5 block text-xs text-sub">
              Most open times — we'll match you with a free specialist
            </span>
          </span>
        </button>

        {eligible.map((p) => (
          <button
            key={p.id}
            onClick={() => setStaffChoice(p.id)}
            className={cn(
              "flex items-center gap-4 rounded-2xl border bg-card p-5 text-left transition duration-300",
              staffChoice === p.id
                ? "border-gold shadow-lift ring-1 ring-gold/40"
                : "border-line/70 shadow-card hover:border-gold/50"
            )}
          >
            <Avatar name={p.name} hue={p.hue} size={52} />
            <span className="min-w-0">
              <span className="block truncate font-display text-lg font-semibold">{p.name}</span>
              <span className="block text-[11px] uppercase tracking-wider text-gold">{p.role}</span>
              <span className="mt-1 flex flex-wrap gap-1">
                {WD.map((d, wi) =>
                  p.hours[wi as keyof typeof p.hours] ? (
                    <span key={d} className="rounded bg-sage/10 px-1 py-px text-[9px] font-medium text-sage">
                      {d}
                    </span>
                  ) : null
                )}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function TimeStep({
  days,
  date,
  setDate,
  slots,
  slotsByDay,
  slot,
  setSlot,
  conflict,
  staff,
}: {
  days: Date[];
  date: Date;
  setDate: (d: Date) => void;
  slots: Slot[];
  slotsByDay: Map<string, Slot[]>;
  slot: Slot | null;
  setSlot: (s: Slot | null) => void;
  conflict: boolean;
  staff: ReturnType<typeof getStaff>;
}) {
  const groups: Array<[string, Slot[]]> = [
    ["Morning", slots.filter((s) => s.start.getHours() < 12)],
    ["Afternoon", slots.filter((s) => s.start.getHours() >= 12 && s.start.getHours() < 17)],
    ["Evening", slots.filter((s) => s.start.getHours() >= 17)],
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold">Pick a date & time</h2>
          <p className="mt-1 text-sm text-sub">
            Every time shown is a genuine opening — hours minus bookings, breaks and buffers.
          </p>
        </div>
        <span className="chip">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute h-full w-full animate-ping rounded-full bg-sage opacity-60" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-sage" />
          </span>
          updates live
        </span>
      </div>

      {conflict && (
        <div className="mt-5 rounded-2xl border border-terra/50 bg-terra/10 p-4 text-sm text-terra">
          <strong>That slot was taken a moment before you confirmed.</strong>{" "}
          The engine rejected the double-booking and refreshed the calendar — these
          times are current.
        </div>
      )}

      {/* date strip */}
      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        {days.map((d) => {
          const has = (slotsByDay.get(d.toDateString()) ?? []).length > 0;
          const on = d.toDateString() === date.toDateString();
          return (
            <button
              key={d.toISOString()}
              onClick={() => setDate(d)}
              disabled={!has}
              className={cn(
                "flex w-[64px] shrink-0 flex-col items-center rounded-2xl border py-3 transition",
                on
                  ? "border-gold bg-gold text-white shadow-lift"
                  : has
                    ? "border-line/70 bg-card hover:border-gold/60"
                    : "cursor-not-allowed border-line/40 bg-card/40 opacity-40"
              )}
            >
              <span className={cn("text-[10px] uppercase tracking-wider", on ? "text-white/80" : "text-sub")}>
                {WD[d.getDay()]}
              </span>
              <span className="mt-0.5 font-display text-xl font-semibold">{d.getDate()}</span>
              <span className={cn("mt-1 h-1 w-1 rounded-full", has ? (on ? "bg-white" : "bg-sage") : "bg-transparent")} />
            </button>
          );
        })}
      </div>

      {/* slots */}
      <div className="mt-7 space-y-6">
        {slots.length === 0 ? (
          <div className="card-surface px-6 py-12 text-center">
            <p className="font-display text-xl">Fully booked on {fmtDay(date)}</p>
            <p className="mt-1 text-sm text-sub">Try another day — dimmed dates have no openings at all.</p>
          </div>
        ) : (
          groups.map(([label, xs]) =>
            xs.length ? (
              <div key={label}>
                <p className="text-[11px] uppercase tracking-widest2 text-sub">{label}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {xs.map((s) => {
                    const on = slot?.start.getTime() === s.start.getTime();
                    return (
                      <button
                        key={s.start.toISOString()}
                        onClick={() => setSlot(s)}
                        className={cn(
                          "rounded-full border px-4 py-2 text-sm transition",
                          on
                            ? "border-gold bg-gold text-white shadow-lift"
                            : "border-line/80 bg-card hover:border-gold hover:text-gold"
                        )}
                      >
                        {fmtTime(s.start)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null
          )
        )}
      </div>

      {slot && slot.staffIds.length > 1 && (
        <p className="mt-5 text-xs text-sub">
          {slot.staffIds.length} specialists are free at {fmtTime(slot.start)} — we'll
          assign the least-booked one:{" "}
          <span className="text-ink">
            {slot.staffIds.map((id) => staff.find((s) => s.id === id)?.name.split(" ")[0]).join(", ")}
          </span>
        </p>
      )}
    </div>
  );
}

function DetailsStep({
  form,
  setForm,
  errors,
}: {
  form: { name: string; email: string; phone: string; notes: string };
  setForm: (f: typeof form) => void;
  errors: Record<string, string>;
}) {
  const field = (
    key: keyof typeof form,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {}
  ) => (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest2 text-sub">
        {label}
      </span>
      <input
        className={cn("input", errors[key] && "border-terra focus:border-terra focus:ring-terra/25")}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        {...props}
      />
      {errors[key] ? <span className="mt-1 block text-xs text-terra">{errors[key]}</span> : null}
    </label>
  );

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">Your details</h2>
      <p className="mt-1 text-sm text-sub">
        Your confirmation and reminder will be sent here.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {field("name", "Full name", { placeholder: "Jane Appleseed", autoComplete: "name" })}
        {field("phone", "Phone", { placeholder: "+1 (555) 000-0000", autoComplete: "tel" })}
        <div className="sm:col-span-2">
          {field("email", "Email", { placeholder: "jane@example.com", type: "email", autoComplete: "email" })}
        </div>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest2 text-sub">
            Notes <span className="normal-case text-sub/60">(optional)</span>
          </span>
          <textarea
            className="input min-h-[96px] resize-y"
            placeholder="Allergies, preferences, anything we should know…"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </label>
      </div>
    </div>
  );
}

function ReviewStep(props: {
  services: ReturnType<typeof getServices>;
  svcIds: string[];
  staff: ReturnType<typeof getStaff>;
  staffChoice: string;
  slot: Slot | null;
  span: ReturnType<typeof bookingSpan>;
  form: { name: string; email: string; phone: string; notes: string };
  settings: ReturnType<typeof getSettings>;
}) {
  const { services, svcIds, staff, staffChoice, slot, span, form, settings } = props;
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">One last look</h2>
      <p className="mt-1 text-sm text-sub">
        Confirming holds the slot instantly — the calendar updates everywhere.
      </p>
      <div className="mt-6 space-y-4">
        <div className="lg:hidden">
          <Summary
            services={services}
            svcIds={svcIds}
            staff={staff}
            staffChoice={staffChoice}
            slot={slot}
            span={span}
            settings={settings}
          />
        </div>
        <div className="card-surface p-6">
          <p className="text-[11px] uppercase tracking-widest2 text-sub">Guest</p>
          <p className="mt-2 font-display text-lg font-semibold">{form.name}</p>
          <p className="text-sm text-sub">{form.email} · {form.phone}</p>
          {form.notes ? (
            <p className="mt-3 rounded-xl bg-bg px-4 py-3 text-sm italic text-sub">"{form.notes}"</p>
          ) : null}
        </div>
        <div className="rounded-2xl border border-gold/40 bg-gold/[0.07] p-5 text-sm leading-relaxed text-sub">
          <span className="font-medium text-gold">No payment needed today.</span>{" "}
          Pay at the studio. Free cancellation up to {settings.cancellationHours}h
          before — reply to your confirmation email or use your booking reference.
        </div>
      </div>
    </div>
  );
}

/* ================= summary sidebar ================= */

function Summary({
  services,
  svcIds,
  staff,
  staffChoice,
  slot,
  span,
  settings,
}: {
  services: ReturnType<typeof getServices>;
  svcIds: string[];
  staff: ReturnType<typeof getStaff>;
  staffChoice: string;
  slot: Slot | null;
  span: ReturnType<typeof bookingSpan>;
  settings: ReturnType<typeof getSettings>;
}) {
  const chosen = svcIds
    .map((id) => services.find((s) => s.id === id))
    .filter(Boolean) as ReturnType<typeof getServices>;
  const person = staff.find((s) => s.id === staffChoice);

  return (
    <div className="card-surface sticky top-24 p-6">
      <p className="eyebrow">Your booking</p>
      {chosen.length === 0 ? (
        <p className="mt-4 text-sm text-sub">Select a service to begin.</p>
      ) : (
        <>
          <ul className="mt-4 space-y-3">
            {chosen.map((s) => (
              <li key={s.id} className="flex items-baseline justify-between gap-3 text-sm">
                <span>
                  {s.name}
                  <span className="block text-xs text-sub">{fmtDur(s.durationMin)}</span>
                </span>
                <span className="font-medium">{money(s.price)}</span>
              </li>
            ))}
          </ul>
          <div className="my-4 h-px bg-line/70" />
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center gap-2.5">
              {person ? (
                <>
                  <Avatar name={person.name} hue={person.hue} size={26} />
                  <span>{person.name}</span>
                </>
              ) : (
                <>
                  <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-dashed border-gold/60 text-gold">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 3c1 5 3.5 7.5 9 9-5.5 1.5-8 4-9 9-1-5-3.5-7.5-9-9 5.5-1.5 8-4 9-9Z" />
                    </svg>
                  </span>
                  <span className="text-sub">First available specialist</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2.5 text-sub">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="rounded-full border border-line p-1">
                <rect x="4" y="6" width="16" height="14" rx="2" />
                <path d="M4 10h16M9 4v3M15 4v3" strokeLinecap="round" />
              </svg>
              {slot ? (
                <span className="text-ink">
                  {fmtDay(slot.start)} · {fmtTime(slot.start)}
                </span>
              ) : (
                <span>Time not selected yet</span>
              )}
            </div>
          </div>
          <div className="my-4 h-px bg-line/70" />
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-sub">
              Total · {fmtDur(span.durationMin)}
            </span>
            <span className="font-display text-2xl font-semibold text-gold">
              {money(span.price)}
            </span>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-sub/80">
            Includes a {span.bufferMin}-min turnaround buffer after your visit.
            Book up to {settings.maxAdvanceDays} days ahead.
          </p>
        </>
      )}
      <Link href="/" className="mt-5 block text-center text-xs text-sub underline-offset-4 hover:text-gold hover:underline">
        ← Back to the studio
      </Link>
    </div>
  );
}
