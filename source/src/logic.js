export const DEFAULT_PROFILE = typeof __HER__ !== 'undefined' && __HER__
  ? { sex: 'f', age: 21, weight: 58.5, height: 167, goal: 0, dumbbell: 3, bar: 20, proteinPerKg: 1.6 }
  : { sex: 'm', age: 21, weight: 87, height: 189, goal: 83, dumbbell: 10, bar: 40, proteinPerKg: 1.8 }

export const PACES = [
  // hr = middle of the Polar / Edwards heart-rate zone as share of max HR; trimp = Edwards zone weight 1..5
  { id: 'vlight', name: 'Очень лёгкий', hr: 0.55, trimp: 1 },
  { id: 'light', name: 'Лёгкий', hr: 0.65, trimp: 2 },
  { id: 'mid', name: 'Средний', hr: 0.75, trimp: 3 },
  { id: 'hard', name: 'Тяжёлый', hr: 0.85, trimp: 4 },
  { id: 'max', name: 'Максимальный', hr: 0.95, trimp: 5 },
]
const pace = id => PACES.find(p => p.id === id)

// Katch-McArdle when body fat % is known (uses lean mass), else Mifflin-St Jeor (weight, height, age, sex)
export const bmr = p => p.fat > 0
  ? 370 + 21.6 * p.weight * (1 - p.fat / 100)
  : 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'f' ? -161 : 5)
export const baseDay = p => bmr(p) * 1.2

// main pace for (1 - share) of the ride, "sometimes" paces split the rest evenly; old rides have no share → 30%
function mix(main, sometimes, key, share = 0.3) {
  const v = id => typeof key === 'function' ? key(id) : pace(id)[key]
  if (!sometimes.length) return v(main)
  const rest = sometimes.reduce((s, id) => s + v(id), 0) / sometimes.length
  return (1 - share) * v(main) + share * rest
}

// with average heart rate: Keytel et al. 2005 (HR, weight, age, sex), minus resting burn already in the day base
export function hrKcal(minutes, hr, p, round = true) {
  const h = Math.max(60, Math.min(200, hr))
  const perMin = p.sex === 'f'
    ? (-20.4022 + 0.4472 * h - 0.1263 * p.weight + 0.074 * p.age) / 4.184
    : (-55.0969 + 0.6309 * h + 0.1988 * p.weight + 0.2017 * p.age) / 4.184
  const k = Math.max(0, (perMin * CAUTION - bmr(p) / 1440) * minutes)
  return round ? Math.round(k) : k
}

// HR formulas and straps are ±10–20% for one person; user asked to sit near the low end, not at it
// his build: calibrated to his Garmin (2 h light ride ≈ 700 kcal active); hers and the tests keep 0.9
export const CAUTION = typeof __HER__ === 'undefined' || __HER__ ? 0.9 : 0.62

// resting burn for these minutes: a chest strap / watch counts it in, the day base already has it
export const restKcal = (p, minutes) => bmr(p) / 1440 * minutes

// max HR by age, Tanaka 2001
export const maxHr = p => 208 - 0.7 * p.age

// net kcal for the day. Priority: strap reading > your heart rate > pace.
// Pace = the heart rate of that zone (same zones as Polar) put through the same Keytel formula, so pace and pulse agree
// a ride can be split into parts on the timeline: [{ min, pace }], e.g. 60 light + 30 very light + 30 medium
const partsOr = (parts, f, g) => parts?.length > 1 ? parts.reduce((s, x) => s + f(x), 0) : g()
export function bikeKcal({ minutes, main, sometimes = [], share, speed, hr, device, parts }, p, factor = 1) {
  // the watch / strap measured it: trust its number as is, only the resting part is taken off (it is already in the day's norm)
  if (device > 0) return Math.max(0, Math.round(device - restKcal(p, minutes)))
  if (hr > 0) return hrKcal(minutes, hr, p)
  let kcal = partsOr(parts, x => hrKcal(x.min, pace(x.pace).hr * maxHr(p), p, false), () => mix(main, sometimes, id => hrKcal(minutes, pace(id).hr * maxHr(p), p, false), share))
  if (speed > 0) {  // shortcut: bike computers disagree on speed, so it only nudges ±10%
    const target = speed < 15 ? 0.6 : speed < 20 ? 0.7 : speed <= 25 ? 0.75 : 0.85
    const avgHr = partsOr(parts, x => pace(x.pace).hr * x.min / minutes, () => mix(main, sometimes, 'hr', share))
    kcal *= 1 + Math.max(-0.1, Math.min(0.1, (target / avgHr - 1) / 2))
  }
  return Math.max(0, Math.round(kcal * factor))
}

// how much harder your body works than the table says: median of strap net / table net over the last 5 strap rides
export function bikeFactor(entries, p) {
  const r = entries.filter(e => e.type === 'bike' && e.device > 0 && e.main).slice(-5)
    .map(e => bikeKcal(e, p) / Math.max(1, bikeKcal({ ...e, device: 0, hr: 0 }, p))).sort((a, b) => a - b)
  return r.length ? Math.min(4, Math.max(0.6, r[r.length >> 1])) : 1
}

export function liftedKg(mode, kg, bodyWeight) {
  if (mode === 'pair') return kg * 2
  if (mode === 'body') return bodyWeight
  return kg
}

export function setKcal(reps, lifted, bodyWeight, compound) {
  return Math.max(1, Math.round(reps * (lifted / bodyWeight) * (compound ? 0.55 : 0.28)))
}
export function verdict(deficit) {
  if (deficit > 100) return 'Худеешь'
  if (deficit >= -100) return 'Примерно ноль'
  return 'Не худеешь'
}

export function daysToGoal(p, deficit) {
  if (!p.goal || deficit <= 0 || p.weight <= p.goal) return null
  return Math.ceil(((p.weight - p.goal) * 7700) / deficit)
}

export const realToday = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
// writing into a past day from the calendar: the whole app then acts as if it is that day (new entries, totals, balance)
let backDay = null
export const setBackDay = k => { backDay = k && k < realToday() ? k : null }
export const todayKey = d => d ? realToday(d) : backDay || realToday()

/* ---------- Форма по нагрузке (модель Банистера: фитнес 42 дня, усталость 7 дней) ---------- */
export const rideLoad = r => partsOr(r.parts, x => pace(x.pace).trimp * x.min, () => mix(r.main, r.sometimes || [], 'trimp', r.share) * r.minutes)
// the pace you rode longest (labels, history)
export const mainPace = parts => [...parts].sort((a, b) => b.min - a.min)[0].pace
export const setLoad = (s, bodyWeight) => (s.unit === 'сек' ? s.reps / 3 : s.reps) * (s.lifted / bodyWeight) * (s.compound === false ? 1 : 2)

export const LEVELS = { set: [0, 20, 45, 75], bike: [0, 25, 55, 90] }
const MIN_TARGET = { set: 60, bike: 90 } // ≈8 базовых подходов / 30 мин среднего темпа

const dayOf = k => new Date(k + 'T12:00:00')

export function form(entries, type, bodyWeight, today = todayKey()) {
  const loads = {}
  for (const e of entries) if (e.type === type)
    loads[e.date] = (loads[e.date] || 0) + (type === 'bike' ? rideLoad(e) : setLoad(e, bodyWeight))
  const dates = Object.keys(loads).sort()
  let ctl = 0, atl = 0, n = 0
  if (dates.length) for (let d = dayOf(dates[0]); todayKey(d) <= today; d.setDate(d.getDate() + 1)) {
    const l = loads[todayKey(d)] || 0
    ctl += (l - ctl) / 42
    atl += (l - atl) / 7
    n++
  }
  const todayLoad = loads[today] || 0
  const lv = level(ctl, LEVELS[type])
  let target = Math.max(MIN_TARGET[type], ctl * 2), done = todayLoad, easy = false
  if (type === 'set') {
    // strength window in sets: 3–4 exercises × 4 sets, a bit more per level; after a big day a bit less (recovery)
    const sets = d => entries.filter(e => e.type === 'set' && e.date === d).length
    const y = dayOf(today); y.setDate(y.getDate() - 1)
    target = 12 + 2 * Math.max(1, lv.lvl)  // level 1 → 14 sets
    easy = sets(todayKey(y)) >= target
    if (easy) target = Math.max(12, Math.round(target * 0.85))  // never under 3 exercises × 4 sets
    done = sets(today)
  }
  return { ctl, atl, todayLoad, target, done: done >= target, fill: Math.min(1, done / target), easy, over: n >= 14 && ctl > 5 && (atl / (1 - (6 / 7) ** n)) / (ctl / (1 - (41 / 42) ** n)) > 1.5, // bias-corrected acute:chronic ratio
    ...lv }
}

export function level(v, steps) {
  const lvl = steps.filter(s => v >= s).length
  if (lvl >= 4) return { lvl: 4, progress: 1 }
  return { lvl, progress: (v - steps[lvl - 1]) / (steps[lvl] - steps[lvl - 1]) }
}

export const proteinGoal = p => Math.round(p.weight * p.proteinPerKg)

// the day base (BMR × 1.2) already covers ~3000 everyday steps; only steps above that add, ≈0.5 kcal per 1000 steps per kg
export const stepKcal = (steps, p) => Math.round(Math.max(0, steps - 3000) * 0.0005 * p.weight)

// resting burn so far today (like a watch: the blue part grows through the day)
export const restSoFar = (p, now = new Date()) => Math.round(bmr(p) * (now.getHours() * 60 + now.getMinutes()) / 1440)

export function dayTotals(list, p) {
  const sum = (t, k) => list.filter(e => e.type === t).reduce((s, e) => s + (e[k] || 0), 0)
  const eaten = sum('kcal', 'value'), protein = sum('protein', 'value')
  const bike = sum('bike', 'kcal'), strength = sum('set', 'kcal')
  const steps = sum('steps', 'value'), walk = stepKcal(steps, p)
  const burned = baseDay(p) + bike + strength + walk
  return { eaten, protein, bike, strength, steps, walk, burned, deficit: burned - eaten, trained: list.some(e => e.type === 'set') }
}

// what went well (and what was missing) on a day — for the morning recap and the 8:00 notification
export function dayAchievements(list, p, runs = [], date) {
  const t = dayTotals(list, p), goal = proteinGoal(p)
  const sets = list.filter(e => e.type === 'set').length
  const ride = list.filter(e => e.type === 'bike').reduce((a, e) => a + e.minutes, 0)
  const supps = list.filter(e => e.type === 'supp').map(e => e.kind)
  const ate = list.some(e => e.type === 'kcal')
  const good = [], miss = []
  if (sets) good.push(`💪 Силовая: ${sets} подх.`)
  if (ride) good.push(`🚴 Вело ${ride} мин`)
  for (const r of runs.filter(r => r.date === date)) good.push(`🏆 Комплекс выполнен · ≈${r.kcal} ккал`)
  if (t.protein >= goal) good.push(`🥩 Белок добран — ${Math.round(t.protein)} г`)
  else if (t.protein > 0) miss.push(`белка не хватило ${Math.round(goal - t.protein)} г`)
  if (ate && t.deficit > 100) good.push(`🔥 Дефицит ${Math.round(t.deficit)} ккал ≈ −${Math.round(t.deficit / 7.7)} г жира`)
  else if (ate && t.deficit < -100) miss.push(`профицит ${Math.round(-t.deficit)} ккал`)
  if (t.steps >= 8000) good.push(`👟 ${t.steps.toLocaleString('ru-RU')} шагов`)
  if (supps.includes('creatine')) good.push('💊 Креатин принят')
  if (!sets && !ride) miss.push('тренировки не было')
  const title = good.length ? (good.length >= 3 ? 'Вчера ты был в ударе! 🔥' : 'Вчера ты молодец!') : 'Вчера без достижений 😔'
  const text = good.length ? good.join(' · ') : 'Ничего не отмечено. Сегодня новый день — начни с малого: 10 минут на велике или белок к обеду.'
  return { good, miss, title, text }
}

// thresholds in g of protein per kg body weight: ~1.6 is where extra protein stops adding lean mass
// (Morton 2018 meta-analysis); in a deficit, lower intake means more muscle lost with the fat
export function muscleToday(t, p) {
  const gpk = t.protein / p.weight, cut = t.deficit > 100
  if (gpk >= 3) return { text: 'Перебор — лишний белок мышцам уже не нужен', tone: 'warn' }
  if (t.protein >= proteinGoal(p)) return { text: t.trained ? 'Норма — мышцы растут' : 'Норма — мышцы не теряешь', tone: 'ok' }
  if (gpk >= 1.6) return { text: 'Почти норма — не потеряешь', tone: 'ok' }
  if (gpk >= 1.3) return { text: cut ? 'Почти норма — слегка потеряешь' : 'Почти норма — без роста', tone: 'warn' }
  if (gpk >= 0.9) return { text: cut ? 'Мало белка — потеряешь немного мышц' : 'Мало белка — мышцы не растут', tone: 'bad' }
  return { text: cut ? 'Очень мало — теряешь мышцы' : 'Очень мало белка', tone: 'bad' }
}

// last 7 days that have food logged
export function bodyStatus(entries, p, today = todayKey()) {
  const days = []
  for (let i = 0, d = dayOf(today); i < 7; i++, d.setDate(d.getDate() - 1)) {
    const list = entries.filter(e => e.date === todayKey(d))
    if (list.some(e => e.type === 'kcal')) days.push(dayTotals(list, p))
  }
  if (!days.length) return null
  const avg = k => days.reduce((s, t) => s + t[k], 0) / days.length
  const def = avg('deficit'), proteinOk = avg('protein') >= proteinGoal(p) * 0.9
  const trained = entries.some(e => e.type === 'set' && dayOf(today) - dayOf(e.date) < 7 * 864e5)
  return {
    muscle: proteinOk ? (trained ? 'Держатся и крепнут' : 'Держатся') : def > 100 ? 'Под риском' : 'Без роста',
    fat: def > 100 ? 'Уходит' : def >= -100 ? 'Стоит' : 'Прибавляется',
    kgWeek: (def * 7) / 7700,
    days: days.length,
  }
}

// regularity: training days in the last 28 days (guidelines: ≥3 sessions a week)
// focus = 28 points: training day +1, missed day −1. Every 7 points is one full lap of the ring = one level (4 weeks → level 4 full)
export function focus(entries, today = todayKey()) {
  const active = new Set(entries.filter(e => e.type === 'bike' || e.type === 'set').map(e => e.date))
  const first = [...active].sort()[0]
  let pts = 0
  if (first) for (const d = dayOf(first); todayKey(d) <= today; d.setDate(d.getDate() + 1)) {
    const k = todayKey(d)
    if (active.has(k)) pts = Math.min(28, pts + 1)
    else if (k !== today) pts = Math.max(0, pts - 1)  // today is not over yet
  }
  return { days: pts, lvl: Math.min(4, Math.floor(pts / 7) + 1), progress: pts >= 28 ? 1 : (pts % 7) / 7 }
}

// what moved the level: each session's remaining share of today's fitness, and what rest days took away
export function contributions(entries, type, bodyWeight, today = todayKey()) {
  const byDay = {}
  for (const e of entries) if (e.type === type && e.date <= today) (byDay[e.date] ||= []).push(e)
  const t = dayOf(today)
  const sessions = Object.keys(byDay).sort().reverse().map(date => {
    const items = byDay[date]
    const load = items.reduce((s, e) => s + (type === 'bike' ? rideLoad(e) : setLoad(e, bodyWeight)), 0)
    const ago = Math.round((t - dayOf(date)) / 864e5)
    return { date, items, ago, effect: (load / 42) * (41 / 42) ** ago }
  }).filter(s => s.ago < 42)
  const last = sessions[0]
  const rest = last ? last.ago : 0
  const lost = last && rest > 0 ? form(entries, type, bodyWeight, last.date).ctl - form(entries, type, bodyWeight, today).ctl : 0
  return { sessions, rest, lost }
}

// caffeine (pre-workout) over time: in blood 15–45 min, peak ~1 h, 50–75% cleared in 3–6 h (ISSN 2010/2021)
export function boostPhase(start, now) {
  const t = (now - start) / 60000
  if (t < 0 || t >= 300) return { phase: 'off', level: 0, left: 0 }
  if (t < 45) return { phase: 'up', level: 0.35 + 0.65 * t / 45, left: 45 - t }
  if (t < 180) return { phase: 'peak', level: 1, left: 180 - t }
  return { phase: 'fade', level: 1 - 0.8 * (t - 180) / 120, left: 300 - t }
}

// creatine is not a quick boost: 3–5 g/day fills muscle stores over ~3–4 weeks, they drain over ~4–6 weeks off (ISSN 2007/2017)
// shortcut: share of the last 28 days with a dose, full at 24 — upgrade to a fill/decay model if users ask why it differs
export function creatineSat(entries, today) {
  const t = Date.parse(today)
  const days = new Set(entries.filter(e => e.type === 'supp' && e.kind === 'creatine')
    .map(e => e.date).filter(d => { const a = (t - Date.parse(d)) / 864e5; return a >= 0 && a < 28 }))
  return Math.min(100, Math.round(days.size / 24 * 100))
}

// daily check-in streak: marked days in a row ending today (or yesterday, if today is not marked yet); a reset starts over
export function holdStreak(entries, today) {
  const dayN = d => Math.round(Date.parse(d) / 864e5)
  const lastReset = Math.max(-Infinity, ...entries.filter(e => e.type === 'reset').map(e => dayN(e.date)))
  const marks = new Set(entries.filter(e => e.type === 'mark').map(e => dayN(e.date)))
  const t = dayN(today), done = marks.has(t) && t > lastReset
  let streak = 0
  for (let d = done ? t : t - 1; marks.has(d) && d > lastReset; d--) streak++
  let best = 0, run = 0
  const resets = new Set(entries.filter(e => e.type === 'reset').map(e => dayN(e.date)))
  for (const d of [...marks].sort((a, b) => a - b)) { run = marks.has(d - 1) && !resets.has(d) ? run + 1 : 1; best = Math.max(best, run) }
  return { streak, best: Math.max(best, streak), done }
}

// plain-text export of the last `days` days for pasting into a chat with Claude
export function reportText(entries, p, today, days = 28) {
  const t = Date.parse(today)
  const byDay = {}
  for (const e of entries) {
    const a = (t - Date.parse(e.date)) / 864e5
    if (a >= 0 && a < days) (byDay[e.date] ||= []).push(e)
  }
  const rows = Object.keys(byDay).sort().map(d => {
    const l = byDay[d], x = dayTotals(l, p)
    const bike = l.filter(e => e.type === 'bike').reduce((s, e) => s + e.minutes, 0)
    const sets = l.filter(e => e.type === 'set').length
    const supp = [...new Set(l.filter(e => e.type === 'supp').map(e => e.kind))].join('+') || '-'
    return [d, Math.round(x.eaten), Math.round(x.protein), Math.round(x.burned), Math.round(x.deficit), bike, sets, x.steps, supp].join(' | ')
  })
  return [
    'ФОРМА · отчёт',
    `Профиль: ${p.sex === 'f' ? 'ж' : 'м'}, ${p.age} лет, ${p.height} см, вес ${p.weight} кг, цель ${p.goal || '-'} кг, белок ${p.proteinPerKg} г/кг = ${proteinGoal(p)} г`,
    `Обмен в покое ${Math.round(bmr(p))} ккал, база дня (×1.2) ${Math.round(baseDay(p))} ккал`,
    `Дни за ${days} дн. (без записей — не показаны):`,
    'дата | съел ккал | белок г | сжёг всего ккал | дефицит | вело мин | подходов | шаги | добавки',
    ...rows,
  ].join('\n')
}

// "stay in a deficit" helper: target 500 kcal/day keeps you losing even if burn is overestimated by ~15%
export const SAFE_DEFICIT = 500
export function balance(list, p, factor = 1, eatMore = 0, burnMore = 0) {
  const t = dayTotals(list, p)
  const deficit = Math.round(t.deficit - eatMore)
  // planning to eat X → burn exactly X (keeps today's balance as it is); otherwise top up to the safe deficit
  const need = eatMore > 0 ? eatMore : burnMore > 0 ? burnMore : Math.max(0, SAFE_DEFICIT - deficit)
  const perMin = id => bikeKcal({ minutes: 60, main: id }, p, factor) / 60
  const ways = need ? [
    { what: 'Вело, лёгкий темп', kind: 'bike', main: 'light', amount: Math.ceil(need / perMin('light') / 5) * 5, unit: 'мин' },
    { what: 'Вело, средний темп', kind: 'bike', main: 'mid', amount: Math.ceil(need / perMin('mid') / 5) * 5, unit: 'мин' },
    { what: 'Быстрая ходьба', kind: 'steps', amount: Math.ceil(need / (0.0005 * p.weight) / 500) * 500, unit: 'шагов' },
    { what: 'Или просто не доесть', amount: need, unit: 'ккал' },
  ] : []
  return { eaten: t.eaten, burned: Math.round(t.burned), deficit, after: deficit + burnMore, need, room: Math.max(0, deficit - SAFE_DEFICIT), ways }
}

// last 7 days with food logged: one bad day inside a good week still nets a loss
export function weekBalance(entries, p, today) {
  const t = Date.parse(today), days = {}
  for (const e of entries) { const a = (t - Date.parse(e.date)) / 864e5; if (a >= 0 && a < 7) (days[e.date] ||= []).push(e) }
  const logged = Object.values(days).filter(l => l.some(e => e.type === 'kcal'))
  const sum = logged.reduce((s, l) => s + dayTotals(l, p).deficit, 0)
  return { days: logged.length, deficit: Math.round(sum), fatG: Math.round(sum / 7.7) }
}

// real daily burn from the last 14 logged days (training included); fallback = sedentary base × 1.3
export function maintenance(entries, p, today) {
  const t = Date.parse(today), days = {}
  for (const e of entries) { const a = (t - Date.parse(e.date)) / 864e5; if (a >= 1 && a <= 14) (days[e.date] ||= []).push(e) }
  const l = Object.values(days).filter(x => x.some(e => e.type === 'kcal'))
  return Math.round(l.length >= 3 ? l.reduce((s, x) => s + dayTotals(x, p).burned, 0) / l.length : baseDay(p) * 1.3)
}

// weekly calorie plans: ~7700 kcal ≈ 1 kg fat; never plan to eat below resting burn; bigger deficit → more protein (Helms 2014)
export function weekPlans(maint, p) {
  const floor = bmr(p)
  return [['soft', 'Мягко', 300, 1.6], ['std', 'Стандарт', 500, 1.8], ['cut', 'Сушка', 750, 2.0], ['hard', 'Жёстко', 1000, 2.2]].map(([id, name, def, prot]) => {
    const perDay = Math.max(floor, maint - def)
    return { id, name, perDay: Math.round(perDay), week: Math.round(perDay * 7 / 100) * 100, kgWeek: Math.round((maint - perDay) * 7 / 7700 * 10) / 10, prot, floor: perDay === floor }
  })
}

// calendar week (Mon–Sun) eaten so far against the weekly budget
export function weekUsed(entries, today) {
  const d = new Date(today + 'T12:00:00'), dow = (d.getDay() + 6) % 7
  const mon = new Date(d - dow * 864e5).toISOString().slice(0, 10)
  const eaten = entries.filter(e => e.type === 'kcal' && e.date >= mon && e.date <= today).reduce((s, e) => s + e.value, 0)
  return { eaten, daysLeft: 7 - dow }
}

// eaten in a 7-day window that starts on weekday `start` (0 = Mon … 6 = Sun); back = how many weeks ago
export function weekEaten(entries, today, start = 0, back = 0) {
  const [y, m, d] = today.split('-').map(Number), t = new Date(y, m - 1, d)
  const off = ((t.getDay() + 6) % 7 - start + 7) % 7 + 7 * back
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = realToday(new Date(y, m - 1, d - off + i))
    const sum = type => entries.filter(e => e.type === type && e.date === date).reduce((s, e) => s + e.value, 0)
    return { date, kcal: sum('kcal'), protein: sum('protein'), future: date > today }
  })
  const past = days.filter(x => !x.future)
  return { days, kcal: past.reduce((s, x) => s + x.kcal, 0), protein: past.reduce((s, x) => s + x.protein, 0), filled: past.filter(x => x.kcal > 0).length }
}

// "honest weight": scale readings jump ±1–2 kg with water/salt; a 20%-per-day moving average (~1 week of smoothing) shows the real trend
export function weightTrend(entries) {
  const byDay = {}
  for (const e of entries) if (e.type === 'weight' && e.value > 0) byDay[e.date] = e.value  // last reading of the day wins
  const days = Object.keys(byDay).sort()
  let trend = null, prev = null
  const points = days.map(d => {
    const w = byDay[d]
    if (trend == null) trend = w
    else { const gap = Math.max(1, Math.round((Date.parse(d) - Date.parse(prev)) / 864e5)); trend += (1 - 0.8 ** gap) * (w - trend) }
    prev = d
    return { date: d, w, trend: Math.round(trend * 10) / 10 }
  })
  return points
}

// what the calorie log predicts vs what the trend did: tells how far off the burn estimate is (needs ≥14 days)
export function weightCheck(entries, p) {
  const pts = weightTrend(entries)
  if (pts.length < 2) return null
  const a = pts[0], b = pts[pts.length - 1]
  const span = Math.round((Date.parse(b.date) - Date.parse(a.date)) / 864e5)
  const days = {}
  for (const e of entries) if (e.date >= a.date && e.date < b.date) (days[e.date] ||= []).push(e)
  const logged = Object.values(days).filter(l => l.some(e => e.type === 'kcal'))
  const deficit = logged.reduce((s, l) => s + dayTotals(l, p).deficit, 0)
  const predicted = -deficit / 7700, actual = b.trend - a.trend
  const offset = span >= 14 && logged.length >= span * 0.7 ? Math.round((predicted - actual) * 7700 / span) : null  // + = you burn more than counted
  return { span, predicted: Math.round(predicted * 10) / 10, actual: Math.round(actual * 10) / 10, offset }
}

// total time changed: the last part takes the difference (parts under 5 min disappear)
export function fitParts(parts, minutes) {
  if (!parts.length) return parts
  const out = parts.map(x => ({ ...x }))
  let diff = minutes - out.reduce((s, x) => s + x.min, 0)
  while (diff < 0 && out.length > 1) {
    const last = out[out.length - 1]
    if (last.min + diff >= 5) { last.min += diff; diff = 0 } else { diff += last.min; out.pop() }
  }
  if (out.length === 1) out[0].min = minutes
  else out[out.length - 1].min += diff
  return out
}

// a recorded workout (average pulse per minute) → time-line parts by pace zone + overall average pulse
export function ridePartsFromHr(mins, p) {
  const mx = maxHr(p), zone = b => PACES.reduce((best, x) => Math.abs(x.hr * mx - b) < Math.abs(best.hr * mx - b) ? x : best).id
  const parts = []
  let last = null
  for (const b of mins) {
    const z = b > 0 ? zone(b) : last  // a minute without signal keeps the previous zone
    if (!z) continue
    if (parts.length && parts[parts.length - 1].pace === z) parts[parts.length - 1].min++
    else parts.push({ min: 1, pace: z })
    last = z
  }
  const ok = mins.filter(b => b > 0)
  return { parts, hr: ok.length ? Math.round(ok.reduce((s, b) => s + b, 0) / ok.length) : 0, minutes: parts.reduce((s, x) => s + x.min, 0) }
}

/* progress from session to session (double progression, 8–15 reps): add a rep each time; at 15 → heavier weight, back to 8 */
// best set of the last day this exercise was done before today
export function lastBest(entries, exId, today = todayKey()) {
  const prev = entries.filter(e => e.type === 'set' && e.exId === exId && e.date < today)
  if (!prev.length) return null
  const day = prev.reduce((m, e) => e.date > m ? e.date : m, '')
  const sets = prev.filter(e => e.date === day)
  const best = sets.reduce((b, e) => !b || e.lifted > b.lifted || (e.lifted === b.lifted && e.reps > b.reps) ? e : b, null)
  return { date: day, lifted: best.lifted, reps: best.reps, sets: sets.length, secs: best.unit === 'сек' }
}
// stepKg: how much the total weight can grow (pair of dumbbells +2.5 each = 5; 0 = bodyweight → only reps)
export function nextTarget(last, stepKg) {
  if (last.secs) return { lifted: last.lifted, reps: last.reps + 5 }
  if (stepKg > 0 && last.reps >= 15) return { lifted: last.lifted + stepKg, reps: 8 }
  return { lifted: last.lifted, reps: last.reps + 1 }
}
export const beats = (set, last) => !!last && (set.lifted > last.lifted || (set.lifted === last.lifted && set.reps > last.reps))
