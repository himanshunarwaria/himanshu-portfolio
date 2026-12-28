// Makes the 1200x630 share image for each article: images/blog/<slug>.png.
//   node scripts/build-blog-cards.mjs                 -> only the ones that are missing
//   node scripts/build-blog-cards.mjs <slug> [<slug>] -> these again
// Needs Chrome or Chromium. If it is not in a usual place, set CHROME to its path.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {origin,person} from './seo-config.mjs';
import {night,moonlight} from './brand.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {articles}=JSON.parse(fs.readFileSync(path.join(root,'content/blog.json'),'utf8'));
const e=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const target=slug=>path.join(root,'images/blog',slug+'.png');
const asked=process.argv.slice(2);
for(const slug of asked)if(!articles.some(a=>a.slug===slug))throw Error('No such article: '+slug);
// Articles that still use the site-wide share image have no card of their own.
const own=articles.filter(a=>a.ogImage===`${origin}/images/blog/${a.slug}.png`);
const todo=asked.length?own.filter(a=>asked.includes(a.slug)):own.filter(a=>!fs.existsSync(target(a.slug)));

const playwright=[process.env.PLAYWRIGHT_BROWSERS_PATH,'/opt/pw-browsers',path.join(os.homedir(),'.cache/ms-playwright')].filter(dir=>dir&&fs.existsSync(dir))
  .flatMap(dir=>fs.readdirSync(dir).filter(name=>/^chromium-/.test(name)).map(name=>path.join(dir,name,'chrome-linux/chrome')));
const chrome=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',...playwright].find(file=>file&&fs.existsSync(file));
if(todo.length&&!chrome)throw Error('Chrome not found. Set CHROME to its path.');

const file=relative=>pathToFileURL(path.join(root,relative)).href;
const page=entry=>`<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:Outfit;src:url(${file('fonts/outfit-latin.woff2')});font-weight:100 900}
*{margin:0;box-sizing:border-box}
html,body{width:1200px;height:630px;overflow:hidden}
body{display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px;background:${night};color:${moonlight};font-family:Outfit,sans-serif}
h1{max-width:1000px;font-size:${entry.title.length>56?68:76}px;font-weight:500;line-height:1.12;letter-spacing:-.025em;text-wrap:balance}
footer{display:flex;align-items:center;justify-content:space-between;font-size:28px}
img{height:52px}
</style><h1>${e(entry.title)}</h1><footer><img src="${file('images/brand/logo-white.svg')}" alt="${e(person.name)}"><span>${e(entry.category)}</span></footer>`;

const work=fs.mkdtempSync(path.join(os.tmpdir(),'hn-cards-'));
const run=entry=>new Promise((resolve,reject)=>{
  const html=path.join(work,entry.slug+'.html');
  fs.writeFileSync(html,page(entry));
  const args=['--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files','--force-device-scale-factor=1','--window-size=1200,630','--virtual-time-budget=2000',`--user-data-dir=${path.join(work,'profile-'+entry.slug)}`,`--screenshot=${target(entry.slug)}`];
  if(process.platform==='linux')args.push('--no-sandbox');
  const child=spawn(chrome,[...args,pathToFileURL(html).href],{stdio:'ignore',timeout:40000});
  child.on('error',reject);
  child.on('exit',()=>fs.existsSync(target(entry.slug))?resolve():reject(Error('No image for '+entry.slug)));
});
fs.mkdirSync(path.join(root,'images/blog'),{recursive:true});
try{await Promise.all(todo.map(run));}
finally{try{fs.rmSync(work,{recursive:true,force:true,maxRetries:5,retryDelay:200});}catch{ /* Chrome can hold its profile a moment longer; the system clears temp. */ }}
console.log(todo.length?`Made ${todo.length} share images: ${todo.map(a=>a.slug).join(', ')}`:'Every article with its own share image already has one.');
