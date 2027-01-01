import { EventMeta, MemberSurvey } from "./event-data";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function downloadTicketAsJpg(
  ticket: MemberSurvey,
  meta: EventMeta,
  qrSvgEl: SVGSVGElement | null
): Promise<boolean> {
  if (typeof window === "undefined" || !qrSvgEl) return false;

  const W = 1080;
  const H = 1520;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Soft coastal background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#E0F2FE");
  bg.addColorStop(0.5, "#F0FDF4");
  bg.addColorStop(1, "#FDFBF7");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Main white ticket card
  const cx = 70;
  const cy = 60;
  const cw = W - 140;
  const ch = H - 120;
  ctx.save();
  ctx.shadowColor = "rgba(20, 83, 45, 0.14)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, cx, cy, cw, ch, 40);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  // Header band
  ctx.save();
  drawRoundedRect(ctx, cx, cy, cw, 220, 40);
  ctx.clip();
  ctx.fillStyle = "#14532D";
  ctx.fillRect(cx, cy, cw, 220);
  ctx.restore();
  ctx.fillStyle = "#14532D";
  ctx.fillRect(cx, cy + 160, cw, 60);

  // Header Logo (optional fallback)
  try {
    const logoSrc = meta.anniversaryLogoUrl || "/logo-garteks.png";
    const logoImg = await loadImage(logoSrc);
    drawRoundedRect(ctx, cx + 48, cy + 48, 124, 124, 24);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    const scale = Math.min(100 / logoImg.width, 100 / logoImg.height);
    const lw = logoImg.width * scale;
    const lh = logoImg.height * scale;
    ctx.drawImage(
      logoImg,
      cx + 48 + (124 - lw) / 2,
      cy + 48 + (124 - lh) / 2,
      lw,
      lh
    );
  } catch {
    // skip logo if failed
  }

  // Header Text
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 36px Arial, sans-serif";
  ctx.fillText("E-TIKET CHECK-IN RESMI", cx + 200, cy + 92);
  ctx.fillStyle = "#BBF7D0";
  ctx.font = "600 26px Arial, sans-serif";
  ctx.fillText(meta.shortTitle || "Anniversary ke-20 Garteks", cx + 200, cy + 132);
  ctx.fillStyle = "#E0F2FE";
  ctx.font = "400 22px Arial, sans-serif";
  ctx.fillText(meta.dateLabel, cx + 200, cy + 168);

  // QR Frame
  const qrBoxSize = 480;
  const qrBoxX = (W - qrBoxSize) / 2;
  const qrBoxY = cy + 275;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#0F766E";
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 28);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  // Render SVG QR onto canvas
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(qrSvgEl);
  const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);
  try {
    const qrImg = await loadImage(svgUrl);
    ctx.drawImage(qrImg, qrBoxX + 40, qrBoxY + 40, qrBoxSize - 80, qrBoxSize - 80);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }

  // Ticket Code Pill
  ctx.fillStyle = "#F0FDF4";
  drawRoundedRect(ctx, (W - 460) / 2, qrBoxY + qrBoxSize + 36, 460, 76, 38);
  ctx.fill();
  ctx.fillStyle = "#DC1E25";
  ctx.font = "700 40px monospace";
  ctx.textAlign = "center";
  ctx.fillText(ticket.ticket_code, W / 2, qrBoxY + qrBoxSize + 88);

  // Dashed divider
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(cx + 40, qrBoxY + qrBoxSize + 152);
  ctx.lineTo(cx + cw - 40, qrBoxY + qrBoxSize + 152);
  ctx.stroke();
  ctx.setLineDash([]);

  // Participant Info
  const infoY = qrBoxY + qrBoxSize + 215;
  ctx.fillStyle = "#17252A";
  ctx.font = "700 42px Arial, sans-serif";
  ctx.fillText(ticket.full_name, W / 2, infoY);

  ctx.fillStyle = "#475569";
  ctx.font = "600 26px Arial, sans-serif";
  ctx.fillText(`${ticket.employee_id}  •  ${ticket.department}`, W / 2, infoY + 44);

  // Detail grid box
  const boxY = infoY + 84;
  ctx.fillStyle = "#F8FAFC";
  drawRoundedRect(ctx, cx + 60, boxY, cw - 120, 120, 20);
  ctx.fill();

  const cols = [
    { lbl: "UKURAN KAOS", val: ticket.shirt_size },
    { lbl: "KELUARGA", val: `+${ticket.family_count} Orang` },
    { lbl: "KENDARAAN", val: ticket.transport_mode },
  ];
  cols.forEach((c, idx) => {
    const colX = cx + 60 + ((cw - 120) / 3) * idx + (cw - 120) / 6;
    ctx.fillStyle = "#64748B";
    ctx.font = "700 18px Arial, sans-serif";
    ctx.fillText(c.lbl, colX, boxY + 44);
    ctx.fillStyle = "#14532D";
    ctx.font = "700 28px Arial, sans-serif";
    ctx.fillText(c.val, colX, boxY + 86);
  });

  // Venue & Mandatory Instruction Footer
  ctx.fillStyle = "#0284C7";
  ctx.font = "700 24px Arial, sans-serif";
  ctx.fillText(`${meta.venueName} • ${meta.timeLabel}`, W / 2, boxY + 175);

  ctx.fillStyle = "#DC1E25";
  ctx.font = "700 22px Arial, sans-serif";
  ctx.fillText(
    "WAJIB DISIMPAN & DITUNJUKKAN SAAT CHECK-IN",
    W / 2,
    boxY + 230
  );
  ctx.fillStyle = "#334155";
  ctx.font = "500 21px Arial, sans-serif";
  ctx.fillText(
    "serta untuk pengesahan & penukaran hadiah Doorprize di lokasi acara.",
    W / 2,
    boxY + 264
  );

  // Copyright
  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 18px Arial, sans-serif";
  ctx.fillText(
    "© 2027 Garteks Yasunaga",
    W / 2,
    cy + ch - 28
  );

  // Download as JPG
  const jpgUrl = canvas.toDataURL("image/jpeg", 0.94);
  const a = document.createElement("a");
  a.href = jpgUrl;
  a.download = `Tiket-QR-${ticket.ticket_code}.jpg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}

export function openTicketPdfPreview(
  ticket: MemberSurvey,
  meta: EventMeta,
  qrSvgEl: SVGSVGElement | null
): boolean {
  if (typeof window === "undefined" || !qrSvgEl) return false;
  const qrHtml = qrSvgEl.outerHTML;
  const logoSrc = meta.anniversaryLogoUrl || "/logo-garteks.png";

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>E-Tiket QR - ${ticket.ticket_code}</title>
  <style>
    @page { size: A5 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, sans-serif; background: #f0fdf4; margin: 0; padding: 16px; color: #17252a; display: flex; flex-direction: column; align-items: center; }
    .toolbar { width: 100%; max-width: 440px; display: flex; justify-content: space-between; align-items: center; background: #14532D; color: #fff; padding: 10px 14px; border-radius: 10px; margin-bottom: 12px; font-size: 12px; }
    .toolbar button { background: #fff; color: #14532D; border: 0; border-radius: 999px; padding: 6px 14px; font-weight: 700; cursor: pointer; }
    .ticket { width: 100%; max-width: 440px; background: #fff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 28px rgba(20,83,45,0.12); border: 1px solid #d1fae5; }
    .head { background: #14532D; color: #fff; padding: 16px 20px; display: flex; align-items: center; gap: 14px; }
    .head img { width: 48px; height: 48px; background: #fff; border-radius: 10px; padding: 4px; object-fit: contain; }
    .head h1 { margin: 0; font-size: 16px; }
    .head p { margin: 2px 0 0; font-size: 11px; color: #bbf7d0; }
    .body { padding: 20px; text-align: center; }
    .qr-box { display: inline-block; padding: 14px; border: 2px dashed #0f766e; border-radius: 16px; background: #fff; }
    .code { display: inline-block; margin-top: 12px; padding: 6px 20px; background: #f0fdf4; border-radius: 999px; font-family: monospace; font-size: 20px; font-weight: 700; color: #dc1e25; letter-spacing: 1px; }
    .divider { border-top: 2px dashed #cbd5e1; margin: 16px 0; }
    .name { font-size: 20px; font-weight: 700; margin: 0; }
    .sub { font-size: 12px; color: #475569; margin: 4px 0 12px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); background: #f8fafc; border-radius: 12px; padding: 10px; font-size: 12px; }
    .grid span { display: block; font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .grid strong { color: #14532d; }
    .venue { margin-top: 12px; font-size: 11px; font-weight: 700; color: #0284c7; }
    .warn { margin-top: 12px; padding: 8px 12px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; font-size: 10.5px; color: #b91c1c; font-weight: 700; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .ticket { box-shadow: none; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>E-Tiket Siap Cetak / PDF</strong></span>
    <button onclick="window.print()">Cetak / Simpan PDF</button>
  </div>
  <div class="ticket">
    <div class="head">
      <img src="${logoSrc}" alt="Logo" />
      <div>
        <h1>E-TIKET CHECK-IN RESMI</h1>
        <p>${meta.title} • ${meta.dateLabel}</p>
      </div>
    </div>
    <div class="body">
      <div class="qr-box">${qrHtml}</div>
      <div><span class="code">${ticket.ticket_code}</span></div>
      <div class="divider"></div>
      <p class="name">${ticket.full_name}</p>
      <p class="sub">${ticket.employee_id} • ${ticket.department}</p>
      <div class="grid">
        <div><span>Ukuran Kaos</span><strong>${ticket.shirt_size}</strong></div>
        <div><span>Keluarga</span><strong>+${ticket.family_count} Org</strong></div>
        <div><span>Kendaraan</span><strong>${ticket.transport_mode}</strong></div>
      </div>
      <p class="venue">${meta.venueName} • ${meta.timeLabel}</p>
      <div class="warn">WAJIB DISIMPAN & DITUNJUKKAN SAAT CHECK-IN DAN PENUKARAN HADIAH DOORPRIZE DI LOKASI.</div>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=560,height=780");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
