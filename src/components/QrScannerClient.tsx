"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Html5Qrcode } from "html5-qrcode";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Lock,
  Search,
  Eye,
  EyeOff,
} from "lucide-react";
import { MemberSurvey } from "@/lib/event-data";
import { fetchSurveys, toggleCheckIn } from "@/lib/storage";

type ScanResult =
  | { type: "success"; member: MemberSurvey; time: string }
  | { type: "already"; member: MemberSurvey; time: string }
  | { type: "absent"; member: MemberSurvey; time: string }
  | { type: "not_found"; code: string; time: string };

function playFeedbackBeep(kind: "ok" | "warn" | "err") {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(kind === "ok" ? 120 : [80, 60, 80]);
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = kind === "ok" ? 880 : kind === "warn" ? 520 : 260;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {
    // ignore audio failures
  }
}

export default function QrScannerClient() {
  const [unlocked, setUnlocked] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [surveys, setSurveys] = useState<MemberSurvey[]>([]);
  const [scanning, setScanning] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState("");
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const cooldownRef = useRef<string>("");
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadSurveys = useCallback(async () => {
    const data = await fetchSurveys();
    setSurveys(data);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          setUnlocked(true);
          void loadSurveys();
        }
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, [loadSurveys]);

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    if (inst) {
      try {
        if (inst.isScanning) {
          await inst.stop();
        }
        await inst.clear();
      } catch {
        // ignore stop errors
      }
      scannerRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
      void stopCamera();
    };
  }, [stopCamera]);

  const processCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      if (cooldownRef.current === code) return;
      cooldownRef.current = code;
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = setTimeout(() => {
        cooldownRef.current = "";
      }, 2500);

      const nowStr = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      const latest = await fetchSurveys();
      const q = code.toLowerCase();
      const found = latest.find(
        (m) =>
          m.ticket_code.toLowerCase() === q ||
          m.employee_id.toLowerCase() === q ||
          m.full_name.toLowerCase() === q
      );

      if (!found) {
        const res: ScanResult = { type: "not_found", code, time: nowStr };
        playFeedbackBeep("err");
        setLastResult(res);
        setHistory((prev) => [res, ...prev.slice(0, 14)]);
        setSurveys(latest);
        return;
      }

      if (found.attendance_status !== "hadir") {
        const res: ScanResult = { type: "absent", member: found, time: nowStr };
        playFeedbackBeep("err");
        setLastResult(res);
        setHistory((prev) => [res, ...prev.slice(0, 14)]);
        setSurveys(latest);
        return;
      }

      if (found.is_checked_in) {
        const res: ScanResult = {
          type: "already",
          member: found,
          time: nowStr,
        };
        playFeedbackBeep("warn");
        setLastResult(res);
        setHistory((prev) => [res, ...prev.slice(0, 14)]);
        setSurveys(latest);
        return;
      }

      const ok = await toggleCheckIn(found.ticket_code, true);
      if (ok) {
        const updatedMember = { ...found, is_checked_in: true };
        const res: ScanResult = {
          type: "success",
          member: updatedMember,
          time: nowStr,
        };
        playFeedbackBeep("ok");
        setLastResult(res);
        setHistory((prev) => [res, ...prev.slice(0, 14)]);
        setSurveys(
          latest.map((m) =>
            m.ticket_code === found.ticket_code ? updatedMember : m
          )
        );
      }
    },
    []
  );

  async function startCamera() {
    setCamError(null);
    await stopCamera();

    try {
      const html5Qr = new Html5Qrcode("qr-reader-region");
      scannerRef.current = html5Qr;
      setScanning(true);

      await html5Qr.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 220, height: 220 },
          aspectRatio: 1,
        },
        (decodedText) => {
          void processCode(decodedText);
        },
        () => {
          // ignore per-frame scan misses
        }
      );
    } catch {
      setScanning(false);
      scannerRef.current = null;
      setCamError(
        "Kamera tidak dapat diakses. Pastikan izin kamera aktif (HTTPS / localhost) atau gunakan kolom input manual di bawah."
      );
    }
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
        void loadSurveys();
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

  if (authChecking) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#FDFBF7] text-sm font-medium text-slate-500">
        Memeriksa sesi panitia...
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-b from-[#E0F2FE] via-[#F0FDF4] to-[#FDFBF7] px-4">
        <div className="w-full max-w-sm rounded-3xl border border-teal-900/10 bg-white p-6 shadow-md">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14532D] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display mt-4 text-xl font-bold text-[#14532D]">
            Login Scanner Panitia
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Masuk dengan username dan password panitia untuk membuka kamera scan
            QR absensi.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <input
              type="text"
              autoComplete="username"
              placeholder="Username panitia..."
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[#15803D]"
            />
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Password panitia..."
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full rounded-full border border-slate-300 px-4 py-2.5 pr-10 text-sm outline-none focus:border-[#15803D]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Tampilkan password"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {loginError && (
              <p className="text-center text-xs font-semibold text-[#DC1E25]">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-gradient-to-r from-[#0033B8] to-[#DC1E25] py-3 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              {loggingIn ? "Memverifikasi..." : "Buka Scanner Panitia"}
            </button>
          </form>

          <Link
            href="/admin"
            className="mt-5 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#14532D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Portal Admin
          </Link>
        </div>
      </div>
    );
  }

  const totalHadir = surveys.filter((s) => s.attendance_status === "hadir").length;
  const totalCheckedIn = surveys.filter(
    (s) => s.attendance_status === "hadir" && s.is_checked_in
  ).length;
  const belumCheckIn = Math.max(0, totalHadir - totalCheckedIn);

  return (
    <div className="min-h-[100dvh] bg-[#FDFBF7] pb-10">
      {/* Compact Sticky Mobile Header */}
      <header className="sticky top-0 z-30 border-b border-teal-900/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Admin
          </Link>
          <span className="font-display text-sm font-bold text-[#14532D]">
            Scan QR Check-In
          </span>
          <Link
            href="/tiket"
            className="rounded-full bg-[#0284C7]/10 px-3 py-1.5 text-[11px] font-bold text-[#0284C7]"
          >
            Sisi Peserta
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-5 px-4 pt-4">
        {/* Live Counters */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl border border-teal-900/10 bg-white py-3 shadow-sm">
            <p className="font-display text-2xl font-bold text-[#17252A]">
              {totalHadir}
            </p>
            <p className="text-[10px] font-bold uppercase text-slate-500">
              Target Hadir
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 py-3 shadow-sm">
            <p className="font-display text-2xl font-bold text-[#15803D]">
              {totalCheckedIn}
            </p>
            <p className="text-[10px] font-bold uppercase text-[#15803D]">
              Sudah Hadir
            </p>
          </div>
          <div className="rounded-2xl border border-sky-200 bg-sky-50 py-3 shadow-sm">
            <p className="font-display text-2xl font-bold text-[#0284C7]">
              {belumCheckIn}
            </p>
            <p className="text-[10px] font-bold uppercase text-[#0284C7]">
              Belum Scan
            </p>
          </div>
        </div>

        {/* Camera Scanner Box */}
        <div className="overflow-hidden rounded-3xl border border-teal-900/10 bg-white p-4 shadow-sm">
          <div
            id="qr-reader-region"
            className="mx-auto w-full max-w-[320px] overflow-hidden rounded-2xl bg-slate-950"
            style={{ minHeight: scanning ? 280 : 160 }}
          />

          {!scanning && !camError && (
            <p className="mt-2 text-center text-xs text-slate-500">
              Tekan tombol di bawah untuk mengaktifkan kamera belakang HP dan
              arahkan ke QR Code peserta.
            </p>
          )}

          {camError && (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-900">
              {camError}
            </p>
          )}

          <div className="mt-4 flex gap-2">
            {!scanning ? (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#15803D] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#166534]"
              >
                <Camera className="h-4 w-4" />
                Mulai Kamera Scan
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void stopCamera()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#DC1E25] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#b8161c]"
              >
                <CameraOff className="h-4 w-4" />
                Hentikan Kamera
              </button>
            )}
          </div>
        </div>

        {/* Instant Verification Result */}
        {lastResult && (
          <div
            className={`rounded-2xl border p-4 shadow-sm transition-all ${
              lastResult.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : lastResult.type === "already"
                ? "border-sky-300 bg-sky-50 text-sky-950"
                : "border-red-300 bg-red-50 text-red-950"
            }`}
          >
            <div className="flex items-start gap-3">
              {lastResult.type === "success" && (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" />
              )}
              {lastResult.type === "already" && (
                <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#0284C7]" />
              )}
              {(lastResult.type === "not_found" ||
                lastResult.type === "absent") && (
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#DC1E25]" />
              )}

              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold uppercase tracking-wider">
                  {lastResult.type === "success" && "Check-In Berhasil!"}
                  {lastResult.type === "already" && "Sudah Check-In Sebelumnya"}
                  {lastResult.type === "absent" && "Status Peserta: Tidak Hadir"}
                  {lastResult.type === "not_found" && "Kode Tiket Tidak Ditemukan"}
                </p>

                {lastResult.type === "not_found" ? (
                  <p className="mt-1 font-mono text-sm font-bold">
                    {lastResult.code}
                  </p>
                ) : (
                  <>
                    <p className="font-display mt-0.5 text-base font-bold">
                      {lastResult.member.full_name}
                    </p>
                    <p className="text-xs opacity-80">
                      {lastResult.member.ticket_code} •{" "}
                      {lastResult.member.employee_id} •{" "}
                      {lastResult.member.department}
                    </p>
                    <p className="mt-1 text-xs font-semibold">
                      Kaos: {lastResult.member.shirt_size} • Keluarga: +
                      {lastResult.member.family_count} •{" "}
                      {lastResult.member.transport_mode}
                    </p>
                  </>
                )}
              </div>
              <span className="shrink-0 font-mono text-[10px] opacity-60">
                {lastResult.time}
              </span>
            </div>
          </div>
        )}

        {/* Manual Input Fallback */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void processCode(manualInput);
            setManualInput("");
          }}
          className="rounded-2xl border border-teal-900/10 bg-white p-4 shadow-sm"
        >
          <label className="block text-xs font-bold text-slate-700">
            Input Manual Kode Tiket / NIK (Cadangan)
          </label>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              placeholder="Contoh: GRT20-0885 atau YSN-0885"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              className="w-full min-w-0 rounded-full border border-slate-300 bg-[#FDFBF7] px-4 py-2.5 text-sm outline-none focus:border-[#0284C7]"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0284C7] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0369A1]"
            >
              <Search className="h-3.5 w-3.5" />
              Cek
            </button>
          </div>
        </form>

        {/* Recent Scan Log */}
        {history.length > 0 && (
          <div className="rounded-2xl border border-teal-900/10 bg-white p-4 shadow-sm">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Riwayat Scan Terbaru
            </h2>
            <div className="mt-2 divide-y divide-slate-100">
              {history.map((item, idx) => (
                <div
                  key={`${item.time}-${idx}`}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-[#17252A]">
                    {item.type === "not_found"
                      ? item.code
                      : item.member.full_name}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`font-bold ${
                        item.type === "success"
                          ? "text-[#15803D]"
                          : item.type === "already"
                          ? "text-[#0284C7]"
                          : "text-[#DC1E25]"
                      }`}
                    >
                      {item.type === "success"
                        ? "Valid"
                        : item.type === "already"
                        ? "Duplikat"
                        : "Gagal"}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {item.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
