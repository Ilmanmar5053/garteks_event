"use client";

import { ExternalLink } from "lucide-react";
import { EventMeta, VenueZone } from "@/lib/event-data";
import Reveal from "./Reveal";

function normalizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "#venue";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function VenueDashboard({
  meta,
  zones,
}: {
  meta: EventMeta;
  zones: VenueZone[];
}) {
  const mapsHref = normalizeExternalUrl(meta.mapsUrl);

  return (
    <section id="venue" className="bg-[#FDFBF7] py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 border-b border-teal-900/15 pb-6 sm:flex-row sm:items-end">
            <div>
              <span className="font-script text-xl font-bold text-[#0284C7]">
                Lokasi Teduh & Pesisir
              </span>
              <h2 className="font-display mt-0.5 text-2xl font-bold tracking-tight text-[#14532D] sm:text-3xl">
                Informasi Venue & Pembagian Zona
              </h2>
            </div>
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 self-start rounded-full bg-[#0284C7] px-5 py-2.5 text-xs font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0369A1]"
            >
              Buka Rute Google Maps
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </Reveal>

        <Reveal delayMs={80}>
          <div className="mt-8 grid gap-8 border-b border-teal-900/15 pb-10 md:grid-cols-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800/70">
                Lokasi Utama
              </h3>
              <p className="mt-2 text-base font-bold text-[#17252A]">
                {meta.venueName}
              </p>
              <p className="mt-1 text-justify text-sm leading-relaxed text-slate-600">
                {meta.venueAddress}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800/70">
                Titik Kumpul Transportasi
              </h3>
              <p className="mt-2 text-justify text-sm font-semibold leading-relaxed text-[#17252A]">
                {meta.meetingPoint}
              </p>
              <p className="mt-1 text-justify text-xs text-slate-500">
                Peserta kendaraan pribadi dapat langsung menuju area parkir Zona
                D.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800/70">
                Ketentuan Dresscode
              </h3>
              <p className="mt-2 text-justify text-sm font-semibold leading-relaxed text-[#17252A]">
                {meta.dresscode}
              </p>
              <p className="mt-1 text-justify text-xs text-slate-500">
                Ukuran kaos dapat dipilih saat mengisi angket kehadiran.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delayMs={140}>
          <div className="mt-10">
            <h3 className="font-display text-base font-bold text-[#14532D]">
              Pembagian Zona Area Pantai & Taman
            </h3>
            <div className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              {zones.map((zone) => (
                <div
                  key={zone.code}
                  className="border-l-2 border-[#15803D] pl-4 transition-all duration-300 hover:translate-x-1 hover:border-[#0284C7]"
                >
                  <span className="font-mono text-xs font-extrabold tracking-wider text-[#0284C7]">
                    {zone.code}
                  </span>
                  <h4 className="mt-1 text-sm font-bold text-[#17252A]">
                    {zone.name}
                  </h4>
                  <p className="mt-1 text-justify text-xs leading-relaxed text-slate-600">
                    {zone.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
