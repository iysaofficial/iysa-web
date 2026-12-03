"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Menjeda animasi CSS berulang (`infinite`) selagi elemennya di luar layar
 * (2026-12-03). Peramban tetap menjalankannya di kompositor walau tak terlihat;
 * pita mitra, cincin orbit, dan ikon melayang bersama-sama memakan bingkai
 * selama halaman desktop digulir. Aturan jedanya di bentuk-orbit.css.
 */
export function HematAnimasi() {
  const jalur = usePathname();
  useEffect(() => {
    const io = new IntersectionObserver(
      (daftar) => daftar.forEach((e) => e.target.toggleAttribute("data-luar-layar", !e.isIntersecting)),
      { rootMargin: "120px" },
    );
    const id = window.setTimeout(() => {
      for (const a of document.getAnimations()) {
        const ef = a.effect as KeyframeEffect | null;
        if (ef?.target && ef.getTiming().iterations === Infinity) io.observe(ef.target);
      }
    }, 1200);
    return () => {
      window.clearTimeout(id);
      io.disconnect();
      document.querySelectorAll("[data-luar-layar]").forEach((x) => x.removeAttribute("data-luar-layar"));
    };
  }, [jalur]);
  return null;
}
