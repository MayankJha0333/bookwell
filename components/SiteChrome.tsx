"use client";

import Link from "next/link";
import { Logo, ThemeToggle } from "./ui";

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line/60 bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden items-center gap-8 text-[13px] uppercase tracking-[0.14em] text-sub md:flex">
          <a href="/#services" className="transition hover:text-gold">Services</a>
          <a href="/#team" className="transition hover:text-gold">Team</a>
          <a href="/#experience" className="transition hover:text-gold">Experience</a>
          <Link href="/admin" className="transition hover:text-gold">Admin</Link>
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/book" className="btn-primary !px-5 !py-2.5">
            Book now
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="relative z-10 bg-inverse text-inverse-ink">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
          <div>
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-inverse-ink/60">
              1200 Meridian Avenue, Suite 4 · Open Tue–Sun.
              Booked online in under a minute — confirmations and reminders
              handled automatically.
            </p>
          </div>
          <div className="flex gap-14 text-sm">
            <div>
              <p className="eyebrow mb-3">Visit</p>
              <ul className="space-y-2 text-inverse-ink/70">
                <li><Link href="/book" className="hover:text-champagne">Book an appointment</Link></li>
                <li><a href="/#services" className="hover:text-champagne">Services</a></li>
                <li><a href="/#team" className="hover:text-champagne">Our team</a></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-3">Studio</p>
              <ul className="space-y-2 text-inverse-ink/70">
                <li><Link href="/admin" className="hover:text-champagne">Admin dashboard</Link></li>
                <li><a href="mailto:hello@lumiere.studio" className="hover:text-champagne">hello@lumiere.studio</a></li>
                <li><span>+1 (555) 010-8890</span></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-inverse-ink/10 pt-6 text-xs text-inverse-ink/40 sm:flex-row">
          <p>© {new Date().getFullYear()} Lumière Beauty & Wellness. Demo build.</p>
          <p>
            Powered by <span className="text-champagne">BookWell</span> — custom booking
            engine · zero double-bookings
          </p>
        </div>
      </div>
    </footer>
  );
}
