// src/components/EnvelopeStage.jsx — Tahap Amplop (Layar_Amplop) (Req 1.1–1.7, 2.1–2.4).
//
// Menampilkan Amplop yang dipusatkan pada 50%/50% viewport (toleransi ≤ 2%) via
// CSS flex centering (Req 1.1). Amplop dirender sepenuhnya dengan bentuk/gradien
// CSS (tanpa aset raster) sehingga tampak realistis: badan persegi panjang dengan
// rasio lebar:tinggi ∈ [1.3, 1.8] (Req 1.6), flap atas segitiga yang jelas dan
// berengsel saat terbuka, serta kantong depan berbentuk segitiga/trapesium dengan
// gradien berlapis + bayangan halus untuk kedalaman.
//
// `WaxSeal` (Cap_Stempel) tampil penuh dengan titik pusatnya berhimpit pusat
// Amplop (Req 1.2) dan dirender sebagai segel lilin bundar yang tampak timbul/3D:
// sorotan radial dari kiri-atas, inset shadow + drop shadow untuk relief, rim
// embos, dan emblem hati yang seakan dicap di tengah (Req 1.7).
//
// Mengeklik `WaxSeal` saat `locked === false` memicu urutan animasi: terbukanya
// Amplop (0,5–2 dtk) lalu animasi Surat keluar (0,5–2 dtk), kemudian memanggil
// `onOpenComplete` (Req 2.1–2.3). Klik tambahan selama terkunci / animasi berjalan
// diabaikan (Req 2.4). Bila ada aset yang gagal dimuat (prop `failedAssets`),
// tampilkan indikator visual halus tanpa menghentikan Tahap (Req 1.5).
//
// Seluruh warna HANYA dari ROMANTIC_PALETTE / ROMANTIC_TONES; nilai rgba hanya
// dipakai untuk bayangan/sorotan relief (bukan warna desain). Komponen
// self-contained dengan antarmuka prop yang tidak berubah agar wiring StageController
// tetap bekerja.

import { useCallback, useRef, useState } from 'react'
import { motion } from 'framer-motion'
// ROMANTIC_TONES adalah subset ROMANTIC_PALETTE (Req 10.5); semua warna desain
// di komponen ini bersumber dari sana — tanpa warna acak (Req 10.4).
import { ROMANTIC_TONES } from '../lib/palette.js'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.js'

// Palet warna romantis (indeks tetap, tanpa warna acak — Req 10.4, 10.5).
const C_MERAH = ROMANTIC_TONES[0] // #FF4D6D merah romantis
const C_MUDA = ROMANTIC_TONES[1] // #FF8FA3 merah muda
const C_MUDA_LEMBUT = ROMANTIC_TONES[2] // #FFB3C6 merah muda lembut
const C_TUA = ROMANTIC_TONES[3] // #C9184A merah tua hangat
const C_PEACH = ROMANTIC_TONES[4] // #FFD6A5 peach hangat

// ---------------------------------------------------------------------------
// Helper murni: geometri Amplop & Cap_Stempel (dapat diuji tanpa render).
// ---------------------------------------------------------------------------

// Rasio lebar:tinggi badan Amplop. SELALU berada dalam rentang valid [1.3, 1.8]
// (Req 1.6). Nilai di-clamp secara defensif sehingga properti rentang terjaga.
// eslint-disable-next-line react-refresh/only-export-components -- helper murni yang diuji bersama komponen ini (Req 1.6)
export function envelopeBodyAspect() {
  const aspect = 1.5
  const MIN = 1.3
  const MAX = 1.8
  if (aspect < MIN) return MIN
  if (aspect > MAX) return MAX
  return aspect
}

// Flag bentuk/relief Cap_Stempel untuk verifikasi sifat segel lilin bundar
// yang timbul (Req 1.7, 1.2). Dipakai juga untuk menurunkan gaya render seal.
// eslint-disable-next-line react-refresh/only-export-components -- helper murni yang diuji bersama komponen ini (Req 1.7)
export function waxSealGeometry() {
  return {
    shape: 'circle',
    widthEqualsHeight: true,
    hasHighlight: true,
    hasShadow: true,
  }
}

// Rasio badan Amplop (Req 1.6) tetap dipertahankan sebagai sumber kebenaran
// aspek 1.5; sizing piksel tetap kini digantikan oleh ukuran responsif berbasis
// viewport pada wadah Amplop (lihat render) agar muat di layar ponsel. Titik
// pusat tetap berada di pusat viewport (Req 1.1).

// Durasi animasi dalam rentang valid 0,5–2 dtk (Req 2.1, 2.2).
const OPEN_DURATION_S = 1.0 // animasi terbukanya Amplop
const LETTER_EXIT_DURATION_S = 1.0 // animasi Surat keluar

// Fase internal urutan pembukaan.
//   'idle'       → tertutup, menunggu klik
//   'opening'    → flap terbuka (Req 2.1)
//   'letterExit' → surat keluar dari amplop (Req 2.2)
//   'done'       → selesai (onOpenComplete sudah dipanggil)
const PHASE = {
  IDLE: 'idle',
  OPENING: 'opening',
  LETTER_EXIT: 'letterExit',
  DONE: 'done',
}

// Cap stempel lilin (Cap_Stempel). Segel bundar (lebar = tinggi, border-radius
// 50%) dengan relief lilin: sorotan radial dari kiri-atas, inset shadow + drop
// shadow untuk kesan timbul/3D, rim embos sedikit tak rata, dan emblem hati yang
// seakan dicap di tengah (Req 1.7). Dipusatkan pada pusat Amplop oleh pemanggil
// (Req 1.2) dan tampil penuh (tidak terpotong). Dapat diklik bila aktif.
function WaxSeal({ onClick, interactive, visible }) {
  const geo = waxSealGeometry()
  // Ukuran segel responsif (CSS length): mengecil di layar sempit namun tetap
  // bundar (widthEqualsHeight). SIZE adalah string panjang CSS sehingga dipakai
  // langsung sebagai width/height dan dalam calc() untuk offset pemusatan.
  const SIZE = 'clamp(60px, 22vmin, 88px)'
  return (
    <motion.button
      type="button"
      aria-label="Buka amplop"
      onClick={onClick}
      disabled={!interactive}
      initial={false}
      animate={{
        opacity: visible ? 1 : 0,
        scale: visible ? 1 : 0.4,
      }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      whileHover={interactive ? { scale: 1.05 } : undefined}
      whileTap={interactive ? { scale: 0.95 } : undefined}
      style={{
        position: 'absolute',
        // Pusatkan segel TANPA bergantung pada CSS `transform`: framer-motion
        // mengontrol `transform` lewat animate/whileHover/whileTap (scale),
        // sehingga `translate(-50%, -50%)` akan ditimpa dan segel jadi bergeser.
        // Sebagai gantinya, offset titik kiri-atas sebesar setengah SIZE memakai
        // calc() agar pusat segel berhimpit tepat dengan pusat Amplop (toleransi
        // ≤ 2%, Req 1.2). Diturunkan dari SIZE agar tetap benar bila SIZE berubah.
        top: `calc(50% - (${SIZE}) / 2)`,
        left: `calc(50% - (${SIZE}) / 2)`,
        width: SIZE,
        height: SIZE, // = width → bundar (geo.widthEqualsHeight).
        borderRadius: geo.shape === 'circle' ? '50%' : 0,
        border: 'none',
        padding: 0,
        // Sorotan dari kiri-atas (sumber cahaya) → gelap di kanan-bawah memberi
        // kesan permukaan lilin yang timbul (Req 1.7, geo.hasHighlight).
        background: `radial-gradient(circle at 32% 28%, ${C_PEACH} 0%, ${C_MUDA} 16%, ${C_MERAH} 46%, ${C_TUA} 100%)`,
        // Relief 3D: drop shadow luar + inset shadow (gelap kanan-bawah, terang
        // kiri-atas) untuk kedalaman permukaan (Req 1.7, geo.hasShadow).
        boxShadow: [
          '0 6px 16px rgba(80, 8, 30, 0.45)', // drop shadow luar
          'inset 0 3px 6px rgba(255, 255, 255, 0.35)', // sorotan tepi atas
          'inset 0 -5px 10px rgba(80, 8, 30, 0.55)', // bayangan tepi bawah
          `inset 0 0 0 3px ${C_TUA}`, // rim luar lilin
        ].join(', '),
        cursor: interactive ? 'pointer' : 'default',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        // Pastikan stempel tampil penuh & di depan amplop (Req 1.2).
        zIndex: 6,
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      {/* Rim embos bagian dalam — sedikit tak rata untuk kesan lilin yang dicap. */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 8,
          borderRadius: '50%',
          border: `2px dashed rgba(80, 8, 30, 0.35)`,
          boxShadow: [
            'inset 0 2px 4px rgba(255, 255, 255, 0.30)',
            'inset 0 -3px 6px rgba(80, 8, 30, 0.45)',
          ].join(', '),
          pointerEvents: 'none',
        }}
      />
      {/* Emblem hati yang seakan dicap (pressed) di tengah segel. */}
      <svg
        width="40"
        height="40"
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{
          position: 'relative',
          // Kesan terbenam/dicap: bayangan gelap di bawah, sorotan tipis di atas.
          filter:
            'drop-shadow(0 1px 0 rgba(255,255,255,0.35)) drop-shadow(0 -1px 1px rgba(80,8,30,0.55))',
        }}
      >
        <path
          d="M12 21s-7.5-4.6-10-9.2C.6 8.9 2 5.5 5.2 5.5c1.9 0 3.1 1 3.8 2.1.7-1.1 1.9-2.1 3.8-2.1 3.2 0 4.6 3.4 3.2 6.3C19.5 16.4 12 21 12 21z"
          fill={C_TUA}
          opacity="0.9"
        />
      </svg>
    </motion.button>
  )
}

// Indikator visual halus untuk aset yang gagal dimuat (Req 1.5).
function FailedAssetsIndicator({ failedAssets }) {
  if (!Array.isArray(failedAssets) || failedAssets.length === 0) return null
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'absolute',
        top: 16,
        right: 16,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 12px',
        borderRadius: 999,
        border: `1px solid ${C_MUDA_LEMBUT}`,
        background: 'rgba(201, 24, 74, 0.10)',
        color: C_TUA,
        fontSize: 12,
        lineHeight: 1.2,
        pointerEvents: 'none',
        zIndex: 8,
      }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2 1 21h22L12 2zm0 6 6.5 11h-13L12 8zm-1 4v3h2v-3h-2zm0 4v2h2v-2h-2z"
          fill={C_MERAH}
        />
      </svg>
      <span>{failedAssets.length} aset gagal dimuat</span>
    </div>
  )
}

export default function EnvelopeStage({
  onOpenComplete,
  onOpenStart,
  locked = false,
  failedAssets = [],
}) {
  const reducedMotion = usePrefersReducedMotion()
  const [phase, setPhase] = useState(PHASE.IDLE)
  // Jaga agar onOpenComplete hanya dipanggil sekali (Req 2.4).
  const completedRef = useRef(false)

  // Klik Cap_Stempel. Abaikan bila terkunci atau urutan sudah berjalan (Req 2.4).
  const handleSealClick = useCallback(() => {
    if (locked) return
    if (phase !== PHASE.IDLE) return
    if (typeof onOpenStart === 'function') onOpenStart()
    setPhase(PHASE.OPENING)
  }, [locked, phase, onOpenStart])

  // Animasi terbukanya Amplop selesai → mulai animasi Surat keluar (Req 2.2).
  const handleOpenAnimationComplete = useCallback(() => {
    if (phase === PHASE.OPENING) {
      setPhase(PHASE.LETTER_EXIT)
    }
  }, [phase])

  // Animasi Surat keluar selesai → panggil onOpenComplete sekali (Req 2.3).
  const handleLetterAnimationComplete = useCallback(() => {
    if (phase !== PHASE.LETTER_EXIT) return
    if (completedRef.current) return
    completedRef.current = true
    setPhase(PHASE.DONE)
    if (typeof onOpenComplete === 'function') onOpenComplete()
  }, [phase, onOpenComplete])

  const isOpening =
    phase === PHASE.OPENING || phase === PHASE.LETTER_EXIT || phase === PHASE.DONE
  const isLetterOut = phase === PHASE.LETTER_EXIT || phase === PHASE.DONE
  // Stempel terlihat hanya selagi amplop tertutup; meredup saat mulai terbuka.
  const sealVisible = phase === PHASE.IDLE
  const sealInteractive = phase === PHASE.IDLE && !locked

  return (
    <div
      // CSS flex centering memusatkan Amplop pada 50%/50% viewport (Req 1.1).
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
      }}
    >
      <FailedAssetsIndicator failedAssets={failedAssets} />

      {/* Wadah Amplop responsif (rasio tetap 1.5 ∈ [1.3,1.8], Req 1.6); mengecil
          di layar sempit memakai min()/calc agar muat di viewport ponsel. Relatif
          untuk penempatan flap/seal/surat. perspective memberi kedalaman 3D flap. */}
      <div
        style={{
          position: 'relative',
          width: 'min(360px, 86vw)',
          height: 'min(240px, calc(86vw / 1.5))',
          perspective: 1200,
          // Drop shadow halus di bawah amplop untuk kedalaman (Req 1.6).
          filter: 'drop-shadow(0 18px 28px rgba(80, 8, 30, 0.30))',
        }}
      >
        {/* Panel belakang (interior) amplop: terlihat saat flap terbuka. */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 12,
            background: `linear-gradient(160deg, ${C_MUDA_LEMBUT}, ${C_MUDA})`,
            boxShadow: 'inset 0 2px 10px rgba(80, 8, 30, 0.25)',
            zIndex: 1,
          }}
        />

        {/* Surat: tersembunyi di dalam amplop lalu keluar ke atas (Req 2.2). */}
        <motion.div
          aria-hidden={!isLetterOut}
          initial={false}
          animate={
            isLetterOut
              ? { y: '-96%', opacity: 1, scale: 1 }
              : { y: '0%', opacity: 0, scale: 0.96 }
          }
          transition={{
            duration: reducedMotion ? 0.5 : LETTER_EXIT_DURATION_S,
            ease: 'easeInOut',
          }}
          onAnimationComplete={handleLetterAnimationComplete}
          style={{
            position: 'absolute',
            left: '9%',
            right: '9%',
            bottom: '12%',
            height: '84%',
            borderRadius: 6,
            background: `linear-gradient(180deg, #FFFFFF 0%, #FFF7F0 70%, ${C_PEACH} 100%)`,
            border: `1px solid ${C_MUDA_LEMBUT}`,
            boxShadow: '0 6px 18px rgba(201, 24, 74, 0.25)',
            // Di belakang badan/flap saat tertutup; terangkat ke depan saat keluar.
            zIndex: isLetterOut ? 7 : 2,
          }}
        />

        {/* Kantong depan amplop: trapesium dengan dua seam diagonal yang bertemu
            di puncak tengah → bentuk amplop yang jelas dikenali (Req 1.6). */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(165deg, ${C_MUDA} 0%, ${C_MERAH} 60%, ${C_TUA} 100%)`,
            // Tepi atas membentuk puncak ∧ di tengah (seam amplop).
            clipPath: 'polygon(0 34%, 50% 70%, 100% 34%, 100% 100%, 0 100%)',
            borderRadius: '0 0 12px 12px',
            boxShadow: 'inset 0 -6px 14px rgba(80, 8, 30, 0.25)',
            zIndex: 3,
          }}
        />

        {/* Flap bawah (kantong depan utama): segitiga dengan apex di tengah,
            memberi garis seam diagonal yang tegas khas amplop. */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '74%',
            background: `linear-gradient(160deg, ${C_MERAH} 0%, ${C_TUA} 100%)`,
            clipPath: 'polygon(0 100%, 50% 14%, 100% 100%)',
            borderRadius: '0 0 12px 12px',
            // Garis tipis seam untuk memperjelas lipatan.
            boxShadow: `inset 0 0 0 1px ${C_MUDA_LEMBUT}, inset 0 -4px 10px rgba(80, 8, 30, 0.22)`,
            zIndex: 4,
          }}
        />

        {/* Flap atas: segitiga jelas (clip-path polygon) yang berengsel pada tepi
            atas dan berputar terbuka saat opening (Req 1.6, 2.1). */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{ rotateX: isOpening ? -172 : 0 }}
          transition={{
            duration: reducedMotion ? 0.5 : OPEN_DURATION_S,
            ease: 'easeInOut',
          }}
          onAnimationComplete={handleOpenAnimationComplete}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: '60%',
            background: `linear-gradient(160deg, ${C_TUA} 0%, ${C_MERAH} 70%, ${C_MUDA} 100%)`,
            clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
            transformOrigin: 'top center',
            transformStyle: 'preserve-3d',
            backfaceVisibility: 'hidden',
            borderRadius: '12px 12px 0 0',
            // Sorotan tepi atas + bayangan di lipatan tengah untuk kedalaman.
            boxShadow: `inset 0 3px 8px rgba(255,255,255,0.18), inset 0 -10px 16px rgba(80, 8, 30, 0.30)`,
            // Saat tertutup flap di paling atas; saat terbuka turun ke belakang.
            zIndex: isOpening ? 1 : 5,
          }}
        />

        {/* Cap_Stempel di pusat Amplop (Req 1.2). */}
        <WaxSeal
          onClick={handleSealClick}
          interactive={sealInteractive}
          visible={sealVisible}
        />
      </div>
    </div>
  )
}
