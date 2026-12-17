/* Меню кофейни. Цены кофе — как в макете, десерты — из меню сообщества cafecofe44.
   Фото — из фирменного коллажа кофейни.
   options — группы выбора для напитка: объём, молоко, сироп, кофеин, сахар.
   price у варианта — доплата к базовой цене позиции. */
window.CAFE_DATA = (function () {
  function group(id, title, choices) {
    return {
      id: id,
      title: title,
      choices: choices.map(function (c) {
        return { id: c[0], label: c[1], price: c[2] || 0, default: !!c[3] };
      })
    };
  }

  function sizeGroup(smallLabel, largeLabel, extra) {
    return group('size', 'Объём', [
      ['small', smallLabel, 0, true],
      ['large', largeLabel, extra]
    ]);
  }
  function milkGroup() {
    return group('milk', 'Молоко', [
      ['regular', 'Обычное', 0, true],
      ['lactose', 'Безлактозное', 30],
      ['oat', 'Овсяное', 40],
      ['almond', 'Миндальное', 40],
      ['coconut', 'Кокосовое', 40],
      ['none', 'Без молока', 0]
    ]);
  }
  function syrupGroup() {
    return group('syrup', 'Сироп', [
      ['none', 'Без сиропа', 0, true],
      ['vanilla', 'Ванильный', 40],
      ['caramel', 'Карамельный', 40],
      ['hazelnut', 'Ореховый', 40],
      ['salted', 'Солёная карамель', 40]
    ]);
  }
  function caffeineGroup() {
    return group('caffeine', 'Крепость', [
      ['regular', 'Обычный', 0, true],
      ['decaf', 'Без кофеина', 0],
      ['double', 'Двойной эспрессо', 60]
    ]);
  }
  function sugarGroup() {
    return group('sugar', 'Сахар', [
      ['none', 'Без сахара', 0, true],
      ['one', '1 ложка', 0],
      ['two', '2 ложки', 0]
    ]);
  }

  return {
    categories: [
      { id: 'coffee',   title: 'Кофе' },
      { id: 'desserts', title: 'Десерты' },
      { id: 'drinks',   title: 'Напитки' },
      { id: 'burgers',  title: 'Бургеры' },
      { id: 'food',     title: 'Еда' },
      { id: 'pizza',    title: 'Пицца' }
    ],
    items: [
      /* ---- Кофе ---- */
      { id: 'cappuccino', cat: 'coffee', name: 'Капучино', price: 290, img: 'cappuccino', thumb: 'cappuccino-thumb',
        desc: 'Классический эспрессо с бархатной молочной пеной.',
        options: [sizeGroup('250 мл', '350 мл', 60), milkGroup(), syrupGroup(), caffeineGroup(), sugarGroup()] },
      { id: 'latte', cat: 'coffee', name: 'Латте', price: 320, img: 'latte',
        desc: 'Нежный кофе с молочной пеной и сливочным вкусом.',
        options: [sizeGroup('250 мл', '350 мл', 60), milkGroup(), syrupGroup(), caffeineGroup(), sugarGroup()] },
      { id: 'flat-white', cat: 'coffee', name: 'Флэт Уайт', price: 340, img: 'flatwhite',
        desc: 'Двойной эспрессо с молоком и льдом.',
        options: [sizeGroup('250 мл', '350 мл', 60), milkGroup(), syrupGroup(), caffeineGroup(), sugarGroup()] },
      { id: 'americano', cat: 'coffee', name: 'Американо', price: 240, img: 'americano', thumb: 'americano-thumb',
        desc: 'Бодрящий чёрный кофе с мягким вкусом.',
        options: [sizeGroup('250 мл', '350 мл', 60), syrupGroup(), caffeineGroup(), sugarGroup()] },

      /* ---- Десерты ---- */
      { id: 'cheesecake', cat: 'desserts', name: 'Чизкейк в ассортименте', price: 150, img: 'cheesecake-assorti',
        desc: 'В ассортименте — 1 на выбор. Вес 100 г.' },
      { id: 'berliner', cat: 'desserts', name: 'Берлингер', price: 60, img: 'berliner',
        desc: 'В ассортименте — на выбор: шоколадный с орехами, ванильный с ягодной глазурью или с вишнёвой начинкой. Вес 36 г.' },
      { id: 'donut', cat: 'desserts', name: 'Донат в ассортименте', price: 120, img: 'donat-assorti',
        desc: 'В ассортименте — на выбор. Вес 70 г.' },
      { id: 'cookie', cat: 'desserts', name: 'Кукис шоколадный', price: 100, img: 'cookie',
        desc: 'Шоколадное печенье с кусочками шоколада. Вес 70 г.' },
      { id: 'medovik', cat: 'desserts', name: 'Медовик', price: 160, img: 'medovik',
        desc: 'Слоёный медовик с кремом и черникой.' },
      { id: 'muffin', cat: 'desserts', name: 'Маффин большой', price: 100, img: 'muffin',
        desc: 'Мягкий маффин с черникой.' },
      { id: 'tiramisu', cat: 'desserts', name: 'Тирамису', price: 160, img: 'tiramisu',
        desc: 'Классический тирамису с какао.' },

      /* ---- Бургеры ---- */
      { id: 'burger-beef', cat: 'burgers', name: 'Бургер с мраморной говядиной большой', price: 350, img: 'burger-beef',
        desc: 'Большой бургер с котлетой из мраморной говядины.' },
      { id: 'burger-chicken', cat: 'burgers', name: 'Бургер с курицей большой', price: 300, img: 'burger-chicken',
        desc: 'Большой бургер с куриной котлетой.' },
      { id: 'chickenburger', cat: 'burgers', name: 'Чикенбургер', price: 100, img: 'chickenburger',
        desc: 'Куриная котлета, свежие овощи и соус в булочке.' },

      /* ---- Еда ---- */
      { id: 'caesar', cat: 'food', name: 'Салат цезарь с курицей', price: 250, img: 'caesar',
        desc: 'Классический салат с курицей. Вес 250 г.' },
      { id: 'pelmeni', cat: 'food', name: 'Пельмени домашние', price: 250, img: 'pelmeni',
        desc: 'Домашние пельмени, 12 шт. в порции.' },
      { id: 'roti-ham', cat: 'food', name: 'Лепёшка Роти пармезан и ветчина', price: 150, img: 'roti-ham',
        desc: 'Тонкая лепёшка с пармезаном и ветчиной.' },
      { id: 'hotdog-french', cat: 'food', name: 'Хот-дог французский', price: 150, img: 'hotdog-french',
        desc: 'Хот-дог в поджаренной булочке с горчицей.' },
      { id: 'hotdog-danish', cat: 'food', name: 'Хот-дог датский', price: 200, img: 'hotdog-danish',
        desc: 'Хот-дог с хрустящим луком и соусами.' },
      { id: 'sandwich-ham-cheese', cat: 'food', name: 'Сэндвич ветчина и сыр', price: 200, img: 'sandwich-ham-cheese',
        desc: 'Поджаренный сэндвич с ветчиной, сыром и овощами.' },

      /* ---- Пицца ---- */
      { id: 'pizza-carbonara', cat: 'pizza', name: 'Пицца чиз карбонара', price: 600, img: 'pizza-carbonara',
        desc: 'Вес 420 г.' },
      { id: 'pizza-pepperoni', cat: 'pizza', name: 'Пицца пепперони', price: 550, img: 'pizza-pepperoni',
        desc: 'Вес 400 г.' },
      { id: 'pizza-margherita', cat: 'pizza', name: 'Пицца маргарита', price: 500, img: 'pizza-margherita',
        desc: 'Вес 390 г.' },
      { id: 'pizza-four-cheese', cat: 'pizza', name: 'Пицца 4 сыра', price: 600, img: 'pizza-four-cheese',
        desc: 'Вес 395 г.' },

      /* ---- Напитки ---- */
      { id: 'iced-latte', cat: 'drinks', name: 'Айс-латте', price: 290, img: 'flatwhite',
        desc: 'Холодный кофе со льдом и молоком.',
        options: [sizeGroup('300 мл', '450 мл', 70), milkGroup(), syrupGroup(), caffeineGroup(), sugarGroup()] },
      { id: 'hotchoco', cat: 'drinks', name: 'Горячий шоколад', price: 199, img: 'cappuccino', thumb: 'cappuccino-thumb',
        desc: 'Густой шоколадный напиток на молоке.',
        options: [sizeGroup('250 мл', '350 мл', 60), milkGroup(), syrupGroup(), sugarGroup()] },
      { id: 'bubble', cat: 'drinks', name: 'Бабл-ти Тиффани', price: 270, img: 'latte',
        desc: 'Молочный чай с тапиокой.',
        options: [sizeGroup('400 мл', '500 мл', 80), milkGroup(), syrupGroup(), sugarGroup()] },
      { id: 'tea-taiga', cat: 'drinks', name: 'Таёжный сбор', price: 200, img: 'americano', thumb: 'americano-thumb',
        desc: 'Авторский чай с травами.',
        options: [sizeGroup('600 мл', '900 мл', 100), sugarGroup()] }
    ]
  };
})();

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
    return D.items.filter(function (it) { return it.cat === id && !it.hidden; });
  }
  return { data: D, getItem: getItem, getCategory: getCategory, itemsByCategory: itemsByCategory };
})();
