// Match only the source files used to generate these variants. A new CMS
// image must remain visible immediately, even before variants are available.
const covers = new Map([
  ['/images/books/project-nemesis.webp', 'en'],
  ['https://www.cesarescalise.it/wordpress/wp-content/uploads/2026/10/Progetto_Nemesis_Kindle_Cover-663x1024.jpg', 'it'],
]);

const previews = new Map([
  ['/images/cinquino-sprint-copertina-opt.webp', 'cinquino'],
  ['/images/Scena-thriller-con-Progetto-Nemesis-opt.webp', 'nave'],
  ['/images/intervistaMagazineTraLeRighe-opt.webp', 'intervista'],
]);

function candidates(id: string | undefined, widths: number[], sizes: string) {
  if (!id) return {};
  return {
    srcset: widths.map(w => `/images/responsive/${id}-${w}.webp ${w}w`).join(', '),
    sizes,
  };
}

export function coverAttrs(url: string) {
  return candidates(covers.get(url), [320, 560],
    '(max-width: 639px) 260px, (max-width: 1023px) 29vw, min(32vw, 426px)');
}

export function postAttrs(url: string) {
  return candidates(previews.get(url), [400, 760], '(max-width: 767px) 94vw, (max-width: 1023px) 48vw, 390px');
}
