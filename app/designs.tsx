import { useRef, useState, type KeyboardEvent } from 'react'
import { metadata } from './content'
import { Page } from './page'
import { posters } from './posters'

export const meta = () => metadata('designs', 'A gallery of posters on Enes Yıldız’s site.')

// The pictures are not in the repository for now: a plain box stands in for each poster.
export default function Designs() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<number | null>(null)

  function open(index: number) {
    setSelected(index)
    dialog.current?.showModal()
  }

  function browse(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    setSelected((index) => index === null ? null : Math.min(Math.max(index + step, 0), posters.length - 1))
  }

  return (
    <Page name="designs">
      <ul className="posters">
        {posters.map((poster, index) => (
          <li key={poster.slug}>
            <button type="button" className="poster-preview" onClick={() => open(index)}>
              <span className="poster-box" />
              <span className={poster.title ? 'poster-caption' : 'sr-only'}>
                {poster.title ?? poster.slug.replaceAll('-', ' ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <dialog
        className="poster-dialog"
        ref={dialog}
        aria-labelledby="poster-title"
        onClose={() => setSelected(null)}
        onKeyDown={browse}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}
      >
        <div className="poster-view">
          <header>
            <h2 id="poster-title" aria-live="polite">
              {selected !== null && (posters[selected].title ?? `Poster ${selected + 1} of ${posters.length}`)}
            </h2>
            <form method="dialog"><button type="submit">Close</button></form>
          </header>
          <div className="poster-box" />
        </div>
      </dialog>
    </Page>
  )
}
