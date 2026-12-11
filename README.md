# DAP Planner

Web statis (HTML + JS, tanpa build) untuk menyusun DAP harian, memantau DAP vs SO, dan mengatur target per minggu terhadap PLAN BE.

## Struktur
- `index.html` halaman utama
- `css/style.css` tampilan (neo-brutalist)
- `js/app.js` seluruh logika: parsing Excel, snapshot SO, target mingguan, drag and drop
- `vendor/xlsx.full.min.js` SheetJS 0.18.5 (pembaca Excel, sudah disertakan, tidak perlu internet)

## Deploy ke Vercel
1. Push folder ini ke GitHub.
2. Vercel > Add New Project > pilih repo. Framework: Other. Build command dan output dikosongkan. Deploy.

## Pakai
1. Menu Upload: isi tanggal data, pilih `Excel_Template_for_DAP.xlsx` (sheet dipakai: TGT N ACT PER TOKO, PLAN BE).
2. Upload ulang tiap hari. SO per toko = selisih Actual antar upload.
3. Template Excel bisa diunduh dari menu Upload (lengkap atau per sheet). Data disimpan di browser (localStorage), backup lewat tombol Unduh backup.

Catatan: belum terhubung Supabase (tahap berikutnya kalau perlu sinkron antar perangkat).


## Halaman dokumen
Susun DAP memakai model halaman (tiap halaman punya isi, kolom, orientasi, kolom per baris). Tombol "Muat data contoh" mengisi data dummy untuk preview.

## POM
Upload sheet "POM <BULAN>" (target/actual per salesman per grup) dan "POM PER OUTLET" (angka 1 = toko sudah POM per grup) bersama file harian. Toko belum POM bisa dijadikan prioritas DAP: urutan "Belum POM terbanyak", filter "Belum POM", halaman "Progres POM" dan "Toko belum POM".

## Logo
Logo Rincha Monitoring Environment tampil di header tiap halaman cetak (js/app.js, konstanta LOGO).
