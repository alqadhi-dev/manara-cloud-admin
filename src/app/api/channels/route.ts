import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { sqlClient } from "@/lib/db";

export const dynamic = "force-dynamic";
const validUrl = (value: unknown) => typeof value === "string" && value.length <= 2048 && /^https?:\/\//i.test(value);
const cleanText = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

export async function GET() {
  if (!await getAdmin()) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  try {
    const sql = sqlClient();
    const rows = await sql`SELECT id,name,url,logo_url,category,headers,is_active,sort_order,transfer_limit_bytes,created_at,updated_at FROM public.cloud_iptv_channels ORDER BY sort_order ASC,name ASC`;
    return NextResponse.json({ items: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "تعذر تحميل القنوات." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!await getAdmin()) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  try {
    const body = await req.json();
    const name = cleanText(body.name, 120), url = cleanText(body.url, 2048);
    const logo = body.logo_url ? cleanText(body.logo_url, 2048) : null;
    const category = body.category ? cleanText(body.category, 80) : null;
    const sort = body.sort_order === undefined ? 100 : Number(body.sort_order);
    const limit = body.transfer_limit_bytes === undefined ? 0 : Number(body.transfer_limit_bytes);
    if (!name || !validUrl(url) || (logo && !validUrl(logo)) || !Number.isInteger(sort) || sort < 0 || sort > 100000 || !Number.isSafeInteger(limit) || limit < 0 || (body.headers !== undefined && (typeof body.headers !== "object" || body.headers === null || Array.isArray(body.headers)))) {
      return NextResponse.json({ error: "تحقق من الاسم والروابط والترتيب والحدّ والـ Headers." }, { status: 400 });
    }
    const sql = sqlClient();
    const rows = await sql`INSERT INTO public.cloud_iptv_channels (name,url,logo_url,category,headers,is_active,sort_order,transfer_limit_bytes) VALUES (${name},${url},${logo},${category},${JSON.stringify(body.headers || {})}::jsonb,${body.is_active !== false},${sort},${limit}) RETURNING id,name,url,logo_url,category,headers,is_active,sort_order,transfer_limit_bytes,created_at,updated_at`;
    return NextResponse.json({ item: rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "تعذرت إضافة القناة." }, { status: 500 });
  }
}
