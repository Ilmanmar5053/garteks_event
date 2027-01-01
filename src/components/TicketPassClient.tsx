"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Printer,
  RefreshCw,
  Search,
  Check,
} from "lucide-react";
import { MemberSurvey } from "@/lib/event-data";
import { fetchSurveys } from "@/lib/storage";
import {
  downloadTicketAsJpg,
  openTicketPdfPreview,
} from "@/lib/ticket-download";
import { useMasterData } from "@/lib/useMasterData";

export default function TicketPassClient() {
  const searchParams = useSearchParams();
  const kodeParam = searchParams.get("kode") || "";
  const master = useMasterData();
  const activeLogo = master.eventMeta.anniversaryLogoUrl || "/logo-garteks.png";

  const [query, setQuery] = useState(kodeParam);
  const [ticket, setTicket] = useState<MemberSurvey | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const qrWrapRef = useRef<HTMLDivElement | null>(null);

  const lookup = useCallback(async (raw: string) => {
    const q = raw.trim().toLowerCase();
    if (!q) return;
    setLoading(true);
    setNotFound(false);
    const all = await fetchSurveys();
    const match = all.find(
      (item) =>
        item.ticket_code.toLowerCase() === q ||
        item.employee_id.toLowerCase() === q ||
        item.full_name.toLowerCase().includes(q)
    );
    setLoading(false);
    if (match) {
      setTicket(match);
    } else {
      setTicket(null);
      setNotFound(true);
    }
  }, []);

  useEffect(() => {
    if (kodeParam) {
      const t = setTimeout(() => {
        void lookup(kodeParam);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [kodeParam, lookup]);

  async function handleCopy() {
    if (!ticket) return;
    try {
      await navigator.clipboard.writeText(ticket.ticket_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors on non-https
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-gradient-to-b from-[#E0F2FE] via-[#F0FDF4] to-[#FDFBF7] px-4 py-4 sm:py-8">
      {/* Compact top bar */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between pb-3 print:hidden">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-teal-900/15 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-[#14532D] shadow-sm transition hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Beranda
        </Link>
        <span className="font-script text-lg font-bold text-[#0284C7]">
          E-Tiket Check-In
        </span>
      </div>

      {/* Main Fit-to-Page Phone Card */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        {ticket ? (
          <div className="overflow-hidden rounded-3xl border border-teal-900/10 bg-white shadow-lg">
            {/* Card Header */}
            <div className="flex items-center justify-between bg-[#14532D] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={activeLogo}
                  alt="Logo Acara"
                  className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-1"
                />
                <div className="min-w-0">
                  <p className="font-display truncate text-sm font-bold leading-tight">
                    {master.eventMeta.shortTitle}
                  </p>
                  <p className="truncate text-[11px] text-emerald-100">
                    {master.eventMeta.dateLabel}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                  ticket.is_checked_in
                    ? "bg-emerald-400 text-[#052e16]"
                    : "bg-sky-100 text-[#0369A1]"
                }`}
              >
                {ticket.is_checked_in ? "Hadir ✓" : "Siap Scan"}
              </span>
            </div>

            {/* Big QR Showcase */}
            <div className="flex flex-col items-center px-5 pb-4 pt-5 text-center">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Tunjukkan ke Panitia di Zona A
              </p>

              <div
                ref={qrWrapRef}
                className="mt-3 rounded-2xl border-2 border-dashed border-teal-900/20 bg-white p-4 shadow-inner"
              >
                <QRCodeSVG
                  value={ticket.ticket_code}
                  size={210}
                  level="H"
                  includeMargin={false}
                />
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#F0FDF4] px-4 py-1.5 font-mono text-lg font-extrabold tracking-wider text-[#DC1E25] transition hover:bg-emerald-100"
              >
                {ticket.ticket_code}
                {copied ? (
                  <Check className="h-4 w-4 text-[#15803D]" />
                ) : (
                  <Copy className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {/* Status Banner */}
              <div
                className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${
                  ticket.is_checked_in
                    ? "bg-emerald-50 text-[#15803D]"
                    : "bg-sky-50 text-[#0369A1]"
                }`}
              >
                {ticket.is_checked_in ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Absensi Berhasil — Kupon Doorprize Sah!
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4 shrink-0" />
                    Menunggu Scan Kamera Panitia
                  </>
                )}
              </div>
            </div>

            {/* Perforated Divider */}
            <div className="relative flex items-center">
              <div className="h-5 w-5 -translate-x-2.5 rounded-full bg-[#EBF7F0]" />
              <div className="flex-1 border-t-2 border-dashed border-slate-200" />
              <div className="h-5 w-5 translate-x-2.5 rounded-full bg-[#EBF7F0]" />
            </div>

            {/* Participant Details */}
            <div className="px-5 pb-5 pt-2">
              <h1 className="font-display text-center text-lg font-bold text-[#17252A]">
                {ticket.full_name}
              </h1>
              <p className="text-center text-xs font-semibold text-slate-500">
                {ticket.employee_id} • {ticket.department}
              </p>

              <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#FDFBF7] p-3 text-center text-xs">
                <div>
                  <dt className="text-[10px] font-bold uppercase text-slate-400">
                    Kaos
                  </dt>
                  <dd className="mt-0.5 font-extrabold text-[#14532D]">
                    {ticket.shirt_size}
                  </dd>
                </div>
                <div className="border-x border-slate-200">
                  <dt className="text-[10px] font-bold uppercase text-slate-400">
                    Keluarga
                  </dt>
                  <dd className="mt-0.5 font-extrabold text-[#14532D]">
                    +{ticket.family_count} Org
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase text-slate-400">
                    Status
                  </dt>
                  <dd className="mt-0.5 font-extrabold text-[#0284C7]">
                    {ticket.attendance_status === "hadir" ? "Hadir" : "Izin"}
                  </dd>
                </div>
              </dl>

              <p className="mt-2.5 text-center text-[11px] font-medium text-slate-500">
                Transportasi: {ticket.transport_mode}
              </p>

              {/* Actions */}
              <div className="mt-4 grid grid-cols-2 gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => {
                    const svgEl =
                      qrWrapRef.current?.querySelector("svg") ?? null;
                    void downloadTicketAsJpg(ticket, master.eventMeta, svgEl);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#15803D] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#166534]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Simpan JPG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const svgEl =
                      qrWrapRef.current?.querySelector("svg") ?? null;
                    openTicketPdfPreview(ticket, master.eventMeta, svgEl);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0033B8] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#002691]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Simpan PDF
                </button>
              </div>

              <button
                type="button"
                onClick={() => void lookup(ticket.ticket_code)}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 print:hidden"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                Refresh Status Check-In
              </button>

              <button
                type="button"
                onClick={() => {
                  setTicket(null);
                  setQuery("");
                }}
                className="mt-3 block w-full text-center text-xs font-bold text-[#0284C7] hover:underline print:hidden"
              >
                Cari Tiket Peserta Lain
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-md">
            <div className="flex flex-col items-center text-center">
              <img
                src={activeLogo}
                alt="Logo Acara"
                className="h-12 w-auto object-contain"
              />
              <h1 className="font-display mt-3 text-xl font-bold text-[#14532D]">
                Tampilkan Tiket QR Anda
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Masukkan <strong>NIK</strong> (contoh: <code>YSN-0412</code>),{" "}
                <strong>Nama</strong>, atau <strong>Kode Tiket</strong> untuk
                membuka QR Code layar penuh agar mudah di-scan panitia.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void lookup(query);
              }}
              className="mt-5 space-y-3"
            >
              <input
                type="text"
                placeholder="NIK / Nama / Kode Tiket..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-full border border-teal-900/20 bg-[#FDFBF7] px-4 py-3 text-center text-sm font-bold outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0284C7] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0369A1] disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                {loading ? "Mencari..." : "Buka Tiket QR"}
              </button>
            </form>

            {notFound && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-center text-xs font-semibold text-[#DC1E25]">
                Tiket tidak ditemukan. Pastikan sudah mengisi Angket RSVP di
                beranda.
              </p>
            )}

            <Link
              href="/#angket"
              className="mt-5 block text-center text-xs font-bold text-[#15803D] hover:underline"
            >
              Belum punya tiket? Isi Angket Kehadiran →
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
