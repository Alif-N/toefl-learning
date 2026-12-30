# TOEFL ITP Local Studio

Platform latihan **TOEFL ITP** pribadi berbasis lokal (*local-first*) menggunakan **Next.js (App Router)**, **TypeScript**, dan **Tailwind CSS** tanpa database eksternal. Seluruh bank soal, pengaturan target skor, riwayat sesi, dan file audio tersimpan langsung di mesin lokal Anda.

## Fitur Utama

- **Bank Soal Lengkap (684 Soal):** Terdiri dari **244 Listening**, **200 Structure**, dan **240 Reading** (+ 24 teks bacaan) dari 5 paket soal (`PT01`–`PT05`), lengkap dengan kunci jawaban resmi dan **pembahasan Bahasa Indonesia**. Total soal yang tersedia per section tampil langsung di Dashboard.
- **Customize Simulasi & Quick Start TOEFL Asli:**
  - **Quick Button — Simulasi TOEFL ITP Asli (Komposisi Real):** 1 klik untuk langsung memulai komposisi resmi Listening 50 soal (35 mnt) → Structure 40 soal (25 mnt) → Reading 50 soal (55 mnt) dengan kontrol audio terkunci seperti tes asli.
  - **Custom Simulasi:** Pilih section mana saja yang ingin dikerjakan, atur **jumlah soal** per section, serta atur **durasi waktu (menit)** per kategori secara bebas sebelum simulasi dimulai.
- **Pengacakan Soal Cerdas (*Group-Aware Randomization*):** Setiap kali simulasi dimulai, soal diambil secara acak dari seluruh bank soal sehingga tiap sesi selalu berbeda, namun tetap menjaga urutan soal yang saling berhubungan (soal dalam 1 bacaan Reading tetap mengelompok & berurutan; audio panjang Listening Part B/C tetap utuh & urut sesuai Part A → B → C).
- **Sistem Penilaian Resmi TOEFL ITP (310–677):** Konversi *raw score* ke *scaled score* (Listening 31–68, Structure 31–68, Reading 31–67) dan rumus skor akhir `((S1 + S2 + S3) * 10) / 3`.
- **Dashboard Perkembangan Belajar & Responsif Mobile:**
  - Target skor dinamis (310–677) yang tampil sebagai garis referensi pada grafik tren skor (`Recharts`).
  - Ringkasan total bank soal serta rata-rata skor & akurasi per section.
  - Riwayat sesi latihan (tampilan tabel di desktop & kartu di mobile) dengan halaman **Review & Pembahasan** sesuai soal yang dikerjakan pada sesi tersebut.
  - **Export & Import JSON** untuk backup/restore data lokal.
- **Generator Audio Lokal (Idempotent):** File `.mp3` tidak disertakan di repository agar ukuran repo tetap ringan. Pengguna dapat men-generate sendiri seluruh audio Listening dari transkrip JSON menggunakan `edge-tts` (gratis) atau `gemini-3.8-flash-tts` + normalisasi `ffmpeg`.

---

## Prasyarat

1. **Node.js** versi `18+` (disarankan v20/v22+) & `npm`
2. **FFmpeg** (terpasang di `PATH` sistem) — digunakan untuk menggabungkan & menormalisasi audio MP3.
3. **edge-tts** (gratis, untuk generate audio lokal):
   ```bash
   pip install edge-tts
   ```
4. *(Opsional)* **`GEMINI_API_KEY`** jika ingin menggunakan engine utama `gemini-3.8-flash-tts` (tambahkan di file `.env.local` atau environment variable sistem).

---

## Cara Menjalankan

### 1. Clone Repository & Install Dependensi
```bash
git clone https://github.com/Alif-N/toefl-learning.git
cd toefl-learning
npm install
```

### 2. Generate Audio Listening (Lokal)
Karena file `.mp3` di `public/audio/` di-ignore oleh Git, jalankan salah satu perintah berikut untuk membuat file audio dari transkrip di `data/questions.json`:

- **Gratis menggunakan `edge-tts` (disarankan jika tanpa API key / kuota habis):**
  ```bash
  npm run generate:audio:edge
  ```
- **Menggunakan Gemini TTS (`GEMINI_API_KEY`) dengan fallback otomatis ke `edge-tts`:**
  ```bash
  npm run generate:audio
  ```
  > Script bersifat *idempotent* (melewati file `.mp3` yang sudah ada). Tambahkan `-- --force` jika ingin men-generate ulang semua file.

### 3. Jalankan Aplikasi
```bash
npm run dev
```
Buka **`http://localhost:3000`** di browser Anda.

---

## Struktur Folder

```text
├── data/
│   ├── questions.json           # Bank soal PT01-PT05, transkrip Listening, & pembahasan
│   ├── history.json             # Riwayat sesi latihan lokal
│   └── settings.json            # Pengaturan target skor pribadi
├── public/
│   └── audio/                   # Output file .mp3 lokal (di-ignore Git)
├── scripts/
│   └── generate-audio.mjs       # Generator audio MP3 (Gemini TTS / edge-tts + FFmpeg)
└── src/
    ├── app/                     # Next.js App Router (Dashboard, Exam, Review, API Routes)
    ├── components/              # Komponen UI (AudioPlayer, Dashboard, Exam, Review, SimulationModal)
    └── lib/                     # Logika skor TOEFL ITP, random selector, storage JSON, & timer hook
```

## Perintah Tersedia

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan lokal (`http://localhost:3000`) |
| `npm run build` | Build aplikasi untuk produksi |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run typecheck` | Memeriksa tipe TypeScript (`tsc --noEmit`) |
| `npm run generate:audio` | Generate audio Listening (Gemini TTS + fallback `edge-tts`) |
| `npm run generate:audio:edge` | Generate ulang seluruh audio Listening menggunakan `edge-tts` |
