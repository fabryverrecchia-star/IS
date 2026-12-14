// DEMO ONLY: the "Journal" horizontal strip below the main gallery (see
// JournalView.js) — a mix of two card types sharing the same track/scroll
// mechanics:
//   - 'project' (the default, so existing entries don't need the field):
//     a full-size cover with its title below, opening the classic detail
//     panel. client/year/category/description are placeholder info for
//     that panel; `gallery` is its own horizontally-scrollable showcase —
//     a couple more images at their own real proportions, not cropped
//     like the card itself.
//   - 'instagram': a smaller square thumbnail with the start of the post's
//     own caption set large below it, as a stand-in for "whatever's just
//     gone up on Instagram" rather than a full case study — see
//     JournalView._buildDom. `caption` is the full text, clipped visually
//     on the card (CSS line-clamp); `link` is the real post's own URL —
//     clicking the card opens that directly in a new tab, no local
//     preview, since it's just pointing at something already public.
// Six entries, mixing both types — add more of either kind the same way.
// Swap the placeholder copy/images for real ones whenever there's
// something to announce.
//
// Edit this file by hand, or via the admin dashboard (admin.html), which
// edits/exports this same shape.
export const journalItems = [
  {
    // Landscape studio shot (full figure, already near the card's own 4:3
    // ratio) rather than a portrait one — the card's cover-fit crop centers
    // vertically, which on a portrait source cuts off the face/head.
    type: 'project',
    src: 'media/images/castelbajac-mattel00.jpg',
    title: 'Barbie & Ken × Jean-Charles de Castelbajac',
    client: 'Mattel Creations',
    year: '2026',
    category: 'Collaboration',
    description:
      'Rencontre avec Jean-Charles de Castelbajac dans son atelier, à l’occasion de sa collaboration avec Mattel Creations — le manteau en peluche de 1987 réinterprété pour Barbie et Ken.',
    gallery: [
      { src: 'media/images/castelbajac-mattel00.jpg', aspect: 1344 / 1038 },
      { src: 'media/images/castelbajac-mattel01.jpg', aspect: 1500 / 2000 },
      { src: 'media/images/castelbajac-mattel04.jpg', aspect: 1500 / 2000 },
    ],
  },
  {
    type: 'instagram',
    src: 'media/images/project10A.jpg',
    caption:
      'Le dernier numéro de Le Mile avec Noomi Rapace vient de sortir — direction, lumière et retouche signées studio. Lien en bio pour le numéro complet.',
    // Placeholder — swap for the real post's own URL (open the post,
    // copy its address bar link).
    link: 'https://www.instagram.com/ismaelnebchi/',
  },
  {
    type: 'project',
    src: 'media/images/img62.jpg',
    title: 'Nouveau shooting — Studio',
    client: 'Self-initiated',
    year: '2026',
    category: 'Photographie',
    description:
      'Une série studio autour de la matière et de la lumière dure, pensée comme un carnet de recherche entre deux commandes éditoriales.',
    gallery: [
      { src: 'media/images/img62.jpg', aspect: 1708 / 2560 },
      { src: 'media/images/img49.jpg', aspect: 1024 / 1280 },
      { src: 'media/images/video00-poster.jpg', aspect: 1280 / 674 },
    ],
  },
  {
    type: 'instagram',
    src: 'media/images/img64.jpg',
    caption:
      'Aperçu de la prochaine collaboration avec Vanity Teen, entre portrait et mode — numéro complet très bientôt.',
    link: 'https://www.instagram.com/ismaelnebchi/',
  },
  {
    type: 'project',
    src: 'media/images/img63.jpg',
    title: 'Backstage',
    client: 'Harper’s Bazaar Arabia',
    year: '2026',
    category: 'Behind the scenes',
    description:
      'Coulisses du tournage Bazaar Arabia — mise en lumière, essais silhouette et polaroids avant la prise finale.',
    gallery: [
      { src: 'media/images/img63.jpg', aspect: 1708 / 2560 },
      { src: 'media/images/project00.jpg', aspect: 1440 / 1800 },
      { src: 'media/images/img27.jpg', aspect: 1920 / 2560 },
    ],
  },
  {
    type: 'project',
    src: 'media/images/project08.jpg',
    title: 'Direction artistique',
    client: 'Weston',
    year: '2026',
    category: 'Direction artistique',
    description:
      'Direction artistique complète d’une campagne Weston — casting, décor et post-production, en collaboration avec le studio.',
    gallery: [
      { src: 'media/images/project08.jpg', aspect: 1080 / 1440 },
      { src: 'media/images/img3.jpg', aspect: 1080 / 1349 },
      { src: 'media/images/project01.jpg', aspect: 1440 / 1920 },
    ],
  },
]
