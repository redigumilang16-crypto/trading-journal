# AGENTS.md — Jurnal Trading (PWA)

Konteks proyek untuk agent yang melanjutkan kerja di repo ini. Baca dulu sebelum mengubah apa pun.

## Apa ini

Jurnal trading pribadi milik Gilang, berbentuk PWA statis: catat trade, hitung P/L otomatis,
lihat statistik. Tanpa server, tanpa login, tanpa build tool, tanpa dependency/CDN.
Data tersimpan di IndexedDB perangkat pengguna. Live: https://redigumilang16-crypto.github.io/trading-journal/

## Peta file

| File | Isi |
|---|---|
| `PRD.md` | Sumber kebenaran fitur. MVP (bagian 3) sudah selesai; daftar v2 ada di bagian 4 |
| `NOTES.md` | Keputusan teknis, bug yang sudah diperbaiki, hasil uji |
| `index.html` | Struktur: 3 view (Ringkasan/Trade/Pelajaran), 3 sheet (form/detail/pengaturan), 1 FAB |
| `styles.css` | Semua gaya; token CSS di `:root`, mode gelap lewat `prefers-color-scheme` |
| `app.js` | Satu file: state, IndexedDB, `calc()`, statistik, filter, render, export/import |
| `sw.js` | Service worker (navigasi network-first, aset cache-first). Naikkan `CACHE` tiap rilis |
| `manifest.webmanifest`, `icons/` | Identitas PWA. Ikon dibuat `tools/make_icons.py` (Pillow) |
| `screenshots/` | Tangkapan layar hasil QA |

## Perintah

- Jalan lokal: `py -3.12 -m http.server 8777` lalu buka `http://127.0.0.1:8777/`
- Ikon: `py -3.12 tools/make_icons.py`
- Tidak ada test runner, tidak ada bundler. Verifikasi = buka di browser dan cek nilainya.
  Untuk pemeriksaan angka, panggil `calc()` di console dengan data contoh dan bandingkan dengan hitungan manual.

## Aturan yang tidak boleh dilanggar

- **Tanpa dependency, tanpa CDN, tanpa framework.** Harus tetap jalan offline dan ringan.
- **Data mentah disimpan, angka dihitung saat tampil** (`calc()`). Jangan menyimpan P/L hasil jadi.
- Jangan hapus `[hidden]{display:none !important}` di `styles.css`; tanpa itu class `.sheet`/`.row` menimpa atribut `hidden` dan semua panel muncul bertumpuk.
- Rumus P/L per pasar (crypto/forex/saham/manual) dan fee selalu dikurangkan — lihat `PRD.md` bagian 5.
- Teks UI berbahasa Indonesia, sapaan "lo/gw", minta maaf tidak perlu, error menyebut apa yang salah dan cara memperbaikinya.
- Perubahan fitur dicatat di `PRD.md` (centang di bagian 8 / pindahkan dari bagian 4) dan `NOTES.md`.
- Setelah mengubah aset yang di-cache, naikkan versi `CACHE` di `sw.js` (mis. `jurnal-v2` → `jurnal-v3`).

## Arah desain

Gaya "lembar statement broker": rapat, tabel, angka rata kanan dengan numeral tabular, warna hanya
untuk arti (hijau profit `#1F5F4E`, merah loss `#B4322A`). Latar `#F2F3F5`, teks `#101418`, kartu `#FFFFFF`.
Mobile-first (target 390 px), satu keluarga sans (system UI). Hindari gaya dashboard SaaS berkartu-kartu,
gradien dekoratif, dan label huruf kapital.

## Berikutnya (v2, urutan usulan)

1. Import CSV broker (pemetaan kolom di form import) — paling bernilai kalau broker bisa export
2. Kalkulator posisi: risk % + jarak SL → ukuran posisi
3. Kalender heatmap P/L harian
4. Checklist pre-trade per trade
5. Grafik statistik per strategi (win rate & total P/L per tag)
