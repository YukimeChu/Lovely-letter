// src/components/FluidEffect.jsx — Efek Fluida WebGL (Req 9.1–9.5).
//
// Tanggung jawab:
// - `WebGLDetector.isSupported()` mendeteksi dukungan WebGL dengan anggun (Req 9.5).
// - `FluidEffect` merender shader fluida animatif; SETIAP warna keluaran disnap
//   ke anggota palet terdekat di GPU (mirror `clampToPalette`) sehingga tidak ada
//   warna di luar palet yang lolos (Req 9.2, 9.3).
// - Menahan render hingga ≤ 5 detik menunggu palet; bila tetap kosong memakai
//   `PALETTE_DEFAULT` (Req 9.4).
// - Bila WebGL tidak didukung, merender `FluidFallback` (gradien statis dari palet)
//   dengan segera (≤ 2 detik) (Req 9.5).
//
// Lapisan latar penuh-viewport, fixed, dan `pointer-events: none` agar tidak
// mengganggu interaksi konten di atasnya.

import { useEffect, useMemo, useRef, useState } from 'react'
import { PALETTE_DEFAULT, clampToPalette } from '../lib/palette.js'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.js'

// Batas waktu (ms) menunggu palet sebelum memakai default (Req 9.4).
const PALETTE_WAIT_MS = 5000

// Jumlah maksimum slot warna palet yang didukung shader.
const MAX_PALETTE = 8

const FULL_VIEWPORT_STYLE = {
  position: 'fixed',
  inset: 0,
  width: '100%',
  height: '100%',
  pointerEvents: 'none',
  zIndex: 0,
  display: 'block',
}

// ---------------------------------------------------------------------------
// WebGLDetector — deteksi dukungan WebGL secara defensif (Req 9.5).
// ---------------------------------------------------------------------------
const WebGLDetector = {
  // Coba peroleh konteks `webgl2` lalu `webgl` dari canvas sekali pakai.
  // Bungkus dalam try/catch; kembalikan false (bukan melempar) bila gagal.
  isSupported() {
    if (typeof document === 'undefined') return false
    try {
      const canvas = document.createElement('canvas')
      const gl =
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl')
      return Boolean(gl)
    } catch {
      return false
    }
  },
}

// ---------------------------------------------------------------------------
// Util warna: ubah anggota palet (hex) menjadi RGB unit [0,1] untuk shader.
// ---------------------------------------------------------------------------
function hexToUnitRgb(hex) {
  let value = String(hex).trim().toLowerCase()
  if (value.startsWith('#')) value = value.slice(1)
  if (value.length === 3) {
    value = value
      .split('')
      .map((c) => c + c)
      .join('')
  }
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return [
    (Number.isFinite(r) ? r : 255) / 255,
    (Number.isFinite(g) ? g : 77) / 255,
    (Number.isFinite(b) ? b : 109) / 255,
  ]
}

// Normalisasi palet masukan menjadi daftar warna yang dijamin anggota palet.
// Setiap warna dilewatkan melalui clampToPalette() (Req 9.2, 9.3).
function normalizePalette(palette) {
  const source =
    Array.isArray(palette) && palette.length > 0 ? palette : [PALETTE_DEFAULT]
  const clamped = source.slice(0, MAX_PALETTE).map((c) => clampToPalette(c))
  return clamped.length > 0 ? clamped : [PALETTE_DEFAULT]
}

// ---------------------------------------------------------------------------
// FluidFallback — gradien statis dari warna palet (Req 9.5).
// ---------------------------------------------------------------------------
export function FluidFallback({ palette }) {
  const colors = normalizePalette(palette)
  // Bangun gradien linear lembut dari warna-warna palet.
  const stops =
    colors.length === 1
      ? `${colors[0]}, ${colors[0]}`
      : colors
          .map((c, i) => `${c} ${Math.round((i / (colors.length - 1)) * 100)}%`)
          .join(', ')

  return (
    <div
      aria-hidden="true"
      data-testid="fluid-fallback"
      style={{
        ...FULL_VIEWPORT_STYLE,
        background: `linear-gradient(135deg, ${stops})`,
      }}
    />
  )
}

// ---------------------------------------------------------------------------
// Shader: kuad layar penuh + bidang aliran yang disnap ke palet terdekat.
// ---------------------------------------------------------------------------
const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_palette[${MAX_PALETTE}];
uniform int u_count;

// Bidang aliran halus dari beberapa gelombang sinus yang bergerak seiring waktu.
float field(vec2 p, float t) {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  p.x *= aspect;
  float v = 0.0;
  v += sin(p.x * 3.0 + t * 0.55);
  v += sin(p.y * 2.5 - t * 0.45);
  v += sin((p.x + p.y) * 2.0 + t * 0.40);
  v += sin(length(p - vec2(0.5 * aspect, 0.5)) * 6.0 - t * 0.70);
  return v / 4.0; // perkiraan rentang [-1, 1]
}

void main() {
  float f = field(v_uv, u_time) * 0.5 + 0.5; // [0,1]

  // Pilih indeks palet dari nilai bidang lalu snap ke anggota palet terdekat.
  float fi = clamp(floor(f * float(u_count)), 0.0, float(u_count - 1));
  int idx = int(fi);

  // Indeks dinamis tidak portabel di WebGL1; pilih via loop berbatas konstan.
  vec3 color = u_palette[0];
  for (int i = 0; i < ${MAX_PALETTE}; i++) {
    if (i >= u_count) break;
    if (i == idx) color = u_palette[i];
  }

  gl_FragColor = vec4(color, 1.0);
}
`

function compileShader(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(gl) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
  if (!vs || !fs) return null
  const program = gl.createProgram()
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  return program
}

// ---------------------------------------------------------------------------
// FluidCanvas — penggerak WebGL (dipisah agar hook berjalan hanya saat aktif).
// ---------------------------------------------------------------------------
function FluidCanvas({ palette }) {
  const canvasRef = useRef(null)
  const colors = useMemo(() => normalizePalette(palette), [palette])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    let gl
    try {
      gl =
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl')
    } catch {
      gl = null
    }
    if (!gl) return undefined

    const program = createProgram(gl)
    if (!program) return undefined

    // Kuad layar penuh (dua segitiga).
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )

    gl.useProgram(program)
    const aPosition = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(aPosition)
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0)

    const uResolution = gl.getUniformLocation(program, 'u_resolution')
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uCount = gl.getUniformLocation(program, 'u_count')

    // Warna palet yang sudah di-clamp -> RGB unit, diratakan untuk uniform array.
    const flat = new Float32Array(MAX_PALETTE * 3)
    colors.forEach((hex, i) => {
      const [r, g, b] = hexToUnitRgb(hex)
      flat[i * 3] = r
      flat[i * 3 + 1] = g
      flat[i * 3 + 2] = b
    })
    const uPalette = gl.getUniformLocation(program, 'u_palette[0]')
    gl.uniform3fv(uPalette, flat)
    gl.uniform1i(uCount, colors.length)

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.floor(canvas.clientWidth * dpr) || 1
      const height = Math.floor(canvas.clientHeight * dpr) || 1
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uResolution, canvas.width, canvas.height)
    }
    resize()
    window.addEventListener('resize', resize)

    const start = performance.now()
    let rafId = 0
    const render = (now) => {
      resize()
      gl.uniform1f(uTime, (now - start) / 1000)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      rafId = requestAnimationFrame(render)
    }
    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [colors])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="fluid-canvas"
      style={FULL_VIEWPORT_STYLE}
    />
  )
}

// ---------------------------------------------------------------------------
// FluidEffect — komponen utama.
// ---------------------------------------------------------------------------
export function FluidEffect({ palette }) {
  const prefersReducedMotion = usePrefersReducedMotion()

  // Deteksi dukungan WebGL sekali saja.
  const supported = useMemo(() => WebGLDetector.isSupported(), [])

  // Resolusi palet: tahan render hingga ≤ 5 detik menunggu palet (Req 9.4).
  const hasPalette = Array.isArray(palette) && palette.length > 0
  const [waitElapsed, setWaitElapsed] = useState(false)

  useEffect(() => {
    if (hasPalette) return undefined
    // Palet belum tersedia: tunggu lalu pakai PALETTE_DEFAULT.
    const timer = setTimeout(() => {
      setWaitElapsed(true)
    }, PALETTE_WAIT_MS)
    return () => clearTimeout(timer)
  }, [hasPalette])

  // Palet terpakai: prop bila tersedia, jika tidak PALETTE_DEFAULT setelah timeout.
  const resolvedPalette = hasPalette
    ? palette
    : waitElapsed
      ? [PALETTE_DEFAULT]
      : null

  // Tahan render hingga palet siap (atau timeout di atas terpicu).
  if (!resolvedPalette) return null

  // Tanpa WebGL atau gerakan tereduksi: gradien statis (Req 9.5, 7.6).
  if (!supported || prefersReducedMotion) {
    return <FluidFallback palette={resolvedPalette} />
  }

  return <FluidCanvas palette={resolvedPalette} />
}

export default FluidEffect
