// The brand collection pages (social-media/, listing/, meta-ads/, ads.html, banners.html)
// are the destination of most primary actions on the site, but each shipped with a two-link
// footer and no route to the rest of the site or to an enquiry. This gives them the shared
// header and footer, turns their blank mailto links into a prepared draft, and carries the
// fixes that have to be made on every one of them (steps 3 to 11 below).
// Idempotent: safe to re-run after editing any of those pages.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {globalFooter} from './site-footer.mjs';
import {logo,icons,themeColor,shareImage,night,moonlight} from './brand.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const groups=[
  {dir:'social-media',prefix:'../',kind:'social media'},
  {dir:'listing',prefix:'../',kind:'Amazon listing'},
  {dir:'meta-ads',prefix:'../',kind:'ad'},
  {files:['ads.html','banners.html','404.html'],prefix:'',kind:'brand'}
];

const files=[];
for(const group of groups){
  const list=group.files
    ? group.files.filter(f=>fs.existsSync(path.join(root,f)))
    : fs.readdirSync(path.join(root,group.dir)).filter(f=>f.endsWith('.html')).map(f=>group.dir+'/'+f);
  for(const file of list)files.push({file,prefix:group.prefix,kind:group.kind});
}

const strip=s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();

// A draft that already names the work beats an empty compose window.
function draftHref(brand,kind){
  const subject=`Project enquiry — ${kind} work`;
  const body=[
    'Hi Himanshu,',
    '',
    `I came across the ${brand} ${kind} work on your website.`,
    '',
    'What I need:',
    'Timeline:',
    'Anything else:'
  ].join('\n');
  return `mailto:himanshunarwaria@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// The header every other page family carries (see .cs-header, .cat-header, .blog-header),
// styled for these pages by styles/collection-chrome.css.
const escapeHtml=value=>String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function siteHeader(prefix){
  const home=prefix||'./';
  return `<header class="collection-header">
  <div class="collection-header-inner">
    <a class="collection-brand" href="${home}" aria-label="Himanshu Narwaria, home">${logo(prefix)}</a>
    <nav class="collection-nav" aria-label="Primary navigation">
      <a href="${home}#work" aria-current="true">Work</a>
      <a href="${prefix}services.html">Services</a>
      <a href="${prefix}blog/">Blog</a>
      <a href="${prefix}about.html">About</a>
      <a class="collection-nav-cta" href="${home}#contact">Start a project</a>
    </nav>
  </div>
</header>`;
}
// Which collection a brand page belongs to, by the page its old "back" link pointed at.
// The names are the ones the category pages use for themselves.
const collections={
  'social-media.html':{file:'social-media.html',label:'Social Media'},
  'listings.html':{file:'listings.html',label:'Listing'},
  'meta-ads.html':{file:'meta-ads.html',label:'Ads'}
};
function breadcrumb(prefix,collection,current){
  const home=prefix||'./';
  const steps=[`<a href="${home}">Home</a>`,`<a href="${home}#work">Work</a>`];
  if(collection)steps.push(`<a href="${prefix}${collection.file}">${collection.label}</a>`);
  steps.push(`<span aria-current="page">${escapeHtml(current)}</span>`);
  return `<nav class="collection-crumbs" aria-label="Breadcrumb">${steps.join('<span aria-hidden="true">/</span>')}</nav>`;
}
// The colours these pages were built with, and the brand colours that replace them. Gradients
// that stand for a client's own colours are not in this list and stay as they are.
const brandColours=[
  [/#faf9f6/gi,moonlight],[/#0f172a/gi,night],[/#475569|#64748b/gi,'#5c6068'],[/#f1f5f9/gi,'#e9ebee'],
  [/rgba\(15,23,42,/g,'rgba(10,11,13,'],[/rgba\(250,249,246,/g,'rgba(242,244,246,']
];
// The opening block's padding, before and after the header moved into the page flow.
const openingPadding=[
  ['.hero{padding:10rem 3rem 4rem;','.hero{padding:1.75rem 3rem 4rem;'],
  ['.hero{padding:8rem 1.5rem 3rem}','.hero{padding:1.25rem 1.5rem 3rem}'],
  ['.page-header{padding:8rem 3rem 4rem;','.page-header{padding:1.75rem 3rem 4rem;'],
  ['.page-header{padding:8rem 1.5rem 3rem}','.page-header{padding:1.25rem 1.5rem 3rem}']
];
const smallLabel=/((?:\.hero \.label|\.page-header \.label|\.meta-item \.ml|\.stat-pill \.lbl|\.view-btn|\.tag|\.project-card \.card-img \.badge)\{[^}]*?font-size:)\.[56]\d*rem/g;

let updated=0,skipped=0;
const changes={footer:0,footerRefreshed:0,drafts:0,lazy:0,filler:0,reveal:0,cursor:0,images:0,measure:0,header:0,labels:0,badge:0,brand:0};
// How many leading images load immediately. Four covers the first row of a gallery on a
// phone and most of it on a desktop without pulling the whole page forward.
const eagerImages=4;

for(const {file,prefix,kind} of files){
  const full=path.join(root,file);
  const before=fs.readFileSync(full,'utf8');
  let html=before;
  const brand=strip((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)||[])[1]||'this');

  // 1. Shared footer, so every collection page reaches the rest of the site.
  if(!html.includes('class="global-footer"')){
    if(!html.includes('styles/site-footer.css'))
      html=html.replace('</head>',`<link rel="stylesheet" href="${prefix}styles/site-footer.css">\n</head>`);
    const footer=globalFooter(prefix);
    // Some pages (the 404) have no footer element at all, so append rather than skip.
    html=/<footer\b/.test(html)
      ? html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/,footer)
      : html.replace(/<\/body>/,footer+'\n</body>');
    changes.footer++;
  }else{
    // Pages that already carry it follow later edits to site-footer.mjs.
    const footer=globalFooter(prefix);
    const current=(html.match(/<footer class="global-footer">[\s\S]*?<\/footer>/)||[])[0];
    if(current&&current.replace(/\r\n/g,'\n')!==footer){html=html.replace(current,()=>footer);changes.footerRefreshed++;}
  }

  // 2. Blank mailto links become a prepared draft naming the work.
  const draft=draftHref(brand,kind);
  if(html.includes('href="mailto:himanshunarwaria@gmail.com"')){
    html=html.split('href="mailto:himanshunarwaria@gmail.com"').join(`href="${draft.replace(/&/g,'&amp;')}"`);
    changes.drafts++;
  }

  // 3. Gallery images below the fold should not compete with the first screen.
  const lazied=html.replace(/<img\b(?![^>]*images\/brand\/)(?![^>]*\bloading=)(?![^>]*fetchpriority)([^>]*)>/g,(tag,attrs)=>{
    changes.lazy++;
    return `<img${attrs} loading="lazy" decoding="async">`;
  });
  if(lazied!==html)html=lazied;

  // 4. Copy the rest of the site no longer uses.
  if(/scroll-stopping/i.test(html)){
    html=html.replace(/Let's create scroll-stopping social media for your brand\./gi,
      'Tell me what you serve and where, and I will tell you what I would make.');
    html=html.replace(/scroll-stopping /gi,'');
    changes.filler++;
  }

  // 5. Reveal timing. The stagger used each tile's index in the observer batch, and the first
  //    batch holds every tile on the page. On a 200-tile gallery the tiles at the top of the
  //    later columns waited up to 14 seconds to appear, so the first screen looked half empty.
  //    Stagger only the tiles that are actually entering, and cap it at a third of a second.
  const slowReveal="entries.forEach((e,i)=>{if(e.isIntersecting){setTimeout(()=>e.target.classList.add('visible'),i*80);io.unobserve(e.target)}})";
  const fastReveal="let n=0;entries.forEach(e=>{if(e.isIntersecting){setTimeout(()=>e.target.classList.add('visible'),Math.min(n++,5)*60);io.unobserve(e.target)}})";
  if(html.includes(slowReveal)){html=html.split(slowReveal).join(fastReveal);changes.reveal++;}

  // 6. The cursor ring was parked at the top-left corner of the page until the pointer first
  //    moved. Start it off-screen instead.
  const parkedCursor='let cx=0,cy=0,tx=0,ty=0;';
  if(html.includes(parkedCursor)){html=html.split(parkedCursor).join('let cx=-100,cy=-100,tx=-100,ty=-100;');changes.cursor++;}

  // 7. The first images are the first screen, so they must not wait for lazy loading: that
  //    delayed the largest paint on every gallery. The lead image is also fetched first.
  //    loading="eager" is written out so step 3 leaves these alone on the next run.
  let position=0;
  html=html.replace(/<img\b[^>]*>/g,tag=>{
    // The logo in the header is not part of the gallery.
    if(tag.includes('images/brand/'))return tag;
    const index=position++;
    // A doubled attribute is invalid HTML; an earlier pass appended a second decoding.
    let next=tag.replace(/(\sdecoding="async")([^>]*?)\sdecoding="async"/,'$1$2');
    if(index<eagerImages){
      next=next.replace(/\sloading="[^"]*"/g,'').replace(/\sfetchpriority="[^"]*"/g,'');
      next=next.replace(/^<img\b/,index===0?'<img loading="eager" fetchpriority="high"':'<img loading="eager"');
    }
    if(next!==tag)changes.images++;
    return next;
  });

  // 8. The intro paragraph was capped in ch, which follows the "0" of whichever font is on
  //    screen. Outfit's is .657em wide at this weight and Arial's .556em, so the paragraph was
  //    15% narrower while the fallback showed, and everything under it moved when Outfit
  //    arrived. The same width in em does not depend on the font.
  const chMeasure=';max-width:55ch;';
  if(html.includes(chMeasure)){html=html.split(chMeasure).join(';max-width:36.135em;');changes.measure++;}

  // 9. Site header. These pages had a wordmark and a "back" link and nothing else: a visitor
  //    who landed on one could reach services, the blog, the about page or an enquiry only
  //    from the footer. They now carry the header the other page families use, and the way
  //    back to the collection becomes a breadcrumb at the top of the page's opening block.
  //    The header is in the page flow (sticky), so the opening block no longer needs the
  //    10rem of padding that cleared the old fixed bar.
  const oldNav=html.match(/<nav>\s*<a href="[^"]*" class="logo">[^<]*<\/a>\s*<a href="([^"]*)" class="back-link">(?:<svg[\s\S]*?<\/svg>)?\s*[^<]*<\/a>\s*<\/nav>/);
  if(oldNav&&!html.includes('class="collection-header"')){
    const collection=collections[oldNav[1].split('/').pop()];
    html=html.replace(oldNav[0],()=>siteHeader(prefix));
    const opening=html.match(/<div class="(?:hero|page-header)">/);
    if(!opening)throw Error(file+': no opening block to hold the breadcrumb');
    html=html.replace(opening[0],()=>opening[0]+'\n  '+breadcrumb(prefix,collection,brand));
    const sheet=`<link rel="stylesheet" href="${prefix}styles/collection-chrome.css">`;
    const baseline=`<link rel="stylesheet" href="${prefix}styles/accessibility-baseline.css">`;
    html=html.includes(baseline)?html.replace(baseline,()=>baseline+'\n'+sheet):html.replace('</head>',()=>sheet+'\n</head>');
    html=html.replace(/<style>([\s\S]*?)<\/style>/,(all,css)=>{
      // Rules for the old bar. They are written against the bare nav element, so left in
      // place they would also catch the new header's nav and the breadcrumb.
      let next=css.replace(/(?<=[{}])\s*nav(?:\s+\.(?:logo|back-link)[^{]*)?\{[^{}]*\}/g,'');
      for(const [from,to] of openingPadding){
        if(next.includes(from))next=next.split(from).join(to);
      }
      if(/[{}]\s*nav[\s{]/.test(next)||!openingPadding.some(([,to])=>next.includes(to)))
        throw Error(file+': the old navigation styles were not fully replaced');
      return '<style>'+next+'</style>';
    });
    changes.header++;
  }

  // 10. Labels. The small uppercase labels were set between 8.8px and 10.4px, which is below
  //     what most people can read comfortably on a phone. They are now 11.2px.
  const labelled=html.replace(smallLabel,'$1.7rem');
  if(labelled!==html){html=labelled;changes.labels++;}

  // 11. The badge on the brand case-study cards is white text on a 40% black pill, over a
  //     gradient that is pale on some cards: 2.5:1 there, where 4.5:1 is the minimum.
  const paleBadge='color:rgba(255,255,255,.85);background:rgba(0,0,0,.4);';
  if(html.includes(paleBadge)){html=html.split(paleBadge).join('color:#fff;background:rgba(0,0,0,.68);');changes.badge++;}

  // 12. The brand: logo, tab icons, browser colour, share image and the five brand colours.
  //     Values come from brand.mjs, so a later change there reaches these pages on the next run.
  const unbranded=html;
  html=html.replace(/<header class="collection-header">[\s\S]*?<\/header>/,()=>siteHeader(prefix));
  html=html.replace(/<link rel="icon"[^>]*>(?:\s*<link rel="(?:icon|apple-touch-icon)"[^>]*>)*/,()=>icons(prefix,''));
  html=/<meta name="theme-color"[^>]*>/.test(html)
    ?html.replace(/<meta name="theme-color"[^>]*>/,()=>themeColor)
    :html.replace('</title>',()=>'</title>\n'+themeColor);
  html=html.split('images/hero/og-cover.jpg').join(shareImage);
  html=html.replace(/<style>[\s\S]*?<\/style>/g,css=>brandColours.reduce((text,[from,to])=>text.replace(from,to),css));
  if(html!==unbranded)changes.brand++;

  if(html!==before){fs.writeFileSync(full,html);updated++;}else skipped++;
}

console.log(`Collection chrome: ${updated} pages updated, ${skipped} already current.`);
console.log(`  shared footer added: ${changes.footer} · refreshed: ${changes.footerRefreshed} · mailto drafts prepared: ${changes.drafts} · images lazied: ${changes.lazy} · filler copy replaced: ${changes.filler}`);
console.log(`  reveal timing fixed: ${changes.reveal} · cursor start fixed: ${changes.cursor} · image tags normalised: ${changes.images} · intro widths fixed: ${changes.measure}`);
console.log(`  site header added: ${changes.header} · small labels enlarged: ${changes.labels} · badge contrast fixed: ${changes.badge} · brand refreshed: ${changes.brand}`);
