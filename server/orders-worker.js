/* Общий API для заказов, отзывов и анкет — пример Cloudflare Worker + KV.
   Нужен, чтобы заказы с телефонов гостей были видны в панели кассира на другом
   устройстве, а отзывы и ответы на опрос — всем пользователям.

   Как подключить (бесплатно, ~5 минут):
   1. Создайте аккаунт Cloudflare → Storage & Databases → KV → Create namespace
      (например, CAFE_DATA).
   2. Workers & Pages → Create Worker → вставьте этот код → Deploy.
   3. В настройках воркера: Settings → Bindings → Add → KV namespace:
      Variable name: CAFE_DATA, KV namespace: созданный выше. Сохраните и задеплойте.
   4. Придумайте секретную часть адреса (длинную случайную строку), например
      cafe-orders-9f3a7c2e1b. В коде ниже замените SECRET_PATH на неё.
      Итоговый URL: https://<имя-воркера>.<логин>.workers.dev/cafe-orders-9f3a7c2e1b
   5. Вставьте этот URL в assets/js/config.js → ordersApiUrl и задеплойте приложение.

   Внимание: это лёгкая защита «по секретному адресу», а не полноценная
   авторизация. Не публикуйте URL воркера. Для продакшена с персональными
   данными лучше добавить проверку подписи запуска VK Mini App на сервере. */

const SECRET_PATH = 'cafe-orders-change-me-9f3a7c2e1b';
const MAX_ORDERS = 300;
const MAX_SURVEYS = 500;
const MAX_REVIEWS = 500;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store'
};

function json(data, status) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: CORS });
}

async function readState(env) {
  const raw = await env.CAFE_DATA.get('state');
  const state = raw ? JSON.parse(raw) : {};
  return {
    orders: Array.isArray(state.orders) ? state.orders : [],
    reviews: Array.isArray(state.reviews) ? state.reviews : [],
    surveys: Array.isArray(state.surveys) ? state.surveys : []
  };
}

async function saveState(env, state) {
  await env.CAFE_DATA.put('state', JSON.stringify(state));
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    const url = new URL(request.url);
    if (url.pathname !== '/' + SECRET_PATH) return json({ ok: false, error: 'not_found' }, 404);

    let state = await readState(env);

    if (request.method === 'GET') {
      return json(state);
    }

    if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: 'bad_json' }, 400);
    }

    const now = Date.now();

    if (body.action === 'create' && body.order && body.order.id) {
      const order = body.order;
      state.orders = [order].concat(state.orders.filter(function (o) { return o.id !== order.id; })).slice(0, MAX_ORDERS);
    } else if (body.action === 'status' && body.id && body.status) {
      state.orders = state.orders.map(function (o) {
        if (o.id !== body.id) return o;
        const at = body.updatedAt || now;
        const history = Array.isArray(o.history) ? o.history.slice() : [];
        if (!history.length || history[history.length - 1].status !== body.status) {
          history.push({ status: body.status, at: at });
        }
        return Object.assign({}, o, { status: body.status, updatedAt: at, history: history });
      });
    } else if (body.action === 'review' && body.review && body.review.id) {
      const review = body.review;
      if (!state.reviews.some(function (r) { return r.id === review.id; })) {
        state.reviews = [review].concat(state.reviews).slice(0, MAX_REVIEWS);
      }
    } else if (body.action === 'survey' && body.survey && body.survey.id) {
      const survey = body.survey;
      if (!state.surveys.some(function (s) { return s.id === survey.id; })) {
        state.surveys = state.surveys.concat([survey]).slice(-MAX_SURVEYS);
      }
    } else {
      return json({ ok: false, error: 'unknown_action' }, 400);
    }

    await saveState(env, state);
    return json({ ok: true, orders: state.orders });
  }
};
