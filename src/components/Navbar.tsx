"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, ShieldCheck, X } from "lucide-react";

const NAV_LINKS = [
  { href: "#venue", label: "Venue" },
  { href: "#galeri", label: "Galeri" },
  { href: "#rundown", label: "Acara" },
  { href: "#doorprize", label: "Doorprize" },
  { href: "#panitia", label: "Panitia" },
  { href: "#peraturan", label: "Tata Tertib" },
  { href: "#angket", label: "Angket" },
  { href: "#pasca-acara", label: "Evaluasi" },
];

export default function Navbar({ logoUrl }: { logoUrl?: string }) {
  const [open, setOpen] = useState(false);
  const [activeHref, setActiveHref] = useState("");
  const activeLogo = logoUrl || "/logo-garteks.png";

  useEffect(() => {
    const sectionIds = NAV_LINKS.map((l) => l.href.replace("#", ""));

    const onScroll = () => {
      // Clear highlight when near top of page (Hero section)
      if (window.scrollY < 180) {
        setActiveHref("");
        return;
      }

      const probeY = 140; // right below fixed navbar
      let current = "";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          current = `#${id}`;
          break;
        }
      }
      if (current) setActiveHref(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-teal-900/10 bg-[#FDFBF7]/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={() => setActiveHref("")}
          className="group flex shrink-0 items-center gap-2.5"
        >
          <img
            src={activeLogo}
            alt="Logo Serikat Buruh Garteks"
            className="h-9 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
          />
          <div className="leading-tight whitespace-nowrap">
            <span className="font-display block text-sm font-semibold tracking-tight text-[#14532D]">
              GARTEKS 20 TAHUN
            </span>
            <span className="font-script block text-xs font-medium text-[#0284C7]">
              Solidaritas & Alam Bahagia
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              data-active={activeHref === item.href}
              onClick={() => setActiveHref(item.href)}
              className="nav-glow-link whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-bold tracking-tight text-slate-700"
            >
              {item.label}
            </a>
          ))}
          <Link
            href="/tiket"
            className="nav-btn-glow ml-2 whitespace-nowrap rounded-full border border-[#0033B8]/30 bg-white px-4 py-1.5 text-xs font-bold tracking-tight text-[#0033B8] hover:bg-[#0033B8] hover:text-white"
          >
            Tiket QR
          </Link>
          <Link
            href="/admin"
            aria-label="Portal Admin"
            title="Portal Admin Panitia"
            className="nav-btn-glow ml-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0033B8] to-[#DC1E25] text-white shadow-sm transition-transform duration-300 hover:rotate-6 hover:scale-105"
          >
            <ShieldCheck className="h-4.5 w-4.5" />
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Toggle Menu"
          className="inline-flex items-center justify-center rounded-lg border border-teal-200 p-2 text-teal-900 lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-teal-100 bg-[#FDFBF7] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => {
                  setActiveHref(item.href);
                  setOpen(false);
                }}
                className="nav-glow-link rounded-lg px-3 py-2 text-sm font-medium text-slate-700"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/tiket"
              onClick={() => setOpen(false)}
              className="mt-2 rounded-full border border-[#0033B8] px-4 py-2 text-center text-sm font-semibold text-[#0033B8]"
            >
              Tampilkan Tiket QR (Layar Penuh HP)
            </Link>
            <Link
              href="/scan"
              onClick={() => setOpen(false)}
              className="mt-1.5 rounded-full bg-[#DC1E25] px-4 py-2 text-center text-sm font-semibold text-white"
            >
              Scanner Check-In Panitia
            </Link>
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="mt-1.5 rounded-full bg-gradient-to-r from-[#0033B8] to-[#DC1E25] px-4 py-2 text-center text-sm font-semibold text-white"
            >
              Portal Admin & Data Master
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
