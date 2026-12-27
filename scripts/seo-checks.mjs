// Focused regression checks that audit-seo.mjs did not previously cover.
//
// Each check exists because it guards a failure that would be invisible in review and
// expensive to notice late: a link to a page that no longer exists, an indexing rule
// changed by accident, structured data that is well-formed JSON but wrong, a sitemap
// date that says "today" because a script ran rather than because anything changed.
//
// Nothing here rewrites the site. These checks only report. In particular they never
// modify robots.txt or any robots meta tag: indexing exclusions are deliberate choices
// and a drift report asks a human, it does not "fix" anything.
import fs from 'node:fs';
import path from 'node:path';

const ASSET_EXTENSIONS = /\.(?:png|jpe?g|webp|gif|svg|avif|mp4|webm|pdf|zip|txt|xml|json|ico|css|js|woff2?)$/i;

// Types that carry a real risk of being marked up with things that were never true.
const FABRICATION_FIELDS = ['aggregateRating', 'review', 'reviewCount', 'ratingValue', 'offers', 'price', 'priceRange'];

const REQUIRED_PROPERTIES = {
  BlogPosting: ['headline', 'datePublished', 'author'],
  Article: ['headline', 'datePublished', 'author'],
  NewsArticle: ['headline', 'datePublished', 'author'],
  VideoObject: ['name', 'description', 'thumbnailUrl', 'uploadDate'],
  BreadcrumbList: ['itemListElement'],
  CollectionPage: ['name'],
  CreativeWork: ['name'],
  Service: ['name'],
  FAQPage: ['mainEntity']
};

// A price is allowed in the markup when the visitor can read the same amount, in the same currency.
const PRICE_FIELDS = ['price', 'minPrice', 'maxPrice'];
const CURRENCY_SIGNS = { USD: '\\$', INR: '₹', EUR: '€', GBP: '£' };
const showsPrice = (text, value, currency) => CURRENCY_SIGNS[currency]
  && new RegExp(CURRENCY_SIGNS[currency] + '\\s?' + value + '(?!\\d|\\.\\d)').test(text.replace(/(\d),(?=\d)/g, '$1'));

const stripMarkup = html => html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ');

const decodeEntities = value => String(value)
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&nbsp;|&#160;/g, ' ')
  .replace(/&mdash;/g, '—')
  .replace(/&ndash;/g, '–');

// Comparing prose across markup boundaries needs the whitespace and punctuation
// differences flattened, or every check reports a false mismatch.
const normalise = value => decodeEntities(value)
  .replace(/[‘’]/g, "'")
  .replace(/[“”]/g, '"')
  .replace(/[–—]/g, '-')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();

const collectNodes = value => {
  const nodes = [];
  const visit = node => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (node['@type']) nodes.push(node);
    Object.values(node).forEach(visit);
  };
  visit(value);
  return nodes;
};

const typeOf = node => Array.isArray(node['@type']) ? node['@type'][0] : node['@type'];

// Resolves an internal URL to the file that would actually serve it.
function resolveTarget(root, pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\//, '');
  const candidates = !relative || relative.endsWith('/')
    ? [relative + 'index.html']
    : [relative, relative + '.html', relative + '/index.html'];
  for (const candidate of candidates) {
    const full = path.join(root, candidate);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) return candidate;
  }
  return null;
}

export function runExtraChecks({ pages, root, origin, canonicalPath, issue }) {
  const host = new URL(origin).hostname;
  const isInternalHost = hostname => hostname === host || hostname === host.replace(/^www\./, '');
  const byRoute = new Map(pages.map(page => [page.route, page]));

  // ---------------------------------------------------------------- dead links
  // audit-seo.mjs validated the #fragment but only when the destination page
  // already existed, so a link to a deleted page passed silently.
  for (const page of pages) {
    const base = origin + '/' + (page.route === 'index.html' ? '' : page.route);
    const reported = new Set();
    for (const href of page.hrefs) {
      if (/^(mailto:|tel:|javascript:|data:|#)/i.test(href)) continue;
      let url;
      try { url = new URL(decodeEntities(href), base); } catch { continue; }
      if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
      if (!isInternalHost(url.hostname)) continue;
      if (reported.has(url.pathname)) continue;

      const target = resolveTarget(root, url.pathname);
      if (!target) {
        reported.add(url.pathname);
        issue(page.route, 'internal-link-dead', `Link target does not exist: ${url.pathname}`);
        continue;
      }
      // A link that bypasses the canonical form teaches crawlers a second URL for one page.
      if (target.endsWith('.html') && byRoute.has(target)) {
        const canonicalHref = canonicalPath(target);
        if (url.pathname !== canonicalHref && !ASSET_EXTENSIONS.test(url.pathname)) {
          reported.add(url.pathname);
          issue(page.route, 'link-noncanonical', `Links to ${url.pathname}; canonical form is ${canonicalHref}`);
        }
      }
    }
  }

  // -------------------------------------------------------------------- images
  for (const page of pages) {
    for (const match of page.html.matchAll(/<img\b[^>]*>/gi)) {
      const tag = match[0];
      const src = (tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1];
      if (!src || /^(data:|https?:)/i.test(src)) continue;
      const resolved = path.join(root, path.dirname(page.route), decodeURIComponent(src));
      if (!fs.existsSync(resolved)) {
        issue(page.route, 'image-missing', `<img src> not found on disk: ${src}`);
        continue;
      }
      // Missing intrinsic size is the most common cause of layout shift.
      if (!/\bwidth\s*=/.test(tag) || !/\bheight\s*=/.test(tag)) {
        issue(page.route, 'image-dimensions', `<img> without width/height: ${src}`);
      }
    }
    // A <source> that points at nothing silently falls back, hiding the mistake.
    for (const match of page.html.matchAll(/<source\b[^>]*>/gi)) {
      const srcset = (match[0].match(/\bsrcset\s*=\s*["']([^"']+)["']/i) || [])[1];
      if (!srcset) continue;
      for (const entry of srcset.split(',')) {
        const url = entry.trim().split(/\s+/)[0];
        if (!url || /^(data:|https?:)/i.test(url)) continue;
        if (!fs.existsSync(path.join(root, path.dirname(page.route), decodeURIComponent(url)))) {
          issue(page.route, 'source-missing', `<source srcset> not found on disk: ${url}`);
        }
      }
    }
  }

  // --------------------------------------------------------- structured data
  const personIds = new Map();
  const websiteIds = new Map();

  for (const page of pages) {
    const visible = normalise(stripMarkup(page.html));
    for (const match of page.html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      let data;
      try { data = JSON.parse(match[1]); } catch { continue; } // audit-seo.mjs already reports the parse failure
      for (const node of collectNodes(data['@graph'] || data)) {
        const type = typeOf(node);

        const required = REQUIRED_PROPERTIES[type];
        if (required) {
          for (const key of required) {
            if (node[key] === undefined || node[key] === null || node[key] === '') {
              issue(page.route, 'schema-required', `${type} is missing ${key}`);
            }
          }
        }

        // Ratings, reviews and prices must describe something real. Flag them for a
        // human rather than assuming any given instance is legitimate.
        for (const field of new Set([...FABRICATION_FIELDS, ...PRICE_FIELDS])) {
          if (PRICE_FIELDS.includes(field) && /^\d+(?:\.\d+)?$/.test(String(node[field])) && showsPrice(visible, node[field], node.priceCurrency)) continue;
          if (node[field] !== undefined) {
            issue(page.route, 'schema-unverifiable', `${type}.${field} asserts a rating, review or price - confirm it is real and visible on the page`);
          }
        }

        // A headline the page does not actually show is a mismatch Google may penalise.
        if (node.headline && !visible.includes(normalise(node.headline).slice(0, 40))) {
          issue(page.route, 'schema-headline', `${type}.headline is not present in the visible text`);
        }

        if (type === 'BreadcrumbList' && Array.isArray(node.itemListElement)) {
          for (const item of node.itemListElement) {
            const name = item && (item.name || (item.item && item.item.name));
            if (name && !visible.includes(normalise(name))) {
              issue(page.route, 'schema-breadcrumb', `Breadcrumb "${name}" is not visible on the page`);
            }
          }
        }

        // Google requires FAQ markup to match the Q&A a visitor can actually read.
        if (type === 'FAQPage' && Array.isArray(node.mainEntity)) {
          for (const question of node.mainEntity) {
            if (!question || !question.name) continue;
            if (!visible.includes(normalise(question.name))) {
              issue(page.route, 'faq-not-visible', `FAQ question is marked up but not visible: "${question.name}"`);
            }
          }
        }

        for (const key of ['datePublished', 'dateModified', 'uploadDate']) {
          const value = node[key];
          if (value === undefined) continue;
          if (!/^\d{4}-\d{2}-\d{2}/.test(String(value))) {
            issue(page.route, 'schema-date', `${type}.${key} is not an ISO date: ${value}`);
          } else if (new Date(value) > new Date()) {
            issue(page.route, 'schema-date-future', `${type}.${key} is in the future: ${value}`);
          }
        }

        // One identity across the site, or the entity graph splits in two.
        if (node['@id']) {
          if (type === 'Person') personIds.set(node['@id'], (personIds.get(node['@id']) || 0) + 1);
          if (type === 'WebSite') websiteIds.set(node['@id'], (websiteIds.get(node['@id']) || 0) + 1);
        }
      }
    }
  }

  for (const [label, ids] of [['Person', personIds], ['WebSite', websiteIds]]) {
    if (ids.size > 1) {
      issue('site-wide', 'schema-identity', `${ids.size} different ${label} @id values in use: ${[...ids.keys()].join(' | ')}`);
    }
  }

  // ----------------------------------------------------------- sitemap dates
  const sitemapFile = path.join(root, 'sitemap.xml');
  if (fs.existsSync(sitemapFile)) {
    const xml = fs.readFileSync(sitemapFile, 'utf8');
    const today = new Date().toISOString().slice(0, 10);
    const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
    let stampedToday = 0;
    for (const entry of entries) {
      const loc = (entry[1].match(/<loc>(.*?)<\/loc>/) || [])[1] || '(no loc)';
      const lastmod = (entry[1].match(/<lastmod>(.*?)<\/lastmod>/) || [])[1];
      if (!lastmod) continue;
      if (!/^\d{4}-\d{2}-\d{2}/.test(lastmod)) {
        issue('sitemap.xml', 'sitemap-lastmod-malformed', `${loc} has lastmod "${lastmod}"`);
        continue;
      }
      if (new Date(lastmod) > new Date()) {
        issue('sitemap.xml', 'sitemap-lastmod-future', `${loc} has a future lastmod: ${lastmod}`);
      }
      if (lastmod.slice(0, 10) === today) stampedToday++;
    }
    // A lastmod is a claim that the page changed. Everything changing at once is
    // almost always a script stamping the date rather than real edits.
    if (entries.length > 4 && stampedToday === entries.length) {
      issue('sitemap.xml', 'sitemap-lastmod-uniform', `All ${entries.length} entries claim they were modified today - lastmod should reflect real changes`);
    }
  }

  // -------------------------------------------------- indexing-rule drift
  // Crawler permissions are deliberate. This compares them against a recorded
  // baseline and reports differences; it never edits them.
  const baselineFile = path.join(root, 'content/indexing-baseline.json');
  const current = {
    robotsTxt: fs.existsSync(path.join(root, 'robots.txt'))
      ? fs.readFileSync(path.join(root, 'robots.txt'), 'utf8').replace(/\r\n/g, '\n').trim()
      : null,
    pages: Object.fromEntries(pages.map(page => {
      const robots = (page.html.match(/<meta\b[^>]*name=["']robots["'][^>]*>/i) || [''])[0];
      const content = (robots.match(/content\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
      return [page.route, content];
    }))
  };

  if (process.argv.includes('--save-indexing-baseline')) {
    fs.mkdirSync(path.dirname(baselineFile), { recursive: true });
    fs.writeFileSync(baselineFile, JSON.stringify(current, null, 2) + '\n');
    console.log(`Recorded indexing baseline for ${Object.keys(current.pages).length} pages -> content/indexing-baseline.json`);
  } else if (fs.existsSync(baselineFile)) {
    const baseline = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));
    if (baseline.robotsTxt !== current.robotsTxt) {
      issue('robots.txt', 'indexing-drift', 'robots.txt differs from the recorded baseline - confirm the change was intended');
    }
    for (const [route, content] of Object.entries(current.pages)) {
      const before = baseline.pages[route];
      if (before === undefined) {
        if (/noindex/i.test(content)) issue(route, 'indexing-new-noindex', `New page is noindex ("${content}")`);
        continue;
      }
      if (before !== content) {
        issue(route, 'indexing-drift', `robots meta changed from "${before || '(none)'}" to "${content || '(none)'}"`);
      }
    }
    for (const route of Object.keys(baseline.pages)) {
      if (current.pages[route] === undefined) issue(route, 'indexing-page-gone', 'Page in the indexing baseline no longer exists');
    }
  } else {
    issue('content/indexing-baseline.json', 'indexing-baseline-missing',
      'No indexing baseline recorded - run: node scripts/audit-seo.mjs --save-indexing-baseline');
  }
}
