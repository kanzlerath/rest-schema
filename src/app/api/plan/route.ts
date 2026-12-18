import { db } from "@/db";
import { plans } from "@/db/schema";
import { eq } from "drizzle-orm";
export async function GET(req: Request) {
  const key = req.headers.get("x-plan");
  if (!key || key.length !== 36) return new Response(null, { status: 400 });
  const [p] = await db.select().from(plans).where(eq(plans.key, key));
  return Response.json(p?.data ?? null, {
    headers: { "Cache-Control": "no-store" },
  });
}
export async function PUT(req: Request) {
  const key = req.headers.get("x-plan");
  if (!key || key.length !== 36) return new Response(null, { status: 400 });
  const data = await req.json();
  if (!Array.isArray(data?.items)) return new Response(null, { status: 400 });
  await db
    .insert(plans)
    .values({ key, data })
    .onConflictDoUpdate({ target: plans.key, set: { data } });
  return Response.json(true);
}
