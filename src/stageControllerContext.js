// src/stageControllerContext.js — Context & hook untuk StageController.
//
// Dipisah dari StageController.jsx agar berkas komponen hanya mengekspor
// komponen (memenuhi aturan react-refresh/only-export-components). Modul ini
// menyimpan objek Context serta hook konsumen `useStageController` yang
// mengembalikan { state, dispatch, actions } dari pengendali state pusat
// (Req 11.1–11.6).

import { createContext, useContext } from 'react'

// Context pusat. Nilai diisi oleh <StageController> (lihat StageController.jsx).
export const StageControllerContext = createContext(null)

// Hook konsumen: harus dipanggil di dalam <StageController>.
export function useStageController() {
  const ctx = useContext(StageControllerContext)
  if (ctx === null) {
    throw new Error('useStageController harus dipakai di dalam <StageController>.')
  }
  return ctx
}
