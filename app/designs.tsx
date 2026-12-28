import { useRef, useState } from 'react'
import { metadata } from './content'
import { Page } from './page'
import { posters, type Poster } from './posters'

export const meta = () => metadata('designs', 'A gallery of posters on Enes Yıldız’s site.')

// The pictures are not in the repository for now: a plain box stands in for each poster.
export default function Designs() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<Poster | null>(null)

  function open(poster: Poster) {
    setSelected(poster)
    dialog.current?.showModal()
  }

  return (
    <Page name="designs">
      <ul className="posters">
        {posters.map((poster) => (
          <li key={poster.slug}>
            <button type="button" className="poster-preview" onClick={() => open(poster)}>
              <span className="poster-box" />
              <span className={poster.title ? 'poster-caption' : 'sr-only'}>
                {poster.title ?? poster.slug.replaceAll('-', ' ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <dialog className="poster-dialog" ref={dialog} aria-labelledby="poster-title" onClose={() => setSelected(null)}>
        <header>
          <h2 id="poster-title">{selected && (selected.title ?? 'Poster')}</h2>
          <form method="dialog"><button type="submit">Close</button></form>
        </header>
        <div className="poster-box" />
      </dialog>
    </Page>
  )
}
