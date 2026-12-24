import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const root = resolve('build/client')
const policy = (await readFile('build/security.caddy', 'utf8')).match(/"(.*)"/)[1]
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
}

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname
  const asset = resolve(root, `.${path}`)
  let file = asset
  let body
  let status = 200
  try {
    if (asset !== root && !asset.startsWith(`${root}${sep}`)) throw new Error('Outside public root')
    if (path === '/404.html') throw new Error('Not found')
    if (!extname(path)) file = resolve(asset, 'index.html')
    body = await readFile(file)
  } catch {
    file = resolve(root, '404.html')
    body = await readFile(file)
    status = 404
  }
  response.writeHead(status, {
    'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
    'Content-Security-Policy': policy,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': status === 200 && path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  response.end(body)
}).listen(4317, '127.0.0.1')
