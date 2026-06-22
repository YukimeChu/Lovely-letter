// src/components/AssetLoadTracker.jsx — Pembungkus deklaratif pelacak aset (Req 1.5).
//
// Memantau pemuatan Amplop, Cap_Stempel, Sistem_Partikel dengan timeout 3 detik
// per aset dan melaporkan kegagalan/timeout melalui `onAssetFailed` TANPA
// menghentikan Tahap (Req 1.5). Logika inti berada di hook `useAssetLoadTracker`
// (src/hooks/useAssetLoadTracker.js) agar dapat dipakai langsung oleh komponen
// aset (mis. via <img onLoad/onError>).
//
// Komponen ini menerima peta `statuses` (name → 'loaded' | 'failed') dan
// melaporkan perubahannya ke pelacak. Tidak merender DOM apa pun. Self-contained
// sehingga dapat di-wiring belakangan (Task 12.x).

import { useEffect } from 'react'
import {
  useAssetLoadTracker,
  TRACKED_ASSETS,
  ASSET_LOAD_TIMEOUT_MS,
} from '../hooks/useAssetLoadTracker.js'

export default function AssetLoadTracker({
  assets = TRACKED_ASSETS,
  timeoutMs = ASSET_LOAD_TIMEOUT_MS,
  onAssetFailed,
  statuses,
}) {
  const { reportLoaded, reportFailed } = useAssetLoadTracker({
    assets,
    timeoutMs,
    onAssetFailed,
  })

  useEffect(() => {
    if (!statuses) return
    Object.entries(statuses).forEach(([name, status]) => {
      if (status === 'loaded') reportLoaded(name)
      else if (status === 'failed') reportFailed(name)
    })
  }, [statuses, reportLoaded, reportFailed])

  return null
}
