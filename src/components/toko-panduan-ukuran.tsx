"use client";

import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { gambarDashboard } from "@/lib/dashboard-event";
import { Ikon } from "./akun-ikon";

/**
 * Panduan ukuran DI DALAM panel merch (2026-12-02) — dulu membuka tab baru.
 *
 * Lembar di atas detail produk: gambar bisa diperbesar (roda tetikus di titik
 * kursor, cubit dua jari, ketuk dua kali, tombol + / −) dan digeser saat
 * diperbesar. Ukuran yang sedang dipilih tampil sebagai chip yang menyala —
 * dan chip-nya bisa ditekan untuk memilih ukuran langsung dari sini.
 * PDF ditanam apa adanya (penampil PDF peramban).
 */
const MIN = 1;
const MAKS = 4;
const batas = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function PanduanUkuran({
  url,
  nama,
  ukuran,
  dipilih,
  onPilih,
  onTutup,
  en,
}: {
  url: string;
  nama: string;
  ukuran: string[];
  dipilih: string | null;
  onPilih: (u: string) => void;
  onTutup: () => void;
  en: boolean;
}) {
  const pdf = /\.pdf($|[?#])/i.test(url);
  const bingkai = useRef<HTMLDivElement>(null);
  const tutupRef = useRef<HTMLButtonElement>(null);
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 });
  const [muat, setMuat] = useState<"muat" | "siap" | "gagal">(pdf ? "siap" : "muat");
  const jari = useRef(new Map<number, { x: number; y: number }>());
  const awalCubit = useRef<{ jarak: number; s: number } | null>(null);
  const seret = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const ketukTerakhir = useRef(0);
  const [sentuh, setSentuh] = useState(false);

  /* Esc menutup lembar ini saja, bukan panel merch di bawahnya. */
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onTutup();
    };
    document.addEventListener("keydown", t, true);
    tutupRef.current?.focus({ preventScroll: true });
    return () => document.removeEventListener("keydown", t, true);
  }, [onTutup]);

  /** Perbesar ke `s` dengan titik (px, py) — relatif pusat bingkai — tetap di tempatnya. */
  const zoomKe = (s: number, px = 0, py = 0) =>
    setZ((l) => {
      const sb = batas(s, MIN, MAKS);
      if (sb === 1) return { s: 1, x: 0, y: 0 };
      const k = sb / l.s;
      return jepit({ s: sb, x: px - (px - l.x) * k, y: py - (py - l.y) * k });
    });

  /** Jangan sampai gambar digeser keluar bingkai. */
  const jepit = (v: { s: number; x: number; y: number }) => {
    const b = bingkai.current?.getBoundingClientRect();
    if (!b) return v;
    const mx = ((v.s - 1) * b.width) / 2;
    const my = ((v.s - 1) * b.height) / 2;
    return { s: v.s, x: batas(v.x, -mx, mx), y: batas(v.y, -my, my) };
  };

  const titikPusat = (cx: number, cy: number) => {
    const b = bingkai.current!.getBoundingClientRect();
    return { px: cx - b.left - b.width / 2, py: cy - b.top - b.height / 2 };
  };

  /* Roda: zoom di titik kursor. Pendengar non-pasif supaya bisa preventDefault. */
  useEffect(() => {
    const el = bingkai.current;
    if (!el || pdf) return;
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      const { px, py } = titikPusat(e.clientX, e.clientY);
      setZ((l) => {
        const sb = batas(l.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), MIN, MAKS);
        if (sb === 1) return { s: 1, x: 0, y: 0 };
        const k = sb / l.s;
        return jepit({ s: sb, x: px - (px - l.x) * k, y: py - (py - l.y) * k });
      });
    };
    el.addEventListener("wheel", roda, { passive: false });
    return () => el.removeEventListener("wheel", roda);
  }, [pdf]);

  const turun = (e: PE<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setSentuh(true);
    jari.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (jari.current.size === 2) {
      const [a, b] = [...jari.current.values()];
      awalCubit.current = { jarak: Math.hypot(a.x - b.x, a.y - b.y), s: z.s };
      seret.current = null;
    } else {
      seret.current = { x: e.clientX, y: e.clientY, ox: z.x, oy: z.y };
      const kini = Date.now();
      if (kini - ketukTerakhir.current < 300) {
        const { px, py } = titikPusat(e.clientX, e.clientY);
        zoomKe(z.s > 1 ? 1 : 2.5, px, py);
        ketukTerakhir.current = 0;
      } else ketukTerakhir.current = kini;
    }
  };
  const gerak = (e: PE<HTMLDivElement>) => {
    if (!jari.current.has(e.pointerId)) return;
    jari.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (jari.current.size === 2 && awalCubit.current) {
      const [a, b] = [...jari.current.values()];
      const jarak = Math.hypot(a.x - b.x, a.y - b.y);
      const { px, py } = titikPusat((a.x + b.x) / 2, (a.y + b.y) / 2);
      zoomKe(awalCubit.current.s * (jarak / awalCubit.current.jarak), px, py);
    } else if (seret.current && z.s > 1) {
      const d = seret.current;
      setZ((l) => jepit({ s: l.s, x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }));
    }
  };
  const naik = (e: PE<HTMLDivElement>) => {
    jari.current.delete(e.pointerId);
    if (jari.current.size < 2) awalCubit.current = null;
    if (jari.current.size === 0) {
      seret.current = null;
      setSentuh(false);
    }
  };

  const T = en
    ? { judul: "Size guide", tutup: "Close size guide", perbesar: "Zoom in", perkecil: "Zoom out", ulang: "Reset zoom", petunjuk: "Scroll, pinch or double-tap to zoom", gagal: "The size guide couldn't be loaded.", buka: "Open in a new tab", pilih: "Your size", belum: "Tap a size to choose it" }
    : { judul: "Panduan ukuran", tutup: "Tutup panduan ukuran", perbesar: "Perbesar", perkecil: "Perkecil", ulang: "Ukuran semula", petunjuk: "Gulir, cubit, atau ketuk dua kali untuk memperbesar", gagal: "Panduan ukuran gagal dimuat.", buka: "Buka di tab baru", pilih: "Ukuran Anda", belum: "Ketuk ukuran untuk memilihnya" };

  return (
    <div className="toko-panduan" role="dialog" aria-modal="true" aria-label={`${T.judul} — ${nama}`}>
      <div className="toko-panduan-kepala">
        <div className="min-w-0">
          <p className="eyebrow">{T.judul}</p>
          <p className="truncate font-serif text-[18px] leading-tight text-[var(--ink)]">{nama}</p>
        </div>
        <button ref={tutupRef} type="button" className="merch-tutup" aria-label={T.tutup} onClick={onTutup}>
          <Ikon nama="silang" className="h-4 w-4" />
        </button>
      </div>

      {pdf ? (
        <div className="toko-panduan-bingkai">
          <iframe src={url} title={T.judul} className="h-full w-full border-0" />
        </div>
      ) : (
        <div
          ref={bingkai}
          className={`toko-panduan-bingkai is-gambar ${z.s > 1 ? "is-besar" : ""}`}
          onPointerDown={turun}
          onPointerMove={gerak}
          onPointerUp={naik}
          onPointerCancel={naik}
        >
          {muat === "muat" && <span className="akun-putar absolute" aria-hidden />}
          {muat === "gagal" ? (
            <p className="px-6 text-center text-[13px] text-[var(--ink-muted)]">{T.gagal}</p>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={gambarDashboard(url, 1280)}
              alt={`${T.judul} ${nama}`}
              draggable={false}
              onLoad={() => setMuat("siap")}
              onError={() => setMuat("gagal")}
              style={{ transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})` }}
              className={sentuh ? "" : "is-halus"}
            />
          )}
          {muat === "siap" && z.s === 1 && <span className="toko-panduan-petunjuk">{T.petunjuk}</span>}
          <div className="toko-panduan-zoom" onPointerDown={(e) => e.stopPropagation()}>
            <button type="button" aria-label={T.perkecil} disabled={z.s <= MIN} onClick={() => zoomKe(z.s / 1.5)}><Ikon nama="perkecil" className="h-4 w-4" /></button>
            <span className="tnum" aria-live="polite">{Math.round(z.s * 100)}%</span>
            <button type="button" aria-label={T.perbesar} disabled={z.s >= MAKS} onClick={() => zoomKe(z.s * 1.5)}><Ikon nama="perbesar" className="h-4 w-4" /></button>
            {z.s > 1 && <button type="button" aria-label={T.ulang} onClick={() => setZ({ s: 1, x: 0, y: 0 })}><Ikon nama="ulang" className="h-4 w-4" /></button>}
          </div>
        </div>
      )}

      <div className="toko-panduan-kaki">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-bold text-[var(--ink-muted)]">{dipilih ? T.pilih : T.belum}</p>
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--teal)]">
            {T.buka} <Ikon nama="keluar-situs" className="h-3 w-3" />
          </a>
        </div>
        {ukuran.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ukuran.map((u) => (
              <button key={u} type="button" aria-pressed={dipilih === u} onClick={() => onPilih(u)} className={`merch-ukuran ${dipilih === u ? "is-aktif" : ""}`}>
                {u}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
