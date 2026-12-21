// Utilitas sesi login staf berbasis cookie HttpOnly yang ditandatangani HMAC-SHA256.
import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "bostom_session";

export interface StaffSession {
  staffId: number;
  outletId: number;
  username: string;
  fullName: string;
  role: "STAFF" | "HEAD_OUTLET" | "ADMIN";
  outletName: string;
  lastLoginAt: string | null;
}

function getSecret(): string {
  return process.env.SESSION_SECRET ?? "dev-only-bostom-gadai-change-me";
}

function sign(payload: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

export function encodeSession(session: StaffSession): string {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString(
    "base64url"
  );
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(token: string | undefined): StaffSession | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = sign(payload);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    return JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as StaffSession;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<StaffSession | null> {
  const cookieStore = await cookies();
  return decodeSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}
