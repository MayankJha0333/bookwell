export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

export type ServiceCategory = "Hair" | "Massage" | "Skin" | "Nails";

export type Motif =
  | "shears"
  | "petal"
  | "stone"
  | "steam"
  | "lotus"
  | "sparkle"
  | "polish"
  | "leaf";

export interface Service {
  id: string;
  name: string;
  tagline: string;
  description: string;
  durationMin: number;
  bufferMin: number; // cleanup / reset time after the appointment
  price: number;
  category: ServiceCategory;
  motif: Motif;
  active: boolean;
}

export interface DayHours {
  start: string; // "09:00"
  end: string; // "18:00"
}

export interface Staff {
  id: string;
  name: string;
  role: string;
  specialty: string;
  bio: string;
  serviceIds: string[];
  hue: number; // avatar / calendar color hue
  hours: Record<Weekday, DayHours | null>;
  active: boolean;
}

export interface TimeOff {
  id: string;
  staffId: string;
  start: string; // ISO
  end: string; // ISO
  reason: string;
}

export type BookingStatus = "confirmed" | "completed" | "cancelled" | "no-show";

export interface Booking {
  id: string;
  ref: string;
  customerName: string;
  email: string;
  phone: string;
  notes?: string;
  staffId: string;
  serviceIds: string[];
  start: string; // ISO — appointment start
  end: string; // ISO — appointment end (service time, buffer excluded)
  bufferMin: number; // blocked after `end`
  status: BookingStatus;
  price: number;
  createdAt: string;
  seed?: boolean;
}

export interface Settings {
  businessName: string;
  leadTimeMin: number; // must book at least N minutes ahead
  maxAdvanceDays: number; // booking window
  cancellationHours: number;
  slotStepMin: number; // slot grid granularity
}

export interface Slot {
  start: Date;
  end: Date;
  staffIds: string[]; // providers free at this time (>1 when "any available")
}

export interface Customer {
  email: string;
  name: string;
  phone: string;
  bookings: Booking[];
  visits: number;
  noShows: number;
  totalSpent: number;
  lastVisit?: string;
  firstVisit?: string;
}
