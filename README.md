# Jurnal Trading

Jurnal trading pribadi berbentuk PWA: catat trade, hitung P/L otomatis, lihat statistiknya.
Jalan offline, data tersimpan di HP sendiri (tidak ada server, tidak ada login).

## Cara pakai di HP (Android/Chrome)

1. Buka URL app-nya di Chrome.
2. Menu ⋮ → **Tambahkan ke layar Utama** (Add to Home screen).
3. Buka dari ikon di homescreen — tampil fullscreen tanpa address bar, tetap jalan tanpa internet.

## Cara pakai di laptop

Buka `index.html` lewat server lokal: `py -3.12 -m http.server 8777` di folder ini, lalu buka http://127.0.0.1:8777.

## Isi folder

| File | Fungsi |
|---|---|
| `index.html` | Struktur tampilan (Ringkasan / Trade / Pelajaran + 3 sheet) |
| `styles.css` | Semua gaya, termasuk mode gelap otomatis |
| `app.js` | Logika: hitung P/L, statistik, filter, IndexedDB, export/import |
| `manifest.webmanifest` | Identitas PWA (nama, ikon, warna) |
| `sw.js` | Service worker untuk mode offline |
| `icons/` | Ikon app (dibuat oleh `tools/make_icons.py`) |
| `PRD.md` | Spesifikasi fitur (sumber kebenaran) |
| `NOTES.md` | Catatan teknis + hasil uji |

## Rumus P/L

| Pasar | Rumus |
|---|---|
| Crypto (USD) | `(exit − entry) × qty` (short dibalik) |
| Forex | `(exit − entry) × lot × nilai per lot` (default 100.000) |
| Saham IDX | `(exit − entry) × lembar` |
| Manual | P/L diisi sendiri |

Fee selalu dikurangkan. P/L % = P/L ÷ nilai posisi.

## Backup

Pengaturan (ikon di kanan atas) → **Export data (JSON)**. Simpan file itu; untuk memulihkan pakai **Import data**.
Data hilang kalau cache/browser data dihapus, jadi export rutin seminggu sekali.
