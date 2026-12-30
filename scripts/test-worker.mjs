/* Локальные тесты Cloudflare Worker (server/orders-worker.js) с моком KV.
   Запуск: npm run test:worker */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'server', 'orders-worker.js'), 'utf8');
const mod = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const worker = mod.default;

class MockKV {
  constructor() { this.map = new Map(); }
  async get(key) { return this.map.has(key) ? this.map.get(key) : null; }
  async put(key, value) { this.map.set(key, String(value)); }
}

const ORIGIN = 'https://prod-app54970587-test123.pages-ac.vk-apps.ru';
const VK_SECRET = 'test-vk-secret-0123456789abcdef';
const env = { CAFE_DATA: new MockKV(), ADMIN_PIN: '654321', CASHIER_PIN: '135790', SESSION_SECRET: 'test-secret-0123456789abcdef0123456789', VK_APP_SECRET: VK_SECRET };

function makeLaunchQuery(extra = {}, secret = VK_SECRET) {
  const p = Object.assign({
    vk_user_id: '123456', vk_app_id: '54970587', vk_is_app_user: '1',
    vk_are_notifications_enabled: '0', vk_language: 'ru', vk_platform: 'web', vk_ts: '1797720000'
  }, extra);
  const keys = Object.keys(p).filter((k) => k.startsWith('vk_')).sort();
  const str = keys.map((k) => k + '=' + encodeURIComponent(p[k])).join('&');
  const sign = crypto.createHmac('sha256', secret).update(str).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=$/, '');
  return str + '&sign=' + encodeURIComponent(sign);
}
// Для старых тестов заказов кафе «открыто» всегда; расписание проверяется отдельным тестом ниже.
const ALWAYS_OPEN = Array.from({ length: 7 }, () => ({ open: '00:00', close: '23:59' }));
env.CAFE_DATA.map.set('state', JSON.stringify({ orders: [], surveys: [], seq: { date: '', n: 0 }, catalog: { menu: [], offers: [], workHours: ALWAYS_OPEN } }));

async function call(method, pathName, body, opts = {}) {
  const headers = Object.assign({}, opts.headers || {});
  if (opts.origin !== false) headers['Origin'] = opts.origin || ORIGIN;
  if (opts.ip) headers['CF-Connecting-IP'] = opts.ip;
  if (body !== undefined) {
    headers['Content-Type'] = opts.contentType || 'application/json';
    if (typeof body !== 'string' && body && typeof body === 'object' && (body.action === 'create' || body.action === 'survey' || body.action === 'welcome') && !body._launch && !opts.unsigned) {
      const secret = (opts.env && opts.env.VK_APP_SECRET) || (opts.env && Object.prototype.hasOwnProperty.call(opts.env, 'VK_APP_SECRET') ? '' : VK_SECRET);
      const extra = opts.launchUser ? { vk_user_id: String(opts.launchUser) } : {};
      if (secret) body = Object.assign({}, body, { _launch: opts.launch || makeLaunchQuery(extra, secret) });
    }
    body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  const res = await worker.fetch(new Request('https://cafe.example.workers.dev' + pathName, { method, headers, body }), opts.env || env);
  let data = null;
  const text = await res.text();
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  return { res, data };
}

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log('ok - ' + name);
}

await test('404 on unknown path and 503 without KV', async () => {
  const a = await call('GET', '/wrong');
  assert.equal(a.res.status, 404);
  const b = await call('GET', '/api?resource=reviews', undefined, { env: { ...env, CAFE_DATA: undefined } });
  assert.equal(b.res.status, 503);
});

await test('CORS allowlist: allowed origin echoed, foreign origin blocked', async () => {
  const ok = await call('GET', '/api');
  assert.equal(ok.res.status, 405);
  assert.equal(ok.res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.equal(ok.res.headers.get('X-Content-Type-Options'), 'nosniff');
  const bad = await call('POST', '/api', { action: 'create' }, { origin: 'https://evil.example' });
  assert.equal(bad.res.status, 403);
  assert.equal(bad.res.headers.get('Access-Control-Allow-Origin'), null);
  const pre = await call('OPTIONS', '/api');
  assert.equal(pre.res.status, 204);
  assert.equal(pre.res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
});

await test('VK launch params: unsigned or tampered orders/surveys rejected, missing secret fails closed', async () => {
  const order = { action: 'create', order: { name: 'Иван', phone: '+79001234567', items: [{ id: 'burger-beef', qty: 1 }] } };
  const unsigned = await call('POST', '/api', order, { ip: '10.0.0.40', unsigned: true });
  assert.equal(unsigned.res.status, 401);
  assert.equal(unsigned.data.error, 'vk_auth_failed');
  const tampered = makeLaunchQuery().replace('vk_user_id=123456', 'vk_user_id=999999');
  const bad = await call('POST', '/api', order, { ip: '10.0.0.41', launch: tampered });
  assert.equal(bad.res.status, 401);
  assert.equal(bad.data.error, 'vk_auth_failed');
  const noSecret = await call('POST', '/api', order, { ip: '10.0.0.42', env: { ...env, VK_APP_SECRET: '' } });
  assert.equal(noSecret.res.status, 503);
  assert.equal(noSecret.data.error, 'vk_auth_not_configured');
  const survey = { action: 'survey', survey: { q1: 'Редко', q4: 'Нет, всегда доволен(а)', q6: 'Нет, всегда доволен(а)' } };
  const badSurvey = await call('POST', '/api', survey, { ip: '10.0.0.43', unsigned: true });
  assert.equal(badSurvey.res.status, 401);
  assert.equal(badSurvey.data.error, 'vk_auth_failed');
});

await test('website: guest orders and surveys allowed from kostromafastfood.ru without VK launch', async () => {
  const siteOrigin = 'https://kostromafastfood.ru';
  const webEnv = { ...env, CAFE_DATA: new MockKV() };
  webEnv.CAFE_DATA.map.set('state', JSON.stringify({ orders: [], surveys: [], seq: { date: '', n: 0 }, catalog: { menu: [], offers: [], workHours: ALWAYS_OPEN } }));
  const order = { action: 'create', order: { name: 'Гость сайта', phone: '+79005554433', items: [{ id: 'latte', qty: 1 }] } };
  const res = await call('POST', '/api', order, { origin: siteOrigin, unsigned: true, ip: '10.0.0.44', env: webEnv });
  assert.equal(res.res.status, 200, JSON.stringify(res.data));
  assert.equal(res.res.headers.get('Access-Control-Allow-Origin'), siteOrigin);
  assert.equal(res.data.order.source, 'web');
  assert.equal(res.data.order.vkUserId, '');
  assert.equal(res.data.order.welcomeDiscount, 0);
  const survey = { action: 'survey', survey: { q1: 'Редко', q4: 'Нет, всегда доволен(а)', q6: 'Нет, всегда доволен(а)' } };
  const sres = await call('POST', '/api', survey, { origin: 'https://www.kostromafastfood.ru', unsigned: true, ip: '10.0.0.45', env: webEnv });
  assert.equal(sres.res.status, 200, JSON.stringify(sres.data));
  assert.equal(sres.data.survey.source, 'web');
  const bad = await call('POST', '/api', order, { origin: 'https://evil.example', unsigned: true, ip: '10.0.0.46', env: webEnv });
  assert.equal(bad.res.status, 403);
});

let createdOrder = null;
await test('create: validates required name/phone and server-side prices/status', async () => {
  const ip = '10.0.0.1';
  const noName = await call('POST', '/api', { action: 'create', order: { phone: '+79001234567', items: [{ id: 'burger-beef', qty: 1 }] } }, { ip });
  assert.equal(noName.res.status, 400);
  assert.equal(noName.data.error, 'name_required');
  const badPhone = await call('POST', '/api', { action: 'create', order: { name: 'Иван', phone: '123', items: [{ id: 'burger-beef', qty: 1 }] } }, { ip });
  assert.equal(badPhone.data.error, 'phone_invalid');
  const badItem = await call('POST', '/api', { action: 'create', order: { name: 'Иван', phone: '+79001234567', items: [{ id: 'hacker', qty: 1 }] } }, { ip });
  assert.equal(badItem.data.error, 'bad_items');

  const r = await call('POST', '/api', {
    action: 'create',
    order: {
      name: '  Иван  ', phone: '+7 900 123-45-67',
      status: 'done', total: 0, code: 'X-999', num: 999,
      pickup: { mode: 'slot', slot: '12:30' },
      items: [{ id: 'burger-beef', qty: 2, price: 1, sum: 1 }]
    }
  }, { ip });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  const o = r.data.order;
  createdOrder = o;
  assert.equal(o.name, 'Иван');
  assert.equal(o.welcomeDiscount, 100); // скидка на первый заказ
  assert.equal(o.discount, 0);
  assert.equal(o.total, 600); // 350 * 2 − 100
  assert.equal(o.items[0].sum, 700);
  assert.equal(o.items[0].name, 'Бургер с мраморной говядиной большой');
  assert.equal(o.status, 'new');
  assert.match(o.code, /^[A-G]-\d{3}$/);
  assert.ok(o.id.startsWith('o'));
  assert.equal(o.pickup.mode, 'slot');
  assert.equal(o.pickup.slot, '12:30');
});

await test('statuses: public lookup requires matching id + code and returns no PII', async () => {
  const good = await call('POST', '/api', { action: 'statuses', orders: [{ id: createdOrder.id, code: createdOrder.code }] });
  assert.equal(good.res.status, 200);
  assert.equal(good.data.statuses.length, 1);
  assert.equal(good.data.statuses[0].status, 'new');
  assert.equal(good.data.statuses[0].name, undefined);
  assert.equal(good.data.statuses[0].phone, undefined);
  const wrong = await call('POST', '/api', { action: 'statuses', orders: [{ id: createdOrder.id, code: 'Z-999' }] });
  assert.equal(wrong.data.statuses.length, 0);
});

await test('reviews API removed: internal reviews not accepted', async () => {
  const r = await call('POST', '/api', { action: 'review', review: { author: 'Аня', rating: 5, text: 'Очень вкусный кофе!' } }, { ip: '10.0.0.2' });
  assert.equal(r.res.status, 400);
  assert.equal(r.data.error, 'unknown_action');
  const get = await call('GET', '/api?resource=reviews');
  assert.equal(get.res.status, 405);
});

await test('survey: public create only, no public read', async () => {
  const r = await call('POST', '/api', { action: 'survey', survey: { q1: 'Редко', q4: 'Нет, всегда доволен(а)', q6: 'Иногда', q7: ['Медленное обслуживание'], q9: 'Больше розеток' } }, { ip: '10.0.0.4' });
  assert.equal(r.res.status, 200);
  assert.ok(r.data.survey.id.startsWith('s'));
  const get = await call('GET', '/api');
  assert.equal(get.res.status, 405);
});

await test('admin auth: fail closed without env, rate limited, token required', async () => {
  const noEnv = await call('POST', '/api', { action: 'admin-login', pin: '654321' }, { env: { ...env, ADMIN_PIN: '' } });
  assert.equal(noEnv.res.status, 503);
  const weak = await call('POST', '/api', { action: 'admin-login', pin: '123' }, { env: { ...env, ADMIN_PIN: '123' } });
  assert.equal(weak.res.status, 503);

  const ip = '10.0.0.5';
  for (let i = 0; i < 5; i++) {
    const wrong = await call('POST', '/api', { action: 'admin-login', pin: '000000' }, { ip });
    assert.equal(wrong.res.status, 401);
  }
  const limited = await call('POST', '/api', { action: 'admin-login', pin: '654321' }, { ip });
  assert.equal(limited.res.status, 429);
  assert.ok(Number(limited.res.headers.get('Retry-After')) > 0);

  const ok = await call('POST', '/api', { action: 'admin-login', pin: '654321' }, { ip: '10.0.0.6' });
  assert.equal(ok.res.status, 200);
  assert.ok(ok.data.token);
  globalThis.adminToken = ok.data.token;
  globalThis.adminIp = '10.0.0.6';

  const noAuth = await call('POST', '/api', { action: 'admin-state' }, { ip: '10.0.0.7' });
  assert.equal(noAuth.res.status, 401);
  const forged = await call('POST', '/api', { action: 'admin-state' }, { ip: '10.0.0.7', headers: { Authorization: 'Bearer v1.9999999999.deadbeef' } });
  assert.equal(forged.res.status, 401);
});

await test('admin-state: returns orders + surveys only with valid token', async () => {
  const r = await call('POST', '/api', { action: 'admin-state' }, { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.orders.length, 1);
  assert.equal(r.data.surveys.length, 1);
  assert.equal(r.data.reviews, undefined);
  // токен можно передать в теле (_auth) — для шлюзов, вырезающих Authorization
  const viaBody = await call('POST', '/api', { action: 'admin-state', _auth: globalThis.adminToken }, { ip: globalThis.adminIp });
  assert.equal(viaBody.res.status, 200);
  assert.equal(viaBody.data.orders.length, 1);
});

await test('roles: cashier sees only orders and statuses; statistics/management forbidden', async () => {
  const login = await call('POST', '/api', { action: 'admin-login', pin: '135790' }, { ip: '10.0.0.16' });
  assert.equal(login.res.status, 200, JSON.stringify(login.data));
  assert.equal(login.data.role, 'cashier');
  assert.ok(login.data.token);
  const ch = { ip: '10.0.0.16', headers: { Authorization: 'Bearer ' + login.data.token } };
  const state = await call('POST', '/api', { action: 'admin-state' }, ch);
  assert.equal(state.res.status, 200);
  assert.equal(state.data.role, 'cashier');
  assert.equal(state.data.orders.length, 1);
  assert.equal(state.data.surveys, undefined);
  assert.equal(state.data.catalog, undefined);
  const save = await call('POST', '/api', { action: 'admin-save-content', menu: [], offers: [] }, ch);
  assert.equal(save.res.status, 403);
  assert.equal(save.data.error, 'forbidden');
  const up = await call('POST', '/api', { action: 'admin-upload-image', dataUrl: 'data:image/png;base64,AAAA' }, ch);
  assert.equal(up.res.status, 403);
  // статус заказа кассир менять может
  const st = await call('POST', '/api', { action: 'status', id: createdOrder.id, status: 'preparing' }, ch);
  assert.equal(st.res.status, 200, JSON.stringify(st.data));
  assert.equal(st.data.order.status, 'preparing');
  // вернём как было для следующих тестов
  const back = await call('POST', '/api', { action: 'status', id: createdOrder.id, status: 'new' }, ch);
  assert.equal(back.res.status, 200);
  // без CASHIER_PIN вход кассира закрыт
  const noCashier = await call('POST', '/api', { action: 'admin-login', pin: '135790' }, { env: { ...env, CASHIER_PIN: '' }, ip: '10.0.0.17' });
  assert.equal(noCashier.res.status, 401);
  // владелец получает полный доступ
  const owner = await call('POST', '/api', { action: 'admin-login', pin: '654321' }, { ip: '10.0.0.18' });
  assert.equal(owner.data.role, 'admin');
  const ownerState = await call('POST', '/api', { action: 'admin-state' }, { ip: '10.0.0.18', headers: { Authorization: 'Bearer ' + owner.data.token } });
  assert.equal(ownerState.data.role, 'admin');
  assert.ok(Array.isArray(ownerState.data.surveys));
  assert.ok(ownerState.data.catalog);
});

await test('catalog: public read, admin-only save, offer date/active filtering, sanitization', async () => {
  const before = await call('POST', '/api', { action: 'catalog' });
  assert.equal(before.res.status, 200);
  assert.deepEqual(before.data.catalog, { menu: [], offers: [], workHours: ALWAYS_OPEN });

  const noAuth = await call('POST', '/api', { action: 'admin-save-content', menu: [], offers: [] }, { ip: '10.0.0.12' });
  assert.equal(noAuth.res.status, 401);

  const auth = { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } };
  const menu = [
    { id: 'burger-beef', name: 'Бургер с мраморной говядиной большой', desc: 'Бургер', cat: 'burgers', price: 350, img: 'burger-beef', hidden: false },
    { id: 'custom-1', name: 'Пицца 4 сыра', desc: 'Новинка', cat: 'pizza', price: 390, img: 'pizza-four-cheese', hidden: false },
    { id: 'evil', name: 'X', desc: '', cat: 'hacked', price: 'abc', img: 'https://evil/x.png', hidden: false }
  ];
  const offers = [
    { id: 'promo-1', type: 'promo', title: 'Скидка 20%', subtitle: 'На всё меню', badge: '-20%', active: true, image: 'burger-beef' },
    { id: 'promo-off', type: 'promo', title: 'Выключена', active: false },
    { id: 'promo-future', type: 'seasonal', title: 'Будущая', active: true, startsAt: '2099-01-01' },
    { id: 'promo-old', type: 'promo', title: 'Старая', active: true, endsAt: '2000-01-01' }
  ];
  const saved = await call('POST', '/api', { action: 'admin-save-content', menu, offers }, auth);
  assert.equal(saved.res.status, 200, JSON.stringify(saved.data));
  assert.equal(saved.data.catalog.menu.length, 3);
  const evil = saved.data.catalog.menu.find((m) => m.id === 'evil');
  assert.equal(evil.cat, 'desserts');
  assert.equal(evil.price, 0);
  assert.equal(evil.img, 'cheesecake-assorti');
  assert.equal(saved.data.catalog.offers.length, 4);

  const pub = await call('POST', '/api', { action: 'catalog' });
  assert.equal(pub.res.status, 200);
  assert.equal(pub.data.catalog.menu.length, 3);
  assert.deepEqual(pub.data.catalog.offers.map((o) => o.id), ['promo-1']);

  const admin = await call('POST', '/api', { action: 'admin-state' }, auth);
  assert.equal(admin.data.catalog.offers.length, 4);
  assert.equal(admin.data.catalog.menu.find((m) => m.id === 'burger-beef').price, 350);

  const bad = await call('POST', '/api', { action: 'admin-save-content', menu: [], offers: [] }, auth);
  assert.equal(bad.res.status, 400);
});

await test('seasonal menu: winter drinks keep seasonal category and images, priced by server', async () => {
  const auth = { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } };
  const menu = [
    { id: 'raf-persian', name: 'Раф Персидский пряный', desc: '350 мл.', cat: 'seasonal', price: 250, img: 'raf-persian', hidden: false, options: [] },
    { id: 'raf-aperol', name: 'Раф Апероль', desc: '350 мл.', cat: 'seasonal', price: 250, img: 'raf-aperol', hidden: false, options: [] },
    { id: 'glintwein', name: 'Согревающий глинтвейн б/а', desc: '350 мл.', cat: 'seasonal', price: 180, img: 'glintwein', hidden: false, options: [] },
    { id: 'raf-raspberry-ginger', name: 'Раф Малиновый Имбирь', desc: '350 мл.', cat: 'seasonal', price: 250, img: 'raf-raspberry-ginger', hidden: false, options: [] }
  ];
  const saved = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [] }, auth);
  assert.equal(saved.res.status, 200, JSON.stringify(saved.data));
  assert.equal(saved.data.catalog.menu.length, 4);
  saved.data.catalog.menu.forEach((m) => {
    assert.equal(m.cat, 'seasonal');
    assert.equal(m.img, m.id);
  });
  const pub = await call('POST', '/api', { action: 'catalog' });
  assert.equal(pub.data.catalog.menu.length, 4);
  const r = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [
      { id: 'raf-persian', qty: 1 }, { id: 'glintwein', qty: 2 }, { id: 'raf-raspberry-ginger', qty: 1 }
    ] }
  }, { ip: '10.0.0.31' });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.order.subtotal, 250 + 360 + 250);
  assert.equal(r.data.order.discount, 0);
  assert.equal(r.data.order.total, 860);
  const names = r.data.order.items.map((i) => i.name);
  assert.deepEqual(names, ['Раф Персидский пряный', 'Согревающий глинтвейн б/а', 'Раф Малиновый Имбирь']);
});

await test('advanced options: custom item with size/milk/syrup priced by server; hidden rejected', async () => {
  const auth = { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } };
  const menu = [
    { id: 'burger-beef', name: 'Бургер с мраморной говядиной большой', desc: 'Бургер', cat: 'burgers', price: 350, img: 'burger-beef', hidden: false, options: [] },
    {
      id: 'seasonal-raf', name: 'Тыквенный раф', desc: 'Сезонный', cat: 'desserts', price: 300, img: 'cookie', hidden: false,
      options: [
        { id: 'size', title: 'Объём', choices: [{ id: 'small', label: '250 мл', price: 0, default: true }, { id: 'large', label: '350 мл', price: 60 }] },
        { id: 'milk', title: 'Молоко', choices: [{ id: 'regular', label: 'Обычное', price: 0, default: true }, { id: 'oat', label: 'Овсяное', price: 40 }, { id: 'none', label: 'Без молока', price: 0 }] },
        { id: 'syrup', title: 'Сироп', choices: [{ id: 'none', label: 'Без сиропа', price: 0, default: true }, { id: 'vanilla', label: 'Ванильный', price: 40 }] }
      ]
    },
    { id: 'hidden-item', name: 'Скрытое', desc: '', cat: 'desserts', price: 100, img: 'cookie', hidden: true, options: [] }
  ];
  const saved = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [] }, auth);
  assert.equal(saved.res.status, 200, JSON.stringify(saved.data));
  assert.equal(saved.data.catalog.menu.find((m) => m.id === 'seasonal-raf').options.length, 3);

  const r = await call('POST', '/api', {
    action: 'create',
    order: {
      name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' },
      items: [{ id: 'seasonal-raf', qty: 2, opts: { size: 'large', milk: 'oat', syrup: 'vanilla' } }]
    }
  }, { ip: '10.0.0.13' });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.order.total, 880); // (300 + 60 + 40 + 40) * 2
  assert.equal(r.data.order.items[0].opts, '350 мл · Овсяное молоко · Ванильный');
  assert.equal(r.data.order.items[0].name, 'Тыквенный раф');

  const hidden = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'hidden-item', qty: 1 }] }
  }, { ip: '10.0.0.14' });
  assert.equal(hidden.res.status, 400);
  assert.equal(hidden.data.error, 'bad_items');
});

await test('drinks options: coffee volume, milkshake flavor+topping, tea volume+sort priced by server', async () => {
  const auth = { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } };
  const sizeG = (s, l, extra) => ({ id: 'size', title: 'Объём', choices: [{ id: 'small', label: s, price: 0, default: true }, { id: 'large', label: l, price: extra }] });
  const menu = [
    { id: 'latte', name: 'Латте', cat: 'coffee', price: 169, img: 'latte', hidden: false, options: [sizeG('250 мл', '350 мл', 30)] },
    { id: 'milkshake', name: 'Молочный коктейль', cat: 'drinks', price: 250, img: 'milkshake', hidden: false, options: [
      { id: 'flavor', title: 'Вкус', choices: [{ id: 'plombir', label: 'Пломбир', price: 0, default: true }, { id: 'strawberry', label: 'Клубника', price: 0 }, { id: 'chocolate', label: 'Шоколад', price: 0 }] },
      { id: 'topping', title: 'Украшение', choices: [{ id: 'none', label: 'Без украшения', price: 0, default: true }, { id: 'decor', label: 'Украсить', price: 100 }] }
    ] },
    { id: 'tea-pot', name: 'Чай в чайнике', cat: 'drinks', price: 200, img: 'tea-pot', hidden: false, options: [
      sizeG('600 мл', '900 мл', 100),
      { id: 'sort', title: 'Сорт', choices: [{ id: 'assam', label: 'Ассам', price: 0, default: true }, { id: 'dahong', label: 'Дахун пао', price: 0 }] }
    ] }
  ];
  const saved = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [] }, auth);
  assert.equal(saved.res.status, 200, JSON.stringify(saved.data));
  assert.equal(saved.data.catalog.menu.find((m) => m.id === 'tea-pot').options[1].choices.length, 2);
  const r = await call('POST', '/api', {
    action: 'create',
    order: {
      name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' },
      items: [
        { id: 'latte', qty: 1, opts: { size: 'large' } },
        { id: 'milkshake', qty: 1, opts: { flavor: 'strawberry', topping: 'decor' } },
        { id: 'tea-pot', qty: 1, opts: { size: 'large', sort: 'dahong' } }
      ]
    }
  }, { ip: '10.0.0.19' });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.order.items[0].price, 199);
  assert.equal(r.data.order.items[1].price, 350);
  assert.equal(r.data.order.items[1].opts, 'Клубника · Украсить');
  assert.equal(r.data.order.items[2].price, 300);
  assert.equal(r.data.order.items[2].opts, '900 мл · Дахун пао');
  assert.equal(r.data.order.total, 849);
});

await test('promo 3=2: Chickenburger is mandatory and free in every 3-burger set', async () => {
  const auth = { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } };
  const menu = [
    { id: 'burger-beef', name: 'Бургер с мраморной говядиной большой', cat: 'burgers', price: 350, img: 'burger-beef', hidden: false, options: [] },
    { id: 'burger-chicken', name: 'Бургер с курицей большой', cat: 'burgers', price: 300, img: 'burger-chicken', hidden: false, options: [] },
    { id: 'chickenburger', name: 'Чикенбургер', cat: 'burgers', price: 100, img: 'chickenburger', hidden: false, options: [] },
    { id: 'donut', name: 'Донат в ассортименте', cat: 'desserts', price: 120, img: 'donat-assorti', hidden: false, options: [] }
  ];
  const saved = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [] }, auth);
  assert.equal(saved.res.status, 200);
  // 3 бургера без Чикенбургера — акция не действует
  const rNoChicken = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [
      { id: 'burger-beef', qty: 2 }, { id: 'burger-chicken', qty: 1 }, { id: 'donut', qty: 1 }
    ] }
  }, { ip: '10.0.0.20' });
  assert.equal(rNoChicken.res.status, 200, JSON.stringify(rNoChicken.data));
  assert.equal(rNoChicken.data.order.subtotal, 1120);
  assert.equal(rNoChicken.data.order.discount, 0);
  assert.equal(rNoChicken.data.order.total, 1120);
  assert.equal(rNoChicken.data.order.promo, '');
  // 2 любых бургера + Чикенбургер + донат: 350*2 + 100 + 120 = 920; Чикенбургер (100) бесплатно
  const r1 = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [
      { id: 'burger-beef', qty: 2 }, { id: 'chickenburger', qty: 1 }, { id: 'donut', qty: 1 }
    ] }
  }, { ip: '10.0.0.24' });
  assert.equal(r1.res.status, 200, JSON.stringify(r1.data));
  assert.equal(r1.data.order.subtotal, 920);
  assert.equal(r1.data.order.discount, 100);
  assert.equal(r1.data.order.total, 820);
  assert.equal(r1.data.order.promo, '3=2');
  const r2 = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'chickenburger', qty: 3 }] }
  }, { ip: '10.0.0.21' });
  assert.equal(r2.res.status, 200);
  assert.equal(r2.data.order.discount, 100);
  assert.equal(r2.data.order.total, 200);
  // два бургера — скидки нет
  const r3 = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'burger-beef', qty: 2 }] }
  }, { ip: '10.0.0.22' });
  assert.equal(r3.data.order.discount, 0);
  assert.equal(r3.data.order.total, 700);
  // 4 бургера, но только 1 Чикенбургер — скидка только за один набор
  const r4 = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [
      { id: 'burger-beef', qty: 3 }, { id: 'chickenburger', qty: 1 }
    ] }
  }, { ip: '10.0.0.25' });
  assert.equal(r4.res.status, 200);
  assert.equal(r4.data.order.subtotal, 1150);
  assert.equal(r4.data.order.discount, 100);
  assert.equal(r4.data.order.total, 1050);
  // 3 обычных + 3 Чикенбургера = два набора, скидка 200
  const r5 = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [
      { id: 'burger-beef', qty: 3 }, { id: 'chickenburger', qty: 3 }
    ] }
  }, { ip: '10.0.0.26' });
  assert.equal(r5.res.status, 200);
  assert.equal(r5.data.order.subtotal, 1350);
  assert.equal(r5.data.order.discount, 200);
  assert.equal(r5.data.order.total, 1150);
});

await test('vk notifications: new order sends community message to configured staff ids', async () => {
  const calls = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async function (url, opts) {
    calls.push({ url: String(url), body: String((opts && opts.body) || '') });
    return new Response(JSON.stringify({ response: 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const vkEnv = { ...env, VK_NOTIFY_TOKEN: 'vk-test-token', VK_NOTIFY_IDS: '111222,333444', VK_GROUP_ID: '555' };
    const r = await call('POST', '/api', { action: 'create', order: { name: 'VK Тест', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'burger-beef', qty: 3 }] } }, { ip: '10.0.0.23', env: vkEnv });
    assert.equal(r.res.status, 200, JSON.stringify(r.data));
  } finally {
    globalThis.fetch = origFetch;
  }
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.url === 'https://api.vk.com/method/messages.send'));
  assert.ok(calls.some((c) => c.body.includes('peer_id=111222')));
  assert.ok(calls.some((c) => c.body.includes('peer_id=333444')));
  assert.ok(calls[0].body.includes('access_token=vk-test-token'));
  assert.ok(calls[0].body.includes('group_id=555'));
  assert.ok(calls[0].body.includes('keyboard='));
  const msg = decodeURIComponent(calls[0].body.replace(/\+/g, ' '));
  assert.ok(msg.includes('Новый заказ'));
  assert.ok(msg.includes('Бургер с мраморной говядиной'));
  assert.ok(msg.includes('"type":"open_link"'));
  assert.ok(msg.includes('https://kostromafastfood.ru/admin/'));
  assert.ok(msg.includes('Открыть панель'));
  // ссылки в тексте сообщения быть не должно — только кнопка
  assert.ok(!msg.includes('Открыть панель:'));
});

await test('image upload: admin-only, validates data URL, serves image bytes', async () => {
  const png1x1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=';
  const dataUrl = 'data:image/png;base64,' + png1x1;
  const noAuth = await call('POST', '/api', { action: 'admin-upload-image', dataUrl }, { ip: '10.0.0.15' });
  assert.equal(noAuth.res.status, 401);
  const auth = { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } };
  const bad = await call('POST', '/api', { action: 'admin-upload-image', dataUrl: 'data:text/html;base64,PHNjcmlwdD4=' }, auth);
  assert.equal(bad.res.status, 400);
  const up = await call('POST', '/api', { action: 'admin-upload-image', dataUrl }, auth);
  assert.equal(up.res.status, 200, JSON.stringify(up.data));
  assert.match(up.data.url, /\/api\/image\?id=img-[a-z0-9]+$/);
  const imgId = up.data.url.split('id=')[1];
  const imgRes = await worker.fetch(new Request('https://cafe.example.workers.dev/api/image?id=' + imgId), env);
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get('Content-Type'), 'image/png');
  assert.equal(imgRes.headers.get('X-Content-Type-Options'), 'nosniff');
  const bytes = new Uint8Array(await imgRes.arrayBuffer());
  assert.equal(bytes.length, 68);
  const missing = await worker.fetch(new Request('https://cafe.example.workers.dev/api/image?id=img-nope'), env);
  assert.equal(missing.status, 404);
});

await test('status: admin-only, validates whitelist, customer sees new status', async () => {
  const noAuth = await call('POST', '/api', { action: 'status', id: createdOrder.id, status: 'done' }, { ip: '10.0.0.8' });
  assert.equal(noAuth.res.status, 401);
  const bad = await call('POST', '/api', { action: 'status', id: createdOrder.id, status: 'hacked' }, { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } });
  assert.equal(bad.res.status, 400);
  const ok = await call('POST', '/api', { action: 'status', id: createdOrder.id, status: 'ready' }, { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } });
  assert.equal(ok.res.status, 200);
  assert.equal(ok.data.order.status, 'ready');
  assert.ok(ok.data.order.history.length >= 2);
  const cust = await call('POST', '/api', { action: 'statuses', orders: [{ id: createdOrder.id, code: createdOrder.code }] });
  assert.equal(cust.data.statuses[0].status, 'ready');
});

await test('rate limits: orders and surveys return 429 per IP', async () => {
  const orderBody = { action: 'create', order: { name: 'Тест', phone: '+79001234567', items: [{ id: 'donut', qty: 1 }] } };
  for (let i = 0; i < 5; i++) {
    const r = await call('POST', '/api', orderBody, { ip: '10.0.0.9' });
    assert.equal(r.res.status, 200);
  }
  const sixth = await call('POST', '/api', orderBody, { ip: '10.0.0.9' });
  assert.equal(sixth.res.status, 429);
  assert.equal(sixth.data.error, 'rate_limited');
  assert.ok(Number(sixth.res.headers.get('Retry-After')) > 0);

  const surveyBody = { action: 'survey', survey: { q1: 'Редко', q4: 'Нет, всегда доволен(а)', q6: 'Нет, всегда доволен(а)' } };
  for (let i = 0; i < 2; i++) {
    const r = await call('POST', '/api', surveyBody, { ip: '10.0.0.10' });
    assert.equal(r.res.status, 200);
  }
  const thirdSurvey = await call('POST', '/api', surveyBody, { ip: '10.0.0.10' });
  assert.equal(thirdSurvey.res.status, 429);
  assert.equal(thirdSurvey.data.error, 'rate_limited');
});

await test('request hardening: size limit, content-type, bad JSON, unknown action', async () => {
  const big = await call('POST', '/api', { action: 'survey', pad: 'x'.repeat(20000) }, { ip: '10.0.0.11' });
  assert.equal(big.res.status, 413);
  const ct = await call('POST', '/api', { action: 'survey' }, { ip: '10.0.0.11', contentType: 'text/plain' });
  assert.equal(ct.res.status, 415);
  const badJson = await call('POST', '/api', '{not json', { ip: '10.0.0.11' });
  assert.equal(badJson.res.status, 400);
  const unknown = await call('POST', '/api', { action: 'drop_everything' }, { ip: '10.0.0.11' });
  assert.equal(unknown.res.status, 400);
});

await test('work hours: order anytime, pickup only during working hours; slots validated, admin saves schedule', async () => {
  const auth = { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } };
  const menu = [
    { id: 'latte', name: 'Латте', desc: 'Латте', cat: 'coffee', price: 169, img: 'latte', hidden: false, options: [] },
    { id: 'donut', name: 'Донат в ассортименте', desc: 'Донат', cat: 'desserts', price: 120, img: 'donat-assorti', hidden: false, options: [] }
  ];
  const msk = new Date(Date.now() + 3 * 3600 * 1000);
  const tomorrow = new Date(Date.UTC(msk.getUTCFullYear(), msk.getUTCMonth(), msk.getUTCDate() + 1));
  const dateKey = tomorrow.getUTCFullYear() + '-' + String(tomorrow.getUTCMonth() + 1).padStart(2, '0') + '-' + String(tomorrow.getUTCDate()).padStart(2, '0');
  const todayIdx = msk.getUTCDay();
  const tomorrowIdx = tomorrow.getUTCDay();

  // Если кафе не работает вообще — «Заберу сразу» оформить нельзя
  const closedHours = [null, null, null, null, null, null, null];
  const savedClosed = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [], workHours: closedHours }, auth);
  assert.equal(savedClosed.res.status, 200, JSON.stringify(savedClosed.data));
  assert.deepEqual(savedClosed.data.catalog.workHours, closedHours);
  const closedOrder = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'latte', qty: 1 }] }
  }, { ip: '10.0.0.32' });
  assert.equal(closedOrder.res.status, 400);
  assert.equal(closedOrder.data.error, 'bad_pickup');

  // Сегодня закрыто, завтра 10:00–18:00: заказ можно оформить сейчас, но только на завтра
  const tomorrowOnly = Array.from({ length: 7 }, () => null);
  tomorrowOnly[tomorrowIdx] = { open: '10:00', close: '18:00' };
  const savedTomorrow = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [], workHours: tomorrowOnly }, auth);
  assert.equal(savedTomorrow.res.status, 200, JSON.stringify(savedTomorrow.data));
  const asapClosed = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'latte', qty: 1 }] }
  }, { ip: '10.0.0.36' });
  assert.equal(asapClosed.res.status, 400);
  assert.equal(asapClosed.data.error, 'bad_pickup');
  const preorderTomorrow = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'slot', slot: '12:00', day: dateKey }, items: [{ id: 'latte', qty: 1 }] }
  }, { ip: '10.0.0.37' });
  assert.equal(preorderTomorrow.res.status, 200, JSON.stringify(preorderTomorrow.data));
  assert.equal(preorderTomorrow.data.order.pickup.mode, 'slot');
  assert.equal(preorderTomorrow.data.order.pickup.slot, '12:00');
  assert.equal(preorderTomorrow.data.order.pickup.day, dateKey);

  // Открыто сегодня и все дни: 00:00–23:59
  const openHours = Array.from({ length: 7 }, () => ({ open: '00:00', close: '23:59' }));
  const savedOpen = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [], workHours: openHours }, auth);
  assert.equal(savedOpen.res.status, 200, JSON.stringify(savedOpen.data));
  assert.equal(savedOpen.data.catalog.workHours.length, 7);
  const pub = await call('POST', '/api', { action: 'catalog' });
  assert.equal(pub.data.catalog.workHours.length, 7);
  const openOrder = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'latte', qty: 1 }] }
  }, { ip: '10.0.0.33' });
  assert.equal(openOrder.res.status, 200, JSON.stringify(openOrder.data));

  // Слот на завтра в рабочих часах
  const slotOrder = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'slot', slot: '12:00', day: dateKey }, items: [{ id: 'latte', qty: 1 }] }
  }, { ip: '10.0.0.34' });
  assert.equal(slotOrder.res.status, 200, JSON.stringify(slotOrder.data));
  assert.equal(slotOrder.data.order.pickup.mode, 'slot');
  assert.equal(slotOrder.data.order.pickup.slot, '12:00');
  assert.equal(slotOrder.data.order.pickup.day, dateKey);

  // Сегодня открыто, а завтра окно 14:00–16:00 — слот 12:00 отклоняется
  const narrowHours = Array.from({ length: 7 }, () => null);
  narrowHours[todayIdx] = { open: '00:00', close: '23:59' };
  narrowHours[tomorrowIdx] = { open: '14:00', close: '16:00' };
  const savedNarrow = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [], workHours: narrowHours }, auth);
  assert.equal(savedNarrow.res.status, 200, JSON.stringify(savedNarrow.data));
  const badPickup = await call('POST', '/api', {
    action: 'create', order: { name: 'Гость', phone: '+79001234567', pickup: { mode: 'slot', slot: '12:00', day: dateKey }, items: [{ id: 'latte', qty: 1 }] }
  }, { ip: '10.0.0.35' });
  assert.equal(badPickup.res.status, 400);
  assert.equal(badPickup.data.error, 'bad_pickup');

  // Некорректные часы заменяются корректными значениями
  const badHours = [{ open: '25:00', close: '10:00' }, { open: '16:00', close: '21:00' }, null, null, null, null, null];
  const savedBad = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [], workHours: badHours }, auth);
  assert.equal(savedBad.res.status, 200, JSON.stringify(savedBad.data));
  assert.equal(savedBad.data.catalog.workHours[0].open, '12:00');
  assert.equal(savedBad.data.catalog.workHours[0].close, '18:00');
  assert.equal(savedBad.data.catalog.workHours[1].open, '16:00');
  assert.equal(savedBad.data.catalog.workHours[2], null);

  // Вернём «всегда открыто» для возможных будущих тестов
  await call('POST', '/api', { action: 'admin-save-content', menu, offers: [], workHours: openHours }, auth);
});

await test('welcome discount: 100 ₽ only on first non-canceled order of VK user; status endpoint', async () => {
  const auth = { ip: globalThis.adminIp, headers: { Authorization: 'Bearer ' + globalThis.adminToken } };
  const menu = [
    { id: 'latte', name: 'Латте', desc: 'Латте', cat: 'coffee', price: 169, img: 'latte', hidden: false, options: [] },
    { id: 'donut', name: 'Донат в ассортименте', desc: 'Донат', cat: 'desserts', price: 120, img: 'donat-assorti', hidden: false, options: [] },
    { id: 'burger-beef', name: 'Бургер с мраморной говядиной большой', desc: 'Бургер', cat: 'burgers', price: 350, img: 'burger-beef', hidden: false, options: [] },
    { id: 'chickenburger', name: 'Чикенбургер', desc: 'Бургер', cat: 'burgers', price: 100, img: 'chickenburger', hidden: false, options: [] }
  ];
  const saved = await call('POST', '/api', { action: 'admin-save-content', menu, offers: [] }, auth);
  assert.equal(saved.res.status, 200, JSON.stringify(saved.data));

  // свежий пользователь: скидка доступна
  const w1 = await call('POST', '/api', { action: 'welcome' }, { ip: '10.0.0.50', launchUser: '700001' });
  assert.equal(w1.res.status, 200, JSON.stringify(w1.data));
  assert.deepEqual(w1.data.welcome, { amount: 100, eligible: true });
  const unsignedWelcome = await call('POST', '/api', { action: 'welcome' }, { ip: '10.0.0.51', unsigned: true });
  assert.equal(unsignedWelcome.res.status, 401);

  // первый заказ: −100 ₽
  const o1 = await call('POST', '/api', {
    action: 'create', order: { name: 'Первый', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'latte', qty: 1 }, { id: 'donut', qty: 1 }] }
  }, { ip: '10.0.0.52', launchUser: '700001' });
  assert.equal(o1.res.status, 200, JSON.stringify(o1.data));
  assert.equal(o1.data.order.subtotal, 289);
  assert.equal(o1.data.order.welcomeDiscount, 100);
  assert.equal(o1.data.order.total, 189);

  // скидка использована
  const w2 = await call('POST', '/api', { action: 'welcome' }, { ip: '10.0.0.53', launchUser: '700001' });
  assert.deepEqual(w2.data.welcome, { amount: 100, eligible: false });
  const o2 = await call('POST', '/api', {
    action: 'create', order: { name: 'Первый', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'donut', qty: 1 }] }
  }, { ip: '10.0.0.54', launchUser: '700001' });
  assert.equal(o2.res.status, 200, JSON.stringify(o2.data));
  assert.equal(o2.data.order.welcomeDiscount, 0);
  assert.equal(o2.data.order.total, 120);

  // другой пользователь: скидка складывается с акцией 3=2 и не уводит итог в минус
  const o3 = await call('POST', '/api', {
    action: 'create', order: { name: 'Второй', phone: '+79001234567', pickup: { mode: 'asap' }, items: [
      { id: 'burger-beef', qty: 2 }, { id: 'chickenburger', qty: 1 }, { id: 'donut', qty: 1 }
    ] }
  }, { ip: '10.0.0.55', launchUser: '700002' });
  assert.equal(o3.res.status, 200, JSON.stringify(o3.data));
  assert.equal(o3.data.order.subtotal, 920);
  assert.equal(o3.data.order.discount, 100);
  assert.equal(o3.data.order.welcomeDiscount, 100);
  assert.equal(o3.data.order.total, 720);

  // отменённый первый заказ не сжигает скидку
  const o4 = await call('POST', '/api', {
    action: 'create', order: { name: 'Третий', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'donut', qty: 1 }] }
  }, { ip: '10.0.0.56', launchUser: '700003' });
  assert.equal(o4.data.order.total, 20);
  const cancel = await call('POST', '/api', { action: 'status', id: o4.data.order.id, status: 'canceled' }, auth);
  assert.equal(cancel.res.status, 200, JSON.stringify(cancel.data));
  const w3 = await call('POST', '/api', { action: 'welcome' }, { ip: '10.0.0.57', launchUser: '700003' });
  assert.deepEqual(w3.data.welcome, { amount: 100, eligible: true });
  const o5 = await call('POST', '/api', {
    action: 'create', order: { name: 'Третий', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'donut', qty: 1 }] }
  }, { ip: '10.0.0.58', launchUser: '700003' });
  assert.equal(o5.data.order.welcomeDiscount, 100);
  assert.equal(o5.data.order.total, 20);

  // скидка не больше суммы заказа
  const o6 = await call('POST', '/api', {
    action: 'create', order: { name: 'Четвёртый', phone: '+79001234567', pickup: { mode: 'asap' }, items: [{ id: 'donut', qty: 1 }] }
  }, { ip: '10.0.0.59', launchUser: '700004' });
  assert.equal(o6.data.order.welcomeDiscount, 100);
  assert.equal(o6.data.order.total, 20);
});

console.log('\nWorker tests passed: ' + passed);
