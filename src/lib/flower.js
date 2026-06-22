// src/lib/flower.js — Model mekar Taman Malam (fungsi murni).
// Modul logika murni: deterministik, tanpa efek samping, tanpa keacakan runtime.
// Dipakai untuk menurunkan keyframe skala & jadwal animasi CSS tiap Bunga_Taman
// pada NightGardenScene (Req 6.2, 6.3, 6.7).

// Skala awal saat t = 0. Bunga mulai sebagai kuncup pada 10% ukuran penuh (Req 6.2).
const SCALE_START = 0.1

// Skala akhir saat t ≥ 1. Bunga mencapai mekar penuh (100%).
const SCALE_END = 1.0

// Langkah waktu mulai bertahap (staggered) antar bunga, dalam milidetik.
// Memberi efek bunga mekar bergiliran, bukan serempak (Req 6.3).
const STAGGER_MS = 400

// Batas durasi mekar per bunga (Req 6.3): 2–5 detik.
const DURATION_MIN_MS = 2000
const DURATION_MAX_MS = 5000

// Durasi dasar mekar per bunga, di dalam rentang [2000, 5000].
const DURATION_BASE_MS = 3000

// Variasi durasi per-indeks (deterministik) agar tiap bunga terasa sedikit berbeda,
// namun tetap di-clamp ke dalam rentang valid [2000, 5000].
const DURATION_STEP_MS = 250

// Batasi nilai ke rentang [min, max].
function clamp(value, min, max) {
  if (value < min) return min
  if (value > max) return max
  return value
}

// Hitung faktor skala bunga untuk progres mekar t.
//
// Properti yang dijamin (lihat desain Property 11, Req 6.2 & 6.7):
//   - bloomScale(0) ≤ 0.1         → mulai pada 10% atau kurang (kuncup)
//   - bloomScale(1) === 1.0       → mekar penuh saat t = 1
//   - monoton non-menurun         → untuk t1 ≤ t2 berlaku bloomScale(t1) ≤ bloomScale(t2)
//   - bloomScale(t) === 1.0 (t≥1) → ditahan persisten setelah mekar selesai (Req 6.7)
//   - t < 0 / NaN ditangani anggun → di-clamp ke nilai awal SCALE_START
//
// Interpolasi linear sederhana menjamin monotonisitas: faktor pertumbuhan
// bertambah secara proporsional terhadap t pada rentang [0, 1].
export function bloomScale(t) {
  // Input tak valid (mis. NaN) jatuh ke nilai awal agar tetap aman dirender.
  if (typeof t !== 'number' || Number.isNaN(t)) return SCALE_START

  // Clamp di bawah 0 → tahan pada nilai awal (kuncup, penanganan t < 0).
  if (t <= 0) return SCALE_START

  // Clamp di atas/sama dengan 1 → tahan pada ukuran penuh persisten (Req 6.7).
  if (t >= 1) return SCALE_END

  // Interpolasi linear monoton naik dari SCALE_START ke SCALE_END.
  return SCALE_START + (SCALE_END - SCALE_START) * t
}

// Bangun jadwal mekar bertahap untuk `count` Bunga_Taman.
//
// Mengembalikan tepat `count` entri { startMs, durationMs }, satu per bunga, dengan
// (lihat desain Property 13, Req 6.2 & 6.3 & 6.7):
//   - count < 1            → array kosong,
//   - intended count ≥ 3, namun tetap valid untuk count ≥ 1,
//   - setiap startMs ≥ 0 dan BERTAHAP (staggered): startMs = i * STAGGER_MS
//     sehingga waktu mulai tidak semuanya identik antar bunga,
//   - setiap durationMs ∈ [2000, 5000] (deterministik per-indeks),
//   - fully deterministik — tanpa Math.random / keacakan runtime.
export function flowerBloomSchedule(count) {
  // Normalisasi input: hanya integer ≥ 1 yang menghasilkan jadwal.
  const n =
    typeof count === 'number' && Number.isInteger(count) && count > 0
      ? count
      : 0

  const schedule = []
  for (let i = 0; i < n; i += 1) {
    // Waktu mulai bertahap & non-negatif (Req 6.3).
    const startMs = i * STAGGER_MS

    // Durasi deterministik per-indeks, di-clamp ke [2000, 5000] (Req 6.3).
    const durationMs = clamp(
      DURATION_BASE_MS + (i % 3) * DURATION_STEP_MS,
      DURATION_MIN_MS,
      DURATION_MAX_MS,
    )

    schedule.push({ startMs, durationMs })
  }

  return schedule
}
