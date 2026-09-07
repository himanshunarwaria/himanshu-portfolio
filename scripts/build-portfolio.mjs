// The homepage is static HTML. JavaScript adds filtering, galleries, and playback.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {currentRole} from './seo-config.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=JSON.parse(fs.readFileSync(path.join(root,'content/portfolio.json'),'utf8'));
const categoryRank=project=>Math.min(...project.categories.map(id=>data.categories.findIndex(category=>category.id===id)));
data.projects.sort((a,b)=>categoryRank(a)-categoryRank(b));
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arrow='<span aria-hidden="true">↗</span>';
const img=(m,extra='')=>`<img src="${e(m.src)}" alt="${e(m.alt)}" width="${m.width}" height="${m.height}" loading="lazy" decoding="async" ${extra}>`;
const link=(href,label,extra='')=>`<a href="${e(href)}" ${extra}>${e(label)} ${arrow}</a>`;
const external='target="_blank" rel="noopener noreferrer"';
for(const project of [...data.projects,...data.films]){
  for(const asset of [project.image,project.secondary,...(project.gallery||[])].filter(Boolean)){
    if(!fs.existsSync(path.join(root,decodeURIComponent(asset.src)))||!asset.width||!asset.height)throw Error('Invalid artwork: '+asset.src);
  }
  if(project.video&&!fs.existsSync(path.join(root,decodeURIComponent(project.video.src))))throw Error('Missing film: '+project.id);
}
const projectCard=(p,i)=>`<article class="work-card work-card--${p.type}${p.type==='design'&&p.gallery?.[1]?' work-card--paired':''}${i===0?' is-featured':''}" id="world-${p.id}" data-work-card="${p.id}" data-categories="${p.categories.join(' ')}" data-curated="${!!p.curated}">
  <div class="work-media">
    <a class="work-image-link" href="${e(p.type==='film'?p.video.src:p.caseStudy)}" ${p.type==='film'?`data-play="${p.id}"`:''} aria-label="${e(p.type==='film'?'Play '+p.title:'View '+p.title+' case study')}">${img(p.image)}${p.type==='design'&&p.gallery?.[1]?img(p.gallery[1],'class="work-companion"'):''}${p.secondary?img({...p.secondary,alt:''},'class="work-secondary" aria-hidden="true"'):''}${p.type==='film'?'<span class="play-mark" aria-hidden="true">▶</span>':''}</a>
  </div>
  ${p.secondary?`<button class="preview-toggle" type="button" data-preview-toggle aria-pressed="false" aria-label="Show detail view of ${e(p.title)}" hidden><span data-preview-label>View second screen</span><span aria-hidden="true">⇄</span></button>`:''}
  <div class="work-caption"><p class="work-discipline">${e(p.discipline)}</p><h3>${e(p.title)}</h3><p class="work-summary">${e(p.summary)}</p><div class="work-actions">
    ${link(p.caseStudy,p.type==='film'?'Explore the film project':'View case study','data-project-link')}
    ${p.live?link(p.live,'Visit live website',external):p.type==='design'?link(p.image.src,'Inspect artwork',`data-gallery="${p.id}"`):link(p.video.src,'Play film',`data-play="${p.id}"`)}
  </div></div>
</article>`;
const workCollections=data.categories.filter(category=>category.collection).map(category=>[category.collection,category.label]);
const collections=[...workCollections,['ads.html','Brand & campaign work'],['banners.html','Banners'],['AI-FILM/','AI films']];
const services=[
  {title:'Websites & Development',text:'Thoughtful interfaces and working websites, from the first structure to the final interaction.',project:'nafume',links:[['web-design.html','Web design'],['web-development.html','Development']]},
  {title:'Social & E-commerce Creative',text:'Campaign assets, social content, and product stories made for the places your customers browse.',project:'umai',links:[['social-media-management.html','Social media'],['listings.html','E-commerce work']]},
  {title:'Video & AI Films',text:'Ideas shaped into moving stories: direction, editing, generated scenes, and a considered finish.',project:'kavya-pay',links:[['video-editing.html','Video editing'],['ai-video-production.html','AI production']]},
  {title:'Brand & Campaign Design',text:'A clear visual identity, carried through launches, campaigns, and the details people remember.',project:'nomme',links:[['graphic-design.html','Graphic design & branding']]}
];
let form=fs.readFileSync(path.join(root,'content/contact-form.template'),'utf8').replace(' novalidate','');
const choices=[['Website','Website or digital product'],['Development','Frontend development'],['Social media','Social media management'],['E-commerce','Amazon or e-commerce design'],['AI films','AI video production'],['Video editing','Video editing'],['Ads','Social or performance creative'],['Brand design','Brand identity or campaign'],['Something else','Something else']];
form=form.replace(/(<select id="projectType"[^>]*>)[\s\S]*?<\/select>/,`$1<option value="">Select a project type</option>${choices.map(([,value])=>`<option>${e(value)}</option>`).join('')}</select>`);
form=form.replace('<select id="projectType"',`<fieldset class="project-type-options" hidden><legend>Project type <span aria-hidden="true">*</span></legend><div>${choices.map(([name,value])=>`<button type="button" data-project-type="${e(value)}" aria-pressed="false" aria-describedby="projectTypeError">${e(name)}</button>`).join('')}</div></fieldset>\n            <select id="projectType"`);
form=form.replace('No data is sent to a server from this page.','Opens a draft in your email app. You review it and press send.').replace('Prepare Email</button>','Open email draft</button>');
const main=`<main id="main-content" tabindex="-1">
  <section class="hero" id="home" aria-labelledby="hero-title"><div class="container hero-layout">
    <div class="hero-title-group">
      <!-- current-role:start -->
      <a class="hero-role" href="${e(currentRole.source)}" ${external}><span class="hero-role-title">${e(currentRole.title)} at <strong>${e(currentRole.organization.name)}</strong></span><span class="hero-role-proof">Meet the team ${arrow}</span></a>
      <!-- current-role:end -->
      <h1 id="hero-title">Creative<br>technology.<br>With <em>identity.</em></h1>
    </div>
    <p class="hero-copy">I’m Himanshu Narwaria. I design brands, build websites, and create videos. One creative partner, from the first idea to the final detail.</p>
    <div class="hero-actions"><a class="button button--solid" href="#work">Explore my work ${arrow}</a><a class="text-link" href="#contact">Let’s talk ${arrow}</a></div>
    <figure class="hero-portrait"><img src="images/hero/05.jpg" alt="Himanshu Narwaria considering his next move at a chessboard" width="1080" height="1350" fetchpriority="high" decoding="async"><figcaption>Himanshu Narwaria<span>Agra, India · Working worldwide</span></figcaption></figure>
  </div></section>

  <section class="section selected-work" id="work" aria-labelledby="work-title"><div class="container">
    <div class="section-heading-row"><div><p class="eyebrow">01 / The portfolio</p><h2 id="work-title">Selected work<span class="work-title-dot" aria-hidden="true">.</span></h2></div><p>From the first impression to the final detail.<br>Explore websites, social content, product visuals, and campaigns.</p></div>
    <div class="work-toolbar"><div class="work-filters" role="group" aria-label="Filter work by discipline" hidden>${data.categories.map(c=>`<button type="button" data-filter="${c.id}" aria-pressed="${c.id==='all'}" aria-controls="work-grid"><span class="filter-label">${e(c.label)}</span><span class="filter-count">${c.id==='all'?data.projects.length:data.projects.filter(p=>p.categories.includes(c.id)).length}</span></button>`).join('')}</div><div class="work-toolbar-detail"><p id="work-status" role="status" aria-live="polite" aria-atomic="true">${data.projects.length} selected projects</p><a class="work-collection-link" id="work-collection-link" href="#work-collections">Browse collections ${arrow}</a></div></div>
    <span id="selected-social" class="anchor-alias" aria-hidden="true"></span><span id="selected-ads" class="anchor-alias" aria-hidden="true"></span><span id="selected-listings" class="anchor-alias" aria-hidden="true"></span>
    <div class="work-grid" id="work-grid">${data.projects.map(projectCard).join('\n')}</div>
    <div class="work-more"><button type="button" class="button" id="work-show-more" hidden>Show all ${data.projects.length} projects ${arrow}</button><p>Looking for more?<br>Explore the complete collections.</p></div>
    <nav class="collection-links" id="work-collections" aria-label="Complete work collections">${collections.map(([href,label])=>link(href,label)).join('')}</nav>
  </div></section>

  <section class="section films-section" id="films" aria-labelledby="films-title"><div class="container">
    <div class="section-heading-row"><div><p class="eyebrow">02 / Films & motion</p><h2 id="films-title">Stories with<br>a little more movement.</h2></div><div><p>Direction, editing, and AI production. Real client work alongside clearly labelled scene studies.</p>${link('AI-FILM/','Explore all films','class="text-link"')}</div></div>
    <div class="film-grid">${data.films.map((p,i)=>`<article class="film-card${i===0?' film-feature':''}"><a class="film-poster" href="${e(p.video.src)}" data-play="${p.id}" aria-label="Play ${e(p.title)}">${img(p.image)}<span class="play-mark" aria-hidden="true">▶</span></a><div><p class="eyebrow">${i===0?'Kavya Pay · 1:11 · Client work':e(p.discipline)}</p><h3>${e(p.title)}</h3><p>${e(p.summary)}</p>${link(p.video.src,'Play film',`class="film-play" data-play="${p.id}"`)}</div></article>`).join('')}</div>
    <p class="film-note">Films load when you press play. ${link('AI-FILM/clips/','Browse the visual experiments')}</p>
  </div></section>

  <section class="section services-section" id="services" aria-labelledby="services-title"><div class="container">
    <div class="section-heading-row"><div><p class="eyebrow">03 / What I can help with</p><h2 id="services-title">The right pieces.<br>Working together.</h2></div><p>Start with a focused brief, or bring several disciplines into one project.</p></div>
    <div class="service-rows">${services.map((s,i)=>{const p=data.projects.find(p=>p.id===s.project);return `<article class="service-row"><div class="service-row-title"><span>0${i+1}</span><h3>${e(s.title)}</h3></div><div class="service-row-copy"><p>${e(s.text)}</p><div>${s.links.map(([href,label])=>link(href,label)).join('')}</div></div><a class="service-preview" href="${e(p.caseStudy)}" aria-label="View ${e(p.title)} work">${img(p.image)}<span>${e(p.title)} ${arrow}</span></a></article>`;}).join('')}</div>
    ${link('services.html','Explore all services','class="text-link all-services"')}
  </div></section>

  <section class="section about-section" id="about" aria-labelledby="about-title"><div class="container">
    <div class="about-layout"><figure class="about-portrait">${img({src:'images/hero/10.jpg',alt:'Himanshu Narwaria in a creative studio',width:1080,height:1350})}<figcaption>A person behind the pixels.</figcaption></figure><div class="about-copy"><p class="eyebrow">04 / A little about me</p><h2 id="about-title">Curiosity in the ideas.<br>Care in the execution.</h2><p>I’m a designer, developer, and video creator based in Agra, India. My work moves between brand identity, websites, campaigns, and film — with the same attention to how it all comes together.</p><p>As co-founder of Xavik Labs, I help shape the studio’s operations, execution, and direction across media, technology, and design. Earlier experience includes GlobalBees and NVD.</p><div class="about-links">${link('about.html','More about me')}${link('https://www.linkedin.com/in/himanshunarwaria','LinkedIn',external)}</div></div></div>
    <div class="experience-strip" id="outcomes" aria-label="Experience"><p><strong>5+</strong><span>Years of practice</span></p><p><strong>100+</strong><span>Clients served</span></p><p><strong>1000+</strong><span>Designs delivered</span></p><p><strong>10+</strong><span>Industries</span></p></div>
    <div class="past-work"><p class="eyebrow">Selected past brand work</p><ul><li>Boult Audio</li><li>GlobalBees</li><li>Gourmet Baklava</li><li>The Bath Store</li><li>Butternut Co.</li><li>MusicPandit</li><li>NVD</li><li>Tradejini</li></ul></div>
  </div></section>

  <aside class="notes-section" id="blog" aria-labelledby="notes-title"><div class="container notes-layout"><div><p class="eyebrow">From the notebook</p><h2 id="notes-title">A little of the thinking.</h2></div><div>${link('blog/social-media-design-process-explained.html','Inside my social design process')}${link('blog/amazon-listing-design-guide-increase-conversions.html','What makes a useful product listing?')}${link('blog/social-media-packages-smm-agency.html','Planning a social media scope')}</div></div></aside>

  <section class="section contact-section" id="contact" aria-labelledby="contact-title"><div class="container contact-grid"><div class="contact-copy"><p class="eyebrow">05 / Start a conversation</p><h2 id="contact-title">What are we<br>making next?</h2><p>Tell me what you’re building, what you need, and when you’d like to launch. I’ll help you work out the next step.</p><div class="contact-direct"><a id="contact-email" href="mailto:himanshunarwaria@gmail.com">himanshunarwaria@gmail.com</a><button type="button" class="copy-email" data-copy-email hidden>Copy email</button><span id="copy-status" class="copy-status" role="status" aria-live="polite"></span>${link('https://wa.me/917089271701','Chat on WhatsApp',external)}</div><p class="contact-small">Based in Agra, India.<br>Collaborating with clients worldwide.</p></div>${form}</div></section>
</main>
<dialog class="media-dialog" id="media-dialog" aria-labelledby="media-title"><div class="dialog-header"><div><p class="eyebrow" id="media-kind">Project gallery</p><h2 id="media-title"></h2></div><button type="button" data-media-close aria-label="Close media player or gallery">Close <span aria-hidden="true">×</span></button></div><div class="dialog-stage"><img id="gallery-image" alt="" hidden><video id="film-player" controls playsinline preload="none" hidden></video></div><p id="media-error" role="alert" hidden>Media could not load. Use the original file link below.</p><div class="dialog-footer"><p id="media-caption" role="status" aria-live="polite"></p><div class="gallery-controls"><button type="button" data-gallery-prev aria-label="Previous artwork">←</button><span id="gallery-count"></span><button type="button" data-gallery-next aria-label="Next artwork">→</button></div><a id="media-original" target="_blank" rel="noopener noreferrer">Open original ${arrow}</a></div></dialog>
<script type="application/json" id="portfolio-data">${JSON.stringify(data).replace(/</g,'\\u003c')}</script>`;
const file=path.join(root,'index.html');let html=fs.readFileSync(file,'utf8');
// Replace the homepage body while preserving its metadata and shared navigation.
html=html.replace(/<main id="main-content"[\s\S]*?<\/main>(?:\s*<dialog[\s\S]*?<\/dialog>\s*<script type="application\/json" id="portfolio-data">[\s\S]*?<\/script>)?/,main);
html=html.replace(/<link rel="stylesheet" href="styles\/(?:project-worlds|kinetic-portfolio|portfolio-hero|services)\.css">/g,'');
if(!html.includes('href="styles/portfolio.css"'))html=html.replace('</head>','<link rel="stylesheet" href="styles/portfolio.css">\n</head>');
html=html.replace('Co-founder at Xavik Labs</span></span>','Design · Websites · Film</span></span>');
html=html.replace(/<p class="footer-note">[\s\S]*?<\/p>/,'<p class="footer-note">© <span data-current-year>2026</span> · Design, websites &amp; film · Agra, India</p>');
html=html.replace(/<nav class="footer-links"[^>]*>[\s\S]*?<\/nav>/,`<nav class="footer-links" aria-label="Footer navigation">${[['#top','Back to top'],['about.html','About Himanshu'],['services.html','All services'],...workCollections,['ads.html','Brand case studies'],['blog/social-media-design-process-explained.html','Process'],['mailto:himanshunarwaria@gmail.com','Email']].map(([href,label])=>`<a href="${e(href)}">${e(label)}</a>`).join('')}</nav>`);
html=html.replace('  <script src="scripts/project-worlds-data.js" defer></script>\n','').replace('  <script src="scripts/project-worlds-data.js" defer></script>\r\n','');
if(!html.includes('src="scripts/portfolio.js"'))html=html.replace('<script src="scripts/project-worlds.js" defer></script>','<script src="scripts/project-worlds.js" defer></script>\n  <script src="scripts/portfolio.js" defer></script>');
fs.writeFileSync(file,html.replace(/[ \t]+$/gm,''));
console.log(`Built the static homepage with ${data.projects.length} projects and ${data.films.length} film selections.`);
