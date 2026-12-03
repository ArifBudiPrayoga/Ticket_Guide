# Dashboard Panduan Tiket 4.0 - Lhokseumawe Binjai

Dashboard web statis (HTML + CSS + JavaScript, tanpa server dan tanpa library luar).
Isinya panduan tiket per kategori, Master KIP, pencarian global, salin template,
tema gelap/terang, serta fitur tambah/edit/hapus kategori, panduan, dan entri KIP.

## Struktur

```
index.html          halaman utama
css/style.css       tampilan
js/app.js           logika dashboard
js/data.js          data dari Excel (dibuat otomatis, jangan diedit manual)
tools/build_data.py skrip untuk memperbarui data.js dari file Excel
.github/workflows/  deploy otomatis ke GitHub Pages
```

## Cara online di GitHub Pages

1. Buat repository baru di GitHub (mis. `dashboard-tiket`).
2. Unggah **seluruh isi** folder ini (bukan zip-nya) ke repository, cabang `main`.
   Lewat web: *Add file > Upload files*, tarik semua file dan folder, lalu *Commit changes*.
   Pastikan folder tersembunyi `.github` ikut terunggah.
3. Buka *Settings > Pages*, pada **Source** pilih **GitHub Actions**.
4. Buka tab *Actions*, tunggu workflow "Deploy ke GitHub Pages" selesai (hijau).
5. Alamat dashboard: `https://<username>.github.io/<nama-repo>/`

Alternatif tanpa Actions: *Settings > Pages > Deploy from a branch*, pilih `main` dan folder `/ (root)`.

## Memperbarui data dari Excel

```
pip install openpyxl
python tools/build_data.py "Dasboard_tiket_Lhokseumawe_Binjai.xlsx"
```

Lalu commit dan push `js/data.js`. Dashboard akan terbarui otomatis.

## Penting

- **Privasi:** GitHub Pages bersifat publik, siapa pun yang tahu alamatnya bisa membuka dashboard
  dan membaca seluruh isi `js/data.js`. Jika datanya internal, jangan publikasikan di repo publik.
  Pages untuk repo privat butuh paket GitHub berbayar dan tetap bisa publik kecuali diatur khusus.
- **Data tambahan** (kategori/panduan/KIP buatan pengguna) disimpan di `localStorage` browser
  masing-masing pengguna, tidak dibagikan antar perangkat. Gunakan menu **Cadangan data** untuk
  memindahkannya. Agar tambahan terlihat oleh semua orang, masukkan ke Excel lalu jalankan
  `build_data.py`.
- File `.xlsx` sengaja diabaikan oleh `.gitignore` agar data mentah tidak ikut terunggah.
