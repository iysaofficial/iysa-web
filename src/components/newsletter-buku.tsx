"use client";

import { useEffect, useRef } from "react";
import type { PageFlip } from "page-flip/dist/js/page-flip.module.js";
import type { PDFDocumentProxy } from "pdfjs-dist";

export type KendaliBuku = {
  maju: () => void;
  mundur: () => void;
  ke: (i: number) => void;
};

const MIN_HAL = 240;

/**
 * FLIPBOOK 3D newsletter (2026-12-02).
 *
 * - `pdfjs-dist` (build legacy: Safari iOS lama tetap jalan) membuka PDF
 *   lewat proksi asal-sama yang meneruskan `Range` — hanya potongan halaman
 *   yang dibuka yang diunduh, bukan berkas 35 MB utuh.
 * - `page-flip` (StPageFlip, MIT) membalik halaman: lipatan, bayangan kertas,
 *   sampul & sampul belakang kaku (density "hard"), seret sudut / klik tepi /
 *   sapuan jari. Layar sempit (< 2 × 240px) otomatis satu halaman.
 * - Halaman dirender MALAS: halaman yang terlihat dulu, lalu tetangganya;
 *   resolusinya = lebar halaman di layar × devicePixelRatio (maks 2), dan
 *   dirender ulang bila zoom membuatnya terlalu kecil. Hasil kanvas disimpan
 *   sebagai JPEG blob (hemat memori dibanding puluhan kanvas hidup).
 * - Sampul dasbor dipakai sebagai halaman 1 sementara, jadi buku langsung
 *   tampil sebelum PDF selesai dibuka.
 * - Buku tertutup (hanya sampul) digeser ke tengah; begitu terlihat ia
 *   membuka sendiri sekali — kecuali gerak dikurangi atau pembaca
 *   melanjutkan dari halaman tersimpan.
 *
 * Gagal membuka PDF (jaringan, PDF rusak, 25 dtk tanpa hasil) → `onGagal`,
 * pembaca jatuh ke penampil biasa.
 */
export function BukuNewsletter({
  src, sampul, judul, mulai, zoom, ukurUlang, onKendali, onUbah, onSiap, onGagal,
}: {
  src: string;
  sampul: string | null;
  judul: string;
  /** Indeks halaman awal (0 = sampul). */
  mulai: number;
  /** Faktor perbesaran terhadap ukuran "pas layar". */
  zoom: number;
  /** Berubah → ukur ulang (layar penuh, mode fokus). */
  ukurUlang: unknown;
  /** Menerima tombol kendali begitu buku siap (null saat dilepas). */
  onKendali: (k: KendaliBuku | null) => void;
  onUbah: (i: number, total: number, potret: boolean) => void;
  onSiap: (total: number, awal: number) => void;
  onGagal: () => void;
}) {
  const luar = useRef<HTMLDivElement>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const panggung = useRef<HTMLDivElement>(null);
  const pf = useRef<PageFlip | null>(null);
  const ukurRef = useRef<() => void>(() => {});
  const zoomRef = useRef(zoom);
  const cb = useRef({ onUbah, onSiap, onGagal, onKendali });
  useEffect(() => {
    cb.current = { onUbah, onSiap, onGagal, onKendali };
  });

  useEffect(() => {
    const L = luar.current, W = wadah.current, G = panggung.current;
    if (!L || !W || !G) return;
    let batal = false;
    let doc: PDFDocumentProxy | null = null;
    let rasio = Math.SQRT2;
    let total = 0;
    let lebarHal = 300;
    const kurangi = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const urlBlob = new Map<number, string>();
    const lebarRender = new Map<number, number>();
    const lembar: HTMLElement[] = [];
    let antre: number[] = [];
    let jalan = false;
    let io: IntersectionObserver | null = null;
    let disentuh = mulai > 0;

    const ukur = () => {
      const tersedia = L.clientWidth;
      const penuh = document.fullscreenElement || L.closest("[data-fokus]");
      const atas = penuh ? 84 : window.innerWidth >= 768 ? 108 : 168;
      const tinggi = Math.max(360, window.innerHeight - atas);
      const potret = tersedia < MIN_HAL * 2;
      const pas = potret ? Math.min(tersedia, tinggi / rasio) : Math.min(tersedia, (2 * tinggi) / rasio);
      const lebar = Math.round(pas * zoomRef.current);
      W.style.width = `${lebar}px`;
      lebarHal = potret ? lebar : lebar / 2;
      pf.current?.update();
    };
    ukurRef.current = () => {
      ukur();
      jadwal(pf.current?.getCurrentPageIndex() ?? 0);
    };

    const tandaiPosisi = (i: number) => {
      const p = pf.current;
      const potret = p?.getOrientation() === "portrait";
      W.dataset.posisi = !p || potret ? "" : i === 0 ? "depan" : i === total - 1 && total % 2 === 0 ? "belakang" : "";
    };

    async function render(i: number) {
      if (!doc || batal || i < 0 || i >= total) return;
      const target = Math.min(2200, Math.round(lebarHal * Math.min(2, window.devicePixelRatio || 1)));
      if ((lebarRender.get(i) ?? 0) >= target * 0.9) return;
      const hal = await doc.getPage(i + 1);
      const vp0 = hal.getViewport({ scale: 1 });
      const vp = hal.getViewport({ scale: target / vp0.width });
      const kanvas = document.createElement("canvas");
      kanvas.width = Math.round(vp.width);
      kanvas.height = Math.round(vp.height);
      const ctx = kanvas.getContext("2d");
      if (!ctx) return;
      await hal.render({ canvas: kanvas, canvasContext: ctx, viewport: vp }).promise;
      hal.cleanup();
      const blob = await new Promise<Blob | null>((r) => kanvas.toBlob(r, "image/jpeg", 0.86));
      kanvas.width = kanvas.height = 0;
      if (!blob || batal) return;
      const url = URL.createObjectURL(blob);
      const img = lembar[i]?.querySelector("img");
      if (img) {
        img.src = url;
        img.dataset.siap = "";
      }
      lembar[i]?.setAttribute("data-siap", "");
      const lama = urlBlob.get(i);
      if (lama) URL.revokeObjectURL(lama);
      urlBlob.set(i, url);
      lebarRender.set(i, target);
    }

    async function kerjakan() {
      if (jalan) return;
      jalan = true;
      while (antre.length && !batal) {
        const i = antre.shift()!;
        try {
          await render(i);
        } catch {
          /* satu halaman gagal → biarkan kosong, halaman lain tetap */
        }
      }
      jalan = false;
    }
    function jadwal(i: number) {
      antre = [i, i + 1, i + 2, i - 1, i + 3, i + 4, i - 2, i + 5, i + 6].filter((n, k, a) => n >= 0 && n < total && a.indexOf(n) === k);
      void kerjakan();
    }

    const habisWaktu = window.setTimeout(() => {
      if (!total && !batal) cb.current.onGagal();
    }, 25000);

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
        const tugas = pdfjs.getDocument({ url: src, disableAutoFetch: true, disableStream: true, rangeChunkSize: 262144 });
        doc = await tugas.promise;
        if (batal) return void doc.destroy();
        const vp = (await doc.getPage(1)).getViewport({ scale: 1 });
        rasio = vp.height / vp.width;
        total = doc.numPages;
        window.clearTimeout(habisWaktu);

        const { PageFlip } = await import("page-flip/dist/js/page-flip.module.js");
        if (batal) return;

        for (let i = 0; i < total; i++) {
          const el = document.createElement("div");
          el.className = "nl-hal";
          if (i === 0 || i === total - 1) el.dataset.density = "hard";
          const img = document.createElement("img");
          img.alt = i === 0 ? judul : "";
          img.draggable = false;
          if (i === 0 && sampul) img.src = sampul;
          el.appendChild(img);
          if (i > 0 && i < total - 1) {
            const no = document.createElement("span");
            no.className = "nl-hal-nomor";
            no.textContent = String(i + 1);
            el.appendChild(no);
          }
          lembar.push(el);
        }

        const blok = document.createElement("div");
        G.appendChild(blok);
        ukur();
        const awal = Math.min(Math.max(0, mulai), total - 1);
        const p = new PageFlip(blok, {
          width: 600,
          height: Math.round(600 * rasio),
          size: "stretch",
          minWidth: MIN_HAL,
          maxWidth: 3000,
          minHeight: 300,
          maxHeight: 5000,
          showCover: true,
          usePortrait: true,
          autoSize: true,
          drawShadow: true,
          maxShadowOpacity: 0.55,
          flippingTime: kurangi ? 1 : 850,
          mobileScrollSupport: true,
          startPage: awal,
        });
        pf.current = p;
        p.loadFromHTML(lembar);
        p.on("flip", (e) => {
          const i = Number(e.data);
          disentuh = true;
          tandaiPosisi(i);
          cb.current.onUbah(i, total, p.getOrientation() === "portrait");
          jadwal(i);
        });
        p.on("changeOrientation", () => {
          ukur();
          const i = p.getCurrentPageIndex();
          tandaiPosisi(i);
          cb.current.onUbah(i, total, p.getOrientation() === "portrait");
        });
        p.on("changeState", (e) => {
          if (e.data === "user_fold" || e.data === "flipping") disentuh = true;
        });
        cb.current.onKendali({
          maju: () => (kurangi ? p.turnToNextPage() : p.flipNext()),
          mundur: () => (kurangi ? p.turnToPrevPage() : p.flipPrev()),
          ke: (i: number) => p.turnToPage(Math.min(Math.max(0, i), total - 1)),
        });
        W.dataset.siap = "";
        tandaiPosisi(awal);
        cb.current.onSiap(total, awal);
        cb.current.onUbah(awal, total, p.getOrientation() === "portrait");
        jadwal(awal);

        /* Buku tertutup membuka sendiri sekali saat pertama terlihat. */
        if (!kurangi && awal === 0) {
          io = new IntersectionObserver(
            (es) => {
              if (!es.some((x) => x.intersectionRatio >= 0.55)) return;
              io?.disconnect();
              window.setTimeout(() => {
                if (!batal && !disentuh && p.getCurrentPageIndex() === 0) p.flipNext();
              }, 650);
            },
            { threshold: [0.55] },
          );
          io.observe(W);
        }
      } catch {
        window.clearTimeout(habisWaktu);
        if (!batal) cb.current.onGagal();
      }
    })();

    const ubahUkuran = () => ukurRef.current();
    window.addEventListener("resize", ubahUkuran);
    return () => {
      batal = true;
      window.clearTimeout(habisWaktu);
      window.removeEventListener("resize", ubahUkuran);
      io?.disconnect();
      cb.current.onKendali(null);
      try {
        pf.current?.destroy();
      } catch {
        /* sudah dilepas */
      }
      pf.current = null;
      G.replaceChildren();
      delete W.dataset.siap;
      for (const u of urlBlob.values()) URL.revokeObjectURL(u);
      void doc?.destroy();
    };
    /* Buku dibangun sekali per berkas; zoom & ukuran lewat ukurRef. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  useEffect(() => {
    zoomRef.current = zoom;
    ukurRef.current();
  }, [zoom, ukurUlang]);

  return (
    <div ref={luar} className="nl-buku-luar" data-zoom-lebih={zoom > 1 ? "" : undefined}>
      <div ref={wadah} className="nl-buku">
        {/* Diisi page-flip secara imperatif — React tidak merender anak di sini. */}
        <div ref={panggung} className="nl-buku-panggung" />
        {/* Sampul sementara selama PDF dibuka — digantikan buku. */}
        <span className="nl-buku-sementara" aria-hidden>
          {sampul && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={sampul} alt="" />
          )}
        </span>
      </div>
    </div>
  );
}
