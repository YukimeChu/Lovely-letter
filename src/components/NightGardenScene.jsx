// src/components/NightGardenScene.jsx — Tahap akhir Taman_Malam (Req 6.1–6.10).
//
// Port faithful dari CSS-art "Flores y corazones": taman bunga malam yang mekar
// dengan kelopak detail, batang, daun, rumput bergoyang, daun samping yang
// tumbuh, dan gelembung hati yang meletup. Seluruh visual dirender via animasi
// keyframe CSS (lihat NightGardenScene.css), bukan three.js/R3F.
//
// Struktur DOM mereplikasi HTML referensi (class→className), dibungkus di bawah
// satu wrapper akar `.night-garden` agar selector ter-scope dan tidak bertabrakan
// dengan gaya global. Komposisi bersifat tetap (fixed composition) sehingga prop
// flowerType/flowerCount/palette diterima demi kompatibilitas StageController,
// namun tidak memengaruhi komposisi adegan ini.
//
// Reduced-motion (Req 6.10): kelas `is-paused` ditambahkan pada wrapper sehingga
// aturan `.night-garden.is-paused *` menjeda seluruh animasi (bunga tampil pada
// kondisi mendekati mekar penuh, tanpa gerakan).
//
// onAllBloomsComplete dipanggil TEPAT SEKALI setelah mekar terakhir (~6 dtk,
// jeda bloom terpanjang referensi), atau hampir seketika saat reduced-motion.

import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.js'
import './NightGardenScene.css'

// Durasi total mekar terpanjang pada referensi (≈ jeda animasi terbesar).
const ALL_BLOOMS_MS = 6000

// Path hati (viewBox 0 0 32 32) — dipakai semua gelembung.
const HEART_PATH =
  'M23.6 2c-3.363 0-6.258 2.736-7.599 5.594-1.342-2.858-4.237-5.594-7.601-5.594-4.637 0-8.4 3.764-8.4 8.401 0 9.433 9.516 11.906 16.001 21.232 6.13-9.268 15.999-12.1 15.999-21.232 0-4.637-3.763-8.401-8.4-8.401z'

// Daun batang bunga (flower__line__leaf--N) untuk satu bunga.
function LineLeaves({ count }) {
  return Array.from({ length: count }, (_, i) => (
    <div
      key={`line-leaf-${i + 1}`}
      className={`flower__line__leaf flower__line__leaf--${i + 1}`}
    />
  ))
}

// Delapan kilau cahaya (flower__light--1..8).
function FlowerLights() {
  return Array.from({ length: 8 }, (_, i) => (
    <div key={`light-${i + 1}`} className={`flower__light flower__light--${i + 1}`} />
  ))
}

// Kepala bunga (4 kelopak + lingkaran putih + 8 cahaya).
function FlowerHead({ variant }) {
  return (
    <div className={`flower__leafs flower__leafs--${variant}`}>
      <div className="flower__leaf flower__leaf--1" />
      <div className="flower__leaf flower__leaf--2" />
      <div className="flower__leaf flower__leaf--3" />
      <div className="flower__leaf flower__leaf--4" />
      <div className="flower__white-circle" />
      <FlowerLights />
    </div>
  )
}

// Satu tangkai bunga lengkap (kepala + batang berdaun).
function Flower({ index, headVariant, lineLeafCount }) {
  return (
    <div className={`flower flower--${index}`}>
      <FlowerHead variant={headVariant} />
      <div className="flower__line">
        <LineLeaves count={lineLeafCount} />
      </div>
    </div>
  )
}

// Satu rumpun rumput (puncak + batang + 8 daun + overlay gelap).
// Dibungkus `.growing-grass` yang menggerakkan animasi tumbuh-masuk (grow-in),
// sementara `.flower__grass` menampung seluruh isi (referensi).
function Grass({ variant }) {
  return (
    <div className="growing-grass">
      <div className={`flower__grass flower__grass--${variant}`}>
        <div className="flower__grass--top" />
        <div className="flower__grass--bottom" />
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={`grass-leaf-${i + 1}`}
            className={`flower__grass__leaf flower__grass__leaf--${i + 1}`}
          />
        ))}
        <div className="flower__grass__overlay" />
      </div>
    </div>
  )
}

// Daun panjang (long-g--N): empat lapis daun yang tumbuh dengan jeda --d.
// Setiap rumpun memiliki jeda tumbuh-masuk berbeda (sesuai referensi).
const LONG_G_DELAYS = {
  0: ['3s', '2.2s', '3.4s', '3.6s'],
  1: ['3.6s', '3.8s', '4s', '4.2s'],
  2: ['4s', '4.2s', '4.4s', '4.6s'],
  3: ['4s', '4.2s', '3s', '3.6s'],
  4: ['4s', '4.2s', '3s', '3.6s'],
  5: ['4s', '4.2s', '3s', '3.6s'],
  6: ['4.2s', '4.4s', '4.6s', '4.8s'],
  7: ['3s', '3.2s', '3.5s', '3.6s'],
}

function LongGrass({ index }) {
  const delays = LONG_G_DELAYS[index]
  return (
    <div className={`long-g long-g--${index}`}>
      {delays.map((d, i) => (
        <div key={`long-g-${index}-leaf-${i}`} className="grow-ans" style={{ '--d': d }}>
          <div className={`leaf leaf--${i}`} />
        </div>
      ))}
    </div>
  )
}

export default function NightGardenScene(props) {
  // Prop reducedMotion diutamakan; fallback ke hook preferensi sistem.
  const hookReducedMotion = usePrefersReducedMotion()
  const reducedMotion =
    typeof props.reducedMotion === 'boolean' ? props.reducedMotion : hookReducedMotion

  const onAllBloomsComplete = props.onAllBloomsComplete

  // Panggil onAllBloomsComplete TEPAT SEKALI setelah mekar terakhir selesai.
  const completedRef = useRef(false)
  useEffect(() => {
    completedRef.current = false
    const delay = reducedMotion ? 0 : ALL_BLOOMS_MS

    const fire = () => {
      if (completedRef.current) return
      completedRef.current = true
      if (typeof onAllBloomsComplete === 'function') onAllBloomsComplete()
    }

    const timer = setTimeout(fire, delay)
    return () => clearTimeout(timer)
  }, [reducedMotion, onAllBloomsComplete])

  return (
    <div
      className={`night-garden${reducedMotion ? ' is-paused' : ''}`}
      role="img"
      aria-label="Taman malam mekar"
    >
      {/* Latar langit malam bertekstur. */}
      <div className="night" />

      {/* Komposisi bunga + rumput + daun. */}
      <div className="flowers">
        {/* Empat tangkai bunga: flower--1 (6 daun batang), flower--2/3/4 (4 daun). */}
        <Flower index={1} headVariant={1} lineLeafCount={6} />
        <Flower index={2} headVariant={2} lineLeafCount={4} />
        <Flower index={3} headVariant={3} lineLeafCount={4} />
        <Flower index={4} headVariant={3} lineLeafCount={4} />

        {/* Tangkai rumput panjang yang tumbuh (wrapper grow-ans). */}
        <div className="grow-ans" style={{ '--d': '1.2s' }}>
          <div className="flower__g-long">
            <div className="flower__g-long__top" />
            <div className="flower__g-long__bottom" />
          </div>
        </div>

        {/* Dua rumpun rumput yang bergoyang & tumbuh. */}
        <Grass variant={1} />
        <Grass variant={2} />

        {/* Daun samping kanan (dua lapis), masing-masing dibungkus grow-ans. */}
        <div className="grow-ans" style={{ '--d': '2.4s' }}>
          <div className="flower__g-right flower__g-right--1">
            <div className="leaf" />
          </div>
        </div>
        <div className="grow-ans" style={{ '--d': '2.8s' }}>
          <div className="flower__g-right flower__g-right--2">
            <div className="leaf" />
          </div>
        </div>

        {/* Tangkai depan dengan 8 daun mekar. 8 leaf-wrapper adalah anak langsung
            `.flower__g-front`, dan `.flower__g-front__line` adalah anak TERAKHIR. */}
        <div className="grow-ans" style={{ '--d': '2.8s' }}>
          <div className="flower__g-front">
            {Array.from({ length: 8 }, (_, i) => (
              <div
                key={`g-front-leaf-${i + 1}`}
                className={`flower__g-front__leaf-wrapper flower__g-front__leaf-wrapper--${i + 1}`}
              >
                <div className="flower__g-front__leaf" />
              </div>
            ))}
            <div className="flower__g-front__line" />
          </div>
        </div>

        {/* Daun depan-bawah dengan 8 anak daun (wrapper grow-ans). */}
        <div className="grow-ans" style={{ '--d': '3.2s' }}>
          <div className="flower__g-fr">
            <div className="leaf" />
            {Array.from({ length: 8 }, (_, i) => (
              <div
                key={`g-fr-leaf-${i + 1}`}
                className={`flower__g-fr__leaf flower__g-fr__leaf--${i + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Delapan daun panjang latar (long-g--0..7). */}
        {Array.from({ length: 8 }, (_, i) => (
          <LongGrass key={`long-g-${i}`} index={i} />
        ))}
      </div>

      {/* Dua puluh gelembung hati yang meletup. */}
      <div className="bubbles">
        {Array.from({ length: 20 }, (_, i) => (
          <div key={`bubble-${i + 1}`} className="bubble">
            <svg className="heart" viewBox="0 0 32 32">
              <path d={HEART_PATH} />
            </svg>
          </div>
        ))}
      </div>
    </div>
  )
}
