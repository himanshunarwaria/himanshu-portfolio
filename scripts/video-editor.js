/* Video Editing page (English and Hindi): the showreel, the video players, the package buttons and
   the enquiry form. Without this script the poster shows, every video has its browser controls and
   the form still posts, so nothing here is needed to read the page or get in touch. */
(function () {
  'use strict';
  var byId = function (id) { return document.getElementById(id); };
  var all = function (selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); };

  // ------------------------------------------------------------------ showreel
  // The poster is the first paint. The film is only fetched once the page has loaded, and never by
  // itself for reduced motion, Save-Data or a slow connection: those visitors get a play button.
  var reel = null;
  var screen = document.querySelector('[data-reel]');
  if (screen) (function () {
    var film = screen.querySelector('video');
    var toggle = screen.querySelector('.ve-reel-toggle');
    var link = navigator.connection || {};
    var quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || link.saveData === true || (link.effectiveType && link.effectiveType !== '4g');
    var stopped = !!quiet;
    var visible = true;
    function label() {
      var playing = !film.paused;
      toggle.classList.toggle('is-playing', playing);
      toggle.setAttribute('aria-label', playing ? toggle.dataset.pause : toggle.dataset.play);
    }
    function play() {
      if (!film.getAttribute('src')) film.src = matchMedia('(max-width: 700px)').matches ? screen.dataset.small : screen.dataset.large;
      var attempt = film.play();
      // Phones in low-power mode refuse to autoplay. The poster and the play button stay.
      if (attempt) attempt.catch(function () { label(); });
    }
    film.muted = true;
    film.addEventListener('playing', function () { film.hidden = false; label(); });
    film.addEventListener('pause', label);
    // While a video is open the reel rests, unless the visitor had already stopped it.
    reel = {
      rest: function () { film.pause(); },
      resume: function () { if (visible && !stopped && film.getAttribute('src')) play(); }
    };
    toggle.hidden = false;
    label();
    toggle.addEventListener('click', function () {
      stopped = !film.paused;
      if (stopped) film.pause(); else play();
    });
    function start() {
      if (!('IntersectionObserver' in window)) { if (!stopped) play(); return; }
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible && !stopped) play(); else if (!visible) film.pause();
      }, { threshold: .15 }).observe(screen);
    }
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  })();

  // ------------------------------------------------------------- video players
  // A click opens the video as large as the screen allows. The <video> itself moves into the window
  // and back again, so nothing is downloaded twice and the page works without this script.
  var source = byId('video-form-messages');
  var words = source ? JSON.parse(source.textContent) : {};
  var viewer = null;
  var current = null;
  function makeViewer() {
    viewer = document.createElement('dialog');
    viewer.className = 've-viewer';
    viewer.innerHTML = '<button class="ve-viewer-close" type="button"></button><div class="ve-viewer-stage"></div><div class="ve-viewer-foot"><p></p><a class="ve-button" href="#project-contact"></a></div>';
    viewer.querySelector('button').textContent = words.close;
    viewer.querySelector('a').textContent = words.like;
    viewer.querySelector('button').addEventListener('click', function () { viewer.close(); });
    viewer.querySelector('a').addEventListener('click', function () { choose(current.need); current.button = null; viewer.close(); });
    viewer.addEventListener('click', function (event) {
      if (event.target === viewer || event.target.classList.contains('ve-viewer-stage')) viewer.close();
    });
    viewer.addEventListener('close', function () {
      current.video.pause();
      current.video.controls = false;
      current.frame.insertBefore(current.video, current.frame.firstChild);
      document.documentElement.style.overflow = '';
      if (current.button) current.button.focus({ preventScroll: true });
      if (reel) reel.resume();
    });
    document.body.appendChild(viewer);
  }
  all('.ve-frame').forEach(function (frame) {
    var video = frame.querySelector('video');
    var button = frame.querySelector('.ve-play');
    if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) { button.remove(); return; }
    video.controls = false;
    button.addEventListener('click', function () {
      if (!viewer) makeViewer();
      var item = frame.closest('.ve-item');
      var title = item.querySelector('h3,h4');
      current = { frame: frame, video: video, button: button, need: item.dataset.need };
      video.poster = button.querySelector('img').currentSrc;
      video.controls = true;
      // Subtitles translate, so they start by themselves. Captions in the film's own language wait for the CC button.
      if (video.textTracks.length && video.textTracks[0].kind === 'subtitles') video.textTracks[0].mode = 'showing';
      var stage = viewer.querySelector('.ve-viewer-stage');
      stage.className = 've-viewer-stage ' + (item.classList.contains('ve-item--tall') ? 'is-tall' : 'is-wide');
      stage.appendChild(video);
      viewer.querySelector('p').textContent = title.textContent;
      viewer.setAttribute('aria-label', title.textContent);
      if (reel) reel.rest();
      document.documentElement.style.overflow = 'hidden';
      viewer.showModal();
      video.focus({ preventScroll: true });
      var attempt = video.play();
      if (attempt) attempt.catch(function () { /* The controls are there to start it by hand. */ });
    });
  });

  // Picks the matching line in the form's list.
  function choose(kind) {
    var option = document.querySelector('#ve-need option[data-need="' + kind + '"]');
    if (!option) return;
    option.selected = true;
    option.parentNode.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Links from the homepage point at videos inside the closed list.
  function openTarget() {
    var target = null;
    try { target = byId(decodeURIComponent(location.hash.slice(1))); } catch (error) { /* A broken address has no target. */ }
    var box = target && (target.matches('details') ? target : target.closest('details'));
    if (!box || box.open) return;
    box.open = true;
    target.scrollIntoView({ behavior: 'instant' });
  }
  openTarget();
  window.addEventListener('hashchange', openTarget);

  // The header button repeats the main one, so it appears once that one has scrolled away.
  var mainButton = document.querySelector('[data-main-cta]');
  var header = document.querySelector('.ve-header');
  if (mainButton && header && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      header.classList.toggle('is-first-screen', entries[entries.length - 1].isIntersecting);
    }).observe(mainButton);
  }

  // --------------------------------------------------------------------- form
  var form = byId('video-form');
  if (!form || !source) return;
  var need = form.elements.need;
  var status = form.querySelector('.ve-status');
  var submit = form.querySelector('button[type="submit"]');
  var submitLabel = submit.textContent;
  var fields = ['name', 'email', 'need', 'message'];
  form.noValidate = true;

  all('a[data-need]').forEach(function (link) {
    link.addEventListener('click', function () { choose(link.dataset.need); });
  });

  function value(name) { return form.elements[name].value.trim(); }
  function valid(name) {
    if (name === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value(name));
    return value(name).length > 0;
  }
  function check(name) {
    var ok = valid(name);
    var error = byId('ve-' + name + '-error');
    error.hidden = ok;
    error.textContent = ok ? '' : words[name];
    if (ok) form.elements[name].removeAttribute('aria-invalid'); else form.elements[name].setAttribute('aria-invalid', 'true');
    return ok;
  }
  fields.forEach(function (name) {
    form.elements[name].addEventListener('input', function () { if (this.hasAttribute('aria-invalid')) check(name); });
  });

  function say(text, state) { status.textContent = text; status.dataset.state = state || ''; }
  // A failure keeps the text and offers a way that does not depend on this form.
  function fail(text) {
    say(text + ' ', 'error');
    var link = document.createElement('a');
    link.href = 'mailto:' + words.to + '?subject=' + encodeURIComponent(words.subject + ': ' + value('need')) + '&body=' + encodeURIComponent(value('message') + '\n\n' + value('name') + '\n' + value('email'));
    link.textContent = words.mail;
    status.appendChild(link);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (submit.disabled) return;
    var wrong = fields.filter(function (name) { return !check(name); });
    if (wrong.length) { say(''); form.elements[wrong[0]].focus(); return; }
    // Only a script fills the hidden field.
    if (value('website')) { fail(words.unconfirmed); return; }
    var name = value('name');
    var email = value('email');
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 20000);
    submit.disabled = true;
    submit.textContent = words.sending;
    say('');
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: value('access_key'),
        subject: value('subject') + ': ' + value('need') + ' (' + name + ')',
        from_name: value('from_name'),
        name: name,
        email: email,
        need: value('need'),
        message: value('message'),
        page: location.pathname
      }),
      signal: controller.signal
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (result) {
        if (response.ok && result.success === true) return 'sent';
        return !response.ok || result.success === false ? 'rejected' : 'unconfirmed';
      });
    }).catch(function () { return 'unconfirmed'; }).then(function (outcome) {
      clearTimeout(timer);
      submit.disabled = false;
      submit.textContent = submitLabel;
      if (outcome === 'sent') {
        form.reset();
        if (window.gtag) window.gtag('event', 'generate_lead', { lead_source: 'video editing' });
        say(words.sent.replace('{name}', name).replace('{email}', email), 'sent');
      } else fail(words[outcome]);
    });
  });
})();
