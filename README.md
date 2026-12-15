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

## Pekan ganjil / genap
Kartu "Pekan ganjil / genap" di Susun DAP:
- Pekan toko dibaca dari kolom hari JKS ("Minggu 1&3", "Minggu 2&4", juga "ganjil" / "genap"); tanpa keterangan = mingguan.
- Bisa diubah per toko dengan klik sel kolom Pekan di tabel (Mingguan → Ganjil 1&3 → Genap 2&4), atau massal per salesman / hari / pekan lama (tombol Jadikan Mingguan / Ganjil / Genap, Tukar ganjil ↔ genap, Kembalikan ke data file). Perubahan disimpan di browser (`S.pkOv`) dan tidak hilang saat upload ulang.
- Hitung minggu ke-: kalender (pekan yang memuat tanggal 1 = W1, awal pekan Minggu atau Senin) atau tiap 7 hari dari tanggal 1; minggu ke-5 bisa tidak ada kunjungan, ikut ganjil, atau ikut genap. Setelan ini juga menggeser W1–W5 di Target & BE.

## File Excel besar / PLAN BE
- Sheet yang XML-nya lebih dari 150 MB (biasanya QTY PER SKU yang membengkak karena jutaan baris kosong ber-format) dilewati otomatis, sheet lain tetap terbaca. Tetap disarankan hapus baris kosong di Excel lalu simpan ulang.
- PLAN BE: kolom tanggal divalidasi dengan nama hari di baris atasnya (mis. 7 = Senin untuk Desember 2026). Kolom yang tidak cocok (sisa template bulan lalu) dan BE WEEK1-5 yang ikut tidak cocok diabaikan, dan upload menampilkan catatan tanggal mana saja yang terbaca.
