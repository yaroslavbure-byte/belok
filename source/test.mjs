import assert from 'node:assert'
import * as L from './src/logic.js'
const bread = { kcal: 250, p: 8, f: 2, c: 48, sugar: 3, fiber: null, salt: 1.2 }
const v = L.portion(bread, 50); assert.strictEqual(v.kcal, 125); assert.strictEqual(v.p, 4); assert.strictEqual(v.fiber, null)
const t = L.totals([{ prod: bread, grams: 100 }, { prod: bread, grams: 50 }]); assert.strictEqual(t.kcal, 375); assert.strictEqual(t.fiber, 0)
const g = L.goals(L.DEFAULT_PROFILE); assert.strictEqual(g.kcal, 2050); assert.strictEqual(g.p, 170)   // (850+1125-125+5)*1.375-500
assert.strictEqual(L.goals({ ...L.DEFAULT_PROFILE, kcal: 1800 }).kcal, 1800)
assert.deepStrictEqual(L.tokens('Ryža Basmati 1kg'), ['ryza', 'basmati', '1kg'])
const q = L.queryGroups('рис басмати'); assert.ok(q[0].includes('ryza')); assert.ok(q[1].includes('basmat'))
assert.ok(L.matches('Ryža jazmínová', L.queryGroups('рис'))); assert.ok(!L.matches('Chlieb', L.queryGroups('рис')))
const off = L.fromOff('123', { product_name: 'Rožok', nutriments: { 'energy-kj_100g': 1046, proteins_100g: 9, fat_100g: 3 }, quantity: '40 g', image_front_small_url: 'http://x/y.jpg' })
assert.strictEqual(off.kcal, 250); assert.strictEqual(off.pack_g, 40); assert.strictEqual(off.c, null); assert.strictEqual(off.img, 'http://x/y.jpg')
assert.strictEqual(L.fromOff('1', { product_name: 'x', nutriments: {} }), null)
assert.strictEqual(L.imgUrl('000/1/front_sk.3'), 'https://images.openfoodfacts.org/images/products/000/1/front_sk.3.200.jpg')
assert.strictEqual(L.shiftDay('2026-12-01', -1), '2026-11-30')
console.log('ok')
// flexible search
assert.strictEqual(L.translit('мандарин'), 'mandarin'); assert.strictEqual(L.swapLayout('vfylfhbys'), 'мандарины')
for (const q of ['мандарины', 'Мандари', 'mandariny', 'vfylfhbys']) assert.ok(L.matches('Mandarinky', L.queryGroups(q)), q)
const vocab = ['mandarinky', 'mandarine', 'mango', 'maslo', 'chlieb']
assert.ok(L.fuzzy('мнадарины', vocab).includes('mandarinky'))
assert.ok(L.fuzzy('mandrainky', vocab).includes('mandarinky'))
assert.deepStrictEqual(L.fuzzy('xyzzyq', vocab), [])
assert.ok(L.matches('Ryža', L.queryGroups('рис')))
console.log('search ok')
assert.strictEqual(L.guessMeal(new Date(2026, 0, 1, 8)), 'breakfast'); assert.strictEqual(L.guessMeal(new Date(2026, 0, 1, 13)), 'lunch')
assert.strictEqual(L.guessMeal(new Date(2026, 0, 1, 23)), 'snack')
const at19 = new Date(2026, 0, 1, 19).getTime()
assert.strictEqual(L.mealOf({ id: at19.toString(36) + 'ab12' }), 'dinner'); assert.strictEqual(L.mealOf({ id: 'x', meal: 'lunch' }), 'lunch')
assert.strictEqual(L.MEALS.reduce((s, m) => s + m[3], 0), 1)
console.log('meals ok')

// everyday Russian words find the basic foods, no junk
{
  const { BASICS } = await import('./src/basics.js')
  const { searchLocal } = await import('./src/aurum.js')
  const find = q => searchLocal(q, BASICS).map(p => p.name)
  assert.ok(find('хурма').includes('Хурма')); assert.ok(find('огурцы').includes('Огурец')); assert.ok(find('апельсин').some(n => /Апельсин/.test(n)))
  assert.ok(find('капуста').length >= 3); assert.ok(find('яблоки').includes('Яблоко')); assert.ok(find('помидоры').includes('Помидор'))
  assert.ok(!find('хурма').some(n => /чипс|мороже/i.test(n)))
  assert.deepStrictEqual(L.fuzzy('хурма', ['churros', 'kaki']), [])
  assert.strictEqual(L.onlineQuery('хурма'), 'kaki'); assert.strictEqual(L.onlineQuery('блаблабла'), null); assert.strictEqual(L.onlineQuery('skyr'), 'skyr')
  assert.strictEqual(new Set(BASICS.map(b => b.code)).size, BASICS.length)
  assert.ok(find('багет').length >= 3); assert.ok(find('tvaroh').length > 0); assert.ok(find('биг мак').some(n => /Биг Мак/.test(n)))
  console.log('basics ok', BASICS.length)
}
