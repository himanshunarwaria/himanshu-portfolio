// The brand collection pages (social-media/, listing/, meta-ads/, ads.html, banners.html)
// are the destination of most primary actions on the site, but each shipped with a two-link
// footer and no route to the rest of the site or to an enquiry. This gives them the shared
// footer and turns their blank mailto links into a prepared draft.
// Idempotent: safe to re-run after editing any of those pages.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {globalFooter} from './site-footer.mjs';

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

let updated=0,skipped=0;
const changes={footer:0,drafts:0,lazy:0,filler:0};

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
  }

  // 2. Blank mailto links become a prepared draft naming the work.
  const draft=draftHref(brand,kind);
  if(html.includes('href="mailto:himanshunarwaria@gmail.com"')){
    html=html.split('href="mailto:himanshunarwaria@gmail.com"').join(`href="${draft.replace(/&/g,'&amp;')}"`);
    changes.drafts++;
  }

  // 3. Gallery images below the fold should not compete with the first screen.
  const lazied=html.replace(/<img\b(?![^>]*\bloading=)(?![^>]*fetchpriority)([^>]*)>/g,(tag,attrs)=>{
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

  if(html!==before){fs.writeFileSync(full,html);updated++;}else skipped++;
}

console.log(`Collection chrome: ${updated} pages updated, ${skipped} already current.`);
console.log(`  shared footer added: ${changes.footer} · mailto drafts prepared: ${changes.drafts} · images lazied: ${changes.lazy} · filler copy replaced: ${changes.filler}`);
