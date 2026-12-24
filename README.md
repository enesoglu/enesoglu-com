# enesoglu.com

Personal site of Enes Yıldız.

## Development

Run `npm ci`, then `npm run dev`. To run the full check, install Playwright's
Chromium with `npx playwright install chromium` and run `npm run check`.
Set `SITE_CADDY` to a Caddy executable to run the browser checks against the
deployment configuration. Set `SITE_LIGHTHOUSE_DIR` to also write mobile
Lighthouse reports.

## Deployment

Run `npm ci` and `npm run build`. Copy `build/client/` and
`build/security.caddy` into a new release folder, for example
`/srv/enesoglu/releases/2026-12-24/`. Install the site block from
`deploy/Caddyfile` in Caddy's configuration and point `/srv/enesoglu/current`
at the release.

Validate Caddy's configuration and reload it after updating `current` so the
script hashes match the new HTML. On rollback, point `current` at the previous
release and reload again.

The domain is served through Cloudflare. Leave features that rewrite pages
(Rocket Loader, Web Analytics injection, email obfuscation) off: the content
security policy blocks what they add.

## Moving projects.enesoglu.com

`/projects` replaces the front page of `projects.enesoglu.com`, but other sites
still live below it (the relay website and the NASA SOTERIA data dictionary),
and this site links to the first one. After this site is live:

1. In the `enesoglu.github.io` repository, replace the front page with a redirect
   to `https://enesoglu.com/projects` (GitHub Pages cannot send a 301, so use
   `<meta http-equiv="refresh" content="0; url=https://enesoglu.com/projects">`).
2. Keep that repository's custom domain and the `projects` DNS record. Removing
   either one moves every project page to another address.

To retire the subdomain completely, first give each project page a new home,
update the relay link in `app/content.ts`, and add redirects for the old paths.

