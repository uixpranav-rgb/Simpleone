// The site's words and links, from site.json. Edit them in Pages CMS, in the local editor (/__cms while `npm run dev` runs) or in the file.
import json from './site.json'

// The editors may remove what is marked "?" when it is left empty, so the page must do without it.
type Site = {
  meta: { title: string; description: string }
  links: { linkedin: string; email: string; x: string; resume?: string }
  hero: { title: string; thoughts?: string[]; status: string; lead: string; accent: string; subtitle: string; location: string; now: string }
  projects: { title: string; brand: string; context?: string; image: string; href: string; hidden?: boolean; cover: { headline: string; background: string; ink: string; frame: string } }[]
  about: { intro: string; availability: string }
  experience: { company: string; role: string; dates: string; hidden?: boolean }[]
  footer: { name: string }
}
const site: Site = json

/** Leaves out what an editor marked as hidden. */
export const shown = <T extends { hidden?: boolean }>(list: T[]) => list.filter((x) => !x.hidden)

export default site
