import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section } from "@/components/ui";
import { PenyaringDaftar, KosongSaring } from "@/components/penyaring-daftar";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";
import { pageMetadata } from "@/lib/seo";
import { semuaAhli, gelarDari, namaPolos, daftarGelar, rumpunDari, RUMPUN, type Ahli, type Gelar, type Rumpun } from "@/lib/tim-ahli";
import { KartuAhli, type DataKartuAhli } from "@/components/kartu-ahli";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "team" });
  return pageMetadata({ locale, path: "/team/experts", title: t("expertTitle"), description: t("expertLead"),
    og: { eyebrow: "IYSA", heading: t("expertTitle") } });
}

const LABEL_GELAR: Record<Gelar, { id: string; en: string; warna: string }> = {
  profesor: { id: "Profesor", en: "Professor", warna: "#ef5138" },
  doktor: { id: "Doktor", en: "Doctorate", warna: "#2f5490" },
  magister: { id: "Magister", en: "Master's", warna: "#2e9c97" },
  sarjana: { id: "Sarjana", en: "Bachelor's", warna: "#1f5fae" },
  lainnya: { id: "Lainnya", en: "Other", warna: "#6b7687" },
};

function dataKartu(a: Ahli, en: boolean): DataKartuAhli {
  const gelar = gelarDari(a.nama);
  return {
    a,
    polos: namaPolos(a.nama) || a.nama,
    gelarTeks: daftarGelar(a.nama),
    gelar,
    labelGelar: LABEL_GELAR[gelar][en ? "en" : "id"],
    warnaGelar: LABEL_GELAR[gelar].warna,
    rumpun: rumpunDari(a.keahlian).map((r) => ({ rumpun: r.rumpun, label: RUMPUN[r.rumpun][en ? "en" : "id"], ikon: RUMPUN[r.rumpun].ikon, warna: RUMPUN[r.rumpun].warna, isi: r.label })),
  };
}

export default async function ExpertTeamPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("team");
  const en = locale === "en";

  /* Staf ahli disembunyikan (2026-12-02, pemilik): hanya tim ahli yang tampil. */
  const ahli = semuaAhli().filter((a) => a.jenis === "tim_ahli");
  const timAhli = ahli;
  const stafAhli: Ahli[] = [];
  const hitungGelar = (g: Gelar) => ahli.filter((a) => gelarDari(a.nama) === g).length;
  const perRumpun = (Object.keys(RUMPUN) as Rumpun[])
    .map((r) => ({ r, n: ahli.filter((a) => rumpunDari(a.keahlian).some((x) => x.rumpun === r)).length }))
    .filter((x) => x.n > 0)
    .sort((x, y) => y.n - x.n);
  const institusi = new Set(ahli.map((a) => a.institusi).filter(Boolean)).size;

  const statistik: [string | number, string, string][] = [
    [ahli.length, en ? "experts" : "tim ahli", "var(--logo-teal)"],
    [hitungGelar("profesor") + hitungGelar("doktor"), en ? "professors & doctorates" : "profesor & doktor", "var(--logo-coral)"],
    [perRumpun.length, en ? "fields of science" : "rumpun ilmu", "var(--logo-navy)"],
  ];

  return (
    <>
      <PageHeader
        ikon="graduation-cap"
        jejak={[{ label: t("title"), href: "/team" }]}
        eyebrow={t("expertEyebrow")}
        title={t("expertTitle")}
        lead={t("expertLead")}
        count={ahli.length}
        countLabel={en ? "experts" : "orang ahli"}
        bawah={
          <PenyaringDaftar
            wadah="daftar-ahli"
            placeholder={en ? "Name, institution, or field" : "Nama, institusi, atau bidang"}
            grup={[
              { kunci: "degree", label: en ? "Degree" : "Gelar", opsi: (Object.keys(LABEL_GELAR) as Gelar[]).filter((g) => hitungGelar(g) > 0).map((g) => ({ nilai: g, label: LABEL_GELAR[g][en ? "en" : "id"] })) },
              ...(perRumpun.length ? [{ kunci: "field", label: en ? "Field" : "Rumpun ilmu", opsi: perRumpun.map((x) => ({ nilai: x.r, label: RUMPUN[x.r][en ? "en" : "id"] })) }] : []),
            ]}
          />
        }
      />

      {/* Angka dari data dasbor */}
      <div className="shell pt-12">
        <div className="muncul-anak grid grid-cols-2 gap-3 md:grid-cols-3">
          {statistik.map(([v, l, w]) => (
            <div key={l} className="kartu kartu-teduh p-5">
              <span aria-hidden className="mb-3 block h-1.5 w-10 rounded-full" style={{ background: w }} />
              <span className="tnum block font-serif text-[38px] leading-none font-bold text-[var(--navy)]">{v}</span>
              <span className="mt-1.5 block text-[13px] text-[var(--ink-faint)]">{l}</span>
            </div>
          ))}
        </div>
        {/* Sebaran gelar: satu pita proporsional */}
        <div className="mt-4 flex h-3 overflow-hidden rounded-full" aria-label={en ? "Degree distribution" : "Sebaran gelar"}>
          {(Object.keys(LABEL_GELAR) as Gelar[]).map((g) => {
            const n = hitungGelar(g);
            return n ? <span key={g} title={`${LABEL_GELAR[g][en ? "en" : "id"]}: ${n}`} style={{ width: `${(n / ahli.length) * 100}%`, background: LABEL_GELAR[g].warna }} /> : null;
          })}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[var(--ink-muted)]">
          {(Object.keys(LABEL_GELAR) as Gelar[]).filter((g) => hitungGelar(g) > 0).map((g) => (
            <li key={g} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: LABEL_GELAR[g].warna }} />{LABEL_GELAR[g][en ? "en" : "id"]} {hitungGelar(g)}</li>
          ))}
          {institusi > 0 && <li className="text-[var(--ink-faint)]">· {institusi} {en ? "institutions" : "institusi asal"}</li>}
        </ul>

      </div>

      <div id="daftar-ahli">
        <div className="shell pt-6 empty:hidden"><KosongSaring /></div>
        {[
          [timAhli, en ? "Expert team" : "Tim ahli", en ? "Professors, lecturers and researchers who shape judging standards and curricula." : "Profesor, dosen, dan peneliti yang menetapkan standar penjurian dan materi."],
          [stafAhli, en ? "Expert staff" : "Staf ahli", en ? "Teachers and practitioners who mentor and judge at IYSA events." : "Guru dan praktisi yang membina dan menjuri di ajang IYSA."],
        ].map(([daftar, judul, lead], i) => (
          (daftar as Ahli[]).length > 0 && (
            <div key={String(judul)} data-item-grup>
              <Section title={String(judul)} lead={String(lead)} sunk={i === 1}>
                <ul className="muncul-anak grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(daftar as Ahli[]).map((a) => {
                    const d = dataKartu(a, en);
                    return (
                      <li
                        key={a.nama}
                        className="flex"
                        data-item=""
                        data-cari={indeksCari(a.nama, d.polos, a.institusi, a.provinsi, a.negara, a.pendidikan, a.keahlian, d.labelGelar, d.rumpun.map((r) => [r.label, RUMPUN[r.rumpun].id, RUMPUN[r.rumpun].en]),
                          a.jenis === "tim_ahli" ? ["tim ahli", "expert team"] : ["staf ahli", "expert staff"], a.menjuri.map((m) => [m.akronim, `${m.akronim} ${m.tahun}`]))}
                        data-f-type={a.jenis}
                        data-f-degree={d.gelar}
                        data-f-field={nilaiSaring(...d.rumpun.map((r) => r.rumpun))}
                      >
                        <KartuAhli d={d} en={en} />
                      </li>
                    );
                  })}
                </ul>
              </Section>
            </div>
          )
        ))}
      </div>

    </>
  );
}
