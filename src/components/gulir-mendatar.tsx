"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Gulir mendatar (2026-12-01) — halaman detail edisi.
 *
 * Panggung menempel di bawah navbar; gulir VERTIKAL halaman diterjemahkan
 * jadi geser MENDATAR jalur panel (1 px turun = 1 px ke kanan). Tinggi
 * pembungkus = tinggi panggung + panjang jalur yang tersembunyi, jadi
 * scrollbar, Page Down, sapuan jari dan tautan #seksi tetap bekerja.
 * Sapuan trackpad ke samping juga diterima.
 *
 * Tanpa JS: jalur cukup bisa digeser mendatar biasa (overflow-x).
 */
export const ATAS_GULIR = 12;
/** Navbar situs disembunyikan begitu dok mendekati tempatnya (±tinggi navbar). */
const AMBANG_NAVBAR = 84;

function konteks(el: HTMLElement) {
  const luar = el.closest<HTMLElement>("[data-mendatar]");
  const jalur = luar?.querySelector<HTMLElement>("[data-mendatar-jalur]");
  if (!luar || !jalur || luar.dataset.siap !== "1") return null;
  const jarak = Number(luar.dataset.jarak ?? 0);
  const p = Math.min(jarak, Math.max(0, ATAS_GULIR - luar.getBoundingClientRect().top));
  const kiri = el.offsetLeft - (parseFloat(getComputedStyle(jalur).paddingLeft) || 0);
  return { luar, jarak, p, kiri };
}

/** Panel sudah melewati garis X layar? `null` bila bukan panel mendatar. */
export function panelTerlewati(el: HTMLElement, garis: number): boolean | null {
  const k = konteks(el);
  return k ? k.kiri - k.p <= garis : null;
}

/** Posisi gulir halaman yang membuat panel ini rata kiri. */
export function yUntukPanel(el: HTMLElement): number | null {
  const k = konteks(el);
  if (!k) return null;
  const awal = k.luar.getBoundingClientRect().top + window.scrollY - ATAS_GULIR;
  return awal + Math.min(k.jarak, Math.max(0, k.kiri));
}

const halus = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

export function GulirMendatar({
  kepala,
  children,
  label,
}: {
  kepala?: ReactNode;
  children: ReactNode;
  label: { sebelum: string; sesudah: string; petunjuk: string };
}) {
  const luar = useRef<HTMLDivElement>(null);
  const panggung = useRef<HTMLDivElement>(null);
  const jendela = useRef<HTMLDivElement>(null);
  const jalur = useRef<HTMLDivElement>(null);
  const bilah = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const L = luar.current, P = panggung.current, W = jendela.current, J = jalur.current;
    if (!L || !P || !W || !J) return;
    let jarak = 0;
    const geser = () => {
      const p = Math.min(jarak, Math.max(0, ATAS_GULIR - L.getBoundingClientRect().top));
      J.style.transform = `translate3d(${-p}px,0,0)`;
      if (bilah.current) bilah.current.style.transform = `scaleX(${jarak ? p / jarak : 0})`;
      L.dataset.ujung = p <= 1 ? "awal" : p >= jarak - 1 ? "akhir" : "tengah";
      /* Navbar & dok bertumpuk saat menempel — navbar naik keluar layar,
         logo pindah ke dok. Muncul lagi begitu jalur selesai. */
      const r = L.getBoundingClientRect();
      const sembunyi = r.top <= AMBANG_NAVBAR && r.bottom > window.innerHeight * 0.6;
      if (sembunyi) document.documentElement.dataset.navbarSembunyi = "";
      else delete document.documentElement.dataset.navbarSembunyi;
    };
    const ukur = () => {
      jarak = Math.max(0, J.scrollWidth - W.clientWidth);
      L.dataset.jarak = String(jarak);
      L.style.height = `${P.offsetHeight + jarak}px`;
      geser();
    };
    L.dataset.siap = "1";
    W.scrollLeft = 0;
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(J);
    ro.observe(P);

    /* Sapuan trackpad ke samping → gulir halaman. */
    const roda = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const r = L.getBoundingClientRect();
      if (r.top > ATAS_GULIR + 2 || r.bottom < window.innerHeight - 2) return;
      e.preventDefault();
      window.scrollBy(0, e.deltaX);
    };
    /* Fokus keyboard ke tautan di luar layar membuat peramban menggeser
       jendela; kembalikan dan terjemahkan jadi gulir halaman. */
    const jendelaGeser = () => {
      if (!W.scrollLeft) return;
      const d = W.scrollLeft;
      W.scrollLeft = 0;
      window.scrollBy(0, d);
    };
    W.addEventListener("wheel", roda, { passive: false });
    W.addEventListener("scroll", jendelaGeser);
    window.addEventListener("scroll", geser, { passive: true });
    return () => {
      ro.disconnect();
      W.removeEventListener("wheel", roda);
      W.removeEventListener("scroll", jendelaGeser);
      window.removeEventListener("scroll", geser);
      delete L.dataset.siap;
      delete document.documentElement.dataset.navbarSembunyi;
      L.style.height = "";
      J.style.transform = "";
    };
  }, []);

  const loncat = (arah: 1 | -1) => {
    const L = luar.current;
    if (!L) return;
    const titik = [...L.querySelectorAll<HTMLElement>("[data-panel]")]
      .map((el) => yUntukPanel(el))
      .filter((v): v is number => v !== null);
    const y = window.scrollY;
    const tujuan = arah > 0 ? titik.find((v) => v > y + 8) : [...titik].reverse().find((v) => v < y - 8);
    if (tujuan !== undefined) window.scrollTo({ top: tujuan, behavior: halus() });
  };

  return (
    <div ref={luar} data-mendatar className="gulir-luar">
      <div ref={panggung} className="gulir-panggung">
        {kepala}
        <div ref={jendela} className="gulir-jendela tanpa-scrollbar">
          <div ref={jalur} data-mendatar-jalur className="gulir-jalur">
            {children}
          </div>
        </div>
        <div className="gulir-kaki shell">
          <span className="gulir-petunjuk">{label.petunjuk}</span>
          <span aria-hidden className="gulir-bilah"><span ref={bilah} /></span>
          <span className="flex gap-1.5">
            <button type="button" onClick={() => loncat(-1)} aria-label={label.sebelum} className="gulir-tombol gulir-sebelum">←</button>
            <button type="button" onClick={() => loncat(1)} aria-label={label.sesudah} className="gulir-tombol gulir-sesudah">→</button>
          </span>
        </div>
      </div>
    </div>
  );
}
