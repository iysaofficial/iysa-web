import data from "@/content/generated/fokus-foto.json";

/**
 * Titik fokus (wajah) foto latar etalase edisi, dalam pecahan lebar/tinggi
 * gambar (0..1). Dihasilkan `scripts/fokus-wajah.cjs` (pendeteksi wajah
 * MediaPipe di peramban uji) dari foto dokumentasi dasbor; foto tanpa wajah
 * terdeteksi (wajah terlalu kecil) diisi manual di skrip itu.
 *
 * Kunci = jalur sesudah `/media/` tanpa query, jadi `?w=960` tidak mengubah
 * pencocokan. Foto baru di dasbor tanpa entri memakai tengah gambar sampai
 * skripnya dijalankan ulang.
 */
const D = data as Record<string, { x: number; y: number }>;

export type Fokus = { x: number; y: number };

export function fokusFoto(url: string | null | undefined): Fokus | null {
  if (!url) return null;
  const m = url.split("?")[0].match(/\/media\/(.+)$/);
  const f = m ? D[m[1]] : undefined;
  return f ? { x: f.x, y: f.y } : null;
}
