"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { gambarDashboard } from "@/lib/dashboard-event";
import type { ItemMerch } from "@/lib/merch";
import { PERISTIWA_PANEL, bukaPanelMerch, jumlahBarang, keranjang, useKeranjang, type BarisKeranjang, type TampilanPanel } from "@/lib/keranjang";
import { perluMasuk, useAksiMasuk } from "@/lib/sesi";
import { ada3D } from "./merch-3d";
import { MasukModal } from "./masuk-modal";
import { Checkout } from "./toko-checkout";
import { PanduanUkuran } from "./toko-panduan-ukuran";
import { Ikon } from "./akun-ikon";
import dynamic from "next/dynamic";

const Merch3D = dynamic(() => import("./merch-3d").then((m) => m.Merch3D), { ssr: false });

/**
 * Merch IYSA di situs resmi (2026-12-01).
 *
 *  - Gelembung kanan bawah — HANYA di beranda: tumpukan foto produk + label,
 *    mengintip sekali (kartu sorotan) bagi pengunjung yang belum pernah buka.
 *  - Panel (lembar kanan; di ponsel lembar bawah) — dipasang global supaya
 *    ikon keranjang di navbar bisa membukanya dari halaman mana pun:
 *      Katalog → kategori, kartu produk, "Segera hadir" bila belum berharga;
 *      Detail  → galeri, ukuran + panduan (lembar di dalam panel, bisa
 *                diperbesar), spesifikasi, jumlah, + keranjang / beli sekarang;
 *      Keranjang → ubah jumlah, subtotal, checkout;
 *      Checkout → DI SITUS (toko-checkout.tsx), bayar Midtrans Snap.
 *  - Siapa pun boleh melihat-lihat; menambah ke keranjang, beli sekarang, dan
 *    checkout wajib masuk → modal masuk dengan alasan singkat, lalu aksinya
 *    diselesaikan otomatis sesudah berhasil (lib/sesi.ts `perluMasuk`) —
 *    termasuk sesudah pulang dari login Google.
 *  - Modal masuk (masuk-modal.tsx) ikut dipasang di sini karena komponen ini
 *    satu-satunya lapisan global di layout.
 *
 * Harga di sini hanya tampilan; server menghitung ulang dari katalog.
 */
const WA_ADMIN = "6288213248890";
const KUNCI_DILIHAT = "iysa-merch-dilihat";

const rupiah = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
const dolar = (n: number) => `US$${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n)}`;
const gbr = (u: string | null, w: 128 | 256 | 320 | 640 | 960) => (u ? gambarDashboard(u, w) : null);

type Tampilan =
  | { jenis: "katalog" }
  | { jenis: "detail"; id: string }
  | { jenis: "keranjang" }
  | { jenis: "checkout"; sumber: "keranjang" | "langsung"; baris?: BarisKeranjang[] };

let janjiKatalog: Promise<ItemMerch[]> | null = null;
function ambilKatalog() {
  janjiKatalog ??= fetch("/api/merch")
    .then((r) => r.json())
    .then((j) => (Array.isArray(j.items) ? (j.items as ItemMerch[]) : []))
    .catch(() => {
      janjiKatalog = null;
      return [];
    });
  return janjiKatalog;
}

export function MerchPanel() {
  const en = useLocale() === "en";
  const T = useMemo(() => teks(en), [en]);
  const path = usePathname();
  const isi = useKeranjang();
  const [buka, setBuka] = useState(false);
  const [tampil, setTampil] = useState<Tampilan>({ jenis: "katalog" });
  const [items, setItems] = useState<ItemMerch[] | null>(null);
  const [kategori, setKategori] = useState<string | null>(null);
  const [intip, setIntip] = useState(false);
  const tombolTutup = useRef<HTMLButtonElement>(null);
  const [lapisEl, setLapisEl] = useState<HTMLDivElement | null>(null);
  const [kabar, setKabar] = useState<string | null>(null);

  /* Aksi yang menunggu login (juga sesudah kembali dari Google). */
  const bukaDi = useCallback((t: Tampilan) => {
    setTampil(t);
    setBuka(true);
    setIntip(false);
  }, []);
  const aksiTambah = useCallback(
    (d: unknown) => {
      keranjang.tambah(d as BarisKeranjang);
      bukaDi({ jenis: "keranjang" });
      setKabar(T.ditambah);
    },
    [bukaDi, T.ditambah],
  );
  const aksiBeli = useCallback((d: unknown) => bukaDi({ jenis: "checkout", sumber: "langsung", baris: [d as BarisKeranjang] }), [bukaDi]);
  const aksiCheckout = useCallback(() => bukaDi({ jenis: "checkout", sumber: "keranjang" }), [bukaDi]);
  useAksiMasuk("merch:tambah", aksiTambah);
  useAksiMasuk("merch:beli", aksiBeli);
  useAksiMasuk("merch:checkout", aksiCheckout);

  useEffect(() => {
    if (!kabar) return;
    const t = window.setTimeout(() => setKabar(null), 2600);
    return () => window.clearTimeout(t);
  }, [kabar]);

  const diBeranda = path === "/";

  /* Pil merch menumpang di dok kanan bawah milik live chat (obrolan-dok.tsx)
     supaya dua gelembung tidak pernah bertabrakan (keluhan pemilik). Dok belum
     ada (mis. komponen chat dicabut) → pil tetap tampil di tempatnya sendiri. */
  const [slotDok, setSlotDok] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => setSlotDok(document.getElementById("dok-slot")));
    return () => cancelAnimationFrame(id);
  }, []);

  /* Pratinjau gelembung butuh beberapa foto — muat katalog setelah halaman tenang. */
  useEffect(() => {
    if (!diBeranda) return;
    const id = window.setTimeout(() => ambilKatalog().then(setItems), 1800);
    return () => window.clearTimeout(id);
  }, [diBeranda]);

  /* Kartu intip sekali, bagi yang belum pernah membuka. */
  useEffect(() => {
    if (!diBeranda) return;
    let dilihat = true;
    try { dilihat = localStorage.getItem(KUNCI_DILIHAT) === "1"; } catch { /* abaikan */ }
    if (dilihat) return;
    const a = window.setTimeout(() => setIntip(true), 4500);
    const b = window.setTimeout(() => setIntip(false), 13000);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [diBeranda]);

  useEffect(() => {
    const dengar = (e: Event) => {
      const v = (e as CustomEvent<TampilanPanel>).detail;
      if (v === "checkout") {
        bukaDi({ jenis: "keranjang" });
        perluMasuk(T.alasanCheckout, { jenis: "merch:checkout" });
        return;
      }
      bukaDi({ jenis: v === "keranjang" ? "keranjang" : "katalog" });
    };
    window.addEventListener(PERISTIWA_PANEL, dengar);
    return () => window.removeEventListener(PERISTIWA_PANEL, dengar);
  }, [bukaDi, T.alasanCheckout]);

  useEffect(() => {
    if (!buka) return;
    ambilKatalog().then(setItems);
    try { localStorage.setItem(KUNCI_DILIHAT, "1"); } catch { /* abaikan */ }
    const asal = document.activeElement as HTMLElement | null;
    tombolTutup.current?.focus({ preventScroll: true });
    const bilah = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = `${bilah}px`;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      window.removeEventListener("keydown", esc);
      asal?.focus?.({ preventScroll: true });
    };
  }, [buka]);

  const jumlah = jumlahBarang(isi);
  const kategoriAda = [...new Set((items ?? []).map((x) => x.category).filter(Boolean))] as string[];
  const tersaring = (items ?? []).filter((x) => !kategori || x.category === kategori);
  const siapJual = (x: ItemMerch) => x.purchasable;
  const pratinjau = (items ?? []).filter((x) => x.image_url).slice(0, 3);
  const detail = tampil.jenis === "detail" ? items?.find((x) => x.id === tampil.id) ?? null : null;
  const subtotal = isi.reduce((n, x) => n + (x.harga ?? 0) * x.qty, 0);
  const barisCheckout = tampil.jenis === "checkout" ? (tampil.sumber === "langsung" ? tampil.baris ?? [] : isi) : [];

  return (
    <>
      {/* ── Gelembung (beranda saja) ── */}
      {diBeranda && !buka && (() => {
        const wadah = (
        <div className="merch-gelembung-wadah">
          {intip && (
            <div className="merch-intip" role="status">
              <button type="button" aria-label={T.tutup} className="merch-intip-tutup" onClick={() => setIntip(false)}>✕</button>
              <p className="eyebrow">{T.baru}</p>
              <p className="mt-1 font-serif text-[17px] leading-snug text-[var(--ink)]">{T.intip}</p>
            </div>
          )}
          <button type="button" className="merch-gelembung" onClick={() => bukaPanelMerch("katalog")} aria-label={T.buka}>
            <span className="merch-gelembung-foto" aria-hidden>
              {pratinjau.length ? (
                pratinjau.map((x, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={x.id} src={gbr(x.image_url, 128)!} alt="" style={{ "--i": i } as CSSProperties} />
                ))
              ) : (
                <span className="merch-gelembung-ikon">🛍</span>
              )}
            </span>
            <span className="merch-gelembung-teks">
              <b>Merch IYSA</b>
              <small>{items ? `${items.length} ${T.produk}` : T.lihat}</small>
            </span>
            {jumlah > 0 && <span className="penanda-angka tnum">{jumlah}</span>}
          </button>
        </div>
        );
        /* Hanya di dalam dok: sebelum slot siap, jangan tampil sendiri (dulu
           sempat fixed di atas tombol chat sepersekian detik — bertumpuk). */
        return slotDok ? createPortal(wadah, slotDok) : null;
      })()}

      {/* ── Panel ── */}
      {buka && (
        <div className="merch-lapis" data-lenis-prevent role="dialog" aria-modal="true" aria-label="Merch IYSA">
          <div className="merch-tirai" onClick={() => setBuka(false)} aria-hidden />
          <aside className={`merch-panel ${tampil.jenis === "detail" || tampil.jenis === "checkout" ? "is-lebar" : ""}`}>
            <header className="merch-panel-kepala">
              {tampil.jenis === "detail" ? (
                <button type="button" className="merch-kembali" onClick={() => setTampil({ jenis: "katalog" })}>← {T.katalog}</button>
              ) : tampil.jenis === "checkout" ? (
                <p className="flex items-center gap-2 font-serif text-[19px] text-[var(--ink)]">
                  <Ikon nama="gembok" className="h-4 w-4 text-[var(--teal)]" /> Checkout
                </p>
              ) : (
                <div role="tablist" className="merch-tab">
                  <button role="tab" type="button" aria-selected={tampil.jenis === "katalog"} className={tampil.jenis === "katalog" ? "is-aktif" : ""} onClick={() => setTampil({ jenis: "katalog" })}>{T.katalog}</button>
                  <button role="tab" type="button" aria-selected={tampil.jenis === "keranjang"} className={tampil.jenis === "keranjang" ? "is-aktif" : ""} onClick={() => setTampil({ jenis: "keranjang" })}>
                    {T.keranjang}{jumlah > 0 && <span className="penanda-angka tnum">{jumlah}</span>}
                  </button>
                </div>
              )}
              <button ref={tombolTutup} type="button" aria-label={T.tutup} className="merch-tutup" onClick={() => setBuka(false)}>✕</button>
            </header>

            <div className="merch-panel-isi">
              {/* Katalog */}
              {tampil.jenis === "katalog" && (
                <>
                  <div className="merch-sampul">
                    <p className="eyebrow !text-[#7fe3d6]">Official store</p>
                    <p className="mt-1 font-serif text-[26px] leading-tight">Merch IYSA</p>
                    <p className="mt-1 text-[13px] text-white/80">{T.sampul}</p>
                  </div>
                  {kategoriAda.length > 1 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {[null, ...kategoriAda].map((k) => (
                        <button key={k ?? "semua"} type="button" aria-pressed={kategori === k} onClick={() => setKategori(k)} className={`merch-chip ${kategori === k ? "is-aktif" : ""}`}>
                          {k ?? T.semua}
                        </button>
                      ))}
                    </div>
                  )}
                  {items === null ? (
                    <ul className="merch-kisi mt-4">{[0, 1, 2, 3].map((i) => <li key={i} className="merch-kartu is-memuat" />)}</ul>
                  ) : (
                    <ul className="merch-kisi mt-4">
                      {tersaring.map((x) => (
                        <li key={x.id}>
                          <button type="button" className="merch-kartu" onClick={() => setTampil({ jenis: "detail", id: x.id })}>
                            <span className="merch-kartu-foto">
                              {x.image_url && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={gbr(x.image_url, 320)!} alt="" loading="lazy" decoding="async" />
                              )}
                              {x.is_official && <span className="merch-lencana">Official</span>}
                              {ada3D(x.mockup) && <span className="merch-lencana-3d">3D</span>}
                              {x.stock_status !== "tersedia" && <span className={`merch-stok is-${x.stock_status}`}>{x.stock_status === "habis" ? T.habis : T.terbatas}</span>}
                            </span>
                            <span className="block px-3 pt-2.5 pb-3 text-left">
                              <span className="line-clamp-2 text-[13.5px] leading-snug font-bold text-[var(--ink)]">{x.name}</span>
                              <span className={`mt-1 block text-[13px] font-bold ${x.price ? "text-[var(--navy)]" : "text-[var(--ink-faint)]"}`}>
                                {x.price ? rupiah(x.price) : T.segera}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}

              {/* Detail */}
              {tampil.jenis === "detail" && detail && (
                <Detail key={detail.id} x={detail} T={T} en={en} siap={siapJual(detail)} lapisEl={lapisEl} />
              )}

              {/* Checkout */}
              {tampil.jenis === "checkout" && (
                <Checkout
                  en={en}
                  baris={barisCheckout}
                  sumber={tampil.sumber}
                  onKembali={() => setTampil(tampil.sumber === "keranjang" ? { jenis: "keranjang" } : { jenis: "katalog" })}
                  onKatalog={() => setTampil({ jenis: "katalog" })}
                />
              )}

              {/* Keranjang */}
              {tampil.jenis === "keranjang" && kabar && (
                <p className="merch-kabar" role="status"><Ikon nama="centang" className="h-4 w-4" />{kabar}</p>
              )}
              {tampil.jenis === "keranjang" && (
                isi.length === 0 ? (
                  <div className="merch-kosong">
                    <span aria-hidden className="text-[40px]">🛒</span>
                    <p className="mt-2 font-serif text-[19px] text-[var(--ink)]">{T.kosong}</p>
                    <button type="button" className="tombol tombol-kecil mt-4" onClick={() => setTampil({ jenis: "katalog" })}>{T.lihatKatalog}</button>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-2.5">
                    {isi.map((b) => (
                      <li key={`${b.id}-${b.ukuran}`} className="merch-baris">
                        {b.gambar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={gbr(b.gambar, 128)!} alt="" className="merch-baris-foto" />
                        ) : <span className="merch-baris-foto" />}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-bold text-[var(--ink)]">{b.nama}</span>
                          <span className="block text-[12px] text-[var(--ink-muted)]">{b.ukuran ? `${T.ukuran} ${b.ukuran} · ` : ""}{b.harga ? rupiah(b.harga) : T.segera}</span>
                          <span className="mt-1.5 flex items-center gap-2">
                            <Stepper n={b.qty} ubah={(q) => keranjang.ubahQty(b.id, b.ukuran, q)} T={T} />
                            <button type="button" className="text-[12px] text-[var(--ink-faint)] underline underline-offset-2 hover:text-[var(--coral)]" onClick={() => keranjang.hapus(b.id, b.ukuran)}>{T.hapus}</button>
                          </span>
                        </span>
                        {b.harga && <span className="tnum text-[13.5px] font-bold text-[var(--navy)]">{rupiah(b.harga * b.qty)}</span>}
                      </li>
                    ))}
                  </ul>
                )
              )}
            </div>

            {tampil.jenis === "keranjang" && isi.length > 0 && (
              <footer className="merch-panel-kaki">
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] text-[var(--ink-muted)]">{T.subtotal} · {jumlah} {T.barang}</span>
                  <span className="tnum font-serif text-[24px] font-bold text-[var(--navy)]">{rupiah(subtotal)}</span>
                </div>
                <p className="mt-1 text-[11.5px] leading-snug text-[var(--ink-faint)]">{T.catatan}</p>
                <button type="button" className="tombol mt-3 w-full justify-between" onClick={() => perluMasuk(T.alasanCheckout, { jenis: "merch:checkout" })}>
                  {T.checkout}
                  <span aria-hidden className="elektron"><span>→</span></span>
                </button>
              </footer>
            )}
            {/* Lapisan di atas isi panel (panduan ukuran) — di luar kotak gulir & topeng pudar. */}
            <div ref={setLapisEl} className="contents" />
          </aside>
        </div>
      )}
      <MasukModal />
    </>
  );
}

function Stepper({ n, ubah, T }: { n: number; ubah: (q: number) => void; T: ReturnType<typeof teks> }) {
  return (
    <span className="merch-stepper">
      <button type="button" aria-label={T.kurang} onClick={() => ubah(n - 1)}>−</button>
      <span className="tnum" aria-live="polite">{n}</span>
      <button type="button" aria-label={T.tambahSatu} onClick={() => ubah(Math.min(20, n + 1))}>+</button>
    </span>
  );
}

function Detail({ x, T, en, siap, lapisEl }: { x: ItemMerch; T: ReturnType<typeof teks>; en: boolean; siap: boolean; lapisEl: HTMLDivElement | null }) {
  const foto = [x.image_url ? { url: x.image_url, label: null } : null, ...x.gallery].filter(Boolean) as { url: string; label: string | null }[];
  const [aktif, setAktif] = useState(0);
  const punya3D = ada3D(x.mockup);
  const [mode, setMode] = useState<"3d" | "foto">(punya3D ? "3d" : "foto");
  const [ukuran, setUkuran] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [panduan, setPanduan] = useState(false);
  const tutupPanduan = useCallback(() => setPanduan(false), [setPanduan]);
  const perluUkuran = !!x.available_sizes?.length;
  const baris = (): BarisKeranjang => ({ id: x.id, ukuran, qty, nama: x.name, gambar: x.image_url, harga: x.price });
  const wa = `https://wa.me/${WA_ADMIN}?text=${encodeURIComponent(`Halo Admin IYSA, saya tertarik dengan merchandise "${x.name}". Bagaimana cara memesannya?`)}`;

  return (
    <div className="merch-detail">
      <div className="merch-detail-visual">
        {punya3D && (
          <div role="tablist" className="merch-mode">
            <button role="tab" type="button" aria-selected={mode === "3d"} className={mode === "3d" ? "is-aktif" : ""} onClick={() => setMode("3d")}>◈ {T.mode3d}</button>
            <button role="tab" type="button" aria-selected={mode === "foto"} className={mode === "foto" ? "is-aktif" : ""} onClick={() => setMode("foto")}>▣ {T.modeFoto}</button>
          </div>
        )}
        {mode === "3d" && punya3D ? (
          <Merch3D mockup={x.mockup!} label={T.label3d} />
        ) : (
          <>
            <div className="merch-detail-foto">
              {foto[aktif] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={foto[aktif].url} src={gbr(foto[aktif].url, 640)!} alt={foto[aktif].label ?? x.name} />
              )}
              {foto[aktif]?.label && <span className="merch-detail-label">{foto[aktif].label}</span>}
            </div>
            {foto.length > 1 && (
              <div className="mt-2 flex gap-1.5 overflow-x-auto tanpa-scrollbar">
                {foto.map((f, i) => (
                  <button key={f.url} type="button" aria-label={f.label ?? `${i + 1}`} aria-pressed={i === aktif} onClick={() => setAktif(i)} className={`merch-jempol ${i === aktif ? "is-aktif" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={gbr(f.url, 128)!} alt="" />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <div className="merch-detail-info">
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          {x.category && <p className="eyebrow">{x.category}{x.is_official ? " · Official" : ""}</p>}
          <p className="mt-1 font-serif text-[23px] leading-tight text-[var(--ink)]">{x.name}</p>
        </div>
        <div className="text-right">
          <p className={`tnum font-serif text-[22px] font-bold ${x.price ? "text-[var(--navy)]" : "text-[var(--ink-faint)]"}`}>{x.price ? rupiah(x.price) : T.segera}</p>
          {x.price_usd && <p className="tnum text-[12px] text-[var(--ink-faint)]">≈ {dolar(x.price_usd)}</p>}
        </div>
      </div>
      {x.description && <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-muted)]">{x.description}</p>}

      {perluUkuran && (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="eyebrow">{T.pilihUkuran}</p>
            {x.size_guide_url && (
              <button type="button" className="merch-panduan-tombol" onClick={() => setPanduan(true)}>
                <Ikon nama="perbesar" className="h-3.5 w-3.5" /> {T.panduan}
              </button>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {x.available_sizes!.map((u) => (
              <button key={u} type="button" aria-pressed={ukuran === u} onClick={() => setUkuran(u)} className={`merch-ukuran ${ukuran === u ? "is-aktif" : ""}`}>{u}</button>
            ))}
          </div>
        </div>
      )}

      {x.specs.length > 0 && (
        <dl className="merch-spek">
          {x.specs.map((s) => (
            <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
          ))}
        </dl>
      )}

      <div className="merch-detail-aksi">
        {siap ? (
          <>
            <Stepper n={qty} ubah={(q) => setQty(Math.max(1, q))} T={T} />
            <button
              type="button"
              disabled={perluUkuran && !ukuran}
              title={T.tambah}
              aria-label={T.tambah}
              className="tombol tombol-garis merch-tombol-tambah disabled:opacity-50"
              onClick={() => perluMasuk(T.alasanTambah, { jenis: "merch:tambah", data: baris() })}
            >
              <Ikon nama="tas" className="h-4 w-4" />
              <span>{T.keKeranjang}</span>
            </button>
            <button
              type="button"
              disabled={perluUkuran && !ukuran}
              className="tombol flex-1 justify-between disabled:opacity-50"
              onClick={() => perluMasuk(T.alasanBeli, { jenis: "merch:beli", data: baris() })}
            >
              {perluUkuran && !ukuran ? T.pilihDulu : T.beli}
              <span aria-hidden className="elektron"><span>→</span></span>
            </button>
          </>
        ) : (
          <div className="w-full">
            <p className="mb-2 text-[12.5px] text-[var(--ink-muted)]">{x.stock_status === "habis" ? T.habisKet : T.segeraKet}</p>
            <a href={wa} target="_blank" rel="noreferrer" className="tombol tombol-garis w-full justify-between">
              {T.tanyaWa} <span aria-hidden className="elektron"><span>↗</span></span>
            </a>
          </div>
        )}
      </div>
      </div>
      {panduan && x.size_guide_url && lapisEl &&
        createPortal(
          <PanduanUkuran url={x.size_guide_url} nama={x.name} ukuran={x.available_sizes ?? []} dipilih={ukuran} onPilih={setUkuran} onTutup={tutupPanduan} en={en} />,
          lapisEl,
        )}
    </div>
  );
}

function teks(en: boolean) {
  return en
    ? {
        buka: "Open IYSA merch", produk: "items", lihat: "See the collection", baru: "New", intip: "Official IYSA merch is here — tees, tumblers & more.",
        tutup: "Close", katalog: "Catalog", keranjang: "Cart", semua: "All", sampul: "Wear the science. Official goods from IYSA events.",
        segera: "Coming soon", habis: "Sold out", terbatas: "Limited", ukuran: "Size", hapus: "Remove", kosong: "Your cart is empty",
        lihatKatalog: "Browse the catalog", subtotal: "Subtotal", barang: "items",
        catatan: "Prices are confirmed at checkout. Pay via Midtrans virtual account. Pick up free at an IYSA event, or ship (fee billed separately).",
        checkout: "Checkout", kurang: "Decrease", tambahSatu: "Increase",
        pilihUkuran: "Size", panduan: "Size guide", pilihDulu: "Choose a size", tambah: "Add to cart", keKeranjang: "Cart", beli: "Buy now",
        alasanTambah: "Sign in to add items to your cart", alasanBeli: "Sign in to buy this item", alasanCheckout: "Sign in to check out", ditambah: "Added to cart",
        mode3d: "3D mockup", modeFoto: "Photos",
        label3d: { depan: "Front", samping: "Side", belakang: "Back", putar: "Spin", memuat: "Loading 3D model…", gagal: "3D preview unavailable", seret: "Drag to rotate" },
        habisKet: "Sold out for now. Ask the admin about restocks.", segeraKet: "Not on sale yet — the price is coming soon.", tanyaWa: "Ask admin on WhatsApp",
      }
    : {
        buka: "Buka merch IYSA", produk: "produk", lihat: "Lihat koleksi", baru: "Baru", intip: "Merch resmi IYSA sudah hadir — kaos, tumbler, dan lainnya.",
        tutup: "Tutup", katalog: "Katalog", keranjang: "Keranjang", semua: "Semua", sampul: "Pakai sainsnya. Barang resmi dari ajang-ajang IYSA.",
        segera: "Segera hadir", habis: "Habis", terbatas: "Terbatas", ukuran: "Ukuran", hapus: "Hapus", kosong: "Keranjang masih kosong",
        lihatKatalog: "Lihat katalog", subtotal: "Subtotal", barang: "barang",
        catatan: "Harga dipastikan saat checkout. Bayar lewat virtual account Midtrans. Ambil gratis di event IYSA, atau dikirim (ongkir ditagih terpisah).",
        checkout: "Checkout", kurang: "Kurangi", tambahSatu: "Tambah",
        pilihUkuran: "Ukuran", panduan: "Panduan ukuran", pilihDulu: "Pilih ukuran dulu", tambah: "Tambah ke keranjang", keKeranjang: "Keranjang", beli: "Beli sekarang",
        alasanTambah: "Masuk dulu untuk menambah ke keranjang", alasanBeli: "Masuk dulu untuk membeli", alasanCheckout: "Masuk dulu untuk checkout", ditambah: "Ditambahkan ke keranjang",
        mode3d: "Mockup 3D", modeFoto: "Foto",
        label3d: { depan: "Depan", samping: "Samping", belakang: "Belakang", putar: "Putar", memuat: "Memuat model 3D…", gagal: "Pratinjau 3D tidak tersedia", seret: "Seret untuk memutar" },
        habisKet: "Stok sedang habis. Tanyakan jadwal restok ke admin.", segeraKet: "Belum dijual — harga segera hadir.", tanyaWa: "Tanya admin via WhatsApp",
      };
}
