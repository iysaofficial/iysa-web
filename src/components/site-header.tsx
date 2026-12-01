"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { primaryNav, type NavItem } from "@/lib/nav";
import { org } from "@/content/org";
import { ThemeToggle } from "./theme-toggle";
import { LocaleSwitch } from "./locale-switch";
import { IysaWordmark, IysaLockup } from "./iysa-logo";

export function SiteHeader() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(path + "/");
  /** Kelompok aktif bila salah satu anaknya (atau tujuannya sendiri) aktif. */
  const kelompokAktif = (item: NavItem) =>
    item.children ? item.children.some((c) => isActive(c.path)) : isActive(item.path);

  /* Menu ponsel lebih tinggi dari layar: panelnya digulir sendiri, dan halaman
     di belakangnya dikunci supaya sapuan jari tidak menggulir beranda. */
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const semula = html.style.overflow;
    html.style.overflow = "hidden";
    const lenis = (window as unknown as { __lenis?: { stop(): void; start(): void } }).__lenis;
    lenis?.stop();
    const tutup = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const lebar = window.matchMedia("(min-width: 1024px)");
    const keDesktop = () => lebar.matches && setOpen(false);
    window.addEventListener("keydown", tutup);
    lebar.addEventListener("change", keDesktop);
    return () => {
      html.style.overflow = semula;
      lenis?.start();
      window.removeEventListener("keydown", tutup);
      lebar.removeEventListener("change", keDesktop);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/88 backdrop-blur-md">
      <div className="shell flex h-16 items-center justify-between gap-4">
        {/* Dua bentuk merek, dipilih lebar layar.
            Di lebar desktop: lockup resmi apa adanya, tanpa teks tambahan.
            Di bawahnya: lambang + huruf "IYSA" saja — baris keterangan lockup
            sudah di ambang keterbacaan pada tinggi navbar ini dan di layar
            sempit ia jadi bubur sekaligus memakan ruang tombol menu.
            Yang tersembunyi memakai `display:none`, jadi pembaca layar hanya
            menemui satu nama, bukan dua. */}
        <Link
          href="/"
          className="shrink-0 transition-opacity duration-[var(--gerak-cepat)] hover:opacity-80"
          onClick={() => setOpen(false)}
        >
          <IysaLockup className="hidden lg:block" />
          <IysaWordmark size={28} sub="Young Scientist" className="lg:hidden" />
        </Link>

        {/* Menu utama — hanya layar lebar. Kelompok membuka panel saat
            disorot atau difokus (keyboard); judulnya tetap tautan. */}
        <nav aria-label={t("menu")} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {primaryNav.map((item) => {
              const aktif = kelompokAktif(item);
              return (
                <li key={item.key} className="group relative">
                  <Link
                    href={item.path}
                    aria-current={!item.children && aktif ? "page" : undefined}
                    aria-haspopup={item.children ? "true" : undefined}
                    className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-[14.5px] transition-colors duration-[var(--gerak-cepat)] ${
                      aktif
                        ? "font-semibold text-[var(--navy)]"
                        : "font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {t(item.key)}
                    {item.children && (
                      <span aria-hidden className="text-[10px] text-[var(--ink-faint)]">
                        ▾
                      </span>
                    )}
                  </Link>
                  {item.children && (
                    <div className="invisible absolute top-full left-0 pt-2 opacity-0 transition-opacity duration-[var(--gerak-cepat)] group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                      <ul className="min-w-[220px] rounded-[var(--radius)] border border-[var(--line)] bg-[var(--bg)] py-2">
                        {item.children.map((c) => (
                          <li key={c.path}>
                            <Link
                              href={c.path}
                              aria-current={isActive(c.path) && pathname === c.path ? "page" : undefined}
                              className={`block px-4 py-2 text-[14px] transition-colors duration-[var(--gerak-cepat)] hover:bg-[var(--bg-sunk)] ${
                                pathname === c.path ? "font-semibold text-[var(--navy)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                              }`}
                            >
                              {t(c.key)}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex md:items-center md:gap-2">
            <LocaleSwitch />
            <ThemeToggle />
          </div>

          {/*
            Dasbor naik ke navigasi utama. Di situs lama tautan ini hanya ada
            di kaki halaman, dan pengembangnya sendiri mencatat bahwa peserta
            yang mencari unggah karya atau unduh sertifikat berakhir di sana
            karena menu atas tidak menjawab kebutuhan itu.
          */}
          {/* Dua pintu di kanan atas (2026-12-01): "Daftar lomba" tombol utama
              untuk calon peserta; "Masuk dasbor" sekunder untuk yang sudah
              terdaftar (unggah karya, tagihan, sertifikat). */}
          <a
            href={org.dashboardUrl}
            className="hidden border border-[var(--border)] px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-[var(--ink)] transition-colors duration-[var(--gerak-cepat)] hover:border-[var(--teal)] hover:text-[var(--teal)] xl:inline-block"
          >
            {t("dashboard")}
          </a>
          <Link
            href="/event"
            className="hidden bg-[var(--navy)] px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-[var(--on-navy)] transition-opacity duration-[var(--gerak-cepat)] hover:opacity-90 sm:inline-block"
          >
            {t("register")}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-ponsel"
            className="grid h-9 w-9 place-items-center rounded border border-[var(--border)] lg:hidden"
          >
            <span className="sr-only">{open ? t("close") : t("menu")}</span>
            <span aria-hidden className="text-[15px] leading-none">
              {open ? "✕" : "☰"}
            </span>
          </button>
        </div>
      </div>

      {/* Panel ponsel. Ponsel yang utama — peserta mendaftar dari HP. */}
      {open && (
        <div
          id="menu-ponsel"
          data-lenis-prevent
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-[var(--line)] lg:hidden"
        >
          <nav aria-label={t("menu")} className="shell pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <ul className="flex flex-col gap-5">
              {primaryNav.map((item) => (
                <li key={item.key}>
                  {item.children ? (
                    <>
                      <p className="eyebrow">{t(item.key)}</p>
                      <ul className="mt-1">
                        {item.children.map((c) => (
                          <li key={c.path} className="border-b border-[var(--line)] last:border-0">
                            <Link
                              href={c.path}
                              onClick={() => setOpen(false)}
                              aria-current={pathname === c.path ? "page" : undefined}
                              className={`flex min-h-11 items-center justify-between py-2.5 text-[16px] ${
                                pathname === c.path ? "font-semibold text-[var(--navy)]" : "text-[var(--ink)]"
                              }`}
                            >
                              {t(c.key)}
                              <span aria-hidden className="text-[var(--ink-faint)]">→</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <Link
                      href={item.path}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(item.path) ? "page" : undefined}
                      className={`flex min-h-11 items-center justify-between border-y border-[var(--line)] py-2.5 text-[16px] font-semibold ${
                        isActive(item.path) ? "text-[var(--navy)]" : "text-[var(--ink)]"
                      }`}
                    >
                      {t(item.key)}
                      <span aria-hidden className="text-[var(--ink-faint)]">→</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <LocaleSwitch />
              <ThemeToggle />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                href="/event"
                onClick={() => setOpen(false)}
                className="bg-[var(--navy)] px-4 py-3 text-center text-[15px] font-semibold text-[var(--on-navy)]"
              >
                {t("register")}
              </Link>
              <a
                href={org.dashboardUrl}
                className="border border-[var(--border)] px-4 py-3 text-center text-[15px] font-semibold text-[var(--ink)]"
              >
                {t("dashboard")}
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
