export interface EventMeta {
  title: string;
  shortTitle: string;
  tagline: string;
  decorativeSubtitle: string;
  anniversaryLogoUrl: string;
  dateLabel: string;
  isoDate: string;
  timeLabel: string;
  venueName: string;
  venueAddress: string;
  mapsUrl: string;
  meetingPoint: string;
  dresscode: string;
  registrationOpen: boolean;
  registrationStart: string;
  registrationEnd: string;
}

export interface PrepMilestone {
  id: string;
  step: string;
  date?: string;
  title: string;
  detail: string;
  status: "selesai" | "berjalan" | "mendatang";
}

export interface RundownItem {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  description: string;
  zone: string;
  pic: string;
  status: "selesai" | "live" | "mendatang";
}

export interface CommitteeMember {
  id: string;
  name: string;
  role: string;
  division: string;
  whatsapp: string;
  level: "ketua" | "inti" | "koordinator";
  isEmergency?: boolean;
}

export interface DoorprizeItem {
  id: string;
  name: string;
  category: "Hadiah Utama" | "Hadiah Menengah" | "Hadiah Hiburan";
  quantity: number;
  sponsor: string;
  description: string;
  imageUrl?: string;
}

export interface RuleCategory {
  id: string;
  title: string;
  items: string[];
}

export interface VenueZone {
  code: string;
  name: string;
  detail: string;
}

export interface PostEventAlbum {
  id: string;
  title: string;
  statusLabel: string;
  linkUrl: string;
}

export interface MemoryPhoto {
  id: string;
  title: string;
  year: string;
  caption: string;
  imageUrl: string;
}

export interface RegisteredMember {
  nik: string;
  full_name: string;
  department: string;
  phone_wa?: string;
}

export interface SiteMasterData {
  eventMeta: EventMeta;
  prepTimeline: PrepMilestone[];
  venueZones: VenueZone[];
  rundown: RundownItem[];
  committee: CommitteeMember[];
  doorprizes: DoorprizeItem[];
  rules: RuleCategory[];
  memoryGallery: MemoryPhoto[];
  postEventAlbums: PostEventAlbum[];
  registeredMembers: RegisteredMember[];
}

export interface MemberSurvey {
  id?: string;
  employee_id: string;
  full_name: string;
  department: string;
  phone_wa: string;
  attendance_status: "hadir" | "tidak_hadir";
  absence_reason?: string;
  family_count: number;
  shirt_size: string;
  transport_mode: string;
  special_notes: string;
  ticket_code: string;
  is_checked_in: boolean;
  checked_in_at?: string | null;
  created_at?: string;
}

export interface DoorprizeWinner {
  id?: string;
  doorprize_id: string;
  doorprize_name: string;
  ticket_code: string;
  winner_name: string;
  winner_department: string;
  claim_status: "Sudah Diambil" | "Menunggu Pengambilan";
  drawn_at?: string;
}

export const DEFAULT_MASTER_DATA: SiteMasterData = {
  eventMeta: {
    title: "Anniversary ke-20 Serikat Buruh Garteks",
    shortTitle: "20th Garteks",
    tagline:
      "20 Tahun PK FSB Garteks KSBSI PT Yasunaga Indonesia — Bersama Menjaga Solidaritas & Kesejahteraan",
    decorativeSubtitle: "Family Gathering & Pantai Bahagia",
    anniversaryLogoUrl: "",
    dateLabel: "Minggu, 11 April 2027",
    isoDate: "2027-04-11T07:30:00+07:00",
    timeLabel: "07.30 WIB – 15.30 WIB",
    venueName: "Pantai Wisata & Taman Rindang Mekarsari",
    venueAddress: "Kawasan Pesisir & Taman Kelapa, Jalur Wisata Indah No. 20",
    mapsUrl: "https://maps.google.com/?q=Pantai+Wisata+Indonesia",
    meetingPoint:
      "Gerbang Utama Sekretariat (Pukul 06.00 WIB untuk Rombongan Bus)",
    dresscode:
      "Kaos Resmi Anniversary ke-20 (Nuansa Laut & Kelapa) + Sandal/Sepatu Santai",
    registrationOpen: true,
    registrationStart: "2027-01-01T00:00",
    registrationEnd: "2027-03-31T23:59",
  },
  prepTimeline: [
    {
      id: "prep-1",
      step: "Tahap 1",
      title: "Survei Lokasi Pantai & Izin",
      detail: "Booking area teduh & panggung utama selesai",
      status: "selesai",
    },
    {
      id: "prep-2",
      step: "Tahap 2",
      title: "Pendataan Angket & Kaos",
      detail: "Pengisian angket peserta & rekap ukuran kaos sedang berlangsung",
      status: "berjalan",
    },
    {
      id: "prep-3",
      step: "Tahap 3",
      title: "Finalisasi Bus & Doorprize",
      detail: "Penentuan armada bus, kupon konsumsi & hadiah utama",
      status: "mendatang",
    },
    {
      id: "prep-4",
      step: "Tahap 4",
      title: "Hari-H Gathering & Dokumentasi",
      detail: "Pelaksanaan acara puncak & unggah foto bersama",
      status: "mendatang",
    },
  ],
  venueZones: [
    {
      code: "ZONA A",
      name: "Gerbang Registrasi & Welcome Drink",
      detail:
        "Pintu masuk area rindang. Tunjukkan QR Tiket untuk verifikasi kupon doorprize & snack pagi.",
    },
    {
      code: "ZONA B",
      name: "Panggung Utama & Tikar Keluarga",
      detail:
        "Area teduh di bawah pepohonan kelapa untuk berkumpul, games pantai, dan undian doorprize.",
    },
    {
      code: "ZONA C",
      name: "Gazebo Konsumsi & Bazar UMKM",
      detail:
        "Pengambilan makan siang bersama, es kelapa segar, serta stand produk keluarga Garteks.",
    },
    {
      code: "ZONA D",
      name: "Posko P3K, Mushola & Parkir",
      detail:
        "Tersedia tim medis siaga, bilas pantai, mushola teduh, dan parkir terpisah motor/mobil.",
    },
  ],
  rundown: [
    {
      id: "rd-1",
      startTime: "07.30",
      endTime: "08.30",
      title: "Registrasi Ulang & Snack Pagi",
      description: "Scan QR tiket di Zona A untuk validasi kupon doorprize.",
      zone: "Zona A",
      pic: "Sie Registrasi",
      status: "selesai",
    },
    {
      id: "rd-2",
      startTime: "08.30",
      endTime: "09.15",
      title: "Pembukaan, Indonesia Raya & Mars Garteks",
      description: "Doa bersama & menyanyikan lagu kebangsaan serta Mars.",
      zone: "Zona B",
      pic: "Sie Acara",
      status: "live",
    },
    {
      id: "rd-3",
      startTime: "09.15",
      endTime: "10.00",
      title: "Sambutan & Pemotongan Tumpeng 20 Tahun",
      description: "Refleksi dua dekade solidaritas & seremoni tumpeng.",
      zone: "Zona B",
      pic: "Ketua Panitia",
      status: "mendatang",
    },
    {
      id: "rd-4",
      startTime: "10.00",
      endTime: "11.30",
      title: "Games Pantai, Pentas Anggota & Doorprize 1",
      description: "Lomba kekompakan keluarga & pengundian 25 hadiah hiburan.",
      zone: "Zona B",
      pic: "Sie Acara",
      status: "mendatang",
    },
    {
      id: "rd-5",
      startTime: "11.30",
      endTime: "13.00",
      title: "ISHOMA & Makan Siang Bersama",
      description: "Sholat & santap siang di gazebo teduh Zona C.",
      zone: "Zona C & D",
      pic: "Sie Konsumsi",
      status: "mendatang",
    },
    {
      id: "rd-6",
      startTime: "13.00",
      endTime: "14.45",
      title: "Pengundian Doorprize Utama & Hiburan Musik",
      description: "Pengundian Grand Prize Motor Listrik, Smart TV & Emas.",
      zone: "Zona B",
      pic: "Sie Doorprize",
      status: "mendatang",
    },
    {
      id: "rd-7",
      startTime: "14.45",
      endTime: "15.30",
      title: "Foto Bersama di Tepi Pantai & Penutupan",
      description: "Foto keluarga besar, bersih pantai & kepulangan tertib.",
      zone: "Zona B",
      pic: "All Panitia",
      status: "mendatang",
    },
  ],
  committee: [
    {
      id: "cm-1",
      name: "Topan K",
      role: "Penasehat",
      division: "Pengarah & Penasehat Acara",
      whatsapp: "6282117986634",
      level: "ketua",
    },
    {
      id: "cm-2",
      name: "Sayuti",
      role: "Ketua",
      division: "Ketua Panitia Pelaksana",
      whatsapp: "6285946700800",
      level: "ketua",
    },
    {
      id: "cm-3",
      name: "Arif R",
      role: "Sekretaris",
      division: "Kesekretariatan & Angket",
      whatsapp: "6289607143450",
      level: "inti",
    },
    {
      id: "cm-4",
      name: "Yulia",
      role: "Bendahara",
      division: "Keuangan & Pengadaan",
      whatsapp: "6281282428276",
      level: "inti",
    },
    {
      id: "cm-5",
      name: "Noni Novita",
      role: "Seksi Acara",
      division: "Koordinasi Acara",
      whatsapp: "",
      level: "koordinator",
    },
    {
      id: "cm-6",
      name: "Bambang",
      role: "Seksi Acara",
      division: "Koordinasi Acara",
      whatsapp: "6289525072174",
      level: "koordinator",
    },
    {
      id: "cm-7",
      name: "Ilman N",
      role: "Seksi Acara",
      division: "Koordinasi Acara",
      whatsapp: "6285210454561",
      level: "koordinator",
    },
    {
      id: "cm-8",
      name: "Ryan AW",
      role: "Seksi Konsumsi",
      division: "Konsumsi Peserta",
      whatsapp: "6285920089865",
      level: "koordinator",
    },
    {
      id: "cm-9",
      name: "Maksum",
      role: "Seksi Konsumsi",
      division: "Konsumsi Peserta",
      whatsapp: "6283808849118",
      level: "koordinator",
    },
    {
      id: "cm-10",
      name: "Agus S",
      role: "Seksi Konsumsi",
      division: "Konsumsi Peserta",
      whatsapp: "628179135120",
      level: "koordinator",
    },
    {
      id: "cm-11",
      name: "Tonny H",
      role: "Seksi Dokumentasi",
      division: "Foto & Video Acara",
      whatsapp: "6287771359006",
      level: "koordinator",
    },
    {
      id: "cm-12",
      name: "Ayattullah",
      role: "Seksi Dokumentasi",
      division: "Foto & Video Acara",
      whatsapp: "6281274116057",
      level: "koordinator",
    },
    {
      id: "cm-13",
      name: "Eko",
      role: "Perlengkapan / Peralatan",
      division: "Logistik & Sound",
      whatsapp: "6285719567801",
      level: "koordinator",
    },
    {
      id: "cm-14",
      name: "Fahmi",
      role: "Perlengkapan / Peralatan",
      division: "Logistik & Sound",
      whatsapp: "628985967044",
      level: "koordinator",
    },
    {
      id: "cm-15",
      name: "Irawan S",
      role: "Perlengkapan / Peralatan",
      division: "Logistik & Sound",
      whatsapp: "6281532795774",
      level: "koordinator",
    },
    {
      id: "cm-16",
      name: "Yulia",
      role: "Penerima Tamu",
      division: "Registrasi & Tamu",
      whatsapp: "6281282428276",
      level: "koordinator",
    },
    {
      id: "cm-17",
      name: "Ichi",
      role: "Penerima Tamu",
      division: "Registrasi & Tamu",
      whatsapp: "6285717846615",
      level: "koordinator",
    },
    {
      id: "cm-18",
      name: "Mahmudi",
      role: "Koordinator Fun Games",
      division: "Games & Hiburan",
      whatsapp: "628999506099",
      level: "koordinator",
    },
    {
      id: "cm-19",
      name: "Barmansyah",
      role: "Koordinator Fun Games",
      division: "Games & Hiburan",
      whatsapp: "6281808066200",
      level: "koordinator",
    },
    {
      id: "cm-20",
      name: "Kusnadi",
      role: "Koordinator Fun Games",
      division: "Games & Hiburan",
      whatsapp: "6287772809383",
      level: "koordinator",
    },
  ],
  doorprizes: [
    {
      id: "dp-1",
      name: "1 Unit Sepeda Motor Listrik",
      category: "Hadiah Utama",
      quantity: 1,
      sponsor: "Kas Organisasi & Mitra Koperasi",
      description:
        "Grand prize utama bagi anggota aktif yang hadir dan terverifikasi di lokasi.",
      imageUrl: "/doorprize-motor.png",
    },
    {
      id: "dp-2",
      name: "Smart TV LED 43 Inch",
      category: "Hadiah Utama",
      quantity: 2,
      sponsor: "Serikat Buruh Garteks",
      description: "Televisi pintar resolusi 4K untuk keluarga anggota.",
      imageUrl: "/doorprize-tv.png",
    },
    {
      id: "dp-3",
      name: "Logam Mulia 2 Gram",
      category: "Hadiah Utama",
      quantity: 3,
      sponsor: "Dana Solidaritas Anggota",
      description: "Emas murni bersertifikat resmi.",
      imageUrl: "/doorprize-emas.png",
    },
    {
      id: "dp-4",
      name: "Kulkas 2 Pintu & Mesin Cuci",
      category: "Hadiah Menengah",
      quantity: 4,
      sponsor: "Koperasi Karyawan",
      description: "2 unit kulkas dan 2 unit mesin cuci otomatis.",
    },
    {
      id: "dp-5",
      name: "Sepeda Lipat Dewasa",
      category: "Hadiah Menengah",
      quantity: 4,
      sponsor: "Mitra Kesehatan Kerja",
      description: "Mendukung gaya hidup sehat anggota.",
    },
    {
      id: "dp-6",
      name: "Paket Elektronik Rumah Tangga",
      category: "Hadiah Hiburan",
      quantity: 25,
      sponsor: "Donatur & Pengurus PUK",
      description:
        "Rice cooker, blender, kipas angin, kompor gas, dan voucher belanja.",
    },
  ],
  rules: [
    {
      id: "rl-1",
      title: "Registrasi, Atribut & Kehadiran",
      items: [
        "Setiap anggota wajib mengisi Portal Angket dengan NIK terdaftar untuk mendapatkan QR Tiket & Nomor Undian.",
        "Peserta wajib melakukan verifikasi ulang di Meja Registrasi (Zona A) antara pukul 07.30 – 09.00 WIB.",
        "Mengenakan kaos resmi Anniversary ke-20 atau pakaian sopan dan nyaman untuk kegiatan luar ruang.",
      ],
    },
    {
      id: "rl-2",
      title: "Keselamatan Pantai & Ketertiban",
      items: [
        "Dilarang keras membawa senjata tajam, minuman beralkohol, narkotika, maupun benda berbahaya lainnya.",
        "Orang tua yang membawa anak-anak wajib mengawasi putra-putrinya terutama saat bermain di bibir pantai.",
        "Menjaga sikap saling menghormati, kekeluargaan, dan nama baik organisasi Serikat Buruh Garteks.",
      ],
    },
    {
      id: "rl-3",
      title: "Kebersihan Alam & Klaim Doorprize",
      items: [
        "Mari jaga keasrian pantai dan pepohonan dengan tidak membuang sampah sembarangan.",
        "Pemenang doorprize wajib hadir secara fisik dan menunjukkan ID Card/NIK serta QR Tiket asli saat dipanggil.",
        "Hadiah yang belum diambil karena kendala darurat dapat diklaim maksimal 7 hari kerja di Sekretariat PUK.",
      ],
    },
  ],
  memoryGallery: [
    {
      id: "mem-1",
      title: "Foto Bersama Keluarga Besar Garteks",
      year: "2026",
      caption:
        "Momen hangat seluruh anggota dan keluarga berkumpul di bawah rindangnya pepohonan pada perayaan Anniversary ke-19.",
      imageUrl: "/gallery-group.png",
    },
    {
      id: "mem-2",
      title: "Pemotongan Tumpeng Syukuran",
      year: "2026",
      caption:
        "Prosesi syukuran dan doa bersama lintas departemen sebagai bentuk rasa syukur atas solidaritas pekerja yang terus terjaga.",
      imageUrl: "/gallery-tumpeng.png",
    },
    {
      id: "mem-3",
      title: "Games Kekompakan di Tepi Pantai",
      year: "2025",
      caption:
        "Keseruan lomba tarik tambang dan permainan keluarga yang mempererat keakraban antar anggota di Anniversary ke-18.",
      imageUrl: "/gallery-games.png",
    },
    {
      id: "mem-4",
      title: "Panggung Hiburan & Sore Kebersamaan",
      year: "2025",
      caption:
        "Suasana musik akustik dan lampu hangat saat penutupan acara bersama keluarga besar Garteks di kawasan pesisir.",
      imageUrl: "/gallery-stage.png",
    },
  ],
  postEventAlbums: [
    {
      id: "alb-1",
      title: "Sesi Pembukaan & Pemotongan Tumpeng",
      statusLabel: "Tersedia setelah acara selesai",
      linkUrl: "",
    },
    {
      id: "alb-2",
      title: "Games Pantai & Kebersamaan Departemen",
      statusLabel: "Tersedia setelah acara selesai",
      linkUrl: "",
    },
    {
      id: "alb-3",
      title: "Penyerahan Doorprize Utama",
      statusLabel: "Tersedia setelah acara selesai",
      linkUrl: "",
    },
    {
      id: "alb-4",
      title: "Foto Bersama Keluarga Besar Garteks",
      statusLabel: "Tersedia setelah acara selesai",
      linkUrl: "",
    },
  ],
  registeredMembers: [
    {
      nik: "YSN-0412",
      full_name: "Ahmad Fauzi",
      department: "Produksi Line A",
      phone_wa: "081298765432",
    },
    {
      nik: "YSN-0885",
      full_name: "Nurul Hidayah",
      department: "Quality Control (QC)",
      phone_wa: "081345678901",
    },
    {
      nik: "YSN-0103",
      full_name: "Dedi Kurniawan",
      department: "Maintenance & Engineering",
      phone_wa: "081211223344",
    },
    {
      nik: "YSN-0527",
      full_name: "Sri Wahyuni",
      department: "Warehouse & Logistik",
      phone_wa: "081399887766",
    },
  ],
};

export const DEPARTMENTS = [
  "Produksi Line A",
  "Produksi Line B",
  "Quality Control (QC)",
  "Warehouse & Logistik",
  "Maintenance & Engineering",
  "PPIC & Administrasi",
  "Lainnya",
];

export const INITIAL_DEMO_SURVEYS: MemberSurvey[] = [];

export const INITIAL_DEMO_WINNERS: DoorprizeWinner[] = [];
