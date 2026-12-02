"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download, ExternalLink, Maximize2, Minimize2, Share2, ZoomIn, ZoomOut } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { BukuNewsletter, type KendaliBuku } from "@/components/newsletter-buku";
import { catatJejak, catatPosisi, posisiTersimpan, TEKS_NEWSLETTER } from "@/lib/teks-newsletter";

type Tetangga = { slug: string; label: string } | null;

/** Mode bingkai: pratinjau PDF menyesuaikan halaman ke lebar bingkai,
    jadi melebarkan bingkai = memperbesar isi. */
const LEBAR = ["640px", "820px", "1040px", "100%"] as const;
/** Mode buku: faktor terhadap ukuran "pas layar". */
const SKALA_BUKU = [0.8, 1, 1.25, 1.6] as const;
const LABEL_ZOOM = ["80%", "100%", "125%", "160%"] as const;
const LABEL_ZOOM_BINGKAI = ["80%", "100%", "125%", "Max"] as const;

/**
 * RUANG BACA newsletter (2026-12-02).
 *
 * Mode utama = FLIPBOOK 3D (components/newsletter-buku): PDF dirender pdf.js
 * dan dibalik dengan page-flip. Bila PDF tak bisa dibuka, ruang baca jatuh
 * ke MODE BINGKAI: pratinjau Google Drive / PDF di <iframe>, atau poster
 * dengan tombol buka & unduh (PDF dasbor tidak diunduh diam-diam).
 *
 * - Bilah alat menempel: terbitan lebih lama/baru, ‹ › halaman, "Hal. 4–5 /
 *   17" + bilah kemajuan, perbesar/perkecil, layar penuh, bagikan, unduh.
 *   Begitu ruang baca memenuhi layar, navbar situs disingkirkan
 *   (data-navbar-sembunyi) supaya seluruh tinggi layar dipakai membaca.
 * - Penggeser halaman di bawah buku untuk melompat.
 * - Pintasan: ← → balik halaman, Shift+← → terbitan lain, Home/End,
 *   F layar penuh, Esc keluar.
 * - Jejak baca (localStorage): halaman terakhir per terbitan → buku dibuka
 *   lagi di halaman itu, dan kapsul "Lanjutkan membaca" di daftar.
 */
export function PembacaNewsletter({
  slug, label, judul, sampul, sematan, unduh, pdfBuku, ukuran, halaman, lebihLama, lebihBaru, locale,
}: {
  slug: string;
  label: string;
  judul: string;
  sampul: string | null;
  sematan: string | null;
  unduh: string | null;
  /** PDF asal-sama (proksi Range) untuk flipbook; null → mode bingkai. */
  pdfBuku: string | null;
  ukuran: string | null;
  halaman: number | null;
  lebihLama: Tetangga;
  lebihBaru: Tetangga;
  locale: "id" | "en";
}) {
  const t = TEKS_NEWSLETTER[locale];
  const router = useRouter();
  const ruang = useRef<HTMLElement>(null);
  const kendali = useRef<KendaliBuku | null>(null);
  const [mode, setMode] = useState<"buku" | "bingkai">(pdfBuku ? "buku" : "bingkai");
  const [gagalBuku, setGagalBuku] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [penuh, setPenuh] = useState(false);
  /* Mode fokus = cadangan layar penuh untuk peramban tanpa Fullscreen API
     elemen (Safari iPhone): ruang baca menutup seluruh jendela. */
  const [fokus, setFokus] = useState(false);
  const [sumber, setSumber] = useState<string | null>(sematan);
  const [muat, setMuat] = useState(Boolean(sematan));
  const [lambat, setLambat] = useState(false);
  const [disalin, setDisalin] = useState(false);
  /* Posisi buku. `mulai` dibaca sekali dari localStorage (tidak dirender ke
     markah, jadi tidak memicu beda hidrasi). */
  const [mulai] = useState(() => (typeof window === "undefined" ? 0 : posisiTersimpan(slug)));
  const [kini, setKini] = useState({ i: 0, total: halaman ?? 0, potret: false, siap: false });
  const [lanjut, setLanjut] = useState<number | null>(null);

  useEffect(() => catatJejak(slug, label), [slug, label]);

  /* Bingkai belum selesai dimuat setelah 10 detik → tawarkan tab baru. */
  useEffect(() => {
    if (mode !== "bingkai" || !muat) return;
    const id = window.setTimeout(() => setLambat(true), 10000);
    return () => window.clearTimeout(id);
  }, [mode, muat, sumber]);

  /* Navbar situs menyingkir selama ruang baca memenuhi layar. */
  useEffect(() => {
    const el = ruang.current;
    if (!el) return;
    const cek = () => {
      const r = el.getBoundingClientRect();
      const sembunyi = r.top <= 76 && r.bottom > window.innerHeight * 0.55;
      if (sembunyi) document.documentElement.dataset.navbarSembunyi = "";
      else delete document.documentElement.dataset.navbarSembunyi;
    };
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    window.addEventListener("resize", cek);
    return () => {
      window.removeEventListener("scroll", cek);
      window.removeEventListener("resize", cek);
      delete document.documentElement.dataset.navbarSembunyi;
    };
  }, []);

  useEffect(() => {
    const ubah = () => setPenuh(document.fullscreenElement === ruang.current);
    document.addEventListener("fullscreenchange", ubah);
    return () => document.removeEventListener("fullscreenchange", ubah);
  }, []);

  /* Mode fokus mengunci gulir halaman di belakangnya. */
  useEffect(() => {
    if (!fokus) return;
    document.documentElement.dataset.nlFokus = "";
    return () => {
      delete document.documentElement.dataset.nlFokus;
    };
  }, [fokus]);

  /* Kapsul "Melanjutkan dari hal. N" hilang sendiri. */
  useEffect(() => {
    if (lanjut === null) return;
    const id = window.setTimeout(() => setLanjut(null), 6000);
    return () => window.clearTimeout(id);
  }, [lanjut]);

  const layarPenuh = useCallback(() => {
    const el = ruang.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    if (fokus) {
      setFokus(false);
      return;
    }
    if (document.fullscreenEnabled && el.requestFullscreen) {
      el.requestFullscreen().catch(() => setFokus(true));
    } else {
      setFokus(true);
    }
  }, [fokus]);

  const bagikan = useCallback(async () => {
    const url = window.location.href.split("#")[0];
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: judul, url });
      } catch {
        /* dibatalkan → jangan salin diam-diam */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setDisalin(true);
      window.setTimeout(() => setDisalin(false), 2200);
    } catch {
      window.prompt(t.bagikan, url);
    }
  }, [judul, t.bagikan]);

  const buku = mode === "buku";

  /* Pintasan papan ketik. Tidak aktif saat mengetik atau memakai pengubah. */
  useEffect(() => {
    const keTerbitan = (s: Tetangga) => s && router.push(`/newsletter/${s.slug}#read`);
    const tekan = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && (el as HTMLInputElement).type !== "range")) return;
      if (document.querySelector("dialog[open]")) return;
      const k = kendali.current;
      if (e.key === "ArrowLeft") {
        if (buku && k && !e.shiftKey) k.mundur();
        else if (lebihLama) keTerbitan(lebihLama);
        else return;
      } else if (e.key === "ArrowRight") {
        if (buku && k && !e.shiftKey) k.maju();
        else if (lebihBaru) keTerbitan(lebihBaru);
        else return;
      } else if (e.key === "Home" && buku && k) k.ke(0);
      else if (e.key === "End" && buku && k) k.ke(9999);
      else if (e.key === "f" || e.key === "F") layarPenuh();
      else if (e.key === "Escape" && fokus) setFokus(false);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [lebihLama, lebihBaru, router, layarPenuh, fokus, buku]);

  const bacaDiSini = () => {
    if (!unduh) return;
    setSumber(`${unduh}#view=FitH`);
    setMuat(true);
    setLambat(false);
  };

  const keBingkai = useCallback(() => {
    setMode("bingkai");
    setGagalBuku(true);
    setZoom(1);
  }, []);

  const onUbah = useCallback((i: number, total: number, potret: boolean) => {
    setKini({ i, total, potret, siap: true });
    catatPosisi(slug, i);
  }, [slug]);
  const onSiap = useCallback((_total: number, awal: number) => {
    if (awal > 0) setLanjut(awal);
  }, []);

  const pasangKendali = useCallback((k: KendaliBuku | null) => {
    kendali.current = k;
  }, []);

  const besar = penuh || fokus;
  /* Halaman yang tampil: sampul sendiri, lalu pasangan (2–3, 4–5, …). */
  const teksHal = (() => {
    const { i, total, potret } = kini;
    if (!total) return halaman ? t.hal(halaman) : "";
    if (potret || i === 0 || i >= total - 1) return t.halKe(String(Math.min(i + 1, total)), total);
    const kiri = i % 2 === 0 ? i - 1 : i;
    return t.halKe(`${kiri + 1}–${Math.min(kiri + 2, total)}`, total);
  })();
  const kemajuan = kini.total ? Math.min(1, (kini.i + (kini.potret || kini.i === 0 ? 1 : 2)) / kini.total) : 0;
  const labelZoom = buku ? LABEL_ZOOM : LABEL_ZOOM_BINGKAI;

  return (
    <section id="read" ref={ruang} className="nl-ruang" data-fokus={fokus ? "" : undefined} data-mode={mode} aria-label={judul}>
      {/* ── Bilah alat ── */}
      <div className="nl-alat" role="toolbar" aria-label={t.alatBaca}>
        {lebihLama ? (
          <Link href={`/newsletter/${lebihLama.slug}#read`} className="nl-alat-tombol nl-alat-terbitan" title={`${t.sebelumnya}: ${lebihLama.label} (Shift ←)`}>
            <ChevronsLeft aria-hidden size={18} /><span className="nl-alat-teks">{t.sebelumnya}</span>
          </Link>
        ) : <span className="nl-alat-tombol nl-alat-terbitan" aria-hidden data-mati=""><ChevronsLeft size={18} /></span>}

        {buku && (
          <button type="button" className="nl-alat-tombol nl-alat-balik" onClick={() => kendali.current?.mundur()} disabled={!kini.siap || kini.i === 0} aria-label={t.mundur} title={`${t.mundur} (←)`}>
            <ChevronLeft aria-hidden size={20} />
          </button>
        )}

        <div className="nl-alat-judul">
          <b>{label}</b>
          <span className="tnum">{buku ? teksHal || "…" : halaman ? t.hal(halaman) : ""}</span>
        </div>

        {buku && (
          <button type="button" className="nl-alat-tombol nl-alat-balik" onClick={() => kendali.current?.maju()} disabled={!kini.siap || kini.i >= kini.total - 1} aria-label={t.maju} title={`${t.maju} (→)`}>
            <ChevronRight aria-hidden size={20} />
          </button>
        )}

        <div className="nl-alat-grup">
          {(buku || sumber) && (
            <span className="nl-alat-zoom">
              <button type="button" className="nl-alat-tombol" onClick={() => setZoom((z) => Math.max(0, z - 1))} disabled={zoom === 0} aria-label={t.perkecil} title={t.perkecil}>
                <ZoomOut aria-hidden size={17} />
              </button>
              <span className="nl-alat-skala tnum" aria-live="polite">{labelZoom[zoom]}</span>
              <button type="button" className="nl-alat-tombol" onClick={() => setZoom((z) => Math.min(LEBAR.length - 1, z + 1))} disabled={zoom === LEBAR.length - 1} aria-label={t.perbesar} title={t.perbesar}>
                <ZoomIn aria-hidden size={17} />
              </button>
            </span>
          )}
          <button type="button" className="nl-alat-tombol" onClick={layarPenuh} aria-pressed={besar} aria-label={besar ? t.keluarPenuh : t.layarPenuh} title={`${besar ? t.keluarPenuh : t.layarPenuh} (F)`}>
            {besar ? <Minimize2 aria-hidden size={17} /> : <Maximize2 aria-hidden size={17} />}
          </button>
          <button type="button" className="nl-alat-tombol" onClick={bagikan} aria-label={t.bagikan} title={t.bagikan}>
            {disalin ? <Check aria-hidden size={17} /> : <Share2 aria-hidden size={17} />}
          </button>
          {unduh && (
            <a href={unduh} target="_blank" rel="noopener noreferrer" className="nl-alat-tombol nl-alat-sembunyi-hp" aria-label={t.unduh} title={`${t.unduh}${ukuran ? ` · ${ukuran}` : ""}`}>
              <Download aria-hidden size={17} />
            </a>
          )}
          {lebihBaru ? (
            <Link href={`/newsletter/${lebihBaru.slug}#read`} className="nl-alat-tombol nl-alat-terbitan" title={`${t.berikutnya}: ${lebihBaru.label} (Shift →)`}>
              <span className="nl-alat-teks">{t.berikutnya}</span><ChevronsRight aria-hidden size={18} />
            </Link>
          ) : <span className="nl-alat-tombol nl-alat-terbitan" aria-hidden data-mati=""><ChevronsRight size={18} /></span>}
        </div>
        {buku && <span aria-hidden className="nl-kemajuan" style={{ transform: `scaleX(${kemajuan})` }} />}
        <span role="status" className="nl-salin" data-tampil={disalin || lanjut !== null ? "" : undefined}>
          {disalin ? t.disalin : lanjut !== null ? (
            <>
              {t.lanjutDari(lanjut + 1)} ·{" "}
              <button type="button" className="underline" onClick={() => { kendali.current?.ke(0); setLanjut(null); }}>{t.dariAwal}</button>
            </>
          ) : null}
        </span>
      </div>

      {gagalBuku && <p className="nl-catatan" role="status">{t.gagalBuku}</p>}

      {/* ── Lembar baca ── */}
      {buku && pdfBuku ? (
        <>
          <BukuNewsletter src={pdfBuku} sampul={sampul} judul={judul} mulai={mulai}
            zoom={SKALA_BUKU[zoom]} ukurUlang={`${penuh}-${fokus}`} onKendali={pasangKendali}
            onUbah={onUbah} onSiap={onSiap} onGagal={keBingkai} />
          {!kini.siap && (
            <p className="nl-memuat-buku" role="status"><span className="nl-putar" />{t.membukaBuku}</p>
          )}
          {kini.siap && kini.total > 2 && (
            <label className="nl-penggeser">
              <span>{t.halamanBuku}</span>
              <input type="range" min={1} max={kini.total} value={Math.min(kini.i + 1, kini.total)}
                onChange={(e) => kendali.current?.ke(Number(e.target.value) - 1)} aria-valuetext={teksHal} />
              <span className="tnum">{teksHal}</span>
            </label>
          )}
        </>
      ) : (
      <div className="nl-layar" data-zoom={zoom} style={{ ["--lebar-baca" as string]: LEBAR[zoom] }}>
        {sumber ? (
          <div className="nl-lembar">
            {muat && (
              <div className="nl-memuat">
                {sampul && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={sampul} alt="" />
                )}
                <span className="nl-memuat-kapsul" role="status">
                  <span className="nl-putar" />{t.memuat}
                </span>
                {lambat && unduh && (
                  <a href={unduh} target="_blank" rel="noopener noreferrer" className="nl-lambat">{t.lambat} ↗</a>
                )}
              </div>
            )}
            <iframe key={sumber} src={sumber} title={judul} allow="fullscreen" allowFullScreen
              onLoad={() => setMuat(false)} className="nl-bingkai" />
          </div>
        ) : unduh ? (
          <div className="nl-poster">
            <span className="nl-poster-sampul">
              {sampul && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={sampul} alt="" />
              )}
            </span>
            <div className="nl-poster-teks">
              <p className="font-serif text-[22px] leading-snug text-[var(--ink)] md:text-[26px]">{judul}</p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--ink-muted)]">
                <span className="nl-hanya-lebar">{t.berkasLead}</span>
                <span className="nl-hanya-hp">{t.ponselLead}</span>
              </p>
              {ukuran && <p className="nl-ukuran">{t.berkasBesar(ukuran)}</p>}
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button type="button" onClick={bacaDiSini} className="tombol tombol-navy nl-hanya-lebar">
                  {t.bacaDiSini}{ukuran ? <span className="font-normal opacity-75">· {ukuran}</span> : null}
                  <span aria-hidden className="elektron"><span>↓</span></span>
                </button>
                <a href={unduh} target="_blank" rel="noopener noreferrer" className="tombol tombol-navy nl-hanya-hp">
                  {t.bukaPdf}<span aria-hidden className="elektron"><span className="ke-luar">↗</span></span>
                </a>
                <a href={unduh} target="_blank" rel="noopener noreferrer" download className="tombol tombol-garis">
                  {t.unduh}<span aria-hidden className="elektron"><Download size={15} /></span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="nl-poster nl-poster-kosong">
            <span className="nl-poster-sampul">
              {sampul && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={sampul} alt="" />
              )}
            </span>
            <div className="nl-poster-teks">
              <p className="font-serif text-[22px] leading-snug text-[var(--ink)]">{t.kosong}</p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--ink-muted)]">{t.kosongLead}</p>
              <Link href="/newsletter" className="tombol tombol-garis mt-5">
                {t.semua}<span aria-hidden className="elektron"><span>→</span></span>
              </Link>
            </div>
          </div>
        )}
      </div>
      )}

      <p className="nl-pintasan" aria-hidden>
        <span>{t.pintasan}</span>
        {(buku ? t.pintasanIsi : t.pintasanIsi.slice(1)).map(([k, v]) => (
          <span key={k}><kbd>{k}</kbd> {v}</span>
        ))}
        {unduh && (
          <a href={unduh} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-[var(--teal)] hover:underline">
            {t.bukaTab} <ExternalLink size={13} aria-hidden />
          </a>
        )}
      </p>
    </section>
  );
}
