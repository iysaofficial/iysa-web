# Standar proyek iysa-web

Aturan yang berlaku untuk SEMUA perubahan berikutnya di situs ini.

## 1. Path / URL: bahasa Inggris (standar industri)

Setiap segmen URL wajib berbahasa Inggris, huruf kecil, dan dipisah tanda hubung.
Tidak boleh ada segmen berbahasa Indonesia.

| Halaman | Path |
|---|---|
| Event | `/events`, `/events/[slug]` |
| Seri & edisi | `/events/series/[slug]`, `/events/series/[slug]/[year]` |
| Event afiliasi | `/events/affiliates` |
| Situs event | `/events/sites` |
| Kalender | `/calendar?month=YYYY-MM` |
| Kurasi | `/curation`, `/curation/[slug]`, `/curation/[slug]/[year]` |
| Mitra | `/partners`, `/partners/[slug]` (jangkar `#institutions`) |
| Profil | `/about` |
| Tim | `/team`, `/team/experts`, `/team/expert-staff` |
| Galeri | `/gallery/photos`, `/gallery/videos` |
| Kontak | `/contact` |
| Lainnya | `/newsletter`, `/faq`, `/status`, `/brand` |

Yang ikut berbahasa Inggris:
- **Parameter kueri**: `?q=`, `year`, `type`, `status`, `level`, `mode`,
  `division`, `role`, `scope`, `sector`, `country`, `category`, `language`,
  `topic`, `stars`, `channel`, `edition`, `month`.
- **Jangkar seksi** (`#about`, `#schedule`, `#fees`, …).

Nama folder parameter dinamis (`[berkas]`, `[tahun]`) tidak muncul di URL, jadi
boleh tetap.

Path lama berbahasa Indonesia dialihkan permanen (308) di `next.config.ts`
(`RUTE_LAMA`). Setiap kali path diganti nama, tambahkan baris pengalihannya.

**Teks UI, nama variabel, dan komentar** tetap berbahasa Indonesia, sesuai gaya
repo. Aturan Inggris hanya untuk URL.

## 2. Daftar data

Lihat `docs/identitas-merek.md` §7: wajib `PenyaringDaftar` (cari terindeks +
satu tombol Filter bermodal).

## 3. Identitas merek

Bentuk, gerak, dan bayangan mengikuti `docs/identitas-merek.md` dan halaman
`/brand`. Bayangan wajib memakai token `--bayang-*`.

## 4. Kerja lokal dulu

Uji di lokal (`npm run build` lalu `npx next start`). Deploy ke Vercel atau push
hanya kalau diminta pemilik, untuk menghemat kredit platform.
