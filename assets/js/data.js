/* Меню кофейни «Кофе и десерты» — только реальные позиции.
   options — группы выбора (объём, вкус, украшение, сорт); price у варианта —
   доплата к базовой цене позиции. */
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
  function coffeeSizes() {
    return sizeGroup('250 мл', '350 мл', 30);
  }

  return {
    categories: [
      { id: 'seasonal', title: 'Осеннее меню' },
      { id: 'coffee',   title: 'Кофе' },
      { id: 'drinks',   title: 'Напитки' },
      { id: 'bubble',   title: 'Bubble tea' },
      { id: 'desserts', title: 'Десерты' },
      { id: 'burgers',  title: 'Бургеры' },
      { id: 'food',     title: 'Еда' },
      { id: 'pizza',    title: 'Пицца' }
    ],
    items: [
      /* ---- Осеннее меню ---- */
      { id: 'raf-persian', cat: 'seasonal', name: 'Раф Персидский пряный', price: 250, img: 'raf-persian',
        desc: '350 мл. Пряный раф на сливках со специями и барбарисом.' },
      { id: 'raf-aperol', cat: 'seasonal', name: 'Раф Апероль', price: 250, img: 'raf-aperol',
        desc: '350 мл. Раф с апельсином и горчинкой апероля.' },
      { id: 'glintwein', cat: 'seasonal', name: 'Согревающий глинтвейн б/а', price: 180, img: 'glintwein',
        desc: '350 мл. Безалкогольный глинтвейн с апельсином, корицей и бадьяном.' },
      { id: 'raf-raspberry-ginger', cat: 'seasonal', name: 'Раф Малиновый Имбирь', price: 250, img: 'raf-raspberry-ginger',
        desc: '350 мл. Малиновый раф с имбирём и сливочной пенкой.' },

      /* ---- Кофе ---- */
      { id: 'espresso', cat: 'coffee', name: 'Эспрессо', price: 129, img: 'espresso',
        desc: '30 мл — 129 ₽ · 50 мл — 169 ₽.',
        options: [sizeGroup('30 мл', '50 мл', 40)] },
      { id: 'americano', cat: 'coffee', name: 'Американо', price: 149, img: 'americano',
        desc: '250 мл — 149 ₽ · 350 мл — 179 ₽.',
        options: [coffeeSizes()] },
      { id: 'latte', cat: 'coffee', name: 'Латте', price: 169, img: 'latte',
        desc: '250 мл — 169 ₽ · 350 мл — 199 ₽.',
        options: [coffeeSizes()] },
      { id: 'cappuccino', cat: 'coffee', name: 'Капучино', price: 169, img: 'cappuccino',
        desc: '250 мл — 169 ₽ · 350 мл — 199 ₽.',
        options: [coffeeSizes()] },
      { id: 'hotchocolate', cat: 'coffee', name: 'Горячий шоколад', price: 169, img: 'hotchocolate',
        desc: '250 мл — 169 ₽ · 350 мл — 199 ₽.',
        options: [coffeeSizes()] },

      /* ---- Напитки ---- */
      { id: 'smoothie-mango', cat: 'drinks', name: 'Смузи манго', price: 250, img: 'smoothie-mango',
        desc: '400 мл.' },
      { id: 'smoothie-strawberry', cat: 'drinks', name: 'Смузи клубника-банан', price: 250, img: 'smoothie-strawberry',
        desc: '400 мл.' },
      { id: 'milkshake', cat: 'drinks', name: 'Молочный коктейль', price: 250, img: 'milkshake',
        desc: '400 мл. Доп. украшение — +100 ₽.',
        options: [
          group('flavor', 'Вкус', [
            ['plombir', 'Пломбир', 0, true],
            ['strawberry', 'Клубника', 0],
            ['chocolate', 'Шоколад', 0]
          ]),
          group('topping', 'Украшение', [
            ['none', 'Без украшения', 0, true],
            ['decor', 'Украсить', 100]
          ])
        ] },
      { id: 'tea-pot', cat: 'drinks', name: 'Чай в чайнике', price: 200, img: 'tea-pot',
        desc: '600 мл — 200 ₽ · 900 мл — 300 ₽. Сорта: Sigurd, Горные травы, Чабрец, Ассам, Марокканская мята, Лесные ягоды, Таёжный сбор, Дахун пао.',
        options: [
          sizeGroup('600 мл', '900 мл', 100),
          group('sort', 'Сорт', [
            ['assam', 'Ассам', 0, true],
            ['sigurd', 'Sigurd', 0],
            ['mountain', 'Горные травы', 0],
            ['thyme', 'Чабрец', 0],
            ['mint', 'Марокканская мята', 0],
            ['berries', 'Лесные ягоды', 0],
            ['taiga', 'Таёжный сбор', 0],
            ['dahong', 'Дахун пао', 0]
          ])
        ] },

      /* ---- Bubble tea ---- */
      { id: 'bubble-taro', cat: 'bubble', name: 'Таро', price: 270, img: 'bubble-taro',
        desc: 'Bubble tea на основе чая с молоком. 400 мл.' },
      { id: 'bubble-tiffany', cat: 'bubble', name: 'Тиффани', price: 270, img: 'bubble-tiffany',
        desc: 'Bubble tea на основе молока. 400 мл.' },
      { id: 'bubble-pink', cat: 'bubble', name: 'Розовое печенье', price: 270, img: 'bubble-pink',
        desc: 'Bubble tea на основе молока. 400 мл.' },
      { id: 'bubble-coffee', cat: 'bubble', name: 'Кофейный', price: 350, img: 'bubble-coffee',
        desc: 'Bubble tea на основе кофе. 400 мл.' },
      { id: 'bubble-bounty', cat: 'bubble', name: 'Баунти', price: 350, img: 'bubble-bounty',
        desc: 'Bubble tea на основе кофе. 400 мл.' },

      /* ---- Десерты ---- */
      { id: 'cheesecake', cat: 'desserts', name: 'Чизкейк в ассортименте', price: 150, img: 'cheesecake-assorti',
        desc: 'В ассортименте — 1 на выбор. Вес 100 г.' },
      { id: 'berliner', cat: 'desserts', name: 'Берлингер', price: 60, img: 'berliner',
        desc: 'В ассортименте — на выбор: шоколадный с орехами, ванильный с ягодной глазурью или с вишнёвой начинкой. Вес 36 г.' },
      { id: 'donut', cat: 'desserts', name: 'Донат в ассортименте', price: 120, img: 'donat-assorti',
        desc: 'В ассортименте — на выбор. Вес 70 г.' },
      { id: 'cookie', cat: 'desserts', name: 'Кукис шоколадный', price: 100, img: 'cookie',
        desc: 'Шоколадное печенье с кусочками шоколада. Вес 70 г.' },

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
        desc: 'Вес 395 г.' }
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
