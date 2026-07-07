# BookWell

A full-stack appointment booking platform, demoed as **Lumière Beauty & Wellness** — a salon/spa with a customer-facing booking flow and a complete admin dashboard.

The core of the project is a custom **availability engine**: open slots are computed from each specialist's working hours minus existing bookings, time off and cleanup buffers, and every write is re-validated against the freshest data so the same slot can never be sold twice — even from two tabs at the same moment.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · GSAP (ScrollTrigger)

![Landing page](demo/screens/01-hero.png)

![Admin calendar](demo/screens/07-calendar.png)

A 73-second walkthrough video is included at [`demo/bookwell-demo.mp4`](demo/bookwell-demo.mp4).

## Features

**Public site**

- Animated landing page (GSAP timelines, split-text hero, scroll-triggered reveals, live "next openings" card fed by the engine)
- 5-step booking wizard: services (single or stacked back-to-back) → specialist or "first available" → date & time from real availability → details → review & confirm
- Confirmation page with booking reference, `.ics` calendar download and a rendered preview of the confirmation email
- Light/dark theme, fully responsive

**Availability engine**

- Slots = working hours − bookings − time off − per-service buffers, on a configurable 15/30/60-min grid
- Lead time and booking-window rules (e.g. book at least 2h ahead, up to 60 days out)
- "First available" merges slots across qualified specialists and assigns the least-booked one
- Double-booking prevention at write time: every insert re-checks for range overlaps against current data, mirroring a Postgres exclusion constraint (see below)

**Admin dashboard**

- KPI dashboard: today's schedule, booked revenue chart, busiest-hours heatmap
- Calendar with day / week / month views — week view lays concurrent bookings out in lanes, day view shows a column per specialist
- Drag-and-drop rescheduling with 15-minute snapping; conflicting drops are rejected, moves across specialists check qualifications
- Bookings list with search and filters (status, specialist, service, date range)
- Services management — duration, buffer and price changes reshape public slots instantly
- Staff management — weekly working-hours editor and time off per specialist
- Customer records built automatically from booking history (visits, spend, no-shows)
- Walk-in / phone booking entry and time blocking from the front desk
- Booking rules settings (lead time, window, cancellation policy, slot granularity)

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build && npm start
```

The demo runs without a backend: seed data is generated deterministically around the current date (so the calendar always looks realistically busy) and your own bookings/edits persist in `localStorage`. Reset anytime from **Admin → Settings → Reset demo data**.

Engine test suite:

```bash
npx tsx scripts/smoke.ts
```

Seventeen checks covering working hours, buffers, overlap rejection, time off, lead time and multi-specialist slot merging.

## How double-booking prevention works

Every booking attempt re-reads the latest state and runs a range-overlap check inside the write path (`lib/engine.ts → validateNoConflict`, called from `lib/store.ts → createBooking`). A UI-only check would fail under two simultaneous requests — the rule has to live at the data layer. In a production deployment the same rule becomes a Postgres exclusion constraint:

```sql
ALTER TABLE bookings ADD CONSTRAINT no_double_booking
EXCLUDE USING gist (
  staff_id WITH =,
  tstzrange(start_at, blocked_until) WITH &&
) WHERE (status = 'confirmed');
```

To see it live, open `/book` in two tabs, pick the same slot in both and confirm both — one succeeds, the other is rejected and offered refreshed times. Tabs stay in sync through `storage` events, so cancelling a booking in the admin visibly reopens the slot on the public site.

## Project structure

```
app/                  # routes (App Router)
  page.tsx            #   landing
  book/               #   booking wizard + confirmation
  admin/              #   dashboard, calendar, bookings, services, staff, customers, settings
components/           # wizard, calendar drawer, GSAP helpers, UI primitives
lib/
  engine.ts           # slot computation + conflict validation (pure, tested)
  data.ts             # seed services/staff/hours + deterministic seed bookings
  store.ts            # persistence layer (localStorage in the demo)
  types.ts, utils.ts, ics.ts
scripts/
  smoke.ts            # engine test suite
  record/             # scripted browser recording used to produce demo/bookwell-demo.mp4
demo/                 # demo video + screenshots
```

## Deployment

Zero-config on Vercel: import the repo and deploy. Netlify works with build command `npm run build`.

## Production roadmap

The persistence layer is deliberately isolated in `lib/store.ts`, so swapping the demo storage for a real backend doesn't touch the UI or the engine:

- Supabase/Postgres with the exclusion constraint above, plus role-based access (owner / manager / staff)
- Transactional email (confirmation, reminder via cron, cancellation/reschedule notices)
- Stripe deposits to hold slots, with cancellation-policy enforcement
- SMS reminders, customer accounts with self-service reschedule, multi-location support

The service catalogue, staff and branding all live in `lib/data.ts`, so the same codebase adapts to clinics, barbershops, tutors, trainers, consultants or rental businesses by swapping seed data and copy.

## License

MIT — see [LICENSE](LICENSE).
