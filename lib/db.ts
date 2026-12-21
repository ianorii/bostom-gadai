// Konfigurasi koneksi pool PostgreSQL (Supabase) bersama untuk seluruh route handler server.
import { Pool } from "pg";

const globalForDb = globalThis as unknown as {
  bostomPgPool?: Pool;
};

const connectionString = process.env.DATABASE_URL;

export const pool =
  globalForDb.bostomPgPool ??
  new Pool({
    connectionString,
    // Supabase Transaction Pooler (port 6543) membutuhkan SSL tanpa verifikasi sertifikat kustom di serverless.
    ssl:
      process.env.DB_SSL === "false"
        ? false
        : connectionString?.includes("supabase.com") ||
            connectionString?.includes("supabase.co") ||
            process.env.NODE_ENV === "production"
          ? { rejectUnauthorized: false }
          : undefined,
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.bostomPgPool = pool;
}
