// Local preview: serves this folder the way Vercel does, on this machine only.
//   node scripts/preview.mjs            -> http://localhost:4173
//   node scripts/preview.mjs --port 8080
// A real server (not file://) is needed for page-to-page transitions and for seeking in
// films, which uses Range requests. /_vercel/insights/script.js is served by Vercel only,
// so a 404 for it in the console is expected here.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const flag=process.argv.indexOf('--port');
const port=flag>-1?Number(process.argv[flag+1]):4173;
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.gif':'image/gif','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt; charset=utf-8','.txt':'text/plain; charset=utf-8','.xml':'application/xml','.woff2':'font/woff2','.ico':'image/x-icon','.pdf':'application/pdf'};

http.createServer((request,response)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(request.url,'http://localhost').pathname);}
  catch{response.writeHead(400);response.end();return;}
  if(pathname.endsWith('/'))pathname+='index.html';
  const file=path.resolve(root,'.'+pathname);
  // Stay inside the site folder, and serve files only.
  const inside=file===root||file.startsWith(root+path.sep);
  if(!inside||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    response.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});response.end('Not found');return;
  }
  const size=fs.statSync(file).size;
  const headers={'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-store'};
  const range=request.headers.range&&/bytes=(\d*)-(\d*)/.exec(request.headers.range);
  if(range){
    const start=range[1]?Number(range[1]):0;
    const end=range[2]?Math.min(Number(range[2]),size-1):size-1;
    if(start>end||start>=size){response.writeHead(416,{'Content-Range':`bytes */${size}`});response.end();return;}
    response.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
    fs.createReadStream(file,{start,end}).pipe(response);return;
  }
  response.writeHead(200,{...headers,'Content-Length':size});
  fs.createReadStream(file).pipe(response);
}).listen(port,'127.0.0.1',()=>console.log(`Previewing ${root}\nOpen http://localhost:${port}  (Ctrl+C to stop)`));
