"use client";

import { useLocale } from "next-intl";
import { DASBOR, bukaMasuk, inisial, keluar, namaDepan, useSesi } from "@/lib/sesi";
import { Ikon } from "./akun-ikon";
import { Popover } from "./akun-popover";

/**
 * Tombol akun di navbar (2026-12-02).
 *
 * Belum masuk → "Masuk": membuka modal masuk DI SITUS (masuk-modal.tsx),
 * bukan melempar ke halaman login dasbor.
 * Sudah masuk → avatar inisial + nama depan, bermenu: Dashboard, Pesanan
 * saya, Keluar. Sesinya satu dengan dasbor (lib/sesi.ts), jadi "Dashboard"
 * langsung terbuka tanpa login lagi.
 *
 * `varian="menu"` dipakai bilah bawah menu ponsel (site-header.tsx, .mp-kaki):
 * tombol lebar penuh, atau kartu akun ringkas bila sudah masuk.
 */
export { DASBOR };

export function TombolDasbor({ varian = "navbar" }: { varian?: "navbar" | "menu" }) {
  const en = useLocale() === "en";
  const s = useSesi();
  const T = teksAkun(en);
  const masuk = s.status === "masuk";
  const nama = s.nama ?? s.pengguna?.nama ?? null;
  const depan = namaDepan(nama) ?? T.akun;
  const foto = s.avatar ?? s.pengguna?.avatar ?? null;
  /* Foto profil bila ada (2026-12-02), selain itu inisial/ikon seperti semula. */
  const isiAvatar = foto ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={foto} alt="" className="h-full w-full rounded-[inherit] object-cover" referrerPolicy="no-referrer" />
  ) : nama ? inisial(nama) : <Ikon nama="orang" className="h-[60%] w-[60%]" />;

  if (varian === "menu") {
    if (!masuk) {
      return (
        <button type="button" className="tombol" onClick={() => bukaMasuk(null, null)} disabled={s.status === "memuat"}>
          {T.masuk}
          <span aria-hidden className="elektron"><span>→</span></span>
        </button>
      );
    }
    return (
      <div className="akun-kartu-ponsel">
        <div className="flex items-center gap-3">
          <span aria-hidden className={`akun-avatar akun-avatar-besar${foto ? " overflow-hidden p-0" : ""}`}>{isiAvatar}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-bold text-[var(--ink)]">{nama ?? T.akun}</span>
            <span className="block truncate text-[12px] text-[var(--ink-faint)]">{s.pengguna?.email ?? T.akunIysa}</span>
          </span>
          <button type="button" className="akun-ikon-tombol" aria-label={T.keluar} title={T.keluar} onClick={() => void keluar()}>
            <Ikon nama="keluar" className="h-[17px] w-[17px]" />
          </button>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <a href={`${DASBOR}/`} className="akun-pintas"><Ikon nama="kisi" className="h-4 w-4" />Dashboard</a>
          <a href={`${DASBOR}/shop/orders`} className="akun-pintas"><Ikon nama="kotak" className="h-4 w-4" />{T.pesanan}</a>
        </div>
      </div>
    );
  }

  if (!masuk) {
    return (
      <button
        type="button"
        onClick={() => bukaMasuk(null, null)}
        aria-busy={s.status === "memuat"}
        className="tombol-dasbor hidden items-center gap-1.5 rounded-full px-3 py-2 text-[13.5px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--bg-sunk)] sm:inline-flex"
      >
        <Ikon nama="orang" className="h-4 w-4" />
        {T.masuk}
      </button>
    );
  }

  return (
    <div className="hidden sm:block">
      <Popover
        label={T.menuAkun}
        lebar={300}
        kelasPemicu="akun-pemicu"
        judulPemicu={nama ?? undefined}
        pemicu={
          <>
            <span aria-hidden className={`akun-avatar${foto ? " overflow-hidden p-0" : ""}`}>{isiAvatar}</span>
            <span className="max-w-[9rem] truncate">{depan}</span>
            <Ikon nama="turun" className="akun-pemicu-panah h-3.5 w-3.5" />
          </>
        }
      >
        {(tutup) => (
          <div>
            <div className="akun-pop-profil">
              <span aria-hidden className={`akun-avatar akun-avatar-besar${foto ? " overflow-hidden p-0" : ""}`}>{isiAvatar}</span>
              <span className="min-w-0">
                <span className="block truncate font-serif text-[17px] leading-tight text-[var(--ink)]">{nama ?? T.akun}</span>
                <span className="mt-0.5 block truncate text-[12px] text-[var(--ink-faint)]">{s.pengguna?.email ?? T.akunIysa}</span>
              </span>
            </div>
            <ul className="akun-pop-daftar" role="list">
              <li>
                <a data-butir href={`${DASBOR}/`} className="akun-butir" onClick={tutup}>
                  <span className="akun-butir-ikon"><Ikon nama="kisi" className="h-4 w-4" /></span>
                  <span className="flex-1"><b>Dashboard</b><small>{T.dasborKet}</small></span>
                  <Ikon nama="keluar-situs" className="h-3.5 w-3.5 text-[var(--ink-faint)]" />
                </a>
              </li>
              <li>
                <a data-butir href={`${DASBOR}/shop/orders`} className="akun-butir" onClick={tutup}>
                  <span className="akun-butir-ikon"><Ikon nama="kotak" className="h-4 w-4" /></span>
                  <span className="flex-1"><b>{T.pesanan}</b><small>{T.pesananKet}</small></span>
                  <Ikon nama="keluar-situs" className="h-3.5 w-3.5 text-[var(--ink-faint)]" />
                </a>
              </li>
            </ul>
            <div className="border-t border-[var(--line)] p-1.5">
              <button
                data-butir
                type="button"
                className="akun-butir akun-butir-keluar"
                onClick={() => {
                  tutup();
                  void keluar();
                }}
              >
                <span className="akun-butir-ikon"><Ikon nama="keluar" className="h-4 w-4" /></span>
                <span className="flex-1"><b>{T.keluar}</b></span>
              </button>
            </div>
          </div>
        )}
      </Popover>
    </div>
  );
}

function teksAkun(en: boolean) {
  return en
    ? { masuk: "Sign in", akun: "Account", akunIysa: "IYSA account", menuAkun: "Account menu", keluar: "Sign out", pesanan: "My orders", pesananKet: "Merch orders & payments", dasborKet: "Registrations, bills, certificates" }
    : { masuk: "Masuk", akun: "Akun", akunIysa: "Akun IYSA", menuAkun: "Menu akun", keluar: "Keluar", pesanan: "Pesanan saya", pesananKet: "Pesanan & pembayaran merch", dasborKet: "Pendaftaran, tagihan, sertifikat" };
}
