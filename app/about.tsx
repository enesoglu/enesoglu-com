import { metadata } from './content'
import { Page } from './page'

const description = 'I’m Enes Yıldız, a computer engineer from Ankara University. I build small web apps and run them on my own server. I care about how things look as much as how they work.'
export const meta = () => metadata('about', description)

export default function About() {
  return (
    <Page name="about">
      <p className="lead">{description}</p>
    </Page>
  )
}
