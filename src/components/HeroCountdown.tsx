"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bike,
  Car,
  CheckCircle2,
  CircleDot,
  Clock,
} from "lucide-react";
import { EventMeta, MemberSurvey, PrepMilestone } from "@/lib/event-data";
import { fetchSurveys } from "@/lib/storage";
import Reveal from "./Reveal";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const ID_MONTHS: Record<string, string> = {
  januari: "01",
  februari: "02",
  maret: "03",
  april: "04",
  mei: "05",
  juni: "06",
  juli: "07",
  agustus: "08",
  september: "09",
  oktober: "10",
  november: "11",
  desember: "12",
};

function resolveTargetIso(meta: EventMeta): string {
  // Automatically parse Indonesian dateLabel (e.g. "11 April 2027") & start time so countdown never desyncs
  const dateMatch = meta.dateLabel
    ?.toLowerCase()
    .match(/(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(\d{4})/);
  if (dateMatch) {
    const day = dateMatch[1].padStart(2, "0");
    const month = ID_MONTHS[dateMatch[2]];
    const year = dateMatch[3];
    const timeMatch = meta.timeLabel?.match(/(\d{1,2})[.:](\d{2})/);
    const hh = timeMatch ? timeMatch[1].padStart(2, "0") : "07";
    const mm = timeMatch ? timeMatch[2] : "30";
    return `${year}-${month}-${day}T${hh}:${mm}:00+07:00`;
  }
  return meta.isoDate;
}

function calculateTimeLeft(targetIso: string): TimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0 || Number.isNaN(diff)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / 1000 / 60) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function HeroCountdown({
  meta,
  prepTimeline,
  totalMembers,
}: {
  meta: EventMeta;
  prepTimeline: PrepMilestone[];
  totalMembers: number;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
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
  const belumIsiCount = Math.max(0, totalMembers - surveys.length);
  const totalPlusKeluarga = hadirList.reduce(
    (acc, s) => acc + 1 + (Number(s.family_count) || 0),
    0
  );
  const motorCount = hadirList.filter((s) =>
    s.transport_mode.toLowerCase().includes("motor")
  ).length;
  const mobilCount = hadirList.filter((s) =>
    s.transport_mode.toLowerCase().includes("mobil")
  ).length;

  const syncedTargetIso = resolveTargetIso(meta);

  useEffect(() => {
    const initial = setTimeout(() => {
      setTimeLeft(calculateTimeLeft(syncedTargetIso));
    }, 0);
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(syncedTargetIso));
    }, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [syncedTargetIso]);

  const activeLogo = meta.anniversaryLogoUrl || "/logo-garteks.png";

  return (
    <section className="relative overflow-hidden pb-8 pt-6 sm:pb-10 sm:pt-8">
      {/* Real Photorealistic Animated Tropical Beach Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/hero-beach.png"
          alt="Pantai dan pepohonan kelapa tropis"
          className="animate-ken-burns h-full w-full object-cover object-center"
        />
        {/* Soft translucent gradient overlay for crisp text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#FDFBF7]/92 via-[#FDFBF7]/78 to-[#FDFBF7]/45" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-[#FDFBF7]" />
        <div className="animate-shimmer absolute -top-16 right-16 h-64 w-64 rounded-full bg-amber-200/50 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Reveal>
              <div className="inline-flex items-center gap-2.5 border-b border-teal-900/20 pb-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#DC1E25]" />
                <span className="font-editorial text-xs font-semibold uppercase tracking-[0.22em] text-[#0F766E]">
                  Edisi Spesial 20 Tahun
                </span>
                <span className="text-teal-900/30">•</span>
                <span className="font-editorial text-sm font-semibold italic text-[#14532D]">
                  {meta.decorativeSubtitle}
                </span>
              </div>

              <h1 className="font-editorial mt-3 text-4xl font-bold italic leading-[1.08] tracking-[-0.015em] text-[#14532D] sm:text-5xl lg:text-[52px]">
                {meta.title}
              </h1>

              <p className="mt-3 text-justify text-sm leading-relaxed text-slate-700 sm:text-base">
                {meta.tagline}. Dalam rangka memperingati 20 tahun berdirinya
                serikat, seluruh anggota dan keluarga diundang hadir untuk
                mempererat persaudaraan lintas departemen, mensyukuri perjalanan
                bersama, serta menjaga semangat persatuan.
              </p>

              <dl className="mt-5 grid grid-cols-1 gap-3 border-y border-teal-900/15 py-3.5 sm:grid-cols-3">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-teal-800/75">
                    Tanggal Acara
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#17252A]">
                    {meta.dateLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-teal-800/75">
                    Waktu
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#17252A]">
                    {meta.timeLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-teal-800/75">
                    Lokasi Pantai & Taman
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#0284C7]">
                    {meta.venueName}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href="#angket"
                  className="nav-btn-glow group inline-flex items-center gap-2 rounded-full bg-[#DC1E25] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#b8161c]"
                >
                  Isi Angket Kehadiran
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
                <a
                  href="#venue"
                  className="nav-btn-glow inline-flex items-center rounded-full border border-teal-700/30 bg-white/85 px-5 py-2.5 text-sm font-semibold text-[#14532D] backdrop-blur-sm hover:bg-white"
                >
                  Jelajahi Lokasi Pantai
                </a>
              </div>
            </Reveal>
          </div>

          {/* Countdown + Single Transparent Logo */}
          <div className="lg:col-span-5">
            <Reveal delayMs={100}>
              <div className="rounded-2xl border border-white/70 bg-white/82 p-5 shadow-md backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-teal-900/10 pb-3">
                  <div>
                    <p className="font-script text-lg font-medium text-[#0284C7]">
                      Menuju Hari Kebersamaan
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      Hitung Mundur Acara ke-20 Tahun
                    </p>
                  </div>
                  <img
                    src={activeLogo}
                    alt="Logo Resmi"
                    className="h-10 w-auto object-contain"
                  />
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: "Hari", value: timeLeft.days },
                    { label: "Jam", value: timeLeft.hours },
                    { label: "Menit", value: timeLeft.minutes },
                    { label: "Detik", value: timeLeft.seconds },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="rounded-xl bg-[#F0FDF4]/90 py-2.5 transition-transform duration-300 hover:scale-105"
                    >
                      <div className="font-display text-2xl font-semibold text-[#14532D] sm:text-3xl">
                        {String(unit.value).padStart(2, "0")}
                      </div>
                      <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-800/70">
                        {unit.label}
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-justify text-[11px] leading-relaxed text-slate-600">
                  Isi angket dengan NIK terdaftar untuk memperoleh{" "}
                  <strong className="font-semibold text-[#14532D]">
                    QR Tiket Digital
                  </strong>{" "}
                  sebagai kupon undian doorprize & konsumsi.
                </p>
              </div>

              {/* Live Compact Statistik Peserta right below Countdown */}
              <div className="mt-3 rounded-2xl border border-white/70 bg-white/85 p-3.5 shadow-md backdrop-blur-md">
                <div className="grid grid-cols-5 gap-1.5 text-center">
                  {[
                    { label: "Total", val: totalMembers, color: "text-[#17252A]" },
                    { label: "Ikut", val: ikutCount, color: "text-[#15803D]" },
                    { label: "Tdk Ikut", val: tidakHadirCount, color: "text-[#DC1E25]" },
                    { label: "Blm Isi", val: belumIsiCount, color: "text-slate-600" },
                    { label: "+Kel.", val: totalPlusKeluarga, color: "text-[#0033B8]" },
                  ].map((st) => (
                    <div
                      key={st.label}
                      className="rounded-xl bg-[#FDFBF7]/90 py-1.5 transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <p className={`font-display text-lg font-semibold leading-tight ${st.color}`}>
                        {st.val}
                      </p>
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                        {st.label}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="group flex items-center justify-between rounded-xl bg-[#F0FDF4]/95 px-3 py-1.5 transition-all hover:bg-[#F0FDF4]">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#14532D]">
                      <Bike className="h-4 w-4 text-[#15803D] transition-transform duration-300 group-hover:translate-x-0.5" />
                      Motor
                    </span>
                    <span className="font-mono text-sm font-bold text-[#14532D]">
                      {motorCount}
                    </span>
                  </div>
                  <div className="group flex items-center justify-between rounded-xl bg-[#E0F2FE]/80 px-3 py-1.5 transition-all hover:bg-[#E0F2FE]">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0033B8]">
                      <Car className="h-4 w-4 text-[#0033B8] transition-transform duration-300 group-hover:translate-x-0.5" />
                      Mobil
                    </span>
                    <span className="font-mono text-sm font-bold text-[#0033B8]">
                      {mobilCount}
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>

        {/* Timeline Progress Tim Panitia di Bawah Countdown */}
        <Reveal delayMs={160}>
          <div className="mt-7 rounded-2xl border border-white/60 bg-white/75 p-4 backdrop-blur-md">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-[#14532D]">
                Progres Persiapan Tim Panitia
              </h2>
              <span className="font-script text-base font-medium text-[#0284C7]">
                Rangkaian planning, survei, meeting & persiapan menuju hari-H
              </span>
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {prepTimeline.map((m) => {
                const isDone = m.status === "selesai";
                const isActive = m.status === "berjalan";

                return (
                  <div
                    key={m.id}
                    className={`border-l-2 pl-3.5 transition-all duration-300 hover:translate-x-1 ${
                      isDone
                        ? "border-[#15803D]"
                        : isActive
                        ? "border-[#DC1E25]"
                        : "border-slate-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider">
                      {isDone && (
                        <>
                          <CheckCircle2 className="h-3 w-3 text-[#15803D]" />
                          <span className="text-[#15803D]">
                            {m.step} • Selesai
                          </span>
                        </>
                      )}
                      {isActive && (
                        <>
                          <CircleDot className="h-3 w-3 animate-pulse text-[#DC1E25]" />
                          <span className="text-[#DC1E25]">
                            {m.step} • Sedang Berjalan
                          </span>
                        </>
                      )}
                      {m.status === "mendatang" && (
                        <>
                          <Clock className="h-3 w-3 text-slate-400" />
                          <span className="text-slate-500">
                            {m.step} • Mendatang
                          </span>
                        </>
                      )}
                    </div>
                    {m.date && (
                      <p className="mt-0.5 font-mono text-[10px] font-semibold text-[#0284C7]">
                        {m.date}
                      </p>
                    )}
                    <h3 className="mt-0.5 text-xs font-semibold text-[#17252A]">
                      {m.title}
                    </h3>
                    <p className="mt-0.5 text-justify text-[11px] leading-snug text-slate-600">
                      {m.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
