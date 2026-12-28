// The Video Editing landing page, in English and Hindi, from content/video-editing.json.
//   video-editing.html      hi/video-editing.html
// Prices, scopes and the matching structured data all come from the "prices" object in that file,
// so the number a visitor reads and the number a search engine reads cannot drift apart.
// services.json still holds the short card text for this service (homepage and services.html).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {origin,person,website} from './seo-config.mjs';
import {analyticsTag} from './analytics.mjs';
import {fontLinks} from './site-fonts.mjs';
import {globalFooter} from './site-footer.mjs';
import {icons,night} from './brand.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const data=read('content/video-editing.json');
const accessKey=read('content/contact-form.json').web3formsAccessKey;
const e=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ref={'@id':person['@id']};
const phone='917089271701';
const phoneText='+91 70892 71701';
const email='himanshunarwaria@gmail.com';
const external='target="_blank" rel="noopener noreferrer"';
const routes={en:'video-editing.html',hi:'hi/video-editing.html'};
const urls={en:origin+'/'+routes.en,hi:origin+'/'+routes.hi};
const size={wide:[1280,720],tall:[720,1280]};
const icon={
  play:'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',
  pause:'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>'
};
// Subtitles are optional: a video with content at videos/subtitles/<name>.<lang>.vtt gets a track.
// A video can also list its own tracks per page language, as [kind, language, label].
const trackFor=(video,lang)=>`videos/subtitles/${path.basename(video.src,'.mp4')}.${lang}.vtt`;

function build(lang){
  const t=data[lang],ui=t.ui,p=data.prices[lang],pre=lang==='hi'?'../':'';
  const other=lang==='hi'?'en':'hi';
  const otherHref=lang==='hi'?'../video-editing.html':'hi/video-editing.html';
  const money=n=>(p.currency==='INR'?'₹':'$')+n.toLocaleString(p.currency==='INR'?'en-IN':'en-US');
  const from=n=>lang==='hi'?`${money(n)} ${ui.from}`:`${ui.from} ${money(n)}`;
  const fill=text=>e(text).replace(/\{(\w+)\}/g,(all,key)=>key in p?money(p[key]):all);
  // Latin names inside Hindi copy are marked, so screen readers switch voice.
  const latin=text=>lang==='hi'&&/^[\x20-\x7e’…]+$/.test(text)?` lang="en"`:'';
  const wa=`https://wa.me/${phone}?text=${encodeURIComponent(t.contact.waText)}`;
  const file=x=>{if(!fs.existsSync(path.join(root,x)))throw Error('Missing file: '+x);return pre+x;};
  const site=href=>pre+href;
  const arrow='<span aria-hidden="true">↗</span>';

  // ------------------------------------------------------------------ videos
  const card=(item,{level='h4',lazy=true}={})=>{
    const v=data.videos[item.video];
    if(!v)throw Error('Unknown video: '+item.video);
    const [w,h]=/motion-films\/.*-wide/.test(v.poster)?[960,540]:size[v.shape];
    const track=trackFor(v,'en');
    const tracks=v.tracks?v.tracks[lang].map(([kind,code,label])=>`<track kind="${kind}" src="${file(trackFor(v,code))}" srclang="${code}" label="${e(label)}">`).join(''):v.hindi&&lang==='en'&&fs.existsSync(path.join(root,track))?`<track kind="subtitles" src="${pre+track}" srclang="en" label="English">`:'';
    const badge=v.client?ui.client:ui.own;
    return `<li class="ve-item ve-item--${v.shape}" id="${item.video}" data-need="${needOf(item,v)}"><figure><div class="ve-frame"><video src="${file(v.src)}" preload="none" playsinline controls aria-label="${e(item.title)}, ${e(item.kind)}">${tracks}</video><button class="ve-play" type="button" aria-label="${e(ui.play)} ${e(item.title)}"><img src="${file(v.poster)}" alt="${e(item.title)}, ${e(item.kind)}, ${e(badge)}" width="${w}" height="${h}"${lazy?' loading="lazy"':''} decoding="async"><span>${icon.play}</span></button><noscript><video src="${file(v.src)}" poster="${file(v.poster)}" preload="none" playsinline controls>${tracks}</video></noscript></div><figcaption><${level}${latin(item.title)}>${e(item.title)}</${level}><p class="ve-kind"><b>${e(badge)}</b> ${e(item.kind.replace(/ · /g,'\u00a0· '))}</p>${item.text?`<p class="ve-about">${e(item.text)}</p>`:''}${item.credits?credits(item.credits):''}</figcaption></figure></li>`;
  };
  // Which package a video leads to when the visitor asks for one like it.
  const needOf=(item,v)=>v.need||(/^PT[2-9]M/.test(v.length)?'explainer':v.youtube?'short':'ad');
  // Credits may hold links, written [label](address).
  const linked=text=>e(text).replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g,(all,label,href)=>`<a href="${href}" ${external}${latin(label)}>${label}</a>`);
  const credits=c=>`\n        <details class="ve-credits"><summary>${e(c.label)}</summary><ul>${c.items.map(x=>`<li>${linked(x)}</li>`).join('')}</ul></details>`;
  const group=g=>`
      <div class="ve-group" id="${g.id}">
        ${g.heading?`<div class="ve-group-head"><h3>${e(g.heading)}</h3>${g.price?`<a href="#prices">${fill(g.price)} <span aria-hidden="true">↓</span></a>`:`<p>${e(g.aside)}</p>`}</div>`:''}
        <ul class="ve-row ve-row--${g.layout}">
          ${g.items.map(i=>card(i)).join('\n          ')}
        </ul>${g.note?`\n        <p class="ve-note">${e(g.note)}</p>`:''}
      </div>`;
  const c=data.photo;
  const work=`
    <section class="ve-work ve-wrap" id="work" aria-labelledby="work-title">
      <div class="ve-head"><h2 id="work-title">${e(t.work.heading)}</h2><p>${e(t.work.intro)}</p></div>${t.work.groups.map(group).join('')}
      <details class="ve-more" id="${t.work.more.id}">
        <summary><span>${e(t.work.more.label)}</span></summary>
        <ul class="ve-row ve-row--three">
          ${t.work.more.items.map(i=>card(i,{level:'h3'})).join('\n          ')}
        </ul>
        <p class="ve-note">${e(t.work.photoCredit)}: <a href="${e(c.href)}" ${external} lang="en">${e(c.work)}</a> ${e(t.work.by)} <span lang="en">${e(c.by)}</span>, <a href="${e(c.licenceHref)}" ${external} lang="en">${e(c.licence)}</a>, ${e(t.work.photoChanges)}${lang==='hi'?'।':'.'} ${e(t.work.moonCredit)}</p>
      </details>
      <div class="ve-samples" id="no-free-samples"><h2>${t.samples.heading.map(x=>`<span>${e(x)}</span>`).join(' ')}</h2><div>${t.samples.text.map(x=>`<p>${fill(x)}</p>`).join('')}</div></div>
    </section>`;

  // -------------------------------------------------------------- first screen
  const h=t.hero;
  const priceOf={ad:from(p.ad2d),explainer:money(p.explainer),short:money(p.short)};
  const main=lang==='hi'?`<a class="ve-button" href="${e(wa)}" ${external} data-main-cta>${e(t.contact.whatsapp)}</a>`:`<a class="ve-button" href="#project-contact" data-main-cta>${e(ui.hire)}</a>`;
  const navCta=lang==='hi'?`<a class="ve-nav-cta" href="${e(wa)}" ${external}>${e(ui.hire)}</a>`:`<a class="ve-nav-cta" href="#project-contact">${e(ui.hire)}</a>`;
  const proof=h.proof.map(x=>{
    const v=x.video&&data.videos[x.video];
    const link=v?`href="${v.youtube}" ${external}`:`href="${x.href}"`;
    return `<li><a ${link}><img src="${file(`images/reel/${x.image}.webp`)}" alt="" width="192" height="240" decoding="async"><span><b>${e(x.figure)} ${v?arrow:'<span aria-hidden="true">↓</span>'}</b> ${e(x.text)}${v?`<span class="ve-sr"> (${e(ui.newTab)})</span>`:''}</span></a></li>`;
  }).join('');
  const header=`<header class="ve-header"><div class="ve-wrap"><a class="ve-logo" href="/" aria-label="Himanshu Narwaria, ${e(ui.home)}"><img src="${pre}images/brand/logo-white.svg" alt="Himanshu Narwaria" width="230" height="40"></a><nav aria-label="${e(ui.nav)}"><a href="#work">${e(ui.work)}</a><a href="#prices">${e(ui.prices)}</a><a class="ve-nav-about" href="#about">${e(ui.about)}</a>${navCta}</nav></div></header>`;
  const hero=`
    <section class="ve-hero" aria-labelledby="page-title">
      <div class="ve-wrap ve-crumbs"><nav aria-label="${e(ui.breadcrumb)}"><a href="/">${e(ui.home)}</a><span aria-hidden="true">/</span><a href="${site('services.html')}">${e(ui.services)}</a><span aria-hidden="true">/</span><span aria-current="page">${e(ui.here)}</span></nav><a class="ve-lang" href="${otherHref}" lang="${other}" hreflang="${other}" title="${e(ui.otherTitle)}">${e(ui.otherLabel)}</a></div>
      <div class="ve-stage">
        <div class="ve-pitch">
          <p class="ve-label">${e(h.label)}<span> · ${e(h.labelMore)}</span></p>
          <h1 id="page-title">${e(h.h1)}<em>${e(h.accent)}</em></h1>
          <p class="ve-lead">${e(h.lead)}</p>
          <div class="ve-actions">${main}<a class="ve-link" href="#work">${e(h.watch)} <span aria-hidden="true">↓</span></a></div>
          <ul class="ve-from">${['ad','explainer','short'].map(k=>`<li><a href="#prices"><span>${e(h.priceLabels[k])}</span> <b>${priceOf[k]}</b></a></li>`).join('')}</ul>
        </div>
        <figure class="ve-reel">
          <div class="ve-screen" data-reel data-large="${file('videos/reel/showreel-wide.mp4')}" data-small="${file('videos/reel/showreel-small.mp4')}">
            <picture><source media="(max-width: 700px)" srcset="${file('images/reel/showreel-small.webp')}"><img src="${file('images/reel/showreel-wide.webp')}" alt="${e(h.reelLabel)}" width="1280" height="720" fetchpriority="high"></picture>
            <video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" hidden></video>
            <button class="ve-reel-toggle" type="button" data-play="${e(ui.playReel)}" data-pause="${e(ui.pauseReel)}" aria-label="${e(ui.playReel)}" hidden><span data-icon="play">${icon.play}</span><span data-icon="pause">${icon.pause}</span></button>
          </div>
          <figcaption>${e(h.reelNote)}</figcaption>
        </figure>
      </div>
      <div class="ve-wrap ve-proof"><ul>${proof}</ul><p>${e(h.proofNote)}</p></div>
    </section>`;

  // ------------------------------------------------------------------- prices
  const pr=t.pricing;
  const priceLine=([kind,key,starts])=>`<p class="ve-price">${kind?`<span>${e(kind)}</span> `:''}<b>${starts?from(p[key]):money(p[key])}</b></p>`;
  const pack=k=>`<article class="ve-pack" data-reveal><h3>${e(k.name)}</h3><p class="ve-for">${e(k.for)}</p><div class="ve-prices">${k.prices.map(priceLine).join('')}</div><ul>${k.scope.map(x=>`<li>${e(x)}</li>`).join('')}</ul><p class="ve-example">${e(ui.example)}: ${k.examples.map(([kind,id])=>`<a href="#${id}">${kind?e(kind)+' ':''}<span${latin(titleOf(id))}>${e(titleOf(id))}</span></a>`).join(', ')}</p><a class="ve-choose" href="#project-contact" data-need="${k.need}">${e(pr.choose)}<span class="ve-sr">: ${e(k.name)}</span></a></article>`;
  const titleOf=id=>t.work.groups.flatMap(g=>g.items).find(i=>i.video===id).title;
  const m=pr.monthly;
  const extra=(x,price,unit)=>`<div class="ve-extra"><h3>${e(x.name)}</h3><p>${e(x.text)}</p><p class="ve-price"><b>${price}</b>${unit?` <span>${e(unit)}</span>`:''}</p><a class="ve-choose" href="#project-contact" data-need="${x.need}">${e(pr.choose)}<span class="ve-sr">: ${e(x.name)}</span></a></div>`;
  const prices=`
    <section class="ve-pricing" id="prices" aria-labelledby="prices-title"><div class="ve-wrap">
      <div class="ve-head"><h2 id="prices-title">${e(pr.heading)}</h2><p>${e(pr.intro)}</p></div>
      <div class="ve-packs">${pr.packages.map(pack).join('')}</div>
      ${extra(m,money(p.monthly),m.unit)}
      ${extra(pr.storyboard,money(p.storyboard))}
      <div class="ve-terms"><h3>${e(pr.termsHeading)}</h3><ul>${pr.terms.map(x=>`<li>${fill(x)}</li>`).join('')}</ul><p>${e(pr.currencyNote[0])} <a href="${otherHref}" hreflang="${other}">${e(pr.currencyNote[1])}</a>${lang==='hi'?'।':'.'}</p></div>
    </div></section>`;

  // ---------------------------------------------------------- the person, steps, questions
  const w=t.who;
  const who=`
    <section class="ve-who ve-wrap" id="about" aria-labelledby="about-title">
      <img src="${file('images/hero/portrait-studio.webp')}" alt="${e(w.photoAlt)}" width="720" height="900" loading="lazy" decoding="async">
      <div><h2 id="about-title">${e(w.heading)}</h2>${w.text.map(x=>`<p>${e(x)}</p>`).join('')}<ul>${w.links.map(([label,href])=>`<li><a href="${site(href)}">${e(label)}</a></li>`).join('')}</ul>${w.linksNote?`<p class="ve-note">${e(w.linksNote)}</p>`:''}</div>
    </section>`;
  const steps=`
    <section class="ve-steps ve-wrap" aria-labelledby="steps-title"><h2 id="steps-title">${e(t.steps.heading)}</h2><ol>${t.steps.items.map(([title,text])=>`<li><h3>${e(title)}</h3><p>${e(text)}</p></li>`).join('')}</ol></section>`;
  const faq=`
    <section class="ve-faq ve-wrap" aria-labelledby="faq-title"><h2 id="faq-title">${e(t.faq.heading)}</h2><div>${t.faq.items.map(([q,a])=>`<details><summary>${e(q)}</summary><p>${fill(a)}</p></details>`).join('')}</div></section>`;

  // ------------------------------------------------------------------ contact
  const k=t.contact,f=k.form;
  const field=(name,label,control,extra='')=>`<div class="ve-field${extra}"><label for="ve-${name}">${e(label)}</label>${control}<p class="ve-error" id="ve-${name}-error" hidden></p></div>`;
  const form=`<form class="ve-form" id="video-form" action="https://api.web3forms.com/submit" method="post">
          ${k.formHeading?`<h3>${e(k.formHeading)}</h3>`:''}
          <input type="hidden" name="access_key" value="${e(accessKey)}"><input type="hidden" name="subject" value="${e(f.subject)}"><input type="hidden" name="from_name" value="himanshunarwaria.in">
          <div class="ve-trap" aria-hidden="true"><label for="ve-website">${e(f.honeypot)}</label><input id="ve-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
          ${field('name',f.name,'<input id="ve-name" name="name" type="text" autocomplete="name" required aria-describedby="ve-name-error">')}
          ${field('email',f.email,'<input id="ve-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="ve-email-error">')}
          ${field('need',f.need,`<select id="ve-need" name="need" required aria-describedby="ve-need-error"><option value="">${e(f.choose)}</option>${f.options.map(([value,label])=>`<option value="${e(label)}" data-need="${value}">${e(label)}</option>`).join('')}</select>`,' ve-field--full')}
          ${field('message',f.message,`<textarea id="ve-message" name="message" rows="5" required aria-describedby="ve-message-help ve-message-error"></textarea><p class="ve-help" id="ve-message-help">${e(f.help)}</p>`,' ve-field--full')}
          <button class="ve-button" type="submit">${e(f.submit)}</button>
          <p class="ve-status" role="status" aria-live="polite"></p>
        </form>`;
  const direct=`<div class="ve-direct"><h3>${e(k.direct)}</h3>${lang==='hi'?`<a class="ve-button" href="${e(wa)}" ${external}>${e(k.whatsapp)}</a><p><a href="tel:+${phone}">${phoneText}</a></p>`:`<p><span>${e(k.whatsapp)}</span> <a href="${e(wa)}" ${external}>${phoneText}</a></p>`}<p><span>${e(k.emailLabel)}</span> <a href="mailto:${email}">${email}</a></p></div>`;
  const contact=`
    <section class="ve-contact" id="project-contact" aria-labelledby="contact-title"><div class="ve-wrap">
      <div><h2 id="contact-title">${e(k.heading)}</h2><p class="ve-lead">${e(k.text)}</p>${direct}</div>
      ${form}
    </div></section>`;

  // ---------------------------------------------------------- structured data
  const offer=(key,name,description,minimum)=>{
    const node={'@type':'Offer',name,description,url:urls[lang]+'#prices',priceCurrency:p.currency};
    if(minimum)node.priceSpecification={'@type':'PriceSpecification',minPrice:p[key],priceCurrency:p.currency};
    else node.price=p[key];
    return node;
  };
  const [ad,explainer,short]=pr.packages;
  const catalogue=[
    offer('ad2d',`${ad.name} (2D)`,ad.scope.join('. '),true),
    offer('ad3d',`${ad.name} (3D)`,ad.scope.join('. '),true),
    offer('explainer',explainer.name,explainer.scope.join('. ')),
    offer('short',short.name,short.scope.join('. ')),
    {...offer('monthly',m.name,m.text),price:undefined,priceSpecification:{'@type':'UnitPriceSpecification',price:p.monthly,priceCurrency:p.currency,unitCode:'MON'}},
    offer('storyboard',pr.storyboard.name,pr.storyboard.text)
  ];
  const videos=t.work.groups.flatMap(g=>g.items).filter(i=>data.videos[i.video].published).map(i=>{
    const v=data.videos[i.video];
    return {'@type':'VideoObject','@id':`${urls[lang]}#${i.video}`,name:i.title,description:i.text,thumbnailUrl:origin+'/'+v.poster,contentUrl:origin+'/'+v.src,uploadDate:v.published+'T00:00:00+05:30',duration:v.length,...(v.hindi?{inLanguage:'hi'}:{}),...(v.youtube?{sameAs:v.youtube,editor:ref}:{creator:ref})};
  });
  const service={'@type':'Service','@id':urls[lang]+'#service',name:lang==='hi'?'वीडियो एडिटिंग और मोशन ग्राफ़िक्स':'Freelance video editing and motion graphics',serviceType:'Video editing',description:t.description,url:urls[lang],provider:ref,areaServed:{'@type':'Place',name:'Worldwide'},availableChannel:{'@type':'ServiceChannel',serviceUrl:urls[lang]+'#project-contact',availableLanguage:['en','hi']},hasOfferCatalog:{'@type':'OfferCatalog',name:pr.heading,itemListElement:catalogue}};
  const graph=[person,website,
    {'@type':'WebPage','@id':urls[lang]+'#webpage',url:urls[lang],name:t.title,description:t.description,inLanguage:lang,dateModified:data.updated,isPartOf:{'@id':website['@id']},primaryImageOfPage:origin+'/images/reel/showreel-wide.webp',mainEntity:{'@id':service['@id']},author:ref},
    service,
    {'@type':'BreadcrumbList',itemListElement:[[ui.home,'/'],[ui.services,'/services.html'],[ui.here,'/'+routes[lang]]].map(([name,url],index)=>({'@type':'ListItem',position:index+1,name,item:origin+url}))},
    ...videos];
  const share=`images/reel/share-video-editing${lang==='hi'?'-hindi':''}.jpg`;
  if(!fs.existsSync(path.join(root,share)))throw Error('Missing share image: '+share);

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${e(t.title)}</title>
  <meta name="description" content="${e(t.description)}">
  <meta name="author" content="Himanshu Narwaria">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="theme-color" content="${night}">
  <link rel="canonical" href="${urls[lang]}">
  <link rel="alternate" hreflang="en" href="${urls.en}">
  <link rel="alternate" hreflang="hi" href="${urls.hi}">
  <link rel="alternate" hreflang="x-default" href="${urls.en}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${urls[lang]}">
  <meta property="og:site_name" content="Himanshu Narwaria">
  <meta property="og:title" content="${e(t.title)}">
  <meta property="og:description" content="${e(t.description)}">
  <meta property="og:image" content="${origin}/${share}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${e(t.shareAlt)}">
  <meta property="og:locale" content="${lang==='hi'?'hi_IN':'en_US'}">
  <meta property="og:locale:alternate" content="${lang==='hi'?'en_US':'hi_IN'}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${e(t.title)}">
  <meta name="twitter:description" content="${e(t.description)}">
  <meta name="twitter:image" content="${origin}/${share}">
  <script>document.documentElement.classList.add('js');</script>
  ${icons(pre)}
${fontLinks(pre,lang==='hi'?'videoHindi':'video')}
  <link rel="stylesheet" href="${pre}styles/video-editor.css">
  <link rel="stylesheet" href="${pre}styles/site-footer.css">
  <link rel="stylesheet" href="${pre}styles/accessibility-baseline.css">
  <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph},null,2).replace(/</g,'\\u003c')}</script>
  <script defer src="${pre}scripts/video-editor.js" onerror="document.documentElement.classList.add('ve-plain')"></script>
${analyticsTag}</head>
<body class="ve-page" id="top">
  <a class="skip-link" href="#main-content">${e(ui.skip)}</a>
  ${header}
  <main id="main-content" tabindex="-1">${hero}${work}${prices}${who}${steps}${faq}${contact}
  </main>
  <div lang="en">${globalFooter(pre)}</div>
  <script type="application/json" id="video-form-messages">${JSON.stringify({...t.messages,to:email,subject:f.subject,close:ui.close,like:ui.like}).replace(/</g,'\\u003c')}</script>
</body>
</html>
`;
}

fs.mkdirSync(path.join(root,'hi'),{recursive:true});
for(const lang of ['en','hi'])fs.writeFileSync(path.join(root,routes[lang]),build(lang));
console.log(`Generated ${routes.en} and ${routes.hi}.`);
