// src/hooks/usePrefersReducedMotion.js — Hook preferensi gerakan tereduksi.
// Membaca media query `prefers-reduced-motion: reduce` dan memperbarui nilainya
// saat preferensi sistem berubah (Req 7.6). Aman untuk SSR: default ke false
// bila `window`/`matchMedia` tidak tersedia.

import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

// Baca nilai preferensi saat ini secara defensif.
// Kembalikan false bila lingkungan tidak mendukung matchMedia (SSR / browser lama).
function readPrefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia(QUERY).matches
}

// Kembalikan boolean: apakah pengguna lebih memilih gerakan tereduksi.
// Berlangganan perubahan media query dan membersihkan listener saat unmount.
export function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    readPrefersReducedMotion,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined
    }

    const mediaQuery = window.matchMedia(QUERY)

    const handleChange = (event) => {
      setPrefersReducedMotion(event.matches)
    }

    // addEventListener adalah API modern; fallback ke addListener untuk Safari lama.
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }

    mediaQuery.addListener(handleChange)
    return () => mediaQuery.removeListener(handleChange)
  }, [])

  return prefersReducedMotion
}
