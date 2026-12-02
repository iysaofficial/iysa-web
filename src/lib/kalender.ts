/**
 * Kalender kegiatan — dari dasbor IYSA (`GET /api/public/v1/_kalender`).
 *
 * Isinya jadwal kegiatan peserta (opening, penjurian, awarding) dan tanggal
 * penting (tutup pendaftaran, batas bayar, pengumuman) semua edisi IYSA/YPBI.
 * Panitia mengubahnya di dasbor (Setting tanggal edisi); situs ini mengikuti
 * paling lambat 15 menit kemudian. Tonggak kerja panitia tidak ikut.
 */

const PANGKAL = process.env.IYSA_API_BASE ?? "https://api-dashboard.iysa.or.id/api/public/v1";
const SEGAR = 900;

export type AgendaKalender = {
  tanggal: string;
  judul: string;
  /** 'kegiatan' = acara; 'penting' = tanggal penting (tutup pendaftaran, pengumuman). */
  jenis: "kegiatan" | "penting";
  jalur: string;
  lokasi: string;
  jam_mulai: string;
  jam_selesai: string;
};

export type EdisiKalender = {
  akronim: string;
  nama: string;
  tahun: string;
  slug: string;
  logo: string | null;
  situs: string | null;
  mulai: string | null;
  selesai: string | null;
  moda: string | null;
  lingkup: string | null;
  pendaftaran_dibuka: boolean;
  agenda: AgendaKalender[];
};

/** Satu entri kalender: agenda + edisi pemiliknya. */
export type Entri = AgendaKalender & { edisi: EdisiKalender };

/** `bahasa` = bahasa halaman: judul kegiatan diterjemahkan dasbor (tersimpan, lalu glosarium). */
/* Dicoba dua kali, tenggat 15 dtk (2026-12-02): panggilan dari Vercel ke API
   dasbor kadang lambat; sekali gagal, seksi "Tanggal Penting" di beranda
   hilang sampai revalidasi berikutnya. */
export async function ambilKalender(dari: string, sampai: string, bahasa: "id" | "en"): Promise<EdisiKalender[] | null> {
  return (await ambilKalenderSekali(dari, sampai, bahasa)) ?? (await ambilKalenderSekali(dari, sampai, bahasa));
}

async function ambilKalenderSekali(dari: string, sampai: string, bahasa: "id" | "en"): Promise<EdisiKalender[] | null> {
  try {
    const r = await fetch(`${PANGKAL}/_kalender?lembaga=IYSA,YPBI&dari=${dari}&sampai=${sampai}&bahasa=${bahasa}`, {
      next: { revalidate: SEGAR, tags: ["kalender"] },
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { status?: string; data?: { edisi?: EdisiKalender[] } };
    return j.status === "success" && Array.isArray(j.data?.edisi) ? j.data!.edisi! : null;
  } catch {
    return null;
  }
}

/** "2026-11" → { tahun, bulan } yang sah; selain itu bulan berjalan (WIB). */
export function bacaBulan(v: string | undefined, kini = new Date()) {
  const m = v?.match(/^(\d{4})-(\d{2})$/);
  if (m) {
    const t = Number(m[1]), b = Number(m[2]);
    if (t >= 2018 && t <= 2100 && b >= 1 && b <= 12) return { tahun: t, bulan: b };
  }
  const [t, b] = kini.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }).split("-").map(Number);
  return { tahun: t, bulan: b };
}

export const kunciBulan = (tahun: number, bulan: number) => `${tahun}-${String(bulan).padStart(2, "0")}`;

export function geserBulan(tahun: number, bulan: number, langkah: number) {
  const d = new Date(Date.UTC(tahun, bulan - 1 + langkah, 1));
  return { tahun: d.getUTCFullYear(), bulan: d.getUTCMonth() + 1 };
}

/** Sel kisi bulan (Senin pertama), 5 atau 6 minggu. `null` = di luar bulan. */
export function kisiBulan(tahun: number, bulan: number): (string | null)[] {
  const pertama = new Date(Date.UTC(tahun, bulan - 1, 1));
  const geser = (pertama.getUTCDay() + 6) % 7; // Senin = 0
  const jumlah = new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
  const sel: (string | null)[] = Array(geser).fill(null);
  for (let h = 1; h <= jumlah; h++) sel.push(`${kunciBulan(tahun, bulan)}-${String(h).padStart(2, "0")}`);
  while (sel.length % 7) sel.push(null);
  return sel;
}

/** Ratakan edisi → entri per tanggal, urut tanggal lalu akronim. */
export function ratakan(edisi: EdisiKalender[]): Entri[] {
  return edisi
    .flatMap((e) => e.agenda.map((a) => ({ ...a, edisi: e })))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.edisi.akronim.localeCompare(b.edisi.akronim));
}

/**
 * Event berorientasi MODA (2026-12-01) — seperti poster "IYSA Event Calendar":
 * per edisi, rentang KOMPETISI DARING dan KOMPETISI LURING.
 *
 * Dasbor menurunkan kolom `online/offline_starts_at` dari timeline jalur
 * online/offline (BE: modules/timelines/selaras-tanggal-moda.ts); kolom itu
 * tidak ada di API publik, jadi diturunkan dengan cara yang sama di sini dari
 * agenda `kegiatan` per jalur: hari paling awal s.d. paling akhir.
 */
export type Rentang = { mulai: string; selesai: string };
export type EventModa = {
  akronim: string;
  tahun: string;
  nama: string;
  logo: string | null;
  situs: string | null;
  /** Slug seri untuk tautan halaman edisi (diisi halaman lewat slugSeri). */
  seri: string;
  dibuka: boolean;
  daring: Rentang | null;
  luring: Rentang | null;
  lokasi: string | null;
  /** Batas pendaftaran & pembayaran edisi (jadwal kegiatan "Batas …"). */
  batasDaftar: string | null;
  batasBayar: string | null;
};

export function eventModa(edisi: EdisiKalender[]): EventModa[] {
  const rentang = (tgl: string[]): Rentang | null =>
    tgl.length ? { mulai: tgl.reduce((a, b) => (b < a ? b : a)), selesai: tgl.reduce((a, b) => (b > a ? b : a)) } : null;
  return edisi
    .map((e) => {
      const kg = e.agenda.filter((a) => a.jenis === "kegiatan");
      const luring = kg.filter((a) => a.jalur === "offline");
      const penting = e.agenda.filter((a) => a.jenis === "penting");
      const cari = (re: RegExp) => penting.filter((a) => re.test(a.judul)).map((a) => a.tanggal).sort()[0] ?? null;
      return {
        akronim: e.akronim,
        tahun: e.tahun,
        nama: e.nama,
        logo: e.logo,
        situs: e.situs,
        seri: e.akronim.toLowerCase(),
        dibuka: e.pendaftaran_dibuka,
        daring: rentang(kg.filter((a) => a.jalur === "online").map((a) => a.tanggal)),
        luring: rentang(luring.map((a) => a.tanggal)),
        lokasi: luring.map((a) => a.lokasi).find(Boolean) ?? null,
        batasDaftar: cari(/pendaftaran|registration/i),
        batasBayar: cari(/pembayaran|payment/i),
      };
    })
    .filter((e) => e.daring || e.luring);
}

/** Tanggal paling awal di antara fase daring/luring. */
export const awalEvent = (e: EventModa) => [e.daring?.mulai, e.luring?.mulai].filter(Boolean).sort()[0] as string;
export const akhirEvent = (e: EventModa) => [e.daring?.selesai, e.luring?.selesai].filter(Boolean).sort().at(-1) as string;
