# Editorial portfolio

Updated 7 September 2026.

## Diagnosis and result

The previous homepage gave its oversized hero and four website projects most of the attention. Social, advertising, and product-listing work lived in separate sections, films were several clicks away, and the service directories repeated similar introductions. The decorative portrait treatment competed with the work.

The homepage now follows one sequence: introduction, selected work, films, four services, personal background and credits, a small notebook section, then contact. The real portrait, off-white and lime palette, and existing typography remain. The verified **Co-founder at Xavik Labs** role links to the team page; earlier brand work remains clearly historical.

## Content and interactions

- Seven initial projects, expandable to twelve. After All, work follows Websites → Social Media → E-commerce → Visual Experiments → Ads across filters, project order, collection links, and footer navigation. Social design and advertising are separate categories; client campaign films remain in Ads and self-initiated scene studies in Visual Experiments. The first matching project is featured; remaining projects form a responsive grid.
- Website cards show real secondary screens with pointer, keyboard, and explicit touch controls. Case studies and live websites have separate labelled links.
- Selected Work uses open captions and larger website screenshots instead of an enclosing featured card. Design previews pair two real pieces from the project gallery. The underlined filters show counts, use a three-column layout on phones, and provide a direct link to the complete collection for the active category. Website preview controls sit below the image so they do not cover the work.
- Design galleries display uncropped artwork. Films open a native modal player with controls and their original aspect ratios. Escape closes the modal, focus returns to its trigger, and closing releases the media immediately.
- Three existing films appear on the homepage. Posters load first; video files are requested only after a play action. Scene studies are labelled separately from client work. The film and clips collections retain their existing URLs and order.
- Filter, scroll, and project focus are restored when returning from a case study. Existing homepage fragment links remain usable.
- Four service groups retain links to all six service pages and representative work. All former “View All Work” links in the four website case studies now accurately read “View all websites.”
- Contact sends the brief to the inbox through Web3Forms (`content/contact-form.json` holds the public access key) and keeps local draft storage. With no key, it opens an email draft instead. Project-type buttons populate the enquiry, and Copy email confirms success or selects the address as a fallback. A sent message appears only after Web3Forms confirms it; every failure keeps the text and offers an email link.
- Interaction timings use 180ms feedback, 240ms changes, and 420ms entrances, with at most 70ms hero staggering. Reduced motion disables animations. Static HTML remains useful if JavaScript is unavailable.

## Source files and regeneration

`content/portfolio.json` contains category order and collection routes, project membership, curated flags, case-study/live URLs, artwork dimensions and descriptions, secondary screens, galleries, and films. The builder groups projects by their earliest matching category, preserving their relative order within each category. Filters and primary collection/footer links share this category source. Only use verified assets and project claims when extending it.

`scripts/build-portfolio.mjs` generates the homepage body, preserving the existing head metadata and shared navigation. `content/contact-form.template` is the form source. `styles/portfolio.css` controls the homepage; `scripts/portfolio.js` provides work/media enhancements. The retained `scripts/project-worlds.js` handles navigation and the existing enquiry workflow.

Identity and current employment are sourced from `scripts/seo-config.mjs`. Service content remains in `content/services.json`. Generated HTML is committed and served directly by Vercel, with no framework or runtime build dependency.

`scripts/analytics.mjs` holds the Vercel Web Analytics tag. Generators print it, `refresh-search-assets.mjs` adds it to hand-maintained pages, and `audit-seo.mjs` reports any page without it.

Run in this order after editing source content:

```powershell
node scripts/build-portfolio.mjs
node scripts/build-seo-pages.mjs
node scripts/refresh-search-assets.mjs
node scripts/audit-seo.mjs --check --report artifacts/editorial/seo-report.json
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-portfolio.ps1
```

The old Project Worlds data and style files are historical assets, no longer loaded by the homepage. Their previous implementation record is retained for context.

## Verification and limits

Chrome interaction checks cover 390px, 768px, and 1440px layouts: categories, secondary screens, artwork navigation, keyboard focus, Escape, actual film playback, immediate cleanup, menu inertness, enquiry validation, saved drafts, clipboard success/failure, and case-study return state. Additional checks cover a complete static homepage with JavaScript disabled, reduced motion, and Selected Work appearing at the 1280×720 and 1440×800 laptop fold.

The local SEO audit covers 76 HTML documents and 71 indexable sitemap URLs. Repository validation checks local routes, anchors, metadata-related structure, image dimensions, the real media catalog, and a conservative 3MB homepage asset budget. The homepage references approximately 2.23MB of local rendering assets, including lazy images; this is not a measured first-load transfer or a field performance score.

Screenshots and browser reports are in the ignored `artifacts/editorial/` directory. The browser checks use desktop Chrome viewport emulation; physical-device Safari testing and field Core Web Vitals are outside this verification.

No standalone showreel was identified, so individual films keep their own titles. Existing video encodes are reused and may be large, but they never download automatically. Web3Forms blocks automated clients, so real delivery has to be tested by hand from a normal browser. Existing search metadata, canonical URLs, profile/service schema, and crawlable content are preserved; search or AI placement is not guaranteed.
