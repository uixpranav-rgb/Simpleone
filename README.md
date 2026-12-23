# Pranav MP, portfolio

A small portfolio site: one landing page and four case studies. React, TypeScript and Vite, with plain CSS.

## Run it

```bash
npm install
npm run dev      # the site, and the editor at /__cms
npm run build    # type-check and build into dist/
```

## What is where

| Part | Files |
| --- | --- |
| Colours, spacing, page basics | `src/base.css` |
| Landing page sections | `src/components/` (`TopBar`, `Hero`, `WorkGrid`, `About`, `SimpleFooter`, each with its own CSS) |
| Words, links and projects | `src/content/site.json` |
| Case studies | words in `case-studies/content.json`, look in `public/work/case.css` |
| Editor | `cms/` |

## The hero

The drawing in `public/hero/think.webp` writes itself onto the page like a signature. `InkDrawing.tsx` moves a pen along the drawing's own lines, which are stored in `hero-strokes.json`. If the drawing changes, make the lines again:

```bash
pip install pillow numpy scipy scikit-image
python scripts/trace-hero.py
```

A tap on the headline or the drawing moves on to the next sentence in `hero.thoughts`. Keep each to about 22 letters so it fits on a phone. People who ask for reduced motion get the finished drawing at once.

## Editing

With `npm run dev` running, open `/__cms` to change text, links, projects and images. It runs only on your own computer and is not part of the built site. `node scripts/check-cms.ts` tests its file guards.

Each case-study area, project and job has a **Shown / Hidden** button. Hidden things stay in the content files but are left out of the pages; a hidden project also loses its case-study page.

The case-study pages are generated when you save. After changing `case-studies/content.json` by hand, run:

```bash
node scripts/build-case-studies.mjs
```

## Fonts

[Switzer](https://www.fontshare.com/fonts/switzer) loads from Fontshare and [Sometype Mono](https://fonts.google.com/specimen/Sometype+Mono) from Google Fonts. No font files are stored here.
