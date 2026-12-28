# Lovely Letter Surprise 💌

An interactive, animated love-letter web experience built as a personal surprise. The visitor is greeted by a wax-sealed envelope, opens it to read a multi-page handwritten letter, and is rewarded with a blooming night-garden finale full of flowers and floating hearts.

Everything runs client-side — no backend, no data collection.

## The Experience

The app flows through three sequential stages:

1. **Envelope (Layar_Amplop)** — A realistic CSS envelope with a 3D wax seal sits centered on screen over a romantic particle background. Clicking the seal plays the open animation and pulls the letter out.
2. **Letter (Surat)** — A multi-page letter with decorated paper, handwritten font, and Back / Next navigation. The final page swaps the Next button for a special call-to-action.
3. **Night Garden (Taman_Malam)** — A choreographed pure-CSS "blooming night garden": a textured night sky, flowers that bloom from bud to full bloom, swaying grass, and bursting heart bubbles.

A layered background (twinkling stars, heart particles, a 3D love-heart effect, and a WebGL fluid effect) stays active behind every stage, all drawn from a single shared romantic color palette.

## Tech Stack

- **React 19** + **Vite** — UI and build tooling
- **three** + **@react-three/fiber** + **@react-three/drei** — 3D love-heart background effect
- **framer-motion** — stage transitions, envelope and page animations
- **Pure CSS keyframes** — the night-garden finale
- **ESLint** — linting

## Getting Started

Requires Node.js 18+.

```bash
# install dependencies
npm install

# start the dev server (http://localhost:5173)
npm run dev

# production build
npm run build

# preview the production build
npm run preview

# lint
npm run lint
```

## Customization

- **Letter content** — edit `LETTER_PAGES` in `src/App.jsx` (each entry is `{ id, body }`). The number of pages is detected automatically.
- **Final button label** — `config.finalButtonLabel` in `src/lib/config.js`.
- **Flower type / count** — `config.flowerType` (`mawar`, `melati`, `anggrek`) and `config.flowerCount` (`GARDEN_FLOWER_COUNT`) in `src/lib/config.js`.
- **Color palette** — `ROMANTIC_PALETTE`, `ROMANTIC_TONES`, and `NIGHT_SKY_TONES` in `src/lib/palette.js`.

## Project Structure

```
src/
  App.jsx                 # App layout, letter content, stage wiring
  StageController.jsx     # Central state machine + ContentLayer
  lib/
    palette.js            # Romantic color palette (single source of truth)
    config.js             # Configurable labels, flower type/count
    stageMachine.js       # Pure stage/navigation logic + reducer
    particles.js          # Particle count/timing helpers
    flower.js             # Bloom scale + stagger schedule
    contrast.js           # WCAG-AA contrast tokens for letter text
  hooks/
    usePrefersReducedMotion.js
  components/
    BackgroundLayer.jsx   # Particles + love heart + fluid effect
    ParticleSystem.jsx
    LoveHeartEffect.jsx
    FluidEffect.jsx
    EnvelopeStage.jsx     # Envelope + wax seal
    LetterStage.jsx       # Letter pages + navigation
    LetterPage.jsx
    NavigationControls.jsx
    FinalButton.jsx
    NightGardenScene.jsx  # Blooming night-garden finale (+ .css)
    AssetLoadTracker.jsx
```

## Accessibility & Responsiveness

- Respects the `prefers-reduced-motion` setting (particle/grass/heart motion is reduced or disabled).
- Letter text meets WCAG 2.1 AA contrast.
- Falls back to a static palette background when WebGL is unavailable.
- Responsive layout: the envelope, letter card (with internal scrolling for long letters), and garden scale to fit mobile screens.

## Notes

This is a single-recipient, sentimental project. The letter content is personal — swap in your own words via `src/App.jsx` to make it yours. ❤️
