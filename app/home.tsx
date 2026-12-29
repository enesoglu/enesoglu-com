import { useEffect, useRef, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { AppShape } from './app-shape'
import { apps, appUrl, domain, metadata, pages } from './content'

const introduction = 'I’m Enes Yıldız, a computer engineer. I build small web apps and put them on this domain.'
export const meta = () => metadata('home', introduction)

export default function Home() {
  const cover = useRef<HTMLDivElement>(null)
  const fallback = useRef<number>(undefined)
  const cancelled = useRef(false)

  function retract(overlay: HTMLDivElement) {
    window.clearTimeout(fallback.current)
    const animation = overlay.getAnimations()[0]
    const hide = () => {
      overlay.hidden = true
      animation?.cancel()
    }
    if (!animation || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      hide()
      return
    }
    if (animation.playbackRate < 0) return
    animation.playbackRate = -520 / 420
    animation.play()
    void animation.finished.then(hide, hide)
  }

  function cancel() {
    const overlay = cover.current
    if (!overlay || overlay.hidden) return
    cancelled.current = true
    window.stop()
    retract(overlay)
  }

  useEffect(() => {
    const overlay = cover.current
    function restore(event: PageTransitionEvent) {
      if (!event.persisted || !overlay || overlay.hidden) return
      retract(overlay)
    }
    function clearFallback() {
      window.clearTimeout(fallback.current)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || !overlay || overlay.hidden) return
      event.preventDefault()
      cancel()
    }
    window.addEventListener('pageshow', restore)
    window.addEventListener('pagehide', clearFallback)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('pagehide', clearFallback)
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(fallback.current)
    }
  }, [])

  function leave(event: MouseEvent<HTMLAnchorElement>, name: (typeof apps)[number]['name']) {
    const overlay = cover.current
    if (!overlay || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.altKey || event.shiftKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    event.preventDefault()
    if (!overlay.hidden) return
    cancelled.current = false
    const { href } = event.currentTarget
    const shape = event.currentTarget.querySelector('.app-shape')
    const plain = event.currentTarget.querySelector('.plain-dot')
    const dot = (shape && getComputedStyle(shape).opacity === '1' ? shape : plain)!.getBoundingClientRect()
    const x = dot.left + dot.width / 2
    const y = dot.top + dot.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    overlay.dataset.app = name
    overlay.hidden = false
    const easing = getComputedStyle(overlay).getPropertyValue('--full-screen-ease').trim()
    const animation = overlay.animate(
      { clipPath: [`circle(8px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 520, easing, fill: 'both' },
    )
    void animation.finished.then(() => {
      if (cancelled.current || overlay.hidden) return
      fallback.current = window.setTimeout(() => {
        overlay.hidden = true
        animation.cancel()
      }, 15_000)
      window.location.assign(href)
    }).catch(() => {})
  }

  return (
    <main className="home">
      <h1 className="sr-only" tabIndex={-1}>{domain}</h1>
      <p className="introduction">{introduction}</p>
      <nav className="address-list" aria-label="Addresses">
        {apps.map(({ name, shapeWidth }) => (
          <a
            className={`address app-address ${shapeWidth}`}
            key={name}
            data-app={name}
            href={appUrl(name)}
            aria-label={`${name}.${domain}`}
            onClick={(event) => leave(event, name)}
          >
            <span className="prefix" aria-hidden="true">
              <span className="app-name">{name}</span>
              <span className="plain-dot">.</span>
              <AppShape className="app-shape" name={name} />
            </span>
            <span className="fixed-address">{domain}</span>
          </a>
        ))}
        {pages.map((page) => (
          <Link className="address page-link" key={page} to={`/${page}`} aria-label={`${domain}/${page}`}>
            <span className="fixed-address">{domain}</span>/{page}
          </Link>
        ))}
      </nav>
      <div className="app-cover" hidden ref={cover} onClick={cancel} />
    </main>
  )
}
