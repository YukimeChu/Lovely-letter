// src/components/NavigationControls.jsx — Kontrol_Navigasi (Req 3.1, 3.4, 3.7).
//
// Menampilkan Tombol_Kembali & Tombol_Lanjut (Req 3.1). Tombol_Kembali
// dinonaktifkan pada halaman pertama (Req 3.4) — diatur lewat prop `canGoBack`
// (alias `isFirstPage`). Saat `locked` aktif (transisi halaman berjalan), semua
// tombol menjadi no-op sehingga penekanan tambahan diabaikan (Req 3.7).
//
// Komponen ini hanya merender Tombol_Lanjut; pada halaman terakhir pemanggil
// (LetterStage) menyembunyikannya & menampilkan FinalButton (Req 5.1).

import { ROMANTIC_PALETTE } from '../lib/palette.js'

const C_MERAH = ROMANTIC_PALETTE[0] // #FF4D6D merah romantis
const C_TUA = ROMANTIC_PALETTE[3] // #C9184A merah tua hangat

const buttonBaseStyle = {
  appearance: 'none',
  border: `2px solid ${C_TUA}`,
  borderRadius: 999,
  padding: 'clamp(9px,2.4vw,10px) clamp(18px,5vw,22px)',
  fontSize: 'clamp(14px,3.6vw,15px)',
  fontWeight: 600,
  cursor: 'pointer',
  color: '#FFFFFF',
  background: C_MERAH,
}

export default function NavigationControls({
  canGoBack,
  isFirstPage,
  showNext = true,
  onPrev,
  onNext,
  locked = false,
  disabled = false,
}) {
  // canGoBack default: aktif kecuali pada halaman pertama (Req 3.4).
  const backEnabled =
    typeof canGoBack === 'boolean' ? canGoBack : !isFirstPage
  const isLocked = locked || disabled

  // Tombol_Kembali: no-op saat dinonaktifkan/locked (Req 3.4, 3.7).
  const handlePrev = () => {
    if (!backEnabled || isLocked) return
    if (typeof onPrev === 'function') onPrev()
  }

  // Tombol_Lanjut: no-op saat locked (Req 3.7).
  const handleNext = () => {
    if (isLocked) return
    if (typeof onNext === 'function') onNext()
  }

  const backDisabled = !backEnabled || isLocked

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
      }}
    >
      <button
        type="button"
        aria-label="Kembali"
        onClick={handlePrev}
        disabled={backDisabled}
        style={{
          ...buttonBaseStyle,
          background: '#FFFFFF',
          color: C_TUA,
          opacity: backDisabled ? 0.45 : 1,
          cursor: backDisabled ? 'default' : 'pointer',
        }}
      >
        Back
      </button>

      {showNext && (
        <button
          type="button"
          aria-label="Lanjut"
          onClick={handleNext}
          disabled={isLocked}
          style={{
            ...buttonBaseStyle,
            opacity: isLocked ? 0.6 : 1,
            cursor: isLocked ? 'default' : 'pointer',
          }}
        >
          Next
        </button>
      )}
    </div>
  )
}
