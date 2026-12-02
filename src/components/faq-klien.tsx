"use client";

import { useEffect } from "react";

/**
 * Perilaku halaman FAQ di peramban (2026-12-02). Satu komponen tanpa
 * tampilan — markah seluruhnya dirender server (tanpa JS semua jawaban tetap
 * terbaca karena <details>):
 *
 *  - TAUTAN LANGSUNG: `/faq#cbt-account` membuka pertanyaan itu lalu
 *    menggulir ke sana; membuka satu pertanyaan menulis #slug ke alamat
 *    (replaceState — tanpa lompat, tanpa menambah riwayat).
 *  - SALIN TAUTAN: tombol `[data-salin-tautan]` menyalin alamat lengkap.
 *  - REL TOPIK: tautan `[data-rel]` di kolom kiri ditandai aria-current
 *    untuk grup yang sedang terbaca (IntersectionObserver, bukan onscroll).
 */
export function FaqKlien({ wadah, tersalin }: { wadah: string; tersalin: string }) {
  useEffect(() => {
    const akar = document.getElementById(wadah);
    if (!akar) return;

    const gulirKe = (el: HTMLElement) => {
      const lenis = (window as unknown as { __lenis?: { scrollTo: (t: HTMLElement, o?: { offset?: number }) => void } }).__lenis;
      if (lenis) lenis.scrollTo(el, { offset: -110 });
      else el.scrollIntoView({ block: "start" });
    };

    const bukaDariHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      if (el instanceof HTMLDetailsElement && akar.contains(el)) {
        el.open = true;
        requestAnimationFrame(() => gulirKe(el));
      }
    };
    bukaDariHash();
    window.addEventListener("hashchange", bukaDariHash);

    /* Buka/tutup satu pertanyaan → #slug di alamat. Event `toggle` tidak
       menggelembung, jadi didengar di fase tangkap. */
    const toggle = (e: Event) => {
      const d = e.target;
      if (!(d instanceof HTMLDetailsElement) || !d.id) return;
      const url = new URL(window.location.href);
      if (d.open) url.hash = d.id;
      else if (url.hash === `#${d.id}`) url.hash = "";
      window.history.replaceState(window.history.state, "", url.toString().replace(/#$/, ""));
    };
    akar.addEventListener("toggle", toggle, true);

    const klik = async (e: MouseEvent) => {
      const tombol = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-salin-tautan]");
      if (!tombol) return;
      const url = new URL(window.location.href);
      url.search = "";
      url.hash = tombol.dataset.salinTautan ?? "";
      try {
        await navigator.clipboard.writeText(url.toString());
      } catch {
        window.prompt("", url.toString());
        return;
      }
      const label = tombol.querySelector<HTMLElement>("[data-label]");
      const asli = label?.textContent ?? "";
      if (label) label.textContent = tersalin;
      tombol.dataset.tersalin = "";
      window.setTimeout(() => {
        if (label) label.textContent = asli;
        delete tombol.dataset.tersalin;
      }, 1800);
    };
    akar.addEventListener("click", klik);

    /* Rel topik: grup yang paling atas di jendela baca = aktif. */
    const rel = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-rel]"));
    const grup = Array.from(akar.querySelectorAll<HTMLElement>("[data-grup-faq]"));
    const terlihat = new Set<string>();
    const io = new IntersectionObserver(
      (entri) => {
        for (const en of entri) {
          const id = (en.target as HTMLElement).id;
          if (en.isIntersecting) terlihat.add(id);
          else terlihat.delete(id);
        }
        const aktif = grup.find((g) => terlihat.has(g.id))?.id;
        for (const a of rel) {
          if (a.dataset.rel === aktif) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        }
      },
      { rootMargin: "-120px 0px -55% 0px" },
    );
    grup.forEach((g) => io.observe(g));

    return () => {
      window.removeEventListener("hashchange", bukaDariHash);
      akar.removeEventListener("toggle", toggle, true);
      akar.removeEventListener("click", klik);
      io.disconnect();
    };
  }, [wadah, tersalin]);

  return null;
}
