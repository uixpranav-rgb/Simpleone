// Local CMS: an editor at /__cms (React + shadcn/ui in cms/ui; Tailwind loads on that page only) while `npm run dev` runs. It writes src/content/site.json,
// case-studies/*.json (and makes the pages in public/work from it) and images into public/uploads. Dev server only: nothing of it ships in the build.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const CONTENT = path.join(root, 'src/content/site.json')
const CASES = path.join(root, 'case-studies')
const UPLOADS = path.join(root, 'public/uploads')
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif'])
const MAX_UPLOAD = 15 * 1024 * 1024

/** The parts of a content file that must not go missing in a save: its sections and the case studies' names. */
export const shape = (v: { cases?: { slug: string }[] } | null) => JSON.stringify([Object.keys(v ?? {}).sort(), v?.cases?.map((c) => c?.slug).sort()])
/** Makes the case-study pages again from the content. */
const build = () => promisify(execFile)(process.execPath, [path.join(root, 'scripts/build-case-studies.mjs')])
/** A safe upload file name (lowercase, dashes, image extension), or null. */
export function uploadName(name: string | null) {
  if (!name) return null
  const ext = path.extname(name).toLowerCase()
  const base = path.basename(name, path.extname(name)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return base && IMAGE_EXT.has(ext) ? `${base}${ext}` : null
}
/** Same-origin check: a page on another site must not be able to write files through the dev server. */
export function sameOrigin(origin: string | undefined, host: string | undefined) {
  if (!origin) return true // not a browser cross-site request
  try { return new URL(origin).host === host } catch { return false }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function body(req: IncomingMessage, limit: number) {
  return new Promise<Buffer>((ok, fail) => {
    const parts: Buffer[] = []; let n = 0
    req.on('data', (c: Buffer) => { n += c.length; if (n > limit) { fail(new Error('too large')); req.destroy() } else parts.push(c) })
    req.on('end', () => ok(Buffer.concat(parts))); req.on('error', fail)
  })
}
function send(res: ServerResponse, code: number, data: unknown, type = 'application/json') {
  res.statusCode = code; res.setHeader('Content-Type', type); res.setHeader('Cache-Control', 'no-store')
  res.end(type === 'application/json' ? JSON.stringify(data) : (data as string))
}

export default function cms(): Plugin {
  return {
    name: 'local-cms',
    // the document title and description come from the content too (dev and build)
    transformIndexHtml(html, ctx) {
      if (ctx.path.startsWith('/__cms')) return html // the editor keeps its own title
      const { meta } = JSON.parse(fs.readFileSync(CONTENT, 'utf8'))
      return html
        .replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`)
        .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*"/g, `$1${esc(meta.description)}"`)
        .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(meta.title)}"`)
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://x')
        if (!url.pathname.startsWith('/__cms')) return next()
        if (!sameOrigin(req.headers.origin, req.headers.host)) return send(res, 403, { error: 'cross-origin request refused' })
        const write = req.method !== 'GET'
        if (write && req.headers['x-cms'] !== '1') return send(res, 403, { error: 'missing x-cms header' })
        try {
          if (url.pathname === '/__cms' || url.pathname === '/__cms/') {
            const html = await server.transformIndexHtml(url.pathname, fs.readFileSync(path.join(root, 'cms/admin.html'), 'utf8'))
            return send(res, 200, html, 'text/html; charset=utf-8')
          }
          if (url.pathname === '/__cms/api/content') {
            const files = [CONTENT, ...fs.readdirSync(CASES).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(CASES, f))]
            const old = files.map((f) => fs.readFileSync(f, 'utf8')), [site, ...rest] = old.map((t) => JSON.parse(t))
            const slug = (i: number) => path.basename(files[i + 1], '.json')
            const studies = { cases: rest.map((c, i) => ({ slug: slug(i), ...c })) }
            if (!write) return send(res, 200, { site: { ...site, links: { ...site.links, resume: site.links.resume ?? '' } }, studies }) // Pages CMS drops the key when it is empty
            const next = JSON.parse((await body(req, 5_000_000)).toString('utf8'))
            // keep the shape the site expects: the same sections and the same case studies, no stray ones
            if (shape(next?.site) !== shape(site) || shape(next?.studies) !== shape(studies)) return send(res, 400, { error: 'sections or case studies are missing' })
            const put = (texts: string[]) => files.forEach((f, i) => { if (fs.readFileSync(f, 'utf8') !== texts[i]) fs.writeFileSync(f, texts[i]) })
            put([next.site, ...rest.map((_, i) => ({ ...next.studies.cases.find((c: { slug: string }) => c.slug === slug(i)), slug: undefined }))].map((v) => JSON.stringify(v, null, 2) + '\n'))
            try { await build() } catch (e) { put(old); await build(); throw e } // never leave the site half saved
            return send(res, 200, { ok: true })
          }
          if (url.pathname === '/__cms/api/upload' && write) {
            const name = uploadName(url.searchParams.get('name'))
            if (!name) return send(res, 400, { error: 'images only: png, jpg, webp, gif, svg, avif' })
            const data = await body(req, MAX_UPLOAD)
            fs.mkdirSync(UPLOADS, { recursive: true })
            let out = name, k = 1
            while (fs.existsSync(path.join(UPLOADS, out))) out = name.replace(/(\.[a-z]+)$/, `-${k++}$1`) // never overwrite
            fs.writeFileSync(path.join(UPLOADS, out), data)
            return send(res, 200, { path: `/uploads/${out}` })
          }
          return send(res, 404, { error: 'not found' })
        } catch (e) {
          return send(res, 400, { error: (e as Error).message })
        }
      })
    },
  }
}
