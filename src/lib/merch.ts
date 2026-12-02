/**
 * Katalog merchandise IYSA (2026-12-01) — dari dasbor.
 *
 * Sumber: `GET {API}/api/public/v1/_merch` (katalog publik, tanpa token):
 * merchandise AKTIF yang diatur Divisi Publikasi, tanpa angka stok (hanya
 * `stock_status`). Harga 0/null = belum dijual → ditulis "Segera hadir".
 *
 * Selama endpoint itu belum terpasang di produksi, dipakai cuplikan
 * `content/merch-cadangan.json` (kolom publik, diekspor baca-saja dari DB).
 */
import cadangan from "@/content/merch-cadangan.json";
import type { MockupMerch } from "@/components/merch-3d";

const PANGKAL = process.env.IYSA_API_BASE ?? "https://api-dashboard.iysa.or.id/api/public/v1";

export type ItemMerch = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  is_official: boolean;
  price: number | null;
  price_usd: number | null;
  image_url: string | null;
  available_sizes: string[] | null;
  size_guide_url: string | null;
  gallery: { url: string; label: string | null }[];
  specs: { label: string; value: string }[];
  stock_status: "tersedia" | "terbatas" | "habis";
  /** Dari backend: aktif, berharga, dan stok ada. Cadangan: dihitung sendiri. */
  purchasable: boolean;
  /** Mockup 3D (kaos: sablon depan/belakang; tumbler: tekstur) — sama dengan dasbor. */
  mockup: MockupMerch | null;
};

const angka = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

function rapikan(x: Record<string, unknown>): ItemMerch {
  return {
    id: String(x.id),
    name: String(x.name ?? ""),
    description: (x.description as string | null) ?? null,
    category: (x.category as string | null) ?? null,
    is_official: !!x.is_official,
    price: angka(x.price),
    price_usd: angka(x.price_usd),
    image_url: (x.image_url as string | null) ?? null,
    available_sizes: Array.isArray(x.available_sizes) ? (x.available_sizes as unknown[]).map(String) : null,
    size_guide_url: (x.size_guide_url as string | null) ?? null,
    gallery: Array.isArray(x.gallery) ? (x.gallery as { url: string; label: string | null }[]).filter((g) => g?.url) : [],
    specs: Array.isArray(x.specs) ? (x.specs as { label: string; value: string }[]).filter((s) => s?.label) : [],
    stock_status: x.stock_status === "habis" || x.stock_status === "terbatas" ? x.stock_status : "tersedia",
    mockup: x.mockup && typeof x.mockup === "object" && ((x.mockup as MockupMerch).jenis === "kaos" || (x.mockup as MockupMerch).jenis === "tumbler") ? (x.mockup as MockupMerch) : null,
    purchasable: typeof x.purchasable === "boolean" ? x.purchasable : angka(x.price) !== null && x.stock_status !== "habis",
  };
}

/* Merch berlabel Official (kaos resmi edisi) TIDAK tampil di situs
   (2026-12-02, pemilik): ia dipesan bersama pendaftaran tim, bukan di toko. */
const tanpaResmi = (items: ItemMerch[]) => items.filter((x) => !x.is_official);

export async function ambilMerch(): Promise<{ items: ItemMerch[]; sumber: "api" | "cadangan" }> {
  try {
    const r = await fetch(`${PANGKAL}/_merch`, { next: { revalidate: 900 }, signal: AbortSignal.timeout(6000) });
    if (r.ok) {
      const j = (await r.json()) as { data?: { items?: unknown[] } };
      if (Array.isArray(j.data?.items)) return { items: tanpaResmi(j.data!.items!.map((x) => rapikan(x as Record<string, unknown>))), sumber: "api" };
    }
  } catch {
    /* jatuh ke cadangan */
  }
  return { items: tanpaResmi((cadangan as Record<string, unknown>[]).map(rapikan)), sumber: "cadangan" };
}
