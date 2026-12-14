import { clamp, damp, smoothstep, lerp } from './math.js'

// Three short lines sitting between the gallery and the Journal. Each word
// starts dim and brightens as the section scrolls through the viewport (see
// update()), reading as the text "writing itself in" with the scroll rather
// than on a timer. Lorem ipsum on purpose — explicit placeholder copy until
// Ismael's own text is ready, rather than French filler that could pass for
// the real thing.
const LINES = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
]

const DIM_OPACITY = 0.16
const PROGRESS_DAMP_LAMBDA = 8

// Word reveal finishes by this fraction of the section's own transit of
// the viewport, leaving a stretch of plain white to read it in before any
// hint of the Journal's black shows up.
const REVEAL_END_FRACTION = 0.55

// The black crossfade itself only runs over this last stretch of the
// transit — short and late on purpose: starting it any earlier reads as a
// long gray middle-ground hanging around well before the Journal itself
// ever shows up (tried that, it was worse), but an instant cut right at the
// section's DOM boundary reads as an abrupt flash rather than a transition.
// This is the middle ground — plain white for most of the scroll, then one
// smooth, short fade to black that lands exactly black by the time the
// Journal's own dark background takes over.
const COLOR_START_FRACTION = 0.88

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

    // Driven off the raw target, not the damped value above — a fast
    // scroll must still land on exactly black by progress 1 (the section's
    // own bottom edge), or it hands off to the Journal's hard-coded black
    // mid-fade and visibly jumps.
    const colorT = smoothstep(COLOR_START_FRACTION, 1, targetProgress)
    this.root.style.setProperty('--bg', lerpColor(LIGHT_BG, DARK_BG, colorT))
    this.root.style.setProperty('--fg', lerpColor(LIGHT_FG, DARK_FG, colorT))
  }
}
