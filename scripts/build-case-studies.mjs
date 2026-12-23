// Builds one static case-study page per project from case-studies/content.json into public/work/<slug>.html.
// Each page is standalone and always light: title and facts side by side, a big cover panel, then a contents list that stays
// in view beside one column of text and framed screens. usage: node scripts/build-case-studies.mjs
//
// Content convention: any text or media field is either a plain string (real content) or {"draft": "..."}
// (shown as a visible Draft note until replaced). Media fields may also be {"image": "/path", "alt": "..."}.
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
// Intrinsic size of a png / jpeg / webp under public/, or null (then the img gets no width/height)
function imageSize(src) {
  let b
  try { b = fs.readFileSync(path.join(root, 'public', src)) } catch { return null }
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)]
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const k = b.toString('ascii', 12, 16)
    if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
    if (k === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1] }
    if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
    return null
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xff) { i++; continue }
      const m = b[i + 1]
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]
      i += 2 + b.readUInt16BE(i + 2)
    }
  }
  return null
}

// Anything marked "hidden": true (the editor's Shown / Hidden switch) is left out, and so is an area whose parts are all hidden.
const off = (v) => v?.hidden || ['items', 'rows', 'blocks'].some((k) => v?.[k]?.length === 0)
const shown = (v) => Array.isArray(v) ? v.map(shown).filter((x) => !off(x))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => !x?.hidden).map(([k, x]) => [k, shown(x)])) : v
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'))

const data = shown(read('case-studies/content.json'))
const out = path.join(root, 'public/work')
fs.mkdirSync(out, { recursive: true })

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const isDraft = (v) => v && typeof v === 'object' && 'draft' in v
const draftNote = (s, cls = '') => `<span class="draft ${cls}"><span class="draft__tag">Draft</span>${esc(String(s).replace(/(\w)'(\w)/g, '$1\u2019$2'))}</span>`
// text field -> inline html (real text or draft note)
// visible copy: typographic quotes, and a list instead of a middle-dot-joined string (Hallmark 63, F1)
const prose = (s) => String(s).replace(/ · /g, ', ').replace(/\bre-architect/gi, 'rearchitect').replace(/([A-Za-z0-9])-(?=[A-Za-z])/g, '$1 ').replace(/(\w)'(\w)/g, '$1\u2019$2').replace(/(^|[\s(])'/g, '$1\u2018').replace(/'/g, '\u2019').replace(/(^|[\s(])"/g, '$1\u201c').replace(/"/g, '\u201d')
const T = (v, cls = '') => (v == null ? '' : isDraft(v) ? draftNote(v.draft, cls) : esc(prose(v)))
const P = (v, cls = 'body') => (v == null ? '' : `<p class="${cls}">${T(v)}</p>`)

// Abstract cover art per project (inline SVG), so no borrowed imagery is needed.
const motifs = {
  bubbles: () => `<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice">${[[12, 40, 7], [24, 20, 4], [33, 48, 3], [46, 30, 10], [60, 14, 5], [68, 44, 7], [80, 24, 8], [90, 50, 4], [52, 54, 2.5], [8, 14, 2.5]].map(([x, y, r], i) => `<g class="m-float" style="--d:${i * 0.5}s"><circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" fill-opacity=".08" stroke="currentColor" stroke-width=".3" stroke-opacity=".6"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.38}" r="${r * 0.16}" fill="currentColor" opacity=".45"/></g>`).join('')}</svg>`,
  pitch: () => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width=".45" stroke-opacity=".7">${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 20}" y="0" width="10" height="100" fill="currentColor" fill-opacity=".05" stroke="none"/>`).join('')}<rect x="10" y="10" width="140" height="80"/><line x1="80" y1="10" x2="80" y2="90"/><circle cx="80" cy="50" r="13"/><rect x="10" y="30" width="20" height="40"/><rect x="130" y="30" width="20" height="40"/><g class="m-float"><rect x="110" y="16" width="16" height="10" rx="2" fill="currentColor" fill-opacity=".25" stroke="none"/><text x="118" y="23.4" font-size="6" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif" font-weight="600">P</text></g></svg>`,
  blueprint: () => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width=".35">${Array.from({ length: 17 }, (_, i) => `<line x1="${i * 10}" y1="0" x2="${i * 10}" y2="100" stroke-opacity=".16"/>`).join('')}${Array.from({ length: 11 }, (_, i) => `<line x1="0" y1="${i * 10}" x2="160" y2="${i * 10}" stroke-opacity=".16"/>`).join('')}<g stroke-opacity=".75"><rect x="20" y="40" width="22" height="14" rx="2"/><rect x="57" y="40" width="22" height="14" rx="2"/><rect x="94" y="40" width="22" height="14" rx="2"/><rect x="131" y="40" width="22" height="14" rx="2"/><path d="M42 47h15M79 47h15M116 47h15" stroke-dasharray="1.5 1.5"/><circle class="m-spin" cx="31" cy="76" r="9" stroke-dasharray="3 2"/><circle cx="31" cy="76" r="4"/></g></svg>`,
  reward: () => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width=".5"><g class="m-float"><path d="M46 28h68a4 4 0 0 1 4 4v10a8 8 0 0 0 0 16v10a4 4 0 0 1-4 4H46a4 4 0 0 1-4-4V58a8 8 0 0 0 0-16V32a4 4 0 0 1 4-4Z" fill="currentColor" fill-opacity=".1" stroke-opacity=".85"/><line x1="94" y1="31" x2="94" y2="69" stroke-dasharray="2 2" stroke-opacity=".6"/><text x="68" y="55" font-size="15" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif" font-weight="600">30%</text><circle cx="106" cy="50" r="6" stroke-opacity=".7"/><path d="m103.5 50 2 2 3.5-4" stroke-opacity=".9"/></g>${[[24, 24, 3], [136, 22, 4], [30, 78, 5], [132, 80, 3], [18, 50, 2]].map(([x, y, r], i) => `<circle class="m-float" style="--d:${i * 0.6}s" cx="${x}" cy="${y}" r="${r}" stroke-opacity=".45"/>`).join('')}</svg>`,
  phone: () => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width=".5"><g class="m-float" stroke-opacity=".8"><rect x="64" y="12" width="32" height="64" rx="6"/><rect x="74" y="15" width="12" height="2.6" rx="1.3" fill="currentColor" fill-opacity=".5" stroke="none"/><rect x="68" y="24" width="24" height="12" rx="2" fill="currentColor" fill-opacity=".2" stroke="none"/><rect x="68" y="39" width="11" height="11" rx="2"/><rect x="81" y="39" width="11" height="11" rx="2"/><rect x="68" y="53" width="24" height="4" rx="2"/><rect x="68" y="60" width="16" height="4" rx="2"/></g><circle cx="30" cy="70" r="10" stroke-opacity=".35"/><circle cx="130" cy="30" r="14" stroke-opacity=".35"/></svg>`,
}

// Media panel: real image, or a placeholder showing the project's motif + a draft note.
function media(m, c, cls = '') {
  if (!m) return ''
  if (m.embed) return `<figure class="media media--embed ${cls}"><div class="embed"><iframe src="${esc(m.embed)}" title="${esc(m.title || 'Interactive prototype')}" loading="lazy" allow="clipboard-write; autoplay"></iframe></div>${m.caption ? `<figcaption>${T(m.caption)}</figcaption>` : ''}</figure>`
  const wh = m.image ? imageSize(m.image) : null
  const img = `<img src="${esc(m.image)}" alt="${esc(m.alt || '')}"${wh ? ` width="${wh[0]}" height="${wh[1]}"` : ''}${m.eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`
  // scroll: very tall screens scroll inside a frame instead of filling the page
  const inner = m.image ? (m.scroll ? `<div class="scroll" tabindex="0" aria-label="${esc(m.alt || 'Screen')}, scrollable">${img}</div>` : img) : `<div class="ph">${motifs[c.theme.motif]().replace('<svg ', '<svg aria-hidden="true" ')}${isDraft(m) ? draftNote(m.draft) : ''}</div>`
  // bleed: the project's pictures bring their own backdrop, so they fill the panel; phone: a tall narrow screen; small: a single card
  const kind = `${c.theme.bleed ? ' media--bleed' : ''}${!wh || wh[0] > 800 ? '' : wh[1] / wh[0] > 1.5 ? ' media--phone' : ' media--small'}`
  return `<figure class="media ${cls}${kind}${m.tone ? ` media--${m.tone}` : ''}${m.fit ? ' media--fit' : ''}">${inner}${m.caption ? `<figcaption>${T(m.caption)}</figcaption>` : ''}</figure>`
}

// An UPPERCASE label and a headline open each section; later headings are subsections.
const H = (lvl, v, cls = '') => `<h${lvl}${cls ? ` class="${cls}"` : ''}>${T(v)}</h${lvl}>`
const blocks = {
  intro: (b, c, x) => `${H(x.first ? 2 : 3, b.heading)}${P(b.body)}`,
  heading: (b, c, x) => `${H(x.first ? 2 : 3, b.heading)}${P(b.body)}`,
  text: (b) => P(b.body),
  media: (b, c) => media(b.media, c),
  hmw: (b) => `<p class="hmw"><span>How might we</span>${T(b.question)}</p>`,
  goals: (b) => `${b.label ? H(3, b.label) : ''}<dl class="pairs">${b.items.map((g) => `<div><dt>${T(g.title)}</dt><dd>${T(g.body)}</dd></div>`).join('')}</dl>`,
  split: (b, c) => b.rows.map((r) => `<div class="sub">${r.label ? `<p class="kicker">${T(r.label)}</p>` : ''}${H(3, r.heading)}${P(r.body)}</div>${media(r.media, c)}`).join(''),
  proscons: (b, c) => `<ul class="pros">${(b.pros || []).map((x) => `<li><b>Pro:</b> ${T(x)}</li>`).join('')}</ul>${media(b.media, c)}<ul class="cons">${(b.cons || []).map((x) => `<li><b>Con:</b> ${T(x)}</li>`).join('')}</ul>`,
  steps: (b) => `<ol class="steps">${b.items.map((x) => `<li>${H(3, x.title)}${P(x.body)}</li>`).join('')}</ol>`,
  solutions: (b, c) => b.items.map((x, n) => `<div class="sub"><p class="kicker">${String(n + 1).padStart(2, '0')}${x.where ? ` · ${T(x.where)}` : ''}</p>${H(3, x.title)}${P(x.body)}</div>${media(x.media, c)}`).join(''),
  beforeafter: (b, c) => `<div class="ba"><div><p class="kicker">Before</p>${media(b.before, c)}</div><div><p class="kicker">After</p>${media(b.after, c)}</div></div>`,
  gallery: (b, c) => `${b.label ? `<p class="kicker">${T(b.label)}</p>` : ''}<div class="gallery gallery--${b.cols || 3}${b.wide ? '' : ' gallery--phones'}">${b.items.map((m) => media(m, c)).join('')}</div>`,
  quote: (b) => `<blockquote class="quote"><p>${T(b.text)}</p>${b.source ? `<cite>${T(b.source)}</cite>` : ''}</blockquote>`,
  metrics: (b) => `<div class="stats">${b.items.map((m) => `<div><p class="kicker">${T(m.eyebrow)}</p><p>${T(m.text)}</p></div>`).join('')}</div>`,
  learnings: (b) => `${H(3, 'What I learned')}<ol class="steps steps--learn">${b.items.map((l) => `<li>${H(3, l.title)}${P(l.body)}</li>`).join('')}</ol>`,
}

function renderSection(s, c) {
  // the label is the first heading's eyebrow when it has one, else the section's nav name
  const lead = s.blocks.find((b) => b.type === 'heading' || b.type === 'intro')
  const label = (lead && lead.eyebrow) || s.nav
  let first = true
  const body = s.blocks.map((b) => {
    const html = blocks[b.type](b, c, { first: first && (b.type === 'heading' || b.type === 'intro') })
    if (b.type === 'heading' || b.type === 'intro') first = false
    return html
  }).join('\n')
  return `<section class="sec reveal" id="${esc(s.id)}"><p class="label">${T(label)}</p>${body}</section>`
}

// Pranav's own links for the footer (from the landing page content), and each project's card art
const allProjects = read('src/content/site.json').projects
const site = shown(read('src/content/site.json'))
// a hidden project has no page and is not suggested on the others
data.cases = data.cases.filter((c) => {
  const file = `/work/${c.slug}.html`
  if (!allProjects.some((p) => p.href === file && p.hidden)) return true
  fs.rmSync(path.join(root, 'public', file), { force: true })
  return false
})
const project = (c) => site.projects.find((x) => x.href === `/work/${c.slug}.html`)
const card = (c) => {
  const p = project(c)
  const art = p ? `<span class="card__art" data-frame="${esc(p.cover.frame)}" style="background:${esc(p.cover.background)}"><img src="${esc(p.image)}" alt="" loading="lazy"></span>` : ''
  return `<a class="card" href="/work/${esc(c.slug)}.html">${art}<span class="card__title">${esc(p ? p.title : prose(c.title))}</span><span class="card__facts"><span>${esc(c.brand)}</span>${p ? p.context.split(' · ').map((x) => `<b>${esc(x)}</b>`).join('') : ''}</span></a>`
}
const link = ([k, v]) => `<a href="${esc(v)}"${/^https?:/.test(v) ? ' target="_blank" rel="noreferrer"' : ''}>${k}</a>`

data.cases.forEach((c, idx) => {
  const more = data.cases.slice(idx + 1).concat(data.cases.slice(0, idx)).slice(0, 2)
  const t = c.theme
  const toc = c.sections.map((s) => `<li><a href="#${esc(s.id)}">${esc(s.nav)}</a></li>`).join('')
  // Values listed with ' · ' become a short list; single values stay plain text
  const factVal = (v) => typeof v === 'string' && v.includes(' · ') ? v.split(' · ').map((x) => esc(prose(x))).join('<br>') : T(v, 'draft--inline')
  const facts = c.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${factVal(f.value)}</dd></div>`).join('')
  const L = site.links
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(prose(c.title))} | ${esc(data.author)}</title>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'CreativeWork', name: c.title, description: c.summary, author: { '@type': 'Person', name: data.author } }).replace(/</g, '\\u003c')}</script>
<meta name="description" content="${esc(c.summary)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(prose(c.title))}">
<meta property="og:description" content="${esc(c.summary)}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/icon.png" type="image/png">
<link rel="preconnect" href="https://cdn.fontshare.com" crossorigin>
<link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=switzer@400,500,600&amp;display=swap">
<link rel="stylesheet" href="/work/case.css">
<style>:root{--accent:${t.accent};--soft:${t.soft};--deep:${t.deep};--tile:${project(c)?.cover.background || t.soft}}</style>
</head>
<body class="motif-${t.motif}">
<script>document.documentElement.classList.add('js')</script>
<a class="skip-link" href="#main">Skip to content</a>
<header class="bar"><div><a class="signature" href="/" aria-label="${esc(data.author)}, home"></a><p class="bar__clock"><span class="sr">My local time: </span><span id="clock"></span> IST</p></div><nav aria-label="Site"><a href="/#projects">Work</a><a href="/#about">About</a>${L.resume ? `<a href="${esc(L.resume)}" target="_blank" rel="noreferrer">Resume</a>` : ''}${L.email ? `<a href="mailto:${esc(L.email)}">Email</a>` : ''}</nav></header>
<main id="main">
  <header class="head">
    <div><p class="brand">${esc(c.brand)}</p><h1>${esc(prose(c.title))}</h1><p class="lede">${esc(prose(c.summary))}</p></div>
    <dl class="meta">${facts}</dl>
    ${c.cover ? media({ ...c.cover, eager: true }, c, 'cover') : ''}
  </header>
  <div class="case">
  <nav class="toc" aria-label="On this page"><ol>${toc}</ol></nav>
  <div class="case__body">
  ${c.sections.map((s) => renderSection(s, c)).join('\n  ')}
  </div>
  </div>
  ${more.length ? `<section class="more" aria-labelledby="more">
    <h2 id="more">Keep reading</h2>
    <div class="cards">${more.map(card).join('')}</div>
  </section>` : ''}
</main>
<footer class="end">${L.email ? `<a class="end__mail" href="mailto:${esc(L.email)}">${esc(L.email)}</a>` : ''}<div><p>© ${new Date().getFullYear()} ${esc(data.author)}</p><nav aria-label="Footer">${[['Home', '/'], ['Work', '/#projects'], ['About', '/#about'], L.resume && ['Resume', L.resume], L.linkedin && ['LinkedIn', L.linkedin], L.x && ['X', L.x]].filter(Boolean).map(link).join('')}</nav></div></footer>
<script>
(function(){
  var clock=document.getElementById('clock'),f=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'});
  (function tick(){clock.textContent=f.format();setTimeout(tick,10000)})();
  // the contents list marks the section being read: the last one whose top has passed a third of the screen
  var links=[].slice.call(document.querySelectorAll('.toc a')),secs=links.map(function(a){return document.getElementById(a.hash.slice(1))}),strip=document.querySelector('.toc'),now=-1;
  function mark(){
    var i=0;secs.forEach(function(s,k){if(s.getBoundingClientRect().top<innerHeight/3)i=k});
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)i=secs.length-1;
    if(i===now)return;now=i;
    links.forEach(function(a,k){if(k===i)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
    strip.scrollLeft=links[i].offsetLeft-20;
  }
  mark();addEventListener('scroll',mark,{passive:true});addEventListener('resize',mark);
  // sections fade up as they arrive
  var els=document.querySelectorAll('.reveal');
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches){els.forEach(function(e){e.classList.add('in')});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
  els.forEach(function(e){io.observe(e)});
})();
</script>
</body>
</html>
`
  fs.writeFileSync(path.join(out, `${c.slug}.html`), html)
  console.log('wrote', `public/work/${c.slug}.html`)
})
