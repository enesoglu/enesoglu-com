import { useEffect, useRef, useState } from 'react'
import onest from '@fontsource-variable/onest/files/onest-latin-wght-normal.woff2?url'
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation, type LinksFunction } from 'react-router'
import './site.css'

// The one font file every page needs, fetched before the stylesheet asks for it.
export const links: LinksFunction = () => [
  { rel: 'preload', href: onest, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
]

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script src="/theme.js" />
        <Meta />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function Root() {
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    document.querySelector<HTMLHeadingElement>('main h1')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <ThemeDot />
      <Outlet />
    </>
  )
}

function ThemeDot() {
  const [dark, setDark] = useState<boolean | null>(null)
  const transitioning = useRef(false)

  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), [])

  function toggle(button: HTMLButtonElement) {
    if (transitioning.current) return
    const next = !dark
    const apply = () => {
      document.documentElement.dataset.theme = next ? 'dark' : 'light'
      setDark(next)
      try {
        localStorage.setItem('theme', next ? 'dark' : 'light')
      } catch {
        // The theme still applies for this visit.
      }
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply()
      return
    }
    const rect = button.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const startRadius = Number.parseFloat(getComputedStyle(button, '::before').width) / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const easing = getComputedStyle(button).getPropertyValue('--full-screen-ease').trim()
    transitioning.current = true
    const transition = document.startViewTransition(apply)
    void transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(${startRadius}px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 520, easing, pseudoElement: '::view-transition-new(root)' },
      )
    }).catch(() => {})
    void transition.finished.finally(() => { transitioning.current = false }).catch(() => {})
  }

  return (
    <button
      type="button"
      className="theme-dot"
      aria-label="Dark theme"
      aria-pressed={dark ?? false}
      disabled={dark === null}
      onClick={(event) => toggle(event.currentTarget)}
    />
  )
}
