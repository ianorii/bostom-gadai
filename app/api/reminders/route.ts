// Route handler untuk mencatat riwayat pengingat jatuh tempo (Salin atau Kirim WA) ke reminder_logs.
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { pool } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Sesi login diperlukan untuk mencatat pengingat." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      transactionId?: number;
      channel?: "WHATSAPP" | "COPY_TEXT";
    };

    if (!body.transactionId || !body.channel) {
      return NextResponse.json(
        { error: "Data pengingat tidak lengkap." },
        { status: 400 }
      );
    }

    await pool.query(
      `INSERT INTO reminder_logs (transaction_id, sent_by_staff_id, channel)
       VALUES ($1, $2, $3)`,
      [body.transactionId, session.staffId, body.channel]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to log reminder:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan log pengingat." },
      { status: 500 }
    );
  }
}
