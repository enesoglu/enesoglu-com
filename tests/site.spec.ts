import AxeBuilder from '@axe-core/playwright'
import { expect, test, devices } from '@playwright/test'
import { get } from 'node:http'
import { join } from 'node:path'
import { apps, appUrl, pages } from '../app/content'

const routes = ['/', ...pages.map((page) => `/${page}`), '/missing-page']

test('links, route metadata, real 404 and same-origin resources under CSP', async ({ page, baseURL }) => {
  const violations: string[] = []
  const offsite: string[] = []
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(`CSP: ${event.violatedDirective}: ${event.blockedURI}`)
    })
  })
  page.on('console', (message) => {
    if (message.text().startsWith('CSP:')) violations.push(message.text())
  })
  const clientErrors: string[] = []
  page.on('pageerror', (error) => clientErrors.push(error.message))
  page.on('request', (request) => {
    if (!request.url().startsWith(`${baseURL}/`)) offsite.push(request.url())
  })
  await page.goto('/')
  for (const { name } of apps) {
    await expect(page.getByRole('link', { name: `${name}.enesoglu.com`, exact: true })).toHaveAttribute('href', appUrl(name))
  }
  for (const path of routes) {
    const response = await page.goto(path)
    const missing = path === '/missing-page'
    expect(response?.headers()['content-security-policy']).toContain("default-src 'none'")
    expect(response?.headers()['cache-control']).toContain('no-cache')
    await expect(page).toHaveTitle(missing ? 'enesoglu.com/nothing' : `enesoglu.com${path === '/' ? '' : path}`)
    if (missing) await expect(page.locator('link[rel=canonical]')).toHaveCount(0)
    else await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://enesoglu.com${path}`)
    expect(response?.headers()['strict-transport-security']).toContain('max-age=')
    await expect(page.locator('meta[name=description]')).not.toHaveAttribute('content', '')
    const social = await page.locator('meta[property="og:image"]').getAttribute('content')
    expect(social).toMatch(/^https:\/\/enesoglu\.com\/social\/[\w-]+\.png$/)
    const image = await page.request.get(new URL(social!).pathname)
    expect(image.status()).toBe(200)
    expect(image.headers()['content-type']).toBe('image/png')
    expect(image.headers()['cache-control']).toContain('no-cache')
    expect(response?.status()).toBe(missing ? 404 : 200)
  }
  await page.getByRole('link', { name: 'Go to the home page' }).click()
  await expect(page).toHaveURL('/')
  const asset = await page.locator('link[rel="stylesheet"]').first().getAttribute('href')
  expect((await page.request.get(asset!)).headers()['cache-control']).toContain('immutable')
  expect((await page.request.get('/assets/missing.js')).headers()['cache-control']).toBe('no-cache')
  expect(violations).toEqual([])
  expect(clientErrors).toEqual([])
  expect(offsite).toEqual([])
})

test('theme is keyboard-operable, remembered and light initially', async ({ page }) => {
  await page.goto('/')
  const toggle = page.getByRole('button', { name: 'Dark theme' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Tab')
  await expect(toggle).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(await page.locator('html').getAttribute('data-theme')).toBe('dark')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const rolla = page.getByRole('link', { name: 'rolla.enesoglu.com', exact: true })
  await expect(rolla).toBeFocused()
  await expect(rolla.locator('.app-shape')).toHaveCSS('opacity', '1')
})

test('poster opens and closes by keyboard, restoring focus', async ({ page }) => {
  await page.goto('/designs')
  const trigger = page.getByRole('button', { name: 'architect', exact: true })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'architect' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Enter')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).not.toBeVisible()
})

test('poster dialog: arrow keys browse, the backdrop closes, never smaller than the preview', async ({ page }) => {
  for (const [width, height] of [[360, 740], [844, 390], [1440, 900], [2560, 1000]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/designs')
    await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
    const preview = page.getByRole('button', { name: 'architect', exact: true })
    const small = (await preview.locator('.poster-box').boundingBox())!
    await preview.click()
    const dialog = page.getByRole('dialog')
    const box = (await dialog.locator('.poster-box').boundingBox())!
    expect(box.width).toBeGreaterThan(small.width)
    expect(box.width / box.height).toBeCloseTo(304 / 430, 1)
    await expect(dialog).toHaveAccessibleName('architect')
    await page.keyboard.press('ArrowLeft')
    await expect(dialog).toHaveAccessibleName('architect')
    await page.keyboard.press('ArrowRight')
    await expect(dialog).toHaveAccessibleName('daniel avery')
    await page.keyboard.press('ArrowLeft')
    await expect(dialog).toHaveAccessibleName('architect')
    await dialog.locator('.poster-box').click()
    await expect(dialog).toBeVisible()
    await page.mouse.click(4, 4)
    await expect(dialog).not.toBeVisible()
    await expect(preview).toBeFocused()
  }
})

test('poster dialog stays open on pointer drags across its edge', async ({ page }) => {
  await page.goto('/designs')
  await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
  await page.getByRole('button', { name: 'architect', exact: true }).click()
  const dialog = page.getByRole('dialog')
  const box = (await dialog.locator('.poster-box').boundingBox())!
  const insideX = box.x + box.width / 2
  const insideY = box.y + box.height / 2

  await page.mouse.move(insideX, insideY)
  await page.mouse.down()
  await page.mouse.move(4, 4)
  await page.mouse.up()
  await expect(dialog).toBeVisible()

  await page.mouse.move(4, 4)
  await page.mouse.down()
  await page.mouse.move(insideX, insideY)
  await page.mouse.up()
  await expect(dialog).toBeVisible()

  await page.mouse.click(4, 4)
  await expect(dialog).not.toBeVisible()
})

test('page links keep their places and equal gaps on every page', async ({ page }) => {
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const places: number[][] = []
    for (const name of pages) {
      await page.goto(`/${name}`)
      await page.evaluate(() => document.fonts.ready)
      places.push(await page.locator('.page-nav a').evaluateAll((links) =>
        links.flatMap((link) => [link.getBoundingClientRect().left, link.getBoundingClientRect().right].map(Math.round))))
      const dot = await page.locator('.page-nav a[aria-current=page]').evaluate((link) =>
        link.getBoundingClientRect().left + parseFloat(getComputedStyle(link, '::before').left))
      expect(dot).toBeGreaterThanOrEqual(0)
    }
    for (const place of places) expect(place).toEqual(places[0])
    if (width < 360) continue
    const [, a, b, c, d, e, f] = places[0]
    expect(d - c).toBeGreaterThan(0)
    expect(Math.abs(b - a - (d - c))).toBeLessThanOrEqual(1)
    expect(Math.abs(f - e - (d - c))).toBeLessThanOrEqual(1)
  }
})

test('app names stay inside the margin when they slide, and the focus ring holds them', async ({ page }) => {
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    // A phone has no hover and centres the list, so there the screen is the limit.
    const margin = width > 600 ? (await page.locator('.introduction').boundingBox())!.x : 1
    for (const { name } of apps) {
      const link = page.getByRole('link', { name: `${name}.enesoglu.com`, exact: true })
      await page.keyboard.press('Tab')
      while (!(await link.evaluate((element) => element === document.activeElement))) await page.keyboard.press('Tab')
      await expect(link.locator('.app-shape')).toHaveCSS('opacity', '1')
      const left = (await link.locator('.app-name').boundingBox())!.x
      expect(left, `${name} at ${width}`).toBeGreaterThanOrEqual(margin - 1)
      const ring = (await link.locator('.prefix').boundingBox())!
      expect(ring.x).toBeLessThanOrEqual(left + 1)
      const domain = (await link.locator('.fixed-address').boundingBox())!
      expect(ring.x + ring.width).toBeCloseTo(domain.x, 0)
      expect([ring.y, ring.height]).toEqual([domain.y, domain.height])
    }
  }
})

test('home shows every address without scrolling on common screens', async ({ page }) => {
  // 1520 x 729 is a maximized window on a 1920 x 1080 screen at 125% scaling.
  for (const [width, height] of [[1900, 911], [1520, 729], [1440, 900], [1366, 633], [1280, 585], [1024, 600], [390, 664]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollHeight), `${width} x ${height}`).toBe(height)
    await expect(page.getByRole('link', { name: 'enesoglu.com/contact' })).toBeInViewport({ ratio: 1 })
  }
  // Too short for nine 44px rows: the page scrolls instead of cutting them off.
  await page.setViewportSize({ width: 844, height: 390 })
  await page.getByRole('link', { name: 'enesoglu.com/contact' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('link', { name: 'enesoglu.com/contact' })).toBeInViewport({ ratio: 1 })
})

test('contact offers an email address', async ({ page }) => {
  await page.goto('/contact')
  await expect(page.getByRole('link', { name: 'yildiz_enes@hotmail.com' })).toHaveAttribute('href', 'mailto:yildiz_enes@hotmail.com')
})

test('each page and its links work without scripts', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  try {
    const references = new Set<string>()
    for (const path of routes) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      for (const reference of await page.locator('[href^="/"], [src^="/"]').evaluateAll((elements) =>
        elements.map((element) => element.getAttribute('href') ?? element.getAttribute('src')!),
      )) references.add(reference)
    }
    await Promise.all(Array.from(references, async (reference) => {
      expect((await page.request.get(reference)).status(), reference).toBe(200)
    }))
  } finally {
    await context.close()
  }
})

test('reduced motion keeps the theme and page navigation still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Dark theme' }).click()
  await page.getByRole('link', { name: 'enesoglu.com/projects' }).click()
  await expect(page).toHaveTitle('enesoglu.com/projects')
  await page.getByRole('link', { name: '/about', exact: true }).click()
  await expect(page).toHaveTitle('enesoglu.com/about')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('the address stays aligned while the suffix rises letter by letter', async ({ page }) => {
  await page.goto('/projects')
  await page.evaluate(() => document.fonts.ready)
  const fixed = page.getByRole('link', { name: 'enesoglu.com', exact: true })
  const position = await fixed.boundingBox()
  await page.getByRole('link', { name: '/about', exact: true }).click()
  await expect(page).toHaveTitle('enesoglu.com/about')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toBeFocused()
  await expect(heading).toHaveCSS('outline-style', 'none')
  expect(await fixed.boundingBox()).toEqual(position)
  const timings = await page.locator('.address-letter').evaluateAll((letters) => letters.map((letter) => {
    const timing = letter.getAnimations()[0]?.effect?.getTiming()
    return [Math.round(timing?.delay ?? -1), timing?.duration]
  }))
  expect(timings).toEqual(Array.from('/about', (_, index) => [18 * index, 280]))
})

test('keyboard navigation announces each destination at its heading', async ({ page }) => {
  await page.goto('/')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).not.toBeFocused()
  await page.getByRole('link', { name: 'enesoglu.com/projects', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/projects')
  await expect(heading).toBeFocused()
  await expect(heading).toHaveCSS('outline-style', 'solid')
  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(heading).toBeFocused()
})

test('touch plays each address in order for three rounds and then rests', async ({ browser }) => {
  const context = await browser.newContext(devices['iPhone 13'])
  const page = await context.newPage()
  try {
    await page.goto('/')
    const animations = await page.locator('.app-name').evaluateAll((elements) => elements.map((el) => {
      const timing = el.getAnimations()[0]?.effect?.getTiming()
      return [timing?.delay, timing?.duration, timing?.iterations]
    }))
    expect(animations).toEqual(apps.map((_, index) => [1500 * index, 7500, 3]))
    await page.evaluate(async () => {
      const animations = document.getAnimations()
      for (const animation of animations) {
        animation.pause()
        animation.currentTime = 700
      }
      await Promise.all(animations.map((animation) => animation.ready))
    })
    const active = page.locator('.rolla-shape')
    await expect(active.locator('.app-name')).toHaveCSS('color', 'rgb(23, 71, 255)')
    await expect(active.locator('.plain-dot')).toHaveCSS('color', 'rgba(0, 0, 0, 0)')
    await expect(active.locator('.app-shape')).toHaveCSS('opacity', '1')
    await page.evaluate(async () => {
      await Promise.allSettled(document.getAnimations().map((animation) => {
        animation.finish()
        return animation.finished
      }))
    })
    await expect(page.locator('.rolla-shape .app-shape')).toHaveCSS('opacity', '0')
  } finally {
    await context.close()
  }
})

test('app exit covers the page for 520 ms and Back restores home', async ({ page }) => {
  await page.route('https://rolla.enesoglu.com/**', (route) => route.fulfill({ body: 'rolla' }))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
  await page.getByRole('link', { name: 'rolla.enesoglu.com', exact: true }).click()
  expect(await page.locator('.app-cover').evaluate((el) => el.getAnimations()[0]?.effect?.getTiming().duration)).toBe(520)
  await expect(page).toHaveURL('https://rolla.enesoglu.com/')
  await page.goBack()
  await expect(page.locator('.app-cover')).toBeHidden()
})

for (const restored of [true, false]) {
  test(`full-screen app cover clears after ${restored ? 'a persisted page restore' : 'navigation that does not commit'}`, async ({ page }) => {
    if (!restored) await page.clock.install()
    await page.route('https://rolla.enesoglu.com/**', (route) => route.fulfill({ status: 204 }))
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
    const request = page.waitForResponse('https://rolla.enesoglu.com/')
    const cover = page.locator('.app-cover')
    await page.getByRole('link', { name: 'rolla.enesoglu.com', exact: true }).click()
    expect(await cover.evaluate((element) => {
      element.getAnimations()[0].finish()
      return [[0, 0], [innerWidth - 1, 0], [0, innerHeight - 1], [innerWidth - 1, innerHeight - 1]]
        .every(([x, y]) => document.elementFromPoint(x, y) === element)
    })).toBe(true)
    await request
    await expect(page).toHaveURL('/')
    if (restored) {
      const reverseDuration = await cover.evaluate((element) => {
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
        const animation = element.getAnimations()[0]
        return Number(animation.effect?.getTiming().duration) / -animation.playbackRate
      })
      expect(reverseDuration).toBeCloseTo(420)
      await expect(cover).toBeHidden({ timeout: 1500 })
    } else {
      await page.clock.fastForward(10_000)
      await expect(cover).toBeVisible()
      await page.clock.fastForward(5_000)
      await expect(cover).toBeHidden()
    }
    expect(await cover.evaluate((element) => element.getAnimations().length)).toBe(0)
  })
}

test('full-screen app cover stays up during a slow navigation', async ({ page }) => {
  let deliver = () => {}
  const response = new Promise<void>((resolve) => { deliver = resolve })
  await page.route('https://rolla.enesoglu.com/**', async (route) => {
    await response
    await route.fulfill({ body: 'rolla' }).catch(() => {})
  })
  try {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
    let hiddenEarly = false
    const checked = new Promise<boolean>((resolve) => {
      page.on('console', (message) => {
        const text = message.text()
        if (text === 'cover:hidden') hiddenEarly = true
        if (text === 'cover:visible') resolve(true)
        if (text === 'cover:missing') resolve(false)
      })
    })
    await page.evaluate(() => {
      const cover = document.querySelector<HTMLElement>('.app-cover')!
      new MutationObserver(() => {
        if (cover.hidden) {
          console.info('cover:hidden')
          return
        }
        const animation = cover.getAnimations()[0]
        if (!animation) {
          console.info('cover:missing')
          return
        }
        void animation.finished.then(() => {
          window.setTimeout(() => {
            const full = [[0, 0], [innerWidth - 1, 0], [0, innerHeight - 1], [innerWidth - 1, innerHeight - 1]]
              .every(([x, y]) => document.elementFromPoint(x, y) === cover)
            console.info(!cover.hidden && full ? 'cover:visible' : 'cover:missing')
          }, 4000)
        }).catch(() => console.info('cover:missing'))
      }).observe(cover, { attributes: true, attributeFilter: ['hidden'] })
    })
    const request = page.waitForRequest('https://rolla.enesoglu.com/')
    await page.getByRole('link', { name: 'rolla.enesoglu.com', exact: true }).click()
    await request
    expect(await checked).toBe(true)
    expect(hiddenEarly).toBe(false)
    deliver()
    await expect(page).toHaveURL('https://rolla.enesoglu.com/')
  } finally {
    deliver()
  }
})

for (const dismiss of ['Escape', 'click'] as const) {
  test(`full-screen app cover cancels navigation on ${dismiss}`, async ({ page }) => {
    let entered = () => {}
    const requested = new Promise<void>((resolve) => { entered = resolve })
    let release = () => {}
    const pending = new Promise<void>((resolve) => { release = resolve })
    let settled = () => {}
    const handled = new Promise<void>((resolve) => { settled = resolve })
    await page.route('https://rolla.enesoglu.com/**', async (route) => {
      entered()
      await pending
      await route.fulfill({ body: 'rolla' }).catch(() => {})
      settled()
    })
    try {
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
      const cover = page.locator('.app-cover')
      await page.getByRole('link', { name: 'rolla.enesoglu.com', exact: true }).click()
      await requested
      const aborted = page.waitForEvent('requestfailed', {
        predicate: (failed) => failed.url() === 'https://rolla.enesoglu.com/',
        timeout: 1500,
      })
      if (dismiss === 'Escape') {
        await page.keyboard.press('Escape')
      } else {
        const { width, height } = page.viewportSize()!
        await page.mouse.click(width / 2, height / 2)
      }
      await aborted
      await expect(cover).toBeHidden({ timeout: 1500 })
      expect(await cover.evaluate((element) => element.getAnimations().length)).toBe(0)
      release()
      await handled
      await expect(page).toHaveURL('/')
    } finally {
      release()
    }
  })
}

for (const theme of ['light', 'dark']) {
  test(`${theme}: axe and no horizontal scrolling`, async ({ page }) => {
    await page.addInitScript((theme) => localStorage.setItem('theme', theme), theme)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const path of routes) {
      await page.goto(path)
      await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
      for (const width of [360, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    }
  })
}

test('dark page: app shapes take the lighter accent, partners keep their colour', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'))
  await page.goto('/projects')
  const accents = ['rgb(84, 120, 255)', 'rgb(0, 179, 95)', 'rgb(242, 73, 90)', 'rgb(163, 102, 255)', 'rgb(91, 163, 238)']
  for (const [index, { name }] of apps.entries()) {
    await expect(page.locator(`.shape[data-app=${name}]`)).toHaveCSS('fill', accents[index])
  }
  await expect(page.locator('.shape[data-app=relay] .shape-partner')).toHaveCSS('fill', 'rgb(238, 101, 48)')
})

test('reduced motion: the hovered name changes colour and nothing covers it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const relay = page.getByRole('link', { name: 'relay.enesoglu.com', exact: true })
  await relay.hover()
  await expect(relay.locator('.app-name')).toHaveCSS('color', 'rgb(2, 32, 92)')
  await expect(relay.locator('.app-name')).toHaveCSS('translate', 'none')
  await expect(relay.locator('.app-shape')).toBeHidden()
})

test('320 px: nothing is cut off or scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const path of routes) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320)
    for (const prefix of await page.locator('.prefix').all()) {
      expect((await prefix.boundingBox())!.x, path).toBeGreaterThanOrEqual(0)
    }
  }
})

test('a new page starts at the top and Back returns to the old place', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 500 })
  await page.goto('/designs')
  await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
  await page.evaluate(() => scrollTo(0, 1200))
  // dispatchEvent: a real click would scroll the link into view first.
  await page.getByRole('link', { name: '/about', exact: true }).dispatchEvent('click')
  await expect(page).toHaveURL('/about')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.goBack()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(1200)
})

test('an index.html address leads to the page itself', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const [address, url] of [['/index.html', '/'], ['/about/index.html', '/about/'], ['/designs/index.html', '/designs/']]) {
    await page.goto(address)
    await expect(page).toHaveURL(url)
    await expect(page).toHaveTitle(`enesoglu.com${url === '/' ? '' : url.slice(0, -1)}`)
  }
  await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
  expect(errors).toEqual([])
})

test('a doubled-slash, backslashed or tabbed index.html address cannot leave this site', async ({ baseURL }) => {
  // tests/serve.mjs already collapses these paths, so only the deployment configuration shows its own behaviour.
  test.skip(!process.env.SITE_CADDY, 'Set SITE_CADDY to check the deployment configuration.')
  const { hostname, port } = new URL(baseURL!)
  const open = (path: string) => new Promise<{ status: number; location: string | undefined }>((resolve, reject) => {
    get({ hostname, port, path }, (response) => {
      response.resume()
      resolve({ status: response.statusCode!, location: response.headers.location })
    }).on('error', reject)
  })
  // Caddy cleans doubled slashes before matching, so this address stays on this site.
  const doubled = await open('//evil.example/index.html')
  expect(doubled.status).toBe(308)
  expect(doubled.location).toBe('/evil.example/')
  // %5C decodes to a backslash, which the redirect must not capture: a browser reads
  // a Location like /\evil.example/ as https://evil.example/. Windows Caddy folds the
  // backslash into a slash itself, so there it still redirects to /evil.example/.
  const backslashed = await open('/%5Cevil.example/index.html')
  if (backslashed.status === 308) expect(backslashed.location).toBe('/evil.example/')
  else expect(backslashed.status).toBe(404)
  // %09 decodes to a tab, which a browser strips from a Location before resolving it:
  // a Location like /\t/evil.example/ would lead to https://evil.example/. Control
  // characters are refused, so this address gets the 404 page instead of a redirect.
  const tabbed = await open('/%09/evil.example/index.html')
  expect(tabbed.status).toBe(404)
})

test('forced colours keep the theme dot and the current-page dot', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/about')
  await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
  for (const dot of ['.theme-dot', ".page-nav a[aria-current='page']"]) {
    expect(await page.locator(dot).evaluate((element) => {
      const background = getComputedStyle(element, '::before').backgroundColor
      return background !== getComputedStyle(document.body).backgroundColor && background !== 'rgba(0, 0, 0, 0)'
    }), dot).toBe(true)
  }
})

test('phone targets and a short landscape poster dialog fit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/about')
  expect((await page.getByRole('link', { name: 'enesoglu.com', exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/designs')
  await expect(page.getByRole('button', { name: 'Dark theme' })).toBeEnabled()
  await page.getByRole('button', { name: 'architect', exact: true }).click()
  expect(await page.getByRole('dialog').evaluate((dialog) => dialog.scrollHeight - dialog.clientHeight)).toBe(0)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 667, height: 375 })
  await page.evaluate(() => document.fonts.ready)
  await page.getByRole('button', { name: 'macintosh', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Poster 12 of 14' })
  await expect(dialog).toBeVisible()
  expect(await dialog.evaluate((el) => {
    const heading = el.querySelector('h2')!
    heading.style.maxWidth = `${Math.ceil(heading.getBoundingClientRect().width * 0.7)}px`
    try {
      const lines = Math.round(heading.getBoundingClientRect().height / parseFloat(getComputedStyle(heading).lineHeight))
      return [lines, el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth]
    } finally {
      heading.style.maxWidth = ''
    }
  })).toEqual([2, 0, 0])
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'architect', exact: true }).click()
  const portraitDialog = page.getByRole('dialog', { name: 'architect' })
  await expect(portraitDialog).toBeVisible()
  const narrowed = await portraitDialog.evaluate((el) => {
    el.style.maxWidth = 'calc(100% - 52px)'
    try {
      const box = el.querySelector('.poster-box')!.getBoundingClientRect()
      return {
        overflow: [el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth],
        ratio: box.width / box.height,
      }
    } finally {
      el.style.maxWidth = ''
    }
  })
  expect(narrowed.overflow).toEqual([0, 0])
  expect(narrowed.ratio).toBeCloseTo(304 / 430, 1)
})

test('review screenshots', async ({ page, browser }) => {
  const directory = process.env.SITE_REVIEW_DIR
  test.skip(!directory, 'Set SITE_REVIEW_DIR to capture the review images.')
  if (!directory) return

  const drawings = ['ana-sayfa', 'projects', 'designs', 'about', 'contact', '404']
  await page.goto('/')
  for (const theme of ['acik', 'koyu']) {
    await page.evaluate((dark) => localStorage.setItem('theme', dark ? 'dark' : 'light'), theme === 'koyu')
    for (const [label, width, height] of [['desktop', 1440, 900], ['phone', 390, 844]] as const) {
      await page.setViewportSize({ width, height })
      for (const [index, path] of routes.entries()) {
        await page.goto(path)
        await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', String(theme === 'koyu'))
        await page.screenshot({ path: join(directory, `${label}--${drawings[index]}--${theme}--built.png`) })
      }
    }
  }
  await page.evaluate(() => localStorage.setItem('theme', 'light'))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('link', { name: 'receipt.enesoglu.com', exact: true }).hover()
  await expect(page.locator('.receipt-shape .app-shape')).toHaveCSS('opacity', '1')
  await page.screenshot({ path: join(directory, 'desktop--ustune-gelince--built.png') })

  const phone = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 } })
  const touch = await phone.newPage()
  for (const [time, dark, filename] of [[3850, false, 'sirayla-renklenme'], [850, true, 'koyu']] as const) {
    if (dark) await touch.addInitScript(() => localStorage.setItem('theme', 'dark'))
    await touch.goto('/')
    await expect(touch.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', String(dark))
    await touch.evaluate((time) => document.getAnimations().forEach((animation) => {
      animation.pause()
      animation.currentTime = time
    }), time)
    await touch.screenshot({ path: join(directory, `phone--${filename}--built.png`), scale: 'css' })
  }
  await phone.close()
})
