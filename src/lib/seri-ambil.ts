/**
 * Foto dokumentasi SATU edisi, ringan — bahan halaman seri (2026-12-01).
 *
 * ── Kenapa bukan ambilDetailEdisi per tahun ─────────────────────────────
 *
 * Versi pertama halaman seri memanggil `ambilDetailEdisi` untuk setiap edisi.
 * Jawaban lengkapnya ternyata bisa 2,9 MB per tahun (ISIF: seksi `paket`
 * di identitas memuat 1,3 MB) — melewati batas 2 MB singgahan fetch Next,
 * jadi TIDAK PERNAH disinggahkan dan diunduh ulang tiap render. Delapan edisi
 * ISIF = 23 MB per halaman.
 *
 * Halaman seri hanya butuh foto dokumentasi dari edisi-edisi lain, dan API
 * menerima `sections=` — `?sections=dokumentasi` sekitar 3 KB. Rincian
 * lengkap tetap diambil untuk SATU edisi saja (yang dipin), seperti semula.
 */
import type { KelompokFoto } from "@/lib/edisi-detail";

const PANGKAL = "https://api-dashboard.iysa.or.id/api/public/v1";
const SEGAR = 300; // 5 menit: perubahan di dasbor (foto, banner, jadwal) cepat tiba

type Mentah = Record<string, unknown>;
const teks = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const daftar = (v: unknown): Mentah[] => (Array.isArray(v) ? (v as Mentah[]) : []);

export async function ambilFotoEdisi(akronim: string, tahun: string): Promise<KelompokFoto[]> {
  if (!/^\d{4}$/.test(tahun)) return [];
  try {
    const r = await fetch(`${PANGKAL}/${encodeURIComponent(akronim)}?tahun=${tahun}&sections=dokumentasi`, {
      next: { revalidate: SEGAR },
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) return [];
    const j = (await r.json()) as { data?: { sections?: unknown } };
    const dok = daftar(j?.data?.sections).find((s) => s.key === "dokumentasi")?.isi;
    return daftar(dok)
      .map((g) => ({
        jenis: teks(g.jenis) ?? "",
        foto: daftar(g.isi).map((f) => ({ label: teks(f.label), gambar: teks(f.gambar) ?? "" })).filter((f) => f.gambar),
      }))
      .filter((g) => g.foto.length > 0);
  } catch {
    return [];
  }
}
