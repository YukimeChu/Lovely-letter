// src/lib/config.js — Konfigurasi & resolver nilai (modul logika murni).
// Resolver bersifat deterministik dengan fallback aman (Req 5.2, 5.3, 6.3, 6.5, 8.3).

// Label tombol akhir default ketika input tidak valid (Req 5.3).
export const DEFAULT_FINAL_LABEL = "let's next and see what i give for you"

// Jenis bunga yang didukung (Req 6.3, 6.5).
export const FLOWER_TYPES = ['mawar', 'melati', 'anggrek']

// Jenis bunga default untuk fallback (Req 6.5).
export const DEFAULT_FLOWER_TYPE = 'mawar'

// Jumlah Bunga_Taman di Taman_Malam. Harus >= 3 (Req 6.2).
export const GARDEN_FLOWER_COUNT = 5

// Objek konfigurasi terpusat.
export const config = {
  finalButtonLabel: DEFAULT_FINAL_LABEL, // 1–100 karakter, fallback ke default
  flowerType: DEFAULT_FLOWER_TYPE, // anggota FLOWER_TYPES, fallback ke default
  flowerCount: GARDEN_FLOWER_COUNT, // >= 3 bunga di Taman_Malam (Req 6.2)
  heartExplosionIntervalMs: 5000, // default dalam rentang [3000, 8000] (Req 8.3)
}

// Kembalikan label bila string sepanjang 1..100 karakter; selain itu DEFAULT_FINAL_LABEL.
// Menjaga terhadap input non-string (Req 5.2, 5.3).
export function resolveFinalLabel(label) {
  if (typeof label !== 'string') return DEFAULT_FINAL_LABEL
  if (label.length < 1 || label.length > 100) return DEFAULT_FINAL_LABEL
  return label
}

// Kembalikan type bila anggota FLOWER_TYPES; selain itu DEFAULT_FLOWER_TYPE (Req 6.3, 6.5).
export function resolveFlowerType(type) {
  return FLOWER_TYPES.includes(type) ? type : DEFAULT_FLOWER_TYPE
}
