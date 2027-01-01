"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { Download, Plus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { DEPARTMENTS, SiteMasterData } from "@/lib/event-data";
import { resetMasterData, saveMasterData } from "@/lib/storage";

type SubTab =
  | "meta"
  | "timeline"
  | "members"
  | "zones"
  | "gallery"
  | "rundown"
  | "doorprize"
  | "committee"
  | "rules"
  | "albums";

const INPUT_CLS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#17252A] outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/15";
const LABEL_CLS =
  "block text-[10px] font-bold uppercase tracking-wider text-slate-500";

function SegmentedToggle<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string; activeClass: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5">
      {options.map((opt) => {
        const isActive = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-all ${
              isActive
                ? opt.activeClass
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export default function MasterDataEditor({
  initialData,
  onSaved,
}: {
  initialData: SiteMasterData;
  onSaved: (next: SiteMasterData) => void;
}) {
  const [draft, setDraft] = useState<SiteMasterData>(initialData);
  const [subTab, setSubTab] = useState<SubTab>("rundown");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    setNotice(null);
    const { ok, error } = await saveMasterData(draft);
    setSaving(false);
    if (ok) {
      onSaved(draft);
      setNotice(
        "Data Master berhasil disimpan dan langsung aktif di web utama."
      );
    } else {
      setNotice(`Gagal menyimpan: ${error}`);
    }
  }

  async function handleReset() {
    if (!window.confirm("Kembalikan seluruh Data Master ke pengaturan awal?")) {
      return;
    }
    const def = await resetMasterData();
    setDraft(def);
    onSaved(def);
    setNotice("Data Master dikembalikan ke pengaturan awal.");
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const img = new window.Image();
      img.onload = () => {
        // Auto remove white background & convert to transparent PNG
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          if (r > 235 && g > 235 && b > 235) {
            d[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
        const transparentUrl = canvas.toDataURL("image/png");
        setDraft((prev) => ({
          ...prev,
          eventMeta: { ...prev.eventMeta, anniversaryLogoUrl: transparentUrl },
        }));
        setNotice(
          "Logo berhasil dibuat transparan (no BG) — klik 'Simpan Semua Perubahan'."
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function handleDownloadExcelTemplate() {
    const sampleRows = [
      {
        nik: "YSN-0101",
        nama: "Contoh Budi Santoso",
        departemen: "Produksi Line A",
        wa: "081234567890",
      },
      {
        nik: "YSN-0102",
        nama: "Contoh Siti Aminah",
        departemen: "Quality Control (QC)",
        wa: "081345678901",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data_Anggota");
    XLSX.writeFile(wb, "template-data-anggota-garteks.xlsx");
  }

  function handleExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const buffer = evt.target?.result;
      if (!buffer) return;
      const wb = XLSX.read(buffer, { type: "array" });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        firstSheet,
        { defval: "" }
      );

      const parsed = rows
        .map((row) => {
          const normalized: Record<string, string> = {};
          for (const [k, v] of Object.entries(row)) {
            normalized[k.trim().toLowerCase()] = String(v ?? "").trim();
          }
          const nik = (
            normalized["nik"] ||
            normalized["no_anggota"] ||
            Object.values(normalized)[0] ||
            ""
          ).toUpperCase();
          const fullName =
            normalized["nama"] ||
            normalized["nama_lengkap"] ||
            normalized["full_name"] ||
            Object.values(normalized)[1] ||
            "";
          const dept =
            normalized["departemen"] ||
            normalized["bagian"] ||
            normalized["department"] ||
            Object.values(normalized)[2] ||
            DEPARTMENTS[0];
          const wa =
            normalized["wa"] ||
            normalized["whatsapp"] ||
            normalized["phone_wa"] ||
            Object.values(normalized)[3] ||
            "";

          return { nik, full_name: fullName, department: dept, phone_wa: wa };
        })
        .filter((m) => m.nik && m.full_name);

      if (parsed.length > 0) {
        setDraft({
          ...draft,
          registeredMembers: [...parsed, ...draft.registeredMembers].filter(
            (v, idx, arr) => arr.findIndex((x) => x.nik === v.nik) === idx
          ),
        });
        setNotice(
          `Berhasil mengimpor ${parsed.length} data anggota dari Excel. Klik 'Simpan Semua Perubahan'.`
        );
      } else {
        setNotice(
          "File Excel kosong atau kolom 'nik' dan 'nama' tidak ditemukan."
        );
      }
    };
    reader.readAsArrayBuffer(file);
  }

  const tabs: { id: SubTab; label: string; count?: number }[] = [
    { id: "meta", label: "Info & Logo" },
    { id: "timeline", label: "Progres Panitia", count: draft.prepTimeline.length },
    { id: "members", label: "Data Anggota (NIK)", count: draft.registeredMembers.length },
    { id: "gallery", label: "Galeri Kenangan", count: (draft.memoryGallery ?? []).length },
    { id: "rundown", label: "Susunan Acara", count: draft.rundown.length },
    { id: "doorprize", label: "Doorprize", count: draft.doorprizes.length },
    { id: "committee", label: "Bagan Panitia", count: draft.committee.length },
    { id: "rules", label: "Tata Tertib", count: draft.rules.length },
    { id: "albums", label: "Album Pasca-Acara", count: draft.postEventAlbums.length },
  ];

  return (
    <div className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-sm sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#14532D]">
            Data Master Konten Web
          </h2>
          <p className="text-xs text-slate-500">
            Seluruh panel dirancang seragam dengan label jelas dan tombol toggle
            status 1-klik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Default
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#166534] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Menyimpan..." : "Simpan Semua Perubahan"}
          </button>
        </div>
      </div>

      {notice && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="mt-4 flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              subTab === t.id
                ? "bg-[#14532D] text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span>{t.label}</span>
            {typeof t.count === "number" && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  subTab === t.id
                    ? "bg-white/20 text-white"
                    : "bg-white text-slate-500"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 1. Info Acara & Upload Logo */}
      {subTab === "meta" && (
        <div className="mt-5 space-y-5">
          <div className="rounded-xl border border-teal-900/10 bg-[#F0FDF4]/70 p-4">
            <label className="block text-xs font-bold text-[#14532D]">
              Logo Resmi Acara (1 Logo Tunggal di Seluruh Halaman Web)
            </label>
            <div className="mt-2.5 flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0284C7] px-4 py-2 text-xs font-bold text-white hover:bg-[#0369A1]">
                <Upload className="h-3.5 w-3.5" />
                Pilih File Logo Anniversary
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              {draft.eventMeta.anniversaryLogoUrl && (
                <div className="flex items-center gap-3">
                  <img
                    src={draft.eventMeta.anniversaryLogoUrl}
                    alt="Preview Logo Anniversary"
                    className="h-10 w-auto rounded border border-slate-200 bg-white p-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        eventMeta: {
                          ...draft.eventMeta,
                          anniversaryLogoUrl: "",
                        },
                      })
                    }
                    className="text-xs font-bold text-[#DC1E25] underline"
                  >
                    Gunakan Logo Default Garteks
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 sm:grid-cols-2">
            {/* Registration Open/Close Control & Deadline */}
            <div className="grid gap-3 rounded-xl border border-sky-200 bg-[#E0F2FE]/50 p-3.5 sm:col-span-2 sm:grid-cols-3 sm:items-end">
              <div>
                <label className={LABEL_CLS}>Status Pendaftaran Angket</label>
                <div className="mt-1">
                  <SegmentedToggle
                    value={draft.eventMeta.registrationOpen ? "open" : "closed"}
                    onChange={(v) =>
                      setDraft({
                        ...draft,
                        eventMeta: {
                          ...draft.eventMeta,
                          registrationOpen: v === "open",
                        },
                      })
                    }
                    options={[
                      {
                        id: "open",
                        label: "DIBUKA",
                        activeClass: "bg-[#15803D] text-white",
                      },
                      {
                        id: "closed",
                        label: "DITUTUP",
                        activeClass: "bg-[#DC1E25] text-white",
                      },
                    ]}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL_CLS}>Dibuka Dari</label>
                <input
                  type="datetime-local"
                  value={draft.eventMeta.registrationStart || ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      eventMeta: {
                        ...draft.eventMeta,
                        registrationStart: e.target.value,
                      },
                    })
                  }
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Ditutup Sampai</label>
                <input
                  type="datetime-local"
                  value={draft.eventMeta.registrationEnd || ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      eventMeta: {
                        ...draft.eventMeta,
                        registrationEnd: e.target.value,
                      },
                    })
                  }
                  className={INPUT_CLS}
                />
              </div>
            </div>

            {/* Dynamic Date & Time Pickers (auto-syncs dateLabel, timeLabel & countdown isoDate) */}
            <div className="grid gap-3 rounded-xl border border-teal-900/10 bg-[#F0FDF4]/70 p-3.5 sm:col-span-2 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLS}>
                  Tanggal Acara (Otomatis Sinkron Countdown)
                </label>
                <input
                  type="date"
                  value={draft.eventMeta.isoDate.slice(0, 10)}
                  onChange={(e) => {
                    const ymd = e.target.value;
                    if (!ymd) return;
                    const startTimeMatch =
                      draft.eventMeta.timeLabel.match(/(\d{1,2})[.:](\d{2})/);
                    const hh = startTimeMatch
                      ? startTimeMatch[1].padStart(2, "0")
                      : "07";
                    const mm = startTimeMatch ? startTimeMatch[2] : "30";
                    const nextIso = `${ymd}T${hh}:${mm}:00+07:00`;
                    const formatted = new Intl.DateTimeFormat("id-ID", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }).format(new Date(nextIso));
                    setDraft({
                      ...draft,
                      eventMeta: {
                        ...draft.eventMeta,
                        isoDate: nextIso,
                        dateLabel: formatted,
                      },
                    });
                  }}
                  className={`${INPUT_CLS} font-semibold`}
                />
                <p className="mt-1 text-[11px] font-semibold text-[#15803D]">
                  Tampil: {draft.eventMeta.dateLabel}
                </p>
              </div>
              <div>
                <label className={LABEL_CLS}>Jam Mulai</label>
                <input
                  type="time"
                  value={(() => {
                    const m = draft.eventMeta.timeLabel.match(
                      /(\d{1,2})[.:](\d{2})/
                    );
                    return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "07:30";
                  })()}
                  onChange={(e) => {
                    const start = e.target.value;
                    if (!start) return;
                    const ymd = draft.eventMeta.isoDate.slice(0, 10);
                    const parts = draft.eventMeta.timeLabel.split(/[–-]/);
                    const endPart = parts[1]?.trim() || "15.30 WIB";
                    const nextLabel = `${start.replace(":", ".")} WIB – ${endPart}`;
                    setDraft({
                      ...draft,
                      eventMeta: {
                        ...draft.eventMeta,
                        isoDate: `${ymd}T${start}:00+07:00`,
                        timeLabel: nextLabel,
                      },
                    });
                  }}
                  className={`${INPUT_CLS} font-mono font-semibold`}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Jam Selesai</label>
                <input
                  type="time"
                  value={(() => {
                    const parts = draft.eventMeta.timeLabel.split(/[–-]/);
                    const m = parts[1]?.match(/(\d{1,2})[.:](\d{2})/);
                    return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "15:30";
                  })()}
                  onChange={(e) => {
                    const end = e.target.value;
                    if (!end) return;
                    const parts = draft.eventMeta.timeLabel.split(/[–-]/);
                    const startPart = parts[0]?.trim() || "07.30 WIB";
                    setDraft({
                      ...draft,
                      eventMeta: {
                        ...draft.eventMeta,
                        timeLabel: `${startPart} – ${end.replace(":", ".")} WIB`,
                      },
                    });
                  }}
                  className={`${INPUT_CLS} font-mono font-semibold`}
                />
              </div>
            </div>

            {(
              [
                ["title", "Judul Utama Acara"],
                ["decorativeSubtitle", "Teks Dekoratif Tema"],
                ["tagline", "Tagline / Slogan"],
                ["venueName", "Nama Lokasi / Pantai"],
                ["venueAddress", "Alamat Lengkap Venue"],
                ["mapsUrl", "Link Google Maps"],
                ["meetingPoint", "Titik Kumpul Transportasi"],
                ["dresscode", "Ketentuan Dresscode"],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className={LABEL_CLS}>{label}</label>
                <input
                  type="text"
                  value={draft.eventMeta[field]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      eventMeta: {
                        ...draft.eventMeta,
                        [field]: e.target.value,
                      },
                    })
                  }
                  className={INPUT_CLS}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Timeline Progres Panitia (Toggle Action) */}
      {subTab === "timeline" && (
        <div className="mt-5 space-y-3">
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-xs text-sky-900">
            Atur rangkaian planning persiapan acara di sini — mulai dari{" "}
            <strong>Survei Lokasi</strong>,{" "}
            <strong>Penetapan Lokasi Fix</strong>,{" "}
            <strong>Meeting 1, 2, 3</strong>, lengkap dengan{" "}
            <strong>Tanggal</strong> dan <strong>Agenda</strong>. Klik{" "}
            <strong>Simpan Data Master</strong> setelah selesai.
          </div>
          {draft.prepTimeline.map((m, idx) => (
            <div
              key={m.id}
              className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 transition hover:border-teal-300"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#14532D] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    #{idx + 1}
                  </span>
                  <span className="text-xs font-bold text-[#17252A]">
                    {m.step} — {m.title}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SegmentedToggle
                    value={m.status}
                    onChange={(status) => {
                      const next = draft.prepTimeline.map((item, i) => {
                        if (status === "berjalan") {
                          return {
                            ...item,
                            status:
                              i < idx
                                ? ("selesai" as const)
                                : i === idx
                                ? ("berjalan" as const)
                                : ("mendatang" as const),
                          };
                        }
                        if (i === idx) {
                          return { ...item, status };
                        }
                        return item;
                      });
                      setDraft({ ...draft, prepTimeline: next });
                    }}
                    options={[
                      { id: "mendatang", label: "Mendatang", activeClass: "bg-slate-600 text-white" },
                      { id: "berjalan", label: "Berjalan", activeClass: "bg-[#DC1E25] text-white" },
                      { id: "selesai", label: "Selesai", activeClass: "bg-[#15803D] text-white" },
                    ]}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        prepTimeline: draft.prepTimeline.filter((_, i) => i !== idx),
                      })
                    }
                    className="rounded-lg border border-red-200 bg-white p-1.5 text-[#DC1E25] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>Label Tahap</label>
                  <input
                    type="text"
                    value={m.step}
                    onChange={(e) => {
                      const next = [...draft.prepTimeline];
                      next[idx] = { ...m, step: e.target.value };
                      setDraft({ ...draft, prepTimeline: next });
                    }}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>Tanggal</label>
                  <input
                    type="text"
                    placeholder="cth: 12 Jan 2027"
                    value={m.date || ""}
                    onChange={(e) => {
                      const next = [...draft.prepTimeline];
                      next[idx] = { ...m, date: e.target.value };
                      setDraft({ ...draft, prepTimeline: next });
                    }}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL_CLS}>Judul / Agenda</label>
                  <input
                    type="text"
                    value={m.title}
                    onChange={(e) => {
                      const next = [...draft.prepTimeline];
                      next[idx] = { ...m, title: e.target.value };
                      setDraft({ ...draft, prepTimeline: next });
                    }}
                    className={`${INPUT_CLS} font-semibold`}
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className={LABEL_CLS}>Detail Agenda / Keterangan</label>
                  <input
                    type="text"
                    value={m.detail}
                    onChange={(e) => {
                      const next = [...draft.prepTimeline];
                      next[idx] = { ...m, detail: e.target.value };
                      setDraft({ ...draft, prepTimeline: next });
                    }}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                prepTimeline: [
                  ...draft.prepTimeline,
                  {
                    id: `prep-${Date.now()}`,
                    step: `Tahap ${draft.prepTimeline.length + 1}`,
                    date: "",
                    title: "Meeting / Agenda Baru",
                    detail: "Agenda meeting & catatan panitia...",
                    status: "mendatang",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-white px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-teal-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Tahapan Progres
          </button>
        </div>
      )}

      {/* 3. Master Data Anggota (NIK) */}
      {subTab === "members" && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-900/10 bg-[#F0FDF4]/70 p-4">
            <div>
              <p className="text-xs font-bold text-[#14532D]">
                Import Massal Data Anggota Serikat (Excel .XLSX / .XLS)
              </p>
              <p className="text-[11px] text-slate-600">
                Kolom Excel: <code>nik</code>, <code>nama</code>,{" "}
                <code>departemen</code>, <code>wa</code>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadExcelTemplate}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#15803D] bg-white px-4 py-2 text-xs font-bold text-[#15803D] hover:bg-emerald-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download Template (.xlsx)
              </button>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0284C7] px-4 py-2 text-xs font-bold text-white hover:bg-[#0369A1]">
                <Upload className="h-3.5 w-3.5" />
                Upload Excel (.xlsx / .xls)
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2.5">
            {draft.registeredMembers.map((m, idx) => (
              <div
                key={`${m.nik}-${idx}`}
                className="grid gap-3 rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>NIK Anggota</label>
                  <input
                    type="text"
                    value={m.nik}
                    onChange={(e) => {
                      const next = [...draft.registeredMembers];
                      next[idx] = { ...m, nik: e.target.value.toUpperCase() };
                      setDraft({ ...draft, registeredMembers: next });
                    }}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className={LABEL_CLS}>Nama Lengkap</label>
                  <input
                    type="text"
                    value={m.full_name}
                    onChange={(e) => {
                      const next = [...draft.registeredMembers];
                      next[idx] = { ...m, full_name: e.target.value };
                      setDraft({ ...draft, registeredMembers: next });
                    }}
                    className={`${INPUT_CLS} font-semibold`}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL_CLS}>Departemen / Bagian</label>
                  <input
                    type="text"
                    value={m.department}
                    onChange={(e) => {
                      const next = [...draft.registeredMembers];
                      next[idx] = { ...m, department: e.target.value };
                      setDraft({ ...draft, registeredMembers: next });
                    }}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>No. WhatsApp</label>
                  <input
                    type="text"
                    value={m.phone_wa ?? ""}
                    onChange={(e) => {
                      const next = [...draft.registeredMembers];
                      next[idx] = { ...m, phone_wa: e.target.value };
                      setDraft({ ...draft, registeredMembers: next });
                    }}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        registeredMembers: draft.registeredMembers.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="rounded-lg border border-red-200 bg-white p-2 text-[#DC1E25] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                registeredMembers: [
                  {
                    nik: "YSN-0000",
                    full_name: "Nama Anggota Baru",
                    department: DEPARTMENTS[0],
                    phone_wa: "",
                  },
                  ...draft.registeredMembers,
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-white px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-teal-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Anggota Manual
          </button>
        </div>
      )}

      {/* 4. Zona Pantai */}
      {subTab === "zones" && (
        <div className="mt-5 space-y-3">
          {draft.venueZones.map((zone, idx) => (
            <div
              key={idx}
              className="grid gap-3 rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-2">
                <label className={LABEL_CLS}>Kode Zona</label>
                <input
                  type="text"
                  value={zone.code}
                  onChange={(e) => {
                    const next = [...draft.venueZones];
                    next[idx] = { ...zone, code: e.target.value };
                    setDraft({ ...draft, venueZones: next });
                  }}
                  className={`${INPUT_CLS} font-mono font-bold text-[#0284C7]`}
                />
              </div>
              <div className="sm:col-span-4">
                <label className={LABEL_CLS}>Nama Zona / Fasilitas</label>
                <input
                  type="text"
                  value={zone.name}
                  onChange={(e) => {
                    const next = [...draft.venueZones];
                    next[idx] = { ...zone, name: e.target.value };
                    setDraft({ ...draft, venueZones: next });
                  }}
                  className={`${INPUT_CLS} font-semibold`}
                />
              </div>
              <div className="sm:col-span-5">
                <label className={LABEL_CLS}>Deskripsi & Petunjuk</label>
                <input
                  type="text"
                  value={zone.detail}
                  onChange={(e) => {
                    const next = [...draft.venueZones];
                    next[idx] = { ...zone, detail: e.target.value };
                    setDraft({ ...draft, venueZones: next });
                  }}
                  className={INPUT_CLS}
                />
              </div>
              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      venueZones: draft.venueZones.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded-lg border border-red-200 bg-white p-2 text-[#DC1E25] hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                venueZones: [
                  ...draft.venueZones,
                  {
                    code: `ZONA ${String.fromCharCode(
                      65 + draft.venueZones.length
                    )}`,
                    name: "Zona Baru",
                    detail: "Deskripsi area...",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-white px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-teal-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Zona Pantai
          </button>
        </div>
      )}

      {/* 4b. Galeri Kenangan Anniversary Terdahulu */}
      {subTab === "gallery" && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-900/10 bg-[#F0FDF4]/70 p-4">
            <div>
              <p className="text-xs font-bold text-[#14532D]">
                Unggah Foto Kenangan Anniversary Terdahulu
              </p>
              <p className="text-[11px] text-slate-600">
                Foto otomatis dioptimalkan ukurannya agar web tetap ringan dan
                cepat dibuka di HP.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0284C7] px-4 py-2 text-xs font-bold text-white hover:bg-[#0369A1]">
              <Upload className="h-3.5 w-3.5" />
              Tambah Foto dari Perangkat
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result !== "string") return;
                    const img = new window.Image();
                    img.onload = () => {
                      const maxW = 960;
                      const scale = Math.min(1, maxW / img.width);
                      const canvas = document.createElement("canvas");
                      canvas.width = Math.max(1, Math.round(img.width * scale));
                      canvas.height = Math.max(
                        1,
                        Math.round(img.height * scale)
                      );
                      const ctx = canvas.getContext("2d");
                      if (!ctx) return;
                      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                      const compressed = canvas.toDataURL("image/jpeg", 0.78);
                      setDraft((prev) => ({
                        ...prev,
                        memoryGallery: [
                          {
                            id: `mem-${Date.now()}`,
                            title: file.name.replace(/\.[^/.]+$/, ""),
                            year: String(new Date().getFullYear() - 1),
                            caption: "Momen kebersamaan keluarga besar Garteks.",
                            imageUrl: compressed,
                          },
                          ...(prev.memoryGallery ?? []),
                        ],
                      }));
                      setNotice(
                        "Foto ditambahkan ke Galeri Kenangan — klik 'Simpan Semua Perubahan'."
                      );
                    };
                    img.src = reader.result;
                  };
                  reader.readAsDataURL(file);
                }}
                className="hidden"
              />
            </label>
          </div>

          <div className="space-y-3">
            {(draft.memoryGallery ?? []).map((photo, idx) => (
              <div
                key={photo.id}
                className="grid gap-4 rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 sm:grid-cols-12 sm:items-center"
              >
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white sm:col-span-3">
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                <div className="grid gap-3 sm:col-span-8 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <label className={LABEL_CLS}>Judul Foto</label>
                    <input
                      type="text"
                      value={photo.title}
                      onChange={(e) => {
                        const next = [...(draft.memoryGallery ?? [])];
                        next[idx] = { ...photo, title: e.target.value };
                        setDraft({ ...draft, memoryGallery: next });
                      }}
                      className={`${INPUT_CLS} font-semibold`}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className={LABEL_CLS}>Tahun</label>
                    <input
                      type="text"
                      value={photo.year}
                      onChange={(e) => {
                        const next = [...(draft.memoryGallery ?? [])];
                        next[idx] = { ...photo, year: e.target.value };
                        setDraft({ ...draft, memoryGallery: next });
                      }}
                      className={`${INPUT_CLS} font-mono font-bold`}
                    />
                  </div>
                  <div className="sm:col-span-12">
                    <label className={LABEL_CLS}>Cerita / Keterangan Singkat</label>
                    <input
                      type="text"
                      value={photo.caption}
                      onChange={(e) => {
                        const next = [...(draft.memoryGallery ?? [])];
                        next[idx] = { ...photo, caption: e.target.value };
                        setDraft({ ...draft, memoryGallery: next });
                      }}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        memoryGallery: (draft.memoryGallery ?? []).filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="rounded-lg border border-red-200 bg-white p-2 text-[#DC1E25] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Susunan Acara (Toggle Status 1-Klik!) */}
      {subTab === "rundown" && (
        <div className="mt-5 space-y-3">
          {draft.rundown.map((item, idx) => (
            <div
              key={item.id}
              className={`rounded-xl border p-4 transition ${
                item.status === "live"
                  ? "border-red-300 bg-red-50/40 ring-1 ring-red-200"
                  : item.status === "selesai"
                  ? "border-emerald-200 bg-emerald-50/25"
                  : "border-slate-200 bg-[#FDFBF7] hover:border-teal-300"
              }`}
            >
              {/* Card Header: Session summary + 1-click Toggle Action */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#14532D] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    #{idx + 1}
                  </span>
                  <span className="font-mono text-xs font-extrabold text-[#0284C7]">
                    {item.startTime}–{item.endTime} WIB
                  </span>
                  <span className="text-xs font-bold text-[#17252A]">
                    {item.title || "Sesi Baru"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SegmentedToggle
                    value={item.status}
                    onChange={(status) => {
                      const next = draft.rundown.map((rd, i) => {
                        if (status === "live") {
                          return {
                            ...rd,
                            status:
                              i < idx
                                ? ("selesai" as const)
                                : i === idx
                                ? ("live" as const)
                                : ("mendatang" as const),
                          };
                        }
                        if (i === idx) {
                          return { ...rd, status };
                        }
                        return rd;
                      });
                      setDraft({ ...draft, rundown: next });
                    }}
                    options={[
                      {
                        id: "mendatang",
                        label: "Terjadwal",
                        activeClass: "bg-[#0284C7] text-white",
                      },
                      {
                        id: "live",
                        label: "● LIVE",
                        activeClass: "bg-[#DC1E25] text-white",
                      },
                      {
                        id: "selesai",
                        label: "✓ Selesai",
                        activeClass: "bg-[#15803D] text-white",
                      },
                    ]}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        rundown: draft.rundown.filter((_, i) => i !== idx),
                      })
                    }
                    className="rounded-lg border border-red-200 bg-white p-1.5 text-[#DC1E25] hover:bg-red-50"
                    title="Hapus sesi"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Labeled Fields */}
              <div className="mt-3 grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>Jam Mulai</label>
                  <input
                    type="text"
                    value={item.startTime}
                    onChange={(e) => {
                      const next = [...draft.rundown];
                      next[idx] = { ...item, startTime: e.target.value };
                      setDraft({ ...draft, rundown: next });
                    }}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>Jam Selesai</label>
                  <input
                    type="text"
                    value={item.endTime}
                    onChange={(e) => {
                      const next = [...draft.rundown];
                      next[idx] = { ...item, endTime: e.target.value };
                      setDraft({ ...draft, rundown: next });
                    }}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className={LABEL_CLS}>Judul Agenda Kegiatan</label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...draft.rundown];
                      next[idx] = { ...item, title: e.target.value };
                      setDraft({ ...draft, rundown: next });
                    }}
                    className={`${INPUT_CLS} font-semibold`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>Lokasi / Zona</label>
                  <input
                    type="text"
                    value={item.zone}
                    onChange={(e) => {
                      const next = [...draft.rundown];
                      next[idx] = { ...item, zone: e.target.value };
                      setDraft({ ...draft, rundown: next });
                    }}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>PIC / Seksi</label>
                  <input
                    type="text"
                    value={item.pic}
                    onChange={(e) => {
                      const next = [...draft.rundown];
                      next[idx] = { ...item, pic: e.target.value };
                      setDraft({ ...draft, rundown: next });
                    }}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="sm:col-span-12">
                  <label className={LABEL_CLS}>Keterangan / Catatan Sesi</label>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => {
                      const next = [...draft.rundown];
                      next[idx] = { ...item, description: e.target.value };
                      setDraft({ ...draft, rundown: next });
                    }}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                rundown: [
                  ...draft.rundown,
                  {
                    id: `rd-${Date.now()}`,
                    startTime: "15.30",
                    endTime: "16.00",
                    title: "Sesi Tambahan",
                    description: "Keterangan kegiatan...",
                    zone: "Zona B",
                    pic: "Sie Acara",
                    status: "mendatang",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-white px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-teal-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Sesi Acara
          </button>
        </div>
      )}

      {/* 6. Doorprize (Minimalist Compact List — tanpa sponsor & deskripsi) */}
      {subTab === "doorprize" && (
        <div className="mt-5 space-y-2.5">
          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {draft.doorprizes.map((dp, idx) => (
              <div
                key={dp.id}
                className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 transition hover:bg-[#FDFBF7]"
              >
                <span className="w-7 shrink-0 rounded-md bg-[#14532D] py-0.5 text-center font-mono text-[10px] font-bold text-white">
                  #{idx + 1}
                </span>

                <input
                  type="text"
                  placeholder="Nama Hadiah"
                  value={dp.name}
                  onChange={(e) => {
                    const next = [...draft.doorprizes];
                    next[idx] = { ...dp, name: e.target.value };
                    setDraft({ ...draft, doorprizes: next });
                  }}
                  className="min-w-[180px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold outline-none focus:border-[#0284C7]"
                />

                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    value={dp.quantity}
                    onChange={(e) => {
                      const next = [...draft.doorprizes];
                      next[idx] = { ...dp, quantity: Number(e.target.value) };
                      setDraft({ ...draft, doorprizes: next });
                    }}
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center font-mono text-xs font-bold outline-none focus:border-[#0284C7]"
                    title="Jumlah Unit"
                  />
                  <span className="text-[11px] text-slate-400">unit</span>
                </div>

                <SegmentedToggle
                  value={dp.category}
                  onChange={(category) => {
                    const next = [...draft.doorprizes];
                    next[idx] = { ...dp, category };
                    setDraft({ ...draft, doorprizes: next });
                  }}
                  options={[
                    { id: "Hadiah Utama", label: "Utama", activeClass: "bg-[#DC1E25] text-white" },
                    { id: "Hadiah Menengah", label: "Menengah", activeClass: "bg-[#0284C7] text-white" },
                    { id: "Hadiah Hiburan", label: "Hiburan", activeClass: "bg-[#15803D] text-white" },
                  ]}
                />

                <div className="flex items-center gap-1.5">
                  {dp.imageUrl && (
                    <img
                      src={dp.imageUrl}
                      alt={dp.name}
                      className="h-7 w-10 rounded border border-slate-200 object-cover"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0284C7]/40 bg-[#E0F2FE]/50 px-2.5 py-1.5 text-[11px] font-bold text-[#0284C7] hover:bg-[#0284C7] hover:text-white">
                    <Upload className="h-3 w-3" />
                    Foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            const next = [...draft.doorprizes];
                            next[idx] = { ...dp, imageUrl: reader.result };
                            setDraft({ ...draft, doorprizes: next });
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      doorprizes: draft.doorprizes.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded-lg border border-red-200 bg-white p-1.5 text-[#DC1E25] hover:bg-red-50"
                  title="Hapus hadiah"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                doorprizes: [
                  ...draft.doorprizes,
                  {
                    id: `dp-${Date.now()}`,
                    name: "Hadiah Baru",
                    category: "Hadiah Hiburan",
                    quantity: 1,
                    sponsor: "",
                    description: "",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-white px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-teal-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Hadiah
          </button>
        </div>
      )}

      {/* 7. Bagan Organisasi Panitia (Toggle Level + Kontak Darurat) */}
      {subTab === "committee" && (
        <div className="mt-5 space-y-3">
          {draft.committee.map((cm, idx) => (
            <div
              key={cm.id}
              className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 transition hover:border-teal-300"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#14532D] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    #{idx + 1}
                  </span>
                  <span className="text-xs font-bold text-[#17252A]">
                    {cm.name}
                  </span>
                  {cm.isEmergency && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-[#DC1E25]">
                      Darurat
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SegmentedToggle
                    value={cm.level ?? "koordinator"}
                    onChange={(level) => {
                      const next = [...draft.committee];
                      next[idx] = { ...cm, level };
                      setDraft({ ...draft, committee: next });
                    }}
                    options={[
                      { id: "ketua", label: "Ketua", activeClass: "bg-[#14532D] text-white" },
                      { id: "inti", label: "Inti", activeClass: "bg-[#0284C7] text-white" },
                      { id: "koordinator", label: "Koord.", activeClass: "bg-[#15803D] text-white" },
                    ]}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...draft.committee];
                      next[idx] = { ...cm, isEmergency: !cm.isEmergency };
                      setDraft({ ...draft, committee: next });
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      cm.isEmergency
                        ? "border-[#DC1E25] bg-[#DC1E25] text-white"
                        : "border-slate-300 bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {cm.isEmergency ? "Kontak Darurat ✓" : "+ Darurat"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        committee: draft.committee.filter((_, i) => i !== idx),
                      })
                    }
                    className="rounded-lg border border-red-200 bg-white p-1.5 text-[#DC1E25] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <label className={LABEL_CLS}>Nama Lengkap</label>
                  <input
                    type="text"
                    value={cm.name}
                    onChange={(e) => {
                      const next = [...draft.committee];
                      next[idx] = { ...cm, name: e.target.value };
                      setDraft({ ...draft, committee: next });
                    }}
                    className={`${INPUT_CLS} font-semibold`}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL_CLS}>Jabatan Panitia</label>
                  <input
                    type="text"
                    value={cm.role}
                    onChange={(e) => {
                      const next = [...draft.committee];
                      next[idx] = { ...cm, role: e.target.value };
                      setDraft({ ...draft, committee: next });
                    }}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL_CLS}>Bidang / Seksi</label>
                  <input
                    type="text"
                    value={cm.division}
                    onChange={(e) => {
                      const next = [...draft.committee];
                      next[idx] = { ...cm, division: e.target.value };
                      setDraft({ ...draft, committee: next });
                    }}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL_CLS}>No. WhatsApp (Format 628...)</label>
                  <input
                    type="text"
                    value={cm.whatsapp}
                    onChange={(e) => {
                      const next = [...draft.committee];
                      next[idx] = { ...cm, whatsapp: e.target.value };
                      setDraft({ ...draft, committee: next });
                    }}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                committee: [
                  ...draft.committee,
                  {
                    id: `cm-${Date.now()}`,
                    name: "Nama Panitia",
                    role: "Koordinator Seksi",
                    division: "Operasional",
                    whatsapp: "6281234567890",
                    level: "koordinator",
                    isEmergency: false,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-white px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-teal-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Anggota Panitia
          </button>
        </div>
      )}

      {/* 8. Tata Tertib */}
      {subTab === "rules" && (
        <div className="mt-5 space-y-4">
          {draft.rules.map((cat, idx) => (
            <div
              key={cat.id}
              className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4"
            >
              <label className={LABEL_CLS}>Kategori Aturan #{idx + 1}</label>
              <input
                type="text"
                value={cat.title}
                onChange={(e) => {
                  const next = [...draft.rules];
                  next[idx] = { ...cat, title: e.target.value };
                  setDraft({ ...draft, rules: next });
                }}
                className={`${INPUT_CLS} font-bold`}
              />
              <label className={`${LABEL_CLS} mt-3`}>
                Daftar Poin Aturan (Satu poin per baris)
              </label>
              <textarea
                rows={4}
                value={cat.items.join("\n")}
                onChange={(e) => {
                  const next = [...draft.rules];
                  next[idx] = {
                    ...cat,
                    items: e.target.value.split("\n").filter(Boolean),
                  };
                  setDraft({ ...draft, rules: next });
                }}
                className={INPUT_CLS}
              />
            </div>
          ))}
        </div>
      )}

      {/* 9. Album Pasca-Acara */}
      {subTab === "albums" && (
        <div className="mt-5 space-y-3">
          {draft.postEventAlbums.map((alb, idx) => (
            <div
              key={alb.id}
              className="grid gap-3 rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-4">
                <label className={LABEL_CLS}>Judul Album</label>
                <input
                  type="text"
                  value={alb.title}
                  onChange={(e) => {
                    const next = [...draft.postEventAlbums];
                    next[idx] = { ...alb, title: e.target.value };
                    setDraft({ ...draft, postEventAlbums: next });
                  }}
                  className={`${INPUT_CLS} font-semibold`}
                />
              </div>
              <div className="sm:col-span-3">
                <label className={LABEL_CLS}>Status / Keterangan</label>
                <input
                  type="text"
                  value={alb.statusLabel}
                  onChange={(e) => {
                    const next = [...draft.postEventAlbums];
                    next[idx] = { ...alb, statusLabel: e.target.value };
                    setDraft({ ...draft, postEventAlbums: next });
                  }}
                  className={INPUT_CLS}
                />
              </div>
              <div className="sm:col-span-4">
                <label className={LABEL_CLS}>Link Google Drive / Foto</label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={alb.linkUrl}
                  onChange={(e) => {
                    const next = [...draft.postEventAlbums];
                    next[idx] = { ...alb, linkUrl: e.target.value };
                    setDraft({ ...draft, postEventAlbums: next });
                  }}
                  className={INPUT_CLS}
                />
              </div>
              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      postEventAlbums: draft.postEventAlbums.filter(
                        (_, i) => i !== idx
                      ),
                    })
                  }
                  className="rounded-lg border border-red-200 bg-white p-2 text-[#DC1E25] hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                postEventAlbums: [
                  ...draft.postEventAlbums,
                  {
                    id: `alb-${Date.now()}`,
                    title: "Album Baru",
                    statusLabel: "Tersedia",
                    linkUrl: "",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-white px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-teal-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Album Dokumentasi
          </button>
        </div>
      )}
    </div>
  );
}
