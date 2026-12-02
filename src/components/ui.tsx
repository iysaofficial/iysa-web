import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { AngkaNaik } from "./angka-naik";
import { OrbitHias } from "./orbit-hias";
import { IkonHalaman, RasiIkon } from "./ikon-halaman";
import type { NamaIkon } from "@/content/ikon-lucide";
import { Elektron } from "./elektron";
import { judul } from "@/lib/judul";
export { Elektron };

/* ── kerangka halaman ──────────────────────────────────────────────── */

/**
 * Kepala halaman.
 *
 * ── Kenapa serapat ini ───────────────────────────────────────────────────
 *
 * Versi sebelumnya judul berukuran `display` dengan jarak `py-20` dan
 * ringkasan `text-lead` — satu pita setinggi 330px sebelum isi halaman
 * dimulai. Di halaman daftar akibatnya fatal: di layar laptop 1280×820,
 * kartu event pertama berada di y=912, yaitu halaman daftar yang tidak
 * memperlihatkan satu pun daftarnya sampai digulir.
 *
 * Sekarang semuanya satu baris kisi: judul kiri, angka kanan, jarak `py-10`.
 * Judulnya turun ke ukuran `title` — navigasi di atasnya sudah menyebut nama
 * halaman, jadi judul sebesar hero mengulang informasi yang sudah ada sambil
 * membayar ruang paling mahal di layar.
 *
 * ── Kenapa angkanya prop, bukan JSX bebas ────────────────────────────────
 *
 * Tujuh halaman dulu menulis sendiri blok "angka besar + keterangan kecil"
 * dengan markah yang disalin satu sama lain. Begitu salinan bercabang,
 * ukurannya berbeda tipis antar halaman tanpa ada yang berniat begitu. Di sini
 * ia satu prop, jadi tidak bisa lagi berbeda.
 */
export type Jejak = { label: string; href: string };

/**
 * Kepala halaman — "Panel Orbit" (2026-12-01).
 *
 * Panel navy menjorok dari tepi layar dengan sudut panel besar, pola titik
 * halus, cincin orbit hias yang berputar pelan, dan:
 *   - JEJAK (breadcrumb) kapsul: Beranda › … › halaman ini — menggantikan
 *     tautan "← kembali" terpisah di atas judul;
 *   - PENGHITUNG ORBIT: angka besar di tengah atom kecil berputar (prop
 *     `count`), bukan angka polos di pojok;
 *   - DOK: slot `bawah` (cari + Filter, tab, pemilih bulan) duduk di kapsul
 *     putih yang MENGAMBANG setengah di luar tepi bawah panel.
 * Panel memakai `.tema-navy`, jadi isi `aside` otomatis bertinta terang.
 */
export function PageHeader({
  eyebrow,
  title,
  lead,
  count,
  countLabel,
  aside,
  bawah,
  jejak = [],
  latar,
  logo,
  ikon = "atom",
  judulJejak,
  chip,
  dokLuar = false,
}: {
  /** Dok dirender sendiri oleh halaman tepat di bawah kepala (mis. dok yang
      ikut menempel saat gulir mendatar) — sisakan ruangnya saja. */
  dokLuar?: boolean;
  /** Label halaman ini di jejak bila berbeda dari judul (mis. "GYIIF 2027"). */
  judulJejak?: string;
  /** Lencana kecil sebaris dengan label (status, tingkat, moda). */
  chip?: ReactNode;
  /** Ikon khas halaman (Lucide) di ubin tetes kanan. */
  ikon?: NamaIkon;
  /** Foto latar panel (mis. banner seri dari dasbor). */
  latar?: string;
  /** Logo di ubin putih di atas judul. */
  logo?: string;
  eyebrow?: string;
  title: string;
  lead?: string;
  /** Angka besar di kanan — jumlah event, edisi, terbitan, orang. */
  count?: string | number;
  countLabel?: string;
  /** Isi tambahan di kolom kanan, mis. logo seri. */
  aside?: ReactNode;
  /** Dok di bawah panel — cari & Filter, tab, pemilih bulan. */
  bawah?: ReactNode;
  /** Halaman induk di antara Beranda dan halaman ini. */
  jejak?: Jejak[];
}) {

  return (
    <KepalaPanel judul={judulJejak ?? title} jejak={jejak} bawah={bawah} dokLuar={dokLuar} latar={latar} rasi={latar ? undefined : ikon}>
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          {logo && (
            <span className="rise mb-4 flex h-16 w-fit items-center rounded-[var(--r-3)] bg-white px-4 shadow-[var(--bayang-kartu)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt="" className="h-10 w-auto max-w-[200px] object-contain" />
            </span>
          )}
          {(eyebrow || chip) && (
            <div className="flex flex-wrap items-center gap-2">
              {eyebrow && <LabelPanel>{eyebrow}</LabelPanel>}
              {chip}
            </div>
          )}
          <h1 className="rise mt-3 font-serif text-display text-white">{judul(title)}</h1>
          {lead && (
            <p className="rise mt-3 max-w-[60ch] font-sans text-[15.5px] leading-relaxed text-[var(--ink-muted)]">{lead}</p>
          )}
        </div>

        {(
          <div className="flex flex-col items-start gap-6 pl-3 md:col-span-4 md:items-end md:pl-0">
            <IkonHalaman ikon={ikon} angka={count} label={countLabel} />
            {aside && <div>{aside}</div>}
          </div>
        )}
      </div>
    </KepalaPanel>
  );
}

/** Label kapsul ber-titik hidup di atas judul panel. */
export function LabelPanel({ children }: { children: ReactNode }) {
  return (
    <p className="rise inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.07] px-3 py-1 font-sans text-[11px] font-bold tracking-[0.14em] text-[var(--teal)] uppercase">
      <span aria-hidden className="titik-elektron hidup text-[#2ec4b6]" />
      {children}
    </p>
  );
}

/**
 * Bingkai "Panel Orbit" untuk kepala halaman yang isinya khusus (detail event,
 * detail mitra, newsletter). PageHeader memakai bingkai yang sama.
 */
export async function KepalaPanel({
  judul,
  jejak = [],
  bawah,
  dokLuar = false,
  children,
  latar,
  rasi,
}: {
  dokLuar?: boolean;
  latar?: string;
  /** Ikon utama halaman → rasi ikon pendamping + garis orbit di panel. */
  rasi?: NamaIkon;
  /** Nama halaman ini di jejak. */
  judul: string;
  jejak?: Jejak[];
  bawah?: ReactNode;
  children: ReactNode;
}) {
  const locale = await getLocale();
  const semuaJejak: Jejak[] = [{ label: locale === "en" ? "Home" : "Beranda", href: "/" }, ...jejak];
  return (
    <header className="kepala-halaman relative">
      <div>
        {/* Selebar layar (2026-12-01): menempel ke header, sudut bawah melengkung. */}
        <div className={`kepala-panel tema-navy ${bawah || dokLuar ? "pb-14 md:pb-16" : "pb-9 md:pb-12"} ${latar ? "md:min-h-[440px]" : ""}`}>
          {latar && (
            <>
              {/* Foto latar: navy pekat di sisi teks, makin terang ke kanan. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={latar} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(9,32,60,0.96)_0%,rgba(11,41,72,0.86)_38%,rgba(11,41,72,0.5)_72%,rgba(11,41,72,0.4)_100%)] max-md:bg-[linear-gradient(180deg,rgba(11,41,72,0.55)_0%,rgba(9,32,60,0.95)_70%)]" />
            </>
          )}
          {rasi && (
            <>
              <OrbitHias ukuran={620} durasi={120} nada="terang" className="-top-72 -left-56 opacity-25" />
              <RasiIkon ikon={rasi} />
            </>
          )}
          {/* pt besar: navbar kapsul mengambang di atas panel ini. */}
          <div className="shell relative pt-[92px] md:pt-[106px]">
            <nav aria-label={locale === "en" ? "Breadcrumb" : "Jejak halaman"}>
              <ol className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                {semuaJejak.map((j) => (
                  <li key={j.href} className="flex items-center gap-1.5">
                    <Link href={j.href} className="jejak-kapsul">{j.label}</Link>
                    <span aria-hidden className="text-[var(--ink-faint)]">›</span>
                  </li>
                ))}
                <li aria-current="page" className="jejak-kapsul jejak-kini">{judul}</li>
              </ol>
            </nav>
            <div className="mt-7 md:mt-9">{children}</div>
          </div>
        </div>

        {bawah && (
          <div className="dok-kepala shell relative z-10 -mt-9 md:-mt-10">
            <div className="dok-kepala-isi">{bawah}</div>
          </div>
        )}
      </div>
    </header>
  );
}

export function Section({
  eyebrow,
  title,
  lead,
  children,
  sunk = false,
  action,
  padat = false,
}: {
  eyebrow?: string;
  title?: string;
  lead?: string;
  children: ReactNode;
  sunk?: boolean;
  action?: ReactNode;
  /**
   * Pangkas jarak atas. Dipakai untuk seksi PERTAMA sebuah halaman daftar,
   * yang berdiri tepat di bawah kepala halaman dan saringannya: dengan jarak
   * penuh, baris data pertama terdorong ke bawah lipatan dan pengunjung harus
   * menggulir dulu sebelum melihat isi yang ia datangi.
   */
  padat?: boolean;
}) {
  return (
    <section className={sunk ? "border-y border-[var(--line)] bg-[var(--bg-sunk)] [--latar-lekuk:var(--bg-sunk)]" : ""}>
      <div className={`shell pb-14 md:pb-20 ${padat ? "pt-8 md:pt-10" : "pt-14 md:pt-20"}`}>
        {(eyebrow || title) && (
          <div className={`flex flex-wrap items-end justify-between gap-4 ${padat ? "mb-6" : "mb-10"}`}>
            <div>
              {/* Label kecil di atas judul dibuang (2026-12-01, "unslop"): judul
                  seksi sudah cukup; label hanya tampil bila seksi tak berjudul. */}
              {eyebrow && !title && <p className="eyebrow">{eyebrow}</p>}
              {title && <h2 className="font-serif text-title text-[var(--ink)]">{judul(title)}</h2>}
              {lead && <p className="mt-3 max-w-[56ch] font-sans text-[var(--ink-muted)]">{lead}</p>}
            </div>
            {action}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

/* ── tombol & tautan ───────────────────────────────────────────────── */

type ButtonTone = "primary" | "navy" | "outline" | "coral" | "putih" | "garis-terang";

/* Identitas Orbit: tombol kapsul + elektron (bentuk-orbit.css). Koral tetap
   satu per layar. */
const toneClass: Record<ButtonTone, string> = {
  primary: "tombol-navy",
  navy: "tombol-navy",
  coral: "tombol-koral",
  outline: "tombol-garis",
  putih: "tombol-putih",
  "garis-terang": "tombol-garis-terang",
};

export function ButtonLink({
  href,
  children,
  tone = "navy",
  external,
  className = "",
}: {
  href: string;
  children: ReactNode;
  tone?: ButtonTone;
  external?: boolean;
  className?: string;
}) {
  const cls = `tombol ${toneClass[tone]} ${className}`;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {children}
        <Elektron keLuar />
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
      <Elektron />
    </Link>
  );
}

/** Tautan "semua X" di kanan judul seksi. */
export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="tautan-elektron text-[14px]">
      {children}
      <Elektron />
    </Link>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--ink-muted)] transition-colors duration-[var(--gerak-cepat)] hover:text-[var(--teal)]"
    >
      <span aria-hidden className="transition-transform duration-[var(--gerak-cepat)] group-hover:-translate-x-0.5">
        ←
      </span>
      {children}
    </Link>
  );
}

/* ── penanda ───────────────────────────────────────────────────────── */

export function Pill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "teal" | "coral" | "navy";
}) {
  const map = {
    neutral: "border-[var(--border)] text-[var(--ink-muted)]",
    teal: "border-[var(--teal)]/45 text-[var(--teal)]",
    coral: "border-[var(--coral)]/45 text-[var(--coral)]",
    navy: "border-[var(--navy)]/40 text-[var(--navy)]",
  };
  return (
    <span
      className={`kapsul inline-flex items-center border px-2.5 py-0.5 font-sans text-[11px] font-bold tracking-[0.04em] uppercase ${map[tone]}`}
    >
      {children}
    </span>
  );
}

/**
 * Angka besar editorial (Georgia). Salah satu dari dua sumber "keberanian" di
 * situs ini — yang lain skala tipografi judul. Tidak ada gradien, tidak ada
 * elemen terbang.
 */
export function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="kartu kartu-teduh flex flex-col gap-1.5 p-4 md:p-5">
      <span aria-hidden className="titik-elektron mb-1 text-[var(--logo-teal)]" />
      <span className="tnum font-serif text-[30px] leading-none font-bold tracking-[-0.02em] text-[var(--navy)] md:text-[38px]">
        {/* Angka aslinya tetap dirender di server; AngkaNaik hanya mengambil
            alih kalau elemennya masuk layar dari luar. Tanpa JavaScript,
            yang tampil tetap angka yang benar. */}
        <AngkaNaik nilai={value} />
      </span>
      <span className="text-[13px] leading-snug text-[var(--ink-faint)]">{label}</span>
    </div>
  );
}

export function StatRow({ items }: { items: { value: string | number; label: string }[] }) {
  return (
    <div
      className="muncul-anak grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-6"
    >
      {items.map((s) => (
        <Stat key={s.label} value={s.value} label={s.label} />
      ))}
    </div>
  );
}

/** Baris definisi untuk halaman detail. */
export function DefList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="flex flex-col">
      {items.map((i) => (
        <div
          key={i.label}
          className="grid grid-cols-1 gap-1 border-b border-[var(--line)] py-3.5 last:border-0 sm:grid-cols-[10rem_1fr] sm:gap-4"
        >
          <dt className="eyebrow pt-0.5">{i.label}</dt>
          <dd className="text-[15.5px] text-[var(--ink)]">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="orbit-panel relative isolate flex flex-col items-start gap-4 overflow-hidden border border-dashed border-[var(--border)] bg-[var(--bg-sunk)] px-6 py-12 text-center sm:items-center">
      <OrbitHias ukuran={260} className="-right-24 -bottom-28 opacity-30" />
      <p className="text-[var(--ink-muted)]">{title}</p>
      {action}
    </div>
  );
}

/**
 * Sel kosong penutup baris terakhir sebuah kisi garis rambut.
 *
 * Kisi di situs ini menggambar garisnya dengan `gap-px` di atas wadah yang
 * berlatar warna garis. Trik itu rapi selama tiap baris penuh — begitu baris
 * terakhir kurang satu-dua sel, yang tampak bukan ruang kosong melainkan
 * KOTAK berwarna garis di sebelah kartu terakhir, seolah ada kartu yang gagal
 * dimuat.
 *
 * Pengisi ini menambal sisa baris dengan latar halaman. Jumlahnya beda per
 * titik henti, jadi dua himpunan disiapkan dan masing-masing hanya tampil di
 * lebar yang membutuhkannya.
 */
export function SelPengisi({
  jumlah,
  kolom,
  tampak,
  as: Tag = "li",
}: {
  jumlah: number;
  kolom: 2 | 3 | 4 | 6;
  tampak?: string;
  as?: "li" | "div";
}) {
  const sisa = (kolom - (jumlah % kolom)) % kolom;
  if (sisa === 0) return null;
  const kelasTampak =
    tampak ?? (kolom === 2 ? "hidden sm:block lg:hidden" : "hidden lg:block");
  return (
    <>
      {Array.from({ length: sisa }).map((_, i) => (
        <Tag
          key={`pengisi-${kolom}-${i}`}
          aria-hidden
          className={`bg-[var(--bg)] ${kelasTampak}`}
        />
      ))}
    </>
  );
}
