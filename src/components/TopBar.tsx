import { useEffect, useState } from 'react'
import site from '../content/site'
import './topbar.css'

/** Light to dark and back, with a short crossfade; index.html reads the saved choice before the first paint. */
function toggleTheme() {
  const root = document.documentElement
  const swap = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem('theme', root.dataset.theme) } catch { /* storage is blocked: the choice lasts until the page closes */ }
  }
  if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) swap()
  else document.startViewTransition(swap)
}
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

export default function TopBar() {
  const [time, setTime] = useState(() => clock.format())
  useEffect(() => {
    const t = setInterval(() => setTime(clock.format()), 10_000)
    return () => clearInterval(t)
  }, [])
  // the page is drawn after the browser looked for the #section in the address, so go there now
  useEffect(() => { document.getElementById(location.hash.slice(1))?.scrollIntoView() }, [])
  return (
    <header className="topbar">
      <nav aria-label="Main">
        <div>
          <a className="signature" href="#intro" aria-label={`${site.footer.name}, back to top`} />
          <p className="topbar__clock"><span className="topbar__sr">My local time: </span>{time} IST</p>
        </div>
        <div>
          <a href="#projects">Work</a>
          <a href="#about">About</a>
          {site.links.resume ? <a href={site.links.resume} target="_blank" rel="noreferrer">Resume</a> : null}
          <a className="topbar__more" href={site.links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={`mailto:${site.links.email}`}>Email</a>
          <button type="button" aria-label="Switch between light and dark theme" onClick={toggleTheme} />
        </div>
      </nav>
    </header>
  )
}
