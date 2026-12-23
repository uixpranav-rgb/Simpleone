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
| Case studies | words in `case-studies/*.json`, look in `public/work/case.css` |
| Editors | `.pages.yml` (Pages CMS), `cms/` (local) |

## The hero

The drawing in `public/hero/think.webp` writes itself onto the page like a signature. `InkDrawing.tsx` moves a pen along the drawing's own lines, which are stored in `hero-strokes.json`. If the drawing changes, make the lines again:

```bash
pip install pillow numpy scipy scikit-image
python scripts/trace-hero.py
```

A tap on the headline or the drawing moves on to the next sentence in `hero.thoughts`. Keep each to about 22 letters so it fits on a phone. People who ask for reduced motion get the finished drawing at once.

## Editing

There are two ways to change text, links, projects and images. Both write the same files.

- **[Pages CMS](https://app.pagescms.org), from anywhere.** Each save is a commit to this repository. `.pages.yml` describes the fields; a list is saved with only the keys described there, so add a new key to that file as well. Run `git pull` before working on your own computer again.
- **The local editor.** With `npm run dev` running, open `/__cms`. It has a live preview and is not part of the built site. `node scripts/check-cms.ts` tests its file guards.

Case-study parts, projects and jobs can be hidden. Hidden things stay in the content files but are left out of the pages; a hidden project also loses its case-study page. A part with a "still to write" note stays off the page until it has words or a picture.

The case-study pages are made from `case-studies/` on every `npm run dev` and `npm run build`, so they are not stored here. `npm run pages` makes them by hand.

## Fonts

[Switzer](https://www.fontshare.com/fonts/switzer) loads from Fontshare and [Sometype Mono](https://fonts.google.com/specimen/Sometype+Mono) from Google Fonts. No font files are stored here.
