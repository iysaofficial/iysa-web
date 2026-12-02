import type { Locale } from "@/i18n/routing";

/**
 * Tanya jawab umum (FAQ) peserta — dua bahasa, disusun mengikuti PERJALANAN
 * PESERTA (2026-12-02): daftar → akun → paket → bayar → data → ujian/penjurian
 * → hasil → merch → bantuan.
 *
 * ── Sumber ──────────────────────────────────────────────────────────────
 * Ditulis ulang dari pengetahuan sistem dasbor yang SEDANG BERJALAN
 * (skill pengetahuan-iysa: sistem.md, panduan-peserta.md, faq-wa.md), bukan
 * dari FAQ warisan situs lama. FAQ lama (`generated/faq.json`) masih menyuruh
 * peserta mengunggah bukti bayar lewat tautan Google Drive di invoice dan
 * menunggu kuitansi 7 hari kerja — alur itu sudah diganti dasbor (VA Midtrans,
 * kuitansi unduh sendiri), jadi jawabannya menyesatkan.
 *
 * ── Aturan menulis jawaban ──────────────────────────────────────────────
 *  - Jangan menjanjikan yang tidak dikerjakan sistem: kartu kredit/debit
 *    BELUM aktif, tidak ada refund lewat dasbor, sertifikat peserta invensi
 *    tidak bisa diunduh.
 *  - Harga & tanggal berubah per edisi → arahkan ke halaman edisi/guidebook,
 *    jangan ditulis angkanya di sini.
 *  - `slug` berbahasa Inggris dan sama di kedua bahasa: dipakai sebagai
 *    jangkar `#slug` (tautan langsung ke satu pertanyaan) — JANGAN diganti
 *    setelah terbit, tautan yang sudah dibagikan akan mati.
 */

export type GrupFaq =
  | "registration"
  | "account"
  | "packages"
  | "payment"
  | "data"
  | "exam"
  | "judging"
  | "results"
  | "merch"
  | "help";

/** Urutan grup = urutan perjalanan peserta. */
export const URUTAN_GRUP: GrupFaq[] = [
  "registration",
  "account",
  "packages",
  "payment",
  "data",
  "exam",
  "judging",
  "results",
  "merch",
  "help",
];

/** Topik formulir kontak yang paling dekat dengan tiap grup FAQ. */
export const TOPIK_KONTAK: Record<GrupFaq, string> = {
  registration: "registration",
  account: "registration",
  packages: "payment",
  payment: "payment",
  data: "registration",
  exam: "exam",
  judging: "results",
  results: "results",
  merch: "other",
  help: "other",
};

type Isi = { q: string; a: string };
type Butir = { slug: string; group: GrupFaq; id: Isi; en: Isi };

const BUTIR: Butir[] = [
  /* ── 1. Pendaftaran ─────────────────────────────────────────────── */
  {
    slug: "how-to-register",
    group: "registration",
    id: {
      q: "Bagaimana cara mendaftar ke ajang invensi IYSA?",
      a: "Pendaftaran berlangsung dua langkah. Pertama, isi lamaran ringkas di halaman /register situs resmi ajang: data ketua, sekolah, kategori, judul proyek, dan paket. Kedua, setelah lamaran ditinjau dan diterima panitia, Anda menerima surel berisi tautan \"Lengkapi data\" untuk mengisi data lengkap tim (anggota, pembimbing, sekolah, alamat, ukuran kaos) di dasbor peserta. Akun dasbor dibuat otomatis.",
    },
    en: {
      q: "How do I register for an IYSA invention competition?",
      a: "Registration has two steps. First, submit a short application on the /register page of the competition's official website: team leader, school, category, project title and package. Second, once the committee has reviewed and accepted the application, you receive an email with a \"Complete your data\" link to fill in the full team details (members, supervisor, school, address, T-shirt sizes) in the participant dashboard. Your dashboard account is created automatically.",
    },
  },
  {
    slug: "application-review",
    group: "registration",
    id: {
      q: "Bagaimana saya tahu lamaran saya diterima?",
      a: "Hasil peninjauan dikirim ke alamat surel yang Anda isi saat mendaftar. Mulai edisi 2027, judul proyek juga diperiksa kemiripannya (plagiarisme); LoA dan tagihan baru terbit setelah judul lolos pemeriksaan. Belum menerima surel? Periksa folder Spam atau Promosi.",
    },
    en: {
      q: "How will I know my application has been accepted?",
      a: "The review result is sent to the email address you used to register. From the 2027 editions onward, the project title is also checked for similarity (plagiarism); the LoA and invoice are only issued once the title passes. No email yet? Check your Spam or Promotions folder.",
    },
  },
  {
    slug: "olympiad-registration",
    group: "registration",
    id: {
      q: "Bagaimana cara mendaftar olimpiade IYORA?",
      a: "Daftar di halaman /register situs ajang olimpiade (alamatnya berbentuk <akronim>.iyora.or.id). Pendaftaran bisa dilakukan ketua tim atau pembimbing, dan pembimbing boleh mendaftarkan banyak tim. Tagihan dibuat per tim, lalu dibayar lewat dasbor dashboard.iyora.or.id.",
    },
    en: {
      q: "How do I register for an IYORA olympiad?",
      a: "Register on the /register page of the olympiad's website (its address looks like <acronym>.iyora.or.id). Either the team leader or a supervisor can register, and a supervisor may register several teams. Invoices are issued per team and paid through the dashboard at dashboard.iyora.or.id.",
    },
  },
  {
    slug: "team-size",
    group: "registration",
    id: {
      q: "Berapa anggota dalam satu tim? Boleh mendaftar sendiri?",
      a: "Boleh mendaftar sendiri (individu). Batas anggota mengikuti paket yang dipilih: pada ajang invensi umumnya paling banyak 6 orang termasuk ketua, sedangkan olimpiade mengikuti batas edisinya (umumnya 2 orang termasuk ketua). Angka pastinya tertera di paket dan guidebook edisi.",
    },
    en: {
      q: "How many members can a team have? Can I join alone?",
      a: "Yes, you can join as an individual. The member limit follows the chosen package: invention competitions usually allow up to 6 people including the leader, while olympiads follow the edition's limit (usually 2 including the leader). The exact number is stated in the package and the edition's guidebook.",
    },
  },
  {
    slug: "supervisor-required",
    group: "registration",
    id: {
      q: "Apakah tim wajib punya pembimbing?",
      a: "Pada ajang invensi IYSA, setiap tim wajib punya satu pembimbing (guru atau dosen), kecuali jenjang universitas. Pada olimpiade IYORA pembimbing tidak wajib. Satu orang tidak bisa menjadi peserta sekaligus pembimbing di edisi yang sama.",
    },
    en: {
      q: "Does a team need a supervisor?",
      a: "For IYSA invention competitions every team needs one supervisor (a teacher or lecturer), except at university level. For IYORA olympiads a supervisor is optional. One person cannot be both a participant and a supervisor in the same edition.",
    },
  },
  {
    slug: "loa-and-invoice",
    group: "registration",
    id: {
      q: "Kapan saya menerima LoA dan tagihan?",
      a: "LoA (Letter of Acceptance) dan tagihan terbit otomatis setelah lamaran diterima dan data tim dilengkapi; mulai edisi 2027 keduanya menunggu judul lolos pemeriksaan. Keduanya dikirim ke surel dan selalu bisa diunduh dari dasbor tim (menu Tagihan atau kartu Dokumen).",
    },
    en: {
      q: "When do I receive the LoA and the invoice?",
      a: "The LoA (Letter of Acceptance) and the invoice are issued automatically once the application is accepted and the team data is complete; from the 2027 editions they wait until the title passes the check. Both are emailed to you and can always be downloaded from the team dashboard (the Bills menu or the Documents card).",
    },
  },
  {
    slug: "whatsapp-group",
    group: "registration",
    id: {
      q: "Di mana tautan grup WhatsApp peserta?",
      a: "Tautan grup WhatsApp edisi dicantumkan di LoA. Bila tautannya tidak bisa dibuka atau sudah kedaluwarsa, hubungi admin agar dikirim ulang.",
    },
    en: {
      q: "Where is the participants' WhatsApp group link?",
      a: "The edition's WhatsApp group link is printed in your LoA. If the link does not open or has expired, contact the admin to have it re-sent.",
    },
  },
  {
    slug: "curation",
    group: "registration",
    id: {
      q: "Apakah ajang IYSA sudah dikurasi Puspresnas?",
      a: "Seluruh ajang IYSA yang sudah selesai didaftarkan ke kurasi Puspresnas dan dapat dilihat di SIMT Puspresnas. Ringkasannya per ajang ada di halaman Kurasi situs ini.",
    },
    en: {
      q: "Are IYSA competitions curated by Puspresnas?",
      a: "Every completed IYSA competition is submitted for Puspresnas curation and can be checked in SIMT Puspresnas. A summary per competition is on this site's Curation page.",
    },
  },

  /* ── 2. Akun & dasbor ───────────────────────────────────────────── */
  {
    slug: "one-account",
    group: "account",
    id: {
      q: "Apakah saya perlu membuat akun sendiri?",
      a: "Tidak perlu. Akun dibuat otomatis saat pendaftaran diterima. Satu akun berlaku untuk semua lembaga (IYSA, IYORA, ICGI) dan semua ajang yang Anda ikuti; masuk lewat dashboard.iysa.or.id atau tombol Masuk di situs ini.",
    },
    en: {
      q: "Do I need to create an account myself?",
      a: "No. Your account is created automatically when your registration is accepted. One account works for every institution (IYSA, IYORA, ICGI) and every competition you join; sign in at dashboard.iysa.or.id or with the Sign in button on this site.",
    },
  },
  {
    slug: "password",
    group: "account",
    id: {
      q: "Saya belum punya atau lupa kata sandi.",
      a: "Di halaman masuk, pilih \"Lupa kata sandi?\" lalu isi surel Anda. Akun yang belum pernah punya sandi dikirimi tautan aktivasi; tautan atur ulang sandi berlaku 1 jam. Anda juga bisa masuk dengan Google, asalkan alamat surelnya sama persis dengan yang didaftarkan.",
    },
    en: {
      q: "I don't have a password yet, or I forgot it.",
      a: "On the sign-in page choose \"Forgot password?\" and enter your email. Accounts that never had a password receive an activation link; a password-reset link is valid for 1 hour. You can also sign in with Google, as long as it is exactly the same email address you registered with.",
    },
  },
  {
    slug: "my-events-empty",
    group: "account",
    id: {
      q: "Setelah masuk, halaman Event Saya kosong.",
      a: "Biasanya karena Anda masuk dengan surel lain, sering kali lewat akun Google yang berbeda. Keluar, lalu masuk lagi memakai surel yang dipakai saat mendaftar.",
    },
    en: {
      q: "After signing in, My Events is empty.",
      a: "This usually means you signed in with a different email, often through another Google account. Sign out and sign in again with the email you registered with.",
    },
  },
  {
    slug: "no-email-received",
    group: "account",
    id: {
      q: "Saya tidak menerima surel dari panitia.",
      a: "Surel sistem dikirim dari noreply@iysa.or.id (olimpiade: noreply@iyora.or.id). Periksa folder Spam atau Promosi. Dokumen penting seperti LoA, tagihan, dan kuitansi juga bisa diunduh langsung dari dasbor.",
    },
    en: {
      q: "I'm not receiving emails from the committee.",
      a: "System emails come from noreply@iysa.or.id (olympiads: noreply@iyora.or.id). Check your Spam or Promotions folder. Key documents such as the LoA, invoice and receipt can also be downloaded straight from the dashboard.",
    },
  },
  {
    slug: "change-account-email",
    group: "account",
    id: {
      q: "Bisakah saya mengganti surel, nama, atau nomor telepon akun?",
      a: "Nama, nomor telepon, dan sekolah bisa diubah sendiri di halaman Profil dasbor. Surel akun tidak bisa diubah sendiri; hubungi admin untuk menggantinya.",
    },
    en: {
      q: "Can I change my account's email, name or phone number?",
      a: "You can change your name, phone number and school yourself on the dashboard Profile page. The account email cannot be changed by yourself; contact the admin to change it.",
    },
  },

  /* ── 3. Paket & tagihan ─────────────────────────────────────────── */
  {
    slug: "per-team-or-per-person",
    group: "packages",
    id: {
      q: "Biaya dihitung per tim atau per orang?",
      a: "Tergantung paketnya. Sebagian besar paket (Indonesia Online, Indonesia Offline, International Online, International Offline) dihitung per tim, sedangkan Full Pack dihitung per orang. Olimpiade IYORA selalu per tim. Harga dan isi tiap paket tercantum di halaman edisi dan guidebook.",
    },
    en: {
      q: "Is the fee per team or per person?",
      a: "It depends on the package. Most packages (Indonesia Online, Indonesia Offline, International Online, International Offline) are priced per team, while Full Pack is priced per person. IYORA olympiads are always per team. Prices and inclusions are listed on each edition page and in its guidebook.",
    },
  },
  {
    slug: "online-vs-offline",
    group: "packages",
    id: {
      q: "Apa beda paket online dan offline?",
      a: "Paket online berarti penjurian daring lewat Zoom; untuk peserta Indonesia, sertifikat dan medali dikirim ke alamat Anda. Paket offline berarti hadir di lokasi acara, umumnya sudah termasuk kaos, booth, sertifikat, dan medali. Peserta internasional punya paket sendiri; pilihan Asia Tenggara atau luar Asia Tenggara mengikuti negara tim. Isi tiap paket bisa berbeda per edisi, jadi periksa rinciannya.",
    },
    en: {
      q: "What's the difference between online and offline packages?",
      a: "Online packages mean online judging via Zoom; for Indonesian participants, certificates and medals are shipped to your address. Offline packages mean attending in person and usually include a T-shirt, booth, certificate and medal. International participants have their own packages; the Southeast Asia or outside-Southeast-Asia option follows the team's country. Inclusions can differ per edition, so check the details.",
    },
  },
  {
    slug: "change-package",
    group: "packages",
    id: {
      q: "Bisakah saya mengganti paket?",
      a: "Selama tagihan belum dibayar, paket bisa diganti lewat ikon pensil \"Ubah Invoice\" di menu Tagihan, asalkan jumlah anggota muat di paket baru. Setelah tagihan lunas atau buktinya sedang diverifikasi, paket terkunci: ajukan lewat menu Perbaikan data atau hubungi admin.",
    },
    en: {
      q: "Can I change my package?",
      a: "As long as the invoice is unpaid, you can change the package with the pencil icon \"Edit Invoice\" in the Bills menu, provided the team size fits the new package. Once the invoice is paid or its proof is being verified, the package is locked: request the change through Data correction or contact the admin.",
    },
  },
  {
    slug: "add-ons-after-payment",
    group: "packages",
    id: {
      q: "Bisakah menambah kaos atau wisata setelah membayar?",
      a: "Bisa. Setelah lunas, Anda masih boleh mengganti ukuran kaos serta menambah kaos atau wisata; tambahannya otomatis menjadi tagihan tambahan. Mengubah medali atau membatalkan item yang sudah dibayar diurus admin.",
    },
    en: {
      q: "Can I add T-shirts or a tour after paying?",
      a: "Yes. After payment you can still change T-shirt sizes and add T-shirts or tours; the additions automatically become an additional invoice. Changing medals or cancelling items that are already paid is handled by the admin.",
    },
  },
  {
    slug: "discount",
    group: "packages",
    id: {
      q: "Ada potongan harga?",
      a: "Ada potongan untuk sekolah yang mengirim lebih dari lima tim ke ajang IYSA (tidak berlaku di olimpiade IYORA). Potongan diberikan berupa kode diskon yang dimasukkan di menu Tagihan sebelum membayar; kode hanya memotong biaya paket, bukan kaos atau medali.",
    },
    en: {
      q: "Are there any discounts?",
      a: "Schools sending more than five teams to an IYSA competition get a discount (not available for IYORA olympiads). It is given as a discount code that you enter in the Bills menu before paying; the code only reduces the package fee, not T-shirts or medals.",
    },
  },

  /* ── 4. Pembayaran ──────────────────────────────────────────────── */
  {
    slug: "how-to-pay",
    group: "payment",
    id: {
      q: "Bagaimana cara membayar biaya pendaftaran?",
      a: "Peserta Indonesia membayar lewat Virtual Account (VA) Midtrans dari menu Tagihan di dasbor: pilih tim, pilih bank (antara lain BNI, BRI, Mandiri, Permata, CIMB), salin nomor VA, lalu transfer dengan nominal persis seperti yang tertera. Status lunas tercatat otomatis dalam beberapa menit, jadi tidak perlu mengunggah bukti.",
    },
    en: {
      q: "How do I pay the registration fee?",
      a: "Indonesian participants pay by Midtrans Virtual Account (VA) from the Bills menu in the dashboard: select the team, choose a bank (including BNI, BRI, Mandiri, Permata, CIMB), copy the VA number and transfer exactly the amount shown. The payment is recorded automatically within a few minutes, so there is no need to upload proof.",
    },
  },
  {
    slug: "va-service-fee",
    group: "payment",
    id: {
      q: "Mengapa nominal VA lebih besar dari tagihan?",
      a: "Biaya layanan VA dibebankan Midtrans kepada pembayar, sehingga nominal VA = tagihan + biaya layanan. Transfer persis sesuai nominal VA agar tercatat otomatis.",
    },
    en: {
      q: "Why is the VA amount higher than the invoice?",
      a: "Midtrans charges the VA service fee to the payer, so the VA amount is the invoice plus that fee. Transfer exactly the VA amount so it is recorded automatically.",
    },
  },
  {
    slug: "card-payment",
    group: "payment",
    id: {
      q: "Bisakah membayar dengan kartu kredit atau debit?",
      a: "Belum. Pembayaran dengan kartu kredit/debit belum aktif. Peserta Indonesia membayar lewat Virtual Account; peserta internasional lewat transfer manual.",
    },
    en: {
      q: "Can I pay by credit or debit card?",
      a: "Not yet. Card payments are not active. Indonesian participants pay by Virtual Account; international participants pay by manual bank transfer.",
    },
  },
  {
    slug: "international-payment",
    group: "payment",
    id: {
      q: "Bagaimana peserta internasional membayar?",
      a: "Peserta internasional membayar dengan transfer manual ke rekening USD lembaga yang tertera di menu Tagihan, menuliskan berita transfer persis seperti yang diminta, lalu mengunggah bukti transfer (JPG, PNG, atau PDF, maksimal 5 MB). Bukti diverifikasi admin dalam 1–2 hari kerja.",
    },
    en: {
      q: "How do international participants pay?",
      a: "International participants pay by manual transfer to the institution's USD account shown in the Bills menu, using the exact transfer reference requested, and then upload the proof of transfer (JPG, PNG or PDF, max 5 MB). The admin verifies it within 1–2 working days.",
    },
  },
  {
    slug: "bulk-payment",
    group: "payment",
    id: {
      q: "Bisakah pembimbing membayar banyak tim sekaligus?",
      a: "Bisa. Centang beberapa tim di menu Tagihan lalu bayar dengan satu VA, sehingga biaya layanan hanya dikenakan sekali. Setelah itu, jangan membayar tim-tim tersebut satu per satu lagi.",
    },
    en: {
      q: "Can a supervisor pay for several teams at once?",
      a: "Yes. Tick several teams in the Bills menu and pay with a single VA, so the service fee is charged only once. After that, do not pay those teams again one by one.",
    },
  },
  {
    slug: "payment-deadline",
    group: "payment",
    id: {
      q: "Jam berapa batas pembayaran?",
      a: "Batas pembayaran dan batas pengumpulan full paper adalah pukul 23.59 WIB pada tanggal yang tercantum di jadwal edisi.",
    },
    en: {
      q: "What time is the payment deadline?",
      a: "Payment and full-paper deadlines are at 23:59 Western Indonesian Time (WIB, UTC+7) on the date listed in the edition's schedule.",
    },
  },
  {
    slug: "receipt",
    group: "payment",
    id: {
      q: "Di mana saya mendapatkan kuitansi pembayaran?",
      a: "Kuitansi bisa diunduh dari dasbor tim begitu tagihan berstatus Lunas, bersama LoA dan invoice.",
    },
    en: {
      q: "Where do I get the payment receipt?",
      a: "You can download the receipt from the team dashboard as soon as the invoice is marked Paid, together with the LoA and invoice.",
    },
  },
  {
    slug: "overpaid-underpaid",
    group: "payment",
    id: {
      q: "Saya kelebihan atau kurang bayar.",
      a: "Kelebihan bayar menjadi saldo akun pembayar di lembaga tersebut; saldo bisa dipakai untuk tagihan berikutnya atau dicairkan. Kekurangan bayar pada transfer manual otomatis menjadi tagihan tambahan.",
    },
    en: {
      q: "I paid too much or too little.",
      a: "An overpayment becomes balance on the payer's account with that institution; it can be used for a later invoice or withdrawn. An underpayment on a manual transfer automatically becomes an additional invoice.",
    },
  },
  {
    slug: "refund",
    group: "payment",
    id: {
      q: "Bagaimana mengajukan pengembalian dana (refund)?",
      a: "Refund tidak bisa diajukan lewat dasbor. Hubungi admin melalui WhatsApp atau formulir kontak dengan menyebut nama tim, ajang, dan bukti pembayaran; permintaan ditinjau sesuai syarat dan ketentuan edisi. Hal yang sama berlaku untuk tagihan ganda.",
    },
    en: {
      q: "How do I request a refund?",
      a: "Refunds cannot be requested through the dashboard. Contact the admin via WhatsApp or the contact form with your team name, competition and proof of payment; each request is reviewed under the edition's terms and conditions. The same applies to duplicate invoices.",
    },
  },

  /* ── 5. Data tim ────────────────────────────────────────────────── */
  {
    slug: "correct-team-data",
    group: "data",
    id: {
      q: "Bagaimana memperbaiki data tim (nama, sekolah, kategori, judul, anggota)?",
      a: "Buka menu Perbaikan data di dasbor tim, pilih bagian yang ingin diubah, tulis keterangan untuk panitia, lalu kirim. Perubahan diterapkan setelah disetujui panitia, dan Anda menerima surel ringkasan perubahannya.",
    },
    en: {
      q: "How do I correct team data (name, school, category, title, members)?",
      a: "Open Data correction in the team dashboard, choose what you want to change, add a note for the committee and submit. The change is applied once the committee approves it, and you receive an email summarising it.",
    },
  },
  {
    slug: "add-member",
    group: "data",
    id: {
      q: "Saya ingin menambah anggota tim.",
      a: "Pilih \"Tambah anggota\" di menu Perbaikan data, selama jumlah anggota masih di bawah batas paket. Jangan memakai \"ubah anggota\", karena itu mengganti orang yang sudah terdaftar.",
    },
    en: {
      q: "I want to add a team member.",
      a: "Choose \"Add member\" in Data correction, as long as the team is still below the package limit. Do not use \"edit member\", because that replaces someone already registered.",
    },
  },
  {
    slug: "data-change-deadline",
    group: "data",
    id: {
      q: "Sampai kapan data tim bisa diubah?",
      a: "Untuk ajang invensi, sampai jadwal pengumpulan full paper. Untuk olimpiade, sampai H-1 acara pembukaan.",
    },
    en: {
      q: "Until when can team data be changed?",
      a: "For invention competitions, until the full-paper submission date. For olympiads, until one day before the opening ceremony.",
    },
  },
  {
    slug: "shipping-data",
    group: "data",
    id: {
      q: "Apa arti pita merah \"Lengkapi data pengiriman\" di dasbor?",
      a: "Peserta Indonesia dengan paket online wajib mengisi nomor telepon ketua dan alamat lengkap, karena sertifikat dan medali dikirim lewat kurir. Bila pita merah itu muncul, buka formulirnya dan lengkapi datanya; tautan yang sama juga dikirim lewat surel.",
    },
    en: {
      q: "What does the red \"Complete shipping data\" banner in the dashboard mean?",
      a: "Indonesian participants on an online package must provide the team leader's phone number and full address, because certificates and medals are shipped by courier. If the red banner appears, open the form and complete it; the same link is also sent by email.",
    },
  },
  {
    slug: "upload-paper",
    group: "data",
    id: {
      q: "Di mana mengunggah full paper?",
      a: "Di dasbor tim (Tim Saya → Unggah paper) setelah tagihan lunas. Format PDF, DOC, atau DOCX, maksimal 20 MB. Paper boleh diunggah ulang sampai tenggat dan yang dinilai adalah versi terakhir. Setelah tenggat lewat, sistem menolak unggahan; hubungi admin.",
    },
    en: {
      q: "Where do I upload the full paper?",
      a: "In the team dashboard (My Teams → Upload paper) once the invoice is paid. PDF, DOC or DOCX, max 20 MB. You may re-upload until the deadline and the latest version is assessed. After the deadline the system rejects uploads; contact the admin.",
    },
  },

  /* ── 6. Ujian CBT olimpiade ─────────────────────────────────────── */
  {
    slug: "cbt-where",
    group: "exam",
    id: {
      q: "Di mana ujian olimpiade berlangsung?",
      a: "Ujian olimpiade IYORA memakai sistem CBT di exam.iyora.or.id dan diawasi pengawas melalui Zoom.",
    },
    en: {
      q: "Where does the olympiad exam take place?",
      a: "IYORA olympiad exams run on the CBT system at exam.iyora.or.id, proctored by invigilators over Zoom.",
    },
  },
  {
    slug: "cbt-account",
    group: "exam",
    id: {
      q: "Bagaimana mendapatkan akun CBT?",
      a: "Setiap tim yang sudah lunas otomatis mendapat satu akun CBT per edisi atas nama ketua, dengan username seperti WSO26-0135. Username tampil di portal tim. Untuk masuk ujian Anda juga memerlukan kode pengawas, yang diberikan pengawas di Zoom saat ujian dimulai.",
    },
    en: {
      q: "How do I get a CBT account?",
      a: "Every paid team automatically gets one CBT account per edition in the team leader's name, with a username such as WSO26-0135. The username is shown in the team portal. To enter the exam you also need the proctor code, which the invigilator gives on Zoom when the exam starts.",
    },
  },
  {
    slug: "cbt-rules",
    group: "exam",
    id: {
      q: "Apa yang tidak boleh dilakukan saat ujian CBT?",
      a: "Ujian wajib dalam layar penuh. Berpindah tab atau keluar dari layar penuh dicatat sebagai pelanggaran dan ujian dijeda 2 menit. Batas pelanggaran ditetapkan panitia per sesi; bila batas itu tercapai, jawaban dikumpulkan otomatis.",
    },
    en: {
      q: "What is not allowed during the CBT exam?",
      a: "The exam must stay in full screen. Switching tabs or leaving full screen is recorded as a violation and pauses the exam for 2 minutes. The committee sets a violation limit per session; reaching it submits your answers automatically.",
    },
  },
  {
    slug: "syllabus",
    group: "exam",
    id: {
      q: "Kapan silabus olimpiade dikirim?",
      a: "Silabus dikirim ke surel ketua tim setelah periode pembayaran ditutup.",
    },
    en: {
      q: "When is the olympiad syllabus sent?",
      a: "The syllabus is emailed to the team leader after the payment period closes.",
    },
  },
  {
    slug: "olympiad-scoring",
    group: "exam",
    id: {
      q: "Bagaimana nilai dan medali olimpiade ditentukan?",
      a: "Nilai tiap babak diubah ke skala 0–100, lalu digabung sesuai bobot babak di guidebook. Peringkat dihitung per bidang dan jenjang; nilai sama dipecah dengan sisa waktu. Gold, Silver, dan Bronze ditentukan dari ambang nilai edisi yang diumumkan bersama hasil.",
    },
    en: {
      q: "How are olympiad scores and medals decided?",
      a: "Each round is converted to a 0–100 scale and combined using the round weights in the guidebook. Rankings are per subject and level; ties are broken by remaining time. Gold, Silver and Bronze follow the edition's score thresholds, announced together with the results.",
    },
  },
  {
    slug: "cbt-problem",
    group: "exam",
    id: {
      q: "Ada kendala teknis saat ujian. Apa yang harus dilakukan?",
      a: "Segera beri tahu pengawas di Zoom, lalu hubungi admin lewat WhatsApp dengan menyebut username CBT dan nama tim.",
    },
    en: {
      q: "I have a technical problem during the exam. What should I do?",
      a: "Tell the invigilator on Zoom straight away, then contact the admin on WhatsApp with your CBT username and team name.",
    },
  },

  /* ── 7. Penjurian invensi ───────────────────────────────────────── */
  {
    slug: "judging-rubric",
    group: "judging",
    id: {
      q: "Bagaimana karya invensi dinilai?",
      a: "Rubrik bakunya: Urgency 30, Relevance 30, Visibility 20 (dari paper), dan Presentation 20 (dari presentasi langsung). Setiap butir dinilai juri, lalu nilai paper dan presentasi digabung menjadi nilai akhir. Medali ditentukan dari rentang nilai; penghargaan khusus seperti Best Presentation, Best Booth, atau Grand Prize dipilih panitia.",
    },
    en: {
      q: "How are inventions judged?",
      a: "The standard rubric is Urgency 30, Relevance 30, Visibility 20 (from the paper) and Presentation 20 (from the live presentation). Judges score each item, and the paper and presentation scores are combined into the final score. Medals follow score ranges; special awards such as Best Presentation, Best Booth or Grand Prize are chosen by the committee.",
    },
  },
  {
    slug: "presentation-schedule",
    group: "judging",
    id: {
      q: "Kapan jadwal presentasi dibagikan?",
      a: "Jadwal penjurian tampil di menu Jadwal pada dasbor setelah diterbitkan panitia, dan diumumkan di grup WhatsApp peserta serta surel ketua selambat-lambatnya 2 hari sebelum penjurian.",
    },
    en: {
      q: "When is the presentation schedule shared?",
      a: "The judging schedule appears in the Schedule menu of the dashboard once the committee publishes it, and is announced in the participants' WhatsApp group and the team leader's email no later than 2 days before judging.",
    },
  },
  {
    slug: "online-judging-app",
    group: "judging",
    id: {
      q: "Aplikasi apa yang dipakai untuk penjurian daring?",
      a: "Penjurian daring selalu memakai Zoom. Tautan Zoom dibagikan di grup WhatsApp pada hari penjurian sesuai jadwal sesi tim Anda. Pastikan aplikasi Zoom sudah versi terbaru.",
    },
    en: {
      q: "Which app is used for online judging?",
      a: "Online judging always uses Zoom. The Zoom link is shared in the WhatsApp group on judging day according to your team's session. Make sure your Zoom app is up to date.",
    },
  },
  {
    slug: "zoom-accounts",
    group: "judging",
    id: {
      q: "Berapa akun Zoom yang boleh bergabung, dan bagaimana format namanya?",
      a: "Setiap tim boleh bergabung dengan paling banyak 5 akun. Semua akun wajib memakai format nama \"Nomor Ruang_Nama Ketua Tim_Nama Institusi\".",
    },
    en: {
      q: "How many Zoom accounts may join, and how should they be named?",
      a: "Each team may join with up to 5 accounts. Every account must use the display name format \"Room Number_Team Leader Name_Institution Name\".",
    },
  },
  {
    slug: "presentation-length",
    group: "judging",
    id: {
      q: "Berapa lama presentasi setiap tim?",
      a: "Setiap tim mendapat 15 menit per sesi penjurian: 7 menit pemaparan dan 8 menit tanya jawab dengan juri.",
    },
    en: {
      q: "How long is each team's presentation?",
      a: "Each team gets 15 minutes per judging session: 7 minutes to present and 8 minutes of Q&A with the judges.",
    },
  },
  {
    slug: "offline-booth-judging",
    group: "judging",
    id: {
      q: "Bagaimana penjurian di booth peserta luring?",
      a: "Setiap tim dinilai 2 juri. Setelah dinilai, booth Anda mendapat stiker tanda sudah dinilai, jadi pastikan ada 2 stiker. Booth baru boleh dirapikan setelah seluruh tim selesai dinilai.",
    },
    en: {
      q: "How does judging work at offline booths?",
      a: "Each team is assessed by 2 judges. After each assessment your booth receives a sticker, so make sure you have 2 stickers. You may only pack up once every team has been judged.",
    },
  },

  /* ── 8. Hasil, sertifikat & medali ──────────────────────────────── */
  {
    slug: "results-announcement",
    group: "results",
    id: {
      q: "Kapan dan di mana hasil diumumkan?",
      a: "Pemenang diumumkan di Awarding Ceremony pada hari terakhir rangkaian acara (tanggalnya ada di jadwal edisi). Daftar pemenang (List of Winners) kemudian terbit di situs resmi ajang, dan penghargaan tim tampil di menu Hasil & Sertifikat dasbor.",
    },
    en: {
      q: "When and where are the results announced?",
      a: "Winners are announced at the Awarding Ceremony on the last day of the event (the date is in the edition's schedule). The List of Winners is then published on the competition's official website, and your team's awards appear in the Results & Certificates menu of the dashboard.",
    },
  },
  {
    slug: "download-certificate",
    group: "results",
    id: {
      q: "Bisakah sertifikat peserta diunduh?",
      a: "Sertifikat peserta ajang invensi dicetak dan dikirim fisik bersama medali, sehingga tidak bisa diunduh. E-sertifikat hanya diberikan pada paket yang mencantumkannya. Yang bisa diunduh di dasbor adalah sertifikat pembimbing.",
    },
    en: {
      q: "Can participant certificates be downloaded?",
      a: "Invention participant certificates are printed and shipped together with the medals, so they cannot be downloaded. E-certificates are only given for packages that list them. What can be downloaded from the dashboard is the supervisor certificate.",
    },
  },
  {
    slug: "track-shipment",
    group: "results",
    id: {
      q: "Bagaimana melacak kiriman sertifikat dan medali?",
      a: "Buka menu Hasil & Sertifikat di dasbor, bagian \"Kiriman Sertifikat & Medali\". Statusnya bertahap: sertifikat dicetak, paket dikemas, diserahkan ke kurir, lalu diterima, lengkap dengan nomor resi yang bisa disalin. Pastikan data pengiriman (telepon ketua dan alamat) sudah lengkap.",
    },
    en: {
      q: "How do I track my certificate and medal shipment?",
      a: "Open Results & Certificates in the dashboard, under \"Certificate & Medal Shipment\". It moves through printed, packed, handed to courier and delivered, with a tracking number you can copy. Make sure your shipping data (leader's phone and address) is complete.",
    },
  },
  {
    slug: "supervisor-certificate",
    group: "results",
    id: {
      q: "Di mana mengunduh sertifikat pembimbing?",
      a: "Pembimbing mengunduhnya di menu Hasil & Sertifikat dasbor (tombol Unduh sertifikat) setelah diterbitkan panitia. Nama di sertifikat mengikuti nama akun pembimbing, jadi pastikan nama di Profil sudah benar sebelum sertifikat terbit.",
    },
    en: {
      q: "Where can supervisors download their certificate?",
      a: "Supervisors download it from Results & Certificates in the dashboard (Download certificate) once the committee issues it. The name on the certificate follows the supervisor's account name, so make sure the name in Profile is correct before it is issued.",
    },
  },
  {
    slug: "extra-medals",
    group: "results",
    id: {
      q: "Bagaimana memesan medali tambahan?",
      a: "Medali tambahan dipesan sesuai ketentuan paket. Peserta luring dapat memesannya di lokasi setelah pengumuman pemenang; peserta daring melalui tautan yang dibagikan di grup WhatsApp setelah pengumuman.",
    },
    en: {
      q: "How do I order extra medals?",
      a: "Extra medals are ordered according to your package's terms. Offline participants can order on-site after the winners announcement; online participants through the link shared in the WhatsApp group after the announcement.",
    },
  },
  {
    slug: "certificate-copy",
    group: "results",
    id: {
      q: "Saya butuh salinan sertifikat atau surat kesetaraan.",
      a: "Permintaan salinan sertifikat, legalisir, dan surat kesetaraan diproses admin dengan syarat dokumen tertentu (misalnya surat keterangan sekolah dan kartu pelajar, atau surat resmi institusi). Hubungi admin untuk rinciannya.",
    },
    en: {
      q: "I need a copy of my certificate or an equivalence letter.",
      a: "Certificate copies, legalisation and equivalence letters are handled by the admin and require certain documents (for example a school letter and student ID, or an official institutional letter). Contact the admin for details.",
    },
  },
  {
    slug: "score-appeal",
    group: "results",
    id: {
      q: "Saya punya pertanyaan atau keberatan tentang nilai.",
      a: "Pertanyaan nilai dan banding hasil ditangani admin. Sampaikan lewat formulir kontak (topik Hasil & sertifikat) atau WhatsApp dengan menyebut ajang, nama tim, dan kategori.",
    },
    en: {
      q: "I have a question or objection about our score.",
      a: "Score questions and result appeals are handled by the admin. Send them through the contact form (Results & certificates topic) or WhatsApp with the competition, team name and category.",
    },
  },

  /* ── 9. Merch ───────────────────────────────────────────────────── */
  {
    slug: "buy-merch",
    group: "merch",
    id: {
      q: "Bagaimana membeli merch IYSA?",
      a: "Buka ikon keranjang di navigasi situs ini untuk melihat katalog. Siapa pun boleh melihat-lihat; menambah ke keranjang dan checkout memerlukan masuk dengan akun dasbor. Pembayaran lewat Midtrans langsung di situs.",
    },
    en: {
      q: "How do I buy IYSA merch?",
      a: "Open the cart icon in this site's navigation to see the catalogue. Anyone can browse; adding to cart and checking out require signing in with your dashboard account. Payment is through Midtrans right on the site.",
    },
  },
  {
    slug: "merch-delivery",
    group: "merch",
    id: {
      q: "Bagaimana merch diterima?",
      a: "Saat checkout, pilih diambil di event (pada acara yang tersedia) atau dikirim ke alamat Anda; catatan ongkos kirim tampil di langkah checkout.",
    },
    en: {
      q: "How do I receive my merch?",
      a: "At checkout, choose to pick it up at an event (where available) or have it shipped to your address; the shipping note is shown during checkout.",
    },
  },

  /* ── 10. Kontak & bantuan ───────────────────────────────────────── */
  {
    slug: "contact-channels",
    group: "help",
    id: {
      q: "Bagaimana cara menghubungi IYSA?",
      a: "Lewat WhatsApp IYSA Official +62 882-1324-8890, surel youngscientist.iysa@gmail.com, live chat di pojok kanan bawah situs ini (saat sedang aktif), atau formulir di halaman Kontak. Untuk olimpiade IYORA, WhatsApp +62 878-7002-6877.",
    },
    en: {
      q: "How can I contact IYSA?",
      a: "Via WhatsApp IYSA Official +62 882-1324-8890, email youngscientist.iysa@gmail.com, the live chat at the bottom right of this site (when it is online), or the form on the Contact page. For IYORA olympiads, WhatsApp +62 878-7002-6877.",
    },
  },
  {
    slug: "when-to-contact-admin",
    group: "help",
    id: {
      q: "Urusan apa yang harus langsung ke admin?",
      a: "Tagihan ganda, refund, masalah bukti transfer, pencairan saldo, perubahan data setelah lunas, nilai dan banding hasil, surat (undangan, izin sekolah, kesetaraan), kerja sama, serta semua hal yang tidak terjawab di halaman ini.",
    },
    en: {
      q: "Which matters should go straight to the admin?",
      a: "Duplicate invoices, refunds, transfer-proof issues, balance withdrawals, data changes after payment, scores and appeals, letters (invitation, school permission, equivalence), partnerships, and anything not answered on this page.",
    },
  },
  {
    slug: "invitation-letter",
    group: "help",
    id: {
      q: "Bisakah saya meminta surat undangan atau izin sekolah?",
      a: "Bisa. Hubungi admin dengan menyebut nama tim, ajang, dan alamat surel tujuan; suratnya dikirim oleh admin.",
    },
    en: {
      q: "Can I request an invitation or school permission letter?",
      a: "Yes. Contact the admin with your team name, competition and the email address it should go to; the admin sends the letter.",
    },
  },
  {
    slug: "partnership-school-visit",
    group: "help",
    id: {
      q: "Bagaimana mengajukan kerja sama atau kunjungan IYSA ke sekolah?",
      a: "Kirim surat resmi beserta TOR lewat surel atau WhatsApp, atau pilih topik Kerja sama di formulir kontak.",
    },
    en: {
      q: "How do I propose a partnership or an IYSA school visit?",
      a: "Send an official letter with the terms of reference by email or WhatsApp, or choose the Partnership topic in the contact form.",
    },
  },
];

export type ButirFaq = { slug: string; group: GrupFaq; question: string; answer: string };

export function ambilFaq(locale: Locale): ButirFaq[] {
  const l = locale === "en" ? "en" : "id";
  return BUTIR.map((b) => ({ slug: b.slug, group: b.group, question: b[l].q, answer: b[l].a }));
}

export function ambilGrupFaq(locale: Locale) {
  const items = ambilFaq(locale);
  return URUTAN_GRUP.map((g) => ({ group: g, items: items.filter((f) => f.group === g) })).filter((g) => g.items.length);
}

/**
 * Jumlah pertanyaan per topik formulir kontak + grup FAQ yang dicakupnya —
 * untuk pintasan "jawaban siap" di formulir. Tautannya memakai saringan
 * PenyaringDaftar (`/faq?topic=a,b`), jadi angka yang dijanjikan = jumlah
 * yang tampil.
 */
export function jumlahPerTopikKontak(): Record<string, { jumlah: number; grup: GrupFaq[] }> {
  const hasil: Record<string, { jumlah: number; grup: GrupFaq[] }> = {};
  for (const g of URUTAN_GRUP) {
    const topik = TOPIK_KONTAK[g];
    const n = BUTIR.filter((b) => b.group === g).length;
    hasil[topik] ??= { jumlah: 0, grup: [] };
    hasil[topik].jumlah += n;
    hasil[topik].grup.push(g);
  }
  return hasil;
}
