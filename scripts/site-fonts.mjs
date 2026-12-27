// Web fonts are served from this site (fonts/, styles/fonts.css). One source for the <head>
// lines on every page: generators print them with fontLinks(), and refresh-search-assets.mjs
// applies them to hand-maintained pages with withFonts(), which is safe to re-run.
//
// The stylesheet declares every face. A face is only downloaded when a page uses it, so the
// one decision per page family is which faces to preload: the ones drawn in the first screen.
// A preloaded face is requested with the HTML instead of after the stylesheets have been
// read, so it is usually there before the first paint. Preloading a face the page does not
// use just wastes the visitor's data, so keep each list to what the first screen shows.
const files={
  sans:'outfit-latin.woff2',
  display:'playfair-display-latin.woff2',
  italic:'playfair-display-italic-500-latin.woff2',
  mono:'space-mono-400-latin.woff2',
  hindi:'poppins-600-devanagari.woff2',
  hindiText:'poppins-400-devanagari.woff2'
};
const firstScreen={
  home:['sans','italic','mono'],
  case:['sans','display','mono'],
  category:['sans','display','mono'],
  blog:['sans','display','mono'],
  service:['sans','mono'],
  video:['sans','italic'],
  videoHindi:['sans','hindi','hindiText'],
  brand:['sans','display','mono'],
  error:['sans','display','mono']
};

// prefix is the path back to the site root: '' for a page at the root, '../' one folder down.
export const fontLinks=(prefix,family,indent='  ')=>{
  const faces=firstScreen[family];
  if(!faces)throw Error('Unknown font family group: '+family);
  return [
    ...faces.map(face=>`<link rel="preload" as="font" type="font/woff2" href="${prefix}fonts/${files[face]}" crossorigin>`),
    `<link rel="stylesheet" href="${prefix}styles/fonts.css">`
  ].map(line=>indent+line).join('\n');
};

// The AI Film pages use their own two families and keep them inside AI-FILM/assets, so that
// section stays self-contained. Those two pages are maintained by hand.
const filmRoot='AI-FILM/';
const filmLinks=(prefix,indent)=>[
  `<link rel="preload" as="font" type="font/woff2" href="${prefix}assets/fonts/archivo-latin.woff2" crossorigin />`,
  `<link rel="preload" as="font" type="font/woff2" href="${prefix}assets/fonts/jetbrains-mono-latin.woff2" crossorigin />`,
  `<link rel="stylesheet" href="${prefix}assets/css/fonts.css" />`
].map(line=>indent+line).join('\n');
const up=route=>'../'.repeat(route.split('/').length-1);

// Which group a hand-maintained page belongs to. Generated pages name theirs directly.
export const fontFamilyGroup=(html,route)=>{
  if(route==='index.html')return 'home';
  if(route==='404.html')return 'error';
  const bodyClass=(html.match(/<body\b[^>]*\bclass="([^"]*)"/)||[])[1]||'';
  if(/\bcase-study-page\b/.test(bodyClass))return 'case';
  if(/\bcategory-page\b/.test(bodyClass))return 'category';
  if(/\bservice-page\b/.test(bodyClass))return 'service';
  if(/\bve-page\b/.test(bodyClass))return route.startsWith('hi/')?'videoHindi':'video';
  if(/\bblog-page\b/.test(bodyClass))return 'blog';
  return 'brand';
};

export const thirdPartyFonts=/fonts\.(?:googleapis|gstatic)\.com/;
const fontTag=String.raw`<link\b[^>]*(?:fonts\.(?:googleapis|gstatic)\.com|\bas="font"|/fonts\.css")[^>]*>`;
// A <noscript> that only wrapped the Google stylesheet goes with it.
const wrappedTag=new RegExp(String.raw`<noscript>\s*`+fontTag+String.raw`\s*</noscript>`,'g');
const tagLine=new RegExp(String.raw`^([ \t]*)`+fontTag+String.raw`[ \t]*\r?\n`,'gm');

export const withFonts=(html,route)=>{
  const block=indent=>route.startsWith(filmRoot)
    ? filmLinks(up(route.slice(filmRoot.length)),indent)
    : fontLinks(up(route),fontFamilyGroup(html,route),indent);
  const marker='\u0000fonts\u0000';
  let indent=null;
  let out=html.replace(wrappedTag,match=>match.match(new RegExp(fontTag))[0]);
  out=out.replace(tagLine,(line,space)=>{
    if(indent!==null)return '';
    indent=space;
    return marker;
  });
  // A page with no font lines at all gets them ahead of its first stylesheet.
  if(indent===null){
    const first=out.match(/^([ \t]*)<link\b[^>]*rel="stylesheet"[^>]*>/m);
    if(!first)return html;
    indent=first[1];
    out=out.replace(first[0],()=>marker+first[0]);
  }
  const eol=html.includes('\r\n')?'\r\n':'\n';
  return out.replace(marker,()=>block(indent).split('\n').join(eol)+eol);
};
