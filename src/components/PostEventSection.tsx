"use client";

import { useState } from "react";
import { Star, CheckCircle2, ExternalLink } from "lucide-react";
import { PostEventAlbum } from "@/lib/event-data";
import { submitFeedback } from "@/lib/storage";
import Reveal from "./Reveal";

export default function PostEventSection({
  albums,
}: {
  albums: PostEventAlbum[];
}) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [favorite, setFavorite] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [sent, setSent] = useState(false);

  async function handleFeedback(e: React.FormEvent) {
    e.preventDefault();
    const ok = await submitFeedback({
      member_name: name.trim() || "Anonim",
      rating,
      favorite_moment: favorite.trim(),
      suggestion: suggestion.trim(),
    });
    if (ok) {
      setSent(true);
      setName("");
      setFavorite("");
      setSuggestion("");
    }
  }

  return (
    <section
      id="pasca-acara"
      className="border-t border-teal-900/10 bg-[#FDFBF7] py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="border-b border-teal-900/15 pb-5">
            <span className="font-script text-xl font-bold text-[#0284C7]">
              Kenangan & Evaluasi
            </span>
            <h2 className="font-display mt-0.5 text-2xl font-bold tracking-tight text-[#14532D] sm:text-3xl">
              Pasca-Acara: Dokumentasi & Angket Evaluasi
            </h2>
            <p className="mt-1 text-justify text-sm text-slate-600">
              Setelah acara selesai, seluruh foto kebersamaan di pantai serta
              masukan anggota untuk agenda serikat berikutnya akan terhimpun di
              sini.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-12 lg:grid-cols-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#14532D]">
              Album Dokumentasi Resmi
            </h3>
            <div className="mt-4 divide-y divide-teal-900/10 border-y border-teal-900/10 bg-white px-5">
              {albums.map((album) => (
                <div
                  key={album.id}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="text-sm font-bold text-[#17252A]">
                      {album.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {album.statusLabel}
                    </p>
                  </div>
                  {album.linkUrl ? (
                    <a
                      href={album.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0284C7] hover:underline"
                    >
                      Buka Album
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400">
                      Menunggu Unggahan
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-[#14532D]">
              Survei Kepuasan & Masukan Anggota
            </h3>

            {sent ? (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-white p-6 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-[#15803D]" />
                <p className="mt-2 text-sm font-bold text-[#17252A]">
                  Terima kasih atas masukan berharga Anda!
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-3 text-xs font-bold text-[#0284C7] underline"
                >
                  Kirim masukan lain
                </button>
              </div>
            ) : (
              <form onSubmit={handleFeedback} className="mt-4 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Nama (Opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="Boleh dikosongkan"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0284C7]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Penilaian Acara
                    </label>
                    <div className="mt-2 flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="focus:outline-none"
                        >
                          <Star
                            className={`h-5 w-5 transition-colors ${
                              star <= rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Momen Paling Berkesan
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Pembagian doorprize & games pantai"
                    value={favorite}
                    onChange={(e) => setFavorite(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0284C7]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Saran untuk Kegiatan Serikat Berikutnya
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Tuliskan saran yang membangun..."
                    value={suggestion}
                    onChange={(e) => setSuggestion(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0284C7]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#15803D] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#166534]"
                >
                  Kirim Evaluasi Acara
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
