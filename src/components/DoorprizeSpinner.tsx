"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dices,
  Disc3,
  Maximize2,
  Minimize2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  DoorprizeItem,
  DoorprizeWinner,
  MemberSurvey,
} from "@/lib/event-data";

const WHEEL_COLORS = [
  "#14532D",
  "#0284C7",
  "#15803D",
  "#DC1E25",
  "#0F766E",
  "#D97706",
  "#0369A1",
  "#166534",
];

function getSlicePath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
) {
  const startRad = ((startDeg - 90) * Math.PI) / 180;
  const endRad = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

// Realistic easing curve matching CSS ease-out cubic deceleration
function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

export default function DoorprizeSpinner({
  eligibleMembers,
  doorprizes,
  existingWinners,
  selectedPrizeId,
  onSelectPrizeId,
  onWinnerDrawn,
}: {
  eligibleMembers: MemberSurvey[];
  doorprizes: DoorprizeItem[];
  existingWinners: DoorprizeWinner[];
  selectedPrizeId: string;
  onSelectPrizeId: (id: string) => void;
  onWinnerDrawn: (winner: MemberSurvey, prize: DoorprizeItem) => Promise<void>;
}) {
  const [mode, setMode] = useState<"wheel" | "words">("wheel");
  const [durationSec, setDurationSec] = useState<number>(6);
  const [excludeWinners, setExcludeWinners] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);
  const [stageMode, setStageMode] = useState<boolean>(false);

  const [spinning, setSpinning] = useState<boolean>(false);
  const [rotation, setRotation] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [rollingMember, setRollingMember] = useState<MemberSurvey | null>(null);
  const [winnerResult, setWinnerResult] = useState<{
    member: MemberSurvey;
    prize: DoorprizeItem;
  } | null>(null);
  const [confirming, setConfirming] = useState<boolean>(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSliceRef = useRef<number>(-1);
  const stageRootRef = useRef<HTMLDivElement | null>(null);

  function ensureAudio(): AudioContext | null {
    if (muted || typeof window === "undefined") return null;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }

  function playCrispTick(pitch = 680) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, now + 0.035);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore
    }
  }

  // Synthesized joyful applause + cheering crowd + victorious brass fanfare!
  function playApplauseAndFanfare() {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;

      // 1. Triumphant chord fanfare
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.09;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.95);
      });

      // 2. Multi-layer crowd applause (filtered white noise claps)
      const bufferSize = Math.floor(ctx.sampleRate * 2.8);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const applauseSource = ctx.createBufferSource();
      applauseSource.buffer = noiseBuffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(1400, now);
      bandpass.Q.setValueAtTime(0.7, now);

      const applauseGain = ctx.createGain();
      applauseGain.gain.setValueAtTime(0.001, now);
      applauseGain.gain.linearRampToValueAtTime(0.18, now + 0.15);
      // Natural clapping shimmer waves
      for (let t = 0.2; t < 2.5; t += 0.12) {
        applauseGain.gain.linearRampToValueAtTime(
          0.08 + Math.random() * 0.14,
          now + t
        );
      }
      applauseGain.gain.exponentialRampToValueAtTime(0.001, now + 2.75);

      applauseSource.connect(bandpass);
      bandpass.connect(applauseGain);
      applauseGain.connect(ctx.destination);
      applauseSource.start(now);
      applauseSource.stop(now + 2.8);

      // 3. Individual sharp clap accents
      for (let c = 0; c < 18; c++) {
        const clapOffset = 0.05 + Math.random() * 2.1;
        const clapSrc = ctx.createBufferSource();
        clapSrc.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 950 + Math.random() * 700;
        const g = ctx.createGain();
        const ct = now + clapOffset;
        g.gain.setValueAtTime(0.09, ct);
        g.gain.exponentialRampToValueAtTime(0.001, ct + 0.055);
        clapSrc.connect(hp);
        hp.connect(g);
        g.connect(ctx.destination);
        clapSrc.start(ct, Math.random(), 0.06);
      }
    } catch {
      // ignore
    }
  }

  const activePool = useMemo(() => {
    if (!excludeWinners) return eligibleMembers;
    const wonCodes = new Set(existingWinners.map((w) => w.ticket_code));
    return eligibleMembers.filter((m) => !wonCodes.has(m.ticket_code));
  }, [eligibleMembers, existingWinners, excludeWinners]);

  const availablePrizes = useMemo(() => {
    return doorprizes
      .map((prize) => {
        const wonCount = existingWinners.filter(
          (w) => w.doorprize_id === prize.id
        ).length;
        const remaining = Math.max(0, prize.quantity - wonCount);
        return { ...prize, remaining, wonCount };
      })
      .filter((p) => p.remaining > 0);
  }, [doorprizes, existingWinners]);

  const currentPrize =
    availablePrizes.find((d) => d.id === selectedPrizeId) ??
    availablePrizes[0] ??
    null;

  useEffect(() => {
    if (
      availablePrizes.length > 0 &&
      !availablePrizes.some((p) => p.id === selectedPrizeId)
    ) {
      onSelectPrizeId(availablePrizes[0].id);
    }
  }, [availablePrizes, selectedPrizeId, onSelectPrizeId]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setStageMode(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  async function toggleFullscreenStage() {
    if (!stageMode) {
      setStageMode(true);
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Fallback: overlay fullscreen still active
      }
    } else {
      setStageMode(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
    }
  }

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 56 }).map((_, i) => ({
        id: i,
        left: `${(i * 1.85) % 100}%`,
        color: [
          "#DC1E25",
          "#0033B8",
          "#15803D",
          "#F59E0B",
          "#06B6D4",
          "#FFFFFF",
        ][i % 6],
        delay: `${(i % 10) * 0.08}s`,
        duration: `${2.2 + (i % 5) * 0.4}s`,
        width: i % 3 === 0 ? "10px" : "7px",
        height: i % 2 === 0 ? "14px" : "8px",
      })),
    []
  );

  function startDraw() {
    if (spinning) return;
    setInfoMsg(null);
    setWinnerResult(null);
    setShowConfetti(false);

    if (!currentPrize) {
      setInfoMsg("Semua hadiah doorprize sudah habis terundi.");
      return;
    }
    if (eligibleMembers.length === 0) {
      setInfoMsg(
        "Belum ada peserta berstatus Check-In • Hadir yang bisa diundi."
      );
      return;
    }
    if (activePool.length === 0) {
      setInfoMsg(
        "Semua peserta Check-In sudah pernah menang. Matikan 'Hindari pemenang ganda' jika ingin mengundi ulang."
      );
      return;
    }

    // Unlock audio context immediately on user gesture
    ensureAudio();

    const totalMs = Math.max(2, durationSec) * 1000;
    const winnerIndex = Math.floor(Math.random() * activePool.length);
    const chosen = activePool[winnerIndex];

    const count = activePool.length;
    const sliceAngle = 360 / count;
    const sliceCenter = winnerIndex * sliceAngle + sliceAngle / 2;
    const startRotation = rotation;
    const currentMod = ((startRotation % 360) + 360) % 360;
    const desiredMod = (360 - sliceCenter) % 360;
    const deltaAngle = (desiredMod - currentMod + 360) % 360;
    const extraSpins = Math.max(6, Math.round(durationSec * 1.6));
    const targetRotation = startRotation + extraSpins * 360 + deltaAngle;

    setSpinning(true);
    setRemainingSec(durationSec);
    setProgressPct(0);
    lastSliceRef.current = -1;

    const startTime = performance.now();

    // Precision RAF loop driving rotation, word roulette, progress & slice-exact tick sound!
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / totalMs);
      const eased = easeOutQuart(t);

      const currentAngle = startRotation + (targetRotation - startRotation) * eased;
      setRotation(currentAngle);
      setProgressPct(t * 100);
      setRemainingSec(Math.max(0, (totalMs - elapsed) / 1000));

      // Compute exact virtual step index for BOTH wheel ticks & slot word roulette
      const virtualSlice =
        count > 1
          ? Math.floor(currentAngle / sliceAngle)
          : Math.floor(eased * Math.max(24, durationSec * 6));

      if (virtualSlice !== lastSliceRef.current) {
        lastSliceRef.current = virtualSlice;
        // Tick pitch rises subtly toward the thrilling final moment!
        playCrispTick(520 + t * 280);
        if (count > 0) {
          const ptrIndex =
            ((count - 1 - (Math.floor(currentAngle / sliceAngle) % count)) +
              count) %
            count;
          setRollingMember(
            t > 0.96 ? chosen : activePool[ptrIndex] ?? activePool[0]
          );
        }
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        setRotation(targetRotation);
        setSpinning(false);
        setRollingMember(chosen);
        setProgressPct(100);
        setRemainingSec(0);
        // Hold winner in PENDING state — do NOT decrement prize stock until confirmed!
        setWinnerResult({ member: chosen, prize: currentPrize });
        setShowConfetti(true);
        playApplauseAndFanfare();
        setTimeout(() => setShowConfetti(false), 4500);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
  }

  async function handleConfirmWinner() {
    if (!winnerResult || confirming) return;
    setConfirming(true);
    await onWinnerDrawn(winnerResult.member, winnerResult.prize);
    setConfirming(false);
    setWinnerResult(null);
    setInfoMsg(
      `Sah! ${winnerResult.member.full_name} dikonfirmasi menerima ${winnerResult.prize.name}. Siap lanjut putar berikutnya.`
    );
  }

  function handleCancelWinner() {
    if (!winnerResult || confirming) return;
    const name = winnerResult.member.full_name;
    setWinnerResult(null);
    setShowConfetti(false);
    setInfoMsg(
      `Dibatalkan: ${name} tidak hadir/tidak sah. Hadiah dikembalikan utuh — silakan putar ulang!`
    );
  }

  const confettiOverlay = showConfetti && (
    <div className="pointer-events-none fixed inset-0 z-[120] overflow-hidden">
      {confettiPieces.map((c) => (
        <span
          key={c.id}
          style={{
            left: c.left,
            backgroundColor: c.color,
            animationDelay: c.delay,
            animationDuration: c.duration,
            width: c.width,
            height: c.height,
          }}
          className="animate-confetti-fall absolute -top-4 rounded-sm shadow-sm"
        />
      ))}
    </div>
  );

  const wheelSvg = (sizeCls: string) => (
    <div className="relative flex flex-col items-center">
      <div className="z-10 -mb-3.5 h-0 w-0 border-x-[15px] border-t-[26px] border-x-transparent border-t-[#DC1E25] drop-shadow-md" />
      <div className={`relative ${sizeCls}`}>
        <svg viewBox="0 0 300 300" className="h-full w-full drop-shadow-lg">
          <g transform={`rotate(${rotation}, 150, 150)`}>
            {activePool.length === 0 ? (
              <circle cx="150" cy="150" r="142" fill="#E2E8F0" />
            ) : activePool.length === 1 ? (
              <>
                <circle cx="150" cy="150" r="142" fill="#14532D" />
                <text
                  x="150"
                  y="92"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="13"
                  fontWeight="700"
                >
                  {activePool[0].full_name.slice(0, 18)}
                </text>
              </>
            ) : (
              activePool.map((m, i) => {
                const slice = 360 / activePool.length;
                const start = i * slice;
                const end = start + slice;
                const mid = start + slice / 2;
                const rad = ((mid - 90) * Math.PI) / 180;
                const tx = 150 + 92 * Math.cos(rad);
                const ty = 150 + 92 * Math.sin(rad);
                const shortName =
                  m.full_name.length > 14
                    ? `${m.full_name.slice(0, 13)}…`
                    : m.full_name;
                return (
                  <g key={m.ticket_code}>
                    <path
                      d={getSlicePath(150, 150, 142, start, end)}
                      fill={WHEEL_COLORS[i % WHEEL_COLORS.length]}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    {activePool.length <= 24 && (
                      <text
                        x={tx}
                        y={ty}
                        fill="#ffffff"
                        fontSize={activePool.length > 12 ? "9" : "11"}
                        fontWeight="700"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${mid - 90}, ${tx}, ${ty})`}
                      >
                        {shortName}
                      </text>
                    )}
                  </g>
                );
              })
            )}
          </g>
          <circle
            cx="150"
            cy="150"
            r="26"
            fill="#ffffff"
            stroke="#14532D"
            strokeWidth="4"
          />
          <text
            x="150"
            y="153"
            textAnchor="middle"
            fill="#14532D"
            fontSize="10"
            fontWeight="800"
          >
            20th
          </text>
        </svg>
      </div>
    </div>
  );

  // TRUE FULLSCREEN PROJECTOR / INFOKUS STAGE MODE
  if (stageMode) {
    return (
      <div
        ref={stageRootRef}
        className="fixed inset-0 z-[100] flex h-screen w-screen flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#071e16] via-[#0d3326] to-[#08263b] p-6 text-white"
      >
        {confettiOverlay}

        {/* Stage Top Bar */}
        <div className="flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-script text-2xl text-amber-300">
              Panggung Undian Doorprize • Anniversary ke-20 Garteks
            </p>
            <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
              {currentPrize
                ? `${currentPrize.name} (Sisa ${currentPrize.remaining} Unit)`
                : "Semua Hadiah Habis Terundi"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              disabled={spinning || Boolean(winnerResult) || availablePrizes.length === 0}
              value={currentPrize?.id ?? ""}
              onChange={(e) => onSelectPrizeId(e.target.value)}
              aria-label="Ubah hadiah yang diundi"
              className="rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-bold text-white outline-none backdrop-blur-md transition hover:bg-white/25 disabled:opacity-50"
            >
              {availablePrizes.length === 0 ? (
                <option value="" className="text-slate-900">
                  Semua hadiah habis terundi
                </option>
              ) : (
                availablePrizes.map((d) => (
                  <option
                    key={d.id}
                    value={d.id}
                    className="text-slate-900"
                  >
                    [{d.category}] {d.name} (Sisa {d.remaining}/{d.quantity})
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={() => setMuted(!muted)}
              className="rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
            >
              {muted ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5 text-emerald-300" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreenStage()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
              Keluar Fullscreen
            </button>
          </div>
        </div>

        {/* Center Projector Stage */}
        <div className="flex flex-1 flex-col items-center justify-center gap-5">
          {mode === "wheel" ? (
            wheelSvg("h-[48vh] w-[48vh] max-h-[440px] max-w-[440px]")
          ) : (
            <div className="w-[85vw] max-w-3xl rounded-3xl border-4 border-amber-400/70 bg-black/50 px-10 py-14 text-center shadow-2xl">
              <p className="font-display text-5xl font-bold tracking-tight text-emerald-300 sm:text-6xl">
                {rollingMember?.full_name ?? "Siap Mengundi"}
              </p>
              <p className="mt-4 font-mono text-2xl font-bold text-sky-200">
                {rollingMember
                  ? `${rollingMember.ticket_code} • ${rollingMember.department}`
                  : `${activePool.length} peserta siap diundi`}
              </p>
            </div>
          )}

          {winnerResult && (
            <div className="rounded-2xl border-2 border-amber-300 bg-white/12 px-8 py-4 text-center backdrop-blur-md">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
                🎉 Selamat Kepada Pemenang! (Menunggu Konfirmasi)
              </p>
              <p className="font-display mt-1 text-3xl font-bold text-white sm:text-4xl">
                {winnerResult.member.full_name}
              </p>
              <p className="font-mono text-sm text-sky-200">
                {winnerResult.member.ticket_code} •{" "}
                {winnerResult.member.department}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={confirming}
                  onClick={() => void handleConfirmWinner()}
                  className="rounded-full bg-[#15803D] px-6 py-2.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#166534] disabled:opacity-60"
                >
                  {confirming ? "Menyimpan..." : "✓ Sah & Hadiah Diambil"}
                </button>
                <button
                  type="button"
                  disabled={confirming}
                  onClick={handleCancelWinner}
                  className="rounded-full border border-amber-200 bg-white/15 px-5 py-2.5 text-sm font-bold text-amber-100 transition hover:bg-[#DC1E25] hover:border-[#DC1E25] hover:text-white disabled:opacity-60"
                >
                  ↺ Batal / Tidak Ada (Ulang)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Stage Bottom Controls */}
        <div className="flex w-full max-w-3xl flex-wrap items-center justify-center gap-4">
          <div className="inline-flex rounded-full bg-white/10 p-1">
            <button
              type="button"
              disabled={spinning || Boolean(winnerResult)}
              onClick={() => setMode("wheel")}
              className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                mode === "wheel" ? "bg-white text-[#14532D]" : "text-white/80"
              }`}
            >
              Spin Wheel
            </button>
            <button
              type="button"
              disabled={spinning || Boolean(winnerResult)}
              onClick={() => setMode("words")}
              className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                mode === "words" ? "bg-white text-[#0033B8]" : "text-white/80"
              }`}
            >
              Acak Nama
            </button>
          </div>

          <button
            type="button"
            disabled={
              spinning || Boolean(winnerResult) || availablePrizes.length === 0
            }
            onClick={startDraw}
            className="inline-flex items-center gap-2 rounded-full bg-[#DC1E25] px-9 py-3.5 text-base font-bold text-white shadow-xl transition hover:bg-[#b8161c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-5 w-5" />
            {winnerResult
              ? "Tunggu Konfirmasi Pemenang..."
              : spinning
              ? `Memutar (${remainingSec.toFixed(1)}s)...`
              : availablePrizes.length === 0
              ? "Semua Hadiah Habis"
              : "Putar Sekarang!"}
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreenStage()}
            className="inline-flex items-center gap-1 rounded-full border border-white/25 px-4 py-2 text-xs font-semibold text-white/90 hover:bg-white/10"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            Tutup
          </button>
        </div>
      </div>
    );
  }

  // COMPACT 2-COLUMN ADMIN VIEW (No wasted margin!)
  return (
    <div className="relative grid gap-5 lg:grid-cols-12 lg:items-center">
      {confettiOverlay}

      {/* Left Column: Controls & Status */}
      <div className="space-y-4 lg:col-span-5">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Hadiah Tersedia ({availablePrizes.length})
          </label>
          <select
            disabled={spinning || availablePrizes.length === 0}
            value={currentPrize?.id ?? ""}
            onChange={(e) => onSelectPrizeId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#0284C7] disabled:opacity-60"
          >
            {availablePrizes.length === 0 ? (
              <option value="">Semua hadiah sudah habis terundi</option>
            ) : (
              availablePrizes.map((d) => (
                <option key={d.id} value={d.id}>
                  [{d.category}] {d.name} (Sisa {d.remaining}/{d.quantity})
                </option>
              ))
            )}
          </select>
        </div>

        {/* Mode + Duration */}
        <div className="grid gap-3 rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full bg-slate-200/80 p-0.5">
              <button
                type="button"
                disabled={spinning}
                onClick={() => setMode("wheel")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  mode === "wheel"
                    ? "bg-[#14532D] text-white"
                    : "text-slate-600"
                }`}
              >
                <Disc3 className="h-3.5 w-3.5" />
                Spin Wheel
              </button>
              <button
                type="button"
                disabled={spinning}
                onClick={() => setMode("words")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  mode === "words"
                    ? "bg-[#0284C7] text-white"
                    : "text-slate-600"
                }`}
              >
                <Dices className="h-3.5 w-3.5" />
                Acak Nama
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMuted(!muted)}
              title={muted ? "Aktifkan Suara" : "Bisukan Suara"}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#15803D]" />
              )}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <span>Durasi Putar</span>
              <span className="font-mono text-[#0284C7]">{durationSec}s</span>
            </div>
            <input
              type="range"
              min={2}
              max={15}
              step={1}
              disabled={spinning}
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="mt-1 w-full accent-[#15803D]"
            />
            <div className="mt-1 flex gap-1">
              {[3, 5, 8, 12].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  disabled={spinning}
                  onClick={() => setDurationSec(sec)}
                  className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                    durationSec === sec
                      ? "bg-[#14532D] text-white"
                      : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-slate-600">
              <input
                type="checkbox"
                disabled={spinning}
                checked={excludeWinners}
                onChange={(e) => setExcludeWinners(e.target.checked)}
                className="accent-[#15803D]"
              />
              Hindari pemenang ganda
            </label>
            <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-bold text-[#14532D]">
              Siap: {activePool.length} Orang
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={
              spinning || Boolean(winnerResult) || availablePrizes.length === 0
            }
            onClick={startDraw}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#DC1E25] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#b8161c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {winnerResult
              ? "Konfirmasi Dulu..."
              : availablePrizes.length === 0
              ? "Hadiah Habis"
              : spinning
              ? `Memutar (${remainingSec.toFixed(1)}s)...`
              : mode === "wheel"
              ? "Putar Roda!"
              : "Acak Nama!"}
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreenStage()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0284C7] bg-[#E0F2FE]/50 px-4 py-2.5 text-xs font-bold text-[#0284C7] hover:bg-[#0284C7] hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Fullscreen
          </button>
        </div>

        {infoMsg && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            {infoMsg}
          </p>
        )}

        {winnerResult && (
          <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-3.5 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#15803D]">
              🎉 Menunggu Konfirmasi Pemenang
            </p>
            <p className="font-display text-xl font-bold text-[#14532D]">
              {winnerResult.member.full_name}
            </p>
            <p className="font-mono text-[11px] font-bold text-[#0284C7]">
              {winnerResult.member.ticket_code} •{" "}
              {winnerResult.member.department}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                disabled={confirming}
                onClick={() => void handleConfirmWinner()}
                className="rounded-full bg-[#15803D] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-60"
              >
                {confirming ? "Menyimpan..." : "✓ Sah & Hadiah Diambil"}
              </button>
              <button
                type="button"
                disabled={confirming}
                onClick={handleCancelWinner}
                className="rounded-full border border-red-300 bg-white px-3.5 py-1.5 text-xs font-bold text-[#DC1E25] hover:bg-red-50 disabled:opacity-60"
              >
                ↺ Batal (Ulang)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Compact Wheel / Slot Preview */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-teal-900/10 bg-gradient-to-b from-[#E0F2FE]/50 via-white to-[#F0FDF4]/50 p-5 lg:col-span-7">
        {mode === "wheel" ? (
          wheelSvg("h-56 w-56 sm:h-64 sm:w-64")
        ) : (
          <div className="w-full max-w-md rounded-2xl border-4 border-[#14532D] bg-[#0f172a] px-6 py-10 text-center text-white shadow-inner">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
              {currentPrize?.name ?? "Doorprize"}
            </p>
            <p className="font-display mt-2 min-h-[40px] text-3xl font-bold text-emerald-300">
              {rollingMember?.full_name ?? "Siap Mengundi"}
            </p>
            <p className="mt-1.5 font-mono text-xs text-slate-300">
              {rollingMember
                ? `${rollingMember.ticket_code} • ${rollingMember.department}`
                : `${activePool.length} peserta dalam antrean`}
            </p>
          </div>
        )}

        {spinning && (
          <div className="mt-4 w-full max-w-xs">
            <div className="flex justify-between text-[11px] font-bold text-[#14532D]">
              <span>Mengundi...</span>
              <span className="font-mono">{remainingSec.toFixed(1)}s</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#15803D] via-[#0284C7] to-[#DC1E25]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
