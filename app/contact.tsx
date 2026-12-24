import { metadata } from './content'
import { Chevron, Page } from './page'

const profiles = [
  { label: 'GitHub', address: 'github.com/enesoglu', url: 'https://github.com/enesoglu' },
  { label: 'LinkedIn', address: 'linkedin.com/in/enesoglu', url: 'https://www.linkedin.com/in/enesoglu' },
]
export const meta = () => metadata('contact', 'Find Enes Yıldız on GitHub and LinkedIn.')

export default function Contact() {
  return (
    <Page name="contact">
      <ul className="link-list">
        {profiles.map(({ label, address, url }) => (
          <li key={label}>
            <a className="link-row contact-row" href={url}>
              <span className="contact-label">{label}</span>
              <span className="contact-address">{address}</span>
              <Chevron />
            </a>
          </li>
        ))}
      </ul>
    </Page>
  )
}
