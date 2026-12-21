-- Skema database MySQL dan data awal (seed) untuk aplikasi operasional Bostom Gadai.

CREATE DATABASE IF NOT EXISTS bostom_gadai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bostom_gadai;

-- 1. Outlet & Staf
CREATE TABLE outlets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  city VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  phone VARCHAR(30) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE staff (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  outlet_id BIGINT UNSIGNED NOT NULL,
  username VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('STAFF', 'HEAD_OUTLET', 'ADMIN') NOT NULL DEFAULT 'STAFF',
  last_login_at DATETIME NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_staff_username (username),
  KEY idx_staff_outlet (outlet_id),
  CONSTRAINT fk_staff_outlet FOREIGN KEY (outlet_id) REFERENCES outlets(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Nasabah
CREATE TABLE customers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nik CHAR(16) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  ktp_photo_url TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_customers_nik (nik),
  KEY idx_customers_name (full_name),
  CONSTRAINT chk_customers_nik CHECK (nik REGEXP '^[0-9]{16}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Master Kategori & Checklist Kondisi Inspeksi
CREATE TABLE item_categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(60) NOT NULL,
  UNIQUE KEY uq_item_categories_code (code),
  UNIQUE KEY uq_item_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE condition_groups (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tab_key ENUM('fisik', 'layar', 'fungsi') NOT NULL,
  group_key VARCHAR(40) NOT NULL,
  label VARCHAR(80) NOT NULL,
  select_mode ENUM('single', 'multi') NOT NULL DEFAULT 'multi',
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  UNIQUE KEY uq_condition_groups_key (group_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE condition_options (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  group_id INT UNSIGNED NOT NULL,
  label VARCHAR(80) NOT NULL,
  is_normal TINYINT(1) NOT NULL DEFAULT 0,
  deduction_amount BIGINT UNSIGNED NOT NULL DEFAULT 0,
  UNIQUE KEY uq_condition_option (group_id, label),
  CONSTRAINT fk_condition_options_group FOREIGN KEY (group_id) REFERENCES condition_groups(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Barang Jaminan & Hasil Inspeksi
CREATE TABLE pawn_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  item_type VARCHAR(60) NOT NULL,
  brand VARCHAR(60) NOT NULL,
  model_name VARCHAR(120) NOT NULL,
  imei_or_serial VARCHAR(80) NULL,
  is_batangan TINYINT(1) NOT NULL DEFAULT 0,
  signal_status VARCHAR(60) NULL,
  storage_capacity VARCHAR(30) NULL,
  extra_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_pawn_items_category (category_id),
  KEY idx_pawn_items_imei (imei_or_serial),
  CONSTRAINT fk_pawn_items_category FOREIGN KEY (category_id) REFERENCES item_categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pawn_item_photos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pawn_item_id BIGINT UNSIGNED NOT NULL,
  photo_type ENUM('REBOOT_SIM', 'LAYAR_PUTIH', 'LAINNYA') NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_pawn_item_photos_item (pawn_item_id),
  CONSTRAINT fk_pawn_item_photos_item FOREIGN KEY (pawn_item_id) REFERENCES pawn_items(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pawn_item_conditions (
  pawn_item_id BIGINT UNSIGNED NOT NULL,
  condition_option_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (pawn_item_id, condition_option_id),
  CONSTRAINT fk_pic_item FOREIGN KEY (pawn_item_id) REFERENCES pawn_items(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_pic_option FOREIGN KEY (condition_option_id) REFERENCES condition_options(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Transaksi Gadai
CREATE TABLE pawn_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  no_transaksi VARCHAR(30) NOT NULL,
  outlet_id BIGINT UNSIGNED NOT NULL,
  staff_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  pawn_item_id BIGINT UNSIGNED NOT NULL,
  taksiran_maks BIGINT UNSIGNED NOT NULL,
  pinjaman_pokok BIGINT UNSIGNED NOT NULL,
  biaya_admin_jasa BIGINT UNSIGNED NOT NULL,
  sisa_hutang BIGINT UNSIGNED NOT NULL,
  tanggal_gadai DATE NOT NULL DEFAULT (CURRENT_DATE),
  tanggal_jatuh_tempo DATE NOT NULL,
  status ENUM('AKTIF', 'PERPANJANGAN', 'LUNAS', 'LELANG') NOT NULL DEFAULT 'AKTIF',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tx_no (no_transaksi),
  UNIQUE KEY uq_tx_pawn_item (pawn_item_id),
  KEY idx_tx_due_status (status, tanggal_jatuh_tempo),
  KEY idx_tx_outlet (outlet_id),
  KEY idx_tx_customer (customer_id),
  CONSTRAINT fk_tx_outlet FOREIGN KEY (outlet_id) REFERENCES outlets(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_tx_staff FOREIGN KEY (staff_id) REFERENCES staff(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_tx_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_tx_pawn_item FOREIGN KEY (pawn_item_id) REFERENCES pawn_items(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Log Pengingat (Salin / Kirim WA)
CREATE TABLE reminder_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  transaction_id BIGINT UNSIGNED NOT NULL,
  sent_by_staff_id BIGINT UNSIGNED NOT NULL,
  channel ENUM('WHATSAPP', 'COPY_TEXT') NOT NULL,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_reminder_tx (transaction_id),
  CONSTRAINT fk_reminder_tx FOREIGN KEY (transaction_id) REFERENCES pawn_transactions(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_reminder_staff FOREIGN KEY (sent_by_staff_id) REFERENCES staff(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Pengaduan / Form Pelaporan Internal
CREATE TABLE complaints (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  report_code VARCHAR(30) NOT NULL,
  nik VARCHAR(30) NOT NULL,
  reporter_name VARCHAR(120) NOT NULL,
  outlet_id BIGINT UNSIGNED NOT NULL,
  report_type ENUM('INDIKASI_KECURANGAN', 'PROSES_KERJA', 'LAINNYA') NOT NULL,
  description TEXT NOT NULL,
  status ENUM('BARU', 'DIPROSES', 'SELESAI') NOT NULL DEFAULT 'BARU',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_complaints_code (report_code),
  KEY idx_complaints_outlet_status (outlet_id, status),
  CONSTRAINT fk_complaints_outlet FOREIGN KEY (outlet_id) REFERENCES outlets(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE complaint_attachments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  complaint_id BIGINT UNSIGNED NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  mime_type VARCHAR(100) NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_attachments_complaint (complaint_id),
  CONSTRAINT fk_attachments_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed data awal
INSERT INTO outlets (name, city, address, phone) VALUES
  ('Outlet Jakarta Selatan — Kemang', 'Jakarta Selatan', 'Jl. Kemang Raya No. 42, Mampang Prapatan, Jakarta Selatan 12730', '(021) 555-0142'),
  ('Outlet Bandung — Dago', 'Bandung', 'Jl. Ir. H. Juanda No. 118, Coblong, Kota Bandung 40132', '(022) 555-0188'),
  ('Outlet Surabaya — Kertajaya', 'Surabaya', 'Jl. Kertajaya No. 89, Gubeng, Kota Surabaya 60282', '(031) 555-0194');

INSERT INTO item_categories (code, name) VALUES
  ('CAT001', 'ELEKTRONIK'),
  ('CAT003', 'KENDARAAN'),
  ('CAT004', 'EMAS/LM');

INSERT INTO condition_groups (tab_key, group_key, label, select_mode, sort_order) VALUES
  ('fisik',  'kelengkapan', 'Kelengkapan',                'multi',  1),
  ('fisik',  'body-umum',   'Body (Umum)',                'multi',  2),
  ('fisik',  'body-gompal', 'Body (Gompal)',              'single', 3),
  ('fisik',  'body-jamur',  'Body (Jamur)',               'single', 4),
  ('fisik',  'body-lecet',  'Body (Lecet)',               'single', 5),
  ('fisik',  'body-retak',  'Body (Retak)',               'multi',  6),
  ('layar',  'layar-umum',  'Layar (Umum)',               'multi',  7),
  ('layar',  'layar-ws-bs', 'Layar (WS/BS)',              'multi',  8),
  ('layar',  'layar-lecet', 'Layar (Lecet)',              'multi',  9),
  ('fungsi', 'kamera',      'Kamera',                     'multi',  10),
  ('fungsi', 'khusus',      'Khusus',                     'multi',  11),
  ('fungsi', 'baterai',     'Kesehatan Baterai',          'single', 12);

INSERT INTO condition_options (group_id, label, is_normal, deduction_amount)
SELECT id, 'Normal', 1, 0 FROM condition_groups;

INSERT INTO condition_options (group_id, label, is_normal, deduction_amount)
SELECT cg.id, opts.label, 0, 250000
FROM condition_groups cg
JOIN (
  SELECT 'kelengkapan' AS gk, 'Dus' AS label UNION ALL
  SELECT 'kelengkapan', 'Charger' UNION ALL
  SELECT 'kelengkapan', 'TP Charger' UNION ALL
  SELECT 'kelengkapan', 'Earphone' UNION ALL
  SELECT 'body-umum', 'Penyok Parah' UNION ALL
  SELECT 'body-umum', 'Melengkung' UNION ALL
  SELECT 'body-umum', 'Cat Terkelupas' UNION ALL
  SELECT 'body-umum', 'Batre Melembung' UNION ALL
  SELECT 'body-umum', 'Tombol Volume Rusak' UNION ALL
  SELECT 'body-umum', 'Tombol Power Rusak' UNION ALL
  SELECT 'body-gompal', 'Mulus' UNION ALL
  SELECT 'body-gompal', 'Kecil' UNION ALL
  SELECT 'body-gompal', 'Banyak' UNION ALL
  SELECT 'body-gompal', 'Dalam' UNION ALL
  SELECT 'body-jamur', 'Mulus' UNION ALL
  SELECT 'body-jamur', 'Sedikit' UNION ALL
  SELECT 'body-jamur', 'Sedang' UNION ALL
  SELECT 'body-jamur', 'Parah' UNION ALL
  SELECT 'body-lecet', 'Mulus' UNION ALL
  SELECT 'body-lecet', 'Halus' UNION ALL
  SELECT 'body-lecet', 'Sedang' UNION ALL
  SELECT 'body-lecet', 'Parah' UNION ALL
  SELECT 'body-retak', 'Bezzel' UNION ALL
  SELECT 'body-retak', 'Backdoor' UNION ALL
  SELECT 'layar-umum', 'Retak/Garis/Tidak Respon/Tdk Ori' UNION ALL
  SELECT 'layar-umum', 'Layar Gantian (Asli)' UNION ALL
  SELECT 'layar-umum', 'Layar Gantian (KW/Unknown)' UNION ALL
  SELECT 'layar-umum', 'Shadow/Pelangi Parah' UNION ALL
  SELECT 'layar-umum', 'Renggang Sedang' UNION ALL
  SELECT 'layar-umum', 'Renggang Parah' UNION ALL
  SELECT 'layar-ws-bs', 'BS 1 Titik' UNION ALL
  SELECT 'layar-ws-bs', 'BS > 1 Titik' UNION ALL
  SELECT 'layar-ws-bs', 'WS 1 Titik' UNION ALL
  SELECT 'layar-ws-bs', 'WS > 1 Titik' UNION ALL
  SELECT 'layar-lecet', 'Mulus' UNION ALL
  SELECT 'layar-lecet', 'Halus' UNION ALL
  SELECT 'layar-lecet', 'Lecet-lecet' UNION ALL
  SELECT 'layar-lecet', 'Baret' UNION ALL
  SELECT 'kamera', 'Retak' UNION ALL
  SELECT 'kamera', 'Gantian (Asli)' UNION ALL
  SELECT 'kamera', 'Gantian (KW/Unknown)' UNION ALL
  SELECT 'kamera', 'Flash Off' UNION ALL
  SELECT 'kamera', 'Kamera Off' UNION ALL
  SELECT 'khusus', 'Truetone Tdk Ada' UNION ALL
  SELECT 'khusus', 'Face ID Off' UNION ALL
  SELECT 'khusus', 'Fingerprint Off' UNION ALL
  SELECT 'khusus', 'Getar Off' UNION ALL
  SELECT 'khusus', 'Bypass' UNION ALL
  SELECT 'khusus', 'Port Charger Rusak' UNION ALL
  SELECT 'baterai', 'BH 100' UNION ALL
  SELECT 'baterai', 'BH 90-99' UNION ALL
  SELECT 'baterai', 'BH 81-89' UNION ALL
  SELECT 'baterai', 'BH < 80/Service'
) opts ON opts.gk = cg.group_key;
