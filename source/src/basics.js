// everyday foods without a barcode, typical values per 100 g (raw unless said otherwise; USDA / standard Russian tables, rounded)
// [name, words to find it by (Slovak / English), kcal, protein, fat, carbs]
const B = [
  // фрукты
  ['Яблоко', 'jablko apple', 52, 0.3, 0.2, 14], ['Груша', 'hruska pear', 57, 0.4, 0.1, 15], ['Банан', 'banan banana', 89, 1.1, 0.3, 23],
  ['Апельсин', 'pomaranc orange', 47, 0.9, 0.1, 12], ['Мандарин', 'mandarinka', 53, 0.8, 0.3, 13], ['Грейпфрут', 'grapefruit', 42, 0.8, 0.1, 11],
  ['Лимон', 'citron lemon', 29, 1.1, 0.3, 9], ['Лайм', 'limetka lime', 30, 0.7, 0.2, 11], ['Хурма', 'kaki persimmon', 70, 0.6, 0.2, 19],
  ['Киви', 'kiwi', 61, 1.1, 0.5, 15], ['Персик', 'broskyna peach', 39, 0.9, 0.3, 10], ['Нектарин', 'nektarinka', 44, 1.1, 0.3, 11],
  ['Абрикос', 'marhula apricot', 48, 1.4, 0.4, 11], ['Слива', 'slivka plum', 46, 0.7, 0.3, 11], ['Вишня', 'visne cherry', 50, 1, 0.3, 12],
  ['Черешня', 'ceresne cherries', 63, 1.1, 0.2, 16], ['Виноград', 'hrozno grape', 69, 0.7, 0.2, 18], ['Ананас', 'ananas pineapple', 50, 0.5, 0.1, 13],
  ['Манго', 'mango', 60, 0.8, 0.4, 15], ['Гранат', 'granatove jablko pomegranate', 83, 1.7, 1.2, 19], ['Арбуз', 'melon vodovy watermelon', 30, 0.6, 0.2, 8],
  ['Дыня', 'cukrovy melon', 34, 0.8, 0.2, 8], ['Авокадо', 'avokado', 160, 2, 15, 9], ['Инжир свежий', 'figa fig', 74, 0.8, 0.3, 19],
  ['Клубника', 'jahody strawberry', 32, 0.7, 0.3, 7.7], ['Малина', 'maliny raspberry', 52, 1.2, 0.7, 12], ['Черника', 'cucoriedky blueberry', 57, 0.7, 0.3, 14],
  ['Смородина', 'ribezle currant', 56, 1.4, 0.4, 14], ['Крыжовник', 'egres gooseberry', 44, 0.9, 0.6, 10], ['Клюква', 'brusnice cranberry', 46, 0.5, 0.1, 12],
  // сухофрукты и орехи
  ['Финики', 'datle dates', 282, 2.5, 0.4, 75], ['Изюм', 'hrozienka raisins', 299, 3.1, 0.5, 79], ['Курага', 'susene marhule', 241, 3.4, 0.5, 63],
  ['Чернослив', 'susene slivky prunes', 240, 2.2, 0.4, 64], ['Миндаль', 'mandle almond', 579, 21, 50, 22], ['Грецкий орех', 'vlasske orechy walnut', 654, 15, 65, 14],
  ['Фундук', 'liskove orechy hazelnut', 628, 15, 61, 17], ['Кешью', 'kesu cashew', 553, 18, 44, 30], ['Арахис', 'arasidy peanut', 567, 26, 49, 16],
  ['Фисташки', 'pistacie pistachio', 560, 20, 45, 28], ['Семечки подсолнуха', 'slnecnicove seminka', 584, 21, 51, 20], ['Тыквенные семечки', 'tekvicove seminka', 559, 30, 49, 11],
  ['Арахисовая паста', 'arasidove maslo peanut butter', 588, 25, 50, 20], ['Кокосовая стружка', 'kokos struhany', 660, 7, 65, 24],
  // овощи
  ['Огурец', 'uhorka cucumber', 15, 0.7, 0.1, 3.6], ['Помидор', 'paradajka tomato', 18, 0.9, 0.2, 3.9], ['Помидоры черри', 'cherry paradajky', 18, 0.9, 0.2, 3.9],
  ['Капуста белокочанная', 'kapusta cabbage', 25, 1.3, 0.1, 6], ['Капуста квашеная', 'kysla kapusta', 19, 0.9, 0.1, 4.3], ['Капуста цветная', 'karfiol cauliflower', 25, 1.9, 0.3, 5],
  ['Брокколи', 'brokolica', 34, 2.8, 0.4, 7], ['Капуста пекинская', 'cinska kapusta', 16, 1.2, 0.2, 3.2], ['Брюссельская капуста', 'ruzicky kel', 43, 3.4, 0.3, 9],
  ['Морковь', 'mrkva carrot', 41, 0.9, 0.2, 10], ['Свёкла', 'cvikla beet', 43, 1.6, 0.2, 10], ['Картофель', 'zemiaky potato', 77, 2, 0.1, 17],
  ['Картофель варёный', 'zemiaky varene', 86, 1.9, 0.1, 20], ['Картофель жареный', 'zemiaky opekane', 192, 2.8, 9.5, 24], ['Картофельное пюре', 'zemiakova kasa', 106, 2, 4.2, 15],
  ['Батат', 'batat sweet potato', 86, 1.6, 0.1, 20], ['Лук репчатый', 'cibula onion', 40, 1.1, 0.1, 9], ['Лук зелёный', 'jarna cibulka', 32, 1.8, 0.2, 7],
  ['Чеснок', 'cesnak garlic', 149, 6.4, 0.5, 33], ['Перец сладкий', 'paprika pepper', 31, 1, 0.3, 6], ['Кабачок', 'cuketa zucchini', 17, 1.2, 0.3, 3.1],
  ['Баклажан', 'baklazan eggplant', 25, 1, 0.2, 6], ['Тыква', 'tekvica pumpkin', 26, 1, 0.1, 6.5], ['Редис', 'redkovka radish', 16, 0.7, 0.1, 3.4],
  ['Сельдерей', 'zeler celery', 16, 0.7, 0.2, 3], ['Шпинат', 'spenat spinach', 23, 2.9, 0.4, 3.6], ['Салат листовой', 'salat lettuce', 15, 1.4, 0.2, 2.9],
  ['Руккола', 'rukola rocket', 25, 2.6, 0.7, 3.7], ['Укроп', 'kopor dill', 43, 3.5, 1.1, 7], ['Петрушка', 'petrzlen parsley', 36, 3, 0.8, 6],
  ['Кукуруза', 'kukurica corn', 86, 3.3, 1.4, 19], ['Горошек зелёный', 'hrasok peas', 81, 5.4, 0.4, 14], ['Фасоль стручковая', 'zelene fazulky', 31, 1.8, 0.2, 7],
  ['Грибы шампиньоны', 'sampiony huby mushroom', 22, 3.1, 0.3, 3.3], ['Оливки', 'olivy olives', 115, 0.8, 11, 6], ['Огурцы солёные', 'kysle uhorky', 11, 0.5, 0.2, 2.3],
  // крупы, хлеб, бобовые
  ['Рис сухой', 'ryza rice', 350, 7, 0.6, 78], ['Рис варёный', 'ryza varena', 130, 2.7, 0.3, 28], ['Гречка сухая', 'pohanka', 343, 13, 3.4, 68],
  ['Гречка варёная', 'pohanka varena', 92, 3.4, 0.6, 20], ['Овсяные хлопья', 'ovsene vlocky oat', 370, 13, 7, 60], ['Овсянка на воде', 'ovsena kasa', 71, 2.5, 1.5, 12],
  ['Овсянка на молоке', 'ovsena kasa mlieko', 102, 3.2, 4.1, 14], ['Пшено сухое', 'proso', 378, 11, 4.2, 73], ['Перловка варёная', 'krupy jacmen', 123, 2.3, 0.4, 28],
  ['Булгур варёный', 'bulgur', 83, 3.1, 0.2, 19], ['Кускус варёный', 'kuskus', 112, 3.8, 0.2, 23], ['Киноа варёная', 'quinoa', 120, 4.4, 1.9, 21],
  ['Макароны сухие', 'cestoviny pasta', 355, 12, 1.5, 72], ['Макароны варёные', 'cestoviny varene', 158, 5.8, 0.9, 31], ['Хлеб пшеничный', 'chlieb bread', 265, 9, 3.2, 49],
  ['Хлеб ржаной', 'razny chlieb', 259, 8.5, 3.3, 48], ['Хлеб цельнозерновой', 'celozrnny chlieb', 247, 13, 3.4, 41], ['Батон', 'bageta', 262, 7.5, 2.9, 51], ['Багет французский', 'bageta francuzska baguette', 270, 9, 1.5, 55],
  ['Рожок', 'rozok', 280, 9, 3, 55], ['Лаваш', 'tortilla', 277, 9, 3, 56], ['Хлебцы', 'chrumkavy chlieb', 360, 11, 3, 72],
  ['Чечевица сухая', 'sosovica lentil', 350, 24, 1.5, 60], ['Нут сухой', 'cicer chickpea', 364, 19, 6, 61], ['Фасоль варёная', 'fazula varena beans', 127, 8.7, 0.5, 23],
  // мясо, птица, рыба
  ['Куриная грудка', 'kuracie prsia chicken', 110, 23, 1.5, 0], ['Куриная грудка варёная', 'kuracie prsia varene', 150, 30, 3, 0],
  ['Куриная грудка жареная', 'kuracie prsia pecene', 165, 31, 3.6, 0], ['Куриное бедро без кожи', 'kuracie stehno', 120, 19, 4.5, 0],
  ['Куриные крылья', 'kuracie kridla', 203, 18, 14, 0], ['Индейка, грудка', 'morcacie prsia turkey', 110, 23, 1.5, 0],
  ['Говядина постная', 'hovadzie beef', 150, 21, 7, 0], ['Говяжий фарш', 'mlete hovadzie', 254, 17, 20, 0], ['Свинина, вырезка', 'bravcova panenka pork', 143, 21, 6, 0],
  ['Свинина жирная', 'bravcove maso', 260, 16, 21, 0], ['Фарш свино-говяжий', 'mlete maso', 263, 17, 22, 0], ['Бекон', 'slanina bacon', 541, 37, 42, 1.4],
  ['Ветчина', 'sunka ham', 145, 21, 6, 1.5], ['Колбаса варёная', 'salama', 257, 13, 22, 1.5], ['Сосиски', 'parky', 266, 11, 24, 1.6],
  ['Печень куриная', 'kuracia pecen', 119, 17, 4.8, 0.7], ['Лосось', 'losos salmon', 208, 20, 13, 0], ['Тунец в собственном соку', 'tuniak tuna', 116, 26, 1, 0],
  ['Треска', 'treska cod', 82, 18, 0.7, 0], ['Скумбрия', 'makrela mackerel', 205, 19, 14, 0], ['Сельдь солёная', 'sled herring', 217, 20, 15, 0],
  ['Креветки', 'krevety shrimp', 85, 20, 0.5, 0], ['Крабовые палочки', 'krabie tycinky surimi', 95, 7, 1, 15],
  // яйца и молочное
  ['Яйцо куриное', 'vajce egg', 143, 12.6, 9.5, 0.7], ['Яйцо варёное', 'varene vajce', 155, 13, 11, 1.1], ['Яичница', 'vajicka smazene', 196, 14, 15, 0.8],
  ['Омлет', 'omeleta', 154, 11, 12, 1], ['Яичный белок', 'bielok', 52, 10.9, 0.2, 0.7], ['Молоко 1,5%', 'mlieko milk', 47, 3.4, 1.5, 4.8],
  ['Молоко 3,5%', 'plnotucne mlieko', 64, 3.3, 3.5, 4.7], ['Кефир 2,5%', 'kefir', 53, 2.9, 2.5, 4], ['Йогурт натуральный', 'biely jogurt', 61, 3.5, 3.3, 4.7],
  ['Греческий йогурт 0–2%', 'grecky jogurt greek', 60, 10, 0.5, 4], ['Скир', 'skyr', 63, 11, 0.2, 4], ['Творог нежирный', 'tvaroh nizkotucny', 68, 12, 0.5, 4],
  ['Творог 5%', 'tvaroh polotucny', 121, 17, 5, 3], ['Творог 9%', 'tvaroh tucny', 159, 16, 9, 2], ['Сметана 15%', 'kysla smotana', 162, 2.6, 15, 3.6],
  ['Сливки 10%', 'smotana do kavy', 118, 3, 10, 4], ['Сыр эдам 30%', 'eidam syr cheese', 260, 27, 16, 0], ['Сыр гауда', 'gouda', 356, 25, 27, 2.2],
  ['Моцарелла', 'mozzarella', 250, 18, 19, 2], ['Брынза', 'bryndza feta', 260, 17, 20, 0.4], ['Плавленый сыр', 'taveny syr', 300, 13, 26, 2],
  ['Сливочное масло', 'maslo butter', 717, 0.9, 81, 0.1], ['Сывороточный протеин', 'whey protein', 390, 78, 6, 7],
  // масла, соусы, сладкое
  ['Оливковое масло', 'olivovy olej oil', 884, 0, 100, 0], ['Подсолнечное масло', 'slnecnicovy olej', 884, 0, 100, 0], ['Майонез', 'majoneza', 680, 1, 75, 1],
  ['Кетчуп', 'kecup ketchup', 112, 1.7, 0.1, 26], ['Горчица', 'horcica mustard', 66, 4, 4, 5], ['Соевый соус', 'sojova omacka', 53, 8, 0.6, 5],
  ['Мёд', 'med honey', 304, 0.3, 0, 82], ['Сахар', 'cukor sugar', 400, 0, 0, 100], ['Варенье', 'dzem jam', 250, 0.4, 0.1, 62],
  ['Тёмный шоколад 70%', 'horka cokolada', 600, 8, 43, 46], ['Молочный шоколад', 'mliecna cokolada', 535, 7.7, 30, 59], ['Печенье', 'susienky cookies', 450, 6, 18, 68],
  ['Мороженое пломбир', 'zmrzlina ice cream', 230, 3.5, 15, 21], ['Зефир', 'penova cukrovinka', 320, 0.8, 0.1, 79], ['Халва', 'chalva', 516, 12, 30, 54],
  ['Чипсы', 'cipsy lupienky chips', 536, 7, 35, 53], ['Попкорн', 'pukance popcorn', 387, 13, 4.5, 78], ['Круассан', 'croissant', 406, 8, 21, 46],
  // блюда
  ['Борщ', 'borsc', 49, 1.1, 2.2, 6.7], ['Суп куриный', 'kuracia polievka', 36, 2.9, 1.3, 3.4], ['Пельмени варёные', 'pelmene', 248, 11, 12, 25],
  ['Вареники с картошкой', 'pirohy', 150, 4, 3, 26], ['Плов с курицей', 'plov', 160, 8, 6, 19], ['Гуляш', 'gulas', 140, 12, 8, 5],
  ['Котлета куриная', 'kuracie fasirky', 190, 17, 11, 6], ['Котлета мясная', 'fasirka', 250, 15, 18, 8], ['Шаурма', 'kebab', 220, 12, 11, 18],
  ['Пицца', 'pizza', 266, 11, 10, 33], ['Бургер', 'burger hamburger', 254, 13, 12, 25], ['Картошка фри', 'hranolky fries', 312, 3.4, 15, 41],
  ['Блины', 'palacinky pancakes', 227, 6, 9, 30], ['Сырники', 'tvarohove placky', 220, 15, 9, 20], ['Салат овощной с маслом', 'zeleninovy salat', 70, 1.2, 5, 5],
  ['Оливье', 'zemiakovy salat', 198, 5, 16, 8], ['Цезарь с курицей', 'caesar salat', 180, 10, 13, 6], ['Шарлотка', 'jablkovy kolac', 210, 5, 5, 37],
  // напитки
  ['Сок апельсиновый', 'pomarancovy dzus', 45, 0.7, 0.2, 10], ['Сок яблочный', 'jablkovy dzus', 46, 0.1, 0.1, 11], ['Кола', 'cola', 42, 0, 0, 10.6],
  ['Пиво', 'pivo beer', 43, 0.5, 0, 3.6], ['Вино сухое', 'vino wine', 83, 0.1, 0, 2.6], ['Кофе с молоком', 'kava s mliekom', 38, 2, 1.8, 3.3],
  ['Капучино', 'cappuccino', 40, 2, 2, 3.5], ['Латте', 'latte', 50, 2.8, 2.5, 4.2], ['Чай с сахаром', 'caj s cukrom', 27, 0, 0, 7],
]
import AURUM from './food_base.json' with { type: 'json' }
import { sn } from './aurum.js'

// code = the name, so a food keeps its identity if the list is reordered later
const MINE = B.map(([name, alt, kcal, p, f, c]) => ({ code: 'base:' + name, name, alt, kcal, p, f, c, sugar: null, fiber: null, salt: null, src: 'base' }))

// the base from Aurum Food first (2314 foods, dishes, restaurant menus, SK products, with typical portions; ids are stable — append only),
// then the foods above that it does not have
const fromAurum = x => ({ code: x.code || 'aurum:' + x.id, name: x.name, brand: x.brand && x.brand !== 'USDA' ? x.brand : null, kcal: x.kcal, p: x.p, f: x.f, c: x.c,
  serving_g: x.portion || null, pname: x.pname || null, sugar: null, fiber: null, salt: null, src: 'base', ...(x.code ? { barcode: x.code } : {}) })
const have = new Set(AURUM.map(x => sn(x.name)))
export const BASICS = [...AURUM.map(fromAurum), ...MINE.filter(x => !have.has(sn(x.name)))]
export const byBarcode = code => BASICS.find(x => x.barcode && (x.barcode === code || x.barcode === '0' + code || '0' + x.barcode === code))
