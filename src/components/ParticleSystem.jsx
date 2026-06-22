// src/components/ParticleSystem.jsx — Sistem Partikel latar belakang.
// Merender bintang kelap-kelip, partikel hati yang naik, dan bintang jatuh
// di atas <canvas> 2D. Jumlah partikel adaptif terhadap luas viewport melalui
// computeParticleCounts(), dan seluruh timing berasal dari helper di
// src/lib/particles.js (Req 7.1, 7.2, 7.3, 7.7).
//
// Warna partikel HANYA diambil dari prop `palette` (default ROMANTIC_PALETTE),
// opacity/kedip diatur via globalAlpha agar warna tetap berasal dari palet
// (Req 7.5). Bila `reducedMotion` aktif, animasi dimatikan: bintang ditampilkan
// statis & redup tanpa gerakan berkelanjutan, tanpa bintang jatuh / hati naik
// (Req 7.6).
//
// Kontainer full-viewport, fixed, pointer-events: none — z-index keseluruhan
// dikelola oleh BackgroundLayer (z-index 0); komponen ini hanya sub-lapisan.

import { useEffect, useRef } from 'react'
import { ROMANTIC_PALETTE } from '../lib/palette.js'
import {
  computeParticleCounts,
  twinkleCycleMs,
  heartRiseDurationMs,
  shootingStarIntervalMs,
  shootingStarTravelMs,
} from '../lib/particles.js'

// Ambil warna dari palet secara aman (fallback ROMANTIC_PALETTE bila prop kosong).
function pickColor(palette, index) {
  const list = Array.isArray(palette) && palette.length > 0 ? palette : ROMANTIC_PALETTE
  return list[index % list.length]
}

// Bilangan acak dalam rentang [min, max).
function rand(min, max) {
  return min + Math.random() * (max - min)
}

// Gambar bentuk hati di (x, y) dengan ukuran `size` menggunakan path Bézier.
function drawHeart(ctx, x, y, size, color, alpha) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 16, size / 16)
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, 4)
  ctx.bezierCurveTo(0, 0, -8, -3, -8, -8)
  ctx.bezierCurveTo(-8, -13, -2, -13, 0, -8)
  ctx.bezierCurveTo(2, -13, 8, -13, 8, -8)
  ctx.bezierCurveTo(8, -3, 0, 0, 0, 4)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

// Buat kumpulan bintang dengan posisi & fase kedip acak.
function createStars(count, width, height, palette) {
  const stars = []
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand(0, width),
      y: rand(0, height),
      radius: rand(0.6, 1.8),
      color: pickColor(palette, i),
      cycleMs: twinkleCycleMs(),
      phase: rand(0, Math.PI * 2),
    })
  }
  return stars
}

// Buat kumpulan partikel hati yang naik dari bawah ke atas.
function createHearts(count, width, height, palette) {
  const hearts = []
  for (let i = 0; i < count; i++) {
    hearts.push({
      x: rand(0, width),
      startY: height + rand(0, height),
      size: rand(10, 22),
      color: pickColor(palette, i + 1),
      riseMs: heartRiseDurationMs(),
      offsetMs: rand(0, heartRiseDurationMs()),
      driftAmp: rand(8, 28),
      driftFreq: rand(0.5, 1.5),
    })
  }
  return hearts
}

export default function ParticleSystem({
  palette = ROMANTIC_PALETTE,
  reducedMotion = false,
  viewport,
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let rafId = null
    let running = true

    // Status partikel & dimensi terkini (dimutasi saat resize).
    let state = { width: 0, height: 0, stars: [], hearts: [] }

    // Status bintang jatuh aktif & jadwal kemunculan berikutnya.
    let shootingStar = null
    let nextShootingAt = 0

    const dpr =
      typeof window !== 'undefined' && window.devicePixelRatio
        ? window.devicePixelRatio
        : 1

    // Tentukan dimensi: dari prop `viewport` bila ada, jika tidak dari window.
    function resolveSize() {
      if (
        viewport &&
        Number.isFinite(Number(viewport.width)) &&
        Number.isFinite(Number(viewport.height))
      ) {
        return { width: Number(viewport.width), height: Number(viewport.height) }
      }
      if (typeof window !== 'undefined') {
        return { width: window.innerWidth, height: window.innerHeight }
      }
      return { width: 0, height: 0 }
    }

    // Sesuaikan ukuran canvas & bangun ulang partikel sesuai luas area.
    function setup() {
      const { width, height } = resolveSize()
      const { stars: starCount, hearts: heartCount } = computeParticleCounts({
        width,
        height,
      })

      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      state = {
        width,
        height,
        stars: createStars(starCount, width, height, palette),
        hearts: createHearts(heartCount, width, height, palette),
      }

      shootingStar = null
      nextShootingAt = performance.now() + shootingStarIntervalMs()
    }

    // Render satu frame statis & redup untuk mode reduced-motion (Req 7.6).
    function renderStatic() {
      ctx.clearRect(0, 0, state.width, state.height)
      for (const star of state.stars) {
        ctx.globalAlpha = 0.35
        ctx.fillStyle = star.color
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    // Spawn bintang jatuh baru dengan lintasan diagonal melintasi layar.
    function spawnShootingStar(now) {
      const startX = rand(0, state.width * 0.6)
      const startY = rand(0, state.height * 0.4)
      shootingStar = {
        startX,
        startY,
        dx: rand(state.width * 0.3, state.width * 0.6),
        dy: rand(state.height * 0.2, state.height * 0.4),
        startTime: now,
        travelMs: shootingStarTravelMs(),
        color: pickColor(palette, 0),
      }
    }

    // Loop animasi utama (hanya saat reducedMotion non-aktif).
    function frame(now) {
      if (!running) return
      ctx.clearRect(0, 0, state.width, state.height)

      // Bintang kelap-kelip: opacity berosilasi per siklus kedip.
      for (const star of state.stars) {
        const t = (now / star.cycleMs) * Math.PI * 2 + star.phase
        const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t))
        ctx.globalAlpha = alpha
        ctx.fillStyle = star.color
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2)
        ctx.fill()
      }

      // Partikel hati: naik dari bawah ke atas dengan sedikit drift horizontal.
      for (const heart of state.hearts) {
        const progress = (((now + heart.offsetMs) % heart.riseMs) / heart.riseMs)
        const y = heart.startY - progress * (state.height + heart.startY)
        const x = heart.x + Math.sin(progress * Math.PI * 2 * heart.driftFreq) * heart.driftAmp
        const alpha = 0.5 + 0.3 * Math.sin(progress * Math.PI)
        drawHeart(ctx, x, y, heart.size, heart.color, alpha)
      }

      // Bintang jatuh: muncul pada interval acak, melesat dalam durasi tempuh.
      if (!shootingStar && now >= nextShootingAt) {
        spawnShootingStar(now)
      }
      if (shootingStar) {
        const p = (now - shootingStar.startTime) / shootingStar.travelMs
        if (p >= 1) {
          shootingStar = null
          nextShootingAt = now + shootingStarIntervalMs()
        } else {
          const headX = shootingStar.startX + shootingStar.dx * p
          const headY = shootingStar.startY + shootingStar.dy * p
          const tailX = headX - shootingStar.dx * 0.08
          const tailY = headY - shootingStar.dy * 0.08
          ctx.globalAlpha = 0.9 * (1 - p)
          ctx.strokeStyle = shootingStar.color
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(tailX, tailY)
          ctx.lineTo(headX, headY)
          ctx.stroke()
        }
      }

      ctx.globalAlpha = 1
      rafId = requestAnimationFrame(frame)
    }

    setup()

    if (reducedMotion) {
      renderStatic()
    } else {
      rafId = requestAnimationFrame(frame)
    }

    // Re-derive dimensi pada resize hanya bila viewport tidak diberikan via prop.
    const usingWindowSize = !(
      viewport &&
      Number.isFinite(Number(viewport.width)) &&
      Number.isFinite(Number(viewport.height))
    )

    function handleResize() {
      setup()
      if (reducedMotion) renderStatic()
    }

    if (usingWindowSize && typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize)
    }

    return () => {
      running = false
      if (rafId !== null) cancelAnimationFrame(rafId)
      if (usingWindowSize && typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize)
      }
    }
  }, [palette, reducedMotion, viewport])

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  )
}
