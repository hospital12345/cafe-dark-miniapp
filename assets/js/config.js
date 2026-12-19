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
  /* Числовой ID сообщества ВК (для кнопки «Включить VK-уведомления» в панели).
     Например, для vk.com/cafecofe44 — укажите ID из настроек сообщества. */
  vkGroupId: '224759186',
  /* Режим работы по дням недели: индекс 0 — воскресенье, 1 — понедельник, …, 6 — суббота.
     null — выходной. Время местное (Кострома, МСК). Режим можно менять в панели владельца. */
  workHours: [
    { open: '12:00', close: '18:00' }, // воскресенье
    { open: '16:00', close: '21:00' }, // понедельник
    { open: '16:00', close: '21:00' }, // вторник
    { open: '16:00', close: '21:00' }, // среда
    { open: '16:00', close: '21:00' }, // четверг
    { open: '16:00', close: '21:00' }, // пятница
    { open: '10:00', close: '18:00' }  // суббота
  ],

  /* Необязательно: URL вебхука (Cloudflare Worker / Make / n8n),
     куда дублировать каждый заказ в JSON. Пусто — заказ остаётся на устройстве. */
  orderWebhookUrl: '',

  /* Необязательно: вебхук для ответов на опрос (POST JSON) */
  surveyWebhookUrl: '',

  /* Адрес общего API — Yandex Cloud Functions (Node.js 22) + Yandex Object Storage.
     Быстрый и стабильный доступ из РФ; резервный адрес не используется, чтобы
     не было расхождений данных между хранилищами.
     Код кассира и сессия проверяются на сервере (ADMIN_PIN/CASHIER_PIN и
     SESSION_SECRET), в клиенте они не хранятся. Пусто — приложение работает локально. */
  ordersApiUrl: 'https://functions.yandexcloud.net/d4esniuel68es0dddbp0',
  ordersApiFallbackUrl: '',

  /* Только для локального режима (когда ordersApiUrl пуст): SHA-256 от кода входа
     в панель кассира. По умолчанию это хэш от '2468' — поменяйте на свой!
     Хэш можно получить в консоли: crypto.subtle.digest('SHA-256', new TextEncoder().encode('ваш-код'))
     Это барьер от случайных гостей, а не серверная защита: данные в локальном
     режиме всё равно хранятся в этом браузере. Пустое значение = вход закрыт. */
  adminPinHash: 'a1fb4e703a9ef1fa4936801721ff285a97ac85330856674412e054892afe6972',

  /* Необязательно: ID приложения VK — для ссылки «Поделиться» */
  vkAppId: ''
};
