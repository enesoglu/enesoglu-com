import { useRef, useState, type MouseEvent } from 'react'
import { metadata } from './content'
import { Page } from './page'
import { posters, type Poster } from './posters'

export const meta = () => metadata('designs', 'A gallery of posters on Enes Yıldız’s site.')

function posterUrl(poster: Poster, size: number) {
  return `/posters/${poster.slug}-${size}.webp`
}

export default function Designs() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<Poster | null>(null)

  function open(event: MouseEvent<HTMLAnchorElement>, poster: Poster) {
    if (!dialog.current?.showModal || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    setSelected(poster)
    dialog.current.showModal()
  }

  return (
    <Page name="designs">
      <ul className="posters">
        {posters.map((poster, index) => (
          <li key={poster.slug}>
            <a
              className="poster-preview"
              href={posterUrl(poster, 0)}
              onClick={(event) => open(event, poster)}
            >
              <img
                src={posterUrl(poster, 320)}
                srcSet={`${posterUrl(poster, 320)} 320w, ${posterUrl(poster, 640)} 640w`}
                sizes="(max-width: 600px) calc(50vw - 28px), calc(25vw - 56px)"
                width={poster.width}
                height={poster.height}
                alt={poster.title ? '' : poster.slug.replaceAll('-', ' ')}
                loading={index >= 4 ? 'lazy' : undefined}
                decoding="async"
              />
              {poster.title && <span className="poster-caption">{poster.title}</span>}
            </a>
          </li>
        ))}
      </ul>
      <dialog className="poster-dialog" ref={dialog} aria-labelledby="poster-title" onClose={() => setSelected(null)}>
        <header>
          <h2 id="poster-title">{selected && (selected.title ?? 'Poster')}</h2>
          <form method="dialog"><button type="submit">Close</button></form>
        </header>
        {selected && (
          <img src={posterUrl(selected, 0)} width={selected.width} height={selected.height} alt={selected.title ?? selected.slug.replaceAll('-', ' ')} />
        )}
      </dialog>
    </Page>
  )
}
