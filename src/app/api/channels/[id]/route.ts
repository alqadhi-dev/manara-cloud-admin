import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { sqlClient } from "@/lib/db";

const validId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const validUrl = (value: unknown) => typeof value === "string" && value.length <= 2048 && /^https?:\/\//i.test(value);
const cleanText = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!await getAdmin()) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  try {
    const { id } = await ctx.params;
    if (!validId(id)) return NextResponse.json({ error: "معرّف القناة غير صالح." }, { status: 400 });
    const body = await req.json();
    const name = cleanText(body.name, 120), url = cleanText(body.url, 2048);
    const logo = body.logo_url ? cleanText(body.logo_url, 2048) : null;
    const category = body.category ? cleanText(body.category, 80) : null;
    const sort = Number(body.sort_order), limit = Number(body.transfer_limit_bytes ?? 0);
    if (!name || !validUrl(url) || (logo && !validUrl(logo)) || !Number.isInteger(sort) || sort < 0 || sort > 100000 || !Number.isSafeInteger(limit) || limit < 0 || typeof body.is_active !== "boolean" || (body.headers !== undefined && (typeof body.headers !== "object" || body.headers === null || Array.isArray(body.headers)))) {
      return NextResponse.json({ error: "بيانات القناة غير صالحة." }, { status: 400 });
    }
    const sql = sqlClient();
    const rows = await sql`UPDATE public.cloud_iptv_channels SET name=${name},url=${url},logo_url=${logo},category=${category},headers=${JSON.stringify(body.headers || {})}::jsonb,is_active=${body.is_active},sort_order=${sort},transfer_limit_bytes=${limit},updated_at=NOW() WHERE id=${id} RETURNING id,name,url,logo_url,category,headers,is_active,sort_order,transfer_limit_bytes,created_at,updated_at`;
    if (!rows.length) return NextResponse.json({ error: "القناة غير موجودة." }, { status: 404 });
    return NextResponse.json({ item: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "تعذر حفظ القناة." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!await getAdmin()) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  try {
    const { id } = await ctx.params;
    if (!validId(id)) return NextResponse.json({ error: "معرّف القناة غير صالح." }, { status: 400 });
    const sql = sqlClient();
    const rows = await sql`DELETE FROM public.cloud_iptv_channels WHERE id=${id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "القناة غير موجودة." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "تعذر حذف القناة." }, { status: 500 });
  }
}
