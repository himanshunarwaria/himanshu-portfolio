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
  var frames = all('.ve-frame');
  frames.forEach(function (frame) {
    var video = frame.querySelector('video');
    var button = frame.querySelector('.ve-play');
    video.controls = false;
    button.addEventListener('click', function () {
      video.poster = button.querySelector('img').currentSrc;
      video.play(); video.focus();
    });
    video.addEventListener('play', function () {
      video.controls = true;
      frame.classList.add('is-playing');
      frames.forEach(function (other) {
        var film = other.querySelector('video');
        if (film !== video && !film.paused) film.pause();
      });
    });
    video.addEventListener('ended', function () { frame.classList.remove('is-playing'); });
  });

  // Links from the homepage point at videos inside the closed list.
  function openTarget() {
    var target = location.hash.length > 1 && byId(decodeURIComponent(location.hash.slice(1)));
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
  var source = byId('video-form-messages');
  if (!form || !source) return;
  var words = JSON.parse(source.textContent);
  var need = form.elements.need;
  var status = form.querySelector('.ve-status');
  var submit = form.querySelector('button[type="submit"]');
  var submitLabel = submit.textContent;
  var fields = ['name', 'email', 'need', 'message'];
  form.noValidate = true;

  all('[data-need]').forEach(function (link) {
    if (link.tagName !== 'A') return;
    link.addEventListener('click', function () {
      var option = need.querySelector('option[data-need="' + link.dataset.need + '"]');
      if (option) { option.selected = true; check('need'); }
    });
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
    if (value('website')) return;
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
        say(words.sent.replace('{name}', name).replace('{email}', email), 'sent');
      } else fail(words[outcome]);
    });
  });
})();
