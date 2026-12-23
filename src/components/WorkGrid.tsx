import site, { shown } from '../content/site'
import './landing.css'
import './work-grid.css'

/** The projects: two calm columns of tiles, each a screenshot on its own pastel with a short note, and the facts underneath. */
export default function WorkGrid() {
  return (
    <section className="sheet" id="projects" aria-labelledby="work-title">
      <div className="sheet__head"><h2 id="work-title">Selected work</h2><p>{site.hero.subtitle}</p></div>
      <div className="work">
        {shown(site.projects).map((p) => (
          <a key={p.href} className="work__card rise" href={p.href}>
            <div className="work__tile" data-frame={p.cover.frame} style={{ background: p.cover.background, color: p.cover.ink }}>
              <p className="mono">{p.cover.headline}</p>
              <img src={p.image} alt="" loading="lazy" decoding="async" />
              <i aria-hidden="true">↗</i>
            </div>
            <h3>{p.title}</h3>
            <p className="work__facts"><span>{p.brand}</span>{p.context?.split(' · ').map((c) => <b key={c}>{c}</b>)}</p>
          </a>
        ))}
      </div>
    </section>
  )
}
