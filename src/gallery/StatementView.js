import { clamp, damp, smoothstep, lerp } from './math.js'
import { pagesData } from '../data/pagesData.js'

// Lines sitting between the gallery and the Journal — editable from the
// admin dashboard's "Pages" tab (pagesData.statement.lines). Each word
// starts dim and brightens as the section scrolls through the viewport
// (see update()), reading as the text "writing itself in" with the scroll
// rather than on a timer.
const LINES = pagesData.statement.lines

const DIM_OPACITY = 0.16
const PROGRESS_DAMP_LAMBDA = 8

// Word reveal finishes by this fraction of the section's own transit of
// the viewport, leaving a stretch of plain white to read it in before any
// hint of the Journal's black shows up.
const REVEAL_END_FRACTION = 0.55

// The black crossfade is driven by the section's own remaining visible
// height (rect.bottom), not by overall scroll progress — using progress
// (time-based, over the section's whole transit) instead put the fade too
// late: by the time any sliver of the Journal is visible at all (i.e. once
// rect.bottom < vh), only ~12% of the transit remained, but that 12% is
// stretched across the *entire* 2340px scroll distance of a 900px-tall
// viewport, so most of it had already scrolled by before any Journal pixel
// showed — leaving a visibly pale sliver of this section sitting right on
// top of the Journal's already-solid black for a good stretch of scroll.
// Keying off rect.bottom instead ties the fade directly to what's on
// screen: it starts while this section still fills the viewport (plenty of
// buffer, so by the time the Journal first peeks in at the bottom of the
// screen this section's own remaining sliver is already partway dark) and
// lands exactly black exactly when rect.bottom hits 0 — the same instant
// the Journal's own background takes over.
const COLOR_START_VH_MULT = 1.5

const LIGHT_BG = [255, 255, 255]
const DARK_BG = [10, 10, 10]
const LIGHT_FG = [20, 20, 15]
const DARK_FG = [245, 243, 238]

function lerpColor(a, b, t) {
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`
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

    // Driven straight off the raw rect, not the damped progress above — a
    // fast scroll must still land on exactly black right as rect.bottom
    // hits 0, or it hands off to the Journal's hard-coded black mid-fade
    // and visibly jumps.
    const colorStartBottom = vh * COLOR_START_VH_MULT
    const colorT = smoothstep(colorStartBottom, 0, rect.bottom)
    this.root.style.setProperty('--bg', lerpColor(LIGHT_BG, DARK_BG, colorT))
    this.root.style.setProperty('--fg', lerpColor(LIGHT_FG, DARK_FG, colorT))
  }
}
