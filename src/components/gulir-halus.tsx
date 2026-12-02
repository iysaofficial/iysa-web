"use client";

import { useEffect } from "react";

/**
 * Gulir halus — Lenis.
 *
 * ── Apa yang sebenarnya berubah ────────────────────────────────────────
 *
 * Roda tetikus dan trackpad memindahkan halaman seketika, satu lompatan per
 * kedutan. Lenis menyisipkan satu langkah di antaranya: posisi gulir yang
 * ditampilkan mengejar posisi yang diminta sebesar 10% jarak sisa tiap
 * bingkai (`lerp: 0.1`). Hasilnya halaman terasa punya bobot — ia berangkat
 * sedikit terlambat dan berhenti dengan meluncur, bukan mematuk.
 *
 * Itu juga yang membuat lambang 3D jadi enak dilihat tanpa diubah sama
 * sekali: ia membaca `window.scrollY` di rAF-nya sendiri, dan karena angka itu
 * sekarang bergerak mulus, geraknya ikut mulus.
 *
 * ── Kenapa pustaka, bukan ditulis sendiri ──────────────────────────────
 *
 * Melambatkan gulir gampang; yang susah adalah semua yang menempel padanya.
 * Tautan jangkar, tombol Home/End/PageDown, sentuhan di ponsel, gulir di dalam
 * elemen yang punya gulirnya sendiri, dan bilah gulir yang diseret — semua
 * harus tetap benar, dan tiap satu yang meleset terasa seperti situs rusak,
 * bukan seperti animasi yang kurang pas. Lenis menangani itu dan besarnya
 * hanya beberapa kilobita.
 *
 * ── Batas yang dipatuhi ────────────────────────────────────────────────
 *
 * Kalau pengunjung meminta gerak dikurangi, komponen ini tidak memasang apa
 * pun dan gulir kembali ke bawaan peramban. Ini bukan sekadar sopan santun:
 * gulir yang meluncur adalah pemicu mabuk gerak yang diketahui, dan tidak ada
 * cara lain bagi pengunjung untuk mematikannya dari dalam halaman.
 */
/** Apakah roda di `el` milik kotak gulir di dalam halaman, bukan jendela? */
function bolehGulirSendiri(el: HTMLElement): boolean {
  if (el.closest("dialog, [role='dialog'], [aria-modal='true'], [data-lenis-prevent]")) return true;
  for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1) {
      const oy = getComputedStyle(n).overflowY;
      if (oy === "auto" || oy === "scroll") return true;
    }
  }
  return false;
}

export function GulirHalus() {
  useEffect(() => {
    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (kurangiGerak.matches) return;

    let batal = false;
    let hentikan: (() => void) | undefined;

    (async () => {
      let Lenis: typeof import("lenis").default;
      try {
        ({ default: Lenis } = await import("lenis"));
      } catch {
        // Tanpa gulir halus situs tetap utuh — jadi kegagalan muat di sini
        // tidak perlu dilaporkan ke siapa pun.
        return;
      }
      if (batal) return;

      const lenis = new Lenis({
        lerp: 0.1,
        /* Hanya roda dan trackpad. Di ponsel gulir sentuh dibiarkan bawaan:
           ia sudah punya inersia dari sistem operasinya sendiri, dan
           menumpuknya dengan inersia kedua terasa licin, bukan mewah. */
        smoothWheel: true,
        syncTouch: false,
        /* Kotak gulir di dalam halaman (modal, panel merch, penampil foto,
           daftar bergulir) HARUS menerima rodanya sendiri. Dulu Lenis
           mencegat semua roda untuk jendela, jadi modal "tidak bisa digulir"
           (2026-12-01). Lepas bila kursor ada di dalam dialog, atau di dalam
           elemen yang memang bisa digulir tegak. */
        prevent: (el: HTMLElement) => bolehGulirSendiri(el),
      });

      /* Dipakai menu ponsel untuk menghentikan gulir halaman selama terbuka:
         Lenis menggulir jendela lewat skrip, jadi `overflow: hidden` saja
         tidak menghentikannya. */
      (window as unknown as { __lenis?: typeof lenis }).__lenis = lenis;

      let bingkai = 0;
      const jalan = (waktu: number) => {
        lenis.raf(waktu);
        bingkai = requestAnimationFrame(jalan);
      };
      bingkai = requestAnimationFrame(jalan);

      hentikan = () => {
        cancelAnimationFrame(bingkai);
        delete (window as unknown as { __lenis?: typeof lenis }).__lenis;
        lenis.destroy();
      };
    })();

    return () => {
      batal = true;
      hentikan?.();
    };
  }, []);

  return null;
}
