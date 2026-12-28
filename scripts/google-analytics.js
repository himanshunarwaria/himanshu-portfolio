/* Google Analytics, on the live site only.
   ID comes from Google Analytics: Admin > Data streams > the website > Measurement ID.
   The Tag Manager container GTM-WXQ35PG5 is the same Google tag; load one of them, never both.
   Without an ID nothing loads and nothing is sent. */
(function () {
  var ID = 'G-39VC1PSZNK';
  if (!/^G-[A-Z0-9]{6,}$/.test(ID) || location.hostname !== 'www.himanshunarwaria.in') return;
  // The visitor's browser asks sites not to share their data.
  if (navigator.globalPrivacyControl) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };

  // European Economic Area, UK and Switzerland: no cookies, because nobody is asked for consent.
  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU',
      'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH']
  });
  // Everywhere else: visit counting only. Advertising storage is off for everyone.
  window.gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
  });
  window.gtag('js', new Date());
  window.gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });

  // Which way people get in touch. The words they write are never sent.
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    var method = /^https:\/\/wa\.me\//.test(link.href) ? 'whatsapp'
      : /^mailto:/.test(link.href) ? 'email'
      : /^tel:/.test(link.href) ? 'phone' : '';
    if (method) window.gtag('event', 'contact_click', { method: method });
  });

  // Google's own file waits until the page has loaded, so it never slows the first screen.
  var started = false;
  function start() {
    if (started) return;
    started = true;
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(script);
  }
  if (document.readyState === 'complete') start();
  else {
    window.addEventListener('load', start);
    setTimeout(start, 4000);
  }
})();
