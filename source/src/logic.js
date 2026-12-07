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

export const DEFAULT_PROFILE = { sex: 'm', weight: 85, height: 180, age: 25, activity: 1.375, kcal: null, theme: 'dark', meals: false }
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
  'хурм': ['kaki', 'persimmon'], 'огур': ['uhork', 'okurk', 'gurke', 'cucumber'], 'помидор': ['paradajk', 'rajc', 'tomat'], 'томат': ['paradajk', 'tomat'],
  'капуст': ['kapust', 'kohl', 'cabbage'], 'морков': ['mrkv', 'karotte', 'carrot'], 'апельсин': ['pomaranc', 'orange'], 'лимон': ['citron', 'zitrone', 'lemon'],
  'груш': ['hrusk', 'birne', 'pear'], 'слив': ['slivk', 'pflaume', 'plum'], 'виноград': ['hrozn', 'trauben', 'grape'], 'клубник': ['jahod', 'erdbeer', 'strawberr'],
  'малин': ['malin', 'himbeer', 'raspberr'], 'черник': ['cucoried', 'boruvk', 'heidelbeer', 'blueberr'], 'свекл': ['cvikl', 'repa', 'rote bete'],
  'тыкв': ['tekvic', 'kurbis', 'pumpkin'], 'кабач': ['cuket', 'zucchin'], 'перец': ['paprik', 'pepper'], 'лук': ['cibul', 'zwiebel', 'onion'],
  'чеснок': ['cesnak', 'knoblauch', 'garlic'], 'гриб': ['huby', 'sampion', 'pilz', 'mushroom'], 'кукуруз': ['kukuric', 'mais', 'corn'],
  'горош': ['hrasok', 'erbsen', 'peas'], 'горох': ['hrach', 'erbsen'], 'ананас': ['ananas'], 'киви': ['kiwi'], 'персик': ['broskyn', 'pfirsich', 'peach'],
  'абрикос': ['marhul', 'aprikose'], 'вишн': ['visn', 'kirsch', 'cherry'], 'черешн': ['ceresn', 'kirsch'], 'арбуз': ['melon'], 'дын': ['melon'],
  'гранат': ['granat', 'pomegranate'], 'финик': ['datl', 'dattel'], 'изюм': ['hrozienk', 'rosinen', 'raisin'], 'миндал': ['mandl', 'almond'],
  'шпинат': ['spenat', 'spinat'], 'брокколи': ['brokolic', 'brokkoli'], 'авокадо': ['avokad', 'avocado'], 'манго': ['mango'],
}

const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'z', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'ch', ц: 'c', ч: 'c', ш: 's', щ: 's', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'ju', я: 'ja' }
export const translit = t => t.replace(/[а-я]/g, ch => TR[ch] ?? ch)
// forgot to switch the keyboard: "vfylfhbys" ↔ "мандарины"
const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.", RUK = 'йцукенгшщзхъфывапролджэячсмитьбю'
export const swapLayout = t => [...t].map(ch => EN.includes(ch) ? RUK[EN.indexOf(ch)] : RUK.includes(ch) ? EN[RUK.indexOf(ch)] : ch).join('')
// plural / case endings off: "мандарины", "mandariny" → "мандарин", "mandarin" (prefix search does the rest)
export const stem = t => { if (t.length < 5) return t; const s = t.replace(/[аяыиоеуюйьaeiouy]{1,2}$/, ''); return s.length >= 4 ? s : t.slice(0, 4) }

function variants(raw) {
  const t = tokens(raw).join(''), out = new Set()
  if (/^[а-я]{5,}$/.test(t)) out.add(t.slice(0, Math.max(4, t.length - 2)))  // огурцы → огур (finds «Огурец»), яблоки → ябло
  for (const w of [t, ...(raw.length >= 3 && /^[a-z;'\[\],.]+$|^[а-яё]+$/.test(raw) ? [tokens(swapLayout(raw)).join('')] : [])]) {
    const s = stem(w)
    out.add(w); out.add(s); out.add(translit(s))
    for (const [k, v] of Object.entries(RU)) if (w.length >= 2 && (w.startsWith(k) || (k.startsWith(w) && w.length >= 3))) v.forEach(x => out.add(x))
  }
  return [...out].map(x => x.replace(/[^a-z0-9а-я]/g, '')).filter(x => x.length >= 2 || /^\d/.test(x))
}

// each user word → list of alternatives (word, stem, transliteration, other layout, translations); all words must match, any alternative is enough
// text to send to Open Food Facts: Russian words only through their translation; an unknown Russian word → no online search (it would match junk)
export function onlineQuery(q) {
  const out = []
  for (const raw of String(q).toLowerCase().split(/\s+/).filter(w => tokens(w).length)) {
    const w = tokens(raw).join('')
    if (!/[а-я]/.test(w)) { out.push(w); continue }
    const hit = Object.entries(RU).find(([k]) => w.startsWith(k))
    if (!hit) return null
    out.push(hit[1][0])
  }
  return out.join(' ') || null
}
export const queryGroups = q => String(q).toLowerCase().split(/\s+/).filter(w => tokens(w).length).map(variants)

// typo tolerance: words from the base whose beginning is within 1–2 edits of what was typed
export function fuzzy(word, vocab, max = 6) {
  const w = translit(stem(word)), L = w.length
  // a short Russian word spelled in Latin letters is too vague: «хурма» → churm → churros
  if (L < 4 || (/[а-я]/.test(word) && L < 7)) return []
  const lim = L <= 5 ? 1 : 2, out = []
  const prev = new Array(L + 1), cur = new Array(L + 1)
  for (const term of vocab) {
    if (term.length < L - lim) continue
    // edit distance of w against every prefix of term; best prefix of length L±lim
    for (let i = 0; i <= L; i++) prev[i] = i
    let best = 99
    for (let j = 1; j <= Math.min(term.length, L + lim); j++) {
      cur[0] = j
      let rowMin = cur[0]
      for (let i = 1; i <= L; i++) {
        cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + (w[i - 1] === term[j - 1] ? 0 : 1))
        if (cur[i] < rowMin) rowMin = cur[i]
      }
      if (j >= L - lim && cur[L] < best) best = cur[L]
      for (let i = 0; i <= L; i++) prev[i] = cur[i]
      if (rowMin > lim) break
    }
    if (best <= lim) out.push([best, term])
  }
  return out.sort((a, b) => a[0] - b[0]).slice(0, max).map(x => x[1])
}

export const matchCount = (text, groups) => { const w = tokens(text); return groups.filter(g => g.some(a => w.some(x => x.startsWith(a)))).length }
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

/* ---------- meals (optional, switched on in settings) ---------- */
export const MEALS = [['breakfast', 'Завтрак', '☕', 0.3], ['lunch', 'Обед', '🍲', 0.4], ['dinner', 'Ужин', '🍝', 0.25], ['snack', 'Перекус', '🍎', 0.05]]
export const guessMeal = (d = new Date()) => { const h = d.getHours(); return h >= 4 && h < 11 ? 'breakfast' : h >= 11 && h < 16 ? 'lunch' : h >= 16 && h < 21 ? 'dinner' : 'snack' }
// old entries have no meal: the id starts with the time it was added (Date.now in base 36)
export const mealOf = e => e.meal || guessMeal(new Date(e.t || parseInt(String(e.id).slice(0, 8), 36) || 0))
