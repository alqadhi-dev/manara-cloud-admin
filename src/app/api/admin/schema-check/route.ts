import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { sqlClient } from "@/lib/db";
import { ADMIN_SCHEMA_CONTRACT, compareTableSchema } from "@/lib/schema-contract";
export const dynamic = "force-dynamic";
export async function GET(){
 if(!await getAdmin())return NextResponse.json({error:"غير مصرح."},{status:401});
 try{const names=Object.keys(ADMIN_SCHEMA_CONTRACT);const rows=await sqlClient()`SELECT table_name,column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name=ANY(${names}) ORDER BY table_name,ordinal_position`;
 const tables=names.map(table=>{const actual=rows.filter((r:any)=>r.table_name===table);const diff=compareTableSchema(table,actual as Array<{column_name:string;data_type:string;is_nullable:string}>);return{table,compatible:!diff.missing.length&&!diff.incompatible.length,...diff,columnCount:actual.length}});const compatible=tables.every(t=>t.compatible);return NextResponse.json({compatible,checkedAt:new Date().toISOString(),tables},{status:compatible?200:503,headers:{"Cache-Control":"no-store, max-age=0"}})
 }catch{return NextResponse.json({error:"تعذر فحص توافق مخطط قاعدة البيانات."},{status:500})}
}
