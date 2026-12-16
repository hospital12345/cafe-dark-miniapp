/* Кофе и десерты — VK Mini App
   Ванильный JS без сборки: hash-роутинг, корзина, заказы, шторки, VK Bridge. */
(function () {
  'use strict';

  var CFG = window.CAFE_CONFIG;
  var CAFE = window.CAFE;

  var view = document.getElementById('view');
  var tabbar = document.getElementById('tabbar');
  var sheetRoot = document.getElementById('sheet-root');
  var toastEl = document.getElementById('toast');

  var LS = {
    cart: 'cafe_dark_cart_v1',
    orders: 'cafe_dark_orders_v1',
    seq: 'cafe_dark_seq_v1',
    prefs: 'cafe_dark_prefs_v1',
    user: 'cafe_dark_user_v1',
    pickup: 'cafe_dark_pickup_v1'
  };

  var moneyFmt = new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 0
  });
  var dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
  var timeFmt = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

  /* ---------- состояние ---------- */
  var state = {
    cart: loadJSON(LS.cart, []),
    orders: loadJSON(LS.orders, []),
    prefs: Object.assign({ promos: true, ordersReady: true }, loadJSON(LS.prefs, {})),
    user: loadJSON(LS.user, null),
    pickup: normalizePickup(loadJSON(LS.pickup, { mode: 'asap', slot: '' })),
    inVK: false,
    route: { name: 'home', params: {} },
    searchOpen: false,
    pdpQty: 1,
    pdpId: null,
    pdpOpts: {},
    lastFocus: null,
    toastTimer: null,
    sheetTimer: null
  };

  if (!Array.isArray(state.cart)) state.cart = [];
  if (!Array.isArray(state.orders)) state.orders = [];
  normalizeStoredCart();
  try { localStorage.removeItem('cafe_dark_fav_v1'); } catch (e) {}

  /* ---------- утилиты ---------- */
  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function money(n) { return moneyFmt.format(n); }
  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }
  function formatOrderDate(ts) {
    var d = new Date(ts);
    return dateFmt.format(d) + ', ' + timeFmt.format(d);
  }
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function restartAnimation(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* ---------- иконки ---------- */
  var ICON_PATHS = {
    home: '<path d="M3.5 10.6 12 3.8l8.5 6.8"/><path d="M5.6 9.4V20h12.8V9.4"/><path d="M9.8 20v-5.2h4.4V20"/>',
    cup: '<path d="M4.5 9.5h11V14a4.5 4.5 0 0 1-4.5 4.5H9A4.5 4.5 0 0 1 4.5 14V9.5Z"/><path d="M15.5 10.6h1.6a2.4 2.4 0 0 1 0 4.8h-1.6"/><path d="M7.8 4.4c0 .9-.9 1.1-.9 2M11.2 4.4c0 .9-.9 1.1-.9 2"/>',
    heart: '<path d="M12 20.2S4 15.3 4 9.5A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.5c0 5.8-8 10.7-8 10.7Z"/>',
    bag: '<path d="M5.5 8.2h13l-1 11.3h-11L5.5 8.2Z"/><path d="M9 8.2V7a3 3 0 0 1 6 0v1.2"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.9-3.5 3.8-5.4 7.2-5.4s6.3 1.9 7.2 5.4"/>',
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    search: '<circle cx="11" cy="11" r="6.3"/><path d="m16 16 4.2 4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4.5 7h15"/><path d="M9.5 7V4.8h5V7"/><path d="M6.8 7l.8 12.2h8.8L17.2 7"/><path d="M10.2 10.5v5.5M13.8 10.5v5.5"/>',
    arrow: '<path d="M4.5 12h14"/><path d="m13 6.5 5.5 5.5L13 17.5"/>',
    pin: '<path d="M12 21s6.5-5.7 6.5-10.6A6.5 6.5 0 0 0 5.5 10.4C5.5 15.3 12 21 12 21Z"/><circle cx="12" cy="10.4" r="2.3"/>',
    clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.5V12l3 2"/>',
    send: '<path d="M20.5 4 3.8 10.4l6 2.5 2.6 6L20.5 4Z"/><path d="m9.8 12.9 4.5-4.5"/>',
    bell: '<path d="M6.2 16.8V11a5.8 5.8 0 0 1 11.6 0v5.8l1.6 1.9H4.6l1.6-1.9Z"/><path d="M10 20.4a2.2 2.2 0 0 0 4 0"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.2"/><circle cx="12" cy="7.7" r="1" fill="currentColor" stroke="none"/>',
    percent: '<path d="M6 18 18 6"/><circle cx="7.6" cy="7.6" r="2.3"/><circle cx="16.4" cy="16.4" r="2.3"/>',
    close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    phone: '<path d="M6.8 4.2h2.9l1.4 3.9-2 1.5a11.5 11.5 0 0 0 5.3 5.3l1.5-2 3.9 1.4v2.9a1.6 1.6 0 0 1-1.8 1.6C10.4 18.1 5.9 13.6 5.2 6a1.6 1.6 0 0 1 1.6-1.8Z"/>'
  };
  function icon(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICON_PATHS[name] || '') + '</svg>';
  }

  /* ---------- опции напитков ---------- */
  function defaultOpts(item) {
    var out = {};
    (item.options || []).forEach(function (grp) {
      var def = grp.choices[0];
      for (var i = 0; i < grp.choices.length; i++) {
        if (grp.choices[i].default) { def = grp.choices[i]; break; }
      }
      out[grp.id] = def.id;
    });
    return out;
  }
  function normalizeOpts(item, opts) {
    var src = opts || {};
    var out = {};
    (item.options || []).forEach(function (grp) {
      var valid = false;
      for (var i = 0; i < grp.choices.length; i++) {
        if (grp.choices[i].id === src[grp.id]) { valid = true; break; }
      }
      if (valid) { out[grp.id] = src[grp.id]; return; }
      var def = grp.choices[0];
      for (var j = 0; j < grp.choices.length; j++) {
        if (grp.choices[j].default) { def = grp.choices[j]; break; }
      }
      out[grp.id] = def.id;
    });
    return out;
  }
  function optsPrice(item, opts) {
    var o = normalizeOpts(item, opts), sum = 0;
    (item.options || []).forEach(function (grp) {
      for (var i = 0; i < grp.choices.length; i++) {
        if (grp.choices[i].id === o[grp.id]) { sum += grp.choices[i].price || 0; break; }
      }
    });
    return sum;
  }
  function unitPrice(item, opts) { return item.price + optsPrice(item, opts); }
  function optsLabel(item, opts) {
    var o = normalizeOpts(item, opts), parts = [];
    (item.options || []).forEach(function (grp) {
      for (var i = 0; i < grp.choices.length; i++) {
        var c = grp.choices[i];
        if (c.id !== o[grp.id]) continue;
        if (c.default) break; // в корзине показываем только то, что отличается от стандарта
        var text = c.label;
        if (grp.id === 'milk' && c.id !== 'none') text += ' молоко';
        parts.push(text);
        break;
      }
    });
    return parts.join(' · ');
  }
  function optsKey(item, opts) {
    var o = normalizeOpts(item, opts);
    return (item.options || []).map(function (g) { return g.id + ':' + o[g.id]; }).join(',');
  }
  function lineKey(id, opts) {
    var item = CAFE.getItem(id);
    return id + '|' + (item ? optsKey(item, opts) : '');
  }
  function normalizeStoredCart() {
    var out = [];
    var raw = Array.isArray(state.cart) ? state.cart : [];
    raw.forEach(function (l) {
      var item = l && CAFE.getItem(l.id);
      if (!item) return;
      var qty = parseInt(l.qty, 10) || 0;
      if (qty <= 0) return;
      var opts = normalizeOpts(item, l.opts);
      var key = lineKey(l.id, opts);
      var found = null;
      for (var i = 0; i < out.length; i++) if (out[i].key === key) found = out[i];
      if (found) found.qty = Math.min(99, found.qty + qty);
      else out.push({ key: key, id: l.id, qty: Math.min(99, qty), opts: opts });
    });
    state.cart = out;
  }

  /* ---------- корзина и скидки ---------- */
  function cartCount() {
    return state.cart.reduce(function (s, l) { return s + l.qty; }, 0);
  }
  function qtyOf(id) {
    var n = 0;
    for (var i = 0; i < state.cart.length; i++) if (state.cart[i].id === id) n += state.cart[i].qty;
    return n;
  }
  function cartLines() {
    var out = [];
    state.cart.forEach(function (l) {
      var item = CAFE.getItem(l.id);
      if (!item || l.qty <= 0) return;
      var opts = normalizeOpts(item, l.opts);
      var price = unitPrice(item, opts);
      out.push({
        key: l.key || lineKey(l.id, opts),
        id: l.id, qty: l.qty, opts: opts, item: item,
        price: price, sum: price * l.qty, label: optsLabel(item, opts)
      });
    });
    return out;
  }
  function totals() {
    var lines = cartLines();
    var subtotal = 0, dessertSubtotal = 0;
    lines.forEach(function (l) {
      subtotal += l.sum;
      if (l.item.cat === 'desserts') dessertSubtotal += l.sum;
    });
    var discount = Math.round(dessertSubtotal * CFG.promo.dessertDiscount);
    var total = subtotal - discount;
    var gift = (subtotal > 0 && subtotal >= CFG.promo.giftFrom) ? CAFE.getItem(CFG.promo.giftItemId) : null;
    return { lines: lines, subtotal: subtotal, discount: discount, total: total, gift: gift };
  }
  function addToCart(id, qty, opts) {
    var item = CAFE.getItem(id);
    if (!item || !qty) return;
    var o = normalizeOpts(item, opts || defaultOpts(item));
    var key = lineKey(id, o);
    var line = null;
    for (var i = 0; i < state.cart.length; i++) if (state.cart[i].key === key) line = state.cart[i];
    if (line) line.qty = Math.min(99, line.qty + qty);
    else state.cart.push({ key: key, id: id, qty: Math.min(99, qty), opts: o });
    saveJSON(LS.cart, state.cart);
  }
  function setQty(key, qty) {
    for (var i = 0; i < state.cart.length; i++) {
      if (state.cart[i].key === key) {
        if (qty <= 0) state.cart.splice(i, 1); else state.cart[i].qty = Math.min(99, qty);
        break;
      }
    }
    saveJSON(LS.cart, state.cart);
  }
  function removeFromCart(key) { setQty(key, 0); }
  function clearCart() { state.cart = []; saveJSON(LS.cart, state.cart); }

  /* ---------- время самовывоза ---------- */
  function normalizePickup(p) {
    if (!p || typeof p !== 'object') return { mode: 'asap', slot: '' };
    if (p.mode === 'slot' && p.slot) return { mode: 'slot', slot: String(p.slot) };
    return { mode: 'asap', slot: '' };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function minsToHHMM(m) { return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60); }
  function buildSlots(now) {
    now = now || new Date();
    var step = 15, lead = 30;
    var openM = CFG.workHours.from * 60;
    var closeM = CFG.workHours.to * 60;
    var cur = now.getHours() * 60 + now.getMinutes();
    var start = Math.ceil((cur + lead) / step) * step;
    var slots = [];
    if (start <= closeM - step) {
      for (var m = Math.max(start, openM); m <= closeM - step; m += step) {
        slots.push({ value: minsToHHMM(m), label: minsToHHMM(m), day: 'today' });
      }
    } else {
      for (var m2 = openM; m2 <= closeM - step; m2 += step) {
        slots.push({ value: minsToHHMM(m2), label: minsToHHMM(m2), day: 'tomorrow' });
      }
    }
    return slots;
  }
  function pickupInfo() {
    var slots = buildSlots();
    var p = normalizePickup(state.pickup);
    if (p.mode === 'slot') {
      for (var i = 0; i < slots.length; i++) {
        if (slots[i].value === p.slot) {
          var dayWord = slots[i].day === 'tomorrow' ? 'завтра' : 'сегодня';
          return {
            mode: 'slot', slot: slots[i].value, day: slots[i].day, slots: slots,
            time: slots[i].value,
            label: dayWord + ', ' + slots[i].value
          };
        }
      }
    }
    return { mode: 'asap', slot: '', day: 'today', slots: slots, time: '', label: 'примерно через 15 минут' };
  }
  function pickupOrderInfo() {
    var info = pickupInfo();
    var isSlot = info.mode === 'slot';
    var dayCap = info.day === 'tomorrow' ? 'Завтра' : 'Сегодня';
    return {
      mode: info.mode,
      slot: info.slot,
      label: isSlot ? info.label : 'примерно через 15 минут',
      title: isSlot ? dayCap + ', ' + info.slot : 'Самовывоз сейчас, примерно через 15 минут',
      sheet: isSlot ? info.label : 'сегодня, примерно через 15 минут'
    };
  }

  /* ---------- рекомендации «добавить к заказу» ---------- */
  var POPULAR_IDS = ['latte', 'cheesecake', 'cappuccino', 'tiramisu', 'donut', 'americano', 'medovik', 'flatwhite', 'muffin', 'iced-latte', 'hotchoco', 'bubble'];
  function getSuggestions(anchorItem, limit) {
    limit = limit || 4;
    var inCart = {};
    var hasCoffee = false, hasDessert = false;
    state.cart.forEach(function (l) {
      inCart[l.id] = true;
      var it = CAFE.getItem(l.id);
      if (!it) return;
      if (it.cat === 'desserts') hasDessert = true; else hasCoffee = true;
    });
    var catOrder;
    if (anchorItem) {
      catOrder = anchorItem.cat === 'desserts' ? ['coffee', 'drinks', 'desserts'] : ['desserts', 'coffee', 'drinks'];
    } else if (hasCoffee && !hasDessert) {
      catOrder = ['desserts', 'drinks', 'coffee'];
    } else if (hasDessert && !hasCoffee) {
      catOrder = ['coffee', 'drinks', 'desserts'];
    } else if (hasCoffee && hasDessert) {
      catOrder = ['drinks', 'desserts', 'coffee'];
    } else {
      catOrder = ['coffee', 'desserts', 'drinks'];
    }
    function rank(it) {
      var idx = POPULAR_IDS.indexOf(it.id);
      return idx < 0 ? 99 : idx;
    }
    var out = [];
    catOrder.forEach(function (cat) {
      if (out.length >= limit) return;
      var pool = CAFE.itemsByCategory(cat).slice().sort(function (a, b) { return rank(a) - rank(b); });
      pool.forEach(function (it) {
        if (out.length >= limit) return;
        if (inCart[it.id]) return;
        if (anchorItem && it.id === anchorItem.id) return;
        out.push(it);
      });
    });
    return out;
  }
  function upsellCardHTML(item) {
    return '' +
      '<article class="upsell-card">' +
        '<a class="upsell-link" href="#/item/' + encodeURIComponent(item.id) + '" aria-label="' + esc(item.name) + ', ' + esc(money(item.price)) + ' — подробнее">' +
          '<img class="upsell-img" src="assets/img/' + esc(item.thumb || item.img) + '.jpg" width="132" height="96" alt="" loading="lazy">' +
          '<span class="upsell-name">' + esc(item.name) + '</span>' +
          '<span class="upsell-price">' + (item.options && item.options.length ? 'от ' : '') + esc(money(item.price)) + '</span>' +
        '</a>' +
        '<button type="button" class="upsell-add" data-action="upsell-add" data-id="' + esc(item.id) + '" aria-label="Добавить ' + esc(item.name) + ' в корзину">' + icon('plus') + '</button>' +
      '</article>';
  }
  function upsellHTML(title, subtitle, items) {
    if (!items || !items.length) return '';
    return '' +
      '<section class="upsell" aria-label="' + esc(title) + '">' +
        '<div class="upsell-head">' +
          '<h2 class="upsell-title">' + esc(title) + '</h2>' +
          (subtitle ? '<span class="upsell-sub">' + esc(subtitle) + '</span>' : '') +
        '</div>' +
        '<div class="upsell-row">' + items.map(upsellCardHTML).join('') + '</div>' +
      '</section>';
  }
  function pickupHTML() {
    var info = pickupInfo();
    var slots = info.slots;
    var allTomorrow = slots.length > 0 && slots[0].day === 'tomorrow';
    var chips = slots.map(function (s) {
      var sel = info.mode === 'slot' && info.slot === s.value;
      return '<button type="button" class="slot-chip" data-action="pickup-slot" data-slot="' + esc(s.value) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' + esc(s.label) + '</button>';
    }).join('');
    var laterMain = info.mode === 'slot'
      ? (info.day === 'tomorrow' ? 'Заберу завтра в ' : 'Заберу в ') + esc(info.time)
      : 'Заберу ко времени';
    var laterSub = info.mode === 'slot' ? (info.day === 'tomorrow' ? 'завтра' : 'сегодня') : 'выбрать время';
    return '' +
      '<section class="pickup" aria-label="Когда забрать заказ">' +
        '<h2 class="pickup-title">Когда забрать</h2>' +
        '<div class="pickup-modes">' +
          '<button type="button" class="pickup-mode" data-action="pickup-asap" aria-pressed="' + (info.mode === 'asap' ? 'true' : 'false') + '">' +
            '<span class="pickup-mode-main">Заберу сразу</span>' +
            '<span class="pickup-mode-sub">примерно 15 минут</span>' +
          '</button>' +
          '<button type="button" class="pickup-mode" data-action="pickup-later" aria-pressed="' + (info.mode === 'slot' ? 'true' : 'false') + '">' +
            '<span class="pickup-mode-main">' + laterMain + '</span>' +
            '<span class="pickup-mode-sub">' + laterSub + '</span>' +
          '</button>' +
        '</div>' +
        (info.mode === 'slot'
          ? '<div class="slots-wrap">' +
              '<p class="slots-note">' + (allTomorrow ? 'Сегодня уже не успеем — ближайшее время завтра:' : 'Выберите удобное время:') + '</p>' +
              '<div class="slots" role="group" aria-label="Время самовывоза">' + chips + '</div>' +
            '</div>'
          : '') +
      '</section>';
  }

  /* ---------- VK Bridge ---------- */
  async function initVK() {
    if (!window.vkBridge) return;
    try {
      await window.vkBridge.send('VKWebAppInit');
      state.inVK = true;
    } catch (e) {
      state.inVK = false;
      return;
    }
    if (!state.user) {
      try {
        var info = await window.vkBridge.send('VKWebAppGetUserInfo');
        if (info && info.first_name) {
          state.user = {
            first_name: String(info.first_name),
            last_name: String(info.last_name || ''),
            photo: info.photo_100 ? String(info.photo_100) : ''
          };
          saveJSON(LS.user, state.user);
          if (state.route.name === 'profile') render();
        }
      } catch (e) { /* профиль недоступен — не страшно */ }
    }
  }
  function haptic(style) {
    if (!state.inVK || !window.vkBridge) return;
    try {
      var p = window.vkBridge.send('VKWebAppTapticImpactOccurred', { style: style || 'light' });
      if (p && p.catch) p.catch(function () {});
    } catch (e) { /* без вибро — ок */ }
  }

  /* ---------- тост ---------- */
  function toast(text) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    toastEl.textContent = text;
    toastEl.classList.add('is-visible');
    state.toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
      state.toastTimer = null;
    }, 2200);
  }

  /* ---------- роутинг ---------- */
  var KNOWN = ['home', 'menu', 'item', 'cart', 'about', 'promos', 'contacts', 'profile', 'orders'];
  function parseRoute() {
    var raw = location.hash.replace(/^#\/?/, '');
    var qi = raw.indexOf('?');
    var pathPart = qi >= 0 ? raw.slice(0, qi) : raw;
    var queryPart = qi >= 0 ? raw.slice(qi + 1) : '';
    var params = {};
    new URLSearchParams(queryPart).forEach(function (v, k) { params[k] = v; });
    var seg = pathPart.split('/').filter(Boolean);
    var name = seg[0] || 'home';
    if (KNOWN.indexOf(name) < 0) name = 'home';
    if (name === 'item') params.id = seg[1] || '';
    return { name: name, params: params };
  }
  function navigate(hash) {
    if (location.hash === hash) return;
    location.hash = hash;
  }
  function goBack(fallback) {
    if (history.length > 1) history.back();
    else navigate(fallback || '#/home');
  }

  /* ---------- экраны ---------- */
  function topbar(opts) {
    var left = opts.back === false
      ? '<span></span>'
      : '<button type="button" class="icon-btn" data-back data-fallback="' + esc(opts.fallback || '#/home') + '" aria-label="Назад">' + icon('back') + '</button>';
    var right = opts.right || '<span></span>';
    return '<header class="topbar' + (opts.left ? ' topbar--left' : '') + '">' + left +
      '<h1 class="topbar-title">' + esc(opts.title) + '</h1>' + right + '</header>';
  }

  function homeHTML() {
    return '' +
      '<div class="screen screen--home">' +
        '<div class="home-bg" aria-hidden="true"></div>' +
        '<div class="home-steam" aria-hidden="true"></div>' +
        '<div class="home-top">' +
          '<button type="button" class="glass-btn" data-nav="#/promos" aria-label="Акции кофейни">' + icon('percent') + '</button>' +
          '<button type="button" class="glass-btn" data-nav="#/profile" aria-label="Профиль">' + icon('user') + '</button>' +
        '</div>' +
        '<div class="home-brand">' +
          '<img class="home-logo" src="assets/img/logo.png" width="136" height="136" alt="Логотип кофейни «Кофе и десерты»" fetchpriority="high">' +
          '<h1 class="home-title">Кофе<br>и Десерты</h1>' +
          '<p class="home-sub">Уютная кофейня рядом с вами ' + icon('heart') + '</p>' +
        '</div>' +
        '<a class="btn btn-cream btn-arrow home-cta" href="#/menu">Перейти в меню ' + icon('arrow') + '</a>' +
      '</div>';
  }

  function dishCardHTML(item, index) {
    var inCart = qtyOf(item.id) > 0;
    return '' +
      '<article class="dish" style="--i:' + (index || 0) + '">' +
        '<a class="dish-link" href="#/item/' + encodeURIComponent(item.id) + '" aria-label="' + esc(item.name) + ', ' + esc(money(item.price)) + ' — подробнее">' +
          '<img class="dish-img" src="assets/img/' + esc(item.thumb || item.img) + '.jpg" width="80" height="80" alt="" loading="lazy">' +
          '<span class="dish-text">' +
            '<span class="dish-name">' + esc(item.name) + '</span>' +
            '<span class="dish-price">' + esc(money(item.price)) + '</span>' +
          '</span>' +
        '</a>' +
        '<button type="button" class="dish-add' + (inCart ? ' has-items' : '') + '" data-add="' + esc(item.id) + '" aria-label="Добавить ' + esc(item.name) + ' в корзину, ' + esc(money(item.price)) + '">' + icon('plus') + '</button>' +
      '</article>';
  }

  function dishListHTML(cat, q) {
    var query = (q || '').trim().toLowerCase().replace(/ё/g, 'е');
    var items;
    if (query) {
      items = CAFE.data.items.filter(function (it) {
        return (it.name + ' ' + it.desc).toLowerCase().replace(/ё/g, 'е').indexOf(query) >= 0;
      });
    } else {
      items = CAFE.itemsByCategory(cat);
    }
    if (!items.length) {
      return '' +
        '<div class="empty">' +
          '<div class="empty-icon">' + icon('search') + '</div>' +
          '<h2 class="empty-title">Ничего не нашлось</h2>' +
          '<p class="empty-text">По запросу «' + esc(q.trim()) + '» в меню пока ничего нет. Попробуйте «латте» или «чизкейк».</p>' +
          '<button type="button" class="btn btn-cream" data-action="clear-search">Сбросить поиск</button>' +
        '</div>';
    }
    return items.map(function (it, i) { return dishCardHTML(it, i); }).join('');
  }

  function menuHTML(params) {
    var catId = CAFE.getCategory(params.cat) ? params.cat : 'coffee';
    var q = params.q || '';
    var searching = !!(q.trim() || state.searchOpen);
    var chips = CAFE.data.categories.map(function (c) {
      var active = !q.trim() && c.id === catId;
      return '<a class="chip" href="#/menu?cat=' + encodeURIComponent(c.id) + '"' + (active ? ' aria-current="true"' : '') + '>' + esc(c.title) + '</a>';
    }).join('');

    var searchBtn = '<button type="button" class="icon-btn" data-action="toggle-search" aria-label="' + (searching ? 'Скрыть поиск' : 'Поиск по меню') + '" aria-expanded="' + (searching ? 'true' : 'false') + '" aria-controls="menu-search">' + icon(searching ? 'close' : 'search') + '</button>';

    var searchBar = searching
      ? '<div class="searchbar" role="search">' + icon('search') +
          '<input id="menu-search" type="search" name="q" value="' + esc(q) + '" placeholder="Например, латте…" aria-label="Поиск по меню" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
          '<button type="button" class="search-clear" data-action="clear-search" aria-label="Очистить поиск"' + (q ? '' : ' hidden') + '>' + icon('close') + '</button>' +
        '</div>'
      : '';

    return '' +
      '<div class="screen screen--menu decor">' +
        topbar({ title: 'Меню', fallback: '#/home', right: searchBtn }) +
        '<nav class="chips" aria-label="Категории меню">' + chips + '</nav>' +
        searchBar +
        '<div class="dish-list" id="dish-list">' + dishListHTML(catId, q) + '</div>' +
      '</div>';
  }

  function optGroupHTML(item, grp, opts) {
    var name = 'opt-' + grp.id;
    var chips = grp.choices.map(function (c) {
      var inputId = 'opt-' + item.id + '-' + grp.id + '-' + c.id;
      var checked = opts[grp.id] === c.id;
      return '<input class="opt-input sr-only" type="radio" name="' + esc(name) + '" id="' + esc(inputId) + '" value="' + esc(c.id) + '"' + (checked ? ' checked' : '') + '>' +
        '<label class="opt-chip" for="' + esc(inputId) + '">' + esc(c.label) +
          (c.price ? '<span class="opt-plus">+' + c.price + ' ₽</span>' : '') +
        '</label>';
    }).join('');
    return '<fieldset class="opt-group">' +
      '<legend class="opt-title">' + esc(grp.title) + '</legend>' +
      '<div class="opt-chips">' + chips + '</div>' +
    '</fieldset>';
  }

  function pdpHTML(id) {
    var item = CAFE.getItem(id);
    if (!item) {
      return '' +
        '<div class="screen screen--pdp">' +
          topbar({ title: 'Меню', fallback: '#/menu', right: '<span></span>' }) +
          '<div class="empty">' +
            '<div class="empty-icon">' + icon('bag') + '</div>' +
            '<h2 class="empty-title">Такой позиции нет</h2>' +
            '<p class="empty-text">Возможно, она закончилась или ссылка устарела.</p>' +
            '<a class="btn btn-cream" href="#/menu">Открыть меню</a>' +
          '</div>' +
        '</div>';
    }
    var qty = state.pdpQty;
    var opts = normalizeOpts(item, state.pdpOpts);
    state.pdpOpts = opts;
    var price = unitPrice(item, opts);
    var groups = item.options || [];
    var optsHTML = groups.length
      ? '<div class="pdp-opts" aria-label="Параметры напитка">' + groups.map(function (grp) { return optGroupHTML(item, grp, opts); }).join('') + '</div>'
      : '';
    var suggestions = getSuggestions(item, 4);
    var upsell = suggestions.length
      ? '<div class="pdp-upsell">' + upsellHTML(item.cat === 'desserts' ? 'К десерту' : 'Часто берут вместе', '', suggestions) + '</div>'
      : '';
    return '' +
      '<div class="screen screen--pdp decor">' +
        '<div class="pdp-top">' +
          '<button type="button" class="glass-btn" data-back data-fallback="#/menu" aria-label="Назад">' + icon('back') + '</button>' +
        '</div>' +
        '<div class="pdp-photo">' +
          '<img src="assets/img/' + esc(item.img) + '.jpg" width="820" height="820" alt="' + esc(item.name) + '" fetchpriority="high">' +
        '</div>' +
        '<div class="pdp-body">' +
          '<h1 class="pdp-title">' + esc(item.name) + '</h1>' +
          '<p class="pdp-desc">' + esc(item.desc) + '</p>' +
          '<div class="pdp-price" id="pdp-price" aria-live="polite">' + esc(money(price)) + '</div>' +
          optsHTML +
          '<div class="stepper" role="group" aria-label="Количество">' +
            '<button type="button" data-pdp="minus" aria-label="Уменьшить количество"' + (qty <= 1 ? ' disabled' : '') + '>' + icon('minus') + '</button>' +
            '<span class="stepper-count" id="pdp-qty" aria-live="polite">' + qty + '</span>' +
            '<button type="button" data-pdp="plus" aria-label="Увеличить количество">' + icon('plus') + '</button>' +
          '</div>' +
          '<button type="button" class="btn btn-cream btn-block" data-action="add-to-cart" data-id="' + esc(item.id) + '">Добавить в корзину</button>' +
        '</div>' +
        upsell +
      '</div>';
  }

  function cartItemHTML(line, index) {
    var it = line.item;
    var keyAttr = esc(line.key);
    return '' +
      '<article class="cart-item" style="--i:' + (index || 0) + '">' +
        '<img class="cart-img" src="assets/img/' + esc(it.img) + '.jpg" width="80" height="80" alt="" loading="lazy">' +
        '<div class="cart-info">' +
          '<a class="cart-name" href="#/item/' + encodeURIComponent(it.id) + '">' + esc(it.name) + '</a>' +
          (line.label ? '<div class="cart-opts">' + esc(line.label) + '</div>' : '') +
          '<div class="cart-price">' + esc(money(line.price)) + '</div>' +
          '<div class="cart-row">' +
            '<div class="stepper stepper--sm" role="group" aria-label="Количество: ' + esc(it.name) + '">' +
              '<button type="button" data-action="cart-minus" data-id="' + esc(it.id) + '" data-key="' + keyAttr + '" aria-label="Уменьшить количество: ' + esc(it.name) + '"' + (line.qty <= 1 ? ' disabled' : '') + '>' + icon('minus') + '</button>' +
              '<span class="stepper-count" data-count-for="' + keyAttr + '" aria-live="polite">' + line.qty + '</span>' +
              '<button type="button" data-action="cart-plus" data-id="' + esc(it.id) + '" data-key="' + keyAttr + '" aria-label="Увеличить количество: ' + esc(it.name) + '">' + icon('plus') + '</button>' +
            '</div>' +
            '<button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-action="remove-item" data-id="' + esc(it.id) + '" data-key="' + keyAttr + '" aria-label="Удалить ' + esc(it.name) + ' из корзины">' + icon('trash') + '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function discountRowsHTML(t, cls) {
    var out = '';
    if (t.discount > 0) {
      out += '<div class="' + cls + ' cart-discount"><span>Скидка на десерты −' + Math.round(CFG.promo.dessertDiscount * 100) + '%</span><span>−' + esc(money(t.discount)) + '</span></div>';
    }
    if (t.gift) {
      out += '<div class="' + cls + ' cart-discount cart-discount--gift"><span>' + esc(t.gift.name) + ' в подарок</span><span>0 ₽</span></div>';
    }
    return out;
  }

  function cartHTML() {
    var t = totals();
    var hasItems = t.lines.length > 0;
    var right = '<button type="button" class="icon-btn icon-btn--danger" data-action="clear-cart" aria-label="Очистить корзину"' + (hasItems ? '' : ' disabled') + '>' + icon('trash') + '</button>';
    var suggestions = hasItems ? getSuggestions(null, 4) : [];

    if (!hasItems) {
      return '' +
        '<div class="screen screen--cart decor">' +
          topbar({ title: 'Корзина', left: true, back: false, right: right }) +
          '<div class="empty">' +
            '<div class="empty-icon">' + icon('bag') + '</div>' +
            '<h2 class="empty-title">Корзина пуста</h2>' +
            '<p class="empty-text">Загляните в меню — там уже пахнет кофе и десертами.</p>' +
            '<a class="btn btn-cream" href="#/menu">Перейти в меню</a>' +
          '</div>' +
        '</div>';
    }

    return '' +
      '<div class="screen screen--cart decor">' +
        topbar({ title: 'Корзина', left: true, back: false, right: right }) +
        '<div class="cart-body">' +
          '<div class="cart-list">' + t.lines.map(function (l, i) { return cartItemHTML(l, i); }).join('') + '</div>' +
          (suggestions.length ? '<div class="cart-upsell">' + upsellHTML('Добавить к заказу', 'популярное дополнение', suggestions) + '</div>' : '') +
          '<div class="cart-foot">' +
            pickupHTML() +
            (t.discount > 0 || t.gift ? '<div class="cart-discounts">' + discountRowsHTML(t, '') + '</div>' : '') +
            '<div class="cart-total">' +
              '<span class="cart-total-label">Итого</span>' +
              '<span class="cart-total-sum">' + esc(money(t.total)) + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-cream btn-block" data-action="checkout">Оформить заказ</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function aboutHTML() {
    var right = '<button type="button" class="icon-btn" data-nav="#/profile" aria-label="Профиль">' + icon('user') + '</button>';
    return '' +
      '<div class="screen screen--about decor">' +
        topbar({ title: 'О нас', left: true, fallback: '#/home', right: right }) +
        '<div class="about-body">' +
          '<figure class="about-photo">' +
            '<img src="assets/img/interior.jpg" width="1000" height="818" alt="Интерьер кофейни «Кофе и десерты»: деревянные столики, тёплые лампы и живые растения" loading="lazy">' +
          '</figure>' +
          '<p class="about-lead">Небольшая кофейня с большой любовью к кофе, десертам и уюту.</p>' +
          '<p class="about-thanks">Спасибо, что вы с нами ' + icon('heart') + '</p>' +
          '<div class="about-links">' +
            '<a class="pill-link" href="#/promos">' + icon('percent') + 'Акции</a>' +
            '<a class="pill-link" href="#/contacts">' + icon('pin') + 'Контакты</a>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function promosHTML() {
    var d = Math.round(CFG.promo.dessertDiscount * 100);
    return '' +
      '<div class="screen screen--promos decor">' +
        topbar({ title: 'Акции', left: true, fallback: '#/home' }) +
        '<div class="promo-list">' +
          '<a class="promo-card promo-card--cake" style="--i:0" href="#/menu?cat=desserts" aria-label="Скидка ' + d + '% на десерты до конца недели — открыть десерты">' +
            '<img class="promo-img" src="assets/img/promo-cake.jpg" width="640" height="722" alt="" loading="lazy">' +
            '<span class="promo-shade"></span>' +
            '<span class="promo-text">' +
              '<span class="promo-big">−' + d + '%</span>' +
              '<span class="promo-note">на десерты<br>до конца недели</span>' +
            '</span>' +
          '</a>' +
          '<a class="promo-card promo-card--cup" style="--i:1" href="#/menu?cat=coffee" aria-label="Кофе в подарок при заказе от ' + CFG.promo.giftFrom + ' рублей — открыть кофе">' +
            '<img class="promo-img" src="assets/img/promo-cup.jpg" width="620" height="738" alt="" loading="lazy">' +
            '<span class="promo-shade"></span>' +
            '<span class="promo-text">' +
              '<span class="promo-title">Кофе<br>в подарок</span>' +
              '<span class="promo-note">при заказе<br>от ' + CFG.promo.giftFrom + ' ₽</span>' +
            '</span>' +
          '</a>' +
        '</div>' +
      '</div>';
  }

  function contactsHTML() {
    var hoursLine = (CFG.workHours && CFG.workHours.from === 0 && CFG.workHours.to === 24)
      ? 'Круглосуточно'
      : esc(CFG.workHoursLabel || '');
    return '' +
      '<div class="screen screen--contacts decor">' +
        topbar({ title: 'Контакты', left: true, fallback: '#/home' }) +
        '<div class="contacts-body">' +
          '<div class="contact-list">' +
            '<div class="contact-row" style="--i:0">' +
              '<span class="contact-ico">' + icon('pin') + '</span>' +
              '<p class="contact-main">' + esc(CFG.address) +
                (CFG.addressNote ? '<span class="contact-sub">' + esc(CFG.addressNote) + '</span>' : '') +
              '</p>' +
            '</div>' +
            '<div class="contact-row" style="--i:1">' +
              '<span class="contact-ico">' + icon('clock') + '</span>' +
              '<p class="contact-main">Ежедневно<span class="contact-sub num">' + hoursLine + '</span></p>' +
            '</div>' +
            '<div class="contact-row" style="--i:2">' +
              '<span class="contact-ico">' + icon('phone') + '</span>' +
              '<p class="contact-main"><a href="tel:' + esc(CFG.phoneRaw) + '">' + esc(CFG.phone) + '</a>' +
                '<span class="contact-sub">Звонки и заказы</span>' +
              '</p>' +
            '</div>' +
          '</div>' +
          '<div class="contacts-cta">' +
            '<a class="btn btn-cream" href="' + esc(CFG.vk) + '" target="_blank" rel="noopener noreferrer">' + icon('send') + 'Написать нам</a>' +
          '</div>' +
          '<div class="map-wrap">' +
            '<iframe class="map-frame" src="' + esc(CFG.mapEmbedUrl || '') + '" title="Кофейня «Кофе и десерты» на карте: ' + esc(CFG.city + ', ' + CFG.address) + '" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>' +
          '</div>' +
          '<a class="pill-link map-open" href="' + esc(CFG.mapUrl) + '" target="_blank" rel="noopener noreferrer">' + icon('pin') + 'Открыть в Яндекс Картах</a>' +
        '</div>' +
      '</div>';
  }

  function profileHTML() {
    var name = state.user ? state.user.first_name : '';
    return '' +
      '<div class="screen screen--profile decor">' +
        '<button type="button" class="icon-btn glass-btn back-float" data-back data-fallback="#/home" aria-label="Назад">' + icon('back') + '</button>' +
        '<div class="profile-head">' +
          '<img class="profile-logo" src="assets/img/logo.png" width="144" height="144" alt="Логотип кофейни «Кофе и десерты»">' +
          (name ? '<h1 class="profile-name">' + esc(name) + '</h1>' : '<h1 class="sr-only">Профиль</h1>') +
        '</div>' +
        '<div class="profile-menu" role="group" aria-label="Разделы профиля">' +
          '<button type="button" class="profile-item" style="--i:0" data-action="sheet-profile">' + icon('user') + 'Мой профиль</button>' +
          '<a class="profile-item" style="--i:1" href="#/orders">' + icon('bag') + 'Мои заказы</a>' +
          '<button type="button" class="profile-item" style="--i:2" data-action="sheet-notify">' + icon('bell') + 'Уведомления</button>' +
          '<button type="button" class="profile-item" style="--i:3" data-action="sheet-about">' + icon('info') + 'О приложении</button>' +
        '</div>' +
        '<div class="profile-foot">' +
          '<button type="button" class="btn btn-cream btn-block" data-action="sheet-logout">Выйти</button>' +
        '</div>' +
      '</div>';
  }

  function ordersHTML() {
    var list = state.orders.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var body;
    if (!list.length) {
      body = '' +
        '<div class="empty">' +
          '<div class="empty-icon">' + icon('bag') + '</div>' +
          '<h2 class="empty-title">Заказов пока нет</h2>' +
          '<p class="empty-text">Оформите первый заказ — он появится здесь.</p>' +
          '<a class="btn btn-cream" href="#/menu">В меню</a>' +
        '</div>';
    } else {
      body = '<div class="orders-body">' + list.map(function (o) {
        var lines = (o.items || []).map(function (it) {
          return '<div class="order-line"><span>' + esc(it.name) + ' × ' + it.qty +
            (it.opts ? '<small class="line-opts">' + esc(it.opts) + '</small>' : '') +
            '</span><span>' + esc(money(it.sum)) + '</span></div>';
        }).join('');
        if (o.giftName) lines += '<div class="order-line"><span>' + esc(o.giftName) + ' в подарок</span><span>0 ₽</span></div>';
        if (o.discount > 0) lines += '<div class="order-line"><span>Скидка на десерты</span><span>−' + esc(money(o.discount)) + '</span></div>';
        return '' +
          '<article class="order-card">' +
            '<div class="order-head">' +
              '<span class="order-num">Заказ №' + esc(o.num) + '</span>' +
              '<span class="order-status">Оформлен</span>' +
            '</div>' +
            '<div class="order-date">' + esc(formatOrderDate(o.createdAt)) + '</div>' +
            (o.pickup && o.pickup.label ? '<div class="order-pickup">Самовывоз · ' + esc(o.pickup.label) + '</div>' : '') +
            '<div class="order-lines">' + lines + '</div>' +
            '<div class="order-total"><span>Итого</span><span>' + esc(money(o.total)) + '</span></div>' +
          '</article>';
      }).join('') + '</div>';
    }
    return '' +
      '<div class="screen screen--orders">' +
        topbar({ title: 'Мои заказы', left: true, fallback: '#/profile' }) +
        body +
      '</div>';
  }

  function tabbarHTML(active) {
    var count = cartCount();
    var items = [
      { id: 'menu', href: '#/menu', label: 'Меню', ico: 'cup' },
      { id: 'cart', href: '#/cart', label: 'Корзина', ico: 'bag', badge: count },
      { id: 'about', href: '#/about', label: 'О нас', ico: 'user' }
    ];
    return items.map(function (it) {
      var badge = it.badge ? '<span class="tab-badge" aria-label="Товаров в корзине: ' + it.badge + '">' + it.badge + '</span>' : '';
      return '<a class="tab" href="' + it.href + '"' + (it.id === active ? ' aria-current="page"' : '') + '>' +
        '<span class="tab-ico">' + icon(it.ico) + badge + '</span>' +
        '<span>' + it.label + '</span></a>';
    }).join('');
  }

  function tabForRoute(name) {
    if (name === 'menu' || name === 'item') return 'menu';
    if (name === 'cart') return 'cart';
    if (name === 'about') return 'about';
    return '';
  }

  function render(opts) {
    opts = opts || {};
    var r = state.route;
    var html = '', title = CFG.name, showTabs = false, activeTab = '';

    switch (r.name) {
      case 'menu':
        html = menuHTML(r.params); title = 'Меню — ' + CFG.name; showTabs = true; activeTab = 'menu';
        break;
      case 'item': {
        var it = CAFE.getItem(r.params.id);
        if (state.pdpId !== r.params.id) {
          state.pdpId = r.params.id;
          state.pdpQty = 1;
          state.pdpOpts = it ? defaultOpts(it) : {};
        }
        html = pdpHTML(r.params.id);
        title = (it ? it.name + ' — ' : '') + CFG.name;
        activeTab = tabForRoute(r.name);
        break;
      }
      case 'cart':
        html = cartHTML(); title = 'Корзина — ' + CFG.name; showTabs = true; activeTab = 'cart';
        break;
      case 'about':
        html = aboutHTML(); title = 'О нас — ' + CFG.name; showTabs = true; activeTab = 'about';
        break;
      case 'promos':
        html = promosHTML(); title = 'Акции — ' + CFG.name;
        break;
      case 'contacts':
        html = contactsHTML(); title = 'Контакты — ' + CFG.name;
        break;
      case 'profile':
        html = profileHTML(); title = 'Профиль — ' + CFG.name;
        break;
      case 'orders':
        html = ordersHTML(); title = 'Мои заказы — ' + CFG.name;
        break;
      default:
        html = homeHTML(); title = CFG.name + ' — уютная кофейня';
        activeTab = '';
    }

    view.innerHTML = html;
    tabbar.hidden = !showTabs;
    tabbar.innerHTML = showTabs ? tabbarHTML(activeTab) : '';
    document.title = title;

    var screenEl = view.querySelector('.screen');
    if (screenEl && opts.animate) {
      screenEl.classList.add('is-entering');
      if (r.name !== 'home') {
        setTimeout(function () {
          if (screenEl.isConnected) screenEl.classList.remove('is-entering');
        }, 1000);
      }
    }

    if (opts.focusSearch) {
      var input = document.getElementById('menu-search');
      if (input) input.focus();
    }
  }

  function renderTabbar() {
    if (!tabbar.hidden) tabbar.innerHTML = tabbarHTML(tabForRoute(state.route.name));
  }

  function refreshDishList() {
    var box = document.getElementById('dish-list');
    if (!box) return;
    var catId = CAFE.getCategory(state.route.params.cat) ? state.route.params.cat : 'coffee';
    box.innerHTML = dishListHTML(catId, state.route.params.q || '');
    syncChips(state.route.params.q || '', catId);
  }

  function syncChips(q, catId) {
    var chips = view.querySelectorAll('.chip');
    var searching = !!String(q).trim();
    for (var i = 0; i < chips.length; i++) {
      var href = chips[i].getAttribute('href') || '';
      var active = !searching && href === '#/menu?cat=' + encodeURIComponent(catId);
      if (active) chips[i].setAttribute('aria-current', 'true');
      else chips[i].removeAttribute('aria-current');
    }
  }

  /* ---------- шторки ---------- */
  function sheetOpen() { return sheetRoot.classList.contains('is-open'); }

  function openSheet(innerHTML) {
    if (state.sheetTimer) { clearTimeout(state.sheetTimer); state.sheetTimer = null; }
    sheetRoot.classList.remove('is-closing');
    state.lastFocus = document.activeElement;
    sheetRoot.innerHTML =
      '<div class="sheet-backdrop" data-close-sheet></div>' +
      '<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">' +
        '<div class="sheet-grip" aria-hidden="true"></div>' + innerHTML +
      '</section>';
    void sheetRoot.offsetWidth;
    sheetRoot.classList.add('is-open');
    view.inert = true;
    tabbar.inert = true;
    var sheet = sheetRoot.querySelector('.sheet');
    requestAnimationFrame(function () {
      var target = sheet.querySelector('[data-autofocus]') || sheet.querySelector('a, button, input') || sheet;
      if (target && target.focus) target.focus({ preventScroll: true });
    });
  }

  function closeSheet() {
    if (!sheetOpen()) return;
    sheetRoot.classList.remove('is-open');
    var back = state.lastFocus;
    state.lastFocus = null;
    var finish = function () {
      state.sheetTimer = null;
      sheetRoot.classList.remove('is-closing');
      sheetRoot.innerHTML = '';
      view.inert = false;
      tabbar.inert = false;
      if (back && document.contains(back) && back.focus) back.focus({ preventScroll: true });
    };
    if (prefersReducedMotion()) { finish(); return; }
    sheetRoot.classList.add('is-closing');
    state.sheetTimer = setTimeout(finish, 200);
  }

  function focusableIn(root) {
    return Array.prototype.slice.call(root.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return !el.hidden && el.offsetParent !== null; });
  }

  function sheetHeader(title, sub) {
    return '<h2 id="sheet-title" class="sheet-title">' + esc(title) + '</h2>' +
      (sub ? '<p class="sheet-sub">' + sub + '</p>' : '');
  }

  function openCheckout() {
    var t = totals();
    if (!t.lines.length) return;
    var lines = t.lines.map(function (l) {
      return '<div class="sheet-line"><span>' + esc(l.item.name) + ' × ' + l.qty +
        (l.label ? '<small class="line-opts">' + esc(l.label) + '</small>' : '') +
        '</span><span>' + esc(money(l.sum)) + '</span></div>';
    }).join('');
    if (t.discount > 0) lines += '<div class="sheet-line sheet-line--discount"><span>Скидка на десерты −' + Math.round(CFG.promo.dessertDiscount * 100) + '%</span><span>−' + esc(money(t.discount)) + '</span></div>';
    if (t.gift) lines += '<div class="sheet-line"><span>' + esc(t.gift.name) + ' в подарок</span><span>0 ₽</span></div>';

    openSheet(
      sheetHeader('Оформление заказа', 'Самовывоз · ' + esc(CFG.address) + '<br>Забрать: ' + esc(pickupOrderInfo().sheet)) +
      '<div class="sheet-lines">' + lines + '</div>' +
      '<div class="sheet-total"><span>Итого</span><strong>' + esc(money(t.total)) + '</strong></div>' +
      '<form id="checkout-form" novalidate>' +
        '<div class="field">' +
          '<label for="co-name">Имя <span>необязательно</span></label>' +
          '<input id="co-name" name="name" type="text" autocomplete="name" maxlength="60" placeholder="Как к вам обращаться…" value="' + esc(state.user ? state.user.first_name : '') + '" data-autofocus>' +
        '</div>' +
        '<div class="field">' +
          '<label for="co-phone">Телефон <span>необязательно</span></label>' +
          '<input id="co-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="+7 900 000-00-00" aria-describedby="co-phone-err">' +
          '<p class="field-error" id="co-phone-err" hidden></p>' +
        '</div>' +
        '<button type="submit" class="btn btn-cream btn-block">Подтвердить заказ</button>' +
      '</form>' +
      '<button type="button" class="sheet-cancel" data-close-sheet>Вернуться в корзину</button>'
    );
  }

  function onSubmit(e) {
    var form = e.target;
    if (!form || form.id !== 'checkout-form') return;
    e.preventDefault();
    var nameEl = form.elements.name;
    var phoneEl = form.elements.phone;
    var errEl = document.getElementById('co-phone-err');
    var phone = (phoneEl.value || '').trim();
    var digits = phone.replace(/\D/g, '');

    errEl.hidden = true;
    phoneEl.setAttribute('aria-invalid', 'false');

    if (phone && (digits.length < 10 || digits.length > 15)) {
      errEl.textContent = 'Проверьте номер: нужно 10–15 цифр, например\u00A0+7\u00A0900\u00A0000-00-00.';
      errEl.hidden = false;
      phoneEl.setAttribute('aria-invalid', 'true');
      phoneEl.focus();
      return;
    }

    var t = totals();
    if (!t.lines.length) { closeSheet(); render(); return; }

    var seq = (parseInt(localStorage.getItem(LS.seq) || '0', 10) || 0) + 1;
    try { localStorage.setItem(LS.seq, String(seq)); } catch (err) {}

    var order = {
      id: 'o' + Date.now().toString(36) + Math.floor(100 + Math.random() * 900),
      num: seq,
      createdAt: Date.now(),
      name: (nameEl.value || '').trim().slice(0, 60),
      phone: phone.slice(0, 20),
      items: t.lines.map(function (l) { return { id: l.id, name: l.item.name, opts: l.label, qty: l.qty, price: l.price, sum: l.sum }; }),
      discount: t.discount,
      giftName: t.gift ? t.gift.name : '',
      total: t.total,
      pickup: pickupOrderInfo(),
      status: 'new'
    };

    state.orders.unshift(order);
    if (state.orders.length > 30) state.orders = state.orders.slice(0, 30);
    saveJSON(LS.orders, state.orders);
    clearCart();
    state.pickup = { mode: 'asap', slot: '' };
    saveJSON(LS.pickup, state.pickup);
    render();
    haptic('medium');

    if (CFG.orderWebhookUrl) {
      try {
        fetch(CFG.orderWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(order)
        }).catch(function () {});
      } catch (err) {}
    }

    openSuccess(order);
  }

  function openSuccess(order) {
    var p = order.pickup || null;
    var when = !p ? '' : (p.mode === 'slot'
      ? 'Забрать ' + p.label + '. '
      : 'Приготовим примерно через 15 минут. ');
    openSheet(
      '<div class="success">' +
        '<div class="success-ico">' + icon('check') + '</div>' +
        '<h2 id="sheet-title" class="sheet-title">Заказ №' + esc(order.num) + ' оформлен</h2>' +
        '<p class="sheet-sub">' + esc(when) + 'Покажите номер на кассе. Сумма к оплате: ' + esc(money(order.total)) + '.</p>' +
        '<div class="sheet-actions">' +
          '<button type="button" class="btn btn-cream btn-block" data-action="success-orders" data-autofocus>Мои заказы</button>' +
          '<button type="button" class="sheet-cancel" data-action="success-menu">Вернуться в меню</button>' +
        '</div>' +
      '</div>'
    );
  }

  function openProfileSheet() {
    var name = state.user ? (state.user.first_name + (state.user.last_name ? ' ' + state.user.last_name : '')).trim() : '';
    var rows = '';
    if (name) {
      rows += '<div class="kv-row"><span>Имя</span><span>' + esc(name) + '</span></div>';
    }
    rows += '<div class="kv-row"><span>Заказов оформлено</span><span>' + state.orders.length + '</span></div>';

    openSheet(
      sheetHeader('Мой профиль', '') +
      '<div class="kv-list">' + rows + '</div>' +
      '<div class="sheet-actions"><button type="button" class="btn btn-ghost btn-block" data-close-sheet data-autofocus>Закрыть</button></div>'
    );
  }

  function openNotifySheet() {
    openSheet(
      sheetHeader('Уведомления', 'Выберите, о чём писать вам в сообщениях сообщества.') +
      '<div style="margin-top:10px">' +
        '<div class="switch-row">' +
          '<div class="switch-text"><b id="pref-promos-label">Акции и скидки</b><small>Новые предложения и подарки кофейни.</small></div>' +
          '<button type="button" class="switch" role="switch" aria-checked="' + (state.prefs.promos ? 'true' : 'false') + '" aria-labelledby="pref-promos-label" data-action="toggle-pref" data-pref="promos" data-autofocus></button>' +
        '</div>' +
        '<div class="switch-row">' +
          '<div class="switch-text"><b id="pref-orders-label">Статус заказа</b><small>Когда заказ готов к выдаче.</small></div>' +
          '<button type="button" class="switch" role="switch" aria-checked="' + (state.prefs.ordersReady ? 'true' : 'false') + '" aria-labelledby="pref-orders-label" data-action="toggle-pref" data-pref="ordersReady"></button>' +
        '</div>' +
      '</div>' +
      '<div class="sheet-actions"><button type="button" class="btn btn-ghost btn-block" data-close-sheet>Готово</button></div>'
    );
  }

  function openAboutAppSheet() {
    openSheet(
      sheetHeader('О приложении', '') +
      '<p class="sheet-note" style="margin-top:12px">«Кофе и десерты» — мини-приложение кофейни в Костроме. Собирайте заказ в меню, следите за акциями и забирайте кофе без очереди.</p>' +
      '<div class="kv-list">' +
        '<div class="kv-row"><span>Город</span><span>' + esc(CFG.city) + '</span></div>' +
        '<div class="kv-row"><span>Адрес</span><span>' + esc(CFG.address) + '</span></div>' +
      '</div>' +
      '<div class="sheet-actions">' +
        '<a class="btn btn-cream btn-block" href="#/promos">Акции</a>' +
        '<a class="btn btn-ghost btn-block" href="#/contacts">Контакты</a>' +
      '</div>' +
      '<p class="sheet-note" style="text-align:center">Спасибо, что вы с нами ♡</p>'
    );
  }

  function openLogoutSheet() {
    openSheet(
      sheetHeader('Выйти из профиля?', 'Имя из ВКонтакте будет скрыто до следующего входа. Заказы на этом устройстве сохранятся.') +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn btn-cream btn-block" data-action="logout-confirm" data-autofocus>Выйти</button>' +
        '<button type="button" class="sheet-cancel" data-close-sheet>Остаться</button>' +
      '</div>'
    );
  }

  function openClearCartSheet() {
    var t = totals();
    if (!t.lines.length) return;
    openSheet(
      sheetHeader('Очистить корзину?', 'В корзине ' + t.lines.length + ' ' + plural(t.lines.length, 'позиция', 'позиции', 'позиций') + ' на ' + esc(money(t.total)) + '.') +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn btn-cream btn-block" data-action="clear-cart-confirm" data-autofocus>Очистить</button>' +
        '<button type="button" class="sheet-cancel" data-close-sheet>Отмена</button>' +
      '</div>'
    );
  }

  /* ---------- действия ---------- */
  function onDocumentClick(e) {
    var el;

    if ((el = e.target.closest('[data-close-sheet]'))) {
      closeSheet();
      return;
    }
    if (!sheetOpen() && e.target.classList && e.target.classList.contains('sheet-backdrop')) return;

    /* назад */
    if ((el = e.target.closest('[data-back]'))) {
      goBack(el.getAttribute('data-fallback') || '#/home');
      return;
    }

    /* переход по data-nav */
    if ((el = e.target.closest('[data-nav]'))) {
      navigate(el.getAttribute('data-nav'));
      return;
    }

    /* быстрое добавление из меню */
    if ((el = e.target.closest('[data-add]'))) {
      var id = el.getAttribute('data-add');
      var item = CAFE.getItem(id);
      if (!item) return;
      addToCart(id, 1);
      haptic('light');
      renderTabbar();
      var btns = view.querySelectorAll('[data-add="' + id + '"]');
      for (var i = 0; i < btns.length; i++) btns[i].classList.add('has-items');
      restartAnimation(el, 'is-bumped');
      toast(item.name + ' — в корзине');
      return;
    }

    if (!(el = e.target.closest('[data-action], [data-pdp]'))) return;

    /* шаг количества на карточке */
    if (el.hasAttribute('data-pdp')) {
      var dir = el.getAttribute('data-pdp');
      var next = Math.max(1, Math.min(99, state.pdpQty + (dir === 'plus' ? 1 : -1)));
      if (next === state.pdpQty) return;
      state.pdpQty = next;
      var countEl = document.getElementById('pdp-qty');
      if (countEl) {
        countEl.textContent = String(next);
        restartAnimation(countEl, 'is-ticked');
      }
      var minusBtn = view.querySelector('[data-pdp="minus"]');
      if (minusBtn) minusBtn.disabled = next <= 1;
      haptic('light');
      return;
    }

    var action = el.getAttribute('data-action');

    switch (action) {
      case 'upsell-add': {
        var uid = el.getAttribute('data-id');
        var uitem = CAFE.getItem(uid);
        if (!uitem) return;
        addToCart(uid, 1);
        haptic('light');
        renderTabbar();
        if (state.route.name === 'cart') {
          var ust = view.scrollTop;
          render();
          view.scrollTop = ust;
          var nextUp = view.querySelector('.cart-item .cart-name') || view.querySelector('.upsell-add') || document.getElementById('view');
          if (nextUp && nextUp.focus) nextUp.focus({ preventScroll: true });
          toast(uitem.name + ' — добавлено в корзину');
        } else {
          restartAnimation(el, 'is-bumped');
          toast(uitem.name + ' — добавлено к заказу');
        }
        break;
      }
      case 'pickup-asap': {
        state.pickup = { mode: 'asap', slot: '' };
        saveJSON(LS.pickup, state.pickup);
        haptic('light');
        var pst = view.scrollTop;
        render();
        view.scrollTop = pst;
        var pa = view.querySelector('[data-action="pickup-asap"]');
        if (pa) pa.focus({ preventScroll: true });
        break;
      }
      case 'pickup-later': {
        var pslots = buildSlots();
        if (!pslots.length) return;
        var chosen = '';
        if (state.pickup.mode === 'slot') {
          for (var pj = 0; pj < pslots.length; pj++) if (pslots[pj].value === state.pickup.slot) chosen = state.pickup.slot;
        }
        if (!chosen) chosen = pslots[0].value;
        state.pickup = { mode: 'slot', slot: chosen };
        saveJSON(LS.pickup, state.pickup);
        haptic('light');
        var pst2 = view.scrollTop;
        render();
        view.scrollTop = pst2;
        var pl = view.querySelector('[data-action="pickup-later"]');
        if (pl) pl.focus({ preventScroll: true });
        break;
      }
      case 'pickup-slot': {
        var slotVal = el.getAttribute('data-slot');
        if (!slotVal) return;
        state.pickup = { mode: 'slot', slot: slotVal };
        saveJSON(LS.pickup, state.pickup);
        haptic('light');
        var pst3 = view.scrollTop;
        render();
        view.scrollTop = pst3;
        var ps = view.querySelector('[data-action="pickup-slot"][data-slot="' + slotVal + '"]');
        if (ps) ps.focus({ preventScroll: true });
        break;
      }
      case 'add-to-cart': {
        var aid = el.getAttribute('data-id');
        var aitem = CAFE.getItem(aid);
        if (!aitem) return;
        addToCart(aid, state.pdpQty, state.pdpOpts);
        haptic('medium');
        renderTabbar();
        restartAnimation(el, 'is-bumped');
        toast(aitem.name + ' × ' + state.pdpQty + ' — в корзине');
        break;
      }
      case 'toggle-search': {
        state.searchOpen = !state.searchOpen;
        var params = state.route.params;
        if (!state.searchOpen) {
          delete params.q;
          history.replaceState(null, '', '#/menu?cat=' + encodeURIComponent(params.cat || 'coffee'));
        }
        render({ focusSearch: state.searchOpen });
        break;
      }
      case 'clear-search': {
        state.route.params.q = '';
        history.replaceState(null, '', '#/menu?cat=' + encodeURIComponent(state.route.params.cat || 'coffee'));
        var qInput = document.getElementById('menu-search');
        if (qInput) {
          qInput.value = '';
          var clr = document.querySelector('.search-clear');
          if (clr) clr.hidden = true;
          qInput.focus();
        }
        refreshDishList();
        break;
      }
      case 'cart-minus':
      case 'cart-plus': {
        var ckey = el.getAttribute('data-key');
        var cur = 0;
        for (var ci = 0; ci < state.cart.length; ci++) if (state.cart[ci].key === ckey) { cur = state.cart[ci].qty; break; }
        var nq = action === 'cart-plus' ? cur + 1 : Math.max(1, cur - 1);
        if (nq === cur) return;
        setQty(ckey, nq);
        haptic('light');
        var st = view.scrollTop;
        render();
        view.scrollTop = st;
        var countCell = view.querySelector('[data-count-for="' + ckey + '"]');
        if (countCell) countCell.classList.add('is-ticked');
        var again = view.querySelector('[data-action="' + action + '"][data-key="' + ckey + '"]');
        if (again && !again.disabled) again.focus({ preventScroll: true });
        break;
      }
      case 'remove-item': {
        var rid = el.getAttribute('data-id');
        var rkey = el.getAttribute('data-key');
        var ritem = CAFE.getItem(rid);
        var cardEl = el.closest('.cart-item');
        var finishRemove = function () {
          if (cardEl) cardEl.classList.remove('is-leaving');
          removeFromCart(rkey);
          haptic('light');
          var st2 = view.scrollTop;
          render();
          view.scrollTop = st2;
          toast((ritem ? ritem.name : 'Товар') + ' — удалено из корзины');
          var nextBtn = view.querySelector('.cart-item .cart-name') || document.getElementById('view');
          if (nextBtn && nextBtn.focus) nextBtn.focus({ preventScroll: true });
        };
        if (cardEl && !prefersReducedMotion()) {
          if (cardEl.classList.contains('is-leaving')) return;
          cardEl.classList.add('is-leaving');
          setTimeout(finishRemove, 190);
        } else {
          finishRemove();
        }
        break;
      }
      case 'clear-cart':
        openClearCartSheet();
        break;
      case 'clear-cart-confirm':
        clearCart();
        haptic('light');
        closeSheet();
        render();
        toast('Корзина очищена');
        break;
      case 'checkout':
        openCheckout();
        break;
      case 'success-orders':
        closeSheet();
        navigate('#/orders');
        break;
      case 'success-menu':
        closeSheet();
        navigate('#/menu');
        break;
      case 'sheet-profile':
        openProfileSheet();
        break;
      case 'sheet-notify':
        openNotifySheet();
        break;
      case 'sheet-about':
        openAboutAppSheet();
        break;
      case 'sheet-logout':
        openLogoutSheet();
        break;
      case 'logout-confirm':
        state.user = null;
        try { localStorage.removeItem(LS.user); } catch (err) {}
        closeSheet();
        render();
        toast('Вы вышли из профиля');
        break;
      case 'toggle-pref': {
        var pref = el.getAttribute('data-pref');
        if (!pref) return;
        state.prefs[pref] = !state.prefs[pref];
        saveJSON(LS.prefs, state.prefs);
        el.setAttribute('aria-checked', state.prefs[pref] ? 'true' : 'false');
        haptic('light');
        break;
      }
      default:
        break;
    }
  }

  function onDocumentChange(e) {
    var t = e.target;
    if (!t || t.tagName !== 'INPUT' || t.type !== 'radio' || t.name.indexOf('opt-') !== 0) return;
    if (state.route.name !== 'item') return;
    var item = CAFE.getItem(state.route.params.id);
    if (!item) return;
    var groupId = t.name.slice(4);
    var next = Object.assign({}, state.pdpOpts);
    next[groupId] = t.value;
    state.pdpOpts = normalizeOpts(item, next);
    var priceEl = document.getElementById('pdp-price');
    if (priceEl) {
      priceEl.textContent = money(unitPrice(item, state.pdpOpts));
      restartAnimation(priceEl, 'is-ticked');
    }
    haptic('light');
  }

  function onDocumentInput(e) {
    if (e.target && e.target.id === 'menu-search') {
      var val = e.target.value;
      state.route.params.q = val;
      var cat = state.route.params.cat || 'coffee';
      var hash = '#/menu?cat=' + encodeURIComponent(cat) + (val ? '&q=' + encodeURIComponent(val) : '');
      try { history.replaceState(null, '', hash); } catch (err) {}
      var clr = document.querySelector('.search-clear');
      if (clr) clr.hidden = !val;
      refreshDishList();
    }
  }

  function onDocumentKeydown(e) {
    if (!sheetOpen()) return;
    var sheet = sheetRoot.querySelector('.sheet');
    if (!sheet) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSheet();
      return;
    }
    if (e.key === 'Tab') {
      var f = focusableIn(sheet);
      if (!f.length) { e.preventDefault(); sheet.focus(); return; }
      var first = f[0], last = f[f.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || active === sheet || !sheet.contains(active)) { e.preventDefault(); last.focus(); }
      } else {
        if (active === last || !sheet.contains(active)) { e.preventDefault(); first.focus(); }
      }
    }
  }

  function onHashChange() {
    closeSheet();
    if (state.toastTimer) { clearTimeout(state.toastTimer); state.toastTimer = null; }
    toastEl.classList.remove('is-visible');
    state.route = parseRoute();
    state.searchOpen = state.route.name === 'menu' && !!String(state.route.params.q || '').trim();
    state.pdpId = null;
    render({ animate: true });
    view.scrollTop = 0;
    view.focus({ preventScroll: true });
  }

  /* ---------- старт ---------- */
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('input', onDocumentInput);
  document.addEventListener('change', onDocumentChange);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onDocumentKeydown);
  window.addEventListener('hashchange', onHashChange);

  if (!location.hash) {
    try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
  }
  state.route = parseRoute();
  state.searchOpen = state.route.name === 'menu' && !!String(state.route.params.q || '').trim();
  render({ animate: true });
  initVK();
})();
