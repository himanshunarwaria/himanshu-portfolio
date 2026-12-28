(function () {
  'use strict';
  var documentElement = document.documentElement;
  documentElement.classList.add('js');

  function setupHeader() {
    var header = document.getElementById('siteHeader');
    var toggle = document.getElementById('menuToggle');
    var menu = document.getElementById('mobileMenu');
    var lastFocused = null;
    var inertElements = [];
    if (!header || !toggle || !menu) return;

    function focusableItems() {
      return [toggle].concat(Array.prototype.slice.call(menu.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')));
    }

    function setBackgroundInert() {
      var background = Array.prototype.slice.call(document.querySelectorAll('#main-content,.site-footer,.skip-link'));
      background = background.concat(Array.prototype.slice.call(header.querySelectorAll('.brand,.desktop-nav,.header-cta')));
      inertElements = background.map(function (element) {
        var state = { element: element, wasInert: element.inert };
        element.inert = true;
        return state;
      });
    }

    function focusDestination(destination) {
      if (!destination.hasAttribute('tabindex')) {
        destination.setAttribute('tabindex', '-1');
        destination.addEventListener('blur', function () { destination.removeAttribute('tabindex'); }, { once: true });
      }
      destination.focus({ preventScroll: true });
    }

    function openMenu() {
      lastFocused = document.activeElement;
      menu.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
      document.body.classList.add('menu-open');
      setBackgroundInert();
      var items = focusableItems();
      (items[1] || toggle).focus();
    }

    function closeMenu(restoreFocus) {
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      document.body.classList.remove('menu-open');
      inertElements.forEach(function (state) { state.element.inert = state.wasInert; });
      inertElements = [];
      if (restoreFocus) {
        var target = lastFocused && lastFocused.isConnected && lastFocused.getClientRects().length ? lastFocused : header.querySelector('.brand');
        if (target) target.focus({ preventScroll: true });
      }
    }

    toggle.addEventListener('click', function () {
      if (toggle.getAttribute('aria-expanded') === 'true') closeMenu(true);
      else openMenu();
    });

    menu.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (!link) return;
      var href = link.getAttribute('href') || '';
      var destination = null;
      if (href.charAt(0) === '#' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        try {
          var id = decodeURIComponent(href.slice(1));
          destination = document.getElementById(id === 'top' ? 'home' : id);
        } catch (error) { /* Keep native navigation for malformed fragments. */ }
      }
      closeMenu(!destination);
      if (destination) focusDestination(destination);
    });

    document.addEventListener('keydown', function (event) {
      if (menu.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
        return;
      }
      if (event.key !== 'Tab') return;
      var items = focusableItems();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 960 && !menu.hidden) closeMenu(true);
    });
    window.addEventListener('scroll', function () { header.classList.toggle('is-scrolled', window.scrollY > 12); }, { passive: true });
  }

  function setupSectionNavigation() {
    if (!('IntersectionObserver' in window)) return;
    var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-section-link]'));
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          if (link.dataset.sectionLink === entry.target.id) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-28% 0px -62% 0px', threshold: 0 });
    sections.forEach(function (section) { observer.observe(section); });
  }

  function setupContactForm() {
    var form = document.getElementById('contactForm');
    var status = document.getElementById('formStatus');
    var submitButton = document.getElementById('contactSubmit');
    if (!form || !status || !submitButton) return;
    form.noValidate = true;
    var storageKey = 'hn-project-brief-draft-v1';
    var isPreparing = false;
    var hasValidationError = false;
    var fields = Array.prototype.slice.call(form.querySelectorAll('input,select,textarea')).filter(function (field) {
      return field.name !== 'website' && field.type !== 'hidden';
    });
    // The page carries a Web3Forms key only when direct sending is configured (content/contact-form.json).
    var keyField = form.querySelector('input[name="access_key"]');
    var sendsDirectly = !!(keyField && keyField.value);
    var justSent = false;

    function readDraft() {
      try {
        var draft = JSON.parse(localStorage.getItem(storageKey) || '{}');
        fields.forEach(function (field) {
          if (Object.prototype.hasOwnProperty.call(draft, field.name)) field.value = draft[field.name];
        });
      } catch (error) { /* Storage may be unavailable in private mode. */ }
    }

    function saveDraft() {
      try {
        var draft = {};
        fields.forEach(function (field) { draft[field.name] = field.value; });
        localStorage.setItem(storageKey, JSON.stringify(draft));
      } catch (error) { /* The visible form still works without storage. */ }
    }

    function setStatus(message, state) {
      status.textContent = message;
      if (state) status.dataset.state = state;
      else delete status.dataset.state;
    }

    function valueOf(name) {
      return form.elements[name] ? form.elements[name].value.trim() : '';
    }

    function subjectLine() {
      return 'Project enquiry from ' + valueOf('name') + ' — ' + valueOf('projectType');
    }

    function mailtoLink() {
      var body = [
        'Name: ' + valueOf('name'),
        'Email: ' + valueOf('email'),
        'Company: ' + (valueOf('company') || 'Not supplied'),
        'Budget: ' + (valueOf('budget') || 'Not sure yet'),
        'Timing: ' + (valueOf('timing') || 'Not sure yet'),
        'Project type: ' + valueOf('projectType'),
        '',
        'Project brief:',
        valueOf('message')
      ].join('\n');
      return 'mailto:himanshunarwaria@gmail.com?subject=' + encodeURIComponent(subjectLine()) + '&body=' + encodeURIComponent(body);
    }

    function setBusy(label) {
      isPreparing = true;
      submitButton.disabled = true;
      submitButton.setAttribute('aria-busy', 'true');
      submitButton.textContent = label;
    }

    function setIdle(label) {
      isPreparing = false;
      submitButton.disabled = false;
      submitButton.removeAttribute('aria-busy');
      submitButton.textContent = label;
    }

    // Every failure keeps the visitor's text and offers a route that does not depend on the form.
    function showFailure(message) {
      setStatus(message + ' ', 'error');
      var link = document.createElement('a');
      link.href = mailtoLink();
      link.textContent = 'Or send it from your email app.';
      status.appendChild(link);
    }

    function sendBrief() {
      var name = valueOf('name');
      var email = valueOf('email');
      var controller = new AbortController();
      var timer = window.setTimeout(function () { controller.abort(); }, 20000);
      setBusy('Sending…');
      setStatus('Sending your brief…');
      fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: keyField.value,
          subject: subjectLine(),
          from_name: valueOf('from_name'),
          name: name,
          email: email,
          company: valueOf('company') || 'Not supplied',
          budget: valueOf('budget') || 'Not sure yet',
          timing: valueOf('timing') || 'Not sure yet',
          project_type: valueOf('projectType'),
          message: valueOf('message')
        }),
        signal: controller.signal
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (result) {
          if (response.ok && result.success === true) return 'sent';
          return !response.ok || result.success === false ? 'rejected' : 'unconfirmed';
        });
      }).catch(function () {
        return 'unconfirmed';
      }).then(function (outcome) {
        window.clearTimeout(timer);
        setIdle('Send brief');
        if (outcome === 'sent') {
          justSent = true;
          if (window.gtag) window.gtag('event', 'generate_lead', { lead_source: 'project brief' });
          form.reset();
          form.elements.projectType.dispatchEvent(new Event('change', { bubbles: true }));
          try { localStorage.removeItem(storageKey); } catch (error) { /* Nothing was stored. */ }
          setStatus('Thanks, ' + name + '. Your brief has been sent. I’ll reply to ' + email + '.', 'success');
        } else if (outcome === 'rejected') {
          showFailure('Your brief wasn’t sent. Your text is still here, so you can try again later.');
        } else {
          showFailure('I couldn’t confirm that your brief was sent. Your text is still here. Check your connection and try again.');
        }
      });
    }

    function errorMessage(field) {
      if (field.required && !String(field.value).trim()) {
        return field.id === 'projectType' ? 'Choose a project type.' : field.id === 'message' ? 'Add a short project brief.' : 'Enter your ' + field.id + '.';
      }
      if (field.type === 'email' && field.validity.typeMismatch) return 'Enter a valid email address.';
      if (field.id === 'message' && field.value.trim().length < 20) return 'Add at least 20 characters so the project has enough context.';
      return '';
    }

    function updateFieldError(field) {
      var error = document.getElementById(field.id + 'Error');
      if (!error) return true;
      var message = errorMessage(field);
      error.textContent = message;
      error.hidden = !message;
      if (message) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
      return !message;
    }

    function validateForm() {
      var firstInvalid = null;
      fields.forEach(function (field) {
        if (!field.required) return;
        if (!updateFieldError(field) && !firstInvalid) firstInvalid = field;
      });
      if (!firstInvalid) {
        hasValidationError = false;
        return true;
      }
      hasValidationError = true;
      setStatus('Please correct the highlighted fields. Your information is still here.');
      if (firstInvalid.id === 'projectType' && firstInvalid.hidden) form.querySelector('[data-project-type]').focus();
      else firstInvalid.focus();
      return false;
    }

    fields.forEach(function (field) {
      field.addEventListener('input', function () {
        justSent = false;
        saveDraft();
        if (field.getAttribute('aria-invalid') === 'true') updateFieldError(field);
        if (hasValidationError && fields.filter(function (item) { return item.required; }).every(function (item) { return !errorMessage(item); })) {
          hasValidationError = false;
          setStatus(sendsDirectly ? 'Ready to send. Your draft is saved on this device.' : 'Ready to prepare your email. Your draft remains saved on this device.');
        }
      });
      field.addEventListener('blur', function () {
        if (field.required && !justSent) updateFieldError(field);
      });
    });
    readDraft();

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (isPreparing || !validateForm()) return;
      if (form.elements.website.value) {
        showFailure('Your brief wasn’t sent because a hidden spam-check field was filled in.');
        return;
      }

      saveDraft();
      if (sendsDirectly) {
        sendBrief();
        return;
      }

      setBusy('Preparing…');
      setStatus('Email draft prepared. If your email app does not open, use the direct email or WhatsApp link.');
      window.location.href = mailtoLink();
      window.setTimeout(function () { setIdle('Open email draft'); }, 1200);
    });
  }

  function setCurrentYear() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-current-year]'), function (element) {
      element.textContent = new Date().getFullYear();
    });
  }

  function setupSkipNavigation() {
    var skipLink = document.querySelector('.skip-link');
    var main = document.getElementById('main-content');
    if (!skipLink || !main) return;

    function moveToMain() {
      window.location.hash = 'main-content';
      main.focus();
    }

    skipLink.addEventListener('click', function () {
      window.requestAnimationFrame(function () {
        main.focus();
      });
    });

    skipLink.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      moveToMain();
    });
  }

  function settleInitialAnchor() {
    if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
    if (!window.location.hash || /^#(world-|work|selected-)/.test(window.location.hash)) return;
    var target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (!target) return;
    window.requestAnimationFrame(function () {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  settleInitialAnchor();
  setupHeader();
  setupSectionNavigation();
  setupContactForm();
  setupSkipNavigation();
  setCurrentYear();
}());
