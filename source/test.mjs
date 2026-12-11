import assert from 'node:assert'
import * as L from './src/logic.js'

const p = L.DEFAULT_PROFILE
assert.strictEqual(L.bmr(p), 10 * 87 + 6.25 * 189 - 105 + 5)
// pace = Keytel at zone HR: 21 y → max HR 193.3; mid 75% → 145 bpm
const near = (a, b, d = 3) => assert.ok(Math.abs(a - b) <= d, `${a} vs ${b}`)
near(L.bikeKcal({ minutes: 60, main: 'mid' }, p), L.hrKcal(60, 0.75 * 193.3, p))
near(L.bikeKcal({ minutes: 60, main: 'mid' }, p), 666)  // ×0.9 caution on gross
near(L.bikeKcal({ minutes: 60, main: 'vlight' }, p), 351)
const vm = L.bikeKcal({ minutes: 60, main: 'vlight', sometimes: ['mid'], share: 0.25 }, p)
near(vm, 0.75 * 351 + 0.25 * 666)
assert.ok(L.bikeKcal({ minutes: 60, main: 'mid' }, { ...p, weight: 60 }) < 666)
assert.strictEqual(Math.round(L.bmr({ ...p, fat: 20 })), Math.round(370 + 21.6 * 87 * 0.8))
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
const fx = L.focus([{ type: 'bike', date: '2026-12-01' }, { type: 'set', date: '2026-12-01' }, { type: 'bike', date: '2026-11-01' }, { type: 'kcal', date: '2026-12-02' }], '2026-12-05')
assert.deepStrictEqual(fx, { days: 0, lvl: 1, progress: 0 })  // 11-01, 12-01 trained, misses in between
const run = n => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(2026, 10, 1 + i)); return { type: 'bike', date: d.toISOString().slice(0, 10) } })
assert.deepStrictEqual(L.focus(run(7), '2026-11-07'), { days: 7, lvl: 2, progress: 0 })   // one week = one lap → level 2
assert.deepStrictEqual(L.focus(run(28), '2026-11-28'), { days: 28, lvl: 4, progress: 1 })
assert.deepStrictEqual(L.focus(run(8), '2026-11-10'), { days: 7, lvl: 2, progress: 0 })   // 11-09 missed −1, today not counted
// a new trainee riding every other day is not 'overloaded' in the first weeks
const fresh = []
for (let i = 0; i < 20; i += 2) { const d = new Date('2026-12-05T12:00:00'); d.setDate(d.getDate() - i); fresh.push({ ...ride, date: L.todayKey(d) }) }
assert.strictEqual(L.form(fresh, 'bike', 87, '2026-12-05').over, false)
assert.strictEqual(L.form(many, 'bike', 87, '2026-11-23').over, false)
// sudden spike after a steady base is flagged
const spike = [...many]; for (let i = 17; i <= 23; i++) spike.push({ ...ride, minutes: 180, date: `2026-11-${i}` })
assert.strictEqual(L.form(spike, 'bike', 87, '2026-11-23').over, true)
console.log('focus ok')
const cb = L.contributions([ride, { ...ride, date: '2026-12-01' }], 'bike', 87, '2026-12-08')
assert.strictEqual(cb.sessions.length, 2); assert.strictEqual(cb.rest, 3); assert.ok(cb.lost > 0 && cb.sessions[0].effect > cb.sessions[1].effect)
// user's real ride: 1 h, HR 139, 87 kg -> watch said 754 gross; net of resting should be close to the 700 table
const hk = L.bikeKcal({ minutes: 60, main: 'mid', hr: 139 }, p)
assert.ok(hk > 590 && hk < 640, String(hk))  // Polar 754 gross ×0.9 − 81 rest ≈ 598
assert.strictEqual(L.stepKcal(3000, p), 0)
assert.strictEqual(L.stepKcal(10000, p), Math.round(7000 * 0.0005 * 87))
const dt = L.dayTotals([{ type: 'steps', value: 10000 }], p); assert.strictEqual(dt.walk, 305); assert.ok(dt.burned > L.baseDay(p))
const ach = L.dayAchievements([{ type: 'set' }, { type: 'protein', value: 160 }, { type: 'kcal', value: 1500 }, { type: 'steps', value: 9000 }], p, [], '2026-12-05')
assert.strictEqual(ach.good.length, 4, JSON.stringify(ach)); assert.ok(ach.title.includes('удар'))
assert.ok(L.dayAchievements([], p).title.includes('без'))
console.log('contrib ok')

// strap: 850 gross in 60 min → minus resting 81 → 769 for the day; the table learns from it
assert.strictEqual(L.bikeKcal({ minutes: 60, main: 'vlight', device: 850 }, p), 769)  // 850 from the watch − 81 resting
const strap = [{ type: 'bike', minutes: 60, main: 'mid', device: 850 }]
const fac = L.bikeFactor(strap, p)
assert.ok(Math.abs(fac - 769 / 666) < 0.01, String(fac))
assert.ok(Math.abs(L.bikeKcal({ minutes: 60, main: "mid" }, p, fac) - 769) <= 2)
assert.strictEqual(L.bikeFactor([], p), 1)
console.log('strap ok')
// boost: up → peak at 45 min → fade after 3 h → off at 5 h
const t0 = Date.parse("2026-12-06T10:00:00Z"), mm = n => t0 + n * 60000
assert.strictEqual(L.boostPhase(t0, mm(10)).phase, 'up')
assert.strictEqual(L.boostPhase(t0, mm(60)).phase, 'peak')
assert.strictEqual(L.boostPhase(t0, mm(200)).phase, 'fade')
assert.strictEqual(L.boostPhase(t0, mm(301)).phase, 'off')
const cr = Array.from({ length: 12 }, (_, i) => ({ type: 'supp', kind: 'creatine', date: `2026-12-${String(6 - (i % 6)).padStart(2, '0')}` }))
assert.strictEqual(L.creatineSat(cr, '2026-12-06'), Math.round(6 / 24 * 100))
assert.strictEqual(L.creatineSat([{ type: 'supp', kind: 'creatine', date: '2026-10-01' }], '2026-12-06'), 0)
console.log('boost ok')
// check-in streak
const mk = (t, d) => ({ type: t, date: d })
assert.deepStrictEqual(L.holdStreak([mk('mark', '2026-12-04'), mk('mark', '2026-12-05')], '2026-12-06'), { streak: 2, best: 2, done: false })
assert.deepStrictEqual(L.holdStreak([mk('mark', '2026-12-05'), mk('mark', '2026-12-06')], '2026-12-06'), { streak: 2, best: 2, done: true })
assert.strictEqual(L.holdStreak([mk('mark', '2026-12-03'), mk('mark', '2026-12-05')], '2026-12-06').streak, 1)
assert.strictEqual(L.holdStreak([mk('mark', '2026-12-01'), mk('mark', '2026-12-02'), mk('mark', '2026-12-03'), mk('reset', '2026-12-04')], '2026-12-06').streak, 0)
assert.strictEqual(L.holdStreak([mk('mark', '2026-12-01'), mk('mark', '2026-12-02'), mk('mark', '2026-12-03'), mk('reset', '2026-12-04')], '2026-12-06').best, 3)
console.log('hold ok')
const rep = L.reportText([{ type: 'kcal', value: 2000, date: '2026-12-06' }, { type: 'bike', minutes: 60, kcal: 600, date: '2026-12-06' }, { type: 'kcal', value: 1, date: '2026-10-01' }], p, '2026-12-06')
assert.ok(rep.includes('2026-12-06 | 2000 |') && !rep.includes('2026-10-01'), rep)
console.log('report ok')
// balance: 2775 eaten vs ~3487 burned → 713 deficit, room 213; eating 600 more needs 387 burned
const bday = [{ type: "kcal", value: 2775 }, { type: 'bike', minutes: 120, kcal: 938 }, { type: 'steps', value: 7328 }, { type: 'set', kcal: 20 }]
const bl = L.balance(bday, p)
assert.ok(Math.abs(bl.deficit - 713) <= 2 && bl.need === 0 && Math.abs(bl.room - 213) <= 2, JSON.stringify(bl))
const b2 = L.balance(bday, p, 1, 600)
assert.ok(b2.need === 600 && b2.ways.length === 4 && b2.ways[0].amount > 0, JSON.stringify(b2))  // burn exactly what you plan to eat
console.log('balance ok')
const wb = L.weekBalance([{ type: 'kcal', value: 2000, date: '2026-12-06' }, { type: 'kcal', value: 4000, date: '2026-12-05' }, { type: 'steps', value: 9000, date: '2026-12-04' }], p, '2026-12-06')
assert.ok(wb.days === 2 && Math.abs(wb.deficit - (2 * 2342 - 6000)) <= 2, JSON.stringify(wb))
console.log('week ok')
const wp = L.weekPlans(3000, p)
assert.strictEqual(wp[1].week, 17500); assert.ok(Math.abs(wp[1].kgWeek - 0.5) < 0.05)
assert.ok(L.weekPlans(2100, p)[3].floor)  // 2100−1000 < BMR → clamped
assert.deepStrictEqual(L.weekUsed([{ type: 'kcal', value: 2000, date: '2026-12-07' }, { type: 'kcal', value: 900, date: '2026-12-06' }], '2026-12-08'), { eaten: 2000, daysLeft: 6 })
console.log('weekplan ok')
const wt = L.weightTrend([{ type: 'weight', value: 87, date: '2026-12-01' }, { type: 'weight', value: 88, date: '2026-12-02' }, { type: 'weight', value: 86, date: '2026-12-04' }])
assert.deepStrictEqual(wt.map(x => x.trend), [87, 87.2, 86.8])
assert.strictEqual(L.weightCheck([{ type: 'weight', value: 87, date: '2026-12-01' }], p), null)
console.log('weight ok')

// ride split on the timeline: sum of parts
{
  const parts = [{ min: 60, pace: 'light' }, { min: 30, pace: 'vlight' }, { min: 30, pace: 'mid' }]
  const sum = L.bikeKcal({ minutes: 60, main: 'light' }, p) + L.bikeKcal({ minutes: 30, main: 'vlight' }, p) + L.bikeKcal({ minutes: 30, main: 'mid' }, p)
  near(L.bikeKcal({ minutes: 120, main: 'light', parts }, p), sum, 3)
  assert.strictEqual(L.rideLoad({ minutes: 120, main: 'light', parts }), 60 * 2 + 30 * 1 + 30 * 3)
  assert.strictEqual(L.mainPace(parts), 'light')
  assert.strictEqual(L.rideLoad({ minutes: 60, main: 'mid', parts: [{ min: 60, pace: 'mid' }] }), 180)  // one part = old way
  console.log('parts ok')
}
{
  const ps = [{ min: 60, pace: 'light' }, { min: 30, pace: 'vlight' }, { min: 30, pace: 'mid' }]
  assert.deepStrictEqual(L.fitParts(ps, 130).map(x => x.min), [60, 30, 40])
  assert.deepStrictEqual(L.fitParts(ps, 85).map(x => x.min), [60, 25])
  assert.deepStrictEqual(L.fitParts(ps, 40).map(x => x.min), [40])
  assert.deepStrictEqual(L.fitParts([], 40), [])
  console.log('fit ok')
}

{
  const sets = (d, n) => Array.from({ length: n }, () => ({ type: 'set', date: d, reps: 10, lifted: 20, compound: true }))
  const f8 = L.form(sets('2026-12-07', 8), 'set', 87, '2026-12-07')
  assert.strictEqual(f8.target, 14); assert.strictEqual(f8.done, false)           // 2 exercises × 4 sets is not enough
  assert.strictEqual(L.form(sets('2026-12-07', 14), 'set', 87, '2026-12-07').done, true)
  const easy = L.form([...sets('2026-12-06', 20), ...sets('2026-12-07', 12)], 'set', 87, '2026-12-07')
  assert.ok(easy.easy && easy.target === 12 && easy.done)                      // after a big day 12 sets (3 exercises) are enough
  console.log('window ok')
}

{
  const real = L.todayKey()
  L.setBackDay('2026-01-05'); assert.strictEqual(L.todayKey(), '2026-01-05'); assert.strictEqual(L.todayKey(new Date(2026, 1, 3)), '2026-02-03')
  L.setBackDay('2999-01-01'); assert.strictEqual(L.todayKey(), real)  // the future is not allowed
  L.setBackDay(null); assert.strictEqual(L.todayKey(), real)
  console.log('back day ok')
}
{
  const pp = { ...L.DEFAULT_PROFILE, age: 21 }  // max HR 208 − 0.7·21 ≈ 193
  const r = L.ridePartsFromHr([125, 126, 0, 127, 145, 146], pp)
  assert.deepStrictEqual(r.parts, [{ min: 4, pace: 'light' }, { min: 2, pace: 'mid' }])
  assert.strictEqual(r.minutes, 6); assert.strictEqual(r.hr, 134)
  assert.deepStrictEqual(L.ridePartsFromHr([0, 0], pp), { parts: [], hr: 0, minutes: 0 })
  console.log('hr parts ok')
}

{
  const pp = { ...L.DEFAULT_PROFILE }
  assert.strictEqual(L.restSoFar(pp, new Date(2026, 0, 1, 0, 0)), 0)
  assert.strictEqual(L.restSoFar(pp, new Date(2026, 0, 1, 12, 0)), Math.round(L.bmr(pp) / 2))
  console.log('rest so far ok')
}
{
  const E = [{ type: 'set', exId: 'curl', date: '2026-12-05', lifted: 25, reps: 10 }, { type: 'set', exId: 'curl', date: '2026-12-05', lifted: 25, reps: 9 },
    { type: 'set', exId: 'curl', date: '2026-12-03', lifted: 30, reps: 12 }, { type: 'set', exId: 'curl', date: '2026-12-08', lifted: 25, reps: 11 }]
  const last = L.lastBest(E, 'curl', '2026-12-08')
  assert.deepStrictEqual(last, { date: '2026-12-05', lifted: 25, reps: 10, sets: 2, secs: false })   // the latest earlier day, not the heaviest ever
  assert.deepStrictEqual(L.nextTarget(last, 5), { lifted: 25, reps: 11 })
  assert.deepStrictEqual(L.nextTarget({ ...last, reps: 15 }, 5), { lifted: 30, reps: 8 })
  assert.deepStrictEqual(L.nextTarget({ ...last, reps: 15 }, 0), { lifted: 25, reps: 16 })        // bodyweight: just more reps
  assert.ok(L.beats({ lifted: 25, reps: 11 }, last) && !L.beats({ lifted: 25, reps: 10 }, last) && L.beats({ lifted: 30, reps: 6 }, last))
  assert.strictEqual(L.lastBest(E, 'other', '2026-12-08'), null)
  console.log('progress ok')
}
{ // weekEaten: Mon start and Sat start windows
  const es = [{ type: 'kcal', date: '2026-12-07', value: 2000 }, { type: 'kcal', date: '2026-12-11', value: 1500 }, { type: 'kcal', date: '2026-12-05', value: 900 }]
  const m = L.weekEaten(es, '2026-12-11', 0); assert.strictEqual(m.days[0].date, '2026-12-07'); assert.strictEqual(m.kcal, 3500)
  const s = L.weekEaten(es, '2026-12-11', 5); assert.strictEqual(s.days[0].date, '2026-12-05'); assert.strictEqual(s.kcal, 4400)
  assert.strictEqual(L.weekEaten(es, '2026-12-11', 0, 1).days[0].date, '2026-11-30')
}
