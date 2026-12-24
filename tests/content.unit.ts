import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { apps, appUrl, metadata, pages } from '../app/content.ts'

test('app addresses and the temporary relay destination', () => {
  assert.deepEqual(apps.map(({ name }) => appUrl(name)), [
    'https://rolla.enesoglu.com',
    'https://receipt.enesoglu.com',
    'https://qr.enesoglu.com',
    'https://cv.enesoglu.com',
    'https://projects.enesoglu.com/android-usb-reverse-tethering/',
  ])
})

test('each page has a distinct canonical URL and social image', () => {
  const routes = ['home', ...pages] as const
  const metas = routes.map((route) => metadata(route, 'Description'))
  assert.equal(new Set(metas.map((meta) => meta.find((item) => item.rel === 'canonical')?.href)).size, routes.length)
  assert.equal(new Set(metas.map((meta) => meta.find((item) => item.property === 'og:image')?.content)).size, routes.length)
})

test('the missing page is hidden from search and claims no address', () => {
  const meta = metadata('nothing', 'Description')
  assert.ok(meta.some((item) => item.name === 'robots' && item.content === 'noindex'))
  assert.ok(!meta.some((item) => item.rel === 'canonical' || item.property === 'og:url'))
})

test('the sitemap lists exactly the pages', async () => {
  const sitemap = await readFile(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
  assert.deepEqual(
    Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]),
    ['/', ...pages.map((page) => `/${page}`)].map((path) => `https://enesoglu.com${path}`),
  )
})
