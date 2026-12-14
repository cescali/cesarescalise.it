import { defineMiddleware } from 'astro:middleware';

// Only public HTML routes use the sitemap's trailing slash convention.
const page = /^\/(?:cv|en|cesare-scalise|libri(?:\/(?:project|progetto)-nemesis)?|(?:blog|gallerie)(?:\/[^/.]+)?)$/;

export const onRequest = defineMiddleware(({ request, url, redirect }, next) => {
  if ((request.method === 'GET' || request.method === 'HEAD') && page.test(url.pathname)) {
    return redirect(url.pathname + '/' + url.search, 308);
  }
  return next();
});
