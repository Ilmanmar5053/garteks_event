"use client";

import { Suspense } from "react";
import TicketPassClient from "@/components/TicketPassClient";

export default function TiketPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#FDFBF7] px-4 text-sm font-semibold text-teal-800">
          Memuat E-Tiket QR...
        </div>
      }
    >
      <TicketPassClient />
    </Suspense>
  );
}
