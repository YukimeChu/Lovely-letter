// src/components/LetterStage.jsx — Tahap Surat (Req 3.1, 3.2, 3.3, 3.5, 3.7, 5.1, 5.4).
//
// Merender Halaman_Surat aktif + Kontrol_Navigasi (Req 3.1). Pada halaman
// terakhir, `showFinalButton(pageIndex, totalPages)` bernilai true sehingga
// Tombol_Lanjut disembunyikan dan FinalButton ditampilkan di posisinya (Req 5.1).
// Tombol_Kembali tetap aktif bila halaman terakhir bukan halaman pertama (Req 5.4).
//
// Transisi antar halaman memakai framer-motion AnimatePresence/motion dengan
// durasi dalam rentang 200–1000 ms (Req 3.2, 3.3), satu langkah pada satu waktu
// (Req 3.5). Selama transisi, `pageLock` mengabaikan penekanan tambahan (Req 3.7);
// `onPageTransitionDone` dipanggil saat animasi framer-motion selesai.

import { AnimatePresence, motion } from 'framer-motion'
import { showFinalButton } from '../lib/stageMachine.js'
import LetterPage from './LetterPage.jsx'
import NavigationControls from './NavigationControls.jsx'
import FinalButton from './FinalButton.jsx'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.js'

// Durasi transisi halaman (detik). 0,4 dtk = 400 ms ∈ [200, 1000] ms (Req 3.2, 3.3).
const PAGE_TRANSITION_S = 0.4

export default function LetterStage({
  pages = [],
  pageIndex = 0,
  pageLock = false,
  finalButtonLabel,
  onNext,
  onPrev,
  onFinal,
  onPageTransitionDone,
}) {
  const reducedMotion = usePrefersReducedMotion()
  const totalPages = pages.length

  const activePage = pages[pageIndex]
  const isFirstPage = pageIndex === 0
  // Tombol_Final hanya muncul di halaman terakhir (Req 5.1).
  const isLastPage = showFinalButton(pageIndex, totalPages)
  // Tombol_Kembali aktif bila bukan halaman pertama (Req 3.4, 5.4).
  const canGoBack = !isFirstPage

  // Dipanggil saat animasi enter halaman selesai → lepas pageLock (Req 3.7).
  const handleAnimationComplete = () => {
    if (typeof onPageTransitionDone === 'function') onPageTransitionDone()
  }

  // Durasi efektif: dipersingkat namun tetap dalam rentang saat reduced motion.
  const duration = reducedMotion ? 0.2 : PAGE_TRANSITION_S

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'clamp(14px, 3vh, 24px)',
        padding: 'clamp(12px, 4vw, 24px)',
        boxSizing: 'border-box',
        zIndex: 10,
      }}
    >
      {/* Wadah halaman dengan transisi enter/exit; satu halaman aktif (Req 3.5). */}
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pageIndex}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration, ease: 'easeInOut' }}
            onAnimationComplete={handleAnimationComplete}
          >
            <LetterPage page={activePage} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Kontrol navigasi: Next disembunyikan di halaman terakhir, diganti FinalButton (Req 5.1). */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        <NavigationControls
          canGoBack={canGoBack}
          isFirstPage={isFirstPage}
          showNext={!isLastPage}
          onPrev={onPrev}
          onNext={onNext}
          locked={pageLock}
        />

        {isLastPage && (
          <FinalButton
            label={finalButtonLabel}
            locked={pageLock}
            onFinal={onFinal}
          />
        )}
      </div>
    </div>
  )
}
