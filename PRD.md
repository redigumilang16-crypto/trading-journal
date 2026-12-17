# PRD — Jurnal Trading (PWA)

**Versi:** v0.1 · **Tanggal:** 18 Desember 2026 · **Status:** disetujui Gilang ("gas") & sudah diimplementasikan
**Live:** https://redigumilang16-crypto.github.io/trading-journal/ · **Repo:** redigumilang16-crypto/trading-journal
**Pemilik:** Gilang · **Dibuat oleh:** Hermes

---

## 1. Latar belakang

Gilang trading dan butuh catatan hasil trade. Tanpa catatan, keputusan cuma pakai feeling:
tidak tahu strategi mana yang profit, kebiasaan jelek (overtrade, tanpa SL) tidak kelihatan,
dan kesalahan yang sama terulang. Tujuan app ini: **satu tempat untuk mencatat trade dan
melihat statistiknya**, supaya evaluasi pakai data, bukan perasaan.

Bentuk: **PWA** (web app yang bisa di-install ke homescreen HP, jalan offline). Alasan:
satu codebase, tidak perlu Play Store, bisa langsung dipakai sambil mencatat trade.

## 2. Pengguna

Satu orang (Gilang). Dipakai di HP Android, sesekali di laptop. Tidak ada login, tidak ada server.
Semua data tersimpan di HP-nya sendiri.

## 3. Lingkup MVP (fitur wajib)

1. **Input trade** — pair/simbol, arah (long/short), entry, exit, SL, TP, ukuran posisi,
   fee, tanggal-jam, strategi (tag), emosi sebelum & sesudah, catatan/alasan, screenshot chart.
2. **Hitung otomatis** — P/L nominal, P/L %, R:R (berdasarkan SL), durasi trade.
3. **Daftar trade** — tabel ringkas, bisa dibuka detail, bisa edit & hapus.
4. **Dashboard statistik** — total P/L, win rate, profit factor, rata-rata win vs loss,
   expectancy per trade, equity curve.
5. **Filter** — per periode (7/30/90 hari, semua), per pair, per strategi.
6. **Lesson learned** — satu catatan pelajaran per trade, plus daftar semua pelajaran.
7. **Backup** — export/import semua data ke satu file JSON.

## 4. Di luar MVP (v2, kalau MVP sudah dipakai rutin)

Import CSV broker · kalkulator posisi (risk % → lot) · kalender heatmap harian ·
checklist pre-trade · notifikasi disiplin · multi-akun · sync cloud · grafik per strategi.

## 5. Aturan hitung P/L

Preset per jenis pasar, dipilih di Pengaturan:

| Pasar | Ukuran posisi | Rumus P/L |
|---|---|---|
| Crypto / futures (USD) | qty koin/kontrak | `(exit − entry) × qty` (short dibalik) |
| Forex (lot) | lot | `(exit − entry) × lot × nilai per lot` (default 100.000, bisa diubah) |
| Saham IDX | lembar | `(exit − entry) × lembar` |
| Manual | — | isi P/L langsung (untuk kondisi yang rumusnya beda) |

Fee dikurangkan dari P/L. Semua angka disimpan apa adanya, mata uang mengikuti preset
(USD / IDR), bisa diganti di Pengaturan.

## 6. Arah desain (usulan Hermes)

Bukan gaya "dashboard SaaS" berkartu-kartu. Acuannya **lembar statement broker**: rapat,
tabel, angka rata kanan dengan angka tabular, warna hanya untuk arti (hijau profit, merah loss).
Latar netral sejuk, teks hampir hitam, satu elemen berani: equity curve selebar layar.
Mobile-first: tombol "Catat trade" selalu terjangkau ibu jari.

Palet: `#F2F3F5` latar · `#101418` teks · `#1F5F4E` profit · `#B4322A` loss · `#FFFFFF` kartu.
Tipe: satu keluarga sans (system UI) dengan numeral tabular; hierarki lewat ukuran & berat.

## 7. Teknis (ringkas)

Static site: `index.html` + `styles.css` + `app.js`, data di **IndexedDB** (screenshot ikut,
supaya tidak kena limit localStorage). `manifest.webmanifest` + service worker → bisa
di-install dan jalan offline. Tanpa dependency/CDN, tanpa server, tanpa biaya.
Untuk install di HP: file di-host gratis (Cloudflare Pages) → buka di Chrome → "Add to Home screen".

## 8. Kriteria selesai (MVP dinyatakan beres kalau)

- [x] Bisa catat trade lengkap dengan screenshot, tanpa error, di HP dan laptop
- [x] P/L, P/L %, R:R, durasi terhitung benar (dicek manual dengan 3 contoh hitungan)
- [x] Dashboard menampilkan 6 angka statistik + equity curve dari data yang sama
- [x] Filter periode/pair/strategi mengubah semua angka dashboard
- [x] Data tetap ada setelah app ditutup dan HP restart (offline)
- [x] Export JSON lalu import ulang menghasilkan data identik
- [x] Bisa di-install ke homescreen dan dibuka tanpa address bar (manifest tanpa error, installability check bersih)

## 9. Pertanyaan terbuka

1. **Pasar apa yang dipakai?** (crypto/futures, forex, saham, atau campuran) — usulan Hermes:
   bikin preset keempat-empatnya, jadi tidak perlu diputuskan sekarang. Kalau ternyata cuma
   satu pasar, preset lain tinggal disembunyikan.
2. Perlu mencatat **ukuran akun / risk per trade (%)** di MVP? Usulan: belum, masuk v2.
