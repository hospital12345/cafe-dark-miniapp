/* Кофе и десерты — сайт кофейни (kostromafastfood.ru)
   Ванильный JS без сборки: hash-роутинг, корзина, заказы, шторки, админ-панель. */
(function () {
  'use strict';

  var CFG = window.CAFE_CONFIG;
  var CAFE = window.CAFE;
  var BASE_MENU = JSON.parse(JSON.stringify(CAFE.data.items));
  var MENU_IMAGES = ['raf-persian', 'raf-aperol', 'glintwein', 'raf-raspberry-ginger', 'espresso', 'americano', 'latte', 'cappuccino', 'hotchocolate', 'smoothie-mango', 'smoothie-strawberry', 'milkshake', 'tea-pot', 'bubble-taro', 'bubble-tiffany', 'bubble-pink', 'bubble-coffee', 'bubble-bounty', 'cheesecake-assorti', 'berliner', 'donat-assorti', 'cookie', 'burger-beef', 'burger-chicken', 'chickenburger', 'caesar', 'pelmeni', 'roti-ham', 'hotdog-french', 'hotdog-danish', 'sandwich-ham-cheese', 'pizza-carbonara', 'pizza-pepperoni', 'pizza-margherita', 'pizza-four-cheese'];
  var MENU_CATS = ['seasonal', 'coffee', 'drinks', 'bubble', 'desserts', 'burgers', 'food', 'pizza'];
  var OFFER_IMAGES = [''].concat(MENU_IMAGES, ['hero', 'interior']);
  var CAT_LABELS = { seasonal: 'Зимнее меню', coffee: 'Кофе', drinks: 'Напитки', bubble: 'Bubble tea', desserts: 'Десерты', burgers: 'Бургеры', food: 'Еда', pizza: 'Пицца' };
  var IMAGE_LABELS = {
    'raf-persian': 'Раф Персидский пряный', 'raf-aperol': 'Раф Апероль',
    glintwein: 'Согревающий глинтвейн б/а', 'raf-raspberry-ginger': 'Раф Малиновый Имбирь',
    espresso: 'Эспрессо', americano: 'Американо', latte: 'Латте', cappuccino: 'Капучино', hotchocolate: 'Горячий шоколад',
    'smoothie-mango': 'Смузи манго', 'smoothie-strawberry': 'Смузи клубника-банан', milkshake: 'Молочный коктейль',
    'tea-pot': 'Чай в чайнике', 'bubble-taro': 'Bubble tea Таро', 'bubble-tiffany': 'Bubble tea Тиффани',
    'bubble-pink': 'Bubble tea Розовое печенье', 'bubble-coffee': 'Bubble tea Кофейный', 'bubble-bounty': 'Bubble tea Баунти',
    'cheesecake-assorti': 'Чизкейк в ассортименте', berliner: 'Берлингер',
    'donat-assorti': 'Донат в ассортименте', cookie: 'Кукис шоколадный', caesar: 'Салат цезарь',
    pelmeni: 'Пельмени домашние', 'burger-beef': 'Бургер с мраморной говядиной', 'burger-chicken': 'Бургер с курицей',
    chickenburger: 'Чикенбургер', 'roti-ham': 'Лепёшка Роти', 'hotdog-french': 'Хот-дог французский',
    'hotdog-danish': 'Хот-дог датский', 'sandwich-ham-cheese': 'Сэндвич ветчина и сыр',
    'pizza-carbonara': 'Пицца чиз карбонара', 'pizza-pepperoni': 'Пицца пепперони',
    'pizza-margherita': 'Пицца маргарита', 'pizza-four-cheese': 'Пицца 4 сыра',
    hero: 'Главное фото', interior: 'Интерьер'
  };
  var OPTION_PRESETS = [
    { id: 'size', title: 'Объём', choices: [
      { id: 'small', label: '250 мл', price: 0, default: true },
      { id: 'large', label: '350 мл', price: 60, default: false }
    ] },
    { id: 'flavor', title: 'Вкус', choices: [
      { id: 'plombir', label: 'Пломбир', price: 0, default: true },
      { id: 'strawberry', label: 'Клубника', price: 0, default: false },
      { id: 'chocolate', label: 'Шоколад', price: 0, default: false }
    ] },
    { id: 'topping', title: 'Украшение', choices: [
      { id: 'none', label: 'Без украшения', price: 0, default: true },
      { id: 'decor', label: 'Украсить', price: 100, default: false }
    ] },
    { id: 'sort', title: 'Сорт', choices: [
      { id: 'assam', label: 'Ассам', price: 0, default: true },
      { id: 'sigurd', label: 'Sigurd', price: 0, default: false },
      { id: 'mountain', label: 'Горные травы', price: 0, default: false },
      { id: 'thyme', label: 'Чабрец', price: 0, default: false },
      { id: 'mint', label: 'Марокканская мята', price: 0, default: false },
      { id: 'berries', label: 'Лесные ягоды', price: 0, default: false },
      { id: 'taiga', label: 'Таёжный сбор', price: 0, default: false },
      { id: 'dahong', label: 'Дахун пао', price: 0, default: false }
    ] },
    { id: 'milk', title: 'Молоко', choices: [
      { id: 'regular', label: 'Обычное', price: 0, default: true },
      { id: 'lactose', label: 'Безлактозное', price: 30, default: false },
      { id: 'oat', label: 'Овсяное', price: 40, default: false },
      { id: 'almond', label: 'Миндальное', price: 40, default: false },
      { id: 'coconut', label: 'Кокосовое', price: 40, default: false },
      { id: 'none', label: 'Без молока', price: 0, default: false }
    ] },
    { id: 'syrup', title: 'Сироп', choices: [
      { id: 'none', label: 'Без сиропа', price: 0, default: true },
      { id: 'vanilla', label: 'Ванильный', price: 40, default: false },
      { id: 'caramel', label: 'Карамельный', price: 40, default: false },
      { id: 'hazelnut', label: 'Ореховый', price: 40, default: false },
      { id: 'salted', label: 'Солёная карамель', price: 40, default: false }
    ] },
    { id: 'caffeine', title: 'Крепость', choices: [
      { id: 'regular', label: 'Обычный', price: 0, default: true },
      { id: 'decaf', label: 'Без кофеина', price: 0, default: false },
      { id: 'double', label: 'Двойной эспрессо', price: 60, default: false }
    ] },
    { id: 'sugar', title: 'Сахар', choices: [
      { id: 'none', label: 'Без сахара', price: 0, default: true },
      { id: 'one', label: '1 ложка', price: 0, default: false },
      { id: 'two', label: '2 ложки', price: 0, default: false }
    ] }
  ];

  var view = document.getElementById('view');
  var tabbar = document.getElementById('tabbar');
  var sheetRoot = document.getElementById('sheet-root');
  var toastEl = document.getElementById('toast');

  var LS = {
    cart: 'cafe_dark_cart_v1',
    orders: 'cafe_dark_orders_v2',
    seq: 'cafe_dark_seq_v2',
    prefs: 'cafe_dark_prefs_v1',
    user: 'cafe_dark_user_v1',
    pickup: 'cafe_dark_pickup_v1',
    surveys: 'cafe_dark_surveys_v2',
    adminSound: 'cafe_dark_admin_sound_v2',
    catalog: 'cafe_dark_catalog_v1',
    apiUrl: 'cafe_dark_api_url_v2',
    legal: 'cafe_legal_accept_v1',
    welcome: 'cafe_welcome_used_v1',
    webId: 'cafe_web_id_v1'
  };
  var LEGAL_VERSION = '2026-12-30';
  function readLaunchQueryFromLocation() {
    // Работаем только как самостоятельный сайт: параметры запуска VK Mini App не используем.
    return '';
  }
  function ensureWebId() {
    var id = '';
    try { id = localStorage.getItem(LS.webId) || ''; } catch (e) {}
    if (!/^[a-z0-9_-]{12,64}$/i.test(id)) {
      var rnd = '';
      try {
        var arr = new Uint8Array(12);
        window.crypto.getRandomValues(arr);
        for (var i = 0; i < arr.length; i++) rnd += ('0' + arr[i].toString(16)).slice(-2);
      } catch (e2) {
        rnd = Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      }
      id = 'w' + rnd.replace(/[^a-z0-9]/gi, '').slice(0, 40);
      try { localStorage.setItem(LS.webId, id); } catch (e3) {}
    }
    return id;
  }

  var moneyFmt = new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 0
  });
  var dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
  var timeFmt = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

  /* ---------- сессия сотрудника (хранится 12 часов, переживает закрытие сайта) ---------- */
  var ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
  var ADMIN_SESSION_KEYS = ['cafe_admin_ok', 'cafe_admin_role', 'cafe_admin_token', 'cafe_admin_exp'];
  function adminSessionClear() {
    try {
      ADMIN_SESSION_KEYS.forEach(function (k) {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      });
    } catch (e) {}
  }
  function adminSessionSave(token, role, expiresInSec) {
    try {
      var ttl = Number(expiresInSec) > 0 ? Number(expiresInSec) * 1000 : ADMIN_SESSION_MS;
      // сервер выдаёт токен на 12 часов; ограничиваем срок хранения тем же лимитом
      var exp = Date.now() + Math.min(ttl, ADMIN_SESSION_MS);
      localStorage.setItem('cafe_admin_ok', '1');
      localStorage.setItem('cafe_admin_role', role);
      localStorage.setItem('cafe_admin_exp', String(exp));
      if (token && CFG.ordersApiUrl) localStorage.setItem('cafe_admin_token', token);
      else localStorage.removeItem('cafe_admin_token');
      ADMIN_SESSION_KEYS.forEach(function (k) { try { sessionStorage.removeItem(k); } catch (e2) {} });
    } catch (e) {}
  }

  /* ---------- режим работы (индекс 0 — воскресенье, 1 — понедельник, …, 6 — суббота) ---------- */
  var DAY_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  var DAY_NAMES_PREP = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
  var DAY_NAMES_CAP_PREP = ['В воскресенье', 'В понедельник', 'Во вторник', 'В среду', 'В четверг', 'В пятницу', 'В субботу'];
  var DAY_NAMES_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  var FALLBACK_WORK_HOURS = [
    { open: '12:00', close: '18:00' }, // воскресенье
    { open: '16:00', close: '21:00' }, // понедельник
    { open: '16:00', close: '21:00' }, // вторник
    { open: '16:00', close: '21:00' }, // среда
    { open: '16:00', close: '21:00' }, // четверг
    { open: '16:00', close: '21:00' }, // пятница
    { open: '10:00', close: '18:00' }  // суббота
  ];
  function hhmmToMin(value) {
    var s = typeof value === 'string' ? value.trim() : '';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) return -1;
    return Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  }
  function cloneWorkHours(list) {
    return (Array.isArray(list) ? list : []).slice(0, 7).map(function (d) {
      return d && typeof d === 'object' ? { open: d.open, close: d.close } : null;
    });
  }
  function sanitizeWorkHours(raw, fallback) {
    var fb = Array.isArray(fallback) && fallback.length === 7 ? fallback : FALLBACK_WORK_HOURS;
    if (!Array.isArray(raw) || raw.length !== 7) return cloneWorkHours(fb);
    var out = [];
    for (var i = 0; i < 7; i++) {
      var it = raw[i];
      if (it === null || it === undefined || (it && typeof it === 'object' && it.closed === true)) { out.push(null); continue; }
      if (typeof it !== 'object') { out.push(FALLBACK_WORK_HOURS[i] ? { open: FALLBACK_WORK_HOURS[i].open, close: FALLBACK_WORK_HOURS[i].close } : null); continue; }
      var open = typeof it.open === 'string' ? it.open.trim() : '';
      var close = typeof it.close === 'string' ? it.close.trim() : '';
      var om = hhmmToMin(open), cm = hhmmToMin(close);
      if (om < 0 || cm < 0 || om >= cm) out.push(FALLBACK_WORK_HOURS[i] ? { open: FALLBACK_WORK_HOURS[i].open, close: FALLBACK_WORK_HOURS[i].close } : null);
      else out.push({ open: minsToHHMM(om), close: minsToHHMM(cm) });
    }
    return out;
  }
  function getWorkHours() {
    return (state && Array.isArray(state.workHours) && state.workHours.length === 7) ? state.workHours : FALLBACK_WORK_HOURS;
  }
  function workHoursPayload() {
    return getWorkHours().map(function (d) { return d ? { open: d.open, close: d.close } : null; });
  }
  function scheduleGroups(schedule) {
    schedule = Array.isArray(schedule) && schedule.length === 7 ? schedule : getWorkHours();
    var order = [1, 2, 3, 4, 5, 6, 0];
    var groups = [];
    order.forEach(function (idx) {
      var e = schedule[idx];
      var key = e ? (e.open + '-' + e.close) : 'closed';
      var last = groups[groups.length - 1];
      if (last && last.key === key) {
        last.end = idx; last.lastIdx = idx; last.days.push(idx);
      } else {
        groups.push({ key: key, start: idx, end: idx, lastIdx: idx, days: [idx], open: e ? e.open : '', close: e ? e.close : '' });
      }
    });
    return groups.map(function (g) {
      var label = g.days.length === 1 ? DAY_SHORT[g.days[0]] : (DAY_SHORT[g.days[0]] + '–' + DAY_SHORT[g.days[g.days.length - 1]]);
      return { label: label, time: g.key === 'closed' ? 'выходной' : (g.open + '–' + g.close) };
    });
  }
  function scheduleSummaryText(schedule) {
    return scheduleGroups(schedule).map(function (g) { return g.label + ' ' + g.time; }).join(', ');
  }
  function scheduleRowsHTML(schedule) {
    return scheduleGroups(schedule).map(function (g) {
      return '<div class="hours-row"><span class="hours-days">' + esc(g.label) + '</span><span class="hours-time num">' + esc(g.time) + '</span></div>';
    }).join('');
  }

  /* ---------- состояние ---------- */
  var state = {
    cart: loadJSON(LS.cart, []),
    orders: loadJSON(LS.orders, []),
    prefs: (function () {
      var saved = loadJSON(LS.prefs, null);
      return { news: !!(saved && saved.news), ordersReady: !!(saved && saved.ordersReady) };
    })(),
    user: loadJSON(LS.user, null),
    pickup: normalizePickup(loadJSON(LS.pickup, { mode: 'asap', slot: '' })),
    workHours: sanitizeWorkHours(CFG.workHours, FALLBACK_WORK_HOURS),
    welcome: { eligible: false, amount: 100, loaded: false, checkedAt: 0 },
    launchQuery: readLaunchQueryFromLocation(),
    webId: ensureWebId(),
    inVK: false,
    route: { name: 'home', params: {} },
    searchOpen: false,
    pdpQty: 1,
    pdpId: null,
    pdpOpts: {},
    lastFocus: null,
    toastTimer: null,
    sheetTimer: null,
    renderedHash: '',
    surveys: loadJSON(LS.surveys, []),
    offers: [],
    catalogLoaded: false,
    catalogSig: '',
    apiWorkingUrl: '',
    surveySent: false,
    adminAuthed: false,
    adminToken: '',
    adminRole: '',
    adminOrders: [],
    adminSurveys: [],
    adminFilter: 'active',
    adminSearch: '',
    adminOrdersLoaded: false,
    adminLoading: false,
    adminDataSig: '',
    adminPendingStatus: {},
    adminFreshIds: {},
    manageBusy: false,
    manageTab: 'offers',
    manageCat: 'all',
    manageQuery: '',
    adminSound: loadJSON(LS.adminSound, true) !== false,
    promoPick: [],
    surveySending: false,
    checkoutSending: false
  };

  try {
    // Основное хранилище — localStorage с меткой времени; старую сессию из sessionStorage
    // (до обновления) один раз переносим туда же, чтобы не разлогинивать сотрудников.
    var legacyToken = sessionStorage.getItem('cafe_admin_token') || '';
    var legacyRole = sessionStorage.getItem('cafe_admin_role') || '';
    var legacyOk = sessionStorage.getItem('cafe_admin_ok') === '1';
    if ((legacyToken || legacyOk) && !localStorage.getItem('cafe_admin_exp')) {
      adminSessionSave(legacyToken, legacyRole === 'cashier' ? 'cashier' : 'admin', 0);
    }
    var sessionExp = Number(localStorage.getItem('cafe_admin_exp') || 0);
    if (localStorage.getItem('cafe_admin_ok') === '1' || localStorage.getItem('cafe_admin_token')) {
      if (!sessionExp || sessionExp <= Date.now()) adminSessionClear();
    }
    if (sessionExp > Date.now()) {
      state.adminToken = localStorage.getItem('cafe_admin_token') || '';
      state.adminRole = localStorage.getItem('cafe_admin_role') || '';
      if (CFG.ordersApiUrl) state.adminAuthed = !!(state.adminToken && (state.adminRole === 'admin' || state.adminRole === 'cashier'));
      else {
        state.adminAuthed = localStorage.getItem('cafe_admin_ok') === '1' && !!CFG.adminPinHash;
        if (state.adminAuthed) state.adminRole = 'admin';
      }
    }
  } catch (e) {
    state.adminAuthed = false;
    state.adminToken = '';
    state.adminRole = '';
  }

  if (!Array.isArray(state.cart)) state.cart = [];
  if (!Array.isArray(state.orders)) state.orders = [];
  if (!Array.isArray(state.surveys)) state.surveys = [];
  state.surveys = state.surveys.map(sanitizeSurvey).filter(Boolean);
  try { state.apiWorkingUrl = localStorage.getItem(LS.apiUrl) || ''; } catch (e) {}
  var cachedCatalog = loadJSON(LS.catalog, null);
  if (cachedCatalog) applyCatalog(cachedCatalog);
  normalizeStoredCart();
  try {
    localStorage.removeItem('cafe_dark_fav_v1');
    localStorage.removeItem('cafe_dark_reviews_v1'); // старые внутренние отзывы больше не используются
  } catch (e) {}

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
  function toValidDate(ts) {
    var d = new Date(ts == null ? Date.now() : ts);
    return isNaN(d.getTime()) ? null : d;
  }
  function formatOrderDate(ts) {
    var d = toValidDate(ts);
    if (!d) return '—';
    return dateFmt.format(d) + ', ' + timeFmt.format(d);
  }
  function formatTime(ts) {
    var d = toValidDate(ts == null ? Date.now() : ts);
    return d ? timeFmt.format(d) : '—';
  }
  function formatDay(ts) {
    var d = toValidDate(ts);
    return d ? dateFmt.format(d) : '—';
  }
  function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle) return Promise.reject(new Error('crypto_unavailable'));
    var bytes = new TextEncoder().encode(String(text));
    return window.crypto.subtle.digest('SHA-256', bytes).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ('0' + b.toString(16)).slice(-2);
      }).join('');
    });
  }
  function apiConfigured() {
    return !!((CFG.ordersApiUrl || CFG.ordersApiFallbackUrl) && window.fetch);
  }
  function apiBaseUrls() {
    var configured = [];
    if (CFG.ordersApiUrl) configured.push(CFG.ordersApiUrl);
    if (CFG.ordersApiFallbackUrl && configured.indexOf(CFG.ordersApiFallbackUrl) < 0) configured.push(CFG.ordersApiFallbackUrl);
    return configured;
  }
  /* Порядок адресов: сначала запомненный рабочий (если он ещё в конфиге), затем остальные. */
  function apiOrderedUrls() {
    var configured = apiBaseUrls();
    var out = [];
    if (state.apiWorkingUrl && configured.indexOf(state.apiWorkingUrl) >= 0) out.push(state.apiWorkingUrl);
    configured.forEach(function (u) { if (out.indexOf(u) < 0) out.push(u); });
    return out;
  }
  function rememberApiUrl(url) {
    if (!url || state.apiWorkingUrl === url) return;
    state.apiWorkingUrl = url;
    try { localStorage.setItem(LS.apiUrl, url); } catch (e) {}
  }
  function formatRetry(sec) {
    var n = Math.max(1, parseInt(sec, 10) || 60);
    if (n >= 60) return Math.ceil(n / 60) + ' мин';
    return n + ' сек';
  }
  function apiUserMessage(err, fallback) {
    var code = err && err.code;
    if (code === 'rate_limited') return 'Слишком часто. Попробуйте снова через ' + formatRetry(err.retryAfter) + '.';
    if (code === 'origin_not_allowed') return 'Запрос отклонён. Обновите страницу и попробуйте ещё раз.';
    if (code === 'admin_not_configured') return 'Вход в панель на сервере не настроен (ADMIN_PIN / SESSION_SECRET).';
    if (code === 'invalid_pin') return 'Неверный код доступа. Попробуйте ещё раз.';
    if (code === 'forbidden') return 'Недостаточно прав: действие доступно только владельцу.';
    if (code === 'name_required') return 'Укажите имя — минимум 2 символа.';
    if (code === 'phone_invalid') return 'Проверьте номер телефона: нужно 10–15 цифр.';
    if (code === 'bad_items' || code === 'bad_order') return 'Не удалось проверить состав заказа. Обновите корзину и попробуйте снова.';
    if (code === 'closed') return 'Сейчас кафе закрыто. Заказ можно оформить только в рабочее время: ' + scheduleSummaryText() + '.';
    if (code === 'bad_pickup') return 'Выбранное время самовывоза недоступно. Выберите время в рабочие часы кофейни.';
    if (code === 'web_id_required') return 'Не удалось подтвердить запрос. Обновите страницу и попробуйте снова.';
    if (code === 'origin_not_allowed') return 'Запрос отклонён. Откройте сайт kostromafastfood.ru и попробуйте снова.';
    if (code === 'network_error' || !err || err.name === 'TypeError' || !err.status) return 'Нет связи с сервером. Проверьте интернет или откройте ссылку в Safari/Chrome.';
    return fallback || 'Не удалось отправить данные. Попробуйте ещё раз.';
  }
  function sanitizeOrder(o) {
    if (!o || typeof o !== 'object') return null;
    var created = Number(o.createdAt);
    if (!isFinite(created) || created <= 0) created = Date.now();
    var updated = Number(o.updatedAt);
    if (!isFinite(updated) || updated <= 0) updated = created;
    var items = (Array.isArray(o.items) ? o.items : []).slice(0, 60).map(function (it) {
      if (!it || typeof it !== 'object') return null;
      var qty = parseInt(it.qty, 10);
      if (!isFinite(qty) || qty < 1) qty = 1;
      qty = Math.min(99, qty);
      var sum = Number(it.sum);
      if (!isFinite(sum)) sum = 0;
      var price = Number(it.price);
      if (!isFinite(price)) price = 0;
      return {
        id: String(it.id == null ? '' : it.id).slice(0, 60),
        name: String(it.name == null ? 'Позиция' : it.name).slice(0, 120),
        opts: String(it.opts == null ? '' : it.opts).slice(0, 240),
        qty: qty, price: price, sum: sum
      };
    }).filter(Boolean);
    var total = Number(o.total);
    if (!isFinite(total)) total = items.reduce(function (s, it) { return s + it.sum; }, 0);
    var discount = Number(o.discount);
    if (!isFinite(discount) || discount < 0) discount = 0;
    var welcomeDiscount = Number(o.welcomeDiscount);
    if (!isFinite(welcomeDiscount) || welcomeDiscount < 0) welcomeDiscount = 0;
    var ps = o.pickup && typeof o.pickup === 'object' ? o.pickup : {};
    var rawStatus = STATUS[o.status] ? o.status : 'new';
    var history = (Array.isArray(o.history) ? o.history : []).slice(-40).map(function (h) {
      if (!h || typeof h !== 'object') return null;
      var at = Number(h.at);
      return { status: STATUS[h.status] ? h.status : 'new', at: isFinite(at) ? at : created };
    }).filter(Boolean);
    if (!history.length) history = [{ status: rawStatus, at: created }];
    return {
      id: String(o.id == null ? ('o' + created.toString(36)) : o.id).slice(0, 80),
      num: parseInt(o.num, 10) || 0,
      code: o.code ? String(o.code).slice(0, 20) : '',
      createdAt: created,
      updatedAt: updated,
      name: String(o.name == null ? '' : o.name).slice(0, 60),
      phone: String(o.phone == null ? '' : o.phone).slice(0, 25),
      items: items,
      discount: discount,
      welcomeDiscount: welcomeDiscount,
      promo: o.promo ? String(o.promo).slice(0, 40) : '',
      total: total,
      pickup: {
        mode: ps.mode === 'slot' ? 'slot' : 'asap',
        slot: String(ps.slot || '').slice(0, 5),
        label: String(ps.label || '').slice(0, 120),
        title: String(ps.title || '').slice(0, 140),
        sheet: String(ps.sheet || '').slice(0, 120)
      },
      status: rawStatus,
      history: history
    };
  }
  function sanitizeSurvey(s) {
    if (!s || typeof s !== 'object') return null;
    var created = Number(s.createdAt);
    if (!isFinite(created) || created <= 0) created = Date.now();
    function str(v, max) { return v == null ? '' : String(v).slice(0, max); }
    var q7 = Array.isArray(s.q7) ? s.q7.slice(0, 8).map(function (v) { return str(v, 80); }) : [];
    return {
      id: String(s.id == null ? ('s' + created.toString(36)) : s.id).slice(0, 80),
      createdAt: created,
      q1: str(s.q1, 80), q2: str(s.q2, 200), q3: str(s.q3, 200),
      q4: str(s.q4, 80), q5: str(s.q5, 200), q6: str(s.q6, 80),
      q7: q7, q7_other: str(s.q7_other, 200),
      q8: str(s.q8, 500), q9: str(s.q9, 1000)
    };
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

  /* ---------- каталог: меню, акции и сезонные предложения ---------- */
  function isPresetImage(v) { return MENU_IMAGES.indexOf(v) >= 0; }
  function isCustomImageUrl(v) {
    return typeof v === 'string' && (
      /^https:\/\/[a-z0-9.-]+(?:\/[a-z0-9_\/-]+)?\?id=img-[a-z0-9]+$/i.test(v) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/image\?id=img-[a-z0-9]+$/i.test(v) ||
      /^data:image\/(?:jpeg|png|webp);base64,/i.test(v)
    );
  }
  function isValidImageValue(v) { return isPresetImage(v) || isCustomImageUrl(v); }
  function imageUrl(v, variant) {
    if (!v) return 'assets/img/cheesecake-assorti.webp';
    if (/^(https?:|data:image\/)/i.test(v)) return v;
    if (variant === 'thumb') return 'assets/img/thumbs/' + v + '.webp';
    if (variant === 'wide') return 'assets/img/wide/' + v + '.webp';
    return 'assets/img/' + v + '.webp';
  }
  function sanitizeClientOptions(list) {
    var out = [];
    (Array.isArray(list) ? list : []).slice(0, 6).forEach(function (g) {
      if (!g || typeof g !== 'object') return;
      var gid = String(g.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
      if (!gid || out.some(function (x) { return x.id === gid; })) return;
      var choices = [];
      var seen = {};
      (Array.isArray(g.choices) ? g.choices : []).slice(0, 12).forEach(function (c) {
        if (!c || typeof c !== 'object') return;
        var cid = String(c.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
        var label = String(c.label || '').trim().slice(0, 40);
        if (!cid || !label || seen[cid]) return;
        seen[cid] = true;
        var price = Number(c.price);
        if (!isFinite(price) || price < 0) price = 0;
        choices.push({ id: cid, label: label, price: Math.round(price), default: !!c.default });
      });
      if (!choices.length) return;
      var hasDef = false;
      choices.forEach(function (c) {
        if (c.default && !hasDef) hasDef = true;
        else c.default = false;
      });
      if (!hasDef) choices[0].default = true;
      out.push({ id: gid, title: String(g.title || gid).trim().slice(0, 40) || gid, choices: choices });
    });
    return out;
  }
  function cloneOptionsForSave(options) {
    return sanitizeClientOptions(options).map(function (g) {
      return { id: g.id, title: g.title, choices: g.choices.map(function (c) { return { id: c.id, label: c.label, price: c.price, default: !!c.default }; }) };
    });
  }
  function sanitizeOffers(list) {
    var out = [];
    var seen = {};
    (Array.isArray(list) ? list : []).slice(0, 50).forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      var id = String(o.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
      if (id.length < 2 || seen[id]) return;
      var title = String(o.title || '').trim().slice(0, 80);
      if (title.length < 2) return;
      function ds(v) { var s = typeof v === 'string' ? v.trim() : ''; return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }
      seen[id] = true;
      out.push({
        id: id,
        type: o.type === 'seasonal' ? 'seasonal' : 'promo',
        title: title,
        subtitle: String(o.subtitle || '').trim().slice(0, 120),
        description: String(o.description || '').trim().slice(0, 300),
        badge: String(o.badge || '').trim().slice(0, 20),
        price: Math.max(0, Math.round(Number(o.price) || 0)),
        oldPrice: Math.max(0, Math.round(Number(o.oldPrice) || 0)),
        image: (o.image === '' || isValidImageValue(o.image)) ? o.image : '',
        active: o.active !== false,
        startsAt: ds(o.startsAt),
        endsAt: ds(o.endsAt)
      });
    });
    return out;
  }
  function applyCatalog(cat) {
    cat = cat && typeof cat === 'object' ? cat : {};
    state.workHours = sanitizeWorkHours(cat.workHours, FALLBACK_WORK_HOURS);
    var remoteMenu = Array.isArray(cat.menu) ? cat.menu : [];
    if (remoteMenu.length) {
      var baseById = {};
      BASE_MENU.forEach(function (b) { baseById[b.id] = b; });
      var result = [];
      var seen = {};
      remoteMenu.forEach(function (r) {
        if (!r || typeof r !== 'object') return;
        var id = String(r.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
        if (id.length < 2 || seen[id]) return;
        var b = baseById[id];
        var catId = MENU_CATS.indexOf(r.cat) >= 0 ? r.cat : (b ? b.cat : 'desserts');
        var img = isValidImageValue(r.img) ? r.img : (b ? b.img : 'cheesecake-assorti');
        var price = Number(r.price);
        if (!isFinite(price) || price < 0) price = b ? b.price : 0;
        var name = String(r.name || (b ? b.name : '')).trim().slice(0, 80);
        if (!name) return;
        seen[id] = true;
        var remoteOpts = sanitizeClientOptions(r.options);
        if (b) {
          result.push({
            id: b.id, cat: catId, name: name,
            price: Math.max(0, Math.round(price)),
            img: img, thumb: img === b.img ? b.thumb : undefined,
            desc: String(r.desc != null ? r.desc : b.desc).slice(0, 300),
            hidden: !!r.hidden,
            options: remoteOpts.length ? remoteOpts : (b.options || undefined)
          });
        } else {
          result.push({
            id: id, cat: catId, name: name,
            price: Math.max(0, Math.round(price)),
            img: img,
            desc: String(r.desc || '').slice(0, 300),
            hidden: !!r.hidden,
            options: remoteOpts.length ? remoteOpts : undefined,
            custom: true
          });
        }
      });
      CAFE.data.items = result;
    } else {
      CAFE.data.items = JSON.parse(JSON.stringify(BASE_MENU));
    }
    state.offers = sanitizeOffers(cat.offers);
    state.catalogLoaded = true;
  }
  function localToday() {
    return dayKey(new Date());
  }
  function isOfferActive(o) {
    if (!o || o.active === false) return false;
    var today = localToday();
    if (o.startsAt && o.startsAt > today) return false;
    if (o.endsAt && o.endsAt < today) return false;
    return true;
  }
  function activeOffers() {
    return (state.offers || []).filter(isOfferActive);
  }
  function currentCatalogPayload() {
    return {
      menu: (CAFE.data.items || []).map(function (it) {
        return {
          id: it.id, name: it.name, desc: it.desc || '', cat: it.cat,
          price: Math.max(0, Math.round(Number(it.price) || 0)),
          img: isValidImageValue(it.img) ? it.img : 'cheesecake-assorti',
          hidden: !!it.hidden,
          options: cloneOptionsForSave(it.options)
        };
      }),
      offers: (state.offers || []).map(function (o) {
        return {
          id: o.id, type: o.type, title: o.title, subtitle: o.subtitle, description: o.description,
          badge: o.badge, price: o.price, oldPrice: o.oldPrice, image: o.image,
          active: o.active, startsAt: o.startsAt, endsAt: o.endsAt
        };
      }),
      workHours: workHoursPayload()
    };
  }
  function persistCatalog() {
    var cat = currentCatalogPayload();
    if (apiConfigured()) {
      if (!state.adminToken) { adminSessionExpired(); return Promise.resolve(false); }
      return apiRequest({ action: 'admin-save-content', menu: cat.menu, offers: cat.offers, workHours: cat.workHours }).then(function (data) {
        var saved = data && data.catalog ? data.catalog : cat;
        applyCatalog(saved);
        saveJSON(LS.catalog, saved);
        state.catalogSig = JSON.stringify(saved);
        rerenderKeepScroll(['admin-manage', 'menu']);
        return true;
      }).catch(function (err) {
        if (err && (err.status === 401 || err.code === 'unauthorized')) adminSessionExpired();
        else toast(apiUserMessage(err, 'Не удалось сохранить изменения'));
        return false;
      });
    }
    applyCatalog(cat);
    saveJSON(LS.catalog, cat);
    state.catalogSig = JSON.stringify(cat);
    rerenderKeepScroll(['admin-manage', 'menu']);
    return Promise.resolve(true);
  }
  function loadCatalogFromApi() {
    if (!apiConfigured()) return;
    apiRequest({ action: 'catalog' }).then(function (data) {
      if (!data || !data.catalog) return;
      var sig = JSON.stringify(data.catalog);
      if (sig === state.catalogSig) return;
      applyCatalog(data.catalog);
      saveJSON(LS.catalog, data.catalog);
      state.catalogSig = sig;
      rerenderKeepScroll(['menu', 'cart', 'about', 'contacts']);
    }).catch(function () {});
  }

  /* ---------- заказы: номер, статусы, синхронизация ---------- */
  var STATUS = {
    new: { admin: 'Новый', client: 'Оформлен' },
    preparing: { admin: 'Готовится', client: 'Готовится' },
    ready: { admin: 'Готов', client: 'Готов к выдаче' },
    done: { admin: 'Выдан', client: 'Выдан' },
    canceled: { admin: 'Отменён', client: 'Отменён' }
  };
  var STATUS_ORDER = ['new', 'preparing', 'ready', 'done', 'canceled'];
  function orderStatus(o) {
    return o && STATUS[o.status] ? o.status : 'new';
  }
  function statusLabel(st, forAdmin) {
    var rec = STATUS[st] || STATUS.new;
    return forAdmin ? rec.admin : rec.client;
  }
  function dayKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function orderCodeFor(num, ts) {
    var d = new Date(ts || Date.now());
    var letter = 'ABCDEFG'[(d.getDay() + 6) % 7];
    var n = parseInt(num, 10) || 0;
    return letter + '-' + (n < 10 ? '00' : n < 100 ? '0' : '') + n;
  }
  function orderCode(o) {
    if (!o) return '—';
    if (o.code) return String(o.code);
    var n = parseInt(o.num, 10) || 0;
    if (n > 0) return orderCodeFor(n, o.createdAt);
    return '№' + (o.num == null ? '—' : o.num);
  }
  /* Сквозной номер в пределах дня: A-001, A-002… (буква зависит от дня недели) */
  function nextOrderSeq(now) {
    var today = dayKey(new Date(now));
    var stored = loadJSON(LS.seq, null);
    var n = 0;
    if (stored && typeof stored === 'object' && stored.date === today) {
      n = parseInt(stored.n, 10) || 0;
    } else if (typeof stored === 'number' || (typeof stored === 'string' && /^\d+$/.test(stored))) {
      n = parseInt(stored, 10) || 0; // старый формат счётчика — продолжаем сегодняшнюю нумерацию
    }
    n += 1;
    saveJSON(LS.seq, { date: today, n: n });
    return n;
  }
  function reloadOrders() {
    var raw = loadJSON(LS.orders, []);
    state.orders = Array.isArray(raw) ? raw.map(sanitizeOrder).filter(Boolean) : [];
    return state.orders;
  }
  function findOrder(id) {
    for (var i = 0; i < state.orders.length; i++) if (state.orders[i] && state.orders[i].id === id) return state.orders[i];
    return null;
  }
  function postWebhook(url, payload) {
    if (!url) return;
    try {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(function () {});
    } catch (e) {}
  }
  /* Запрос к общему API. Возвращает Promise; ошибки — с полями code/status/retryAfter. */
  /* Заказ и анкета не должны уйти дважды — их отправляем последовательно.
     Остальные действия (чтение, вход, статус, сохранение) идемпотентны:
     основной адрес запрашивается сразу, резервный — через 550 мс, если основной
     ещё не ответил; побеждает первый успешный ответ. */
  var SEQUENTIAL_ACTIONS = { 'create': 1, 'survey': 1 };
  function apiHeaders(opts) {
    // Заголовок Authorization не отправляем: Yandex Cloud Functions перехватывает
    // его для своей IAM-авторизации и отвечает 403. Токен передаём в теле (_auth).
    return { 'Content-Type': 'application/json' };
  }
  /* Токен дублируем в теле запроса (_auth): Yandex Cloud Functions вырезает
     заголовок Authorization из входящих HTTPS-запросов. */
  function apiBody(payload, opts) {
    if (!payload || typeof payload !== 'object') return JSON.stringify(payload);
    var out = Object.assign({}, payload);
    if (!opts.noAuth && state.adminToken) out._auth = state.adminToken;
    // Идентификатор браузера для сайта: по нему сервер считает скидку 100 ₽ на первый заказ.
    if (state.webId && (out.action === 'create' || out.action === 'survey' || out.action === 'welcome')) {
      out._webId = state.webId;
    }
    if (out === payload) return JSON.stringify(payload);
    return JSON.stringify(out);
  }
  function apiErrorFrom(res, data) {
    var err = new Error((data && data.error) || ('http_' + res.status));
    err.code = (data && data.error) || ('http_' + res.status);
    err.status = res.status;
    err.retryAfter = (data && data.retryAfter) || Number(res.headers.get('Retry-After')) || 0;
    return err;
  }
  function networkError() {
    var err = new TypeError('network_error');
    err.code = 'network_error';
    return err;
  }
  /* На нестабильной сети (РФ) один адрес может «зависнуть» на TLS-рукопожатии.
     Поэтому пробуем оба адреса с коротким таймаутом (3,5 с) и до 3 раундов:
     каждый раунд — свежие соединения, порядок адресов чередуется. */
  function staggeredApi(urls, payload, opts) {
    var MAX_ROUNDS = 3, ATTEMPT_TIMEOUT = 3500, STAGGER = 450;
    return new Promise(function (resolve, reject) {
      var finished = false, httpError = null, pending = 0, launched = 0, round = 0;
      var roundUrls = [];
      var controllers = [];
      var staggerTimer = null, retryTimer = null, graceTimer = null;
      function clearAllTimers() {
        if (staggerTimer) { clearTimeout(staggerTimer); staggerTimer = null; }
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
        if (graceTimer) { clearTimeout(graceTimer); graceTimer = null; }
      }
      function finishOk(data, url) {
        if (finished) return;
        finished = true;
        clearAllTimers();
        rememberApiUrl(url);
        controllers.forEach(function (c) { try { c.abort(); } catch (e) {} });
        resolve(data);
      }
      function finishErr() {
        if (finished) return;
        finished = true;
        clearAllTimers();
        reject(httpError || networkError());
      }
      function maybeRoundDone() {
        if (finished || pending > 0) return;
        if (launched < roundUrls.length) { launchNext(); return; }
        if (httpError) { finishErr(); return; }
        if (round >= MAX_ROUNDS) { finishErr(); return; }
        if (staggerTimer) { clearTimeout(staggerTimer); staggerTimer = null; }
        if (retryTimer) clearTimeout(retryTimer);
        retryTimer = setTimeout(function () { retryTimer = null; startRound(); }, 180);
      }
      function launchNext() {
        if (finished || launched >= roundUrls.length) return;
        var url = roundUrls[launched++];
        pending += 1;
        var controller = window.AbortController ? new AbortController() : null;
        if (controller) controllers.push(controller);
        var fetchOpts = { method: 'POST', headers: apiHeaders(opts), body: apiBody(payload, opts), cache: 'no-store' };
        if (controller) fetchOpts.signal = controller.signal;
        var timer = setTimeout(function () { if (controller) { try { controller.abort(); } catch (e) {} } }, ATTEMPT_TIMEOUT);
        var request;
        try {
          request = fetch(url, fetchOpts);
        } catch (e) {
          clearTimeout(timer);
          pending -= 1;
          maybeRoundDone();
          return;
        }
        Promise.resolve(request).then(function (res) {
          clearTimeout(timer);
          return res.json().catch(function () { return {}; }).then(function (data) {
            pending -= 1;
            if (finished) return;
            if (!res.ok || data.ok === false) {
              if (!httpError) {
                httpError = apiErrorFrom(res, data);
                // не ждём зависший второй адрес дольше 1,2 с, если сервер уже ответил ошибкой
                if (graceTimer) clearTimeout(graceTimer);
                graceTimer = setTimeout(function () { graceTimer = null; if (!finished) finishErr(); }, 1200);
              }
              maybeRoundDone();
              return;
            }
            finishOk(data, url);
          });
        }, function () {
          clearTimeout(timer);
          pending -= 1;
          if (finished) return;
          maybeRoundDone();
        });
      }
      function startRound() {
        if (finished) return;
        round += 1;
        if (round > MAX_ROUNDS) { finishErr(); return; }
        // в чётных раундах начинаем с другого адреса — шанс попасть на рабочий маршрут
        roundUrls = (urls.length > 1 && round % 2 === 0) ? urls.slice().reverse() : urls.slice();
        launched = 0;
        pending = 0;
        controllers = [];
        if (staggerTimer) { clearTimeout(staggerTimer); staggerTimer = null; }
        launchNext();
        if (roundUrls.length > 1) {
          staggerTimer = setTimeout(function () {
            staggerTimer = null;
            if (!finished && launched < roundUrls.length) launchNext();
          }, STAGGER);
        }
      }
      startRound();
    });
  }
  function apiRequest(payload, opts) {
    opts = opts || {};
    if (!apiConfigured()) return Promise.reject(Object.assign(new Error('no_api'), { code: 'no_api' }));
    var urls = apiOrderedUrls();
    var action = payload && payload.action;
    if (!SEQUENTIAL_ACTIONS[action]) return staggeredApi(urls, payload, opts);
    function tryUrl(idx) {
      if (idx >= urls.length) return Promise.reject(networkError());
      var url = urls[idx];
      var controller = null, timer = null;
      var fetchOpts = { method: 'POST', headers: apiHeaders(opts), body: apiBody(payload, opts), cache: 'no-store' };
      if (window.AbortController) {
        controller = new AbortController();
        fetchOpts.signal = controller.signal;
        var attemptTimeout = idx < urls.length - 1 ? 4500 : 15000;
        timer = setTimeout(function () { try { controller.abort(); } catch (e) {} }, attemptTimeout);
      }
      var request;
      try {
        request = fetch(url, fetchOpts);
      } catch (e) {
        if (timer) clearTimeout(timer);
        return tryUrl(idx + 1);
      }
      return Promise.resolve(request).then(function (res) {
        if (timer) clearTimeout(timer);
        rememberApiUrl(url);
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || data.ok === false) throw apiErrorFrom(res, data);
          return data;
        });
      }, function () {
        if (timer) clearTimeout(timer);
        return tryUrl(idx + 1);
      });
    }
    return tryUrl(0);
  }
  function rerenderKeepScroll(routes) {
    if (routes.indexOf(state.route.name) < 0) return;
    var activeId = document.activeElement && document.activeElement.id ? document.activeElement.id : '';
    var selStart = null, selEnd = null;
    if (activeId === 'admin-search') {
      try {
        selStart = document.activeElement.selectionStart;
        selEnd = document.activeElement.selectionEnd;
      } catch (e) {}
    }
    var st = view.scrollTop;
    render();
    view.scrollTop = st;
    if (activeId) {
      var el = document.getElementById(activeId);
      if (el && el.focus) {
        el.focus({ preventScroll: true });
        if (selStart != null && el.setSelectionRange) {
          try { el.setSelectionRange(selStart, selEnd); } catch (e) {}
        }
      }
    }
  }
  /* ---------- динамические объявления новых заказов ---------- */
  var adminAudioCtx = null;
  var pollTimer = null;
  var orderAudio = null;
  var speechVoices = [];
  function ensureOrderAudio() {
    if (orderAudio || !window.Audio) return orderAudio;
    try {
      orderAudio = new Audio('assets/sound/notify.wav');
      orderAudio.preload = 'auto';
      orderAudio.playsInline = true;
      orderAudio.setAttribute('playsinline', '');
      orderAudio.setAttribute('webkit-playsinline', '');
      orderAudio.load();
    } catch (e) { orderAudio = null; }
    return orderAudio;
  }
  try {
    if (window.speechSynthesis) {
      speechVoices = window.speechSynthesis.getVoices ? (window.speechSynthesis.getVoices() || []) : [];
      if (window.speechSynthesis.addEventListener) {
        window.speechSynthesis.addEventListener('voiceschanged', function () {
          try { speechVoices = window.speechSynthesis.getVoices() || speechVoices; } catch (e) {}
        });
      }
    }
  } catch (e) {}
  var lastAudioUnlockAt = 0;
  function unlockAudioElement() {
    var a = ensureOrderAudio();
    if (!a) return;
    var now = Date.now();
    if (now - lastAudioUnlockAt < 500) return;
    lastAudioUnlockAt = now;
    try {
      // Разблокировка без единого звука: элемент играет в беззвучном режиме
      // внутри жеста пользователя, затем ставится на паузу. Так на экране
      // заказа/входа не будет никаких «пиков» и коротких уведомлений.
      a.muted = true;
      a.volume = 0;
      try { a.currentTime = 0; } catch (e0) {}
      var p = a.play();
      function reset() {
        try { a.pause(); a.currentTime = 0; a.muted = false; a.volume = 1; } catch (e) {}
      }
      if (p && typeof p.then === 'function') {
        p.then(function () { setTimeout(reset, 60); }, function () { try { a.muted = false; a.volume = 1; } catch (e) {} });
      } else {
        setTimeout(reset, 60);
      }
    } catch (e) { try { a.muted = false; a.volume = 1; } catch (e2) {} }
  }
  function unlockAnnouncements() {
    unlockAudioElement();
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!adminAudioCtx) adminAudioCtx = new AC();
        if (adminAudioCtx.state === 'suspended') adminAudioCtx.resume();
        // короткий «тихий» буфер разблокирует звук в iOS/Safari и VK WebView
        try {
          var buf = adminAudioCtx.createBuffer(1, 1, 22050);
          var src = adminAudioCtx.createBufferSource();
          src.buffer = buf;
          src.connect(adminAudioCtx.destination);
          src.start(0);
        } catch (e2) {}
      }
    } catch (e) {}
    try { if (window.speechSynthesis && window.speechSynthesis.getVoices) speechVoices = window.speechSynthesis.getVoices() || speechVoices; } catch (e) {}
  }
  function playWebAudioChime() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!adminAudioCtx) adminAudioCtx = new AC();
    function ring() {
      if (!adminAudioCtx) return;
      var t0 = adminAudioCtx.currentTime + 0.02;
      // приятное восходящее арпеджио E-мажор (как в notify.wav)
      [659.25, 830.61, 987.77, 1318.51].forEach(function (freq, idx) {
        [1, 1.004].forEach(function (detune) {
          var osc = adminAudioCtx.createOscillator();
          var gain = adminAudioCtx.createGain();
          var start = t0 + idx * 0.14;
          osc.type = 'sine';
          osc.frequency.value = freq * detune;
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(detune === 1 ? 0.42 : 0.18, start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);
          osc.connect(gain);
          gain.connect(adminAudioCtx.destination);
          osc.start(start);
          osc.stop(start + 0.65);
        });
      });
    }
    try {
      if (adminAudioCtx.state === 'suspended') {
        var p = adminAudioCtx.resume();
        if (p && p.then) p.then(ring, function () { try { ring(); } catch (e) {} });
        else ring();
      } else ring();
    } catch (e) { try { ring(); } catch (e2) {} }
  }
  function playChime() {
    // основной путь на телефонах — обычный <audio> с готовым WAV-звонком
    // (работает в iOS/Android WebView после разблокировки жестом);
    // если браузер не дал воспроизвести файл — запасной вариант через Web Audio
    var a = ensureOrderAudio();
    if (a) {
      try {
        a.pause();
        a.muted = false;
        a.volume = 1;
        try { a.currentTime = 0; } catch (e0) {}
        var p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(function () {}, function () { try { playWebAudioChime(); } catch (e) {} });
        }
        return;
      } catch (e) {}
    }
    try { playWebAudioChime(); } catch (e) {}
  }
  function announceNewOrders(orders) {
    if (!orders || !orders.length) return;
    var codes = orders.map(orderCode);
    var text = orders.length === 1 ? ('Новый заказ ' + codes[0]) : ('Новые заказы: ' + codes.join(', '));
    toast(text);
    try { if (navigator.vibrate) navigator.vibrate([180, 80, 180]); } catch (e) {}
    if (!state.adminSound) return;
    try { playChime(); } catch (e) {}
    // голосовое объявление — если браузер поддерживает синтез речи
    try {
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        var u = new window.SpeechSynthesisUtterance(text);
        u.lang = 'ru-RU';
        u.rate = 1;
        u.pitch = 1;
        u.volume = 1;
        var voices = window.speechSynthesis.getVoices ? (window.speechSynthesis.getVoices() || []) : speechVoices;
        for (var i = 0; i < voices.length; i++) {
          if (voices[i].lang && voices[i].lang.toLowerCase().indexOf('ru') === 0) { u.voice = voices[i]; break; }
        }
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
    try { syncNewOrderRing(false); } catch (e) {}
  }
  /* Повторяющийся звуковой сигнал, пока есть непринятые заказы (статус «new»):
     играет каждые ~4 секунды, пока кассир не возьмёт заказ в работу
     или не отменит его; только на экране «Заказы» панели сотрудников. */
  var newOrderRingTimer = null;
  function hasPendingNewOrders() {
    var list = state.adminOrders || [];
    var fresh = state.adminFreshIds || {};
    for (var i = 0; i < list.length; i++) {
      if (list[i] && fresh[list[i].id] && orderStatus(list[i]) === 'new') return true;
    }
    return false;
  }
  function shouldRingNewOrders() {
    return !!(apiConfigured() && state.adminAuthed && state.adminToken && state.adminSound &&
      state.route.name === 'admin' && !document.hidden && state.adminOrdersLoaded && hasPendingNewOrders());
  }
  function stopNewOrderRing() {
    if (newOrderRingTimer) { clearTimeout(newOrderRingTimer); newOrderRingTimer = null; }
  }
  function scheduleNewOrderRing(delay) {
    stopNewOrderRing();
    if (!shouldRingNewOrders()) return;
    newOrderRingTimer = setTimeout(function tick() {
      newOrderRingTimer = null;
      if (!shouldRingNewOrders()) return;
      try { playChime(); } catch (e) {}
      try { if (navigator.vibrate) navigator.vibrate([180, 80, 180]); } catch (e) {}
      newOrderRingTimer = setTimeout(tick, 4000);
    }, delay || 4000);
  }
  function syncNewOrderRing(immediate) {
    if (!shouldRingNewOrders()) { stopNewOrderRing(); return; }
    if (immediate && !newOrderRingTimer) { try { playChime(); } catch (e) {} }
    if (!newOrderRingTimer) scheduleNewOrderRing(4000);
  }
  function stopPolling() {
    if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
  }
  /* Опрос по цепочке setTimeout: следующий запрос планируется после завершения
     предыдущего, поэтому медленный ответ не «съедает» следующие обновления. */
  function startPolling(name) {
    stopPolling();
    if (!apiConfigured()) return;
    function schedule(ms) {
      if (pollTimer) clearTimeout(pollTimer);
      pollTimer = setTimeout(tick, ms);
    }
    function tick() {
      pollTimer = null;
      if (document.hidden) return;
      if (name === 'admin') {
        if (state.route.name !== 'admin' || !state.adminAuthed || !state.adminToken) return;
        loadAdminState();
        schedule(3000);
      } else if (name === 'orders') {
        if (state.route.name !== 'orders') return;
        loadCustomerStatuses();
        schedule(8000);
      }
    }
    schedule(700);
  }
  function adminSessionExpired() {
    state.adminToken = '';
    state.adminRole = '';
    state.adminAuthed = false;
    state.adminOrders = [];
    state.adminSurveys = [];
    state.adminOrdersLoaded = false;
    state.adminLoading = false;
    state.adminDataSig = '';
    state.adminPendingStatus = {};
    state.adminFreshIds = {};
    stopNewOrderRing();
    stopPolling();
    adminSessionClear();
    if (state.route.name === 'admin' || state.route.name === 'admin-stats' || state.route.name === 'admin-surveys' || state.route.name === 'admin-manage') {
      if (state.toastTimer) { clearTimeout(state.toastTimer); state.toastTimer = null; }
      try { toastEl.classList.remove('is-visible'); } catch (e) {}
      render();
      view.scrollTop = 0;
    }
  }
  function adminOrderList() { return apiConfigured() ? state.adminOrders : state.orders; }
  function adminSurveyList() { return apiConfigured() ? state.adminSurveys : state.surveys; }
  function loadAdminState(opts) {
    opts = opts || {};
    if (!apiConfigured() || !state.adminToken) return Promise.resolve();
    if (state.adminLoading) return Promise.resolve();
    var reqToken = state.adminToken;
    state.adminLoading = true;
    return apiRequest({ action: 'admin-state' }).then(function (data) {
      if (state.adminToken !== reqToken) return;
      state.adminLoading = false;
      if (!data) return;
      var prev = {};
      var hadBaseline = state.adminOrdersLoaded;
      state.adminOrders.forEach(function (o) { if (o && o.id) prev[o.id] = true; });
      var orders = (Array.isArray(data.orders) ? data.orders : []).map(sanitizeOrder).filter(Boolean)
        .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      // не даём устаревшему ответу опроса перетереть только что выбранный статус
      var pendingStatus = state.adminPendingStatus || {};
      orders.forEach(function (o) { if (pendingStatus[o.id]) o.status = pendingStatus[o.id]; });
      var fresh = [];
      if (hadBaseline) {
        orders.forEach(function (o) {
          if (!prev[o.id] && orderStatus(o) === 'new') fresh.push(o);
        });
      }
      var surveys = (Array.isArray(data.surveys) ? data.surveys : []).map(sanitizeSurvey).filter(Boolean)
        .sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
      if (data.catalog) {
        applyCatalog(data.catalog);
        saveJSON(LS.catalog, data.catalog);
      }
      var sig = JSON.stringify([orders, surveys, data.catalog || null]);
      var changed = !hadBaseline || sig !== state.adminDataSig || opts.force;
      if (!hadBaseline) state.adminFreshIds = {};
      state.adminOrders = orders;
      state.adminOrdersLoaded = true;
      state.adminSurveys = surveys;
      state.adminDataSig = sig;
      if (changed) rerenderKeepScroll(['admin', 'admin-stats', 'admin-surveys', 'admin-manage']);
      // звук и всплывающее объявление — только на экране заказов панели,
      // не на экране ввода кода, не в статистике/управлении и не в других разделах.
      // Старые заказы, загруженные при открытии панели, не озвучиваем и не «звоним» по ним:
      // сигнал повторяется только по заказам, которые пришли уже при открытой панели.
      var onAdminScreen = state.route.name === 'admin' && state.adminAuthed && state.adminToken === reqToken && !document.hidden;
      if (fresh.length && onAdminScreen) {
        state.adminFreshIds = state.adminFreshIds || {};
        fresh.forEach(function (o) { state.adminFreshIds[o.id] = true; });
        announceNewOrders(fresh);
      } else if (onAdminScreen) {
        syncNewOrderRing(false);
      } else {
        stopNewOrderRing();
      }
    }).catch(function (err) {
      if (state.adminToken !== reqToken) return;
      state.adminLoading = false;
      if (err && (err.status === 401 || err.code === 'unauthorized')) adminSessionExpired();
    });
  }
  /* Статусы только для заказов этого устройства (id + код), без чужих ПДн. */
  function loadCustomerStatuses() {
    if (!apiConfigured()) return;
    var pairs = state.orders.filter(function (o) { return o && o.id && o.code; }).slice(0, 30)
      .map(function (o) { return { id: o.id, code: o.code }; });
    if (!pairs.length) return;
    apiRequest({ action: 'statuses', orders: pairs }).then(function (data) {
      var map = {};
      (data && Array.isArray(data.statuses) ? data.statuses : []).forEach(function (s) {
        if (s && s.id) map[s.id] = s;
      });
      var changed = false;
      state.orders.forEach(function (o) {
        var s = map[o.id];
        if (!s) return;
        if (s.status && STATUS[s.status] && o.status !== s.status) {
          o.status = s.status;
          changed = true;
        }
        var u = Number(s.updatedAt);
        if (isFinite(u) && u > 0) o.updatedAt = u;
      });
      if (changed) {
        saveJSON(LS.orders, state.orders);
        rerenderKeepScroll(['orders']);
      }
    }).catch(function () {});
  }
  function syncRouteData() {
    var name = state.route.name;
    stopNewOrderRing();
    if (name !== 'admin') state.adminFreshIds = {};
    if (name === 'menu' || name === 'home' || name === 'cart' || name === 'about' || name === 'contacts') {
      loadCatalogFromApi();
    }
    if (name === 'home' || name === 'menu' || name === 'cart' || name === 'profile' || name === 'item') {
      loadWelcomeStatus();
    }
    if (name === 'orders') {
      loadCustomerStatuses();
      startPolling('orders');
    } else if (name === 'admin') {
      vkAllowMessages();
      if (apiConfigured()) {
        if (state.adminToken) {
          loadAdminState();
          startPolling('admin');
        }
      } else {
        reloadOrders();
        reloadSurveys();
        stopPolling();
      }
    } else if (name === 'admin-stats' || name === 'admin-surveys' || name === 'admin-manage') {
      if (state.adminRole === 'admin') {
        if (apiConfigured()) {
          if (state.adminToken) loadAdminState();
        } else {
          reloadOrders();
          reloadSurveys();
        }
      }
      stopPolling();
    } else {
      stopPolling();
    }
  }

  function reloadSurveys() {
    var raw = loadJSON(LS.surveys, []);
    state.surveys = Array.isArray(raw) ? raw.map(sanitizeSurvey).filter(Boolean) : [];
    return state.surveys;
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
    close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    phone: '<path d="M6.8 4.2h2.9l1.4 3.9-2 1.5a11.5 11.5 0 0 0 5.3 5.3l1.5-2 3.9 1.4v2.9a1.6 1.6 0 0 1-1.8 1.6C10.4 18.1 5.9 13.6 5.2 6a1.6 1.6 0 0 1 1.6-1.8Z"/>',
    star: '<path d="m12 3.8 2.55 5.16 5.7.83-4.13 4.02.98 5.68L12 16.8l-5.1 2.69.98-5.68L3.75 9.8l5.7-.83L12 3.8Z"/>',
    chat: '<path d="M4.5 5.2h15v10.6h-7.3L7 19.6v-3.8H4.5V5.2Z"/><path d="M8.5 9.2h7M8.5 12.3h4.5"/>',
    list: '<path d="M9 6.5h10.5M9 12h10.5M9 17.5h10.5"/><circle cx="4.8" cy="6.5" r="1" fill="currentColor" stroke="none"/><circle cx="4.8" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.8" cy="17.5" r="1" fill="currentColor" stroke="none"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    receipt: '<path d="M6.2 3.8h11.6v16.4l-2.3-1.5-1.75 1.5L12 18.7l-1.75 1.5-1.75-1.5-2.3 1.5V3.8Z"/><path d="M9.2 8.4h5.6M9.2 11.8h5.6M9.2 15.2h3.6"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.8v4.4h-4.4"/>',
    snow: '<path d="M12 2.8v18.4"/><path d="M4.1 7.4 19.9 16.6"/><path d="M19.9 7.4 4.1 16.6"/><path d="m9.4 4.4 2.6 2.4 2.6-2.4"/><path d="m9.4 19.6 2.6-2.4 2.6 2.4"/><path d="m5 10.3 3.1-.7-.7-3.1"/><path d="m19 13.7-3.1.7.7 3.1"/><path d="m19 10.3-3.1-.7.7-3.1"/><path d="m5 13.7 3.1.7-.7 3.1"/>',
    edit: '<path d="M4.5 19.5h4l10.2-10.2a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L4.5 15.5v4Z"/><path d="m13.5 6.5 4 4"/>'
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
  function promoDiscountForPrices(prices) {
    var sorted = prices.slice().sort(function (a, b) { return a - b; });
    var freeCount = Math.floor(sorted.length / 3);
    var discount = 0;
    for (var i = 0; i < freeCount; i++) discount += sorted[i];
    return discount;
  }
  function welcomeEligible() {
    if (apiConfigured()) return !!(state.welcome && state.welcome.eligible);
    return !loadJSON(LS.welcome, false);
  }
  function welcomeAmount() {
    var a = Number(state.welcome && state.welcome.amount);
    return isFinite(a) && a > 0 ? Math.min(100, a) : 100;
  }
  function loadWelcomeStatus() {
    if (!apiConfigured() || !state.webId) return;
    if (state.welcome && state.welcome.loaded && Date.now() - (state.welcome.checkedAt || 0) < 15000) return;
    apiRequest({ action: 'welcome' }).then(function (data) {
      var w = data && data.welcome;
      if (!w) return;
      state.welcome = { eligible: !!w.eligible, amount: Number(w.amount) || 100, loaded: true, checkedAt: Date.now() };
      rerenderKeepScroll(['home', 'menu', 'cart', 'profile', 'item']);
    }).catch(function () {});
  }
  function welcomeBannerHTML() {
    if (!welcomeEligible()) return '';
    return '<div class="welcome-banner" role="note">' +
      '<span class="welcome-banner-ico" aria-hidden="true">' + icon('star') + '</span>' +
      '<span class="welcome-banner-text"><b>Скидка 100 ₽ на первый заказ</b><small>Применится автоматически в корзине</small></span>' +
    '</div>';
  }
  function totals() {
    var lines = cartLines();
    var subtotal = 0;
    var burgerCount = 0;
    var chickenCount = 0;
    lines.forEach(function (l) {
      subtotal += l.sum;
      if (l.item && l.item.cat === 'burgers') {
        burgerCount += l.qty;
        if (l.item.id === 'chickenburger') chickenCount += l.qty;
      }
    });
    // Акция 3=2: в каждом наборе из 3 бургеров обязателен Чикенбургер — он и бесплатный
    var chicken = CAFE.getItem('chickenburger');
    var chickenPrice = chicken && chicken.price ? chicken.price : 100;
    var sets = Math.floor(burgerCount / 3);
    var freeBurgers = Math.min(sets, chickenCount);
    var discount = freeBurgers * chickenPrice;
    var missingChicken = Math.max(0, sets - freeBurgers);
    var canWelcome = welcomeEligible();
    var welcome = canWelcome ? Math.min(welcomeAmount(), Math.max(0, subtotal - discount)) : 0;
    var total = Math.max(0, subtotal - discount - welcome);
    return {
      lines: lines, subtotal: subtotal, discount: discount, welcome: welcome, welcomeEligible: canWelcome,
      total: total, freeBurgers: freeBurgers, missingChicken: missingChicken
    };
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
    if (!p || typeof p !== 'object') return { mode: 'asap', slot: '', day: '' };
    if (p.mode === 'slot' && p.slot) {
      var day = typeof p.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.day.trim()) ? p.day.trim() : '';
      return { mode: 'slot', slot: String(p.slot), day: day };
    }
    return { mode: 'asap', slot: '', day: '' };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function minsToHHMM(m) { return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60); }
  /* Время кафе — Кострома (МСК, UTC+3), независимо от часового пояса устройства. */
  function moscowNowParts(now) {
    var ms = (now && typeof now.getTime === 'function' ? now.getTime() : Date.now()) + 3 * 60 * 60 * 1000;
    var d = new Date(ms);
    return {
      weekday: d.getUTCDay(),
      minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
      y: d.getUTCFullYear(), m: d.getUTCMonth(), day: d.getUTCDate()
    };
  }
  function moscowDayOffset(now, offset) {
    var p = moscowNowParts(now);
    var d = new Date(Date.UTC(p.y, p.m, p.day + offset));
    return {
      offset: offset,
      weekday: d.getUTCDay(),
      dateKey: d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate())
    };
  }
  function workStatus(now) {
    var p = moscowNowParts(now);
    var sched = getWorkHours();
    var today = sched[p.weekday];
    if (today) {
      var om = hhmmToMin(today.open), cm = hhmmToMin(today.close);
      if (om >= 0 && cm > om && p.minutes >= om && p.minutes < cm) {
        return { open: true, canAsap: p.minutes + 15 <= cm, entry: today, closeAt: today.close, text: 'Сейчас открыто · до ' + today.close };
      }
    }
    var nextOffset = -1, nextEntry = null;
    for (var d = 0; d <= 7; d++) {
      var dt = moscowDayOffset(now, d);
      var ent = sched[dt.weekday];
      if (!ent) continue;
      var om2 = hhmmToMin(ent.open), cm2 = hhmmToMin(ent.close);
      if (om2 < 0 || cm2 <= om2) continue;
      if (d === 0) {
        if (p.minutes < om2) { nextOffset = 0; nextEntry = ent; break; }
      } else {
        nextOffset = d; nextEntry = ent; break;
      }
    }
    if (!nextEntry) return { open: false, canAsap: false, entry: null, text: 'Сейчас закрыто' };
    var target = moscowDayOffset(now, nextOffset);
    var when = nextOffset === 0 ? 'сегодня' : nextOffset === 1 ? 'завтра' : DAY_NAMES_PREP[target.weekday];
    var atText = nextOffset <= 1 ? (when + ' в ' + nextEntry.open) : (when + ', ' + nextEntry.open);
    return { open: false, canAsap: false, entry: nextEntry, nextOffset: nextOffset, text: 'Сейчас закрыто · откроемся ' + atText };
  }
  function buildSlots(now) {
    now = now || new Date();
    var step = 15, lead = 30;
    var sched = getWorkHours();
    var p = moscowNowParts(now);
    function slotsFor(offset, entry) {
      var om = hhmmToMin(entry.open), cm = hhmmToMin(entry.close);
      if (om < 0 || cm <= om) return [];
      var start = offset === 0 ? Math.ceil((p.minutes + lead) / step) * step : om;
      var from = Math.max(start, om);
      var out = [];
      var dayInfo = moscowDayOffset(now, offset);
      for (var m = from; m <= cm - step; m += step) {
        out.push({
          value: minsToHHMM(m), label: minsToHHMM(m),
          dayOffset: offset, day: offset === 0 ? 'today' : (offset === 1 ? 'tomorrow' : 'later'),
          date: dayInfo.dateKey, weekday: dayInfo.weekday
        });
      }
      return out;
    }
    if (sched[p.weekday]) {
      var todaySlots = slotsFor(0, sched[p.weekday]);
      if (todaySlots.length) return todaySlots;
    }
    for (var d = 1; d <= 7; d++) {
      var wd = (p.weekday + d) % 7;
      if (!sched[wd]) continue;
      var nextSlots = slotsFor(d, sched[wd]);
      if (nextSlots.length) return nextSlots;
    }
    return [];
  }
  function slotPickupInfo(s, slots) {
    var dayWord = s.dayOffset === 0 ? 'сегодня' : s.dayOffset === 1 ? 'завтра' : DAY_NAMES_PREP[s.weekday];
    var dayCap = s.dayOffset === 0 ? 'Сегодня' : s.dayOffset === 1 ? 'Завтра' : DAY_NAMES_CAP_PREP[s.weekday];
    return {
      mode: 'slot', slot: s.value, day: s.date, dayOffset: s.dayOffset, weekday: s.weekday,
      dayWord: dayWord, dayCap: dayCap, slots: slots, time: s.value,
      label: dayWord + ', ' + s.value
    };
  }
  function pickupInfo() {
    var slots = buildSlots();
    var p = normalizePickup(state.pickup);
    var ws = workStatus();
    if (p.mode === 'slot') {
      for (var i = 0; i < slots.length; i++) {
        var s = slots[i];
        if (s.value === p.slot && (!p.day || s.date === p.day)) return slotPickupInfo(s, slots);
      }
    }
    // «Заберу сразу» доступен только в рабочие часы; вне их предлагаем ближайший слот.
    if (ws.canAsap) {
      return { mode: 'asap', slot: '', day: '', dayOffset: 0, slots: slots, time: '', label: 'примерно через 15 минут' };
    }
    if (slots.length) return slotPickupInfo(slots[0], slots);
    return { mode: 'asap', slot: '', day: '', dayOffset: 0, slots: slots, time: '', label: 'примерно через 15 минут' };
  }
  function pickupOrderInfo() {
    var info = pickupInfo();
    var isSlot = info.mode === 'slot';
    return {
      mode: info.mode,
      slot: info.slot,
      day: isSlot ? info.day : '',
      label: isSlot ? info.label : 'примерно через 15 минут',
      title: isSlot ? info.dayCap + ', ' + info.slot : 'Самовывоз сейчас, примерно через 15 минут',
      sheet: isSlot ? info.label : 'сегодня, примерно через 15 минут'
    };
  }
  function orderClosedNoticeHTML() {
    var ws = workStatus();
    if (ws.open) {
      return '<div class="hours-note hours-note--open" role="status"><span class="hours-dot" aria-hidden="true"></span><span>' + esc(ws.text) + ' · заказы принимаются</span></div>';
    }
    return '<div class="hours-note hours-note--closed" role="status"><span class="hours-dot" aria-hidden="true"></span><span>' + esc(ws.text) + '. Заказ можно оформить уже сейчас — забрать его можно будет в рабочее время: ' + esc(scheduleSummaryText()) + '.</span></div>';
  }

  /* ---------- рекомендации «добавить к заказу» ---------- */
  var POPULAR_IDS = ['latte', 'cappuccino', 'americano', 'espresso', 'hotchocolate', 'smoothie-mango', 'smoothie-strawberry', 'milkshake', 'tea-pot', 'bubble-taro', 'bubble-tiffany', 'bubble-pink', 'bubble-coffee', 'bubble-bounty', 'cheesecake', 'berliner', 'donut', 'cookie', 'burger-beef', 'burger-chicken', 'chickenburger', 'caesar', 'pelmeni', 'roti-ham', 'hotdog-french', 'hotdog-danish', 'sandwich-ham-cheese', 'pizza-pepperoni', 'pizza-four-cheese', 'pizza-carbonara', 'pizza-margherita'];
  function getSuggestions(anchorItem, limit) {
    limit = limit || 4;
    var inCart = {};
    var hasDessert = false;
    state.cart.forEach(function (l) {
      inCart[l.id] = true;
      var it = CAFE.getItem(l.id);
      if (it && it.cat === 'desserts') hasDessert = true;
    });
    var catOrder;
    if (anchorItem) {
      catOrder = anchorItem.cat === 'desserts'
        ? ['coffee', 'drinks', 'bubble', 'food', 'burgers', 'pizza', 'desserts']
        : ['desserts', 'coffee', 'drinks', 'bubble', 'food', 'burgers', 'pizza'];
    } else if (hasDessert) {
      catOrder = ['coffee', 'drinks', 'bubble', 'food', 'burgers', 'pizza', 'desserts'];
    } else {
      catOrder = ['desserts', 'coffee', 'drinks', 'bubble', 'food', 'burgers', 'pizza'];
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
          '<img class="upsell-img" src="' + esc(imageUrl(item.thumb || item.img, 'thumb')) + '" width="132" height="96" alt="" loading="lazy" decoding="async">' +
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
    var ws = workStatus();
    var slots = info.slots;
    var hasSlots = slots.length > 0;
    var allLater = hasSlots && slots[0].dayOffset > 0;
    var chips = slots.map(function (s) {
      var sel = info.mode === 'slot' && info.slot === s.value && info.day === s.date;
      return '<button type="button" class="slot-chip" data-action="pickup-slot" data-slot="' + esc(s.value) + '" data-day="' + esc(s.date) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' + esc(s.label) + '</button>';
    }).join('');
    var laterMain, laterSub;
    if (info.mode === 'slot') {
      if (info.dayOffset === 0) { laterMain = 'Заберу в ' + esc(info.time); laterSub = 'сегодня'; }
      else if (info.dayOffset === 1) { laterMain = 'Заберу завтра в ' + esc(info.time); laterSub = 'завтра'; }
      else { laterMain = 'Заберу ' + esc(info.dayWord) + ', ' + esc(info.time); laterSub = esc(info.dayWord); }
    } else {
      laterMain = 'Заберу ко времени';
      laterSub = 'выбрать время';
    }
    var note = 'Выберите удобное время:';
    if (allLater) {
      var s0 = slots[0];
      var when = s0.dayOffset === 1 ? 'завтра' : DAY_NAMES_PREP[s0.weekday];
      note = 'Сегодня уже не успеем — ближайшее время ' + when + ':';
    } else if (!ws.open) {
      note = 'Сейчас кафе закрыто — выберите время самовывоза:';
    }
    var asapSub = ws.canAsap ? 'примерно 15 минут' : (ws.open ? 'не успеем до закрытия' : 'сейчас закрыто');
    return '' +
      '<section class="pickup" aria-label="Когда забрать заказ">' +
        '<h2 class="pickup-title">Когда забрать</h2>' +
        '<div class="pickup-modes">' +
          '<button type="button" class="pickup-mode" data-action="pickup-asap" aria-pressed="' + (info.mode === 'asap' ? 'true' : 'false') + '"' + (ws.canAsap ? '' : ' disabled') + '>' +
            '<span class="pickup-mode-main">Заберу сразу</span>' +
            '<span class="pickup-mode-sub">' + asapSub + '</span>' +
          '</button>' +
          '<button type="button" class="pickup-mode" data-action="pickup-later" aria-pressed="' + (info.mode === 'slot' ? 'true' : 'false') + '"' + (hasSlots ? '' : ' disabled') + '>' +
            '<span class="pickup-mode-main">' + laterMain + '</span>' +
            '<span class="pickup-mode-sub">' + laterSub + '</span>' +
          '</button>' +
        '</div>' +
        (!hasSlots
          ? '<p class="slots-note">Сейчас нет доступного времени для самовывоза.</p>'
          : (info.mode === 'slot'
            ? '<div class="slots-wrap">' +
                '<p class="slots-note">' + esc(note) + '</p>' +
                '<div class="slots" role="group" aria-label="Время самовывоза">' + chips + '</div>' +
              '</div>'
            : '')) +
      '</section>';
  }

  /* ---------- VK Bridge ---------- */
  /* Разрешение на уведомления запрашиваем только по явному действию пользователя
     (переключатель в профиле), а не при первом запуске — п. 2.6.3, 2.7.3 правил VK. */
  function vkAllowNotifications() {
    if (!window.vkBridge || !state.inVK) return;
    try {
      var p = window.vkBridge.send('VKWebAppAllowNotifications');
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function vkDenyNotifications() {
    if (!window.vkBridge || !state.inVK) return;
    try {
      var p = window.vkBridge.send('VKWebAppDenyNotifications');
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function vkAllowMessages() {
    if (!window.vkBridge || !state.inVK || !CFG.vkGroupId) return;
    var gid = parseInt(CFG.vkGroupId, 10);
    if (!gid) return;
    try {
      var p = window.vkBridge.send('VKWebAppAllowMessagesFromGroup', { group_id: gid });
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function stopAdminAudio() {
    try { stopNewOrderRing(); } catch (e) {}
    try { if (orderAudio) orderAudio.pause(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function launchParamsToQuery(lp) {
    if (!lp || typeof lp !== 'object') return '';
    var parts = [];
    Object.keys(lp).forEach(function (k) {
      if (k.indexOf('vk_') === 0 && lp[k] !== undefined && lp[k] !== null) {
        parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(lp[k])));
      }
    });
    if (lp.sign) parts.push('sign=' + encodeURIComponent(String(lp.sign)));
    return parts.join('&');
  }
  async function initVK() {
    if (!window.vkBridge) return;
    try {
      await window.vkBridge.send('VKWebAppInit');
      state.inVK = true;
    } catch (e) {
      state.inVK = false;
      return;
    }
    try {
      if (typeof window.vkBridge.subscribe === 'function') {
        window.vkBridge.subscribe(function (e) {
          var t = e && e.detail && e.detail.type;
          if (t === 'VKWebAppViewHide') stopAdminAudio();
        });
      }
    } catch (e) {}
    if (state.route.name === 'admin') vkAllowMessages();
    // Параметры запуска: из location.search или через VK Bridge.
    try {
      var lp = await window.vkBridge.send('VKWebAppGetLaunchParams');
      if (!state.launchQuery) state.launchQuery = launchParamsToQuery(lp);
      // Переход по ссылке vk.com/app54970587#admin=1 из VK-сообщения: параметры после #
      // ВК передаёт в launch-параметре hash — открываем сразу панель сотрудников.
      if (state.route.name === 'home' || !state.route.name) {
        var lh = String(lp && lp.hash || '').replace(/^#/, '');
        if (lh && (/(?:^|[#&?])admin=1(?:$|&)/.test(lh) || /^(?:\/)?admin(?:\?|$)/.test(lh) || lh === 'admin=1')) {
          location.hash = '#/admin';
        }
      }
    } catch (e) {}
    loadWelcomeStatus();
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
  var KNOWN = ['home', 'menu', 'item', 'cart', 'about', 'contacts', 'profile', 'orders', 'reviews', 'survey', 'admin', 'admin-stats', 'admin-surveys', 'admin-manage'];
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
    if (!hash || location.hash === hash) return;
    var st = history.state;
    var depth = st && st.cafeApp ? (st.depth || 0) + 1 : 1;
    try {
      history.pushState({ cafeApp: true, depth: depth }, '', hash);
      handleRouteChange();
    } catch (e) {
      location.hash = hash;
    }
  }
  function goBack(fallback) {
    var st = history.state;
    if (st && st.cafeApp && st.depth > 0) history.back();
    else navigate(fallback || '#/home');
  }
  function replaceUrl(hash) {
    try { history.replaceState(history.state, '', hash); } catch (e) {}
    state.renderedHash = location.hash;
  }

  /* ---------- экраны ---------- */
  function topbar(opts) {
    var left = opts.back === false
      ? '<span></span>'
      : '<button type="button" class="icon-btn" data-back data-fallback="' + esc(opts.fallback || '#/home') + '" aria-label="Назад">' + icon('back') + '</button>';
    var right = opts.right || '<span></span>';
    return '<header class="topbar' + (opts.left ? ' topbar--left' : '') + (opts.compact ? ' topbar--compact' : '') + '">' + left +
      '<h1 class="topbar-title">' + esc(opts.title) + '</h1>' + right + '</header>';
  }

  function homeSnowHTML() {
    var out = '<div class="home-snow" aria-hidden="true">';
    for (var i = 0; i < 30; i++) {
      var left = (i * 37 + 7) % 100;
      var size = i % 5 === 0 ? 22 : (i % 4 === 0 ? 16 : (i % 3 === 0 ? 11 : 7));
      var dur = 9 + (i * 7) % 12;
      var delay = -((i * 13) % 19);
      var drift = ((i * 17) % 90) - 45;
      var op = i % 4 === 0 ? 0.85 : (i % 3 === 0 ? 0.62 : 0.42);
      var spin = (i % 2 ? 1 : -1) * (120 + (i * 23) % 220);
      var style = 'left:' + left + '%;width:' + size + 'px;height:' + size + 'px;--dur:' + dur + 's;--delay:' + delay + 's;--drift:' + drift + 'px;--op:' + op + ';--spin:' + spin + 'deg;';
      if (i % 3 === 0) out += '<span class="home-snowflake home-snowflake--flake" style="' + style + '">' + icon('snow') + '</span>';
      else out += '<span class="home-snowflake home-snowflake--dot" style="' + style + '"></span>';
    }
    return out + '</div>';
  }
  function homeHTML() {
    var ws = workStatus();
    return '' +
      '<div class="screen screen--home">' +
        '<div class="home-bg" aria-hidden="true"></div>' +
        '<div class="home-steam" aria-hidden="true"></div>' +
        homeSnowHTML() +
        '<div class="home-top">' +
          '<button type="button" class="glass-btn" data-nav="#/profile" aria-label="Мой профиль">' + icon('user') + '</button>' +
        '</div>' +
        '<div class="home-brand">' +
          '<img class="home-logo" src="assets/img/logo.webp" width="136" height="136" alt="Логотип кофейни «Кофе и десерты»" fetchpriority="high">' +
          '<h1 class="home-title">Кофе<br>и Десерты</h1>' +
          '<p class="home-sub">Уютная кофейня рядом с вами ' + icon('heart') + '</p>' +
          welcomeBannerHTML() +
        '</div>' +
        '<a class="btn btn-cream btn-arrow home-cta" href="#/menu">Перейти в меню ' + icon('arrow') + '</a>' +
        '<div class="home-extra">' +
          '<div class="home-facts">' +
            '<div class="home-fact"><span>Самовывоз</span><b>' + esc(CFG.city + ', ' + CFG.address) + '</b></div>' +
            '<div class="home-fact"><span>Режим работы</span><b>' + esc(ws.text) + '</b></div>' +
            '<div class="home-fact"><span>Заказ онлайн</span><b>Без очереди · оплата при получении</b></div>' +
          '</div>' +
          '<div class="home-extra-links">' +
            '<a href="#/contacts">Как добраться</a>' +
            '<a href="' + esc(CFG.vk) + '" target="_blank" rel="noopener noreferrer">Мы во ВКонтакте</a>' +
            '<a href="legal/terms.html" target="_blank" rel="noopener noreferrer">Пользовательское соглашение</a>' +
            '<a href="legal/privacy.html" target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function dishCardHTML(item, index) {
    var inCart = qtyOf(item.id) > 0;
    return '' +
      '<article class="dish" style="--i:' + (index || 0) + '">' +
        '<a class="dish-link" href="#/item/' + encodeURIComponent(item.id) + '" aria-label="' + esc(item.name) + ', ' + esc(money(item.price)) + ' — подробнее">' +
          '<img class="dish-img" src="' + esc(imageUrl(item.thumb || item.img, 'thumb')) + '" width="80" height="80" alt="" loading="lazy" decoding="async">' +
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
        if (it.hidden) return false;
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

  function offerCardHTML(o, clickable) {
    var kind = o.type === 'seasonal' ? 'Сезонное' : 'Акция';
    var hasImg = !!o.image;
    var isPromo3 = !!clickable && o.id === 'offer-3for2';
    var priceRow = '';
    if (o.price > 0) {
      priceRow = '<div class="offer-prices">' +
        '<span class="offer-price">' + esc(money(o.price)) + '</span>' +
        (o.oldPrice > o.price ? '<span class="offer-old">' + esc(money(o.oldPrice)) + '</span>' : '') +
      '</div>';
    }
    return '' +
      '<article class="offer-card offer-card--' + (o.type === 'seasonal' ? 'seasonal' : 'promo') + (isPromo3 ? ' offer-card--clickable' : '') + '"' +
        (isPromo3 ? ' data-action="open-promo" role="button" tabindex="0" aria-label="' + esc(o.title) + ' — выбрать бургеры"' : '') + '>' +
        (hasImg ? '<img class="offer-img" src="' + esc(imageUrl(o.image, 'wide')) + '" width="260" height="104" alt="" loading="lazy" decoding="async">' : '') +
        '<div class="offer-body">' +
          '<div class="offer-top">' +
            '<span class="offer-kind">' + esc(kind) + '</span>' +
            (o.badge ? '<span class="offer-badge">' + esc(o.badge) + '</span>' : '') +
          '</div>' +
          '<h3 class="offer-title">' + esc(o.title) + '</h3>' +
          (o.subtitle ? '<p class="offer-sub">' + esc(o.subtitle) + '</p>' : '') +
          (o.description ? '<p class="offer-desc">' + esc(o.description) + '</p>' : '') +
          priceRow +
          (isPromo3 ? '<span class="offer-cta">Собрать набор 3=2 ' + icon('arrow') + '</span>' : '') +
        '</div>' +
      '</article>';
  }
  function offersHTML() {
    var list = activeOffers();
    if (!list.length) return '';
    return '' +
      '<section class="offers" aria-label="Акции и сезонные предложения">' +
        '<div class="offers-head"><h2 class="offers-title">Акции и сезонные предложения</h2></div>' +
        '<div class="offers-row">' + list.map(function (o) { return offerCardHTML(o, true); }).join('') + '</div>' +
      '</section>';
  }
  function promoBurgerItems() {
    return (CAFE.data.items || []).filter(function (it) { return it && it.cat === 'burgers' && !it.hidden; });
  }
  function openPromoSheet() {
    var burgers = promoBurgerItems();
    var pick = (Array.isArray(state.promoPick) ? state.promoPick : []).filter(function (id) {
      return burgers.some(function (b) { return b.id === id; });
    }).slice(0, 3);
    state.promoPick = pick;
    var counts = {};
    pick.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
    var prices = pick.map(function (id) { var b = CAFE.getItem(id); return b ? b.price : 0; });
    var subtotal = prices.reduce(function (sum, p) { return sum + p; }, 0);
    var chickenItem = CAFE.getItem('chickenburger');
    var chickenPrice = chickenItem && chickenItem.price ? chickenItem.price : 100;
    var full = pick.length >= 3;
    var hasChicken = pick.indexOf('chickenburger') >= 0;
    // Чикенбургер обязателен в наборе — без него скидки нет
    var needChicken = !full && !hasChicken && pick.length === 2;
    var valid = full && hasChicken;
    var discount = valid ? chickenPrice : 0;
    var canWelcome = welcomeEligible();
    var welcome = canWelcome ? Math.min(welcomeAmount(), Math.max(0, subtotal - discount)) : 0;
    var total = Math.max(0, subtotal - discount - welcome);
    var buttons = burgers.map(function (b) {
      var c = counts[b.id] || 0;
      var isChicken = b.id === 'chickenburger';
      var blocked = full || (needChicken && !isChicken);
      return '<button type="button" class="promo-burger' + (c ? ' is-picked' : '') + (needChicken && isChicken ? ' is-required' : '') + '" data-action="promo-add-burger" data-id="' + esc(b.id) + '"' + (blocked ? ' disabled' : '') + '>' +
        '<img src="' + esc(imageUrl(b.thumb || b.img, 'thumb')) + '" width="52" height="52" alt="" loading="lazy" decoding="async">' +
        '<span class="promo-burger-text"><span class="promo-burger-name">' + esc(b.name) + '</span><span class="promo-burger-price">' + esc(money(b.price)) + (isChicken ? ' · обязателен' : '') + '</span></span>' +
        (c ? '<span class="promo-burger-count">×' + c + '</span>' : '<span class="promo-burger-plus">' + icon('plus') + '</span>') +
      '</button>';
    }).join('');
    var slots = '';
    for (var i = 0; i < 3; i++) {
      if (pick[i]) {
        var bi = CAFE.getItem(pick[i]);
        slots += '<button type="button" class="promo-slot promo-slot--filled" data-action="promo-remove-burger" data-index="' + i + '" aria-label="Убрать ' + esc(bi ? bi.name : 'бургер') + '">' +
          '<span>' + esc(bi ? bi.name : '') + '</span><span class="promo-slot-x">' + icon('close') + '</span></button>';
      } else {
        slots += '<span class="promo-slot promo-slot--empty">Бургер ' + (i + 1) + '</span>';
      }
    }
    var summary;
    if (pick.length) {
      summary = '<div class="promo-summary">' +
        '<div class="promo-sum-row"><span>Сумма</span><span>' + esc(money(subtotal)) + '</span></div>' +
        (discount > 0
          ? '<div class="promo-sum-row promo-sum-row--discount"><span>Скидка 3=2 (Чикенбургер бесплатно)</span><span>−' + esc(money(discount)) + '</span></div>' +
            (welcome > 0 ? '<div class="promo-sum-row promo-sum-row--discount"><span>Скидка за первый заказ</span><span>−' + esc(money(welcome)) + '</span></div>' : '') +
            '<div class="promo-sum-row promo-sum-row--total"><span>Итого</span><strong>' + esc(money(total)) + '</strong></div>'
          : needChicken
            ? '<div class="promo-hint">Остался Чикенбургер — он бесплатно.</div>'
            : '<div class="promo-hint">Добавьте ещё ' + (3 - pick.length) + ' ' + plural(3 - pick.length, 'бургер', 'бургера', 'бургеров') + ' — третий Чикенбургер бесплатно.</div>') +
      '</div>';
    } else {
      summary = '<p class="promo-hint">Выберите два любых бургера — третий Чикенбургер бесплатно.</p>';
    }
    openSheet(
      sheetHeader('Акция 3=2', 'Два любых бургера + Чикенбургер бесплатно') +
      '<div class="promo-sheet">' +
        '<div class="promo-slots" aria-label="Выбранные бургеры">' + slots + '</div>' +
        '<div class="promo-burgers">' + buttons + '</div>' +
        summary +
        '<button type="button" class="btn btn-cream btn-block" data-action="promo-add-cart"' + (valid ? '' : ' disabled') + '>' + (valid ? 'Добавить в корзину · ' + esc(money(total)) : needChicken ? 'Выберите Чикенбургер' : 'Выберите 3 бургера') + '</button>' +
        '<button type="button" class="sheet-cancel" data-close-sheet>Закрыть</button>' +
      '</div>'
    );
  }

  function menuHTML(params) {
    var catId = CAFE.getCategory(params.cat) ? params.cat : CAFE.data.categories[0].id;
    var q = params.q || '';
    var searching = !!(q.trim() || state.searchOpen);
    var chips = CAFE.data.categories.map(function (c) {
      var active = !q.trim() && c.id === catId;
      return '<a class="chip" href="#/menu?cat=' + encodeURIComponent(c.id) + '"' + (active ? ' aria-current="true"' : '') + '>' + esc(c.title) + '</a>';
    }).join('');

    var searchBtn = '<button type="button" class="icon-btn" data-action="toggle-search" aria-label="' + (searching ? 'Скрыть поиск' : 'Поиск по меню') + '" aria-expanded="' + (searching ? 'true' : 'false') + '" aria-controls="menu-search">' + icon(searching ? 'close' : 'search') + '</button>';

    var searchBar = searching
      ? '<div class="searchbar" role="search">' + icon('search') +
          '<input id="menu-search" type="search" name="q" value="' + esc(q) + '" placeholder="Например, бургер…" aria-label="Поиск по меню" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
          '<button type="button" class="search-clear" data-action="clear-search" aria-label="Очистить поиск"' + (q ? '' : ' hidden') + '>' + icon('close') + '</button>' +
        '</div>'
      : '';

    return '' +
      '<div class="screen screen--menu decor">' +
        topbar({ title: 'Меню', fallback: '#/home', right: searchBtn }) +
        '<nav class="chips" aria-label="Категории меню">' + chips + '</nav>' +
        searchBar +
        welcomeBannerHTML() +
        offersHTML() +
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
          '<img src="' + esc(imageUrl(item.img)) + '" width="820" height="820" alt="' + esc(item.name) + '" fetchpriority="high">' +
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
          '<button type="button" class="btn btn-ghost btn-block pdp-cart-btn" id="pdp-go-cart" data-nav="#/cart"' + (cartCount() ? '' : ' hidden') + '>' +
            icon('bag') + '<span id="pdp-go-cart-label">Перейти в корзину' + (cartCount() ? ' · ' + cartCount() : '') + '</span>' +
          '</button>' +
        '</div>' +
        upsell +
      '</div>';
  }
  function refreshPdpCartButton() {
    var btn = document.getElementById('pdp-go-cart');
    if (!btn) return;
    var n = cartCount();
    btn.hidden = n <= 0;
    var label = document.getElementById('pdp-go-cart-label');
    if (label) label.textContent = 'Перейти в корзину' + (n ? ' · ' + n : '');
  }

  function cartItemHTML(line, index) {
    var it = line.item;
    var keyAttr = esc(line.key);
    return '' +
      '<article class="cart-item" style="--i:' + (index || 0) + '">' +
        '<img class="cart-img" src="' + esc(imageUrl(it.img, 'thumb')) + '" width="80" height="80" alt="" loading="lazy" decoding="async">' +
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

  function cartHTML() {
    var t = totals();
    var hasItems = t.lines.length > 0;
    var hasPickup = pickupInfo().slots.length > 0;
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
            orderClosedNoticeHTML() +
            pickupHTML() +
            (t.discount > 0 ? '<div class="cart-promo-note">Акция 3=2: Чикенбургер бесплатно −' + esc(money(t.discount)) + '</div>' : '') +
            (t.missingChicken > 0 ? '<div class="cart-promo-note">Акция 3=2: в наборе обязателен Чикенбургер — добавьте его в заказ, и он будет бесплатным</div>' : '') +
            (t.welcome > 0 ? '<div class="cart-promo-note cart-promo-note--welcome">Скидка за первый заказ −' + esc(money(t.welcome)) + '</div>' : '') +
            '<div class="cart-total">' +
              '<span class="cart-total-label">Итого</span>' +
              '<span class="cart-total-sum">' + esc(money(t.total)) + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-cream btn-block" data-action="checkout"' + (hasPickup ? '' : ' disabled aria-disabled="true"') + '>Оформить заказ</button>' +
            (!hasPickup ? '<p class="hours-footnote">Сейчас нет доступного времени для самовывоза.</p>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function aboutHTML() {
    var ws = workStatus();
    var right = '<button type="button" class="icon-btn" data-nav="#/profile" aria-label="Профиль">' + icon('user') + '</button>';
    return '' +
      '<div class="screen screen--about decor">' +
        topbar({ title: 'О нас', left: true, fallback: '#/home', right: right }) +
        '<div class="about-body">' +
          '<figure class="about-photo">' +
            '<img src="assets/img/interior.webp" width="1000" height="818" decoding="async" alt="Интерьер кофейни «Кофе и десерты»: деревянные столики, тёплые лампы и живые растения" loading="lazy">' +
          '</figure>' +
          '<p class="about-lead">Небольшая кофейня с большой любовью к кофе, десертам и уюту.</p>' +
          '<p class="about-thanks">Спасибо, что вы с нами ' + icon('heart') + '</p>' +
          '<section class="hours-card hours-card--about" aria-labelledby="about-hours-title">' +
            '<div class="hours-head">' +
              '<span class="hours-ico" aria-hidden="true">' + icon('clock') + '</span>' +
              '<div class="hours-head-text">' +
                '<h2 class="hours-title" id="about-hours-title">Режим работы</h2>' +
                '<p class="hours-status ' + (ws.open ? 'is-open' : 'is-closed') + '">' + esc(ws.text) + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="hours-rows">' + scheduleRowsHTML(getWorkHours()) + '</div>' +
            '<p class="hours-note-text">Заказ можно оформить в любое время, а забрать — в рабочее время кофейни.</p>' +
          '</section>' +
          '<div class="about-actions">' +
            '<a class="about-action" href="#/reviews">' +
              '<span class="about-action-ico">' + icon('star') + '</span>' +
              '<span class="about-action-text"><b>Отзывы</b><small>Отзывы гостей на Яндекс Картах</small></span>' +
              '<span class="about-action-arrow">' + icon('arrow') + '</span>' +
            '</a>' +
            '<a class="about-action about-action--accent" href="#/survey">' +
              '<span class="about-action-ico">' + icon('chat') + '</span>' +
              '<span class="about-action-text"><b>Помогите нам стать лучше</b><small>Короткий опрос — 1–2 минуты</small></span>' +
              '<span class="about-action-arrow">' + icon('arrow') + '</span>' +
            '</a>' +
          '</div>' +
          '<div class="about-links">' +
            '<a class="pill-link" href="#/contacts">' + icon('pin') + 'Контакты</a>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ---------- отзывы: только карточка и отзывы Яндекс Карт ---------- */
  function reviewsHTML() {
    return '' +
      '<div class="screen screen--reviews decor">' +
        topbar({ title: 'Отзывы', left: true, fallback: '#/about' }) +
        '<div class="reviews-body">' +
          '<section class="yandex-reviews yandex-reviews--page" aria-labelledby="yandex-reviews-title">' +
            '<div class="yandex-reviews-head">' +
              '<span class="yandex-reviews-ico" aria-hidden="true">' + icon('pin') + '</span>' +
              '<div class="yandex-reviews-text">' +
                '<h2 class="section-title" id="yandex-reviews-title">Отзывы на Яндекс Картах</h2>' +
                '<p class="yandex-reviews-sub">Кофе и десерты · Кострома, ул. Малышковская, 4</p>' +
              '</div>' +
            '</div>' +
            (CFG.yandexReviewsWidgetUrl
              ? '<div class="yandex-widget-wrap"><iframe class="yandex-widget yandex-widget--page" src="' + esc(CFG.yandexReviewsWidgetUrl) + '" title="Отзывы о кофейне «Кофе и десерты» на Яндекс Картах" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms" referrerpolicy="no-referrer"></iframe></div>'
              : '') +
            '<a class="btn btn-cream btn-block yandex-reviews-link" href="' + esc(CFG.yandexReviewsUrl || CFG.mapUrl) + '" target="_blank" rel="noopener noreferrer">' + icon('star') + 'Оставить отзыв на Яндекс Картах</a>' +
            '<p class="yandex-reviews-note">Все отзывы гостей публикуются на Яндекс Картах — там же можно поставить оценку и написать свой отзыв.</p>' +
          '</section>' +
        '</div>' +
      '</div>';
  }

  /* ---------- опрос «Помогите нам стать лучше» ---------- */
  function surveyChoiceHTML(type, qid, value, label) {
    var id = 'sv-' + qid + '-' + value;
    return '<label class="choice" for="' + esc(id) + '">' +
      '<input class="sr-only" type="' + type + '" id="' + esc(id) + '" name="' + qid + '" value="' + esc(value) + '">' +
      '<span class="choice-mark" aria-hidden="true"></span>' +
      '<span class="choice-text">' + esc(label) + '</span>' +
    '</label>';
  }
  function surveyRadioQ(num, qid, title, options, follow) {
    var titleId = 'sv-title-' + qid;
    return '<div class="survey-q' + (follow ? ' survey-q--follow' : '') + '" data-q="' + qid + '" role="radiogroup" aria-labelledby="' + titleId + '"' + (follow ? ' hidden' : '') + '>' +
      '<div class="survey-q-title" id="' + titleId + '"><span class="survey-q-num" aria-hidden="true">' + num + '</span><span class="survey-q-text">' + esc(title) + ' <span class="survey-req" aria-hidden="true">*</span></span></div>' +
      '<div class="choice-list">' + options.map(function (o) { return surveyChoiceHTML('radio', qid, o[0], o[1]); }).join('') + '</div>' +
      '<p class="field-error survey-err" data-err-for="' + qid + '" hidden></p>' +
    '</div>';
  }
  function surveyTextQ(num, qid, title, hint, placeholder, opts) {
    opts = opts || {};
    var id = 'sv-' + qid + '-text';
    var control = opts.textarea
      ? '<textarea class="survey-textarea" id="' + id + '" name="' + qid + '" rows="3" maxlength="1000" placeholder="' + esc(placeholder) + '"></textarea>'
      : '<input class="survey-input" id="' + id + '" name="' + qid + '" type="text" maxlength="200" autocomplete="off" placeholder="' + esc(placeholder) + '">';
    return '<div class="survey-q' + (opts.follow ? ' survey-q--follow' : '') + '" data-q="' + qid + '"' + (opts.follow ? ' hidden' : '') + '>' +
      '<label class="survey-q-title survey-q-title--block" for="' + id + '"><span class="survey-q-num" aria-hidden="true">' + num + '</span>' +
        '<span class="survey-q-text">' + esc(title) + (hint ? '<small class="survey-q-hint">' + esc(hint) + '</small>' : '') + '</span>' +
      '</label>' +
      control +
      '<p class="field-error survey-err" data-err-for="' + qid + '" hidden></p>' +
    '</div>';
  }
  function surveyChecksQ(num, qid, title, options, follow) {
    var titleId = 'sv-title-' + qid;
    return '<div class="survey-q' + (follow ? ' survey-q--follow' : '') + '" data-q="' + qid + '" role="group" aria-labelledby="' + titleId + '"' + (follow ? ' hidden' : '') + '>' +
      '<div class="survey-q-title" id="' + titleId + '"><span class="survey-q-num" aria-hidden="true">' + num + '</span><span class="survey-q-text">' + esc(title) + ' <span class="survey-req" aria-hidden="true">*</span></span></div>' +
      '<p class="survey-q-hint">Можно выбрать несколько вариантов.</p>' +
      '<div class="choice-list">' + options.map(function (o) { return surveyChoiceHTML('checkbox', qid, o[0], o[1]); }).join('') + '</div>' +
      '<div class="survey-other" id="q7-other-wrap" hidden>' +
        '<label class="sr-only" for="sv-q7-other-text">Другое: что именно не понравилось</label>' +
        '<input class="survey-input" id="sv-q7-other-text" name="q7_other" type="text" maxlength="200" autocomplete="off" placeholder="Напишите, что именно…">' +
      '</div>' +
      '<p class="field-error survey-err" data-err-for="' + qid + '" hidden></p>' +
    '</div>';
  }

  function surveyDoneHTML() {
    return '' +
      '<div class="screen screen--survey decor">' +
        topbar({ title: 'Помогите нам стать лучше', left: true, fallback: '#/about', compact: true }) +
        '<div class="survey-done">' +
          '<div class="success-ico">' + icon('check') + '</div>' +
          '<h2 class="empty-title">Спасибо за ответы!</h2>' +
          '<p class="empty-text">Ваши ответы помогут нам улучшить качество напитков и обслуживания. Мы обязательно всё учтём.</p>' +
          '<a class="btn btn-cream" href="#/about">Вернуться в «О нас»</a>' +
        '</div>' +
      '</div>';
  }

  function surveyHTML() {
    if (state.surveySent) return surveyDoneHTML();
    return '' +
      '<div class="screen screen--survey decor">' +
        topbar({ title: 'Помогите нам стать лучше', left: true, fallback: '#/about', compact: true }) +
        '<div class="survey-body">' +
          '<section class="survey-intro">' +
            '<h2 class="survey-intro-title">Дорогой гость!</h2>' +
            '<p>Мы хотим сделать наше кафе ещё лучше! Будем благодарны, если вы уделите 1–2 минуты и ответите на несколько вопросов. Ваши ответы помогут нам улучшить качество напитков и обслуживания.</p>' +
            '<p class="survey-required-note"><span class="survey-req">*</span> — обязательные вопросы</p>' +
          '</section>' +
          '<form id="survey-form" class="survey-form" novalidate>' +
            surveyRadioQ(1, 'q1', 'Как часто вы посещаете наше кафе?', [
              ['daily', 'Каждый день'],
              ['weekly', 'Несколько раз в неделю'],
              ['monthly', 'Несколько раз в месяц'],
              ['rarely', 'Редко']
            ]) +
            surveyTextQ(2, 'q2', 'Кто из бариста, по вашему мнению, готовит самые вкусные напитки?', 'Можно указать имя нескольких сотрудников.', 'Имена бариста…') +
            surveyTextQ(3, 'q3', 'Кто из бариста, по вашему мнению, лучше всего обслуживает гостей?', 'Внимательность, приветливость, скорость, доброжелательность.', 'Имена бариста…') +
            surveyRadioQ(4, 'q4', 'Бывали ли случаи, когда вам не нравилось качество приготовленного напитка?', [
              ['no', 'Нет, всегда доволен(а)'],
              ['sometimes', 'Иногда'],
              ['often', 'Часто']
            ]) +
            surveyTextQ(5, 'q5', 'Если да, с кем из бариста это происходило?', '', 'Имя бариста…', { follow: true }) +
            surveyRadioQ(6, 'q6', 'Бывали ли ситуации, когда вам не нравилось обслуживание?', [
              ['no', 'Нет, всегда доволен(а)'],
              ['sometimes', 'Иногда'],
              ['often', 'Часто']
            ]) +
            surveyChecksQ(7, 'q7', 'Если да, что именно вам не понравилось?', [
              ['rudeness', 'Недоброжелательность или грубость'],
              ['attention', 'Отсутствие внимания к гостю'],
              ['slow', 'Медленное обслуживание'],
              ['order', 'Невнимательность при принятии заказа'],
              ['other', 'Другое']
            ], true) +
            surveyTextQ(8, 'q8', 'Есть ли бариста, к которому вы предпочитаете не обращаться?', 'Если да, почему?', 'Расскажите…') +
            surveyTextQ(9, 'q9', 'Что нам стоит улучшить, чтобы вы чаще возвращались к нам?', '', 'Ваши пожелания…', { textarea: true }) +
            '<p class="field-error survey-api-err" id="survey-api-err" role="alert" hidden></p>' +
            '<button type="submit" class="btn btn-cream btn-block survey-submit">Отправить ответы</button>' +
          '</form>' +
        '</div>' +
      '</div>';
  }

  /* ---------- панель кассира ---------- */
  function adminLoginHTML() {
    return '' +
      '<div class="screen screen--admin">' +
        topbar({ title: 'Панель сотрудников', left: true, fallback: '#/profile' }) +
        '<div class="admin-login">' +
          '<div class="admin-login-ico">' + icon('lock') + '</div>' +
          '<h2 class="admin-login-title">Вход для сотрудников</h2>' +
          '<p class="admin-login-text">Введите код доступа, чтобы открыть заказы и менять их статусы.</p>' +
          '<form id="admin-login-form" class="admin-login-form" novalidate>' +
            '<div class="field">' +
              '<label for="admin-pin">Код доступа</label>' +
              '<input id="admin-pin" name="pin" type="password" inputmode="text" maxlength="64" autocomplete="off" placeholder="Код доступа" aria-describedby="admin-pin-err">' +
              '<p class="field-error" id="admin-pin-err" hidden></p>' +
            '</div>' +
            '<button type="submit" class="btn btn-cream btn-block">Войти</button>' +
          '</form>' +
        '</div>' +
      '</div>';
  }

  var ADMIN_FILTERS = [
    { id: 'active', label: 'Активные', match: function (o) { var s = orderStatus(o); return s === 'new' || s === 'preparing' || s === 'ready'; } },
    { id: 'new', label: 'Новые', match: function (o) { return orderStatus(o) === 'new'; } },
    { id: 'preparing', label: 'Готовятся', match: function (o) { return orderStatus(o) === 'preparing'; } },
    { id: 'ready', label: 'Готовы', match: function (o) { return orderStatus(o) === 'ready'; } },
    { id: 'all', label: 'Все', match: function () { return true; } }
  ];
  function adminCounts() {
    var c = { active: 0, new: 0, preparing: 0, ready: 0, all: 0 };
    adminOrderList().forEach(function (o) {
      if (!o) return;
      var s = orderStatus(o);
      c.all += 1;
      if (c[s] != null) c[s] += 1;
      if (s === 'new' || s === 'preparing' || s === 'ready') c.active += 1;
    });
    return c;
  }
  function adminMatches(o, q) {
    var query = String(q || '').trim().toLowerCase().replace(/ё/g, 'е');
    if (!query) return true;
    var code = orderCode(o).toLowerCase();
    var compact = query.replace(/[\s-]/g, '');
    var digits = String(o.num || '');
    var name = String(o.name || '').toLowerCase().replace(/ё/g, 'е');
    var phone = String(o.phone || '').replace(/[\s()+-]/g, '');
    return code.indexOf(query) >= 0 ||
      (!!compact && code.replace('-', '').indexOf(compact) >= 0) ||
      (!!digits && (digits === compact || digits === compact.replace(/^0+/, ''))) ||
      name.indexOf(query) >= 0 ||
      (!!compact && phone.indexOf(compact) >= 0);
  }
  function adminFilteredOrders() {
    var current = ADMIN_FILTERS[0];
    ADMIN_FILTERS.forEach(function (f) { if (f.id === state.adminFilter) current = f; });
    return adminOrderList().slice()
      .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })
      .filter(function (o) { return o && current.match(o) && adminMatches(o, state.adminSearch); });
  }
  function adminActionButtonsHTML(o) {
    var st = orderStatus(o);
    var id = esc(o.id);
    var out = '';
    if (st === 'new') out += '<button type="button" class="admin-act admin-act--primary" data-action="admin-status" data-id="' + id + '" data-status="preparing">Взять в работу</button>';
    else if (st === 'preparing') out += '<button type="button" class="admin-act admin-act--primary" data-action="admin-status" data-id="' + id + '" data-status="ready">Готов к выдаче</button>';
    else if (st === 'ready') out += '<button type="button" class="admin-act admin-act--primary" data-action="admin-status" data-id="' + id + '" data-status="done">Выдан</button>';
    else out += '<button type="button" class="admin-act" data-action="admin-status" data-id="' + id + '" data-status="preparing">Вернуть в работу</button>';
    if (st === 'new' || st === 'preparing' || st === 'ready') {
      out += '<button type="button" class="admin-act admin-act--danger" data-action="admin-status" data-id="' + id + '" data-status="canceled">Отменить</button>';
    }
    out += '<button type="button" class="admin-act admin-act--more" data-action="admin-status-sheet" data-id="' + id + '" aria-label="Все статусы заказа ' + esc(orderCode(o)) + '">' + icon('list') + '</button>';
    return out;
  }
  function adminMsgHTML(o) {
    var st = orderStatus(o);
    var p = o.pickup || {};
    var created = formatTime(o.createdAt);
    var items = (Array.isArray(o.items) ? o.items : []).map(function (it) {
      return '<div class="admin-item"><span>' + esc(it.name) + ' × ' + esc(it.qty) +
        (it.opts ? '<small>' + esc(it.opts) + '</small>' : '') +
        '</span><span>' + esc(money(it.sum)) + '</span></div>';
    }).join('');
    var contact = '';
    if (o.name) contact += '<span class="admin-meta-item">' + icon('user') + esc(o.name) + '</span>';
    if (o.phone) contact += '<a class="admin-meta-item admin-phone" href="tel:' + esc(String(o.phone).replace(/[^\d+]/g, '')) + '">' + icon('phone') + esc(o.phone) + '</a>';
    var hist = '';
    if (Array.isArray(o.history) && o.history.length > 1) {
      var last = o.history[o.history.length - 1];
      if (last && last.at) hist = '<div class="admin-history">Статус обновлён в ' + esc(formatTime(last.at)) + '</div>';
    }
    return '' +
      '<article class="admin-msg admin-msg--' + st + '" data-order-id="' + esc(o.id) + '">' +
        '<div class="admin-msg-head">' +
          '<span class="admin-avatar" aria-hidden="true">' + icon('cup') + '</span>' +
          '<span class="admin-sender">Заказ <b>' + esc(orderCode(o)) + '</b></span>' +
          '<span class="admin-msg-time">' + esc(created) + '</span>' +
        '</div>' +
        '<div class="admin-bubble">' +
          '<div class="admin-bubble-top">' +
            '<span class="admin-code">' + esc(orderCode(o)) + '</span>' +
            '<span class="order-status order-status--' + st + '">' + esc(statusLabel(st, true)) + '</span>' +
          '</div>' +
          '<div class="admin-meta">' +
            '<span class="admin-meta-item">' + icon('clock') + esc(p.label || '—') + '</span>' + contact +
          '</div>' +
          '<div class="admin-items">' + items +
            (o.discount > 0 ? '<div class="admin-item admin-item--discount"><span>Акция 3=2</span><span>−' + esc(money(o.discount)) + '</span></div>' : '') +
            (o.welcomeDiscount > 0 ? '<div class="admin-item admin-item--discount"><span>Скидка за первый заказ</span><span>−' + esc(money(o.welcomeDiscount)) + '</span></div>' : '') +
          '</div>' +
          '<div class="admin-total"><span>Итого</span><b>' + esc(money(o.total)) + '</b></div>' +
          hist +
        '</div>' +
        '<div class="admin-actions">' + adminActionButtonsHTML(o) + '</div>' +
      '</article>';
  }
  function adminFeedHTML(list) {
    if (!list.length) {
      var q = String(state.adminSearch || '').trim();
      var title = q ? 'Ничего не найдено' : 'Заказов нет';
      var text = q
        ? 'По запросу «' + esc(q) + '» заказов нет. Попробуйте номер без буквы или имя гостя.'
        : (!apiConfigured() && !state.orders.length
          ? 'Локальный режим: заказы видны только в этом браузере. Заказ, оформленный на сайте, появится здесь после подключения общего API (ordersApiUrl).'
          : (state.adminFilter === 'all' ? 'Как только гость оформит заказ, он появится здесь.' : 'В этом разделе пока пусто. Новые заказы появятся здесь сразу.'));
      return '<div class="admin-empty">' +
        '<div class="empty-icon">' + icon('chat') + '</div>' +
        '<p class="admin-empty-title">' + title + '</p>' +
        '<p class="empty-text">' + text + '</p>' +
      '</div>';
    }
    var todayKey = dayKey(new Date());
    var dayLabel = '';
    return list.map(function (o) {
      var k = dayKey(new Date(o.createdAt || Date.now()));
      var sep = '';
      if (k !== dayLabel) {
        dayLabel = k;
        sep = '<div class="admin-day"><span>' + (k === todayKey ? 'Сегодня' : esc(formatDay(o.createdAt))) + '</span></div>';
      }
      return sep + adminMsgHTML(o);
    }).join('');
  }
  function adminKeysHTML() {
    var c = adminCounts();
    var keys = ADMIN_FILTERS.map(function (f) {
      var active = state.adminFilter === f.id;
      return '<button type="button" class="admin-key' + (active ? ' is-active' : '') + '" data-action="admin-filter" data-filter="' + f.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        esc(f.label) + (c[f.id] ? '<span class="admin-key-count">' + c[f.id] + '</span>' : '') +
      '</button>';
    }).join('');
    return '<div class="admin-keys-row">' + keys + '</div>' +
      '<button type="button" class="admin-key admin-key--sound ' + (state.adminSound ? 'is-on' : 'is-off') + '" data-action="admin-toggle-sound" aria-pressed="' + (state.adminSound ? 'true' : 'false') + '" aria-label="' + (state.adminSound ? 'Выключить звук объявлений' : 'Включить звук объявлений') + '" title="Объявления новых заказов">' + icon('bell') + '</button>' +
      '<button type="button" class="admin-key admin-key--refresh" data-action="admin-refresh" aria-label="Обновить список заказов">' + icon('refresh') + '</button>';
  }
  function adminSummaryHTML() {
    var today = dayKey(new Date());
    var active = 0, ready = 0, todaySum = 0;
    adminOrderList().forEach(function (o) {
      if (!o) return;
      var s = orderStatus(o);
      if (s === 'new' || s === 'preparing' || s === 'ready') active += 1;
      if (s === 'ready') ready += 1;
      if (s !== 'canceled' && dayKey(new Date(o.createdAt || 0)) === today) todaySum += Number(o.total) || 0;
    });
    return '<div class="admin-summary">' +
      '<span><b>' + active + '</b> ' + plural(active, 'активный', 'активных', 'активных') + '</span>' +
      '<span><b>' + ready + '</b> ' + plural(ready, 'готов', 'готовы', 'готовы') + '</span>' +
      '<span>за сегодня <b>' + esc(money(todaySum)) + '</b></span>' +
    '</div>';
  }
  function refreshAdminFeed() {
    var feed = document.getElementById('admin-feed');
    if (feed) feed.innerHTML = adminFeedHTML(adminFilteredOrders());
    var keys = document.getElementById('admin-keys');
    if (keys) keys.innerHTML = adminKeysHTML();
  }
  function isAdminOnlyRoute(name) {
    return name === 'admin-stats' || name === 'admin-surveys' || name === 'admin-manage';
  }
  function adminForbiddenHTML() {
    return '' +
      '<div class="screen screen--responses decor">' +
        topbar({ title: 'Доступ ограничен', left: true, fallback: '#/admin' }) +
        '<div class="admin-empty">' +
          '<div class="empty-icon">' + icon('lock') + '</div>' +
          '<p class="admin-empty-title">Только для владельца</p>' +
          '<p class="empty-text">Статистика и управление доступны администратору. Кассир может работать только с заказами.</p>' +
          '<a class="btn btn-cream" href="#/admin">К заказам</a>' +
        '</div>' +
      '</div>';
  }
  function adminTabsHTML(active) {
    if (state.adminRole !== 'admin') return '';
    var statsCount = adminSurveyList().length;
    var count = statsCount ? '<span class="admin-tab-count">' + statsCount + '</span>' : '';
    var ordersTab = active === 'orders'
      ? '<span class="admin-tab is-current">Заказы</span>'
      : '<a class="admin-tab" href="#/admin">Заказы</a>';
    var statsTab = active === 'stats'
      ? '<span class="admin-tab is-current">' + icon('list') + 'Статистика' + count + '</span>'
      : '<a class="admin-tab" href="#/admin-stats">' + icon('list') + 'Статистика' + count + '</a>';
    var manageTab = active === 'manage'
      ? '<span class="admin-tab is-current">' + icon('edit') + 'Управление</span>'
      : '<a class="admin-tab" href="#/admin-manage">' + icon('edit') + 'Управление</a>';
    return '<div class="admin-tabs">' + ordersTab + statsTab + manageTab + '</div>';
  }
  function adminHTML() {
    if (!state.adminAuthed) return adminLoginHTML();
    var isOwner = state.adminRole === 'admin';
    var right = '<button type="button" class="icon-btn" data-action="admin-logout" aria-label="' + (isOwner ? 'Выйти из панели владельца' : 'Выйти из панели кассира') + '">' + icon('lock') + '</button>';
    return '' +
      '<div class="screen screen--admin">' +
        topbar({ title: isOwner ? 'Панель владельца' : 'Панель кассира', left: true, fallback: '#/profile', right: right }) +
        '<div class="admin-body">' +
          '<div class="admin-tools">' +
            adminTabsHTML('orders') +
            '<div class="searchbar admin-search" role="search">' + icon('search') +
              '<input id="admin-search" type="search" value="' + esc(state.adminSearch) + '" placeholder="Номер заказа или имя гостя…" aria-label="Поиск по заказам" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
              '<button type="button" class="search-clear" data-action="admin-clear-search" aria-label="Очистить поиск"' + (state.adminSearch ? '' : ' hidden') + '>' + icon('close') + '</button>' +
            '</div>' +
            adminSummaryHTML() +
          '</div>' +
          '<div class="admin-feed" id="admin-feed" aria-live="polite">' + adminFeedHTML(adminFilteredOrders()) + '</div>' +
        '</div>' +
        '<div class="admin-keyboard" id="admin-keys">' + adminKeysHTML() + '</div>' +
      '</div>';
  }
  /* ---------- статистика по опросу (без показа анкет целиком) ---------- */
  function adminStatsData() {
    var list = adminSurveyList();
    function counts(field) {
      var map = {};
      list.forEach(function (s) {
        var v = String(s && s[field] != null ? s[field] : '').trim();
        if (v) map[v] = (map[v] || 0) + 1;
      });
      return map;
    }
    var q7 = {};
    list.forEach(function (s) {
      var arr = s && Array.isArray(s.q7) ? s.q7 : [];
      arr.forEach(function (v) {
        var k = String(v || '').trim();
        if (k) q7[k] = (q7[k] || 0) + 1;
      });
    });
    function topNames(field) {
      var map = {};
      list.forEach(function (s) {
        var raw = String(s && s[field] != null ? s[field] : '');
        raw.split(/[,;]+|\s+и\s+/i).forEach(function (part) {
          var name = part.trim().replace(/\s+/g, ' ');
          if (name.length < 2) return;
          var key = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
          map[key] = (map[key] || 0) + 1;
        });
      });
      return Object.keys(map).map(function (k) { return { name: k, count: map[k] }; })
        .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); })
        .slice(0, 5);
    }
    var total = list.length;
    var happyCoffee = 0, happyService = 0, suggestions = 0, q7total = 0;
    list.forEach(function (s) {
      if (s.q4 === 'Нет, всегда доволен(а)') happyCoffee += 1;
      if (s.q6 === 'Нет, всегда доволен(а)') happyService += 1;
      if (String(s.q9 || '').trim()) suggestions += 1;
    });
    Object.keys(q7).forEach(function (k) { q7total += q7[k]; });
    return {
      total: total, q1: counts('q1'), q4: counts('q4'), q6: counts('q6'),
      q7: q7, q7total: q7total,
      topCoffee: topNames('q2'), topService: topNames('q3'),
      happyCoffee: happyCoffee, happyService: happyService, suggestions: suggestions
    };
  }
  function statsBarsHTML(options, counts, total) {
    return '<div class="stat-rows">' + options.map(function (label) {
      var count = counts[label] || 0;
      var pct = total ? Math.round((count / total) * 100) : 0;
      return '<div class="stat-row">' +
        '<div class="stat-row-head"><span>' + esc(label) + '</span><span class="stat-row-val">' + count + ' · ' + pct + '%</span></div>' +
        '<div class="stat-bar"><span class="stat-bar-fill" style="width:' + (count ? Math.max(pct, 5) : 0) + '%"></span></div>' +
      '</div>';
    }).join('') + '</div>';
  }
  function statsNamesHTML(list, emptyText) {
    if (!list.length) return '<p class="stat-empty">' + esc(emptyText) + '</p>';
    var max = list[0].count || 1;
    return '<div class="stat-names">' + list.map(function (n) {
      return '<div class="stat-name-row">' +
        '<span class="stat-name">' + esc(n.name) + '</span>' +
        '<span class="stat-name-bar"><span style="width:' + Math.max(Math.round((n.count / max) * 100), 8) + '%"></span></span>' +
        '<span class="stat-name-count">' + n.count + '</span>' +
      '</div>';
    }).join('') + '</div>';
  }
  function adminStatsHTML() {
    if (!state.adminAuthed) return adminLoginHTML();
    if (state.adminRole !== 'admin') return adminForbiddenHTML();
    var s = adminStatsData();
    var right = '<button type="button" class="icon-btn" data-action="admin-refresh" aria-label="Обновить статистику">' + icon('refresh') + '</button>';
    var body;
    if (!s.total) {
      body = '<div class="admin-empty">' +
        '<div class="empty-icon">' + icon('list') + '</div>' +
        '<p class="admin-empty-title">Статистики пока нет</p>' +
        '<p class="empty-text">Когда гости ответят на вопросы о кофейне, здесь появятся цифры и диаграммы.</p>' +
      '</div>';
    } else {
      var pctCoffee = Math.round((s.happyCoffee / s.total) * 100);
      var pctService = Math.round((s.happyService / s.total) * 100);
      body = '' +
        '<div class="stats-grid">' +
          '<div class="stat-tile"><span class="stat-tile-val">' + s.total + '</span><span class="stat-tile-label">' + plural(s.total, 'ответ', 'ответа', 'ответов') + '</span></div>' +
          '<div class="stat-tile"><span class="stat-tile-val">' + pctCoffee + '%</span><span class="stat-tile-label">довольны качеством</span></div>' +
          '<div class="stat-tile"><span class="stat-tile-val">' + pctService + '%</span><span class="stat-tile-label">довольны обслуживанием</span></div>' +
        '</div>' +
        '<section class="stat-card" aria-labelledby="stat-q1-title">' +
          '<h2 class="stat-title" id="stat-q1-title">Как часто приходят гости</h2>' +
          statsBarsHTML(['Каждый день', 'Несколько раз в неделю', 'Несколько раз в месяц', 'Редко'], s.q1, s.total) +
        '</section>' +
        '<section class="stat-card" aria-labelledby="stat-q4-title">' +
          '<h2 class="stat-title" id="stat-q4-title">Качество напитков</h2>' +
          statsBarsHTML(['Нет, всегда доволен(а)', 'Иногда', 'Часто'], s.q4, s.total) +
        '</section>' +
        '<section class="stat-card" aria-labelledby="stat-q6-title">' +
          '<h2 class="stat-title" id="stat-q6-title">Обслуживание</h2>' +
          statsBarsHTML(['Нет, всегда доволен(а)', 'Иногда', 'Часто'], s.q6, s.total) +
        '</section>' +
        '<section class="stat-card" aria-labelledby="stat-q7-title">' +
          '<h2 class="stat-title" id="stat-q7-title">Что не понравилось</h2>' +
          (s.q7total
            ? statsBarsHTML(['Недоброжелательность или грубость', 'Отсутствие внимания к гостю', 'Медленное обслуживание', 'Невнимательность при принятии заказа', 'Другое'], s.q7, s.q7total)
            : '<p class="stat-empty">Жалоб на обслуживание пока не отмечали.</p>') +
        '</section>' +
        '<section class="stat-card" aria-labelledby="stat-coffee-title">' +
          '<h2 class="stat-title" id="stat-coffee-title">Лучшие напитки: кого хвалят</h2>' +
          statsNamesHTML(s.topCoffee, 'Пока не указывали имён.') +
        '</section>' +
        '<section class="stat-card" aria-labelledby="stat-service-title">' +
          '<h2 class="stat-title" id="stat-service-title">Лучшее обслуживание: кого хвалят</h2>' +
          statsNamesHTML(s.topService, 'Пока не указывали имён.') +
        '</section>' +
        '<p class="stats-note">Пожеланий оставить: ' + s.suggestions + ' из ' + s.total + '. Статистика обновляется при открытии раздела и по кнопке обновления.</p>';
    }
    return '' +
      '<div class="screen screen--responses screen--admin-stats decor">' +
        topbar({ title: 'Статистика', left: true, fallback: '#/admin', right: right }) +
        '<div class="responses-body">' +
          adminTabsHTML('stats') +
          (s.total ? '<p class="orders-hint">Ответов на опрос: ' + s.total + '. Здесь только сводные цифры — без анкет и имён гостей.</p>' : '') +
          body +
        '</div>' +
      '</div>';
  }

  /* ---------- панель управления владельца: меню, акции, сезонные предложения ---------- */
  function categoryOptionsHTML(selected) {
    return MENU_CATS.map(function (c) {
      return '<option value="' + c + '"' + (c === selected ? ' selected' : '') + '>' + esc(CAT_LABELS[c]) + '</option>';
    }).join('');
  }
  function imageOptionsHTML(allowEmpty, selected) {
    var out = allowEmpty ? '<option value=""' + (!selected ? ' selected' : '') + '>Без фото</option>' : '';
    OFFER_IMAGES.forEach(function (name) {
      if (!name) return;
      if (!allowEmpty && MENU_IMAGES.indexOf(name) < 0) return;
      out += '<option value="' + name + '"' + (name === selected ? ' selected' : '') + '>' + esc(IMAGE_LABELS[name] || name) + '</option>';
    });
    return out;
  }
  function manageMenuCardHTML(it) {
    var catLabel = CAT_LABELS[it.cat] || it.cat;
    return '' +
      '<article class="manage-card' + (it.hidden ? ' is-hidden' : '') + '">' +
        '<img class="manage-thumb" src="' + esc(imageUrl(it.thumb || it.img, 'thumb')) + '" width="56" height="56" alt="" loading="lazy" decoding="async">' +
        '<div class="manage-info">' +
          '<div class="manage-name">' + esc(it.name) + '</div>' +
          '<div class="manage-meta">' + esc(catLabel) + ' · ' + esc(money(it.price)) + (it.hidden ? ' · скрыто' : '') + '</div>' +
        '</div>' +
        '<div class="manage-actions">' +
          '<button type="button" class="manage-icon-btn" data-action="menu-edit" data-id="' + esc(it.id) + '" aria-label="Изменить ' + esc(it.name) + '">' + icon('edit') + '</button>' +
          (it.custom ? '<button type="button" class="manage-icon-btn manage-icon-btn--danger" data-action="menu-delete" data-id="' + esc(it.id) + '" aria-label="Удалить ' + esc(it.name) + '">' + icon('trash') + '</button>' : '') +
        '</div>' +
      '</article>';
  }
  function manageOfferCardHTML(o) {
    var kind = o.type === 'seasonal' ? 'Сезонное' : 'Акция';
    var status = o.active === false ? 'выключено' : (isOfferActive(o) ? 'активно' : 'вне дат');
    return '' +
      '<article class="manage-card manage-card--offer' + (o.active === false ? ' is-hidden' : '') + '">' +
        (o.image
          ? '<img class="manage-thumb" src="' + esc(imageUrl(o.image, 'thumb')) + '" width="56" height="56" alt="" loading="lazy" decoding="async">'
          : '<span class="manage-thumb manage-thumb--empty" aria-hidden="true">' + icon('star') + '</span>') +
        '<div class="manage-info">' +
          '<div class="manage-name">' + esc(o.title) + '</div>' +
          '<div class="manage-meta">' + esc(kind) + ' · ' + esc(status) + (o.badge ? ' · ' + esc(o.badge) : '') + '</div>' +
        '</div>' +
        '<div class="manage-actions">' +
          '<button type="button" class="manage-icon-btn" data-action="offer-edit" data-id="' + esc(o.id) + '" aria-label="Изменить ' + esc(o.title) + '">' + icon('edit') + '</button>' +
          '<button type="button" class="manage-icon-btn manage-icon-btn--danger" data-action="offer-delete" data-id="' + esc(o.id) + '" aria-label="Удалить ' + esc(o.title) + '">' + icon('trash') + '</button>' +
        '</div>' +
      '</article>';
  }
  function manageSwitchHTML() {
    var offers = state.offers || [];
    var items = CAFE.data.items || [];
    return '<div class="manage-switch" role="tablist" aria-label="Разделы управления">' +
      '<button type="button" class="manage-switch-btn' + (state.manageTab === 'offers' ? ' is-active' : '') + '" data-action="manage-tab" data-tab="offers" role="tab" aria-selected="' + (state.manageTab === 'offers' ? 'true' : 'false') + '">' + icon('star') + 'Акции <span>' + offers.length + '</span></button>' +
      '<button type="button" class="manage-switch-btn' + (state.manageTab === 'menu' ? ' is-active' : '') + '" data-action="manage-tab" data-tab="menu" role="tab" aria-selected="' + (state.manageTab === 'menu' ? 'true' : 'false') + '">' + icon('cup') + 'Меню <span>' + items.length + '</span></button>' +
      '<button type="button" class="manage-switch-btn' + (state.manageTab === 'hours' ? ' is-active' : '') + '" data-action="manage-tab" data-tab="hours" role="tab" aria-selected="' + (state.manageTab === 'hours' ? 'true' : 'false') + '">' + icon('clock') + 'Режим</button>' +
      '<button type="button" class="manage-switch-btn manage-switch-btn--preview" data-action="manage-preview" aria-label="Предпросмотр как у гостя">' + icon('search') + 'Превью</button>' +
    '</div>';
  }
  function filteredManageItems() {
    var q = String(state.manageQuery || '').trim().toLowerCase().replace(/ё/g, 'е');
    return (CAFE.data.items || []).filter(function (it) {
      if (state.manageCat !== 'all' && it.cat !== state.manageCat) return false;
      if (!q) return true;
      return (it.name + ' ' + (it.desc || '')).toLowerCase().replace(/ё/g, 'е').indexOf(q) >= 0;
    });
  }
  function manageMenuListHTML() {
    var items = filteredManageItems();
    if (!items.length) return '<p class="stat-empty">Ничего не найдено. Измените запрос или выберите другую категорию.</p>';
    return '<div class="manage-list">' + items.map(manageMenuCardHTML).join('') + '</div>';
  }
  function refreshManageMenuList() {
    var box = document.getElementById('manage-menu-list');
    if (!box) return;
    box.innerHTML = manageMenuListHTML();
    var clr = document.querySelector('.manage-search .search-clear');
    if (clr) clr.hidden = !state.manageQuery;
  }
  function manageHoursHTML() {
    var wh = getWorkHours();
    var order = [1, 2, 3, 4, 5, 6, 0];
    var rows = order.map(function (idx) {
      var e = wh[idx];
      var closed = !e;
      return '<div class="hours-edit-row" data-day="' + idx + '">' +
        '<label class="hours-edit-day"><input type="checkbox" name="closed-' + idx + '"' + (closed ? ' checked' : '') + '><span>' + esc(DAY_NAMES_FULL[idx]) + '</span></label>' +
        '<div class="hours-edit-times">' +
          '<input type="time" name="open-' + idx + '" value="' + esc(e ? e.open : '') + '" aria-label="Открытие, ' + esc(DAY_NAMES_FULL[idx]) + '"' + (closed ? ' disabled' : '') + '>' +
          '<span class="hours-edit-sep">–</span>' +
          '<input type="time" name="close-' + idx + '" value="' + esc(e ? e.close : '') + '" aria-label="Закрытие, ' + esc(DAY_NAMES_FULL[idx]) + '"' + (closed ? ' disabled' : '') + '>' +
        '</div>' +
      '</div>';
    }).join('');
    return '' +
      '<div class="manage-head"><h2 class="manage-title">Режим работы</h2></div>' +
      '<form id="manage-hours-form" class="hours-form" novalidate>' +
        '<p class="hours-form-note">Заказы через приложение принимаются только в эти часы. Время — Кострома (МСК).</p>' +
        '<div class="hours-edit-list">' + rows + '</div>' +
        '<p class="field-error" id="manage-hours-err" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-cream btn-block">Сохранить режим</button>' +
      '</form>';
  }
  function adminManageHTML() {
    if (!state.adminAuthed) return adminLoginHTML();
    if (state.adminRole !== 'admin') return adminForbiddenHTML();
    var right = '<button type="button" class="icon-btn" data-action="admin-refresh" aria-label="Обновить данные">' + icon('refresh') + '</button>';
    var tab = state.manageTab === 'menu' ? 'menu' : (state.manageTab === 'hours' ? 'hours' : 'offers');
    var body;
    if (tab === 'offers') {
      var offers = state.offers || [];
      body = '' +
        '<div class="manage-head">' +
          '<h2 class="manage-title">Акции и сезонные предложения</h2>' +
          '<button type="button" class="manage-add" data-action="offer-edit" data-id="">' + icon('plus') + 'Добавить</button>' +
        '</div>' +
        (offers.length
          ? '<div class="manage-list">' + offers.map(manageOfferCardHTML).join('') + '</div>'
          : '<div class="manage-empty">' +
              '<span class="manage-empty-ico">' + icon('star') + '</span>' +
              '<p class="stat-empty">Пока нет акций и сезонных предложений. Добавьте первое — оно сразу появится в меню у гостей.</p>' +
              '<button type="button" class="btn btn-cream" data-action="offer-edit" data-id="">' + icon('plus') + 'Добавить предложение</button>' +
            '</div>');
    } else if (tab === 'menu') {
      var cats = [['all', 'Все']].concat(MENU_CATS.map(function (c) { return [c, CAT_LABELS[c]]; }));
      body = '' +
        '<div class="manage-head">' +
          '<h2 class="manage-title">Меню</h2>' +
          '<button type="button" class="manage-add" data-action="menu-edit" data-id="">' + icon('plus') + 'Добавить блюдо</button>' +
        '</div>' +
        '<div class="searchbar admin-search manage-search" role="search">' + icon('search') +
          '<input id="manage-search" type="search" value="' + esc(state.manageQuery) + '" placeholder="Найти блюдо…" aria-label="Поиск по меню" autocomplete="off" autocapitalize="off" spellcheck="false">' +
          '<button type="button" class="search-clear" data-action="manage-clear-search" aria-label="Очистить поиск"' + (state.manageQuery ? '' : ' hidden') + '>' + icon('close') + '</button>' +
        '</div>' +
        '<div class="manage-cats" role="group" aria-label="Категория меню">' +
          cats.map(function (c) {
            return '<button type="button" class="manage-cat' + (state.manageCat === c[0] ? ' is-active' : '') + '" data-action="manage-cat" data-cat="' + c[0] + '" aria-pressed="' + (state.manageCat === c[0] ? 'true' : 'false') + '">' + esc(c[1]) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="manage-menu-list">' + manageMenuListHTML() + '</div>';
    } else {
      body = manageHoursHTML();
    }
    return '' +
      '<div class="screen screen--responses screen--admin-manage decor">' +
        topbar({ title: 'Управление', left: true, fallback: '#/admin', right: right }) +
        '<div class="responses-body">' +
          adminTabsHTML('manage') +
          manageSwitchHTML() +
          '<div class="manage-panel">' + body + '</div>' +
        '</div>' +
      '</div>';
  }
  function openManagePreviewSheet() {
    var offers = activeOffers();
    var items = (CAFE.data.items || []).filter(function (it) { return !it.hidden; });
    var html = '<div class="preview-sheet">' +
      '<div class="preview-block">' +
        '<h3 class="preview-title">Акции и сезонные предложения</h3>' +
        (offers.length
          ? '<div class="preview-offers">' + offers.map(offerCardHTML).join('') + '</div>'
          : '<p class="stat-empty">Активных предложений сейчас нет.</p>') +
      '</div>' +
      '<div class="preview-block">' +
        '<h3 class="preview-title">Меню</h3>' +
        (items.length
          ? '<div class="preview-dishes">' + items.slice(0, 8).map(function (it) {
              return '<div class="preview-dish">' +
                '<img src="' + esc(imageUrl(it.thumb || it.img, 'thumb')) + '" width="44" height="44" alt="" loading="lazy" decoding="async">' +
                '<span class="preview-dish-name">' + esc(it.name) + '</span>' +
                '<span class="preview-dish-price">' + esc(money(it.price)) + '</span>' +
              '</div>';
            }).join('') + '</div>' + (items.length > 8 ? '<p class="stat-empty">…и ещё ' + (items.length - 8) + ' поз.</p>' : '')
          : '<p class="stat-empty">В меню пока нет видимых блюд.</p>') +
      '</div>' +
    '</div>';
    openSheet(
      sheetHeader('Глазами гостя', 'Так акции и меню выглядят в приложении') +
      html +
      '<div class="sheet-actions"><button type="button" class="btn btn-ghost btn-block" data-close-sheet>Закрыть</button></div>'
    );
  }
  function imagePickerHTML(prefix, fieldName, allowEmpty, current) {
    var val = current || '';
    var isCustom = val && !isPresetImage(val);
    var opts = allowEmpty ? '<option value=""' + (!val ? ' selected' : '') + '>Без фото</option>' : '';
    OFFER_IMAGES.forEach(function (name) {
      if (!name) return;
      if (!allowEmpty && MENU_IMAGES.indexOf(name) < 0) return;
      if (isCustom) return;
      opts += '<option value="' + name + '"' + (name === val ? ' selected' : '') + '>' + esc(IMAGE_LABELS[name] || name) + '</option>';
    });
    if (isCustom) opts += '<option value="' + esc(val) + '" selected>Своё изображение</option>';
    return '' +
      '<div class="img-picker">' +
        '<div class="img-preview-wrap' + (val ? '' : ' is-empty') + '">' +
          '<img class="img-preview" id="' + prefix + '-img-preview" src="' + (val ? esc(imageUrl(val, 'thumb')) : '') + '" alt=""' + (val ? '' : ' hidden') + '>' +
        '</div>' +
        '<div class="img-picker-controls">' +
          '<input type="hidden" name="' + fieldName + '" id="' + prefix + '-img-value" value="' + esc(val) + '">' +
          '<select data-img-select="' + prefix + '" aria-label="Готовое фото">' + opts + '</select>' +
          '<label class="img-upload-btn">' + icon('plus') + 'Загрузить своё фото<input type="file" accept="image/jpeg,image/png,image/webp" data-img-upload="' + prefix + '" hidden></label>' +
          '<p class="img-upload-status" id="' + prefix + '-img-status" role="status" hidden></p>' +
        '</div>' +
      '</div>';
  }
  function updateImagePreview(prefix, value) {
    var img = document.getElementById(prefix + '-img-preview');
    if (!img) return;
    var wrap = img.parentElement;
    if (!value) {
      img.hidden = true;
      img.removeAttribute('src');
      if (wrap) wrap.classList.add('is-empty');
    } else {
      img.hidden = false;
      img.src = imageUrl(value, 'thumb');
      if (wrap) wrap.classList.remove('is-empty');
    }
  }
  function compressImageFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('read')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('image')); };
        img.onload = function () {
          try {
            var maxSide = 1200;
            var w = img.naturalWidth || img.width;
            var h = img.naturalHeight || img.height;
            var scale = Math.min(1, maxSide / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * scale));
            var ch = Math.max(1, Math.round(h * scale));
            var canvas = document.createElement('canvas');
            canvas.width = cw;
            canvas.height = ch;
            var ctx = canvas.getContext('2d');
            function draw() {
              ctx.fillStyle = '#17140f';
              ctx.fillRect(0, 0, cw, ch);
              ctx.drawImage(img, 0, 0, cw, ch);
            }
            draw();
            var dataUrl = canvas.toDataURL('image/jpeg', 0.84);
            var tries = 0;
            while (dataUrl.length > 1700000 && tries < 5 && Math.max(cw, ch) > 320) {
              cw = Math.round(cw * 0.8);
              ch = Math.round(ch * 0.8);
              canvas.width = cw;
              canvas.height = ch;
              draw();
              dataUrl = canvas.toDataURL('image/jpeg', 0.8);
              tries += 1;
            }
            if (dataUrl.length > 1950000) { reject(new Error('too_big')); return; }
            resolve(dataUrl);
          } catch (e) { reject(e); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function handleImageFile(input) {
    var prefix = input.getAttribute('data-img-upload');
    var file = input.files && input.files[0];
    if (!file) return;
    var status = document.getElementById(prefix + '-img-status');
    function setStatus(text) {
      if (!status) return;
      status.hidden = !text;
      status.textContent = text || '';
    }
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      setStatus('Выберите изображение JPG, PNG или WebP.');
      input.value = '';
      return;
    }
    setStatus('Обрабатываем изображение…');
    compressImageFile(file).then(function (dataUrl) {
      if (apiConfigured()) {
        if (!state.adminToken) { adminSessionExpired(); return null; }
        setStatus('Загружаем на сервер…');
        return apiRequest({ action: 'admin-upload-image', dataUrl: dataUrl }).then(function (data) {
          return data && data.url ? data.url : null;
        });
      }
      return dataUrl;
    }).then(function (url) {
      if (!url) throw new Error('no_url');
      var form = input.closest('form');
      var hidden = form ? form.querySelector('input[type="hidden"][name="' + (prefix === 'mi' ? 'img' : 'image') + '"]') : null;
      if (hidden) hidden.value = url;
      var select = form ? form.querySelector('[data-img-select="' + prefix + '"]') : null;
      if (select) {
        var found = false;
        for (var i = 0; i < select.options.length; i++) if (select.options[i].value === url) found = true;
        if (!found) {
          var op = document.createElement('option');
          op.value = url;
          op.textContent = 'Своё изображение';
          select.appendChild(op);
        }
        select.value = url;
      }
      updateImagePreview(prefix, url);
      setStatus('Фото загружено');
      haptic('light');
      if (form) refreshManagePreview(form);
      setTimeout(function () { if (status && status.textContent === 'Фото загружено') status.hidden = true; }, 1800);
    }).catch(function (err) {
      if (err && err.code === 'unauthorized') { adminSessionExpired(); return; }
      setStatus('Не удалось загрузить фото. Попробуйте другое изображение.');
    }).then(function () { input.value = ''; });
  }
  function optionsEditorHTML(item) {
    var existing = {};
    (item && Array.isArray(item.options) ? item.options : []).forEach(function (g) { if (g && g.id) existing[g.id] = g; });
    var groups = OPTION_PRESETS.map(function (preset) {
      var exGroup = existing[preset.id] || null;
      var enabled = !!exGroup;
      var exById = {};
      if (exGroup) (exGroup.choices || []).forEach(function (c) { exById[c.id] = c; });
      var rows = preset.choices.map(function (pc) {
        var ex = exById[pc.id];
        var on = exGroup ? !!ex : true;
        var label = ex ? ex.label : pc.label;
        var price = ex ? ex.price : pc.price;
        var def = exGroup ? !!(ex && ex.default) : !!pc.default;
        return '<div class="opt-choice-row" data-choice="' + esc(pc.id) + '">' +
          '<label class="opt-check"><input type="checkbox" class="opt-choice-on"' + (on ? ' checked' : '') + '><span></span></label>' +
          '<input type="text" class="opt-choice-label" value="' + esc(label) + '" maxlength="40" aria-label="Название варианта">' +
          '<span class="opt-price-wrap"><input type="number" class="opt-choice-price" value="' + esc(price) + '" min="0" max="100000" step="1" aria-label="Доплата, ₽"><span>₽</span></span>' +
          '<label class="opt-default"><input type="radio" name="optdef-' + esc(preset.id) + '" class="opt-choice-default" value="' + esc(pc.id) + '"' + (def ? ' checked' : '') + '><span>по умолч.</span></label>' +
        '</div>';
      }).join('');
      if (exGroup) {
        (exGroup.choices || []).forEach(function (c) {
          if (preset.choices.some(function (pc) { return pc.id === c.id; })) return;
          rows += '<div class="opt-choice-row" data-choice="' + esc(c.id) + '">' +
            '<label class="opt-check"><input type="checkbox" class="opt-choice-on" checked><span></span></label>' +
            '<input type="text" class="opt-choice-label" value="' + esc(c.label) + '" maxlength="40" aria-label="Название варианта">' +
            '<span class="opt-price-wrap"><input type="number" class="opt-choice-price" value="' + esc(c.price) + '" min="0" max="100000" step="1" aria-label="Доплата, ₽"><span>₽</span></span>' +
            '<label class="opt-default"><input type="radio" name="optdef-' + esc(preset.id) + '" class="opt-choice-default" value="' + esc(c.id) + '"' + (c.default ? ' checked' : '') + '><span>по умолч.</span></label>' +
          '</div>';
        });
      }
      return '<div class="opt-editor' + (enabled ? ' is-on' : '') + '" data-group="' + esc(preset.id) + '">' +
        '<label class="opt-group-head"><input type="checkbox" class="opt-group-on"' + (enabled ? ' checked' : '') + '><span>' + esc(preset.title) + '</span></label>' +
        '<div class="opt-group-body">' +
          '<div class="opt-choices">' + rows + '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    return '<div class="opt-editor-wrap">' +
      '<div class="opt-editor-head">' +
        '<span class="opt-editor-title">Параметры напитка</span>' +
        '<span class="opt-quick">' +
          '<button type="button" class="opt-quick-btn" data-action="opt-preset-drink">Как у напитка</button>' +
          '<button type="button" class="opt-quick-btn" data-action="opt-preset-none">Без параметров</button>' +
        '</span>' +
      '</div>' +
      groups +
    '</div>';
  }
  function collectOptionsFromForm(form) {
    var groups = [];
    form.querySelectorAll('.opt-editor[data-group]').forEach(function (box) {
      var groupOn = box.querySelector('.opt-group-on');
      if (!groupOn || !groupOn.checked) return;
      var gid = box.getAttribute('data-group');
      var preset = OPTION_PRESETS.filter(function (g) { return g.id === gid; })[0] || { id: gid, title: gid };
      var choices = [];
      box.querySelectorAll('.opt-choice-row').forEach(function (row) {
        var on = row.querySelector('.opt-choice-on');
        if (!on || !on.checked) return;
        var cid = row.getAttribute('data-choice');
        var labelIn = row.querySelector('.opt-choice-label');
        var priceIn = row.querySelector('.opt-choice-price');
        var label = String(labelIn && labelIn.value || '').trim().slice(0, 40) || cid;
        var price = Math.max(0, Math.round(Number(priceIn && priceIn.value) || 0));
        choices.push({ id: cid, label: label, price: price, default: false });
      });
      if (!choices.length) return;
      var checkedDef = box.querySelector('.opt-choice-default:checked');
      var defId = checkedDef ? checkedDef.value : '';
      var hasDef = false;
      choices.forEach(function (c) {
        if (c.id === defId && !hasDef) { c.default = true; hasDef = true; }
      });
      if (!hasDef) choices[0].default = true;
      groups.push({ id: gid, title: preset.title || gid, choices: choices });
    });
    return groups;
  }
  function menuItemPreviewHTML(data) {
    var cat = CAT_LABELS[data.cat] || '';
    var price = Math.max(0, Math.round(Number(data.price) || 0));
    var opts = data.options || [];
    return '' +
      '<div class="lp-dish">' +
        '<img class="lp-img" src="' + esc(imageUrl(data.img || 'cheesecake-assorti', 'thumb')) + '" alt="">' +
        '<div class="lp-text">' +
          '<div class="lp-name">' + esc(data.name || 'Название блюда') + '</div>' +
          '<div class="lp-desc">' + esc(data.desc || 'Описание появится здесь') + '</div>' +
          '<div class="lp-row">' +
            '<span class="lp-price">' + esc(money(price)) + '</span>' +
            (cat ? '<span class="lp-cat">' + esc(cat) + '</span>' : '') +
            (data.hidden ? '<span class="lp-hidden">скрыто из меню</span>' : '') +
          '</div>' +
          (opts.length ? '<div class="lp-opts">' + opts.map(function (g) {
            return '<span>' + esc(g.title) + ': ' + esc(g.choices.map(function (c) { return c.label + (c.price ? ' +' + c.price + '₽' : ''); }).join(', ')) + '</span>';
          }).join('') + '</div>' : '<div class="lp-opts lp-opts--none">Без параметров</div>') +
        '</div>' +
      '</div>';
  }
  function updateMenuItemPreview() {
    var form = document.getElementById('manage-item-form');
    var box = document.getElementById('mi-live-preview');
    if (!form || !box) return;
    var data = {
      name: String(form.elements.name.value || '').trim(),
      price: Number(form.elements.price.value) || 0,
      cat: form.elements.cat.value,
      desc: String(form.elements.desc.value || '').trim(),
      img: form.elements.img.value,
      hidden: !!form.elements.hidden.checked,
      options: collectOptionsFromForm(form)
    };
    box.innerHTML = menuItemPreviewHTML(data);
  }
  function updateOfferPreview() {
    var form = document.getElementById('manage-offer-form');
    var box = document.getElementById('mo-live-preview');
    if (!form || !box) return;
    var o = {
      id: 'preview',
      type: form.elements.type.value === 'seasonal' ? 'seasonal' : 'promo',
      title: String(form.elements.title.value || '').trim() || 'Название предложения',
      subtitle: String(form.elements.subtitle.value || '').trim(),
      description: String(form.elements.description.value || '').trim(),
      badge: String(form.elements.badge.value || '').trim(),
      price: Number(form.elements.price.value) || 0,
      oldPrice: Number(form.elements.oldPrice.value) || 0,
      image: form.elements.image.value,
      active: !!form.elements.active.checked,
      startsAt: form.elements.startsAt.value || '',
      endsAt: form.elements.endsAt.value || ''
    };
    box.innerHTML = offerCardHTML(o) +
      (o.active ? '' : '<p class="lp-hidden-note">Выключено — гости не увидят это предложение.</p>') +
      ((o.startsAt || o.endsAt) ? '<p class="lp-hidden-note">Период: ' + esc((o.startsAt || '…') + ' — ' + (o.endsAt || '…')) + '</p>' : '');
  }
  function refreshManagePreview(form) {
    if (!form) return;
    if (form.id === 'manage-item-form') updateMenuItemPreview();
    else if (form.id === 'manage-offer-form') updateOfferPreview();
  }
  function openMenuEditSheet(itemId) {
    var item = null;
    if (itemId) {
      for (var i = 0; i < CAFE.data.items.length; i++) if (CAFE.data.items[i].id === itemId) item = CAFE.data.items[i];
      if (!item) return;
    }
    var selCat = item ? item.cat : MENU_CATS[0];
    var selImg = item && isValidImageValue(item.img) ? item.img : 'cheesecake-assorti';
    openSheet(
      sheetHeader(item ? 'Изменить блюдо' : 'Новое блюдо', 'Сверху — как карточка выглядит у гостей') +
      '<div class="live-preview" id="mi-live-preview">' + menuItemPreviewHTML({ name: item ? item.name : '', price: item ? item.price : 0, cat: selCat, desc: item ? item.desc : '', img: selImg, hidden: item ? item.hidden : false, options: item && item.options ? sanitizeClientOptions(item.options) : [] }) + '</div>' +
      '<form id="manage-item-form" novalidate>' +
        '<input type="hidden" name="itemId" value="' + esc(item ? item.id : '') + '">' +
        '<div class="field">' +
          '<label for="mi-name">Название</label>' +
          '<input id="mi-name" name="name" type="text" maxlength="80" value="' + esc(item ? item.name : '') + '" placeholder="Например, Тыквенный латте" required data-autofocus>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field">' +
            '<label for="mi-price">Цена, ₽</label>' +
            '<input id="mi-price" name="price" type="number" inputmode="numeric" min="0" max="100000" step="1" value="' + esc(item ? item.price : '') + '" placeholder="0" required>' +
          '</div>' +
          '<div class="field">' +
            '<label for="mi-cat">Категория</label>' +
            '<select id="mi-cat" name="cat">' + categoryOptionsHTML(selCat) + '</select>' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<label for="mi-desc">Описание</label>' +
          '<textarea id="mi-desc" name="desc" rows="2" maxlength="300" placeholder="Короткое описание…">' + esc(item ? item.desc : '') + '</textarea>' +
        '</div>' +
        '<div class="field">' +
          '<label>Фото <span>готовое или своё</span></label>' +
          imagePickerHTML('mi', 'img', false, selImg) +
        '</div>' +
        optionsEditorHTML(item) +
        '<label class="check-row"><input type="checkbox" name="hidden"' + (item && item.hidden ? ' checked' : '') + '><span>Скрыть из меню (не показывать гостям)</span></label>' +
        '<p class="field-error" id="manage-item-err" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-cream btn-block">Сохранить</button>' +
      '</form>' +
      '<button type="button" class="sheet-cancel" data-close-sheet>Отмена</button>'
    );
  }
  function openOfferEditSheet(offerId) {
    var o = null;
    if (offerId) {
      (state.offers || []).forEach(function (x) { if (x.id === offerId) o = x; });
      if (!o) return;
    }
    var type = o ? o.type : 'promo';
    var img = o && (o.image === '' || isValidImageValue(o.image)) ? o.image : '';
    var previewOffer = o ? Object.assign({}, o) : {
      type: 'promo', title: '', subtitle: '', description: '', badge: '', price: 0, oldPrice: 0, image: '', active: true, startsAt: '', endsAt: ''
    };
    openSheet(
      sheetHeader(o ? 'Изменить предложение' : 'Новое предложение', 'Карточка сразу появится в меню у гостей') +
      '<div class="live-preview"><div class="live-preview-label">Превью карточки</div><div class="preview-offer-wrap" id="mo-live-preview">' + offerCardHTML(previewOffer) + '</div></div>' +
      '<form id="manage-offer-form" novalidate>' +
        '<input type="hidden" name="offerId" value="' + esc(o ? o.id : '') + '">' +
        '<div class="field-row">' +
          '<div class="field">' +
            '<label for="mo-type">Тип</label>' +
            '<select id="mo-type" name="type">' +
              '<option value="promo"' + (type === 'promo' ? ' selected' : '') + '>Акция</option>' +
              '<option value="seasonal"' + (type === 'seasonal' ? ' selected' : '') + '>Сезонное предложение</option>' +
            '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="mo-badge">Бейдж <span>необязательно</span></label>' +
            '<input id="mo-badge" name="badge" type="text" maxlength="20" value="' + esc(o ? o.badge : '') + '" placeholder="-20% или Новинка">' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<label for="mo-title">Заголовок</label>' +
          '<input id="mo-title" name="title" type="text" maxlength="80" value="' + esc(o ? o.title : '') + '" placeholder="Например, Зимний раф" required data-autofocus>' +
        '</div>' +
        '<div class="field">' +
          '<label for="mo-sub">Подзаголовок <span>необязательно</span></label>' +
          '<input id="mo-sub" name="subtitle" type="text" maxlength="120" value="' + esc(o ? o.subtitle : '') + '" placeholder="Коротко о предложении">' +
        '</div>' +
        '<div class="field">' +
          '<label for="mo-desc">Описание <span>необязательно</span></label>' +
          '<textarea id="mo-desc" name="description" rows="2" maxlength="300" placeholder="Подробности…">' + esc(o ? o.description : '') + '</textarea>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field">' +
            '<label for="mo-price">Цена, ₽</label>' +
            '<input id="mo-price" name="price" type="number" inputmode="numeric" min="0" max="100000" step="1" value="' + esc(o && o.price ? o.price : '') + '" placeholder="0">' +
          '</div>' +
          '<div class="field">' +
            '<label for="mo-old">Старая цена, ₽</label>' +
            '<input id="mo-old" name="oldPrice" type="number" inputmode="numeric" min="0" max="100000" step="1" value="' + esc(o && o.oldPrice ? o.oldPrice : '') + '" placeholder="0">' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<label>Фото <span>готовое или своё</span></label>' +
          imagePickerHTML('mo', 'image', true, img) +
        '</div>' +
        '<label class="check-row"><input type="checkbox" name="active"' + (!o || o.active !== false ? ' checked' : '') + '><span>Показывать гостям</span></label>' +
        '<div class="field-row">' +
          '<div class="field">' +
            '<label for="mo-start">С даты <span>необязательно</span></label>' +
            '<input id="mo-start" name="startsAt" type="date" value="' + esc(o ? o.startsAt : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="mo-end">По дату <span>необязательно</span></label>' +
            '<input id="mo-end" name="endsAt" type="date" value="' + esc(o ? o.endsAt : '') + '">' +
          '</div>' +
        '</div>' +
        '<p class="field-error" id="manage-offer-err" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-cream btn-block">Сохранить</button>' +
      '</form>' +
      '<button type="button" class="sheet-cancel" data-close-sheet>Отмена</button>'
    );
  }
  function submitManageItem(form) {
    if (state.manageBusy) return;
    var err = document.getElementById('manage-item-err');
    var btn = form.querySelector('button[type="submit"]');
    err.hidden = true;
    var itemId = (form.elements.itemId.value || '').trim();
    var name = (form.elements.name.value || '').trim().replace(/\s+/g, ' ');
    var priceNum = Number(form.elements.price.value);
    var cat = form.elements.cat.value;
    var desc = (form.elements.desc.value || '').trim();
    var img = form.elements.img.value;
    var hidden = !!form.elements.hidden.checked;
    if (name.length < 2) { err.textContent = 'Укажите название (минимум 2 символа).'; err.hidden = false; form.elements.name.focus(); return; }
    if (!isFinite(priceNum) || priceNum < 0) { err.textContent = 'Укажите корректную цену.'; err.hidden = false; form.elements.price.focus(); return; }
    priceNum = Math.min(100000, Math.round(priceNum));
    if (MENU_CATS.indexOf(cat) < 0) cat = MENU_CATS[0];
    if (!isValidImageValue(img)) img = 'cheesecake-assorti';
    var options = collectOptionsFromForm(form);
    state.manageBusy = true;
    if (btn) btn.disabled = true;
    if (itemId) {
      var item = null;
      for (var i = 0; i < CAFE.data.items.length; i++) if (CAFE.data.items[i].id === itemId) item = CAFE.data.items[i];
      if (!item) { state.manageBusy = false; if (btn) btn.disabled = false; closeSheet(); rerenderKeepScroll(['admin-manage']); return; }
      item.name = name.slice(0, 80);
      item.price = priceNum;
      item.cat = cat;
      item.desc = desc.slice(0, 300);
      item.img = img;
      delete item.thumb;
      item.hidden = hidden;
      item.options = options.length ? options : undefined;
    } else {
      CAFE.data.items.push({
        id: 'custom-' + Date.now().toString(36), custom: true, cat: cat,
        name: name.slice(0, 80), price: priceNum, img: img, desc: desc.slice(0, 300), hidden: hidden,
        options: options.length ? options : undefined
      });
    }
    persistCatalog().then(function (ok) {
      state.manageBusy = false;
      if (btn) btn.disabled = false;
      if (ok) {
        haptic('medium');
        closeSheet();
        toast('Блюдо сохранено');
      } else {
        applyCatalog(loadJSON(LS.catalog, null) || {});
        rerenderKeepScroll(['admin-manage']);
      }
    });
  }
  function submitManageOffer(form) {
    if (state.manageBusy) return;
    var err = document.getElementById('manage-offer-err');
    var btn = form.querySelector('button[type="submit"]');
    err.hidden = true;
    var offerId = (form.elements.offerId.value || '').trim();
    var title = (form.elements.title.value || '').trim().replace(/\s+/g, ' ');
    if (title.length < 2) { err.textContent = 'Укажите заголовок (минимум 2 символа).'; err.hidden = false; form.elements.title.focus(); return; }
    var priceNum = Number(form.elements.price.value || 0);
    var oldPriceNum = Number(form.elements.oldPrice.value || 0);
    if (!isFinite(priceNum) || priceNum < 0 || !isFinite(oldPriceNum) || oldPriceNum < 0) {
      err.textContent = 'Цены должны быть неотрицательными числами.'; err.hidden = false; return;
    }
    var startsAt = form.elements.startsAt.value || '';
    var endsAt = form.elements.endsAt.value || '';
    if (startsAt && endsAt && startsAt > endsAt) { err.textContent = 'Дата начала не может быть позже даты окончания.'; err.hidden = false; return; }
    var data = {
      type: form.elements.type.value === 'seasonal' ? 'seasonal' : 'promo',
      title: title.slice(0, 80),
      subtitle: (form.elements.subtitle.value || '').trim().slice(0, 120),
      description: (form.elements.description.value || '').trim().slice(0, 300),
      badge: (form.elements.badge.value || '').trim().slice(0, 20),
      price: Math.min(100000, Math.round(priceNum)),
      oldPrice: Math.min(100000, Math.round(oldPriceNum)),
      image: (form.elements.image.value === '' || isValidImageValue(form.elements.image.value)) ? form.elements.image.value : '',
      active: !!form.elements.active.checked,
      startsAt: /^\d{4}-\d{2}-\d{2}$/.test(startsAt) ? startsAt : '',
      endsAt: /^\d{4}-\d{2}-\d{2}$/.test(endsAt) ? endsAt : ''
    };
    state.manageBusy = true;
    if (btn) btn.disabled = true;
    if (offerId) {
      var found = false;
      state.offers = (state.offers || []).map(function (o) {
        if (o.id !== offerId) return o;
        found = true;
        return Object.assign({ id: o.id }, data);
      });
      if (!found) { state.manageBusy = false; if (btn) btn.disabled = false; closeSheet(); return; }
    } else {
      data.id = 'offer-' + Date.now().toString(36);
      state.offers = (state.offers || []).concat([data]);
    }
    persistCatalog().then(function (ok) {
      state.manageBusy = false;
      if (btn) btn.disabled = false;
      if (ok) {
        haptic('medium');
        closeSheet();
        toast('Предложение сохранено');
      } else {
        applyCatalog(loadJSON(LS.catalog, null) || {});
        rerenderKeepScroll(['admin-manage']);
      }
    });
  }

  function submitManageHours(form) {
    if (state.manageBusy) return;
    var err = document.getElementById('manage-hours-err');
    var btn = form.querySelector('button[type="submit"]');
    if (err) err.hidden = true;
    var order = [1, 2, 3, 4, 5, 6, 0];
    var next = [null, null, null, null, null, null, null];
    var openCount = 0;
    for (var oi = 0; oi < order.length; oi++) {
      var idx = order[oi];
      var closedEl = form.elements['closed-' + idx];
      if (closedEl && closedEl.checked) { next[idx] = null; continue; }
      var openEl = form.elements['open-' + idx];
      var closeEl = form.elements['close-' + idx];
      var open = openEl ? String(openEl.value || '').trim() : '';
      var close = closeEl ? String(closeEl.value || '').trim() : '';
      var om = hhmmToMin(open), cm = hhmmToMin(close);
      if (om < 0 || cm < 0) {
        if (err) { err.textContent = 'Укажите время открытия и закрытия: ' + DAY_NAMES_FULL[idx].toLowerCase() + '.'; err.hidden = false; }
        if (openEl && openEl.focus) openEl.focus();
        return;
      }
      if (om >= cm) {
        if (err) { err.textContent = 'Время закрытия должно быть позже открытия: ' + DAY_NAMES_FULL[idx].toLowerCase() + '.'; err.hidden = false; }
        if (closeEl && closeEl.focus) closeEl.focus();
        return;
      }
      next[idx] = { open: minsToHHMM(om), close: minsToHHMM(cm) };
      openCount += 1;
    }
    if (!openCount) {
      if (err) { err.textContent = 'Должен быть хотя бы один рабочий день.'; err.hidden = false; }
      return;
    }
    state.workHours = sanitizeWorkHours(next, FALLBACK_WORK_HOURS);
    state.manageBusy = true;
    if (btn) btn.disabled = true;
    persistCatalog().then(function (ok) {
      state.manageBusy = false;
      if (btn) btn.disabled = false;
      if (ok) {
        haptic('medium');
        toast('Режим работы сохранён');
        rerenderKeepScroll(['admin-manage']);
      } else {
        applyCatalog(loadJSON(LS.catalog, null) || {});
        rerenderKeepScroll(['admin-manage', 'cart', 'about', 'contacts']);
      }
    });
  }

  function adminFindOrder(id) {
    var list = adminOrderList();
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }
  function setOrderStatus(id, status) {
    if (!STATUS[status]) return;
    if (apiConfigured()) {
      if (!state.adminToken) { adminSessionExpired(); return; }
      var current = adminFindOrder(id);
      if (!current || orderStatus(current) === status) return;
      var prevSnapshot = JSON.parse(JSON.stringify(current));
      var at = Date.now();
      // сразу показываем новый статус, не дожидаясь ответа сервера
      current.status = status;
      current.updatedAt = at;
      if (!Array.isArray(current.history)) current.history = [];
      if (!current.history.length || current.history[current.history.length - 1].status !== status) {
        current.history.push({ status: status, at: at });
      }
      state.adminPendingStatus = state.adminPendingStatus || {};
      state.adminPendingStatus[id] = status;
      haptic('medium');
      rerenderKeepScroll(['admin', 'admin-stats', 'orders']);
      // если приняли/отменили последний новый заказ — сигнал прекращаем
      try { syncNewOrderRing(false); } catch (e0) {}
      apiRequest({ action: 'status', id: id, status: status }).then(function (data) {
        var clean = sanitizeOrder(data && data.order);
        if (clean) {
          state.adminOrders = state.adminOrders.map(function (o) {
            return o.id === clean.id ? clean : o;
          });
          if (state.adminPendingStatus) delete state.adminPendingStatus[id];
          state.adminDataSig = '';
          haptic('light');
          rerenderKeepScroll(['admin', 'admin-stats', 'orders']);
          toast('Заказ ' + orderCode(clean) + ' — ' + statusLabel(status, true).toLowerCase());
          try { syncNewOrderRing(false); } catch (e0) {}
        }
      }).catch(function (err) {
        if (state.adminPendingStatus) delete state.adminPendingStatus[id];
        // возвращаем прежний статус, если сервер не принял изменение
        state.adminOrders = state.adminOrders.map(function (o) {
          return o.id === prevSnapshot.id ? prevSnapshot : o;
        });
        state.adminDataSig = '';
        rerenderKeepScroll(['admin', 'admin-stats', 'orders']);
        try { syncNewOrderRing(true); } catch (e0) {}
        if (err && (err.status === 401 || err.code === 'unauthorized')) adminSessionExpired();
        else toast(apiUserMessage(err, 'Не удалось обновить статус'));
      });
      return;
    }
    reloadOrders();
    var order = findOrder(id);
    if (!order || orderStatus(order) === status) return;
    var at = Date.now();
    order.status = status;
    order.updatedAt = at;
    if (!Array.isArray(order.history)) order.history = [];
    order.history.push({ status: status, at: at });
    saveJSON(LS.orders, state.orders);
    haptic('medium');
    rerenderKeepScroll(['admin', 'admin-stats', 'orders']);
    toast('Заказ ' + orderCode(order) + ' — ' + statusLabel(status, true).toLowerCase());
  }
  function openAdminStatusSheet(orderId) {
    if (!apiConfigured()) reloadOrders();
    var o = adminFindOrder(orderId);
    if (!o) return;
    var cur = orderStatus(o);
    var rows = STATUS_ORDER.map(function (st) {
      var active = st === cur;
      return '<button type="button" class="status-option' + (active ? ' is-active' : '') + '" data-action="admin-set-status" data-id="' + esc(o.id) + '" data-status="' + st + '">' +
        '<span class="order-status order-status--' + st + '">' + esc(statusLabel(st, true)) + '</span>' +
        (active ? '<span class="status-option-mark">' + icon('check') + '</span>' : '') +
      '</button>';
    }).join('');
    openSheet(
      sheetHeader('Заказ ' + orderCode(o), 'Выберите новый статус заказа') +
      '<div class="status-options">' + rows + '</div>' +
      '<div class="sheet-actions"><button type="button" class="btn btn-ghost btn-block" data-close-sheet>Закрыть</button></div>'
    );
  }

  function contactsHTML() {
    var ws = workStatus();
    var hoursHtml = scheduleGroups().map(function (g) { return esc(g.label + ' ' + g.time); }).join('<br>');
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
              '<p class="contact-main">Режим работы' +
                '<span class="contact-sub contact-hours">' + hoursHtml + '</span>' +
                '<span class="contact-sub contact-hours-status ' + (ws.open ? 'is-open' : 'is-closed') + '">' + esc(ws.text) + '</span>' +
              '</p>' +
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
            '<iframe class="map-frame" src="' + esc(CFG.mapEmbedUrl || '') + '" title="Кофейня «Кофе и десерты» на карте: ' + esc(CFG.city + ', ' + CFG.address) + '" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms" referrerpolicy="no-referrer"></iframe>' +
          '</div>' +
          '<a class="pill-link map-open" href="' + esc(CFG.mapUrl) + '" target="_blank" rel="noopener noreferrer">' + icon('pin') + 'Открыть в Яндекс Картах</a>' +
        '</div>' +
      '</div>';
  }

  function profileHTML() {
    var name = state.user ? state.user.first_name : '';
    var isVk = !!state.launchQuery || state.inVK;
    return '' +
      '<div class="screen screen--profile decor">' +
        '<button type="button" class="icon-btn glass-btn back-float" data-back data-fallback="#/home" aria-label="Назад">' + icon('back') + '</button>' +
        '<div class="profile-head">' +
          '<img class="profile-logo" src="assets/img/logo.webp" width="144" height="144" alt="Логотип кофейни «Кофе и десерты»">' +
          (name ? '<h1 class="profile-name">' + esc(name) + '</h1>' : '<h1 class="sr-only">Профиль</h1>') +
        '</div>' +
        '<div class="profile-menu" role="group" aria-label="Разделы профиля">' +
          '<button type="button" class="profile-item" style="--i:0" data-action="sheet-profile">' + icon('user') + 'Мой профиль</button>' +
          '<a class="profile-item" style="--i:1" href="#/orders">' + icon('bag') + 'Мои заказы</a>' +
          (isVk ? '<button type="button" class="profile-item" style="--i:2" data-action="sheet-notify">' + icon('bell') + 'Уведомления</button>' : '') +
          '<a class="profile-item" style="--i:3" href="#/contacts">' + icon('pin') + 'Контакты</a>' +
          '<button type="button" class="profile-item" style="--i:4" data-action="sheet-about">' + icon('info') + 'О приложении</button>' +
        '</div>' +
        (isVk ? '<div class="profile-foot">' +
          '<button type="button" class="btn btn-cream btn-block" data-action="sheet-logout">Выйти</button>' +
        '</div>' : '') +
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
      body = '<div class="orders-body">' +
        '<p class="orders-hint">Покажите номер заказа на кассе — по нему мы быстро найдём ваш заказ.</p>' +
        list.map(function (o) {
        var st = orderStatus(o);
        var lines = (Array.isArray(o.items) ? o.items : []).map(function (it) {
          return '<div class="order-line"><span>' + esc(it.name) + ' × ' + esc(it.qty) +
            (it.opts ? '<small class="line-opts">' + esc(it.opts) + '</small>' : '') +
            '</span><span>' + esc(money(it.sum)) + '</span></div>';
        }).join('');
        var readyNote = st === 'ready'
          ? '<div class="order-ready">Заказ готов — покажите номер на кассе</div>'
          : (st === 'canceled' ? '' : '');
        var discountLine = o.discount > 0
          ? '<div class="order-line order-line--discount"><span>Акция 3=2</span><span>−' + esc(money(o.discount)) + '</span></div>'
          : '';
        if (o.welcomeDiscount > 0) {
          discountLine += '<div class="order-line order-line--discount"><span>Скидка за первый заказ</span><span>−' + esc(money(o.welcomeDiscount)) + '</span></div>';
        }
        return '' +
          '<article class="order-card order-card--' + st + '">' +
            '<div class="order-head">' +
              '<span class="order-num">Заказ <span class="order-code">' + esc(orderCode(o)) + '</span></span>' +
              '<span class="order-status order-status--' + st + '">' + esc(statusLabel(st, false)) + '</span>' +
            '</div>' +
            '<div class="order-date">' + esc(formatOrderDate(o.createdAt)) + '</div>' +
            (o.pickup && o.pickup.label ? '<div class="order-pickup">Самовывоз · ' + esc(o.pickup.label) + '</div>' : '') +
            readyNote +
            '<div class="order-lines">' + lines + discountLine + '</div>' +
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
      { id: 'orders', href: '#/orders', label: 'Мои заказы', ico: 'receipt' },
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
    if (name === 'orders') return 'orders';
    if (name === 'about') return 'about';
    return '';
  }

  function headerNavKey(name) {
    if (name === 'menu' || name === 'item') return 'menu';
    if (name === 'about' || name === 'reviews' || name === 'survey') return 'about';
    if (name === 'contacts') return 'contacts';
    if (name === 'orders') return 'orders';
    if (name === 'profile') return 'profile';
    if (name === 'cart') return 'cart';
    return '';
  }
  function renderSiteHeader() {
    var header = document.getElementById('site-header');
    if (!header) return;
    var key = headerNavKey(state.route && state.route.name);
    var links = header.querySelectorAll('[data-header-nav]');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-header-nav') === key) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    }
    var badge = document.getElementById('site-cart-count');
    if (badge) {
      var n = cartCount();
      badge.textContent = n ? String(n) : '';
      badge.hidden = !n;
    }
  }
  function siteFooterHTML() {
    return '' +
      '<footer class="site-footer">' +
        '<div class="site-footer-inner">' +
          '<div class="site-footer-col site-footer-col--brand">' +
            '<a class="site-footer-brand" href="#/home"><img src="assets/img/logo.webp" width="46" height="46" alt=""><b>Кофе и десерты</b></a>' +
            '<p>Уютная кофейня в Костроме. Готовим кофе, десерты и еду на вынос — заказ можно оформить онлайн и забрать без очереди.</p>' +
            '<p class="site-footer-addr">' + esc(CFG.city + ', ' + CFG.address) + (CFG.addressNote ? '<br>' + esc(CFG.addressNote) : '') + '</p>' +
          '</div>' +
          '<div class="site-footer-col">' +
            '<b>Меню</b>' +
            '<a href="#/menu">Кофе и напитки</a>' +
            '<a href="#/menu?cat=desserts">Десерты</a>' +
            '<a href="#/menu?cat=burgers">Бургеры и еда</a>' +
            '<a href="#/menu?cat=pizza">Пицца</a>' +
          '</div>' +
          '<div class="site-footer-col">' +
            '<b>Покупателям</b>' +
            '<a href="#/orders">Мои заказы</a>' +
            '<a href="#/about">О нас</a>' +
            '<a href="#/contacts">Контакты и карта</a>' +
            '<a href="#/reviews">Отзывы</a>' +
            '<a href="#/survey">Оставить отзыв</a>' +
          '</div>' +
          '<div class="site-footer-col">' +
            '<b>Контакты</b>' +
            '<a href="tel:' + esc(CFG.phoneRaw) + '">' + esc(CFG.phone) + '</a>' +
            '<a href="' + esc(CFG.vk) + '" target="_blank" rel="noopener noreferrer">' + esc(CFG.vkLabel) + '</a>' +
            '<a href="legal/terms.html" target="_blank" rel="noopener noreferrer">Пользовательское соглашение</a>' +
            '<a href="legal/privacy.html" target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a>' +
          '</div>' +
        '</div>' +
        '<div class="site-footer-bottom">' +
          '<span>© ' + new Date().getFullYear() + ' Кофе и десерты · ИП Кучерова Ирина Александровна</span>' +
          '<span>ИНН 440100593664 · ОГРНИП 324440000024748</span>' +
        '</div>' +
      '</footer>';
  }

  function render(opts) {
    opts = opts || {};
    var r = state.route;
    var html = '', title = CFG.name, showTabs = false, activeTab = '';
    var isAdminRoute = /^admin/.test(r.name);
    document.documentElement.classList.toggle('is-admin-route', isAdminRoute);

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
      case 'contacts':
        html = contactsHTML(); title = 'Контакты — ' + CFG.name;
        break;
      case 'profile':
        html = profileHTML(); title = 'Профиль — ' + CFG.name;
        break;
      case 'orders':
        html = ordersHTML(); title = 'Мои заказы — ' + CFG.name; showTabs = true; activeTab = 'orders';
        break;
      case 'reviews':
        html = reviewsHTML(); title = 'Отзывы — ' + CFG.name;
        break;
      case 'survey':
        html = surveyHTML(); title = 'Помогите нам стать лучше — ' + CFG.name;
        break;
      case 'admin':
        html = adminHTML(); title = 'Панель кассира — ' + CFG.name;
        break;
      case 'admin-stats':
      case 'admin-surveys':
        html = adminStatsHTML(); title = 'Статистика — ' + CFG.name;
        break;
      case 'admin-manage':
        html = adminManageHTML(); title = 'Управление — ' + CFG.name;
        break;
      default:
        html = homeHTML(); title = CFG.name + ' — уютная кофейня';
        activeTab = '';
    }

    view.innerHTML = html + (isAdminRoute ? '' : siteFooterHTML());
    tabbar.hidden = !showTabs;
    tabbar.innerHTML = showTabs ? tabbarHTML(activeTab) : '';
    document.title = title;
    renderSiteHeader();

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
    renderSiteHeader();
  }

  function refreshDishList() {
    var box = document.getElementById('dish-list');
    if (!box) return;
    var catId = CAFE.getCategory(state.route.params.cat) ? state.route.params.cat : CAFE.data.categories[0].id;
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
    if (!pickupInfo().slots.length) {
      toast('Сейчас нет доступного времени для самовывоза.');
      return;
    }
    var lines = t.lines.map(function (l) {
      return '<div class="sheet-line"><span>' + esc(l.item.name) + ' × ' + l.qty +
        (l.label ? '<small class="line-opts">' + esc(l.label) + '</small>' : '') +
        '</span><span>' + esc(money(l.sum)) + '</span></div>';
    }).join('');
    openSheet(
      sheetHeader('Оформление заказа', 'Самовывоз · ' + esc(CFG.address) + '<br>Забрать: ' + esc(pickupOrderInfo().sheet)) +
      '<div class="sheet-lines">' + lines +
        (t.discount > 0 ? '<div class="sheet-line sheet-line--discount"><span>Акция 3=2 (Чикенбургер бесплатно)</span><span>−' + esc(money(t.discount)) + '</span></div>' : '') +
        (t.welcome > 0 ? '<div class="sheet-line sheet-line--discount"><span>Скидка за первый заказ</span><span>−' + esc(money(t.welcome)) + '</span></div>' : '') +
      '</div>' +
      '<div class="sheet-total"><span>Итого</span><strong>' + esc(money(t.total)) + '</strong></div>' +
      '<p class="sheet-note sheet-note--code">После оформления вы получите номер заказа — покажите его на кассе.</p>' +
      '<form id="checkout-form" novalidate>' +
        '<div class="field">' +
          '<label for="co-name">Имя <span>обязательно</span></label>' +
          '<input id="co-name" name="name" type="text" autocomplete="name" maxlength="60" placeholder="Как к вам обращаться…" value="' + esc(state.user ? state.user.first_name : '') + '" required aria-required="true" aria-describedby="co-name-err" data-autofocus>' +
          '<p class="field-error" id="co-name-err" hidden></p>' +
        '</div>' +
        '<div class="field">' +
          '<label for="co-phone">Телефон <span>обязательно</span></label>' +
          '<input id="co-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="+7 900 000-00-00" required aria-required="true" aria-describedby="co-phone-err">' +
          '<p class="field-error" id="co-phone-err" hidden></p>' +
        '</div>' +
        '<p class="field-error" id="co-api-err" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-cream btn-block">Подтвердить заказ</button>' +
      '</form>' +
      '<button type="button" class="sheet-cancel" data-close-sheet>Вернуться в корзину</button>'
    );
  }

  function submitAdminLogin(form) {
    var input = form.elements.pin;
    var btn = form.querySelector('button[type="submit"]');
    var err = document.getElementById('admin-pin-err');
    var val = String(input.value || '').trim();

    function fail(msg) {
      err.textContent = msg;
      err.hidden = false;
      err.classList.remove('is-info');
      input.setAttribute('aria-invalid', 'true');
      input.value = '';
      input.focus();
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Войти';
      }
      haptic('light');
    }
    function succeed(token, role, expiresInSec) {
      state.adminToken = token || '';
      state.adminRole = role === 'cashier' ? 'cashier' : 'admin';
      state.adminAuthed = true;
      state.adminOrders = [];
      state.adminSurveys = [];
      state.adminOrdersLoaded = false;
      state.adminLoading = false;
      state.adminDataSig = '';
      state.adminPendingStatus = {};
      state.adminFreshIds = {};
      unlockAnnouncements();
      adminSessionSave(state.adminToken, state.adminRole, expiresInSec);
      if (state.adminRole !== 'admin' && isAdminOnlyRoute(state.route.name)) {
        try { history.replaceState(history.state, '', '#/admin'); } catch (e) { location.hash = '#/admin'; }
        state.route = parseRoute();
        state.renderedHash = location.hash;
      }
      haptic('medium');
      render();
      view.scrollTop = 0;
      if (apiConfigured()) {
        loadAdminState();
        if (state.route.name === 'admin') startPolling('admin');
      }
    }

    err.hidden = true;
    input.setAttribute('aria-invalid', 'false');

    if (apiConfigured()) {
      if (!val) { fail('Введите код доступа.'); return; }
      err.textContent = 'Соединяемся с сервером…';
      err.hidden = false;
      err.classList.add('is-info');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Входим…';
      }
      apiRequest({ action: 'admin-login', pin: val }, { noAuth: true }).then(function (data) {
        if (btn) btn.disabled = false;
        if (!data || !data.token) throw Object.assign(new Error('bad_response'), { code: 'bad_response' });
        err.hidden = true;
        err.classList.remove('is-info');
        succeed(data.token, data.role === 'cashier' ? 'cashier' : 'admin', data.expiresIn);
      }).catch(function (e) {
        fail(apiUserMessage(e, 'Не удалось войти. Попробуйте ещё раз.'));
      });
      return;
    }

    if (!CFG.adminPinHash) {
      fail('Вход в локальном режиме отключён: задайте adminPinHash в assets/js/config.js.');
      return;
    }
    if (!val) { fail('Введите код доступа.'); return; }
    if (btn) btn.disabled = true;
    sha256Hex(val).then(function (hash) {
      if (btn) btn.disabled = false;
      if (hash === String(CFG.adminPinHash).toLowerCase()) succeed('', 'admin');
      else fail('Неверный код доступа. Попробуйте ещё раз.');
    }).catch(function () {
      fail('Не удалось проверить код в этом браузере. Откройте приложение по HTTPS.');
    });
  }

  function setSurveyErr(form, qid, msg) {
    var el = form.querySelector('.survey-err[data-err-for="' + qid + '"]');
    if (el) {
      el.textContent = msg || '';
      el.hidden = !msg;
    }
    var node = form.querySelector('[data-q="' + qid + '"]');
    if (node) node.classList.toggle('has-error', !!msg);
  }

  function surveyLabel(map, key) {
    return map[key] || key || '';
  }

  function submitSurvey(form) {
    if (state.surveySending) return;
    var q1 = form.querySelector('input[name="q1"]:checked');
    var q4 = form.querySelector('input[name="q4"]:checked');
    var q6 = form.querySelector('input[name="q6"]:checked');
    var show5 = !!(q4 && q4.value !== 'no');
    var show7 = !!(q6 && q6.value !== 'no');
    var q7Checked = Array.prototype.slice.call(form.querySelectorAll('input[name="q7"]:checked'));
    var invalid = null;
    var apiErr = document.getElementById('survey-api-err');
    var submitBtn = form.querySelector('button[type="submit"]');
    if (apiErr) apiErr.hidden = true;

    ['q1', 'q4', 'q6', 'q7'].forEach(function (qid) { setSurveyErr(form, qid, ''); });

    if (!q1) { setSurveyErr(form, 'q1', 'Выберите один из вариантов.'); invalid = invalid || 'q1'; }
    if (!q4) { setSurveyErr(form, 'q4', 'Выберите один из вариантов.'); invalid = invalid || 'q4'; }
    if (!q6) { setSurveyErr(form, 'q6', 'Выберите один из вариантов.'); invalid = invalid || 'q6'; }
    if (show7 && !q7Checked.length) { setSurveyErr(form, 'q7', 'Выберите хотя бы один вариант.'); invalid = invalid || 'q7'; }

    if (invalid) {
      var firstNode = form.querySelector('[data-q="' + invalid + '"]');
      if (firstNode) {
        try { firstNode.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); } catch (e) {}
        var firstInput = firstNode.querySelector('input');
        if (firstInput) firstInput.focus({ preventScroll: true });
      }
      haptic('light');
      return;
    }

    var q1Map = { daily: 'Каждый день', weekly: 'Несколько раз в неделю', monthly: 'Несколько раз в месяц', rarely: 'Редко' };
    var ynMap = { no: 'Нет, всегда доволен(а)', sometimes: 'Иногда', often: 'Часто' };
    var q7Map = {
      rudeness: 'Недоброжелательность или грубость',
      attention: 'Отсутствие внимания к гостю',
      slow: 'Медленное обслуживание',
      order: 'Невнимательность при принятии заказа',
      other: 'Другое'
    };
    var q7Labels = q7Checked.map(function (i) { return surveyLabel(q7Map, i.value); });
    var otherText = ((form.elements.q7_other && form.elements.q7_other.value) || '').trim().slice(0, 200);

    var surveyPayload = {
      q1: surveyLabel(q1Map, q1.value),
      q2: ((form.elements.q2 && form.elements.q2.value) || '').trim().slice(0, 200),
      q3: ((form.elements.q3 && form.elements.q3.value) || '').trim().slice(0, 200),
      q4: surveyLabel(ynMap, q4.value),
      q5: show5 ? ((form.elements.q5 && form.elements.q5.value) || '').trim().slice(0, 200) : '',
      q6: surveyLabel(ynMap, q6.value),
      q7: show7 ? q7Labels : [],
      q7_other: show7 && q7Checked.some(function (i) { return i.value === 'other'; }) ? otherText : '',
      q8: ((form.elements.q8 && form.elements.q8.value) || '').trim().slice(0, 500),
      q9: ((form.elements.q9 && form.elements.q9.value) || '').trim().slice(0, 1000)
    };

    function finish(saved) {
      state.surveySending = false;
      if (submitBtn) submitBtn.disabled = false;
      var survey = sanitizeSurvey(saved);
      if (!survey) return;
      state.surveys.push(survey);
      if (state.surveys.length > 200) state.surveys = state.surveys.slice(-200);
      saveJSON(LS.surveys, state.surveys);
      postWebhook(CFG.surveyWebhookUrl, survey);
      state.surveySent = true;
      haptic('medium');
      render();
      view.scrollTop = 0;
      view.focus({ preventScroll: true });
      toast('Спасибо за ответы!');
    }

    if (apiConfigured()) {
      state.surveySending = true;
      if (submitBtn) submitBtn.disabled = true;
      apiRequest({ action: 'survey', survey: surveyPayload }).then(function (data) {
        if (!data || !data.survey) throw Object.assign(new Error('bad_response'), { code: 'bad_response' });
        finish(data.survey);
      }).catch(function (err) {
        state.surveySending = false;
        if (submitBtn) submitBtn.disabled = false;
        if (apiErr) {
          apiErr.textContent = apiUserMessage(err, 'Не удалось отправить ответы. Попробуйте ещё раз.');
          apiErr.hidden = false;
        }
        haptic('light');
      });
      return;
    }

    finish(Object.assign({
      id: 's' + Date.now().toString(36) + Math.floor(100 + Math.random() * 900),
      createdAt: Date.now()
    }, surveyPayload));
  }

  function onSubmit(e) {
    var form = e.target;
    if (!form) return;
    if (form.id === 'admin-login-form') { e.preventDefault(); submitAdminLogin(form); return; }
    if (form.id === 'survey-form') { e.preventDefault(); submitSurvey(form); return; }
    if (form.id === 'manage-item-form') { e.preventDefault(); submitManageItem(form); return; }
    if (form.id === 'manage-offer-form') { e.preventDefault(); submitManageOffer(form); return; }
    if (form.id === 'manage-hours-form') { e.preventDefault(); submitManageHours(form); return; }
    if (form.id !== 'checkout-form') return;
    e.preventDefault();
    if (state.checkoutSending) return;
    var nameEl = form.elements.name;
    var phoneEl = form.elements.phone;
    var nameErr = document.getElementById('co-name-err');
    var phoneErr = document.getElementById('co-phone-err');
    var apiErr = document.getElementById('co-api-err');
    var submitBtn = form.querySelector('button[type="submit"]');
    var name = (nameEl.value || '').trim().replace(/\s+/g, ' ');
    var phone = (phoneEl.value || '').trim();
    var digits = phone.replace(/\D/g, '');

    nameErr.hidden = true;
    phoneErr.hidden = true;
    if (apiErr) apiErr.hidden = true;
    nameEl.setAttribute('aria-invalid', 'false');
    phoneEl.setAttribute('aria-invalid', 'false');

    var firstInvalid = null;
    if (name.length < 2) {
      nameErr.textContent = 'Укажите имя — минимум 2 символа.';
      nameErr.hidden = false;
      nameEl.setAttribute('aria-invalid', 'true');
      firstInvalid = nameEl;
    }
    if (digits.length < 10 || digits.length > 15) {
      phoneErr.textContent = 'Укажите телефон: нужно 10–15 цифр, например\u00A0+7\u00A0900\u00A0000-00-00.';
      phoneErr.hidden = false;
      phoneEl.setAttribute('aria-invalid', 'true');
      firstInvalid = firstInvalid || phoneEl;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      haptic('light');
      return;
    }

    var t = totals();
    if (!t.lines.length) { closeSheet(); render(); return; }

    if (!pickupInfo().slots.length) {
      if (apiErr) {
        apiErr.textContent = 'Сейчас нет доступного времени для самовывоза. Попробуйте позже.';
        apiErr.hidden = false;
      }
      haptic('light');
      return;
    }

    var pickup = pickupOrderInfo();
    var apiOrderPayload = {
      action: 'create',
      order: {
        name: name.slice(0, 60),
        phone: phone.slice(0, 20),
        pickup: pickup,
        items: t.lines.map(function (l) { return { id: l.id, qty: l.qty, opts: l.opts }; })
      }
    };

    function finish(savedOrder) {
      state.checkoutSending = false;
      if (submitBtn) submitBtn.disabled = false;
      var order = sanitizeOrder(savedOrder);
      if (!order) return;
      state.orders.unshift(order);
      if (state.orders.length > 60) state.orders = state.orders.slice(0, 60);
      saveJSON(LS.orders, state.orders);
      // приветственная скидка доступна только на первый заказ
      if (!apiConfigured()) {
        saveJSON(LS.welcome, true);
        state.welcome = { eligible: false, amount: 100, loaded: true, checkedAt: Date.now() };
      } else if (order.welcomeDiscount > 0 || state.welcome.eligible) {
        state.welcome = { eligible: false, amount: state.welcome.amount || 100, loaded: true, checkedAt: Date.now() };
      }
      clearCart();
      state.pickup = { mode: 'asap', slot: '', day: '' };
      saveJSON(LS.pickup, state.pickup);
      render();
      haptic('medium');
      postWebhook(CFG.orderWebhookUrl, order);
      openSuccess(order);
    }

    if (apiConfigured()) {
      state.checkoutSending = true;
      if (submitBtn) submitBtn.disabled = true;
      apiRequest(apiOrderPayload).then(function (data) {
        if (!data || !data.order) throw Object.assign(new Error('bad_response'), { code: 'bad_response' });
        finish(data.order);
      }).catch(function (err) {
        state.checkoutSending = false;
        if (submitBtn) submitBtn.disabled = false;
        if (apiErr) {
          apiErr.textContent = apiUserMessage(err, 'Не удалось оформить заказ. Попробуйте ещё раз.');
          apiErr.hidden = false;
        }
        haptic('light');
      });
      return;
    }

    var now = Date.now();
    var seq = nextOrderSeq(now);
    finish({
      id: 'o' + now.toString(36) + Math.floor(100 + Math.random() * 900),
      num: seq,
      code: orderCodeFor(seq, now),
      createdAt: now,
      updatedAt: now,
      name: name.slice(0, 60),
      phone: phone.slice(0, 20),
      items: t.lines.map(function (l) { return { id: l.id, name: l.item.name, opts: l.label, qty: l.qty, price: l.price, sum: l.sum }; }),
      subtotal: t.subtotal,
      discount: t.discount,
      welcomeDiscount: t.welcome,
      promo: t.discount > 0 ? '3=2' : '',
      total: t.total,
      pickup: pickup,
      status: 'new',
      history: [{ status: 'new', at: now }]
    });
  }

  function openSuccess(order) {
    var p = order.pickup || null;
    var when = !p ? '' : (p.mode === 'slot'
      ? 'Забрать ' + p.label + '. '
      : 'Приготовим примерно через 15 минут. ');
    openSheet(
      '<div class="success">' +
        '<div class="success-ico">' + icon('check') + '</div>' +
        '<h2 id="sheet-title" class="sheet-title">Заказ оформлен</h2>' +
        '<div class="success-code" aria-label="Номер заказа ' + esc(orderCode(order)) + '">' + esc(orderCode(order)) + '</div>' +
        '<p class="success-code-label">Номер заказа · покажите его на кассе</p>' +
        '<p class="sheet-sub">' + esc(when) + 'Сумма к оплате: ' + esc(money(order.total)) + '.</p>' +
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
      sheetHeader('Уведомления', 'Приложение может присылать уведомления ВКонтакте о новинках и статусе заказа. Разрешение можно в любой момент отключить здесь или в настройках ВКонтакте.') +
      '<div style="margin-top:10px">' +
        '<div class="switch-row">' +
          '<div class="switch-text"><b id="pref-news-label">Новинки</b><small>Сезонные напитки, десерты и акции.</small></div>' +
          '<button type="button" class="switch" role="switch" aria-checked="' + (state.prefs.news ? 'true' : 'false') + '" aria-labelledby="pref-news-label" data-action="toggle-pref" data-pref="news" data-autofocus></button>' +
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
      '<p class="sheet-note" style="margin-top:12px">«Кофе и десерты» — сайт кофейни в Костроме. Собирайте заказ в меню и забирайте кофе без очереди.</p>' +
      '<div class="kv-list">' +
        '<div class="kv-row"><span>Город</span><span>' + esc(CFG.city) + '</span></div>' +
        '<div class="kv-row"><span>Адрес</span><span>' + esc(CFG.address) + '</span></div>' +
      '</div>' +
      '<div class="sheet-actions">' +
        '<a class="btn btn-cream btn-block" href="#/contacts">Контакты</a>' +
      '</div>' +
      '<div class="about-legal-links">' +
        '<a class="btn btn-ghost btn-block" href="legal/terms.html" target="_blank" rel="noopener noreferrer">Пользовательское соглашение</a>' +
        '<a class="btn btn-ghost btn-block" href="legal/privacy.html" target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a>' +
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

    /* внутренние ссылки ведём через pushState — чтобы iOS-контейнер VK
       не воспринимал переход как новую навигацию и не открывал Safari */
    var link = e.target.closest ? e.target.closest('a[href]') : null;
    if (link) {
      var href = link.getAttribute('href') || '';
      if (href.indexOf('#/') === 0) {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
          e.preventDefault();
          navigate(href);
          return;
        }
      } else if (/^https?:\/\//i.test(href) && state.inVK && window.vkBridge && link.target === '_blank') {
        e.preventDefault();
        try {
          var pr = window.vkBridge.send('VKWebAppOpenURL', { url: href });
          if (pr && pr.catch) pr.catch(function () { window.open(href, '_blank', 'noopener'); });
        } catch (err) {
          window.open(href, '_blank', 'noopener');
        }
        return;
      }
    }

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
          refreshPdpCartButton();
          restartAnimation(el, 'is-bumped');
          toast(uitem.name + ' — добавлено к заказу');
        }
        break;
      }
      case 'pickup-asap': {
        state.pickup = { mode: 'asap', slot: '', day: '' };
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
        var chosen = null;
        if (state.pickup.mode === 'slot') {
          for (var pj = 0; pj < pslots.length; pj++) {
            if (pslots[pj].value === state.pickup.slot && (!state.pickup.day || pslots[pj].date === state.pickup.day)) chosen = pslots[pj];
          }
        }
        if (!chosen) chosen = pslots[0];
        state.pickup = { mode: 'slot', slot: chosen.value, day: chosen.date };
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
        var slotDay = el.getAttribute('data-day') || '';
        if (!slotVal) return;
        var allSlots = buildSlots();
        var picked = null;
        for (var pk = 0; pk < allSlots.length; pk++) {
          if (allSlots[pk].value === slotVal && (!slotDay || allSlots[pk].date === slotDay)) { picked = allSlots[pk]; break; }
        }
        if (!picked) return;
        state.pickup = { mode: 'slot', slot: picked.value, day: picked.date };
        saveJSON(LS.pickup, state.pickup);
        haptic('light');
        var pst3 = view.scrollTop;
        render();
        view.scrollTop = pst3;
        var ps = view.querySelector('[data-action="pickup-slot"][data-slot="' + slotVal + '"][data-day="' + picked.date + '"]');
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
        refreshPdpCartButton();
        restartAnimation(el, 'is-bumped');
        var goCartBtn = document.getElementById('pdp-go-cart');
        if (goCartBtn && !goCartBtn.hidden) restartAnimation(goCartBtn, 'is-bumped');
        toast(aitem.name + ' × ' + state.pdpQty + ' — в корзине');
        break;
      }
      case 'toggle-search': {
        state.searchOpen = !state.searchOpen;
        var params = state.route.params;
        if (!state.searchOpen) {
          delete params.q;
          replaceUrl('#/menu?cat=' + encodeURIComponent(params.cat || CAFE.data.categories[0].id));
        }
        render({ focusSearch: state.searchOpen });
        break;
      }
      case 'clear-search': {
        state.route.params.q = '';
        replaceUrl('#/menu?cat=' + encodeURIComponent(state.route.params.cat || CAFE.data.categories[0].id));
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
        if (state.prefs.news || state.prefs.ordersReady) vkAllowNotifications();
        else vkDenyNotifications();
        haptic('light');
        toast(state.prefs[pref] ? 'Уведомления включены' : 'Уведомления отключены');
        break;
      }
      case 'admin-status': {
        var aId = el.getAttribute('data-id');
        var aSt = el.getAttribute('data-status');
        if (aId && aSt) setOrderStatus(aId, aSt);
        break;
      }
      case 'admin-set-status': {
        var aId2 = el.getAttribute('data-id');
        var aSt2 = el.getAttribute('data-status');
        if (aId2 && aSt2) {
          closeSheet();
          setOrderStatus(aId2, aSt2);
        }
        break;
      }
      case 'admin-status-sheet': {
        var aId3 = el.getAttribute('data-id');
        if (aId3) openAdminStatusSheet(aId3);
        break;
      }
      case 'admin-filter': {
        var af = el.getAttribute('data-filter');
        if (!af) return;
        state.adminFilter = af;
        haptic('light');
        render();
        view.scrollTop = 0;
        break;
      }
      case 'admin-clear-search': {
        state.adminSearch = '';
        render();
        var adminSearchEl = document.getElementById('admin-search');
        if (adminSearchEl) adminSearchEl.focus();
        break;
      }
      case 'admin-refresh': {
        var onStats = state.route.name === 'admin-stats' || state.route.name === 'admin-surveys';
        var onManage = state.route.name === 'admin-manage';
        var doneMsg = onStats ? 'Статистика обновлена' : (onManage ? 'Данные обновлены' : 'Список заказов обновлён');
        if (apiConfigured()) {
          if (!state.adminToken) { adminSessionExpired(); break; }
          loadAdminState({ force: true }).then(function () { toast(doneMsg); });
        } else {
          reloadOrders();
          reloadSurveys();
          var arSt = view.scrollTop;
          render();
          view.scrollTop = arSt;
          toast(doneMsg);
        }
        haptic('light');
        break;
      }
      case 'open-promo': {
        state.promoPick = [];
        haptic('light');
        openPromoSheet();
        break;
      }
      case 'promo-add-burger': {
        var promoId = el.getAttribute('data-id');
        if (promoId && Array.isArray(state.promoPick) && state.promoPick.length < 3) {
          // Чикенбургер обязателен в наборе 3=2: третьим можно выбрать только его
          if (state.promoPick.length === 2 && state.promoPick.indexOf('chickenburger') < 0 && promoId !== 'chickenburger') {
            toast('В наборе 3=2 обязателен Чикенбургер');
            break;
          }
          state.promoPick.push(promoId);
          haptic('light');
          openPromoSheet();
        }
        break;
      }
      case 'promo-remove-burger': {
        var promoIdx = parseInt(el.getAttribute('data-index'), 10);
        if (Array.isArray(state.promoPick) && isFinite(promoIdx) && promoIdx >= 0 && promoIdx < state.promoPick.length) {
          state.promoPick.splice(promoIdx, 1);
          haptic('light');
          openPromoSheet();
        }
        break;
      }
      case 'promo-add-cart': {
        if (Array.isArray(state.promoPick) && state.promoPick.length === 3 && state.promoPick.indexOf('chickenburger') >= 0) {
          var promoPicks = state.promoPick.slice();
          promoPicks.forEach(function (pid) { addToCart(pid, 1); });
          state.promoPick = [];
          closeSheet();
          haptic('medium');
          toast('Акция 3=2 добавлена в корзину');
          location.hash = '#/cart';
        }
        break;
      }
      case 'manage-tab': {
        var mtab = el.getAttribute('data-tab');
        state.manageTab = mtab === 'menu' ? 'menu' : (mtab === 'hours' ? 'hours' : 'offers');
        haptic('light');
        render();
        view.scrollTop = 0;
        break;
      }
      case 'manage-cat': {
        state.manageCat = el.getAttribute('data-cat') || 'all';
        haptic('light');
        var mcSt = view.scrollTop;
        render();
        view.scrollTop = mcSt;
        break;
      }
      case 'manage-clear-search': {
        state.manageQuery = '';
        var msInput = document.getElementById('manage-search');
        if (msInput) {
          msInput.value = '';
          msInput.focus();
        }
        refreshManageMenuList();
        break;
      }
      case 'manage-preview': {
        openManagePreviewSheet();
        break;
      }
      case 'opt-preset-drink': {
        var optForm = el.closest('form');
        if (!optForm) return;
        optForm.querySelectorAll('.opt-editor').forEach(function (box) {
          box.classList.add('is-on');
          var gcb = box.querySelector('.opt-group-on');
          if (gcb) gcb.checked = true;
          box.querySelectorAll('.opt-choice-on').forEach(function (c) { c.checked = true; });
          if (!box.querySelector('.opt-choice-default:checked')) {
            var fd = box.querySelector('.opt-choice-default');
            if (fd) fd.checked = true;
          }
        });
        refreshManagePreview(optForm);
        haptic('light');
        break;
      }
      case 'opt-preset-none': {
        var optForm2 = el.closest('form');
        if (!optForm2) return;
        optForm2.querySelectorAll('.opt-editor').forEach(function (box) {
          box.classList.remove('is-on');
          var gcb2 = box.querySelector('.opt-group-on');
          if (gcb2) gcb2.checked = false;
        });
        refreshManagePreview(optForm2);
        haptic('light');
        break;
      }
      case 'menu-edit': {
        openMenuEditSheet(el.getAttribute('data-id') || null);
        break;
      }
      case 'menu-delete': {
        var mdelId = el.getAttribute('data-id');
        var before = CAFE.data.items.length;
        CAFE.data.items = CAFE.data.items.filter(function (it) { return !(it.custom && it.id === mdelId); });
        if (CAFE.data.items.length === before) return;
        persistCatalog().then(function (ok) {
          if (ok) toast('Блюдо удалено');
          else { applyCatalog(loadJSON(LS.catalog, null) || {}); rerenderKeepScroll(['admin-manage']); }
        });
        haptic('light');
        break;
      }
      case 'offer-edit': {
        openOfferEditSheet(el.getAttribute('data-id') || null);
        break;
      }
      case 'offer-delete': {
        var odelId = el.getAttribute('data-id');
        var prevOffers = state.offers;
        state.offers = (state.offers || []).filter(function (o) { return o.id !== odelId; });
        if (state.offers.length === prevOffers.length) return;
        persistCatalog().then(function (ok) {
          if (ok) toast('Предложение удалено');
          else { applyCatalog(loadJSON(LS.catalog, null) || {}); rerenderKeepScroll(['admin-manage']); }
        });
        haptic('light');
        break;
      }
      case 'admin-toggle-sound': {
        state.adminSound = !state.adminSound;
        saveJSON(LS.adminSound, state.adminSound);
        haptic('light');
        var keysBox = document.getElementById('admin-keys');
        if (keysBox) keysBox.innerHTML = adminKeysHTML();
        if (state.adminSound) {
          unlockAnnouncements();
          try { playChime(); } catch (e) {}
          try { syncNewOrderRing(false); } catch (e) {}
        } else {
          stopNewOrderRing();
        }
        toast(state.adminSound ? 'Звук объявлений включён' : 'Звук объявлений выключен');
        var soundBtn = document.querySelector('[data-action="admin-toggle-sound"]');
        if (soundBtn) soundBtn.focus({ preventScroll: true });
        break;
      }
      case 'admin-logout': {
        stopNewOrderRing();
        stopPolling();
        state.adminAuthed = false;
        state.adminToken = '';
        state.adminRole = '';
        state.adminOrders = [];
        state.adminSurveys = [];
        state.adminOrdersLoaded = false;
        state.adminLoading = false;
        state.adminDataSig = '';
        state.adminPendingStatus = {};
        state.adminFreshIds = {};
        state.adminFilter = 'active';
        state.adminSearch = '';
        adminSessionClear();
        if (state.toastTimer) { clearTimeout(state.toastTimer); state.toastTimer = null; }
        try { toastEl.classList.remove('is-visible'); } catch (e) {}
        render();
        view.scrollTop = 0;
        break;
      }
      default:
        break;
    }
  }

  function syncSurveyFollow() {
    var form = document.getElementById('survey-form');
    if (!form) return;
    var q4 = form.querySelector('input[name="q4"]:checked');
    var q6 = form.querySelector('input[name="q6"]:checked');
    var show5 = !!(q4 && q4.value !== 'no');
    var show7 = !!(q6 && q6.value !== 'no');
    var q5 = form.querySelector('[data-q="q5"]');
    var q7 = form.querySelector('[data-q="q7"]');
    if (q5) q5.hidden = !show5;
    if (q7) q7.hidden = !show7;
    var other = form.querySelector('input[name="q7"][value="other"]');
    var wrap = document.getElementById('q7-other-wrap');
    if (wrap) wrap.hidden = !(show7 && other && other.checked);
    if (!show5) setSurveyErr(form, 'q5', '');
    if (!show7) setSurveyErr(form, 'q7', '');
  }

  function onDocumentChange(e) {
    var t = e.target;
    if (t && t.matches && t.matches('[data-img-upload]')) {
      handleImageFile(t);
      return;
    }
    if (t && t.closest && t.closest('#manage-hours-form')) {
      if (t.matches && t.matches('input[type="checkbox"][name^="closed-"]')) {
        var hrow = t.closest('.hours-edit-row');
        if (hrow) {
          var htimes = hrow.querySelectorAll('input[type="time"]');
          for (var hi = 0; hi < htimes.length; hi++) htimes[hi].disabled = t.checked;
        }
      }
      return;
    }
    if (t && t.closest && t.closest('#manage-item-form, #manage-offer-form')) {
      var form = t.closest('form');
      if (t.matches('[data-img-select]')) {
        var prefix = t.getAttribute('data-img-select');
        var hidden = form.querySelector('input[type="hidden"][name="' + (prefix === 'mi' ? 'img' : 'image') + '"]');
        if (hidden) hidden.value = t.value;
        updateImagePreview(prefix, t.value);
        var st = document.getElementById(prefix + '-img-status');
        if (st) st.hidden = true;
      } else if (t.matches('.opt-group-on')) {
        var box = t.closest('.opt-editor');
        if (box) {
          box.classList.toggle('is-on', t.checked);
          if (t.checked && !box.querySelector('.opt-choice-default:checked')) {
            var firstDef = box.querySelector('.opt-choice-default');
            if (firstDef) firstDef.checked = true;
          }
        }
      }
      refreshManagePreview(form);
      return;
    }
    if (t && t.closest && t.closest('#survey-form')) {
      if (t.name) setSurveyErr(t.form, t.name, '');
      syncSurveyFollow();
      return;
    }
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
    if (e.target && e.target.id === 'manage-search') {
      state.manageQuery = e.target.value;
      refreshManageMenuList();
      return;
    }
    if (e.target && e.target.closest && e.target.closest('#manage-item-form, #manage-offer-form')) {
      refreshManagePreview(e.target.closest('form'));
      return;
    }
    if (e.target && e.target.id === 'admin-search') {
      state.adminSearch = e.target.value;
      var adminClr = view.querySelector('.admin-search .search-clear');
      if (adminClr) adminClr.hidden = !e.target.value;
      refreshAdminFeed();
      return;
    }
    if (e.target && e.target.id === 'menu-search') {
      var val = e.target.value;
      state.route.params.q = val;
      var cat = state.route.params.cat || CAFE.data.categories[0].id;
      var hash = '#/menu?cat=' + encodeURIComponent(cat) + (val ? '&q=' + encodeURIComponent(val) : '');
      replaceUrl(hash);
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

  function handleRouteChange() {
    if (location.hash === state.renderedHash) return;
    stopNewOrderRing();
    stopPolling();
    closeSheet();
    if (state.toastTimer) { clearTimeout(state.toastTimer); state.toastTimer = null; }
    toastEl.classList.remove('is-visible');
    state.route = parseRoute();
    state.searchOpen = state.route.name === 'menu' && !!String(state.route.params.q || '').trim();
    state.pdpId = null;
    state.surveySent = false;
    reloadOrders();
    render({ animate: true });
    view.scrollTop = 0;
    view.focus({ preventScroll: true });
    state.renderedHash = location.hash;
    syncRouteData();
  }

  /* ---------- синхронизация между вкладками одного браузера ---------- */
  window.addEventListener('storage', function (e) {
    if (!e || !e.key) return;
    if (e.key === LS.orders) {
      if (apiConfigured() && state.route.name === 'admin') return;
      reloadOrders();
      if (state.route.name === 'orders' || (!apiConfigured() && state.route.name === 'admin')) {
        var st = view.scrollTop;
        render();
        view.scrollTop = st;
      }
    } else if (e.key === LS.surveys && !apiConfigured()) {
      reloadSurveys();
      if (state.route.name === 'admin-stats' || state.route.name === 'admin-surveys') {
        var st3 = view.scrollTop;
        render();
        view.scrollTop = st3;
      }
    }
  });

  /* ---------- экран загрузки: предзагружаем логотип, hero и фото меню ---------- */
  function runSplashPreload() {
    var splash = document.getElementById('splash');
    if (!splash) return;
    var fill = document.getElementById('splash-fill');
    var sub = document.getElementById('splash-sub');
    var urls = [];
    function addUrl(u) { if (u && urls.indexOf(u) < 0) urls.push(u); }
    ['assets/img/logo.webp', 'assets/img/hero.webp', 'assets/img/interior.webp',
      'assets/img/leaves.webp', 'assets/img/leaves-2.webp', 'assets/img/steam.jpg', 'assets/img/bokeh.jpg'].forEach(addUrl);
    (CAFE.data.items || []).forEach(function (it) {
      if (!it) return;
      addUrl(imageUrl(it.thumb || it.img, 'thumb'));
      addUrl(imageUrl(it.img)); // большие фото для карточки товара
    });
    (state.offers || []).forEach(function (o) {
      if (!o || !o.image) return;
      addUrl(imageUrl(o.image, 'wide'));
    });
    var total = urls.length, done = 0, finished = false;
    var startedAt = Date.now();
    function update() {
      var pct = total ? Math.round(done / total * 100) : 100;
      if (fill) fill.style.width = Math.max(4, pct) + '%';
      if (sub) sub.textContent = pct >= 100 ? 'Готово!' : ('Загружаем меню… ' + pct + '%');
    }
    function finish() {
      if (finished) return;
      finished = true;
      var wait = Math.max(0, 420 - (Date.now() - startedAt));
      setTimeout(function () {
        if (fill) fill.style.width = '100%';
        if (sub) sub.textContent = 'Готово!';
        splash.classList.add('is-hidden');
        setTimeout(function () {
          if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
        }, 480);
      }, wait);
    }
    update();
    if (!total) { finish(); return; }
    urls.forEach(function (u) {
      var img = new Image();
      var settled = false;
      function onDone() {
        if (settled) return;
        settled = true;
        done += 1;
        update();
        if (done >= total) finish();
      }
      img.onload = onDone;
      img.onerror = onDone;
      img.src = u;
    });
    // страховка: даже на очень медленной сети не держим экран загрузки дольше 8 с
    setTimeout(finish, 8000);
  }

  /* ---------- согласие с пользовательским соглашением и политикой (п. 1.1.4 правил VK) ---------- */
  function legalAccepted() {
    try {
      var d = loadJSON(LS.legal, null);
      return !!(d && d.version === LEGAL_VERSION && d.acceptedAt);
    } catch (e) { return false; }
  }
  function initLegalGate() {
    var gate = document.getElementById('legal-gate');
    if (!gate) return;
    if (legalAccepted()) {
      gate.hidden = true;
      document.documentElement.classList.remove('legal-locked');
      return;
    }
    gate.hidden = false;
    document.documentElement.classList.add('legal-locked');
    var chk = document.getElementById('legal-gate-check-box');
    var btn = document.getElementById('legal-gate-accept');
    if (chk && btn) {
      chk.checked = false;
      btn.disabled = true;
      chk.addEventListener('change', function () { btn.disabled = !chk.checked; });
      btn.addEventListener('click', function () {
        if (!chk.checked) return;
        try { saveJSON(LS.legal, { version: LEGAL_VERSION, acceptedAt: Date.now() }); } catch (e) {}
        gate.hidden = true;
        document.documentElement.classList.remove('legal-locked');
        haptic('light');
      });
    }
  }

  /* ---------- старт ---------- */
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('input', onDocumentInput);
  document.addEventListener('change', onDocumentChange);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onDocumentKeydown);
  window.addEventListener('popstate', handleRouteChange);
  window.addEventListener('hashchange', handleRouteChange);
  // Звук готовим только в панели сотрудников; в гостевой части приложения
  // никакие звуки не воспроизводятся и не разблокируются.
  function unlockIfStaff() {
    if (state.route && state.route.name === 'admin') unlockAnnouncements();
  }
  document.addEventListener('pointerdown', unlockIfStaff, { passive: true });
  document.addEventListener('keydown', unlockIfStaff);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { stopAdminAudio(); return; }
    if (state.route.name === 'admin' && apiConfigured() && state.adminAuthed && state.adminToken) {
      unlockAnnouncements();
      loadAdminState();
      startPolling('admin');
    } else if (state.route.name === 'orders' && apiConfigured()) {
      loadCustomerStatuses();
      startPolling('orders');
    }
  });
  window.addEventListener('focus', function () {
    if (document.hidden) return;
    if (state.route.name === 'admin' && apiConfigured() && state.adminAuthed && state.adminToken && !pollTimer) {
      loadAdminState();
      startPolling('admin');
    }
  });

  initLegalGate();

  var initialHash = location.hash;
  if (!initialHash) {
    initialHash = '#/home';
    try {
      var initQuery = new URLSearchParams(location.search);
      // По прямой ссылке ВК вида vk.com/app54970587#admin=1 символы после # приходят
      // в параметре hash, а не в location.hash — учитываем оба варианта.
      var launchRaw = String(initQuery.get('hash') || '').replace(/^#/, '');
      var launchQuery = null;
      try { launchQuery = new URLSearchParams(launchRaw); } catch (e2) {}
      var launchIsAdmin = (launchQuery && (launchQuery.get('admin') === '1' || launchQuery.get('route') === 'admin')) ||
        /(?:^|[#&?])admin=1(?:$|&)/.test(launchRaw) || /^(?:\/)?admin(?:\?|$)/.test(launchRaw);
      var launchIsStats = launchQuery && launchQuery.get('route') === 'admin-stats';
      if (initQuery.get('admin') === '1' || initQuery.get('route') === 'admin' || launchIsAdmin) initialHash = '#/admin';
      else if (initQuery.get('route') === 'admin-stats' || launchIsStats) initialHash = '#/admin-stats';
    } catch (e) {}
  }
  try {
    history.replaceState({ cafeApp: true, depth: 0 }, '', initialHash);
  } catch (e) {
    if (!location.hash) location.hash = initialHash;
  }
  state.route = parseRoute();
  state.searchOpen = state.route.name === 'menu' && !!String(state.route.params.q || '').trim();
  state.renderedHash = location.hash;
  reloadOrders();
  reloadSurveys();
  render({ animate: true });
  syncRouteData();
  runSplashPreload();
  initVK();
})();
