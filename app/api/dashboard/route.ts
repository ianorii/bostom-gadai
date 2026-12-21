// Route handler dashboard untuk menghitung ringkasan jatuh tempo dan memaginasi transaksi aktif dari PostgreSQL.
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

interface SummaryRow {
  today_count: string;
  today_total: string;
  upcoming_count: string;
  upcoming_total: string;
  overdue_count: string;
  overdue_total: string;
  active_count: string;
  active_total: string;
}

interface DueQueryRow {
  id: number;
  no_transaksi: string;
  outlet_name: string;
  customer_name: string;
  customer_phone: string;
  category_name: string;
  item_type: string;
  brand: string;
  model_name: string;
  sisa_hutang: string | number;
  tanggal_jatuh_tempo: string;
  days_diff: number;
}

interface CountRow {
  total: string;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const search = (url.searchParams.get("search") ?? "").trim();
    const statusFilter = url.searchParams.get("status") ?? "all";
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.min(
      50,
      Math.max(1, Number(url.searchParams.get("pageSize") ?? 10))
    );
    const offset = (page - 1) * pageSize;

    const summaryRes = await pool.query<SummaryRow>(`
      SELECT
        SUM(CASE WHEN (tanggal_jatuh_tempo - CURRENT_DATE) = 0 THEN 1 ELSE 0 END) AS today_count,
        COALESCE(SUM(CASE WHEN (tanggal_jatuh_tempo - CURRENT_DATE) = 0 THEN sisa_hutang ELSE 0 END), 0) AS today_total,
        SUM(CASE WHEN (tanggal_jatuh_tempo - CURRENT_DATE) BETWEEN 1 AND 3 THEN 1 ELSE 0 END) AS upcoming_count,
        COALESCE(SUM(CASE WHEN (tanggal_jatuh_tempo - CURRENT_DATE) BETWEEN 1 AND 3 THEN sisa_hutang ELSE 0 END), 0) AS upcoming_total,
        SUM(CASE WHEN (tanggal_jatuh_tempo - CURRENT_DATE) < 0 THEN 1 ELSE 0 END) AS overdue_count,
        COALESCE(SUM(CASE WHEN (tanggal_jatuh_tempo - CURRENT_DATE) < 0 THEN sisa_hutang ELSE 0 END), 0) AS overdue_total,
        COUNT(*) AS active_count,
        COALESCE(SUM(sisa_hutang), 0) AS active_total
      FROM pawn_transactions
      WHERE status IN ('AKTIF', 'PERPANJANGAN')
    `);

    const conditions: string[] = ["pt.status IN ('AKTIF', 'PERPANJANGAN')"];
    const params: (string | number)[] = [];

    if (statusFilter === "overdue") {
      conditions.push("(pt.tanggal_jatuh_tempo - CURRENT_DATE) < 0");
    } else if (statusFilter === "today") {
      conditions.push("(pt.tanggal_jatuh_tempo - CURRENT_DATE) = 0");
    } else if (statusFilter === "upcoming") {
      conditions.push("(pt.tanggal_jatuh_tempo - CURRENT_DATE) BETWEEN 1 AND 3");
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(pt.no_transaksi ILIKE $${idx} OR o.name ILIKE $${idx} OR c.full_name ILIKE $${idx} OR c.phone ILIKE $${idx} OR pi.brand ILIKE $${idx} OR pi.model_name ILIKE $${idx})`
      );
    }

    const whereSql = conditions.join(" AND ");

    const countRes = await pool.query<CountRow>(
      `SELECT COUNT(*) AS total
       FROM pawn_transactions pt
       JOIN outlets o ON o.id = pt.outlet_id
       JOIN customers c ON c.id = pt.customer_id
       JOIN pawn_items pi ON pi.id = pt.pawn_item_id
       WHERE ${whereSql}`,
      params
    );

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rowsRes = await pool.query<DueQueryRow>(
      `SELECT
         pt.id,
         pt.no_transaksi,
         o.name AS outlet_name,
         c.full_name AS customer_name,
         c.phone AS customer_phone,
         ic.name AS category_name,
         pi.item_type,
         pi.brand,
         pi.model_name,
         pt.sisa_hutang,
         TO_CHAR(pt.tanggal_jatuh_tempo, 'YYYY-MM-DD') AS tanggal_jatuh_tempo,
         (pt.tanggal_jatuh_tempo - CURRENT_DATE) AS days_diff
       FROM pawn_transactions pt
       JOIN outlets o ON o.id = pt.outlet_id
       JOIN customers c ON c.id = pt.customer_id
       JOIN pawn_items pi ON pi.id = pt.pawn_item_id
       JOIN item_categories ic ON ic.id = pi.category_id
       WHERE ${whereSql}
       ORDER BY pt.tanggal_jatuh_tempo ASC, pt.id DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, pageSize, offset]
    );

    const items = rowsRes.rows.map((row) => {
      const diff = Number(row.days_diff);
      let status: "overdue" | "today" | "upcoming" = "upcoming";
      let keterangan = `H-${diff}`;
      if (diff < 0) {
        status = "overdue";
        keterangan = `Lewat ${Math.abs(diff)} hari`;
      } else if (diff === 0) {
        status = "today";
        keterangan = "Hari ini";
      }
      return {
        id: row.id,
        noTransaksi: row.no_transaksi,
        outlet: row.outlet_name,
        customer: row.customer_name,
        kontak: row.customer_phone,
        kategori: `${row.category_name} · ${row.item_type}`,
        itemFull: `${row.brand} ${row.model_name}`.trim(),
        sisaHutang: Number(row.sisa_hutang),
        jatuhTempo: row.tanggal_jatuh_tempo,
        status,
        keterangan,
      };
    });

    const s = summaryRes.rows[0];
    return NextResponse.json({
      summary: {
        todayCount: Number(s?.today_count ?? 0),
        todayTotal: Number(s?.today_total ?? 0),
        upcomingCount: Number(s?.upcoming_count ?? 0),
        upcomingTotal: Number(s?.upcoming_total ?? 0),
        overdueCount: Number(s?.overdue_count ?? 0),
        overdueTotal: Number(s?.overdue_total ?? 0),
        activeCount: Number(s?.active_count ?? 0),
        activeTotal: Number(s?.active_total ?? 0),
      },
      items,
      total: Number(countRes.rows[0]?.total ?? 0),
      page,
      pageSize,
    });
  } catch (err) {
    console.error("Failed to fetch dashboard:", err);
    return NextResponse.json(
      { error: "Gagal memuat data dashboard dari database." },
      { status: 500 }
    );
  }
}
