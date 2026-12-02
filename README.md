# Pagiku

Aplikasi web mobile-first berbasis React + TypeScript + Tailwind CSS untuk membantu mahasiswa mengatur rutinitas pagi sebelum berangkat kuliah.

## Fitur Utama

- **Daftar Rutinitas Harian**: Checklist kegiatan pagi, sub-tugas, filter kategori/status, navigasi tanggal real-time, dan agenda kuliah pertama.
- **Sesi Timer Aktif**: Hitung mundur per aktivitas lengkap dengan suara alarm Web Audio dan tombol tambah waktu.
- **Template Pagi**: Pilihan jadwal cepat (Hari Kuliah, Olahraga, Akhir Pekan) serta pembuat template pribadi.
- **Tren & Konsistensi**: Grafik mingguan dan kalender bulanan dinamis berdasarkan progres harian.
- **Cadangan & Kalender**: Ekspor/impor data `.json` serta ekspor jadwal ke format `.ics`.
- **Offline Ready**: Seluruh aset gambar (`.jpg`) dan ikon tersimpan lokal di dalam proyek tanpa bergantung pada CDN eksternal.

## Struktur Folder

```text
.github/workflows/   # Workflow otomatis untuk GitHub Pages
src/
├── assets/images/   # Gambar lokal (.jpg) untuk akses offline
├── components/      # Komponen UI React (mobile-first)
├── context/         # State, jam real-time, & localStorage
├── data/            # Data awal rutinitas dan template
├── types/           # Definisi tipe TypeScript
└── utils/           # Utilitas tanggal, kalender, audio, & haptic
```

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Untuk membuat build produksi:

```bash
npm run build
```

## Publish ke GitHub Pages

1. Buat repository baru di GitHub (misalnya `pagiku`).
2. Upload atau push seluruh isi proyek ini ke branch `main`.
3. Buka **Settings → Pages** di repository GitHub.
4. Pada bagian **Source**, pilih **GitHub Actions**.
5. Tunggu workflow **Deploy Pagiku ke GitHub Pages** selesai, lalu buka URL situs yang muncul.
