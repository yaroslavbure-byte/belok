import assert from 'node:assert'
import * as L from './src/logic.js'

const p = L.DEFAULT_PROFILE
assert.strictEqual(L.bmr(p), 10 * 87 + 6.25 * 189 - 105 + 5)
assert.strictEqual(L.bikeKcal({ minutes: 60, main: 'mid' }, 87), 700)
assert.strictEqual(L.bikeKcal({ minutes: 60, main: 'mid', sometimes: ['light', 'hard'] }, 87), 688)
assert.strictEqual(L.bikeKcal({ minutes: 60, main: 'vlight', speed: 30 }, 87), 385)
assert.strictEqual(L.setKcal(10, 87, 87, true), 6)
assert.strictEqual(L.verdict(101), 'Худеешь')
assert.strictEqual(L.daysToGoal(p, 770), 40)

// one hour of medium cardio: 180 load -> fitness 180/42 ≈ 4.3, well under level 2 (25)
const ride = { type: 'bike', date: '2026-12-05', minutes: 60, main: 'mid' }
let f = L.form([ride], 'bike', 87, '2026-12-05')
assert.ok(Math.abs(f.ctl - 180 / 42) < 1e-9 && f.lvl === 1 && f.progress < 0.2, JSON.stringify(f))
assert.strictEqual(f.todayLoad, 180)
// fitness decays on rest days
assert.ok(L.form([ride], 'bike', 87, '2026-12-12').ctl < f.ctl)
// month boundary iteration
assert.ok(L.form([{ ...ride, date: '2026-11-30' }], 'bike', 87, '2026-12-02').ctl > 0)
// 4 rides a week for 12 weeks reaches level 3+
const many = []
for (let d = new Date('2026-09-01T12:00:00'); d < new Date('2026-11-24T12:00:00'); d.setDate(d.getDate() + 1))
  if (d.getDay() % 2) many.push({ ...ride, date: L.todayKey(d) })
f = L.form(many, 'bike', 87, '2026-11-23')
assert.ok(f.lvl >= 3, JSON.stringify(f))
// strength: 10x40kg compound set
assert.ok(Math.abs(L.setLoad({ reps: 10, lifted: 40 }, 87) - 9.195) < 0.01)
assert.deepStrictEqual(L.level(100, L.LEVELS.set), { lvl: 4, progress: 1 })

const day = [{ type: 'kcal', value: 1500, date: '2026-12-05' }, { type: 'protein', value: 160, date: '2026-12-05' }]
const m = g => L.muscleToday(L.dayTotals([{ type: 'kcal', value: 1500 }, { type: 'protein', value: g }], p), p).text
assert.strictEqual(m(160), 'Норма — мышцы не теряешь')
assert.strictEqual(m(153), 'Почти норма — не потеряешь')      // 1.76 g/kg
assert.strictEqual(m(120), 'Почти норма — слегка потеряешь')  // 1.38 g/kg, in deficit
assert.strictEqual(m(90), 'Мало белка — потеряешь немного мышц')
assert.strictEqual(m(40), 'Очень мало — теряешь мышцы')
assert.strictEqual(m(270), 'Перебор — лишний белок мышцам уже не нужен')
const b = L.bodyStatus(day, p, '2026-12-05')
assert.strictEqual(b.fat, 'Уходит'); assert.strictEqual(b.muscle, 'Держатся')
console.log('ok')
