// Builds the four category landing pages from content/portfolio.json.
// One shared layout; each category supplies its own frame ratio, action labels and enquiry.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {analyticsTag} from './analytics.mjs';
import {globalFooter} from './site-footer.mjs';
import {serviceNote} from './contextual-links.mjs';
import {origin,person,website} from './seo-config.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const projects=read('content/portfolio.json').projects;
const meta=read('content/category-meta.json');

const e=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=value=>JSON.stringify(value,null,2).replace(/</g,'\\u003c');
const arrow='<span aria-hidden="true">↗</span>';

// These pages show a breadcrumb but never described it in structured data, and only some
// of them linked back to the site's Person and WebSite entities. Both are built here from
// the same values the page renders, so the markup cannot drift from what a visitor sees.
// The authored CollectionPage in category-meta.json is preserved as written; this only
// adds the entity references and the breadcrumb around it.
function pageGraph(category,m){
  const url=m.canonical;
  const {'@context':_context,...collection}={...m.schema};
  collection['@id']=collection['@id']||url+'#webpage';
  collection.url=collection.url||url;
  collection.isPartOf={'@id':website['@id']};
  // A nested partial Person duplicates the canonical one; reference it instead.
  collection.author={'@id':person['@id']};
  collection.about={'@id':person['@id']};
  const crumbs=[['Home','/'],['Work','/#work'],[category.name,new URL(url).pathname]];
  return {'@context':'https://schema.org','@graph':[
    person,
    website,
    collection,
    {'@type':'BreadcrumbList','@id':url+'#breadcrumb',
      itemListElement:crumbs.map(([name,href],index)=>({'@type':'ListItem',position:index+1,name,item:origin+href}))}
  ]};
}

// The four primary categories, in the order used across the site.
const categories=[
  {
    key:'websites', file:'websites.html', name:'Website',
    intro:'Websites designed and built end to end — interface, front-end code and deploy. Every one below is live and in use.',
    frame:'16/9',
    primary:p=>({href:p.caseStudy,label:'View case study'}),
    secondary:p=>p.live?{href:p.live,label:'Visit live website',external:true}:null,
    invite:{
      heading:'Have a website in mind?',
      text:'Tell me what the site has to do and who it is for. I will tell you what I would build and what it takes.'
    }
  },
  {
    key:'social', file:'social-media.html', name:'Social Media',
    intro:'Instagram and Facebook design, organised by brand. Each one opens that brand’s complete collection of posts, carousels and stories.',
    frame:'4/5',   // the feed ratio most of this work was made for

    // The collection is the destination a visitor expects from a brand tile.
    primary:p=>({href:p.workPage||p.caseStudy,label:'View social media work'}),
    secondary:p=>p.workPage?{href:p.caseStudy,label:'Read the case study'}:null,
    invite:{
      heading:'Need a consistent presence for your brand?',
      text:'If the photography is good and nothing is holding it together, that is usually the gap worth closing first.'
    }
  },
  {
    key:'listing', file:'listings.html', name:'Listing',
    intro:'Amazon listing suites by brand — main images, infographic panels, comparison charts and A+ content. Marketplace work only; websites live under Website.',
    frame:'1/1',
    primary:p=>({href:p.caseStudy,label:'View listing work'}),
    secondary:()=>null,
    invite:{
      heading:'Need clearer product visuals?',
      text:'Listing design is mostly sequencing the reasons to buy. Tell me what you sell and where it is losing the click.'
    }
  },
  {
    key:'ads', file:'meta-ads.html', name:'Ads',
    intro:'Paid social creative organised by client, plus one film made for a payments brand. Samples of the work itself, not campaign reporting.',
    frame:'4/5',
    primary:p=>p.type==='film'
      ?{href:p.caseStudy,label:'Watch the film'}
      :{href:p.caseStudy,label:'View campaign'},
    secondary:()=>null,
    invite:{
      heading:'Planning your next campaign?',
      text:'Tell me the offer, the audience and where the ads will run. I will show you what I would make first.'
    }
  }
];

const nav=current=>`  <header class="cat-header">
    <div class="cat-header-inner">
      <a class="cat-brand" href="./" aria-label="Himanshu Narwaria, home"><span aria-hidden="true">HN</span>Himanshu Narwaria</a>
      <nav class="cat-nav" aria-label="Primary navigation">
        <a href="./#work"${current?' aria-current="true"':''}>Work</a>
        <a href="services.html">Services</a>
        <a href="blog/">Blog</a>
        <a href="about.html">About</a>
        <a class="cat-nav-cta" href="./#contact">Start a project</a>
      </nav>
    </div>
  </header>`;

// Category switcher: a real link per destination, the current one marked.
const switcher=(current,counts)=>`    <nav class="cat-switch" aria-label="Work categories">
${categories.map(c=>`      <a href="${c.file}"${c.key===current?' aria-current="page"':''}>${e(c.name)} <span class="cat-switch-count">${counts[c.key]}</span></a>`).join('\n')}
    </nav>`;

// index decides loading priority: the first row of cards is above the fold.
function card(project,category,index){
  const primary=category.primary(project);
  const secondary=category.secondary(project);
  const {src,width,height,alt}=project.categoryImage||project.image;
  if(!fs.existsSync(path.join(root,decodeURIComponent(src))))throw Error('Missing artwork: '+src);
  const target=primary.href.split('#')[0];
  if(target&&!/^https?:/.test(target)&&!fs.existsSync(path.join(root,decodeURIComponent(target))))
    throw Error(`Broken destination for ${project.id}: ${primary.href}`);
  const priority=index===0?' fetchpriority="high" decoding="async"':index<3?' decoding="async"':' loading="lazy" decoding="async"';
  const img='<img src="'+e(src)+'" alt="'+e(alt)+'" width="'+width+'" height="'+height+'"'+priority+'>';
  // Same-crop WebP siblings exist for the heavy site screenshots (about 70% smaller at
  // display size, identical aspect ratio so the reserved box is unchanged). The PNG stays
  // as the fallback, so nothing regresses where WebP is unsupported.
  const webpSrc=src.endsWith('.png')?src.slice(0,-4)+'.webp':'';
  const hasWebp=webpSrc&&fs.existsSync(path.join(root,decodeURIComponent(webpSrc)));
  // Responsive rungs where they have been generated. A card is at most ~416px wide in the
  // three-column grid, so a single 1600px file was several times larger than any card needs.
  // Rung widths mirror what scripts generated; the top rung is min(1600, intrinsic width),
  // which is the same cap the transcode used.
  const rungs=hasWebp
    ?[480,800,1200]
      .map(w=>({w,file:src.slice(0,-4)+'-'+w+'.webp'}))
      .filter(rung=>fs.existsSync(path.join(root,decodeURIComponent(rung.file))))
    :[];
  const srcset=rungs.length
    ? rungs.map(rung=>e(rung.file)+' '+rung.w+'w').join(', ')+', '+e(webpSrc)+' '+Math.min(1600,width)+'w'
    : e(webpSrc);
  const sizes=rungs.length
    ? ' sizes="(max-width:560px) calc(100vw - 2.5rem), (max-width:1000px) calc((100vw - 3.5rem) / 2), min(416px, calc((100vw - 6.5rem) / 3))"'
    : '';
  const media=hasWebp
    ?'<picture><source type="image/webp" srcset="'+srcset+'"'+sizes+'>'+img+'</picture>'
    :img;
  return `      <article class="cat-card">
        <figure class="cat-media">
          ${media}
          ${project.type==='film'?'<span class="cat-play" aria-hidden="true">▶</span>':''}
        </figure>
        <div class="cat-body">
          <p class="cat-discipline">${e(project.discipline)}</p>
          <h2><a href="${e(primary.href)}">${e(project.title)}</a></h2>
          <p class="cat-summary">${e(project.summary)}</p>
          <p class="cat-actions">
            <span class="cat-action-primary">${e(primary.label)} ${arrow}</span>
            ${secondary?`<a href="${e(secondary.href)}"${secondary.external?' target="_blank" rel="noopener noreferrer"':''}>${e(secondary.label)} ${arrow}</a>`:''}
          </p>
        </div>
      </article>`;
}

const counts={};
for(const c of categories)counts[c.key]=projects.filter(p=>p.categories.includes(c.key)).length;

let built=0,images=0;
for(const category of categories){
  const m=meta[category.key];
  if(!m)throw Error('No captured metadata for '+category.key);
  const items=projects.filter(p=>p.categories.includes(category.key));
  if(!items.length)throw Error('No projects for '+category.key);

  const body=`${nav(true)}
  <main class="cat-shell" id="main-content" tabindex="-1">
    <nav class="cat-breadcrumb" aria-label="Breadcrumb">
      <a href="./">Home</a><span aria-hidden="true">/</span>
      <a href="./#work">Work</a><span aria-hidden="true">/</span>
      <span aria-current="page">${e(category.name)}</span>
    </nav>

    <div class="cat-open">
      <div>
        <h1>${e(m.h1)}</h1>
        <p class="cat-intro">${e(category.intro)}</p>
      </div>
      <p class="cat-count">${String(items.length).padStart(2,'0')} projects</p>
    </div>

${switcher(category.key,counts)}

    <div class="cat-grid" style="--cat-frame:${category.frame}">
${items.map((p,i)=>card(p,category,i)).join('\n')}
    </div>

    <section class="cat-invite" aria-labelledby="invite-title">
      <h2 id="invite-title">${e(category.invite.heading)}</h2>
      <p>${e(category.invite.text)}</p>
      <div class="cat-invite-links">
        <a href="./#contact">Start a conversation ${arrow}</a>
        <a href="https://wa.me/917089271701" target="_blank" rel="noopener noreferrer">Message on WhatsApp ${arrow}</a>
      </div>
    </section>
  </main>
  ${serviceNote(category.file)}`;

  const html=`<!DOCTYPE html>
<html lang="en" class="cat-root">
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
  <link rel="stylesheet" href="styles/category.css">
  <link rel="stylesheet" href="styles/site-footer.css">
  <link rel="stylesheet" href="styles/accessibility-baseline.css">
  <link rel="stylesheet" href="styles/seo-links.css">
${m.schema?`  <script type="application/ld+json">${json(pageGraph(category,m))}</script>\n`:''}${analyticsTag}</head>
<body class="category-page" id="top">
  <a class="skip-link" href="#main-content">Skip to main content</a>
${body}
${globalFooter('')}
  <script src="protect.js"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(root,category.file),html);
  built++; images+=items.length;
}

console.log(`Built ${built} category pages (${images} project cards): ${categories.map(c=>`${c.name} ${counts[c.key]}`).join(', ')}`);
