// Progressive enhancement for long-form articles. Everything below is optional:
// the table of contents is plain anchor links and works with this file absent.
(function () {
  'use strict';
  document.querySelectorAll('[data-current-year]').forEach(node => { node.textContent = String(new Date().getFullYear()); });

  const links = [...document.querySelectorAll('.toc-list a')];
  if (!links.length) return;

  // A tapped entry has done its job; collapsing keeps the target in view on phones.
  const mobile = document.querySelector('.toc-mobile');
  if (mobile) mobile.addEventListener('click', event => {
    if (event.target.closest('.toc-list a')) mobile.open = false;
  });

  if (!('IntersectionObserver' in window)) return;
  const sections = links
    .map(link => ({ link, target: document.getElementById(decodeURIComponent(link.hash.slice(1))) }))
    .filter(item => item.target);
  if (!sections.length) return;

  const visible = new Set();
  const mark = () => {
    const current = sections.filter(item => visible.has(item.target)).shift()
      || [...sections].reverse().find(item => item.target.getBoundingClientRect().top < window.innerHeight * 0.4);
    sections.forEach(item => {
      if (item === current) item.link.setAttribute('aria-current', 'true');
      else item.link.removeAttribute('aria-current');
    });
  };
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target); });
    mark();
  }, { rootMargin: '-20% 0px -70% 0px', threshold: 0 });
  sections.forEach(item => observer.observe(item.target));
  mark();
}());
