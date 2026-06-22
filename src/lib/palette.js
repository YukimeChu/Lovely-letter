// src/lib/palette.js — Satu sumber kebenaran untuk warna.
// 3–8 warna; mencakup merah muda & merah serta nuansa langit malam untuk Taman_Malam (Req 10.2).
// Modul logika murni: deterministik, tanpa warna acak (Req 9.3, 10.3, 10.4).

export const ROMANTIC_PALETTE = [
  // — Nuansa romantis (dipakai untuk Layar_Amplop & Surat, Req 10.5) —
  '#FF4D6D', // merah romantis
  '#FF8FA3', // merah muda
  '#FFB3C6', // merah muda lembut
  '#C9184A', // merah tua hangat
  '#FFD6A5', // warna hangat (peach)
  // — Nuansa langit malam (dipakai untuk Taman_Malam, Req 10.6) —
  '#1B1B3A', // biru malam pekat
  '#2E1A47', // ungu malam
  '#3A2E5C', // ungu kebiruan senja
]

// Subset/grup palet yang terdokumentasi (Req 10.5, 10.6).
// Catatan: nuansa malam tetap merupakan anggota ROMANTIC_PALETTE, sehingga
// clampToPalette & "tanpa warna acak" tetap berlaku untuk seluruh palet.
export const ROMANTIC_TONES = [
  '#FF4D6D',
  '#FF8FA3',
  '#FFB3C6',
  '#C9184A',
  '#FFD6A5',
] // untuk Layar_Amplop & Surat (Req 10.5)

export const NIGHT_SKY_TONES = [
  '#1B1B3A',
  '#2E1A47',
  '#3A2E5C',
] // untuk Taman_Malam (Req 10.6)

// Warna default untuk fallback ketika input tidak dapat di-parse (Req 9.4).
export const PALETTE_DEFAULT = '#FF4D6D'

// Versi ternormalisasi (huruf kecil) dari anggota palet untuk perbandingan.
const NORMALIZED_PALETTE = ROMANTIC_PALETTE.map((hex) => hex.toLowerCase())

// Cache komponen RGB tiap anggota palet agar perbandingan jarak deterministik & cepat.
const PALETTE_RGB = ROMANTIC_PALETTE.map((hex) => hexToRgb(hex))

// Ubah string hex (#RGB / #RRGGBB, dengan atau tanpa "#") menjadi { r, g, b }.
// Mengembalikan null bila tidak dapat di-parse.
function hexToRgb(value) {
  if (typeof value !== 'string') return null

  let hex = value.trim().toLowerCase()
  if (hex.startsWith('#')) hex = hex.slice(1)

  if (hex.length === 3) {
    if (!/^[0-9a-f]{3}$/.test(hex)) return null
    const r = parseInt(hex[0] + hex[0], 16)
    const g = parseInt(hex[1] + hex[1], 16)
    const b = parseInt(hex[2] + hex[2], 16)
    return { r, g, b }
  }

  if (hex.length === 6) {
    if (!/^[0-9a-f]{6}$/.test(hex)) return null
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    return { r, g, b }
  }

  return null
}

// Ubah string rgb()/rgba() menjadi { r, g, b }. Mengembalikan null bila gagal.
function rgbStringToRgb(value) {
  if (typeof value !== 'string') return null

  const match = value
    .trim()
    .toLowerCase()
    .match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*[\d.]+\s*)?\)$/)
  if (!match) return null

  const r = Number(match[1])
  const g = Number(match[2])
  const b = Number(match[3])
  if (![r, g, b].every((c) => Number.isFinite(c) && c >= 0 && c <= 255)) {
    return null
  }

  return { r: Math.round(r), g: Math.round(g), b: Math.round(b) }
}

// Parse warna apa pun (hex atau rgb/rgba) menjadi { r, g, b }, atau null.
function parseColor(color) {
  return hexToRgb(color) ?? rgbStringToRgb(color)
}

// Normalisasi nilai hex menjadi bentuk huruf kecil "#rrggbb" untuk perbandingan.
function normalizeHex(value) {
  const rgb = hexToRgb(value)
  if (!rgb) return null
  const toHex = (c) => c.toString(16).padStart(2, '0')
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`
}

// Apakah warna merupakan anggota palet (perbandingan hex tak peka huruf besar/kecil).
export function isInPalette(color) {
  const normalized = normalizeHex(color)
  if (!normalized) return false
  return NORMALIZED_PALETTE.includes(normalized)
}

// Petakan warna apa pun ke anggota ROMANTIC_PALETTE terdekat via jarak Euclidean RGB.
// Deterministik & idempoten; tidak pernah menghasilkan warna acak (Req 9.2, 9.3, 10.4).
// Input tak valid jatuh ke PALETTE_DEFAULT (Req 9.4).
export function clampToPalette(color) {
  const rgb = parseColor(color)
  if (!rgb) return PALETTE_DEFAULT

  let bestIndex = 0
  let bestDistance = Infinity

  for (let i = 0; i < PALETTE_RGB.length; i++) {
    const p = PALETTE_RGB[i]
    const dr = rgb.r - p.r
    const dg = rgb.g - p.g
    const db = rgb.b - p.b
    const distance = dr * dr + dg * dg + db * db

    // Tie-break deterministik: anggota palet pertama menang (strictly less).
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = i
    }
  }

  return ROMANTIC_PALETTE[bestIndex]
}
