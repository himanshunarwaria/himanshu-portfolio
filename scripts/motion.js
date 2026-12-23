/* Shared motion layer. One requestAnimationFrame loop, started only while something on
   screen needs it. Everything is an enhancement: with reduced motion requested the layer
   does nothing except mark itself ready, and the page is the plain static document. */
(function () {
  'use strict';
  const root = document.documentElement;
  // Set on the script tag of pages that carry no motion attributes of their own.
  const auto = !!(document.currentScript && document.currentScript.hasAttribute('data-auto'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const connection = navigator.connection || {};
  // Save-Data or a 2G link: keep the motion, skip anything that downloads extra media.
  const lean = connection.saveData === true || /(^|-)2g$/.test(connection.effectiveType || '');
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const lerp = (from, to, amount) => from + (to - from) * amount;

  // ---------------------------------------------------------------- frame loop
  const tasks = new Set();
  let running = false;
  let previous = 0;
  function frame(now) {
    const delta = Math.min(64, now - previous || 16);
    previous = now;
    tasks.forEach(task => task(now, delta));
    if (tasks.size) requestAnimationFrame(frame);
    else running = false;
  }
  function add(task) {
    tasks.add(task);
    if (!running) { running = true; previous = performance.now(); requestAnimationFrame(frame); }
    return task;
  }
  function remove(task) { tasks.delete(task); }

  // Runs `task` every frame, but only while `element` is near the viewport.
  function whileVisible(element, task, margin = '15% 0px') {
    if (!('IntersectionObserver' in window)) { add(task); return; }
    new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) add(task); else remove(task);
    }), { rootMargin: margin }).observe(element);
  }
  function onceVisible(element, callback, options) {
    if (!('IntersectionObserver' in window)) { callback(); return; }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.disconnect(); callback();
    }), options || { rootMargin: '0px 0px -8% 0px', threshold: .1 });
    observer.observe(element);
  }

  // ------------------------------------------------------------- scroll speed
  // Page scroll velocity in px per second, smoothed. Marquees lean on it.
  const scroll = { y: window.scrollY, velocity: 0, direction: 1 };
  let lastScrollY = window.scrollY;
  let lastScrollTime = performance.now();
  window.addEventListener('scroll', () => {
    const now = performance.now();
    const y = window.scrollY;
    const elapsed = Math.max(8, now - lastScrollTime);
    const instant = (y - lastScrollY) / elapsed * 1000;
    scroll.velocity = lerp(scroll.velocity, instant, .35);
    if (y !== lastScrollY) scroll.direction = y > lastScrollY ? 1 : -1;
    scroll.y = y; lastScrollY = y; lastScrollTime = now;
  }, { passive: true });
  const settleScroll = () => { if (performance.now() - lastScrollTime > 80) scroll.velocity *= .86; };

  const api = window.HNMotion = { reduce, fine, lean, clamp, lerp, add, remove, whileVisible, onceVisible, scroll };
  root.classList.add('motion-ready');
  if (reduce.matches) { root.classList.add('motion-off'); return; }

  // ------------------------------------------------------------- split headings
  // Words are wrapped so each can rise on its own. Assistive technology gets the heading
  // as one string through aria-label; the pieces are hidden from it.
  function splitHeading(element) {
    const label = element.textContent.replace(/\s+/g, ' ').trim();
    let index = 0;
    const wrap = node => {
      if (node.nodeType === 3) {
        const fragment = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { fragment.appendChild(document.createTextNode(' ')); return; }
          const outer = document.createElement('span');
          const inner = document.createElement('span');
          outer.className = 'split-word';
          inner.textContent = part;
          inner.style.setProperty('--word', index++);
          outer.appendChild(inner);
          fragment.appendChild(outer);
        });
        node.replaceWith(fragment);
      } else if (node.nodeType === 1 && node.tagName !== 'BR') {
        [...node.childNodes].forEach(wrap);
      }
    };
    const holder = document.createElement('span');
    holder.setAttribute('aria-hidden', 'true');
    while (element.firstChild) holder.appendChild(element.firstChild);
    [...holder.childNodes].forEach(wrap);
    element.appendChild(holder);
    if (!element.closest('[aria-hidden="true"]')) element.setAttribute('aria-label', label);
    element.classList.add('is-split');
  }
  document.querySelectorAll('[data-split]').forEach(splitHeading);

  // ------------------------------------------------------------------- reveals
  if ('IntersectionObserver' in window) {
    const revealer = new IntersectionObserver(entries => {
      let order = 0;
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        if (entry.target.hasAttribute('data-reveal')) entry.target.style.setProperty('--reveal-order', order++);
        entry.target.classList.add('is-in');
        revealer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: .08 });
    document.querySelectorAll('[data-reveal],[data-split]').forEach(element => revealer.observe(element));
  } else {
    document.querySelectorAll('[data-reveal],[data-split]').forEach(element => element.classList.add('is-in'));
  }

  // ------------------------------------------------ automatic reveals (inner pages)
  // Blocks from the shared page templates rise in as they are reached. Only blocks still
  // below the fold are touched, so nothing already on screen blinks, and each block is
  // handed back to its own stylesheet (hover transforms included) once it has arrived.
  if (auto && 'IntersectionObserver' in window) {
    const blocks = [
      '.service-section-heading', '.service-prose', '.service-fit', '.service-deliverables', '.service-process > li',
      '.service-proof > li', '.service-faq', '.service-directory', '.service-contact', '.profile-photo', '.edit-card',
      '.cs-section-head', '.cs-figure', '.cs-screens', '.cs-links > li', '.cs-invite', '.cs-next > *',
      '.cat-card', '.cat-invite', '.blog-card', '.section-block', '.process-step', '.highlight-box', '.faq-item',
      '.related-service-note'
    ].join(',');
    const fold = innerHeight * .94;
    const arrive = new IntersectionObserver(entries => {
      let order = 0;
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        arrive.unobserve(element);
        element.style.setProperty('--reveal-order', Math.min(order++, 4));
        element.classList.add('is-in');
        setTimeout(() => {
          element.removeAttribute('data-auto-reveal');
          element.classList.remove('is-in');
          element.style.removeProperty('--reveal-order');
        }, 1600);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: .05 });
    document.querySelectorAll(blocks).forEach(element => {
      if (element.closest('[data-auto-reveal]') || element.getBoundingClientRect().top < fold) return;
      element.setAttribute('data-auto-reveal', '');
      arrive.observe(element);
    });
    // A thin reading-progress rule, only where there is enough page to read through.
    if (root.scrollHeight > innerHeight * 2.2) {
      const bar = document.createElement('div');
      bar.className = 'motion-progress';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
      const paint = () => {
        const total = root.scrollHeight - innerHeight;
        bar.style.setProperty('--page-progress', total > 0 ? clamp(window.scrollY / total).toFixed(4) : '0');
      };
      window.addEventListener('scroll', paint, { passive: true });
      window.addEventListener('resize', paint);
      paint();
    }
  }

  // ------------------------------------------------------- reading paragraphs
  // Inline spans only, so screen readers still meet an ordinary paragraph.
  document.querySelectorAll('[data-words]').forEach(paragraph => {
    const words = paragraph.textContent.trim().split(/\s+/);
    paragraph.textContent = '';
    words.forEach((word, index) => {
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = word;
      span.style.setProperty('--at', (index / words.length).toFixed(4));
      paragraph.append(span, index < words.length - 1 ? ' ' : '');
    });
    paragraph.style.setProperty('--words', words.length);
    paragraph.style.setProperty('--read', 0);
    whileVisible(paragraph, () => {
      const rect = paragraph.getBoundingClientRect();
      // Fully readable by the time the paragraph sits in the middle of the screen.
      const read = clamp((innerHeight * .92 - rect.top) / (innerHeight * .42 + rect.height));
      paragraph.style.setProperty('--read', (read * 1.08).toFixed(3));
    });
  });

  // ------------------------------------------------------------------ counters
  document.querySelectorAll('[data-count]').forEach(element => {
    const target = Number(element.dataset.count);
    if (!Number.isFinite(target)) return;
    element.textContent = '0';
    onceVisible(element, () => {
      const start = performance.now();
      const duration = 1400;
      const tick = now => {
        const progress = clamp((now - start) / duration);
        element.textContent = String(Math.round(target * (1 - Math.pow(2, -10 * progress)) / (1 - Math.pow(2, -10))));
        if (progress >= 1) { element.textContent = String(target); remove(tick); }
      };
      add(tick);
    }, { threshold: .6 });
  });

  // ------------------------------------------------------------------ marquees
  // The track's children are cloned until the row is wide enough to loop without a seam.
  function marquee(host) {
    const track = host.querySelector('[data-marquee-track]');
    if (!track) return null;
    const originals = [...track.children];
    const base = Number(host.dataset.marqueeSpeed || 46);
    const draggable = host.hasAttribute('data-marquee-drag');
    let setWidth = 0;
    let x = 0;
    let speed = base;
    let hovered = false;
    let drag = null;
    let coast = 0;
    function build() {
      track.querySelectorAll('[data-marquee-clone]').forEach(clone => clone.remove());
      const cloneSet = () => originals.map(node => {
        const clone = node.cloneNode(true);
        clone.setAttribute('data-marquee-clone', '');
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelectorAll('[id]').forEach(child => child.removeAttribute('id'));
        track.appendChild(clone);
        return clone;
      });
      const first = cloneSet()[0];
      setWidth = first.offsetLeft - originals[0].offsetLeft;
      if (setWidth <= 0) return;
      let guard = 0;
      while (track.scrollWidth < host.clientWidth + setWidth * 2 && guard++ < 12) cloneSet();
    }
    build();
    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 180); });
    host.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') hovered = true; });
    host.addEventListener('pointerleave', () => { hovered = false; });
    if (draggable) {
      host.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        drag = { startX: event.clientX, startY: event.clientY, origin: x, lastX: event.clientX, lastTime: performance.now(), moved: false, velocity: 0 };
      });
      window.addEventListener('pointermove', event => {
        if (!drag) return;
        const dx = event.clientX - drag.startX;
        if (!drag.moved && Math.abs(dx) < 6) return;
        if (!drag.moved && Math.abs(event.clientY - drag.startY) > Math.abs(dx)) { drag = null; return; }
        drag.moved = true;
        host.classList.add('is-dragging');
        const now = performance.now();
        drag.velocity = (event.clientX - drag.lastX) / Math.max(8, now - drag.lastTime) * 1000;
        drag.lastX = event.clientX; drag.lastTime = now;
        x = drag.origin + dx;
      });
      const release = () => {
        if (!drag) return;
        if (drag.moved) {
          coast = drag.velocity;
          // The press that ended a drag must not also follow the link under it.
          const swallow = event => { event.preventDefault(); event.stopPropagation(); };
          host.addEventListener('click', swallow, true);
          setTimeout(() => { host.removeEventListener('click', swallow, true); host.classList.remove('is-dragging'); }, 0);
        }
        drag = null;
      };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      host.addEventListener('dragstart', event => event.preventDefault());
    }
    whileVisible(host, (now, delta) => {
      if (!setWidth) return;
      settleScroll();
      if (!drag) {
        const boost = clamp(Math.abs(scroll.velocity) / 900, 0, 5);
        const target = hovered && host.dataset.marqueeHover === 'pause' ? 0 : base * (1 + boost) * (host.dataset.marqueeFollow === 'scroll' ? scroll.direction : 1);
        speed = lerp(speed, target, .08);
        coast *= .94;
        x += (coast - speed) * delta / 1000;
      }
      x = ((x % setWidth) - setWidth) % setWidth;
      track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
    });
    return { rebuild: build };
  }
  api.marquee = marquee;
  document.querySelectorAll('[data-marquee]').forEach(marquee);

  // ------------------------------------------------------------- pointer label
  if (fine.matches) {
    const tag = document.createElement('div');
    tag.className = 'cursor-tag';
    tag.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tag);
    const pointer = { x: -200, y: -200, cx: -200, cy: -200, on: false };
    let label = '';
    const follow = () => {
      pointer.cx = lerp(pointer.cx, pointer.x, .2);
      pointer.cy = lerp(pointer.cy, pointer.y, .2);
      tag.style.setProperty('--cx', pointer.cx.toFixed(1) + 'px');
      tag.style.setProperty('--cy', pointer.cy.toFixed(1) + 'px');
      if (!pointer.on && Math.abs(pointer.cx - pointer.x) < .5 && Math.abs(pointer.cy - pointer.y) < .5) remove(follow);
    };
    const read = target => {
      if (!target || !target.closest) return '';
      const named = target.closest('[data-cursor]');
      if (named) return named.dataset.cursor;
      return target.closest('[data-cursor-drag]') ? 'Drag' : '';
    };
    document.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      pointer.x = event.clientX; pointer.y = event.clientY;
      const next = read(event.target);
      if (next !== label) {
        label = next;
        if (next) tag.textContent = next;
        tag.classList.toggle('is-on', !!next);
        if (next && !pointer.on) { pointer.cx = pointer.x; pointer.cy = pointer.y; }
        pointer.on = !!next;
      }
      if (pointer.on) add(follow);
    }, { passive: true });
    document.addEventListener('pointerdown', () => tag.classList.add('is-down'));
    document.addEventListener('pointerup', () => tag.classList.remove('is-down'));
    document.documentElement.addEventListener('mouseleave', () => { tag.classList.remove('is-on'); pointer.on = false; label = ''; });
    window.addEventListener('scroll', () => { if (pointer.on) { tag.classList.remove('is-on'); pointer.on = false; label = ''; } }, { passive: true });

    // Magnetic buttons: lean a few pixels toward the pointer, spring back on leave.
    document.querySelectorAll('[data-magnetic]').forEach(element => {
      element.addEventListener('pointermove', event => {
        const rect = element.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
        const dy = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
        element.style.transition = 'transform .12s linear';
        element.style.transform = 'translate3d(' + (dx * 14).toFixed(1) + 'px,' + (dy * 10).toFixed(1) + 'px,0)';
      });
      element.addEventListener('pointerleave', () => {
        element.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1)';
        element.style.transform = '';
      });
    });

    // Spotlight: cards that light up under the pointer.
    document.addEventListener('pointermove', event => {
      const card = event.target.closest && event.target.closest('[data-spot]');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--sx', (event.clientX - rect.left).toFixed(0) + 'px');
      card.style.setProperty('--sy', (event.clientY - rect.top).toFixed(0) + 'px');
    }, { passive: true });
  }

  // ---------------------------------------------------------- reading progress
  const header = document.getElementById('siteHeader');
  if (header) {
    let queued = false;
    const paint = () => {
      queued = false;
      const total = document.documentElement.scrollHeight - innerHeight;
      header.style.setProperty('--page-progress', total > 0 ? clamp(window.scrollY / total).toFixed(4) : '0');
    };
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
    paint();
  }
}());
