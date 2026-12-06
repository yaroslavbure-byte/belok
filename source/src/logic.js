// pure helpers for «Еда» (tested in test.mjs)
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const shiftDay = (key, n) => { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return todayKey(d) }

export const NUTRS = [['p', 'Белки'], ['f', 'Жиры'], ['c', 'Углеводы']]
export const EXTRA = [['sugar', 'сахар'], ['fiber', 'клетчатка'], ['salt', 'соль']]

// product values are per 100 g; an entry stores grams + a copy of the product, so later DB updates don't rewrite history
export function portion(prod, grams) {
  const k = grams / 100, out = { kcal: (prod.kcal || 0) * k }
  for (const [n] of [...NUTRS, ...EXTRA]) out[n] = prod[n] == null ? null : prod[n] * k
  return out
}

export function totals(entries) {
  const t = { kcal: 0, p: 0, f: 0, c: 0, sugar: 0, fiber: 0, salt: 0 }
  for (const e of entries) { const v = portion(e.prod, e.grams); for (const k in t) t[k] += v[k] || 0 }
  return t
}

export const DEFAULT_PROFILE = { sex: 'm', weight: 85, height: 180, age: 25, activity: 1.375, kcal: null }
export const ACTIVITY = [[1.2, 'Сидячий'], [1.375, 'Немного движения'], [1.55, 'Тренировки 3–5 раз'], [1.725, 'Каждый день']]

// Mifflin–St Jeor × activity − 500 kcal: steady weight loss (~0.5 kg/week), never maintenance
export function goals(p) {
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'f' ? -161 : 5)
  const kcal = p.kcal || Math.max(p.sex === 'f' ? 1200 : 1500, Math.round((bmr * p.activity - 500) / 10) * 10)
  const pr = Math.round(p.weight * (p.sex === 'f' ? 1.6 : 2)), f = Math.round(p.weight * 0.8)
  return { kcal, p: pr, f, c: Math.max(50, Math.round((kcal - pr * 4 - f * 9) / 4)), sugar: 50, fiber: 30, salt: 5 }
}

/* ---------- search: Russian words → Slovak/Czech/German/English ---------- */
const DIA = { á: 'a', ä: 'a', à: 'a', â: 'a', ą: 'a', č: 'c', ć: 'c', ç: 'c', ď: 'd', é: 'e', ě: 'e', è: 'e', ê: 'e', ë: 'e', ę: 'e', í: 'i', î: 'i', ï: 'i', ĺ: 'l', ľ: 'l', ł: 'l',
  ň: 'n', ń: 'n', ó: 'o', ô: 'o', ö: 'o', ő: 'o', ò: 'o', ŕ: 'r', ř: 'r', š: 's', ś: 's', ť: 't', ú: 'u', ů: 'u', ü: 'u', ű: 'u', ù: 'u', ý: 'y', ž: 'z', ź: 'z', ż: 'z', ß: 'ss', ё: 'е' }
export const tokens = s => String(s).toLowerCase().replace(/./g, ch => DIA[ch] ?? ch).split(/[^a-z0-9а-я]+/).filter(Boolean)

const RU = {
  'яйц': ['vajcia', 'vajce', 'vejce', 'eier', 'jajka', 'egg'], 'яиц': ['vajcia', 'vajce', 'vejce', 'eier', 'jajka', 'egg'],
  'твор': ['tvaroh', 'twarog', 'quark', 'topfen'], 'кур': ['kuracie', 'kureci', 'hahnchen', 'huhn', 'kurczak', 'chicken'],
  'грудк': ['prsia', 'prsn', 'prsa', 'brust', 'piers', 'breast'], 'молок': ['mlieko', 'mleko', 'milch', 'milk'], 'молоч': ['mliecn', 'mlecn', 'milch'],
  'протеин': ['protein'], 'сывороточ': ['whey', 'srvatk', 'syrovatk'], 'греческ': ['grecky', 'grecki', 'recky', 'griech', 'greek'],
  'гречк': ['pohanka', 'buchweizen', 'gryka'], 'йогурт': ['jogurt', 'joghurt', 'yogurt'], 'скир': ['skyr'],
  'сыр': ['syr', 'kase', 'ser', 'cheese', 'eidam', 'gouda'], 'тун': ['tuniak', 'tunak', 'thunfisch', 'tunczyk', 'tuna'],
  'говя': ['hovadzie', 'hovezi', 'rind', 'wolow', 'beef'], 'индей': ['morcacie', 'kruti', 'pute', 'indyk', 'turkey'], 'индюш': ['morcacie', 'kruti', 'pute', 'indyk', 'turkey'],
  'тофу': ['tofu'], 'чечев': ['sosovica', 'cocka', 'linsen', 'soczewic', 'lentil'], 'рис': ['ryza', 'ryze', 'reis', 'ryz', 'rice'],
  'овся': ['ovsene', 'ovesne', 'hafer', 'owsian', 'oat'], 'хлеб': ['chlieb', 'chleb', 'brot', 'bread'], 'ветчин': ['sunka', 'schinken', 'szynka', 'ham'],
  'лосос': ['losos', 'lachs', 'salmon'], 'кефир': ['kefir'], 'фасол': ['fazula', 'fazole', 'bohnen', 'fasol', 'beans'],
  'нут': ['cicer', 'cizrna', 'kichererbs', 'ciecierz', 'chickpea'], 'арахис': ['arasid', 'erdnuss', 'arachid', 'peanut'], 'орех': ['orech', 'nuss', 'orzech', 'nut'],
  'кревет': ['krevety', 'garnat', 'garnel', 'krewetk', 'shrimp'], 'свин': ['bravcov', 'veprov', 'schwein', 'wieprz', 'pork'],
  'колбас': ['salama', 'klobas', 'wurst', 'kielbas'], 'батонч': ['tycink', 'riegel', 'baton', 'bar'], 'моцарел': ['mozzarell'],
  'сметан': ['smotan', 'smetan', 'sahne', 'smietan'], 'каш': ['kasa', 'brei', 'kasza', 'porridge'], 'макарон': ['cestovin', 'testovin', 'nudel', 'makaron', 'pasta'],
  'масл': ['maslo', 'butter', 'olej', 'oil'], 'банан': ['banan', 'banane', 'banana'], 'яблок': ['jablk', 'jablk', 'apfel', 'apple'],
  'шоколад': ['cokolad', 'schokolad', 'czekolad', 'chocolate'], 'печень': ['susienk', 'susenk', 'keks', 'biscuit', 'cookie'],
  'сок': ['dzus', 'dzus', 'saft', 'sok', 'juice'], 'кофе': ['kava', 'kaffee', 'kawa', 'coffee'], 'вод': ['voda', 'wasser', 'woda', 'water'],
  'картоф': ['zemiak', 'brambor', 'kartoffel', 'ziemniak', 'potato'], 'чипс': ['chips', 'cipsy', 'lupienky'], 'пиц': ['pizza'],
  'мороженое': ['zmrzlin', 'eis', 'lody', 'ice'], 'сосис': ['parky', 'parek', 'wurstchen', 'parowk'], 'мюсли': ['musli', 'muesli'],
  'хлопь': ['lupienky', 'vlocky', 'flakes', 'platki'], 'сахар': ['cukor', 'cukr', 'zucker', 'sugar'], 'рыб': ['ryba', 'ryby', 'fisch', 'fish'],
}

// each user word → list of alternatives (word itself + translations); all must match, any alternative of a word is enough
export function queryGroups(q) {
  return tokens(q).map(t => {
    const out = new Set([t])
    for (const [k, v] of Object.entries(RU)) if (t.length >= 2 && (t.startsWith(k) || (k.startsWith(t) && t.length >= 3))) v.forEach(x => out.add(x))
    return [...out]
  })
}

export const matches = (text, groups) => { const w = tokens(text); return groups.every(g => g.some(a => w.some(x => x.startsWith(a)))) }

/* ---------- Open Food Facts → product ---------- */
export function fromOff(code, p) {
  if (!p) return null
  const n = p.nutriments || {}, v = k => { const x = parseFloat(n[k + '_100g']); return Number.isFinite(x) && x >= 0 && x <= 100 ? Math.round(x * 10) / 10 : null }
  let kcal = parseFloat(n['energy-kcal_100g'])
  if (!Number.isFinite(kcal)) { const kj = parseFloat(n['energy-kj_100g'] ?? n.energy_100g); kcal = Number.isFinite(kj) ? kj / 4.184 : NaN }
  const name = p.product_name_sk || p.product_name_cs || p.product_name || p.product_name_en || p.product_name_de || p.generic_name
  if (!name || !Number.isFinite(kcal)) return null
  const q = String(p.quantity || '').toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/)
  const pack = parseFloat(p.product_quantity) || (q ? parseFloat(q[1].replace(',', '.')) * (q[2] === 'kg' || q[2] === 'l' ? 1000 : 1) : null)
  return { code, name: name.trim(), brand: String(p.brands || '').split(',')[0].trim() || null, kcal: Math.round(kcal), p: v('proteins'), f: v('fat'), c: v('carbohydrates'),
    sugar: v('sugars'), fiber: v('fiber'), salt: v('salt'), pack_g: pack || null, serving_g: parseFloat(p.serving_quantity) || null,
    img: p.image_front_small_url || null, src: 'off' }
}

export const IMG_BASE = 'https://images.openfoodfacts.org/images/products/'
export const imgUrl = img => !img ? null : /^(https?|data|file):/.test(img) ? img : `${IMG_BASE}${img}.200.jpg`
