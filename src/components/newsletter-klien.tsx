"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { KUNCI_JEJAK, bacaJejak } from "@/lib/teks-newsletter";

/* ── Jejak baca dari localStorage, sebagai "toko luar" ─────────────────
   String mentahnya yang dibandingkan React, jadi tidak ada render ulang
   berulang; server & hidrasi selalu melihat "kosong". */
function langganJejak(cb: () => void) {
  const dengar = (e: StorageEvent) => e.key === KUNCI_JEJAK && cb();
  window.addEventListener("storage", dengar);
  return () => window.removeEventListener("storage", dengar);
}
function mentahJejak() {
  try {
    return localStorage.getItem(KUNCI_JEJAK) ?? "";
  } catch {
    return "";
  }
}
export function useJejak() {
  const mentah = useSyncExternalStore(langganJejak, mentahJejak, () => "");
  return useMemo(() => (mentah ? bacaJejak() : { dibaca: [] as string[] }), [mentah]);
}

/**
 * Tanda "sudah dibaca" di rak + kapsul "Lanjutkan membaca". Sampul diberi
 * atribut `data-dibaca` (CSS menggambar lencananya), jadi kisi tetap
 * dirender server dan komponen ini hanya menambah tanda.
 */
export function JejakDaftar({ wadah, teks }: { wadah: string; teks: { lanjutkan: string; sudahDibaca: string } }) {
  const jejak = useJejak();
  useEffect(() => {
    const akar = document.getElementById(wadah);
    if (!akar) return;
    const set = new Set(jejak.dibaca);
    akar.querySelectorAll<HTMLElement>("[data-slug]").forEach((el) => {
      if (set.has(el.dataset.slug!)) {
        el.dataset.dibaca = "";
        el.setAttribute("data-label-dibaca", teks.sudahDibaca);
      } else delete el.dataset.dibaca;
    });
  }, [jejak, wadah, teks.sudahDibaca]);

  const t = jejak.terakhir;
  if (!t) return null;
  return (
    <Link href={`/newsletter/${t.slug}`} className="nl-lanjut">
      <span aria-hidden className="titik-elektron hidup" />
      <span className="text-[var(--ink-faint)]">{teks.lanjutkan}:</span>
      <b className="truncate">{t.label}</b>
      <span aria-hidden>→</span>
    </Link>
  );
}

/**
 * Rak sampul yang bisa digeser mendatar. Gulir mendatar asli (overflow-x)
 * — sapuan jari & trackpad ke samping jalan tanpa JS; tombol panah hanya
 * muncul di layar lebar bila raknya memang meluap. Roda tegak tetap
 * menggulir halaman (Lenis mengabaikan gerak tanpa deltaY).
 */
export function RakGeser({ children, label }: { children: ReactNode; label: { kiri: string; kanan: string } }) {
  const rel = useRef<HTMLDivElement>(null);
  const [ujung, setUjung] = useState<"tidak" | "awal" | "tengah" | "akhir">("tidak");

  useEffect(() => {
    const el = rel.current;
    if (!el) return;
    const ukur = () => {
      const sisa = el.scrollWidth - el.clientWidth;
      setUjung(sisa <= 2 ? "tidak" : el.scrollLeft <= 2 ? "awal" : el.scrollLeft >= sisa - 2 ? "akhir" : "tengah");
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    /* Item yang disembunyikan penyaring mengubah lebar isi. */
    const mo = new MutationObserver(ukur);
    mo.observe(el, { attributes: true, subtree: true, attributeFilter: ["hidden"] });
    el.addEventListener("scroll", ukur, { passive: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
      el.removeEventListener("scroll", ukur);
    };
  }, []);

  const geser = (arah: 1 | -1) => {
    const el = rel.current;
    if (!el) return;
    const halus = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    el.scrollBy({ left: arah * el.clientWidth * 0.8, behavior: halus });
  };

  return (
    <div className="nl-rak-bingkai" data-ujung={ujung}>
      <div ref={rel} className="nl-rel">{children}</div>
      {ujung !== "tidak" && (
        <>
          <button type="button" className="nl-panah nl-panah-kiri" onClick={() => geser(-1)} aria-label={label.kiri} disabled={ujung === "awal"}>
            ←
          </button>
          <button type="button" className="nl-panah nl-panah-kanan" onClick={() => geser(1)} aria-label={label.kanan} disabled={ujung === "akhir"}>
            →
          </button>
        </>
      )}
    </div>
  );
}
