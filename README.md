# TOEFL ITP Local Studio

Platform latihan **TOEFL ITP** pribadi berbasis lokal (*local-first*) menggunakan **Next.js (App Router)**, **TypeScript**, dan **Tailwind CSS** tanpa database eksternal. Seluruh bank soal, pengaturan target skor, riwayat sesi, dan file audio tersimpan langsung di mesin lokal Anda.

## Fitur Utama

- **5 Paket Soal Lengkap (`Practice Test 01` – `05`):** Total **684 soal** (Listening Comprehension, Structure & Written Expression, dan Reading Comprehension + 24 teks bacaan) lengkap dengan kunci jawaban resmi dan **pembahasan Bahasa Indonesia**.
- **2 Mode Latihan:**
  - **Full Simulation:** Berurutan dari Listening (35 mnt) → Structure (25 mnt) → Reading (55 mnt) dengan kontrol audio terkunci seperti tes asli.
  - **Practice per Section:** Latihan fokus untuk satu section saja.
- **Sistem Penilaian Resmi TOEFL ITP (310–677):** Konversi *raw score* ke *scaled score* (Listening 31–68, Structure 31–68, Reading 31–67) dan rumus skor akhir `((S1 + S2 + S3) * 10) / 3`.
- **Dashboard Perkembangan Belajar:**
  - Target skor dinamis (310–677) yang tampil sebagai garis referensi pada grafik tren skor (`Recharts`).
  - Ringkasan rata-rata skor & akurasi per section.
  - Riwayat sesi latihan (buka kembali halaman **Review & Pembahasan**, hapus per sesi, atau hapus semua).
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
    ├── components/              # Komponen UI (AudioPlayer, Dashboard, Exam, Review)
    └── lib/                     # Logika skor TOEFL ITP, storage JSON, & timer hook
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
