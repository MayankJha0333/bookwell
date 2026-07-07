import { Suspense } from "react";
import BookingWizard from "@/components/BookingWizard";

export const metadata = {
  title: "Book an appointment — Lumière",
};

export default function BookPage() {
  return (
    <Suspense fallback={null}>
      <BookingWizard />
    </Suspense>
  );
}
