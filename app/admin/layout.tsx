"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useState } from "react";
import NewBooking from "@/components/NewBooking";
import { Logo, ThemeToggle, Toaster } from "@/components/ui";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6V11h-6v9Zm0-16v5h6V4h-6Z" },
  { href: "/admin/calendar", label: "Calendar", icon: "M5 8h14M8 3v3M16 3v3M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" },
  { href: "/admin/bookings", label: "Bookings", icon: "M6 4h12a1 1 0 0 1 1 1v15l-4-2.5L11 20l-4-2.5L4 20V5a1 1 0 0 1 1-1ZM8 9h8M8 13h5" },
  { href: "/admin/services", label: "Services", icon: "M12 3l2.2 5.4L20 9l-4.4 3.9L17 19l-5-3-5 3 1.4-6.1L4 9l5.8-.6L12 3Z" },
  { href: "/admin/staff", label: "Staff", icon: "M16 19v-1a4 4 0 0 0-8 0v1M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM19 19v-.8a3.5 3.5 0 0 0-2.2-3.3M17 4.3a3.5 3.5 0 0 1 0 6.4" },
  { href: "/admin/customers", label: "Customers", icon: "M17 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 20v-1.3a3.7 3.7 0 0 0-2.6-3.5M15.5 4.4a3.5 3.5 0 0 1 0 6.2" },
  { href: "/admin/settings", label: "Settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.5-3a7.4 7.4 0 0 0-.14-1.4l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.4-1.4L14 2.5h-4l-.5 2.7a7.6 7.6 0 0 0-2.4 1.4l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.8l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.4 1.4l.5 2.7h4l.5-2.7a7.6 7.6 0 0 0 2.4-1.4l2.4 1 2-3.4-2-1.6c.1-.5.14-.9.14-1.4Z" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [newOpen, setNewOpen] = useState(false);

  return (
    <div className="min-h-screen lg:pl-60">
      <Toaster />
      <NewBooking open={newOpen} onClose={() => setNewOpen(false)} />

      {/* sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col bg-inverse text-inverse-ink lg:flex">
        <div className="px-6 pb-6 pt-7">
          <Logo light href="/admin" />
          <p className="mt-1.5 text-[10px] uppercase tracking-widest2 text-inverse-ink/40">
            BookWell admin
          </p>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map((n) => {
            const active =
              n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] transition",
                  active
                    ? "bg-champagne/15 text-champagne"
                    : "text-inverse-ink/60 hover:bg-white/5 hover:text-inverse-ink"
                )}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d={n.icon} />
                </svg>
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-3 p-5">
          <button onClick={() => setNewOpen(true)} className="w-full rounded-full bg-champagne py-3 text-[11px] font-medium uppercase tracking-widest2 text-inverse transition hover:bg-gold hover:text-white">
            + New booking
          </button>
          <Link href="/" className="block text-center text-[11px] uppercase tracking-widest2 text-inverse-ink/40 transition hover:text-champagne">
            ← View site
          </Link>
        </div>
      </aside>

      {/* top bar */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-7">
          <div className="flex items-center gap-3 lg:hidden">
            <Logo href="/admin" />
          </div>
          <p className="hidden text-sm text-sub lg:block">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </p>
          <div className="flex items-center gap-2.5">
            <button onClick={() => setNewOpen(true)} className="btn-primary !px-4 !py-2 !text-[11px] lg:hidden">
              + New
            </button>
            <ThemeToggle />
          </div>
        </div>
        {/* mobile nav */}
        <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line/50 px-3 py-2 lg:hidden">
          {NAV.map((n) => {
            const active =
              n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs transition",
                  active ? "bg-ink text-bg" : "text-sub hover:text-ink"
                )}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="relative z-10 px-4 py-7 sm:px-7">{children}</main>
    </div>
  );
}
