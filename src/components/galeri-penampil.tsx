"use client";

import { useCallback, useEffect, useRef, type CSSProperties, type MouseEvent as ME, type PointerEvent as PE } from "react";
import { kecil, type Album } from "@/lib/galeri";

export type TeksPenampil = {
  tutup: string;
  sebelum: string;
  sesudah: string;
  folder: string;
  asli: string;
  jenis: (j: string) => string;
};

/**
 * Penampil foto album (2026-12-01) — layar penuh bernuansa "mode suasana":
 * foto yang sedang dilihat diulang sangat buram di belakangnya, jadi warna
 * acara memenuhi layar alih-alih hitam polos.
 *
 *  - ‹ › di kiri-kanan, panah keyboard ←/→, Home/End, Esc menutup;
 *  - sapuan jari (atau seret tetikus) kiri/kanan berganti foto, sapuan ke
 *    bawah menutup — mengikuti jari selama ditahan, lalu dilepas dengan
 *    kecepatan: sentilan cepat cukup, tak perlu jauh;
 *  - pita film di bawah (foto aktif selalu digulir ke tengah), penghitung
 *    "03 / 26" dan garis kemajuan;
 *  - foto tetangga dimuat lebih dulu supaya pergantian tidak berkedip.
 *
 * Gerak ganti foto hanya translate + scale (tanpa opacity), arahnya sesuai
 * arah geser. Gerak dikurangi → foto langsung berganti.
 */
export function PenampilFoto({
  album, i, arah, ke, geser, tutup, teks,
}: {
  album: Album;
  i: number;
  arah: number;
  ke: (i: number, arah: number) => void;
  geser: (d: number) => void;
  tutup: () => void;
  teks: TeksPenampil;
}) {
  const n = album.foto.length;
  const foto = album.foto[i];
  const akar = useRef<HTMLDivElement>(null);
  const gambar = useRef<HTMLImageElement>(null);
  const tombolTutup = useRef<HTMLButtonElement>(null);
  const pita = useRef<HTMLOListElement>(null);
  const seret = useRef<{ x: number; y: number; t: number; dx: number; dy: number; aktif: boolean } | null>(null);
  const baruSeret = useRef(false);

  /* Fokus masuk ke penampil, kembali ke pemicu saat ditutup; gulir halaman dikunci. */
  useEffect(() => {
    const asal = document.activeElement as HTMLElement | null;
    tombolTutup.current?.focus({ preventScroll: true });
    const lebarBilah = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = `${lebarBilah}px`;
    return () => {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      asal?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const kunci = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutup();
      else if (e.key === "ArrowRight") geser(1);
      else if (e.key === "ArrowLeft") geser(-1);
      else if (e.key === "Home") ke(0, -1);
      else if (e.key === "End") ke(n - 1, 1);
      else if (e.key === "Tab" && akar.current) {
        /* Jebakan fokus sederhana: Tab berputar di dalam penampil. */
        const bisa = [...akar.current.querySelectorAll<HTMLElement>("button, a[href]")].filter((el) => el.offsetParent !== null);
        if (bisa.length === 0) return;
        const awal = bisa[0];
        const akhir = bisa[bisa.length - 1];
        if (e.shiftKey && document.activeElement === awal) {
          e.preventDefault();
          akhir.focus();
        } else if (!e.shiftKey && document.activeElement === akhir) {
          e.preventDefault();
          awal.focus();
        }
        return;
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", kunci);
    return () => window.removeEventListener("keydown", kunci);
  }, [geser, ke, tutup, n]);

  /* Foto aktif di pita digulir ke tengah; tetangganya dimuat lebih dulu. */
  useEffect(() => {
    const el = pita.current?.children[i] as HTMLElement | undefined;
    const ol = pita.current;
    if (el && ol) {
      const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      ol.scrollTo({ left: el.offsetLeft - ol.clientWidth / 2 + el.offsetWidth / 2, behavior: halus ? "smooth" : "auto" });
    }
    for (const d of [1, -1, 2]) {
      const f = album.foto[(i + d + n) % n];
      if (f) new Image().src = kecil(f.gambar, 1280);
    }
  }, [i, album, n]);

  /* ── sapuan ─────────────────────────────────────────────────────── */
  const pasang = (dx: number, dy: number, transisi: boolean) => {
    const g = gambar.current;
    if (!g) return;
    g.style.transition = transisi ? "translate 320ms var(--pegas), scale 320ms var(--pegas)" : "none";
    g.style.translate = `${dx}px ${dy}px`;
    g.style.scale = dy > 0 ? String(Math.max(0.85, 1 - dy / 1200)) : "1";
  };
  const turun = (e: PE<HTMLDivElement>) => {
    if (e.button !== 0) return;
    seret.current = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, dy: 0, aktif: false };
  };
  const gerak = (e: PE<HTMLDivElement>) => {
    const s = seret.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.aktif && Math.hypot(dx, dy) < 8) return;
    if (!s.aktif) {
      s.aktif = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    /* Sumbu dominan saja; di ujung pita foto (album satu foto) gerak diredam. */
    if (Math.abs(dx) >= Math.abs(dy)) {
      s.dx = n > 1 ? dx : dx * 0.25;
      s.dy = 0;
    } else {
      s.dx = 0;
      s.dy = dy > 0 ? dy : dy * 0.2;
    }
    pasang(s.dx, s.dy, false);
  };
  const angkat = () => {
    const s = seret.current;
    seret.current = null;
    if (!s?.aktif) return;
    baruSeret.current = true;
    window.setTimeout(() => (baruSeret.current = false), 0);
    const waktu = Math.max(1, performance.now() - s.t);
    const cepatX = Math.abs(s.dx) / waktu;
    if (s.dy > 140 || (s.dy > 40 && s.dy / waktu > 0.5)) {
      tutup();
      return;
    }
    if (n > 1 && (Math.abs(s.dx) > 80 || (Math.abs(s.dx) > 24 && cepatX > 0.45))) {
      pasang(0, 0, false);
      geser(s.dx < 0 ? 1 : -1);
      return;
    }
    pasang(0, 0, true);
  };

  const klikLatar = useCallback(
    (e: ME) => {
      if (baruSeret.current) return;
      if (e.target === e.currentTarget) tutup();
    },
    [tutup],
  );

  const asli = foto.gambar;
  const folder = album.tautan.luring ?? album.tautan.daring ?? album.tautan.sarpras;

  return (
    <div
      ref={akar}
      role="dialog"
      aria-modal="true"
      aria-label={`${album.akronim} ${album.tahun}`}
      className="penampil fixed inset-0 z-[70] flex flex-col overflow-hidden text-white"
    >
      {/* Suasana: foto yang sama, sangat buram, memenuhi layar. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img aria-hidden alt="" src={kecil(foto.gambar, 320)} className="penampil-suasana" />

      <header className="relative z-10 flex items-center gap-3 px-4 pt-3 pb-2 md:px-6 md:pt-4">
        {album.logo && (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={kecil(album.logo, 320)} alt="" className="h-full w-full object-contain" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-serif text-[18px] leading-tight md:text-[20px]">
            {album.akronim} {album.tahun}
          </p>
          <p className="truncate text-[12.5px] text-white/65">{album.nama}</p>
        </div>
        <p className="tnum hidden items-baseline gap-1.5 font-serif sm:flex" aria-live="polite">
          <span className="text-[30px] leading-none">{String(i + 1).padStart(2, "0")}</span>
          <span className="text-[15px] text-white/55">/ {String(n).padStart(2, "0")}</span>
        </p>
        <a href={asli} target="_blank" rel="noreferrer"
          className="penampil-tombol hidden h-10 items-center rounded-full px-4 text-[13px] md:inline-flex">
          {teks.asli} ↗
        </a>
        <button ref={tombolTutup} type="button" onClick={tutup} aria-label={teks.tutup}
          className="penampil-tombol grid h-10 w-10 shrink-0 place-items-center rounded-full text-[20px]">
          ×
        </button>
      </header>

      {/* Garis kemajuan album. */}
      <div aria-hidden className="relative z-10 mx-4 h-[2px] overflow-hidden rounded-full bg-white/12 md:mx-6">
        <span className="penampil-kemajuan" style={{ scale: `${(i + 1) / n} 1` }} />
      </div>

      <div
        className="penampil-panggung relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 py-4 md:px-20"
        onPointerDown={turun}
        onPointerMove={gerak}
        onPointerUp={angkat}
        onPointerCancel={angkat}
        onClick={klikLatar}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={gambar}
          key={`${album.slug}-${i}`}
          src={kecil(foto.gambar, 1280)}
          alt={foto.label}
          draggable={false}
          data-arah={arah}
          style={{ "--arah": arah } as CSSProperties}
          className="penampil-gambar max-h-full max-w-full select-none object-contain"
        />
        {n > 1 && (
          <>
            <button type="button" onClick={() => geser(-1)} aria-label={teks.sebelum}
              className="penampil-tombol penampil-panah absolute left-3 hidden h-12 w-12 place-items-center rounded-full text-[22px] md:grid">←</button>
            <button type="button" onClick={() => geser(1)} aria-label={teks.sesudah}
              className="penampil-tombol penampil-panah absolute right-3 hidden h-12 w-12 place-items-center rounded-full text-[22px] md:grid">→</button>
          </>
        )}
      </div>

      <footer className="relative z-10 px-4 pb-4 md:px-6">
        <p className="mx-auto flex max-w-3xl items-start justify-center gap-2.5 text-center text-[14px] leading-relaxed text-white/90">
          <span className="mt-0.5 shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold tracking-[0.12em] uppercase">
            {teks.jenis(foto.jenis)}
          </span>
          <span className="min-w-0">{foto.label}</span>
          <span className="tnum shrink-0 text-white/55 sm:hidden">
            {i + 1}/{n}
          </span>
        </p>
        {n > 1 && (
          <ol ref={pita} className="penampil-pita tanpa-scrollbar mx-auto mt-3 flex max-w-5xl gap-1.5 overflow-x-auto px-[45%] py-2">
            {album.foto.map((f, k) => (
              <li key={k} className="shrink-0">
                <button type="button" onClick={() => ke(k, k > i ? 1 : -1)} aria-label={`${k + 1}. ${f.label}`}
                  aria-current={k === i ? "true" : undefined}
                  className="penampil-jempol block h-12 w-[72px] overflow-hidden rounded-[var(--r-1)] md:h-14 md:w-20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={kecil(f.gambar, 320)} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
          </ol>
        )}
        {folder && (
          <p className="mt-1 text-center md:hidden">
            <a href={folder} target="_blank" rel="noreferrer" className="text-[12.5px] text-white/65 underline underline-offset-2">
              {teks.folder} ↗
            </a>
          </p>
        )}
      </footer>
    </div>
  );
}
