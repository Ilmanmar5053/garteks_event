-- =========================================================================
-- SKEMA DATABASE PORTAL ANNIVERSARY KE-20 SERIKAT BURUH GARTEKS YASUNAGA
-- Jalankan script ini di Supabase -> SQL Editor
-- =========================================================================

-- 1. Tabel Data Master Konten Web (CMS Panitia)
CREATE TABLE IF NOT EXISTS site_master_data (
  key TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Angket Keikutsertaan & Registrasi Peserta (RSVP)
CREATE TABLE IF NOT EXISTS members_survey (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  department TEXT NOT NULL,
  phone_wa TEXT NOT NULL,
  attendance_status TEXT NOT NULL CHECK (attendance_status IN ('hadir', 'tidak_hadir')),
  absence_reason TEXT DEFAULT '',
  family_count INTEGER NOT NULL DEFAULT 0,
  shirt_size TEXT NOT NULL DEFAULT 'L',
  transport_mode TEXT NOT NULL DEFAULT 'Kendaraan Pribadi',
  special_notes TEXT DEFAULT '',
  ticket_code TEXT UNIQUE NOT NULL,
  is_checked_in BOOLEAN NOT NULL DEFAULT FALSE,
  checked_in_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Pemenang Doorprize
CREATE TABLE IF NOT EXISTS doorprize_winners (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  doorprize_id TEXT NOT NULL,
  doorprize_name TEXT NOT NULL,
  ticket_code TEXT NOT NULL,
  winner_name TEXT NOT NULL,
  winner_department TEXT NOT NULL,
  claim_status TEXT NOT NULL DEFAULT 'Menunggu Pengambilan' CHECK (claim_status IN ('Sudah Diambil', 'Menunggu Pengambilan')),
  drawn_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Angket Evaluasi Pasca-Acara
CREATE TABLE IF NOT EXISTS post_event_feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  member_name TEXT DEFAULT 'Anonim',
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  favorite_moment TEXT DEFAULT '',
  suggestion TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS)
-- =========================================================================
ALTER TABLE site_master_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE members_survey ENABLE ROW LEVEL SECURITY;
ALTER TABLE doorprize_winners ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_event_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read site_master_data" ON site_master_data FOR SELECT USING (true);
CREATE POLICY "Public upsert site_master_data" ON site_master_data FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update site_master_data" ON site_master_data FOR UPDATE USING (true);

CREATE POLICY "Public read members_survey" ON members_survey FOR SELECT USING (true);
CREATE POLICY "Public insert members_survey" ON members_survey FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update check-in" ON members_survey FOR UPDATE USING (true);

CREATE POLICY "Public read doorprize_winners" ON doorprize_winners FOR SELECT USING (true);
CREATE POLICY "Public insert doorprize_winners" ON doorprize_winners FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update doorprize_winners" ON doorprize_winners FOR UPDATE USING (true);

CREATE POLICY "Public read feedback" ON post_event_feedback FOR SELECT USING (true);
CREATE POLICY "Public insert feedback" ON post_event_feedback FOR INSERT WITH CHECK (true);
