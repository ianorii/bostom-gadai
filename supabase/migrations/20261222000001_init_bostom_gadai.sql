-- Skema database PostgreSQL (Supabase) dan data master awal untuk Bostom Gadai.

CREATE TABLE IF NOT EXISTS outlets (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  city VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  phone VARCHAR(30),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff (
  id BIGSERIAL PRIMARY KEY,
  outlet_id BIGINT NOT NULL REFERENCES outlets(id) ON DELETE RESTRICT,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'STAFF' CHECK (role IN ('STAFF', 'HEAD_OUTLET', 'ADMIN')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY,
  nik VARCHAR(16) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS item_categories (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS condition_groups (
  id BIGSERIAL PRIMARY KEY,
  tab_key VARCHAR(20) NOT NULL CHECK (tab_key IN ('fisik', 'layar', 'fungsi')),
  group_key VARCHAR(60) NOT NULL UNIQUE,
  label VARCHAR(120) NOT NULL,
  select_mode VARCHAR(10) NOT NULL DEFAULT 'multi' CHECK (select_mode IN ('single', 'multi')),
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS condition_options (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL REFERENCES condition_groups(id) ON DELETE CASCADE,
  label VARCHAR(120) NOT NULL,
  is_normal BOOLEAN NOT NULL DEFAULT FALSE,
  deduction_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  UNIQUE (group_id, label)
);

CREATE TABLE IF NOT EXISTS pawn_items (
  id BIGSERIAL PRIMARY KEY,
  category_id BIGINT NOT NULL REFERENCES item_categories(id) ON DELETE RESTRICT,
  item_type VARCHAR(80) NOT NULL,
  brand VARCHAR(80) NOT NULL,
  model_name VARCHAR(160) NOT NULL,
  imei_or_serial VARCHAR(120),
  signal_status VARCHAR(80),
  storage_capacity VARCHAR(40),
  is_batangan BOOLEAN NOT NULL DEFAULT FALSE,
  extra_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pawn_item_photos (
  id BIGSERIAL PRIMARY KEY,
  pawn_item_id BIGINT NOT NULL REFERENCES pawn_items(id) ON DELETE CASCADE,
  photo_type VARCHAR(40) NOT NULL,
  file_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pawn_item_conditions (
  id BIGSERIAL PRIMARY KEY,
  pawn_item_id BIGINT NOT NULL REFERENCES pawn_items(id) ON DELETE CASCADE,
  condition_option_id BIGINT NOT NULL REFERENCES condition_options(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (pawn_item_id, condition_option_id)
);

CREATE TABLE IF NOT EXISTS pawn_transactions (
  id BIGSERIAL PRIMARY KEY,
  no_transaksi VARCHAR(40) NOT NULL UNIQUE,
  outlet_id BIGINT NOT NULL REFERENCES outlets(id) ON DELETE RESTRICT,
  staff_id BIGINT NOT NULL REFERENCES staff(id) ON DELETE RESTRICT,
  customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  pawn_item_id BIGINT NOT NULL REFERENCES pawn_items(id) ON DELETE RESTRICT,
  taksiran_maks NUMERIC(14, 2) NOT NULL DEFAULT 0,
  pinjaman_pokok NUMERIC(14, 2) NOT NULL DEFAULT 0,
  biaya_admin_jasa NUMERIC(14, 2) NOT NULL DEFAULT 0,
  sisa_hutang NUMERIC(14, 2) NOT NULL DEFAULT 0,
  tanggal_gadai DATE NOT NULL DEFAULT CURRENT_DATE,
  tanggal_jatuh_tempo DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'PERPANJANGAN', 'LUNAS', 'LELANG')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pawn_tx_status_due
  ON pawn_transactions(status, tanggal_jatuh_tempo);

CREATE TABLE IF NOT EXISTS reminder_logs (
  id BIGSERIAL PRIMARY KEY,
  transaction_id BIGINT NOT NULL REFERENCES pawn_transactions(id) ON DELETE CASCADE,
  sent_by_staff_id BIGINT NOT NULL REFERENCES staff(id) ON DELETE RESTRICT,
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('WHATSAPP', 'COPY_TEXT')),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaints (
  id BIGSERIAL PRIMARY KEY,
  report_code VARCHAR(40) NOT NULL UNIQUE,
  nik VARCHAR(30) NOT NULL,
  reporter_name VARCHAR(120) NOT NULL,
  outlet_id BIGINT NOT NULL REFERENCES outlets(id) ON DELETE RESTRICT,
  report_type VARCHAR(30) NOT NULL CHECK (report_type IN ('INDIKASI_KECURANGAN', 'PROSES_KERJA', 'LAINNYA')),
  description TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'BARU' CHECK (status IN ('BARU', 'DIPROSES', 'SELESAI')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaint_attachments (
  id BIGSERIAL PRIMARY KEY,
  complaint_id BIGINT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  mime_type VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Aktifkan RLS tanpa policy publik agar API PostgREST tidak terbuka ke anon;
-- akses dilakukan lewat server Next.js menggunakan DATABASE_URL.
ALTER TABLE outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE condition_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE condition_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE pawn_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE pawn_item_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pawn_item_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pawn_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaint_attachments ENABLE ROW LEVEL SECURITY;

-- Data master awal: outlet, kategori, dan checklist kondisi elektronik.
INSERT INTO outlets (name, city, address, phone) VALUES
  ('Outlet Jakarta Selatan — Kemang', 'Jakarta Selatan', 'Jl. Kemang Raya No. 42, Mampang Prapatan, Jakarta Selatan', '021-7190001'),
  ('Outlet Bandung — Dago', 'Bandung', 'Jl. Ir. H. Juanda No. 118, Coblong, Bandung', '022-2500002'),
  ('Outlet Surabaya — Darmo', 'Surabaya', 'Jl. Raya Darmo No. 75, Wonokromo, Surabaya', '031-5670003')
ON CONFLICT (name) DO NOTHING;

INSERT INTO item_categories (code, name) VALUES
  ('CAT001', 'ELEKTRONIK'),
  ('CAT003', 'KENDARAAN'),
  ('CAT004', 'EMAS/LM')
ON CONFLICT (code) DO NOTHING;

INSERT INTO condition_groups (tab_key, group_key, label, select_mode, sort_order) VALUES
  ('fisik', 'body', 'Kondisi Body / Rangka', 'multi', 1),
  ('fisik', 'frame', 'Bezel & Frame', 'multi', 2),
  ('fisik', 'camera_glass', 'Kaca Kamera Belakang', 'multi', 3),
  ('fisik', 'port', 'Port Charging / Tombol', 'multi', 4),
  ('layar', 'lcd', 'Panel LCD / OLED', 'multi', 1),
  ('layar', 'touch', 'Respons Sentuh', 'single', 2),
  ('layar', 'glass', 'Kaca Depan / Anti Gores', 'multi', 3),
  ('layar', 'biometric', 'Face ID / Fingerprint', 'single', 4),
  ('fungsi', 'battery', 'Kesehatan Baterai', 'single', 1),
  ('fungsi', 'speaker', 'Speaker & Mikrofon', 'multi', 2),
  ('fungsi', 'camera', 'Kamera Depan & Belakang', 'multi', 3),
  ('fungsi', 'network', 'Wi-Fi / Bluetooth / Sinyal', 'multi', 4)
ON CONFLICT (group_key) DO NOTHING;

INSERT INTO condition_options (group_id, label, is_normal, deduction_amount)
SELECT g.id, v.label, v.is_normal, v.deduction_amount
FROM (VALUES
  ('body', 'Normal / Mulus', TRUE, 0),
  ('body', 'Lecet halus', FALSE, 150000),
  ('body', 'Penyok ringan', FALSE, 350000),
  ('body', 'Retak backdoor', FALSE, 600000),
  ('frame', 'Normal / Rapi', TRUE, 0),
  ('frame', 'Cat mengelupas', FALSE, 150000),
  ('frame', 'Dent sudut', FALSE, 250000),
  ('camera_glass', 'Normal / Jernih', TRUE, 0),
  ('camera_glass', 'Baret tipis', FALSE, 100000),
  ('camera_glass', 'Retak kaca kamera', FALSE, 300000),
  ('port', 'Normal', TRUE, 0),
  ('port', 'Port longgar', FALSE, 200000),
  ('port', 'Tombol keras', FALSE, 200000),
  ('lcd', 'Normal', TRUE, 0),
  ('lcd', 'Shadow tipis', FALSE, 500000),
  ('lcd', 'Dead pixel', FALSE, 400000),
  ('lcd', 'Garis layar', FALSE, 1000000),
  ('touch', 'Normal', TRUE, 0),
  ('touch', 'Kurang responsif', FALSE, 350000),
  ('touch', 'Ghost touch', FALSE, 650000),
  ('glass', 'Normal / Mulus', TRUE, 0),
  ('glass', 'Baret halus', FALSE, 150000),
  ('glass', 'Retak kaca', FALSE, 750000),
  ('biometric', 'Normal', TRUE, 0),
  ('biometric', 'Tidak terbaca', FALSE, 700000),
  ('battery', 'Normal (85%+)', TRUE, 0),
  ('battery', 'Servis (<80%)', FALSE, 350000),
  ('battery', 'Kembung', FALSE, 500000),
  ('speaker', 'Normal', TRUE, 0),
  ('speaker', 'Sember / kecil', FALSE, 200000),
  ('speaker', 'Mic bermasalah', FALSE, 250000),
  ('camera', 'Normal', TRUE, 0),
  ('camera', 'Fokus bergetar', FALSE, 400000),
  ('camera', 'Berbintik / jamur', FALSE, 300000),
  ('network', 'Normal', TRUE, 0),
  ('network', 'Sinyal lemah', FALSE, 300000),
  ('network', 'Wi-Fi gagal nyala', FALSE, 450000)
) AS v(group_key, label, is_normal, deduction_amount)
JOIN condition_groups g ON g.group_key = v.group_key
ON CONFLICT (group_id, label) DO NOTHING;
