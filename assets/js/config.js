/* Настройки кофейни — меняются здесь, без правки кода */
window.CAFE_CONFIG = {
  name: 'Кофе и десерты',
  city: 'Кострома',
  address: 'ул. Малышковская, 4',
  addressNote: 'вход в «Академию танца», рядом с КГУ',
  mapUrl: 'https://yandex.ru/maps/?text=%D0%9A%D0%BE%D1%81%D1%82%D1%80%D0%BE%D0%BC%D0%B0%2C%20%D0%9C%D0%B0%D0%BB%D1%8B%D1%88%D0%BA%D0%BE%D0%B2%D1%81%D0%BA%D0%B0%D1%8F%204',
  /* Виджет Яндекс Карт для экрана «Контакты» */
  mapEmbedUrl: 'https://yandex.ru/map-widget/v1/?text=%D0%9A%D0%BE%D1%81%D1%82%D1%80%D0%BE%D0%BC%D0%B0%2C%20%D1%83%D0%BB%D0%B8%D1%86%D0%B0%20%D0%9C%D0%B0%D0%BB%D1%8B%D1%88%D0%BA%D0%BE%D0%B2%D1%81%D0%BA%D0%B0%D1%8F%2C%204&z=17',

  /* Отзывы на Яндекс Картах: карточка «Кофе и десерты» (тел. +7 920 643-77-11, vk.com/cafecofe44).
     Если в Яндекс Бизнесе поменяется карточка — обновите ID/ссылки. */
  yandexOrgId: '155343910762',
  yandexOrgSlug: 'kofe_i_deserty',
  yandexReviewsUrl: 'https://yandex.ru/maps/org/kofe_i_deserty/155343910762/reviews/',
  yandexReviewsWidgetUrl: 'https://yandex.ru/maps-reviews-widget/155343910762?comments',
  phone: '+7 (920) 643-77-11',
  phoneRaw: '+79206437711',
  vk: 'https://vk.com/cafecofe44',
  vkLabel: 'vk.com/cafecofe44',
  workHours: { from: 9, to: 21 },
  workHoursLabel: 'с 09:00 до 21:00',

  /* Необязательно: URL вебхука (Cloudflare Worker / Make / n8n),
     куда дублировать каждый заказ в JSON. Пусто — заказ остаётся на устройстве. */
  orderWebhookUrl: '',

  /* Необязательно: вебхуки для отзывов и ответов на опрос (POST JSON) */
  reviewsWebhookUrl: '',
  surveyWebhookUrl: '',

  /* Необязательно: адрес общего API (пример — server/orders-worker.js).
     Указывайте URL вида https://<worker>.<login>.workers.dev/api
     Код кассира и сессия проверяются на сервере (переменные воркера
     ADMIN_PIN и SESSION_SECRET), в клиенте они не хранятся.
     Пусто — приложение работает локально в этом браузере. */
  ordersApiUrl: '',

  /* Только для локального режима (когда ordersApiUrl пуст): SHA-256 от кода входа
     в панель кассира. По умолчанию это хэш от '2468' — поменяйте на свой!
     Хэш можно получить в консоли: crypto.subtle.digest('SHA-256', new TextEncoder().encode('ваш-код'))
     Это барьер от случайных гостей, а не серверная защита: данные в локальном
     режиме всё равно хранятся в этом браузере. Пустое значение = вход закрыт. */
  adminPinHash: 'a1fb4e703a9ef1fa4936801721ff285a97ac85330856674412e054892afe6972',

  /* Демо-отзывы для экрана «Отзывы». Замените на реальные или очистите массив. */
  seedReviews: [
    {
      id: 'seed-1',
      author: 'Анна',
      rating: 5,
      text: 'Латте с овсяным молоком — лучший в городе, а чизкейк просто тает во рту. Очень уютно и по-домашнему!',
      createdAt: '2026-12-10T10:30:00'
    },
    {
      id: 'seed-2',
      author: 'Дмитрий',
      rating: 5,
      text: 'Быстро готовят заказ, приветливые бариста. Приятно, что можно заказать заранее и забрать без очереди.',
      createdAt: '2026-12-12T15:10:00'
    },
    {
      id: 'seed-3',
      author: 'Мария',
      rating: 4,
      text: 'Очень вкусный раф и свежие десерты. Единственное — хочется побольше мест у окна в обед.',
      createdAt: '2026-12-14T09:05:00'
    }
  ],

  /* Необязательно: ID приложения VK — для ссылки «Поделиться» */
  vkAppId: ''
};
