(function () {
  'use strict';
  const source = document.getElementById('portfolio-data');
  if (!source) return;
  let data;
  try { data = JSON.parse(source.textContent); } catch { return; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const projects = new Map(data.projects.map(project => [project.id, project]));
  const media = new Map([...data.projects, ...data.films].map(project => [project.id, project]));
  const grid = document.getElementById('work-grid');
  const cards = [...grid.querySelectorAll('[data-work-card]')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const status = document.getElementById('work-status');
  const more = document.getElementById('work-show-more');
  const returnKey = 'hn-portfolio-return-v1';
  const categories = new Set(data.categories.map(category => category.id));
  let category = 'all';
  let expanded = false;
  let animations = [];
  let scrollTimer;
  const alias = { '#selected-social': 'social', '#selected-ads': 'ads', '#selected-listings': 'ecommerce' };
  const motion = (element, duration = 240) => {
    if (reduced.matches || !element.animate) return;
    const animation = element.animate([{ opacity: .4, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration, easing: 'cubic-bezier(.22,1,.36,1)' });
    animations.push(animation);
    animation.finished.catch(() => {}).finally(() => { animations = animations.filter(item => item !== animation); });
  };
  reduced.addEventListener('change', () => { if (reduced.matches) animations.forEach(animation => animation.cancel()); });

  function saveState(extra = {}) {
    const state = { category, expanded, scrollY: window.scrollY, ...extra };
    try { history.replaceState({ ...history.state, portfolioWork: state }, '', location.href); } catch { /* Work remains usable with history disabled. */ }
    return state;
  }

  function filterWork(animate = false, updateURL = false) {
    animations.forEach(animation => animation.cancel());
    const visible = cards.filter(card => (category === 'all' || card.dataset.categories.split(' ').includes(category)) && (category !== 'all' || expanded || card.dataset.curated === 'true'));
    cards.forEach(card => {
      card.hidden = !visible.includes(card);
      card.classList.toggle('is-featured', card === visible[0]);
      if (animate && !card.hidden) motion(card);
    });
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    const label = data.categories.find(item => item.id === category).label;
    status.textContent = category === 'all' ? `${visible.length} of ${cards.length} projects · ${expanded ? 'All projects' : 'Curated selection'}` : `${visible.length} ${visible.length === 1 ? 'project' : 'projects'} · ${label}`;
    const collection = document.getElementById('work-collection-link');
    const selectedCategory = data.categories.find(item => item.id === category);
    collection.href = selectedCategory.collection || '#work-collections';
    collection.firstChild.textContent = selectedCategory.collection ? `Explore all ${label.toLowerCase()} ` : 'Browse collections ';
    more.hidden = category !== 'all';
    more.textContent = expanded ? 'Show curated selection ↑' : `Show all ${cards.length} projects ↗`;
    if (updateURL) {
      const url = new URL(location.href);
      category === 'all' ? url.searchParams.delete('work') : url.searchParams.set('work', category);
      if (alias[url.hash] || url.hash.startsWith('#world-')) url.hash = 'work';
      try { history.replaceState(history.state, '', url); } catch { /* Filters do not require history. */ }
      saveState();
    }
  }

  const saved = history.state?.portfolioWork;
  const requested = new URLSearchParams(location.search).get('work');
  if (categories.has(requested)) category = requested;
  else if (saved && categories.has(saved.category)) category = saved.category;
  expanded = !!saved?.expanded;
  if (alias[location.hash]) category = alias[location.hash];
  if (location.hash.startsWith('#world-')) { category = 'all'; expanded = true; }
  document.querySelector('.work-filters').hidden = false;
  filterWork();
  filters.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    filterWork(true, true);
    // The existing button stays in place and keeps keyboard focus.
  }));
  more.addEventListener('click', () => {
    expanded = !expanded;
    filterWork(true, true);
    if (expanded) cards.find(card => card.dataset.curated !== 'true')?.querySelector('a').focus({ preventScroll: true });
    else { filters[0].focus({ preventScroll: true }); document.querySelector('.work-toolbar').scrollIntoView({ block: 'start', behavior: 'instant' }); }
  });
  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => saveState(), 120);
  }, { passive: true });
  window.addEventListener('pagehide', () => saveState());
  document.querySelectorAll('.work-card a[data-project-link], .work-image-link:not([data-play])').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const card = link.closest('[data-work-card]');
      const state = saveState({ focusProject: card.dataset.workCard });
      try { sessionStorage.setItem(returnKey, JSON.stringify(state)); } catch { /* Browser history remains the fallback. */ }
    });
  });
  function restoreVisit(event) {
    const isBack = performance.getEntriesByType('navigation')[0]?.type === 'back_forward' || event.persisted;
    let returning;
    try {
      const stored = sessionStorage.getItem(returnKey);
      if (stored && (isBack || (document.referrer && new URL(document.referrer).origin === location.origin))) returning = JSON.parse(stored);
      if (returning) sessionStorage.removeItem(returnKey);
    } catch { /* Storage access is optional. */ }
    const state = isBack ? history.state?.portfolioWork || returning : returning;
    if (state && categories.has(state.category)) {
      category = state.category; expanded = !!state.expanded; filterWork();
      requestAnimationFrame(() => {
        const card = cards.find(item => item.dataset.workCard === state.focusProject && !item.hidden);
        card?.querySelector('[data-project-link]')?.focus({ preventScroll: true });
        window.scrollTo({ top: Math.max(0, Number(state.scrollY) || 0), behavior: 'instant' });
      });
    } else if (alias[location.hash] || location.hash === '#work' || location.hash.startsWith('#world-')) {
      const target = location.hash.startsWith('#world-') ? document.getElementById(location.hash.slice(1)) : document.getElementById('work');
      requestAnimationFrame(() => target?.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
  }
  window.addEventListener('pageshow', restoreVisit);
  window.addEventListener('hashchange', () => {
    if (alias[location.hash]) { category = alias[location.hash]; filterWork(true); }
    else if (location.hash.startsWith('#world-')) { category = 'all'; expanded = true; filterWork(); document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' }); }
  });

  // Real second screens; touch and keyboard users get the same explicit toggle.
  cards.forEach(card => {
    const toggle = card.querySelector('[data-preview-toggle]');
    const project = projects.get(card.dataset.workCard);
    if (toggle && project.secondary) {
      toggle.hidden = false;
      const setPreview = visible => {
        card.classList.toggle('is-previewing', visible);
        toggle.setAttribute('aria-pressed', String(visible));
        toggle.setAttribute('aria-label', `${visible ? 'Show homepage' : 'Show detail view'} of ${project.title}`);
        toggle.querySelector('[data-preview-label]').textContent = visible ? 'Back to homepage' : 'View second screen';
      };
      toggle.addEventListener('click', () => setPreview(!card.classList.contains('is-previewing')));
      card.querySelector('.work-media').addEventListener('pointerenter', event => { if (event.pointerType !== 'touch' && finePointer.matches) setPreview(true); });
      card.addEventListener('pointerleave', () => { if (!card.contains(document.activeElement)) setPreview(false); });
      card.addEventListener('focusin', event => { if (event.target !== toggle) setPreview(true); });
      card.addEventListener('focusout', event => { if (!card.contains(event.relatedTarget)) setPreview(false); });
    }
  });

  // Native modal keeps the background inert; explicit Tab boundaries handle browser edge cases.
  const dialog = document.getElementById('media-dialog');
  const player = document.getElementById('film-player');
  const galleryImage = document.getElementById('gallery-image');
  const galleryControls = dialog.querySelector('.gallery-controls');
  const caption = document.getElementById('media-caption');
  const original = document.getElementById('media-original');
  const error = document.getElementById('media-error');
  let opener;
  let activeProject;
  let imageIndex = 0;
  let kind = '';
  function showImage() {
    const image = activeProject.gallery[imageIndex];
    error.hidden = true;
    galleryImage.src = image.src;
    galleryImage.alt = image.alt;
    galleryImage.width = image.width;
    galleryImage.height = image.height;
    original.href = image.src;
    document.getElementById('gallery-count').textContent = `${imageIndex + 1} / ${activeProject.gallery.length}`;
    caption.textContent = `${imageIndex + 1} of ${activeProject.gallery.length} · ${image.alt}`;
    galleryControls.querySelectorAll('button').forEach(button => { button.disabled = activeProject.gallery.length < 2; });
  }
  function openMedia(project, type, trigger) {
    if (typeof dialog.showModal !== 'function') return false;
    opener = trigger; activeProject = project; kind = type;
    document.getElementById('media-title').textContent = project.title;
    document.getElementById('media-kind').textContent = type === 'film' ? project.discipline : 'Full artwork';
    error.hidden = true;
    player.hidden = type !== 'film'; galleryImage.hidden = type === 'film'; galleryControls.hidden = type === 'film';
    if (type === 'film') {
      player.poster = project.image.src;
      player.src = project.video.src;
      player.style.aspectRatio = `${project.video.width} / ${project.video.height}`;
      player.muted = false;
      original.href = project.video.src;
      caption.textContent = project.summary;
    } else { imageIndex = 0; showImage(); }
    dialog.showModal();
    document.body.classList.add('media-open');
    dialog.querySelector('[data-media-close]').focus({ preventScroll: true });
    if (type === 'film') player.play().catch(() => { caption.textContent = project.summary + ' Use the player controls to start playback.'; });
    return true;
  }
  document.querySelectorAll('[data-play], [data-gallery]').forEach(trigger => trigger.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const type = trigger.hasAttribute('data-play') ? 'film' : 'gallery';
    const project = media.get(trigger.dataset.play || trigger.dataset.gallery);
    if (!project || (type === 'gallery' && !project.gallery?.length)) return;
    if (openMedia(project, type, trigger)) event.preventDefault();
  }));
  const nextImage = direction => { imageIndex = (imageIndex + direction + activeProject.gallery.length) % activeProject.gallery.length; showImage(); };
  dialog.querySelector('[data-gallery-prev]').addEventListener('click', () => nextImage(-1));
  dialog.querySelector('[data-gallery-next]').addEventListener('click', () => nextImage(1));
  function releaseMedia() {
    player.pause(); player.removeAttribute('src'); player.removeAttribute('poster'); player.load();
    galleryImage.removeAttribute('src');
    document.body.classList.remove('media-open');
  }
  function closeMedia() {
    if (!dialog.open) return;
    // Release synchronously: a queued close event must never clear a newly opened film.
    releaseMedia(); dialog.close();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
  dialog.querySelector('[data-media-close]').addEventListener('click', closeMedia);
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeMedia(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeMedia(); } });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      const items = [...dialog.querySelectorAll('a[href],button:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])')].filter(element => element.getClientRects().length);
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      return;
    }
    if (kind !== 'gallery' || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault(); nextImage(event.key === 'ArrowLeft' ? -1 : 1);
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open) releaseMedia();
  });
  galleryImage.addEventListener('error', () => { if (dialog.open && kind === 'gallery') error.hidden = false; });
  player.addEventListener('error', () => { if (dialog.open && kind === 'film' && player.getAttribute('src')) error.hidden = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) player.pause(); });

  // Keep the existing select and saved draft as the source of truth.
  const form = document.getElementById('contactForm');
  const select = form.elements.projectType;
  const choices = [...form.querySelectorAll('[data-project-type]')];
  const syncChoices = () => choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.projectType === select.value)));
  if (choices.length && form.noValidate) {
    select.hidden = true;
    form.querySelector('label[for="projectType"]').hidden = true;
    form.querySelector('.project-type-options').hidden = false;
    choices.forEach(button => button.addEventListener('click', () => {
      select.value = button.dataset.projectType;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      syncChoices();
    }));
    select.addEventListener('change', syncChoices);
    syncChoices();
  }
  const copyButton = document.querySelector('[data-copy-email]');
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const feedback = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText('himanshunarwaria@gmail.com');
      feedback.textContent = 'Email copied.';
    } catch {
      const selection = getSelection();
      const range = document.createRange(); range.selectNodeContents(document.getElementById('contact-email'));
      selection.removeAllRanges(); selection.addRange(range);
      feedback.textContent = 'Email selected. Use your device’s Copy command.';
    }
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      motion(entry.target, 420); observer.unobserve(entry.target);
    }), { threshold: .15 });
    document.querySelectorAll('.section-heading-row,.about-copy,.contact-copy').forEach(element => observer.observe(element));
  }
}());
