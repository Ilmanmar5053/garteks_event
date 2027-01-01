"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { MemoryPhoto } from "@/lib/event-data";
import Reveal from "./Reveal";

export default function MemoryGallerySection({
  photos,
}: {
  photos: MemoryPhoto[];
}) {
  const [selectedYear, setSelectedYear] = useState<string>("Semua");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const years = useMemo(() => {
    const unique = Array.from(new Set(photos.map((p) => p.year))).sort((a, b) =>
      b.localeCompare(a)
    );
    return ["Semua", ...unique];
  }, [photos]);

  const filtered = useMemo(() => {
    if (selectedYear === "Semua") return photos;
    return photos.filter((p) => p.year === selectedYear);
  }, [photos, selectedYear]);

  const activePhoto =
    activeIndex !== null && filtered[activeIndex]
      ? filtered[activeIndex]
      : null;

  const closeModal = useCallback(() => setActiveIndex(null), []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || filtered.length === 0) return prev;
      return (prev - 1 + filtered.length) % filtered.length;
    });
  }, [filtered.length]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || filtered.length === 0) return prev;
      return (prev + 1) % filtered.length;
    });
  }, [filtered.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [activeIndex, closeModal, showPrev, showNext]);

  if (!photos || photos.length === 0) return null;

  return (
    <section
      id="galeri"
      className="border-t border-teal-900/10 bg-white py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 border-b border-teal-900/15 pb-5 sm:flex-row sm:items-end">
            <div>
              <span className="font-script text-xl font-medium text-[#0284C7]">
                Jejak Kebersamaan
              </span>
              <h2 className="font-display mt-0.5 text-2xl font-semibold tracking-tight text-[#14532D] sm:text-3xl">
                Galeri Kenangan Anniversary Terdahulu
              </h2>
              <p className="mt-1 text-justify text-sm text-slate-600">
                Klik foto mana saja untuk melihat pratinjau layar penuh dengan
                latar blur.
              </p>
            </div>

            {years.length > 2 && (
              <div className="flex flex-wrap gap-1.5">
                {years.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      setSelectedYear(yr);
                      setActiveIndex(null);
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      selectedYear === yr
                        ? "bg-gradient-to-r from-[#0033B8] to-[#DC1E25] text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Reveal>

        {/* Dynamic Gallery Grid with Hover Zoom */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((photo, idx) => (
            <Reveal key={photo.id} delayMs={idx * 60}>
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-teal-900/10 bg-[#FDFBF7] text-left shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[#0033B8]/40"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                  />
                  {/* Subtle hover overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/0 transition-colors duration-300 group-hover:bg-slate-950/30">
                    <span className="inline-flex scale-90 items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#14532D] opacity-0 shadow-md transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
                      <Expand className="h-3.5 w-3.5" />
                      Lihat Foto
                    </span>
                  </div>
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#14532D] shadow-sm backdrop-blur-sm">
                    {photo.year}
                  </span>
                </div>

                <div className="p-4">
                  <h3 className="text-sm font-semibold text-[#17252A] transition-colors group-hover:text-[#0033B8]">
                    {photo.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-justify text-xs leading-relaxed text-slate-600">
                    {photo.caption}
                  </p>
                </div>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Floating Fullscreen Blurred Lightbox Modal */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xl transition-opacity sm:p-8"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={closeModal}
            aria-label="Tutup pratinjau"
            className="absolute right-4 top-4 z-10 rounded-full bg-white/15 p-2.5 text-white backdrop-blur-md transition hover:bg-white/30"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Prev button */}
          {filtered.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showPrev();
              }}
              aria-label="Foto sebelumnya"
              className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white backdrop-blur-md transition hover:bg-white/30 sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          {/* Next button */}
          {filtered.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showNext();
              }}
              aria-label="Foto berikutnya"
              className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white backdrop-blur-md transition hover:bg-white/30 sm:right-6"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}

          {/* Floating Photo Card */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900/80 shadow-2xl"
          >
            <div className="flex max-h-[68vh] items-center justify-center bg-black/50">
              <img
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                className="max-h-[68vh] w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-start justify-between gap-4 bg-white/95 p-5 text-[#17252A] backdrop-blur-md">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#14532D] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Anniversary {activePhoto.year}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    {activeIndex + 1} / {filtered.length}
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold sm:text-lg">
                  {activePhoto.title}
                </h3>
                <p className="mt-1 text-justify text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {activePhoto.caption}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
