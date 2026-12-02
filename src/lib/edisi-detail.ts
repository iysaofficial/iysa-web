/**
 * Data lengkap SATU edisi dari API publik dasbor:
 * `GET /api/public/v1/{akronim}?tahun={tahun}&lang={id|en}` (tanpa token).
 *
 * Dipakai halaman detail edisi (/events/series/[slug]/[tahun]) dan ringkasan seri.
 * Semua seksi dibaca sekali; bentuknya disederhanakan di sini supaya halaman
 * tidak bergantung pada struktur mentah API. `null` bila seri belum dipin di
 * dasbor, tahunnya tidak ada, atau API tidak terjangkau.
 */
import { bannerAtauFoto, fotoDokumentasi } from "@/lib/foto-dokumentasi";

const PANGKAL = "https://api-dashboard.iysa.or.id/api/public/v1";
const SEGAR = 300; // 5 menit: perubahan di dasbor (foto, banner, jadwal) cepat tiba

type Mentah = Record<string, unknown>;
const teks = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const angka = (v: unknown): number | null => (typeof v === "number" ? v : typeof v === "string" && v.trim() && !Number.isNaN(Number(v)) ? Number(v) : null);
const daftar = (v: unknown): Mentah[] => (Array.isArray(v) ? (v as Mentah[]) : []);

export type Agenda = { judul: string; tanggal: string; jalur: string | null; lokasi: string | null; jamMulai: string | null; jamSelesai: string | null };
export type Penghargaan = { nama: string; keterangan: string | null; nilaiMin: number | null; nilaiMaks: number | null; manfaat: string[] };
export type Paket = { nama: string; harga: number; moda: string | null; asal: string | null; modeHarga: string | null; manfaat: string[]; minAnggota: number | null; maksAnggota: number | null };
export type Kategori = { nama: string; keterangan: string | null; ikon: string | null };
export type Foto = { label: string | null; gambar: string };
export type KelompokFoto = { jenis: string; foto: Foto[] };
export type Publikasi = { jenis: string; judul: string | null; link: string; gambar: string | null };
export type Berkas = { judul: string; url: string; jenis: string | null };
export type DokumenPemenang = { judul: string; url: string; moda: string | null; jenjang: string | null };
export type LangkahKurasi = { label: string; status: string | null; nada: string | null; tanggal: string | null; bintang: number | null; skor: number | null };

export type DetailEdisi = {
  akronim: string;
  tahun: string;
  nama: string;
  slug: string | null;
  logo: string | null;
  banner: string | null;
  foto: string | null;
  mulai: string | null;
  selesai: string | null;
  pendaftaranTutup: string | null;
  pendaftaranDibuka: boolean;
  pendaftaranUrl: string | null;
  situs: string | null;
  lingkup: "international" | "national" | null;
  moda: string | null;
  jenis: string | null;
  kontak: { surel: string | null; whatsapp: string | null };
  lokasi: { luring: string | null; daring: string | null };
  latar: string | null;
  visi: string | null;
  misi: string[];
  tujuan: string[];
  jenjang: string[];
  kategori: Kategori[];
  paket: Paket[];
  jadwal: Agenda[];
  timeline: Agenda[];
  penghargaan: Penghargaan[];
  peserta: { tim: number; internasional: number; institusi: number; negara: number; perKategori: { kategori: string; tim: number }[] } | null;
  dokumentasi: KelompokFoto[];
  publikasi: Publikasi[];
  berkas: Berkas[];
  pemenang: DokumenPemenang[];
  /** Pemenang SEMUA edisi seri ini (dari list_of_winners), terbaru dulu. */
  pemenangSeri: { tahun: string; dokumen: DokumenPemenang[] }[];
  kurasi: LangkahKurasi[];
};

const pisah = (v: unknown): string[] =>
  (teks(v) ?? "")
    .split(/\s*\|\s*|\n+/)
    .map((x) => x.replace(/[;.]\s*(dan|and)?\s*$/i, "").trim())
    .filter(Boolean);

function agenda(v: unknown): Agenda[] {
  return daftar(v)
    .map((r) => ({
      judul: teks(r.milestone) ?? "",
      tanggal: teks(r.tanggal) ?? "",
      jalur: teks(r.jalur),
      lokasi: teks(r.lokasi),
      jamMulai: teks(r.jam_mulai),
      jamSelesai: teks(r.jam_selesai),
    }))
    .filter((a) => a.judul && a.tanggal)
    .sort((a, b) => (a.tanggal + (a.jamMulai ?? "")).localeCompare(b.tanggal + (b.jamMulai ?? "")));
}

function dokumenPemenang(v: unknown): DokumenPemenang[] {
  return daftar(v)
    .filter((d) => d.published !== false && teks(d.url))
    .map((d) => ({ judul: teks(d.title) ?? "Winners", url: teks(d.url)!, moda: teks(d.mode), jenjang: teks(d.level) }));
}

export async function ambilDetailEdisi(akronim: string, tahun: string, locale: string): Promise<DetailEdisi | null> {
  if (!/^\d{4}$/.test(tahun)) return null;
  let j: unknown;
  try {
    const r = await fetch(`${PANGKAL}/${encodeURIComponent(akronim)}?tahun=${tahun}&lang=${locale === "en" ? "en" : "id"}`, {
      next: { revalidate: SEGAR },
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) return null;
    j = await r.json();
  } catch {
    return null;
  }
  const seksi = new Map<string, unknown>(
    daftar((j as { data?: { sections?: unknown } })?.data?.sections).map((s) => [String(s.key), s.isi]),
  );
  const id = (seksi.get("identitas") ?? {}) as Mentah;
  if (!teks(id.akronim)) return null;
  const daf = (seksi.get("pendaftaran") ?? {}) as Mentah;
  const ps = seksi.get("peserta") as Mentah | undefined;
  const gb = (seksi.get("guidebook") ?? {}) as Mentah;
  const lingkup = teks(id.lingkup);
  const kontak = (id.kontak ?? {}) as Mentah;
  const lokasi = (id.lokasi ?? {}) as Mentah;
  const label = ((daf.jenjang_label as Mentah | undefined)?.[locale === "en" ? "en" : "id"] ?? {}) as Mentah;

  const semuaPemenang = daftar(seksi.get("list_of_winners"))
    .map((e) => ({ tahun: String(e.year ?? ""), dokumen: dokumenPemenang(e.documents) }))
    .filter((e) => e.tahun && e.dokumen.length > 0)
    .sort((a, b) => b.tahun.localeCompare(a.tahun));

  const kategoriDaf = daftar(daf.kategori);
  const kategoriId = daftar(id.kategori);

  return {
    akronim: teks(id.akronim)!,
    tahun: teks(id.tahun) ?? tahun,
    nama: teks(id.nama) ?? "",
    slug: teks(id.slug),
    logo: teks(id.logo),
    banner: bannerAtauFoto(teks(id.banner), teks(id.akronim), teks(id.tahun) ?? tahun, (u) => /\/events\/[^/]+\/banner-\d{13}\.webp(?:[?#]|$)/.test(u), teks(id.foto)),
    foto: teks(id.foto) ?? fotoDokumentasi(teks(id.akronim), teks(id.tahun) ?? tahun),
    mulai: teks(id.mulai),
    selesai: teks(id.selesai),
    pendaftaranTutup: teks(id.pendaftaran_tutup),
    pendaftaranDibuka: id.pendaftaran_dibuka === true,
    pendaftaranUrl: teks(id.pendaftaran_url),
    situs: teks(id.situs),
    lingkup: lingkup === "international" || lingkup === "national" ? lingkup : null,
    moda: teks(daf.moda),
    jenis: teks(id.jenis),
    kontak: { surel: teks(kontak.surel), whatsapp: teks(kontak.whatsapp) },
    lokasi: { luring: teks(lokasi.luring), daring: teks(lokasi.daring) },
    latar: teks(id.latar),
    visi: teks(id.visi),
    misi: pisah(id.misi),
    tujuan: pisah(id.tujuan),
    jenjang: (Array.isArray(daf.jenjang) ? (daf.jenjang as string[]) : []).map((k) => teks(label[k]) ?? k),
    kategori: (kategoriDaf.length ? kategoriDaf : kategoriId).map((k) => ({
      nama: teks(k.nama) ?? "",
      keterangan: teks(k.keterangan),
      ikon: teks(k.ikon),
    })).filter((k) => k.nama),
    paket: daftar(daf.paket).map((p) => ({
      nama: teks(p.nama) ?? "",
      harga: angka(p.harga) ?? 0,
      moda: teks(p.moda),
      asal: teks(p.asal),
      modeHarga: teks(p.mode_harga),
      manfaat: Array.isArray(p.manfaat) ? (p.manfaat as string[]) : [],
      minAnggota: angka(p.min_anggota),
      maksAnggota: angka(p.maks_anggota),
    })).filter((p) => p.nama),
    jadwal: agenda(seksi.get("jadwal_kegiatan")),
    timeline: agenda(seksi.get("timeline")),
    penghargaan: daftar(seksi.get("awards")).map((a) => ({
      nama: teks(a.nama) ?? "",
      keterangan: teks(a.keterangan),
      nilaiMin: angka(a.nilai_min),
      nilaiMaks: angka(a.nilai_maks),
      manfaat: (teks(a.manfaat) ?? "").split("|").map((x) => x.trim()).filter(Boolean),
    })).filter((a) => a.nama),
    peserta: ps && typeof ps.tim === "number"
      ? {
          tim: ps.tim as number,
          internasional: angka(ps.internasional) ?? 0,
          institusi: angka(ps.institusi) ?? 0,
          negara: angka(ps.negara) ?? 0,
          perKategori: daftar(ps.per_kategori).map((k) => ({ kategori: teks(k.kategori) ?? "", tim: angka(k.tim) ?? 0 })),
        }
      : null,
    dokumentasi: daftar(seksi.get("dokumentasi"))
      .map((g) => ({
        jenis: teks(g.jenis) ?? "",
        foto: daftar(g.isi).map((f) => ({ label: teks(f.label), gambar: teks(f.gambar) ?? "" })).filter((f) => f.gambar),
      }))
      .filter((g) => g.foto.length > 0),
    publikasi: daftar(seksi.get("publikasi")).flatMap((k) =>
      daftar(k.isi)
        .filter((p) => teks(p.link))
        .map((p) => ({ jenis: teks(k.jenis) ?? "", judul: teks(p.judul), link: teks(p.link)!, gambar: teks(p.gambar) })),
    ),
    berkas: daftar(gb.berkas)
      .filter((b) => teks(b.url))
      .map((b) => ({ judul: (locale === "en" ? teks(b.judul_en) : null) ?? teks(b.judul) ?? "Dokumen", url: teks(b.url)!, jenis: teks(b.jenis) })),
    pemenang: semuaPemenang.find((e) => e.tahun === tahun)?.dokumen ?? [],
    pemenangSeri: semuaPemenang,
    kurasi: daftar(seksi.get("kurasi_progres")).map((k) => ({
      label: teks(k.label) ?? "",
      status: teks(k.status),
      nada: teks(k.nada),
      tanggal: teks(k.terjadi_pada),
      bintang: angka(k.bintang),
      skor: angka(k.skor),
    })).filter((k) => k.label),
  };
}
