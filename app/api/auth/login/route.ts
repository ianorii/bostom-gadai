// Route handler login staf yang memverifikasi password terhadap tabel staff di MySQL.
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { encodeSession, SESSION_COOKIE_NAME } from "@/lib/auth";

interface StaffRow extends RowDataPacket {
  id: number;
  outlet_id: number;
  username: string;
  password_hash: string;
  full_name: string;
  role: "STAFF" | "HEAD_OUTLET" | "ADMIN";
  is_active: number;
  outlet_name: string;
  last_login_at: string | null;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
    };
    const username = (body.username ?? "").trim();
    const password = body.password ?? "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username staf dan password wajib diisi." },
        { status: 400 }
      );
    }

    const [rows] = await pool.query<StaffRow[]>(
      `SELECT s.id, s.outlet_id, s.username, s.password_hash, s.full_name,
              s.role, s.is_active, s.last_login_at, o.name AS outlet_name
       FROM staff s
       JOIN outlets o ON o.id = s.outlet_id
       WHERE s.username = ?
       LIMIT 1`,
      [username]
    );

    const staff = rows[0];
    if (!staff || !staff.is_active) {
      return NextResponse.json(
        { error: "Username atau password tidak sesuai." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, staff.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "Username atau password tidak sesuai." },
        { status: 401 }
      );
    }

    await pool.query(`UPDATE staff SET last_login_at = NOW() WHERE id = ?`, [
      staff.id,
    ]);

    const token = encodeSession({
      staffId: staff.id,
      outletId: staff.outlet_id,
      username: staff.username,
      fullName: staff.full_name,
      role: staff.role,
      outletName: staff.outlet_name,
      lastLoginAt: new Date().toISOString(),
    });

    const res = NextResponse.json({
      staff: {
        id: staff.id,
        fullName: staff.full_name,
        username: staff.username,
        role: staff.role,
        outletId: staff.outlet_id,
        outletName: staff.outlet_name,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Gagal terhubung ke database." },
      { status: 500 }
    );
  }
}
