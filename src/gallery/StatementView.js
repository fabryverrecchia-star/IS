import { clamp, damp, lerp, smoothstep } from './math.js'

// Three short lines about the work itself — research, studio, process —
// sitting between the gallery and the Journal. Each word starts dim and
// brightens as the section scrolls through the viewport (see update()),
// reading as the text "writing itself in" with the scroll rather than on a
// timer. Placeholder editorial copy, meant to be replaced with Ismael's own.
const LINES = [
  'Chaque projet part d’une recherche — une idée, une référence, une couleur à pousser jusqu’au bout.',
  'Le studio est un terrain d’essai autant que de production, pensé pour tester avant de figer.',
  'Le process compte autant que le résultat : repérage, lumière, cadrage, puis la prise.',
]

const DIM_OPACITY = 0.16
const PROGRESS_DAMP_LAMBDA = 8

// Word reveal finishes by this fraction of the section's own transit of
// the viewport, leaving the rest for the crossfade into the Journal's
// dark palette below. Wider than it sounds: the fade itself is eased
// (see smoothstep in update()) and spans a good stretch of scroll, so it
// reads as a real gradual fade into the Journal rather than a short,
// sudden cut to black at the very end.
const REVEAL_END_FRACTION = 0.55

const LIGHT_BG = [255, 255, 255]
const DARK_BG = [10, 10, 10]
const LIGHT_FG = [20, 20, 15]
const DARK_FG = [245, 243, 238]

function lerpColor(a, b, t) {
  const r = Math.round(lerp(a[0], b[0], t))
  const g = Math.round(lerp(a[1], b[1], t))
  const b2 = Math.round(lerp(a[2], b[2], t))
  return `rgb(${r}, ${g}, ${b2})`
}

export class StatementView {
  constructor({ root }) {
    this.root = root
    this.words = []
    this.progress = 0

    const inner = root.querySelector('.statement-inner')
    LINES.forEach((line) => {
      const p = document.createElement('p')
      p.className = 'statement-line'
      const tokens = line.split(' ')
      tokens.forEach((word, i) => {
        const span = document.createElement('span')
        span.className = 'statement-word'
        span.textContent = word + (i < tokens.length - 1 ? ' ' : '')
        span.style.opacity = String(DIM_OPACITY)
        p.appendChild(span)
        this.words.push(span)
      })
      inner.appendChild(p)
    })
  }

  // Same per-frame pattern as JournalView (see GalleryApp._update, which
  // calls both unconditionally every frame) — damped rather than read
  // straight off the raw scroll position so a single fast trackpad flick
  // doesn't blast through the whole reveal in a couple of frames.
  //
  // No scroll-jacking here — the section scrolls through like any other
  // (see .statement in style.css, no position: sticky) — so progress is
  // a plain "transit the viewport" sweep: 0 as the section's top edge
  // first touches the viewport's bottom (about to enter), 1 once its
  // bottom edge has scrolled fully past the viewport's top (fully exited).
  update(dt) {
    const rect = this.root.getBoundingClientRect()
    const vh = window.innerHeight
    const total = rect.height + vh
    const targetProgress = clamp((vh - rect.top) / total, 0, 1)
    this.progress = damp(this.progress, targetProgress, PROGRESS_DAMP_LAMBDA, dt)

    const revealProgress = clamp(this.progress / REVEAL_END_FRACTION, 0, 1)
    const n = this.words.length
    this.words.forEach((word, i) => {
      const t = clamp(revealProgress * n - i, 0, 1)
      word.style.opacity = String(DIM_OPACITY + (1 - DIM_OPACITY) * t)
    })

    // The color crossfade uses the RAW target, not the damped value above:
    // it has to land on pure black by targetProgress === 1 (the exact
    // instant this section's bottom edge reaches the viewport top and the
    // Journal's own — undamped — black background takes over). Driving it
    // off the damped progress instead left it lagging a fast scroll, so it
    // was still mid-gray at that exact instant — a visible jump straight
    // to black rather than the smooth fade this is supposed to be.
    const colorT = smoothstep(REVEAL_END_FRACTION, 1, targetProgress)
    this.root.style.setProperty('--bg', lerpColor(LIGHT_BG, DARK_BG, colorT))
    this.root.style.setProperty('--fg', lerpColor(LIGHT_FG, DARK_FG, colorT))
  }
}
