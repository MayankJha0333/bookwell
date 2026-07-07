"use client";

import { useEffect, useMemo, useState } from "react";
import { Avatar, EmptyState, StatusBadge } from "@/components/ui";
import { getCustomers, getServices, useDataVersion } from "@/lib/store";
import { cn, fmtDay, fmtTime, money } from "@/lib/utils";

export default function CustomersPage() {
  const version = useDataVersion();
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState("");
  const [openEmail, setOpenEmail] = useState<string | null>(null);
  useEffect(() => setMounted(true), []);

  const customers = useMemo(() => (mounted ? getCustomers() : []), [mounted, version]);
  const services = useMemo(() => (mounted ? getServices() : []), [mounted, version]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return customers;
    return customers.filter((c) =>
      `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(needle)
    );
  }, [customers, q]);

  if (!mounted) return null;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Customers</p>
          <h1 className="mt-1 font-display text-3xl font-semibold">Guest book</h1>
        </div>
        <span className="chip">{customers.length} guests · auto-created from bookings</span>
      </div>

      <div className="relative mt-6 max-w-sm">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sub" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
        <input
          className="input !py-2.5 !pl-9 !text-sm"
          placeholder="Search guests…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="mt-5 space-y-2.5">
        {filtered.length === 0 ? (
          <EmptyState title="No guests found" />
        ) : (
          filtered.map((c, i) => {
            const open = openEmail === c.email;
            const history = [...c.bookings].sort((a, b) => b.start.localeCompare(a.start));
            return (
              <div key={c.email} className="card-surface overflow-hidden">
                <button
                  onClick={() => setOpenEmail(open ? null : c.email)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-gold/[0.04]"
                >
                  <Avatar name={c.name} hue={(i * 47 + 20) % 360} size={42} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {c.name}
                      {c.visits >= 5 ? (
                        <span className="ml-2 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-gold">
                          VIP
                        </span>
                      ) : null}
                      {c.noShows >= 2 ? (
                        <span className="ml-2 rounded-full bg-terra/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-terra">
                          {c.noShows} no-shows
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-sub">{c.email} · {c.phone}</p>
                  </div>
                  <div className="hidden gap-8 text-center sm:flex">
                    <Stat label="Visits" v={String(c.visits)} />
                    <Stat label="Spent" v={money(c.totalSpent)} />
                    <Stat label="Last visit" v={c.lastVisit ? fmtDay(new Date(c.lastVisit)) : "—"} />
                  </div>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={cn("shrink-0 text-sub transition", open && "rotate-180")}>
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                {open ? (
                  <div className="border-t border-line/60 bg-bg/60 px-5 py-4">
                    <p className="mb-2.5 text-[11px] uppercase tracking-widest2 text-sub">
                      Booking history · {history.length}
                    </p>
                    <ul className="max-h-64 space-y-1.5 overflow-y-auto slim-scroll">
                      {history.map((b) => (
                        <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card px-4 py-2.5 text-sm">
                          <span>
                            <span className="font-medium">{fmtDay(new Date(b.start))}</span>
                            <span className="text-sub"> · {fmtTime(new Date(b.start))}</span>
                            <span className="ml-2 text-sub">
                              {b.serviceIds.map((id) => services.find((s) => s.id === id)?.name).join(" + ")}
                            </span>
                          </span>
                          <span className="flex items-center gap-3">
                            <span className="font-medium">{money(b.price)}</span>
                            <StatusBadge status={b.status} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function Stat({ label, v }: { label: string; v: string }) {
  return (
    <span>
      <span className="block font-display text-lg font-semibold leading-none">{v}</span>
      <span className="mt-1 block text-[9px] uppercase tracking-widest2 text-sub">{label}</span>
    </span>
  );
}
