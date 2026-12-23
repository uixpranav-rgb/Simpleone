// The site's words and links. Edit them in the local editor (/__cms while `npm run dev` runs) or in site.json directly.
import site from './site.json'

/** Leaves out what the editor marked as hidden. */
export const shown = <T extends object>(list: T[]) => list.filter((x) => !(x as { hidden?: boolean }).hidden)

export default site
