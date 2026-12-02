"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IKON_LUCIDE, type NamaIkon } from "@/content/ikon-lucide";
import { Link, usePathname } from "@/i18n/navigation";
import { primaryNav, type NavItem } from "@/lib/nav";
import { ThemeToggle } from "./theme-toggle";
import { LocaleSwitch } from "./locale-switch";
import { IysaWordmark, IysaLockup } from "./iysa-logo";
import { TombolDasbor } from "./tombol-dasbor";
import { LoncengNotif, PreferensiSitus, TombolKeranjang } from "./navbar-aksi";

/** Isi menu mega: ikon + satu baris keterangan per halaman. */
const MEGA: Record<string, { ikon: NamaIkon; id: string; en: string }> = {
  allEvents: { ikon: "trophy", id: "Semua kompetisi & olimpiade", en: "All competitions & olympiads" },
  calendar: { ikon: "calendar-days", id: "Tanggal penting tiap ajang", en: "Key dates of every event" },
  affiliateEvents: { ikon: "handshake", id: "Ajang mitra internasional", en: "International partner events" },
  eventSites: { ikon: "globe", id: "Situs resmi tiap ajang", en: "Official site of each event" },
  newsletter: { ikon: "newspaper", id: "Kabar & rekap terbitan", en: "News & issue recaps" },
  photos: { ikon: "camera", id: "Dokumentasi foto kegiatan", en: "Event photo gallery" },
  videos: { ikon: "clapperboard", id: "Video kegiatan", en: "Event videos" },
  profile: { ikon: "atom", id: "Siapa IYSA & visinya", en: "Who we are" },
  team: { ikon: "users", id: "Pengurus & divisi", en: "Board & divisions" },
  expertTeam: { ikon: "graduation-cap", id: "Dewan pakar & akademisi", en: "Expert council" },
  partners: { ikon: "handshake", id: "Institusi & mitra kerja sama", en: "Partner institutions" },
  faq: { ikon: "message-circle-question", id: "Pertanyaan yang sering diajukan", en: "Frequently asked questions" },
  contact: { ikon: "mail", id: "Hubungi tim IYSA", en: "Get in touch" },
};

function IkonMini({ nama }: { nama: NamaIkon }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {IKON_LUCIDE[nama].map(([tag, attr], i) => {
        const El = tag as "path";
        return <El key={i} {...(attr as Record<string, string>)} />;
      })}
    </svg>
  );
}

export function SiteHeader() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const locale = useLocale();
  const [gulir, setGulir] = useState(false);
  const daftarNav = useRef<HTMLUListElement>(null);
  const [sorot, setSorot] = useState<HTMLElement | null>(null);
  const [aktifEl, setAktifEl] = useState<HTMLElement | null>(null);

  /* Kapsul memadat & menebal bayangnya begitu halaman digulir. */
  useEffect(() => {
    const cek = () => setGulir(window.scrollY > 8);
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, []);

  /* Penunjuk kapsul: ikut tautan yang disorot; kembali ke yang aktif. */
  useEffect(() => {
    const li = daftarNav.current?.querySelector<HTMLElement>("a[data-aktif]")?.parentElement ?? null;
    const id = requestAnimationFrame(() => setAktifEl(li));
    return () => cancelAnimationFrame(id);
  }, [pathname]);
  const target = sorot ?? aktifEl;
  const penunjuk = target ? { left: target.offsetLeft, width: target.offsetWidth } : null;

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
    <header className="kepala-situs sticky top-0 z-40 -mb-[66px] px-2 pt-2 md:-mb-[70px] md:px-3 md:pt-3" data-gulir={gulir ? "1" : undefined}>
      <div className="navbar-kapsul">
        <div className="flex h-14 items-center justify-between gap-3 pr-2 pl-4 md:pl-5">
          <Link href="/" className="shrink-0 transition-transform duration-[var(--gerak-sedang)] ease-[var(--pegas)] hover:scale-[1.03]" onClick={() => setOpen(false)}>
            <IysaLockup className="hidden lg:block" />
            <IysaWordmark size={28} sub="Young Scientist" className="lg:hidden" />
          </Link>

          {/* Menu utama: penunjuk kapsul meluncur mengikuti tautan yang
              disorot (atau yang aktif), panel menu jadi kartu mega berikon. */}
          <nav aria-label={t("menu")} className="hidden lg:block">
            <ul ref={daftarNav} className="relative flex items-center gap-0.5" onPointerLeave={() => setSorot(null)}>
              {penunjuk && (
                <span aria-hidden className="navbar-penunjuk" style={{ left: penunjuk.left, width: penunjuk.width }} />
              )}
              {primaryNav.map((item) => {
                const aktif = kelompokAktif(item);
                return (
                  <li key={item.key} className="group relative" onPointerEnter={(e) => setSorot(e.currentTarget)}>
                    <Link
                      href={item.path}
                      data-aktif={aktif ? "1" : undefined}
                      aria-current={!item.children && aktif ? "page" : undefined}
                      aria-haspopup={item.children ? "true" : undefined}
                      onFocus={(e) => setSorot(e.currentTarget.parentElement)}
                      className={`relative z-10 inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[14.5px] transition-colors duration-[var(--gerak-cepat)] ${
                        aktif ? "font-bold text-[var(--navy)]" : "font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {aktif && <span aria-hidden className="titik-elektron h-1.5 w-1.5 text-[var(--logo-coral)]" />}
                      {t(item.key)}
                      {item.children && (
                        <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5 opacity-60 transition-transform duration-[var(--gerak-sedang)] group-hover:rotate-180" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
                      )}
                    </Link>
                    {item.children && (
                      <div className="tarik-orbit invisible absolute top-full left-1/2 -translate-x-1/2 pt-3 opacity-0 transition-opacity duration-[var(--gerak-cepat)] group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                        <div className="menu-orbit menu-mega border border-[var(--line)] bg-[var(--bg)] p-2.5">
                          <ul className={`grid gap-1 ${item.children.length > 4 ? "w-[560px] grid-cols-2" : "w-[320px]"}`}>
                            {item.children.map((c) => {
                              const m = MEGA[c.key];
                              const kini = pathname === c.path;
                              return (
                                <li key={c.path}>
                                  <Link
                                    href={c.path}
                                    prefetch={false}
                                    aria-current={kini ? "page" : undefined}
                                    className={`menu-mega-item flex items-start gap-3 rounded-[var(--r-3)] p-2.5 ${kini ? "bg-[color-mix(in_srgb,var(--teal)_10%,transparent)]" : ""}`}
                                  >
                                    <span aria-hidden className="menu-mega-ikon">{m && <IkonMini nama={m.ikon} />}</span>
                                    <span className="min-w-0">
                                      <span className={`block text-[14px] ${kini ? "font-bold text-[var(--navy)]" : "font-semibold text-[var(--ink)]"}`}>{t(c.key)}</span>
                                      {m && <span className="mt-0.5 block text-[12.5px] leading-snug text-[var(--ink-faint)]">{m[locale === "en" ? "en" : "id"]}</span>}
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5">
            {/* Bahasa + tema jadi satu; notifikasi & keranjang ikut status login. */}
            <div className="hidden md:block"><PreferensiSitus /></div>
            <LoncengNotif />
            <TombolKeranjang />
            {/* "Daftar lomba" dihapus (2026-12-01); tombol dasbor ikut status login. */}
            <TombolDasbor />
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="menu-ponsel"
              className="grid h-10 w-10 place-items-center rounded-full bg-[var(--navy)] text-[var(--on-navy)] transition-transform duration-[var(--gerak-sedang)] ease-[var(--pegas)] active:scale-90 lg:hidden"
            >
              <span className="sr-only">{open ? t("close") : t("menu")}</span>
              <span aria-hidden className="text-[15px] leading-none">{open ? "✕" : "☰"}</span>
            </button>
          </div>
        </div>
        {/* Bilah kemajuan baca: garis teal→koral di dasar kapsul. */}
        <span aria-hidden className="navbar-progres" />
      </div>

      {/* Panel ponsel. Ponsel yang utama — peserta mendaftar dari HP. */}
      {open && (
        <div
          id="menu-ponsel"
          data-lenis-prevent
          className="navbar-ponsel mt-2 lg:hidden"
        >
          <nav aria-label={t("menu")} className="menu-ponsel-isi">
            {/* Pintasan: empat tujuan paling sering dari HP. */}
            <ul className="mp-pintas">
              {([
                ["allEvents", "/events"],
                ["calendar", "/calendar"],
                ["curation", "/curation"],
                ["photos", "/gallery/photos"],
              ] as const).map(([k, path], i) => (
                <li key={k} style={{ "--i": i } as CSSProperties}>
                  <Link href={path} onClick={() => setOpen(false)} aria-current={isActive(path) ? "page" : undefined} className="mp-ubin">
                    <span className="mp-ubin-ikon"><IkonMini nama={k === "curation" ? "badge-check" : MEGA[k].ikon} /></span>
                    <span className="mp-ubin-teks">{t(k)}</span>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Kelompok: kartu terlipat berikon + keterangan; yang memuat halaman aktif terbuka. */}
            <div className="mp-kelompok-daftar">
              {primaryNav.filter((g) => g.children).map((g, gi) => (
                <details key={g.key} className="mp-kelompok" open={kelompokAktif(g) || (gi === 0 && !primaryNav.some((x) => x.children && kelompokAktif(x)))} style={{ "--i": gi + 4 } as CSSProperties}>
                  <summary>
                    <span className="eyebrow">{t(g.key)}</span>
                    <span className="mp-jumlah tnum">{g.children!.length}</span>
                    <svg aria-hidden viewBox="0 0 24 24" className="mp-chevron" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
                  </summary>
                  <ul>
                    {g.children!.map((c) => {
                      const m = MEGA[c.key];
                      const aktif = pathname === c.path;
                      return (
                        <li key={c.path}>
                          <Link href={c.path} onClick={() => setOpen(false)} aria-current={aktif ? "page" : undefined} className="mp-item">
                            {m && <span className="mp-item-ikon"><IkonMini nama={m.ikon} /></span>}
                            <span className="min-w-0 flex-1">
                              <span className="mp-item-judul">{t(c.key)}</span>
                              {m && <span className="mp-item-ket">{locale === "en" ? m.en : m.id}</span>}
                            </span>
                            <span aria-hidden className="mp-item-panah">→</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              ))}
            </div>
          </nav>

          {/* Bilah bawah menempel: bahasa, tema, akun. */}
          <div className="mp-kaki">
            <div className="mp-pref">
              <LocaleSwitch />
              <ThemeToggle />
            </div>
            <TombolDasbor varian="menu" />
          </div>
        </div>
      )}
    </header>
  );
}
