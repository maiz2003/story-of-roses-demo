// Pure order logic: no DOM. Shared by the page and tests/check.js.
// Plain script + module.exports (no build step): the page loads it with a <script> tag, the tests with require().
var ORDER = (function () {
  var WA_NUMBER = '966544057756';
  var TZ = 'Asia/Riyadh';
  var LEAD = 45; // first slot at least 45 min ahead
  // [opens, closes] by weekday, 0 = Sunday, in minutes from midnight (Google Maps, 22 Dec 2026). 1440 = midnight.
  var DAY = [540, 1440], FRI = [780, 1440], HOURS = [DAY, DAY, DAY, DAY, DAY, FRI, DAY];
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var CUR = 'ريال';

  // Products with a price on every option are shown; the rest stay hidden.
  function visible(menu) {
    return menu.map(function (c) {
      var items = c.items.filter(function (i) { return i.o.every(function (o) { return o[1] != null; }); });
      return Object.assign({}, c, { items: items });
    }).filter(function (c) { return c.items.length; });
  }

  function index(menu) {
    var m = {};
    menu.forEach(function (c) { c.items.forEach(function (i) { m[i.id] = i; }); });
    return m;
  }

  // The option label only shows when there is a choice to tell apart.
  function lineName(item, oi) {
    return item.o.length > 1 ? item.name + ' (' + item.o[oi][0] + ')' : item.name;
  }

  function price(idx, l) { return idx[l.id].o[l.oi][1]; }
  function count(cart) { return cart.reduce(function (s, l) { return s + l.qty; }, 0); }
  function total(cart, idx) { return cart.reduce(function (s, l) { return s + l.qty * price(idx, l); }, 0); }
  function money(n) { return n + ' ' + CUR; }

  function qty(cart, id) {
    return cart.filter(function (l) { return l.id === id; }).reduce(function (s, l) { return s + l.qty; }, 0);
  }

  function add(cart, id, oi, n) {
    var l = cart.find(function (x) { return x.id === id && x.oi === oi; });
    if (l) l.qty += n; else cart.push({ id: id, oi: oi, qty: n });
    return cart;
  }

  function setQty(cart, id, oi, n) {
    var l = cart.find(function (x) { return x.id === id && x.oi === oi; });
    if (l) l.qty = n;
    return cart.filter(function (x) { return x.qty > 0; });
  }

  // {y, m, d, day, min}: the date, weekday and minutes since midnight in Tabuk (Riyadh time)
  function now(date) {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(date).forEach(function (x) { p[x.type] = +x.value; });
    var day = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
    return { y: p.year, m: p.month, d: p.day, day: day, min: p.hour * 60 + p.minute };
  }

  // {open: true, close} or {open: false, opens}
  function status(day, min) {
    var h = HOURS[day];
    return min >= h[0] && min < h[1] ? { open: true, close: h[1] } : { open: false, opens: h[0] };
  }

  function fmtTime(min) {
    min = ((min % 1440) + 1440) % 1440;
    var h = Math.floor(min / 60), m = min % 60;
    return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h >= 12 ? ' م' : ' ص');
  }

  // How people say it: "9 الصبح", "12 الظهر", "12 بالليل"
  function spoken(min) {
    min = ((min % 1440) + 1440) % 1440;
    var h = Math.floor(min / 60), m = min % 60;
    var part = h < 5 ? 'بالليل' : h < 12 ? 'الصبح' : h < 16 ? 'الظهر' : h < 19 ? 'العصر' : 'بالليل';
    return (h % 12 || 12) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + ' ' + part;
  }

  // The next 7 days that still have slots. Each: {label, full, slots}; slots are half hours inside hours, LEAD min ahead.
  function schedule(n) {
    var out = [];
    for (var off = 0; off < 8 && out.length < 7; off++) {
      var dt = new Date(Date.UTC(n.y, n.m - 1, n.d + off)), h = HOURS[dt.getUTCDay()];
      var from = off ? h[0] : Math.max(h[0], Math.ceil((n.min + LEAD) / 30) * 30);
      var slots = [];
      for (var t = from; t < h[1]; t += 30) slots.push(fmtTime(t));
      if (!slots.length) continue;
      var full = DAYS[dt.getUTCDay()] + ' ' + dt.getUTCDate() + ' ' + MONTHS[dt.getUTCMonth()];
      out.push({ label: off === 0 ? 'اليوم' : off === 1 ? 'بكرة' : full, full: full, slots: slots });
    }
    return out;
  }

  // Saudi mobile, written any way (05.., 9665.., +966 5.., Arabic-Indic digits) -> 05XXXXXXXX, or '' if it isn't one.
  function phone(s) {
    var d = String(s || '').replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/\D/g, '');
    d = d.replace(/^(00966|966)/, '0');
    if (/^5\d{8}$/.test(d)) d = '0' + d;
    return /^05\d{8}$/.test(d) ? d : '';
  }

  function message(cart, idx, f) {
    var del = f.type === 'delivery';
    var lines = ['طلب جديد من صفحة درة حكاية ورد', ''];
    cart.forEach(function (l, n) {
      var p = price(idx, l);
      lines.push('(' + (n + 1) + ') ' + lineName(idx[l.id], l.oi));
      lines.push('     ' + l.qty + ' × ' + p + ' = ' + money(l.qty * p));
    });
    lines.push('', 'مجموع الباقات: ' + money(total(cart, idx)));
    if (del) lines.push('رسوم التوصيل: ممكن ترسلونها لي هنا');
    // the card text sits alone between two lines, so the shop copies it exactly
    if (f.card.trim()) lines.push('', 'نص الكرت كما هو:', '--------', f.card.trim(), '--------', '');
    else lines.push('', 'الكرت: بدون كرت', '');
    lines.push('اسم المرسل (للمحل فقط): ' + f.name.trim());
    if (del) {
      lines.push('المستلم: ' + f.to.trim());
      lines.push('جوال المستلم: ' + phone(f.toPhone));
      lines.push('الحي في تبوك: ' + f.district.trim());
      lines.push('التوصيل: ' + f.day + '، ' + f.time);
    } else {
      lines.push('استلام من المحل: ' + f.day + '، ' + f.time);
    }
    if (f.photo) lines.push('أبي صورة الباقة والكرت قبل ' + (del ? 'التوصيل' : 'الاستلام'));
    if (f.notes && f.notes.trim()) lines.push('ملاحظات: ' + f.notes.trim());
    return lines.join('\n');
  }

  function waLink(text) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text); }

  // Returns {field: 'message'} for anything missing; empty object = valid.
  function validate(f) {
    var e = {};
    if (!f.name || f.name.trim().length < 2) e.name = 'اكتب اسمك عشان نعرف الطلب من مين';
    if (f.type === 'delivery') {
      if (!f.to || f.to.trim().length < 2) e.to = 'اكتب اسم اللي يستلم الباقة';
      if (!phone(f.toPhone)) e.toPhone = 'اكتب جوال المستلم، مثل 0551234567';
      if (!f.district || f.district.trim().length < 2) e.district = 'اكتب الحي عشان نرتب التوصيل';
    }
    if (!f.time) e.time = 'اختر وقت';
    return e;
  }

  return { visible: visible, index: index, lineName: lineName, count: count, total: total, money: money, qty: qty,
    add: add, setQty: setQty, now: now, status: status, fmtTime: fmtTime, spoken: spoken,
    schedule: schedule, phone: phone, message: message, waLink: waLink, validate: validate, WA_NUMBER: WA_NUMBER };
})();
if (typeof module !== 'undefined') module.exports = ORDER;
