"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

/**
 * Popover navbar (2026-12-02) — preferensi, notifikasi, keranjang, akun.
 *
 * - Dipasang lewat portal ke <body> dengan posisi `fixed` yang diukur dari
 *   tombol pemicunya: kepala situs memakai efek kaca, dan `backdrop-filter`
 *   membuat anak ber-`fixed` terkunci ke kepala; di ponsel popover juga harus
 *   bisa selebar layar tanpa terpotong tepi.
 * - Papan ketik: Esc menutup & mengembalikan fokus ke pemicu; ↑/↓/Home/End
 *   berpindah antar butir `[data-butir]`; fokus keluar popover = tutup.
 * - Masuk: pegas dari sudut pemicu — hanya `scale`/`translate`, tanpa opacity
 *   (docs/identitas-merek.md §5).
 */
export function Popover({
  label,
  pemicu,
  kelasPemicu = "navbar-ikon",
  penanda,
  lebar = 320,
  children,
  judulPemicu,
}: {
  label: string;
  pemicu: ReactNode;
  kelasPemicu?: string;
  penanda?: number;
  lebar?: number;
  judulPemicu?: string;
  children: (tutup: () => void) => ReactNode;
}) {
  const [buka, setBuka] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [posisi, setPosisi] = useState<{ top: number; right: number; width: number } | null>(null);
  const id = useId();

  const tutup = useCallback((kembalikanFokus = true) => {
    setBuka(false);
    if (kembalikanFokus) tombol.current?.focus({ preventScroll: true });
  }, []);

  /* Untuk butir di dalam popover: menutup saja (tautan/panel yang dibuka mengambil fokus). */
  const tutupSaja = useCallback(() => setBuka(false), []);

  const ukur = useCallback(() => {
    const r = tombol.current?.getBoundingClientRect();
    if (!r) return;
    const vw = document.documentElement.clientWidth;
    const width = Math.min(lebar, vw - 16);
    /* Ratakan kanan dengan pemicu, tapi jangan sampai lewat tepi kiri/kanan layar. */
    const right = Math.min(Math.max(8, vw - r.right), vw - width - 8);
    setPosisi({ top: r.bottom + 10, right, width });
  }, [lebar]);

  useLayoutEffect(() => {
    if (!buka) return;
    ukur();
  }, [buka, ukur]);

  useEffect(() => {
    if (!buka) return;
    const luar = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !tombol.current?.contains(t)) tutup(false);
    };
    const ubah = () => ukur();
    window.addEventListener("pointerdown", luar);
    window.addEventListener("resize", ubah);
    /* Fokus pertama: butir pertama, atau panelnya sendiri. */
    const t = window.setTimeout(() => {
      const pertama = panel.current?.querySelector<HTMLElement>("[data-fokus-awal], [data-butir]");
      (pertama ?? panel.current)?.focus({ preventScroll: true });
    }, 30);
    return () => {
      window.removeEventListener("pointerdown", luar);
      window.removeEventListener("resize", ubah);
      window.clearTimeout(t);
    };
  }, [buka, tutup, ukur]);

  const papanKetik = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      tutup();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const butir = [...(panel.current?.querySelectorAll<HTMLElement>("[data-butir]") ?? [])];
    if (!butir.length) return;
    e.preventDefault();
    const i = butir.indexOf(document.activeElement as HTMLElement);
    const ke =
      e.key === "Home" ? 0 : e.key === "End" ? butir.length - 1 : e.key === "ArrowDown" ? (i + 1) % butir.length : (i - 1 + butir.length) % butir.length;
    butir[ke].focus();
  };

  return (
    <>
      <button
        ref={tombol}
        type="button"
        aria-label={label}
        title={judulPemicu}
        aria-expanded={buka}
        aria-haspopup="dialog"
        aria-controls={buka ? id : undefined}
        onClick={() => setBuka((v) => !v)}
        className={`${kelasPemicu} ${buka ? "is-buka" : ""}`}
      >
        {pemicu}
        {!!penanda && <span className="penanda-angka tnum">{penanda > 99 ? "99+" : penanda}</span>}
      </button>
      {buka &&
        posisi &&
        createPortal(
          <div
            ref={panel}
            id={id}
            role="dialog"
            aria-label={label}
            tabIndex={-1}
            data-lenis-prevent
            className="akun-pop"
            style={{ top: posisi.top, right: posisi.right, width: posisi.width }}
            onKeyDown={papanKetik}
            onBlur={(e) => {
              const ke = e.relatedTarget as Node | null;
              if (ke && !panel.current?.contains(ke) && !tombol.current?.contains(ke)) setBuka(false);
            }}
          >
            {children(tutupSaja)}
          </div>,
          document.body,
        )}
    </>
  );
}

/** Kepala popover: judul serif + keterangan kecil + slot kanan. */
export function KepalaPop({ judul, ket, kanan }: { judul: string; ket?: string; kanan?: ReactNode }) {
  return (
    <div className="akun-pop-kepala">
      <div className="min-w-0">
        <p className="akun-pop-judul">{judul}</p>
        {ket && <p className="akun-pop-ket">{ket}</p>}
      </div>
      {kanan}
    </div>
  );
}

/**
 * Jebak fokus di dalam modal: Tab berputar di dalamnya, Esc memanggil
 * `onEsc`, dan fokus dikembalikan ke elemen semula saat ditutup.
 */
export function useJebakFokus(ref: RefObject<HTMLElement | null>, aktif: boolean, onEsc: () => void) {
  const esc = useRef(onEsc);
  useEffect(() => {
    esc.current = onEsc;
  });
  useEffect(() => {
    if (!aktif) return;
    const asal = document.activeElement as HTMLElement | null;
    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        esc.current();
        return;
      }
      if (e.key !== "Tab" || !ref.current) return;
      const bisa = [...ref.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), textarea, select, iframe, [tabindex]:not([tabindex='-1'])")].filter(
        (x) => x.offsetParent !== null,
      );
      if (!bisa.length) return;
      const awal = bisa[0];
      const akhir = bisa[bisa.length - 1];
      if (e.shiftKey && (document.activeElement === awal || !ref.current.contains(document.activeElement))) {
        e.preventDefault();
        akhir.focus();
      } else if (!e.shiftKey && document.activeElement === akhir) {
        e.preventDefault();
        awal.focus();
      }
    };
    document.addEventListener("keydown", tekan, true);
    return () => {
      document.removeEventListener("keydown", tekan, true);
      asal?.focus?.({ preventScroll: true });
    };
  }, [aktif, ref]);
}
