/**
 * Olahan data kurasi Puspresnas untuk halaman /curation (2026-12-01).
 *
 * `lib/kurasi.ts` membaca data mentah dasbor; berkas ini MERINGKASNYA sebelum
 * ditampilkan — mengelompokkan, menghitung, mengurutkan. Halaman kurasi lama
 * menumpahkan data apa adanya (tujuh chip tahun per kartu, lima langkah yang
 * sama berulang tujuh kali per seri); pemilik meminta datanya diolah dulu:
 * berapa ajang di tiap tahap, sebaran bintang, tren skor, lama proses.
 *
 * Semua fungsi di sini murni (tanpa fetch), jadi aman dipanggil berkali-kali
 * di server.
 */
import type { NamaIkon } from "@/content/ikon-lucide";
import type { EdisiKurasi, LangkahKurasi, SeriKurasi, ButirKurasi, BerkasKurasi } from "@/lib/kurasi";

/** Lima langkah resmi pengajuan kurasi, urut. Label pendek = ringkasan kita;
    label resmi Puspresnas tetap dari dasbor (`LangkahKurasi.label`). */
export const LANGKAH = [
  { kunci: "pengusulan_ajang", ikon: "send", id: "Usul ajang", en: "Event proposal" },
  { kunci: "pengusulan_cabang", ikon: "layers", id: "Usul cabang", en: "Branch proposal" },
  { kunci: "verval_cabang", ikon: "shield-check", id: "Verval cabang", en: "Verification" },
  { kunci: "penugasan_kurasi", ikon: "user-check", id: "Penugasan kurator", en: "Curator assigned" },
  { kunci: "status_kurasi", ikon: "award", id: "Hasil kurasi", en: "Curation result" },
] as const satisfies ReadonlyArray<{ kunci: string; ikon: NamaIkon; id: string; en: string }>;

/**
 * Tahap satu edisi di lintasan kurasi:
 *   - "preparing"  : belum ada langkah tercatat;
 *   - "1".."5"     : langkah yang SEDANG dijalani (langkah tercatat terakhir
 *                    kalau belum selesai, atau langkah sesudahnya kalau sudah);
 *   - "curated"    : kelima langkah selesai.
 */
/** Nilai status di URL (?status=) — bahasa Inggris, sesuai standar path. */
const STATUS_URL: Record<string, string> = { selesai: "done", berjalan: "in-progress", gagal: "failed", belum: "not-started", persiapan: "preparing" };
export const statusUrl = (n: string) => STATUS_URL[n] ?? n;

export type Tahap = "preparing" | "1" | "2" | "3" | "4" | "5" | "curated";
export const URUTAN_TAHAP: Tahap[] = ["preparing", "1", "2", "3", "4", "5", "curated"];

export const LABEL_TAHAP: Record<Tahap, { id: string; en: string }> = {
  preparing: { id: "Persiapan", en: "Preparing" },
  "1": { id: LANGKAH[0].id, en: LANGKAH[0].en },
  "2": { id: LANGKAH[1].id, en: LANGKAH[1].en },
  "3": { id: LANGKAH[2].id, en: LANGKAH[2].en },
  "4": { id: LANGKAH[3].id, en: LANGKAH[3].en },
  "5": { id: LANGKAH[4].id, en: LANGKAH[4].en },
  curated: { id: "Terkurasi", en: "Curated" },
};

export const tercatat = (k: LangkahKurasi) => k.tercatat !== false;

export function tahapEdisi(e: EdisiKurasi): Tahap {
  if (e.persiapan) return "preparing";
  const tc = e.isi.filter(tercatat);
  const akhir = tc[tc.length - 1];
  if (!akhir) return "preparing";
  const n = e.isi.indexOf(akhir) + 1;
  if (akhir.nada === "selesai") return n >= e.isi.length ? "curated" : (String(n + 1) as Tahap);
  return String(Math.min(n, 5)) as Tahap;
}

/** Bintang & skor Puspresnas satu edisi (dari langkah mana pun yang memuatnya). */
export function hasilEdisi(e: EdisiKurasi): { bintang: number | null; skor: number | null } {
  const b = e.isi.find((k) => k.bintang != null && k.bintang > 0)?.bintang ?? null;
  const s = e.isi.find((k) => k.skor != null && k.skor > 0)?.skor ?? null;
  return { bintang: b, skor: s };
}

const HARI = 86_400_000;
const hari = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / HARI);

/**
 * Jarak hari antar langkah (null bila salah satu tanggal kosong) dan lama
 * proses total dari tanggal pertama ke tanggal terakhir yang tercatat.
 */
export function waktuEdisi(e: EdisiKurasi) {
  const tgl = e.isi.map((k) => (tercatat(k) ? k.terjadi_pada : null));
  const jeda = tgl.map((t, i) => {
    if (i === 0 || !t) return null;
    const sebelum = tgl[i - 1];
    return sebelum ? Math.max(0, hari(sebelum, t)) : null;
  });
  const ada = tgl.filter((t): t is string => !!t);
  const total = ada.length >= 2 ? Math.max(0, hari(ada[0], ada[ada.length - 1])) : null;
  return { tgl, jeda, total };
}

const urutTahun = (a: EdisiKurasi, b: EdisiKurasi) => a.tahun.localeCompare(b.tahun);

/** Ringkasan satu seri untuk kartu & halaman seri. */
export function profilSeri(s: SeriKurasi) {
  const naik = [...s.edisi].sort(urutTahun);
  const terbaru = naik[naik.length - 1] ?? null;
  const tahapKini: Tahap = terbaru ? tahapEdisi(terbaru) : "preparing";
  const jejak = naik.map((e) => ({ tahun: e.tahun, tahap: tahapEdisi(e), ...hasilEdisi(e) }));
  const bernilai = jejak.filter((j) => j.bintang || j.skor);
  const terbaik = [...bernilai].sort((a, b) => (b.bintang ?? 0) - (a.bintang ?? 0) || (b.skor ?? 0) - (a.skor ?? 0) || b.tahun.localeCompare(a.tahun))[0] ?? null;
  const skorTerakhir = [...bernilai].reverse().find((j) => j.skor) ?? null;
  const terkurasi = jejak.filter((j) => j.tahap === "curated");

  /* Tahun berturut-turut terkurasi, dihitung mundur dari edisi terkurasi terbaru. */
  let beruntun = 0;
  let akhirRuntun: number | null = null;
  const tahunKurasi = new Set(terkurasi.map((j) => Number(j.tahun)));
  if (terkurasi.length) {
    akhirRuntun = Number(terkurasi[terkurasi.length - 1].tahun);
    for (let y = akhirRuntun; tahunKurasi.has(y); y--) beruntun++;
  }

  const lama = naik.map((e) => (tahapEdisi(e) === "curated" ? waktuEdisi(e).total : null)).filter((n): n is number => n != null && n > 0);
  const rataLama = lama.length ? Math.round(lama.reduce((a, b) => a + b, 0) / lama.length) : null;

  return { naik, terbaru, tahapKini, jejak, terbaik, skorTerakhir, terkurasi: terkurasi.length, beruntun, akhirRuntun, rataLama };
}
export type ProfilSeri = ReturnType<typeof profilSeri>;

/**
 * Papan siklus: posisi tiap seri di edisi tahun TERBARU yang ada di data
 * (siklus berjalan). Seri yang belum punya edisi tahun itu dihitung terpisah.
 */
export function papanSiklus(seri: SeriKurasi[]) {
  const tahun = seri.flatMap((s) => s.edisi.map((e) => e.tahun)).filter(Boolean).sort().at(-1) ?? "";
  const stasiun = new Map<Tahap, SeriKurasi[]>(URUTAN_TAHAP.map((t) => [t, []]));
  let luar = 0;
  for (const s of seri) {
    const e = s.edisi.find((x) => x.tahun === tahun);
    if (!e) { luar++; continue; }
    stasiun.get(tahapEdisi(e))!.push(s);
  }
  const ikut = seri.length - luar;
  return { tahun, stasiun: URUTAN_TAHAP.map((t) => ({ tahap: t, seri: stasiun.get(t)! })), ikut, luar };
}

/** Rapor semua seri: podium, sebaran bintang, edisi terkurasi per tahun. */
export function raporKurasi(seri: SeriKurasi[]) {
  const semua = seri.flatMap((s) => s.edisi.map((e) => ({ s, e, ...hasilEdisi(e), tahap: tahapEdisi(e) })));
  const berbintang = semua.filter((x) => x.bintang);
  const sebaran = [5, 4, 3, 2, 1]
    .map((b) => ({ bintang: b, jumlah: berbintang.filter((x) => x.bintang === b).length }))
    .filter((x) => x.jumlah > 0);
  const skor = semua.map((x) => x.skor).filter((n): n is number => !!n);
  const rataSkor = skor.length ? skor.reduce((a, b) => a + b, 0) / skor.length : null;

  /* Podium: edisi terbaik tiap seri, skor tertinggi dulu. */
  const terbaikPerSeri = new Map<string, (typeof semua)[number]>();
  for (const x of semua) {
    if (!x.skor) continue;
    const ada = terbaikPerSeri.get(x.s.slug);
    if (!ada || (x.skor ?? 0) > (ada.skor ?? 0)) terbaikPerSeri.set(x.s.slug, x);
  }
  const podium = [...terbaikPerSeri.values()].sort((a, b) => (b.skor ?? 0) - (a.skor ?? 0)).slice(0, 3);

  const terkurasi = semua.filter((x) => x.tahap === "curated");
  const tahunAda = [...new Set(terkurasi.map((x) => x.e.tahun))].sort();
  const perTahun = tahunAda.map((t) => ({ tahun: t, jumlah: terkurasi.filter((x) => x.e.tahun === t).length }));

  return {
    sebaran,
    jumlahBerbintang: berbintang.length,
    rataSkor,
    podium,
    perTahun,
    jumlahTerkurasi: terkurasi.length,
    seriTerkurasi: new Set(terkurasi.map((x) => x.s.slug)).size,
    tahunAwal: tahunAda[0] ?? "",
  };
}

/**
 * Berkas kurasi per butir penilaian. Aturan sembunyi sama dengan
 * `berkasTampil`: dokumen per kategori disembunyikan bila slotnya punya
 * berkas gabungan (tanpa kategori / "Semua").
 */
export function butirTampil(butir: ButirKurasi[]) {
  const gabungan = (f: BerkasKurasi) => !f.kategori || f.kategori === "Semua";
  return butir
    .map((b) => {
      const perSlot = new Map<string, BerkasKurasi[]>();
      for (const f of b.berkas ?? []) {
        if (!f.url) continue;
        perSlot.set(f.slot, [...(perSlot.get(f.slot) ?? []), f]);
      }
      const berkas = [...perSlot.values()].flatMap((g) => {
        const utama = g.filter(gabungan);
        return utama.length > 0 ? utama : g;
      });
      return { nomor: b.nomor, butir: b.butir, berkas };
    })
    .filter((b) => b.berkas.length > 0)
    .sort((a, b) => a.nomor - b.nomor);
}

/** Monogram untuk seri tanpa logo: "IWC & I3C" → "IWC". */
export const monogram = (akronim: string) => akronim.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase();

export function formatSkor(n: number, locale: string) {
  return new Intl.NumberFormat(locale === "en" ? "en-GB" : "id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(n);
}

/** Tanggal pendek tanpa tahun ("16 Apr"). */
export function tanggalPendek(iso: string, locale: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
}
