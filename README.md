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
