// Google Analytics: page visits, plus which contact button was pressed and where.
// Google Ads conversions are counted separately by the Tag Manager snippet in each page.
(function () {
  var ID = 'G-RWSJWZKTHN';
  if (location.hostname !== 'aboelghardental.com') return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });

  var tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(tag);

  function eventName(href) {
    if (href.indexOf('tel:') === 0) return 'call_click';
    if (href.indexOf('https://wa.me/') === 0) return 'whatsapp_click';
    if (href.indexOf(location.origin + '/booking/') === 0) return 'booking_open';
    if (href.indexOf('https://www.google.com/maps/dir/') === 0) return 'directions_click';
  }

  function place(link) {
    if (link.closest('.bar')) return 'bottom_bar';
    if (link.closest('.head')) return 'header';
    if (link.closest('.top, .hero')) return 'top';
    var section = link.closest('[id]');
    return section ? section.id : 'other';
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href]');
    var name = link && eventName(link.href);
    if (name) gtag('event', name, { send_to: ID, button_place: place(link) });
  }, true);
})();
