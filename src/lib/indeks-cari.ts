/**
 * Indeks pencarian untuk standar daftar data (components/penyaring-daftar).
 *
 * `indeksCari(...)` dipanggil di SERVER untuk tiap item dan hasilnya ditaruh
 * di `data-cari`. Masukkan SEMUA field yang mungkin dicari pengunjung: nama
 * lengkap, akronim, tahun, kota, negara, kategori, label status dalam kedua
 * bahasa, dsb. Indeks sekaligus memuat versi tanpa spasi tiap field, jadi
 * "isif2027" menemukan "ISIF 2027".
 */
export function normalisasi(teks: string): string {
  return teks
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

type Bagian = string | number | null | undefined | false | Bagian[];

export function indeksCari(...bagian: Bagian[]): string {
  const datar: string[] = [];
  const isi = (b: Bagian) => {
    if (Array.isArray(b)) b.forEach(isi);
    else if (b !== null && b !== undefined && b !== false && `${b}`.trim()) datar.push(normalisasi(`${b}`));
  };
  bagian.forEach(isi);
  const unik = [...new Set(datar.filter(Boolean))];
  const padat = unik.map((u) => u.replace(/ /g, "")).filter((p) => !unik.includes(p));
  return [...unik, ...padat].join(" ");
}

/** Nilai `data-f-*`: beberapa nilai dipisah spasi, tanpa spasi di dalam nilai. */
export function nilaiSaring(...nilai: (string | null | undefined | false)[]): string {
  return nilai.filter(Boolean).map((n) => `${n}`.replace(/\s+/g, "-")).join(" ");
}
