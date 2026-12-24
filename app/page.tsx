import { animate, stagger } from 'motion/react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link, useNavigationType } from 'react-router'
import { domain, pages } from './content'

export function Page({ name, children }: { name: (typeof pages)[number] | 'nothing'; children: ReactNode }) {
  const ending = useRef<HTMLSpanElement>(null)
  const navigationType = useNavigationType()
  const suffix = `/${name}`

  useLayoutEffect(() => {
    if (!ending.current || navigationType === 'POP' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const letters = ending.current.querySelectorAll('.address-letter')
    const animation = animate(
      letters,
      { transform: ['translateY(.42em)', 'translateY(0)'], opacity: [0, 1] },
      { duration: .28, delay: stagger(.018), ease: [.2, .8, .2, 1] },
    )
    return () => animation.stop()
  }, [name, navigationType])

  return (
    <main className={`page page-${name}`}>
      <header className="page-header">
        <h1 className="page-address" tabIndex={-1}>
          <Link className="fixed-address" to="/">{domain}</Link>
          <span className="page-ending" ref={ending}>
            <span className="sr-only">{suffix}</span>
            {Array.from(suffix, (letter, index) => (
              <span key={index} className="address-letter" aria-hidden="true">{letter}</span>
            ))}
          </span>
        </h1>
        <nav className="page-nav" aria-label="Pages">
          {pages.map((page) => (
            <Link key={page} to={`/${page}`} aria-current={page === name ? 'page' : undefined}>
              /{page}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </main>
  )
}

export function Chevron() {
  return (
    <svg className="chevron" aria-hidden="true" width="16" height="20" viewBox="0 0 16 20" fill="none">
      <path d="m5 3 7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
