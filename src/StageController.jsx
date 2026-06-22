// src/StageController.jsx — Pengendali state pusat + lapisan konten (Req 11.1, 11.2, 11.3, 11.5, 11.6).
//
// `StageController` membungkus `stageMachineReducer` lewat `useReducer`, lalu
// mengekspos `state`, `dispatch`, dan kumpulan pembuat aksi (action creators)
// melalui React Context. Aplikasi selalu mulai pada Tahap `Layar_Amplop`
// (`initialState.stage`) sehingga tidak ada Tahap yang dilewati (Req 11.1).
//
// `ContentLayer` membaca state dari konteks dan merender TEPAT SATU Tahap aktif
// yang sesuai `state.stage` (`EnvelopeStage` / `LetterStage` / `NightGardenScene`),
// menyembunyikan seluruh Tahap lain (Req 11.3). Transisi antar Tahap memakai
// framer-motion dengan durasi 300–1000 ms. Selama animasi transisi berjalan,
// `state.transitionLock` aktif sehingga reducer mengabaikan permintaan
// perpindahan Tahap tambahan (`TRIGGER_FINAL` / `GO_BACK_STAGE`) (Req 11.6).
// Saat animasi transisi selesai, `STAGE_TRANSITION_DONE` di-dispatch untuk
// melepas `transitionLock` (Req 11.2).

import { useMemo, useReducer } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { stageMachineReducer, initialState } from './lib/stageMachine.js'
import { config, resolveFinalLabel, resolveFlowerType } from './lib/config.js'
import { ROMANTIC_PALETTE } from './lib/palette.js'
import EnvelopeStage from './components/EnvelopeStage.jsx'
import LetterStage from './components/LetterStage.jsx'
import NightGardenScene from './components/NightGardenScene.jsx'
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion.js'
import {
  StageControllerContext,
  useStageController,
} from './stageControllerContext.js'

// Durasi transisi antar Tahap (detik). 0,5 dtk = 500 ms ∈ [300, 1000] ms (Req 11.2).
const STAGE_TRANSITION_S = 0.5

// Durasi pada mode reduced-motion: 0,3 dtk = 300 ms (batas bawah rentang valid).
const REDUCED_MOTION_TRANSITION_S = 0.3

// ── Provider ─────────────────────────────────────────────────────────────────
// Membungkus reducer mesin Tahap dan menyediakan state + aksi ke seluruh anak.
// `totalPages` menetapkan jumlah Halaman_Surat (mis. LETTER_PAGES.length) agar
// navigasi indeks halaman & showFinalButton tetap valid (Req 11.1).
export function StageController({ totalPages = 1, children }) {
  const [state, dispatch] = useReducer(stageMachineReducer, undefined, () => ({
    ...initialState,
    totalPages: Math.max(1, totalPages),
  }))

  // Pembuat aksi stabil; dispatch identitasnya tetap antar render.
  const actions = useMemo(
    () => ({
      openEnvelopeStart: () => dispatch({ type: 'OPEN_ENVELOPE_START' }),
      openEnvelopeDone: () => dispatch({ type: 'OPEN_ENVELOPE_DONE' }),
      nextPage: () => dispatch({ type: 'NEXT_PAGE' }),
      prevPage: () => dispatch({ type: 'PREV_PAGE' }),
      pageTransitionDone: () => dispatch({ type: 'PAGE_TRANSITION_DONE' }),
      triggerFinal: () => dispatch({ type: 'TRIGGER_FINAL' }),
      stageTransitionDone: () => dispatch({ type: 'STAGE_TRANSITION_DONE' }),
      goBackStage: () => dispatch({ type: 'GO_BACK_STAGE' }),
      assetFailed: (asset) => dispatch({ type: 'ASSET_FAILED', payload: asset }),
    }),
    [],
  )

  const value = useMemo(
    () => ({ state, dispatch, actions }),
    [state, actions],
  )

  return (
    <StageControllerContext.Provider value={value}>
      {children}
    </StageControllerContext.Provider>
  )
}

// Variants framer-motion untuk transisi masuk/keluar antar Tahap.
const stageVariants = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1.02 },
}

// Render Tahap aktif tunggal sesuai `state.stage`. Hanya satu cabang yang aktif
// pada satu waktu (Req 11.3).
function renderActiveStage({ stage, state, actions, pages, palette, flowerType, flowerCount, finalButtonLabel }) {
  switch (stage) {
    case 'Layar_Amplop':
      return (
        <EnvelopeStage
          onOpenStart={actions.openEnvelopeStart}
          onOpenComplete={actions.openEnvelopeDone}
          locked={state.envelopeLock}
          failedAssets={state.failedAssets}
        />
      )

    case 'Surat':
      return (
        <LetterStage
          pages={pages}
          pageIndex={state.pageIndex}
          pageLock={state.pageLock}
          finalButtonLabel={finalButtonLabel}
          onNext={actions.nextPage}
          onPrev={actions.prevPage}
          onFinal={actions.triggerFinal}
          onPageTransitionDone={actions.pageTransitionDone}
        />
      )

    case 'Taman_Malam':
      return <NightGardenScene flowerType={flowerType} flowerCount={flowerCount} palette={palette} />

    default:
      return null
  }
}

// ── ContentLayer ─────────────────────────────────────────────────────────────
// Lapisan konten (z-index tinggi) yang merender tepat satu Tahap aktif dengan
// transisi antar Tahap 300–1000 ms yang terkunci via `transitionLock`.
export function ContentLayer({
  pages = [],
  palette = ROMANTIC_PALETTE,
  flowerType = config.flowerType,
  flowerCount = config.flowerCount,
  finalButtonLabel = config.finalButtonLabel,
}) {
  const { state, actions } = useStageController()
  const reducedMotion = usePrefersReducedMotion()

  // Nilai konfigurasi di-resolve agar selalu valid (fallback aman, Req 5.2/5.3, 6.3/6.5).
  const resolvedFlowerType = resolveFlowerType(flowerType)
  const resolvedFinalLabel = resolveFinalLabel(finalButtonLabel)

  const duration = reducedMotion
    ? REDUCED_MOTION_TRANSITION_S
    : STAGE_TRANSITION_S

  // Saat animasi enter Tahap selesai, lepas transitionLock bila aktif (Req 11.2).
  // Aman dipanggil saat lock sudah lepas: STAGE_TRANSITION_DONE bersifat idempoten.
  const handleStageAnimationComplete = () => {
    if (state.transitionLock) {
      actions.stageTransitionDone()
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10,
        pointerEvents: 'none',
      }}
    >
      {/* mode="wait": Tahap keluar selesai dulu sebelum Tahap masuk dirender,
          menjamin tepat satu Tahap aktif terlihat pada satu waktu (Req 11.3). */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={state.stage}
          variants={stageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration, ease: 'easeInOut' }}
          onAnimationComplete={handleStageAnimationComplete}
          style={{
            position: 'fixed',
            inset: 0,
            // Anak Tahap (tombol, stempel) memulihkan pointer-events sendiri.
            pointerEvents: 'auto',
          }}
        >
          {renderActiveStage({
            stage: state.stage,
            state,
            actions,
            pages,
            palette,
            flowerType: resolvedFlowerType,
            flowerCount,
            finalButtonLabel: resolvedFinalLabel,
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default StageController
