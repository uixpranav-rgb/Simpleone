import { useState } from 'react'
import site from '../content/site'
import InkDrawing from './InkDrawing'
import './landing.css'
import './hero.css'

/** First screen, all on one centre line: a short headline, the ink drawing, a line about me and my status.
 *  A tap on the headline or the drawing lets the sentence fade and the next thought surface, word by word. */
export default function Hero() {
  const { hero } = site
  const thoughts = [hero.title, ...(hero.thoughts ?? [])].filter((t) => t.trim())
  const [taps, setTaps] = useState(0)
  const next = () => setTaps((n) => n + 1)
  const thought = (n: number) => thoughts[n % thoughts.length]
  return (
    <section className="hero" id="intro" aria-labelledby="hero-title">
      <h1 id="hero-title" aria-live="polite">
        <button type="button" onClick={next}>
          {thought(taps).trim().split(/\s+/).map((word, i) => <span key={`${taps}-${i}`} style={{ animationDelay: `${(taps ? 0.16 : 0) + i * 0.09}s` }}>{i > 0 && ' '}{word}</span>)}
        </button>
        {taps > 0 && <i key={taps} aria-hidden="true">{thought(taps - 1)}</i>}
      </h1>
      <InkDrawing onClick={next} />
      <p className="hero__line">{hero.lead} {hero.accent} {hero.location}, now at {hero.now}.</p>
      <p className="hero__status">{hero.status}</p>
    </section>
  )
}
