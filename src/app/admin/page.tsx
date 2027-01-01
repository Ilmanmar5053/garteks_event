"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Printer,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  DEFAULT_MASTER_DATA,
  DoorprizeWinner,
  MemberSurvey,
  SiteMasterData,
} from "@/lib/event-data";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  addWinner,
  bulkToggleCheckIn,
  clearAllFeedback,
  clearAllOperationalData,
  clearAllSurveys,
  clearAllWinners,
  deleteWinner,
  fetchFeedback,
  fetchMasterData,
  fetchSurveys,
  fetchWinners,
  PostEventFeedback,
  toggleCheckIn,
  updateWinnerClaimStatus,
} from "@/lib/storage";
import {
  SHIRT_SIZES,
  computeShirtBreakdown,
  previewFullSurveyReport,
  previewMissingSurveyReport,
  previewShirtOrderReport,
} from "@/lib/pdf-reports";
import MasterDataEditor from "@/components/MasterDataEditor";
import DoorprizeSpinner from "@/components/DoorprizeSpinner";

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<
    "master" | "peserta" | "doorprize" | "evaluasi"
  >("master");
  const [masterData, setMasterData] =
    useState<SiteMasterData>(DEFAULT_MASTER_DATA);
  const [masterLoaded, setMasterLoaded] = useState(false);
  const [surveys, setSurveys] = useState<MemberSurvey[]>([]);
  const [winners, setWinners] = useState<DoorprizeWinner[]>([]);
  const [feedbackList, setFeedbackList] = useState<PostEventFeedback[]>([]);
  const [selectedPrizeId, setSelectedPrizeId] = useState(
    DEFAULT_MASTER_DATA.doorprizes[0].id
  );
  const [drawMessage, setDrawMessage] = useState<string | null>(null);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [checkinFilter, setCheckinFilter] = useState<
    "all" | "pending" | "checked"
  >("all");

  const loadAll = useCallback(async () => {
    const [m, s, w, f] = await Promise.all([
      fetchMasterData(),
      fetchSurveys(),
      fetchWinners(),
      fetchFeedback(),
    ]);
    setMasterData(m);
    setMasterLoaded(true);
    if (m.doorprizes.length > 0) {
      setSelectedPrizeId((prev) => prev || m.doorprizes[0].id);
    }
    setSurveys(s);
    setWinners(w);
    setFeedbackList(f);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          setUnlocked(true);
          void loadAll();
        }
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    const onSync = () => {
      if (unlocked) void loadAll();
    };
    window.addEventListener("garteks-data-updated", onSync);
    window.addEventListener("storage", onSync);
    window.addEventListener("focus", onSync);
    return () => {
      active = false;
      window.removeEventListener("garteks-data-updated", onSync);
      window.removeEventListener("storage", onSync);
      window.removeEventListener("focus", onSync);
    };
  }, [loadAll, unlocked]);

  async function handleClearSurveys() {
    if (!window.confirm("Hapus semua data peserta & riwayat check-in?")) return;
    await clearAllSurveys();
    setSurveys([]);
    setAdminNotice("Semua data peserta & riwayat check-in sudah dikosongkan.");
  }

  async function handleClearWinners() {
    if (!window.confirm("Hapus semua riwayat pemenang doorprize?")) return;
    await clearAllWinners();
    setWinners([]);
    setDrawMessage(null);
    setAdminNotice("Riwayat pemenang doorprize sudah dikosongkan.");
  }

  async function handleClearAllOperational() {
    if (
      !window.confirm(
        "Reset seluruh riwayat operasional (peserta, check-in, pemenang doorprize, dan evaluasi)?"
      )
    ) {
      return;
    }
    await clearAllOperationalData();
    setSurveys([]);
    setWinners([]);
    setDrawMessage(null);
    setAdminNotice(
      "Seluruh riwayat peserta, check-in, pemenang doorprize, dan evaluasi sudah dibersihkan."
    );
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    if (!usernameInput.trim() || !passwordInput) {
      setLoginError("Masukkan username dan password panitia.");
      return;
    }
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput,
        }),
      });
      if (res.ok) {
        setUnlocked(true);
        setPasswordInput("");
        void loadAll();
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setLoginError(data.error || "Username atau password salah.");
      }
    } catch {
      setLoginError("Gagal menghubungi server autentikasi.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth", { method: "DELETE" });
    setUnlocked(false);
    setUsernameInput("");
    setPasswordInput("");
  }

  async function handleToggleCheckIn(ticketCode: string, current: boolean) {
    const ok = await toggleCheckIn(ticketCode, !current);
    if (ok) {
      const checkedInAt = !current ? new Date().toISOString() : null;
      setSurveys((prev) =>
        prev.map((s) =>
          s.ticket_code === ticketCode
            ? { ...s, is_checked_in: !current, checked_in_at: checkedInAt }
            : s
        )
      );
    }
  }

  async function handleBulkCheckIn(codes: string[], nextState: boolean) {
    if (codes.length === 0) return;
    const label = nextState
      ? `Verifikasi massal ${codes.length} peserta menjadi Check-In • Hadir?`
      : `Batalkan status Check-In untuk ${codes.length} peserta terpilih?`;
    if (!window.confirm(label)) return;

    const ok = await bulkToggleCheckIn(codes, nextState);
    if (ok) {
      const codeSet = new Set(codes);
      const checkedInAt = nextState ? new Date().toISOString() : null;
      setSurveys((prev) =>
        prev.map((s) =>
          codeSet.has(s.ticket_code)
            ? { ...s, is_checked_in: nextState, checked_in_at: checkedInAt }
            : s
        )
      );
      setSelectedCodes([]);
      setAdminNotice(
        nextState
          ? `${codes.length} peserta berhasil diverifikasi massal (Check-In • Hadir).`
          : `Status Check-In ${codes.length} peserta dibatalkan.`
      );
    }
  }

  function handleExportCsv() {
    const headers = [
      "Kode Tiket",
      "NIK",
      "Nama Lengkap",
      "Departemen",
      "WhatsApp",
      "Kehadiran",
      "Jumlah Keluarga",
      "Ukuran Kaos",
      "Transportasi",
      "Check-In",
    ];
    const rows = surveys.map((s) => [
      s.ticket_code,
      s.employee_id,
      `"${s.full_name}"`,
      `"${s.department}"`,
      s.phone_wa,
      s.attendance_status,
      s.family_count,
      s.shirt_size,
      `"${s.transport_mode}"`,
      s.is_checked_in ? "Sudah" : "Belum",
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rekap-peserta-anniv-20-garteks.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleClaimToggle(w: DoorprizeWinner) {
    if (!w.id) return;
    const next =
      w.claim_status === "Sudah Diambil"
        ? "Menunggu Pengambilan"
        : "Sudah Diambil";
    const ok = await updateWinnerClaimStatus(w.id, next);
    if (ok) {
      setWinners((prev) =>
        prev.map((item) =>
          item.id === w.id ? { ...item, claim_status: next } : item
        )
      );
      setAdminNotice(
        next === "Sudah Diambil"
          ? `Hadiah ${w.doorprize_name} atas nama ${w.winner_name} dikonfirmasi SUDAH DIAMBIL.`
          : `Status pengambilan hadiah ${w.winner_name} dikembalikan ke Menunggu Pengambilan.`
      );
    }
  }

  async function handleDeleteWinner(w: DoorprizeWinner) {
    if (!w.id) return;
    const ok = await deleteWinner(w.id);
    if (ok) {
      setWinners((prev) => prev.filter((item) => item.id !== w.id));
    }
  }

  function handleExportWinnersExcel() {
    if (winners.length === 0) return;
    const rows = winners.map((w, idx) => {
      const member = surveys.find((s) => s.ticket_code === w.ticket_code);
      return {
        No: idx + 1,
        "Kode Tiket": w.ticket_code,
        NIK: member?.employee_id || "-",
        "Nama Pemenang": w.winner_name,
        Departemen: w.winner_department,
        Hadiah: w.doorprize_name,
        "Status Pengambilan": w.claim_status,
        "Waktu Undian": w.drawn_at
          ? new Date(w.drawn_at).toLocaleString("id-ID")
          : "-",
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pemenang_Doorprize");
    XLSX.writeFile(wb, "daftar-pemenang-doorprize-garteks.xlsx");
  }

  function handlePrintWinnersReport() {
    if (winners.length === 0) return;
    const ketua =
      masterData.committee.find(
        (c) =>
          c.role.toLowerCase().includes("ketua") &&
          !c.role.toLowerCase().includes("penasehat")
      )?.name ||
      masterData.committee.find((c) => c.level === "ketua")?.name ||
      "______________________";
    const sekretaris =
      masterData.committee.find((c) =>
        c.role.toLowerCase().includes("sekretaris")
      )?.name || "______________________";
    const koordDoorprize =
      masterData.committee.find((c) =>
        c.role.toLowerCase().includes("doorprize")
      )?.name || "______________________";

    const rowsHtml = winners
      .map((w, idx) => {
        const member = surveys.find((s) => s.ticket_code === w.ticket_code);
        return `
          <tr>
            <td style="text-align:center">${idx + 1}</td>
            <td style="font-family:monospace;font-weight:700">${w.ticket_code}</td>
            <td>${member?.employee_id || "-"}</td>
            <td><strong>${w.winner_name}</strong></td>
            <td>${w.winner_department}</td>
            <td>${w.doorprize_name}</td>
            <td style="text-align:center">${w.claim_status}</td>
            <td style="height:34px"></td>
          </tr>`;
      })
      .join("");

    const printedAt = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Berita Acara Pemenang Doorprize - ${masterData.eventMeta.shortTitle}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111827; margin: 28px; font-size: 12px; }
    .header { text-align: center; border-bottom: 2px solid #14532D; padding-bottom: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 16px; color: #14532D; text-transform: uppercase; letter-spacing: 0.5px; }
    .header p { margin: 4px 0 0; font-size: 12px; color: #374151; }
    .meta { margin-bottom: 14px; font-size: 11.5px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #374151; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
    th { background: #F0FDF4; color: #14532D; text-transform: uppercase; font-size: 10px; }
    .signatures { margin-top: 36px; display: flex; justify-content: space-between; text-align: center; page-break-inside: avoid; }
    .sig-box { width: 30%; font-size: 11.5px; }
    .sig-space { height: 64px; }
    .sig-name { font-weight: bold; text-decoration: underline; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>Berita Acara & Daftar Sah Pemenang Doorprize</h1>
    <p><strong>${masterData.eventMeta.title}</strong></p>
    <p>${masterData.eventMeta.dateLabel} • ${masterData.eventMeta.venueName}</p>
  </div>
  <div class="meta">
    <div>Total Pemenang Tercatat: <strong>${winners.length} Orang</strong></div>
    <div>Tanggal Cetak Dokumen: <strong>${printedAt}</strong></div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:32px">No</th>
        <th style="width:110px">Kode Tiket</th>
        <th style="width:82px">NIK</th>
        <th>Nama Pemenang</th>
        <th>Departemen</th>
        <th>Hadiah Doorprize</th>
        <th style="width:110px">Status</th>
        <th style="width:90px">Tanda Tangan</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <p style="margin-top:16px;font-size:11px;color:#374151">
    Demikian daftar pemenang doorprize ini dibuat dengan sebenar-benarnya sesuai hasil pengundian resmi panitia pelaksana untuk dapat dipergunakan sebagaimana mestinya.
  </p>
  <div class="signatures">
    <div class="sig-box">
      <div>Koordinator Doorprize,</div>
      <div class="sig-space"></div>
      <div class="sig-name">${koordDoorprize}</div>
    </div>
    <div class="sig-box">
      <div>Sekretaris Panitia,</div>
      <div class="sig-space"></div>
      <div class="sig-name">${sekretaris}</div>
    </div>
    <div class="sig-box">
      <div>Mengetahui & Mengesahkan,<br/>Ketua Panitia Pelaksana</div>
      <div class="sig-space"></div>
      <div class="sig-name">${ketua}</div>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

    const win = window.open("", "_blank", "width=1024,height=720");
    if (!win) {
      setAdminNotice(
        "Pop-up cetak diblokir browser. Izinkan pop-up untuk mencetak Berita Acara."
      );
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-sm font-medium text-slate-500">
        Memeriksa sesi panitia...
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src="/logo-garteks.png"
              alt="Logo Garteks"
              className="h-10 w-auto object-contain"
            />
            <Lock className="h-5 w-5 text-[#0033B8]" />
          </div>
          <h1 className="mt-5 text-xl font-bold text-[#111318]">
            Login Portal Panitia
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Akses terbatas khusus pengurus & panitia resmi menggunakan username
            dan password.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Username
              </label>
              <input
                type="text"
                autoComplete="username"
                placeholder="Masukkan username..."
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[#0033B8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan password..."
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 pr-10 text-sm outline-none focus:border-[#0033B8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Tampilkan password"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="text-xs font-medium text-[#DC1E25]">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-lg bg-gradient-to-r from-[#0033B8] to-[#DC1E25] py-2.5 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              {loggingIn ? "Memverifikasi..." : "Masuk Portal Panitia"}
            </button>
          </form>

          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#111318]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Portal Peserta
          </Link>
        </div>
      </div>
    );
  }

  const totalHadir = surveys.filter(
    (s) => s.attendance_status === "hadir"
  ).length;
  const totalCheckedIn = surveys.filter((s) => s.is_checked_in).length;
  const totalKeluarga = surveys.reduce(
    (acc, s) => acc + (s.attendance_status === "hadir" ? s.family_count : 0),
    0
  );
  const { counts: shirtCounts, totalShirts } = computeShirtBreakdown(surveys);

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-16">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-base font-extrabold text-[#111318]">
                Portal Admin Panitia — Garteks PT Yasunaga
              </h1>
              <p className="text-xs text-slate-500">
                Data Master Konten Web, Rekap Angket & Undian Doorprize
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isSupabaseConfigured
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              {isSupabaseConfigured
                ? "Supabase Cloud Aktif"
                : "Mode Demo Lokal"}
            </span>
            <Link
              href="/scan"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC1E25] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#b8161c]"
            >
              <Camera className="h-3.5 w-3.5" />
              Scan QR (HP)
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#111318] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0033B8]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Keluar dari Portal Panitia"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>

        {/* Main Admin Tabs — clean crisp button tabs */}
        <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 pb-3 pt-1 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveTab("master")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              activeTab === "master"
                ? "bg-[#14532D] text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Data Master Web
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("peserta")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              activeTab === "peserta"
                ? "bg-[#0284C7] text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Peserta & Check-In ({surveys.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("doorprize")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              activeTab === "doorprize"
                ? "bg-[#DC1E25] text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Undian Doorprize ({winners.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("evaluasi")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              activeTab === "evaluasi"
                ? "bg-[#0F766E] text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Evaluasi ({feedbackList.length})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 sm:px-6 lg:px-8">
        {adminNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
            {adminNotice}
          </div>
        )}

        {activeTab === "master" &&
          (masterLoaded ? (
            <MasterDataEditor
              key="master-loaded"
              initialData={masterData}
              onSaved={(next) => setMasterData(next)}
            />
          ) : (
            <div className="rounded-2xl border border-teal-900/10 bg-white p-8 text-center text-sm text-slate-500">
              Memuat Data Master tersimpan...
            </div>
          ))}

        {activeTab === "peserta" && (
          <div className="space-y-4">
            {/* Compact Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!previewFullSurveyReport(surveys, masterData)) {
                      setAdminNotice(
                        "Pop-up diblokir browser. Izinkan pop-up untuk membuka PDF Preview."
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0033B8] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#002691]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Preview Laporan Angket Full (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!previewShirtOrderReport(surveys, masterData)) {
                      setAdminNotice(
                        "Pop-up diblokir browser. Izinkan pop-up untuk membuka PDF Preview."
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#166534]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Berita Acara Kaos (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!previewMissingSurveyReport(surveys, masterData)) {
                      setAdminNotice(
                        "Pop-up diblokir browser. Izinkan pop-up untuk membuka PDF Preview."
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC1E25] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#b8161c]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Belum Isi Angket (PDF)
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadAll()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearSurveys()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-[#DC1E25] hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Peserta
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearAllOperational()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC1E25] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#b8161c]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Reset Semua
                </button>
              </div>
            </div>

            {/* Compact Stats Row + Rekap Ukuran Kaos */}
            <div className="grid gap-3 lg:grid-cols-12">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-6">
                {[
                  { label: "Total Pengisi", val: surveys.length },
                  { label: "Hadir", val: totalHadir },
                  { label: "Check-In", val: totalCheckedIn },
                  { label: "+Keluarga", val: totalKeluarga },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-center"
                  >
                    <p className="font-mono text-2xl font-bold text-[#14532D]">
                      {stat.val}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-teal-900/10 bg-[#F0FDF4]/60 px-4 py-2.5 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#14532D]">
                    Rekap Pemesanan Kaos
                  </span>
                  <span className="font-mono text-xs font-bold text-[#0033B8]">
                    Total: {totalShirts} Pcs
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-7 gap-1.5 text-center">
                  {SHIRT_SIZES.map((sz) => (
                    <div
                      key={sz}
                      className="rounded-lg border border-teal-900/10 bg-white py-1"
                    >
                      <p className="font-mono text-sm font-bold text-[#14532D]">
                        {shirtCounts[sz] || 0}
                      </p>
                      <p className="text-[9px] font-bold text-slate-500">
                        {sz}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tabel Peserta & Verifikasi Check-In Massal */}
            {(() => {
              const hadirSurveys = surveys.filter(
                (s) => s.attendance_status === "hadir"
              );
              const pendingCodes = hadirSurveys
                .filter((s) => !s.is_checked_in)
                .map((s) => s.ticket_code);
              const visibleSurveys = surveys.filter((s) => {
                if (checkinFilter === "pending")
                  return s.attendance_status === "hadir" && !s.is_checked_in;
                if (checkinFilter === "checked") return s.is_checked_in;
                return true;
              });
              const selectableVisible = visibleSurveys
                .filter((s) => s.attendance_status === "hadir")
                .map((s) => s.ticket_code);
              const allVisibleSelected =
                selectableVisible.length > 0 &&
                selectableVisible.every((c) => selectedCodes.includes(c));

              return (
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-[#111318]">
                        Daftar Peserta & Verifikasi Check-In Hari-H
                      </h2>
                      <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-[11px] font-bold">
                        {(
                          [
                            ["all", `Semua (${surveys.length})`],
                            ["pending", `Belum Scan (${pendingCodes.length})`],
                            ["checked", `Terverifikasi (${totalCheckedIn})`],
                          ] as const
                        ).map(([id, lbl]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setCheckinFilter(id)}
                            className={`rounded-full px-2.5 py-1 transition ${
                              checkinFilter === id
                                ? "bg-white text-[#14532D] shadow-sm"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {selectedCodes.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void handleBulkCheckIn(selectedCodes, true)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#166534]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verifikasi Terpilih ({selectedCodes.length})
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleBulkCheckIn(selectedCodes, false)
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                          >
                            Batal Terpilih
                          </button>
                        </>
                      )}
                      {pendingCodes.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleBulkCheckIn(pendingCodes, true)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0033B8] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#002691]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verifikasi Semua Belum Scan ({pendingCodes.length})
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th className="w-9 py-2.5 pr-2">
                            <input
                              type="checkbox"
                              checked={allVisibleSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedCodes(
                                    Array.from(
                                      new Set([
                                        ...selectedCodes,
                                        ...selectableVisible,
                                      ])
                                    )
                                  );
                                } else {
                                  setSelectedCodes(
                                    selectedCodes.filter(
                                      (c) => !selectableVisible.includes(c)
                                    )
                                  );
                                }
                              }}
                              aria-label="Pilih semua peserta"
                              className="h-4 w-4 accent-[#15803D]"
                            />
                          </th>
                          <th className="py-2.5 pr-4">Kode Tiket</th>
                          <th className="py-2.5 pr-4">NIK & Nama</th>
                          <th className="py-2.5 pr-4">Departemen</th>
                          <th className="py-2.5 pr-4">Kaos / Kel.</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Aksi Check-In</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleSurveys.map((s) => (
                          <tr
                            key={s.ticket_code}
                            className={
                              selectedCodes.includes(s.ticket_code)
                                ? "bg-emerald-50/40"
                                : ""
                            }
                          >
                            <td className="py-2.5 pr-2">
                              {s.attendance_status === "hadir" && (
                                <input
                                  type="checkbox"
                                  checked={selectedCodes.includes(
                                    s.ticket_code
                                  )}
                                  onChange={(e) => {
                                    setSelectedCodes((prev) =>
                                      e.target.checked
                                        ? [...prev, s.ticket_code]
                                        : prev.filter(
                                            (c) => c !== s.ticket_code
                                          )
                                    );
                                  }}
                                  aria-label={`Pilih ${s.full_name}`}
                                  className="h-4 w-4 accent-[#15803D]"
                                />
                              )}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-xs font-bold text-[#0284C7]">
                              {s.ticket_code}
                            </td>
                            <td className="py-2.5 pr-4">
                              <p className="font-semibold text-[#111318]">
                                {s.full_name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {s.employee_id} • {s.phone_wa}
                              </p>
                            </td>
                            <td className="py-2.5 pr-4 text-xs text-slate-700">
                              {s.department}
                            </td>
                            <td className="py-2.5 pr-4 text-xs text-slate-700">
                              {s.shirt_size} / +{s.family_count}
                            </td>
                            <td className="py-2.5 pr-4 text-xs">
                              {s.is_checked_in ? (
                                <div>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Check-In • Hadir
                                  </span>
                                  {s.checked_in_at && (
                                    <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                                      {new Date(
                                        s.checked_in_at
                                      ).toLocaleTimeString("id-ID", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        second: "2-digit",
                                      })}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <span
                                  className={`font-semibold ${
                                    s.attendance_status === "hadir"
                                      ? "text-sky-700"
                                      : "text-slate-500"
                                  }`}
                                >
                                  {s.attendance_status === "hadir"
                                    ? "Terdaftar (Belum Scan)"
                                    : "Tidak Hadir"}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 text-right">
                              {s.attendance_status === "hadir" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleCheckIn(
                                      s.ticket_code,
                                      s.is_checked_in
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                                    s.is_checked_in
                                      ? "bg-emerald-600 text-white"
                                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {s.is_checked_in
                                    ? "Terverifikasi"
                                    : "Check-In"}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {activeTab === "doorprize" && (
          <div className="space-y-4">
            {/* Undian Doorprize Interaktif (Compact 2-Column) */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-[#14532D]">
                  Undian Doorprize Acak (Khusus Peserta Check-In)
                </h2>
                <button
                  type="button"
                  onClick={() => void handleClearWinners()}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear Pemenang
                </button>
              </div>

              <DoorprizeSpinner
                eligibleMembers={surveys.filter(
                  (s) => s.attendance_status === "hadir" && s.is_checked_in
                )}
                doorprizes={masterData.doorprizes}
                existingWinners={winners}
                selectedPrizeId={selectedPrizeId}
                onSelectPrizeId={setSelectedPrizeId}
                onWinnerDrawn={async (member, prize) => {
                  const created = await addWinner({
                    doorprize_id: prize.id,
                    doorprize_name: prize.name,
                    ticket_code: member.ticket_code,
                    winner_name: member.full_name,
                    winner_department: member.department,
                    claim_status: "Sudah Diambil",
                  });
                  if (created) {
                    setWinners((prev) => [created, ...prev]);
                    setDrawMessage(
                      `Sah & Diambil: ${member.full_name} (${member.ticket_code}) memenangkan ${prize.name}`
                    );
                  }
                }}
              />

              {drawMessage && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
                  {drawMessage}
                </div>
              )}

              {winners.length > 0 && (
                <div className="mt-5 border-t border-slate-200 pt-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-500">
                      Klik{" "}
                      <strong className="text-[#15803D]">
                        Konfirmasi Sudah Diambil
                      </strong>{" "}
                      setelah pemenang menerima hadiah.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportWinnersExcel}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D] bg-white px-3 py-1.5 text-xs font-bold text-[#15803D] hover:bg-emerald-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Excel
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintWinnersReport}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#166534]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Cetak Berita Acara
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#FDFBF7] px-4">
                    {winners.map((w) => {
                      const claimed = w.claim_status === "Sudah Diambil";
                      return (
                        <div
                          key={w.id ?? w.ticket_code}
                          className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#0284C7]">
                                {w.ticket_code}
                              </span>
                              <span className="font-bold text-[#17252A]">
                                {w.winner_name}
                              </span>
                              <span className="text-xs text-slate-500">
                                ({w.winner_department})
                              </span>
                            </div>
                            <span className="block text-xs text-slate-600">
                              Hadiah: <strong>{w.doorprize_name}</strong>
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                claimed
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {claimed
                                ? "✓ Sudah Diambil"
                                : "Menunggu Pengambilan"}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleClaimToggle(w)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                claimed
                                  ? "border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                                  : "bg-[#15803D] text-white hover:bg-[#166534]"
                              }`}
                            >
                              {claimed
                                ? "Batalkan"
                                : "Konfirmasi Sudah Diambil"}
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDeleteWinner(w)}
                              title="Hapus baris pemenang ini"
                              className="rounded-lg border border-red-200 bg-white p-1.5 text-[#DC1E25] hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {activeTab === "evaluasi" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-sm font-bold text-[#14532D]">
                  Hasil Survei & Evaluasi Anggota
                </h2>
                {feedbackList.length > 0 && (
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800">
                    ★ Rata-rata:{" "}
                    {(
                      feedbackList.reduce((acc, f) => acc + f.rating, 0) /
                      feedbackList.length
                    ).toFixed(1)}{" "}
                    / 5 ({feedbackList.length} masukan)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (feedbackList.length === 0) return;
                    const rows = feedbackList.map((f, i) => ({
                      No: i + 1,
                      Nama: f.member_name || "Anonim",
                      "Rating (1-5)": f.rating,
                      "Momen Berkesan": f.favorite_moment || "-",
                      Saran: f.suggestion || "-",
                      Waktu: f.created_at
                        ? new Date(f.created_at).toLocaleString("id-ID")
                        : "-",
                    }));
                    const ws = XLSX.utils.json_to_sheet(rows);
                    const wb = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(wb, ws, "Evaluasi");
                    XLSX.writeFile(wb, "evaluasi-acara-garteks-20.xlsx");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D] bg-white px-3 py-1.5 text-xs font-bold text-[#15803D] hover:bg-emerald-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Excel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (
                      !window.confirm("Hapus semua data evaluasi/masukan anggota?")
                    )
                      return;
                    await clearAllFeedback();
                    setFeedbackList([]);
                    setAdminNotice("Semua data evaluasi berhasil dihapus.");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-[#DC1E25] hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Evaluasi
                </button>
              </div>
            </div>

            {feedbackList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
                Belum ada masukan evaluasi dari anggota.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-5">
                {feedbackList.map((f, idx) => (
                  <div key={f.id ?? idx} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#17252A]">
                          {f.member_name || "Anonim"}
                        </span>
                        <span className="text-xs font-bold text-amber-500">
                          {"★".repeat(f.rating)}
                          {"☆".repeat(Math.max(0, 5 - f.rating))}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {f.created_at
                          ? new Date(f.created_at).toLocaleString("id-ID")
                          : "-"}
                      </span>
                    </div>
                    {f.favorite_moment && (
                      <p className="mt-1 text-xs text-slate-700">
                        <strong className="text-[#14532D]">
                          Momen Berkesan:
                        </strong>{" "}
                        {f.favorite_moment}
                      </p>
                    )}
                    {f.suggestion && (
                      <p className="mt-1 text-xs text-slate-600">
                        <strong className="text-[#0284C7]">Saran:</strong>{" "}
                        {f.suggestion}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
