# enesoglu.com

Personal site of Enes Yıldız.

## Development

Run `npm ci`, then `npm run dev`. To run the full check, install Playwright's
Chromium with `npx playwright install chromium` and run `npm run check`.
Set `SITE_CADDY` to a Caddy executable to run the browser checks against the
deployment configuration. Set `SITE_LIGHTHOUSE_DIR` to also write mobile
Lighthouse reports.

## Deployment

A push to `main` that passes the checks goes live by itself. The `deploy` job
sends the tested build over one SSH connection to
[`deploy/enesoglu-deploy`](deploy/enesoglu-deploy) on the server. That script
unpacks it into `/srv/enesoglu/releases/<time>-<commit>/`, points
`/srv/enesoglu/current` at it, validates Caddy's configuration and reloads it so
the script hashes match the new HTML. If the new release does not work, the
script returns to the previous one and the job fails. The newest five releases
stay on the server. Command output is in `/var/log/enesoglu-deploy.log`.

The script refuses to run between 04:30 and 08:00 in Istanbul, when the server
backups run. Run the failed job again after that.

To return to an older release, run this on the server. The next push to `main`
deploys again; for a lasting rollback, revert the commit.

```bash
ls /srv/enesoglu/releases
sudo ln -sfn releases/<release> /srv/enesoglu/current
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
```

### Changed by hand

A merge does not change these on the server:

- The `enesoglu.com` block in `/etc/caddy/Caddyfile`, copied from
  `deploy/Caddyfile`. If the two differ, the deploy stops before it touches the
  live site. Install the new block, then run the failed job again.
- `/usr/local/sbin/enesoglu-deploy`. Run the server setup again to update it.

### Server setup

Create an SSH key used only for this. Copy `deploy/enesoglu-deploy`,
`deploy/server-setup.sh` and the public key, named `deploy.pub`, into one folder
on the server and run `sudo bash server-setup.sh` there. The key can then only
start that script, as the user `deploy-enesoglu`.

The GitHub environment `production` allows only `main` and holds `DEPLOY_HOST`,
`DEPLOY_USER`, `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS`. If one is missing, the
job shows a warning and skips the deploy. To stop automatic deploys, remove
`/etc/sudoers.d/enesoglu-deploy` on the server.

### Cloudflare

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

