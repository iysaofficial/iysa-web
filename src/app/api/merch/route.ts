import { ambilMerch } from "@/lib/merch";

/** Katalog merch untuk gelembung/panel di peramban (satu asal, disinggahkan). */
export const revalidate = 900;

export async function GET() {
  const { items, sumber } = await ambilMerch();
  return Response.json({ items, sumber }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
