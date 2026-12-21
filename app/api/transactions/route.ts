// Route handler untuk menyimpan transaksi gadai baru secara atomik ke PostgreSQL.
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { pool } from "@/lib/db";

interface IdRow {
  id: number;
}

export async function POST(req: Request) {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu untuk menyimpan transaksi." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      nik?: string;
      nama?: string;
      hp?: string;
      alamat?: string;
      categoryId?: number;
      itemType?: string;
      brand?: string;
      modelName?: string;
      imei?: string;
      kelengkapan?: string;
      taksiranMaks?: number;
      pinjamanPokok?: number;
      biayaAdminJasa?: number;
      tanggalJatuhTempo?: string;
    };

    const nik = (body.nik ?? "").trim();
    const nama = (body.nama ?? "").trim();
    const hp = (body.hp ?? "").trim();
    const alamat = (body.alamat ?? "").trim();
    const modelName = (body.modelName ?? "").trim();
    const brand = (body.brand ?? "").trim();
    const itemType = (body.itemType ?? "").trim();
    const taksiranMaks = Number(body.taksiranMaks ?? 0);
    const pinjamanPokok = Number(body.pinjamanPokok ?? 0);
    const biayaAdminJasa = Number(body.biayaAdminJasa ?? 0);
    const tanggalJatuhTempo = (body.tanggalJatuhTempo ?? "").trim();

    if (!/^\d{16}$/.test(nik) || !nama || !modelName || !tanggalJatuhTempo) {
      return NextResponse.json(
        { error: "Pastikan NIK (16 digit), nama, barang, dan jatuh tempo terisi." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");
    inTransaction = true;

    // Upsert customer by unique NIK so repeat customers reuse their record.
    const custRes = await client.query<IdRow>(
      `INSERT INTO customers (nik, full_name, phone, address)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (nik) DO UPDATE
         SET full_name = EXCLUDED.full_name,
             phone = EXCLUDED.phone,
             address = EXCLUDED.address,
             updated_at = NOW()
       RETURNING id`,
      [nik, nama, hp, alamat]
    );
    const customerId = custRes.rows[0].id;

    let categoryId = Number(body.categoryId ?? 0);
    if (!categoryId) {
      const catRes = await client.query<IdRow>(
        `SELECT id FROM item_categories ORDER BY id ASC LIMIT 1`
      );
      categoryId = catRes.rows[0]?.id ?? 0;
    }

    const itemRes = await client.query<IdRow>(
      `INSERT INTO pawn_items (category_id, item_type, brand, model_name, imei_or_serial, extra_notes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        categoryId,
        itemType || "Elektronik",
        brand || "-",
        modelName,
        (body.imei ?? "").trim() || null,
        (body.kelengkapan ?? "").trim() || null,
      ]
    );
    const pawnItemId = itemRes.rows[0].id;

    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    const noTransaksi = `GD-${yy}${mm}-${rand}`;

    const txRes = await client.query<IdRow>(
      `INSERT INTO pawn_transactions (
         no_transaksi, outlet_id, staff_id, customer_id, pawn_item_id,
         taksiran_maks, pinjaman_pokok, biaya_admin_jasa, sisa_hutang,
         tanggal_gadai, tanggal_jatuh_tempo, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_DATE, $10, 'AKTIF')
       RETURNING id`,
      [
        noTransaksi,
        session.outletId,
        session.staffId,
        customerId,
        pawnItemId,
        taksiranMaks,
        pinjamanPokok,
        biayaAdminJasa,
        pinjamanPokok + biayaAdminJasa,
        tanggalJatuhTempo,
      ]
    );

    await client.query("COMMIT");
    inTransaction = false;

    return NextResponse.json({
      transaction: {
        id: txRes.rows[0].id,
        noTransaksi,
        outletName: session.outletName,
        staffName: session.fullName,
      },
    });
  } catch (err) {
    if (inTransaction) {
      await client.query("ROLLBACK");
    }
    console.error("Failed to create transaction:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan transaksi gadai ke database." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
