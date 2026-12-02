"use client";

import { useEffect, useRef, useState } from "react";
import { ambilKembali, muatPengguna, segarkan, simpanToken, titipAksi, titipPesanMasuk, type AksiTertunda } from "@/lib/sesi";
import { KodeCadangan, LangkahDuaFaktor, teksMasuk } from "./masuk-modal";

/**
 * /auth/google/callback — pulang dari login Google (2026-12-02).
 *
 * Backend dasbor mengalihkan ke sini dengan `?token=&refresh_token=`,
 * `?tantangan=` (akun ber-2FA), atau `?error=`. Halaman ini:
 *  1. langsung menghapus token dari alamat (riwayat & Referer tidak membawanya);
 *  2. menyimpan token akses di sessionStorage tab ini, lalu SATU penyegaran
 *     dengan token di badan — jawabannya memasang kuki sesi di host dasbor
 *     (callback Google mungkin berjalan di host API lain), jadi dasbor ikut
 *     masuk dan kuki sesi lama milik akun lain tidak terpakai;
 *  3. menangani 2FA di tempat;
 *  4. memulangkan pengunjung ke halaman asalnya (jalur relatif yang disimpan
 *     sebelum berangkat, umur 30 menit) dan menitipkan aksi yang tertunda
 *     (mis. "tambah ke keranjang") untuk diselesaikan di sana.
 */
export function MasukGoogleKembali() {
  const [tahap, setTahap] = useState<{ jenis: "proses" } | { jenis: "2fa"; tantangan: string } | { jenis: "cadangan"; kode: string[] }>({ jenis: "proses" });
  const [en, setEn] = useState(false);
  const kembali = useRef<{ jalur: string | null; aksi: AksiTertunda | null }>({ jalur: null, aksi: null });
  const sekali = useRef(false);

  const pulang = (berhasil: boolean, batal = false) => {
    const { jalur, aksi } = kembali.current;
    titipAksi(aksi);
    if (!berhasil && !batal) titipPesanMasuk("google_gagal");
    window.location.replace(jalur ?? (en ? "/en" : "/id"));
  };
  const pulangRef = useRef(pulang);
  useEffect(() => {
    pulangRef.current = pulang;
  });

  useEffect(() => {
    if (sekali.current) return;
    sekali.current = true;
    const q = new URLSearchParams(window.location.search);
    window.history.replaceState(null, "", window.location.pathname);
    kembali.current = ambilKembali();
    const bahasaEn = kembali.current.jalur ? kembali.current.jalur.startsWith("/en") : !navigator.language.toLowerCase().startsWith("id");
    setEn(bahasaEn);
    document.documentElement.lang = bahasaEn ? "en" : "id";

    const tantangan = q.get("tantangan");
    const token = q.get("token");
    if (tantangan) {
      setTahap({ jenis: "2fa", tantangan });
      return;
    }
    if (q.get("error") || !token) {
      pulangRef.current(false);
      return;
    }
    simpanToken(token, q.get("refresh_token"));
    (async () => {
      await segarkan({ paksaBadan: true });
      await muatPengguna();
      pulangRef.current(true);
    })();
  }, []);

  const T = teksMasuk(en);
  return (
    <main className="akun-halaman">
      <div className="akun-modal akun-modal-statis">
        <div className="akun-modal-sampul">
          <span aria-hidden className="akun-orbit akun-orbit-1" />
          <span aria-hidden className="akun-orbit akun-orbit-2" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo/iysa-white-logo.webp" alt="IYSA" className="h-8 w-auto" />
          <p className="mt-3 font-serif text-[24px] leading-tight text-white">
            {tahap.jenis === "2fa" ? T.judul2fa : tahap.jenis === "cadangan" ? T.judulCadangan : en ? "Signing you in…" : "Sedang masuk…"}
          </p>
          <p className="mt-1 text-[13px] text-white/80">{tahap.jenis === "2fa" ? T.sub2fa : tahap.jenis === "cadangan" ? T.subCadangan : en ? "Finishing Google sign-in." : "Menyelesaikan masuk dengan Google."}</p>
        </div>
        <div className="akun-modal-isi">
          {tahap.jenis === "proses" && (
            <div className="grid place-items-center py-6">
              <span className="akun-putar" aria-label={T.memuat} />
            </div>
          )}
          {tahap.jenis === "2fa" && (
            <LangkahDuaFaktor
              en={en}
              tantangan={tahap.tantangan}
              onBatal={() => pulang(false, true)}
              onBerhasil={(c) => (c?.length ? setTahap({ jenis: "cadangan", kode: c }) : pulang(true))}
            />
          )}
          {tahap.jenis === "cadangan" && <KodeCadangan en={en} kode={tahap.kode} onSelesai={() => pulang(true)} />}
        </div>
      </div>
    </main>
  );
}
