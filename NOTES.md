# Catatan Prototipe — Jurnal Trading

Tanggal: 18 Desember 2026 · Status: prototipe kerja (bukan mockup), sesuai PRD v0.1

## Apa yang sudah jalan

- Catat / edit / hapus trade, termasuk lampiran screenshot chart (dikompres ke JPEG ±1280 px)
- Hitung P/L nominal, P/L %, R tercapai, rencana R:R, durasi trade
- Preset pasar: crypto (qty), forex (lot × nilai per lot), saham (lembar), manual (isi P/L sendiri)
- Dashboard: total P/L, win rate, profit factor, rata-rata win/loss, expectancy, jumlah trade, kurva ekuitas
- Filter periode (7/30/90/semua), pair, strategi + pencarian teks
- Tab Pelajaran: kumpulan lesson learned per trade
- Export / import JSON (backup). Data disimpan di IndexedDB perangkat, bukan di server
- PWA: manifest + service worker (navigasi network-first, aset cache-first), jalan offline

## Keputusan teknis

- **Tanpa dependency / CDN.** Chart digambar manual di canvas supaya tetap jalan offline dan ringan (laptop 6 GB, HP kelas menengah).
- **IndexedDB, bukan localStorage.** Screenshot base64 cepat menghabiskan kuota 5 MB localStorage.
- **Data mentah yang disimpan, angka dihitung saat tampil.** Ganti mata uang atau nilai lot di Pengaturan → semua P/L lama ikut dikonversi ulang, tidak ada data yang "terlanjur dihitung".
- **`[hidden]{display:none !important}`** wajib ada: tanpa itu, class `.sheet{display:flex}` dan `.row{display:grid}` menimpa atribut `hidden`, sehingga semua panel muncul bertumpuk.
- **Service worker network-first untuk navigasi.** Versi cache-first membuat perubahan CSS/JS tidak terpakai saat development.

## Bug yang ketemu saat QA (sudah diperbaiki)

1. Semua sheet (form, detail, pengaturan) tampil bertumpuk saat app dibuka — penyebab: `hidden` ditimpa `display:flex`.
2. Baris "P/L manual", preview P/L, dan tombol hapus ikut tampil walau `hidden` — penyebab yang sama.
3. Nilai "Pasar" terpotong di kolom sempit ("Crypto / futures (L") — label dipendekkan.
4. Filter pair tetap aktif setelah trade terakhir pair itu dihapus → dashboard kosong padahal data ada. Sekarang filter di-reset otomatis.
5. Field tanggal di HP sempit berdesakan → ditumpuk di bawah 430 px.

## Hasil uji

Angka diverifikasi manual, bukan hanya "tampil":

| Kasus | Hitungan manual | Hasil app |
|---|---|---|
| BTC long 60000→61000, qty 0.01, fee 2 | +8 | +8 ✓ |
| ETH short 3000→2900, qty 1, fee 1 | +99 | +99 ✓ |
| EURUSD 1.1000→1.1050, 0.1 lot, lot 100000 | +50 | +50 ✓ |
| Manual −25 | −25 | −25 ✓ |
| Total 5 trade | 121.50 · WR 60% · PF 4.42 · expectancy 24.30 | sama ✓ |
| Durasi 09:00 → 14:30 | 5j 30m | 5j 30m ✓ |

Juga diuji: edit trade (P/L ikut berubah), hapus, import JSON, reload offline (data + tampilan tetap), screenshot tersimpan dan tampil di detail.

## Yang belum ada (v2, sesuai PRD)

Import CSV broker, kalkulator posisi (risk % → lot), kalender heatmap, checklist pre-trade, multi-akun, sync cloud, grafik per strategi.
