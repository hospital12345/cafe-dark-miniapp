/* Меню кофейни. Цены кофе — как в макете, десерты — из меню сообщества cafecofe44.
   Фото — из фирменного коллажа кофейни. */
window.CAFE_DATA = {
  categories: [
    { id: 'coffee',   title: 'Кофе' },
    { id: 'desserts', title: 'Десерты' },
    { id: 'drinks',   title: 'Напитки' }
  ],
  items: [
    /* ---- Кофе ---- */
    { id: 'cappuccino', cat: 'coffee', name: 'Капучино', price: 290, img: 'cappuccino', thumb: 'cappuccino-thumb',
      desc: 'Классический эспрессо с бархатной молочной пеной.' },
    { id: 'latte', cat: 'coffee', name: 'Латте', price: 320, img: 'latte',
      desc: 'Нежный кофе с молочной пеной и сливочным вкусом.' },
    { id: 'flat-white', cat: 'coffee', name: 'Флэт Уайт', price: 340, img: 'flatwhite',
      desc: 'Двойной эспрессо с молоком и льдом.' },
    { id: 'americano', cat: 'coffee', name: 'Американо', price: 240, img: 'americano', thumb: 'americano-thumb',
      desc: 'Бодрящий чёрный кофе с мягким вкусом.' },

    /* ---- Десерты ---- */
    { id: 'cheesecake', cat: 'desserts', name: 'Чизкейк', price: 150, img: 'cheesecake',
      desc: 'Нежный чизкейк с ягодным соусом и свежими ягодами.' },
    { id: 'medovik', cat: 'desserts', name: 'Медовик', price: 160, img: 'medovik',
      desc: 'Слоёный медовик с кремом и черникой.' },
    { id: 'donut', cat: 'desserts', name: 'Донат', price: 120, img: 'donut',
      desc: 'Пышный пончик в шоколадной глазури с орехами.' },
    { id: 'muffin', cat: 'desserts', name: 'Маффин большой', price: 100, img: 'muffin',
      desc: 'Мягкий маффин с черникой.' },
    { id: 'tiramisu', cat: 'desserts', name: 'Тирамису', price: 160, img: 'tiramisu',
      desc: 'Классический тирамису с какао.' },

    /* ---- Напитки ---- */
    { id: 'iced-latte', cat: 'drinks', name: 'Айс-латте', price: 290, img: 'flatwhite',
      desc: 'Холодный кофе со льдом и молоком.' },
    { id: 'hotchoco', cat: 'drinks', name: 'Горячий шоколад', price: 199, img: 'cappuccino', thumb: 'cappuccino-thumb',
      desc: 'Густой шоколадный напиток на молоке.' },
    { id: 'bubble', cat: 'drinks', name: 'Бабл-ти Тиффани', price: 270, img: 'latte',
      desc: 'Молочный чай с тапиокой.' },
    { id: 'tea-taiga', cat: 'drinks', name: 'Таёжный сбор', price: 200, img: 'americano', thumb: 'americano-thumb',
      desc: 'Авторский чай с травами, 600 мл.' }
  ]
};

window.CAFE = (function () {
  var D = window.CAFE_DATA;
  function getItem(id) {
    for (var i = 0; i < D.items.length; i++) if (D.items[i].id === id) return D.items[i];
    return null;
  }
  function getCategory(id) {
    for (var i = 0; i < D.categories.length; i++) if (D.categories[i].id === id) return D.categories[i];
    return null;
  }
  function itemsByCategory(id) {
    return D.items.filter(function (it) { return it.cat === id; });
  }
  return { data: D, getItem: getItem, getCategory: getCategory, itemsByCategory: itemsByCategory };
})();
