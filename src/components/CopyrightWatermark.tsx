"use client";

export default function CopyrightWatermark() {
  return (
    <>
      <div className="border-t border-teal-900/10 bg-white/90 py-3 text-center text-[11px] font-medium text-slate-500 print:hidden">
        <p>© 2027 Garteks Yasunaga</p>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-3 right-3 z-20 hidden select-none rounded-full border border-slate-900/5 bg-white/55 px-2.5 py-1 text-[10px] font-medium tracking-wide text-slate-500/75 backdrop-blur-sm sm:block print:hidden"
      >
        © 2027 Garteks Yasunaga
      </div>
    </>
  );
}
