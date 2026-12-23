import site from '../content/site'
import './landing.css'
import './simple-footer.css'

const ext = { target: '_blank', rel: 'noreferrer' }

/** The end of the page: the email address, then one line of small links. */
export default function SimpleFooter() {
  const { links, footer } = site
  return (
    <footer className="end">
      <a className="end__mail" href={`mailto:${links.email}`}>{links.email}</a>
      <div>
        <p>© {new Date().getFullYear()} {footer.name}</p>
        <nav aria-label="Footer">
          <a href="#projects">Work</a>
          <a href="#about">About</a>
          {links.resume ? <a href={links.resume} {...ext}>Resume</a> : null}
          <a href={links.linkedin} {...ext}>LinkedIn</a>
          <a href={links.x} {...ext}>X</a>
          <a href="#intro">Back to top ↑</a>
        </nav>
      </div>
    </footer>
  )
}
