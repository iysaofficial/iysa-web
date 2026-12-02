import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

import { PageHeader, Section } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { PenyaringDaftar, KosongSaring, type GrupSaring } from "@/components/penyaring-daftar";
import { atributEvent, opsiTahun, type AtributItem } from "@/lib/atribut-saring";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { allEvents } from "@/lib/data";
import { kelompokkanSeri, gabungSeriDashboard, type Seri } from "@/lib/event-seri";
import {
  ambilSeriDashboard,
  ambilSemuaSeriDashboard,
  ambilEdisiDashboard,
  milikSitus,
  gambarDashboard,
  bannerSeragam,
  type EdisiRingkas,
} from "@/lib/dashboard-event";
import { EdisiDashboardKartu } from "@/components/edisi-dashboard-kartu";
import { ambilDetailEdisi } from "@/lib/edisi-detail";
import { ambilFotoEdisi } from "@/lib/seri-ambil";
import { fotoDokumentasi } from "@/lib/foto-dokumentasi";
import { statusEdisi, simpulPerjalanan, kumpulkanFoto, pilihFotoBergilir, rakPemenang } from "@/lib/seri-olah";
import { SeriPerjalanan } from "@/components/seri-perjalanan";
import { SeriRelGeser } from "@/components/seri-rel-geser";
import { SeriPanggung } from "@/components/seri-panggung";
import { SeriRolFilm } from "@/components/seri-rol-film";
import { SeriPenampil, type FotoPenampil, type InfoEdisiPenampil } from "@/components/seri-penampil";
import { SeriTentang } from "@/components/seri-tentang";
import { SeriRakMedali } from "@/components/seri-rak-medali";

/** Seri warisan + seri yang hanya ada di dasbor (lihat gabungSeriDashboard). */
async function semuaSeri(): Promise<Seri[]> {
  const dash = [...(await ambilSemuaSeriDashboard()).values()].filter(milikSitus);
  return gabungSeriDashboard(kelompokkanSeri(allEvents()), dash);
}
const cariSeri = async (slug: string) => (await semuaSeri()).find((s) => s.slug === slug) ?? null;

export const revalidate = 300;

/** Atribut standar daftar data untuk satu kartu edisi dasbor. */
function atributEdisiRingkas(akronim: string, e: EdisiRingkas, status: string): AtributItem {
  const mode = e.moda === "offline" ? "onsite" : e.moda;
  return {
    "data-item": "",
    "data-cari": indeksCari(
      akronim,
      `${akronim} ${e.tahun}`,
      e.nama,
      e.tahun,
      e.mulai,
      e.selesai,
      mode === "online" && ["daring", "online"],
      mode === "onsite" && ["luring", "di lokasi", "offline", "onsite"],
      mode === "hybrid" && ["hibrida", "hybrid"],
      status === "terbuka" && ["pendaftaran dibuka", "buka", "open", "registration open"],
      status === "akan" && ["akan datang", "upcoming", "segera"],
      status === "selesai" && ["selesai", "finished", "past", "arsip"],
    ),
    "data-f-mode": nilaiSaring(mode),
    "data-f-status": status,
    "data-f-year": nilaiSaring(e.tahun),
  };
}

/**
 * Satu seri beserta seluruh edisinya.
 *
 * Empat puluh lima halaman — satu per seri — yang sebelumnya tidak ada sama
 * sekali. Sebelum ini, orang yang mencari "WICE" hanya menemukan tiga kartu
 * terserak di daftar 66 event, tanpa cara melihat bahwa ketiganya satu seri
 * yang sudah berjalan tiga tahun.
 *
 * Serinya disimpulkan dari judul, bukan dari data: `events.json` tidak punya
 * medan seri maupun nomor edisi. Kalau dasbor nanti menyiarkan strukturnya
 * lewat `/api/public/v1`, halaman ini seharusnya membaca dari sana.
 */

/* Tidak dibangun di muka (2026-12-02): ±47 seri × 2 bahasa, masing-masing
   beberapa panggilan API dasbor, membuat build Vercel melewati batas 60 dtk
   per halaman. Halaman dibuat saat pertama dibuka lalu disimpan (ISR, segar
   5 menit) — isi sama, build tidak rapuh lagi. */
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const seri = await cariSeri(slug);
  if (!seri) return {};

  const t = await getTranslations({ locale, namespace: "events" });
  const judul = seri.nama ? `${seri.akronim} — ${seri.nama}` : seri.akronim;

  return pageMetadata({
    locale,
    path: `events/series/${slug}`,
    title: judul,
    description: seri.nama
      ? `${seri.nama}. ${t("editions", { count: seri.edisi.length })}.`
      : t("editions", { count: seri.edisi.length }),
    og: {
      eyebrow: t("seriesOne"),
      heading: seri.akronim,
      meta: t("editions", { count: seri.edisi.length }),
    },
  });
}

export default async function SeriPage({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const seri = await cariSeri(slug);
  if (!seri) notFound();

  const t = await getTranslations("events");

  const [dash, edisiDash, petaSeri] = await Promise.all([ambilSeriDashboard(seri.akronim), ambilEdisiDashboard(seri.akronim), ambilSemuaSeriDashboard()]);
  /* Foto dokumentasi SERI dari API (`_seri.foto_seri`), cadangan potret statis. */
  const fotoSeri = petaSeri.get(seri.akronim.toUpperCase())?.fotoSeri ?? fotoDokumentasi(seri.akronim);
  const en = locale === "en";
  const jumlahEdisi = edisiDash?.length || seri.edisi.length || Math.max(1, dash?.tahunEdisi.length ?? 0);

  /* Rincian lengkap hanya untuk edisi yang dipin (latar, kategori, peserta,
     ambang medali, pemenang SEMUA tahun) — jawabannya bisa >2 MB. Dari edisi
     lain cukup foto dokumentasinya, lewat `sections=dokumentasi` (~3 KB);
     lihat lib/seri-ambil.ts. */
  const tahunEdisi = (edisiDash ?? []).map((e) => e.tahun);
  const [ringkas, fotoPerTahun] = await Promise.all([
    dash ? ambilDetailEdisi(seri.akronim, dash.tahun, locale) : Promise.resolve(null),
    Promise.all(tahunEdisi.map(async (th) => [th, await ambilFotoEdisi(seri.akronim, th)] as const)).then((x) => new Map(x)),
  ]);

  /* Standar daftar data: cari + Filter atas simpul edisi. Faset diambil dari
     edisi yang benar-benar tampil, grup berisi satu pilihan dibuang. */
  const kini = new Date();
  const hariIni = kini.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const pakaiDash = Boolean(edisiDash && edisiDash.length > 0);
  const atribut: AtributItem[] = edisiDash && pakaiDash
    ? edisiDash.map((e) => atributEdisiRingkas(seri.akronim, e, statusEdisi(e, dash, hariIni)))
    : seri.edisi.map((e) => atributEvent(e, kini));
  const ada = (kunci: string) => new Set(atribut.flatMap((a) => (a[`data-f-${kunci}`] ?? "").split(" ")));
  const adaStatus = ada("status");
  const adaLevel = ada("level");
  const adaMode = ada("mode");
  const grupSaring: GrupSaring[] = [
    { kunci: "status", label: "Status", opsi: [
      { nilai: "terbuka", label: t("statusRegOpen") },
      { nilai: "akan", label: t("statusUpcoming") },
      { nilai: "selesai", label: t("statusDone") },
    ].filter((o) => adaStatus.has(o.nilai)) },
    { kunci: "level", label: t("filterLevel"), opsi: [
      { nilai: "national", label: t("levelNational") },
      { nilai: "international", label: t("levelInternational") },
    ].filter((o) => adaLevel.has(o.nilai)) },
    { kunci: "mode", label: t("filterMode"), opsi: [
      { nilai: "online", label: t("modeOnline") },
      { nilai: "onsite", label: t("modeOnsite") },
      { nilai: "hybrid", label: t("modeHybrid") },
    ].filter((o) => adaMode.has(o.nilai)) },
    { kunci: "year", label: locale === "en" ? "Year" : "Tahun", opsi: opsiTahun(...atribut.map((a) => a["data-f-year"])) },
  ].filter((g) => g.opsi.length > 1);

  /* ── Olahan untuk seksi-seksi (lib/seri-olah.ts) ── */
  const rak = ringkas ? rakPemenang(ringkas.pemenangSeri, en) : [];
  const jumlahPemenang = new Map(rak.map((r) => [r.tahun, r.token.length]));
  const simpul = edisiDash && pakaiDash
    ? simpulPerjalanan(edisiDash, dash, fotoPerTahun, ringkas, seri.akronim, hariIni).map((s) => ({ ...s, jumlahPemenang: jumlahPemenang.get(s.tahun) ?? 0 }))
    : [];
  const semuaFoto = kumpulkanFoto(fotoPerTahun);
  /* Mozaik 4 kolom: bingkai besar 2×2 + 4 kecil (5), atau + 8 kecil (9) —
     selalu baris penuh, tanpa lubang. */
  const rol = pilihFotoBergilir(semuaFoto, semuaFoto.length >= 9 ? 9 : 5);
  const statusPanggung = dash?.status;
  const latarPanggung = simpul.find((s) => s.tahun === dash?.tahun)?.sampul ?? fotoSeri;

  /* Penampil foto: SEMUA foto yang bisa diklik di halaman ini (dokumentasi,
     poster panggung, sampul perjalanan), terbaru dulu, urutan dalam tahun tetap. */
  const fotoPenampil: FotoPenampil[] = (() => {
    const daftar: FotoPenampil[] = semuaFoto.map((f) => ({ gambar: f.gambar, label: f.label, tahun: f.tahun }));
    const ada = new Set(daftar.map((f) => f.gambar));
    const tambah = (g: string | null | undefined, tahun: string | undefined, label: string | null = null) => {
      if (g && tahun && !ada.has(g)) {
        ada.add(g);
        daftar.push({ gambar: g, label, tahun });
      }
    };
    tambah(dash?.banner, dash?.tahun);
    simpul.forEach((x) => tambah(x.sampul, x.tahun));
    return daftar.sort((a, b) => b.tahun.localeCompare(a.tahun));
  })();
  const locTgl = en ? "en-GB" : "id-ID";
  const tglPendek = (v: string, tahun: boolean) =>
    new Date(`${v}T00:00:00Z`).toLocaleDateString(locTgl, { day: "numeric", month: "short", ...(tahun ? { year: "numeric" as const } : {}), timeZone: "UTC" });
  const infoPenampil: InfoEdisiPenampil[] = simpul.map((x) => ({
    tahun: x.tahun,
    ke: x.ke,
    status: x.status,
    rentang: x.mulai
      ? x.selesai && x.selesai !== x.mulai
        ? `${tglPendek(x.mulai, x.mulai.slice(0, 4) !== x.selesai.slice(0, 4))} – ${tglPendek(x.selesai, true)}`
        : tglPendek(x.mulai, true)
      : null,
    tempat: x.tempat,
    moda: x.moda ? ({ online: en ? "Online" : "Daring", offline: en ? "Onsite" : "Luring", hybrid: en ? "Hybrid" : "Hibrida" } as Record<string, string>)[x.moda] ?? null : null,
  }));

  const tahunTertua = simpul.at(-1)?.tahun;
  const sidik = [
    tahunTertua && { label: en ? "Since" : "Sejak", nilai: tahunTertua },
    { label: en ? "Editions" : "Edisi", nilai: String(jumlahEdisi) },
    ringkas?.lingkup && { label: en ? "Scope" : "Lingkup", nilai: ringkas.lingkup === "international" ? (en ? "International" : "Internasional") : en ? "National" : "Nasional" },
    ringkas && ringkas.jenjang.length > 0 && { label: en ? "Levels" : "Jenjang", nilai: ringkas.jenjang.join(" · ") },
  ].filter((x): x is { label: string; nilai: string } => !!x);

  const jumlahSelesai = simpul.filter((s) => s.status === "selesai").length;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd(
              [
                { name: t("title"), path: "/events" },
                { name: seri.akronim, path: `/events/series/${seri.slug}` },
              ],
              locale,
            ),
          ),
        }}
      />

      {/* Tanpa eyebrow "Seri" (permintaan pemilik 2026-12-01): jejak dan
          akronim sudah menyebutnya. */}
      <PageHeader ikon="award"
        jejak={[{ label: t("title"), href: "/events" }]}
        latar={(() => { const g = fotoSeri ?? (dash?.banner && !bannerSeragam(dash.banner) ? dash.banner : null); return g ? gambarDashboard(g, 1280) : undefined; })()}
        logo={dash?.logo ? gambarDashboard(dash.logo, 256) : undefined}
        title={seri.akronim}
        lead={seri.nama ?? undefined}
        count={jumlahEdisi}
        countLabel={t("editions", { count: jumlahEdisi })}
        bawah={
          atribut.length > 1 ? (
            <PenyaringDaftar
              wadah="daftar-edisi-seri"
              placeholder={locale === "en" ? "Year, edition name, or mode" : "Tahun, nama edisi, atau pelaksanaan"}
              grup={grupSaring}
            />
          ) : undefined
        }
      />

      {simpul.length > 0 ? (
        /* ── 1. Perjalanan edisi: rel tahun mendatar, navigasi utama ── */
        <section aria-labelledby="seri-perjalanan-judul">
          <div className="shell pt-12 pb-10 md:pt-14 md:pb-14">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <h2 id="seri-perjalanan-judul" className="font-serif text-title text-[var(--ink)]">
                {en ? `The ${seri.akronim} journey` : `Perjalanan ${seri.akronim}`}
              </h2>
              <p className="seri-ringkas-rel">
                <span className="tnum">{tahunTertua}–{simpul[0].tahun}</span>
                <span aria-hidden>·</span>
                <span>{en ? `${jumlahSelesai} completed` : `${jumlahSelesai} selesai`}</span>
                {simpul.length - jumlahSelesai > 0 && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="text-[var(--teal)]">
                      {en ? `${simpul.length - jumlahSelesai} ahead` : `${simpul.length - jumlahSelesai} berjalan`}
                    </span>
                  </>
                )}
              </p>
            </div>
            <div id="daftar-edisi-seri">
              <KosongSaring />
              <SeriRelGeser label={{ sebelum: en ? "Older editions" : "Edisi lebih lama", sesudah: en ? "Newer editions" : "Edisi lebih baru" }}>
                <SeriPerjalanan simpul={simpul} atribut={atribut} akronim={seri.akronim} slug={seri.slug} locale={locale} />
              </SeriRelGeser>
            </div>
          </div>
        </section>
      ) : (
        <Section padat>
          {/* Data warisan hanya dipakai bila dasbor tidak menjawab. */}
          <div id="daftar-edisi-seri">
            <KosongSaring />
            {seri.edisi.length === 0 && dash && (
              <div className="flex max-w-md">
                <EdisiDashboardKartu edisi={dash} />
              </div>
            )}
            {seri.edisi.length > 0 && (
              <ul className="grid grid-cols-2 muncul-anak gap-4 lg:gap-5 lg:grid-cols-3">
                {seri.edisi.map((e, i) => (
                  <li key={e.slug} className="flex" {...atribut[i]}>
                    <EventCard event={e} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Section>
      )}

      {/* ── 2. Panggung: tiket edisi yang sedang disiarkan ── */}
      {dash && pakaiDash && statusPanggung && statusPanggung !== "selesai" && (
        <SeriPanggung
          edisi={dash}
          detail={ringkas}
          status={statusPanggung}
          akronim={seri.akronim}
          slug={seri.slug}
          locale={locale}
          latar={latarPanggung}
        />
      )}

      {/* ── 3. Tentang: editorial + awan kategori ── */}
      {ringkas && (ringkas.latar || ringkas.visi || ringkas.kategori.length > 0) && (
        <SeriTentang detail={ringkas} akronim={seri.akronim} locale={locale} sidik={sidik} />
      )}

      {/* ── 4. Kilas balik: rol film foto dokumentasi lintas tahun ── */}
      {rol.length >= 5 && (
        <SeriRolFilm
          foto={rol}
          total={semuaFoto.length}
          jumlahTahun={new Set(semuaFoto.map((f) => f.tahun)).size}
          akronim={seri.akronim}
          slug={seri.slug}
          locale={locale}
        />
      )}

      {fotoPenampil.length > 0 && (
        <SeriPenampil foto={fotoPenampil} edisi={infoPenampil} akronim={seri.akronim} slug={seri.slug} locale={locale} />
      )}

      {/* ── 5. Rak medali: pemenang tiap tahun ── */}
      {rak.length > 0 && (
        <SeriRakMedali rak={rak} ambang={ringkas?.penghargaan ?? []} slug={seri.slug} locale={locale} />
      )}
    </>
  );
}
