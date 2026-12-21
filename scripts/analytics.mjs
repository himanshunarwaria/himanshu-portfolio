// Vercel Web Analytics: page views only, no third-party cookies.
// One source for every page. Generators print the tag in their <head>, and
// refresh-search-assets.mjs adds it to any page that is maintained by hand.
// The script is served by Vercel, so it does not exist when previewing locally.
export const analyticsPath='/_vercel/insights/script.js';
export const analyticsTag=`  <script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>
  <script defer src="${analyticsPath}"></script>
`;
export const withAnalytics=html=>html.includes(analyticsPath)?html:html.replace('</head>',()=>analyticsTag+'</head>');
