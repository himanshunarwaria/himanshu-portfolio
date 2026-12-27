(function () {
  'use strict';
  const source = document.getElementById('portfolio-data');
  if (!source) return;
  let data;
  try { data = JSON.parse(source.textContent); } catch { return; }
  // scripts/motion.js supplies the frame loop and shared helpers. Without it, or with reduced
  // motion requested, everything below that moves is skipped and the page stays static.
  const M = window.HNMotion || null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const still = !M || reduced.matches;
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const lerp = (from, to, amount) => from + (to - from) * amount;
  const media = new Map([...data.films, ...data.projects].map(project => [project.id, project]));
  const grid = document.getElementById('work-grid');
  const cards = [...grid.querySelectorAll('[data-work-card]')];
  const allCards = [...document.querySelectorAll('#work [data-work-card]')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const status = document.getElementById('work-status');
  const returnKey = 'hn-portfolio-return-v1';
  const categories = new Set(filters.map(button => button.dataset.filter));
  let category = filters[0].dataset.filter;
  let animations = [];
  let scrollTimer;
  const alias = { '#selected-social': 'social', '#selected-ads': 'ads', '#selected-listings': 'listing' };
  const motion = (element, delay = 0) => {
    if (reduced.matches || !element.animate) return;
    const animation = element.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    animations.push(animation);
    animation.finished.catch(() => {}).finally(() => { animations = animations.filter(item => item !== animation); });
  };
  reduced.addEventListener('change', () => { if (reduced.matches) animations.forEach(animation => animation.cancel()); });

  function saveState(extra = {}) {
    const state = { category, scrollY: window.scrollY, ...extra };
    try { history.replaceState({ ...history.state, portfolioWork: state }, '', location.href); } catch { /* Work remains usable with history disabled. */ }
    return state;
  }

  // ---------------------------------------------------------------- brand creative rail
  const railProgress = document.querySelector('[data-rail-progress]');
  const railEnds = [
    [document.querySelector('[data-rail-prev]'), () => grid.scrollLeft <= 2],
    [document.querySelector('[data-rail-next]'), span => span <= 1 || grid.scrollLeft >= span - 2]
  ].filter(pair => pair[0]);
  function paintRail() {
    if (!railProgress) return;
    const span = grid.scrollWidth - grid.clientWidth;
    railProgress.style.setProperty('--rail', span > 1 ? clamp((grid.scrollLeft + grid.clientWidth) / grid.scrollWidth).toFixed(4) : '1');
    // aria-disabled, not disabled: a disabled button would drop keyboard focus mid-use.
    railEnds.forEach(([button, atEnd]) => button.setAttribute('aria-disabled', String(atEnd(span))));
  }
  function filterWork(animate = false, updateURL = false) {
    animations.forEach(animation => animation.cancel());
    const visible = cards.filter(card => card.dataset.categories.split(' ').includes(category));
    let order = 0;
    cards.forEach(card => {
      card.hidden = !visible.includes(card);
      if (animate && !card.hidden && order < 8) motion(card, order++ * 55);
    });
    if (animate) grid.scrollTo({ left: 0, behavior: 'instant' });
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    const selectedCategory = data.categories.find(item => item.id === category);
    const label = selectedCategory.label;
    status.textContent = `${String(visible.length).padStart(2, '0')} projects · ${label}`;
    const collection = document.getElementById('work-collection-link');
    collection.href = selectedCategory.collection || '#work-collections';
    collection.firstChild.textContent = selectedCategory.collection ? `View ${label === 'Listing' ? 'all listings' : label.toLowerCase() + ' collection'} ` : 'Browse collections ';
    requestAnimationFrame(paintRail);
    if (updateURL) {
      const url = new URL(location.href);
      url.searchParams.set('work', category);
      if (alias[url.hash] || url.hash.startsWith('#world-')) url.hash = 'work-creative';
      try { history.replaceState(history.state, '', url); } catch { /* Filters do not require history. */ }
      saveState();
    }
  }
  // A project hash opens the right discipline when the project lives in the rail; a website
  // hash simply lands on its scene.
  const categoryOfHash = () => {
    const target = location.hash.startsWith('#world-') ? document.getElementById(location.hash.slice(1)) : null;
    return target && grid.contains(target) ? target.dataset.categories.split(' ')[0] : '';
  };

  const saved = history.state?.portfolioWork;
  const requestedValue = new URLSearchParams(location.search).get('work');
  const requested = requestedValue === 'ecommerce' ? 'listing' : requestedValue;
  if (categories.has(requested)) category = requested;
  else if (saved && categories.has(saved.category)) category = saved.category;
  if (alias[location.hash]) category = alias[location.hash];
  category = categoryOfHash() || category;
  document.querySelector('.work-filters').hidden = false;
  filterWork();
  filters.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    filterWork(true, true);
    // The existing button stays in place and keeps keyboard focus.
  }));
  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => saveState(), 120);
  }, { passive: true });
  window.addEventListener('pagehide', () => saveState());
  document.querySelectorAll('#work a[data-project-link], .work-image-link:not([data-play])').forEach(link => {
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
      category = state.category; filterWork();
      requestAnimationFrame(() => {
        const card = allCards.find(item => item.dataset.workCard === state.focusProject && !item.hidden);
        card?.querySelector('[data-project-link]')?.focus({ preventScroll: true });
        window.scrollTo({ top: Math.max(0, Number(state.scrollY) || 0), behavior: 'instant' });
      });
    } else if (alias[location.hash] || location.hash === '#work' || location.hash.startsWith('#world-') || requestedValue === 'websites') {
      const target = location.hash.startsWith('#world-') ? document.getElementById(location.hash.slice(1)) : alias[location.hash] ? document.getElementById('work-creative') : document.getElementById('work');
      requestAnimationFrame(() => target?.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
  }
  window.addEventListener('pageshow', restoreVisit);
  window.addEventListener('hashchange', () => {
    if (alias[location.hash]) { category = alias[location.hash]; filterWork(true); }
    else if (location.hash.startsWith('#world-')) {
      const next = categoryOfHash();
      if (next) { category = next; filterWork(); }
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
    }
  });

  // Rail: arrow buttons for everyone, press-and-drag with momentum for a mouse. Touch keeps
  // the browser's own sideways scrolling, which already has momentum.
  const railNav = document.querySelector('[data-rail-nav]');
  if (railNav) {
    railNav.hidden = false;
    const step = direction => {
      const card = cards.find(item => !item.hidden);
      const distance = card ? (card.getBoundingClientRect().width + 24) * 2 : grid.clientWidth * .8;
      grid.scrollBy({ left: direction * distance, behavior: reduced.matches ? 'instant' : 'smooth' });
    };
    railNav.querySelector('[data-rail-prev]').addEventListener('click', () => step(-1));
    railNav.querySelector('[data-rail-next]').addEventListener('click', () => step(1));
  }
  grid.addEventListener('scroll', paintRail, { passive: true });
  window.addEventListener('resize', paintRail);
  if (M && finePointer.matches) {
    let drag = null;
    let velocity = 0;
    const glide = (now, delta) => {
      velocity *= Math.pow(.94, delta / 16);
      grid.scrollLeft -= velocity * delta / 1000;
      if (Math.abs(velocity) < 12) { M.remove(glide); grid.classList.remove('is-dragging'); }
    };
    grid.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      M.remove(glide);
      drag = { x: event.clientX, left: grid.scrollLeft, lastX: event.clientX, lastTime: performance.now(), moved: false };
    });
    window.addEventListener('pointermove', event => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      drag.moved = true;
      grid.classList.add('is-dragging');
      const now = performance.now();
      velocity = lerp(velocity, (event.clientX - drag.lastX) / Math.max(8, now - drag.lastTime) * 1000, .5);
      drag.lastX = event.clientX; drag.lastTime = now;
      grid.scrollLeft = drag.left - dx;
    });
    const release = () => {
      if (!drag) return;
      if (drag.moved) {
        // The press that ended a drag must not also open the card under the pointer.
        const swallow = event => { event.preventDefault(); event.stopPropagation(); };
        grid.addEventListener('click', swallow, true);
        setTimeout(() => grid.removeEventListener('click', swallow, true), 0);
        if (reduced.matches) { velocity = 0; grid.classList.remove('is-dragging'); } else M.add(glide);
      }
      drag = null;
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    grid.addEventListener('dragstart', event => event.preventDefault());
  }

  // ------------------------------------------------------------------ media dialog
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
  let syncPreviews = () => {};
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
      // Some films exist in two shapes: the wide cut fills a landscape screen, the tall one a phone.
      const wide = project.video.wide;
      const cut = wide && matchMedia('(min-aspect-ratio: 1/1)').matches ? wide : project.video;
      player.poster = cut.poster || project.image.src;
      player.src = cut.src;
      player.style.aspectRatio = `${cut.width} / ${cut.height}`;
      player.muted = false;
      original.href = cut.src;
      caption.textContent = project.summary;
    } else { imageIndex = 0; showImage(); }
    dialog.showModal();
    document.body.classList.add('media-open');
    syncPreviews();
    dialog.querySelector('[data-media-close]').focus({ preventScroll: true });
    if (type === 'film') player.play().catch(() => { caption.textContent = project.summary + ' Use the player controls to start playback.'; });
    return true;
  }
  // Delegated, so the ribbon's cloned tiles open films too.
  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-play], [data-gallery]');
    if (!trigger || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const type = trigger.hasAttribute('data-play') ? 'film' : 'gallery';
    const project = media.get(trigger.dataset.play || trigger.dataset.gallery);
    if (!project || (type === 'gallery' && !project.gallery?.length)) return;
    if (openMedia(project, type, trigger)) event.preventDefault();
  });
  const nextImage = direction => { imageIndex = (imageIndex + direction + activeProject.gallery.length) % activeProject.gallery.length; showImage(); };
  dialog.querySelector('[data-gallery-prev]').addEventListener('click', () => nextImage(-1));
  dialog.querySelector('[data-gallery-next]').addEventListener('click', () => nextImage(1));
  function releaseMedia() {
    player.pause(); player.removeAttribute('src'); player.removeAttribute('poster'); player.load();
    galleryImage.removeAttribute('src');
    document.body.classList.remove('media-open');
    syncPreviews();
  }
  function closeMedia() {
    if (!dialog.open) return;
    // Release synchronously: a queued close event must never clear a newly opened film.
    releaseMedia(); dialog.close();
    if (opener?.isConnected && !opener.closest('[aria-hidden="true"]')) opener.focus({ preventScroll: true });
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
  document.addEventListener('visibilitychange', () => { if (document.hidden) player.pause(); syncPreviews(); });

  // ------------------------------------------------------------------- contact form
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

  // ------------------------------------------------------------------- local time
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    try {
      const format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
      const tick = () => { clock.querySelector('[data-clock-time]').textContent = format.format(new Date()); };
      tick(); clock.hidden = false;
      setInterval(tick, 20000);
    } catch { /* No time zone data: the place name alone is enough. */ }
  }

  // --------------------------------------------------------------------- hero stage
  // One number, t, from 0 (the brief) to 1 (the live site). Every layer in the stage is a pure
  // function of t, so the sequence plays, rewinds and scrubs with the same code.
  (function setupStage() {
    const stage = document.querySelector('[data-stage]');
    if (!stage) return;
    const hero = stage.closest('.hero');
    const controls = stage.querySelector('[data-stage-controls]');
    const track = stage.querySelector('[data-stage-track]');
    const play = stage.querySelector('[data-stage-play]');
    const steps = [...stage.querySelectorAll('[data-stage-step]')];
    const fileLabel = stage.querySelector('[data-stage-file]');
    const stateLabel = stage.querySelector('[data-stage-state]');
    const timeLabel = stage.querySelector('[data-stage-time]');
    const page = stage.querySelector('.stage-page');
    const STAGES = [
      { id: 'brief', label: 'Brief', from: 0, rest: .16, file: 'brief.txt', state: 'Brief' },
      { id: 'design', label: 'Design', from: .2, rest: .455, file: 'nafume / home', state: 'Design' },
      { id: 'build', label: 'Build', from: .5, rest: .74, file: 'index.html', state: 'Build' },
      { id: 'live', label: 'Deployed', from: .78, rest: 1, file: 'nafume.com', state: 'Live' }
    ];
    const DURATION = 14000;
    const HOLD = 2600;
    const REWIND = 1000;
    const ratio = Number(stage.dataset.stageLongRatio) || 0;
    let t = 1;
    let mode = 'hold';
    let until = performance.now() + 2600;
    let rewindStart = 0;
    let visible = false;
    let userPaused = false;
    let dragging = false;
    let current = -1;
    let longReady = false;
    const seg = (from, to) => clamp((t - from) / (to - from));
    const key = (value, points) => {
      if (value <= points[0][0]) return points[0][1];
      for (let index = 1; index < points.length; index++) {
        if (value <= points[index][0]) {
          const k = (value - points[index - 1][0]) / (points[index][0] - points[index - 1][0]);
          return points[index - 1][1] + (points[index][1] - points[index - 1][1]) * (k * k * (3 - 2 * k));
        }
      }
      return points[points.length - 1][1];
    };
    const set = (name, value) => stage.style.setProperty(name, Number(value).toFixed(4));
    function render() {
      const brief = seg(0, .2), design = seg(.2, .5), build = seg(.5, .78), live = seg(.78, 1);
      hero.style.setProperty('--stage-t', t.toFixed(4));
      set('--brief', brief); set('--design', design); set('--build', build);
      set('--brief-on', key(t, [[.17, 1], [.23, 0]]));
      set('--board-on', key(t, [[.17, 0], [.24, 1]]));
      set('--board-scale', key(t, [[.17, .66], [.24, .72], [.5, .72], [.57, .5], [.78, .5], [.87, 1]]));
      set('--board-x', key(t, [[.24, -7], [.5, -7], [.57, 23.6], [.78, 23.6], [.87, 0]]));
      set('--board-y', key(t, [[.24, 2.5], [.78, 2.5], [.87, 0]]));
      set('--board-label', key(t, [[.24, 0], [.28, 1], [.76, 1], [.8, 0]]));
      set('--shot-fill', t < .2 ? 0 : clamp((design - .42) / .4));
      set('--select-on', t >= .5 ? 0 : key(design, [[.28, 0], [.36, 1], [.86, 1], [.94, 0]]));
      set('--tools-on', clamp((design - .5) / .3) * (1 - clamp(build / .12)));
      set('--pointer-on', t < .2 || t >= .5 ? 0 : key(design, [[.06, 0], [.13, 1], [.9, 1], [.97, 0]]));
      set('--pointer-x', key(design, [[.06, 84], [.3, 48], [.5, 48], [.66, 87], [.9, 87]]));
      set('--pointer-y', key(design, [[.06, 84], [.3, 58], [.5, 58], [.66, 33], [.9, 55]]));
      set('--code-on', clamp(build / .14) * (1 - clamp(live / .2)));
      set('--inspect-on', t < .5 || t >= .78 ? 0 : key(build, [[.3, 0], [.4, 1], [.88, 1], [.98, 0]]));
      // The deployed site scrolls about a screen and a half of the real page.
      const travel = key(live, [[.34, 0], [1, 1]]);
      set('--long-on', longReady && live > .26 ? 1 : 0);
      set('--long-y', ratio ? travel * Math.min(1.5 * .625, ratio - .625) / ratio * 100 : 0);

      const index = t >= .78 ? 3 : t >= .5 ? 2 : t >= .2 ? 1 : 0;
      if (index !== current) {
        current = index;
        stage.dataset.stageNow = STAGES[index].id;
        fileLabel.textContent = STAGES[index].file;
        stateLabel.textContent = STAGES[index].state;
        steps.forEach((button, order) => button.setAttribute('aria-pressed', String(order === index)));
        track.setAttribute('aria-valuetext', STAGES[index].label);
      }
      track.setAttribute('aria-valuenow', String(Math.round(t * 100)));
      timeLabel.textContent = '00:' + String(Math.round(t * DURATION / 1000)).padStart(2, '0');
    }
    function tick(now, delta) {
      if (dragging) return;
      if (mode === 'play') {
        t += delta / DURATION;
        if (t >= 1) { t = 1; mode = 'hold'; until = now + HOLD; }
      } else if (mode === 'hold') {
        if (now >= until) { mode = 'rewind'; rewindStart = now; }
      } else if (mode === 'rewind') {
        const k = clamp((now - rewindStart) / REWIND);
        t = 1 - k * k * (3 - 2 * k);
        if (k >= 1) { t = 0; mode = 'play'; }
      }
      render();
    }
    const sync = () => {
      const run = !still && visible && !userPaused && !document.hidden;
      if (run) M.add(tick); else if (M) M.remove(tick);
      play.dataset.state = userPaused ? 'paused' : 'playing';
      play.setAttribute('aria-label', userPaused ? 'Play the sequence' : 'Pause the sequence');
    };
    const seek = value => { t = clamp(value); render(); };

    controls.hidden = false;
    play.removeAttribute('aria-pressed');
    if (still) { play.hidden = true; userPaused = true; }
    play.addEventListener('click', () => {
      userPaused = !userPaused;
      if (!userPaused && t >= 1) { mode = 'rewind'; rewindStart = performance.now(); } else if (!userPaused) mode = 'play';
      sync();
    });
    steps.forEach((button, index) => button.addEventListener('click', () => {
      // Playing: start that stage from its beginning. Paused: show its finished frame.
      if (userPaused) seek(STAGES[index].rest);
      else { seek(STAGES[index].from + .002); mode = 'play'; }
    }));
    const fromPointer = event => { const rect = track.getBoundingClientRect(); seek((event.clientX - rect.left) / rect.width); };
    track.addEventListener('pointerdown', event => {
      dragging = true;
      track.classList.add('is-dragging');
      track.setPointerCapture(event.pointerId);
      fromPointer(event);
    });
    track.addEventListener('pointermove', event => { if (dragging) fromPointer(event); });
    const drop = () => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('is-dragging');
      // Let the chosen frame sit for a moment, then carry on from there.
      mode = t >= 1 ? 'hold' : 'play'; until = performance.now() + HOLD;
    };
    track.addEventListener('pointerup', drop);
    track.addEventListener('pointercancel', drop);
    track.addEventListener('keydown', event => {
      const jump = { ArrowRight: .02, ArrowUp: .02, ArrowLeft: -.02, ArrowDown: -.02, PageUp: .1, PageDown: -.1 }[event.key];
      if (event.key === 'Home') seek(0);
      else if (event.key === 'End') seek(1);
      else if (jump) seek(t + jump);
      else return;
      event.preventDefault();
      // A value set from the keyboard stays put until Play is pressed again.
      if (!userPaused) { userPaused = true; sync(); }
    });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, { threshold: .2 }).observe(stage);
    } else { visible = true; }
    render(); sync();

    if (still) return;
    // The monitor leans a few degrees toward the pointer.
    const tilt = stage.querySelector('.stage-tilt');
    if (finePointer.matches) {
      tilt.addEventListener('pointermove', event => {
        const rect = tilt.getBoundingClientRect();
        stage.style.setProperty('--stage-rx', (((event.clientX - rect.left) / rect.width - .5) * 6).toFixed(2));
        stage.style.setProperty('--stage-ry', (((event.clientY - rect.top) / rect.height - .5) * -5).toFixed(2));
      });
      tilt.addEventListener('pointerleave', () => { stage.style.setProperty('--stage-rx', 0); stage.style.setProperty('--stage-ry', 0); });
    }
    // The tall capture is fetched after the page has settled; its top is the same picture as
    // the first-screen image, so swapping it in is invisible.
    if (!M.lean && stage.dataset.stageLong) {
      const fetchLong = () => {
        const long = new Image();
        long.className = 'stage-long';
        long.alt = '';
        long.decoding = 'async';
        long.setAttribute('aria-hidden', 'true');
        long.src = stage.dataset.stageLong;
        const ready = () => { page.appendChild(long); longReady = true; render(); };
        if (long.decode) long.decode().then(ready).catch(() => {}); else long.onload = ready;
      };
      const idle = () => (window.requestIdleCallback ? requestIdleCallback(fetchLong, { timeout: 4000 }) : setTimeout(fetchLong, 1200));
      if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
    }
  }());

  if (still) return;

  // ------------------------------------------------------------- silent film previews
  // A few seconds of each film, muted and looping, played only while it is on screen. The
  // films themselves still load only when someone presses play. Skipped on Save-Data.
  if (!M.lean && 'IntersectionObserver' in window) {
    const hosts = [...document.querySelectorAll('[data-preview]')];
    const want = new WeakMap();
    const paint = host => {
      const video = host.querySelector('video');
      if (!video) return;
      const shouldPlay = want.get(host) && !document.hidden && !document.body.classList.contains('media-open');
      if (shouldPlay) video.play().catch(() => {});
      else video.pause();
    };
    syncPreviews = () => hosts.forEach(paint);
    const attach = host => {
      if (host.querySelector('video')) return;
      const video = document.createElement('video');
      video.muted = true; video.loop = true; video.playsInline = true;
      video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
      video.preload = 'auto';
      video.tabIndex = -1;
      video.setAttribute('aria-hidden', 'true');
      video.disablePictureInPicture = true;
      video.src = host.dataset.preview;
      video.addEventListener('playing', () => host.classList.add('is-previewing'));
      host.insertBefore(video, host.querySelector('img')?.nextSibling || null);
    };
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      const host = entry.target;
      const on = entry.isIntersecting && entry.intersectionRatio >= .5;
      if (entry.isIntersecting) attach(host);
      want.set(host, on);
      paint(host);
    }), { threshold: [0, .5] });
    hosts.forEach(host => observer.observe(host));
  }

  // ----------------------------------------------------------------- website scenes
  // Each scene's site scrolls inside its browser frame as the page scrolls. On wide screens
  // the scenes are a sticky deck, so progress is worked out from where each one would sit in
  // the document, not from where the sticky copy currently is.
  (function setupScenes() {
    const deck = document.querySelector('.site-scenes');
    const scenes = deck ? [...deck.querySelectorAll('[data-scene]')] : [];
    if (!scenes.length) return;
    const state = scenes.map(element => ({ element, view: element.querySelector('.site-browser-view'), image: element.querySelector('.site-scroll'), browser: element.querySelector('.site-browser'), y: 0, cover: 0, top: 0, height: 0, stick: 0 }));
    function measure() {
      const deckTop = deck.getBoundingClientRect().top + window.scrollY;
      const gap = parseFloat(getComputedStyle(deck).rowGap) || 0;
      let offset = 0;
      state.forEach(item => {
        const style = getComputedStyle(item.element);
        item.height = item.element.offsetHeight;
        item.top = deckTop + offset;
        item.sticky = style.position === 'sticky';
        item.stick = item.sticky ? parseFloat(style.top) || 0 : 0;
        offset += item.height + gap;
      });
    }
    measure();
    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(measure, 150); });
    window.addEventListener('load', measure);
    M.whileVisible(deck, () => {
      const y = window.scrollY;
      const viewport = innerHeight;
      state.forEach((item, index) => {
        const next = state[index + 1];
        // Start once the browser frame is properly in view and finish while most of it is still
        // uncovered, so the whole scroll is seen and not spent behind the next card.
        const enter = item.top - viewport * .62;
        const leave = item.top - item.stick + item.height * (item.sticky && next ? .5 : .35);
        const target = clamp((y - enter) / (leave - enter));
        item.y = lerp(item.y, target, .14);
        const frame = item.view.clientHeight;
        const tall = item.image.clientHeight;
        if (tall > frame) item.image.style.setProperty('--site-y', (item.y * (1 - frame / tall) * 74).toFixed(3));
        let cover = 0;
        if (item.sticky && next) cover = clamp((y - (next.top - viewport)) / (viewport - next.stick));
        item.cover = lerp(item.cover, cover, .2);
        item.element.style.setProperty('--cover', item.cover.toFixed(4));
      });
    }, '40% 0px');
    if (finePointer.matches) {
      state.forEach(item => {
        item.browser.addEventListener('pointermove', event => {
          const rect = item.browser.getBoundingClientRect();
          item.browser.style.setProperty('--tilt-x', (((event.clientX - rect.left) / rect.width - .5) * 5).toFixed(2));
          item.browser.style.setProperty('--tilt-y', (((event.clientY - rect.top) / rect.height - .5) * -4).toFixed(2));
        });
        item.browser.addEventListener('pointerleave', () => { item.browser.style.setProperty('--tilt-x', 0); item.browser.style.setProperty('--tilt-y', 0); });
      });
    }
  }());

  // ------------------------------------------------------------------ films curtain
  const films = document.querySelector('[data-curtain]');
  if (films) {
    M.whileVisible(films, () => {
      const rect = films.getBoundingClientRect();
      films.style.setProperty('--curtain', clamp((innerHeight - rect.top) / (innerHeight * .62)).toFixed(4));
    });
  }

  // ----------------------------------------------------------------- process steps
  const stepList = document.querySelector('[data-steps]');
  if (stepList) {
    const items = [...stepList.children];
    stepList.style.setProperty('--steps', 0);
    M.whileVisible(stepList, () => {
      const rect = stepList.getBoundingClientRect();
      const progress = clamp((innerHeight * .7 - rect.top) / rect.height);
      stepList.style.setProperty('--steps', progress.toFixed(4));
      items.forEach((item, index) => item.classList.toggle('is-done', progress >= index / items.length + .04));
    });
  }

  // ---------------------------------------------------------------- portrait frames
  // Ten portraits in one frame. A mouse scrubs through them by moving across; a tap steps on.
  (function setupFaces() {
    const figure = document.querySelector('[data-faces]');
    if (!figure || M.lean) return;
    const sources = figure.dataset.faces.split(',').filter(Boolean);
    const base = figure.querySelector('img');
    if (sources.length < 2 || !base) return;
    const frame = document.createElement('span');
    frame.className = 'about-portrait-frame';
    base.replaceWith(frame);
    frame.appendChild(base);
    const count = document.createElement('span');
    count.className = 'about-portrait-count';
    count.setAttribute('aria-hidden', 'true');
    frame.appendChild(count);
    const hint = document.createElement('span');
    hint.className = 'about-portrait-hint';
    hint.textContent = finePointer.matches ? 'Move across the photo' : 'Tap the photo';
    figure.querySelector('figcaption')?.appendChild(hint);
    let faces = [];
    let active = -1;
    const show = index => {
      if (index === active || !faces.length) return;
      faces.forEach((face, order) => face.classList.toggle('is-on', order === index));
      active = index;
      count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(faces.length).padStart(2, '0');
    };
    const rest = () => { figure.classList.remove('is-live'); faces.forEach(face => face.classList.remove('is-on')); active = -1; };
    M.onceVisible(figure, () => {
      faces = sources.map(src => {
        const face = new Image();
        face.className = 'about-face';
        face.alt = '';
        face.decoding = 'async';
        face.setAttribute('aria-hidden', 'true');
        face.src = src;
        frame.insertBefore(face, count);
        return face;
      });
    }, { rootMargin: '60% 0px' });
    if (finePointer.matches) {
      frame.addEventListener('pointermove', event => {
        const rect = frame.getBoundingClientRect();
        figure.classList.add('is-live');
        show(Math.min(sources.length - 1, Math.floor(clamp((event.clientX - rect.left) / rect.width, 0, .9999) * sources.length)));
      });
      frame.addEventListener('pointerleave', rest);
    } else {
      frame.addEventListener('click', () => { figure.classList.add('is-live'); show((active + 1) % sources.length); });
    }
  }());

  // ------------------------------------------------------------------- brand strip
  const brandList = document.querySelector('[data-brand-marquee]');
  if (brandList && M.marquee) {
    const host = document.createElement('div');
    host.setAttribute('data-marquee', '');
    host.dataset.marqueeSpeed = '36';
    host.dataset.marqueeFollow = 'scroll';
    brandList.parentNode.classList.add('is-marquee');
    brandList.replaceWith(host);
    brandList.setAttribute('data-marquee-track', '');
    host.appendChild(brandList);
    M.marquee(host);
  }
}());
