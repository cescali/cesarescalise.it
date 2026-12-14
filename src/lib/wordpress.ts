// WordPress REST API client
// Backend: WordPress su Aruba — www.cesarescalise.it/wordpress
// Usa undici con lookup custom per bypassare il DNS (evita loop Vercel→Vercel)

import { Agent, buildConnector, fetch as uFetch } from 'undici';

const WP_BASE = import.meta.env.PUBLIC_WP_URL ?? 'https://www.cesarescalise.it/wordpress';
// IP fisso di Aruba: bypass DNS per evitare che Vercel risolva www → se stesso
const WP_ARUBA_IP = import.meta.env.WP_ARUBA_IP ?? '89.46.109.24';

const WP_API = `${WP_BASE}/wp-json/wp/v2`;
const CUSTOM_API = `${WP_BASE}/wp-json/cesarescalise/v1`;

// buildConnector + Agent: sostituisce l'IP di destinazione prima della connessione TLS
// compatibile con undici v5 / Node.js 20
const connector = buildConnector({});
const arubaAgent = new Agent({
  connect: (opts: Record<string, unknown>, cb: (...args: unknown[]) => void) => {
    opts.hostname = WP_ARUBA_IP;
    connector(opts as Parameters<typeof connector>[0], cb as Parameters<typeof connector>[1]);
  },
});

function wpFetch(url: string): Promise<Response> {
  return uFetch(url, { dispatcher: arubaAgent }) as unknown as Promise<Response>;
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface WPPost {
  modified: string;
  id: number;
  slug: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  date: string;
  featured_media: number;
  _embedded?: {
    'wp:featuredmedia'?: Array<{ source_url: string; alt_text: string }>;
  };
}

export interface WPPage {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
}

export interface Gallery {
  id: number;
  name: string;
  slug: string;
  description: string;
  cover_url: string;
  pic_count: number;
}

export interface GalleryPic {
  id: number;
  filename: string;
  url: string;
  thumb_url: string;
  alttext: string;
  description: string;
}

// ─── Posts ───────────────────────────────────────────────────────────────────

export async function getPosts(perPage = 10, page = 1): Promise<WPPost[]> {
  const res = await wpFetch(
    `${WP_API}/posts?per_page=${perPage}&page=${page}&_embed=wp:featuredmedia&status=publish`
  );
  if (!res.ok) throw new Error(`WP posts fetch failed: ${res.status}`);
  return res.json();
}

export async function getPost(slug: string): Promise<WPPost | null> {
  const res = await wpFetch(`${WP_API}/posts?slug=${slug}&_embed=wp:featuredmedia&status=publish`);
  if (!res.ok) return null;
  const posts: WPPost[] = await res.json();
  return posts[0] ?? null;
}

export async function getTotalPostPages(perPage = 10): Promise<number> {
  const res = await wpFetch(`${WP_API}/posts?per_page=${perPage}&status=publish`);
  if (!res.ok) return 1;
  return parseInt(res.headers.get('X-WP-TotalPages') ?? '1', 10);
}

// ─── Pages ───────────────────────────────────────────────────────────────────

export async function getPage(slug: string): Promise<WPPage | null> {
  const res = await wpFetch(`${WP_API}/pages?slug=${slug}`);
  if (!res.ok) return null;
  const pages: WPPage[] = await res.json();
  return pages[0] ?? null;
}

// ─── Galleries (custom flagallery endpoint) ──────────────────────────────────

export async function getGalleries(): Promise<Gallery[]> {
  const res = await wpFetch(`${CUSTOM_API}/galleries`);
  if (!res.ok) throw new Error(`Galleries fetch failed: ${res.status}`);
  return res.json();
}

export async function getGallery(id: number): Promise<Gallery | null> {
  const res = await wpFetch(`${CUSTOM_API}/galleries/${id}`);
  if (!res.ok) return null;
  return res.json();
}

export async function getGalleryPics(galleryId: number): Promise<GalleryPic[]> {
  const res = await wpFetch(`${CUSTOM_API}/galleries/${galleryId}/pics`);
  if (!res.ok) return [];
  return res.json();
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

const optimizedFeaturedImages: Record<string, string> = {
  "https://www.cesarescalise.it/wordpress/wp-content/uploads/2026/11/Scena-thriller-con-Progetto-Nemesis.png": "/images/Scena-thriller-con-Progetto-Nemesis-opt.webp",
  "https://www.cesarescalise.it/wordpress/wp-content/uploads/2026/11/intervistaMagazineTraLeRighe.png": "/images/intervistaMagazineTraLeRighe-opt.webp",
  "https://www.cesarescalise.it/wordpress/wp-content/uploads/2026/12/cinquino-sprint-copertina.webp": "/images/cinquino-sprint-copertina-opt.webp"
};

export function getFeaturedImage(post: WPPost): string | null {
  const source = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
  return source ? (optimizedFeaturedImages[source] ?? source) : null;
}
