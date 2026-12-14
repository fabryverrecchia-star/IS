// Editorial text for the info pages (About/Studio/Contact/Press) and the
// lorem-ipsum section between the gallery and the Journal — all editable
// from the admin dashboard's "Pages" tab (see src/admin/main.js), applied
// at startup by main.js's applyPagesData() / StatementView.js.
//
// - A title's `\n` is a manual line break (one line of the big italic
//   headline per line here).
// - `*word or phrase*` renders in italic within a paragraph — everything
//   else renders as plain text (see main.js's renderInlineText, which
//   escapes HTML first so this is safe to edit from the admin).
// - `body` is an array of paragraphs; each one becomes its own <p>.
export const pagesData = {
  about: {
    title: 'Ismael Nebchi est photographe.\nIsmael Nebchi est image.',
    body: [
      'Basé à Paris, son travail se construit entre *mode*, *portrait* et *image de marque*, avec une attention particulière portée à la lumière, au cadrage et au détail qui fait tenir une image.',
      'Il collabore avec des maisons, des magazines et des marques pour des campagnes, des éditoriaux et des projets sur mesure, du concept à la livraison finale.',
      'Chaque commande est abordée comme un sujet à part entière — une direction artistique propre, pensée avec le client plutôt qu’appliquée telle quelle.',
    ],
  },
  studio: {
    title: 'Le studio est un terrain d’essai.\nPas seulement de production.',
    body: [
      'Le studio accompagne les marques et les maisons sur l’ensemble d’un projet image : *direction artistique*, production, prise de vue (studio ou extérieur), post-production.',
      'Chaque collaboration démarre par un brief partagé — univers, références, contraintes — pour construire une direction claire avant la prise de vue. Suivent le repérage ou l’installation studio, le shooting, puis la sélection et le traitement des images.',
      'Disponible pour des missions ponctuelles comme pour des collaborations suivies dans la durée.',
    ],
  },
  contact: {
    title: 'Parlons de votre prochain\nprojet.',
    body: [
      'Pour toute demande de *collaboration*, de *booking* ou simplement pour échanger sur un projet, le plus simple est d’écrire directement — les coordonnées sont à droite.',
    ],
  },
  press: {
    title: 'Presse & clients.',
  },
  statement: {
    lines: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.',
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.',
      'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
    ],
  },
}
