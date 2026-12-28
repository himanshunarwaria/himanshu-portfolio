# Kinetic portfolio

Updated 24 December 2026. Replaces the September 2026 editorial homepage; the content model, routes, palette and typefaces are unchanged.

## Diagnosis and result

The editorial homepage was accurate and quiet, and read as a static document: still screenshots, text-led sections, no movement except hover states. For someone whose work is websites, brand creative and film, the page did not show any of the three in motion.

The homepage now demonstrates the work instead of describing it. The sequence is: hero, work ribbon, films, four website scenes, brand creative rail, services, how a project runs, about, notebook, contact. The off-white, ink and lime palette, Outfit / Playfair Display / Space Mono, the real portraits and every existing claim are kept. No price, availability, turnaround or outcome was added.

## What moves, and why

- **Hero stage.** A 14-second sequence replays NAFUME from brief to wireframe, design, code and the live storefront, then holds and rewinds. It can be paused, scrubbed by pointer or keyboard (it is a `role="slider"`; arrow keys pause it), or jumped to a stage. The brief lines come from the NAFUME case study. The wireframe and code are a reconstruction and the caption says so; the last frame is a capture of the real site.
- **Work ribbon.** Sixteen pieces of real work drift under the hero, speed up with scrolling, pause on hover and can be dragged. It is decorative (`aria-hidden`); every piece is reachable from the sections below.
- **Website scenes.** The four live sites are full-width scenes in each site's own palette. A tall capture of the real site scrolls inside a browser frame as the page scrolls. On screens at least 961px wide and 620px tall the scenes stack as a sticky deck. This replaces the old secondary-screen controls.
- **Brand creative rail.** Social Media, Listing and Ads share one horizontal rail with filters, arrow buttons, mouse drag with momentum, and native touch scrolling. Websites are no longer a filter because they have the scenes; `?work=websites` scrolls to them.
- **Films.** The section opens like a curtain. Each poster plays a short silent loop while it is on screen. The full film still loads only after a play action, in the same native dialog as before.
- **Concept films first.** Thirteen concept films (added 27 December 2026) open the Films section, which since that day comes straight after the hero: the four of "Home, in four films" as large cards (`"series": "home"`), then nine more as a strip (`"series": "more"`). Each exists wide and tall in `videos/home-films/` or `videos/motion-films/` (H.264, 60 fps; wide 1080p, except The roof leaks at 900p, tall 720p; nearly all under 3 Mbps, so they play without stopping on mobile data), with posters in the matching `images/` folder. The homepage dialog plays the wide cut on landscape screens and the tall cut otherwise. The homepage text comes from the film entries in `content/portfolio.json`; the Video Editing page has its own (see below). "Count the bounces" has no preview, and its text must not explain it: the film only works on people who do not know what is coming.
- **About and contact.** The portrait changes with pointer position or taps, the paragraph comes into focus as it is read, the four figures count up once, and past brands run as a marquee. Contact opens with the chess portrait and "Your move."
- **Everywhere.** Headings rise word by word, blocks rise in as they are reached, a lime rule in the header shows reading progress, and a small label follows the pointer over things that open, play or drag. The system cursor is never hidden.
- **Other pages.** `scripts/site-motion.mjs` adds the same layer to every page outside AI-FILM: cross-page transitions, automatic reveals for blocks below the fold, and a reading-progress rule on long pages.

## Rules the motion follows

- Every animated property has a CSS default equal to the finished state. Without JavaScript the page is complete and static. If `motion.js` fails to load, a failsafe shows everything after 2.5 seconds.
- `prefers-reduced-motion: reduce` turns the layer off: no sequence, no previews, no marquees, no reveals. The hero keeps its stage buttons so each frame can still be viewed.
- Save-Data or a 2G connection keeps the motion and skips extra media (film previews, the hero's tall capture, the portrait frames).
- Only `transform`, `opacity` and `clip-path` are animated. One `requestAnimationFrame` loop runs, and only while something on screen needs it. There is no animation library, canvas or WebGL.
- Existing behaviour is kept: filter, scroll and focus restore when returning from a case study; the dialog closes on Escape, returns focus and releases media; the contact form, saved draft, project-type buttons and Copy email work as before.

## The Video Editing page

`scripts/build-video-editing.mjs` writes `video-editing.html` and `hi/video-editing.html` from `content/video-editing.json` (run it after `build-seo-pages.mjs`, before `refresh-search-assets.mjs`). `styles/video-editor.css` and `scripts/video-editor.js` belong to these two pages only.

- **Prices** live once, in `prices.en` (USD) and `prices.hi` (INR). Text uses them as `{short}`, `{explainer}`, `{round}` and so on, and the structured data uses the same numbers. It is one price worldwide: change both currencies together. `seo-checks.mjs` accepts a price in the markup only when the same number is visible on that page.
- **YouTube view counts** carry the date they were counted. Update the figures, the date line and both languages together.
- **Videos** are described once in `videos` and placed by name in each language's groups. A row mixes tall and wide videos at one height, so its layout name says the order: `ttw`, `wtt`, `twt`, `ww`. `published` is only filled in when the first publication date is known; it decides which videos get structured data.
- **Subtitles**: a file at `videos/subtitles/<video file name>.en.vtt` is picked up by itself and shown on the English page.
- **The showreel** is silent and loads after the page, never by itself for reduced motion, Save-Data or slow connections. New reel, new file name: `/videos/` is cached for 7 days.
- The homepage links to `#home-films` and `#more-films`; keep both ids.
- `content/services.json` keeps only this service's card text and date (`"page"` names the generator).

## The blog

`scripts/build-blog.mjs` writes `blog/` from `content/blog.json` and one text file per article in `content/blog/`. Newest articles go first in the JSON. `content/blog/PLAYBOOK.md` says how articles are researched, written and checked; `content/blog/TOPICS.md` is the plan. The site-wide footer and the homepage "From the notebook" links are typed by hand in `site-footer.mjs` and `build-portfolio.mjs`.

- **Prices** in an article are written `{{price:short}}` and filled in from `content/video-editing.json`, so rebuild the blog after a price change.
- **Structured data** is built from the entry; the six articles from April 2026 carry their own `schema`. Questions marked `faq-q` and `faq-a` become FAQ data by themselves.
- **Share images**: `node scripts/build-blog-cards.mjs` makes the missing ones in `images/blog/` (needs Chrome).
- **Check** before publishing: `node scripts/check-blog.mjs <slug>`.

## Source files and regeneration

`content/portfolio.json` remains the source for categories, projects, galleries and films. A project marked `"homepage": false` appears on its category page but not in the homepage rail. `content/case-studies.json` supplies each website scene's role and build line. Only use verified assets and project claims when extending either.

`scripts/build-portfolio.mjs` generates the homepage body, preserving the head metadata and shared navigation. `styles/portfolio.css` and `scripts/portfolio.js` are the homepage's own layout and behaviour. `styles/motion.css` and `scripts/motion.js` are the shared layer used by every page (`window.HNMotion`). `scripts/project-worlds.js` still handles navigation and the enquiry workflow.

`scripts/build-motion-media.mjs` makes the derived media with ffmpeg: three silent preview loops in `AI-FILM/assets/previews/`, ribbon tiles in `images/ribbon/`, portrait frames in `images/hero/faces/`, the two resting portraits, and the cropped tops in `images/web/scroll/`. It writes sizes to `content/motion-media.json`, which the generator reads. The four tall captures in `images/web/scroll/` (`<site>.webp` and `<site>-720.webp`) are screenshots of the live sites taken by hand; re-capture them when a site changes.

Identity and current employment are sourced from `scripts/seo-config.mjs`. Service content remains in `content/services.json`. Generated HTML is committed and served directly by Vercel, with no framework or runtime build dependency.

`scripts/analytics.mjs` holds the Vercel Web Analytics tag and `scripts/site-motion.mjs` the motion layer tags. `refresh-search-assets.mjs` adds both to any page that lacks them, so it must run last.

`scripts/site-fonts.mjs` holds the font tags. Outfit, Playfair Display and Space Mono are served from `fonts/` through `styles/fonts.css` (AI-FILM keeps its own two families under `AI-FILM/assets/`), and each page family preloads only the faces its first screen draws. Generators print the tags and `refresh-search-assets.mjs` applies them to hand-maintained pages; `audit-seo.mjs` fails any page that loads Google Fonts again. Three things follow:

- Set text widths in `em` or `rem`, never `ch`. A `ch` width follows whichever font is on screen, so the column changes width while a fallback font shows and the page reflows when the real one arrives.
- A font weight written in CSS is now the weight that renders, because every weight of Outfit and upright Playfair Display is available. Under Google Fonts a page only had the weights its link requested, and anything else was drawn at the nearest one.
- Font files are cached for a year. Add a changed font under a new file name and point `fonts.css` at it; do not overwrite a file in place.

Run in this order after editing source content:

```powershell
node scripts/build-motion-media.mjs   # only when films, portraits or ribbon sources change
node scripts/build-portfolio.mjs
node scripts/build-seo-pages.mjs
node scripts/build-video-editing.mjs
node scripts/refresh-search-assets.mjs
node scripts/audit-seo.mjs --check --report artifacts/kinetic/seo-report.json
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-portfolio.ps1
```

## Verification and limits

Headless Chrome checks at 390px, 820px and 1440px cover: the hero sequence at each stage, stage buttons and keyboard scrubbing, rail filters, arrows and deep links, silent previews starting and pausing, film and gallery dialogs with Escape and focus return, the mobile menu, a complete page with JavaScript disabled, and a complete static page under reduced motion. Eight inner pages were scrolled end to end to confirm nothing stays hidden.

`validate-portfolio.ps1` changed with the design. It still forbids canvas and still requires the film player to load only after a play action. It no longer forbids all homepage video: it caps each silent preview at 400 KB and the set at 1 MB. The old `class="cursor"` test is replaced by a check that no stylesheet hides the system cursor. It adds a 2 MB ceiling for media loaded on demand and checks that every page outside AI-FILM carries the motion layer. The 3 MB budget for files referenced in markup is unchanged.

Current figures (27 December 2026): 2.94 MB referenced in markup, against the 3 MB check in `validate-portfolio.ps1`, and about 1.9 MB loadable on demand, against its 2 MB check. These are file sizes, not a measured first-load transfer or a field performance score. The three client film posters on the homepage are WebP copies of the JPEGs, which paid for the four new ones.

Not verified: physical-device Safari and Android, real touch dragging, field Core Web Vitals, and cross-page transitions in browsers other than Chrome (they fall back to ordinary navigation where unsupported). Web3Forms blocks automated clients, so real delivery has to be tested by hand from a normal browser. Search metadata, canonical URLs, schema and crawlable content are preserved; search or AI placement is not guaranteed.
