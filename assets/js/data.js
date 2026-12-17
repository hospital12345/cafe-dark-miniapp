/* Меню кофейни «Кофе и десерты» — только реальные позиции.
   Базовые фото — в assets/img/ (820×820). */
window.CAFE_DATA = (function () {
  return {
    categories: [
      { id: 'desserts', title: 'Десерты' },
      { id: 'burgers',  title: 'Бургеры' },
      { id: 'food',     title: 'Еда' },
      { id: 'pizza',    title: 'Пицца' }
    ],
    items: [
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
