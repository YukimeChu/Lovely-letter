// src/hooks/useAssetLoadTracker.js — Logika pelacak pemuatan aset (Req 1.5).
//
// Memantau pemuatan aset visual Tahap Amplop (Amplop, Cap_Stempel, Sistem_Partikel)
// dengan timeout 3 detik per aset. Bila sebuah aset gagal dimuat atau melewati
// timeout, hook memanggil `onAssetFailed(namaAset)` (biasanya men-dispatch aksi
// `ASSET_FAILED` ke reducer) TANPA menghentikan Tahap. Tahap tetap dirender dengan
// elemen yang berhasil dimuat (Req 1.5).

import { useCallback, useEffect, useRef } from 'react'

// Nama aset yang dipantau pada Tahap Amplop (Req 1.5).
export const TRACKED_ASSETS = ['Amplop', 'Cap_Stempel', 'Sistem_Partikel']

// Timeout per aset: 3 detik (Req 1.5).
export const ASSET_LOAD_TIMEOUT_MS = 3000

// Hook pelacak pemuatan aset.
//
// Parameter (semua opsional):
//   - assets: daftar nama aset yang dipantau (default TRACKED_ASSETS).
//   - timeoutMs: batas waktu pemuatan per aset (default 3000 ms).
//   - onAssetFailed: callback(namaAset) saat aset gagal/timeout.
//
// Mengembalikan:
//   - reportLoaded(name): tandai aset berhasil dimuat (membatalkan timer).
//   - reportFailed(name): tandai aset gagal segera (memicu onAssetFailed sekali).
export function useAssetLoadTracker({
  assets = TRACKED_ASSETS,
  timeoutMs = ASSET_LOAD_TIMEOUT_MS,
  onAssetFailed,
} = {}) {
  // Status tiap aset: 'pending' | 'loaded' | 'failed'.
  const statusRef = useRef(new Map())
  // Timer timeout aktif per aset.
  const timersRef = useRef(new Map())
  // Simpan callback terbaru tanpa memicu ulang effect timer.
  const onFailedRef = useRef(onAssetFailed)
  useEffect(() => {
    onFailedRef.current = onAssetFailed
  }, [onAssetFailed])

  // Tandai aset gagal sekali saja (idempoten); bersihkan timernya.
  const fail = useCallback((name) => {
    const status = statusRef.current.get(name)
    if (status === 'loaded' || status === 'failed') return
    statusRef.current.set(name, 'failed')
    const timer = timersRef.current.get(name)
    if (timer !== undefined) {
      clearTimeout(timer)
      timersRef.current.delete(name)
    }
    if (typeof onFailedRef.current === 'function') {
      onFailedRef.current(name)
    }
  }, [])

  // Aset berhasil dimuat: hentikan timeout, abaikan bila sudah gagal.
  const reportLoaded = useCallback((name) => {
    if (statusRef.current.get(name) === 'failed') return
    statusRef.current.set(name, 'loaded')
    const timer = timersRef.current.get(name)
    if (timer !== undefined) {
      clearTimeout(timer)
      timersRef.current.delete(name)
    }
  }, [])

  const reportFailed = useCallback((name) => fail(name), [fail])

  // Pasang timer timeout per aset saat mount; bersihkan saat unmount.
  useEffect(() => {
    const statuses = statusRef.current
    const timers = timersRef.current

    assets.forEach((name) => {
      if (!statuses.has(name)) statuses.set(name, 'pending')
      if (statuses.get(name) === 'pending' && !timers.has(name)) {
        const id = setTimeout(() => {
          timers.delete(name)
          fail(name)
        }, timeoutMs)
        timers.set(name, id)
      }
    })

    return () => {
      timers.forEach((id) => clearTimeout(id))
      timers.clear()
    }
  }, [assets, timeoutMs, fail])

  return { reportLoaded, reportFailed }
}
