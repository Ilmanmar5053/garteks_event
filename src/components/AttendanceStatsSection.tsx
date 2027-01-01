"use client";

import { useEffect, useState } from "react";
import { Bike, Car } from "lucide-react";
import { MemberSurvey } from "@/lib/event-data";
import { fetchSurveys } from "@/lib/storage";
import Reveal from "./Reveal";

export default function AttendanceStatsSection({
  totalMembers,
}: {
  totalMembers: number;
}) {
  const [surveys, setSurveys] = useState<MemberSurvey[]>([]);

  useEffect(() => {
    const sync = () => {
      fetchSurveys().then(setSurveys);
    };
    sync();
    window.addEventListener("garteks-data-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("garteks-data-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const hadirList = surveys.filter((s) => s.attendance_status === "hadir");
  const tidakHadirCount = surveys.filter(
    (s) => s.attendance_status === "tidak_hadir"
  ).length;
  const ikutCount = hadirList.length;
  const totalPlusKeluarga = hadirList.reduce(
    (acc, s) => acc + 1 + (Number(s.family_count) || 0),
    0
  );
  const belumIsiCount = Math.max(0, totalMembers - surveys.length);
  const progressPct =
    totalMembers > 0
      ? Math.min(100, Math.round((surveys.length / totalMembers) * 100))
      : 0;

  const motorCount = hadirList.filter((s) =>
    s.transport_mode.toLowerCase().includes("motor")
  ).length;
  const mobilCount = hadirList.filter((s) =>
    s.transport_mode.toLowerCase().includes("mobil")
  ).length;

  return (
    <section
      id="statistik"
      className="border-t border-teal-900/10 bg-white py-12"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-teal-900/10 pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight text-[#14532D] sm:text-2xl">
                Statistik Peserta
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Ringkasan keikutsertaan & kendaraan anggota secara langsung.
              </p>
            </div>
            <span className="rounded-full bg-[#F0FDF4] px-3 py-1 font-mono text-xs font-semibold text-[#15803D]">
              Terisi {progressPct}% ({surveys.length}/{totalMembers})
            </span>
          </div>
        </Reveal>

        {/* Progress Bar */}
        <Reveal delayMs={50}>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0033B8] via-[#15803D] to-[#DC1E25] transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </Reveal>

        {/* 5 Clean Stat Metrics */}
        <Reveal delayMs={90}>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              {
                label: "Total Anggota",
                value: totalMembers,
                color: "text-[#17252A]",
                bg: "bg-[#FDFBF7]",
              },
              {
                label: "Ikut",
                value: ikutCount,
                color: "text-[#15803D]",
                bg: "bg-[#F0FDF4]",
              },
              {
                label: "Tidak Ikut",
                value: tidakHadirCount,
                color: "text-[#DC1E25]",
                bg: "bg-red-50/70",
              },
              {
                label: "Belum Isi",
                value: belumIsiCount,
                color: "text-slate-600",
                bg: "bg-slate-50",
              },
              {
                label: "Total + Keluarga",
                value: totalPlusKeluarga,
                color: "text-[#0033B8]",
                bg: "bg-[#E0F2FE]/60",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`rounded-2xl border border-teal-900/10 ${stat.bg} p-4 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-md`}
              >
                <p className={`font-display text-2xl font-semibold sm:text-3xl ${stat.color}`}>
                  {stat.value}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* 2 Animated Vehicle Cards (Motor & Mobil) */}
        <Reveal delayMs={140}>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="group flex items-center justify-between rounded-2xl border border-teal-900/10 bg-gradient-to-r from-[#F0FDF4] to-white px-5 py-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#15803D] text-white shadow-sm">
                  <Bike className="h-6 w-6 transition-transform duration-500 group-hover:translate-x-1 group-hover:-rotate-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Kendaraan Motor
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Peserta membawa sepeda motor
                  </p>
                </div>
              </div>
              <span className="font-display text-3xl font-semibold text-[#14532D]">
                {motorCount}
              </span>
            </div>

            <div className="group flex items-center justify-between rounded-2xl border border-teal-900/10 bg-gradient-to-r from-[#E0F2FE]/80 to-white px-5 py-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0033B8] text-white shadow-sm">
                  <Car className="h-6 w-6 transition-transform duration-500 group-hover:translate-x-1.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Kendaraan Mobil
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Peserta membawa mobil pribadi
                  </p>
                </div>
              </div>
              <span className="font-display text-3xl font-semibold text-[#0033B8]">
                {mobilCount}
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
