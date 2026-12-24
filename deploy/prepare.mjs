import { createHash } from 'node:crypto'
import { readdir, readFile, rename, rmdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = 'build/client'
const notFoundDirectory = join(root, '404.html')
await rename(join(notFoundDirectory, 'index.html'), join(root, '404-page.html'))
await rmdir(notFoundDirectory)
await rename(join(root, '404-page.html'), join(root, '404.html'))
await rm(join(root, '__spa-fallback.html'), { force: true })

// The router emits boot scripts per document. Allow those exact bytes in the release CSP.
const hashes = new Set()
for (const entry of await readdir(root, { recursive: true })) {
  if (!entry.endsWith('.html')) continue
  const html = await readFile(join(root, entry), 'utf8')
  for (const [, source] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (source) hashes.add(`'sha256-${createHash('sha256').update(source).digest('base64')}'`)
  }
}
const policy = [
  "default-src 'none'",
  `script-src 'self' ${[...hashes].join(' ')}`,
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ')

await writeFile('build/security.caddy', `header Content-Security-Policy "${policy}"\n`)
