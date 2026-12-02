/**
 * Galeri — olah data sebelum ditampilkan (2026-12-01).
 *
 * Data mentahnya dua daftar datar (album dasbor, video warisan). Halaman
 * galeri tidak lagi menumpahkannya ke satu kisi seragam: album dikelompokkan
 * per tahun lengkap dengan hitungannya, satu album dipilih sebagai sorotan,
 * dan tiap ubin diberi ukuran mozaik. Semuanya fungsi murni di sini supaya
 * komponen tinggal menggambar.
 */
import type { Album } from "./galeri";

export type JenisFoto = "luring" | "daring" | "sarpras";

/* Foto gedung/lokasi bukan sampul yang baik — sampul harus foto kegiatan. */
const TEMPAT = /^(gedung|building|venue|lokasi|tempat|kampus|campus)\b/i;

/*
 * Nilai "layak sampul" dari keterangan foto (kecil = lebih layak). Tanpa ini
 * hampir semua ubin bersampul orang berpidato di podium (foto pertama tiap
 * album adalah sambutan pembukaan) — mozaik jadi seragam lagi. Urutannya:
 * momen ramai (penghargaan, penjurian, plakat, ekskursi) → kegiatan luring
 * lain → sambutan/pembukaan → tangkapan layar daring → sarpras & gedung.
 */
const MOMEN = /penghargaan|awarding|penjurian|judging|plakat|potong pita|gunting pita|peresmian|inagurasi|inaugurasi|excursion|ekskursi|talk|seminar|pameran|exhibition|foto bersama/i;
const PIDATO = /sambutan|pembukaan|opening/i;

function nilaiSampul(f: { label: string; jenis: string }): number {
  if (f.jenis === "sarpras" || TEMPAT.test(f.label)) return 5;
  const daring = f.jenis === "daring" || /\bdaring\b|online/i.test(f.label);
  if (MOMEN.test(f.label)) return daring ? 3 : 0;
  if (PIDATO.test(f.label)) return daring ? 4 : 2;
  return daring ? 3 : 1;
}

/** Urutan foto calon sampul: momen ramai dulu, gedung & sarpras terakhir. */
export function urutanKegiatan(al: Album): number[] {
  return al.foto
    .map((f, i) => ({ i, n: nilaiSampul(f) }))
    .sort((x, y) => x.n - y.n || x.i - y.i)
    .map((x) => x.i);
}

/**
 * Indeks sampul tiap album. Ajang yang digelar bersamaan berbagi dokumentasi
 * yang diunggah terpisah (alamat & keterangan bisa sedikit berbeda), jadi
 * album dikelompokkan menurut tanggal mulai + jumlah foto dan tiap album dalam
 * kelompok mengambil foto kegiatan dengan urutan berbeda — supaya ISIF dan
 * NSIF tidak bersampul foto yang sama persis.
 */
/* Variasi sampul (2026-12-02, pemilik: "foto cover divariasikan"): tiap album
   mendapat TEMA momen bergilir, jadi album bersebelahan tidak sama-sama
   bersampul penghargaan. Foto dalam tema dipilih acak-tetap dari nama album
   (sama di setiap muat, beda antaralbum). */
const TEMA = [
  /penghargaan|awarding|medali|medal|plakat|trophy|piala/i,
  /penjurian|judging|juri|presentasi|presentation/i,
  /pameran|exhibition|booth|stand|poster/i,
  /foto bersama|group photo|bersama|peserta/i,
  /ekskursi|excursion|tour|kunjungan|city/i,
  /sambutan|pembukaan|opening|seminar|talk/i,
];
const acak = (teks: string) => [...teks].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) >>> 0;

export function indeksSampul(album: Album[]): number[] {
  const terpakai = new Set<string>();
  return album.map((al, k) => {
    const kandidat = urutanKegiatan(al);
    if (kandidat.length === 0) return -1;
    const layak = kandidat.filter((i) => nilaiSampul(al.foto[i]) <= 2);
    const h = acak(`${al.akronim}${al.tahun}${k}`);
    for (let t = 0; t < TEMA.length; t++) {
      const tema = TEMA[(k + h + t) % TEMA.length];
      const kolam = layak.filter((i) => tema.test(al.foto[i].label) && !terpakai.has(al.foto[i].gambar));
      if (kolam.length) {
        const pilih = kolam[h % kolam.length];
        terpakai.add(al.foto[pilih].gambar);
        return pilih;
      }
    }
    const kolam = (layak.length ? layak : kandidat).filter((i) => !terpakai.has(al.foto[i].gambar));
    const pilih = kolam.length ? kolam[h % kolam.length] : kandidat[0];
    terpakai.add(al.foto[pilih].gambar);
    return pilih;
  });
}

/**
 * Beberapa foto untuk mozaik / tumpukan, mulai dari sampul. Diambil
 * bergiliran antar-golongan (momen, kegiatan, sambutan, daring, sarpras)
 * supaya lima foto sorotan tidak berisi lima foto penghargaan berturut-turut.
 */
export function fotoPilihan(al: Album, sampul: number, n: number): number[] {
  const urut = urutanKegiatan(al).filter((i) => i !== sampul);
  const golongan = new Map<number, number[]>();
  for (const i of urut) {
    const g = nilaiSampul(al.foto[i]);
    golongan.set(g, [...(golongan.get(g) ?? []), i]);
  }
  const antre = [...golongan.entries()].sort((x, y) => x[0] - y[0]).map(([, d]) => d);
  const hasil = sampul >= 0 ? [sampul] : [];
  while (hasil.length < n && antre.some((d) => d.length)) {
    for (const d of antre) {
      const i = d.shift();
      if (i !== undefined && hasil.length < n) hasil.push(i);
    }
  }
  return hasil;
}

/** Jenis dokumentasi album — dari foto dan dari tautan folder Drive. */
export function jenisAlbum(al: Album): JenisFoto[] {
  const ada = new Set<string>([
    ...al.foto.map((f) => f.jenis),
    ...(["luring", "daring", "sarpras"] as const).filter((k) => al.tautan[k]),
  ]);
  return (["luring", "daring", "sarpras"] as const).filter((k) => ada.has(k));
}

/** Tempat pelaksanaan dari keterangan foto gedung ("Gedung X, Universitas Y"). */
export function tempatAlbum(al: Album): string | null {
  const f = al.foto.find((x) => TEMPAT.test(x.label));
  if (!f) return null;
  return f.label.replace(/^(gedung|building)\s+(pelaksanaan\s+kompetisi\s+luring\s+)?/i, "").trim() || null;
}

/**
 * Ukuran ubin mozaik: album terbesar sebuah tahun jadi ubin BESAR (2×2),
 * beberapa album berikutnya LEBAR (2×1) secukupnya supaya jumlah sel genap
 * kelipatan empat — kisi 4 kolom tertutup rapat tanpa lubang di ujung.
 */
export type UkuranUbin = "besar" | "lebar" | "biasa";

export function ukuranUbin(jumlahFoto: number[]): UkuranUbin[] {
  const n = jumlahFoto.length;
  if (n === 0) return [];
  if (n === 1) return ["besar"];
  if (n === 2) return ["lebar", "lebar"];
  const besar = jumlahFoto[0] >= 4;
  const sel = (besar ? 4 : 1) + (n - 1);
  let lebar = (4 - (sel % 4)) % 4;
  /* Ubin lebar butuh foto cukup untuk tiga panel; sisanya biasa. */
  return jumlahFoto.map((j, i) => {
    if (i === 0) return besar ? "besar" : j >= 3 && lebar-- > 0 ? "lebar" : "biasa";
    if (lebar > 0 && j >= 3) {
      lebar--;
      return "lebar";
    }
    return "biasa";
  });
}

export type TahunAlbum = {
  tahun: string;
  /** Indeks album (ke daftar asal) — terbesar dulu. */
  album: number[];
  ukuran: UkuranUbin[];
  foto: number;
  jenis: Record<JenisFoto, number>;
};

/** Album dikelompokkan per tahun (terbaru dulu), album terbesar di depan. */
export function kelompokTahun(album: Album[]): TahunAlbum[] {
  const peta = new Map<string, number[]>();
  album.forEach((al, i) => peta.set(al.tahun, [...(peta.get(al.tahun) ?? []), i]));
  return [...peta.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([tahun, idx]) => {
      const urut = [...idx].sort(
        (x, y) =>
          album[y].foto.length - album[x].foto.length ||
          (album[y].mulai ?? "").localeCompare(album[x].mulai ?? "") ||
          album[x].akronim.localeCompare(album[y].akronim),
      );
      const jenis: Record<JenisFoto, number> = { luring: 0, daring: 0, sarpras: 0 };
      for (const i of urut) for (const f of album[i].foto) if (f.jenis in jenis) jenis[f.jenis as JenisFoto]++;
      return {
        tahun,
        album: urut,
        ukuran: ukuranUbin(urut.map((i) => album[i].foto.length)),
        foto: urut.reduce((s, i) => s + album[i].foto.length, 0),
        jenis,
      };
    });
}

/** Album sorotan: yang PALING BARU dimulai di antara album berfoto banyak. */
export function pilihSorotan(album: Album[]): number {
  let pilih = -1;
  album.forEach((al, i) => {
    if (al.foto.length < 6) return;
    if (pilih < 0) return void (pilih = i);
    const a = album[pilih];
    const kunci = (x: Album) => `${x.mulai ?? `${x.tahun}-00-00`}|${String(x.foto.length).padStart(4, "0")}`;
    if (kunci(al) > kunci(a)) pilih = i;
  });
  return pilih;
}

/* ── video ─────────────────────────────────────────────────────────── */

const JENIS_VIDEO: { pola: RegExp; kunci: string }[] = [
  { pola: /\bafter\s+event\b/i, kunci: "after-event" },
  { pola: /\bafter\s+movie\b/i, kunci: "after-movie" },
  { pola: /\bexcursion\b/i, kunci: "excursion" },
  { pola: /\brecap\b/i, kunci: "recap" },
];

/**
 * Pecah judul video warisan menjadi jenis + nama acara:
 * "After Event ISPC & GLOCOLIS 2025" → { jenis: "after-event", acara: "ISPC & GLOCOLIS" }.
 */
export function urai(judul: string): { jenis: string; acara: string } {
  const j = JENIS_VIDEO.find((x) => x.pola.test(judul));
  const acara = judul
    .replace(j?.pola ?? /$^/, "")
    .replace(/\b(19|20)\d{2}\b/g, "")
    .replace(/\s*[,&]\s*$/, "")
    .replace(/^\s*[,&]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  return { jenis: j?.kunci ?? "lainnya", acara: acara || judul };
}
