"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Spinner, toast } from "./ui";
import { bookingSpan, daySlotsForStaffChoice, staffCanDo } from "@/lib/engine";
import {
  addTimeOff,
  createBooking,
  getBookings,
  getServices,
  getSettings,
  getStaff,
  getTimeOff,
  useDataVersion,
} from "@/lib/store";
import type { Slot } from "@/lib/types";
import { cn, dayKey, fmtTime, money, onDate, startOfDay } from "@/lib/utils";

export default function NewBooking({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"booking" | "block">("booking");
  return (
    <Modal open={open} onClose={onClose} title="Front desk" wide>
      <div className="mb-6 flex gap-2">
        {(
          [
            ["booking", "Walk-in / phone booking"],
            ["block", "Block time"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cn(
              "rounded-full border px-4 py-2 text-xs uppercase tracking-wider transition",
              tab === k ? "border-gold bg-gold/10 text-gold" : "border-line text-sub hover:border-gold/50"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "booking" ? <BookingForm onDone={onClose} /> : <BlockForm onDone={onClose} />}
    </Modal>
  );
}

function BookingForm({ onDone }: { onDone: () => void }) {
  const version = useDataVersion();
  const services = useMemo(() => getServices().filter((s) => s.active), [version]);
  const allStaff = useMemo(() => getStaff().filter((s) => s.active), [version]);

  const [svcId, setSvcId] = useState(services[0]?.id ?? "");
  const [staffId, setStaffId] = useState<string>("any");
  const [dateStr, setDateStr] = useState(() => dayKey(new Date()));
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const eligible = useMemo(
    () => allStaff.filter((s) => staffCanDo(s, [svcId])),
    [allStaff, svcId]
  );
  useEffect(() => {
    if (staffId !== "any" && !eligible.some((s) => s.id === staffId)) setStaffId("any");
    setSlot(null);
  }, [svcId, eligible, staffId]);
  useEffect(() => setSlot(null), [dateStr, staffId]);

  const slots = useMemo(() => {
    if (!svcId || !dateStr) return [];
    const date = startOfDay(new Date(`${dateStr}T12:00:00`));
    const chosen = staffId === "any" ? "any" : eligible.find((s) => s.id === staffId) ?? "any";
    return daySlotsForStaffChoice({
      date,
      serviceIds: [svcId],
      services,
      bookings: getBookings(),
      timeOff: getTimeOff(),
      settings: { ...getSettings(), leadTimeMin: 0 }, // front desk can book right now
      staffChoice: chosen,
      allStaff,
    });
  }, [svcId, dateStr, staffId, eligible, services, allStaff, version]);

  const svc = services.find((s) => s.id === svcId);

  async function save() {
    if (!slot || !svc || saving) return;
    if (name.trim().length < 2) {
      toast("Enter the customer's name", "error");
      return;
    }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 450));
    const span = bookingSpan([svc.id], services);
    const target = slot.staffIds[0];
    const res = createBooking({
      customerName: name,
      email: email.trim() || `walkin+${Date.now()}@lumiere.studio`,
      phone: phone.trim() || "—",
      staffId: target,
      serviceIds: [svc.id],
      start: slot.start,
      durationMin: span.durationMin,
      bufferMin: span.bufferMin,
      price: span.price,
    });
    setSaving(false);
    if (!res.ok) {
      toast("Conflict — that slot was just taken. Times refreshed.", "error");
      setSlot(null);
      return;
    }
    toast(`Booked ${name.split(" ")[0]} · ref ${res.booking.ref}`);
    onDone();
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Service</span>
          <select className="input" value={svcId} onChange={(e) => setSvcId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {money(s.price)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Specialist</span>
          <select className="input" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
            <option value="any">First available</option>
            {eligible.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Date</span>
          <input type="date" className="input" value={dateStr} min={dayKey(new Date())} onChange={(e) => setDateStr(e.target.value)} />
        </label>
      </div>

      <div>
        <span className="mb-2 block text-[11px] uppercase tracking-widest2 text-sub">
          Open times {svc ? `· ${svc.durationMin} min + ${svc.bufferMin} min buffer` : ""}
        </span>
        {slots.length === 0 ? (
          <p className="rounded-xl border border-line/70 bg-bg px-4 py-3 text-sm text-sub">
            No openings this day.
          </p>
        ) : (
          <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto slim-scroll">
            {slots.map((s) => (
              <button
                key={s.start.toISOString()}
                onClick={() => setSlot(s)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm transition",
                  slot?.start.getTime() === s.start.getTime()
                    ? "border-gold bg-gold text-white"
                    : "border-line hover:border-gold hover:text-gold"
                )}
              >
                {fmtTime(s.start)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <input className="input" placeholder="Customer name *" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>

      <button onClick={save} disabled={!slot || saving} className="btn-primary w-full">
        {saving ? (<><Spinner /> Booking…</>) : "Create booking"}
      </button>
    </div>
  );
}

function BlockForm({ onDone }: { onDone: () => void }) {
  const version = useDataVersion();
  const allStaff = useMemo(() => getStaff().filter((s) => s.active), [version]);
  const [staffId, setStaffId] = useState(allStaff[0]?.id ?? "");
  const [dateStr, setDateStr] = useState(() => dayKey(new Date()));
  const [from, setFrom] = useState("12:00");
  const [to, setTo] = useState("13:00");
  const [reason, setReason] = useState("Lunch");

  function save() {
    const day = startOfDay(new Date(`${dateStr}T12:00:00`));
    const start = onDate(day, from);
    const end = onDate(day, to);
    if (end <= start) {
      toast("End must be after start", "error");
      return;
    }
    addTimeOff({
      staffId,
      start: start.toISOString(),
      end: end.toISOString(),
      reason: reason || "Blocked",
    });
    toast("Time blocked — those slots are now hidden from customers");
    onDone();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-sub">
        Blocked time disappears from the public booking flow instantly.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Specialist</span>
          <select className="input" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
            {allStaff.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Date</span>
          <input type="date" className="input" value={dateStr} onChange={(e) => setDateStr(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">From</span>
          <input type="time" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">To</span>
          <input type="time" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Reason</span>
          <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lunch, training, personal…" />
        </label>
      </div>
      <button onClick={save} className="btn-primary w-full">Block this time</button>
    </div>
  );
}
