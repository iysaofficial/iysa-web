"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { gambarDashboard } from "@/lib/dashboard-event";

/**
 * Penampil foto halaman seri (2026-12-01).
 *
 * Foto di halaman seri (poster panggung, kilas balik, sampul perjalanan) tidak
 * lagi langsung melempar ke halaman edisi: klik membuka penampil ini dulu.
 * Halaman edisi tetap satu klik lagi lewat ajakan "Lihat detail edisi".
 *
 *  - panggung: foto utuh di atas salinannya yang sangat buram (warna acara
 *    memenuhi layar), ‹ › di sisi, penghitung "04 / 29";
 *  - panel edisi: tahun besar, edisi ke-n + status, tanggal, moda & tempat,
 *    keterangan foto, lompat antartahun, ajakan ke halaman edisi;
 *  - pita jempol berkelompok per tahun, foto aktif selalu di tengah;
 *  - ←/→, Home/End, Esc; sapuan jari kiri/kanan ganti foto, ke bawah menutup;
 *  - foto tetangga dimuat lebih dulu; gulir halaman dikunci, fokus terjebak.
 *
 * Gerak ganti foto hanya translate + scale (tanpa opacity).
 */
export type FotoPenampil = { gambar: string; label: string | null; tahun: string };
export type InfoEdisiPenampil = {
  tahun: string;
  ke: number;
  status: "terbuka" | "akan" | "selesai";
  rentang: string | null;
  tempat: string | null;
  moda: string | null;
};

const PERISTIWA = "seri:buka-foto";

/** Pemicu: bungkus foto apa pun di halaman seri. */
export function BukaFoto({ gambar, className, label, children, style }: { gambar: string; className?: string; label: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      className={`tombol-polos ${className ?? ""}`}
      style={style}
      onClick={() => window.dispatchEvent(new CustomEvent(PERISTIWA, { detail: gambar }))}
    >
      {children}
    </button>
  );
}

export function SeriPenampil({
  foto, edisi, akronim, slug, locale,
}: {
  foto: FotoPenampil[];
  edisi: InfoEdisiPenampil[];
  akronim: string;
  slug: string;
  locale: string;
}) {
  const en = locale === "en";
  const [i, setI] = useState<number | null>(null);
  const [arah, setArah] = useState(0);
  const n = foto.length;

  useEffect(() => {
    const buka = (e: Event) => {
      const g = (e as CustomEvent<string>).detail;
      const k = foto.findIndex((f) => f.gambar === g);
      if (k >= 0) {
        setArah(0);
        setI(k);
      }
    };
    window.addEventListener(PERISTIWA, buka);
    return () => window.removeEventListener(PERISTIWA, buka);
  }, [foto]);

  const ke = useCallback((k: number, a: number) => {
    setArah(a);
    setI(Math.max(0, Math.min(n - 1, k)));
  }, [n]);
  const geser = useCallback((d: number) => setI((x) => {
    if (x === null) return x;
    const k = (x + d + n) % n;
    setArah(d);
    return k;
  }), [n]);
  const tutup = useCallback(() => setI(null), []);

  if (i === null || !foto[i]) return null;
  return <Modal foto={foto} i={i} arah={arah} ke={ke} geser={geser} tutup={tutup} edisi={edisi} akronim={akronim} slug={slug} en={en} />;
}

function Modal({
  foto, i, arah, ke, geser, tutup, edisi, akronim, slug, en,
}: {
  foto: FotoPenampil[];
  i: number;
  arah: number;
  ke: (k: number, a: number) => void;
  geser: (d: number) => void;
  tutup: () => void;
  edisi: InfoEdisiPenampil[];
  akronim: string;
  slug: string;
  en: boolean;
}) {
  const f = foto[i];
  const n = foto.length;
  const akar = useRef<HTMLDivElement>(null);
  const tombolTutup = useRef<HTMLButtonElement>(null);
  const pita = useRef<HTMLDivElement>(null);
  const seret = useRef<{ x: number; y: number; t: number } | null>(null);
  const [tarik, setTarik] = useState({ dx: 0, dy: 0 });

  const info = edisi.find((e) => e.tahun === f.tahun) ?? null;
  const tahunList = useMemo(() => {
    const m = new Map<string, number>();
    foto.forEach((x, k) => { if (!m.has(x.tahun)) m.set(x.tahun, k); });
    return [...m.entries()].map(([tahun, awal]) => ({ tahun, awal, jumlah: foto.filter((x) => x.tahun === tahun).length }));
  }, [foto]);
  const keDalamTahun = foto.slice(0, i + 1).filter((x) => x.tahun === f.tahun).length;
  const jumlahTahun = tahunList.find((t) => t.tahun === f.tahun)?.jumlah ?? 1;
  const STATUS = { terbuka: en ? "Registration open" : "Pendaftaran dibuka", akan: en ? "Upcoming" : "Akan datang", selesai: en ? "Completed" : "Selesai" };

  /* Kunci gulir + fokus masuk; kembalikan saat ditutup. */
  useEffect(() => {
    const asal = document.activeElement as HTMLElement | null;
    tombolTutup.current?.focus({ preventScroll: true });
    const bilah = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = `${bilah}px`;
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
        const bisa = [...akar.current.querySelectorAll<HTMLElement>("button, a[href]")].filter((el) => el.offsetParent !== null);
        if (!bisa.length) return;
        const [awal, akhir] = [bisa[0], bisa[bisa.length - 1]];
        if (e.shiftKey && document.activeElement === awal) { e.preventDefault(); akhir.focus(); }
        else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
      }
    };
    window.addEventListener("keydown", kunci);
    return () => window.removeEventListener("keydown", kunci);
  }, [geser, ke, tutup, n]);

  /* Jempol aktif ke tengah + muat tetangga lebih dulu. */
  useEffect(() => {
    const el = pita.current?.querySelector<HTMLElement>(`[data-k="${i}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    for (const d of [1, -1, 2]) {
      const x = foto[(i + d + n) % n];
      if (x) new Image().src = gambarDashboard(x.gambar, 1280);
    }
  }, [i, foto, n]);

  return (
    <div ref={akar} role="dialog" aria-modal="true" aria-label={`${akronim} ${f.tahun}`} className="seri-penampil" data-lenis-prevent>
      {/* Suasana: foto yang sama, sangat buram, memenuhi layar. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img aria-hidden alt="" src={gambarDashboard(f.gambar, 320)} className="seri-penampil-suasana" />
      <div aria-hidden className="seri-penampil-tirai" onClick={tutup} />

      <div className="seri-penampil-tata">
        {/* ── Panggung foto ── */}
        <div
          className="seri-penampil-panggung"
          onPointerDown={(e) => { if (e.button === 0) seret.current = { x: e.clientX, y: e.clientY, t: Date.now() }; }}
          onPointerMove={(e) => { const s = seret.current; if (s) setTarik({ dx: e.clientX - s.x, dy: Math.max(0, e.clientY - s.y) }); }}
          onPointerUp={() => {
            const s = seret.current;
            seret.current = null;
            if (!s) return;
            const cepat = Date.now() - s.t < 250;
            if (tarik.dy > 110 && tarik.dy > Math.abs(tarik.dx)) tutup();
            else if (Math.abs(tarik.dx) > (cepat ? 30 : 80)) geser(tarik.dx < 0 ? 1 : -1);
            setTarik({ dx: 0, dy: 0 });
          }}
          onPointerCancel={() => { seret.current = null; setTarik({ dx: 0, dy: 0 }); }}
        >
          <p className="seri-penampil-hitung tnum" aria-live="polite">
            {String(i + 1).padStart(2, "0")}<span> / {String(n).padStart(2, "0")}</span>
          </p>
          <span aria-hidden className="seri-penampil-kemajuan"><span style={{ transform: `scaleX(${(i + 1) / n})` }} /></span>

          <figure className="seri-penampil-bingkai" style={{ translate: `${tarik.dx}px ${tarik.dy}px`, scale: tarik.dy ? String(1 - Math.min(0.15, tarik.dy / 1500)) : undefined }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={f.gambar}
              src={gambarDashboard(f.gambar, 1280)}
              alt={f.label ?? `${akronim} ${f.tahun}`}
              draggable={false}
              className="seri-penampil-foto"
              data-arah={arah > 0 ? "kanan" : arah < 0 ? "kiri" : "buka"}
            />
          </figure>

          {n > 1 && (
            <>
              <button type="button" onClick={() => geser(-1)} aria-label={en ? "Previous photo" : "Foto sebelumnya"} className="seri-penampil-panah is-kiri">‹</button>
              <button type="button" onClick={() => geser(1)} aria-label={en ? "Next photo" : "Foto berikutnya"} className="seri-penampil-panah is-kanan">›</button>
            </>
          )}
        </div>

        {/* ── Panel edisi ── */}
        <aside className="seri-penampil-panel">
          <div className="flex items-start justify-between gap-3">
            <p className="eyebrow">
              {info ? `${en ? `Edition ${info.ke}` : `Edisi ke-${info.ke}`} · ${STATUS[info.status]}` : akronim}
            </p>
            <button ref={tombolTutup} type="button" onClick={tutup} aria-label={en ? "Close" : "Tutup"} className="seri-penampil-tutup">✕</button>
          </div>
          <p className="mt-1 font-serif text-[clamp(2rem,1.6rem+1.6vw,2.9rem)] leading-none text-[var(--ink)]">
            {akronim} <span className="tnum text-[var(--teal)]">{f.tahun}</span>
          </p>
          {info && (info.rentang || info.tempat || info.moda) && (
            <dl className="seri-penampil-fakta">
              {info.rentang && <div><dt>{en ? "Dates" : "Tanggal"}</dt><dd className="tnum">{info.rentang}</dd></div>}
              {(info.moda || info.tempat) && <div><dt>{en ? "Venue" : "Pelaksanaan"}</dt><dd>{[info.moda, info.tempat].filter(Boolean).join(" · ")}</dd></div>}
            </dl>
          )}

          <figure className="seri-penampil-keterangan">
            <span className="tnum">{en ? `Photo ${keDalamTahun} of ${jumlahTahun} from ${f.tahun}` : `Foto ${keDalamTahun} dari ${jumlahTahun} · ${f.tahun}`}</span>
            <figcaption>{f.label?.split("\n")[0] ?? (en ? `Documentation of ${akronim} ${f.tahun}` : `Dokumentasi ${akronim} ${f.tahun}`)}</figcaption>
          </figure>

          {tahunList.length > 1 && (
            <div className="seri-penampil-lompat mt-5">
              <p className="eyebrow mb-2">{en ? "Jump to year" : "Lompat ke tahun"}</p>
              <div className="flex flex-wrap gap-1.5">
                {tahunList.map((t) => (
                  <button key={t.tahun} type="button" onClick={() => ke(t.awal, t.awal > i ? 1 : -1)}
                    aria-pressed={t.tahun === f.tahun} className={`seri-penampil-tahun ${t.tahun === f.tahun ? "is-aktif" : ""}`}>
                    <span className="tnum">{t.tahun}</span><small className="tnum">{t.jumlah}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto flex flex-col gap-2 pt-6">
            <Link href={`/events/series/${slug}/${f.tahun}`} className="tombol justify-between" onClick={tutup}>
              {en ? `See ${akronim} ${f.tahun} details` : `Lihat detail edisi ${f.tahun}`}
              <span aria-hidden className="elektron"><span>→</span></span>
            </Link>
            <a href={f.gambar} target="_blank" rel="noreferrer" className="tombol tombol-garis justify-between">
              {en ? "Original size" : "Ukuran asli"}
              <span aria-hidden className="elektron"><span>↗</span></span>
            </a>
          </div>
        </aside>

        {/* ── Pita jempol per tahun ── */}
        {n > 1 && (
          <div ref={pita} className="seri-penampil-pita tanpa-scrollbar">
            {tahunList.map((t) => (
              <div key={t.tahun} className="seri-penampil-pita-grup">
                <span className="seri-penampil-pita-tahun tnum">{t.tahun}</span>
                {foto.map((x, k) => x.tahun === t.tahun && (
                  <button key={x.gambar} type="button" data-k={k} onClick={() => ke(k, k > i ? 1 : -1)}
                    aria-label={`${en ? "Photo" : "Foto"} ${k + 1}`} aria-current={k === i ? "true" : undefined}
                    className={`seri-penampil-jempol ${k === i ? "is-aktif" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={gambarDashboard(x.gambar, 128)} alt="" loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
