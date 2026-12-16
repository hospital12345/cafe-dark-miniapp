/* Настройки кофейни — меняются здесь, без правки кода */
window.CAFE_CONFIG = {
  name: 'Кофе и десерты',
  city: 'Кострома',
  address: 'ул. Малышковская, 4',
  addressNote: 'вход в «Академию танца», рядом с КГУ',
  mapUrl: 'https://yandex.ru/maps/?text=%D0%9A%D0%BE%D1%81%D1%82%D1%80%D0%BE%D0%BC%D0%B0%2C%20%D0%9C%D0%B0%D0%BB%D1%8B%D1%88%D0%BA%D0%BE%D0%B2%D1%81%D0%BA%D0%B0%D1%8F%204',
  /* Виджет Яндекс Карт для экрана «Контакты» */
  mapEmbedUrl: 'https://yandex.ru/map-widget/v1/?text=%D0%9A%D0%BE%D1%81%D1%82%D1%80%D0%BE%D0%BC%D0%B0%2C%20%D1%83%D0%BB%D0%B8%D1%86%D0%B0%20%D0%9C%D0%B0%D0%BB%D1%8B%D1%88%D0%BA%D0%BE%D0%B2%D1%81%D0%BA%D0%B0%D1%8F%2C%204&z=17',
  phone: '+7 (920) 643-77-11',
  phoneRaw: '+79206437711',
  vk: 'https://vk.com/cafecofe44',
  vkLabel: 'vk.com/cafecofe44',
  workHours: { from: 9, to: 21 },
  workHoursLabel: 'с 09:00 до 21:00',

  /* Акции */
  promo: {
    dessertDiscount: 0.2,      // −20% на десерты
    giftFrom: 600,             // кофе в подарок при заказе от 600 ₽
    giftItemId: 'americano'    // какое кофе дарим
  },

  /* Необязательно: URL вебхука (Cloudflare Worker / Make / n8n),
     куда дублировать каждый заказ в JSON. Пусто — заказ остаётся на устройстве. */
  orderWebhookUrl: '',

  /* Необязательно: ID приложения VK — для ссылки «Поделиться» */
  vkAppId: ''
};
