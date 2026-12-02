# Identitas Merek IYSA

Versi hidup dokumen ini ada di situs: **`/id/brand`**. Setiap contoh di sana memakai
kelas yang sama dengan situsnya. Kalau dokumen ini dan halaman itu berbeda,
**kodenya yang benar**.

| Berkas | Isi |
|---|---|
| `src/app/globals.css` | warna, huruf, token gerak dasar, aturan `rise` |
| `src/app/bentuk-orbit.css` | bentuk Orbit, tombol, kartu, gerak Orbit |
| `src/components/orbit-hias.tsx` | cincin orbit dekoratif |
| `src/components/elektron.tsx` | lingkaran panah di ujung tombol |
| `scripts/contrast.mjs` | uji kontras; kalau gagal, build ikut gagal |

---

## 1. Lambang (sudah ada)

Lambangnya tiga orbit elips miring berwarna **navy, teal, dan koral**. Tiap orbit
berujung elektron bulat, dan ketiganya mengelilingi bola dunia. Logotype "IYSA"
berhuruf sans membulat.

- **Berkas resmi** ada di `public/media/logo/`:
  - `iysa-lockup.svg`: lambang + logotype, dipakai di navbar layar lebar.
  - `iysa-mark-traced.svg`: lambang saja.
  - `iysa-white-logo.webp`: versi di atas navy.
  - `iysa-wordmark.svg`: dipakai sebagai *mask* lewat `.wordmark-iysa`.
- Semuanya hasil tracing berkas asli. Jangan membuat ulang lambang dari geometri.
- **Jarak aman** di sekeliling lambang minimal setinggi huruf "I".
- **Di hero navy**, lambang 3D (`hero-atom.tsx`) memakai orbit putih, teal
  `#2ec4b6`, koral `#ff6b4a`, dan bola dunia putih berbenua biru.

## 2. Warna (sudah ada)

Palet situs selalu lolos WCAG. Warna lambang terpisah dari palet ini.

| Token | Terang | Gelap | Peran |
|---|---|---|---|
| `--navy` | `#0b2948` | `#a9c2f0` | struktur, judul, tombol utama (paling sering) |
| `--teal` | `#1f5fae` | `#8ab8ff` | tautan & penanda keadaan (sering, selalu kecil) |
| `--coral` | `#c2410c` | `#ff8a63` | **satu** ajakan utama per layar |
| `--ink` / `--ink-muted` / `--ink-faint` | `#0e1726` / `#4a5568` / `#6b7687` | terang | teks |
| `--bg` / `--bg-sunk` | `#ffffff` / `#f6f8fb` | `#0c1220` / `#131c2e` | latar, seksi selang-seling |
| `--logo-navy/teal/coral` | `#2f5490` `#2e9c97` `#ef5138` | `#7ea3e0` `#4fc4bc` `#ff7a5e` | lambang & orbit hias saja |

Ada dua bidang warna:
- `.tema-navy` dipakai pita info dan kaki halaman.
- `.tema-biru` dipakai pita ajakan.

Keduanya menimpa variabel warna, jadi komponen di dalamnya ikut terang.

## 3. Huruf (sudah ada)

- **Judul: Georgia (serif)**, ketebalan normal. Dipakai untuk judul, subjudul,
  kutipan visi, akronim, dan angka besar editorial.
- **Isi: Arial (sans)**. Dipakai untuk teks isi, navigasi, tombol, lencana, dan metadata.
- **Skala** (rasio 1,25): `text-hero`, `text-display`, `text-title`, `text-lead`.
  Panjang baris prosa maksimal 68ch.
- **Label seksi** `.eyebrow`: kapital kecil 11px, tebal, spasi 0,14em, teal.

## 4. Bentuk: ORBIT (baru, 1 Des 2026)

Semua bentuk diturunkan dari bagian-bagian lambang. Aturan umumnya: **tidak ada
sudut tajam 90° pada benda yang bisa disentuh.**

| Bentuk | Asal di lambang | Wujud | Kelas | Dipakai untuk |
|---|---|---|---|---|
| **Lekuk elektron** | celah silang + bola di ujung orbit | sudut kanan atas dilekuk KE DALAM (ceruk ¼ lingkaran), bola elektron berpanah duduk di ceruknya dengan celah | `a.kartu`, `.kartu-hidup` (+ `.jarak-lekuk` untuk baris teks teratas) | semua kartu yang bisa diklik — ceruk = tanda "bisa diklik" |
| **Ujung elektron** | bola di ujung goresan orbit | tombol kapsul dengan bola elektron berpanah di ujung kanan, DI DALAM kapsul (versi menonjol keluar ditolak); bergeser saat disentuh | `.tombol` + `<Elektron/>` | semua tombol |
| **Sudut seragam** | — | `--r-3` kartu statis, `--r-4` panel | `.orbit`, `.orbit-panel`, `.kartu` statis | poster, embed, panel, kartu angka |
| **Elektron** | bola di ujung orbit | lingkaran pejal | `.elektron`, `.titik-elektron` | wadah panah tombol, titik status |
| **Kapsul** | goresan orbit berujung bulat | pil | `.tombol`, `.kapsul`, `.isian-kapsul` | tombol, lencana, chip, isian |
| **Tetes** | bola dunia di pusat | 3 sudut bulat penuh + 1 kecil | `.tetes` | foto orang, avatar |
| **Busur** | orbit raksasa | tepi elips selebar layar, kedalaman `--busur-dalam` (56–160px); hero LURUS saat dibuka lalu melengkung saat digulir, footer lurus lalu melengkung saat tiba (`.busur-gulir`, `.busur-atas-gulir`) | `.busur-bawah`, `.busur-atas` | **hanya** akhir blok hero (`.busur-gulir`: lurus saat dibuka, melengkung saat digulir) & awal kaki halaman |
| **Orbit hias** | ketiga orbit | 3 cincin berwarna lambang, berputar | `<OrbitHias/>` | kepala halaman, panel Kurasi, kaki halaman, keadaan kosong |

### Skala lengkung

| Token | Nilai | Guna |
|---|---|---|
| `--r-1` | 6px | sudut kecil pasangan orbit |
| `--r-2` | 12px | ubin logo, isian persegi |
| `--r-3` | 22px | sudut besar kartu |
| `--r-4` | 36px | sudut besar panel |
| `--r-pil` | 999px | kapsul, elektron |
| `--lekuk` / `--lekuk-bola` | 54px / 32px | jari-jari ceruk & diameter bola elektron kartu |
| `--latar-lekuk` | warna latar | warna ceruk = latar di belakang kartu; seksi `sunk` mengisinya `--bg-sunk` |
| `--orbit-panel` | `36px 12px` | panel |
| `--tetes` | `50% 50% 50% 14%` | foto orang |

### Komponen

- **Tombol** memakai `<ButtonLink tone=…>` atau `.tombol` + `<Elektron/>`. Bentuknya
  kapsul dengan elektron berisi panah di kanan; versi kecilnya `.tombol-kecil`.
  - **Nada:** `navy` (bawaan), `outline`/`.tombol-garis`, `coral` (satu per layar),
    `putih` dan `garis-terang` (di atas navy/foto).
  - **Panah keluar situs** memakai `<Elektron keLuar/>` (↗).
- **Tautan "lihat semua"** memakai `<MoreLink>` (`.tautan-elektron`).
- **Kartu**:
  - `.kartu` adalah dasarnya. Bila elemennya `<a>`, ia otomatis hidup saat disentuh.
  - `.kartu-hidup` untuk kartu non-tautan yang berisi tautan.
  - `.kartu-teduh` untuk isi sekunder: latar cekung, tanpa bayang.
  - Gambar di dalam kartu diberi `.media-kartu` supaya membesar pelan.
- **Kisi kartu** berjarak `gap-4 lg:gap-5`. Kisi bergaris rambut (`gap-px`) sudah
  ditinggalkan.
- **Panel berwarna** memakai `.wadah-panel > .panel-orbit`: menjorok dari tepi layar
  dan diberi `<OrbitHias/>` samar di sudutnya.
- **Navigasi**:
  - Tautan menu `.nav-kapsul`; yang aktif memakai `.nav-aktif` (kapsul teal tipis).
  - Menu tarik `.menu-orbit` membuka dengan pantulan.
- **Bayang** bernuansa navy, bukan hitam: `--bayang-kartu` dan `--bayang-angkat`.

## 5. Gerak (baru, melengkapi yang sudah ada)

Prinsipnya ada tiga:
- **Benda yang disentuh memantul ramah (pegas).**
- **Benda yang datang meluncur tenang (lengkung).**
- **Dekorasi berputar seperti orbit, sangat pelan.**

| Token | Nilai | Guna |
|---|---|---|
| `--lengkung` | `cubic-bezier(.22,1,.36,1)` | masuk, pudar, foto hero (sudah ada) |
| `--pegas` | `cubic-bezier(.34,1.56,.64,1)` | tombol, angkat kartu, elektron |
| `--pegas-lembut` | `cubic-bezier(.3,1.3,.55,1)` | morf sudut orbit & tetes |
| `--gerak-cepat` | 150ms | warna hover (sudah ada) |
| `--gerak-sedang` | 300ms | angkat, bayang, pantul (sudah ada) |
| `--gerak-elektron` | 420ms | lontar panah |
| `--gerak-naik` | 500ms | `rise` (sudah ada) |
| `--gerak-morf` | 520ms | ceruk melebar, tetes berpindah sudut |

### Gerak khas IYSA

1. **Ceruk mekar.** Saat kartu disentuh, ceruknya melebar 12%, bola elektron
   berputar ke ↗ dan berubah teal, kartu terangkat 4px, dan bayangnya menebal.
2. **Lontar elektron.** Saat tombol disentuh, bola elektron bergeser 3px dan panahnya
   melesat keluar lalu masuk lagi dari sisi seberang.
3. **Pantul tekan.** Saat ditekan, tombol mengempis ke 96% lalu memantul balik.
4. **Lontar orbit.** Saat masuk layar karena digulir, elemen naik 28px dari skala 96%
   dan kemiringan −1,2°. Gerak ini memakai `.muncul` atau `.muncul-anak`, terikat
   gulir lewat `animation-timeline: view()`. Peramban yang belum mendukungnya
   langsung menampilkan elemen apa adanya.
5. **Riak elektron.** Titik status "pendaftaran dibuka" (`.titik-elektron.hidup`)
   memancarkan riak.
6. **Orbit hias.** Cincin berputar satu kali per 80–120 detik.
7. **Gerak yang sudah ada sebelumnya:**
   - `rise` dan `rise-stagger` (masuk saat dipasang).
   - Silang-pudar dan zoom foto hero.
   - Lambang 3D yang melayang.
   - Angka yang naik saat terlihat.

### Aturan yang tidak boleh dilanggar

1. **Animasi masuk tidak pernah menyentuh opacity.** Gunakan transform, `translate`,
   `scale`, atau `rotate` saja. Halaman pernah kosong di produksi karena aturan ini
   dilanggar.
2. **`prefers-reduced-motion` dihormati.** Dekorasi berhenti, sudut tidak berpindah,
   dan kartu tidak terangkat.
3. **Koral satu per layar.** Orbit hias selalu samar dan tidak pernah di belakang
   teks penting.
4. **Busur hanya di dua tempat:** akhir blok hero dan awal kaki halaman.

## 6. Larangan

- Sudut tajam pada tombol, kartu, atau chip.
- Radius seragam di keempat sudut kartu. Kartu wajib orbit; kapsul hanya untuk
  pil/tombol.
- Gradasi pelangi, bayangan hitam pekat, atau efek kaca di luar header.
- Lambang yang diregangkan, diwarnai ulang di luar palet `--logo-*`, atau disusun
  ulang dari geometri.
- Library animasi tambahan. Semua gerak ditulis dalam CSS murni; satu-satunya
  JavaScript gerak adalah `three` di hero.

## 7. Standar daftar data (1 Des 2026)

Setiap halaman/blok yang menampilkan banyak data hasil perulangan WAJIB memakai
`<PenyaringDaftar/>` (`src/components/penyaring-daftar.tsx`):

- **Satu kolom cari** (kapsul, ikon kaca pembesar, pintasan `/`). Indeksnya dibangun
  di server lewat `indeksCari(...)` dari SEMUA field (nama, akronim, tahun, kota,
  negara, kategori, label dua bahasa). Pencarian tak peka huruf besar/kecil &
  diakritik, semua kata harus cocok, dan cocok tanpa spasi ("isif2027").
- **Satu tombol Filter** (kapsul + bola elektron berisi jumlah filter aktif) yang
  membuka **modal** (`.modal-saring`: lembar bawah di ponsel, panel tengah di layar
  lebar). Isinya grup chip dengan hitungan dinamis; tombol "Tampilkan N hasil".
- Filter aktif tampil sebagai chip yang bisa dilepas satu-satu; jumlah hasil
  "N dari M data"; keadaan ditulis ke URL supaya bisa dibagikan.
- Tanpa JavaScript semua data tetap tampil (penyaringan hanya menyembunyikan).
- Jangan menulis chip saringan sendiri di halaman.

## 8. Bayangan (elevasi) — tema terang & gelap

Selalu pakai token; jangan menulis `box-shadow` sendiri. Tema terang: bayangan
bernuansa navy (`rgb(11 41 72 / …)`) supaya terasa cahaya, bukan lubang. Tema
gelap: hitam lebih pekat **plus garis cahaya tipis di tepi atas**
(`inset 0 1px 0 rgb(255 255 255 / .04–.06)`) supaya benda tetap terbaca di atas
latar gelap.

| Token | Tingkat | Dipakai untuk |
|---|---|---|
| `--bayang-1` | halus | tombol geser, ubin logo, lencana |
| `--bayang-2` | kartu | kartu diam, navbar kapsul diam (`--bayang-kartu`) |
| `--bayang-3` | angkat | kartu disentuh, dok kepala halaman, lencana angka (`--bayang-angkat`) |
| `--bayang-4` | mengambang | menu tarik/mega, modal filter, navbar saat digulir |
| `--bayang-cahaya` | pendaran teal | kartu aktif di etalase, fokus/sorotan |
| `--bayang-dalam` | inset | sumur, isian |
| `--bayang-panel` | panel besar | panel kepala halaman, panel Kurasi (terang: bayang navy; gelap: pendaran teal + garis koral tipis) |
| `--bayang-tombol` | tombol | pendaran warna tombolnya sendiri saat disentuh (diset di `.tombol`) |

Gerak bayangan: naik satu tingkat saat disentuh (2 → 3), transisi `--gerak-sedang`
dengan `--lengkung`.
