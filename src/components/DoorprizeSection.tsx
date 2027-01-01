"use client";

import { useEffect, useState } from "react";
import { Trophy, X, CheckCircle2, Clock, Gift, Sparkles } from "lucide-react";
import { DoorprizeItem, DoorprizeWinner } from "@/lib/event-data";
import { fetchWinners } from "@/lib/storage";
import Reveal from "./Reveal";

export default function DoorprizeSection({
  doorprizes,
}: {
  doorprizes: DoorprizeItem[];
}) {
  const [winners, setWinners] = useState<DoorprizeWinner[]>([]);
  const [selectedPrize, setSelectedPrize] = useState<DoorprizeItem | null>(
    null
  );

  useEffect(() => {
    const sync = () => {
      fetchWinners().then(setWinners);
    };
    sync();
    window.addEventListener("garteks-data-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("garteks-data-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!selectedPrize) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedPrize(null);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [selectedPrize]);

  const mainPrizes = doorprizes.filter((d) => d.category === "Hadiah Utama");
  const otherPrizes = doorprizes.filter((d) => d.category !== "Hadiah Utama");

  const modalWinners = selectedPrize
    ? winners.filter((w) => w.doorprize_id === selectedPrize.id)
    : [];

  return (
    <section
      id="doorprize"
      className="border-t border-teal-900/10 bg-[#FDFBF7] py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="border-b border-teal-900/15 pb-5">
            <span className="font-script text-xl font-medium text-[#DC1E25]">
              Apresiasi Kebersamaan
            </span>
            <h2 className="font-display mt-0.5 text-2xl font-semibold tracking-tight text-[#14532D] sm:text-3xl">
              Hadiah Doorprize & Papan Pemenang
            </h2>
            <p className="mt-1 text-justify text-sm text-slate-600">
              Klik <strong>Detail Pemenang</strong> pada kartu hadiah untuk
              melihat daftar nama penerima hadiah tersebut.
            </p>
          </div>
        </Reveal>

        {/* Exclusive Premier Souvenir Showcase (Pasti Dapat Untuk Seluruh Peserta) */}
        <Reveal delayMs={40}>
          <div className="relative mt-8 overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#071f17] via-[#0e3628] to-[#081f33] p-5 text-white shadow-xl sm:p-7">
            {/* Soft golden ambient lights */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-amber-400/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 left-10 h-52 w-52 rounded-full bg-sky-400/15 blur-3xl" />

            <div className="relative grid items-center gap-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-amber-300/30 bg-black/30 shadow-lg">
                  <img
                    src="/souvenir-kit.png"
                    alt="Souvenir Eksklusif Anniversary ke-20 Garteks"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-950 shadow-md">
                    <Sparkles className="h-3 w-3" />
                    Pasti Dapat • Tanpa Undian
                  </span>
                </div>
              </div>

              <div className="md:col-span-7">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                  <Gift className="h-3.5 w-3.5" />
                  Premier Edition • Anniversary ke-20
                </p>
                <h3 className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Souvenir Eksklusif Anggota Garteks
                </h3>
                <p className="mt-2 text-justify text-xs leading-relaxed text-emerald-100/85 sm:text-sm">
                  Sebagai bentuk penghargaan atas dua dekade kebersamaan,{" "}
                  <strong className="font-semibold text-amber-300">
                    seluruh anggota Serikat Buruh Garteks
                  </strong>{" "}
                  yang hadir & melakukan Check-In QR berhak mendapatkan satu
                  paket Souvenir Edisi Spesial 20 Tahun.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    "Jam Dinding Eksklusif",
                    "Payung Eksklusif",
                  ].map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-amber-300/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-100 backdrop-blur-sm transition hover:bg-amber-400/20"
                    >
                      ✦ {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Hadiah Utama — Card Style dengan Foto Produk */}
        {mainPrizes.length > 0 && (
          <Reveal delayMs={70}>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {mainPrizes.map((item) => {
                const prizeWinners = winners.filter(
                  (w) => w.doorprize_id === item.id
                );
                const wonCount = prizeWinners.length;
                const remaining = Math.max(0, item.quantity - wonCount);
                const soldOut = remaining === 0;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedPrize(item)}
                    className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-teal-900/10 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lg ${
                      soldOut ? "opacity-85" : ""
                    }`}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F0FDF4]">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs font-semibold text-slate-400">
                          Foto Hadiah Utama
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-[#DC1E25] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                        {item.category}
                      </span>
                      <span
                        className={`absolute right-3 top-3 rounded-full px-2.5 py-1 font-mono text-xs font-bold shadow-sm ${
                          soldOut
                            ? "bg-slate-800 text-white"
                            : "bg-white/95 text-[#14532D]"
                        }`}
                      >
                        {soldOut
                          ? "Habis Terundi"
                          : wonCount > 0
                          ? `Sisa ${remaining}`
                          : `${item.quantity} Unit`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 px-4 py-3.5">
                      <h3 className="font-display text-base font-semibold text-[#17252A]">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPrize(item);
                        }}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          wonCount > 0
                            ? "bg-[#15803D] text-white hover:bg-[#166534]"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        <Trophy className="h-3 w-3" />
                        {wonCount > 0
                          ? `Pemenang (${wonCount})`
                          : "Detail Pemenang"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        )}

        {/* Hadiah Menengah & Hiburan — Card Grid Minimalis */}
        {otherPrizes.length > 0 && (
          <Reveal delayMs={120}>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {otherPrizes.map((item) => {
                const prizeWinners = winners.filter(
                  (w) => w.doorprize_id === item.id
                );
                const wonCount = prizeWinners.length;
                const remaining = Math.max(0, item.quantity - wonCount);
                const soldOut = remaining === 0;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedPrize(item)}
                    className={`cursor-pointer rounded-2xl border border-teal-900/10 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                      soldOut ? "opacity-80" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            item.category === "Hadiah Menengah"
                              ? "text-[#0284C7]"
                              : "text-[#15803D]"
                          }`}
                        >
                          {item.category}
                        </span>
                        <h3 className="font-display mt-0.5 text-sm font-semibold text-[#17252A]">
                          {item.name}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                          soldOut
                            ? "bg-slate-200 text-slate-600"
                            : "bg-[#F0FDF4] text-[#14532D]"
                        }`}
                      >
                        {soldOut
                          ? "Habis"
                          : wonCount > 0
                          ? `Sisa ${remaining}`
                          : `${item.quantity} Unit`}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-end border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPrize(item);
                        }}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          wonCount > 0
                            ? "bg-[#15803D] text-white hover:bg-[#166534]"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        <Trophy className="h-3 w-3" />
                        {wonCount > 0
                          ? `Detail Pemenang (${wonCount})`
                          : "Detail Pemenang"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        )}

        {/* Papan Pengumuman Pemenang Live */}
        <Reveal delayMs={160}>
          <div className="mt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#14532D]">
                Papan Pengumuman Pemenang Live
              </h3>
              <span className="text-xs text-slate-500">
                Diperbarui langsung oleh Panitia
              </span>
            </div>

            {winners.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Pengundian belum dimulai. Daftar pemenang akan muncul di sini
                saat sesi undian berlangsung.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-teal-900/10 rounded-2xl border border-teal-900/10 bg-white px-5 shadow-sm">
                {winners.map((w) => (
                  <div
                    key={w.id ?? w.ticket_code}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs font-bold text-[#0284C7]">
                        {w.ticket_code}
                      </span>
                      <span className="font-semibold text-[#17252A]">
                        {w.winner_name}
                      </span>
                      <span className="text-xs text-slate-500">
                        ({w.winner_department})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-[#17252A]">
                        {w.doorprize_name}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          w.claim_status === "Sudah Diambil"
                            ? "text-[#15803D]"
                            : "text-[#DC1E25]"
                        }`}
                      >
                        • {w.claim_status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Reveal>
      </div>

      {/* Popup Detail Pemenang per Hadiah */}
      {selectedPrize && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedPrize(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-teal-900/10 bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 bg-[#14532D] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                {selectedPrize.imageUrl && (
                  <img
                    src={selectedPrize.imageUrl}
                    alt={selectedPrize.name}
                    className="h-12 w-16 shrink-0 rounded-lg border border-white/20 object-cover"
                  />
                )}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                    {selectedPrize.category} • {modalWinners.length} /{" "}
                    {selectedPrize.quantity} Terundi
                  </span>
                  <h3 className="font-display text-lg font-semibold leading-tight">
                    {selectedPrize.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPrize(null)}
                aria-label="Tutup popup"
                className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body: Winner List */}
            <div className="max-h-[60vh] overflow-y-auto p-5">
              {modalWinners.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-[#FDFBF7] py-10 text-center">
                  <Trophy className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    Belum ada pemenang untuk hadiah ini
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Daftar nama akan tampil otomatis begitu undian disahkan
                    panitia.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#FDFBF7] px-4">
                  {modalWinners.map((w, idx) => (
                    <div
                      key={w.id ?? `${w.ticket_code}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#14532D] font-mono text-[11px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-[#17252A]">
                            {w.winner_name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            <span className="font-mono font-bold text-[#0284C7]">
                              {w.ticket_code}
                            </span>{" "}
                            • {w.winner_department}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          w.claim_status === "Sudah Diambil"
                            ? "bg-emerald-100 text-[#15803D]"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {w.claim_status === "Sudah Diambil" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {w.claim_status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedPrize(null)}
                className="mt-4 w-full rounded-full bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
