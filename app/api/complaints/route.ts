// Route handler untuk menyimpan laporan pengaduan beserta metadata lampiran ke PostgreSQL.
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

const reportTypeMap: Record<
  string,
  "INDIKASI_KECURANGAN" | "PROSES_KERJA" | "LAINNYA"
> = {
  "Indikasi Kecurangan": "INDIKASI_KECURANGAN",
  "Proses Kerja": "PROSES_KERJA",
  Lainnya: "LAINNYA",
};

interface IdRow {
  id: number;
}

export async function POST(req: Request) {
  const client = await pool.connect();
  let inTransaction = false;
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
      return NextResponse.json(
        { error: "NIK, nama pelapor, cabang, dan deskripsi wajib diisi." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");
    inTransaction = true;

    const reportCode = `LAP-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const res = await client.query<IdRow>(
      `INSERT INTO complaints (report_code, nik, reporter_name, outlet_id, report_type, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [reportCode, nik, namaPelapor, outletId, reportType, deskripsi]
    );
    const complaintId = res.rows[0].id;

    const attachments = Array.isArray(body.attachments) ? body.attachments : [];
    for (const file of attachments) {
      if (!file.fileName) continue;
      await client.query(
        `INSERT INTO complaint_attachments (complaint_id, file_name, file_url, mime_type)
         VALUES ($1, $2, $3, $4)`,
        [
          complaintId,
          file.fileName,
          `/uploads/${reportCode}/${file.fileName}`,
          file.mimeType ?? null,
        ]
      );
    }

    await client.query("COMMIT");
    inTransaction = false;
    return NextResponse.json({ reportCode });
  } catch (err) {
    if (inTransaction) {
      await client.query("ROLLBACK");
    }
    console.error("Failed to create complaint:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan laporan ke database." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
