// The homepage is static HTML. JavaScript adds filtering, galleries, and playback.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {currentRole} from './seo-config.mjs';
import {withAnalytics} from './analytics.mjs';
import {withFonts} from './site-fonts.mjs';
import {globalFooter} from './site-footer.mjs';
const nlChar=String.fromCharCode(10);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=JSON.parse(fs.readFileSync(path.join(root,'content/portfolio.json'),'utf8'));
// Counted before the filter below, so the homepage agrees with the Social Media page.
const socialBrands=data.projects.filter(project=>project.categories.includes('social')).length;
// "homepage": false keeps a project on its category page only. The images here already fill
// the 3 MB homepage budget in scripts/validate-portfolio.ps1.
data.projects=data.projects.filter(project=>project.homepage!==false);
const categoryRank=project=>Math.min(...project.categories.map(id=>data.categories.findIndex(category=>category.id===id)));
data.projects.sort((a,b)=>categoryRank(a)-categoryRank(b));
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arrow='<span aria-hidden="true">↗</span>';
// Where a same-crop WebP sibling exists (the heavy site screenshots), offer it first and
// keep the original as the fallback. Same aspect ratio, so the reserved box is unchanged.
const webpSibling=src=>{
  if(!src.endsWith('.png'))return '';
  const alt=src.slice(0,-4)+'.webp';
  return fs.existsSync(path.join(root,decodeURIComponent(alt)))?alt:'';
};
const img=(m,extra='')=>{
  const tag=`<img src="${e(m.src)}" alt="${e(m.alt)}" width="${m.width}" height="${m.height}" loading="lazy" decoding="async" ${extra}>`;
  const alt=webpSibling(m.src);
  return alt?`<picture><source type="image/webp" srcset="${e(alt)}">${tag}</picture>`:tag;
};
const link=(href,label,extra='')=>`<a href="${e(href)}" ${extra}>${e(label)} ${arrow}</a>`;
const external='target="_blank" rel="noopener noreferrer"';
for(const project of [...data.projects,...data.films]){
  for(const asset of [project.image,project.secondary,...(project.gallery||[])].filter(Boolean)){
    if(!fs.existsSync(path.join(root,decodeURIComponent(asset.src)))||!asset.width||!asset.height)throw Error('Invalid artwork: '+asset.src);
  }
  if(project.video&&!fs.existsSync(path.join(root,decodeURIComponent(project.video.src))))throw Error('Missing film: '+project.id);
  // A brand work page is a real destination, not a lightbox: fail the build if one goes missing.
  if(project.workPage&&!fs.existsSync(path.join(root,decodeURIComponent(project.workPage.split('#')[0]))))throw Error('Missing work page: '+project.workPage);
}
const categoryLabel=id=>data.categories.find(category=>category.id===id)?.label||'';
const workCollections=data.categories.filter(category=>category.collection).map(category=>[category.collection,category.label]);
const collections=workCollections;
const services=[
  {title:'Websites & Development',text:'Thoughtful interfaces and working websites, from the first structure to the final interaction.',project:'nafume',links:[['web-design.html','Web design'],['web-development.html','Development']]},
  {title:'Social & E-commerce Creative',text:'Campaign assets, social content, and product stories made for the places your customers browse.',project:'umai',links:[['social-media-management.html','Social media'],['amazon-listing-design.html','Amazon listings']]},
  {title:'Video & AI Films',text:'Ideas shaped into moving stories: direction, editing, generated scenes, and a considered finish.',project:'kavya-pay',links:[['video-editing.html','Video editing'],['ai-video-production.html','AI production']]},
  {title:'Brand & Campaign Design',text:'A clear visual identity, carried through launches, campaigns, and the details people remember.',project:'nomme',links:[['graphic-design.html','Graphic design & branding']]}
];

// Engagement types describe what is already evidenced in this portfolio. No prices, turnaround
// times, revision counts, support commitments or availability — none of those are established.
const engagements=[
  {
    title:'A website, designed and built',
    forWhom:'owner-led businesses that need one person to take a site from brief to live.',
    problem:'Most small websites lose their shape in the handoff: a designer draws it, someone else builds it, and the result is neither. Here the same person does both, so the decisions survive.',
    deliverables:'Interface design, front-end build, page copy, SEO structure, and deployment to a live domain.',
    boundaries:'Front-end work. Not backend platform engineering, not ongoing ad management, not content writing at volume.',
    inputs:'What the site has to do, who it is for, any brand assets that exist, and one person who can approve.',
    proof:[['nafume.html','NAFUME'],['padma-shree-travels.html','Padma Shree Travels'],['pankhuri.html','Pankhuri'],['xavik-labs.html','Xavik Labs']]
  },
  {
    title:'Ongoing brand creative',
    forWhom:'brands that publish continuously and need it to look like one brand.',
    problem:'Good photography and a full content calendar still read as noise without a system holding the frames together. The system is the deliverable.',
    deliverables:'Feed, carousel and story artwork; campaign and festive sets; one visual system carried across every format.',
    boundaries:'Design and art direction. Not media buying, not community management, not copywriting for captions.',
    inputs:'Photography or a shoot plan, the month’s promotions, and one approver.',
    proof:[['nomme.html','Nomme'],['pista.html','Pista House'],['navodayan.html','Navodayan Academy'],['social-media.html',`${socialBrands} brands`]]
  },
  {
    title:'Marketplace and campaign assets',
    forWhom:'sellers and advertisers whose product has to explain itself in a grid.',
    problem:'A listing or an ad has one frame to say what the product is, what is in it, and why this one. That is an information design problem before it is a styling one.',
    deliverables:'Main images, infographic panels, comparison charts and A+ content; Meta ad sets in the formats each placement needs.',
    boundaries:'Creative only. Not listing operations, not ad account management, not performance reporting.',
    inputs:'Product photography, claims you can substantiate, and the competitor set you are measured against.',
    proof:[['listings.html','17 listing brands'],['meta-ads.html','7 ad clients']]
  }
];

const processSteps=[
  ['You send a brief','What the project has to do, who it is for, what already exists, and when it matters. Three honest paragraphs beat a filled-in form.'],
  ['I come back with scope','What is included, what is not, what I need from you, and a price for that scope. If I think the brief is solving the wrong problem, I will say so before quoting.'],
  ['We work in review rounds','You review real screens and real artwork on shared links, not mockups of mockups. Comments over email or WhatsApp, whichever you actually read.'],
  ['Handoff','A deployed site, or the files and the source, plus a plain explanation of what you own and how to change it later.']
];

// Only facts already published on this site. Anything unconfirmed stays off the page.
const practicalFacts=[
  ['Who does the work','Himanshu Narwaria. The person you brief is the person designing and building it.'],
  ['Based in','Agra, Uttar Pradesh, India. Work is not location-dependent.'],
  ['Working language','English.'],
  ['Reviews','Shared links, with comments over email or WhatsApp.'],
  ['Also','Co-founder at <a href="https://xaviklabs.com/team" target="_blank" rel="noopener noreferrer">Xavik Labs</a>, a studio working across media, technology and design.']
];

const faqs=[
  ['Do you design only, or build as well?','Both. Four of the websites in this portfolio were designed, built and deployed by me — you can open each one and check it is live.'],
  ['Who will I actually be working with?','Me. There is no account manager between us and no team the work gets passed to.'],
  ['What does it cost?','Scope decides it, so there is no rate card on this page. Send a brief and you get a scope and a price for that scope.'],
  ['What do you not do?','Backend platform engineering, media buying, community management, listing operations and performance reporting. I will tell you when something falls outside that.'],
  ['Do you work with businesses outside India?','I am in Agra and work in English. The clients so far are mostly Indian businesses, several selling internationally — the design work itself is not location-dependent.'],
  ['Can I see results, not just the work?','Honestly, not yet on this site. What is published is the work delivered and the decisions behind it; client-verified outcome figures are not something I will publish without the client confirming them.']
];

let form=fs.readFileSync(path.join(root,'content/contact-form.template'),'utf8').replace(' novalidate','');
const choices=[['Website','Website or digital product'],['Development','Frontend development'],['Social media','Social media management'],['E-commerce','Amazon or e-commerce design'],['AI films','AI video production'],['Video editing','Video editing'],['Ads','Social or performance creative'],['Brand design','Brand identity or campaign'],['Something else','Something else']];
form=form.replace(/(<select id="projectType"[^>]*>)[\s\S]*?<\/select>/,`$1<option value="">Select a project type</option>${choices.map(([,value])=>`<option>${e(value)}</option>`).join('')}</select>`);
form=form.replace('<select id="projectType"',`<fieldset class="project-type-options" hidden><legend>Project type <span aria-hidden="true">*</span></legend><div>${choices.map(([name,value])=>`<button type="button" data-project-type="${e(value)}" aria-pressed="false" aria-describedby="projectTypeError">${e(name)}</button>`).join('')}</div></fieldset>\n            <select id="projectType"`);
// With a Web3Forms access key the form sends straight to the inbox; without one it opens an email draft.
// The key is public by design: it only identifies which inbox receives the enquiry.
const accessKey=JSON.parse(fs.readFileSync(path.join(root,'content/contact-form.json'),'utf8')).web3formsAccessKey.trim();
if(accessKey){
  if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(accessKey))throw Error('content/contact-form.json: web3formsAccessKey does not look like a Web3Forms key');
  const hidden=[['access_key',accessKey],['subject','Project enquiry from himanshunarwaria.in'],['from_name','Portfolio website']].map(([name,value])=>`\n          <input type="hidden" name="${name}" value="${e(value)}">`).join('');
  form=form.replace(/action="mailto:[^"]*" method="post" enctype="text\/plain">/,()=>`action="https://api.web3forms.com/submit" method="post">${hidden}`)
    .replace('No data is sent to a server from this page.','Goes to my inbox through Web3Forms.').replace('Prepare Email</button>','Send brief</button>');
  if(!form.includes('name="access_key"')||!form.includes('Send brief</button>'))throw Error('content/contact-form.template no longer matches the Web3Forms setup');
}else form=form.replace('No data is sent to a server from this page.','Opens a draft in your email app. You review it and press send.').replace('Prepare Email</button>','Open email draft</button>');
// ---------------------------------------------------------------------------------------
// Motion layer. Every moving part below is an enhancement over complete static markup:
// with JavaScript off, or with reduced motion requested, the page is the same content, still.
// ---------------------------------------------------------------------------------------
const media=JSON.parse(fs.readFileSync(path.join(root,'content/motion-media.json'),'utf8'));
const sized=file=>{
  const entry=media[file];
  if(!entry||!fs.existsSync(path.join(root,file)))throw Error('Missing motion media. Run scripts/build-motion-media.mjs: '+file);
  return entry;
};
const caseFacts=new Map(JSON.parse(fs.readFileSync(path.join(root,'content/case-studies.json'),'utf8')).projects.map(project=>[project.slug,project]));
const everything=new Map([...data.films,...data.projects].map(project=>[project.id,project]));
const previewFor=id=>['AI-FILM/assets/previews','videos/home-films/previews'].map(dir=>`${dir}/${id}.mp4`).find(file=>fs.existsSync(path.join(root,file)))||'';
const pad=n=>String(n).padStart(2,'0');
// The films section opens with the concept films: series "home" (four large cards), then series
// "more" (a strip of nine small ones). Client films follow. A concept film's tall cut is the default; portfolio.js opens the wide cut on landscape screens.
const leadFilms=data.films.filter(film=>film.series!=='home'),homeFilms=data.films.filter(film=>film.series==='home'),moreFilms=data.films.filter(film=>film.series==='more');
for(const film of [...homeFilms,...moreFilms])for(const file of [film.video.wide.src,film.video.wide.poster])if(!fs.existsSync(path.join(root,file)))throw Error('Missing film file: '+file);
const stripCard=p=>`<li><a class="film-poster" href="${e(p.video.src)}" data-play="${p.id}" data-cursor="Play" aria-label="Play ${e(p.title)}">${img(p.image)}</a><h4>${e(p.title)}</h4><p><span aria-hidden="true">▶</span> ${e(p.discipline.split(' · ').pop())}</p></li>`;
const seriesCard=p=>`<li class="film-series-card" data-reveal><a class="film-poster" href="${e(p.video.src)}" data-play="${p.id}" data-cursor="Play"${previewFor(p.id)?` data-preview="${e(previewFor(p.id))}"`:''} aria-label="Play ${e(p.title)}">${img(p.image)}<span class="film-hud" aria-hidden="true"><i></i>Preview</span><span class="play-mark" aria-hidden="true">▶</span></a><p class="eyebrow">${e(p.discipline)}</p><h4>${e(p.title)}</h4><p>${e(p.summary)}</p></li>`;

// The four websites each get a full scene. Colours are taken from the sites themselves;
// role and build facts come from content/case-studies.json so there is one source for them.
const siteScenes=[
  {id:'nafume',host:'nafume.com',bg:'#ece3d4',ink:'#1b1712',soft:'#6b6052',rule:'rgba(27,23,18,.16)',accent:'#1b1712',onAccent:'#ece3d4',alt:'The NAFUME storefront, scrolled from the homepage photograph through Watch and Buy, New Launches and Best Sellers'},
  {id:'xavik-labs',host:'xaviklabs.com',bg:'#0c1422',ink:'#eef3f8',soft:'#9fb0c4',rule:'rgba(238,243,248,.16)',accent:'#4fd6cf',onAccent:'#0c1422',alt:'The Xavik Labs website, scrolled from the pixel-field opening through the three labs and what the studio builds'},
  {id:'padma-shree-travels',host:'padmashreetravels.in',bg:'#e2e8da',ink:'#141a14',soft:'#59634f',rule:'rgba(20,26,20,.16)',accent:'#141a14',onAccent:'#e2e8da',alt:'The Padma Shree Travels website, scrolled from the fare calculator through the Mathura, Vrindavan and Agra routes to traveller reviews'},
  {id:'pankhuri',host:'pankhuri-mu.vercel.app',bg:'#12382a',ink:'#f6eedd',soft:'#b9c9b4',rule:'rgba(246,238,221,.18)',accent:'#e9b15a',onAccent:'#12382a',alt:'The Pankhuri restaurant website, scrolled from the dining room through the favourite dishes and the menu categories'}
];
const websites=siteScenes.map(scene=>({...scene,project:data.projects.find(project=>project.id===scene.id)}));
if(websites.some(site=>!site.project)||websites.length!==data.projects.filter(project=>project.type==='website').length)throw Error('siteScenes must list every website project in content/portfolio.json');
const creative=data.projects.filter(project=>project.type!=='website');
const railCategories=data.categories.filter(category=>creative.some(project=>project.categories.includes(category.id)));

const siteScene=(site,index)=>{
  const p=site.project,facts=caseFacts.get(p.id);
  const wide=`images/web/scroll/${p.id}.webp`,narrow=`images/web/scroll/${p.id}-720.webp`;
  const small=sized(narrow);sized(wide);
  return `<article class="site-scene work-card work-card--website" id="world-${p.id}" data-work-card="${p.id}" data-categories="${p.categories.join(' ')}" data-scene style="--scene-bg:${site.bg};--scene-ink:${site.ink};--scene-soft:${site.soft};--scene-rule:${site.rule};--scene-accent:${site.accent};--scene-on-accent:${site.onAccent}">
    <div class="site-scene-copy">
      <p class="site-scene-index"><span>${pad(index+1)}</span> / ${pad(websites.length)}<i aria-hidden="true"></i>${e(p.discipline)}</p>
      <h3>${e(p.title)}</h3>
      <p class="work-summary">${e(p.summary)}</p>
      ${facts?`<dl class="site-scene-facts"><div><dt>Role</dt><dd>${e(facts.role.did)}</dd></div><div><dt>Build</dt><dd>${e(facts.role.forWhat)}</dd></div></dl>`:''}
      <div class="work-actions">${link(p.caseStudy,'View case study','data-project-link')}${link(p.live,'Visit live website',external)}</div>
    </div>
    <a class="site-browser" href="${e(p.caseStudy)}" data-project-link data-cursor="Case study" aria-label="View ${e(p.title)} case study">
      <span class="site-browser-bar" aria-hidden="true"><span class="site-browser-dots"><i></i><i></i><i></i></span><span class="site-browser-url">${e(site.host)}</span><span class="site-browser-live">Live</span></span>
      <span class="site-browser-view"><img class="site-scroll" src="${e(narrow)}" srcset="${e(narrow)} 720w, ${e(wide)} 1120w" sizes="(max-width: 760px) 92vw, 52vw" alt="${e(site.alt)}" width="${small.width}" height="${small.height}" loading="lazy" decoding="async"></span>
    </a>
  </article>`;
};

const railCard=p=>`<article class="work-card work-card--${p.type}" id="world-${p.id}" data-work-card="${p.id}" data-categories="${p.categories.join(' ')}" data-curated="${!!p.curated}">
  <div class="work-media">
    <a class="work-image-link" href="${e(p.type==='film'?p.video.src:p.caseStudy)}" ${p.type==='film'?`data-play="${p.id}" data-cursor="Play"`:'data-cursor="View"'} aria-label="${e(p.type==='film'?'Play '+p.title:'View '+p.title+' case study')}">${img(p.image)}${p.type==='film'?'<span class="play-mark" aria-hidden="true">▶</span>':''}</a>
  </div>
  <div class="work-caption"><p class="work-discipline">${e(p.discipline)}</p><h3>${e(p.title)}</h3><p class="work-summary">${e(p.summary)}</p><div class="work-actions">
    ${link(p.caseStudy,p.actionLabel||(p.type==='film'?'Explore the film project':'View case study'),'data-project-link')}
    ${p.actionLabel?'':p.workPage?link(p.workPage,'Inspect work'):p.type==='design'?link(p.image.src,'Inspect artwork',`data-gallery="${p.id}"`):link(p.video.src,'Play film',`data-play="${p.id}"`)}
  </div></div>
</article>`;

// A strip of real work under the hero. Decorative: every tile repeats a link that exists
// further down the page, so it is hidden from assistive technology and skipped by Tab.
const ribbonOrder=['nafume','nomme','kavya-pay','dub','xavik-labs','pista','umai','market-street','tradejini','padma-shree-travels','dr-foot','in-the-app','pankhuri','navodayan','gourmet-baklava','mush'];
const ribbon=ribbonOrder.map(id=>{
  const p=everything.get(id);
  if(!p)throw Error('Ribbon lists an unknown project: '+id);
  const file=`images/ribbon/${id}.webp`,size=sized(file),preview=previewFor(id);
  const kind=p.video?'Film':categoryLabel(p.categories[0]);
  const target=p.video?`href="${e(p.video.src)}" data-play="${p.id}"`:`href="${e(p.caseStudy)}"`;
  return `<a class="ribbon-tile" ${target} tabindex="-1" data-cursor="${e(p.title.split(' — ')[0])}" data-ribbon-kind="${e(kind)}"${preview?` data-preview="${e(preview)}"`:''} style="--tile-ratio:${(size.width/size.height).toFixed(4)}"><img src="${e(file)}" alt="" width="${size.width}" height="${size.height}" loading="lazy" decoding="async"></a>`;
}).join('');

// The hero stage: one project, NAFUME, replayed from brief to live site. Static markup is
// the finished state (the live storefront); the timeline is revealed and driven by JavaScript.
const stageShot='images/web/scroll/nafume-top.webp',stageLong='images/web/scroll/nafume.webp';
const stageSize=sized(stageShot),stageLongSize=sized(stageLong);
const code=(index,html)=>`<span class="stage-code-line" style="--i:${index}"><b>${pad(index+1)}</b><span>${html}</span></span>`;
const stageCode=[
  '<i class="p">&lt;</i><i class="t">section</i> <i class="a">class</i><i class="p">=</i><i class="s">"hero"</i><i class="p">&gt;</i>',
  '  <i class="p">&lt;</i><i class="t">img</i> <i class="a">src</i><i class="p">=</i><i class="s">"aqua-manthan.webp"</i>',
  '       <i class="a">alt</i><i class="p">=</i><i class="s">"Aqua Manthan, 50 ml"</i><i class="p">&gt;</i>',
  '  <i class="p">&lt;</i><i class="t">a</i> <i class="a">class</i><i class="p">=</i><i class="s">"cta"</i> <i class="a">href</i><i class="p">=</i><i class="s">"/new"</i><i class="p">&gt;</i>Shop<i class="p">&lt;/</i><i class="t">a</i><i class="p">&gt;</i>',
  '<i class="p">&lt;/</i><i class="t">section</i><i class="p">&gt;</i>',
  '',
  '<i class="t">.hero</i> <i class="p">{</i> <i class="a">display</i><i class="p">:</i> grid<i class="p">;</i>',
  '        <i class="a">min-height</i><i class="p">:</i> <i class="s">72svh</i><i class="p">; }</i>',
  '<i class="t">.hero img</i> <i class="p">{</i> <i class="a">object-fit</i><i class="p">:</i> cover<i class="p">; }</i>'
].map((line,index)=>code(index,line)).join('');
const stageSteps=[['brief','Brief'],['design','Design'],['build','Build'],['live','Deployed']];
const stage=`<figure class="stage" id="stage" data-stage data-stage-long="${e(stageLong)}" data-stage-long-ratio="${(stageLongSize.height/stageLongSize.width).toFixed(4)}" aria-labelledby="stage-caption">
      <div class="stage-tilt">
        <div class="stage-monitor">
          <div class="stage-bar" aria-hidden="true"><span class="stage-bar-left"><span class="stage-dots"><i></i><i></i><i></i></span><span class="stage-state" data-stage-state>Live</span></span><span class="stage-file" data-stage-file>nafume.com</span><span></span></div>
          <div class="stage-screen">
            <div class="stage-board">
              <span class="stage-board-label" aria-hidden="true">Home · 1440</span>
              <div class="stage-page">
                <img class="stage-shot" src="${e(stageShot)}" alt="The NAFUME perfume storefront: a bottle photographed beside a waterfall, under one line of navigation" width="${stageSize.width}" height="${stageSize.height}" fetchpriority="high" decoding="async">
                <div class="stage-wire" aria-hidden="true"><i class="w-bar"></i><i class="w-logo"></i><i class="w-nav"></i><i class="w-hero"></i></div>
                <span class="stage-select" aria-hidden="true"><i></i><i></i><i></i><i></i><b>1440 × 620</b></span>
                <span class="stage-inspect" aria-hidden="true"><b>section.hero</b></span>
              </div>
            </div>
            <div class="stage-tools" aria-hidden="true"><span class="stage-swatch" style="--c:#0c0c0b"></span><span class="stage-swatch" style="--c:#f6f1e7"></span><span class="stage-swatch" style="--c:#c7a36b"></span><span class="stage-type">Aa<small>N A F U M E</small></span></div>
            <span class="stage-pointer" aria-hidden="true"><svg viewBox="0 0 16 20" width="16" height="20"><path d="M1 1v15l4.2-3.6 2.6 6 2.4-1-2.6-6H13z" fill="#0a0b0d" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg><b>Himanshu</b></span>
            <div class="stage-code" aria-hidden="true"><p class="stage-code-tab">index.html</p><pre>${stageCode}</pre><p class="stage-term"><span class="stage-term-cmd">$ git push origin main</span><span class="stage-term-ok">✓ Live at nafume.com</span></p></div>
            <div class="stage-brief" aria-hidden="true"><p class="stage-brief-tag">Brief · NAFUME · D2C perfume</p><p class="stage-brief-line"><span>Sell a perfume to someone</span><span>who can’t smell it.</span></p><ul><li>The photograph gets the whole frame</li><li>Type: a name and one action</li><li>Cart, confirmed over WhatsApp</li></ul></div>
          </div>
        </div>
        <svg class="stage-badge" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><path id="stage-badge-path" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs><circle cx="60" cy="60" r="59"/><text><textPath href="#stage-badge-path" startOffset="0">Design · Build · Film · Deploy · </textPath></text><path class="stage-badge-arrow" d="M48 72 72 48M54 48h18v18"/></svg>
      </div>
      <div class="stage-controls" data-stage-controls hidden>
        <button type="button" class="stage-play" data-stage-play aria-pressed="true" aria-label="Pause the sequence"><span aria-hidden="true"></span></button>
        <div class="stage-steps" role="group" aria-label="Jump to a stage">${stageSteps.map(([id,label],index)=>`<button type="button" data-stage-step="${index}" aria-pressed="${id==='live'}">${e(label)}</button>`).join('')}</div>
        <p class="stage-time" aria-hidden="true"><span data-stage-time>00:14</span> / 00:14</p>
        <div class="stage-track" data-stage-track role="slider" tabindex="0" aria-label="Scrub the project from brief to deployed" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" aria-valuetext="Deployed"><span class="stage-track-fill" aria-hidden="true"></span><span class="stage-track-head" aria-hidden="true"></span></div>
      </div>
      <figcaption id="stage-caption">NAFUME, from brief to live storefront. A reconstruction that ends on the real site. ${link('nafume.html','Read the case study')}</figcaption>
    </figure>`;

const brands=['Boult Audio','GlobalBees','Gourmet Baklava','The Bath Store','Butternut Co.','MusicPandit','NVD','Tradejini'];
const stats=[['5','+','Years of practice'],['100','+','Clients served'],['1000','+','Designs delivered'],['10','+','Industries']];
const faces=Array.from({length:10},(_,index)=>{const file=`images/hero/faces/${pad(index+1)}.webp`;sized(file);return file;});

const main=`<main id="main-content" tabindex="-1">
  <section class="hero" id="home" aria-labelledby="hero-title"><div class="container hero-layout">
    <div class="hero-text">
      <div class="hero-id"><img class="hero-avatar" src="images/hero/faces/avatar.webp" alt="" width="160" height="160" decoding="async">
      <!-- current-role:start -->
      <a class="hero-role" href="${e(currentRole.source)}" ${external}><span class="hero-role-title">${e(currentRole.title)} at <strong>${e(currentRole.organization.name)}</strong></span><span class="hero-role-proof">Meet the team ${arrow}</span></a>
      <!-- current-role:end -->
      </div>
      <h1 id="hero-title" data-split>One person,<br>brief to<br><em>deployed.</em></h1>
      <p class="hero-copy">I’m Himanshu Narwaria, a designer and front-end developer in Agra, India. The four websites below were designed, built and deployed by me — no handoff between the person who draws it and the person who ships it. I also run the ongoing social, marketplace and campaign creative for brands that need it to stay consistent.</p>
      <div class="hero-actions"><a class="button button--solid" href="#contact" data-magnetic>Discuss your project ${arrow}</a><a class="text-link" href="#work">See the work ${arrow}</a></div>
    </div>
    ${stage}
  </div>
  <div class="container hero-foot"><p class="hero-place">Agra, India · Working worldwide</p><p class="hero-clock" data-clock hidden>Agra <span data-clock-time></span> IST</p><a class="hero-scroll" href="#films">Scroll <span aria-hidden="true">↓</span></a></div>
  <div class="ribbon" data-marquee data-marquee-drag data-marquee-hover="pause" data-marquee-speed="34" data-cursor-drag aria-hidden="true"><div class="ribbon-track" data-marquee-track>${ribbon}</div></div>
  </section>

  <section class="section films-section" id="films" aria-labelledby="films-title" data-curtain>
    <div class="films-marquee" data-marquee aria-hidden="true"><div data-marquee-track><span>Animation</span><span>Direction</span><span>Editing</span><span>AI production</span><span>Grade</span><span>Sound</span></div></div>
    <div class="container">
    <div class="section-heading-row"><div><p class="eyebrow">01 / Films & motion</p><h2 id="films-title" data-split>Stories with<br>a little more movement.</h2></div><div data-reveal><p>Thirteen animated films of my own come first. Client films and AI scene studies follow.</p><a href="#client-films" class="text-link">Go to client films <span aria-hidden="true">↓</span></a></div></div>
    <div class="film-series" id="home-films" role="group" aria-labelledby="home-films-title">
      <div class="film-series-head" data-reveal><div><p class="eyebrow">Concept films</p><h3 id="home-films-title">Home, in four films</h3></div><div><p>Four short animated stories about home, with almost no words. Personal work, not made for a client. Best with the sound on.</p>${link('video-editing.html#home-films','See all four films large','class="text-link"')}</div></div>
      <ol class="film-series-grid">${homeFilms.map(seriesCard).join('')}</ol>
    </div>
    <div class="film-series" id="more-films" role="group" aria-labelledby="more-films-title">
      <div class="film-series-head" data-reveal><div><p class="eyebrow">Concept films</p><h3 id="more-films-title">Nine more short films</h3></div><div><p>Small ideas in motion, 12 to 15 seconds each. Personal work, and the two brands are made up.</p>${link('video-editing.html#more-films','See all nine large','class="text-link"')}</div></div>
      <ol class="film-strip" data-reveal>${moreFilms.map(stripCard).join('')}</ol>
    </div>
    <div class="film-series" id="client-films" role="group" aria-labelledby="client-films-title">
      <div class="film-series-head" data-reveal><div><p class="eyebrow">Client films & AI studies</p><h3 id="client-films-title">Directed, edited, delivered.</h3></div><div><p>Real client work alongside a clearly labelled scene study.</p>${link('AI-FILM/','Explore all AI films','class="text-link"')}</div></div>
    <div class="film-grid">${leadFilms.map((p,i)=>{const preview=previewFor(p.id);return `<article class="film-card${i===0?' film-feature':''}${p.image.width>p.image.height?' film-card--landscape':''}" data-reveal><a class="film-poster" href="${e(p.video.src)}" data-play="${p.id}" data-cursor="Play"${preview?` data-preview="${e(preview)}"`:''} aria-label="Play ${e(p.title)}">${img(p.image)}<span class="film-hud" aria-hidden="true"><i></i>Preview</span><span class="play-mark" aria-hidden="true">▶</span></a><div><p class="eyebrow">${i===0?'Kavya Pay · 1:11 · Client work':e(p.discipline)}</p><h4>${e(p.title)}</h4><p>${e(p.summary)}</p>${link(p.video.src,'Play film',`class="film-play" data-play="${p.id}"`)}</div></article>`;}).join('')}</div>
    </div>
    <p class="film-note">Some posters play a short silent preview. The full film loads when you press play. ${link('AI-FILM/clips/','Browse the visual experiments')}</p>
  </div></section>

  <section class="section selected-work" id="work" aria-labelledby="work-title"><div class="container">
    <div class="section-heading-row"><div><p class="eyebrow">02 / The portfolio</p><h2 id="work-title" data-split>Selected work<span class="work-title-dot" aria-hidden="true">.</span></h2></div><p data-reveal>Four websites, designed, built and deployed.<br>Then the brand creative: social, listings and ads.</p></div>
    <div class="site-scenes" id="work-sites">${websites.map(siteScene).join('\n')}</div>

    <div class="creative" id="work-creative">
      <div class="section-heading-row creative-heading"><div><p class="eyebrow">Brand creative</p><h3 class="creative-title" data-split>Social, marketplace<br>and campaign work.</h3></div><p data-reveal>${creative.length} brand collections across feeds, listings and ad sets. Pick a discipline, then drag the row.</p></div>
      <div class="work-toolbar"><div class="work-filters" role="group" aria-label="Filter work by discipline" hidden>${railCategories.map((c,index)=>`<button type="button" data-filter="${c.id}" aria-pressed="${index===0}" aria-controls="work-grid"><span class="filter-label">${e(c.label)}</span><span class="filter-count">${creative.filter(p=>p.categories.includes(c.id)).length}</span></button>`).join('')}</div><div class="work-toolbar-detail"><p id="work-status" role="status" aria-live="polite" aria-atomic="true">${creative.length} brand collections</p><div class="work-rail-nav" data-rail-nav hidden><button type="button" data-rail-prev aria-label="Scroll work back">←</button><button type="button" data-rail-next aria-label="Scroll work forward">→</button></div><a class="work-collection-link" id="work-collection-link" href="#work-collections">Browse collections ${arrow}</a></div></div>
      <span id="selected-social" class="anchor-alias" aria-hidden="true"></span><span id="selected-ads" class="anchor-alias" aria-hidden="true"></span><span id="selected-listings" class="anchor-alias" aria-hidden="true"></span>
      <div class="work-grid" id="work-grid" role="region" tabindex="0" aria-label="Brand creative. Scroll sideways for more projects." data-cursor-drag>${creative.map(railCard).join('\n')}</div>
      <div class="work-rail-progress" aria-hidden="true"><span data-rail-progress></span></div>
    </div>

    <nav class="collection-links" id="work-collections" aria-label="Complete work collections">${collections.map(([href,label])=>link(href,label)).join('')}</nav>
  </div></section>

  <section class="section services-section" id="services" aria-labelledby="services-title"><div class="container">
    <div class="section-heading-row"><div><p class="eyebrow">03 / What I can help with</p><h2 id="services-title" data-split>The right pieces.<br>Working together.</h2></div><p data-reveal>Start with a focused brief, or bring several disciplines into one project.</p></div>
    <div class="service-rows" data-service-rows>${services.map((s,i)=>{const p=data.projects.find(p=>p.id===s.project);return `<article class="service-row" data-reveal><div class="service-row-title"><span>0${i+1}</span><h3>${e(s.title)}</h3></div><div class="service-row-copy"><p>${e(s.text)}</p><div>${s.links.map(([href,label])=>link(href,label)).join('')}</div></div><a class="service-preview" href="${e(p.caseStudy)}" aria-label="View ${e(p.title)} work">${img(p.image)}<span>${e(p.title)} ${arrow}</span></a></article>`;}).join('')}</div>
    ${link('services.html','Explore all services','class="text-link all-services"')}
  </div></section>

  <section class="section engage-section" id="engagements" aria-labelledby="engage-title"><div class="container">
    <div class="section-heading-row"><div><p class="eyebrow">04 / How a project runs</p><h2 id="engage-title" data-split>Three ways<br>people work with me.</h2></div><p data-reveal>Scope decides the price, so there are no rate cards here. Send a brief and you get a scope and a number for it.</p></div>

    <div class="engage-grid">${engagements.map((item,index)=>`<article class="engage-card" data-reveal data-spot>
      <p class="engage-num">${String(index+1).padStart(2,'0')}</p>
      <h3>${e(item.title)}</h3>
      <p class="engage-for"><b>For</b> ${e(item.forWhom)}</p>
      <p class="engage-problem">${e(item.problem)}</p>
      <dl class="engage-detail">
        <dt>You get</dt><dd>${e(item.deliverables)}</dd>
        <dt>Not included</dt><dd>${e(item.boundaries)}</dd>
        <dt>I need from you</dt><dd>${e(item.inputs)}</dd>
      </dl>
      <p class="engage-proof">Shown here: ${item.proof.map(([href,label])=>`<a href="${e(href)}">${e(label)}</a>`).join(', ')}</p>
    </article>`).join('')}</div>

    <div class="engage-process">
      <div class="engage-process-head"><p class="eyebrow">The sequence</p><h3>What happens after you send a brief</h3></div>
      <ol class="engage-steps" data-steps>${processSteps.map(([title,text])=>`<li><h4>${e(title)}</h4><p>${e(text)}</p></li>`).join('')}</ol>
    </div>

    <div class="engage-facts">
      <div class="engage-facts-head"><p class="eyebrow">Practical</p><h3>Working with me, in plain terms</h3></div>
      <dl class="engage-fact-list">${practicalFacts.map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>
    </div>

    <div class="engage-faq">
      <div class="engage-faq-head"><p class="eyebrow">Before you write</p><h3>Questions worth asking</h3></div>
      <div class="engage-faq-list">${faqs.map(([q,a])=>`<details><summary>${e(q)}</summary><p>${a}</p></details>`).join('')}</div>
    </div>
  </div></section>

  <section class="section about-section" id="about" aria-labelledby="about-title"><div class="container">
    <div class="about-layout"><figure class="about-portrait" data-faces="${e(faces.join(','))}">${img({src:'images/hero/portrait-studio.webp',alt:'Himanshu Narwaria in a creative studio',width:720,height:900})}<figcaption><span data-faces-hint>A person behind the pixels.</span></figcaption></figure><div class="about-copy"><p class="eyebrow">05 / A little about me</p><h2 id="about-title" data-split>Curiosity in the ideas.<br>Care in the execution.</h2><p data-words>I’m a designer, developer, and video creator based in Agra, India. My work moves between brand identity, websites, campaigns, and film — with the same attention to how it all comes together.</p><p data-words>As co-founder of Xavik Labs, I help shape the studio’s operations, execution, and direction across media, technology, and design. Earlier experience includes GlobalBees and NVD.</p><div class="about-links">${link('about.html','More about me')}${link('https://www.linkedin.com/in/himanshunarwaria','LinkedIn',external)}</div></div></div>
    <div class="experience-strip" id="outcomes" aria-label="Experience">${stats.map(([value,suffix,label])=>`<p><strong><span data-count="${value}">${value}</span>${suffix}</strong><span>${e(label)}</span></p>`).join('')}</div>
    <div class="past-work"><p class="eyebrow">Selected past brand work</p><ul data-brand-marquee>${brands.map(brand=>`<li>${e(brand)}</li>`).join('')}</ul></div>
  </div></section>

  <aside class="notes-section" id="blog" aria-labelledby="notes-title"><div class="container notes-layout"><div><p class="eyebrow">From the notebook</p><h2 id="notes-title">A little of the thinking.</h2></div><div>${link('blog/social-media-design-process-explained.html','Inside my social design process')}${link('blog/amazon-listing-design-guide-increase-conversions.html','What makes a useful product listing?')}${link('blog/social-media-packages-smm-agency.html','Planning a social media scope')}${link('blog/','All articles','class="text-link"')}</div></div></aside>

  <section class="section contact-section" id="contact" aria-labelledby="contact-title">
    <div class="container contact-move"><figure class="contact-move-portrait"><img src="images/hero/portrait-chess.webp" alt="Himanshu Narwaria considering his next move at a chessboard" width="720" height="900" loading="lazy" decoding="async"></figure><p class="contact-move-line" aria-hidden="true"><span>Your</span><span><em>move.</em></span></p></div>
    <div class="container contact-grid"><div class="contact-copy"><p class="eyebrow">06 / Start a conversation</p><h2 id="contact-title" data-split>What are we<br>making next?</h2><p>Tell me what you’re building, what you need, and when you’d like to launch. I’ll help you work out the next step.</p><div class="contact-direct"><a id="contact-email" href="mailto:himanshunarwaria@gmail.com">himanshunarwaria@gmail.com</a><button type="button" class="copy-email" data-copy-email hidden>Copy email</button><span id="copy-status" class="copy-status" role="status" aria-live="polite"></span>${link('https://wa.me/917089271701','Chat on WhatsApp',external)}</div><p class="contact-small">Based in Agra, India.<br>Collaborating with clients worldwide.</p></div>${form}</div></section>
</main>
<dialog class="media-dialog" id="media-dialog" aria-labelledby="media-title"><div class="dialog-header"><div><p class="eyebrow" id="media-kind">Project gallery</p><h2 id="media-title"></h2></div><button type="button" data-media-close aria-label="Close media player or gallery">Close <span aria-hidden="true">×</span></button></div><div class="dialog-stage"><img id="gallery-image" alt="" hidden><video id="film-player" controls playsinline preload="none" hidden></video></div><p id="media-error" role="alert" hidden>Media could not load. Use the original file link below.</p><div class="dialog-footer"><p id="media-caption" role="status" aria-live="polite"></p><div class="gallery-controls"><button type="button" data-gallery-prev aria-label="Previous artwork">←</button><span id="gallery-count"></span><button type="button" data-gallery-next aria-label="Next artwork">→</button></div><a id="media-original" target="_blank" rel="noopener noreferrer">Open original ${arrow}</a></div></dialog>
<script type="application/json" id="portfolio-data">${JSON.stringify(data).replace(/</g,'\\u003c')}</script>`;
const file=path.join(root,'index.html');let html=fs.readFileSync(file,'utf8');
// Replace the homepage body while preserving its metadata and shared navigation.
html=html.replace(/<main id="main-content"[\s\S]*?<\/main>(?:\s*<dialog[\s\S]*?<\/dialog>\s*<script type="application\/json" id="portfolio-data">[\s\S]*?<\/script>)?/,main);
html=html.replace(/<link rel="stylesheet" href="styles\/(?:project-worlds|kinetic-portfolio|portfolio-hero|services)\.css">/g,'');
if(!html.includes('href="styles/portfolio.css"'))html=html.replace('</head>','<link rel="stylesheet" href="styles/portfolio.css">\n</head>');
html=html.replace('Co-founder at Xavik Labs</span></span>','Design · Websites · Film</span></span>');
// The footer is a shared component; see scripts/site-footer.mjs.
html=html.replace(new RegExp('<footer class="site-footer">[^]*?</footer>'),globalFooter());
// The motion layer: one stylesheet and one deferred script, shared with the inner pages.
if(!html.includes('href="styles/motion.css"'))html=html.replace('</head>','<link rel="stylesheet" href="styles/motion.css">\n</head>');
if(!html.includes('src="scripts/motion.js"'))html=html.replace('<script src="scripts/project-worlds.js" defer></script>','<script src="scripts/motion.js" defer></script>\n  <script src="scripts/project-worlds.js" defer></script>');
// The largest first-screen image is the hero stage, not the portrait.
html=html.replace(/<link rel="preload" as="image" href="images\/hero\/05\.jpg"([^>]*)>/,'<link rel="preload" as="image" href="'+stageShot+'"$1>');
if(!html.includes('href="styles/site-footer.css"'))html=html.replace('</head>','<link rel="stylesheet" href="styles/site-footer.css">\n</head>');
html=html.replace('  <script src="scripts/project-worlds-data.js" defer></script>\n','').replace('  <script src="scripts/project-worlds-data.js" defer></script>\r\n','');
if(!html.includes('src="scripts/portfolio.js"'))html=html.replace('<script src="scripts/project-worlds.js" defer></script>','<script src="scripts/project-worlds.js" defer></script>\n  <script src="scripts/portfolio.js" defer></script>');
// Below 960px the no-JS fallback header (html:not(.js)) is 56px taller. project-worlds.js
// adds the class but is deferred, so the header collapsed after first paint - 0.06 of CLS.
// Setting it in the head applies it before first paint; the fallback still works without JS.
if(!html.includes("classList.add('js')"))html=html.replace("<script>if(location.pathname==='/index.html')","<script>document.documentElement.classList.add('js');if(location.pathname==='/index.html')");
// Search Console verification. Losing this tag un-verifies the property and cuts off the
// Core Web Vitals, coverage and query data the measurement plan depends on, so the
// generator re-inserts it rather than trusting it to survive every future edit.
const gscTag='<meta name="google-site-verification" content="3wGFLzXvGdW01a_-PEOyTsFYZw2MDTctlWeesehEMBs">';
if(!html.includes('google-site-verification'))html=html.replace('  <title>','  '+gscTag+nlChar+nlChar+'  <title>');
fs.writeFileSync(file,withFonts(withAnalytics(html),'index.html').replace(/[ \t]+$/gm,''));
console.log(`Built the static homepage with ${data.projects.length} projects and ${data.films.length} film selections.`);
