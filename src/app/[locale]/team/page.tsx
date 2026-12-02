import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

import { PageHeader, Section, MoreLink, Pill } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { orgStructure, flattenPeople, type Person } from "@/lib/data";
import { photoUrl } from "@/lib/assets";
import { FotoKipas } from "@/components/foto-kipas";
import { ProfilOrang } from "@/components/profil-orang";
import { profilDasbor } from "@/lib/tim-dasbor";
import { PenyaringDaftar, KosongSaring } from "@/components/penyaring-daftar";
import { indeksCari } from "@/lib/indeks-cari";
import type { AtributItem } from "@/lib/atribut-saring";
import { experts } from "@/content/profile";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "team" });
  return pageMetadata({
    locale,
    path: "/team",
    title: t("title"),
    description: t("lead"),
    og: {
      eyebrow: "IYSA",
      heading: t("title"),
      meta: t("people", { count: flattenPeople().length }),
    },
  });
}

/* ── Membaca bagan organisasi ───────────────────────────────────────────
 *
 * Versi sebelumnya menampilkan orang berdasarkan KEDALAMAN pohon: satu seksi
 * untuk tiap tingkat. Hasilnya tiga pita berturut-turut yang masing-masing
 * berisi SATU orang di kisi empat kolom — tiga perempat lebarnya kosong — lalu
 * satu kisi terakhir berisi empat belas staf dari tiga divisi berbeda,
 * tercampur tanpa penanda apa pun.
 *
 * Kedalaman pohon bukan informasi yang dicari pengunjung. Yang dicari: siapa
 * yang memimpin, dan siapa mengerjakan apa. Jadi bagannya dibaca ulang jadi
 * dua bentuk itu.
 */

/** Tiga tingkat teratas: pendiri, manajer umum, supervisor. */
function pimpinan(nodes: Person[]): Person[] {
  const out: Person[] = [];
  let kini = nodes;
  for (let i = 0; i < 3 && kini.length; i++) {
    out.push(...kini);
    kini = kini.flatMap((n) => n.children);
  }
  return out;
}

type Divisi = { kunci: string; koordinator: Person; anggota: Person[] };

/**
 * Divisi = simpul di bawah supervisor. Setiap simpul mengepalai divisinya
 * (koordinator/penanggung jawab divisi) dan ditempatkan di kartu utama kiri
 * dengan ukuran dan struktur yang seragam, termasuk divisi satu orang (IT).
 */
function divisiDari(nodes: Person[]): Divisi[] {
  let kini = nodes;
  for (let i = 0; i < 3 && kini.length; i++) kini = kini.flatMap((n) => n.children);

  return kini
    .map((n) => ({
      kunci: namaDivisi(n.position),
      koordinator: n,
      anggota: n.children,
    }))
    .sort((a, b) => b.anggota.length - a.anggota.length);
}

/**
 * Nama divisi diambil dari jabatan koordinatornya, bukan ditulis tangan:
 * "Administration Team Coordinator" → "Administration", "IT Staff" → "IT".
 * Dengan begitu bagan yang berubah tidak meninggalkan label basi di kode.
 */
function namaDivisi(jabatan: string) {
  return jabatan
    .replace(/\s*Team\s*Coordinator\s*$/i, "")
    .replace(/\s*Coordinator\s*$/i, "")
    .replace(/\s*Staff\s*$/i, "")
    .trim();
}

const NAMA_DIVISI_TERJEMAHAN: Record<string, { id: string; en: string }> = {
  Administration: { id: "Administrasi", en: "Administration" },
  "Promotion & Publication": { id: "Promosi & Publikasi", en: "Promotion & Publication" },
  "Promotion and Publication": { id: "Promosi & Publikasi", en: "Promotion & Publication" },
  "Research & Development": { id: "Riset & Pengembangan", en: "Research & Development" },
  "Research and Development": { id: "Riset & Pengembangan", en: "Research & Development" },
  IT: { id: "IT", en: "IT" },
};

function terjemahDivisi(kunci: string, locale: Locale): string {
  return NAMA_DIVISI_TERJEMAHAN[kunci]?.[locale] ?? kunci;
}

const JABATAN_TERJEMAHAN: Record<string, { id: string; en: string }> = {
  "Owner & Founder": { id: "Pendiri & Pemilik", en: "Owner & Founder" },
  "Founder & Owner": { id: "Pendiri & Pemilik", en: "Founder & Owner" },
  "General Manager": { id: "Manajer Umum", en: "General Manager" },
  Supervisor: { id: "Supervisor", en: "Supervisor" },
  "Administration Team Coordinator": {
    id: "Koordinator Tim Administrasi",
    en: "Administration Team Coordinator",
  },
  "Administration Staff": { id: "Staf Administrasi", en: "Administration Staff" },
  "Promotion & Publication Team Coordinator": {
    id: "Koordinator Tim Promosi & Publikasi",
    en: "Promotion & Publication Team Coordinator",
  },
  "Promotion and Publication Team Coordinator": {
    id: "Koordinator Tim Promosi & Publikasi",
    en: "Promotion & Publication Team Coordinator",
  },
  "Promotion & Publication Staff": {
    id: "Staf Promosi & Publikasi",
    en: "Promotion & Publication Staff",
  },
  "Promotion and Publication Staff": {
    id: "Staf Promosi & Publikasi",
    en: "Promotion & Publication Staff",
  },
  "Research & Development Team Coordinator": {
    id: "Koordinator Tim Riset & Pengembangan",
    en: "Research & Development Team Coordinator",
  },
  "Research and Development Team Coordinator": {
    id: "Koordinator Tim Riset & Pengembangan",
    en: "Research & Development Team Coordinator",
  },
  "Research & Development Staff": {
    id: "Staf Riset & Pengembangan",
    en: "Research & Development Staff",
  },
  "Research and Development Staff": {
    id: "Staf Riset & Pengembangan",
    en: "Research & Development Staff",
  },
  "IT Staff": { id: "Staf IT", en: "IT Staff" },
};

function terjemahJabatan(jabatan: string, locale: Locale): string {
  return JABATAN_TERJEMAHAN[jabatan.trim()]?.[locale] ?? jabatan;
}

/* ── Standar daftar data ────────────────────────────────────────────────
 *
 * Tiap orang membawa `data-cari` (nama, jabatan & divisi dalam dua bahasa,
 * kata peran) serta dua faset: `divisi` (pimpinan atau slug divisi) dan
 * `peran` (pimpinan | koordinator | staf). Seksi divisi diberi
 * `data-item-grup` supaya ikut hilang saat seluruh orangnya tersaring.
 */
type Peran = "pimpinan" | "koordinator" | "staf";

const KATA_PERAN: Record<Peran, string[]> = {
  pimpinan: ["pimpinan", "leadership", "executive"],
  koordinator: ["koordinator", "coordinator", "ketua divisi", "division head"],
  staf: ["staf", "staff", "anggota", "member"],
};

const slugDivisi = (kunci: string) => kunci.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function atributOrang(person: Person, peran: Peran, divisi: string | null): AtributItem {
  return {
    "data-item": "",
    "data-cari": indeksCari(
      person.name,
      person.position,
      terjemahJabatan(person.position, "id"),
      terjemahJabatan(person.position, "en"),
      divisi && [divisi, terjemahDivisi(divisi, "id"), terjemahDivisi(divisi, "en")],
      KATA_PERAN[peran],
    ),
    "data-f-division": divisi ? slugDivisi(divisi) : "pimpinan",
    "data-f-role": peran,
  };
}

/* ── Kartu orang (Tata Letak Hybrid) ────────────────────────────────────
 *
 * Menggabungkan keunggulan editorial grid situs baru dengan hierarki visual
 * jelas antara Pimpinan/Koordinator dan Staf:
 * - Pimpinan, Koordinator Divisi, dan IT tampil dalam kartu TEGAK (potret 4:5)
 *   di sebelah kiri dengan lencana peran.
 * - Staf divisi tampil dalam kartu MENDATAR (foto di kiri, nama & jabatan di
 *   kanan) dalam kisi 2 kolom di sebelah kanan, sehingga hierarki langsung
 *   terbaca dan ruang kanan terisi seimbang.
 * - Seluruh bingkai foto diberi gradasi studio halus berbasis `--navy` agar
 *   aset foto PNG transparan tampil hidup baik di tema terang maupun gelap.
 */


function KartuOrang({
  person,
  ukuran = "biasa",
  orientasi = "tegak",
  label,
  nadaLabel = "teal",
  locale,
  atribut,
}: {
  /** Atribut standar daftar data, disebar ke elemen akar kartu. */
  atribut?: AtributItem;
  person: Person;
  ukuran?: "besar" | "sedang" | "biasa";
  orientasi?: "tegak" | "mendatar";
  label?: string;
  nadaLabel?: "teal" | "navy";
  idKartu: string;
  locale: Locale;
}) {
  /* Disaring lewat photoUrl dulu: berkas yang tidak ada di repo lama
     mengembalikan null, dan bingkai kosong lebih buruk daripada bingkai yang
     tidak pernah dipasang. */
  const profil = profilDasbor(person.name);
  const semuaFoto = person.photos
    .map((p) => photoUrl(p))
    .filter((u): u is string => Boolean(u));

  if (orientasi === "mendatar") {
    /* Staf: avatar TETES bercincin orbit + nama; seluruh baris terangkat. */
    return (
      <div className="h-full" {...atribut}>
      <ProfilOrang nama={person.name} jabatan={terjemahJabatan(person.position, locale)} divisi={profil?.divisi ?? null} foto={semuaFoto} profil={profil}>
      <div className="kartu-orang-baris group">
        <div className="kartu-orang-avatar">
          <span aria-hidden className="kartu-orang-cincin" />
          <div className="relative h-full w-full overflow-hidden rounded-[50%_50%_50%_18%]">
            <FotoKipas nama={person.name} urls={semuaFoto} sizes="96px" kecil />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          {label && (
            <span className="mb-1 inline-block">
              <Pill tone={nadaLabel}>{label}</Pill>
            </span>
          )}
          <p className="font-serif text-[16px] leading-snug font-bold text-[var(--ink)] transition-colors duration-[var(--gerak-cepat)] group-hover:text-[var(--teal)] sm:text-[17px]">
            {person.name}
          </p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--ink-muted)] sm:text-[13px]">
            {terjemahJabatan(person.position, locale)}
          </p>
        </div>
        <span aria-hidden className="kartu-orang-panah">↗</span>
      </div>
      </ProfilOrang>
      </div>
    );
  }

  const namaKelas =
    ukuran === "besar"
      ? "text-[20px] sm:text-[24px]"
      : ukuran === "sedang"
        ? "text-[17px] sm:text-[19px]"
        : "text-[15.5px] sm:text-[16.5px]";

  /* Potret: foto penuh di latar studio, cincin orbit di belakang orang,
     nama di pita kaca. Disentuh: cincin berputar, foto membesar & miring. */
  return (
    <div className="h-full" {...atribut}>
    <ProfilOrang nama={person.name} jabatan={terjemahJabatan(person.position, locale)} divisi={profil?.divisi ?? null} foto={semuaFoto} profil={profil}>
    <div className={`kartu-orang group ${ukuran === "besar" ? "kartu-orang-besar" : ""}`}>
      <div className="kartu-orang-foto relative aspect-[4/5]">
        <span aria-hidden className="kartu-orang-cincin" />
        <span aria-hidden className="kartu-orang-cincin kartu-orang-cincin-2" />
        <div className="kartu-orang-gambar absolute inset-0">
          <FotoKipas
            nama={person.name}
            urls={semuaFoto}
            sizes={
              ukuran === "besar"
                ? "(max-width: 768px) 90vw, 380px"
                : ukuran === "sedang"
                  ? "(max-width: 768px) 60vw, 280px"
                  : "(max-width: 640px) 45vw, 200px"
            }
          />
        </div>
      </div>
      <div className="kartu-orang-info">
        {label && (
          <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold tracking-[0.08em] text-white uppercase backdrop-blur-sm">
            <span aria-hidden className="titik-elektron hidup h-1.5 w-1.5 text-[#7fe3d6]" />
            {label}
          </span>
        )}
        <p className={`font-serif leading-snug font-bold text-white ${namaKelas}`}>{person.name}</p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-white/80 sm:text-[13px]">
          {terjemahJabatan(person.position, locale)}
        </p>
      </div>
    </div>
    </ProfilOrang>
    </div>
  );
}

export default async function TeamPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("team");
  const bagan = orgStructure();
  const [pendiri, ...atasan] = pimpinan(bagan);
  const divisi = divisiDari(bagan);
  const total = flattenPeople().length;
  const en = locale === "en";

  return (
    <>
      <PageHeader ikon="users"
        eyebrow={t("title")}
        title={t("title")}
        lead={t("lead")}
        count={total}
        countLabel={t("people", { count: total })}
        bawah={
          <PenyaringDaftar
            wadah="daftar-tim"
            placeholder={en ? "Name, position, or division" : "Nama, jabatan, atau divisi"}
            grup={[
              { kunci: "division", label: en ? "Division" : "Divisi", opsi: [
                { nilai: "pimpinan", label: t("leadershipEyebrow") },
                ...divisi.map((d) => ({ nilai: slugDivisi(d.kunci), label: terjemahDivisi(d.kunci, locale) })),
              ] },
              { kunci: "role", label: en ? "Role" : "Peran", opsi: [
                { nilai: "pimpinan", label: t("leadershipEyebrow") },
                { nilai: "koordinator", label: t("coordinator") },
                { nilai: "staf", label: en ? "Staff" : "Staf" },
              ] },
            ]}
          />
        }
      />

      <div id="daftar-tim">
      <div className="shell pt-8 empty:hidden [&:has([data-kosong-saring]:not([hidden]))]:pb-4">
        <KosongSaring />
      </div>

      {/* ── Pimpinan ─────────────────────────────────────────────────── */}
      <div data-item-grup>
      <Section eyebrow={t("leadershipEyebrow")} title={t("leadershipTitle")}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-8">
          {pendiri && (
            <KartuOrang
              person={pendiri}
              ukuran="besar"
              idKartu="pimpinan-pendiri"
              locale={locale}
              atribut={atributOrang(pendiri, "pimpinan", null)}
            />
          )}
          {atasan.map((p, idx) => (
            <KartuOrang
              key={`${p.name}-${p.position}`}
              person={p}
              ukuran="sedang"
              idKartu={`pimpinan-${idx}`}
              locale={locale}
              atribut={atributOrang(p, "pimpinan", null)}
            />
          ))}
        </div>
      </Section>
      </div>

      {/* ── Divisi (Hybrid: Koordinator/IT Vertikal di Kiri, Staf Horizontal 2 Kolom di Kanan) ── */}
      {divisi.map((d, i) => {
        const jumlahOrang = 1 + d.anggota.length;
        const idDivisi = slugDivisi(d.kunci);
        return (
          <div key={d.kunci} data-item-grup>
          <Section sunk={i % 2 === 0}>
            <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{t("divisionsEyebrow")}</p>
                <h2 className="mt-2 font-serif text-title text-[var(--ink)]">
                  {terjemahDivisi(d.kunci, locale)}
                </h2>
              </div>
              <p className="tnum font-serif text-[30px] leading-none font-bold tracking-[-0.02em] text-[var(--navy)] md:text-[38px]">
                {jumlahOrang}
                <span className="ml-2.5 font-sans text-[13px] font-normal text-[var(--ink-faint)]">
                  {jumlahOrang === 1 ? t("memberOne") : t("membersWord")}
                </span>
              </p>
            </div>

            <div className="grid items-start gap-6 md:grid-cols-12 md:gap-8">
              <div
                className="w-full max-w-[260px] md:col-span-4 md:max-w-none lg:col-span-3"
                {...atributOrang(
                  d.koordinator,
                  /coordinator/i.test(d.koordinator.position) || d.anggota.length > 0 ? "koordinator" : "staf",
                  d.kunci,
                )}
              >
                <KartuOrang
                  person={d.koordinator}
                  ukuran="sedang"
                  orientasi="tegak"
                  label={
                    /coordinator/i.test(d.koordinator.position) || d.anggota.length > 0
                      ? t("coordinator")
                      : undefined
                  }
                  nadaLabel="teal"
                  idKartu={`koord-${idDivisi}`}
                  locale={locale}
                />
              </div>
              {d.anggota.length > 0 && (
                <ul className="rise-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8 lg:col-span-9 lg:gap-5">
                  {d.anggota.map((p, idx) => (
                    <li key={`${p.name}-${p.position}`} {...atributOrang(p, "staf", d.kunci)}>
                      <KartuOrang
                        person={p}
                        orientasi="mendatar"
                        idKartu={`anggota-${idDivisi}-${idx}`}
                        locale={locale}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Section>
          </div>
        );
      })}
      </div>

      <Section eyebrow={t("expertEyebrow")} title={t("expertTitle")}>
        <p className="max-w-[62ch] text-[15.5px] leading-relaxed text-[var(--ink-muted)]">
          {experts[locale]}
        </p>
        <div className="mt-5">
          <MoreLink href="/team/experts">{t("expertTitle")}</MoreLink>
        </div>
      </Section>
    </>
  );
}
