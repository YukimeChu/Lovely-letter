// src/App.jsx — Tata letak aplikasi Love Letter Surprise (Req 1.3, 6.6, 7.4, 10.1, 11.1, 11.3).
//
// Menyusun seluruh pengalaman di dalam satu pengendali state pusat
// (`StageController`). Dua lapisan visual disusun bertumpuk:
//   • BackgroundLayer  → z-index 0  (latar partikel/fluida/hati, selalu aktif)
//   • ContentLayer     → z-index 10 (Tahap aktif tunggal: Amplop/Surat/Taman_Malam)
// sehingga konten selalu tampil di depan latar (Req 1.4) dan latar tetap aktif
// di SEMUA Tahap (Req 6.6, 7.4). Seluruh warna bersumber dari Palet_Romantis
// (Req 10.1). Aplikasi selalu mulai pada Layar_Amplop tanpa interaksi awal
// (Req 1.3, 11.1) dan ContentLayer merender tepat satu Tahap aktif (Req 11.3).
//
// `AssetLoadTracker` dipasang di dalam provider agar kegagalan pemuatan aset
// men-dispatch ASSET_FAILED melalui aksi pengendali (Req 1.5).

import { StageController, ContentLayer } from './StageController.jsx'
import { useStageController } from './stageControllerContext.js'
import BackgroundLayer from './components/BackgroundLayer.jsx'
import AssetLoadTracker from './components/AssetLoadTracker.jsx'
import { ROMANTIC_PALETTE } from './lib/palette.js'
import { config, resolveFinalLabel, resolveFlowerType } from './lib/config.js'
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion.js'

// Konten Halaman_Surat (placeholder; teks asli diisi belakangan — Req 3.6).
// Bentuk tiap halaman: { id: number, body: string } sesuai konsumsi LetterPage.
const LETTER_PAGES = [
  { id: 0, body: '[PLACEHOLDER 1]' },

  { id: 1, body: '[PLACEHOLDER 2' },

  { id: 2, body: '[PLACEHOLDER 3]' },
]

// Nilai konfigurasi yang sudah di-resolve (fallback aman — Req 5.2/5.3, 6.3/6.5).
const FINAL_BUTTON_LABEL = resolveFinalLabel(config.finalButtonLabel)
const FLOWER_TYPE = resolveFlowerType(config.flowerType)

// Jumlah Bunga_Taman di Tahap Taman_Malam (Night Garden); selalu >= 3 (Req 6.2).
const FLOWER_COUNT = config.flowerCount

// Aset Tahap Amplop pada MVP ini berbasis CSS/SVG (bukan unduhan gambar), jadi
// dilaporkan 'loaded' agar timeout 3 dtk tidak memicu kegagalan palsu. Jalur
// kegagalan tetap tertaut: bila sebuah aset gagal, statusnya 'failed' akan
// men-dispatch ASSET_FAILED (Req 1.5).
const ASSET_STATUSES = {
  Amplop: 'loaded',
  Cap_Stempel: 'loaded',
  Sistem_Partikel: 'loaded',
}

// Bagian dalam yang mengonsumsi pengendali state pusat. Berada di dalam
// <StageController> sehingga BackgroundLayer & AssetLoadTracker berbagi state
// Tahap yang sama dengan ContentLayer (Req 11.1).
function AppContent() {
  const { state, actions } = useStageController()
  const reducedMotion = usePrefersReducedMotion()

  return (
    <>
      {/* Latar belakang (z-index 0): selalu aktif di setiap Tahap (Req 6.6, 7.4),
          warna hanya dari Palet_Romantis (Req 10.1). */}
      <BackgroundLayer
        stage={state.stage}
        reducedMotion={reducedMotion}
        palette={ROMANTIC_PALETTE}
      />

      {/* Lapisan konten (z-index 10): tepat satu Tahap aktif (Req 11.3). */}
      <ContentLayer
        pages={LETTER_PAGES}
        palette={ROMANTIC_PALETTE}
        flowerType={FLOWER_TYPE}
        flowerCount={FLOWER_COUNT}
        finalButtonLabel={FINAL_BUTTON_LABEL}
      />

      {/* Pelacak pemuatan aset: kegagalan/timeout men-dispatch ASSET_FAILED
          melalui aksi pengendali, tanpa menghentikan Tahap (Req 1.5). */}
      <AssetLoadTracker
        statuses={ASSET_STATUSES}
        onAssetFailed={actions.assetFailed}
      />
    </>
  )
}

// Akar aplikasi: provider mesin Tahap. Selalu mulai pada Layar_Amplop (Req 11.1)
// dengan jumlah halaman = LETTER_PAGES.length agar navigasi & Tombol_Final valid.
export default function App() {
  return (
    <StageController totalPages={LETTER_PAGES.length}>
      <AppContent />
    </StageController>
  )
}
