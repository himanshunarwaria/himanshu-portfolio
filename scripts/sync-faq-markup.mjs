// Google requires FAQPage markup to match the Q&A actually visible on the page.
// Several collection pages carry questions worded differently from their visible heading
// (the markup appends the brand name). This rewrites each marked-up question to the
// heading a visitor can see. Idempotent: re-run after editing any collection page.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const skip=new Set(['.git','node_modules','images','artifacts','content','extra','internal']);
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>
  skip.has(x.name)?[]:x.isDirectory()?walk(path.join(d,x.name)):x.name.endsWith('.html')?[path.join(d,x.name)]:[]);

const decode=s=>String(s).replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;/g,' ');
const visibleText=h=>decode(h.replace(/<script[\s\S]*?<\/script>/g,' ').replace(/<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ');
const words=s=>new Set(String(s).toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(w=>w.length>2));
const overlap=(a,b)=>{const A=words(a),B=words(b);if(!A.size||!B.size)return 0;
  let hit=0;for(const w of A)if(B.has(w))hit++;return hit/Math.max(A.size,B.size);};

let scanned=0,changed=0,rewritten=0;
const unresolved=[];

for(const file of walk(root)){
  const rel=path.relative(root,file).split(path.sep).join('/');
  const before=fs.readFileSync(file,'utf8');
  if(!before.includes('"FAQPage"'))continue;
  scanned++;
  const vis=visibleText(before);
  // Visible questions, taken from the headings a reader actually sees.
  const headings=[...before.matchAll(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/g)]
    .map(m=>decode(m[1].replace(/<[^>]+>/g,'')).replace(/\s+/g,' ').trim())
    .filter(t=>t.endsWith('?')&&t.length<120);

  let html=before;
  html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(all,body)=>{
    let data; try{data=JSON.parse(body);}catch{return all;}
    let touched=false;
    const visit=node=>{
      if(!node||typeof node!=='object')return;
      if(Array.isArray(node))return node.forEach(visit);
      if(node['@type']==='FAQPage'&&Array.isArray(node.mainEntity)){
        for(const q of node.mainEntity){
          if(!q||!q.name)continue;
          if(vis.includes(q.name))continue;                     // already matches
          const best=headings
            .map(h=>({h,score:overlap(q.name,h)}))
            .sort((a,b)=>b.score-a.score)[0];
          if(best&&best.score>=0.5){ q.name=best.h; touched=true; rewritten++; }
          else unresolved.push(`${rel}: "${q.name}"`);
        }
      }
      Object.values(node).forEach(visit);
    };
    visit(data);
    if(!touched)return all;
    return `<script type="application/ld+json">${JSON.stringify(data,null,2).replace(/</g,'\\u003c')}</script>`;
  });

  if(html!==before){fs.writeFileSync(file,html);changed++;}
}

console.log(`FAQ markup: ${scanned} pages with FAQPage, ${changed} updated, ${rewritten} questions re-worded to match the visible heading.`);
if(unresolved.length){
  console.log(`  ${unresolved.length} question(s) with no confident visible match — review by hand:`);
  unresolved.slice(0,10).forEach(u=>console.log('    '+u));
}
