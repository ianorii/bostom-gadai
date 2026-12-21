// Route handler untuk menyimpan laporan pengaduan beserta metadata lampiran ke MySQL.
import type { ResultSetHeader } from "mysql2";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

const reportTypeMap: Record<string, "INDIKASI_KECURANGAN" | "PROSES_KERJA" | "LAINNYA"> = {
  "Indikasi Kecurangan": "INDIKASI_KECURANGAN",
  "Proses Kerja": "PROSES_KERJA",
  Lainnya: "LAINNYA",
};

export async function POST(req: Request) {
  const conn = await pool.getConnection();
  try {
    const body = (await req.json()) as {
      nik?: string;
      namaPelapor?: string;
      outletId?: number;
      tipePengajuan?: string;
      deskripsi?: string;
      attachments?: { fileName: string; mimeType?: string }[];
    };

    const nik = (body.nik ?? "").trim();
    const namaPelapor = (body.namaPelapor ?? "").trim();
    const outletId = Number(body.outletId ?? 0);
    const deskripsi = (body.deskripsi ?? "").trim();
    const reportType = reportTypeMap[body.tipePengajuan ?? ""] ?? "LAINNYA";

    if (!nik || !namaPelapor || !outletId || !deskripsi) {
      conn.release();
      return NextResponse.json(
        { error: "NIK, nama pelapor, cabang, dan deskripsi wajib diisi." },
        { status: 400 }
      );
    }

    await conn.beginTransaction();

    const reportCode = `LAP-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const [res] = await conn.query<ResultSetHeader>(
      `INSERT INTO complaints (report_code, nik, reporter_name, outlet_id, report_type, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [reportCode, nik, namaPelapor, outletId, reportType, deskripsi]
    );

    const attachments = Array.isArray(body.attachments) ? body.attachments : [];
    for (const file of attachments) {
      if (!file.fileName) continue;
      await conn.query(
        `INSERT INTO complaint_attachments (complaint_id, file_name, file_url, mime_type)
         VALUES (?, ?, ?, ?)`,
        [
          res.insertId,
          file.fileName,
          `/uploads/${reportCode}/${file.fileName}`,
          file.mimeType ?? null,
        ]
      );
    }

    await conn.commit();
    return NextResponse.json({ reportCode });
  } catch (err) {
    await conn.rollback();
    console.error("Failed to create complaint:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan laporan ke database." },
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
