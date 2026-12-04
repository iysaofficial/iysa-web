import type { EdisiDashboard } from "@/lib/dashboard-event";
import { logoAjang, posterBaru } from "@/lib/situs-afiliasi";

/**
 * Event afiliasi (2026-12-03, permintaan Pras): seri yang ditandai "Event
 * afiliasi" di dasbor. Tidak ada daftar di kode — tandai seri di dasbor, ia
 * muncul di /events/affiliates dan punya situs template di <kunci>.iysa.or.id.
 */
const API = process.env.NEXT_PUBLIC_IYSA_API ?? "https://api-dashboard.iysa.or.id/api/public/v1";
const SEGAR = 300;

type EdisiApi = {
  tahun: string; nama: string; slug: string; logo: string | null; banner: string | null;
  mulai: string; selesai: string; moda: string; lingkup: string; lokasi: string;
  pendaftaran_dibuka: boolean; situs: string;
};
type SeriApi = { akronim: string; kunci: string; nama: string; keterangan: string; logo: string | null; edisi: EdisiApi[] };

export type EventAfiliasi = {
  edisi: EdisiDashboard;
  situs: string;
  /** Lokasi edisi terbaru (bisa kosong), keterangan seri dari dasbor. */
  lokasi: string;
  keterangan: string;
  /** Poster yang diunggah sesudah 3 Des 2026; poster lama disembunyikan. */
  poster: string | null;
  /** Banner/poster edisi apa adanya — hanya untuk latar buram/etalase, bukan dipajang utuh. */
  latar: string | null;
};

/** Subdomain yang sudah terpasang di Vercel menjawab 200; yang belum, 404. */
async function subdomainHidup(kunci: string): Promise<boolean> {
  try {
    const r = await fetch(`https://${kunci}.iysa.or.id/`, {
      next: { revalidate: SEGAR }, redirect: "manual", signal: AbortSignal.timeout(6_000),
    });
    return r.status === 200;
  } catch {
    return false;
  }
}

/**
 * Alamat situs satu seri:
 * 1. situs sendiri yang diisi di dasbor (bukan beranda iysa.or.id);
 * 2. <kunci>.iysa.or.id bila subdomainnya sudah terpasang;
 * 3. template yang sama lewat /situs/<kunci>.
 */
async function alamatSitus(kunci: string, situs: string): Promise<string> {
  if (/^https?:\/\//i.test(situs) && !/^https?:\/\/(www\.|dashboard\.)?iysa\.or\.id(\/|$)/i.test(situs)) return situs;
  return (await subdomainHidup(kunci)) ? `https://${kunci}.iysa.or.id/` : `/situs/${kunci}`;
}

/** null = dasbor tak terjangkau (halaman memakai arsip lama sebagai cadangan). */
export async function daftarAfiliasi(): Promise<EventAfiliasi[] | null> {
  let seri: SeriApi[];
  try {
    const r = await fetch(`${API}/_afiliasi`, { next: { revalidate: SEGAR }, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return null;
    seri = ((await r.json()) as { data: { seri: SeriApi[] } }).data.seri;
  } catch {
    return null;
  }
  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const hasil = await Promise.all(
    seri.filter((s) => s.kunci && s.edisi.length > 0).map(async (s): Promise<EventAfiliasi> => {
      const e = s.edisi[0];
      const akhir = e.selesai || e.mulai;
      return {
        situs: await alamatSitus(s.kunci, e.situs),
        lokasi: e.lokasi ?? "",
        keterangan: s.keterangan ?? "",
        poster: posterBaru(e.banner),
        latar: e.banner || null,
        edisi: {
          id: e.slug, akronim: s.akronim, nama: e.nama || s.nama, tahun: e.tahun,
          logo: logoAjang(e.logo) ?? logoAjang(s.logo), banner: e.banner, mulai: e.mulai || null, selesai: e.selesai || null,
          pendaftaranDibuka: e.pendaftaran_dibuka, pendaftaranBuka: null, pendaftaranTutup: null,
          pendaftaranUrl: null, situs: null, slug: e.slug, foto: null, lembaga: null,
          tahunEdisi: s.edisi.map((x) => x.tahun),
          lingkup: e.lingkup === "international" || e.lingkup === "national" ? e.lingkup : null,
          moda: e.moda === "online" || e.moda === "offline" || e.moda === "hybrid" ? e.moda : null,
          status: akhir && akhir < hariIni ? "selesai" : "akan",
        },
      };
    }),
  );
  /* Yang belum lewat dulu (terdekat di depan), lalu yang sudah selesai (terbaru di depan). */
  const t = (x: EventAfiliasi) => x.edisi.mulai ?? "";
  const lewat = (x: EventAfiliasi) => x.edisi.status === "selesai";
  return hasil.sort((a, b) =>
    lewat(a) !== lewat(b) ? (lewat(a) ? 1 : -1) : lewat(a) ? t(b).localeCompare(t(a)) : t(a).localeCompare(t(b)));
}
