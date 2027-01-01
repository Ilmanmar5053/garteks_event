"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Search,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Maximize2,
  Bike,
  Car,
  Lock,
  CalendarClock,
  Download,
  Printer,
} from "lucide-react";
import {
  EventMeta,
  MemberSurvey,
  RegisteredMember,
} from "@/lib/event-data";
import { fetchSurveys, submitSurvey } from "@/lib/storage";
import {
  downloadTicketAsJpg,
  openTicketPdfPreview,
} from "@/lib/ticket-download";
import Reveal from "./Reveal";

function formatShortDateTime(val?: string): string {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function SurveyRsvpSection({
  registeredMembers,
  meta,
}: {
  registeredMembers: RegisteredMember[];
  meta: EventMeta;
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("");
  const [phoneWa, setPhoneWa] = useState("");
  const [attendance, setAttendance] = useState<"hadir" | "tidak_hadir">("hadir");
  const [absenceReason, setAbsenceReason] = useState("");
  const [familyCount, setFamilyCount] = useState(0);
  const [shirtSize, setShirtSize] = useState("L");
  const [transportMode, setTransportMode] = useState<"Motor" | "Mobil">("Motor");
  const [specialNotes, setSpecialNotes] = useState("");

  const [nikLookupStatus, setNikLookupStatus] = useState<
    "idle" | "found" | "not_found"
  >("idle");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<MemberSurvey | null>(
    null
  );
  const [ticketSaved, setTicketSaved] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const qrWrapRef = useRef<HTMLDivElement | null>(null);
  const autoDownloadedRef = useRef<string>("");

  useEffect(() => {
    if (
      !submittedTicket ||
      submittedTicket.attendance_status !== "hadir" ||
      autoDownloadedRef.current === submittedTicket.ticket_code
    ) {
      return;
    }
    const t = setTimeout(async () => {
      const svgEl = qrWrapRef.current?.querySelector("svg") ?? null;
      if (!svgEl) return;
      autoDownloadedRef.current = submittedTicket.ticket_code;
      const ok = await downloadTicketAsJpg(submittedTicket, meta, svgEl);
      if (ok) setTicketSaved(true);
    }, 350);
    return () => clearTimeout(t);
  }, [submittedTicket, meta]);

  const [searchQuery, setSearchQuery] = useState("");
  const [foundTicket, setFoundTicket] = useState<MemberSurvey | null>(null);
  const [searchNotFound, setSearchNotFound] = useState(false);

  // Registration window check (computed client-side after mount to satisfy prerender)
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(t);
  }, []);

  const startMs = meta.registrationStart
    ? new Date(meta.registrationStart).getTime()
    : 0;
  const endMs = meta.registrationEnd
    ? new Date(meta.registrationEnd).getTime()
    : Infinity;
  const isBeforeStart = nowMs !== null && startMs > 0 && nowMs < startMs;
  const isAfterEnd = nowMs !== null && endMs < Infinity && nowMs > endMs;
  const isFormActive = Boolean(meta.registrationOpen) && !isBeforeStart && !isAfterEnd;

  function handleNikChange(val: string) {
    setEmployeeId(val);
    setErrorMsg(null);
    const cleaned = val.trim().toLowerCase();
    if (!cleaned) {
      setFullName("");
      setDepartment("");
      setNikLookupStatus("idle");
      return;
    }

    const match = registeredMembers.find(
      (m) => m.nik.toLowerCase() === cleaned
    );
    if (match) {
      setFullName(match.full_name);
      setDepartment(match.department);
      if (match.phone_wa) {
        setPhoneWa(match.phone_wa);
      }
      setNikLookupStatus("found");
    } else {
      setFullName("");
      setDepartment("");
      setNikLookupStatus("not_found");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!isFormActive) {
      setErrorMsg("Pendaftaran sedang ditutup oleh panitia.");
      return;
    }

    const registeredMatch = registeredMembers.find(
      (m) => m.nik.toLowerCase() === employeeId.trim().toLowerCase()
    );
    if (!registeredMatch) {
      setErrorMsg("NIK tidak terdaftar di database anggota serikat.");
      return;
    }

    if (!phoneWa.trim()) {
      setErrorMsg("Mohon isi Nomor WhatsApp aktif.");
      return;
    }

    if (attendance === "tidak_hadir" && !absenceReason.trim()) {
      setErrorMsg("Alasan wajib diisi jika berhalangan hadir.");
      return;
    }

    const existingAll = await fetchSurveys();
    const alreadySubmitted = existingAll.find(
      (item) =>
        item.employee_id.toLowerCase() === registeredMatch.nik.toLowerCase()
    );
    if (alreadySubmitted) {
      setErrorMsg(
        `NIK ${registeredMatch.nik} sudah terdaftar (${alreadySubmitted.ticket_code}). Cek QR di panel samping.`
      );
      setFoundTicket(alreadySubmitted);
      return;
    }

    setSubmitting(true);
    const cleanNik = registeredMatch.nik.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const ticketCode = `GRT20-${cleanNik.slice(-4) || randomSuffix}-${randomSuffix}`;

    const { data, error } = await submitSurvey({
      employee_id: registeredMatch.nik.toUpperCase(),
      full_name: registeredMatch.full_name,
      department: registeredMatch.department,
      phone_wa: phoneWa.trim(),
      attendance_status: attendance,
      absence_reason: attendance === "tidak_hadir" ? absenceReason.trim() : "",
      family_count: attendance === "hadir" ? Number(familyCount) : 0,
      shirt_size: shirtSize,
      transport_mode: attendance === "hadir" ? transportMode : "Tidak Hadir",
      special_notes: specialNotes.trim(),
      ticket_code: ticketCode,
      is_checked_in: false,
    });

    setSubmitting(false);

    if (error || !data) {
      setErrorMsg(error ?? "Gagal menyimpan angket.");
      return;
    }

    setSubmittedTicket(data);
    setTicketSaved(data.attendance_status !== "hadir");
    setEmployeeId("");
    setFullName("");
    setDepartment("");
    setPhoneWa("");
    setAbsenceReason("");
    setSpecialNotes("");
    setNikLookupStatus("idle");
  }

  async function handleSearchTicket(e: React.FormEvent) {
    e.preventDefault();
    setSearchNotFound(false);
    setFoundTicket(null);

    const q = searchQuery.trim().toLowerCase();
    if (!q) return;

    const all = await fetchSurveys();
    const match = all.find(
      (item) =>
        item.ticket_code.toLowerCase() === q ||
        item.employee_id.toLowerCase() === q ||
        item.full_name.toLowerCase().includes(q)
    );

    if (match) {
      setFoundTicket(match);
    } else {
      setSearchNotFound(true);
    }
  }

  return (
    <section
      id="angket"
      className="border-t border-teal-900/10 bg-[#F0FDF4]/60 py-14"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-teal-900/15 pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight text-[#14532D] sm:text-2xl">
                Angket Peserta
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Masukkan NIK anggota terdaftar untuk mengisi konfirmasi
                kehadiran.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-teal-900/10 bg-white px-3 py-1.5 text-[11px] font-semibold shadow-sm">
              <CalendarClock className="h-3.5 w-3.5 text-[#0284C7]" />
              <span className="text-slate-600">
                {formatShortDateTime(meta.registrationStart)} –{" "}
                {formatShortDateTime(meta.registrationEnd)}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isFormActive
                    ? "bg-emerald-100 text-[#15803D]"
                    : "bg-red-100 text-[#DC1E25]"
                }`}
              >
                {isFormActive ? "Dibuka" : "Ditutup"}
              </span>
            </div>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Compact Animated Form */}
          <div className="lg:col-span-7">
            <Reveal delayMs={60}>
              {!isFormActive ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC1E25]">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h3 className="font-display mt-3 text-lg font-semibold text-[#17252A]">
                    {isBeforeStart
                      ? "Pendaftaran Belum Dibuka"
                      : isAfterEnd
                      ? "Batas Pendaftaran Berakhir"
                      : "Pendaftaran Ditutup Sementara"}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Jadwal pengisian: {formatShortDateTime(meta.registrationStart)}{" "}
                    s/d {formatShortDateTime(meta.registrationEnd)}.
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Peserta yang sudah terdaftar tetap dapat membuka QR di panel
                    Cek Tiket.
                  </p>
                </div>
              ) : submittedTicket ? (
                <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-[#15803D]" />
                  <h3 className="font-display mt-2 text-lg font-semibold text-[#14532D]">
                    Angket Tersimpan
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {submittedTicket.full_name} • {submittedTicket.department}
                  </p>

                  {submittedTicket.attendance_status === "hadir" ? (
                    <div className="mt-4 flex flex-col items-center">
                      <div className="mb-3 w-full rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-[#DC1E25]">
                        WAJIB UNDUH & SIMPAN: Tiket QR ini wajib ditunjukkan
                        saat Check-In dan penukaran hadiah Doorprize di lokasi!
                      </div>

                      <div
                        ref={qrWrapRef}
                        className="inline-flex flex-col items-center rounded-xl border-2 border-dashed border-teal-700/30 bg-[#FDFBF7] p-4"
                      >
                        <QRCodeSVG
                          value={submittedTicket.ticket_code}
                          size={180}
                          level="H"
                        />
                        <span className="mt-2 font-mono text-lg font-bold text-[#DC1E25]">
                          {submittedTicket.ticket_code}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          disabled={downloading}
                          onClick={async () => {
                            const svgEl =
                              qrWrapRef.current?.querySelector("svg") ?? null;
                            setDownloading(true);
                            const ok = await downloadTicketAsJpg(
                              submittedTicket,
                              meta,
                              svgEl
                            );
                            setDownloading(false);
                            if (ok) setTicketSaved(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#166534] disabled:opacity-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {downloading ? "Memproses..." : "Download JPG (Wajib)"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const svgEl =
                              qrWrapRef.current?.querySelector("svg") ?? null;
                            const ok = openTicketPdfPreview(
                              submittedTicket,
                              meta,
                              svgEl
                            );
                            if (ok) setTicketSaved(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#0033B8] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#002691]"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Download / Cetak PDF
                        </button>
                        <Link
                          href={`/tiket?kode=${encodeURIComponent(
                            submittedTicket.ticket_code
                          )}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#0284C7] bg-white px-4 py-2.5 text-xs font-semibold text-[#0284C7] hover:bg-sky-50"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          Full Layar HP
                        </Link>
                      </div>

                      {ticketSaved && (
                        <p className="mt-2.5 text-xs font-bold text-[#15803D]">
                          ✓ Tiket QR berhasil diunduh / disiapkan untuk disimpan!
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-600">
                      Alasan: <em>&ldquo;{submittedTicket.absence_reason}&rdquo;</em>
                    </p>
                  )}

                  <div className="mt-5">
                    <button
                      type="button"
                      disabled={!ticketSaved}
                      onClick={() => {
                        setSubmittedTicket(null);
                        setTicketSaved(false);
                      }}
                      className="rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                    >
                      {ticketSaved
                        ? "Selesai / Isi Angket Lain"
                        : "Download Tiket QR Dulu Sebelum Selesai"}
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="space-y-3.5 rounded-2xl border border-teal-900/10 bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-6"
                >
                  {errorMsg && (
                    <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#DC1E25]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {errorMsg}
                    </div>
                  )}

                  {/* Row 1: NIK + WA */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        NIK Anggota *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: YSN-0412"
                        value={employeeId}
                        onChange={(e) => handleNikChange(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-teal-900/20 bg-[#FDFBF7] px-3.5 py-2 font-mono text-sm font-semibold uppercase outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        No. WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="0812xxxxxxxx"
                        value={phoneWa}
                        onChange={(e) => setPhoneWa(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/15"
                      />
                    </div>
                  </div>

                  {/* Live NIK verification line */}
                  {nikLookupStatus === "found" && (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs text-[#15803D]">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <UserCheck className="h-4 w-4 shrink-0" />
                        {fullName} — {department}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold">
                        Terdaftar
                      </span>
                    </div>
                  )}
                  {nikLookupStatus === "not_found" && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC1E25]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      NIK tidak terdaftar di database anggota serikat.
                    </p>
                  )}

                  {/* Row 2: Kehadiran Toggle */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Kehadiran
                    </label>
                    <div className="mt-1 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAttendance("hadir")}
                        className={`rounded-xl border py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.98] ${
                          attendance === "hadir"
                            ? "border-[#15803D] bg-[#15803D] text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                        }`}
                      >
                        Ikut / Hadir
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttendance("tidak_hadir")}
                        className={`rounded-xl border py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.98] ${
                          attendance === "tidak_hadir"
                            ? "border-[#DC1E25] bg-[#DC1E25] text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-600 hover:border-red-300"
                        }`}
                      >
                        Tidak Ikut
                      </button>
                    </div>
                  </div>

                  {attendance === "tidak_hadir" ? (
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#DC1E25]">
                        Alasan Tidak Ikut *
                      </label>
                      <textarea
                        required
                        rows={2}
                        placeholder="Tuliskan alasan..."
                        value={absenceReason}
                        onChange={(e) => setAbsenceReason(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-red-300 bg-red-50/30 px-3.5 py-2 text-sm outline-none focus:border-[#DC1E25]"
                      />
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Keluarga Ikut
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={5}
                          value={familyCount}
                          onChange={(e) =>
                            setFamilyCount(Number(e.target.value))
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0284C7]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Kaos
                        </label>
                        <select
                          value={shirtSize}
                          onChange={(e) => setShirtSize(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0284C7]"
                        >
                          {["S", "M", "L", "XL", "XXL", "3XL", "4XL"].map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Transportasi
                        </label>
                        <div className="mt-1 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setTransportMode("Motor")}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-all duration-200 ${
                              transportMode === "Motor"
                                ? "border-[#15803D] bg-[#15803D] text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                            }`}
                          >
                            <Bike className="h-3.5 w-3.5" />
                            Motor
                          </button>
                          <button
                            type="button"
                            onClick={() => setTransportMode("Mobil")}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-all duration-200 ${
                              transportMode === "Mobil"
                                ? "border-[#0033B8] bg-[#0033B8] text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-600 hover:border-sky-300"
                            }`}
                          >
                            <Car className="h-3.5 w-3.5" />
                            Mobil
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Catatan (Opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="Alergi makanan / kebutuhan khusus"
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#0284C7]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || nikLookupStatus !== "found"}
                    className="nav-btn-glow w-full rounded-full bg-[#DC1E25] px-6 py-3 text-sm font-semibold text-white hover:bg-[#b8161c] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
                  >
                    {submitting
                      ? "Menyimpan..."
                      : nikLookupStatus !== "found"
                      ? "Masukkan NIK Terdaftar"
                      : "Kirim & Ambil QR Tiket"}
                  </button>
                </form>
              )}
            </Reveal>
          </div>

          {/* Cek Tiket QR */}
          <div className="lg:col-span-5">
            <Reveal delayMs={100}>
              <div className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-sm sm:p-6">
                <h3 className="font-display text-base font-semibold text-[#14532D]">
                  Cek Tiket QR
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Cari NIK, nama, atau kode tiket untuk menampilkan ulang QR.
                </p>

                <form onSubmit={handleSearchTicket} className="mt-3.5 flex gap-2">
                  <input
                    type="text"
                    placeholder="NIK / Nama / Kode..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-w-0 rounded-full border border-slate-300 bg-[#FDFBF7] px-4 py-2 text-sm outline-none focus:border-[#0284C7]"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
                  >
                    <Search className="h-3.5 w-3.5" />
                    Cek
                  </button>
                </form>

                {searchNotFound && (
                  <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-[#DC1E25]">
                    Data tiket tidak ditemukan.
                  </p>
                )}

                {foundTicket && (
                  <div className="mt-4 rounded-xl border border-teal-900/10 bg-[#FDFBF7] p-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                      <div>
                        <p className="text-sm font-semibold text-[#17252A]">
                          {foundTicket.full_name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {foundTicket.employee_id} • {foundTicket.department}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold ${
                          foundTicket.is_checked_in
                            ? "text-[#15803D]"
                            : "text-[#0284C7]"
                        }`}
                      >
                        {foundTicket.is_checked_in
                          ? "Check-In ✓"
                          : "Terdaftar"}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-4">
                      <QRCodeSVG value={foundTicket.ticket_code} size={78} />
                      <div className="text-xs">
                        <p className="font-mono text-sm font-bold text-[#DC1E25]">
                          {foundTicket.ticket_code}
                        </p>
                        <p className="mt-0.5 text-slate-600">
                          Kaos {foundTicket.shirt_size} • +{foundTicket.family_count}{" "}
                          kel. • {foundTicket.transport_mode}
                        </p>
                        <Link
                          href={`/tiket?kode=${encodeURIComponent(
                            foundTicket.ticket_code
                          )}`}
                          className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#0284C7] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0369A1]"
                        >
                          <Maximize2 className="h-3 w-3" />
                          Full Layar HP
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
