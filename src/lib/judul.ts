/**
 * Kapitalisasi judul (2026-12-02, pemilik: "judul halaman, section, menu dibuat
 * kapital tiap kata"). Tiap kata diawali huruf besar KECUALI kata tugas
 * (dan, di, ke, dari, yang, untuk, atau, dengan, …; the, of, and, …) yang
 * bukan kata pertama. Singkatan & kata berhuruf besar di tengah (IYSA, iPhone,
 * GYIIF 2027) dibiarkan apa adanya. Satu fungsi dipakai komponen judul
 * (PageHeader, Section, navbar, footer) supaya aturan ini tidak tersebar.
 */
const KECIL = new Set([
  "dan", "di", "ke", "dari", "yang", "untuk", "atau", "dengan", "pada", "dalam", "oleh", "bagi", "per", "vs",
  "the", "of", "and", "in", "on", "at", "for", "to", "a", "an", "or", "by", "with", "from",
]);

export function judul(teks: string): string {
  let pertama = true;
  return teks.replace(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu, (kata) => {
    const awal = pertama;
    pertama = false;
    if (/[A-Z]/.test(kata.slice(1)) || /\d/.test(kata)) return kata; // singkatan / berangka
    if (!awal && KECIL.has(kata.toLowerCase())) return kata.toLowerCase();
    return kata.charAt(0).toUpperCase() + kata.slice(1);
  });
}
