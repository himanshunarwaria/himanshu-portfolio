// One footer for every generated page family: homepage, service pages, blog index, articles.
// `prefix` is the path back to the site root ('' at the root, '../' inside /blog/).
import {currentRole} from './seo-config.mjs';

const e=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const external='target="_blank" rel="noopener noreferrer"';

// Every destination below is a page that exists in this project; no placeholders.
export const footerGroups=[
  ['Work',[
    ['websites.html','Websites'],
    ['social-media.html','Social Media'],
    ['listings.html','Listing'],
    ['meta-ads.html','Ads'],
    ['ads.html','Brand case studies'],
    ['banners.html','Banner design']
  ]],
  ['Services',[
    ['services.html','All services'],
    ['video-editing.html','Video editing'],
    ['amazon-listing-design.html','Amazon listing design'],
    ['web-design.html','Web design'],
    ['social-media-management.html','Social media management'],
    ['graphic-design.html','Graphic design']
  ]],
  ['Blog',[
    ['blog/','All articles'],
    ['blog/amazon-listing-design-guide-increase-conversions.html','Amazon listing design guide'],
    ['blog/social-media-design-increase-sales-case-studies.html','Social media design &amp; sales'],
    ['blog/social-media-design-process-explained.html','The social media design process']
  ]],
  ['Connect',[
    ['about.html','About Himanshu'],
    ['mailto:himanshunarwaria@gmail.com','himanshunarwaria@gmail.com'],
    ['https://www.linkedin.com/in/himanshunarwaria','LinkedIn'],
    ['https://www.instagram.com/himanshunarwaria','Instagram']
  ]]
];

const href=(target,prefix)=>/^(https?:|mailto:|#)/.test(target)?target:prefix+target;

export function globalFooter(prefix=''){
  const groups=footerGroups.map(([title,links],index)=>{
    const id='footer-group-'+title.toLowerCase();
    return `<nav class="footer-group" aria-labelledby="${id}">
        <h2 class="footer-group-title" id="${id}">${e(title)}</h2>
        <ul>${links.map(([target,label])=>`<li><a href="${href(target,prefix)}"${/^https?:/.test(target)?' '+external:''}>${label}</a></li>`).join('')}</ul>
      </nav>`;
  }).join('\n      ');
  return `<footer class="global-footer">
    <div class="global-footer-inner">
      <div class="footer-identity">
        <p class="footer-brand">Himanshu Narwaria</p>
        <p class="footer-role">${e(currentRole.title)} at <a href="${e(currentRole.source)}" ${external}>${e(currentRole.organization.name)}</a></p>
        <p class="footer-place">Agra, India · Working worldwide</p>
      </div>
      ${groups}
    </div>
    <div class="global-footer-base">
      <p>© <span data-current-year>2026</span> · Design, websites &amp; film · Agra, India</p>
      <p class="footer-base-links"><a href="${prefix}privacy.html">Privacy</a> <a href="#top">Back to top</a></p>
    </div>
  </footer>`;
}
