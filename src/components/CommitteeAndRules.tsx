"use client";

import {
  Camera,
  Crown,
  Gamepad2,
  Gift,
  HeartHandshake,
  MessageCircle,
  Mic2,
  ShieldCheck,
  Users,
  Utensils,
  Wrench,
} from "lucide-react";
import { CommitteeMember, RuleCategory } from "@/lib/event-data";
import Reveal from "./Reveal";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SECTION_THEMES = [
  {
    header: "from-[#DC1E25] to-[#F43F5E]",
    border: "border-rose-200/80 hover:border-rose-400",
    bg: "bg-gradient-to-br from-rose-50/70 to-white",
    dot: "bg-rose-500 text-white",
    shadow: "hover:shadow-rose-200/70",
    wa: "bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white",
  },
  {
    header: "from-[#D97706] to-[#F59E0B]",
    border: "border-amber-200/80 hover:border-amber-400",
    bg: "bg-gradient-to-br from-amber-50/70 to-white",
    dot: "bg-amber-500 text-white",
    shadow: "hover:shadow-amber-200/70",
    wa: "bg-amber-50 text-amber-800 hover:bg-amber-500 hover:text-white",
  },
  {
    header: "from-[#7C3AED] to-[#A855F7]",
    border: "border-purple-200/80 hover:border-purple-400",
    bg: "bg-gradient-to-br from-purple-50/70 to-white",
    dot: "bg-purple-600 text-white",
    shadow: "hover:shadow-purple-200/70",
    wa: "bg-purple-50 text-purple-700 hover:bg-purple-600 hover:text-white",
  },
  {
    header: "from-[#0F766E] to-[#14B8A6]",
    border: "border-teal-200/80 hover:border-teal-400",
    bg: "bg-gradient-to-br from-teal-50/70 to-white",
    dot: "bg-teal-600 text-white",
    shadow: "hover:shadow-teal-200/70",
    wa: "bg-teal-50 text-teal-800 hover:bg-teal-600 hover:text-white",
  },
  {
    header: "from-[#0284C7] to-[#6366F1]",
    border: "border-sky-200/80 hover:border-sky-400",
    bg: "bg-gradient-to-br from-sky-50/70 to-white",
    dot: "bg-sky-600 text-white",
    shadow: "hover:shadow-sky-200/70",
    wa: "bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white",
  },
  {
    header: "from-[#DB2777] to-[#EC4899]",
    border: "border-pink-200/80 hover:border-pink-400",
    bg: "bg-gradient-to-br from-pink-50/70 to-white",
    dot: "bg-pink-600 text-white",
    shadow: "hover:shadow-pink-200/70",
    wa: "bg-pink-50 text-pink-700 hover:bg-pink-600 hover:text-white",
  },
];

function getSectionIcon(sectionName: string) {
  const lower = sectionName.toLowerCase();
  if (lower.includes("acara")) return Mic2;
  if (lower.includes("konsumsi")) return Utensils;
  if (lower.includes("dokumentasi")) return Camera;
  if (lower.includes("perlengkapan") || lower.includes("peralatan"))
    return Wrench;
  if (lower.includes("tamu")) return HeartHandshake;
  if (lower.includes("game") || lower.includes("fun")) return Gamepad2;
  if (lower.includes("hadiah") || lower.includes("doorprize")) return Gift;
  return Users;
}

export default function CommitteeAndRules({
  committee,
  rules,
}: {
  committee: CommitteeMember[];
  rules: RuleCategory[];
}) {
  const ketuaList = committee.filter((c) => c.level === "ketua");
  const intiList = committee.filter((c) => c.level === "inti");
  const koordList = committee.filter(
    (c) => c.level === "koordinator" || !c.level
  );

  // Group coordinators neatly by role (Seksi)
  const groupedSections = koordList.reduce<Record<string, CommitteeMember[]>>(
    (acc, member) => {
      const key = member.role || "Seksi Pelaksana";
      if (!acc[key]) acc[key] = [];
      acc[key].push(member);
      return acc;
    },
    {}
  );

  function renderExecutiveNode(
    member: CommitteeMember,
    tier: "ketua" | "inti"
  ) {
    const cleanWa = (member.whatsapp || "").replace(/\D/g, "");
    const isKetua = tier === "ketua";
    return (
      <div
        key={member.id}
        className={`group relative overflow-hidden rounded-2xl p-[1px] shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
          isKetua
            ? "bg-gradient-to-br from-[#14532D] via-[#15803D] to-[#22C55E] hover:shadow-emerald-300/60"
            : "bg-gradient-to-br from-[#0033B8] via-[#0284C7] to-[#38BDF8] hover:shadow-sky-300/60"
        }`}
      >
        {/* Subtle shimmer sweep */}
        <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/15 blur-xl transition-transform duration-500 group-hover:scale-150" />

        <div className="relative flex items-center justify-between gap-3 rounded-[15px] px-3.5 py-2.5 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold shadow-inner transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105 ${
                isKetua
                  ? "bg-amber-300 text-[#14532D]"
                  : "bg-white/20 text-white backdrop-blur-sm ring-1 ring-white/35"
              }`}
            >
              {getInitials(member.name)}
              {isKetua ? (
                <Crown className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 fill-amber-300 text-[#14532D] drop-shadow" />
              ) : (
                <ShieldCheck className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 text-sky-100 drop-shadow" />
              )}
            </div>

            <div className="min-w-0 text-left leading-tight">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    isKetua ? "text-amber-200" : "text-sky-100"
                  }`}
                >
                  {member.role}
                </span>
                {member.isEmergency && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                    Darurat
                  </span>
                )}
              </div>
              <p className="font-display truncate text-sm font-bold text-white sm:text-[15px]">
                {member.name}
              </p>
              <p className="truncate text-[10px] text-white/80">
                {member.division}
              </p>
            </div>
          </div>

          {cleanWa ? (
            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                `Halo ${member.name}, saya anggota Garteks ingin bertanya terkait acara Anniversary ke-20.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-[#14532D] shadow-sm transition-all duration-200 hover:scale-105 hover:bg-emerald-50"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">WA</span>
            </a>
          ) : (
            <span className="text-[10px] text-white/50">—</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Bagan Struktur Organisasi Panitia — Colorful, Animated & Fit to Page */}
      <section
        id="panitia"
        className="relative overflow-hidden border-t border-teal-900/10 bg-gradient-to-b from-white via-[#F4FAF8] to-white py-8 sm:py-10"
      >
        {/* Soft decorative ambient blobs */}
        <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-emerald-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-10 h-64 w-64 rounded-full bg-sky-200/35 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-2 border-b border-teal-900/10 pb-3 sm:flex-row sm:items-end">
              <div>
                <span className="font-script text-lg font-semibold text-[#0284C7]">
                  PK FSB Garteks KSBSI PT Yasunaga Indonesia ke-20
                </span>
                <h2 className="font-display text-xl font-bold tracking-tight text-[#14532D] sm:text-2xl">
                  Susunan Kepanitiaan & Kontak Person
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 self-start rounded-full border border-teal-200/80 bg-white/90 px-3 py-1 text-[11px] font-semibold text-teal-800 shadow-xs sm:self-auto">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                {committee.length} Panitia • Klik WA untuk Koordinasi
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={60}>
            <div className="mt-5 flex flex-col items-center">
              {/* Level 1: Penasehat & Ketua */}
              {ketuaList.length > 0 && (
                <div
                  className={`grid w-full gap-3 ${
                    ketuaList.length > 1
                      ? "max-w-2xl sm:grid-cols-2"
                      : "max-w-sm"
                  }`}
                >
                  {ketuaList.map((m) => renderExecutiveNode(m, "ketua"))}
                </div>
              )}

              {/* Animated Connector 1 -> 2 */}
              {(intiList.length > 0 || koordList.length > 0) && (
                <div className="relative flex h-6 w-full max-w-2xl items-center justify-center">
                  <div className="h-full w-0.5 bg-gradient-to-b from-[#15803D] to-[#0284C7]" />
                  <span className="animate-org-pulse absolute top-0 h-2 w-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/70" />
                  <div className="absolute bottom-0 hidden h-0.5 w-1/2 rounded-full bg-gradient-to-r from-[#0033B8] via-[#0284C7] to-[#38BDF8] sm:block" />
                </div>
              )}

              {/* Level 2: Sekretaris & Bendahara */}
              {intiList.length > 0 && (
                <>
                  <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                    {intiList.map((m) => renderExecutiveNode(m, "inti"))}
                  </div>

                  {/* Animated Connector 2 -> 3 */}
                  {Object.keys(groupedSections).length > 0 && (
                    <div className="relative flex h-6 w-full items-center justify-center">
                      <div className="h-full w-0.5 bg-gradient-to-b from-[#0284C7] to-teal-400" />
                      <span
                        className="animate-org-pulse absolute top-0 h-2 w-2 rounded-full bg-[#0284C7] shadow-sm shadow-sky-400/70"
                        style={{ animationDelay: "0.7s" }}
                      />
                      <div className="absolute bottom-0 hidden h-0.5 w-2/3 rounded-full bg-gradient-to-r from-rose-400 via-purple-400 to-teal-400 lg:block" />
                    </div>
                  )}
                </>
              )}

              {/* Level 3: Seksi-seksi Colorful Grid (3x2 = Fit to Page!) */}
              {Object.keys(groupedSections).length > 0 && (
                <div className="grid w-full gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(groupedSections).map(
                    ([sectionName, members], sIdx) => {
                      const theme = SECTION_THEMES[sIdx % SECTION_THEMES.length];
                      const SectionIcon = getSectionIcon(sectionName);
                      return (
                        <div
                          key={sectionName}
                          className={`group overflow-hidden rounded-2xl border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${theme.border} ${theme.bg} ${theme.shadow}`}
                        >
                          {/* Colorful Header Strip */}
                          <div
                            className={`flex items-center justify-between bg-gradient-to-r px-3.5 py-2 text-white ${theme.header}`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <SectionIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
                              <p className="font-display truncate text-xs font-bold tracking-wide sm:text-[13px]">
                                {sectionName}
                              </p>
                            </div>
                            <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">
                              {members.length}
                            </span>
                          </div>

                          {/* Compact Member Rows */}
                          <ul className="divide-y divide-slate-200/60 px-3 py-1">
                            {members.map((m) => {
                              const cleanWa = (m.whatsapp || "").replace(
                                /\D/g,
                                ""
                              );
                              return (
                                <li
                                  key={m.id}
                                  className="flex items-center justify-between gap-2 py-1.5"
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span
                                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold shadow-xs ${theme.dot}`}
                                    >
                                      {getInitials(m.name)}
                                    </span>
                                    <span className="truncate text-xs font-semibold text-[#17252A] sm:text-[13px]">
                                      {m.name}
                                    </span>
                                  </div>
                                  {cleanWa ? (
                                    <a
                                      href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                                        `Halo ${m.name}, saya anggota Garteks ingin bertanya terkait acara Anniversary ke-20.`
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-all duration-200 hover:scale-105 ${theme.wa}`}
                                    >
                                      <MessageCircle className="h-3 w-3" />
                                      WA
                                    </a>
                                  ) : (
                                    <span className="text-[11px] text-slate-400">
                                      —
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Peraturan & Ketentuan Peserta */}
      <section
        id="peraturan"
        className="border-t border-teal-900/10 bg-[#FDFBF7] py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="border-b border-teal-900/15 pb-5">
              <span className="font-script text-xl font-medium text-[#DC1E25]">
                Kenyamanan & Keselamatan Bersama
              </span>
              <h2 className="font-display mt-0.5 text-2xl font-semibold tracking-tight text-[#14532D] sm:text-3xl">
                Peraturan & Ketentuan Peserta
              </h2>
              <p className="mt-1 text-justify text-sm text-slate-600">
                Demi kelancaran, keselamatan di area pantai, dan menjaga nama
                baik organisasi Serikat Buruh Garteks di ruang publik.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <div className="mt-8 grid gap-10 lg:grid-cols-3">
              {rules.map((cat, idx) => (
                <div key={cat.id}>
                  <h3 className="font-display border-b-2 border-[#15803D] pb-2 text-base font-semibold text-[#14532D]">
                    {idx + 1}. {cat.title}
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {cat.items.map((rule, rIdx) => (
                      <li
                        key={rIdx}
                        className="flex items-start gap-2.5 text-justify text-sm leading-relaxed text-slate-700"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7]" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
