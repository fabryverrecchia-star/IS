// Press page columns (see index.html's #info-press / GalleryApp._buildPressColumns)
// — reuses real existing project cover images already in galleryData.js:
// `image` drives the hover preview, so it has to be an actual file on disk,
// not a placeholder. Two columns for now (press/publications vs. clients) —
// add a third the same way once there's more to list.
export const pressColumns = [
  {
    label: 'Presse',
    items: [
      { name: 'Harper’s Bazaar Arabia', image: 'media/images/img3.jpg' },
      { name: 'A Part Magazine', image: 'media/images/project00.jpg' },
      { name: 'Vanity Teen', image: 'media/images/project01.jpg' },
      { name: 'Le Mile', image: 'media/images/project10.jpg' },
    ],
  },
  {
    label: 'Clients',
    items: [
      { name: 'Mattel Creations', image: 'media/images/castelbajac-mattel03.jpg' },
      { name: 'Khamsa', image: 'media/images/img49.jpg' },
      { name: 'Weston', image: 'media/images/project07.jpg' },
    ],
  },
]
