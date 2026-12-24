import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, expect, test } from '@playwright/test'
import { launch } from 'chrome-launcher'
import lighthouse from 'lighthouse'
import { pages } from '../app/content'

test('mobile Lighthouse scores', async ({ baseURL }) => {
  const directory = process.env.SITE_LIGHTHOUSE_DIR
  test.skip(!directory, 'Set SITE_LIGHTHOUSE_DIR to save the mobile Lighthouse reports.')
  if (!directory) return
  test.setTimeout(180_000)
  await mkdir(directory, { recursive: true })

  const chrome = await launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ['--headless', '--no-sandbox', '--disable-dev-shm-usage'],
  })
  try {
    const categories = ['performance', 'accessibility', 'best-practices', 'seo']
    for (const [name, path] of [['home', '/'], ...pages.map((page) => [page, `/${page}`])]) {
      const result = await lighthouse(`${baseURL}${path}`, {
        port: chrome.port,
        output: 'json',
        logLevel: 'error',
        onlyCategories: categories,
      })
      if (!result) throw new Error(`Lighthouse did not return a result for ${path}`)
      await writeFile(join(directory, `${name}.json`), JSON.stringify(result.lhr))
      for (const category of categories) {
        expect.soft(result.lhr.categories[category]?.score, `${path} ${category}`).toBeGreaterThanOrEqual(0.95)
      }
    }
  } finally {
    await chrome.kill()
  }
})
