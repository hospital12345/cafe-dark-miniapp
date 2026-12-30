/* Общий API кофейни «Кофе и десерты» — Cloudflare Worker + KV.
   Публичные действия: оформление заказа, анкета и проверка статусов
   своих заказов по id+коду (отзывы гостей теперь только на Яндекс Картах).
   Панель кассира: вход по серверному PIN, чтение всех заказов и анкет,
   смена статусов — только по подписанному токену (HMAC-SHA256).

   Как подключить (бесплатно, ~7 минут):
   1. Cloudflare → Storage & Databases → KV → Create namespace (например, CAFE_DATA).
   2. Workers & Pages → Create Worker → вставьте этот код → Deploy.
   3. Settings → Bindings → Add → KV namespace:
        Variable name: CAFE_DATA, KV namespace: созданный выше.
      Settings → Variables and Secrets → Add:
        ADMIN_PIN      — код владельца (минимум 6 символов, не 2468);
        CASHIER_PIN    — код кассира (минимум 6 символов; без него вход кассира закрыт);
        SESSION_SECRET — длинная случайная строка (32+ символа, например
                         `openssl rand -hex 32` или пароль-менеджер);
        ALLOWED_ORIGINS — необязательно: дополнительные Origin через запятую
                          (прод-хост VK и GitHub Pages уже разрешены по шаблону).
      Сохраните и задеплойте.
   4. В assets/js/config.js укажите:
        ordersApiUrl: 'https://<имя-воркера>.<логин>.workers.dev/api'
   5. В приложении откройте «Панель кассира», введите ADMIN_PIN.
   Без ADMIN_PIN и SESSION_SECRET вход в панель закрыт (fail closed).

   Важно: лимиты запросов в KV приблизительные (KV — eventually consistent).
   Для больших нагрузок замените хранилище на Durable Object / D1. */

const API_PATH = '/api';
const MAX_BODY = 16384;
const MAX_UPLOAD_BODY = 2500000;
const MAX_ORDERS = 300;
const MAX_SURVEYS = 500;
const TOKEN_TTL_SEC = 12 * 60 * 60;
const ALLOWED_STATUSES = ['new', 'preparing', 'ready', 'done', 'canceled'];
const WELCOME_DISCOUNT = 100; // скидка на первый заказ пользователя в приложении

/* Режим работы по дням недели: индекс 0 — воскресенье, 1 — понедельник, …, 6 — суббота. */
const DEFAULT_WORK_HOURS = [
  { open: '12:00', close: '18:00' }, // воскресенье
  { open: '16:00', close: '21:00' }, // понедельник
  { open: '16:00', close: '21:00' }, // вторник
  { open: '16:00', close: '21:00' }, // среда
  { open: '16:00', close: '21:00' }, // четверг
  { open: '16:00', close: '21:00' }, // пятница
  { open: '10:00', close: '18:00' }  // суббота
];
const DAY_NAMES_PREP = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
const DAY_NAMES_CAP_PREP = ['В воскресенье', 'В понедельник', 'Во вторник', 'В среду', 'В четверг', 'В пятницу', 'В субботу'];

/* Лимиты по IP (счётчики в памяти изолята, сырой IP никуда не сохраняем). */
const RATE_LIMITS = {
  'create':        { limit: 5,   window: 120 }, // заказы: 5 за 2 минуты с IP
  'survey':        { limit: 2,   window: 900 }, // анкеты: 2 за 15 минут
  'statuses':      { limit: 30,  window: 60 },  // проверка статусов своих заказов
  'catalog':       { limit: 120, window: 60 },  // публичное меню и акции
  'welcome':       { limit: 60,  window: 60 },  // проверка доступности скидки за первый заказ
  'admin-login':   { limit: 5,   window: 300 }, // защита PIN от перебора
  'admin-state':   { limit: 60,  window: 60 },
  'admin-save-content': { limit: 30, window: 60 },
  'admin-upload-image': { limit: 20, window: 60 },
  'status':        { limit: 120, window: 60 }
};

const MENU_IMAGES = ['raf-persian', 'raf-aperol', 'glintwein', 'raf-raspberry-ginger', 'espresso', 'americano', 'latte', 'cappuccino', 'hotchocolate', 'smoothie-mango', 'smoothie-strawberry', 'milkshake', 'tea-pot', 'bubble-taro', 'bubble-tiffany', 'bubble-pink', 'bubble-coffee', 'bubble-bounty', 'cheesecake-assorti', 'berliner', 'donat-assorti', 'cookie', 'burger-beef', 'burger-chicken', 'chickenburger', 'caesar', 'pelmeni', 'roti-ham', 'hotdog-french', 'hotdog-danish', 'sandwich-ham-cheese', 'pizza-carbonara', 'pizza-pepperoni', 'pizza-margherita', 'pizza-four-cheese'];
const MENU_CATS = ['seasonal', 'coffee', 'drinks', 'bubble', 'desserts', 'burgers', 'food', 'pizza'];
const OFFER_IMAGES = [''].concat(MENU_IMAGES, ['hero', 'interior']);

/* ---------- меню и цены (должны совпадать с assets/js/data.js) ---------- */
function optSize(smallLabel, largeLabel, extra) {
  return { small: [smallLabel, 0, true], large: [largeLabel, extra] };
}
const COFFEE_SIZES = optSize('250 мл', '350 мл', 30);
const MENU = {
  'raf-persian':          { name: 'Раф Персидский пряный', price: 250, options: {} },
  'raf-aperol':           { name: 'Раф Апероль', price: 250, options: {} },
  'glintwein':            { name: 'Согревающий глинтвейн б/а', price: 180, options: {} },
  'raf-raspberry-ginger': { name: 'Раф Малиновый Имбирь', price: 250, options: {} },
  'espresso':     { name: 'Эспрессо', price: 129, options: { size: optSize('30 мл', '50 мл', 40) } },
  'americano':    { name: 'Американо', price: 149, options: { size: COFFEE_SIZES } },
  'latte':        { name: 'Латте', price: 169, options: { size: COFFEE_SIZES } },
  'cappuccino':   { name: 'Капучино', price: 169, options: { size: COFFEE_SIZES } },
  'hotchocolate': { name: 'Горячий шоколад', price: 169, options: { size: COFFEE_SIZES } },
  'smoothie-mango':      { name: 'Смузи манго', price: 250, options: {} },
  'smoothie-strawberry': { name: 'Смузи клубника-банан', price: 250, options: {} },
  'milkshake': {
    name: 'Молочный коктейль', price: 250,
    options: {
      flavor: { plombir: ['Пломбир', 0, true], strawberry: ['Клубника', 0], chocolate: ['Шоколад', 0] },
      topping: { none: ['Без украшения', 0, true], decor: ['Украсить', 100] }
    }
  },
  'tea-pot': {
    name: 'Чай в чайнике', price: 200,
    options: {
      size: optSize('600 мл', '900 мл', 100),
      sort: {
        assam: ['Ассам', 0, true], sigurd: ['Sigurd', 0], mountain: ['Горные травы', 0], thyme: ['Чабрец', 0],
        mint: ['Марокканская мята', 0], berries: ['Лесные ягоды', 0], taiga: ['Таёжный сбор', 0], dahong: ['Дахун пао', 0]
      }
    }
  },
  'bubble-taro':    { name: 'Таро', price: 270, options: {} },
  'bubble-tiffany': { name: 'Тиффани', price: 270, options: {} },
  'bubble-pink':    { name: 'Розовое печенье', price: 270, options: {} },
  'bubble-coffee':  { name: 'Кофейный', price: 350, options: {} },
  'bubble-bounty':  { name: 'Баунти', price: 350, options: {} },
  'cheesecake': { name: 'Чизкейк в ассортименте', price: 150, options: {} },
  'berliner':   { name: 'Берлингер', price: 60, options: {} },
  'donut':      { name: 'Донат в ассортименте', price: 120, options: {} },
  'cookie':     { name: 'Кукис шоколадный', price: 100, options: {} },
  'burger-beef':    { name: 'Бургер с мраморной говядиной большой', price: 350, options: {} },
  'burger-chicken': { name: 'Бургер с курицей большой', price: 300, options: {} },
  'chickenburger':  { name: 'Чикенбургер', price: 100, options: {} },
  'caesar':     { name: 'Салат цезарь с курицей', price: 250, options: {} },
  'pelmeni':    { name: 'Пельмени домашние', price: 250, options: {} },
  'roti-ham':       { name: 'Лепёшка Роти пармезан и ветчина', price: 150, options: {} },
  'hotdog-french':  { name: 'Хот-дог французский', price: 150, options: {} },
  'hotdog-danish':  { name: 'Хот-дог датский', price: 200, options: {} },
  'sandwich-ham-cheese': { name: 'Сэндвич ветчина и сыр', price: 200, options: {} },
  'pizza-carbonara':  { name: 'Пицца чиз карбонара', price: 600, options: {} },
  'pizza-pepperoni':  { name: 'Пицца пепперони', price: 550, options: {} },
  'pizza-margherita': { name: 'Пицца маргарита', price: 500, options: {} },
  'pizza-four-cheese': { name: 'Пицца 4 сыра', price: 600, options: {} }
};

/* ---------- утилиты ---------- */
function cleanStr(value, max) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}
function cleanInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}
function isSiteOrigin(origin) {
  return origin === 'https://kostromafastfood.ru' ||
    origin === 'https://www.kostromafastfood.ru' ||
    origin === 'https://hospital12345.github.io' ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
}
function isAllowedOrigin(origin, env) {
  if (!origin) return false;
  if (/^https:\/\/prod-app54970587-[a-z0-9]+\.pages-ac\.vk-apps\.ru$/.test(origin)) return true;
  if (/^https:\/\/stage-app54970587-[a-z0-9]+\.pages\.vk-apps\.ru$/.test(origin)) return true;
  if (isSiteOrigin(origin)) return true;
  const extra = String(env.ALLOWED_ORIGINS || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  return extra.indexOf(origin) >= 0;
}
function headersFor(origin, env, preflight) {
  const h = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
  };
  if (origin && isAllowedOrigin(origin, env)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Vary'] = 'Origin';
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    h['Access-Control-Max-Age'] = '600';
  }
  return h;
}
function json(data, status, origin, env, extra) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign(headersFor(origin, env), extra || {})
  });
}
function fail(code, status, origin, env, extra) {
  return json(Object.assign({ ok: false, error: code }, extra || {}), status, origin, env, extra && extra.retryAfter ? { 'Retry-After': String(extra.retryAfter) } : null);
}
function toHex(buf) {
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}
function timingSafeEqual(a, b) {
  const sa = String(a), sb = String(b);
  let diff = sa.length ^ sb.length;
  for (let i = 0; i < Math.max(sa.length, sb.length); i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}
async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return toHex(sig);
}
async function hashIp(ip) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cafe-ip:' + ip));
  return toHex(digest).slice(0, 24);
}
function moscowParts(nowMs) {
  const d = new Date(nowMs + 3 * 60 * 60 * 1000); // UTC+3, без перехода на летнее время
  return {
    y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, day: d.getUTCDate(),
    weekday: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes()
  };
}
function dateKey(p) { return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.day).padStart(2, '0'); }
function hhmmToMin(value) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) return -1;
  return Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
}
function minToHHMM(m) {
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
function cloneWorkHours(list) {
  return (Array.isArray(list) ? list : []).slice(0, 7).map(function (d) {
    return d && typeof d === 'object' ? { open: d.open, close: d.close } : null;
  });
}
function sanitizeWorkHours(raw, fallback) {
  const fb = Array.isArray(fallback) && fallback.length === 7 ? fallback : DEFAULT_WORK_HOURS;
  if (!Array.isArray(raw) || raw.length !== 7) return cloneWorkHours(fb);
  const out = [];
  for (let i = 0; i < 7; i++) {
    const it = raw[i];
    if (it === null || it === undefined || (it && typeof it === 'object' && it.closed === true)) {
      out.push(null);
      continue;
    }
    if (typeof it !== 'object') {
      const def = DEFAULT_WORK_HOURS[i];
      out.push(def ? { open: def.open, close: def.close } : null);
      continue;
    }
    const open = typeof it.open === 'string' ? it.open.trim() : '';
    const close = typeof it.close === 'string' ? it.close.trim() : '';
    const om = hhmmToMin(open);
    const cm = hhmmToMin(close);
    if (om < 0 || cm < 0 || om >= cm) {
      const def = DEFAULT_WORK_HOURS[i];
      out.push(def ? { open: def.open, close: def.close } : null);
    } else {
      out.push({ open: minToHHMM(om), close: minToHHMM(cm) });
    }
  }
  return out;
}
function isOpenAt(schedule, nowMs) {
  const p = moscowParts(nowMs);
  const day = Array.isArray(schedule) ? schedule[p.weekday] : null;
  if (!day) return false;
  const om = hhmmToMin(day.open);
  const cm = hhmmToMin(day.close);
  return om >= 0 && cm > om && p.minutes >= om && p.minutes < cm;
}
function canPickupAsap(schedule, nowMs) {
  const p = moscowParts(nowMs);
  const day = Array.isArray(schedule) ? schedule[p.weekday] : null;
  if (!day) return false;
  const om = hhmmToMin(day.open);
  const cm = hhmmToMin(day.close);
  return om >= 0 && cm > om && p.minutes >= om && p.minutes + 15 <= cm;
}
function dayKeyUtc(mid) {
  const d = new Date(mid);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
}
function orderCodeFor(num, nowMs) {
  const p = moscowParts(nowMs);
  const letter = 'ABCDEFG'[(p.weekday + 6) % 7];
  return letter + '-' + (num < 10 ? '00' : num < 100 ? '0' : '') + num;
}
function getDefaultChoice(group) {
  const keys = Object.keys(group);
  for (let i = 0; i < keys.length; i++) if (group[keys[i]][2]) return keys[i];
  return keys[0];
}
function optionLabel(groupId, choiceId, label) {
  return groupId === 'milk' && choiceId !== 'none' ? label + ' молоко' : label;
}
function sanitizeOptions(raw) {
  const groups = [];
  (Array.isArray(raw) ? raw : []).slice(0, 6).forEach(function (g) {
    if (!g || typeof g !== 'object') return;
    const gid = String(g.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
    if (!gid || groups.some(function (x) { return x.id === gid; })) return;
    const title = cleanStr(g.title, 40) || gid;
    const choices = [];
    const seen = {};
    (Array.isArray(g.choices) ? g.choices : []).slice(0, 12).forEach(function (c) {
      if (!c || typeof c !== 'object') return;
      const cid = String(c.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
      const label = cleanStr(c.label, 40);
      if (!cid || !label || seen[cid]) return;
      seen[cid] = true;
      choices.push({ id: cid, label: label, price: cleanInt(c.price, 0, 100000, 0), default: !!c.default });
    });
    if (!choices.length) return;
    let hasDefault = false;
    choices.forEach(function (c) {
      if (c.default && !hasDefault) hasDefault = true;
      else c.default = false;
    });
    if (!hasDefault) choices[0].default = true;
    groups.push({ id: gid, title: title, choices: choices });
  });
  return groups;
}
function isAllowedImageValue(v) {
  if (typeof v !== 'string') return false;
  if (MENU_IMAGES.indexOf(v) >= 0) return true;
  return /^https:\/\/[a-z0-9.-]+(?:\/[a-z0-9_\/-]+)?\?id=img-[a-z0-9]+$/i.test(v) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/image\?id=img-[a-z0-9]+$/i.test(v);
}
function staticOptionsToGroups(optsObj) {
  return Object.keys(optsObj || {}).map(function (gid) {
    const group = optsObj[gid];
    return {
      id: gid, title: gid,
      choices: Object.keys(group).map(function (cid) {
        return { id: cid, label: group[cid][0], price: group[cid][1], default: !!group[cid][2] };
      })
    };
  });
}
function resolveMenuItem(id, catalogMenu) {
  const row = (Array.isArray(catalogMenu) ? catalogMenu : []).find(function (m) { return m && m.id === id; });
  if (row) {
    if (row.hidden) return null;
    const groups = row.options && row.options.length ? row.options : (MENU[id] ? staticOptionsToGroups(MENU[id].options) : []);
    return { name: row.name, price: row.price, groups: groups };
  }
  const item = MENU[id];
  if (!item) return null;
  return { name: item.name, price: item.price, groups: staticOptionsToGroups(item.options) };
}
const BURGER_IDS = ['burger-beef', 'burger-chicken', 'chickenburger'];
function isBurgerItem(id, catalogMenu) {
  const rows = Array.isArray(catalogMenu) ? catalogMenu : [];
  for (let i = 0; i < rows.length; i++) {
    if (rows[i] && rows[i].id === id) return rows[i].cat === 'burgers';
  }
  return BURGER_IDS.indexOf(id) >= 0;
}
/* Считает позицию по серверному меню/каталогу; возвращает null при невалидных данных. */
function priceItem(raw, catalogMenu) {
  if (!raw || typeof raw !== 'object') return null;
  const id = cleanStr(raw.id, 40);
  const item = resolveMenuItem(id, catalogMenu);
  if (!item) return null;
  const qty = cleanInt(raw.qty, 1, 20, 1);
  const src = raw.opts && typeof raw.opts === 'object' && !Array.isArray(raw.opts) ? raw.opts : {};
  const chosen = {};
  const chosenChoice = {};
  (item.groups || []).forEach(function (grp) {
    const candidate = typeof src[grp.id] === 'string' ? src[grp.id] : '';
    let choice = null;
    grp.choices.forEach(function (c) { if (c.id === candidate) choice = c; });
    if (!choice) grp.choices.forEach(function (c) { if (!choice && c.default) choice = c; });
    if (!choice) choice = grp.choices[0];
    if (choice) {
      chosen[grp.id] = choice.id;
      chosenChoice[grp.id] = choice;
    }
  });
  let price = item.price;
  const labelParts = [];
  (item.groups || []).forEach(function (grp) {
    const choice = chosenChoice[grp.id];
    if (!choice) return;
    price += Number(choice.price) || 0;
    if (!choice.default) labelParts.push(optionLabel(grp.id, choice.id, choice.label));
  });
  return {
    id: id, name: item.name, opts: labelParts.join(' · '),
    qty: qty, price: price, sum: price * qty, chosen: chosen
  };
}
function pickupInfo(raw, nowMs, workHours) {
  const schedule = sanitizeWorkHours(workHours, DEFAULT_WORK_HOURS);
  const asap = { mode: 'asap', slot: '', day: '', label: 'примерно через 15 минут', title: 'Самовывоз сейчас, примерно через 15 минут', sheet: 'сегодня, примерно через 15 минут' };
  const mode = raw && raw.mode === 'slot' ? 'slot' : 'asap';
  if (mode === 'asap') {
    // «Заберу сразу» возможно только в рабочие часы и с запасом ~15 минут до закрытия.
    return canPickupAsap(schedule, nowMs) ? asap : null;
  }
  const slot = cleanStr(raw.slot, 5);
  const slotMin = hhmmToMin(slot);
  if (slotMin < 0) return canPickupAsap(schedule, nowMs) ? asap : null;
  const now = moscowParts(nowMs);
  const baseMid = Date.UTC(now.y, now.m - 1, now.day);
  let offset = -1;
  const rawDay = raw && typeof raw.day === 'string' ? raw.day.trim() : '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDay)) {
    const parts = rawDay.split('-').map(Number);
    const targetMid = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    if (dayKeyUtc(targetMid) !== rawDay) return null;
    offset = Math.round((targetMid - baseMid) / 86400000);
    if (offset < 0 || offset > 7) return null;
  } else {
    // Старый клиент без даты: сегодня, если слот ещё впереди и в рабочих часах, иначе ближайший рабочий день.
    const todayEntry = schedule[now.weekday];
    if (todayEntry) {
      const om = hhmmToMin(todayEntry.open);
      const cm = hhmmToMin(todayEntry.close);
      if (slotMin >= now.minutes + 10 && slotMin >= om && slotMin <= cm - 15) offset = 0;
    }
    if (offset < 0) {
      for (let d = 1; d <= 7; d++) {
        const di = new Date(baseMid + d * 86400000);
        const ent = schedule[di.getUTCDay()];
        if (!ent) continue;
        const om = hhmmToMin(ent.open);
        const cm = hhmmToMin(ent.close);
        if (slotMin >= om && slotMin <= cm - 15) { offset = d; break; }
      }
    }
    if (offset < 0) return null;
  }
  const target = new Date(baseMid + offset * 86400000);
  const entry = schedule[target.getUTCDay()];
  if (!entry) return null;
  const om = hhmmToMin(entry.open);
  const cm = hhmmToMin(entry.close);
  if (slotMin < om || slotMin > cm - 15) return null;
  if (offset === 0 && slotMin < now.minutes + 10) return null;
  const wd = target.getUTCDay();
  const dayWord = offset === 0 ? 'сегодня' : offset === 1 ? 'завтра' : DAY_NAMES_PREP[wd];
  const dayCap = offset === 0 ? 'Сегодня' : offset === 1 ? 'Завтра' : DAY_NAMES_CAP_PREP[wd];
  return {
    mode: 'slot', slot: slot, day: dayKeyUtc(target.getTime()), dayOffset: offset,
    label: dayWord + ', ' + slot, title: dayCap + ', ' + slot, sheet: dayWord + ', ' + slot
  };
}
function sanitizeStatusHistory(history, fallbackStatus, fallbackAt) {
  if (!Array.isArray(history)) return [{ status: fallbackStatus, at: fallbackAt }];
  const out = [];
  history.slice(-30).forEach(function (h) {
    if (h && ALLOWED_STATUSES.indexOf(h.status) >= 0) {
      out.push({ status: h.status, at: cleanInt(h.at, 0, 4102444800000, fallbackAt) });
    }
  });
  return out.length ? out : [{ status: fallbackStatus, at: fallbackAt }];
}
function sanitizeCatalog(raw) {
  const c = raw && typeof raw === 'object' ? raw : {};
  const menu = [];
  const seenMenu = {};
  (Array.isArray(c.menu) ? c.menu : []).slice(0, 100).forEach(function (it) {
    if (!it || typeof it !== 'object') return;
    const id = String(it.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
    if (id.length < 2 || seenMenu[id]) return;
    seenMenu[id] = true;
    const name = cleanStr(it.name, 80);
    if (!name) return;
    menu.push({
      id: id,
      name: name,
      desc: cleanStr(it.desc, 300),
      cat: MENU_CATS.indexOf(it.cat) >= 0 ? it.cat : 'desserts',
      price: cleanInt(it.price, 0, 100000, 0),
      img: isAllowedImageValue(it.img) ? it.img : 'cheesecake-assorti',
      hidden: !!it.hidden,
      options: sanitizeOptions(it.options)
    });
  });
  const offers = [];
  const seenOffers = {};
  (Array.isArray(c.offers) ? c.offers : []).slice(0, 50).forEach(function (o) {
    if (!o || typeof o !== 'object') return;
    const id = String(o.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
    if (id.length < 2 || seenOffers[id]) return;
    seenOffers[id] = true;
    const title = cleanStr(o.title, 80);
    if (title.length < 2) return;
    function dateStr(v) {
      const s = typeof v === 'string' ? v.trim() : '';
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
    }
    offers.push({
      id: id,
      type: o.type === 'seasonal' ? 'seasonal' : 'promo',
      title: title,
      subtitle: cleanStr(o.subtitle, 120),
      description: cleanStr(o.description, 300),
      badge: cleanStr(o.badge, 20),
      price: cleanInt(o.price, 0, 100000, 0),
      oldPrice: cleanInt(o.oldPrice, 0, 100000, 0),
      image: (o.image === '' || isAllowedImageValue(o.image)) ? o.image : '',
      active: o.active !== false,
      startsAt: dateStr(o.startsAt),
      endsAt: dateStr(o.endsAt)
    });
  });
  return { menu: menu, offers: offers, workHours: sanitizeWorkHours(c.workHours, DEFAULT_WORK_HOURS) };
}
function normalizeState(raw) {
  let s = {};
  try { s = raw ? JSON.parse(raw) : {}; } catch (e) { s = {}; }
  return {
    orders: Array.isArray(s.orders) ? s.orders : [],
    surveys: Array.isArray(s.surveys) ? s.surveys : [],
    seq: s.seq && typeof s.seq === 'object' ? { date: String(s.seq.date || ''), n: cleanInt(s.seq.n, 0, 100000, 0) } : { date: '', n: 0 },
    catalog: sanitizeCatalog(s.catalog)
  };
}
async function readState(env) {
  return normalizeState(await env.CAFE_DATA.get('state'));
}
async function saveState(env, state) {
  await env.CAFE_DATA.put('state', JSON.stringify(state));
}

/* ---------- сессия сотрудника: роль admin (владелец) или cashier (кассир) ---------- */
async function issueToken(env, role) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SEC;
  const payload = 'v1.' + role + '.' + exp;
  return payload + '.' + await hmacHex(env.SESSION_SECRET, payload);
}
/* Возвращает 'admin' | 'cashier' | '' (недействительный токен).
   Токен принимаем из заголовка Authorization или из поля тела _auth:
   некоторые облачные шлюзы (например, Yandex Cloud Functions) удаляют
   заголовок Authorization из входящего запроса. */
async function verifyAdmin(request, env, body) {
  if (!env.SESSION_SECRET) return '';
  let token = '';
  const auth = request.headers.get('Authorization') || '';
  if (auth.indexOf('Bearer ') === 0) token = auth.slice(7).trim();
  if (!token && body && typeof body._auth === 'string') token = body._auth.trim();
  if (!token) return '';
  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return '';
  const role = parts[1];
  if (role !== 'admin' && role !== 'cashier') return '';
  const exp = Number(parts[2]);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return '';
  const expected = await hmacHex(env.SESSION_SECRET, 'v1.' + role + '.' + parts[2]);
  if (!timingSafeEqual(parts[3], expected)) return '';
  return role;
}

/* ---------- rate limit ---------- */
/* Счётчики храним в памяти изолята воркера, а не в KV: так каждый опрос
   (меню, заказы, статусы) не тратит квоту записей KV и не плодит файлы. */
const RATE_MEM = new Map();
async function rateLimit(env, action, request) {
  const cfg = RATE_LIMITS[action];
  if (!cfg) return { ok: true };
  const ip = request.headers.get('X-Cafe-Client-IP') || request.headers.get('CF-Connecting-IP') || 'unknown';
  const nowSec = Math.floor(Date.now() / 1000);
  const bucket = Math.floor(nowSec / cfg.window);
  const key = action + ':' + ip + ':' + bucket;
  if (RATE_MEM.size > 5000) RATE_MEM.clear();
  const current = RATE_MEM.get(key) || 0;
  if (current >= cfg.limit) {
    return { ok: false, retryAfter: (bucket + 1) * cfg.window - nowSec };
  }
  RATE_MEM.set(key, current + 1);
  return { ok: true };
}

/* ---------- VK-уведомления о новых заказах (сообщения сообщества) ---------- */
function vkPeerIds(env) {
  return String(env.VK_NOTIFY_IDS || '').split(/[,\s;]+/).map(function (s) { return s.trim(); })
    .filter(function (s) { return /^\d{1,20}$/.test(s); }).slice(0, 20);
}
function vkOrderText(order) {
  const lines = ['🔔 Новый заказ ' + order.code + ' · ' + order.total + ' ₽' + (order.source === 'web' ? ' · сайт' : '')];
  (order.items || []).forEach(function (it) {
    lines.push('• ' + it.name + (it.opts ? ' (' + it.opts + ')' : '') + ' ×' + it.qty);
  });
  if (order.discount > 0) lines.push('Скидка 3=2 (Чикенбургер бесплатно): −' + order.discount + ' ₽');
  if (order.welcomeDiscount > 0) lines.push('Скидка за первый заказ: −' + order.welcomeDiscount + ' ₽');
  if (order.pickup && order.pickup.label) lines.push('Самовывоз: ' + order.pickup.label);
  if (order.name) lines.push('Гость: ' + order.name + (order.phone ? ', ' + order.phone : ''));
  return lines.join('\n');
}
async function sendVkMessage(env, peerId, text) {
  const body = new URLSearchParams();
  body.set('peer_id', String(peerId));
  body.set('random_id', String(Math.floor(Math.random() * 2000000000) + 1));
  body.set('message', text);
  body.set('access_token', String(env.VK_NOTIFY_TOKEN));
  body.set('v', '5.199');
  if (env.VK_GROUP_ID) body.set('group_id', String(env.VK_GROUP_ID));
  // кнопка под сообщением — сразу открывает панель заказов в мини-приложении
  body.set('keyboard', JSON.stringify({
    inline: true,
    buttons: [[{
      action: { type: 'open_link', link: 'https://kostromafastfood.ru/admin/', label: 'Открыть панель' }
    }]]
  }));
  let controller = null, timer = null;
  if (typeof AbortController !== 'undefined') {
    controller = new AbortController();
    timer = setTimeout(function () { try { controller.abort(); } catch (e) {} }, 3000);
  }
  try {
    const res = await fetch('https://api.vk.com/method/messages.send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: controller ? controller.signal : undefined
    });
    if (timer) clearTimeout(timer);
    let data = null;
    try { data = await res.json(); } catch (e) {}
    return !!(data && !data.error);
  } catch (e) {
    if (timer) clearTimeout(timer);
    return false;
  }
}
async function notifyVkNewOrder(env, order) {
  if (!env || !env.VK_NOTIFY_TOKEN) return;
  const ids = vkPeerIds(env);
  if (!ids.length) return;
  const text = vkOrderText(order);
  await Promise.all(ids.map(function (id) {
    return sendVkMessage(env, id, text).catch(function () { return false; });
  }));
}

/* ---------- проверка подписи параметров запуска ВКонтакте (п. 1.2.2 правил VK Mini Apps) ---------- */
async function verifyVkLaunch(raw, env) {
  const secret = String((env && env.VK_APP_SECRET) || '');
  if (!secret) return { ok: false, code: 'vk_auth_not_configured' };
  const text = String(raw || '').replace(/^\?/, '');
  if (!text) return { ok: false, code: 'vk_auth_failed' };
  let params;
  try { params = new URLSearchParams(text); } catch (e) { return { ok: false, code: 'vk_auth_failed' }; }
  const sign = params.get('sign') || '';
  if (!sign) return { ok: false, code: 'vk_auth_failed' };
  const pairs = [];
  params.forEach(function (value, key) {
    if (key.indexOf('vk_') === 0) pairs.push([key, value]);
  });
  if (!pairs.length) return { ok: false, code: 'vk_auth_failed' };
  pairs.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  const query = pairs.map(function (p) { return p[0] + '=' + encodeURIComponent(p[1]); }).join('&');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(query));
  const bytes = new Uint8Array(sig);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const expected = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  if (!timingSafeEqual(expected, sign)) return { ok: false, code: 'vk_auth_failed' };
  if (cleanStr(params.get('vk_app_id'), 20) !== String((env && env.VK_APP_ID) || '54970587')) return { ok: false, code: 'vk_auth_failed' };
  const userId = cleanStr(params.get('vk_user_id'), 20);
  if (!/^\d{1,20}$/.test(userId)) return { ok: false, code: 'vk_auth_failed' };
  return { ok: true, userId: userId };
}

function welcomeEligible(state, vkUserId) {
  if (!vkUserId) return false;
  const orders = state && Array.isArray(state.orders) ? state.orders : [];
  return !orders.some(function (o) {
    return o && String(o.vkUserId || '') === String(vkUserId) && o.status !== 'canceled';
  });
}
/* Покупатель: в мини-приложении ВКонтакте — по подписанным launch-параметрам,
   на сайте — гость с разрешённого Origin (kostromafastfood.ru / GitHub Pages / localhost). */
async function authenticateCustomer(body, env, origin) {
  const rawLaunch = body && typeof body._launch === 'string' ? body._launch : '';
  if (rawLaunch) {
    const vkAuth = await verifyVkLaunch(rawLaunch, env);
    if (!vkAuth.ok) return vkAuth;
    return { ok: true, vkUserId: vkAuth.userId, source: 'vk' };
  }
  if (isSiteOrigin(origin)) return { ok: true, vkUserId: '', source: 'web' };
  if (!String((env && env.VK_APP_SECRET) || '')) return { ok: false, code: 'vk_auth_not_configured' };
  return { ok: false, code: 'vk_auth_failed' };
}

/* ---------- обработчики ---------- */
async function handlePost(body, request, env, origin, nowMs) {
  const action = cleanStr(body.action, 32);

  if (action === 'admin-login') {
    if (!env.ADMIN_PIN || !env.SESSION_SECRET) return fail('admin_not_configured', 503, origin, env);
    if (String(env.ADMIN_PIN).length < 6) return fail('admin_not_configured', 503, origin, env);
    const rl = await rateLimit(env, 'admin-login', request);
    if (!rl.ok) return fail('rate_limited', 429, origin, env, { retryAfter: rl.retryAfter });
    const pin = cleanStr(body.pin, 64);
    let role = '';
    if (timingSafeEqual(pin, String(env.ADMIN_PIN))) {
      role = 'admin';
    } else if (env.CASHIER_PIN && String(env.CASHIER_PIN).length >= 6 && timingSafeEqual(pin, String(env.CASHIER_PIN))) {
      role = 'cashier';
    }
    if (!role) return fail('invalid_pin', 401, origin, env);
    return json({ ok: true, token: await issueToken(env, role), role: role, expiresIn: TOKEN_TTL_SEC }, 200, origin, env);
  }

  if (action === 'create') {
    const auth = await authenticateCustomer(body, env, origin);
    if (!auth.ok) return fail(auth.code, auth.code === 'vk_auth_not_configured' ? 503 : 401, origin, env);
    const rl = await rateLimit(env, 'create', request);
    if (!rl.ok) return fail('rate_limited', 429, origin, env, { retryAfter: rl.retryAfter });
    const src = body.order && typeof body.order === 'object' ? body.order : null;
    if (!src) return fail('bad_order', 400, origin, env);
    const name = cleanStr(src.name, 60);
    const phone = cleanStr(src.phone, 25);
    const digits = phone.replace(/\D/g, '');
    if (name.length < 2) return fail('name_required', 400, origin, env);
    if (digits.length < 10 || digits.length > 15) return fail('phone_invalid', 400, origin, env);
    if (!Array.isArray(src.items) || !src.items.length || src.items.length > 30) return fail('bad_items', 400, origin, env);
    const state = await readState(env);
    const schedule = sanitizeWorkHours(state.catalog.workHours, DEFAULT_WORK_HOURS);
    const items = [];
    for (let i = 0; i < src.items.length; i++) {
      const priced = priceItem(src.items[i], state.catalog.menu);
      if (!priced) return fail('bad_items', 400, origin, env);
      items.push({ id: priced.id, name: priced.name, opts: priced.opts, qty: priced.qty, price: priced.price, sum: priced.sum });
    }
    const subtotal = items.reduce(function (sum, it) { return sum + it.sum; }, 0);
    // Акция «3=2»: в каждом наборе из 3 бургеров обязателен Чикенбургер — он и бесплатный
    let burgerCount = 0;
    let chickenCount = 0;
    items.forEach(function (it) {
      if (!isBurgerItem(it.id, state.catalog.menu)) return;
      burgerCount += it.qty;
      if (it.id === 'chickenburger') chickenCount += it.qty;
    });
    const chicken = resolveMenuItem('chickenburger', state.catalog.menu);
    const chickenPrice = chicken && chicken.price ? chicken.price : 100;
    const freeBurgers = Math.min(Math.floor(burgerCount / 3), chickenCount);
    const discount = freeBurgers * chickenPrice;
    const welcomeDiscount = auth.source === 'vk' && welcomeEligible(state, auth.vkUserId) ? Math.min(WELCOME_DISCOUNT, Math.max(0, subtotal - discount)) : 0;
    const total = Math.max(0, subtotal - discount - welcomeDiscount);
    const pickup = pickupInfo(src.pickup, nowMs, schedule);
    if (!pickup) return fail('bad_pickup', 400, origin, env);
    const today = dateKey(moscowParts(nowMs));
    let seq = state.seq.date === today ? state.seq.n : 0;
    seq += 1;
    state.seq = { date: today, n: seq };
    const order = {
      id: 'o' + nowMs.toString(36) + toHex(crypto.getRandomValues(new Uint8Array(4))),
      num: seq,
      code: orderCodeFor(seq, nowMs),
      createdAt: nowMs,
      updatedAt: nowMs,
      source: auth.source,
      vkUserId: auth.vkUserId,
      name: name,
      phone: phone,
      items: items,
      subtotal: subtotal,
      discount: discount,
      welcomeDiscount: welcomeDiscount,
      promo: discount > 0 ? '3=2' : '',
      total: total,
      pickup: pickup,
      status: 'new',
      history: [{ status: 'new', at: nowMs }]
    };
    state.orders = [order].concat(state.orders).slice(0, MAX_ORDERS);
    await saveState(env, state);
    // push-уведомление в VK (не блокирует и не ломает создание заказа при ошибке)
    try { await notifyVkNewOrder(env, order); } catch (e) {}
    return json({ ok: true, order: order }, 200, origin, env);
  }

  if (action === 'catalog') {
    const rl = await rateLimit(env, 'catalog', request);
    if (!rl.ok) return fail('rate_limited', 429, origin, env, { retryAfter: rl.retryAfter });
    const state = await readState(env);
    const today = dateKey(moscowParts(nowMs));
    const offers = state.catalog.offers.filter(function (o) {
      if (o.active === false) return false;
      if (o.startsAt && o.startsAt > today) return false;
      if (o.endsAt && o.endsAt < today) return false;
      return true;
    });
    return json({ ok: true, catalog: { menu: state.catalog.menu, offers: offers, workHours: state.catalog.workHours } }, 200, origin, env);
  }

  if (action === 'welcome') {
    const vkAuth = await verifyVkLaunch(body._launch, env);
    if (!vkAuth.ok) return fail(vkAuth.code, vkAuth.code === 'vk_auth_not_configured' ? 503 : 401, origin, env);
    const rl = await rateLimit(env, 'welcome', request);
    if (!rl.ok) return fail('rate_limited', 429, origin, env, { retryAfter: rl.retryAfter });
    const state = await readState(env);
    return json({ ok: true, welcome: { amount: WELCOME_DISCOUNT, eligible: welcomeEligible(state, vkAuth.userId) } }, 200, origin, env);
  }

  if (action === 'survey') {
    const auth = await authenticateCustomer(body, env, origin);
    if (!auth.ok) return fail(auth.code, auth.code === 'vk_auth_not_configured' ? 503 : 401, origin, env);
    const rl = await rateLimit(env, 'survey', request);
    if (!rl.ok) return fail('rate_limited', 429, origin, env, { retryAfter: rl.retryAfter });
    const src = body.survey && typeof body.survey === 'object' ? body.survey : null;
    if (!src || typeof src.q1 !== 'string' || !src.q1.trim()) return fail('bad_survey', 400, origin, env);
    const q7 = Array.isArray(src.q7) ? src.q7.slice(0, 6).map(function (v) { return cleanStr(v, 80); }).filter(Boolean) : [];
    const survey = {
      id: 's' + nowMs.toString(36) + toHex(crypto.getRandomValues(new Uint8Array(4))),
      createdAt: nowMs,
      source: auth.source,
      vkUserId: auth.vkUserId,
      q1: cleanStr(src.q1, 80),
      q2: cleanStr(src.q2, 200),
      q3: cleanStr(src.q3, 200),
      q4: cleanStr(src.q4, 80),
      q5: cleanStr(src.q5, 200),
      q6: cleanStr(src.q6, 80),
      q7: q7,
      q7_other: cleanStr(src.q7_other, 200),
      q8: cleanStr(src.q8, 500),
      q9: cleanStr(src.q9, 1000)
    };
    if (!survey.q4 || !survey.q6) return fail('bad_survey', 400, origin, env);
    const state = await readState(env);
    state.surveys = state.surveys.concat([survey]).slice(-MAX_SURVEYS);
    await saveState(env, state);
    return json({ ok: true, survey: survey }, 200, origin, env);
  }

  if (action === 'statuses') {
    const rl = await rateLimit(env, 'statuses', request);
    if (!rl.ok) return fail('rate_limited', 429, origin, env, { retryAfter: rl.retryAfter });
    const pairs = Array.isArray(body.orders) ? body.orders.slice(0, 30) : [];
    const wanted = {};
    pairs.forEach(function (p) {
      if (p && typeof p.id === 'string' && typeof p.code === 'string') {
        wanted[cleanStr(p.id, 80)] = cleanStr(p.code, 16);
      }
    });
    const state = await readState(env);
    const statuses = [];
    state.orders.forEach(function (o) {
      if (o && wanted[o.id] && wanted[o.id] === o.code) {
        statuses.push({
          id: o.id, status: o.status, updatedAt: o.updatedAt || o.createdAt,
          history: Array.isArray(o.history) ? o.history.slice(-30) : []
        });
      }
    });
    return json({ ok: true, statuses: statuses }, 200, origin, env);
  }

  if (action === 'admin-state' || action === 'status' || action === 'admin-save-content' || action === 'admin-upload-image') {
    const role = await verifyAdmin(request, env, body);
    if (!role) return fail('unauthorized', 401, origin, env);
    const rl = await rateLimit(env, action, request);
    if (!rl.ok) return fail('rate_limited', 429, origin, env, { retryAfter: rl.retryAfter });
    const state = await readState(env);

    if (action === 'admin-state') {
      if (role === 'admin') {
        return json({ ok: true, role: 'admin', orders: state.orders, surveys: state.surveys, catalog: state.catalog, seq: state.seq }, 200, origin, env);
      }
      // кассир видит только заказы; статистика и управление ему недоступны
      return json({ ok: true, role: 'cashier', orders: state.orders }, 200, origin, env);
    }

    if ((action === 'admin-upload-image' || action === 'admin-save-content') && role !== 'admin') {
      return fail('forbidden', 403, origin, env);
    }

    if (action === 'admin-upload-image') {
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
      if (!m) return fail('bad_image', 400, origin, env);
      const b64 = m[2].replace(/\s+/g, '');
      if (b64.length < 40) return fail('bad_image', 400, origin, env);
      if (b64.length > 1800000) return fail('image_too_large', 413, origin, env);
      const imgId = 'img-' + nowMs.toString(36) + toHex(crypto.getRandomValues(new Uint8Array(4)));
      await env.CAFE_DATA.put('img:' + imgId, JSON.stringify({ mime: m[1], b64: b64 }));
      const originUrl = request.headers.get('X-Cafe-Public-Origin') || new URL(request.url).origin;
      const imageBase = request.headers.get('X-Cafe-Image-Base');
      const imageUrl = imageBase ? (imageBase.replace(/\/+$/, '') + '?id=' + imgId) : (originUrl + '/api/image?id=' + imgId);
      return json({ ok: true, url: imageUrl }, 200, origin, env);
    }

    if (action === 'admin-save-content') {
      if (!Array.isArray(body.menu) || !Array.isArray(body.offers)) return fail('bad_content', 400, origin, env);
      const prevHours = state.catalog.workHours || DEFAULT_WORK_HOURS;
      const workHours = body.workHours !== undefined ? sanitizeWorkHours(body.workHours, prevHours) : prevHours;
      const catalog = sanitizeCatalog({ menu: body.menu, offers: body.offers, workHours: workHours });
      if (!catalog.menu.length) return fail('bad_content', 400, origin, env);
      state.catalog = catalog;
      await saveState(env, state);
      return json({ ok: true, catalog: catalog }, 200, origin, env);
    }

    const id = cleanStr(body.id, 80);
    const status = cleanStr(body.status, 20);
    if (!id || ALLOWED_STATUSES.indexOf(status) < 0) return fail('bad_status', 400, origin, env);
    let updated = null;
    state.orders = state.orders.map(function (o) {
      if (!o || o.id !== id) return o;
      const at = nowMs;
      const history = sanitizeStatusHistory(o.history, o.status || 'new', o.createdAt || at);
      if (!history.length || history[history.length - 1].status !== status) history.push({ status: status, at: at });
      updated = Object.assign({}, o, { status: status, updatedAt: at, history: history.slice(-30) });
      return updated;
    });
    if (!updated) return fail('not_found', 404, origin, env);
    await saveState(env, state);
    return json({ ok: true, order: updated }, 200, origin, env);
  }

  return fail('unknown_action', 400, origin, env);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const preflight = request.method === 'OPTIONS';

    if (request.method === 'GET' && url.pathname === '/api/image') {
      if (!env || !env.CAFE_DATA) return new Response('Not found', { status: 404 });
      const imgId = String(url.searchParams.get('id') || '');
      if (!/^img-[a-z0-9]+$/.test(imgId)) return new Response('Not found', { status: 404 });
      const stored = await env.CAFE_DATA.get('img:' + imgId);
      if (!stored) return new Response('Not found', { status: 404 });
      try {
        const obj = JSON.parse(stored);
        if (!obj || typeof obj.b64 !== 'string' || ['image/jpeg', 'image/png', 'image/webp'].indexOf(obj.mime) < 0) return new Response('Not found', { status: 404 });
        const bin = atob(obj.b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Response(bytes, {
          status: 200,
          headers: {
            'Content-Type': obj.mime,
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff'
          }
        });
      } catch (e) {
        return new Response('Not found', { status: 404 });
      }
    }

    if (url.pathname !== API_PATH) return fail('not_found', 404, origin, env);
    if (!env || !env.CAFE_DATA) return fail('not_configured', 503, origin, env);

    // Запросы из браузера с чужим Origin не обслуживаем (защита от межсайтовых вызовов).
    if (origin && !isAllowedOrigin(origin, env)) return fail('origin_not_allowed', 403, origin, env);
    if (!origin && request.method === 'OPTIONS') return new Response(null, { status: 204, headers: headersFor(origin, env, true) });
    if (preflight) return new Response(null, { status: 204, headers: headersFor(origin, env, true) });

    const nowMs = Date.now();

    if (request.method !== 'POST') return fail('method_not_allowed', 405, origin, env);

    const contentType = request.headers.get('Content-Type') || '';
    if (contentType.toLowerCase().indexOf('application/json') !== 0) return fail('bad_content_type', 415, origin, env);

    const raw = await request.text();
    if (raw.length > MAX_UPLOAD_BODY) return fail('payload_too_large', 413, origin, env);

    let body;
    try {
      body = JSON.parse(raw);
    } catch (e) {
      return fail('bad_json', 400, origin, env);
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('bad_request', 400, origin, env);
    if (body.action !== 'admin-upload-image' && raw.length > MAX_BODY) return fail('payload_too_large', 413, origin, env);

    try {
      return await handlePost(body, request, env, origin, nowMs);
    } catch (e) {
      return fail('server_error', 500, origin, env);
    }
  }
};
