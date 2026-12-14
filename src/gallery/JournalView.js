import { clamp, damp } from './math.js'

const PARALLAX_RANGE = 24 // px, the image's total pan headroom on hover — kept light
const REVEAL_DISTANCE = 960 // px — how far a card travels in from the right edge before it's fully revealed
const LABEL_FADE_DISTANCE = 220 // px — how close the first card gets to the label before it's fully faded out
const PROGRESS_DAMP_LAMBDA = 8 // smoothing on the horizontal progress itself — see update()
const ENTRANCE_LAMBDA = 3.2 // how fast the section's own one-time entrance wipe settles in — slow
// enough that the first card or two (already near their rest position the moment the section
// scrolls into view) still read as a deliberate reveal rather than a near-instant pop

// "Journal" strip: a plain DOM section (no WebGL) sitting in normal document
// flow right after the main gallery, before the footer — a mix of 'project'
// cards (a fixed 4:3 box, 80% of the viewport height, title below) and
// smaller 'instagram' cards (a square thumbnail plus the start of the
// post's own caption) — see journalItems in journalData.js for both shapes
// and _buildDom below for how each renders.
//
// The horizontal scroll is driven by ordinary vertical page scroll, not a
// wheel-event hijack: `.journal-sticky` pins to the top of the viewport via
// CSS `position: sticky` for exactly as much extra scroll distance as the
// track's horizontal overflow, and each frame the track's translateX is set
// from how far the page has scrolled through that pinned range. Once the
// range is exhausted the section un-pins and normal vertical scroll carries
// on to the footer — no preventDefault, no wheel listener, works the same
// on trackpad/mouse/touch as any other scroll.
//
// Each card also has a light hover parallax (the image pans a few px against
// the cursor within its own frame), reveals via a clip-path wipe (toward the
// right, ease-out) as it travels in from the right edge of the viewport
// while scrolling, and opens a click-through detail panel — a horizontally-
// scrollable showcase of that entry's own photos on the left, classic
// project info fixed on the right (see openDetail below).
export class JournalView {
  constructor({ items, root }) {
    this.items = items
    this.root = root
    this.label = document.getElementById('journal-label')
    this.track = root.querySelector('.journal-track')
    this.cardEls = []
    this.cardOffsets = []
    this.maxTranslate = 0
    this._labelRevealed = false
    this._entering = false
    this.entranceT = 0
    this.progressSmoothed = 0

    this.detail = document.getElementById('journal-detail')
    this.detailMedia = document.getElementById('journal-detail-media')
    this.detailTitle = document.getElementById('journal-detail-title')
    this.detailClient = document.getElementById('journal-detail-client')
    this.detailYear = document.getElementById('journal-detail-year')
    this.detailCategory = document.getElementById('journal-detail-category')
    this.detailDesc = document.getElementById('journal-detail-desc')
    this.detailClose = document.getElementById('journal-detail-close')

    this._buildDom()

    this._onResize = () => {
      clearTimeout(this._resizeTimeout)
      this._resizeTimeout = setTimeout(() => this._recomputeSize(), 150)
    }
    window.addEventListener('resize', this._onResize)
    this._recomputeSize()

    this._onDetailClose = () => this.closeDetail()
    this._onKeydown = (e) => {
      if (e.key === 'Escape') this.closeDetail()
    }
    this.detailClose.addEventListener('click', this._onDetailClose)
    document.addEventListener('keydown', this._onKeydown)

    // Lets an ordinary vertical wheel/trackpad gesture drive the showcase's
    // horizontal scroll too — without this, seeing "the rest" needs a
    // horizontal-specific gesture (shift+wheel, a trackpad swipe), which
    // isn't obvious for a pane that only scrolls sideways.
    this._onDetailWheel = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      e.preventDefault()
      this.detailMedia.scrollLeft += e.deltaY
    }
    this.detailMedia.addEventListener('wheel', this._onDetailWheel, { passive: false })
  }

  _buildDom() {
    let instagramCount = 0
    this.items.forEach((item) => {
      const isInstagram = item.type === 'instagram'
      const card = document.createElement('article')
      card.className = isInstagram ? 'journal-card journal-card--instagram' : 'journal-card'
      // Every other Instagram card flips to caption-on-top, image-below
      // (see .journal-card--reverse) — so two of them never read as the
      // same card repeated, whether or not they land next to each other.
      if (isInstagram) {
        if (instagramCount % 2 === 1) card.classList.add('journal-card--reverse')
        instagramCount++
      }

      const media = document.createElement('div')
      media.className = 'journal-card-media'
      const img = document.createElement('img')
      img.src = item.src
      img.alt = item.title || 'Instagram'
      img.loading = 'lazy'
      media.appendChild(img)

      if (isInstagram) {
        // Small corner badge (Instagram glyph + an external-link arrow) so
        // the card reads as "links out to Instagram" at a glance, without
        // needing to click it to find out.
        media.insertAdjacentHTML(
          'beforeend',
          `<span class="journal-card-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="5"/>
              <circle cx="12" cy="12" r="4"/>
              <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>
            </svg>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 17L17 7M17 7H9M17 7V15"/>
            </svg>
          </span>`
        )
      }

      card.appendChild(media)

      if (isInstagram) {
        // Only the start shows on the card (clipped visually via CSS
        // line-clamp) — the full caption is still set as real text, not
        // truncated, for accessibility/selection even though nothing
        // else here ever shows the rest of it.
        const caption = document.createElement('p')
        caption.className = 'journal-card-caption'
        caption.textContent = item.caption
        card.appendChild(caption)
      } else {
        const title = document.createElement('h3')
        title.className = 'journal-card-title'
        title.textContent = item.title
        card.appendChild(title)
      }

      // An Instagram card points straight at the real post — no local
      // preview, it's just a link to something already public — while a
      // project card still opens the in-site detail panel as before.
      card.addEventListener('click', () => {
        if (isInstagram) window.open(item.link, '_blank', 'noopener')
        else this.openDetail(item)
      })
      this._bindParallax(media, img)

      this.track.appendChild(card)
      this.cardEls.push(card)
    })
  }

  // Pans the image a few px opposite the cursor within its own frame — the
  // resting `scale(1.08)` in CSS leaves enough headroom that panning never
  // reveals an empty edge. Cheap enough per card (a rect read + a transform)
  // to bind directly rather than routing through the main render loop.
  _bindParallax(media, img) {
    const onMove = (e) => {
      const rect = media.getBoundingClientRect()
      const px = (e.clientX - rect.left) / rect.width - 0.5
      const py = (e.clientY - rect.top) / rect.height - 0.5
      img.style.transform = `translate3d(${-px * PARALLAX_RANGE}px, ${-py * PARALLAX_RANGE}px, 0) scale(1.08)`
    }
    const onLeave = () => {
      img.style.transform = 'translate3d(0, 0, 0) scale(1.08)'
    }
    media.addEventListener('pointermove', onMove)
    media.addEventListener('pointerleave', onLeave)
  }

  // Only ever called for a 'project' item now — an 'instagram' card links
  // straight to the real post instead (see _buildDom).
  openDetail(item) {
    this.detailMedia.innerHTML = ''
    const gallery = item.gallery && item.gallery.length ? item.gallery : [{ src: item.src }]
    gallery.forEach((photo) => {
      const img = document.createElement('img')
      img.src = photo.src
      img.alt = item.title
      this.detailMedia.appendChild(img)
    })
    this.detailMedia.scrollLeft = 0

    this.detailTitle.textContent = item.title
    this.detailClient.textContent = item.client || '—'
    this.detailYear.textContent = item.year || '—'
    this.detailCategory.textContent = item.category || '—'
    this.detailDesc.textContent = item.description || ''
    this.detail.classList.add('is-open')
    this.detail.setAttribute('aria-hidden', 'false')
    document.body.classList.add('journal-detail-open')
  }

  closeDetail() {
    if (!this.detail.classList.contains('is-open')) return
    this.detail.classList.remove('is-open')
    this.detail.setAttribute('aria-hidden', 'true')
    document.body.classList.remove('journal-detail-open')
  }

  _recomputeSize() {
    // Card size (4:3, 80% of viewport height) is set as CSS custom
    // properties so the stylesheet drives the actual box — this just
    // measures the resulting track width once that's applied, to know how
    // much extra scroll distance the sticky pin needs.
    const cardHeight = window.innerHeight * 0.8
    const cardWidth = cardHeight * (4 / 3)
    this.root.style.setProperty('--journal-card-width', `${cardWidth}px`)
    this.root.style.setProperty('--journal-card-height', `${cardHeight}px`)

    requestAnimationFrame(() => {
      this.labelWidth = this.label.offsetWidth

      // The track's own transform (set every frame in update()) makes it
      // establish its own containing block, so it becomes each card's
      // offsetParent instead of the sticky ancestor further up — el.offsetLeft
      // below is relative to the track's box, not the viewport. Rather than
      // recomputing the track's viewport-relative base X by hand (it has to
      // account for the label's width *and* the flex gap next to it — easy
      // to get subtly wrong), read it straight from the DOM: reset the
      // transform, measure, put it back — synchronous, so nothing paints
      // in between.
      const prevTransform = this.track.style.transform
      this.track.style.transform = 'none'
      const trackBaseX = this.track.getBoundingClientRect().left
      this.track.style.transform = prevTransform

      // The track no longer spans the full viewport width — the label (and
      // the gap next to it) pinned to its left eats into it — so the
      // scrollable distance only needs to cover what's left over for the
      // track itself.
      const trackVisibleWidth = window.innerWidth - trackBaseX
      this.maxTranslate = Math.max(this.track.scrollWidth - trackVisibleWidth, 0)
      this.root.style.height = `${Math.round(window.innerHeight + this.maxTranslate)}px`
      // Cached once layout has settled at the new size — read as plain
      // numbers in update() below instead of a getBoundingClientRect() per
      // card per frame, since offsetLeft/offsetWidth don't change once the
      // track itself isn't being resized (only its transform moves).
      this.cardOffsets = this.cardEls.map((el) => ({ left: el.offsetLeft + trackBaseX, width: el.offsetWidth }))
    })
  }

  // Called every frame from GalleryApp's own render loop while the gallery
  // (not full-text/3D — see .overview-active hiding the section in CSS) is
  // showing, the same way the fulltext tilt is piggybacked onto that loop —
  // cheap enough (one rect read + a transform) not to need its own rAF.
  update(dt) {
    if (!this.maxTranslate) return
    const rect = this.root.getBoundingClientRect()

    // One-time reveal for the pinned label, the moment the section first
    // comes into view — independent of the scrollable/pin guard below,
    // which only concerns the track's horizontal progress.
    if (!this._labelRevealed && rect.top < window.innerHeight * 0.92) {
      this.label.classList.add('is-revealed')
      this._labelRevealed = true
      this._entering = true
    }

    // The per-card wipe below only plays for a card while it's travelling
    // in from the right edge (see REVEAL_DISTANCE) — a card whose rest
    // position is already inside the viewport the moment the section first
    // scrolls into view (typically the first one or two) would otherwise
    // read t=1 on the very first frame it's measured and just appear fully
    // formed, having never animated at all. entranceT gates every card's
    // reveal behind the section's own one-time arrival, so those first
    // cards get a real wipe-in too instead of skipping straight to done.
    if (this._entering && this.entranceT < 1) {
      this.entranceT = damp(this.entranceT, 1, ENTRANCE_LAMBDA, dt)
      if (this.entranceT > 0.999) this.entranceT = 1
    }

    const scrollable = rect.height - window.innerHeight
    if (scrollable <= 0) return
    const targetProgress = clamp(-rect.top / scrollable, 0, 1)
    // Damped rather than read straight off the raw scroll position — a
    // single fast trackpad flick (native momentum) can otherwise blast
    // through the whole pinned range within a couple of frames, so the
    // entire reveal would complete almost instantly and read as no
    // animation at all. Same technique GalleryApp itself uses for the
    // tilt-on-scroll effect (see scrollSmoothed there); direction-agnostic,
    // so scrolling back the other way still smoothly reverses everything
    // driven from it below.
    this.progressSmoothed = damp(this.progressSmoothed, targetProgress, PROGRESS_DAMP_LAMBDA, dt)
    const translateX = -this.progressSmoothed * this.maxTranslate
    this.track.style.transform = `translate3d(${translateX}px, 0, 0)`

    // Fades the label out as the first card's own left edge approaches its
    // column, back in if the scroll reverses — recomputed from the live
    // translateX every frame (not a one-shot flag), so it's always exactly
    // in sync with however far the horizontal scroll has actually gone.
    if (this.cardOffsets[0]) {
      const firstCardLeft = this.cardOffsets[0].left + translateX
      this.label.style.opacity = clamp((firstCardLeft - this.labelWidth) / LABEL_FADE_DISTANCE, 0, 1)
    }

    // Reveal a card via a clip-path wipe (toward the right, eased out) as it
    // travels in from the right edge of the viewport — instead of popping
    // fully visible the instant it crosses the edge. Position is derived
    // from the cached layout offset + this frame's translateX rather than a
    // live rect read, so no extra reflow per card. Opacity and a slight
    // upward settle ride the same eased value so the wipe reads as one soft
    // gesture (fade + rise + reveal together) instead of just a hard clipped
    // edge sweeping across — the clip-path alone looked blunt/mechanical.
    const viewportWidth = window.innerWidth
    this.cardEls.forEach((card, i) => {
      const offset = this.cardOffsets[i]
      if (!offset) return
      const left = offset.left + translateX
      const t = clamp((viewportWidth - left) / REVEAL_DISTANCE, 0, 1)
      const eased = Math.min(1 - Math.pow(1 - t, 3), this.entranceT)
      card.style.clipPath = `inset(0 ${(1 - eased) * 100}% 0 0)`
      card.style.opacity = String(eased)
      card.style.transform = `translateY(${(1 - eased) * 18}px)`
    })
  }

  dispose() {
    clearTimeout(this._resizeTimeout)
    window.removeEventListener('resize', this._onResize)
    this.detailClose.removeEventListener('click', this._onDetailClose)
    document.removeEventListener('keydown', this._onKeydown)
    this.detailMedia.removeEventListener('wheel', this._onDetailWheel)
  }
}
