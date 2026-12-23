import { createRoot } from 'react-dom/client'
import './base.css'
import About from './components/About'
import Hero from './components/Hero'
import SimpleFooter from './components/SimpleFooter'
import TopBar from './components/TopBar'
import WorkGrid from './components/WorkGrid'

createRoot(document.getElementById('root')!).render(
  <>
    <a className="skip" href="#intro">Skip to content</a>
    <TopBar />
    <main>
      <Hero />
      <WorkGrid />
      <About />
    </main>
    <SimpleFooter />
  </>,
)
