// src/lib/stageMachine.js — Mesin Tahap & navigasi halaman (modul logika murni).
// Semua fungsi deterministik tanpa efek samping (Req 3.2–3.5, 5.1, 5.4, 11.1, 11.4, 11.5).

// Urutan tahap aplikasi. Satu sumber kebenaran untuk transisi maju/mundur.
export const STAGE_ORDER = ['Layar_Amplop', 'Surat', 'Taman_Malam']

// Batasi nilai numerik ke rentang [min, max].
function clamp(value, min, max) {
  if (value < min) return min
  if (value > max) return max
  return value
}

// Kembalikan tahap tepat satu posisi setelahnya, atau tahap yang sama bila sudah terakhir.
// Bila input bukan anggota STAGE_ORDER, kembalikan input apa adanya (defensif) (Req 3.2, 11.1).
export function nextStage(stage) {
  const index = STAGE_ORDER.indexOf(stage)
  if (index === -1) return stage
  const nextIndex = clamp(index + 1, 0, STAGE_ORDER.length - 1)
  return STAGE_ORDER[nextIndex]
}

// Kembalikan tahap tepat satu posisi sebelumnya, atau tahap yang sama bila sudah pertama.
// Mundur dari tahap pertama adalah no-op. Input asing dikembalikan apa adanya (Req 11.5).
export function prevStage(stage) {
  const index = STAGE_ORDER.indexOf(stage)
  if (index === -1) return stage
  const prevIndex = clamp(index - 1, 0, STAGE_ORDER.length - 1)
  return STAGE_ORDER[prevIndex]
}

// Batasi index halaman ke rentang [0, total-1]. Asumsi total >= 1 (Req 3.3, 3.4).
export function clampPageIndex(index, total) {
  return clamp(index, 0, total - 1)
}

// Naikkan index tepat 1 kecuali pada halaman terakhir (tetap) (Req 3.3, 5.1).
export function nextPage(index, total) {
  return clampPageIndex(index + 1, total)
}

// Turunkan index tepat 1 kecuali pada halaman pertama (tetap di 0) (Req 3.4, 11.4).
export function prevPage(index, total) {
  return clampPageIndex(index - 1, total)
}

// True hanya jika sedang di halaman terakhir (Req 3.5, 5.4).
export function showFinalButton(index, total) {
  return index === total - 1
}
// ── Reducer mesin Tahap & state awal ──────────────────────────────────────────
// State terpusat aplikasi dikelola lewat useReducer dengan reducer murni di bawah.
// Flag lock memastikan input tambahan selama animasi diabaikan (Req 2.4, 3.7, 5.6, 11.6).

// State awal aplikasi. totalPages dapat dikonfigurasi (mis. LETTER_PAGES.length);
// default aman ke 1 agar showFinalButton/clampPageIndex tetap valid (Req 11.1).
export const initialState = {
  stage: 'Layar_Amplop', // selalu mulai dari Tahap Amplop (Req 1.3, 11.1)
  pageIndex: 0,
  totalPages: 1,
  envelopeLock: false,
  pageLock: false,
  finalLock: false,
  transitionLock: false,
  failedAssets: [],
}

// Tambahkan nama aset ke daftar gagal tanpa duplikat (Req 1.5). Tidak pernah memblokir Tahap.
function appendFailedAsset(failedAssets, asset) {
  if (typeof asset !== 'string' || asset.length === 0) return failedAssets
  if (failedAssets.includes(asset)) return failedAssets
  return [...failedAssets, asset]
}

// Reducer murni: kembalikan objek state baru, tidak pernah memutasi state lama.
export function stageMachineReducer(state, action) {
  switch (action.type) {
    // Mulai urutan buka amplop. No-op bila terkunci envelope/transition (Req 2.4).
    case 'OPEN_ENVELOPE_START': {
      if (state.envelopeLock || state.transitionLock) return state
      return { ...state, envelopeLock: true }
    }

    // Selesaikan buka amplop: maju ke Tahap berikutnya (Surat), lepas envelopeLock (Req 2.3, 11.2).
    case 'OPEN_ENVELOPE_DONE': {
      return {
        ...state,
        stage: nextStage(state.stage),
        envelopeLock: false,
        transitionLock: false,
      }
    }

    // Maju satu halaman. No-op saat pageLock aktif; kunci selama transisi halaman (Req 3.7).
    case 'NEXT_PAGE': {
      if (state.pageLock) return state
      return {
        ...state,
        pageIndex: nextPage(state.pageIndex, state.totalPages),
        pageLock: true,
      }
    }

    // Mundur satu halaman. No-op saat pageLock aktif; kunci selama transisi halaman (Req 3.7).
    case 'PREV_PAGE': {
      if (state.pageLock) return state
      return {
        ...state,
        pageIndex: prevPage(state.pageIndex, state.totalPages),
        pageLock: true,
      }
    }

    // Transisi halaman selesai: lepas pageLock.
    case 'PAGE_TRANSITION_DONE': {
      return { ...state, pageLock: false }
    }

    // Picu Taman_Malam. No-op bila finalLock/transitionLock aktif (Req 5.6, 11.6).
    // Mulai transisi Tahap ke Taman_Malam (Req 5.5).
    case 'TRIGGER_FINAL': {
      if (state.finalLock || state.transitionLock) return state
      return {
        ...state,
        stage: nextStage(state.stage),
        finalLock: true,
        transitionLock: true,
      }
    }

    // Transisi antar Tahap selesai: lepas transitionLock & finalLock (Req 11.2).
    case 'STAGE_TRANSITION_DONE': {
      return { ...state, transitionLock: false, finalLock: false }
    }

    // Kembali satu Tahap. No-op saat transitionLock aktif; mundur dari Tahap pertama = no-op (Req 11.5, 11.6).
    case 'GO_BACK_STAGE': {
      if (state.transitionLock) return state
      return {
        ...state,
        stage: prevStage(state.stage),
        transitionLock: true,
      }
    }

    // Catat aset gagal tanpa menghentikan Tahap (Req 1.5).
    case 'ASSET_FAILED': {
      const asset = action.payload ?? action.asset
      return { ...state, failedAssets: appendFailedAsset(state.failedAssets, asset) }
    }

    // Aksi tak dikenal: kembalikan state tanpa perubahan (defensif).
    default:
      return state
  }
}
