// src/lib/particles.js — Logika Sistem Partikel (modul logika murni).
// Tanpa React/DOM: hanya perhitungan jumlah partikel adaptif & nilai timing.
// Jumlah partikel diturunkan dari luas viewport; selalu non-negatif & terbatas (Req 7.1, 7.2, 7.7).
// Nilai timing selalu berada dalam rentang terdokumentasi (Req 7.3).

// Batas atas jumlah partikel (Req 7.1, 7.2).
export const MAX_STARS = 80
export const MAX_HEARTS = 30

// Batas bawah saat area mencukupi (Req 7.7).
export const MIN_STARS_WHEN_SUFFICIENT = 30
export const MIN_HEARTS_WHEN_SUFFICIENT = 10

// Luas viewport (px²) yang dianggap "mencukupi" — kira-kira layar ponsel kecil (360×640).
export const SUFFICIENT_AREA = 360 * 640

// Luas per satu partikel: menentukan kepadatan adaptif terhadap area.
// Dipilih agar pada SUFFICIENT_AREA jumlah berada dalam batas bawah yang disyaratkan.
const AREA_PER_STAR = 7000
const AREA_PER_HEART = 20000

// Rentang nilai timing (ms). Satu sumber kebenaran untuk batas bawah/atas (Req 7.3).
export const TWINKLE_CYCLE_RANGE = [1000, 3000]
export const HEART_RISE_DURATION_RANGE = [6000, 12000]
export const SHOOTING_STAR_INTERVAL_RANGE = [5000, 15000]
export const SHOOTING_STAR_TRAVEL_RANGE = [1000, 3000]

// Batasi nilai numerik ke rentang [min, max].
function clamp(value, min, max) {
  if (value < min) return min
  if (value > max) return max
  return value
}

// Hitung luas viewport secara defensif. Input tak valid / negatif → 0 (Req 7.7).
function safeArea(viewport) {
  if (!viewport || typeof viewport !== 'object') return 0
  const width = Number(viewport.width)
  const height = Number(viewport.height)
  if (!Number.isFinite(width) || !Number.isFinite(height)) return 0
  if (width <= 0 || height <= 0) return 0
  return width * height
}

// Kembalikan { stars, hearts } adaptif terhadap luas viewport.
// - Non-negatif dan tak melebihi batas atas (stars ≤ 80, hearts ≤ 30).
// - Saat area mencukupi: stars ∈ [30, 80], hearts ∈ [10, 30].
// - Saat area mengecil: jumlah berkurang proporsional tanpa melempar error (Req 7.1, 7.2, 7.7).
export function computeParticleCounts(viewport) {
  const area = safeArea(viewport)

  const stars = clamp(Math.round(area / AREA_PER_STAR), 0, MAX_STARS)
  const hearts = clamp(Math.round(area / AREA_PER_HEART), 0, MAX_HEARTS)

  return { stars, hearts }
}

// Kembalikan nilai acak dalam rentang [min, max] (inklusif batas).
function randomInRange([min, max]) {
  return min + Math.random() * (max - min)
}

// Siklus kelap-kelip bintang dalam ms → [1000, 3000] (Req 7.3).
export function twinkleCycleMs() {
  return randomInRange(TWINKLE_CYCLE_RANGE)
}

// Durasi gerak naik partikel hati dalam ms → [6000, 12000] (Req 7.3).
export function heartRiseDurationMs() {
  return randomInRange(HEART_RISE_DURATION_RANGE)
}

// Interval kemunculan bintang jatuh dalam ms → [5000, 15000] (Req 7.3).
export function shootingStarIntervalMs() {
  return randomInRange(SHOOTING_STAR_INTERVAL_RANGE)
}

// Durasi tempuh bintang jatuh dalam ms → [1000, 3000] (Req 7.3).
export function shootingStarTravelMs() {
  return randomInRange(SHOOTING_STAR_TRAVEL_RANGE)
}
