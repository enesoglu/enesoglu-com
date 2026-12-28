import { Link } from 'react-router'
import { metadata } from './content'
import { Page } from './page'

const description = 'Nothing lives at this address.'
export const meta = () => metadata('nothing', description)

export default function NotFound() {
  return (
    <Page name="nothing">
      <p className="lead">{description}</p>
      <Link className="action" to="/">Go to the home page</Link>
    </Page>
  )
}
