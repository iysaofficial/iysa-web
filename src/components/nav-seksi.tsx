"use client";

import { useEffect, useRef, useState } from "react";
import { panelTerlewati, yUntukPanel } from "./gulir-mendatar";

/**
 * Menu seksi halaman (2026-12-01): satu baris kapsul yang bisa digeser
 * mendatar. Seksi yang sedang dibaca otomatis jadi aktif (penanda kapsul
 * meluncur ke sana) dan baris menggeser dirinya supaya kapsul aktif selalu
 * terlihat. Mengerti panel di <GulirMendatar> (aktif menurut posisi X).
 */
export function NavSeksi({ daftar, label }: { daftar: [string, string][]; label: string }) {
  const [aktif, setAktif] = useState(daftar[0]?.[0] ?? "");
  const jalur = useRef<HTMLDivElement>(null);
  const [penanda, setPenanda] = useState<{ left: number; width: number } | null>(null);
  const klik = useRef(0);

  useEffect(() => {
    const cek = () => {
      if (Date.now() - klik.current < 900) return;
      let kini = daftar[0]?.[0] ?? "";
      for (const [id] of daftar) {
        const el = document.getElementById(id);
        if (!el) continue;
        const mendatar = panelTerlewati(el, window.innerWidth * 0.4);
        const masuk = mendatar ?? el.getBoundingClientRect().top - window.innerHeight * 0.35 <= 0;
        if (masuk) kini = id;
      }
      setAktif(kini);
    };
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    window.addEventListener("resize", cek);
    return () => {
      window.removeEventListener("scroll", cek);
      window.removeEventListener("resize", cek);
    };
  }, [daftar]);

  useEffect(() => {
    const j = jalur.current;
    const el = j?.querySelector<HTMLElement>(`[data-id="${aktif}"]`);
    if (!j || !el) return;
    const id = requestAnimationFrame(() => setPenanda({ left: el.offsetLeft, width: el.offsetWidth }));
    j.scrollTo({ left: el.offsetLeft - j.clientWidth / 2 + el.offsetWidth / 2, behavior: "smooth" });
    return () => cancelAnimationFrame(id);
  }, [aktif]);

  if (daftar.length === 0) return null;
  return (
    <nav aria-label={label} className="nav-seksi min-w-0">
      <div ref={jalur} className="nav-seksi-jalur tanpa-scrollbar">
        {penanda && <span aria-hidden className="nav-seksi-penanda" style={{ left: penanda.left, width: penanda.width }} />}
        {daftar.map(([id, teks], i) => (
          <a
            key={id}
            href={`#${id}`}
            data-id={id}
            aria-current={aktif === id ? "true" : undefined}
            onClick={(e) => {
              const el = document.getElementById(id);
              if (!el) return;
              e.preventDefault();
              klik.current = Date.now();
              setAktif(id);
              const halus: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
              const y = yUntukPanel(el);
              if (y !== null) window.scrollTo({ top: y, behavior: halus });
              else el.scrollIntoView({ behavior: halus, block: "start", inline: "start" });
              history.replaceState(null, "", `#${id}`);
            }}
            className={`nav-seksi-item ${aktif === id ? "is-aktif" : ""}`}
          >
            <span className="tnum nav-seksi-no">{String(i + 1).padStart(2, "0")}</span>
            {teks}
          </a>
        ))}
      </div>
    </nav>
  );
}
