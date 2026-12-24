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
