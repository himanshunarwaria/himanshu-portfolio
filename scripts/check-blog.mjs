// Checks one or more articles before they are published. Changes nothing.
//   node scripts/check-blog.mjs <slug> [<slug>]
// PROBLEM: must be fixed (exit code 1). CHECK: a person or agent has to look and decide.
// It cannot tell whether a sentence is true. It lists the sentences with numbers so that each
// one can be compared with its source.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {origin} from './seo-config.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {articles}=JSON.parse(fs.readFileSync(path.join(root,'content/blog.json'),'utf8'));
const prices=Object.values(JSON.parse(fs.readFileSync(path.join(root,'content/video-editing.json'),'utf8')).prices.en).filter(Number);
const slugs=process.argv.slice(2);
if(!slugs.length)throw Error('Name at least one article slug');
const strip=s=>s.replace(/<script[\s\S]*?<\/script>/g,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const today=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10); // India
let failed=false;

async function status(url){
  try{
    const response=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36','accept-language':'en-US,en'},redirect:'follow',signal:AbortSignal.timeout(15000)});
    return response.status;
  }catch{return 'no answer';}
}

for(const slug of slugs){
  const problems=[],checks=[];
  const problem=text=>problems.push(text),check=text=>checks.push(text);
  const entry=articles.find(a=>a.slug===slug);
  const file=path.join(root,'content/blog',slug+'.html');
  if(!entry||!fs.existsSync(file)){console.log(`${slug}\n  PROBLEM needs both an entry in content/blog.json and content/blog/${slug}.html`);failed=true;continue;}
  const body=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');

  // Search result text
  for(const key of ['title','pageTitle','category','description','excerpt','keywords','ogTitle','ogImage','datePublished','dateModified','articleSection'])if(!entry[key])problem(`blog.json: "${key}" is missing`);
  if(entry.pageTitle?.length>60)problem(`pageTitle is ${entry.pageTitle.length} characters; keep it to 60`);
  if(entry.description&&(entry.description.length<110||entry.description.length>158))problem(`description is ${entry.description.length} characters; aim for 110 to 158`);
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||/20\d\d/.test(slug))problem('slug: lower-case words and hyphens, no year');
  for(const key of ['datePublished','dateModified'])if(entry[key]>today)problem(`${key} is in the future: ${entry[key]}`);
  if(entry.ogImage?.startsWith(origin)&&!fs.existsSync(path.join(root,entry.ogImage.slice(origin.length+1))))problem('share image is missing; run build-blog-cards.mjs');
  const phrase=a=>a.keywords.split(',')[0].trim().toLowerCase();
  for(const other of articles.filter(a=>a!==entry)){
    if(phrase(other)===phrase(entry))problem(`same main search phrase as ${other.slug}: "${phrase(entry)}"`);
    if(other.pageTitle===entry.pageTitle||other.description===entry.description)problem(`same title or description as ${other.slug}`);
  }

  // Structure
  if(!body.includes('class="short-answer"'))problem('no short answer box at the top');
  const sections=[...body.matchAll(/id="(s\d+)"/g)].map(m=>m[1]);
  if(sections.length<4)problem(`only ${sections.length} sections; the table of contents needs 4`);
  if(new Set(sections).size!==sections.length)problem('a section id is used twice');
  const questions=(body.match(/<h3 class="faq-q">/g)||[]).length;
  if(questions<3||questions!==(body.match(/<\/h3><div class="faq-a">/g)||[]).length)problem('needs at least 3 questions, each written as <h3 class="faq-q">…</h3><div class="faq-a">…</div>');
  if(!body.includes('class="article-cta"'))problem('no closing call to action');
  const words=strip(body).split(' ').length;
  if(words<700)check(`only ${words} words: is the question fully answered?`);
  for(const [tag] of body.matchAll(/<(?:img|video)\b[^>]*>/g)){
    if(!/\bwidth="\d+"/.test(tag)||!/\bheight="\d+"/.test(tag))problem('image or video without width and height: '+tag.slice(0,90));
    if(!/\b(?:alt|aria-label)="[^"]+"/.test(tag))problem('image or video without a description: '+tag.slice(0,90));
    for(const [,src] of tag.matchAll(/\b(?:src|poster)="([^"]+)"/g))if(!/^https?:/.test(src)&&!fs.existsSync(path.join(root,'blog',src)))problem('file not found: '+src);
  }

  // Links
  const links=[...body.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)].map(m=>({tag:m[0],href:m[1].replace(/&amp;/g,'&')}));
  const outside=[...new Set(links.filter(l=>/^https?:/.test(l.href)).map(l=>l.href))];
  const inside=links.filter(l=>!/^(https?:|mailto:|#)/.test(l.href));
  if(outside.length<3)problem(`only ${outside.length} outside sources linked; at least 3`);
  if(inside.length<3)problem(`only ${inside.length} links to our own pages; at least 3`);
  if(!inside.some(l=>l.href.startsWith('../')))problem('no link to a service page');
  for(const l of links)if(/^https?:/.test(l.href)&&!/rel="noopener noreferrer"/.test(l.tag))problem('outside link without rel="noopener noreferrer": '+l.href);
  const answers=await Promise.all(outside.map(async url=>[url,await status(url)]));
  for(const [url,code] of answers){
    if(code===404||code===410)problem(`source is gone (${code}): ${url}`);
    else if(code!==200)check(`source did not open for this script (${code}); open it another way: ${url}`);
  }

  // Wording and numbers
  for(const price of prices)if(new RegExp('\\$'+price.toLocaleString('en-US')+'(?![\\d,])').test(body))check(`$${price.toLocaleString('en-US')} is typed by hand and equals one of our prices; if it is ours, write {{price:…}}`);
  const filler=body.match(/\b(?:delve|game.?changer|unlock(?:ing)?|seamless(?:ly)?|elevate|supercharge|in today’s|ever-evolving|look no further)\b/gi);
  if(filler)problem('filler words: '+[...new Set(filler)].join(', '));
  const numbered=[...body.matchAll(/<(p|li|td)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m=>strip(m[2]).replace(/\{\{price:\w+\}\}/g,'')).filter(t=>/[$€£₹]\s?\d|\d\s?%|\d[\d,.]*\s?(?:million|billion|seconds?|minutes?|hours?|pixels|px)\b/i.test(t));

  console.log(`${slug}: ${words} words, ${sections.length} sections, ${questions} questions, ${outside.length} sources, ${inside.length} own links, title ${entry.pageTitle?.length}, description ${entry.description?.length}`);
  problems.forEach(t=>console.log('  PROBLEM '+t));
  checks.forEach(t=>console.log('  CHECK   '+t));
  console.log(`  ${numbered.length} passages contain figures. Compare each with its source:`);
  numbered.forEach(t=>console.log('    - '+t.slice(0,230)));
  if(problems.length)failed=true;
}
if(failed)process.exitCode=1;
