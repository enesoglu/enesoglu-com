import assert from 'node:assert/strict'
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
  const routes = ['home', ...pages, 'nothing'] as const
  const metas = routes.map((route) => metadata(route, 'Description'))
  assert.equal(new Set(metas.map((meta) => meta.find((item) => item.rel === 'canonical')?.href)).size, routes.length)
  assert.equal(new Set(metas.map((meta) => meta.find((item) => item.property === 'og:image')?.content)).size, routes.length)
})
