// src/components/FinalButton.jsx — Tombol_Final (Req 5.2, 5.3, 5.5, 5.6).
//
// Menggantikan Tombol_Lanjut pada Halaman_Surat terakhir (Req 5.1, ditangani
// LetterStage). Label di-resolve via `resolveFinalLabel` sehingga selalu valid
// 1..100 karakter dengan fallback ke label default (Req 5.2, 5.3).
//
// Saat ditekan DAN `locked === false`, memicu callback final (Req 5.5).
// Penekanan tambahan saat `locked`/`finalLock` aktif diabaikan (Req 5.6).

import { resolveFinalLabel } from '../lib/config.js'
import { ROMANTIC_PALETTE } from '../lib/palette.js'

const C_MERAH = ROMANTIC_PALETTE[0] // #FF4D6D merah romantis
const C_TUA = ROMANTIC_PALETTE[3] // #C9184A merah tua hangat

export default function FinalButton({
  label,
  locked = false,
  finalLock,
  onFinal,
  onPress,
}) {
  // Label final selalu valid via resolver (Req 5.2, 5.3).
  const resolvedLabel = resolveFinalLabel(label)
  // Dukung alias prop `finalLock` (konsisten dengan state machine).
  const isLocked = locked || finalLock === true

  // Picu final hanya saat tidak terkunci (Req 5.5); abaikan saat terkunci (Req 5.6).
  const handlePress = () => {
    if (isLocked) return
    if (typeof onFinal === 'function') onFinal()
    else if (typeof onPress === 'function') onPress()
  }

  return (
    <button
      type="button"
      aria-label={resolvedLabel}
      onClick={handlePress}
      disabled={isLocked}
      style={{
        appearance: 'none',
        border: `2px solid ${C_TUA}`,
        borderRadius: 999,
        padding: 'clamp(10px,2.6vw,12px) clamp(20px,5.5vw,26px)',
        fontSize: 'clamp(14px,3.6vw,15px)',
        fontWeight: 700,
        color: '#FFFFFF',
        background: `linear-gradient(160deg, ${C_MERAH}, ${C_TUA})`,
        boxShadow: '0 6px 18px rgba(201, 24, 74, 0.35)',
        opacity: isLocked ? 0.6 : 1,
        cursor: isLocked ? 'default' : 'pointer',
        maxWidth: 'min(86vw, 420px)',
        whiteSpace: 'normal',
      }}
    >
      {resolvedLabel}
    </button>
  )
}
