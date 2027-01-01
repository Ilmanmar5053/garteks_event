import { MemberSurvey, SiteMasterData } from "./event-data";

export const SHIRT_SIZES = ["S", "M", "L", "XL", "XXL", "3XL", "4XL"] as const;

export function computeShirtBreakdown(surveys: MemberSurvey[]) {
  const hadir = surveys.filter((s) => s.attendance_status === "hadir");
  const counts: Record<string, number> = {};
  for (const sz of SHIRT_SIZES) counts[sz] = 0;
  for (const s of hadir) {
    const key = (s.shirt_size || "L").toUpperCase();
    counts[key] = (counts[key] || 0) + 1;
  }
  return {
    counts,
    totalShirts: hadir.length,
  };
}

function openPreviewWindow(title: string, htmlBody: string) {
  const doc = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111827; margin: 28px; font-size: 11.5px; background: #f8fafc; }
    .toolbar { max-width: 1000px; margin: 0 auto 14px; display: flex; justify-content: space-between; align-items: center; background: #14532D; color: #fff; padding: 10px 16px; border-radius: 10px; }
    .toolbar button { background: #fff; color: #14532D; border: 0; border-radius: 999px; padding: 6px 16px; font-weight: 700; font-size: 12px; cursor: pointer; }
    .sheet { max-width: 1000px; margin: 0 auto; background: #fff; padding: 28px 32px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .header { text-align: center; border-bottom: 2px solid #14532D; padding-bottom: 12px; margin-bottom: 16px; }
    .header h1 { margin: 0; font-size: 16px; color: #14532D; text-transform: uppercase; letter-spacing: 0.4px; }
    .header p { margin: 3px 0 0; font-size: 11.5px; color: #374151; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; margin: 14px 0 18px; }
    .stat { border: 1px solid #d1d5db; border-radius: 8px; padding: 8px 10px; text-align: center; background: #f0fdf4; }
    .stat .val { font-size: 18px; font-weight: 700; color: #14532D; }
    .stat .lbl { font-size: 9.5px; text-transform: uppercase; color: #4b5563; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #374151; padding: 5px 7px; font-size: 10.5px; vertical-align: middle; }
    th { background: #f0fdf4; color: #14532D; text-transform: uppercase; font-size: 9.5px; }
    .sig-row { margin-top: 34px; display: flex; justify-content: space-between; text-align: center; page-break-inside: avoid; }
    .sig-box { width: 30%; font-size: 11px; }
    .sig-space { height: 60px; }
    .sig-name { font-weight: 700; text-decoration: underline; }
    .note { margin-top: 14px; font-size: 10.5px; color: #374151; }
    @media print {
      body { background: #fff; margin: 10px; }
      .toolbar { display: none; }
      .sheet { box-shadow: none; padding: 0; border-radius: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>Pratinjau Dokumen PDF</strong> — ${title}</span>
    <button onclick="window.print()">Cetak / Simpan sebagai PDF</button>
  </div>
  <div class="sheet">${htmlBody}</div>
</body>
</html>`;

  const win = window.open("", "_blank", "width=1080,height=780");
  if (!win) return false;
  win.document.open();
  win.document.write(doc);
  win.document.close();
  return true;
}

function getSigners(master: SiteMasterData) {
  const ketua =
    master.committee.find(
      (c) =>
        c.role.toLowerCase().includes("ketua") &&
        !c.role.toLowerCase().includes("penasehat")
    )?.name ||
    master.committee.find((c) => c.level === "ketua")?.name ||
    "______________________";
  const sekretaris =
    master.committee.find((c) => c.role.toLowerCase().includes("sekretaris"))
      ?.name || "______________________";
  const logistik =
    master.committee.find(
      (c) =>
        c.role.toLowerCase().includes("lapangan") ||
        c.role.toLowerCase().includes("konsumsi") ||
        c.division.toLowerCase().includes("logistik")
    )?.name || "______________________";
  return { ketua, sekretaris, logistik };
}

export function previewFullSurveyReport(
  surveys: MemberSurvey[],
  master: SiteMasterData
): boolean {
  const totalMembers = master.registeredMembers.length;
  const hadir = surveys.filter((s) => s.attendance_status === "hadir");
  const tidakHadir = surveys.filter((s) => s.attendance_status === "tidak_hadir");
  const belumIsi = Math.max(0, totalMembers - surveys.length);
  const totalPlusKel = hadir.reduce(
    (acc, s) => acc + 1 + (Number(s.family_count) || 0),
    0
  );
  const motorCount = hadir.filter((s) =>
    s.transport_mode.toLowerCase().includes("motor")
  ).length;
  const mobilCount = hadir.filter((s) =>
    s.transport_mode.toLowerCase().includes("mobil")
  ).length;
  const { ketua, sekretaris } = getSigners(master);
  const printedAt = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const rows = surveys
    .map(
      (s, i) => `
      <tr>
        <td style="text-align:center">${i + 1}</td>
        <td style="font-family:monospace;font-weight:700">${s.ticket_code}</td>
        <td>${s.employee_id}</td>
        <td><strong>${s.full_name}</strong></td>
        <td>${s.department}</td>
        <td>${s.phone_wa}</td>
        <td style="text-align:center">${
          s.attendance_status === "hadir" ? "Hadir" : "Tidak Hadir"
        }</td>
        <td style="text-align:center">${
          s.attendance_status === "hadir" ? s.shirt_size : "-"
        }</td>
        <td style="text-align:center">${
          s.attendance_status === "hadir" ? `+${s.family_count}` : "-"
        }</td>
        <td style="text-align:center">${
          s.attendance_status === "hadir" ? s.transport_mode : "-"
        }</td>
        <td style="text-align:center">${
          s.is_checked_in ? "Check-In" : "Belum"
        }</td>
        <td>${s.absence_reason || s.special_notes || "-"}</td>
      </tr>`
    )
    .join("");

  return openPreviewWindow(
    "Laporan Angket Peserta Full",
    `
    <div class="header">
      <h1>Laporan Data Angket Keikutsertaan Peserta (Lengkap)</h1>
      <p><strong>${master.eventMeta.title}</strong></p>
      <p>${master.eventMeta.dateLabel} • ${master.eventMeta.venueName} • Dicetak: ${printedAt}</p>
    </div>
    <div class="stats">
      <div class="stat"><div class="val">${totalMembers}</div><div class="lbl">Total Anggota</div></div>
      <div class="stat"><div class="val">${hadir.length}</div><div class="lbl">Ikut / Hadir</div></div>
      <div class="stat"><div class="val">${tidakHadir.length}</div><div class="lbl">Tidak Ikut</div></div>
      <div class="stat"><div class="val">${belumIsi}</div><div class="lbl">Belum Isi</div></div>
      <div class="stat"><div class="val">${totalPlusKel}</div><div class="lbl">Total + Keluarga</div></div>
      <div class="stat"><div class="val">${motorCount}</div><div class="lbl">Motor</div></div>
      <div class="stat"><div class="val">${mobilCount}</div><div class="lbl">Mobil</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>No</th><th>Kode Tiket</th><th>NIK</th><th>Nama</th><th>Departemen</th><th>WA</th>
          <th>Kehadiran</th><th>Kaos</th><th>+Kel</th><th>Kendaraan</th><th>Scan</th><th>Alasan / Catatan</th>
        </tr>
      </thead>
      <tbody>${rows || '<tr><td colspan="12" style="text-align:center;padding:16px">Belum ada data angket.</td></tr>'}</tbody>
    </table>
    <div class="sig-row">
      <div class="sig-box">
        <div>Sekretaris Panitia,</div>
        <div class="sig-space"></div>
        <div class="sig-name">${sekretaris}</div>
      </div>
      <div class="sig-box"></div>
      <div class="sig-box">
        <div>Mengetahui & Mengesahkan,<br/>Ketua Panitia Pelaksana</div>
        <div class="sig-space"></div>
        <div class="sig-name">${ketua}</div>
      </div>
    </div>
    `
  );
}

export function previewMissingSurveyReport(
  surveys: MemberSurvey[],
  master: SiteMasterData
): boolean {
  const submittedNiks = new Set(
    surveys.map((s) => s.employee_id.trim().toLowerCase())
  );
  const members = master.registeredMembers || [];
  const missingMembers = members
    .filter((m) => !submittedNiks.has(m.nik.trim().toLowerCase()))
    .sort((a, b) => {
      const deptCmp = (a.department || "").localeCompare(b.department || "");
      return deptCmp !== 0
        ? deptCmp
        : (a.full_name || "").localeCompare(b.full_name || "");
    });

  // Department breakdown
  const deptMap = new Map<
    string,
    { total: number; filled: number; missing: number }
  >();
  for (const m of members) {
    const dept = m.department || "Lainnya";
    const entry = deptMap.get(dept) ?? { total: 0, filled: 0, missing: 0 };
    entry.total += 1;
    if (submittedNiks.has(m.nik.trim().toLowerCase())) {
      entry.filled += 1;
    } else {
      entry.missing += 1;
    }
    deptMap.set(dept, entry);
  }
  const deptRows = Array.from(deptMap.entries())
    .sort((a, b) => b[1].missing - a[1].missing)
    .map(([dept, st], idx) => {
      const pct = st.total > 0 ? Math.round((st.filled / st.total) * 100) : 0;
      return `
        <tr>
          <td style="text-align:center">${idx + 1}</td>
          <td><strong>${dept}</strong></td>
          <td style="text-align:center">${st.total}</td>
          <td style="text-align:center;color:#15803d;font-weight:700">${st.filled}</td>
          <td style="text-align:center;color:#dc1e25;font-weight:700">${st.missing}</td>
          <td style="text-align:center;font-family:monospace">${pct}%</td>
        </tr>`;
    })
    .join("");

  const missingRows = missingMembers
    .map(
      (m, i) => `
      <tr>
        <td style="text-align:center">${i + 1}</td>
        <td style="font-family:monospace">${m.nik}</td>
        <td><strong>${m.full_name}</strong></td>
        <td>${m.department || "-"}</td>
        <td>${m.phone_wa || "-"}</td>
        <td style="text-align:center;color:#dc1e25;font-weight:700">Belum Isi</td>
      </tr>`
    )
    .join("");

  const { ketua, sekretaris } = getSigners(master);
  const totalPct =
    members.length > 0
      ? Math.round(((members.length - missingMembers.length) / members.length) * 100)
      : 0;
  const printedAt = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return openPreviewWindow(
    "Laporan Anggota Belum Mengisi Angket",
    `
    <div class="header">
      <h1>Laporan Anggota Belum Mengisi Angket & Rekap Per Departemen</h1>
      <p><strong>${master.eventMeta.title}</strong></p>
      <p>${master.eventMeta.dateLabel} • ${master.eventMeta.venueName} • Dicetak: ${printedAt}</p>
    </div>
    <div class="stats">
      <div class="stat"><div class="val">${members.length}</div><div class="lbl">Total Anggota</div></div>
      <div class="stat"><div class="val" style="color:#15803d">${members.length - missingMembers.length}</div><div class="lbl">Sudah Isi</div></div>
      <div class="stat" style="background:#fef2f2"><div class="val" style="color:#dc1e25">${missingMembers.length}</div><div class="lbl">Belum Isi</div></div>
      <div class="stat" style="background:#e0f2fe"><div class="val" style="color:#0033b8">${totalPct}%</div><div class="lbl">Progress</div></div>
    </div>

    <p class="note"><strong>1. Statistik Pengisian Angket Per Departemen</strong> (diurutkan dari yang paling banyak belum mengisi)</p>
    <table>
      <thead>
        <tr>
          <th style="width:32px">No</th>
          <th>Departemen / Bagian</th>
          <th style="width:90px">Total Member</th>
          <th style="width:85px">Sudah Isi</th>
          <th style="width:85px">Belum Isi</th>
          <th style="width:75px">Progress</th>
        </tr>
      </thead>
      <tbody>${deptRows || '<tr><td colspan="6" style="text-align:center;padding:12px">Belum ada data anggota.</td></tr>'}</tbody>
    </table>

    <p class="note" style="margin-top:20px"><strong>2. Daftar Lengkap Anggota Belum Mengisi Angket (${missingMembers.length} Orang)</strong> — dikelompokkan per Departemen untuk koordinasi admin bagian</p>
    <table>
      <thead>
        <tr>
          <th style="width:32px">No</th>
          <th style="width:95px">NIK</th>
          <th>Nama Lengkap</th>
          <th>Departemen</th>
          <th style="width:110px">No. WA</th>
          <th style="width:85px">Status</th>
        </tr>
      </thead>
      <tbody>${missingRows || '<tr><td colspan="6" style="text-align:center;padding:14px;color:#15803d;font-weight:700">Seluruh anggota sudah mengisi angket!</td></tr>'}</tbody>
    </table>

    <div class="sig-row">
      <div class="sig-box">
        <div>Sekretaris Panitia,</div>
        <div class="sig-space"></div>
        <div class="sig-name">${sekretaris}</div>
      </div>
      <div class="sig-box"></div>
      <div class="sig-box">
        <div>Mengetahui & Mengesahkan,<br/>Ketua Panitia Pelaksana</div>
        <div class="sig-space"></div>
        <div class="sig-name">${ketua}</div>
      </div>
    </div>
    `
  );
}

export function previewShirtOrderReport(
  surveys: MemberSurvey[],
  master: SiteMasterData
): boolean {
  const hadir = surveys.filter((s) => s.attendance_status === "hadir");
  const { counts, totalShirts } = computeShirtBreakdown(surveys);
  const { ketua, sekretaris, logistik } = getSigners(master);
  const printedAt = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const statCards = SHIRT_SIZES.map(
    (sz) =>
      `<div class="stat"><div class="val">${counts[sz] || 0}</div><div class="lbl">Ukuran ${sz}</div></div>`
  ).join("");

  const rows = hadir
    .map(
      (s, i) => `
      <tr>
        <td style="text-align:center">${i + 1}</td>
        <td style="font-family:monospace">${s.employee_id}</td>
        <td><strong>${s.full_name}</strong></td>
        <td>${s.department}</td>
        <td>${s.phone_wa}</td>
        <td style="text-align:center;font-weight:700">${s.shirt_size}</td>
        <td style="text-align:center">1</td>
        <td style="height:28px"></td>
      </tr>`
    )
    .join("");

  return openPreviewWindow(
    "Berita Acara Pemesanan Kaos",
    `
    <div class="header">
      <h1>Berita Acara & Detail Pemesanan Kaos Peserta</h1>
      <p><strong>${master.eventMeta.title}</strong></p>
      <p>${master.eventMeta.dateLabel} • ${master.eventMeta.venueName} • Dicetak: ${printedAt}</p>
    </div>
    <p class="note"><strong>Ringkasan Statistik Ukuran Kaos (Total Peserta Memesan: ${totalShirts} Pcs)</strong></p>
    <div class="stats">
      ${statCards}
      <div class="stat" style="background:#e0f2fe"><div class="val" style="color:#0033b8">${totalShirts}</div><div class="lbl">Total Kaos</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:32px">No</th>
          <th style="width:90px">NIK</th>
          <th>Nama Lengkap</th>
          <th>Departemen</th>
          <th style="width:105px">No. WA</th>
          <th style="width:70px">Ukuran</th>
          <th style="width:55px">Qty</th>
          <th style="width:95px">Paraf Terima</th>
        </tr>
      </thead>
      <tbody>${rows || '<tr><td colspan="8" style="text-align:center;padding:16px">Belum ada pesanan kaos.</td></tr>'}</tbody>
    </table>
    <p class="note">
      Demikian berita acara dan rincian pemesanan kaos ini disusun berdasarkan data angket resmi anggota Serikat Buruh Garteks untuk digunakan sebagai dasar pengadaan & distribusi kaos panitia.
    </p>
    <div class="sig-row">
      <div class="sig-box">
        <div>Koordinator Logistik / Kaos,</div>
        <div class="sig-space"></div>
        <div class="sig-name">${logistik}</div>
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
    `
  );
}
