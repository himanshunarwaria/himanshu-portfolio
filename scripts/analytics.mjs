// Two visit counters on every page.
// 1. Vercel Web Analytics: page views only, no cookies. Served by Vercel, so it does not exist when previewing locally.
// 2. Google Analytics: scripts/google-analytics.js holds the ID, the privacy settings and the contact events.
// One source for every page. Generators print the tags in their <head>, and
// refresh-search-assets.mjs adds them to any page that is maintained by hand.
export const analyticsPath='/_vercel/insights/script.js';
export const googleAnalyticsPath='/scripts/google-analytics.js';
const vercelScript=`<script defer src="${analyticsPath}"></script>`;
const googleScript=`<script defer src="${googleAnalyticsPath}"></script>`;
const vercelTag=`  <script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>
  ${vercelScript}
`;
export const analyticsTag=vercelTag+`  ${googleScript}\n`;
export const withAnalytics=html=>{
  if(!html.includes(analyticsPath))html=html.replace('</head>',()=>vercelTag+'</head>');
  return html.includes(googleAnalyticsPath)?html:html.replace(vercelScript,()=>vercelScript+'\n  '+googleScript);
};
