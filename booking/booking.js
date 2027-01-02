// Booking request: builds a ready WhatsApp message. Nothing is stored or sent from the site itself.
// The send button only gets its wa.me address once day, time and name are filled,
// so unfinished presses are not counted as contacts by the ads tag.
(function () {
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var EARLY = [11, 18], LATE = [14, 21];
  var HOURS = [LATE, EARLY, LATE, EARLY, LATE, null, EARLY]; // by weekday, Sunday first
  var ANY = 'أي وقت في هذا اليوم';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('booking_form'), send = $('send');

  function cairoNow() {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; });
    return p;
  }

  function hoursLeft(day, offset, now) {
    var range = HOURS[day.getUTCDay()], list = [];
    if (range) for (var h = range[0]; h < range[1]; h++) if (offset || h > now.hour) list.push(h);
    return list;
  }

  function hourName(h) { return (h > 12 ? h - 12 : h) + (h < 12 ? ' ص' : h < 15 ? ' ظ' : ' م'); }

  function option(group, value, text, small, wide) {
    var label = document.createElement('label'), input = document.createElement('input'), span = document.createElement('span');
    input.type = 'radio'; input.name = group; input.value = value;
    span.textContent = text;
    if (small) { var s = document.createElement('small'); s.textContent = small; span.appendChild(s); }
    if (wide) label.className = 'wide';
    label.appendChild(input); label.appendChild(span);
    return label;
  }

  function chosen(group) { return form.querySelector('input[name=' + group + ']:checked'); }
  function pick(group, value) {
    var el = value && form.querySelector('input[name=' + group + '][value="' + value + '"]');
    if (el) el.checked = true;
  }

  var open = {};
  function showDays() {
    var now = cairoNow(), old = chosen('day') && chosen('day').value, box = $('days');
    box.textContent = ''; open = {};
    for (var i = 0, n = 0; n < 6; i++) {
      var d = new Date(Date.UTC(now.year, now.month - 1, now.day + i)), hours = hoursLeft(d, i, now);
      if (!hours.length) continue;
      var key = d.toISOString().slice(0, 10), date = d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
      open[key] = { hours: hours, text: DAYS[d.getUTCDay()] + ' ' + date };
      box.appendChild(option('day', key, i === 0 ? 'اليوم' : i === 1 ? 'غداً' : DAYS[d.getUTCDay()], i < 2 ? DAYS[d.getUTCDay()] + ' ' + date : date));
      n++;
    }
    pick('day', old);
    showTimes();
  }

  function showTimes() {
    var day = chosen('day'), old = chosen('time') && chosen('time').value, box = $('times');
    if (!day) {
      box.innerHTML = '<p class="hint wide">اختر اليوم أولاً لتظهر لك ساعات العمل.</p>';
    } else {
      box.textContent = '';
      open[day.value].hours.forEach(function (h) { box.appendChild(option('time', h, hourName(h))); });
      box.appendChild(option('time', 'any', ANY, '', true));
      pick('time', old);
    }
    update();
  }

  function missing() {
    var list = [];
    if (!chosen('day')) list.push('اليوم');
    if (!chosen('time')) list.push('الساعة');
    if (!$('name').value.trim()) list.push('الاسم');
    return list;
  }

  function update() {
    if (missing().length) { send.removeAttribute('href'); return; }
    $('missing').textContent = '';
    var time = chosen('time').value, service = $('service');
    send.href = 'https://wa.me/201070752696?text=' + encodeURIComponent([
      'حجز من الموقع',
      'الاسم: ' + $('name').value.trim(),
      'الخدمة: ' + service.options[service.selectedIndex].text,
      'اليوم: ' + open[chosen('day').value].text,
      'الساعة: ' + (time === 'any' ? ANY : hourName(+time))
    ].join('\n'));
  }

  function explain(e) {
    var list = missing();
    if (!list.length) return;
    e.preventDefault();
    $('missing').textContent = 'من فضلك أكمل: ' + list.join('، ');
    (!chosen('day') ? form.querySelector('input[name=day]') : !chosen('time') ? form.querySelector('input[name=time]') : $('name')).focus();
  }

  form.addEventListener('change', function (e) { if (e.target.name === 'day') showTimes(); else update(); });
  form.addEventListener('input', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); if (missing().length) explain(e); else send.click(); });
  send.addEventListener('click', explain);
  send.addEventListener('keydown', function (e) { if (e.key === 'Enter' && missing().length) explain(e); });
  // A page left open must not keep offering hours that have passed.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) showDays(); });

  var wanted = new URLSearchParams(location.search).get('service');
  if (wanted && $('service').querySelector('option[value="' + wanted.replace(/\W/g, '') + '"]')) $('service').value = wanted;
  showDays();
})();
