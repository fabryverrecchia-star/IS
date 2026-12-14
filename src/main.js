import './style.css'
import { GalleryApp } from './gallery/GalleryApp.js'
import { computeGalleryLayout } from './gallery/layout.js'
import { galleryItems } from './data/galleryData.js'
import { siteSettings } from './data/siteSettings.js'
import { pagesData } from './data/pagesData.js'

const app = document.getElementById('app')
const loader = document.getElementById('loader')
const loaderStage = document.getElementById('loader-stage')
const loaderCounter = document.getElementById('loader-counter')
const loaderWordmarkFill = document.querySelector('.loader-wordmark-fill')
const scrollHint = document.getElementById('scroll-hint')

// Fills in the handful of site-wide text/links editable from the admin
// dashboard (see siteSettings.js) — a blank Instagram URL leaves the
// footer's placeholder link alone rather than pointing it nowhere useful.
function applySiteSettings(settings) {
  document.getElementById('site-subtitle').innerHTML = settings.subtitle.replace(/ /g, '&nbsp;')
  const contactLink = document.getElementById('footer-contact-link')
  contactLink.href = `mailto:${settings.contactEmail}`
  if (settings.instagramUrl) document.getElementById('footer-instagram-link').href = settings.instagramUrl
  document.getElementById('footer-copyright').textContent = settings.footerCopyright
  document.getElementById('footer-edition').textContent = settings.footerEdition

  // Shared fixed panel shown on every info page (see index.html's
  // #info-contacts / .info-contacts CSS) — Instagram/Are.na entries only
  // show up once a real URL exists, same as the old per-page links did.
  document.getElementById('info-contacts-email').href = `mailto:${settings.contactEmail}`
  document.getElementById('info-contacts-email').textContent = settings.contactEmail
  if (settings.instagramUrl) {
    document.getElementById('info-contacts-instagram').href = settings.instagramUrl
    document.getElementById('info-contacts-instagram-entry').hidden = false
  }
  if (settings.arenaUrl) {
    document.getElementById('info-contacts-arena').href = settings.arenaUrl
    document.getElementById('info-contacts-arena-entry').hidden = false
  }
}
applySiteSettings(siteSettings)

// `*word*` -> <em>word</em>, everything else escaped first so admin-entered
// text (see the "Pages" tab in admin.html) can never inject markup.
function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function renderInlineText(str) {
  return escapeHtml(str).replace(/\*(.+?)\*/g, '<em>$1</em>')
}

// A title's `\n` is a manual line break between lines of the big italic
// headline (see pagesData.js's header comment).
function renderTitleHtml(title) {
  return title
    .split('\n')
    .map((line) => renderInlineText(line))
    .join('<br />')
}

// Applies the admin-editable About/Studio/Contact/Press copy (see the
// "Pages" tab in admin.html) over whatever index.html shipped with — the
// HTML's own text is just a fallback for the very first build, before any
// edit has ever been exported.
function applyPagesData(pages) {
  ;['about', 'studio', 'contact'].forEach((key) => {
    const page = pages[key]
    if (!page) return
    const root = document.getElementById(`info-${key}`)
    if (!root) return
    const titleEl = root.querySelector('.info-page-title')
    const bodyEl = root.querySelector('.info-page-body')
    if (titleEl) titleEl.innerHTML = renderTitleHtml(page.title)
    if (bodyEl) {
      bodyEl.querySelectorAll('p').forEach((p) => p.remove())
      page.body.forEach((paragraph) => {
        const p = document.createElement('p')
        p.innerHTML = renderInlineText(paragraph)
        bodyEl.appendChild(p)
      })
    }
  })
  const pressTitleEl = document.querySelector('#info-press .info-page-title')
  if (pressTitleEl && pages.press) pressTitleEl.innerHTML = renderTitleHtml(pages.press.title)
}
applyPagesData(pagesData)

// Small preview tiles piled tightly around screen center (not scattered to
// the edges) — each gets a small random offset/angle from the middle plus a
// slight rotation, clamped so it stays fully on-screen, reading as a loose
// stack of photos dropped in the middle of the page rather than a scatter.
function computeScatterLayout(count, viewportWidth, viewportHeight) {
  const cellWidth = Math.min(Math.max(viewportWidth * 0.13, 110), 210)
  const cellHeight = cellWidth * 1.2
  const cx = viewportWidth / 2
  const cy = viewportHeight / 2
  const margin = 16

  const positions = []
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 1.0
    const radius = Math.min(viewportWidth, viewportHeight) * (0.015 + Math.random() * 0.045)
    const x = Math.min(
      Math.max(cx + Math.cos(angle) * radius, cellWidth / 2 + margin),
      viewportWidth - cellWidth / 2 - margin
    )
    const y = Math.min(
      Math.max(cy + Math.sin(angle) * radius, cellHeight / 2 + margin),
      viewportHeight - cellHeight / 2 - margin
    )
    // A narrower spread than before (slight rotation only) — enough to
    // read as a loosely dropped pile, not so much it looks sloppy, and
    // deliberately never exactly 0° so it never reads as a perfectly
    // aligned, machine-stacked deck.
    positions.push({ x, y, width: cellWidth, height: cellHeight, rotation: (Math.random() - 0.5) * 10 })
  }
  return positions
}

// Which gallery items appear in the preloader (see galleryData.js's
// loaderPinned flag, editable from admin.html) — built dynamically rather
// than hardcoded in index.html so pinning/unpinning a project here can
// never drift out of sync with which items actually exist.
const pinnedEntries = galleryItems
  .map((item, index) => ({ item, index }))
  .filter(({ item }) => item.loaderPinned)

pinnedEntries.forEach(({ item }) => {
  const tile = document.createElement('div')
  tile.className = 'loader-tile'
  const img = document.createElement('img')
  // Videos can't be a loader tile's background, so fall back to their poster
  // frame — same still used elsewhere a plain image is needed for one.
  img.src = item.type === 'video' ? item.poster : item.src
  img.alt = ''
  tile.appendChild(img)
  loaderStage.appendChild(tile)
})

const loaderTiles = [...loaderStage.children]
const scatterPositions = computeScatterLayout(loaderTiles.length, window.innerWidth, window.innerHeight)
// The real gallery's own cell positions, in the real gallery order — this is
// what the scattered preview grows into once loading finishes, so the
// reveal reads as the preview becoming the gallery rather than a cut
// between them. Indexed by each pinned item's real position in
// galleryItems (not by its position among just the pinned subset), so
// pinned items don't need to be the first N entries or contiguous.
const realLayout = computeGalleryLayout(galleryItems, window.innerWidth, window.innerHeight)

function placeTile(tile, cell) {
  tile.style.left = `${cell.x - cell.width / 2}px`
  tile.style.top = `${cell.y - cell.height / 2}px`
  tile.style.width = `${cell.width}px`
  tile.style.height = `${cell.height}px`
}

loaderTiles.forEach((tile, i) => {
  const cell = scatterPositions[i]
  placeTile(tile, cell)
  tile.style.setProperty('--rot', `${cell.rotation}deg`)

  // Random z-index around the wordmark's (5): about half the tiles sit in
  // front of it, half behind — a layered, collaged look since the
  // scattered tiles overlap the centered wordmark.
  tile.style.zIndex = Math.random() < 0.5 ? 1 : 10

  // Each tile reveals its own content with a bottom-to-top wipe, one at
  // a time in a clear cascade — a decorative entrance independent of
  // real load progress (that's tracked separately by the counter/
  // wordmark fill). A random delay here used to land several tiles'
  // reveals on top of each other by chance, reading as a jumbled blob
  // instead of a sequence; a fixed per-index stagger, wider than each
  // tile's own reveal duration, guarantees they land one after another.
  tile.style.setProperty('--reveal-delay', `${i * 220}ms`)
})
// Trigger the reveal on the next frame so the initial clipped state
// actually paints first (otherwise there's nothing to transition from).
requestAnimationFrame(() => {
  loaderTiles.forEach((tile) => tile.classList.add('is-revealed'))
})

// The counter and wordmark fill are driven by whichever is SLOWER: real
// asset progress, or a forced 4s minimum. A fast load still takes the
// full 4s to visually finish (no jarring instant flash); a slow load
// keeps tracking real progress past 4s instead of stalling at it.
const FORCED_MIN_MS = 4000
const loadStart = performance.now()
let realRatio = 0
let realReady = false
let growTriggered = false

function applyProgress(ratio) {
  loaderCounter.textContent = Math.round(ratio * 100)
  loaderWordmarkFill.style.clipPath = `inset(0 ${(1 - ratio) * 100}% 0 0)`
}

function triggerGrow() {
  if (growTriggered) return
  growTriggered = true
  // Make sure every tile is fully revealed regardless of its random
  // entrance delay before it starts growing into the real mosaic.
  loaderTiles.forEach((tile) => tile.classList.add('is-revealed'))
  loaderStage.classList.add('is-growing')
  loaderTiles.forEach((tile, i) => {
    placeTile(tile, realLayout.positions[pinnedEntries[i].index])
    tile.style.setProperty('--rot', '0deg')
  })
  // Once the grow animation lands, dissolve the loader — the tiles are
  // already sitting exactly where the real grid does.
  setTimeout(() => loader.classList.add('is-hidden'), 1150)
}

function tick() {
  const elapsed = performance.now() - loadStart
  const timeRatio = Math.min(elapsed / FORCED_MIN_MS, 1)
  applyProgress(Math.min(realRatio, timeRatio))
  if (realReady && elapsed >= FORCED_MIN_MS) {
    applyProgress(1)
    triggerGrow()
    return
  }
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

const gallery = new GalleryApp(app, {
  onProgress(ratio) {
    realRatio = ratio
  },
  onReady() {
    realRatio = 1
    realReady = true
  },
})

let hintTimer = setTimeout(() => scrollHint.classList.add('is-hidden'), 4000)
window.addEventListener(
  'scroll',
  () => {
    scrollHint.classList.add('is-hidden')
    clearTimeout(hintTimer)
  },
  { passive: true, once: true }
)

if (import.meta.env.DEV) {
  window.__gallery = gallery
}
