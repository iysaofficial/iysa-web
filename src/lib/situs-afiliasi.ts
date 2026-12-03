/**
 * Situs afiliasi per seri (2026-12-03, permintaan Pras): SATU template untuk
 * semua event afiliasi, dibuka lewat subdomain — aigc.iysa.or.id,
 * tisf.iysa.or.id, … Label subdomain dicocokkan dengan akronim seri di dasbor
 * (huruf & angka saja: "IWC & I3C" → iwci3c). Tidak ada isi yang ditulis di
 * kode: edisi, tanggal, kategori, paket, penghargaan, dan formulir dari dasbor.
 *
 * Sumber: API publik edisi yang di-pin (IT → APIs). Seri yang belum di-pin
 * tetap tampil dengan nama, tanggal, dan agenda dari `_kalender`; formulir,
 * kategori, dan paketnya muncul begitu edisinya di-pin.
 */
const API = process.env.NEXT_PUBLIC_IYSA_API ?? "https://api-dashboard.iysa.or.id/api/public/v1";
const SEGAR = 300;

export type Agenda = { judul: string; tanggal: string; jalur: string; lokasi: string };
export type Paket = { id: string; nama: string; harga: number; asal: string; manfaat: string[]; mode_harga: string };
export type Kategori = { id: string; nama: string; keterangan: string };
export type Award = { nama: string; keterangan: string };
export type Edisi = { tahun: string; nama: string; banner: string | null; mulai: string; selesai: string; lokasi: string };
export type Pemenang = { tahun: string; dokumen: { id: string; judul: string; moda: string; url: string }[] };
export type Situs = {
  akronim: string; nama: string; tahun: string;
  logo: string | null; banner: string | null;
  mulai: string; selesai: string; tutup: string;
  moda: string; lokasi: string;
  dibuka: boolean; dipin: boolean;
  latar: string[]; tujuan: string[];
  agenda: Agenda[]; kategori: Kategori[]; paket: Paket[]; awards: Award[];
  jenjang: string[];
  surel: string; whatsapp: string;
  lembaga: { nama: string; logo: string | null } | null;
  /** Syarat & Ketentuan tersedia di dasbor (dibuka lewat panduan.js). */
  tnc: boolean;
  /** Edisi lain seri ini, terbaru dulu. */
  edisi: Edisi[];
  /** Ada foto dokumentasi di dasbor → galeri `dokumentasi.js`. */
  adaFoto: boolean;
  /** List of Winners per edisi (tab List of Winners di dasbor). */
  pemenang: Pemenang[];
  mitra: { nama: string; logo: string }[];
};

async function ambil<T>(jalur: string): Promise<T | null> {
  try {
    const r = await fetch(`${API}${jalur}`, { next: { revalidate: SEGAR }, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return null;
    return ((await r.json()) as { data?: T }).data ?? null;
  } catch {
    return null;
  }
}

/** Logo lembaga (IYSA) yang terpasang sebagai logo seri bukan logo ajang afiliasinya. */
export const logoAjang = (u: string | null) => (u && !/\/(organizations|lembaga)\//.test(u) ? u : null);

/**
 * Poster yang diunggah sebelum 3 Des 2026 adalah poster lama (tanggal dan
 * tautan daftarnya berbeda dari dasbor), jadi tidak dipajang. Unggahan baru
 * dikenali dari penanda waktu di nama berkasnya dan tampil sendiri.
 */
const POSTER_SEJAK = Date.parse("2026-12-03T00:00:00+07:00");
export const posterBaru = (u: string | null) => {
  const waktu = Number(u?.match(/(\d{13})(?=[^/]*$)/)?.[1] ?? 0);
  return waktu >= POSTER_SEJAK ? u : null;
};

export const kunciSeri = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const pecah = (s: unknown, p: RegExp) => String(s ?? "").split(p).map((x) => x.trim()).filter(Boolean);

type EdisiKalender = {
  akronim: string; nama: string; tahun: string; logo: string | null; mulai: string; selesai: string;
  moda: string; pendaftaran_dibuka: boolean;
  agenda: { tanggal: string; judul: string; jenis: string; jalur: string; lokasi: string }[];
};

type SeriAfiliasi = {
  akronim: string; kunci: string; nama: string; keterangan: string; logo: string | null;
  edisi: (Edisi & { logo: string | null; moda: string })[];
};

/** Data situs; ruas yang kosong di edisi dilengkapi data serinya (logo, keterangan, banner). */
export async function ambilSitus(label: string): Promise<Situs | null> {
  const kunci = kunciSeri(label);
  const [dasar, daftar] = await Promise.all([situsEdisi(label), ambil<{ seri: SeriAfiliasi[] }>("/_afiliasi")]);
  const akronim = dasar?.akronim;
  const album = akronim ? await ambil<{ album: { foto: unknown[] }[] }>(`/_dokumentasi?akronim=${encodeURIComponent(akronim)}`) : null;
  const s = dasar && { ...dasar, adaFoto: Boolean(album?.album.some((a) => a.foto.length > 0)) };
  const seri = daftar?.seri.find((x) => x.kunci === kunci);
  if (!seri) return s;
  const e = seri.edisi.find((x) => !s || x.tahun === s.tahun) ?? null;
  const latar = pecah(seri.keterangan, /\n+/);
  if (s) {
    return {
      ...s, logo: logoAjang(s.logo) ?? logoAjang(seri.logo), banner: s.banner ?? e?.banner ?? null, lokasi: s.lokasi || (e?.lokasi ?? ""),
      latar: s.latar.length ? s.latar : latar,
      edisi: seri.edisi.filter((x) => x.tahun !== s.tahun),
    };
  }
  /* Ditandai afiliasi tapi belum di-pin dan belum punya agenda. */
  return {
    akronim: seri.akronim, nama: e?.nama || seri.nama, tahun: e?.tahun ?? "", logo: logoAjang(e?.logo ?? null) ?? logoAjang(seri.logo), banner: e?.banner ?? null,
    mulai: e?.mulai ?? "", selesai: e?.selesai ?? "", tutup: "", moda: e?.moda ?? "", lokasi: e?.lokasi ?? "",
    dibuka: false, dipin: false, latar, tujuan: [], agenda: [], kategori: [], paket: [], awards: [], jenjang: [],
    surel: "", whatsapp: "", lembaga: null, tnc: false, adaFoto: false, edisi: seri.edisi.slice(1), pemenang: [], mitra: [],
  };
}

async function situsEdisi(label: string): Promise<Situs | null> {
  const kunci = kunciSeri(label);
  if (!kunci) return null;
  const th = new Date().getFullYear();
  const seri = await ambil<{ seri?: { akronim: string }[] } | { akronim: string }[]>("/_seri");
  const daftar = Array.isArray(seri) ? seri : (Object.values(seri ?? {}).find(Array.isArray) as { akronim: string }[] | undefined) ?? [];
  const pin = daftar.find((s) => kunciSeri(s.akronim) === kunci);

  if (pin) {
    const d = await ambil<{ sections?: { key: string; isi: unknown }[] }>(
      `/${encodeURIComponent(pin.akronim)}?lang=en&sections=identitas,jadwal_kegiatan,timeline,pendaftaran,awards,guidebook,list_of_winners`,
    );
    const s = Object.fromEntries((d?.sections ?? []).map((x) => [x.key, x.isi])) as Record<string, never>;
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    const id = s.identitas as any, reg = (s.pendaftaran ?? {}) as any;
    if (id) {
      const agenda = ((s.jadwal_kegiatan as unknown[])?.length ? s.jadwal_kegiatan : s.timeline ?? []) as unknown as
        { milestone: string; tanggal: string; jalur: string; lokasi: string }[];
      return {
        akronim: id.akronim, nama: id.nama, tahun: id.tahun, logo: id.logo, banner: id.banner,
        mulai: id.mulai, selesai: id.selesai, tutup: id.pendaftaran_tutup,
        moda: reg.moda ?? "", lokasi: id.lokasi?.luring ?? "",
        dibuka: Boolean(id.pendaftaran_dibuka), dipin: true,
        latar: pecah(id.latar, /\n+/), tujuan: pecah(id.tujuan, /\|/),
        agenda: agenda.map((a) => ({ judul: a.milestone, tanggal: a.tanggal, jalur: a.jalur, lokasi: a.lokasi })),
        kategori: reg.kategori ?? [], paket: reg.paket ?? [], awards: (s.awards as unknown as Award[]) ?? [],
        jenjang: reg.jenjang ?? [],
        surel: id.kontak?.surel ?? "", whatsapp: id.kontak?.whatsapp ?? "", lembaga: id.lembaga,
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
        tnc: Boolean((s.guidebook as any)?.berkas?.some((b: { jenis: string }) => b.jenis === "tnc")), edisi: [], adaFoto: false,
        pemenang: ((s.list_of_winners ?? []) as unknown as { year: string; documents: { id: string; title: string; mode: string | null; url: string | null }[] }[])
          .map((x) => ({ tahun: x.year, dokumen: x.documents.filter((k) => k.url).map((k) => ({ id: k.id, judul: k.title, moda: k.mode ?? "", url: k.url! })) }))
          .filter((x) => x.dokumen.length > 0),
        mitra: ((id.mitra ?? []) as { nama?: string; logo?: string | null }[]).flatMap((m) => (m.nama && m.logo ? [{ nama: m.nama, logo: m.logo }] : [])),
      };
    }
  }

  const kal = await ambil<{ edisi: EdisiKalender[] }>(`/_kalender?lembaga=IYSA&bahasa=en&dari=${th}-01-01&sampai=${th + 1}-12-31`);
  const e = (kal?.edisi ?? []).filter((x) => kunciSeri(x.akronim) === kunci).sort((a, b) => b.tahun.localeCompare(a.tahun))[0];
  if (!e) return null;
  return {
    akronim: e.akronim, nama: e.nama, tahun: e.tahun, logo: e.logo, banner: null,
    mulai: e.mulai, selesai: e.selesai, tutup: "", moda: e.moda, lokasi: "",
    dibuka: false, dipin: false, latar: [], tujuan: [],
    agenda: e.agenda.filter((a) => a.jenis === "penting").map((a) => ({ judul: a.judul, tanggal: a.tanggal, jalur: a.jalur, lokasi: a.lokasi })),
    kategori: [], paket: [], awards: [], jenjang: [], surel: "", whatsapp: "", lembaga: null,
    tnc: false, edisi: [], adaFoto: false, pemenang: [], mitra: [],
  };
}
