"use client";

import { MessageCircle } from "lucide-react";
import { CommitteeMember, RuleCategory } from "@/lib/event-data";
import Reveal from "./Reveal";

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

  function renderNode(member: CommitteeMember, accent: string) {
    const cleanWa = (member.whatsapp || "").replace(/\D/g, "");
    return (
      <div
        key={member.id}
        className={`rounded-2xl border bg-white p-4 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${accent}`}
      >
        {member.isEmergency && (
          <span className="mb-1 inline-block text-[10px] font-bold uppercase tracking-wider text-[#DC1E25]">
            • Kontak Darurat
          </span>
        )}
        <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
          {member.role}
        </p>
        <p className="font-display mt-0.5 text-base font-semibold text-[#17252A]">
          {member.name}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">{member.division}</p>
        {cleanWa ? (
          <a
            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
              `Halo ${member.name}, saya anggota Garteks ingin bertanya terkait acara Anniversary ke-20.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800 transition-colors hover:bg-emerald-600 hover:text-white"
          >
            <MessageCircle className="h-3 w-3" />
            WhatsApp
          </a>
        ) : (
          <span className="mt-3 inline-block text-[10px] text-slate-400">
            —
          </span>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Bagan Struktur Organisasi Panitia */}
      <section
        id="panitia"
        className="border-t border-teal-900/10 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="border-b border-teal-900/15 pb-5">
              <span className="font-script text-xl font-medium text-[#0284C7]">
                PK FSB Garteks KSBSI PT Yasunaga Indonesia ke-20
              </span>
              <h2 className="font-display mt-0.5 text-2xl font-semibold tracking-tight text-[#14532D] sm:text-3xl">
                Susunan Kepanitiaan & Kontak Person
              </h2>
              <p className="mt-1 text-justify text-sm text-slate-600">
                Struktur organisasi panitia pelaksana beserta tautan WhatsApp
                langsung untuk kebutuhan koordinasi acara.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <div className="mt-10 flex flex-col items-center">
              {/* Level 1: Penasehat & Ketua */}
              {ketuaList.length > 0 && (
                <div
                  className={`grid w-full gap-4 ${
                    ketuaList.length > 1
                      ? "max-w-2xl sm:grid-cols-2"
                      : "max-w-xs"
                  }`}
                >
                  {ketuaList.map((m) =>
                    renderNode(m, "border-[#15803D] ring-2 ring-[#15803D]/15")
                  )}
                </div>
              )}

              {/* Connector */}
              {(intiList.length > 0 || koordList.length > 0) && (
                <div className="h-7 w-0.5 bg-teal-300" />
              )}

              {/* Level 2: Sekretaris & Bendahara */}
              {intiList.length > 0 && (
                <>
                  <div className="relative w-full max-w-2xl">
                    <div className="mx-auto hidden h-0.5 w-1/2 bg-teal-300 sm:block" />
                    <div className="grid gap-4 pt-2 sm:grid-cols-2">
                      {intiList.map((m) =>
                        renderNode(m, "border-[#0284C7]/40")
                      )}
                    </div>
                  </div>
                  {Object.keys(groupedSections).length > 0 && (
                    <div className="h-7 w-0.5 bg-teal-300" />
                  )}
                </>
              )}

              {/* Level 3: Seksi-seksi terkelompok rapi */}
              {Object.keys(groupedSections).length > 0 && (
                <div className="relative w-full">
                  <div className="mx-auto hidden h-0.5 w-2/3 bg-teal-300 lg:block" />
                  <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
                    {Object.entries(groupedSections).map(
                      ([sectionName, members]) => (
                        <div
                          key={sectionName}
                          className="rounded-2xl border border-teal-200 bg-[#FDFBF7] p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                        >
                          <div className="border-b border-teal-900/10 pb-2 text-center">
                            <p className="font-display text-sm font-semibold text-[#14532D]">
                              {sectionName}
                            </p>
                          </div>
                          <ul className="mt-2.5 divide-y divide-slate-200/70">
                            {members.map((m) => {
                              const cleanWa = (m.whatsapp || "").replace(
                                /\D/g,
                                ""
                              );
                              return (
                                <li
                                  key={m.id}
                                  className="flex items-center justify-between gap-2 py-2"
                                >
                                  <span className="text-sm font-semibold text-[#17252A]">
                                    {m.name}
                                  </span>
                                  {cleanWa ? (
                                    <a
                                      href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                                        `Halo ${m.name}, saya anggota Garteks ingin bertanya terkait acara Anniversary ke-20.`
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition-colors hover:bg-emerald-600 hover:text-white"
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
                      )
                    )}
                  </div>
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
