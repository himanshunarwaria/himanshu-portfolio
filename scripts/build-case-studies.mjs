// Builds every case-study page from content/case-studies.json.
// Shared chrome and components live here; each project supplies its own section sequence,
// so no two pages are forced through the same Challenge/Solution/Results shape.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {analyticsTag} from './analytics.mjs';
import {globalFooter} from './site-footer.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const projects=read('content/case-studies.json').projects;
const meta=read('content/case-study-meta.json');
const dims=read('content/image-dimensions.json');

const e=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=value=>JSON.stringify(value,null,2).replace(/</g,'\\u003c');
const arrow='<span aria-hidden="true">↗</span>';

// Bold markers in copy mark the specific claim being made; everything else stays plain.
const rich=text=>e(text).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');

function img(src,alt,{eager=false,sizes=''}={}){
  const d=dims[src];
  if(!d)throw Error('No recorded dimensions for '+src+' — add the image to a page that declares them.');
  if(!fs.existsSync(path.join(root,decodeURIComponent(src))))throw Error('Missing artwork: '+src);
  const tag=`<img src="${e(src)}" alt="${e(alt)}" width="${d.w}" height="${d.h}" style="--nat:${d.w}px"${sizes?` sizes="${sizes}"`:''} ${eager?'fetchpriority="high" decoding="async"':'loading="lazy" decoding="async"'}>`;
  // A same-crop WebP sibling, where one exists, is offered first; the original is the fallback.
  const webp=src.endsWith('.png')?src.slice(0,-4)+'.webp':'';
  return webp&&fs.existsSync(path.join(root,decodeURIComponent(webp)))
    ?`<picture><source type="image/webp" srcset="${e(webp)}">${tag}</picture>`
    :tag;
}

const linkOut=(href,label,{note=''}={})=>{
  const external=/^https?:/.test(href);
  return `<a class="cs-link" href="${e(href)}"${external?' target="_blank" rel="noopener noreferrer"':''}>${e(label)} ${arrow}</a>${note?`<span class="cs-link-note">${e(note)}</span>`:''}`;
};

const header=current=>`  <header class="cs-header">
    <div class="cs-header-inner">
      <a class="cs-brand" href="./" aria-label="Himanshu Narwaria, home"><span aria-hidden="true">HN</span>Himanshu Narwaria</a>
      <nav class="cs-nav" aria-label="Primary navigation">
        <a href="./#work"${current==='work'?' aria-current="page"':''}>Work</a>
        <a href="services.html">Services</a>
        <a href="blog/">Blog</a>
        <a href="about.html">About</a>
        <a class="cs-nav-cta" href="./#contact">Start a project</a>
      </nav>
    </div>
  </header>`;

// ---- Section renderers. Each one pairs artwork with the reason for it. ----
const renderers={
  lede:s=>`<p class="cs-lede">${rich(s.text)}</p>`,

  figure:s=>`<figure class="cs-figure">
        ${img(s.image,s.alt)}
        <figcaption>${rich(s.caption)}${s.simulated?`<span class="cs-simulated">Simulated application, not a photograph</span>`:''}</figcaption>
      </figure>`,

  split:s=>`<div class="cs-split${s.reverse?' cs-split--reverse':''}">
        <figure class="cs-figure">${img(s.image,s.alt)}${s.simulated?`<figcaption><span class="cs-simulated">Simulated application, not a photograph</span></figcaption>`:''}</figure>
        <div class="cs-aside">
          ${s.h3?`<h3>${e(s.h3)}</h3>`:''}
          ${s.body.map(p=>`<p>${rich(p)}</p>`).join('\n          ')}
          ${s.link?linkOut(s.link.href,s.link.label):''}
        </div>
      </div>`,

  pair:s=>`<div class="cs-pair">${s.images.map(i=>`<figure class="cs-figure">${img(i.src,i.alt)}</figure>`).join('')}</div>
      <p class="cs-caption">${rich(s.caption)}</p>`,

  strip:s=>`<div class="cs-strip">${s.images.map(i=>`<figure class="cs-figure">${img(i.src,i.alt)}</figure>`).join('')}</div>
      <p class="cs-caption">${rich(s.caption)}</p>`,

  screens:s=>`<div class="cs-screens${s.side?'':' cs-screens--wide'}">
        <figure class="cs-figure">${img(s.image,s.alt)}${s.caption?`<figcaption>${rich(s.caption)}</figcaption>`:''}</figure>
        ${s.side?`<figure class="cs-figure">${img(s.side.src,s.side.alt)}<figcaption>${rich(s.side.caption)}</figcaption></figure>`:''}
      </div>`,

  delivered:s=>`<ul class="cs-delivered">${s.items.map(([count,label])=>`<li><span class="cs-d-count">${e(count)}</span><span>${rich(label)}</span></li>`).join('')}</ul>`,

  gallery:s=>`<div class="cs-gallery">${s.images.map(i=>`<a href="${e(i.src)}" target="_blank" rel="noopener noreferrer" aria-label="View ${e(i.alt)} full size">${img(i.src,i.alt)}</a>`).join('')}</div>
      <div class="cs-gallery-foot">
        <p class="cs-gallery-count">${e(s.count)}</p>
        ${s.link?linkOut(s.link.href,s.link.label):''}
      </div>`,

  links:s=>`<ul class="cs-links">${s.items.map(i=>{
    const external=/^https?:/.test(i.href);
    return `<li><a href="${e(i.href)}"${external?' target="_blank" rel="noopener noreferrer"':''}><span class="cs-link-label">${e(i.label)} ${arrow}</span>${i.note?`<span class="cs-link-note">${e(i.note)}</span>`:''}</a></li>`;
  }).join('')}</ul>`
};

function section(s,index){
  const body=renderers[s.type](s);
  const anchor=s.id||`s-${index}`;
  const head=s.heading?`<div class="cs-section-head">
        <h2 id="${anchor}">${e(s.heading)}</h2>
        ${s.intro?`<p>${rich(s.intro)}</p>`:''}
      </div>
      `:'';
  if(s.type==='lede'&&!s.heading)return `    <section class="cs-section">${body}</section>`;
  return `    <section class="cs-section"${s.heading?` aria-labelledby="${anchor}"`:''}>
      ${head}${body}
    </section>`;
}

function page(project){
  const m=meta[project.slug];
  if(!m)throw Error('No captured metadata for '+project.slug);
  const file=project.slug+'.html';

  const facts=project.facts.length?`    <dl class="cs-facts">
${project.facts.map(([label,value])=>`      <div class="cs-fact"><dt>${e(label)}</dt><dd>${rich(value)}</dd></div>`).join('\n')}
    </dl>`:'';

  const next=project.next.length?`      <div class="cs-next">
        <div style="grid-column:1/-1"><p class="cs-next-label">Related work</p></div>
${project.next.map(n=>`        <a href="${e(n.href)}">${img(n.image,n.alt)}<h3>${e(n.title)}</h3><p>${e(n.note)}</p></a>`).join('\n')}
      </div>`:'';

  const body=`${header('work')}
  <main class="cs-shell" id="main-content" tabindex="-1">
    <nav class="cs-breadcrumb" aria-label="Breadcrumb">
      <a href="./">Home</a><span aria-hidden="true">/</span>
      <a href="${e(project.collectionHref)}">${e(project.collectionLabel)}</a><span aria-hidden="true">/</span>
      <span aria-current="page">${e(project.shortName)}</span>
    </nav>

    <div class="cs-open${project.openImage?'':' cs-open--textonly'}">
      <div>
        <p class="cs-eyebrow">${e(project.kind)}</p>
        <h1>${e(project.shortName)}${project.clientSuffix?`<span class="cs-h1-sub">${e(project.clientSuffix)}</span>`:''}</h1>
        <p class="cs-summary">${rich(project.summary)}</p>
        <p class="cs-role"><b>${e(project.role.did)}</b>${e(project.role.forWhat)}</p>
        <div class="cs-open-links">${project.openLinks.map(l=>linkOut(l.href,l.label)).join('')}</div>
      </div>
${project.openImage?`      <figure class="cs-open-figure">
        ${img(project.openImage,project.openAlt,{eager:true,sizes:'(max-width:1000px) 100vw, 52vw'})}
      </figure>`:'      <!-- No publishable artwork for this project; the opening stays on text. -->'}
    </div>
${facts}
${project.sections.map(section).join('\n\n')}

    <section class="cs-invite" aria-labelledby="invite-title">
      <h2 id="invite-title">${e(project.invite.heading)}</h2>
      <p>${rich(project.invite.text)}</p>
      <div class="cs-invite-links">${project.invite.links.map(l=>linkOut(l.href,l.label)).join('')}</div>
${next}
    </section>
  </main>`;

  return `<!DOCTYPE html>
<html lang="en" class="cs-root">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${e(m.title)}</title>
  <meta name="description" content="${e(m.description)}">
${m.keywords?`  <meta name="keywords" content="${e(m.keywords)}">\n`:''}  <meta name="author" content="Himanshu Narwaria">
  <meta name="robots" content="${e(m.robots||'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1')}">
  <meta name="theme-color" content="#f4f4ef">
  <link rel="canonical" href="${e(m.canonical)}">
  <meta property="og:type" content="${e(m.ogType||'website')}">
  <meta property="og:url" content="${e(m.canonical)}">
  <meta property="og:site_name" content="Himanshu Narwaria">
  <meta property="og:title" content="${e(m.ogTitle||m.title)}">
  <meta property="og:description" content="${e(m.ogDescription||m.description)}">
  <meta property="og:image" content="${e(m.ogImage)}">
  <meta property="og:image:alt" content="${e(m.ogImageAlt||m.title)}">
  <meta property="og:locale" content="en_IN">
  <meta name="twitter:card" content="${e(m.twitterCard||'summary_large_image')}">
  <meta name="twitter:title" content="${e(m.twitterTitle||m.ogTitle||m.title)}">
  <meta name="twitter:description" content="${e(m.twitterDescription||m.ogDescription||m.description)}">
  <meta name="twitter:image" content="${e(m.twitterImage||m.ogImage)}">
  <link rel="icon" type="image/png" href="images/Icons/fav.png">
  <link rel="apple-touch-icon" href="images/Icons/fav.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500&amp;family=Outfit:wght@400;500;600&amp;family=Space+Mono:wght@400&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles/case-study.css">
  <link rel="stylesheet" href="styles/site-footer.css">
  <link rel="stylesheet" href="styles/accessibility-baseline.css">
${m.schema?`  <script type="application/ld+json">${json(m.schema)}</script>\n`:''}${analyticsTag}</head>
<body class="case-study-page" id="top">
  <a class="skip-link" href="#main-content">Skip to main content</a>
${body}
${globalFooter('')}
  <script src="protect.js"></script>
</body>
</html>
`;
}

let images=0;
for(const project of projects){
  const html=page(project);
  images+=(html.match(/<img /g)||[]).length;
  fs.writeFileSync(path.join(root,project.slug+'.html'),html);
}
console.log(`Built ${projects.length} case studies (${images} verified images): ${projects.map(p=>p.slug).join(', ')}`);
