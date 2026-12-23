import site, { shown } from '../content/site'
import './landing.css'
import './about.css'

const ext = { target: '_blank', rel: 'noreferrer' }

/** Who I am and where I have worked: labels on the left, text on the right. The first sentence of the intro is the dark hello. */
export default function About() {
  const { about, links, experience } = site
  const cut = about.intro.indexOf('. ') + 1
  return (
    <section className="sheet about" id="about" aria-labelledby="about-title">
      <h2 id="about-title">About</h2>
      <div>
        <p className="about__hello">{about.intro.slice(0, cut)} <span>{about.intro.slice(cut)}</span></p>
        <p>{about.availability} <a href={links.linkedin} {...ext}>LinkedIn</a> or by <a href={`mailto:${links.email}`}>email</a>.</p>
      </div>
      <h3>Experience</h3>
      <ol>
        {shown(experience).map((x, i) => <li key={i}><b>{x.company}</b><span>{x.role}</span><time>{x.dates}</time></li>)}
      </ol>
    </section>
  )
}
