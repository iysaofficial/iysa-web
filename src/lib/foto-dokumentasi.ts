import data from "@/content/generated/foto-dokumentasi.json";

/**
 * Foto dokumentasi edisi & seri (kolom documentation_photo_url di dasbor).
 * SUMBER UTAMA sejak 2026-12-02: API publik (`foto` di identitas, `_seri`,
 * `/edisi`; `foto_seri` di `_seri`) — perubahan di dasbor tiba di situs
 * paling lambat sekali revalidasi. Potret `content/generated/foto-dokumentasi.json`
 * hanya CADANGAN bila API belum/tidak mengirim kolomnya.
 */
const D = data as { edisi: Record<string, string>; seri: Record<string, string> };

export function fotoDokumentasi(akronim: string | null | undefined, tahun?: string | null): string | null {
  if (!akronim) return null;
  const a = akronim.toUpperCase();
  return (tahun ? D.edisi[`${a} ${tahun}`] : null) ?? D.seri[a] ?? null;
}

/** Banner yang layak tampil: banner asli, atau foto dokumentasi bila kosong/seragam.
 *  `fotoApi` = foto dari API publik (sumber utama sejak 2026-12-02). */
export function bannerAtauFoto(banner: string | null, akronim: string | null | undefined, tahun?: string | null, seragam?: (u: string) => boolean, fotoApi?: string | null): string | null {
  if (banner && !(seragam?.(banner) ?? false)) return banner;
  return fotoApi ?? fotoDokumentasi(akronim, tahun) ?? banner;
}
