// The shared motion layer (styles/motion.css + scripts/motion.js) for every page other than
// the homepage: page-to-page transitions, blocks that rise in as they are reached, and a
// reading-progress rule. The homepage writes its own motion attributes; these pages have
// none, so the script tag asks for the automatic set with data-auto.
// refresh-search-assets.mjs applies it to every page, generated or hand-maintained, and it
// is safe to re-run. AI-FILM is a separate design and is left alone.
export const motionScript='scripts/motion.js';
export const withMotion=(html,route)=>{
  if(html.includes(motionScript)||route.startsWith('AI-FILM/'))return html;
  const prefix='../'.repeat(route.split('/').length-1);
  return html.replace('</head>',()=>`  <link rel="stylesheet" href="${prefix}styles/motion.css">\n  <script defer src="${prefix}${motionScript}" data-auto></script>\n</head>`);
};
