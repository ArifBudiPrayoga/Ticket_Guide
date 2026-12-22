# Dashboard Panduan Tiket 4.0 - Lhokseumawe Binjai

Dashboard web statis (HTML + CSS + JavaScript, tanpa server dan tanpa library luar).
Isinya panduan tiket per kategori, Master KIP, pencarian global, salin template,
tema gelap/terang, serta fitur tambah/edit/hapus kategori, panduan, dan entri KIP.

## Struktur

```
index.html          halaman utama
data/custom.json    data tambahan bersama (diisi otomatis dari dashboard lewat GitHub)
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

## Tambah data langsung dari dashboard (otomatis update GitHub Pages)

Admin dapat menambah/mengubah/menghapus kategori, panduan, dan entri Master KIP langsung
di dashboard. Perubahan otomatis di-commit ke `data/custom.json`, workflow Pages berjalan,
dan dalam sekitar 1 menit semua pengunjung melihat data barunya.

### Sekali setup: buat token

1. GitHub > foto profil > **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. **Repository access:** *Only select repositories*, pilih repository dashboard ini saja.
3. **Permissions > Repository permissions > Contents: Read and write** (yang lain biarkan No access).
4. Atur masa berlaku, klik Generate, lalu salin token (`github_pat_...`).
5. Buka dashboard, menu **Sinkron GitHub**, isi username, repository, cabang (`main`), dan tempel token, lalu **Hubungkan**.
   Username dan repository terisi otomatis jika dibuka dari `*.github.io`.

Token hanya disimpan di browser Anda (localStorage), tidak masuk ke repository.
Pengunjung tanpa token tetap bisa melihat semua data bersama, tetapi tambahan mereka
hanya tersimpan di browser mereka sendiri (lokal).

Jika sebelumnya Anda sudah menambah data secara lokal, setelah terhubung klik
**Unggah data lokal ke GitHub** di menu Sinkron GitHub.

Catatan:
- Gunakan satu admin pada satu waktu. Jika dua orang menyimpan bersamaan, simpanan terakhir yang berlaku.
- Setiap simpan membuat satu commit dan satu deploy Pages (sekitar 1 menit).
- Jika penyimpanan gagal (mis. offline), perubahan tidak hilang. Buka **Sinkron GitHub > Sinkronkan sekarang**.
- Siapa pun yang memegang token bisa mengubah repository. Jangan bagikan token dan cabut dari menu GitHub jika perangkat hilang.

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
- **Data lokal** (tambahan oleh pengunjung tanpa token) hanya tersimpan di browser masing-masing.
  Gunakan **Cadangan data lokal** untuk memindahkannya.
- `data/custom.json` terbaca publik, sama seperti `js/data.js`.
- File `.xlsx` sengaja diabaikan oleh `.gitignore` agar data mentah tidak ikut terunggah.
