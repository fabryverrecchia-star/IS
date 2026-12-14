import { clamp, damp } from './math.js'

// Three short lines about the work itself — research, studio, process —
// sitting between the gallery and the Journal. Each word starts dim and
// brightens as the section scrolls through the viewport (see update()),
// reading as the text "writing itself in" with the scroll rather than on a
// timer. Placeholder editorial copy, meant to be replaced with Ismael's own.
const LINES = [
  'Chaque projet part d’une recherche — une idée, une référence, une couleur à pousser jusqu’au bout.',
  'Le studio est un terrain d’essai autant que de production, pensé pour tester avant de figer.',
  'Le process compte autant que le résultat : repérage, lumière, cadrage, puis la prise.',
]

const DIM_OPACITY = 0.16
const PROGRESS_DAMP_LAMBDA = 8

// Word reveal finishes by this fraction of the section's own transit of
// the viewport, leaving a stretch of plain white at the end before the
// Journal begins — deliberately NOT a gradual fade to black: that read as
// a long gray middle-ground hanging around well before the Journal itself
// ever showed up, which was worse than just cutting straight from this
// section's own white to the Journal's own black at the hard boundary
// between the two sections.
const REVEAL_END_FRACTION = 0.55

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
  }
}
