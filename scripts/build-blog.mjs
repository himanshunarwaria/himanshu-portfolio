// Builds the blog index and every article page from content/blog.json + content/blog/*.html.
// Prose and structured data come from those sources unchanged; this file owns only the shell.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {origin,person,website} from './seo-config.mjs';
import {analyticsTag} from './analytics.mjs';
import {fontLinks} from './site-fonts.mjs';
import {globalFooter} from './site-footer.mjs';
import {logo,icons,themeColor,shareImage} from './brand.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {articles}=JSON.parse(fs.readFileSync(path.join(root,'content/blog.json'),'utf8'));
const e=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=value=>JSON.stringify(value,null,2).replace(/</g,'\\u003c');
const strip=s=>s.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const arrow='<span aria-hidden="true">↗</span>';
const blogUrl=origin+'/blog/';
// Articles never carry a price as typed text: {{price:short}} becomes the figure in
// content/video-editing.json, so an article cannot disagree with the Video Editing page.
const videoPrices=JSON.parse(fs.readFileSync(path.join(root,'content/video-editing.json'),'utf8')).prices.en;
const withPrices=(text,where)=>text.replace(/\{\{price:(\w+)\}\}/g,(all,key)=>{
  if(typeof videoPrices[key]!=='number')throw Error(`Unknown price "${key}" in ${where}`);
  return '$'+videoPrices[key].toLocaleString('en-US');
});
const plain=s=>strip(s).replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const readable=iso=>{const [y,m,d]=iso.split('-').map(Number);return `${d} ${months[m-1]} ${y}`;};
const compact=iso=>{const [y,m,d]=iso.split('-').map(Number);return `${d} ${months[m-1].slice(0,3)} ${y}`;};
// 200 words a minute, measured on the article's own prose.
const readingTime=words=>Math.max(1,Math.round(words/200));

// twitter:* is passed separately: on these articles it was authored shorter than og:*.
const head=({title,description,keywords,canonical,ogTitle,ogDescription,ogImage,ogType,prefix,graph,extraLd,
  twitterTitle,twitterDescription,twitterImage})=>`  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${e(title)}</title>
  <meta name="description" content="${e(description)}">
${keywords?`  <meta name="keywords" content="${e(keywords)}">\n`:''}  <meta name="author" content="Himanshu Narwaria">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  ${themeColor}
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:site_name" content="Himanshu Narwaria">
  <meta property="og:title" content="${e(ogTitle)}">
  <meta property="og:description" content="${e(ogDescription)}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:alt" content="${e(ogTitle)} — Himanshu Narwaria">
  <meta property="og:locale" content="en_IN">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${e(twitterTitle||ogTitle)}">
  <meta name="twitter:description" content="${e(twitterDescription||ogDescription)}">
  <meta name="twitter:image" content="${twitterImage||ogImage}">
  ${icons(prefix)}
${fontLinks(prefix,'blog')}
  <link rel="stylesheet" href="${prefix}styles/blog.css">
  <link rel="stylesheet" href="${prefix}styles/site-footer.css">
  <link rel="stylesheet" href="${prefix}styles/accessibility-baseline.css">
  <link rel="stylesheet" href="${prefix}styles/seo-links.css">
  <script type="application/ld+json">${json(graph)}</script>${extraLd?`\n  <script type="application/ld+json">${extraLd}</script>`:''}`;

const header=(prefix,current)=>`  <header class="blog-header">
    <div class="blog-header-inner">
      <a class="blog-brand" href="${prefix}" aria-label="Himanshu Narwaria, home">${logo(prefix)}</a>
      <nav class="blog-nav" aria-label="Primary navigation">
        <a href="${prefix}#work">Work</a>
        <a href="${prefix}services.html">Services</a>
        <a href="${prefix}blog/"${current==='blog'?' aria-current="page"':''}>Blog</a>
        <a href="${prefix}about.html">About</a>
        <a class="blog-nav-cta" href="${prefix}#contact">Start a project</a>
      </nav>
    </div>
  </header>`;

// Kept in step with scripts/refresh-search-assets.mjs, which injects this band when absent.
const serviceNote=`  <aside class="related-service-note" aria-label="Related services"><p>Explore the services behind this article, or learn more about its author.</p><div><a href="../services.html">Creative services ${arrow}</a><a href="../about.html">About Himanshu Narwaria ${arrow}</a></div></aside>`;

const shell=({lang='en',headHtml,bodyClassExtra='',content,prefix,scripts=''})=>`<!DOCTYPE html>
<html lang="${lang}" class="blog-root">
<head>
${headHtml}
${analyticsTag}</head>
<body class="blog-page${bodyClassExtra}" id="top">
  <a class="skip-link" href="#main-content">Skip to main content</a>
${content}
${globalFooter(prefix)}
${scripts}</body>
</html>
`;

function tableOfContents(body){
  return [...body.matchAll(/id="(s\d+)"[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/g)]
    .map(([,id,label])=>({id,label:strip(label)}));
}

// Older articles carry a hand-written "schema" in blog.json. Without one it is built here.
const author={'@type':'Person','@id':person['@id'],name:person.name,url:person.url};
const buildSchema=(entry,canonical,words)=>({
  '@context':'https://schema.org','@type':'BlogPosting',
  headline:entry.title,description:entry.description,inLanguage:'en',
  author,publisher:author,url:canonical,
  datePublished:entry.datePublished,dateModified:entry.dateModified,
  mainEntityOfPage:{'@type':'WebPage','@id':canonical},
  keywords:entry.keywords.split(',').map(k=>k.trim()),
  articleSection:entry.articleSection,wordCount:words,image:entry.ogImage
});
// Questions marked up as <h3 class="faq-q"> + <div class="faq-a">, taken from the visible text.
const faqSchema=body=>{
  const items=[...body.matchAll(/<h3 class="faq-q">([\s\S]*?)<\/h3>\s*<div class="faq-a">([\s\S]*?)<\/div>/g)];
  return items.length?{'@type':'FAQPage',mainEntity:items.map(([,q,a])=>({'@type':'Question',name:plain(q),acceptedAnswer:{'@type':'Answer',text:plain(a)}}))}:null;
};

function article(entry){
  const prefix='../';
  const file='blog/'+entry.slug+'.html';
  const canonical=origin+'/'+file;
  let body=fs.readFileSync(path.join(root,'content/blog',entry.slug+'.html'),'utf8').replace(/\r\n/g,'\n').trim();
  body=withPrices(body,entry.slug);
  // Wide tables scroll inside their own container instead of pushing the page sideways.
  body=body.replace(/<table[\s\S]*?<\/table>/g,table=>`<div class="article-table-scroll" tabindex="0" role="region" aria-label="Comparison table">\n  ${table}\n</div>`);

  const words=strip(body).split(/\s+/).filter(Boolean).length;
  const minutes=readingTime(words);
  const toc=tableOfContents(body);
  const tocList=`<ol class="toc-list">${toc.map(item=>`<li><a href="#${item.id}">${e(item.label)}</a></li>`).join('')}</ol>`;
  const hasToc=toc.length>=4;

  const related=entry.related.map(item=>{
    const target=articles.find(a=>a.slug+'.html'===item.href);
    return {href:item.href,title:target?target.title:item.title};
  });

  const breadcrumb={'@type':'BreadcrumbList',itemListElement:[['Home','/'],['Blog','/blog/'],[entry.title,'/'+file]]
    .map(([name,url],position)=>({'@type':'ListItem',position:position+1,name,item:origin+url}))};

  const content=`  ${header(prefix,'blog')}
  <main class="blog-shell blog-shell--article" id="main-content" tabindex="-1">
    <nav class="blog-breadcrumb" aria-label="Breadcrumb">
      <a href="${prefix}">Home</a><span aria-hidden="true">/</span>
      <a href="${prefix}blog/">Blog</a><span aria-hidden="true">/</span>
      <span aria-current="page">${e(entry.category)}</span>
    </nav>
    <div class="blog-article-shell${hasToc?'':' blog-article-shell--plain'}">
      <div class="blog-article-col">
        <article class="blog-article">
          <header class="article-head">
            <p class="article-category">${e(entry.category)}</p>
            <h1${entry.title.length>58?' class="is-long"':''}>${e(entry.title)}</h1>
            <p class="article-standfirst">${e(entry.excerpt)}</p>
            <p class="article-byline">
              <a href="${prefix}about.html" rel="author">Himanshu Narwaria</a>
              <span class="sep" aria-hidden="true">·</span>
              <time datetime="${entry.datePublished}">${readable(entry.datePublished)}</time>
              <span class="sep" aria-hidden="true">·</span>
              <span>${minutes} min read</span>
            </p>
          </header>
${hasToc?`          <details class="toc-mobile">
            <summary>On this page</summary>
            ${tocList}
          </details>\n`:''}          <div class="article-body">
${body.split('\n').map(line=>line?'            '+line:line).join('\n')}
          </div>
        </article>

        <div class="article-end">
          <p class="article-context">Working on something similar? <a href="${e(entry.contextual.href)}">${entry.contextual.label} ${arrow}</a></p>
          <section class="article-related" aria-labelledby="related-heading">
            <h2 id="related-heading">Read next</h2>
            <ul>${related.map(item=>`<li><a href="${e(item.href)}"><span class="related-title">${e(item.title)}</span><span class="related-mark" aria-hidden="true">↗</span></a></li>`).join('')}</ul>
          </section>
          <a class="article-all" href="${prefix}blog/">All articles ${arrow}</a>
        </div>
      </div>
${hasToc?`      <aside class="article-aside" aria-label="Table of contents">
        <p class="toc-title">On this page</p>
        ${tocList}
      </aside>\n`:''}    </div>
  </main>
${serviceNote}`;

  const headHtml=head({
    title:entry.pageTitle,
    description:entry.description,
    keywords:entry.keywords,
    canonical,
    ogTitle:entry.ogTitle,
    ogDescription:entry.excerpt,
    ogImage:entry.ogImage,
    ogType:'article',
    twitterTitle:entry.twitterTitle,
    twitterDescription:entry.twitterDescription,
    twitterImage:entry.twitterImage,
    prefix,
    graph:entry.schema||buildSchema(entry,canonical,words),
    extraLd:json({'@context':'https://schema.org',...(faqSchema(body)?{'@graph':[breadcrumb,faqSchema(body)]}:breadcrumb)})
  });

  fs.writeFileSync(path.join(root,file),shell({
    headHtml,content,prefix,
    scripts:`${(entry.scripts||[]).map(name=>`  <script src="${prefix}scripts/${name}" defer></script>\n`).join('')}  <script src="${prefix}scripts/blog.js" defer></script>\n  <script src="${prefix}protect.js"></script>\n`
  }));
  return {slug:entry.slug,words,minutes,sections:toc.length,related:related.length};
}

const stats=articles.map(article);

// ---- Index ----
const indexTitle='Notes on Video Editing, Ads and Design | Himanshu Narwaria';
const indexDescription='Practical guides to video editing, video ads, motion graphics, social media and Amazon listings, by Himanshu Narwaria, a freelance editor and designer.';
const cards=articles.map((entry,i)=>{
  const {minutes}=stats[i];
  return `        <article class="blog-card">
          <p class="blog-card-meta"><span>${e(entry.category)}</span><span aria-hidden="true">·</span><time datetime="${entry.datePublished}">${compact(entry.datePublished)}</time><span aria-hidden="true">·</span><span>${minutes} min</span></p>
          <h2><a href="${e(entry.slug)}.html">${e(entry.title)}</a></h2>
          <p>${e(entry.excerpt)}</p>
          <span class="blog-card-more">Read the article <span aria-hidden="true">↗</span></span>
        </article>`;
}).join('\n');

const indexGraph={'@context':'https://schema.org','@graph':[person,website,
  {'@type':'Blog','@id':blogUrl+'#blog',url:blogUrl,name:'Notes & insights',description:indexDescription,inLanguage:'en',publisher:{'@id':person['@id']},
    // image and mainEntityOfPage are spelled out so refresh-search-assets.mjs leaves these alone
    // (its normaliser would otherwise point every nested post at the index URL).
    blogPost:articles.map(a=>({'@type':'BlogPosting','@id':origin+'/blog/'+a.slug+'.html','headline':a.schema?a.schema.headline:a.title,url:origin+'/blog/'+a.slug+'.html',datePublished:a.datePublished,dateModified:a.dateModified,author:{'@id':person['@id']},image:a.ogImage,mainEntityOfPage:{'@type':'WebPage','@id':origin+'/blog/'+a.slug+'.html'}}))},
  {'@type':'CollectionPage','@id':blogUrl+'#webpage',url:blogUrl,name:indexTitle,description:indexDescription,inLanguage:'en',isPartOf:{'@id':website['@id']},about:{'@id':person['@id']},mainEntity:{'@id':blogUrl+'#blog'}},
  {'@type':'BreadcrumbList',itemListElement:[['Home','/'],['Blog','/blog/']].map(([name,url],position)=>({'@type':'ListItem',position:position+1,name,item:origin+url}))}
]};

const indexContent=`  ${header('../','blog')}
  <main class="blog-shell" id="main-content" tabindex="-1">
    <nav class="blog-breadcrumb" aria-label="Breadcrumb">
      <a href="../">Home</a><span aria-hidden="true">/</span>
      <span aria-current="page">Blog</span>
    </nav>
    <div class="blog-index-head">
      <p class="blog-eyebrow">The notebook</p>
      <h1>Notes &amp; insights.</h1>
      <p>Practical writing on the work itself: video editing, ads, motion graphics, social media, Amazon listings, and what they cost.</p>
      <p class="blog-count">${String(articles.length).padStart(2,'0')} published articles</p>
    </div>
    <div class="blog-grid">
${cards}
    </div>
  </main>`;

fs.writeFileSync(path.join(root,'blog/index.html'),shell({
  headHtml:head({title:indexTitle,description:indexDescription,keywords:'video editing blog, video ads, motion graphics, social media design, amazon listing design, Himanshu Narwaria',
    canonical:blogUrl,ogTitle:'Notes & insights',ogDescription:indexDescription,ogImage:origin+'/'+shareImage,ogType:'website',prefix:'../',graph:indexGraph}),
  content:indexContent,prefix:'../'
}));

console.log(`Built the blog index and ${stats.length} articles: ${stats.map(s=>`${s.slug} (${s.words}w, ${s.minutes}min, ${s.sections} sections)`).join('; ')}`);
