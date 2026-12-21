// Route handler untuk mengembalikan profil staf dan outlet yang sedang login.
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ staff: null }, { status: 401 });
  }
  return NextResponse.json({ staff: session });
}
