// Internal-linking band shown at the foot of collection pages.
// Shared so the page generators and refresh-search-assets.mjs cannot drift apart.
export const contextualLinks={
  'websites.html':{text:'Planning a website? Explore the design and development services behind this work.',links:[['Web design','web-design.html'],['Web development','web-development.html']]},
  'social-media.html':{text:'Need consistent content for your brand? Explore design and ongoing social media support.',links:[['Social media management','social-media-management.html'],['Graphic design','graphic-design.html']]},
  'meta-ads.html':{text:'Build a coordinated set of campaign assets for your next launch.',links:[['Graphic design','graphic-design.html'],['Video editing','video-editing.html']]},
  'banners.html':{text:'Explore the creative services behind brand and campaign design.',links:[['Graphic design','graphic-design.html'],['All services','services.html']]},
  'listings.html':{text:'Selling on Amazon? See how I design main images, gallery images, and A+ content.',links:[['Amazon listing design','amazon-listing-design.html'],['All services','services.html']]},
  'ads.html':{text:'Connect your advertising creative with the rest of your brand.',links:[['Graphic design','graphic-design.html'],['Video editing','video-editing.html']]}
};

const e=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');

// Markup must match what refresh-search-assets.mjs would inject, or it will add a second copy.
export function serviceNote(route,prefix=''){
  const context=contextualLinks[route];
  if(!context)return '';
  return `<aside class="related-service-note" aria-label="Related services"><p>${e(context.text)}</p><div>${context.links.map(([label,href])=>`<a href="${prefix}${href}">${e(label)} <span aria-hidden="true">↗</span></a>`).join('')}</div></aside>`;
}
