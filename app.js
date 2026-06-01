// app.js
const readline = require('readline');
const fs = require('fs');
const path = require('path');

// Каталог товаров (как минимум 5 категорий, >10 товаров)
const catalog = [
  { name: 'Утеплитель Роквул Скандик 50 мм', category: 'Утеплитель', prices: { spb: 1075, msk: 1100, krd: 950 } },
  { name: 'Утеплитель Кнауф ТеплоКНАУФ 50 мм', category: 'Утеплитель', prices: { spb: 860, msk: 900, krd: 1300 } },
  { name: 'Утеплитель Технониколь Роклайт 50 мм', category: 'Утеплитель', prices: { spb: 800, msk: 850, krd: 780 } },
  { name: 'Газобетон СК D400 100х250х625 мм', category: 'Газобетон', prices: { spb: 450, msk: 430, krd: 420 } },
  { name: 'Газобетон ЛСР D400 100х250х625 мм', category: 'Газобетон', prices: { spb: 580, msk: 550, krd: 580 } },
  { name: 'Кирпич полнотелый М150', category: 'Кирпич', prices: { spb: 25, msk: 27, krd: 24 } },
  { name: 'Кирпич пустотелый М125', category: 'Кирпич', prices: { spb: 20, msk: 22, krd: 19 } },
  { name: 'Цемент М400 50 кг', category: 'Цемент', prices: { spb: 350, msk: 370, krd: 360 } },
  { name: 'Цемент М500 50 кг', category: 'Цемент', prices: { spb: 420, msk: 440, krd: 430 } },
  { name: 'Профнастил С8 0.5 мм', category: 'Кровля', prices: { spb: 450, msk: 470, krd: 460 } },
  { name: 'Металлочерепица Монтеррей 0.5 мм', category: 'Кровля', prices: { spb: 550, msk: 570, krd: 560 } },
  { name: 'Грунтовка глубокого проникновения 10 л', category: 'Лакокрасочные', prices: { spb: 700, msk: 720, krd: 690 } }
];

// Регионы и ключи цен
const regions = {
  '1': { name: 'СПБ', key: 'spb' },
  '2': { name: 'МСК', key: 'msk' },
  '3': { name: 'КРД', key: 'krd' }
};

// CLI интерфейс
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise(resolve => rl.question(prompt, resolve));
}

async function main() {
  console.log('=== Система формирования заявок на строительные материалы ===\n');

  // Выбор региона
  console.log('Доступные регионы:');
  for (const [key, region] of Object.entries(regions)) {
    console.log(`${key}. ${region.name}`);
  }
  const regionChoice = await question('Выберите регион (1-3): ');
  const region = regions[regionChoice];
  if (!region) {
    console.log('Некорректный выбор региона. Выход.');
    rl.close();
    return;
  }
  const regionName = region.name;
  const priceKey = region.key;

  console.log(`\nВыбран регион: ${regionName}\n`);

  // Отображение товаров с ценами для выбранного региона
  console.log('Список доступных товаров:');
  catalog.forEach((item, index) => {
    console.log(`${index + 1}. ${item.name} | ${item.category} | Цена: ${item.prices[priceKey]} руб.`);
  });

  // Выбор товара
  const productChoice = await question('\nВведите номер товара: ');
  const productIndex = parseInt(productChoice, 10) - 1;
  if (isNaN(productIndex) || productIndex < 0 || productIndex >= catalog.length) {
    console.log('Некорректный выбор товара. Выход.');
    rl.close();
    return;
  }

  let selectedProduct = { ...catalog[productIndex] }; // копия, чтобы не изменять оригинал
  let currentPrice = selectedProduct.prices[priceKey];
  let discountApplied = false;
  let isAlternative = false;

  // Показываем заказ
  function showOrder() {
    console.log('\n--- Детали заказа ---');
    console.log(`Товар: ${selectedProduct.name}`);
    console.log(`Категория: ${selectedProduct.category}`);
    console.log(`Регион: ${regionName}`);
    console.log(`Цена: ${currentPrice} руб.`);
    if (discountApplied) console.log('(Применена скидка 5%)');
    if (isAlternative) console.log('(Предложен более дешёвый аналог)');
    console.log('----------------------');
  }

  showOrder();

  // Первый вопрос о подтверждении
  let confirm = await question('\nОформляем заявку? (y/n): ');
  if (confirm.toLowerCase() === 'y') {
    createOrder(selectedProduct, currentPrice, regionName, discountApplied, isAlternative);
    rl.close();
    return;
  }

  // Логика удержания при отказе
  console.log('\nПоиск лучшего предложения для вас...');

  const category = selectedProduct.category;
  // Найти все товары той же категории для выбранного региона
  const categoryItems = catalog.filter(item => item.category === category);

  // Найти самый дешёвый товар в категории
  let cheapestItem = categoryItems.reduce((min, item) =>
    item.prices[priceKey] < min.prices[priceKey] ? item : min
  );

  const cheapestPrice = cheapestItem.prices[priceKey];

  if (selectedProduct.name === cheapestItem.name && currentPrice === cheapestPrice) {
    // Текущий товар — самый дешёвый → скидка 5%
    currentPrice = Math.round(currentPrice * 0.95);
    discountApplied = true;
    isAlternative = false;
  } else {
    // Предложить самый дешёвый аналог
    selectedProduct = { ...cheapestItem };
    currentPrice = cheapestPrice;
    discountApplied = false;
    isAlternative = true;
  }

  showOrder();

  // Повторный запрос
  confirm = await question('\nОформляем заявку с этим предложением? (y/n): ');
  if (confirm.toLowerCase() === 'y') {
    createOrder(selectedProduct, currentPrice, regionName, discountApplied, isAlternative);
  } else {
    console.log('Заявка не оформлена. До свидания.');
  }

  rl.close();
}

function createOrder(product, price, region, discount, alternative) {
  const order = {
    date: new Date().toISOString(),
    region: region,
    product: product.name,
    category: product.category,
    price: price,
    discountApplied: discount,
    isAlternative: alternative
  };

  const filename = `order_${Date.now()}.json`;
  fs.writeFileSync(path.join(__dirname, filename), JSON.stringify(order, null, 2), 'utf8');
  console.log(`\nЗаявка сохранена в файл ${filename}`);
}

main().catch(console.error);