"use client";

import { useEffect, useMemo, useState } from "react";
import { Avatar, toast } from "@/components/ui";
import {
  addTimeOff,
  getServices,
  getStaff,
  getTimeOff,
  patchStaff,
  removeTimeOff,
  useDataVersion,
} from "@/lib/store";
import type { DayHours, Staff, Weekday } from "@/lib/types";
import { cn, dayKey, fmtDay, fmtTime, onDate, startOfDay } from "@/lib/utils";

const ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function StaffPage() {
  const version = useDataVersion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const staff = useMemo(() => (mounted ? getStaff() : []), [mounted, version]);
  const services = useMemo(() => (mounted ? getServices() : []), [mounted, version]);
  const timeOff = useMemo(() => (mounted ? getTimeOff() : []), [mounted, version]);

  if (!mounted) return null;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Staff</p>
          <h1 className="mt-1 font-display text-3xl font-semibold">Specialists & schedules</h1>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-sub">
          Working hours and time off are the availability engine's source of
          truth — edits apply to the public calendar immediately.
        </p>
      </div>

      <div className="mt-7 grid gap-4 lg:grid-cols-2">
        {staff.map((p) => (
          <StaffCard
            key={p.id}
            person={p}
            services={services.filter((s) => p.serviceIds.includes(s.id)).map((s) => s.name)}
            timeOff={timeOff.filter((t) => t.staffId === p.id && new Date(t.end) >= new Date())}
          />
        ))}
      </div>
    </div>
  );
}

function StaffCard({
  person,
  services,
  timeOff,
}: {
  person: Staff;
  services: string[];
  timeOff: ReturnType<typeof getTimeOff>;
}) {
  const [tab, setTab] = useState<"hours" | "timeoff">("hours");

  return (
    <div className={cn("card-surface p-6", !person.active && "opacity-55")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-4">
          <Avatar name={person.name} hue={person.hue} size={56} />
          <div>
            <h3 className="font-display text-xl font-semibold">{person.name}</h3>
            <p className="text-[11px] uppercase tracking-widest2 text-gold">{person.role}</p>
            <p className="mt-1 text-xs italic text-sub">{person.specialty}</p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-sub">
          <input
            type="checkbox"
            checked={person.active}
            onChange={(e) => {
              patchStaff(person.id, { active: e.target.checked });
              toast(e.target.checked ? `${person.name.split(" ")[0]} is back on the roster` : `${person.name.split(" ")[0]} hidden from booking`, "info");
            }}
            className="h-4 w-4 accent-[rgb(var(--gold))]"
          />
          Active
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {services.map((s) => (
          <span key={s} className="chip">{s}</span>
        ))}
      </div>

      <div className="mt-5 flex gap-2">
        {(
          [
            ["hours", "Working hours"],
            ["timeoff", `Time off${timeOff.length ? ` · ${timeOff.length}` : ""}`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[11px] uppercase tracking-wider transition",
              tab === k ? "border-gold bg-gold/10 text-gold" : "border-line text-sub hover:border-gold/50"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "hours" ? (
        <HoursEditor person={person} />
      ) : (
        <TimeOffEditor person={person} timeOff={timeOff} />
      )}
    </div>
  );
}

function HoursEditor({ person }: { person: Staff }) {
  const set = (wd: Weekday, value: DayHours | null) => {
    patchStaff(person.id, { hours: { ...person.hours, [wd]: value } });
  };

  return (
    <div className="mt-4 space-y-1.5">
      {ORDER.map((wd) => {
        const h = person.hours[wd];
        return (
          <div key={wd} className="flex items-center gap-3 rounded-xl bg-bg px-3.5 py-2">
            <label className="flex w-28 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!h}
                onChange={(e) =>
                  set(wd, e.target.checked ? { start: "09:00", end: "17:00" } : null)
                }
                className="h-4 w-4 accent-[rgb(var(--gold))]"
              />
              <span className={cn(!h && "text-sub/60")}>{WD[wd].slice(0, 3)}</span>
            </label>
            {h ? (
              <div className="flex flex-1 items-center gap-2 text-sm">
                <input
                  type="time"
                  value={h.start}
                  onChange={(e) => set(wd, { ...h, start: e.target.value })}
                  className="input !w-auto !px-2.5 !py-1.5 !text-xs"
                />
                <span className="text-sub">–</span>
                <input
                  type="time"
                  value={h.end}
                  onChange={(e) => set(wd, { ...h, end: e.target.value })}
                  className="input !w-auto !px-2.5 !py-1.5 !text-xs"
                />
              </div>
            ) : (
              <span className="flex-1 text-xs italic text-sub/60">Day off</span>
            )}
          </div>
        );
      })}
      <p className="pt-1 text-[11px] text-sub/70">
        Changes save instantly and reshape the public booking slots.
      </p>
    </div>
  );
}

function TimeOffEditor({
  person,
  timeOff,
}: {
  person: Staff;
  timeOff: ReturnType<typeof getTimeOff>;
}) {
  const [dateStr, setDateStr] = useState(() => dayKey(new Date()));
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("17:00");
  const [reason, setReason] = useState("");

  function add() {
    const day = startOfDay(new Date(`${dateStr}T12:00:00`));
    const start = onDate(day, from);
    const end = onDate(day, to);
    if (end <= start) {
      toast("End must be after start", "error");
      return;
    }
    addTimeOff({
      staffId: person.id,
      start: start.toISOString(),
      end: end.toISOString(),
      reason: reason.trim() || "Time off",
    });
    toast(`Time off added for ${person.name.split(" ")[0]} — slots hidden`);
    setReason("");
  }

  return (
    <div className="mt-4 space-y-3">
      {timeOff.length === 0 ? (
        <p className="rounded-xl bg-bg px-4 py-3 text-sm text-sub">No upcoming time off.</p>
      ) : (
        <ul className="space-y-1.5">
          {timeOff.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 rounded-xl bg-bg px-3.5 py-2.5 text-sm">
              <span>
                <span className="font-medium">{fmtDay(new Date(t.start))}</span>
                <span className="text-sub"> · {fmtTime(new Date(t.start))}–{fmtTime(new Date(t.end))}</span>
                <span className="ml-2 text-xs italic text-sub">{t.reason}</span>
              </span>
              <button
                onClick={() => {
                  removeTimeOff(t.id);
                  toast("Time off removed — slots reopened", "info");
                }}
                className="text-xs text-sub underline-offset-2 transition hover:text-terra hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-2 rounded-xl border border-line/70 p-3 sm:grid-cols-4">
        <input type="date" className="input !px-2.5 !py-1.5 !text-xs" value={dateStr} onChange={(e) => setDateStr(e.target.value)} />
        <input type="time" className="input !px-2.5 !py-1.5 !text-xs" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="time" className="input !px-2.5 !py-1.5 !text-xs" value={to} onChange={(e) => setTo(e.target.value)} />
        <input className="input !px-2.5 !py-1.5 !text-xs" placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
        <button onClick={add} className="btn-primary col-span-2 !py-2 !text-[10px] sm:col-span-4">
          Add time off
        </button>
      </div>
    </div>
  );
}
