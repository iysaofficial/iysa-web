"use client";

import type { CSSProperties } from "react";
import { kecil, type Album } from "@/lib/galeri";
import { fotoPilihan, jenisAlbum, tempatAlbum, type TahunAlbum, type UkuranUbin } from "@/lib/galeri-olah";
import { OrbitHias } from "@/components/orbit-hias";
import { Elektron } from "@/components/elektron";
import type { TeksGaleriFoto } from "@/components/galeri-foto";
import { judul } from "@/lib/judul";

/* Bagian-bagian galeri foto. Gaya di src/app/gaya-galeri.css. */

const tanggal = (iso: string | null, locale: string, opsi: Intl.DateTimeFormatOptions) =>
  iso ? new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", { ...opsi, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)) : null;

const folderAlbum = (al: Album) => al.tautan.luring ?? al.tautan.daring ?? al.tautan.sarpras;

function IkonKamera({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

/* ── 1. Sorotan ───────────────────────────────────────────────────── */

/**
 * Panel navy bersuasana: sampul album yang sama diburamkan di latar,
 * akronim raksasa + data acara di kiri, mozaik lima foto di kanan (satu
 * besar, empat mengapit; ubin terakhir membawa sisa jumlah foto).
 */
export function SorotanAlbum({
  album, sampul, locale, teks, label, onBuka,
}: {
  album: Album;
  sampul: number;
  locale: string;
  teks: TeksGaleriFoto;
  label: (j: string) => string;
  onBuka: (i: number) => void;
}) {
  const pilih = fotoPilihan(album, sampul, 5);
  const n = album.foto.length;
  const tempat = tempatAlbum(album);
  const kapan = tanggal(album.mulai, locale, { day: "numeric", month: "long", year: "numeric" });
  const folder = folderAlbum(album);

  return (
    <section aria-labelledby="judul-sorotan" className="galeri-sorotan panel-orbit tema-navy relative isolate overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img aria-hidden alt="" src={kecil(album.foto[sampul].gambar, 640)} className="sorotan-latar" />
      <OrbitHias nada="terang" ukuran={480} durasi={110} className="-bottom-64 -left-44 opacity-30" />

      <div className="relative grid gap-8 p-5 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
        <div className="flex flex-col justify-center lg:col-span-5">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/[0.07] px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-[var(--teal)] uppercase">
            <span aria-hidden className="titik-elektron hidup text-[#2ec4b6]" />
            {teks.sorotan}
          </p>

          <div className="mt-6 flex items-center gap-3">
            {album.logo && (
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[var(--r-2)] bg-white p-1.5 shadow-[var(--bayang-2)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={kecil(album.logo, 320)} alt="" className="h-full w-full object-contain" />
              </span>
            )}
            <span className="sorotan-tahun tnum font-serif">{album.tahun}</span>
          </div>
          <h2 id="judul-sorotan" className="sorotan-akronim mt-3 font-serif">{judul(album.akronim)}</h2>

          <p className="mt-4 max-w-[44ch] text-[16px] leading-snug text-[var(--ink)]">{album.nama}</p>
          <dl className="mt-4 grid gap-1.5 text-[13.5px] text-[var(--ink-muted)]">
            {kapan && (
              <div className="flex gap-2">
                <dt className="sr-only">Tanggal</dt>
                <svg viewBox="0 0 24 24" aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-faint)]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                  <rect x="4" y="5" width="16" height="15" rx="3" />
                  <path d="M4 10h16M9 3v4M15 3v4" />
                </svg>
                <dd>{kapan}</dd>
              </div>
            )}
            {tempat && (
              <div className="flex gap-2">
                <dt className="sr-only">Tempat</dt>
                <svg viewBox="0 0 24 24" aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-faint)]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
                <dd>{tempat}</dd>
              </div>
            )}
          </dl>

          <ul className="mt-5 flex flex-wrap gap-2">
            <li className="kapsul inline-flex items-center gap-1.5 bg-white/12 px-3 py-1 text-[12.5px] font-semibold">
              <IkonKamera />
              {teks.foto.replace("#", String(n))}
            </li>
            {jenisAlbum(album).map((j) => (
              <li key={j} className="kapsul border border-white/25 px-3 py-1 text-[12.5px] text-[var(--ink-muted)]">
                {label(j)}
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" onClick={() => onBuka(sampul)} className="tombol tombol-putih">
              {teks.bukaAlbum}
              <Elektron />
            </button>
            {folder && (
              <a href={folder} target="_blank" rel="noreferrer" className="tombol tombol-garis-terang">
                Google Drive
                <Elektron keLuar />
              </a>
            )}
          </div>
        </div>

        <div className="sorotan-mozaik muncul-anak lg:col-span-7">
          {pilih.map((fi, k) => (
            <button key={fi} type="button" onClick={() => onBuka(fi)} aria-label={album.foto[fi].label}
              className="sorotan-ubin group" style={{ gridArea: "abcde"[k] } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={kecil(album.foto[fi].gambar, k === 0 ? 960 : 640)} alt="" loading={k === 0 ? "eager" : "lazy"} />
              {k === pilih.length - 1 && n > pilih.length && (
                <span className="sorotan-sisa tnum">+{n - pilih.length}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 2. Pita film ─────────────────────────────────────────────────── */

export function PitaFilm({
  label, bingkai,
}: {
  label: string;
  bingkai: { tahun: string; gambar: string | null; album: string; foto: string }[];
}) {
  return (
    <nav aria-label={label} className="pita-film mt-8 md:mt-10">
      <ol className="pita-film-jalur tanpa-scrollbar">
        {bingkai.map((b) => (
          <li key={b.tahun}>
            <a href={`#foto-${b.tahun}`} className="bingkai-film">
              <span className="bingkai-gambar">
                {b.gambar && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={b.gambar} alt="" loading="lazy" />
                )}
                <span className="bingkai-tahun tnum">{b.tahun}</span>
              </span>
              <span className="bingkai-teks tnum">
                {b.album}
                <span aria-hidden> · </span>
                {b.foto}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/* ── 3. Kolom tahun ───────────────────────────────────────────────── */

export function KolomTahun({
  tahun, album, locale, teks, folder,
}: {
  tahun: TahunAlbum;
  album: Album[];
  locale: string;
  teks: TeksGaleriFoto;
  folder?: string;
}) {
  const logo = tahun.album.map((i) => album[i]).filter((al) => al.logo);
  const tampil = logo.slice(0, 5);
  const komposisi = (
    [
      ["luring", teks.luring, tahun.jenis.luring],
      ["daring", teks.daring, tahun.jenis.daring],
      ["sarpras", teks.sarpras, tahun.jenis.sarpras],
    ] as const
  ).filter(([, , n]) => n > 0);

  return (
    <header className="kolom-tahun lg:sticky lg:top-28 lg:self-start">
      <h2 id={`judul-foto-${tahun.tahun}`} className="angka-tahun tnum font-serif">
        {tahun.tahun}
      </h2>
      <div className="min-w-0">
        <p className="tnum text-[14px] text-[var(--ink-muted)]">
          <strong className="font-bold text-[var(--ink)]">{teks.album.replace("#", String(tahun.album.length))}</strong>
          <span aria-hidden> · </span>
          {teks.foto.replace("#", tahun.foto.toLocaleString(locale))}
        </p>

        {komposisi.length > 0 && (
          <div className="mt-3 hidden lg:block">
            <div className="bilah-jenis" role="img" aria-label={komposisi.map(([, l, n]) => `${l} ${n}`).join(", ")}>
              {komposisi.map(([k, , n]) => (
                <span key={k} data-jenis={k} style={{ flexGrow: n }} />
              ))}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-[var(--ink-faint)]">
              {komposisi.map(([k, l, n]) => (
                <li key={k} className="tnum inline-flex items-center gap-1.5">
                  <span aria-hidden className="titik-jenis" data-jenis={k} />
                  {l} {n}
                </li>
              ))}
            </ul>
          </div>
        )}

        {tampil.length > 0 && (
          <div className="deret-logo mt-4 hidden lg:flex" aria-hidden>
            {tampil.map((al) => (
              <span key={`${al.akronim}-${al.tahun}`} title={al.akronim}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={kecil(al.logo as string, 320)} alt="" loading="lazy" />
              </span>
            ))}
            {logo.length > tampil.length && <span className="tnum deret-logo-sisa">+{logo.length - tampil.length}</span>}
          </div>
        )}

        {folder && (
          <a href={folder} target="_blank" rel="noreferrer" className="tautan-elektron mt-4 hidden text-[13px] lg:inline-flex">
            {teks.arsipTahun.replace("#", tahun.tahun)}
            <Elektron keLuar />
          </a>
        )}
      </div>
    </header>
  );
}

/* ── Ubin album ───────────────────────────────────────────────────── */

/**
 * Satu album = tumpukan cetak foto: sampul di depan, dua foto lain mengintip
 * dari tepi atas dan mengipas saat disentuh. Ubin BESAR menambah lembar
 * kontak empat foto, ubin LEBAR menambah dua panel samping — tata letak
 * dalamnya diatur container query, jadi saat mozaik diseragamkan (hasil
 * pencarian) panel tambahan menyingkir sendiri.
 */
export function UbinAlbum({
  album: al, sampul, ukuran, atribut, teks, locale, onBuka,
}: {
  album: Album;
  sampul: number;
  ukuran: UkuranUbin;
  atribut: Record<string, string>;
  teks: TeksGaleriFoto;
  locale: string;
  onBuka: (i: number) => void;
}) {
  const n = al.foto.length;
  const folder = folderAlbum(al);
  const pilih = sampul >= 0 ? fotoPilihan(al, sampul, 5) : [];
  const lapis = pilih.slice(1, 3);
  const samping = pilih.length >= 5 ? pilih.slice(3, 5) : pilih.slice(1, 3);
  const kontak = pilih.slice(1, 5);
  const bulan = tanggal(al.mulai, locale, { month: "short" });
  const judul = `${al.akronim} ${al.tahun}`;

  return (
    <li {...atribut} data-ukuran={ukuran} className="ubin-album">
      {lapis.map((fi, k) => (
        <span key={fi} aria-hidden className={`ubin-lapis ubin-lapis-${k + 1}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={kecil(al.foto[fi].gambar, 320)} alt="" loading="lazy" />
        </span>
      ))}

      <div className={`kartu kartu-hidup ubin-isi ${n === 0 ? "ubin-kosong" : ""} ${al.logo ? "" : "tanpa-logo"}`}>
        {n > 0 ? (
          <button type="button" onClick={() => onBuka(sampul)} className="ubin-tombol"
            aria-label={`${judul} — ${al.nama} (${teks.foto.replace("#", String(n))})`} />
        ) : (
          <a href={folder ?? "#"} target="_blank" rel="noreferrer" className="ubin-tombol" aria-label={`${judul} — ${teks.folder}`} />
        )}

        {n > 0 ? (
          <div className="ubin-media">
            <span className="ubin-sampul">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="media-kartu" src={kecil(al.foto[sampul].gambar, ukuran === "biasa" ? 640 : 960)} alt="" loading="lazy" />
            </span>
            {ukuran === "lebar" && samping.length === 2 && (
              <span className="ubin-samping" aria-hidden>
                {samping.map((fi) => (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img key={fi} src={kecil(al.foto[fi].gambar, 320)} alt="" loading="lazy" />
                ))}
              </span>
            )}
            {ukuran === "besar" && kontak.length === 4 && (
              <span className="ubin-kontak" aria-hidden>
                {kontak.map((fi) => (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img key={fi} src={kecil(al.foto[fi].gambar, 320)} alt="" loading="lazy" />
                ))}
              </span>
            )}
          </div>
        ) : (
          <div className="ubin-media grid place-items-center bg-[var(--bg-sunk)]">
            {al.logo && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={kecil(al.logo, 320)} alt="" loading="lazy" className="h-20 w-20 object-contain opacity-80" />
            )}
          </div>
        )}

        {al.logo && n > 0 && (
          <span aria-hidden className="ubin-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={kecil(al.logo, 320)} alt="" loading="lazy" />
          </span>
        )}

        <span className="ubin-teks">
          <span className="ubin-akronim font-serif">
            {al.akronim}
            {bulan && <span className="ubin-bulan">{bulan}</span>}
          </span>
          <span className="ubin-nama">{al.nama}</span>
        </span>

        <span className="ubin-aksi">
          {n > 0 && (
            <span className="ubin-jumlah tnum">
              <IkonKamera className="h-3 w-3" />
              {n}
            </span>
          )}
          {folder && (
            <a href={folder} target="_blank" rel="noreferrer" className="ubin-drive" title={teks.folder}>
              Drive ↗
            </a>
          )}
        </span>
      </div>
    </li>
  );
}
