import { semuaTerbitan } from "@/lib/newsletter";

/**
 * PDF terbitan lewat asal yang sama (2026-12-02) — untuk flipbook pdf.js.
 *
 * Host PDF dasbor mengizinkan CORS, tapi tidak mengekspos `Accept-Ranges`
 * dan `Content-Range`. Tanpa kedua header itu pdf.js tidak berani meminta
 * potongan, jadi ia mengunduh PDF utuh (median 35 MB, terbesar 78 MB)
 * sebelum halaman pertama tampil. Lewat sini permintaan `Range` diteruskan
 * apa adanya: pembaca hanya mengunduh halaman yang dibuka.
 *
 * Bukan proksi terbuka: alamat sumber diambil dari daftar terbitan
 * berdasarkan slug, dan hanya host dasbor IYSA yang dilayani.
 * (Bila kelak backend menambah `Access-Control-Expose-Headers: Accept-Ranges,
 * Content-Range, Content-Length`, flipbook bisa langsung ke host PDF.)
 */
export const dynamic = "force-dynamic";

async function sumber(slug: string) {
  const { terbitan } = await semuaTerbitan();
  const url = terbitan.find((i) => i.slug === slug)?.pdfUrl ?? null;
  return url && url.startsWith("https://api-dashboard.iysa.or.id/") ? url : null;
}

const DITERUSKAN = ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"];

async function layani(req: Request, slug: string, method: "GET" | "HEAD") {
  const url = await sumber(slug);
  if (!url) return new Response("tidak ada", { status: 404 });
  const range = req.headers.get("range");
  let r: Response;
  try {
    r = await fetch(url, { method, headers: range ? { range } : {}, cache: "no-store", signal: req.signal });
  } catch {
    return new Response("sumber tidak menjawab", { status: 502 });
  }
  if (!r.ok && r.status !== 206) return new Response("sumber gagal", { status: r.status === 416 ? 416 : 502 });
  const h = new Headers();
  for (const k of DITERUSKAN) {
    const v = r.headers.get(k);
    if (v) h.set(k, v);
  }
  h.set("accept-ranges", "bytes");
  h.set("cache-control", "public, max-age=86400");
  return new Response(method === "HEAD" ? null : r.body, { status: r.status, headers: h });
}

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  return layani(req, (await params).slug, "GET");
}
export async function HEAD(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  return layani(req, (await params).slug, "HEAD");
}
