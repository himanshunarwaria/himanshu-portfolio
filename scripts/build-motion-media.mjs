// Derivative media for the homepage motion layer. Everything here is cut or resized from
// work that is already in this repository; nothing is generated from scratch.
//
//   node scripts/build-motion-media.mjs
//
// Needs ffmpeg on PATH. Outputs are committed, so this only has to be re-run when a source
// changes. It is idempotent: every output is overwritten from its source.
//
// Not produced here: images/web/scroll/<site>.webp and <site>-720.webp. Those are tall
// screenshots of the four live websites, captured once in headless Chrome at 1280px wide
// (first 4400px of each page, cookie notice removed) and saved as WebP at 1120px and 720px.
// Re-capture them by hand when a site changes; the crops below are then cut from them.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const at=file=>path.join(root,decodeURIComponent(file));
const ffmpeg=args=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:['ignore','inherit','inherit']});
const made=[];
const webp=(source,target,filter,quality=62)=>{
  fs.mkdirSync(path.dirname(at(target)),{recursive:true});
  ffmpeg(['-i',at(source),'-vf',filter,'-frames:v','1','-c:v','libwebp','-quality',String(quality),'-compression_level','6',at(target)]);
  made.push(target);
};

// 1. Silent preview loops for the homepage films. Short, small, and never the film itself:
//    the full film still loads only when someone presses play. The four "Home" films keep
//    their previews beside them, and each loop is chosen so it gives nothing away.
//    "Count the bounces" has none on purpose: any moving part of it shows what the viewer is
//    meant to miss, so its card stays a still picture.
const previews=[
  {id:'kavya-pay',source:'AI-FILM/assets/videos/Kavya (4).mp4',start:25.5,length:6,size:'432:768'},
  {id:'in-the-app',source:'AI-FILM/assets/videos/Kavya (3).mp4',start:0.4,length:6,size:'432:768'},
  {id:'market-street',source:'AI-FILM/assets/videos/Action (1).mp4',start:5.6,length:4.4,size:'768:432'},
  {id:'typing',source:'videos/home-films/typing-tall.mp4',start:4.6,length:3.4,size:'360:640',crf:30,dir:'videos/home-films/previews'},
  {id:'the-roof-leaks',source:'videos/home-films/the-roof-leaks-tall.mp4',start:4.5,length:3,size:'360:640',crf:37,dir:'videos/home-films/previews'},
  {id:'power-cut',source:'videos/home-films/power-cut-tall.mp4',start:8.3,length:3,size:'360:640',crf:32,dir:'videos/home-films/previews'}
];
for(const clip of previews){
  const target=`${clip.dir||'AI-FILM/assets/previews'}/${clip.id}.mp4`;
  fs.mkdirSync(path.dirname(at(target)),{recursive:true});
  ffmpeg(['-ss',String(clip.start),'-t',String(clip.length),'-i',at(clip.source),'-an','-vf',`scale=${clip.size}:flags=lanczos,fps=24,format=yuv420p`,'-c:v','libx264','-preset','veryslow','-crf',String(clip.crf||30),'-profile:v','main','-movflags','+faststart',at(target)]);
  made.push(target);
}

// 2. The first screen of each live site, cut from its tall capture. The hero stage and the
//    ribbon use these, so the picture matches the scrolling capture exactly when it takes over.
const sites=['nafume','xavik-labs','padma-shree-travels','pankhuri'];
for(const site of sites){
  webp(`images/web/scroll/${site}.webp`,`images/web/scroll/${site}-top.webp`,'crop=1120:700:0:0',70);
}

// 3. Ribbon tiles: one small frame per project, all 360px tall so the strip is one clean row.
const ribbon=[
  ['nafume','images/web/scroll/nafume-top.webp'],
  ['nomme','images/social-media/nomme/image-13.webp'],
  ['kavya-pay','AI-FILM/assets/posters/kavya-store.jpg'],
  ['dub','images/social-media/dub/image-02.webp'],
  ['xavik-labs','images/web/scroll/xavik-labs-top.webp'],
  ['pista','images/social-media/pista-house/image-19.webp'],
  ['umai','images/listing/umai/Picture1.webp'],
  ['market-street','AI-FILM/assets/posters/market-street.jpg'],
  ['tradejini','images/social-media/tradejini/image-1.webp'],
  ['padma-shree-travels','images/web/scroll/padma-shree-travels-top.webp'],
  ['dr-foot','images/thumbnail/meta-ads/dr-foot.webp'],
  ['in-the-app','AI-FILM/assets/posters/kavya-app.jpg'],
  ['pankhuri','images/web/scroll/pankhuri-top.webp'],
  ['navodayan','images/social-media/navodayan/image-1.webp'],
  ['gourmet-baklava','images/thumbnail/meta-ads/gourmet-baklava.webp'],
  ['mush','images/listing/mush/Picture86.webp']
];
for(const [id,source] of ribbon)webp(source,`images/ribbon/${id}.webp`,'scale=-2:360:flags=lanczos',58);

// 4. The ten portraits at one small size, for the About section's portrait scrubber.
for(let index=1;index<=10;index++){
  const name=String(index).padStart(2,'0');
  webp(`images/hero/${name}.jpg`,`images/hero/faces/${name}.webp`,'scale=560:700:flags=lanczos',64);
}
// A small square of the chess portrait for the hero's identity chip.
webp('images/hero/05.jpg','images/hero/faces/avatar.webp','crop=520:520:330:40,scale=160:160:flags=lanczos',70);
// The two portraits the page shows at rest: About (studio) and the contact block (chess).
webp('images/hero/10.jpg','images/hero/portrait-studio.webp','scale=720:900:flags=lanczos',74);
webp('images/hero/05.jpg','images/hero/portrait-chess.webp','scale=720:900:flags=lanczos',74);

// The tall captures are made by hand (see the note at the top); record their sizes too.
for(const site of sites)made.push(`images/web/scroll/${site}.webp`,`images/web/scroll/${site}-720.webp`);

// Report sizes and the intrinsic dimensions the generator needs.
const probe=file=>execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',at(file)],{encoding:'utf8'}).trim();
const dimensions={};
let total=0;
for(const file of made){
  const size=fs.statSync(at(file)).size;total+=size;
  const [width,height]=probe(file).split(',').map(Number);
  dimensions[file]={width,height};
  console.log(String(Math.round(size/1024)).padStart(5)+' KB  '+probe(file).padEnd(10)+file);
}
fs.writeFileSync(at('content/motion-media.json'),JSON.stringify(dimensions,null,1)+'\n');
console.log(`\n${made.length} files, ${(total/1024/1024).toFixed(2)} MB. Dimensions written to content/motion-media.json.`);
