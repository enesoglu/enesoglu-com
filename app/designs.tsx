import { useRef, useState, type KeyboardEvent } from 'react'
import { metadata } from './content'
import { Page } from './page'
import { posters } from './posters'

export const meta = () => metadata('designs', 'A gallery of posters on Enes Yıldız’s site.')

function isOutside(element: HTMLElement, x: number, y: number) {
  const box = element.getBoundingClientRect()
  return x < box.left || x > box.right || y < box.top || y > box.bottom
}

// The pictures are not in the repository for now: a plain box stands in for each poster.
export default function Designs() {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropPress = useRef(false)
  const [selected, setSelected] = useState(0)

  function open(index: number) {
    setSelected(index)
    dialog.current?.showModal()
  }

  function browse(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    setSelected((index) => Math.min(Math.max(index + step, 0), posters.length - 1))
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
        onKeyDown={browse}
        onPointerDown={(event) => {
          backdropPress.current = event.target === event.currentTarget &&
            isOutside(event.currentTarget, event.clientX, event.clientY)
        }}
        onClick={(event) => {
          const startedOutside = backdropPress.current
          backdropPress.current = false
          if (startedOutside && event.target === event.currentTarget && event.detail > 0 &&
            isOutside(event.currentTarget, event.clientX, event.clientY)) {
            event.currentTarget.close()
          }
        }}
      >
        <div className="poster-view">
          <header>
            <h2 id="poster-title" aria-live="polite">
              {posters[selected].title ?? `Poster ${selected + 1} of ${posters.length}`}
            </h2>
            <form method="dialog"><button type="submit">Close</button></form>
          </header>
          <div className="poster-box" />
        </div>
      </dialog>
    </Page>
  )
}
