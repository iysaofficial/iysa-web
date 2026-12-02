/**
 * Olahan data halaman seri (/events/series/[slug]), 2026-12-01.
 *
 * Halaman seri lama menumpahkan data apa adanya: kisi kartu edisi yang
 * semuanya tampak sama (empat dari lima kartu GYIIF memakai foto seri yang
 * sama), lalu daftar pemenang berupa deretan chip 🏆. Pemilik meminta datanya
 * DIOLAH dulu — dikelompokkan, dihitung, divisualkan — sebelum tampil.
 *
 * Berkas ini murni (tanpa fetch): bahannya `EdisiRingkas` (daftar edisi) dan
 * foto dokumentasi per tahun (lib/seri-ambil.ts), dan `DetailEdisi` edisi yang
 * dipin — semuanya sudah diambil halaman.
 */
import { bannerSeragam, type EdisiDashboard, type EdisiRingkas } from "@/lib/dashboard-event";
import type { DetailEdisi, DokumenPemenang, KelompokFoto } from "@/lib/edisi-detail";
import { fotoDokumentasi } from "@/lib/foto-dokumentasi";

export type StatusSeri = "terbuka" | "akan" | "selesai";

/** Status edisi dasbor — rumusnya sama dengan pita status di EdisiBannerKartu. */
export function statusEdisi(e: EdisiRingkas, dash: EdisiDashboard | null, hariIni: string): StatusSeri {
  const akhir = e.selesai ?? e.mulai;
  const lewat = e.status === "completed" || (akhir ? akhir < hariIni : Number(e.tahun) < Number(hariIni.slice(0, 4)));
  return e.dipin && dash?.pendaftaranDibuka ? "terbuka" : lewat ? "selesai" : "akan";
}

export type FotoSeri = { gambar: string; label: string | null; tahun: string; luring: boolean | null };

/** Satu simpul di jalur perjalanan edisi. */
export type SimpulEdisi = {
  tahun: string;
  nama: string;
  /** Urutan dari edisi tertua (1 = pertama yang tercatat). */
  ke: number;
  status: StatusSeri;
  dipin: boolean;
  mulai: string | null;
  selesai: string | null;
  moda: EdisiRingkas["moda"];
  /** Tempat luring, mis. "IPB University, Bogor". */
  tempat: string | null;
  /** Sampul kartu — unik per edisi bila datanya memungkinkan. */
  sampul: string | null;
  logo: string | null;
  jumlahFoto: number;
  jumlahPemenang: number;
};

/**
 * Foto dokumentasi seluruh edisi, terbaru dulu. Grup `*Docs` saja — grup
 * `*Link` berisi tautan folder Drive, bukan gambar.
 */
export function kumpulkanFoto(dok: Map<string, KelompokFoto[]>): FotoSeri[] {
  const hasil: FotoSeri[] = [];
  const terpakai = new Set<string>();
  for (const [tahun, grup] of [...dok.entries()].sort((a, b) => b[0].localeCompare(a[0]))) {
    for (const g of grup) {
      const luring = /^offline/i.test(g.jenis) ? true : /^online/i.test(g.jenis) ? false : null;
      for (const f of g.foto) {
        if (terpakai.has(f.gambar)) continue;
        terpakai.add(f.gambar);
        hasil.push({ gambar: f.gambar, label: f.label?.split(/\n+/)[0]?.trim() || null, tahun, luring });
      }
    }
  }
  return hasil;
}

/**
 * Pilih foto untuk rol film: bergiliran antartahun (terbaru dulu) supaya tiap
 * edisi terwakili, bukan sembilan foto dari satu tahun saja.
 */
export function pilihFotoBergilir(foto: FotoSeri[], jumlah: number): FotoSeri[] {
  const perTahun = new Map<string, FotoSeri[]>();
  for (const f of foto) perTahun.set(f.tahun, [...(perTahun.get(f.tahun) ?? []), f]);
  const antre = [...perTahun.values()];
  const hasil: FotoSeri[] = [];
  for (let i = 0; hasil.length < jumlah && antre.some((a) => a.length > i); i++) {
    for (const a of antre) if (a[i] && hasil.length < jumlah) hasil.push(a[i]);
  }
  return hasil;
}

/**
 * Simpul perjalanan, terbaru dulu (urutan DOM = urutan daftar data). Sampul
 * dipilih supaya tidak ada dua kartu bergambar sama: foto dokumentasi khusus
 * edisi itu → foto dokumentasi pertama edisinya → poster asli → foto seri.
 */
export function simpulPerjalanan(
  edisi: EdisiRingkas[],
  dash: EdisiDashboard | null,
  dokPerTahun: Map<string, KelompokFoto[]>,
  /** Rincian edisi yang dipin — satu-satunya yang menyebut tempat. */
  ringkas: DetailEdisi | null,
  akronim: string,
  hariIni: string,
): SimpulEdisi[] {
  const fotoSeri = dash?.fotoSeri ?? fotoDokumentasi(akronim);
  const terpakai = new Set<string>();
  const total = edisi.length;
  return edisi.map((e, i) => {
    const fotoEdisi = e.foto && e.foto !== fotoSeri ? e.foto : null;
    const dok = (dokPerTahun.get(e.tahun) ?? []).flatMap((g) => g.foto.map((f) => f.gambar));
    const poster = e.banner && !bannerSeragam(e.banner) ? e.banner : null;
    const calon = [fotoEdisi, ...dok, poster, fotoSeri].filter((x): x is string => !!x);
    const sampul = calon.find((u) => !terpakai.has(u)) ?? calon[0] ?? null;
    if (sampul) terpakai.add(sampul);
    return {
      tahun: e.tahun,
      nama: e.nama,
      ke: total - i,
      status: statusEdisi(e, dash, hariIni),
      dipin: e.dipin,
      mulai: e.mulai,
      selesai: e.selesai,
      moda: e.moda,
      tempat: ringkas?.tahun === e.tahun ? ringkas.lokasi.luring : null,
      sampul,
      logo: e.logo,
      jumlahFoto: dok.length,
      jumlahPemenang: 0,
    };
  });
}

/* ── Pemenang ─────────────────────────────────────────────────────────── */

export type JenisMedali = "luring" | "daring" | "khusus";
export type TokenPemenang = { url: string; judul: string; singkat: string; jenis: JenisMedali };
export type RakTahun = { tahun: string; token: TokenPemenang[] };

/** Singkatan jenjang dari judul dokumen pemenang (Inggris di dasbor). */
function singkatJenjang(teks: string, en: boolean): string {
  const t = teks.toLowerCase();
  if (/special|khusus/.test(t)) return "★";
  if (/universit|college|perguruan/.test(t)) return en ? "UNI" : "PT";
  if (/senior|sma\b|high school/.test(t) && !/junior/.test(t)) return en ? "SHS" : "SMA";
  if (/junior|smp\b/.test(t)) return en ? "JHS" : "SMP";
  if (/secondary/.test(t)) return en ? "SEC" : "SMP SMA";
  if (/elementary|primary|sd\b/.test(t)) return en ? "ELM" : "SD";
  /* Satu daftar untuk semua jenjang ("List of Winners"). */
  if (/list|winner|pemenang|daftar/.test(t)) return en ? "ALL" : "SEMUA";
  return teks.slice(0, 3).toUpperCase();
}

function judulJenjang(teks: string, en: boolean): string {
  if (en) return /list|winner/i.test(teks) ? "All levels" : teks;
  const t = teks.toLowerCase();
  if (/special/.test(t)) return "Penghargaan khusus";
  if (/universit/.test(t)) return "Perguruan tinggi";
  if (/senior/.test(t)) return "SMA";
  if (/junior/.test(t)) return "SMP";
  if (/secondary/.test(t)) return "SMP–SMA";
  if (/elementary/.test(t)) return "SD";
  if (/list|winner/.test(t)) return "Semua jenjang";
  return teks;
}

/** Urutan tampil di rak: luring, daring, khusus; dalam tiap jenis jenjang tinggi dulu. */
const BOBOT: Record<string, number> = { UNI: 0, PT: 0, SHS: 1, SMA: 1, SEC: 1, "SMP SMA": 1, JHS: 2, SMP: 2, ELM: 3, SD: 3 };

export function rakPemenang(pemenangSeri: { tahun: string; dokumen: DokumenPemenang[] }[], en: boolean): RakTahun[] {
  return pemenangSeri.map((th) => ({
    tahun: th.tahun,
    token: th.dokumen
      .map((d): TokenPemenang => {
        const singkat = singkatJenjang(d.jenjang ?? d.judul, en);
        const jenis: JenisMedali = singkat === "★" ? "khusus" : d.moda === "online" ? "daring" : "luring";
        return { url: d.url, judul: judulJenjang(d.jenjang ?? d.judul, en), singkat, jenis };
      })
      .sort((a, b) => {
        const j = ["luring", "daring", "khusus"];
        return j.indexOf(a.jenis) - j.indexOf(b.jenis) || (BOBOT[a.singkat] ?? 9) - (BOBOT[b.singkat] ?? 9);
      }),
  }));
}

/** Tanggal ISO + n hari (UTC), untuk hitung mundur ke AKHIR hari tutup. */
export function tambahHari(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
