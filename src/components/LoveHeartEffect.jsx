// src/components/LoveHeartEffect.jsx — Efek_Hati (Req 8.1–8.5).
// Bentuk hati 3D beranimasi terus-menerus (Three.js via @react-three/fiber)
// dengan ledakan partikel periodik. Seluruh warna HANYA dari `palette`.
// Menghormati `reducedMotion`: tanpa rotasi/denyut & tanpa ledakan (hati statis).

import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ROMANTIC_PALETTE } from '../lib/palette.js'
import { config } from '../lib/config.js'

// Rentang interval ledakan yang valid (Req 8.3): 3–8 detik.
const EXPLOSION_INTERVAL_MIN_MS = 3000
const EXPLOSION_INTERVAL_MAX_MS = 8000

// Durasi satu ledakan (detik) — partikel memudar dalam rentang ini.
const EXPLOSION_DURATION_S = 1.5

// Jumlah partikel per ledakan.
const PARTICLE_COUNT = 140

// Batasi nilai numerik ke rentang [min, max].
function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min
  if (value < min) return min
  if (value > max) return max
  return value
}

// Bangun THREE.Shape berbentuk hati (kurva bezier klasik), lalu di-extrude.
// Geometri dipusatkan & dibalik sumbu-Y agar hati menghadap ke atas.
function buildHeartGeometry() {
  const shape = new THREE.Shape()
  const x = 0
  const y = 0
  shape.moveTo(x + 0.5, y + 0.5)
  shape.bezierCurveTo(x + 0.5, y + 0.5, x + 0.4, y, x, y)
  shape.bezierCurveTo(x - 0.6, y, x - 0.6, y + 0.7, x - 0.6, y + 0.7)
  shape.bezierCurveTo(x - 0.6, y + 1.1, x - 0.3, y + 1.54, x + 0.5, y + 1.9)
  shape.bezierCurveTo(x + 1.3, y + 1.54, x + 1.6, y + 1.1, x + 1.6, y + 0.7)
  shape.bezierCurveTo(x + 1.6, y + 0.7, x + 1.6, y, x + 1.0, y)
  shape.bezierCurveTo(x + 0.7, y, x + 0.5, y + 0.5, x + 0.5, y + 0.5)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.2,
    bevelThickness: 0.2,
    steps: 1,
  })

  // Pusatkan geometri, lalu balik sumbu-Y (shape hati menunjuk ke bawah).
  geometry.center()
  geometry.scale(1, -1, 1)
  geometry.computeVertexNormals()
  return geometry
}

// Mesh hati 3D beranimasi (rotasi + denyut). Statis bila `reducedMotion`.
function HeartMesh({ color, reducedMotion }) {
  const meshRef = useRef(null)
  const geometry = useMemo(() => buildHeartGeometry(), [])

  // Lepaskan geometri saat unmount untuk menghindari kebocoran GPU.
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state) => {
    const mesh = meshRef.current
    if (!mesh) return

    if (reducedMotion) {
      // Hati statis (Req 8.5 — gerakan dinonaktifkan saat reduced motion).
      mesh.rotation.set(0, 0, 0)
      mesh.scale.setScalar(0.8)
      return
    }

    const t = state.clock.getElapsedTime()
    mesh.rotation.y = t * 0.6
    mesh.rotation.z = Math.sin(t * 0.5) * 0.08
    const pulse = 0.8 * (1 + 0.08 * Math.sin(t * 2.2))
    mesh.scale.setScalar(pulse)
  })

  return (
    <mesh ref={meshRef} geometry={geometry} scale={0.8}>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.45}
        roughness={0.35}
        metalness={0.15}
      />
    </mesh>
  )
}

// Sistem partikel ledakan periodik. Warna partikel HANYA dari `palette` (Req 8.4).
function ExplosionParticles({ palette, intervalMs, reducedMotion }) {
  const pointsRef = useRef(null)
  // Buffer mutable (posisi/warna/kecepatan + geometri). Hanya diakses di
  // effect & useFrame — tidak pernah dibaca saat render.
  const buffersRef = useRef(null)
  // Status ledakan saat ini (umur dalam detik; >= durasi berarti tidak aktif).
  const burst = useRef({ age: EXPLOSION_DURATION_S + 1, active: false })

  // Bangun geometri + buffer partikel; warna per-partikel dari palet (Req 8.4).
  // Dibangun di effect agar tidak membaca ref saat render & mendukung palet dinamis.
  useEffect(() => {
    const points = pointsRef.current
    if (!points) return undefined

    const positions = new Float32Array(PARTICLE_COUNT * 3)
    const colors = new Float32Array(PARTICLE_COUNT * 3)
    const velocities = new Float32Array(PARTICLE_COUNT * 3)

    const paletteColors = (palette.length ? palette : ROMANTIC_PALETTE).map(
      (hex) => new THREE.Color(hex),
    )
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const c = paletteColors[i % paletteColors.length]
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    points.geometry = geometry
    buffersRef.current = { positions, colors, velocities, geometry }

    return () => {
      geometry.dispose()
    }
  }, [palette])

  // Pemicu ledakan periodik (Req 8.2, 8.3). Dinonaktifkan saat reduced motion.
  useEffect(() => {
    if (reducedMotion) return undefined

    const interval = clamp(
      intervalMs,
      EXPLOSION_INTERVAL_MIN_MS,
      EXPLOSION_INTERVAL_MAX_MS,
    )

    const triggerBurst = () => {
      const buffers = buffersRef.current
      if (!buffers) return
      const { positions, velocities, geometry } = buffers
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        // Arah acak pada bola, kecepatan acak — menyebar dari pusat hati.
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        const speed = 1.5 + Math.random() * 2.5
        velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed
        velocities[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed
        velocities[i * 3 + 2] = Math.cos(phi) * speed

        positions[i * 3] = 0
        positions[i * 3 + 1] = 0
        positions[i * 3 + 2] = 0
      }
      burst.current.age = 0
      burst.current.active = true
      geometry.getAttribute('position').needsUpdate = true
    }

    const id = setInterval(triggerBurst, interval)
    return () => clearInterval(id)
  }, [intervalMs, reducedMotion])

  useFrame((_, rawDelta) => {
    const points = pointsRef.current
    const buffers = buffersRef.current
    if (!points || !buffers) return

    if (reducedMotion || !burst.current.active) {
      points.visible = false
      return
    }

    const delta = Math.min(rawDelta, 0.05) // jaga stabilitas pada frame lambat
    burst.current.age += delta

    if (burst.current.age >= EXPLOSION_DURATION_S) {
      burst.current.active = false
      points.visible = false
      return
    }

    points.visible = true

    const { positions, velocities, geometry } = buffers
    const damping = 0.96
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      velocities[i * 3] *= damping
      velocities[i * 3 + 1] *= damping
      velocities[i * 3 + 2] *= damping
      positions[i * 3] += velocities[i * 3] * delta
      positions[i * 3 + 1] += velocities[i * 3 + 1] * delta
      positions[i * 3 + 2] += velocities[i * 3 + 2] * delta
    }
    geometry.getAttribute('position').needsUpdate = true

    // Memudar seiring umur ledakan.
    const fade = 1 - burst.current.age / EXPLOSION_DURATION_S
    if (points.material) points.material.opacity = fade
  })

  return (
    <points ref={pointsRef} frustumCulled={false} visible={false}>
      <pointsMaterial
        size={0.12}
        vertexColors
        transparent
        opacity={1}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

// Komponen utama Efek_Hati — full-viewport, pointer-events: none (lapisan latar).
export default function LoveHeartEffect({
  palette = ROMANTIC_PALETTE,
  explosionIntervalMs = config.heartExplosionIntervalMs,
  reducedMotion = false,
}) {
  const safePalette = palette && palette.length ? palette : ROMANTIC_PALETTE
  const heartColor = safePalette[0]
  const lightColor = safePalette[Math.min(3, safePalette.length - 1)]

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    >
      <Canvas camera={{ position: [0, 0, 6], fov: 50 }} dpr={[1, 2]}>
        <ambientLight intensity={0.7} />
        <pointLight position={[4, 4, 6]} intensity={1.2} color={lightColor} />
        <pointLight position={[-4, -2, 4]} intensity={0.6} color={heartColor} />
        <HeartMesh color={heartColor} reducedMotion={reducedMotion} />
        <ExplosionParticles
          palette={safePalette}
          intervalMs={explosionIntervalMs}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  )
}
