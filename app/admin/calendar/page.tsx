"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import BookingDrawer from "@/components/BookingDrawer";
import { gsap } from "@/components/gsap";
import { Avatar, toast } from "@/components/ui";
import {
  getBookings,
  getServices,
  getStaff,
  getTimeOff,
  rescheduleBooking,
  useDataVersion,
} from "@/lib/store";
import type { Booking, Staff, TimeOff } from "@/lib/types";
import {
  addDays,
  addMin,
  cn,
  fmtTime,
  sameDay,
  startOfDay,
  weekOf,
} from "@/lib/utils";

/* ---------------- constants ---------------- */

const START_H = 8;
const END_H = 21;
const PX_PER_MIN = 1.05;
const TOTAL_H = (END_H - START_H) * 60 * PX_PER_MIN;
const SNAP_MIN = 15;

type View = "day" | "week" | "month";

/* ---------------- lane layout (side-by-side overlaps) ---------------- */

interface Positioned {
  b: Booking;
  top: number;
  height: number;
  col: number;
  cols: number;
}

function layoutLanes(events: Booking[]): Positioned[] {
  const evs = events
    .map((b) => {
      const s = +new Date(b.start);
      return { b, s, e: Math.max(+new Date(b.end), s + 20 * 60000) };
    })
    .sort((a, z) => a.s - z.s || a.e - z.e);

  const out: Positioned[] = [];
  let cluster: typeof evs = [];
  let maxEnd = -1;

  const flush = () => {
    if (!cluster.length) return;
    const lanes: number[] = [];
    const placed = cluster.map((ev) => {
      let li = lanes.findIndex((end) => end <= ev.s);
      if (li === -1) {
        li = lanes.length;
        lanes.push(ev.e);
      } else {
        lanes[li] = ev.e;
      }
      return { ev, li };
    });
    for (const { ev, li } of placed) {
      const startMin = new Date(ev.s).getHours() * 60 + new Date(ev.s).getMinutes();
      out.push({
        b: ev.b,
        top: Math.max((startMin - START_H * 60) * PX_PER_MIN, 0),
        height: Math.max(((ev.e - ev.s) / 60000) * PX_PER_MIN - 2, 24),
        col: li,
        cols: lanes.length,
      });
    }
    cluster = [];
    maxEnd = -1;
  };

  for (const ev of evs) {
    if (cluster.length && ev.s >= maxEnd) flush();
    cluster.push(ev);
    maxEnd = Math.max(maxEnd, ev.e);
  }
  flush();
  return out;
}

const yToDate = (day: Date, topPx: number) =>
  addMin(startOfDay(day), START_H * 60 + Math.round(topPx / PX_PER_MIN));

/* ==================================================================== */

export default function CalendarPage() {
  const version = useDataVersion();
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<View>("week");
  const [anchor, setAnchor] = useState<Date>(() => startOfDay(new Date()));
  const [staffFilter, setStaffFilter] = useState<string>("all");
  const [open, setOpen] = useState<Booking | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const bookings = useMemo(() => (mounted ? getBookings() : []), [mounted, version]);
  const services = useMemo(() => (mounted ? getServices() : []), [mounted, version]);
  const staff = useMemo(() => (mounted ? getStaff().filter((s) => s.active) : []), [mounted, version]);
  const timeOff = useMemo(() => (mounted ? getTimeOff() : []), [mounted, version]);

  const now = new Date(nowTick);
  const week = useMemo(() => weekOf(anchor), [anchor]);

  const nav = (dir: -1 | 1) => {
    if (view === "day") setAnchor(addDays(anchor, dir));
    else if (view === "week") setAnchor(addDays(anchor, dir * 7));
    else {
      const d = new Date(anchor);
      d.setDate(1);
      d.setMonth(d.getMonth() + dir);
      setAnchor(startOfDay(d));
    }
  };

  const visible = useCallback(
    (b: Booking) =>
      b.status !== "cancelled" && (staffFilter === "all" || b.staffId === staffFilter),
    [staffFilter]
  );

  const rangeCount = useMemo(() => {
    if (view === "day")
      return bookings.filter((b) => visible(b) && sameDay(new Date(b.start), anchor)).length;
    if (view === "week")
      return bookings.filter((b) => visible(b) && week.some((d) => sameDay(d, new Date(b.start)))).length;
    return bookings.filter((b) => {
      const s = new Date(b.start);
      return visible(b) && s.getMonth() === anchor.getMonth() && s.getFullYear() === anchor.getFullYear();
    }).length;
  }, [bookings, visible, view, anchor, week]);

  const label =
    view === "day"
      ? anchor.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
      : view === "week"
        ? `${week[0].toLocaleDateString("en-US", { month: "long" })}${
            week[0].getMonth() !== week[6].getMonth()
              ? " – " + week[6].toLocaleDateString("en-US", { month: "long" })
              : ""
          } ${week[6].getFullYear()}`
        : anchor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  if (!mounted) return null;

  return (
    <div className="mx-auto max-w-7xl">
      <BookingDrawer booking={open} onClose={() => setOpen(null)} />

      {/* ---------- header ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Calendar</p>
          <h1 className="mt-1 font-display text-3xl font-semibold">{label}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">{rangeCount} bookings</span>
          <div className="flex rounded-full border border-line p-0.5">
            {(["day", "week", "month"] as View[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs capitalize transition",
                  view === v ? "bg-ink text-bg shadow-card" : "text-sub hover:text-ink"
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => nav(-1)} aria-label="Previous" className="flex h-9 w-9 items-center justify-center rounded-full border border-line transition hover:border-gold hover:text-gold">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <button onClick={() => setAnchor(startOfDay(new Date()))} className="btn-ghost !px-4 !py-2 !text-[11px]">
              Today
            </button>
            <button onClick={() => nav(1)} aria-label="Next" className="flex h-9 w-9 items-center justify-center rounded-full border border-line transition hover:border-gold hover:text-gold">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
        </div>
      </div>

      {/* ---------- staff filter ---------- */}
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto">
        <button
          onClick={() => setStaffFilter("all")}
          className={cn(
            "shrink-0 rounded-full border px-4 py-1.5 text-xs transition",
            staffFilter === "all" ? "border-ink bg-ink text-bg" : "border-line text-sub hover:border-gold"
          )}
        >
          Everyone
        </button>
        {staff.map((p) => (
          <button
            key={p.id}
            onClick={() => setStaffFilter(staffFilter === p.id ? "all" : p.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-xs transition",
              staffFilter === p.id ? "border-ink bg-ink text-bg" : "border-line text-sub hover:border-gold"
            )}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: `hsl(${p.hue} 45% 55%)` }} />
            {p.name.split(" ")[0]}
          </button>
        ))}
      </div>

      {/* ---------- body ---------- */}
      <div className="mt-5">
        {view === "month" ? (
          <MonthGrid
            anchor={anchor}
            now={now}
            bookings={bookings.filter(visible)}
            staff={staff}
            onPick={(d) => {
              setAnchor(d);
              setView("day");
            }}
          />
        ) : (
          <TimeGrid
            key={view}
            view={view}
            anchor={anchor}
            week={week}
            now={now}
            staff={staff}
            staffFilter={staffFilter}
            bookings={bookings}
            services={services}
            timeOff={timeOff}
            visible={visible}
            onOpen={setOpen}
          />
        )}
      </div>

      <p className="mt-3 text-xs text-sub/70">
        {view === "month"
          ? "Click a day to zoom into its schedule."
          : "Click an appointment for details — or drag it to a new time" +
            (view === "day" ? " or specialist" : " or day") +
            ". Conflicting drops are rejected by the engine. Hatched areas are buffers and time off."}
      </p>
    </div>
  );
}

/* ==================================================================== */
/* time grid — week view (days as columns) & day view (staff as columns) */
/* ==================================================================== */

interface DragState {
  id: string;
  colIdx: number;
  top: number;
  height: number;
  hue: number;
  label: string;
}

function TimeGrid({
  view,
  anchor,
  week,
  now,
  staff,
  staffFilter,
  bookings,
  services,
  timeOff,
  visible,
  onOpen,
}: {
  view: "day" | "week";
  anchor: Date;
  week: Date[];
  now: Date;
  staff: Staff[];
  staffFilter: string;
  bookings: Booking[];
  services: ReturnType<typeof getServices>;
  timeOff: TimeOff[];
  visible: (b: Booking) => boolean;
  onOpen: (b: Booking) => void;
}) {
  const dayStaff = staffFilter === "all" ? staff : staff.filter((s) => s.id === staffFilter);
  const nCols = view === "week" ? 7 : Math.max(dayStaff.length, 1);

  /* columns: for each — its date, optional staff, and positioned bookings */
  const columns = useMemo(() => {
    return Array.from({ length: nCols }, (_, i) => {
      const date = view === "week" ? week[i] : anchor;
      const person = view === "day" ? dayStaff[i] : undefined;
      const evs = bookings.filter(
        (b) =>
          sameDay(new Date(b.start), date) &&
          visible(b) &&
          (person ? b.staffId === person.id : true)
      );
      const offs = timeOff.filter(
        (t) =>
          sameDay(new Date(t.start), date) &&
          (person
            ? t.staffId === person.id
            : staffFilter === "all" || t.staffId === staffFilter)
      );
      return { date, person, placed: layoutLanes(evs), offs };
    });
  }, [nCols, view, week, anchor, dayStaff, bookings, timeOff, visible, staffFilter]);

  /* entrance animation */
  const scroller = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!scroller.current) return;
    const blocks = scroller.current.querySelectorAll("[data-block]");
    gsap.fromTo(
      blocks,
      { autoAlpha: 0, scale: 0.93 },
      { autoAlpha: 1, scale: 1, duration: 0.4, stagger: 0.01, ease: "power2.out" }
    );
  }, [view, anchor, staffFilter, bookings]);

  /* auto-scroll to now / opening time */
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const isTodayVisible =
      view === "day" ? sameDay(anchor, now) : week.some((d) => sameDay(d, now));
    const target = isTodayVisible
      ? (now.getHours() * 60 + now.getMinutes() - START_H * 60) * PX_PER_MIN - 140
      : 50 * PX_PER_MIN;
    el.scrollTop = Math.max(target, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, anchor]);

  /* ---------------- drag to reschedule ---------------- */
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<{
    b: Booking;
    startX: number;
    startY: number;
    origTop: number;
    origColIdx: number;
    height: number;
    durationMin: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const colWidth = () => {
    const col = bodyRef.current?.querySelector<HTMLElement>("[data-col]");
    return col?.getBoundingClientRect().width ?? 140;
  };

  const onBlockPointerDown = (
    e: React.PointerEvent,
    b: Booking,
    p: Positioned,
    colIdx: number
  ) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if (b.status !== "confirmed") return; // only future-state bookings move
    dragRef.current = {
      b,
      startX: e.clientX,
      startY: e.clientY,
      origTop: p.top,
      origColIdx: colIdx,
      height: p.height,
      durationMin: Math.round((+new Date(b.end) - +new Date(b.start)) / 60000),
      moved: false,
    };

    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = ev.clientX - d.startX;
      const dy = ev.clientY - d.startY;
      if (!d.moved && Math.hypot(dx, dy) < 7) return;
      d.moved = true;
      document.body.style.userSelect = "none";
      const snapPx = SNAP_MIN * PX_PER_MIN;
      const top = Math.min(
        Math.max(Math.round((d.origTop + dy) / snapPx) * snapPx, 0),
        TOTAL_H - d.height
      );
      const colIdxNew = Math.min(
        Math.max(d.origColIdx + Math.round(dx / colWidth()), 0),
        nCols - 1
      );
      const person = view === "day" ? dayStaff[colIdxNew] : undefined;
      const when = yToDate(view === "week" ? week[colIdxNew] : anchor, top);
      setDrag({
        id: d.b.id,
        colIdx: colIdxNew,
        top,
        height: d.height,
        hue: staff.find((s) => s.id === d.b.staffId)?.hue ?? 40,
        label:
          fmtTime(when) +
          (view === "week"
            ? ` · ${when.toLocaleDateString("en-US", { weekday: "short" })}`
            : person
              ? ` · ${person.name.split(" ")[0]}`
              : ""),
      });
    };

    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.userSelect = "";
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      if (!d.moved) return; // plain click → onClick opens the drawer

      suppressClick.current = true;
      const dx = ev.clientX - d.startX;
      const dy = ev.clientY - d.startY;
      const snapPx = SNAP_MIN * PX_PER_MIN;
      const top = Math.min(
        Math.max(Math.round((d.origTop + dy) / snapPx) * snapPx, 0),
        TOTAL_H - d.height
      );
      const colIdxNew = Math.min(
        Math.max(d.origColIdx + Math.round(dx / colWidth()), 0),
        nCols - 1
      );
      const day = view === "week" ? week[colIdxNew] : anchor;
      const newStart = yToDate(day, top);
      const targetStaff = view === "day" ? dayStaff[colIdxNew] : undefined;

      const unchangedTime = +newStart === +new Date(d.b.start);
      const unchangedStaff = !targetStaff || targetStaff.id === d.b.staffId;
      if (unchangedTime && unchangedStaff) return;

      if (targetStaff && !d.b.serviceIds.every((id) => targetStaff.serviceIds.includes(id))) {
        toast(`${targetStaff.name.split(" ")[0]} doesn't offer this service`, "error");
        return;
      }
      const res = rescheduleBooking(d.b.id, newStart, targetStaff?.id);
      if (!res.ok) {
        toast("Conflict — that time is already taken. Booking left unchanged.", "error");
        return;
      }
      toast(
        `${d.b.customerName.split(" ")[0]} moved to ${fmtTime(newStart)}${
          targetStaff && targetStaff.id !== d.b.staffId
            ? ` with ${targetStaff.name.split(" ")[0]}`
            : ""
        }`
      );
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* ---------------- render ---------------- */

  const minW = view === "week" ? 980 : Math.max(nCols * 190 + 64, 560);
  const gridCols = { gridTemplateColumns: `64px repeat(${nCols}, minmax(0,1fr))` };
  const nowY = (now.getHours() * 60 + now.getMinutes() - START_H * 60) * PX_PER_MIN;
  const nowVisible = nowY > 0 && nowY < TOTAL_H;

  return (
    <div className="card-surface overflow-hidden">
      <div
        ref={scroller}
        className="relative overflow-auto slim-scroll"
        style={{ maxHeight: "calc(100vh - 300px)", minHeight: 460 }}
      >
        <div style={{ minWidth: minW }}>
          {/* sticky header row */}
          <div className="sticky top-0 z-30 grid border-b border-line/70 bg-card/95 backdrop-blur" style={gridCols}>
            <div className="sticky left-0 z-10 bg-card/95" />
            {columns.map((c, i) => {
              const isToday = sameDay(c.date, now);
              const count = c.placed.length;
              return (
                <div
                  key={i}
                  className={cn(
                    "relative border-l border-line/50 px-3 py-2.5",
                    view === "week" && isToday && "bg-gold/[0.06]"
                  )}
                >
                  {view === "week" ? (
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[10px] uppercase tracking-widest2 text-sub">
                          {c.date.toLocaleDateString("en-US", { weekday: "short" })}
                        </p>
                        <p className={cn("font-display text-[22px] font-semibold leading-tight", isToday && "text-gold")}>
                          {c.date.getDate()}
                        </p>
                      </div>
                      {count > 0 ? (
                        <span className="mb-1 rounded-full bg-line/40 px-2 py-0.5 text-[10px] font-medium text-sub">
                          {count}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5">
                      {c.person ? (
                        <>
                          <Avatar name={c.person.name} hue={c.person.hue} size={30} />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold leading-tight">
                              {c.person.name.split(" ")[0]}
                            </p>
                            <p className="truncate text-[10px] uppercase tracking-wider text-sub">
                              {count} today
                            </p>
                          </div>
                        </>
                      ) : (
                        <p className="text-sm text-sub">No active staff</p>
                      )}
                    </div>
                  )}
                  {isToday && view === "week" ? (
                    <span className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-t-full bg-gold" />
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* body */}
          <div ref={bodyRef} className="grid" style={gridCols}>
            {/* time axis */}
            <div className="sticky left-0 z-20 bg-card" style={{ height: TOTAL_H }}>
              {Array.from({ length: END_H - START_H }, (_, i) => {
                const h = START_H + i;
                return (
                  <span
                    key={i}
                    className="absolute right-2.5 -translate-y-1/2 font-mono text-[10px] text-sub/80"
                    style={{ top: i * 60 * PX_PER_MIN + (i === 0 ? 7 : 0) }}
                  >
                    {((h + 11) % 12) + 1} {h >= 12 ? "PM" : "AM"}
                  </span>
                );
              })}
            </div>

            {columns.map((c, colIdx) => {
              const isToday = sameDay(c.date, now);
              const weekend = view === "week" && (c.date.getDay() === 0 || c.date.getDay() === 6);
              return (
                <div
                  key={colIdx}
                  data-col
                  className={cn(
                    "relative border-l border-line/50",
                    weekend && "bg-line/[0.12]",
                    view === "week" && isToday && "bg-gold/[0.05]"
                  )}
                  style={{ height: TOTAL_H }}
                >
                  {/* hour + half-hour lines */}
                  {Array.from({ length: (END_H - START_H) * 2 }, (_, i) => (
                    <div
                      key={i}
                      className={cn(
                        "absolute inset-x-0 border-t",
                        i % 2 === 0 ? "border-line/45" : "border-dashed border-line/25"
                      )}
                      style={{ top: i * 30 * PX_PER_MIN }}
                    />
                  ))}

                  {/* time off */}
                  {c.offs.map((t) => {
                    const s = new Date(t.start);
                    const e = new Date(t.end);
                    const top = (s.getHours() * 60 + s.getMinutes() - START_H * 60) * PX_PER_MIN;
                    const h = ((+e - +s) / 60000) * PX_PER_MIN;
                    const person = staff.find((x) => x.id === t.staffId);
                    return (
                      <div
                        key={t.id}
                        data-block
                        className="absolute inset-x-1.5 z-[1] overflow-hidden rounded-lg border border-line/60 px-2 py-1"
                        style={{
                          top,
                          height: Math.max(h, 20),
                          backgroundImage:
                            "repeating-linear-gradient(45deg, transparent, transparent 5px, rgb(var(--line) / 0.4) 5px, rgb(var(--line) / 0.4) 7px)",
                        }}
                        title={`${person?.name ?? ""} · ${t.reason}`}
                      >
                        <p className="truncate text-[10px] font-medium text-sub">
                          {t.reason}
                          {view === "week" && person ? ` · ${person.name.split(" ")[0]}` : ""}
                        </p>
                      </div>
                    );
                  })}

                  {/* bookings */}
                  {c.placed.map((p) => {
                    const b = p.b;
                    const person = staff.find((x) => x.id === b.staffId);
                    const hue = person?.hue ?? 40;
                    const svcName = b.serviceIds
                      .map((id) => services.find((x) => x.id === id)?.name)
                      .join(" + ");
                    const done = b.status === "completed";
                    const noShow = b.status === "no-show";
                    const dragging = drag?.id === b.id;
                    const laneW = 100 / p.cols;
                    return (
                      <button
                        key={b.id}
                        data-block
                        onPointerDown={(e) => onBlockPointerDown(e, b, p, colIdx)}
                        onClick={() => {
                          if (suppressClick.current) {
                            suppressClick.current = false;
                            return;
                          }
                          onOpen(b);
                        }}
                        className={cn(
                          "group absolute z-[2] overflow-hidden rounded-lg border text-left shadow-card transition-[box-shadow,filter]",
                          b.status === "confirmed" && "cursor-grab active:cursor-grabbing",
                          "hover:z-20 hover:shadow-lift hover:brightness-[1.03]",
                          (done || noShow) && "opacity-55",
                          dragging && "opacity-25"
                        )}
                        style={{
                          top: p.top,
                          height: p.height,
                          left: `calc(${p.col * laneW}% + 5px)`,
                          width: `calc(${laneW}% - ${p.cols > 1 ? 8 : 10}px)`,
                          background: `linear-gradient(135deg, hsl(${hue} 46% 52% / 0.20), hsl(${hue} 40% 48% / 0.10))`,
                          borderColor: `hsl(${hue} 42% 48% / 0.5)`,
                          borderLeftWidth: 3,
                          borderLeftColor: `hsl(${hue} 48% 48%)`,
                        }}
                        title={`${b.customerName} · ${svcName}${person ? ` · ${person.name}` : ""}`}
                      >
                        <div className="px-2 py-1">
                          <p className="flex items-center gap-1 truncate text-[11px] font-semibold leading-tight">
                            {done ? (
                              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" className="shrink-0 text-sage"><path d="M4 12.5 10 18 20 6" /></svg>
                            ) : noShow ? (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-terra" />
                            ) : null}
                            <span className="truncate">
                              {fmtTime(new Date(b.start))} · {b.customerName.split(" ")[0]}
                            </span>
                          </p>
                          {p.height > 40 ? (
                            <p className="mt-0.5 truncate text-[10px] leading-tight text-sub">{svcName}</p>
                          ) : null}
                          {p.height > 62 && view === "week" && person ? (
                            <p className="mt-0.5 flex items-center gap-1 truncate text-[10px]" style={{ color: `hsl(${hue} 45% 40%)` }}>
                              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: `hsl(${hue} 48% 48%)` }} />
                              {person.name.split(" ")[0]}
                            </p>
                          ) : null}
                        </div>
                        {/* buffer tail inside block footprint */}
                        {b.bufferMin > 0 && b.status === "confirmed" && p.height > 34 ? (
                          <div
                            className="pointer-events-none absolute inset-x-0 bottom-0"
                            style={{
                              height: Math.min(b.bufferMin * PX_PER_MIN * 0.4, 8),
                              backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 3px, hsl(${hue} 42% 48% / 0.35) 3px, hsl(${hue} 42% 48% / 0.35) 5px)`,
                            }}
                          />
                        ) : null}
                      </button>
                    );
                  })}

                  {/* drag ghost */}
                  {drag && drag.colIdx === colIdx ? (
                    <div
                      className="pointer-events-none absolute inset-x-1 z-30 rounded-lg border-2 shadow-lift"
                      style={{
                        top: drag.top,
                        height: drag.height,
                        borderColor: `hsl(${drag.hue} 55% 50%)`,
                        background: `hsl(${drag.hue} 50% 52% / 0.25)`,
                      }}
                    >
                      <span
                        className="absolute -top-6 left-1 whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold text-white shadow-card"
                        style={{ background: `hsl(${drag.hue} 45% 42%)` }}
                      >
                        {drag.label}
                      </span>
                    </div>
                  ) : null}

                  {/* now line */}
                  {isToday && nowVisible ? (
                    <div className="pointer-events-none absolute inset-x-0 z-10" style={{ top: nowY }}>
                      <div className="h-[1.5px] bg-terra/90" />
                      <div className="-mt-[4px] ml-[-3px] h-2 w-2 rounded-full border-2 border-bg bg-terra" />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* floating now-time chip on axis */}
        {nowVisible &&
        ((view === "day" && sameDay(anchor, now)) ||
          (view === "week" && week.some((d) => sameDay(d, now)))) ? (
          <div className="pointer-events-none sticky bottom-2 z-30 ml-2 inline-block">
            <span className="rounded-full bg-terra px-2.5 py-1 font-mono text-[10px] font-semibold text-white shadow-lift">
              now · {fmtTime(now)}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ==================================================================== */
/* month view                                                            */
/* ==================================================================== */

function MonthGrid({
  anchor,
  now,
  bookings,
  staff,
  onPick,
}: {
  anchor: Date;
  now: Date;
  bookings: Booking[];
  staff: Staff[];
  onPick: (d: Date) => void;
}) {
  const cells = useMemo(() => {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const start = addDays(startOfDay(first), -((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [anchor]);

  const byDay = useMemo(() => {
    const m = new Map<string, Booking[]>();
    for (const b of bookings) {
      const k = startOfDay(new Date(b.start)).toDateString();
      const xs = m.get(k) ?? [];
      xs.push(b);
      m.set(k, xs);
    }
    return m;
  }, [bookings]);

  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!box.current) return;
    gsap.fromTo(
      box.current.querySelectorAll("[data-cell]"),
      { autoAlpha: 0, y: 8 },
      { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.006, ease: "power2.out" }
    );
  }, [anchor]);

  const maxCount = Math.max(...cells.map((d) => byDay.get(d.toDateString())?.length ?? 0), 1);

  return (
    <div className="card-surface overflow-hidden" ref={box}>
      <div className="grid grid-cols-7 border-b border-line/70">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="px-3 py-2.5 text-center text-[10px] uppercase tracking-widest2 text-sub">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((d, i) => {
          const xs = (byDay.get(d.toDateString()) ?? []).sort((a, b) => a.start.localeCompare(b.start));
          const inMonth = d.getMonth() === anchor.getMonth();
          const isToday = sameDay(d, now);
          const hues = [...new Set(xs.map((b) => staff.find((s) => s.id === b.staffId)?.hue ?? 40))];
          const heat = xs.length / maxCount;
          return (
            <button
              key={i}
              data-cell
              onClick={() => onPick(startOfDay(d))}
              className={cn(
                "group relative flex min-h-[86px] flex-col border-b border-l border-line/40 p-2 text-left transition hover:bg-gold/[0.07] sm:min-h-[104px]",
                i % 7 === 0 && "border-l-0",
                i >= 35 && "border-b-0",
                !inMonth && "opacity-40"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full font-display text-[15px] font-semibold",
                  isToday && "bg-gold text-white shadow-card"
                )}
              >
                {d.getDate()}
              </span>
              {xs.length > 0 ? (
                <>
                  <div className="mt-auto flex items-center gap-1">
                    {hues.slice(0, 4).map((h) => (
                      <span key={h} className="h-1.5 w-1.5 rounded-full" style={{ background: `hsl(${h} 45% 52%)` }} />
                    ))}
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-line/30">
                    <div
                      className="h-full rounded-full bg-gold/70"
                      style={{ width: `${Math.max(heat * 100, 12)}%` }}
                    />
                  </div>
                  <span className="mt-1 text-[10px] font-medium text-sub">
                    {xs.length} booking{xs.length > 1 ? "s" : ""}
                  </span>
                </>
              ) : (
                <span className="mt-auto text-[10px] text-sub/40 opacity-0 transition group-hover:opacity-100">
                  Open day
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
