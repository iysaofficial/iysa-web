"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { KosongSaring } from "@/components/penyaring-daftar";
import { PenggeserMendatar } from "@/components/penggeser-mendatar";
import { Elektron } from "@/components/elektron";

/** `cari` = indeks pencarian dari server (lihat lib/indeks-cari). */
export type VideoGaleri = {
  id: string;
  judul: string;
  tahun: number;
  cari: string;
  /** Jenis dari judul: after-event, after-movie, excursion, recap, lainnya. */
  jenis: string;
  /** Nama acara tanpa jenis & tahun ("ISPC & GLOCOLIS"). */
  acara: string;
};

export type TeksGaleriVideo = {
  tutup: string;
  putar: string;
  kosong: string;
  terbaru: string;
  berikutnya: string;
  youtube: string;
  sebelum: string;
  sesudah: string;
  video: string;
  jenis: Record<string, string>;
};

const gambar = (id: string, mutu: "hqdefault" | "maxresdefault" | "mqdefault" | `hq${1 | 2 | 3}`) => `https://i.ytimg.com/vi/${id}/${mutu}.jpg`;
const tonton = (id: string) => `https://www.youtube.com/watch?v=${id}`;

function IkonPutar({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M8 5.5v13l11-6.5z" />
    </svg>
  );
}

/**
 * Galeri video (2026-12-01) — "bioskop", bukan kisi seragam:
 *
 *  1. PANGGUNG — video terbaru di layar lebar gelap dengan pendaran warna
 *     thumbnail-nya di belakang (mode suasana); diputar DI TEMPAT. Di
 *     kanannya antrean video terbaru berikutnya yang bisa dinaikkan ke layar.
 *  2. ROL PER TAHUN — tiap tahun satu rol mendatar (geser jari / ‹ ›).
 *     Menyentuh kartu memutar pratinjau "flipbook" tiga cuplikan adegan
 *     video (bingkai hq1–hq3 YouTube) dengan garis kemajuan ala story —
 *     terasa seperti pratinjau video tanpa memuat satu iframe pun.
 *  3. TEATER — kartu rol membuka pemutar layar penuh bersuasana, dengan
 *     ←/→ ke video sebelum/sesudahnya (yang tidak tersaring).
 *
 * Standar daftar data: kartu rol membawa `data-item` + `data-cari` +
 * `data-f-year` + `data-f-type`, rol tahun `data-item-grup`; selama ada
 * yang tersaring, panggung disembunyikan (CSS `:has`).
 */
export function GaleriVideo({ video, teks }: { video: VideoGaleri[]; teks: TeksGaleriVideo }) {
  const [panggung, setPanggung] = useState(video[0] ?? null);
  const [main, setMain] = useState(false);
  const [teater, setTeater] = useState<VideoGaleri | null>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);

  const tahun = useMemo(() => {
    const peta = new Map<number, VideoGaleri[]>();
    for (const v of video) peta.set(v.tahun, [...(peta.get(v.tahun) ?? []), v]);
    return [...peta.entries()].sort((a, b) => b[0] - a[0]);
  }, [video]);

  const antrean = useMemo(() => video.filter((v) => v.id !== panggung?.id).slice(0, 5), [video, panggung]);
  const label = (j: string) => teks.jenis[j] ?? j;

  return (
    <div className="galeri-video">
      {panggung && (
        <section aria-labelledby="judul-panggung" className="galeri-panggung">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img aria-hidden alt="" src={gambar(panggung.id, "mqdefault")} className="panggung-suasana" key={`s-${panggung.id}`} />

          <div className="relative grid gap-5 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6 lg:p-6">
            <div className="min-w-0">
              <div className="panggung-layar" key={panggung.id}>
                {main ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${panggung.id}?autoplay=1&rel=0`}
                    title={panggung.judul}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full"
                  />
                ) : (
                  <button type="button" onClick={() => setMain(true)} className="panggung-poster group" aria-label={`${teks.putar}: ${panggung.judul}`}>
                    <PosterTajam id={panggung.id} />
                    <span aria-hidden className="panggung-redup" />
                    <span className="panggung-putar" aria-hidden>
                      <span className="panggung-putar-bola">
                        <IkonPutar className="ml-1 h-7 w-7" />
                      </span>
                      <span className="hidden text-[13px] font-bold tracking-[0.14em] uppercase sm:inline">{teks.putar}</span>
                    </span>
                  </button>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-1 sm:px-2">
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#7fd6cf] uppercase">
                    <span aria-hidden className="titik-elektron hidup text-[#2ec4b6]" />
                    {panggung.id === video[0]?.id ? teks.terbaru : label(panggung.jenis)}
                    <span className="tnum text-white/55">· {panggung.tahun}</span>
                  </p>
                  <h2 id="judul-panggung" className="mt-1.5 font-serif text-[26px] leading-tight text-white sm:text-[34px]">
                    {panggung.acara}
                  </h2>
                  <p className="mt-1 text-[13.5px] text-white/60">{panggung.judul}</p>
                </div>
                <a href={tonton(panggung.id)} target="_blank" rel="noreferrer" className="tombol tombol-kecil tombol-garis-terang">
                  {teks.youtube}
                  <Elektron keLuar />
                </a>
              </div>
            </div>

            <aside aria-label={teks.berikutnya} className="panggung-antrean">
              <p className="px-1 text-[11px] font-bold tracking-[0.14em] text-white/55 uppercase">{teks.berikutnya}</p>
              <ol className="mt-3 grid gap-1.5">
                {antrean.map((v, k) => (
                  <li key={v.id} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPanggung(v);
                        setMain(true);
                      }}
                      className="antrean-butir group"
                      aria-label={`${teks.putar}: ${v.judul}`}
                    >
                      <span className="tnum w-5 shrink-0 text-center font-serif text-[15px] text-white/40">{k + 1}</span>
                      <span className="antrean-gambar">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={gambar(v.id, "mqdefault")} alt="" loading="lazy" />
                        <span aria-hidden className="antrean-putar"><IkonPutar className="ml-0.5 h-3.5 w-3.5" /></span>
                      </span>
                      <span className="min-w-0 flex-1 text-left">
                        <span className="block truncate font-serif text-[15px] leading-snug text-white">{v.acara}</span>
                        <span className="tnum mt-0.5 block text-[12px] text-white/55">
                          {label(v.jenis)} · {v.tahun}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </section>
      )}

      <div id="daftar-video" className="mt-12 md:mt-16">
        <KosongSaring teks={teks.kosong} />
        {tahun.map(([th, daftar]) => (
          <section key={th} id={`video-${th}`} data-item-grup="" aria-labelledby={`judul-video-${th}`} className="rol-video scroll-mt-28">
            <header className="rol-kepala">
              <h2 id={`judul-video-${th}`} className="rol-tahun tnum font-serif">{th}</h2>
              <p className="tnum text-[13px] text-[var(--ink-faint)]">{teks.video.replace("#", String(daftar.length))}</p>
              <span aria-hidden className="rol-garis" />
            </header>
            <PenggeserMendatar className="rol-jalur gap-4" label={{ sebelum: teks.sebelum, sesudah: teks.sesudah }}>
              {daftar.map((v, k) => (
                <li key={v.id} data-item="" data-cari={v.cari} data-f-year={String(v.tahun)} data-f-type={v.jenis}
                  data-video={v.id} className="rol-butir">
                  <button
                    type="button"
                    onClick={() => setTeater(v)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setPratinjau(v.id)}
                    onPointerLeave={() => setPratinjau((p) => (p === v.id ? null : p))}
                    onFocus={() => setPratinjau(v.id)}
                    onBlur={() => setPratinjau((p) => (p === v.id ? null : p))}
                    className="kartu-rol group"
                    aria-label={`${teks.putar}: ${v.judul}`}
                  >
                    <span className="rol-layar">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={gambar(v.id, "hqdefault")} alt="" loading="lazy" className="rol-sampul" />
                      {pratinjau === v.id && (
                        <span aria-hidden className="rol-pratinjau">
                          {([1, 2, 3] as const).map((n) => (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img key={n} src={gambar(v.id, `hq${n}`)} alt="" style={{ "--k": n - 1 } as CSSProperties} />
                          ))}
                          <span className="rol-segmen">
                            {[0, 1, 2].map((n) => (
                              <span key={n} style={{ "--k": n } as CSSProperties} />
                            ))}
                          </span>
                        </span>
                      )}
                      <span aria-hidden className="rol-nomor tnum font-serif">{String(k + 1).padStart(2, "0")}</span>
                      <span aria-hidden className="rol-putar"><IkonPutar className="ml-0.5 h-4 w-4" /></span>
                    </span>
                    <span className="mt-3 block px-0.5 text-left">
                      <span className="block text-[10.5px] font-bold tracking-[0.14em] text-[var(--teal)] uppercase">{label(v.jenis)}</span>
                      <span className="mt-1 block font-serif text-[17px] leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--teal)]">
                        {v.acara}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </PenggeserMendatar>
          </section>
        ))}
      </div>

      {teater && (
        <Teater
          v={teater}
          video={video}
          ganti={setTeater}
          tutup={() => setTeater(null)}
          teks={teks}
          label={label}
        />
      )}
    </div>
  );
}

/* Poster panggung: maxres bila ada, turun ke hqdefault (thumbnail lama
   tidak punya maxres; YouTube membalas gambar abu 120px, bukan 404). */
function PosterTajam({ id }: { id: string }) {
  const [src, setSrc] = useState(gambar(id, "maxresdefault"));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="panggung-gambar"
      onLoad={(e) => e.currentTarget.naturalWidth < 400 && setSrc(gambar(id, "hqdefault"))}
      onError={() => setSrc(gambar(id, "hqdefault"))}
    />
  );
}

/* ── Teater: pemutar layar penuh untuk kartu rol ───────────────────── */
function Teater({
  v, video, ganti, tutup, teks, label,
}: {
  v: VideoGaleri;
  video: VideoGaleri[];
  ganti: (v: VideoGaleri) => void;
  tutup: () => void;
  teks: TeksGaleriVideo;
  label: (j: string) => string;
}) {
  const tombolTutup = useRef<HTMLButtonElement>(null);

  /* Hanya video yang tidak tersaring (kartu rolnya terlihat). */
  const geser = useCallback(
    (d: number) => {
      const tampak = video.filter((x) => {
        const el = document.querySelector<HTMLElement>(`[data-video="${x.id}"]`);
        return !el?.hidden;
      });
      const i = tampak.findIndex((x) => x.id === v.id);
      if (tampak.length < 2) return;
      ganti(tampak[(i + d + tampak.length) % tampak.length]);
    },
    [video, v.id, ganti],
  );

  useEffect(() => {
    const asal = document.activeElement as HTMLElement | null;
    tombolTutup.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      asal?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const kunci = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutup();
      else if (e.key === "ArrowRight") geser(1);
      else if (e.key === "ArrowLeft") geser(-1);
    };
    window.addEventListener("keydown", kunci);
    return () => window.removeEventListener("keydown", kunci);
  }, [geser, tutup]);

  return (
    <div role="dialog" aria-modal="true" aria-label={v.judul} className="teater fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6" onClick={tutup}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img aria-hidden alt="" src={gambar(v.id, "mqdefault")} className="teater-suasana" key={`s-${v.id}`} />
      <div className="relative z-10 w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="tnum text-[11px] font-bold tracking-[0.14em] text-[#7fd6cf] uppercase">
              {label(v.jenis)} · {v.tahun}
            </p>
            <p className="mt-1 truncate font-serif text-[20px] text-white sm:text-[24px]">{v.acara}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <a href={tonton(v.id)} target="_blank" rel="noreferrer" className="penampil-tombol hidden h-10 items-center rounded-full px-4 text-[13px] text-white sm:inline-flex">
              YouTube ↗
            </a>
            <button ref={tombolTutup} type="button" onClick={tutup} aria-label={teks.tutup}
              className="penampil-tombol grid h-10 w-10 place-items-center rounded-full text-[20px] text-white">×</button>
          </div>
        </div>
        <div className="teater-layar" key={v.id}>
          <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.judul}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="h-full w-full" />
        </div>
        <div className="mt-3 flex justify-between gap-3">
          <button type="button" onClick={() => geser(-1)} className="penampil-tombol inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] text-white">
            ← {teks.sebelum}
          </button>
          <button type="button" onClick={() => geser(1)} className="penampil-tombol inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] text-white">
            {teks.sesudah} →
          </button>
        </div>
      </div>
    </div>
  );
}
