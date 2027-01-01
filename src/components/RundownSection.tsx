"use client";

import { RundownItem } from "@/lib/event-data";
import Reveal from "./Reveal";

export default function RundownSection({
  rundown,
}: {
  rundown: RundownItem[];
}) {
  return (
    <section
      id="rundown"
      className="border-t border-teal-900/10 bg-[#F0FDF4]/60 py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="border-b border-teal-900/15 pb-5">
            <span className="font-script text-xl font-bold text-[#15803D]">
              Rangkaian Kegiatan
            </span>
            <h2 className="font-display mt-0.5 text-2xl font-bold tracking-tight text-[#14532D] sm:text-3xl">
              Susunan Acara (Tabel Ringkas)
            </h2>
            <p className="mt-1 text-justify text-sm text-slate-600">
              Tabel jadwal disusun ringkas agar seluruh rangkaian kegiatan dari
              pagi hingga sore mudah dipantau dalam sekali lihat.
            </p>
          </div>
        </Reveal>

        <Reveal delayMs={80}>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-teal-900/10 bg-white shadow-sm">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-teal-900/10 bg-[#14532D] text-xs uppercase tracking-wider text-white">
                  <th className="px-4 py-3 font-bold">Waktu</th>
                  <th className="px-4 py-3 font-bold">Agenda Kegiatan</th>
                  <th className="hidden px-4 py-3 font-bold md:table-cell">
                    Keterangan
                  </th>
                  <th className="px-4 py-3 font-bold">Lokasi</th>
                  <th className="hidden px-4 py-3 font-bold sm:table-cell">
                    PIC
                  </th>
                  <th className="px-4 py-3 text-right font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rundown.map((item) => {
                  const isLive = item.status === "live";
                  const isDone = item.status === "selesai";

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors duration-200 ${
                        isLive
                          ? "bg-red-50/70"
                          : isDone
                          ? "bg-slate-50/60 opacity-65"
                          : "hover:bg-teal-50/40"
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-[#14532D]">
                        {item.startTime}–{item.endTime}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#17252A]">
                        {item.title}
                      </td>
                      <td className="hidden px-4 py-3 text-justify text-xs text-slate-600 md:table-cell">
                        {item.description}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#0284C7]">
                        {item.zone}
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 text-xs text-slate-600 sm:table-cell">
                        {item.pic}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-bold">
                        {isLive && (
                          <span className="inline-flex items-center gap-1.5 text-[#DC1E25]">
                            <span className="h-2 w-2 animate-ping rounded-full bg-[#DC1E25]" />
                            LIVE
                          </span>
                        )}
                        {isDone && (
                          <span className="text-slate-400">Selesai</span>
                        )}
                        {item.status === "mendatang" && (
                          <span className="text-[#15803D]">Terjadwal</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
