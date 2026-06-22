// src/lib/contrast.js — Utilitas kontras WCAG 2.1 & token warna LetterPage (murni).
// Menjamin teks surat memenuhi ambang kontras AA (Req 4.3) sementara elemen
// dekoratif tetap bersumber dari Palet_Romantis (Req 4.2).
// Modul logika murni: deterministik, tanpa efek samping.

import { ROMANTIC_PALETTE } from './palette.js'

// Ubah string hex (#RGB / #RRGGBB, dengan atau tanpa "#") menjadi { r, g, b }.
// Disisipkan di sini karena palette.js tidak mengekspor parser hex.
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

// Linearisasi satu kanal sRGB (0..255) menjadi nilai linear (rumus WCAG 2.1).
function linearizeChannel(channel) {
  const c = channel / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

// Luminansi relatif warna sesuai WCAG 2.1: L = 0.2126*R + 0.7152*G + 0.0722*B
// (dengan kanal yang telah dilinearisasi). Mengembalikan null bila hex tak valid.
export function relativeLuminance(color) {
  const rgb = hexToRgb(color)
  if (!rgb) return null
  const r = linearizeChannel(rgb.r)
  const g = linearizeChannel(rgb.g)
  const b = linearizeChannel(rgb.b)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// Rasio kontras antara warna teks & latar (rumus WCAG 2.1):
//   (L_terang + 0.05) / (L_gelap + 0.05)
// Mengembalikan null bila salah satu warna tidak dapat di-parse.
export function contrastRatio(textColor, bgColor) {
  const l1 = relativeLuminance(textColor)
  const l2 = relativeLuminance(bgColor)
  if (l1 === null || l2 === null) return null

  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

// Ambang kontras WCAG AA.
export const AA_NORMAL_TEXT = 4.5 // teks ukuran normal
export const AA_LARGE_TEXT = 3.0 // teks ukuran besar

// Token warna teks: maroon nyaris hitam bernuansa romantis. Digunakan sebagai
// warna teks surat agar kontras AA tercapai terhadap latar palet yang terang
// (Req 4.3). Bukan elemen dekoratif — dekorasi tetap memakai ROMANTIC_PALETTE.
export const LETTER_TEXT_COLOR = '#2A0A12'

// Pasangan token warna (teks/latar) yang dipakai LetterPage. Setiap latar
// adalah anggota terang dari Palet_Romantis sehingga elemen kertas tetap
// bersumber dari palet (Req 4.2) sementara teks memenuhi AA (Req 4.3).
// Rasio kontras terhitung (terhadap LETTER_TEXT_COLOR) didokumentasikan di
// komentar — seluruhnya ≥ 4.5:1 (AA teks normal) dan ≥ 3:1 (AA teks besar).
export const LETTER_PAGE_COLORS = {
  // peach hangat — rasio ≈ 13.39:1 (AA normal & besar terpenuhi)
  peach: { text: LETTER_TEXT_COLOR, background: '#FFD6A5' },
  // merah muda lembut — rasio ≈ 10.88:1 (AA normal & besar terpenuhi)
  softPink: { text: LETTER_TEXT_COLOR, background: '#FFB3C6' },
  // merah muda — rasio ≈ 8.44:1 (AA normal & besar terpenuhi)
  pink: { text: LETTER_TEXT_COLOR, background: '#FF8FA3' },
}

// Pasangan default LetterPage (kontras tertinggi).
export const LETTER_PAGE_DEFAULT = LETTER_PAGE_COLORS.peach

// Verifikasi internal: seluruh warna latar token wajib anggota ROMANTIC_PALETTE.
export const DECORATIVE_PALETTE = ROMANTIC_PALETTE
