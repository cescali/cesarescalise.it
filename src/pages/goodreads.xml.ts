import { getPosts, stripHtml } from '../lib/wordpress';

export const prerender = false;
const site = 'https://www.cesarescalise.it';
const topics = /\b(nemesis|cole vance|thriller|spionaggio|espionage|romanzo|romanzi|scrittura|scrivere|libri|libro|narrativa|lettura|lettori|novel|fiction|writing|intervista|interview)\b/i;
const exclude = /\b(android|videogioco|videogiochi|giochi|gioco|cinquino sprint|candywolf)\b/i;

function xml(value: string) {
  return stripHtml(value)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&hellip;/gi, '…')
    .replace(/&rarr;/gi, '→')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
    .replace(/&(?!(?:amp|lt|gt|quot|apos|#[1-9]\d{1,3});)/g, '&amp;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function GET() {
  try {
    // Limita la lettura a una richiesta WordPress per ogni aggiornamento.
    const posts = await getPosts(50);
    const items = posts.filter(p => {
      const key = p.slug.replace(/-/g, ' ') + ' ' + stripHtml(p.title.rendered);
      return topics.test(key) && !exclude.test(key);
    }).slice(0, 20).map(p => {
      const url = site + '/blog/' + encodeURIComponent(p.slug).replace(/%25([0-9a-f]{2})/gi, '%$1') + '/';
      const utc = 'date_gmt' in p && typeof p.date_gmt === 'string' ? p.date_gmt : '';
      const date = utc ? new Date(utc + 'Z') : null;
      return '<item><title>' + xml(p.title.rendered) + '</title><link>' + url +
        '</link><guid isPermaLink="false">cesarescalise.it:post:' + p.id + '</guid>' +
        (date && Number.isFinite(date.getTime()) ? '<pubDate>' + date.toUTCString() + '</pubDate>' : '') +
        '<description>' + xml(p.excerpt.rendered) + '</description></item>';
    });
    return new Response('<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<rss version="2.0"><channel><title>Cesare Scalise | Libri e scrittura</title>' +
      '<link>' + site + '/blog/</link><description>Thriller, spionaggio e scrittura</description>' +
      items.join('\n') + '</channel></rss>', { headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=900'
      } });
  } catch {
    return new Response('Feed temporaneamente non disponibile', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
