-- Data dummy opsional untuk pengembangan dan uji coba Bostom Gadai (PostgreSQL / Supabase).
-- Password seluruh akun staf contoh di bawah ini: admin123

INSERT INTO staff (outlet_id, username, password_hash, full_name, role, is_active)
SELECT o.id, v.username, '$2b$10$eDaGRVdACUZAKNLc0zPD9eJSFg1w/T9Ld0QCYhNGpacyVdDKe3lsm', v.full_name, v.role, TRUE
FROM (VALUES
  ('Outlet Jakarta Selatan — Kemang', 'raka.pratama', 'Raka Pratama', 'ADMIN'),
  ('Outlet Bandung — Dago', 'dina.sari', 'Dina Sari', 'HEAD_OUTLET'),
  ('Outlet Surabaya — Darmo', 'budi.hartono', 'Budi Hartono', 'STAFF')
) AS v(outlet_name, username, full_name, role)
JOIN outlets o ON o.name = v.outlet_name
ON CONFLICT (username) DO NOTHING;

INSERT INTO customers (nik, full_name, phone, address) VALUES
  ('3174011203900001', 'Budi Santoso', '081234567801', 'Jl. Kemang Timur No. 12, Jakarta Selatan'),
  ('3174011508920002', 'Siti Aminah', '081234567802', 'Jl. Bangka Raya No. 8, Jakarta Selatan'),
  ('3273012104880003', 'Andi Wijaya', '081234567803', 'Jl. Dipatiukur No. 33, Bandung'),
  ('3273010906950004', 'Dewi Lestari', '081234567804', 'Jl. Cihampelas No. 54, Bandung'),
  ('3578011402910005', 'Rizky Ramadhan', '081234567805', 'Jl. Diponegoro No. 21, Surabaya'),
  ('3578013011930006', 'Putri Maharani', '081234567806', 'Jl. Kartini No. 17, Surabaya'),
  ('3174012507890007', 'Hendra Gunawan', '081234567807', 'Jl. Fatmawati No. 66, Jakarta Selatan'),
  ('3273011101940008', 'Nadia Kusuma', '081234567808', 'Jl. Setiabudi No. 45, Bandung'),
  ('3578010505900009', 'Fajar Nugroho', '081234567809', 'Jl. Mayjen Sungkono No. 90, Surabaya'),
  ('3174011910960010', 'Rina Marlina', '081234567810', 'Jl. Antasari No. 27, Jakarta Selatan'),
  ('3273010209910011', 'Bagas Saputra', '081234567811', 'Jl. Riau No. 19, Bandung'),
  ('3578012803870012', 'Yuni Astuti', '081234567812', 'Jl. Basuki Rahmat No. 101, Surabaya')
ON CONFLICT (nik) DO NOTHING;

DO $$
DECLARE
  v_cat_el BIGINT;
  v_cat_kd BIGINT;
  v_outlet_jkt BIGINT;
  v_outlet_bdg BIGINT;
  v_outlet_sby BIGINT;
  v_staff_jkt BIGINT;
  v_staff_bdg BIGINT;
  v_staff_sby BIGINT;
  v_cust_id BIGINT;
  v_item_id BIGINT;
  v_rec RECORD;
BEGIN
  SELECT id INTO v_cat_el FROM item_categories WHERE code = 'CAT001' LIMIT 1;
  SELECT id INTO v_cat_kd FROM item_categories WHERE code = 'CAT003' LIMIT 1;
  SELECT id INTO v_outlet_jkt FROM outlets WHERE city = 'Jakarta Selatan' LIMIT 1;
  SELECT id INTO v_outlet_bdg FROM outlets WHERE city = 'Bandung' LIMIT 1;
  SELECT id INTO v_outlet_sby FROM outlets WHERE city = 'Surabaya' LIMIT 1;
  SELECT id INTO v_staff_jkt FROM staff WHERE username = 'raka.pratama' LIMIT 1;
  SELECT id INTO v_staff_bdg FROM staff WHERE username = 'dina.sari' LIMIT 1;
  SELECT id INTO v_staff_sby FROM staff WHERE username = 'budi.hartono' LIMIT 1;

  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GD-2612-1001', '3174011203900001', v_outlet_jkt, v_staff_jkt, v_cat_el, 'Smartphone', 'Apple', 'iPhone 15 Pro 256GB', 10000000, 9000000, 450000, -2),
      ('GD-2612-1002', '3174011508920002', v_outlet_jkt, v_staff_jkt, v_cat_el, 'Laptop', 'Apple', 'MacBook Air M2 256GB', 9000000, 7500000, 300000, -1),
      ('GD-2612-1003', '3273012104880003', v_outlet_bdg, v_staff_bdg, v_cat_el, 'Smartphone', 'Samsung', 'Galaxy S24 Ultra', 11000000, 8800000, 400000, -1),
      ('GD-2612-1004', '3273010906950004', v_outlet_bdg, v_staff_bdg, v_cat_el, 'Tablet', 'Apple', 'iPad Pro 11 M2', 9000000, 7800000, 400000, 0),
      ('GD-2612-1005', '3578011402910005', v_outlet_sby, v_staff_sby, v_cat_el, 'Laptop', 'Lenovo', 'ThinkPad X1 Carbon Gen 10', 9500000, 8600000, 400000, 0),
      ('GD-2612-1006', '3578013011930006', v_outlet_sby, v_staff_sby, v_cat_el, 'Kamera', 'Sony', 'Alpha A7 III Body', 12000000, 9500000, 450000, 0),
      ('GD-2612-1007', '3174012507890007', v_outlet_jkt, v_staff_jkt, v_cat_el, 'Smartphone', 'Xiaomi', '14 Ultra 512GB', 6000000, 4500000, 250000, 0),
      ('GD-2612-1008', '3273011101940008', v_outlet_bdg, v_staff_bdg, v_cat_el, 'Smartphone', 'Apple', 'iPhone 14 128GB', 6000000, 5000000, 200000, 1),
      ('GD-2612-1009', '3578010505900009', v_outlet_sby, v_staff_sby, v_cat_el, 'Laptop', 'Asus', 'ROG Zephyrus G14', 11000000, 9200000, 400000, 1),
      ('GD-2612-1010', '3174011910960010', v_outlet_jkt, v_staff_jkt, v_cat_el, 'Tablet', 'Samsung', 'Galaxy Tab S9', 7000000, 5150000, 250000, 2),
      ('GD-2612-1011', '3273010209910011', v_outlet_bdg, v_staff_bdg, v_cat_el, 'Smartphone', 'Google', 'Pixel 8 Pro', 7000000, 5800000, 300000, 2),
      ('GD-2612-1012', '3578012803870012', v_outlet_sby, v_staff_sby, v_cat_kd, 'Motor', 'Honda', 'Vario 160 CBS 2023', 14000000, 11000000, 500000, 3),
      ('GD-2612-1013', '3174011203900001', v_outlet_jkt, v_staff_jkt, v_cat_el, 'Televisi', 'LG', 'OLED C3 42 Inch', 8000000, 6100000, 300000, 3),
      ('GD-2612-1014', '3174011508920002', v_outlet_jkt, v_staff_jkt, v_cat_el, 'Konsol Game', 'Sony', 'PlayStation 5 Slim', 5500000, 4200000, 200000, 7),
      ('GD-2612-1015', '3273012104880003', v_outlet_bdg, v_staff_bdg, v_cat_el, 'Smartphone', 'Apple', 'iPhone 13 Pro 128GB', 7000000, 5600000, 250000, 10),
      ('GD-2612-1016', '3273010906950004', v_outlet_bdg, v_staff_bdg, v_cat_el, 'Smartwatch', 'Apple', 'Watch Ultra 2', 7500000, 6000000, 250000, 12),
      ('GD-2612-1017', '3578011402910005', v_outlet_sby, v_staff_sby, v_cat_el, 'Smartphone', 'Samsung', 'Galaxy Z Flip 5', 8000000, 6400000, 300000, 14),
      ('GD-2612-1018', '3578013011930006', v_outlet_sby, v_staff_sby, v_cat_el, 'Laptop', 'Dell', 'XPS 13 9320', 10500000, 8400000, 350000, 16),
      ('GD-2612-1019', '3174012507890007', v_outlet_jkt, v_staff_jkt, v_cat_el, 'Kamera', 'Fujifilm', 'X-T30 II Kit', 9000000, 7200000, 300000, 18),
      ('GD-2612-1020', '3273011101940008', v_outlet_bdg, v_staff_bdg, v_cat_el, 'Tablet', 'Apple', 'iPad Air M1 256GB', 6500000, 5100000, 250000, 20),
      ('GD-2612-1021', '3578010505900009', v_outlet_sby, v_staff_sby, v_cat_el, 'Smartphone', 'Oppo', 'Find X6 Pro', 6500000, 5000000, 200000, 22),
      ('GD-2612-1022', '3174011910960010', v_outlet_jkt, v_staff_jkt, v_cat_kd, 'Motor', 'Yamaha', 'NMAX 155 Connected 2022', 16000000, 12500000, 500000, 24),
      ('GD-2612-1023', '3273010209910011', v_outlet_bdg, v_staff_bdg, v_cat_el, 'Laptop', 'HP', 'Spectre x360 14', 9500000, 7600000, 300000, 26),
      ('GD-2612-1024', '3578012803870012', v_outlet_sby, v_staff_sby, v_cat_el, 'Smartphone', 'Apple', 'iPhone 15 128GB', 8500000, 6800000, 300000, 28),
      ('GD-2612-1025', '3174011203900001', v_outlet_jkt, v_staff_jkt, v_cat_el, 'Kamera', 'Canon', 'EOS R10 Body', 8500000, 6700000, 300000, 30)
    ) AS t(no_tx, nik, outlet_id, staff_id, cat_id, item_type, brand, model_name, taksiran, pokok, admin_jasa, offset_days)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pawn_transactions WHERE no_transaksi = v_rec.no_tx) THEN
      SELECT id INTO v_cust_id FROM customers WHERE nik = v_rec.nik LIMIT 1;
      INSERT INTO pawn_items (category_id, item_type, brand, model_name)
      VALUES (v_rec.cat_id, v_rec.item_type, v_rec.brand, v_rec.model_name)
      RETURNING id INTO v_item_id;

      INSERT INTO pawn_transactions (
        no_transaksi, outlet_id, staff_id, customer_id, pawn_item_id,
        taksiran_maks, pinjaman_pokok, biaya_admin_jasa, sisa_hutang,
        tanggal_gadai, tanggal_jatuh_tempo, status
      ) VALUES (
        v_rec.no_tx, v_rec.outlet_id, v_rec.staff_id, v_cust_id, v_item_id,
        v_rec.taksiran, v_rec.pokok, v_rec.admin_jasa, v_rec.pokok + v_rec.admin_jasa,
        CURRENT_DATE - INTERVAL '30 days' + (v_rec.offset_days || ' days')::INTERVAL,
        CURRENT_DATE + (v_rec.offset_days || ' days')::INTERVAL,
        'AKTIF'
      );
    END IF;
  END LOOP;
END $$;

INSERT INTO complaints (report_code, nik, reporter_name, outlet_id, report_type, description, status)
SELECT v.report_code, v.nik, v.reporter_name, o.id, v.report_type, v.description, v.status
FROM (VALUES
  ('LAP-2001', '3174011203900001', 'Budi Santoso', 'Outlet Jakarta Selatan — Kemang', 'PROSES_KERJA', 'Antrean loket penaksiran sempat tertunda 20 menit saat pergantian shift.', 'DIPROSES'),
  ('LAP-2002', '3273012104880003', 'Andi Wijaya', 'Outlet Bandung — Dago', 'INDIKASI_KECURANGAN', 'Perlu verifikasi ulang kelengkapan dus saat serah terima unit.', 'BARU'),
  ('LAP-2003', '3578011402910005', 'Rizky Ramadhan', 'Outlet Surabaya — Darmo', 'LAINNYA', 'Permintaan pembaruan nomor kontak WhatsApp pada struk bukti gadai.', 'SELESAI')
) AS v(report_code, nik, reporter_name, outlet_name, report_type, description, status)
JOIN outlets o ON o.name = v.outlet_name
ON CONFLICT (report_code) DO NOTHING;
