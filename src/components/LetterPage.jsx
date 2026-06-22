// src/components/LetterPage.jsx — Satu Halaman_Surat (Req 3.6, 4.1–4.4).
//
// Menampilkan konten teks placeholder bila isi belum diisi (Req 3.6). Kertas
// surat dihias elemen dekoratif tepi/bingkai yang HANYA memakai warna dari
// Palet_Romantis (Req 4.1, 4.2). Dekorasi diletakkan pada lapisan di belakang
// teks dan tidak menutupi area konten (pointerEvents none + padding aman)
// sehingga seluruh teks tetap terbaca penuh (Req 4.4).
//
// Warna teks/latar memakai token kontras AA terverifikasi dari `contrast.js`
// (Req 4.3): teks LETTER_TEXT_COLOR di atas latar anggota palet terang, dengan
// rasio kontras ≥ 4.5:1 (pre-verified).

import { ROMANTIC_PALETTE } from '../lib/palette.js'
import {
  LETTER_PAGE_COLORS,
  LETTER_PAGE_DEFAULT,
  LETTER_TEXT_COLOR,
} from '../lib/contrast.js'

// Palet warna (indeks tetap, tanpa warna acak — Req 10.4).
const C_MERAH = ROMANTIC_PALETTE[0] // #FF4D6D merah romantis
const C_MUDA = ROMANTIC_PALETTE[1] // #FF8FA3 merah muda
const C_MUDA_LEMBUT = ROMANTIC_PALETTE[2] // #FFB3C6 merah muda lembut
const C_TUA = ROMANTIC_PALETTE[3] // #C9184A merah tua hangat

// Pilih token warna AA berdasarkan id/index halaman agar variasi latar tetap
// bersumber dari palet (Req 4.2) dan menjaga kontras AA (Req 4.3).
const COLOR_TOKENS = [
  LETTER_PAGE_COLORS.peach,
  LETTER_PAGE_COLORS.softPink,
  LETTER_PAGE_COLORS.pink,
]

function resolveColorToken(page) {
  const key = typeof page?.id === 'number' ? page.id : 0
  if (!Number.isFinite(key)) return LETTER_PAGE_DEFAULT
  const index = ((Math.trunc(key) % COLOR_TOKENS.length) + COLOR_TOKENS.length) %
    COLOR_TOKENS.length
  return COLOR_TOKENS[index] ?? LETTER_PAGE_DEFAULT
}

// Ambil teks isi halaman dari berbagai bentuk prop; fallback ke placeholder (Req 3.6).
function resolveBody(page) {
  if (typeof page === 'string') return page
  if (page && typeof page.body === 'string') return page.body
  if (page && typeof page.text === 'string') return page.text
  return '[placeholder konten halaman surat]'
}

// Ornamen sudut dekoratif (Req 4.1). Murni dekoratif: pointerEvents none agar
// tidak mengganggu teks (Req 4.4); warna dari palet (Req 4.2).
function CornerOrnament({ corner, color }) {
  const base = {
    position: 'absolute',
    width: 28,
    height: 28,
    pointerEvents: 'none',
  }
  const placement = {
    tl: { top: 10, left: 10, borderTop: `3px solid ${color}`, borderLeft: `3px solid ${color}` },
    tr: { top: 10, right: 10, borderTop: `3px solid ${color}`, borderRight: `3px solid ${color}` },
    bl: { bottom: 10, left: 10, borderBottom: `3px solid ${color}`, borderLeft: `3px solid ${color}` },
    br: { bottom: 10, right: 10, borderBottom: `3px solid ${color}`, borderRight: `3px solid ${color}` },
  }
  return <span aria-hidden="true" style={{ ...base, ...placement[corner], borderRadius: 6 }} />
}

export default function LetterPage({ page }) {
  const token = resolveColorToken(page)
  const body = resolveBody(page)
  const textColor = token.text ?? LETTER_TEXT_COLOR
  const bgColor = token.background

  return (
    <div
      style={{
        position: 'relative',
        width: 'min(92vw, 520px)',
        // Batasi tinggi kartu agar surat panjang bisa di-scroll DI DALAM kartu (Req 4.4).
        maxHeight: 'min(72vh, 560px)',
        // Latar kertas dari anggota terang palet (Req 4.2); teks AA (Req 4.3).
        background: bgColor,
        color: textColor,
        borderRadius: 14,
        // Bingkai dekoratif tepi kertas (Req 4.1, 4.2).
        border: `2px solid ${C_TUA}`,
        boxShadow: '0 12px 30px rgba(201, 24, 74, 0.30)',
        boxSizing: 'border-box',
        // Kartu luar TIDAK ikut scroll: dekorasi tepi terpaku membingkai kartu dan
        // di-clip oleh overflow hidden, bukan ikut ter-scroll bersama teks (Req 4.4).
        overflow: 'hidden',
        // Kolom flex agar area teks bagian dalam dibatasi tinggi kartu & bisa scroll (Req 4.4).
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Garis bingkai dalam dekoratif; di belakang teks & tak mengganggu (Req 4.1, 4.4). */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 16,
          border: `1px dashed ${C_MUDA}`,
          borderRadius: 10,
          pointerEvents: 'none',
        }}
      />

      {/* Ornamen empat sudut, warna dari palet (Req 4.1, 4.2). */}
      <CornerOrnament corner="tl" color={C_MERAH} />
      <CornerOrnament corner="tr" color={C_MERAH} />
      <CornerOrnament corner="bl" color={C_MUDA_LEMBUT} />
      <CornerOrnament corner="br" color={C_MUDA_LEMBUT} />

      {/* Hiasan hati kecil di tepi atas (minimal satu elemen dekoratif — Req 4.1). */}
      <svg
        aria-hidden="true"
        width="26"
        height="26"
        viewBox="0 0 24 24"
        style={{
          position: 'absolute',
          top: 8,
          left: '50%',
          transform: 'translateX(-50%)',
          pointerEvents: 'none',
        }}
      >
        <path
          d="M12 21s-7.5-4.6-10-9.2C.6 8.9 2 5.5 5.2 5.5c1.9 0 3.1 1 3.8 2.1.7-1.1 1.9-2.1 3.8-2.1 3.2 0 4.6 3.4 3.2 6.3C19.5 16.4 12 21 12 21z"
          fill={C_MERAH}
        />
      </svg>

      {/* Area konten teks: area scroll dalam yang dibatasi tinggi kartu (flex 1 1 auto
          + minHeight 0). Dekorasi tepi tetap terpaku karena berada di kartu luar,
          sementara hanya teks ini yang ter-scroll & selalu terbaca penuh (Req 4.4). */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          flex: '1 1 auto',
          minHeight: 0,
          width: '100%',
          // Scroll vertikal untuk surat panjang; horizontal tetap tersembunyi (Req 4.4).
          overflowY: 'auto',
          overflowX: 'hidden',
          WebkitOverflowScrolling: 'touch',
          // Padding responsif (≥28px) menjaga teks di dalam bingkai dashed inset:16 (Req 4.4).
          padding: 'clamp(28px, 6vw, 48px)',
          boxSizing: 'border-box',
        }}
      >
        <p
          style={{
            margin: 0,
            // Font tulisan tangan romantis namun tetap terbaca untuk paragraf
            // panjang (Caveat punya x-height besar) (Req 4.1).
            fontFamily: "'Caveat', cursive",
            fontSize: 'clamp(20px, 5.2vw, 26px)',
            lineHeight: 1.6,
            whiteSpace: 'pre-wrap',
            // Pakai warna teks token agar kontras AA terjaga (Req 4.3).
            color: textColor,
          }}
        >
          {body}
        </p>
      </div>
    </div>
  )
}
