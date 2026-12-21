// Route handler untuk memuat daftar outlet aktif dari tabel outlets di MySQL.
import type { RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

interface OutletRow extends RowDataPacket {
  id: number;
  name: string;
  city: string;
  address: string;
  phone: string | null;
}

export async function GET() {
  try {
    const [rows] = await pool.query<OutletRow[]>(
      `SELECT id, name, city, address, phone FROM outlets ORDER BY id ASC`
    );
    return NextResponse.json({ outlets: rows });
  } catch (err) {
    console.error("Failed to fetch outlets:", err);
    return NextResponse.json(
      { error: "Gagal memuat data outlet dari database." },
      { status: 500 }
    );
  }
}
