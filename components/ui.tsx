"use client";

import Link from "next/link";
import {
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { gsap } from "./gsap";
import type { BookingStatus, Motif } from "@/lib/types";
import { cn, initials } from "@/lib/utils";

/* ---------------- logo ---------------- */

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="group flex items-baseline gap-2">
      <span
        className={cn(
          "font-display text-[26px] font-semibold italic leading-none tracking-tight",
          light ? "text-inverse-ink" : "text-ink"
        )}
      >
        Lumière
      </span>
      <span className="hidden text-[10px] uppercase tracking-widest2 text-gold sm:block">
        Beauty · Wellness
      </span>
    </Link>
  );
}

/* ---------------- theme toggle ---------------- */

export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  const flip = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("bw_theme", next ? "dark" : "light");
    } catch {}
  };
  return (
    <button
      onClick={flip}
      aria-label="Toggle theme"
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full border border-line text-sub transition hover:border-gold hover:text-gold",
        className
      )}
    >
      {dark ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19" strokeLinecap="round" />
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M20.2 14.2A8.2 8.2 0 0 1 9.8 3.8a8.2 8.2 0 1 0 10.4 10.4Z" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

/* ---------------- badges / status ---------------- */

export const STATUS_META: Record<
  BookingStatus,
  { label: string; cls: string; dot: string }
> = {
  confirmed: {
    label: "Confirmed",
    cls: "bg-sage/15 text-sage border-sage/30",
    dot: "bg-sage",
  },
  completed: {
    label: "Completed",
    cls: "bg-gold/15 text-gold border-gold/30",
    dot: "bg-gold",
  },
  cancelled: {
    label: "Cancelled",
    cls: "bg-sub/10 text-sub border-sub/25",
    dot: "bg-sub",
  },
  "no-show": {
    label: "No-show",
    cls: "bg-terra/15 text-terra border-terra/30",
    dot: "bg-terra",
  },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const m = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider",
        m.cls
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
      {m.label}
    </span>
  );
}

/* ---------------- avatar ---------------- */

export function Avatar({
  name,
  hue,
  size = 44,
  className,
}: {
  name: string;
  hue: number;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-display italic text-white shadow-card",
        className
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `radial-gradient(120% 120% at 25% 20%, hsl(${hue} 45% 62%), hsl(${hue} 38% 34%))`,
      }}
    >
      {initials(name)}
    </div>
  );
}

/* ---------------- service motifs (inline line-art) ---------------- */

export function ServiceMotif({
  motif,
  className,
}: {
  motif: Motif;
  className?: string;
}) {
  const stroke = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const art: Record<Motif, ReactNode> = {
    shears: (
      <>
        <circle cx="9" cy="26" r="3.4" {...stroke} />
        <circle cx="9" cy="14" r="3.4" {...stroke} />
        <path d="M11.8 24.4 30 10.5M11.8 15.6 30 29.5M30 10.5l2.5-1.2M30 29.5l2.5 1.2" {...stroke} />
      </>
    ),
    petal: (
      <>
        <path d="M20 31c-6-3.4-9.5-8-9.5-13 0-5.4 4.2-9 9.5-9s9.5 3.6 9.5 9c0 5-3.5 9.6-9.5 13Z" {...stroke} />
        <path d="M20 31V13.5M20 20.5c-2.4-1-4-3-4.6-5.5M20 24.5c2.8-1.2 4.7-3.5 5.3-6.3" {...stroke} />
      </>
    ),
    stone: (
      <>
        <ellipse cx="20" cy="28.5" rx="11" ry="4.2" {...stroke} />
        <ellipse cx="20" cy="21" rx="8" ry="3.4" {...stroke} />
        <ellipse cx="20" cy="14.5" rx="5.2" ry="2.7" {...stroke} />
      </>
    ),
    steam: (
      <>
        <ellipse cx="20" cy="28" rx="10" ry="3.8" {...stroke} />
        <path d="M14 20.5c1.6-2 1.6-4 0-6M20 21c1.6-2 1.6-4.5 0-6.5M26 20.5c1.6-2 1.6-4 0-6" {...stroke} />
      </>
    ),
    lotus: (
      <>
        <path d="M20 29c-2.8-2.2-4.3-5.2-4.3-8.4 0-3.1 1.6-6 4.3-8.1 2.7 2.1 4.3 5 4.3 8.1 0 3.2-1.5 6.2-4.3 8.4Z" {...stroke} />
        <path d="M13.9 27.4C10 26 7.4 23 6.6 19.3c3.6-.7 7.2.2 9.9 2.4M26.1 27.4c3.9-1.4 6.5-4.4 7.3-8.1-3.6-.7-7.2.2-9.9 2.4M20 29H6.6M20 29h13.4" {...stroke} />
      </>
    ),
    sparkle: (
      <>
        <path d="M18 8.5c1 5 2.8 6.8 7.8 7.8-5 1-6.8 2.8-7.8 7.8-1-5-2.8-6.8-7.8-7.8 5-1 6.8-2.8 7.8-7.8Z" {...stroke} />
        <path d="M28.5 24.5c.5 2.6 1.4 3.5 4 4-2.6.5-3.5 1.4-4 4-.5-2.6-1.4-3.5-4-4 2.6-.5 3.5-1.4 4-4Z" {...stroke} />
      </>
    ),
    polish: (
      <>
        <rect x="14.5" y="18" width="11" height="13" rx="3.4" {...stroke} />
        <path d="M17.5 18v-3.2c0-1 .8-1.8 1.8-1.8h1.4c1 0 1.8.8 1.8 1.8V18M19.6 13V8.5" {...stroke} />
        <path d="M18 24.5c.8-1.4 3.2-1.4 4 0" {...stroke} />
      </>
    ),
    leaf: (
      <>
        <path d="M12 30c0-9 5.5-16.5 16-18-1 10.5-7 17-16 18Z" {...stroke} />
        <path d="M12 30c3-6.5 7.5-11.5 13.5-14.5" {...stroke} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      {art[motif]}
    </svg>
  );
}

/* ---------------- modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const el = panelRef.current;
    if (el) {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: 24, scale: 0.97 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out" }
      );
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-ink/45 backdrop-blur-[3px] dark:bg-black/60"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal
        className={cn(
          "relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-line bg-card p-6 shadow-lift slim-scroll sm:rounded-3xl sm:p-8",
          wide ? "sm:max-w-2xl" : "sm:max-w-lg"
        )}
      >
        {title ? (
          <div className="mb-5 flex items-start justify-between gap-4">
            <h3 className="font-display text-2xl font-semibold">{title}</h3>
            <button
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-sub transition hover:border-terra hover:text-terra"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" />
              </svg>
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}

/* ---------------- toasts ---------------- */

type ToastTone = "success" | "error" | "info";

export function toast(message: string, tone: ToastTone = "success") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("bw:toast", { detail: { message, tone, id: Date.now() + Math.random() } })
  );
}

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as ToastItem;
      setItems((xs) => [...xs, d]);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== d.id)), 4200);
    };
    window.addEventListener("bw:toast", on);
    return () => window.removeEventListener("bw:toast", on);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[90] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
      {items.map((t) => (
        <ToastCard key={t.id} item={t} />
      ))}
    </div>
  );
}

function ToastCard({ item }: { item: ToastItem }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(
        ref.current,
        { autoAlpha: 0, y: 16, scale: 0.96 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(1.6)" }
      );
    }
  }, []);
  const tones: Record<ToastTone, string> = {
    success: "border-sage/50 text-sage",
    error: "border-terra/50 text-terra",
    info: "border-gold/50 text-gold",
  };
  return (
    <div
      ref={ref}
      className={cn(
        "pointer-events-auto flex items-center gap-2.5 rounded-2xl border bg-card px-4 py-3 text-sm shadow-lift",
        tones[item.tone]
      )}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      <span className="text-ink">{item.message}</span>
    </div>
  );
}

/* ---------------- misc ---------------- */

export function SectionTitle({
  eyebrow,
  title,
  sub,
  center = false,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  center?: boolean;
}) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
        {title}
      </h2>
      {sub ? <p className="mt-4 text-[15px] leading-relaxed text-sub">{sub}</p> : null}
    </div>
  );
}

export function EmptyState({
  title,
  sub,
}: {
  title: string;
  sub?: string;
}) {
  return (
    <div className="card-surface flex flex-col items-center justify-center px-6 py-14 text-center">
      <svg viewBox="0 0 40 40" className="mb-4 h-10 w-10 text-line" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="7" y="10" width="26" height="22" rx="3" />
        <path d="M7 17h26M14 7v6M26 7v6" strokeLinecap="round" />
      </svg>
      <p className="font-display text-xl font-medium">{title}</p>
      {sub ? <p className="mt-1.5 max-w-xs text-sm text-sub">{sub}</p> : null}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn("h-4 w-4 animate-spin", className)}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-line/40", className)} />;
}
