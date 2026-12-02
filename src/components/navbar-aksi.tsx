"use client";

import { useSyncExternalStore, useTransition, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { getServerSnapshot, getSnapshot, setTheme, subscribe, type ThemeMode } from "@/lib/theme-store";
import { DASBOR, useSesi } from "@/lib/sesi";
import { bukaPanelMerch, jumlahBarang, useKeranjang } from "@/lib/keranjang";
import { gambarDashboard } from "@/lib/dashboard-event";
import { Ikon, type NamaIkon } from "./akun-ikon";
import { KepalaPop, Popover } from "./akun-popover";

/**
 * Aksi kanan navbar (dirombak 2026-12-02):
 *  - Preferensi: bahasa & tema — kontrol bersegmen berlabel + ikon, indikator
 *    yang meluncur, panah kiri/kanan untuk berpindah;
 *  - Notifikasi (sudah masuk & backend mengirim ringkasan): kepala berangka,
 *    baris berikon dengan waktu relatif, keadaan kosong;
 *  - Keranjang: popover keranjang mini (foto, ukuran, jumlah, subtotal) →
 *    "Lihat keranjang" / "Checkout" membuka panel merch.
 * Kerangka popover (posisi, fokus, papan ketik): akun-popover.tsx.
 */

/* ── Kontrol bersegmen ────────────────────────────────────────────────── */
function Segmen<T extends string>({ label, nilai, pilihan, ubah, sibuk }: { label: string; nilai: T; pilihan: { v: T; label: string; ikon?: NamaIkon; kode?: string }[]; ubah: (v: T) => void; sibuk?: boolean }) {
  const i = Math.max(0, pilihan.findIndex((p) => p.v === nilai));
  const tekan = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    e.stopPropagation();
    const ke = (i + (e.key === "ArrowRight" ? 1 : -1) + pilihan.length) % pilihan.length;
    ubah(pilihan[ke].v);
    (e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")[ke])?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className="akun-segmen" style={{ "--n": pilihan.length, "--i": i } as CSSProperties} onKeyDown={tekan} data-sibuk={sibuk || undefined}>
      <span aria-hidden className="akun-segmen-penanda" />
      {pilihan.map((p) => {
        const aktif = p.v === nilai;
        return (
          <button
            key={p.v}
            type="button"
            role="radio"
            aria-checked={aktif}
            tabIndex={aktif ? 0 : -1}
            data-fokus-awal={aktif && p.kode ? "" : undefined}
            className={aktif ? "is-aktif" : ""}
            onClick={() => ubah(p.v)}
          >
            {p.ikon ? <Ikon nama={p.ikon} className="h-[17px] w-[17px]" /> : <span className="akun-segmen-kode">{p.kode}</span>}
            <span>{p.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const NAMA_BAHASA: Record<Locale, string> = { id: "Indonesia", en: "English" };

export function PreferensiSitus() {
  const locale = useLocale() as Locale;
  const en = locale === "en";
  const path = usePathname();
  const router = useRouter();
  const [sibuk, mulai] = useTransition();
  const tema = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <Popover
      label={en ? "Language & theme" : "Bahasa & tema"}
      lebar={300}
      pemicu={
        <span className="flex items-center gap-1 text-[11px] font-bold tracking-wider">
          <Ikon nama="bola" className="h-4 w-4" />
          {en ? "EN" : "ID"}
        </span>
      }
    >
      {() => (
        <div>
          <KepalaPop judul={en ? "Preferences" : "Preferensi"} ket={en ? "Saved on this device" : "Tersimpan di perangkat ini"} />
          <div className="flex flex-col gap-4 px-4 pt-1 pb-4">
            <div>
              <p className="akun-pop-label">{en ? "Language" : "Bahasa"}</p>
              <Segmen<Locale>
                label={en ? "Language" : "Bahasa"}
                nilai={locale}
                sibuk={sibuk}
                pilihan={routing.locales.map((l) => ({ v: l, label: NAMA_BAHASA[l], kode: l.toUpperCase() }))}
                ubah={(l) => l !== locale && mulai(() => router.replace(path, { locale: l }))}
              />
            </div>
            <div>
              <p className="akun-pop-label">{en ? "Theme" : "Tema"}</p>
              <Segmen<ThemeMode>
                label={en ? "Theme" : "Tema"}
                nilai={tema}
                pilihan={[
                  { v: "light", label: en ? "Light" : "Terang", ikon: "matahari" },
                  { v: "dark", label: en ? "Dark" : "Gelap", ikon: "bulan" },
                  { v: "system", label: en ? "System" : "Sistem", ikon: "layar" },
                ]}
                ubah={setTheme}
              />
            </div>
          </div>
        </div>
      )}
    </Popover>
  );
}

/* ── Notifikasi ───────────────────────────────────────────────────────── */
function waktuRelatif(iso: string, en: boolean): string {
  const d = new Date(iso).getTime();
  if (!Number.isFinite(d)) return "";
  const s = Math.max(0, (Date.now() - d) / 1000);
  const rtf = new Intl.RelativeTimeFormat(en ? "en" : "id", { numeric: "auto", style: "short" });
  if (s < 60) return en ? "now" : "baru saja";
  if (s < 3600) return rtf.format(-Math.round(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  if (s < 7 * 86400) return rtf.format(-Math.round(s / 86400), "day");
  return new Date(d).toLocaleDateString(en ? "en-GB" : "id-ID", { day: "numeric", month: "short" });
}

const tautanDasbor = (u: string | null) => (!u ? `${DASBOR}/` : /^https?:/.test(u) ? u : `${DASBOR}${u.startsWith("/") ? "" : "/"}${u}`);

function ikonNotif(judul: string, url: string | null): NamaIkon {
  const t = `${judul} ${url ?? ""}`.toLowerCase();
  if (/shop|merch|pesanan|order/.test(t)) return "kotak";
  if (/bayar|tagihan|pay|invoice|bill/.test(t)) return "kartu";
  if (/jadwal|schedule|event|acara/.test(t)) return "kalender";
  return "lonceng";
}

export function LoncengNotif() {
  const en = useLocale() === "en";
  const s = useSesi();
  /* Lonceng hanya bila backend sudah mengirim ringkasan notifikasi (GET /api/auth/status). */
  if (s.status !== "masuk" || !s.notifikasi) return null;
  const n = s.notifikasi;
  return (
    <Popover label={en ? "Notifications" : "Notifikasi"} penanda={n.belum_dibaca} lebar={360} pemicu={<Ikon nama="lonceng" />}>
      {(tutup) => (
        <div>
          <KepalaPop
            judul={en ? "Notifications" : "Notifikasi"}
            ket={n.belum_dibaca ? (en ? `${n.belum_dibaca} unread` : `${n.belum_dibaca} belum dibaca`) : en ? "You're all caught up" : "Semua sudah dibaca"}
            kanan={!!n.belum_dibaca && <span className="akun-lencana-angka tnum">{n.belum_dibaca > 99 ? "99+" : n.belum_dibaca}</span>}
          />
          {n.terbaru.length > 0 ? (
            <ul className="akun-notif-daftar" role="list">
              {n.terbaru.map((x, i) => (
                <li key={x.id} style={{ "--i": i } as CSSProperties}>
                  <a data-butir href={tautanDasbor(x.url)} className={`akun-notif ${x.dibaca ? "" : "is-baru"}`} onClick={tutup}>
                    <span className="akun-notif-ikon"><Ikon nama={ikonNotif(x.judul, x.url)} className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="line-clamp-1 text-[13px] font-bold text-[var(--ink)]">{x.judul}</span>
                        <span className="shrink-0 text-[11px] text-[var(--ink-faint)]">{waktuRelatif(x.dibuat, en)}</span>
                      </span>
                      {x.isi && <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-[var(--ink-muted)]">{x.isi}</span>}
                    </span>
                    {!x.dibaca && <span aria-label={en ? "unread" : "belum dibaca"} className="akun-notif-titik" />}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <Kosong ikon="lonceng" judul={en ? "No notifications yet" : "Belum ada notifikasi"} ket={en ? "Payment and order updates will appear here." : "Kabar pembayaran dan pesanan muncul di sini."} />
          )}
          <a data-butir href={`${DASBOR}/`} className="akun-pop-kaki" onClick={tutup}>
            {en ? "Open dashboard" : "Buka dasbor"} <Ikon nama="keluar-situs" className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </Popover>
  );
}

function Kosong({ ikon, judul, ket, children }: { ikon: NamaIkon; judul: string; ket: string; children?: ReactNode }) {
  return (
    <div className="akun-kosong">
      <span className="akun-kosong-ikon"><Ikon nama={ikon} className="h-6 w-6" /></span>
      <p className="mt-3 font-serif text-[17px] text-[var(--ink)]">{judul}</p>
      <p className="mt-1 text-[12.5px] leading-snug text-[var(--ink-muted)]">{ket}</p>
      {children}
    </div>
  );
}

/* ── Keranjang mini ───────────────────────────────────────────────────── */
const rupiah = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`;

export function TombolKeranjang() {
  const en = useLocale() === "en";
  const s = useSesi();
  const isi = useKeranjang();
  const n = jumlahBarang(isi);
  if (s.status !== "masuk" && n === 0) return null;
  const subtotal = isi.reduce((t, x) => t + (x.harga ?? 0) * x.qty, 0);
  return (
    <Popover label={en ? `Cart (${n})` : `Keranjang (${n})`} penanda={n} lebar={340} pemicu={<Ikon nama="tas" />}>
      {(tutup) => (
        <div>
          <KepalaPop judul={en ? "Cart" : "Keranjang"} ket={n ? (en ? `${n} item${n > 1 ? "s" : ""}` : `${n} barang`) : undefined} />
          {isi.length === 0 ? (
            <Kosong ikon="tas" judul={en ? "Your cart is empty" : "Keranjang masih kosong"} ket={en ? "Official tees, tumblers and more." : "Kaos, tumbler, dan barang resmi lainnya."}>
              <button data-butir type="button" className="tombol tombol-kecil mt-4" onClick={() => { tutup(); bukaPanelMerch("katalog"); }}>
                {en ? "Browse merch" : "Lihat merch"}<span aria-hidden className="elektron"><span>→</span></span>
              </button>
            </Kosong>
          ) : (
            <>
              <ul className="akun-mini-daftar" role="list">
                {isi.slice(0, 4).map((b) => (
                  <li key={`${b.id}-${b.ukuran}`} className="akun-mini-baris">
                    {b.gambar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={gambarDashboard(b.gambar, 128)} alt="" className="akun-mini-foto" />
                    ) : <span className="akun-mini-foto" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-[var(--ink)]">{b.nama}</span>
                      <span className="block text-[12px] text-[var(--ink-faint)]">{b.ukuran ? `${b.ukuran} · ` : ""}{b.qty}×</span>
                    </span>
                    {b.harga && <span className="tnum text-[13px] font-bold text-[var(--navy)]">{rupiah(b.harga * b.qty)}</span>}
                  </li>
                ))}
              </ul>
              {isi.length > 4 && <p className="px-4 pb-1 text-[12px] text-[var(--ink-faint)]">+{isi.length - 4} {en ? "more" : "lainnya"}</p>}
              <div className="akun-mini-kaki">
                <div className="flex items-baseline justify-between">
                  <span className="text-[12.5px] text-[var(--ink-muted)]">Subtotal</span>
                  <span className="tnum font-serif text-[20px] font-bold text-[var(--navy)]">{rupiah(subtotal)}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button data-butir type="button" className="tombol tombol-garis tombol-kecil justify-center" onClick={() => { tutup(); bukaPanelMerch("keranjang"); }}>
                    {en ? "View cart" : "Lihat keranjang"}
                  </button>
                  <button data-butir type="button" className="tombol tombol-kecil justify-center" onClick={() => { tutup(); bukaPanelMerch("checkout"); }}>
                    Checkout
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </Popover>
  );
}
