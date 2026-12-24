import { AppShape } from './app-shape'
import { apps, appUrl, metadata } from './content'
import { Chevron, Page } from './page'

export const meta = () => metadata('projects', 'Small web apps by Enes Yıldız: rolla, receipt, qr, cv and relay.')

export default function Projects() {
  return (
    <Page name="projects">
      <ul className="link-list">
        {apps.map(({ name, description }) => (
          <li key={name}>
            <a className="link-row project-row" href={appUrl(name)}>
              <AppShape className="project-shape" name={name} />
              <span className="project-name">{name}</span>
              <span className="project-description">{description}</span>
              <Chevron />
            </a>
          </li>
        ))}
      </ul>
    </Page>
  )
}
