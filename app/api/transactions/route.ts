// Route handler untuk menyimpan transaksi gadai baru secara atomik ke MySQL.
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { pool } from "@/lib/db";

interface IdRow extends RowDataPacket {
  id: number;
}

export async function POST(req: Request) {
  const conn = await pool.getConnection();
  try {
    const session = await getServerSession();
    if (!session) {
      conn.release();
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
      conn.release();
      return NextResponse.json(
        { error: "Pastikan NIK (16 digit), nama, barang, dan jatuh tempo terisi." },
        { status: 400 }
      );
    }

    await conn.beginTransaction();

    // Upsert customer by unique NIK so repeat customers reuse their record.
    const [existingCustomers] = await conn.query<IdRow[]>(
      `SELECT id FROM customers WHERE nik = ? LIMIT 1`,
      [nik]
    );
    let customerId: number;
    if (existingCustomers[0]) {
      customerId = existingCustomers[0].id;
      await conn.query(
        `UPDATE customers SET full_name = ?, phone = ?, address = ? WHERE id = ?`,
        [nama, hp, alamat, customerId]
      );
    } else {
      const [custRes] = await conn.query<ResultSetHeader>(
        `INSERT INTO customers (nik, full_name, phone, address) VALUES (?, ?, ?, ?)`,
        [nik, nama, hp, alamat]
      );
      customerId = custRes.insertId;
    }

    let categoryId = Number(body.categoryId ?? 0);
    if (!categoryId) {
      const [catRows] = await conn.query<IdRow[]>(
        `SELECT id FROM item_categories ORDER BY id ASC LIMIT 1`
      );
      categoryId = catRows[0]?.id ?? 0;
    }

    const [itemRes] = await conn.query<ResultSetHeader>(
      `INSERT INTO pawn_items (category_id, item_type, brand, model_name, imei_or_serial, extra_notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        categoryId,
        itemType || "Elektronik",
        brand || "-",
        modelName,
        (body.imei ?? "").trim() || null,
        (body.kelengkapan ?? "").trim() || null,
      ]
    );

    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    const noTransaksi = `GD-${yy}${mm}-${rand}`;

    const [txRes] = await conn.query<ResultSetHeader>(
      `INSERT INTO pawn_transactions (
         no_transaksi, outlet_id, staff_id, customer_id, pawn_item_id,
         taksiran_maks, pinjaman_pokok, biaya_admin_jasa, sisa_hutang,
         tanggal_gadai, tanggal_jatuh_tempo, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, 'AKTIF')`,
      [
        noTransaksi,
        session.outletId,
        session.staffId,
        customerId,
        itemRes.insertId,
        taksiranMaks,
        pinjamanPokok,
        biayaAdminJasa,
        pinjamanPokok + biayaAdminJasa,
        tanggalJatuhTempo,
      ]
    );

    await conn.commit();

    return NextResponse.json({
      transaction: {
        id: txRes.insertId,
        noTransaksi,
        outletName: session.outletName,
        staffName: session.fullName,
      },
    });
  } catch (err) {
    await conn.rollback();
    console.error("Failed to create transaction:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan transaksi gadai ke database." },
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
