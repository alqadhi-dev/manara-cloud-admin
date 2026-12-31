import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ authenticated: false }, {
      status: 401,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }
  return NextResponse.json({ authenticated: true, email: admin.email }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
