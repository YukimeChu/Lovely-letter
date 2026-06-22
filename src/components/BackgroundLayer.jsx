// src/components/BackgroundLayer.jsx — Lapisan latar belakang gabungan (Req 6.6, 7.4, 10.1).
//
// Menggabungkan tiga sub-lapisan dalam satu kontainer penuh-viewport pada
// z-index rendah (0). Urutan tumpukan visual (dari belakang ke depan):
//   1. FluidEffect      — paling belakang (backmost)
//   2. ParticleSystem   — di atas fluida
//   3. LoveHeartEffect  — paling depan di dalam lapisan latar
//
// Seluruh BackgroundLayer berada di z-index 0 dengan pointer-events: none dan
// aria-hidden agar tidak mengganggu interaksi maupun pembaca layar. Latar tetap
// AKTIF di SEMUA tahap (stage) — prop `stage` diterima untuk kemungkinan
// penyesuaian per-tahap, namun lapisan selalu tampil di setiap tahap (Req 6.6, 7.4).
//
// Warna HANYA berasal dari `palette` (default ROMANTIC_PALETTE) dan diteruskan
// ke setiap anak. `reducedMotion` (default false) juga diteruskan agar tiap anak
// menghormati preferensi gerakan tereduksi.

import FluidEffect from './FluidEffect.jsx'
import ParticleSystem from './ParticleSystem.jsx'
import LoveHeartEffect from './LoveHeartEffect.jsx'
import { ROMANTIC_PALETTE } from '../lib/palette.js'
import { config } from '../lib/config.js'

// Gaya kontainer keseluruhan: penuh-viewport, fixed, z-index 0, non-interaktif.
const CONTAINER_STYLE = {
  position: 'fixed',
  inset: 0,
  width: '100%',
  height: '100%',
  zIndex: 0,
  pointerEvents: 'none',
  overflow: 'hidden',
}

// Pembungkus sub-lapisan: posisi absolut penuh + z-index relatif eksplisit.
// `zIndex` menentukan urutan tumpukan di dalam BackgroundLayer.
function subLayerStyle(zIndex) {
  return {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    zIndex,
    pointerEvents: 'none',
  }
}

// `stage` diteruskan dari pengendali state pusat dan ditandai sebagai
// `data-stage` pada kontainer. Latar TETAP aktif di setiap Tahap (Req 6.6, 7.4);
// atribut ini hanya penanda non-visual untuk penyesuaian/styling per-tahap.
export default function BackgroundLayer({
  stage,
  reducedMotion = false,
  palette = ROMANTIC_PALETTE,
}) {
  return (
    <div aria-hidden="true" data-stage={stage} style={CONTAINER_STYLE}>
      {/* Paling belakang: efek fluida WebGL (atau fallback gradien). */}
      <div style={subLayerStyle(0)}>
        <FluidEffect palette={palette} />
      </div>

      {/* Tengah: sistem partikel (bintang, hati naik, bintang jatuh). */}
      <div style={subLayerStyle(1)}>
        <ParticleSystem palette={palette} reducedMotion={reducedMotion} />
      </div>

      {/* Paling depan dalam lapisan latar: efek hati 3D + ledakan partikel. */}
      <div style={subLayerStyle(2)}>
        <LoveHeartEffect
          palette={palette}
          reducedMotion={reducedMotion}
          explosionIntervalMs={config.heartExplosionIntervalMs}
        />
      </div>
    </div>
  )
}
