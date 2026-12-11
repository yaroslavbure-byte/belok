import { useEffect, useRef, useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import Figure from './Figure.jsx'
import { MuscleCard, groupOf, GROUPS, BodyMap, dayMuscles, bodyTrend, rideLevel, todayPlan, EX_MUSCLES, MUSCLE_INFO, ZONES, EX_ZONES, ZONE_COLOR, MusclePick } from './muscles.jsx'
import * as L from './logic.js'
import { PreShow, CreatineShow, PillsShow, BoostChip } from './Boost.jsx'
import { pushData, getToken, setToken, readPartner, getPush, enablePush } from './sync.js'
import pillsCover from './pills1.webp'
import avaHer from './ava_her.webp'
import avaHim from './ava_him.webp'
const AVA_ME = __HER__ ? avaHer : avaHim
import runnerImg from './runner.webp'

function usePersist(key, init) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init } catch { return init }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* storage full or blocked */ } }, [key, v])
  return [v, setV]
}

function usePicker(pool) {
  const last = useRef(-1)
  return () => {
    let i
    do i = Math.floor(Math.random() * pool.length); while (i === last.current && pool.length > 1)
    last.current = i
    return pool[i]
  }
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const fmt = n => Math.round(n).toLocaleString('ru-RU')
const num = s => parseFloat(String(s).replace(',', '.')) || 0

const BIKE_LINES = ['Можно ещё.', 'Нормально.', 'Ещё крутнёшь?', 'Хорошо, записал.', 'Ноги целы? Тогда можно дальше.', 'Для похудения этого уже хватает. Хочешь ещё — жми.']
const SET_LINES = ['Ещё подход?', 'Можно ещё один.', 'Хорошо. Продолжаем.', 'Нормально. Ещё будешь?', 'Записал. Вес тот же, если не менял.', 'Так и надо.']

const BAR_EX = [
  ['squat', 'Приседания'], ['deadlift', 'Становая тяга'], ['rdl', 'Румынская тяга'], ['bench', 'Жим лёжа'],
  ['ohp', 'Жим стоя'], ['row', 'Тяга в наклоне'], ['lunge', 'Выпады'],
].map(([id, name]) => ({ id, name, pose: id, mode: 'bar', compound: true }))

const DB_EX = [
  // no bench needed: floor and standing chest work go first, so the day plan suggests them
  ['floorPress', 'Жим гантелей лёжа на полу', 'pair', true, 'floorPress'], ['floorFly', 'Разведения на полу', 'pair', false, 'floorFly'],
  ['squeezePress', 'Сквиз-жим на полу (гантели вместе)', 'pair', true, 'floorPress'], ['svend', 'Свенд-жим стоя (гантель между ладонями)', 'one', false, 'frontRaise'],
  ['floorPullover', 'Пуловер лёжа на полу', 'one', true, 'floorPullover'], ['dbPunch', 'Удары с гантелями вперёд (бокс)', 'pair', false, 'frontRaise'],
  ['dbBench', 'Жим гантелей лёжа', 'pair', true], ['dbIncline', 'Жим гантелей на наклонной', 'pair', true],
  ['dbSeated', 'Жим гантелей сидя', 'pair', true], ['dbOhp', 'Жим гантелей стоя', 'pair', true],
  ['curl', 'Сгибания на бицепс', 'pair', false], ['concCurl', 'Концентрированные сгибания', 'one', false],
  ['hammer', 'Молотки', 'pair', false, 'curl'],
  ['frenchLying', 'Французский жим с гантелью', 'one', false], ['french', 'Разгибание гантели из-за головы', 'one', false],
  ['kickback', 'Разгибание рук в наклоне', 'one', false],
  ['lateral', 'Махи в стороны', 'pair', false], ['frontRaise', 'Махи перед собой', 'pair', false],
  ['rearFly', 'Разведения в наклоне', 'pair', false], ['fly', 'Разведения лёжа', 'pair', false],
  ['pullover', 'Пуловер', 'one', true],
  ['dbRow', 'Тяга гантели одной рукой', 'one', true], ['dbRow2', 'Тяга двух гантелей в наклоне', 'pair', true],
  ['shrug', 'Шраги с гантелями', 'pair', false],
  ['dbSquat', 'Приседания с гантелями', 'pair', true], ['dbLunge', 'Выпады с гантелями', 'pair', true],
  ['dbRdl', 'Румынская тяга с гантелями', 'pair', true], ['dbCalf', 'Подъёмы на носки', 'pair', false],
].map(([id, name, mode, compound, pose]) => ({ id, name, pose: pose || id, mode, compound }))

// load = share of body weight actually moved; unit 'сек' = holds counted in seconds
const GRIP_EX = [
  ['wristCurl', 'Сгибания кистей с гантелью', 'one', false, 'wrist'], ['revWristCurl', 'Разгибания кистей', 'one', false, 'wrist'],
  ['radial', 'Отведения кисти («молоточек»)', 'one', false, 'wrist'], ['pronation', 'Повороты кисти с гантелью', 'one', false, 'wrist'],
  ['fingerCurl', 'Перекаты гантели в пальцах', 'one', false, 'wrist'], ['farmer', 'Фермерская прогулка', 'pair', true, 'farmer', 'сек'],
  ['pinch', 'Щипковый хват (блин или книга)', 'pair', false, 'farmer', 'сек'], ['deadHang', 'Вис на турнике', 'body', false, 'hang', 'сек', .2],
  ['squeeze', 'Эспандер или мячик', 'body', false, 'squeeze', null, .05], ['roller', 'Скручивание груза на палке', 'body', false, 'roller', null, .15],
].map(([id, name, mode, compound, pose, unit, load]) => ({ id, name, pose, mode, compound, unit, load }))

const BODY_EX = [
  ['pullup', 'Подтягивания', true, 'pullup', 1], ['chinup', 'Подтягивания обратным хватом', true, 'pullup', 1],
  ['dips', 'Отжимания на брусьях', true, 'dips', .9], ['pushup', 'Отжимания', true, 'pushup', .65],
  ['widePushup', 'Широкие отжимания', true, 'pushup', .65], ['diamondPushup', 'Отжимания «алмаз»', false, 'pushup', .65],
  ['declinePushup', 'Отжимания с ногами на стуле', true, 'pushup', .75], ['dbPushup', 'Отжимания на гантелях (глубже)', true, 'pushup', .65],
  ['pushupPlus', 'Отжимания плюс (вверху лопатки врозь)', false, 'pushup', .65],
  ['bodySquat', 'Приседания', true, 'bodySquat', .7], ['bwLunge', 'Выпады', true, 'bwLunge', .7],
  ['bridge', 'Ягодичный мост', false, 'bridge', .5],
].map(([id, name, compound, pose, load]) => ({ id, name, pose, mode: 'body', compound, load }))

const ABS_EX = [
  ['crunch', 'Скручивания', false, 'crunch', .3], ['legRaise', 'Подъём ног лёжа', false, 'legRaise', .35],
  ['hangRaise', 'Подъём ног в висе', true, 'hangRaise', .45], ['plank', 'Планка', false, 'plank', .25, 'сек'],
  ['bicycle', 'Велосипед', false, 'bicycle', .3], ['twist', 'Русские скручивания', false, 'twist', .3],
  ['climber', 'Скалолаз', true, 'climber', .3],
].map(([id, name, compound, pose, load, unit]) => ({ id, name, pose, mode: 'body', compound, load, unit }))

// her app: legs & glutes and short no-equipment cardio instead of grip work
const LEGS_EX = [
  ['hipThrust', 'Ягодичный мост с гантелью', 'one', true, 'bridge'], ['bulgarian', 'Болгарские выпады', 'pair', true, 'dbLunge'],
  ['sumoSquat', 'Сумо-присед с гантелью', 'one', true, 'dbSquat'], ['stepUp', 'Зашагивания на стул', 'pair', true, 'dbLunge'],
  ['dbRdl', 'Румынская тяга с гантелями', 'pair', true], ['reverseLunge', 'Обратные выпады', 'body', true, 'bwLunge'],
  ['donkeyKick', 'Отведение ноги назад', 'body', false, 'bridge'], ['sideLeg', 'Отведение ноги в сторону лёжа', 'body', false, 'bridge'],
  ['singleBridge', 'Мост на одной ноге', 'body', false, 'bridge'], ['dbCalf', 'Подъёмы на носки', 'pair', false],
].map(([id, name, mode, compound, pose]) => ({ id, name, pose: pose || id, mode, compound, load: mode === 'body' ? .5 : undefined }))
// met = 2024 Compendium calisthenics, vigorous (jumping jacks ~8, high knees ~8, burpees ~8)
const CARDIO_EX = [
  ['jacks', 'Прыжки «звёздочка»', 'bodySquat', 8], ['highKnees', 'Бег на месте, колени вверх', 'bwLunge', 8],
  ['skaters', 'Конькобежец', 'bwLunge', 7], ['squatJump', 'Приседания с выпрыгиванием', 'bodySquat', 8],
  ['burpeeLite', 'Бёрпи без прыжка', 'pushup', 7], ['climberC', 'Скалолаз в темпе', 'climber', 8],
].map(([id, name, pose, met]) => ({ id, name, pose, mode: 'body', compound: true, unit: 'сек', met }))
const CATS = __HER__
  ? [['db', 'Гантели', DB_EX], ['legs', 'Ноги', LEGS_EX], ['cardio', 'Кардио', CARDIO_EX], ['body', 'Свой вес', BODY_EX], ['abs', 'Пресс', ABS_EX]]
  : [['db', 'Гантели', DB_EX], ['bar', 'Гриф', BAR_EX], ['body', 'Свой вес', BODY_EX], ['abs', 'Пресс', ABS_EX], ['grip', 'Кисть', GRIP_EX]]
const allEx = custom => [...new Map([...CATS.flatMap(c => c[2]), ...custom].map(x => [x.id, x])).values()]

const sumBy = (arr, k) => arr.reduce((s, e) => s + (e[k] || 0), 0)

export default function App() {
  useEffect(() => { try { if (window.Android?.hrSaved?.() && !hrNow.bpm) window.Android.hrConnectLast() } catch { /* old APK */ } }, [])  // watch remembered → pulse right away
  const [back, setBackState] = useState(null)  // past day picked in the calendar (not saved: a reload returns to today)
  L.setBackDay(back)
  const setBack = k => { L.setBackDay(k); setBackState(k && k < L.realToday() ? k : null); setDay(L.todayKey()); window.scrollTo(0, 0) }  // numbers follow the picked day at once, not on the 30 s tick
  const [profile, setProfile] = usePersist('fit.profile', null)
  const [entries, setEntries] = usePersist('fit.entries', [])
  const [custom, setCustom] = usePersist('fit.custom', [])
  const [plans, setPlans] = usePersist('fit.plans', [])
  const [runs, setRuns] = usePersist('fit.planRuns', [])
  const [active, setActive] = usePersist('fit.activePlan', null)
  const [tab, setTab] = useState('today')
  const [showProfile, setShowProfile] = useState(!profile)
  const p = profile || L.DEFAULT_PROFILE
  const [day, setDay] = useState(L.todayKey())

  useEffect(() => { // roll over to the new day while the app stays open
    const t = setInterval(() => setDay(L.todayKey()), 30000)
    return () => clearInterval(t)
  }, [])

  const today = entries.filter(e => e.date === day)
  const add = e => setEntries(list => [...list, { id: uid(), date: L.todayKey(), ...e }])
  const remove = id => setEntries(list => list.filter(e => e.id !== id))
  const patch = (id, ch) => setEntries(list => list.map(e => e.id === id ? { ...e, ...ch } : e))
  const [task, setTask] = usePersist('fit.task', null)  // "in progress" burn task from Баланс дня

  // phone-style banners, one at a time
  const [queue, setQueue] = useState([])
  const notify = n => setQueue(q => [...q, n])
  const [savedRem, setReminders] = usePersist('fit.reminders', {})
  const reminders = { kinds: ['creatine', 'pills'], time: '20:00', morning: true, cardio: true, cardioTime: '19:00', ...savedRem }
  const [nudges, setNudges] = usePersist('fit.nudges', [])  // short notes to the partner ("ты забыла кардио")
  const [seenN, setSeenN] = usePersist('fit.nudgeSeen', [])
  const [partner, setPartner] = useState(null)
  // poll even before a token exists: it can be pasted later without reopening the app
  const pull = () => getToken() && readPartner().then(d => d && setPartner(d)).catch(() => {})
  useEffect(() => { pull(); const t = setInterval(pull, 60000); return () => clearInterval(t) }, [])
  const incoming = (partner?.nudges || []).filter(n => Date.now() - n.at < 2 * 864e5 && !seenN.includes(n.id))
  const sendNudge = text => setNudges(n => [...n.slice(-9), { id: uid(), text, at: Date.now() }])
  useEffect(() => { if (!getToken() || !nudges.length) return; const t = setTimeout(doSync, 800); return () => clearTimeout(t) }, [nudges])
  const ctx = { p, setProfile, entries, today, add, remove, setTask, partner, sendNudge, custom, setCustom, setTab, plans, setPlans, runs, setRuns, active, setActive, notify, reminders }

  // steps from the phone's step counter: one auto entry per day, kept in sync
  const syncNative = () => {
    const A = window.Android
    if (!A?.stepsJson) return
    try {
      const steps = JSON.parse(A.stepsJson())
      setEntries(list => {
        let changed = false, out = list
        for (const [date, value] of Object.entries(steps)) {
          const id = 'auto-steps-' + date, cur = out.find(e => e.id === id)
          if (cur?.value === value || !value) continue
          changed = true
          out = cur ? out.map(e => e.id === id ? { ...e, value } : e) : [...out, { id, date, type: 'steps', value, auto: true }]
        }
        // "Выпил ✓" pressed on the reminder notification while the app was closed
        const pend = JSON.parse(A.pendingTaken?.() || '{}')
        for (const [date, kinds] of Object.entries(pend)) for (const kind of kinds)
          if (!out.some(e => e.type === 'supp' && e.date === date && e.kind === kind)) { changed = true; out = [...out, { id: uid(), date, type: 'supp', kind }] }
        return changed ? out : list
      })
    } catch { /* bridge missing on older APK */ }
  }
  useEffect(() => {
    syncNative(); window.onNativeResume = syncNative
    const t = setInterval(syncNative, 15000)
    return () => clearInterval(t)
  }, [])
  // send data to the private repo ~15 s after the last change (and once on open), so Claude can read it
  const [sync, setSync] = useState(null)
  const doSync = () => pushData(entries, p, { custom, plans, nudges, ...(__HER__ ? { reminders, push: getPush(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone } : {}) }).then(r => { setSync({ ...r, at: Date.now() }); pull() }).catch(() => setSync({ ok: false, why: 'нет связи', at: Date.now() }))
  useEffect(() => { if (!getToken()) return; const t = setTimeout(doSync, 15000); return () => clearTimeout(t) }, [entries, p, JSON.stringify(reminders)])
  const hold = entries.some(e => e.type === 'mark' || e.type === 'reset')  // the check-in reminder only once it is in use
  useEffect(() => { try { window.Android?.setReminders?.(JSON.stringify({ ...reminders, hold })) } catch { /* old APK */ } }, [JSON.stringify(reminders), hold])
  // 'cardio' rides along with taken supplements so the phone knows a ride was logged today
  const takenKey = [...today.filter(e => e.type === 'supp').map(e => e.kind), ...(today.some(e => e.type === 'bike') ? ['cardio'] : []), ...(L.holdStreak(entries, day).done ? ['mark'] : [])].sort().join(',')
  useEffect(() => { if (back) return; try { window.Android?.setTaken?.(day, JSON.stringify(takenKey ? takenKey.split(',') : [])) } catch { /* old APK */ } }, [takenKey, day, back])  // reminders are about the real today
  // tomorrow at 8:00 the phone shows how today went
  const todayAch = L.dayAchievements(today, p, runs, day)
  useEffect(() => { try { window.Android?.saveSummary?.(day, todayAch.title, todayAch.text) } catch { /* old APK */ } }, [todayAch.text, day])

  // small wins of the day → banner once per day
  const [flags, setFlags] = usePersist('fit.dayFlags', { date: '', keys: [] })
  const tt = L.dayTotals(today, p)
  const wins = [
    tt.protein >= L.proteinGoal(p) && ['protein', { title: 'Белок добран! 🥩', text: 'Ты справился — мышцы сегодня в безопасности.', c1: '#86E0B0', c2: '#4FBF8B', Icon: () => <IconCheckBold /> }],
    tt.steps >= 10000 && ['steps', { title: '10 000 шагов! 👟', text: `Это ещё ≈${L.stepKcal(tt.steps, p)} ккал сверху. Ноги скажут спасибо.`, c1: '#93C5FD', c2: '#60A5FA', Icon: () => <IconShoe /> }],
  ].filter(Boolean)
  const winKey = wins.map(w => w[0]).join(',')
  useEffect(() => {
    const keys = flags.date === day ? flags.keys : []
    const fresh = wins.filter(([k]) => !keys.includes(k))
    if (!fresh.length) { if (flags.date !== day) setFlags({ date: day, keys: [] }); return }
    fresh.forEach(([, n]) => notify(n))
    setFlags({ date: day, keys: [...keys, ...fresh.map(([k]) => k)] })
  }, [winKey, day])

  // morning recap of yesterday, once a day after 8:00
  const [recapSeen, setRecapSeen] = usePersist('fit.recapSeen', '')
  const yKey = (() => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() - 1); return L.todayKey(d) })()
  const showRecap = new Date().getHours() >= 8 && recapSeen !== day && entries.some(e => e.date < day)

  // level-up celebrations: full-screen on the Fitness tab, a phone-style banner elsewhere
  const levels = { set: L.form(entries, 'set', p.weight).lvl, bike: L.form(entries, 'bike', p.weight).lvl, focus: L.focus(entries).lvl }
  const [seen, setSeen] = usePersist('fit.seenLevels', null)
  const [told, setTold] = usePersist('fit.toldLevels', null)
  const lk = `${levels.set}${levels.bike}${levels.focus}`
  useEffect(() => {
    if (!seen || !told) { setSeen(s => s || levels); setTold(t => t || levels); return }
    const lower = o => Object.fromEntries(Object.keys(levels).map(k => [k, Math.min(o[k] ?? 1, levels[k])]))
    if (Object.keys(levels).some(k => levels[k] < seen[k])) setSeen(lower(seen))
    if (Object.keys(levels).some(k => levels[k] < told[k])) setTold(lower(told))
    const up = Object.keys(levels).find(k => levels[k] > told[k])
    if (up && tab !== 'fit') { notify({ ...levelNotice(up, levels[up]), go: 'fit' }); setTold({ ...told, [up]: levels[up] }) }
  }, [lk, tab, !seen])
  const celebrate = tab === 'fit' && seen && Object.keys(levels).find(k => levels[k] > seen[k])

  const titles = { today: 'Сегодня', train: 'Тренировка', food: 'Еда', fit: 'Фитнес' }
  const [theme, setTheme] = usePersist('fit.theme', 'light')
  const dark = theme === 'dark' || tab === 'fit'
  useEffect(() => { try { window.Android?.setDark?.(dark) } catch { /* old APK without the bridge */ } }, [dark])
  return (
    <div className={'app' + (dark ? ' dark' : '')}>
      <div className="dark-bg" />
      {back && <div className="back-day">
        <span>✏️ Записываешь за <b>{new Date(back + 'T12:00').toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' })}</b></span>
        <button onClick={() => setBack(null)}>В сегодня</button>
      </div>}
      <header className="top">
        <h1 key={tab} className="title-in">{tab === 'today' && back ? new Date(back + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : titles[tab]}</h1>
        <div className="top-btns">
          <CalendarButton entries={entries} p={p} onPick={setBack} />
          <UpdateButton />
          <button className="round-btn ava-btn" onClick={() => setShowProfile(true)} aria-label="Профиль"><img src={AVA_ME} alt="" /></button>
        </div>
      </header>
      <main key={tab} className="tab-in">
        {incoming.slice(0, 1).map(n => <div key={n.id} className="nudge-in"><span>💬</span><b>{__HER__ ? 'Он' : 'Она'}: {n.text}</b><button onClick={() => setSeenN(s => [...s.slice(-30), n.id])}>Ок</button></div>)}
        {task && <TaskChip task={task} today={today} p={p} onDone={() => { if (task.kind === 'bike') add({ type: 'bike', minutes: task.amount, main: task.main, sometimes: [], kcal: task.kcal }); setTask(null) }} onCancel={() => setTask(null)} />}
        {(() => { const b = today.find(e => e.type === 'supp' && e.kind === 'pre' && e.boost && !e.boostOff); return b && <BoostChip key={b.id} entry={b} onOff={() => patch(b.id, { boostOff: true })} /> })()}
        {(tab === 'today' || tab === 'train') && <Nag today={today} reminders={reminders} add={add} goTrain={() => setTab('train')} />}
        {tab === 'today' && <Today {...ctx} />}
        {tab === 'train' && <Training {...ctx} />}
        {tab === 'food' && <Food {...ctx} />}
        {tab === 'fit' && <Fitness {...ctx} />}
      </main>
      <nav className="tabs">
        {[['today', 'Сегодня', IconSun], ['train', 'Тренировка', IconBolt], ['food', 'Еда', IconBowl], ['fit', 'Фитнес', IconRing]].map(([id, label, Icon]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><Icon />{label}</button>
        ))}
      </nav>
      {queue[0] && <Notice key={queue.length + queue[0].title} n={queue[0]} onOpen={() => { setQueue(q => q.slice(1)); if (queue[0].go) setTab(queue[0].go) }} onHide={() => setQueue(q => q.slice(1))} />}
      {showRecap && !celebrate && <Recap a={L.dayAchievements(entries.filter(e => e.date === yKey), p, runs, yKey)} onClose={() => setRecapSeen(day)} />}
      {celebrate && <LevelUp k={celebrate} lvl={levels[celebrate]} onClose={() => { setSeen({ ...seen, [celebrate]: levels[celebrate] }); setTold(t => ({ ...t, [celebrate]: Math.max(t[celebrate], levels[celebrate]) })) }} />}
      {showProfile && <Profile p={p} entries={entries} sync={sync} doSync={doSync} theme={theme} setTheme={setTheme} reminders={reminders} setReminders={setReminders} onSave={v => { setProfile(v); setShowProfile(false) }} onClose={profile ? () => setShowProfile(false) : null} />}
    </div>
  )
}

/* ---------- Сегодня ---------- */
const MILESTONES = [1, 3, 7, 14, 30, 60, 90]
// urge surfing etc.: a craving peaks and fades within ~10–20 min, so each tip is about getting through those minutes
const URGE_TIPS = [
  ['Встань и выйди из комнаты', 'Смена места ломает сценарий. Иди на кухню, в подъезд, на балкон — куда угодно, где нет экрана.'],
  ['20 отжиманий прямо сейчас', 'Нагрузка переключает кровь и голову. После них сделай ещё 20 приседаний.'],
  ['Холодная вода в лицо', 'Умойся ледяной водой 30 секунд. Резкий холод сбивает возбуждение и даёт паузу.'],
  ['Переждать волну', 'Тяга — как волна: пик, потом спад за 10–20 минут. Поставь таймер на 15 минут и просто наблюдай её, не действуя.'],
  ['Дыши 4–7–8', 'Вдох носом на 4 счёта, задержка на 7, выдох ртом на 8. Повтори 4 раза — нервная система успокоится.'],
  ['Убери телефон', 'Положи его в другую комнату экраном вниз минимум на 20 минут. Без экрана тяге не за что зацепиться.'],
  ['Позвони или напиши кому-то', 'Другу, брату, кому угодно — о чём угодно. Живой контакт гасит одиночество, на котором тяга и держится.'],
  ['Выйди на улицу', 'Даже 10 минут пешком. Свежий воздух и шаги — плюс шаги в приложении.'],
  ['Запусти велик', 'Сядь на велотренажёр на 15 минут в лёгком темпе. Тело занято — голова отпускает.'],
  ['Спроси себя «что я сейчас чувствую?»', 'Скука, усталость, стресс, одиночество? Тяга часто маскирует их. Назови чувство — и реши именно его.'],
  ['Вспомни свой счётчик', 'Посмотри на дни подряд. Один раз «можно» обнуляет всё — а завтра будет ещё труднее начинать.'],
  ['Съешь что-то и попей воды', 'Голод и обезвоживание усиливают любую тягу. Стакан воды и белковый перекус.'],
  ['Включи то, что требует внимания', 'Игру, видео-урок, книгу, уборку — то, где заняты и руки, и голова.'],
  ['Горячий душ, потом холодный', '3 минуты горячей воды и 30 секунд холодной. Перезагружает лучше любого скролла.'],
  ['Ложись спать', 'Если поздно — тяга часто от усталости. Телефон не в кровать, свет выключи. Утром будет легче.'],
]

// deliberately plain row: a private daily check-in (abstinence streak), details only inside
function Hold({ entries, add }) {
  const [open, setOpen] = useState(false)
  const h = L.holdStreak(entries, L.todayKey())
  return (
    <>
      <button className="hold-row" onClick={() => setOpen(true)}>
        <span className={'hold-dot' + (h.done ? ' on' : '')} />Отметка<small>{h.streak ? `${h.streak} дн.` : '—'}</small>
      </button>
      {open && <HoldSheet h={h} add={add} onClose={() => setOpen(false)} />}
    </>
  )
}

function Urge() {
  const [i, setI] = useState(null)
  const [ok, setOk] = useState(false)
  const begin = () => { setOk(false); setI(Math.floor(Math.random() * URGE_TIPS.length)) }
  if (ok) return <div className="urge-ok">Красавчик. Волна прошла — так и закрепляется привычка.<button onClick={() => setOk(false)}>Ок</button></div>
  if (i == null) return <button className="urge-btn" onClick={begin}>Тянет</button>
  const [t, d] = URGE_TIPS[i % URGE_TIPS.length]
  return (
    <div className="urge-card" key={i}>
      <b>{t}</b><span>{d}</span>
      <div className="urge-act">
        <button className="urge-yes" onClick={() => { setI(null); setOk(true) }}>Помогло</button>
        <button className="urge-no" onClick={() => setI(n => n + 1)}>Не помогло — ещё</button>
      </div>
    </div>
  )
}

function HoldSheet({ h, add, onClose }) {
  const [press, setPress] = useState(false)
  const [sure, setSure] = useState(false)
  const [why, setWhy] = useState(false)
  const timer = useRef(null)
  const start = () => { if (h.done) return; setPress(true); timer.current = setTimeout(() => { setPress(false); add({ type: 'mark' }) }, 1200) }
  const stop = () => { clearTimeout(timer.current); setPress(false) }
  const next = MILESTONES.find(m => m > h.streak)
  return (
    <Sheet onClose={onClose} title="Отметка">
      <div className="hold-sheet">
        <div className="hold-count"><b>{h.streak}</b><span>{plural(h.streak, 'день', 'дня', 'дней')} воздержания</span></div>
        <button className={'hold-btn' + (press ? ' press' : '') + (h.done ? ' done' : '')}
          onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onContextMenu={e => e.preventDefault()}>
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" className="hb-track" /><circle cx="60" cy="60" r="54" className="hb-fill" /></svg>
          <span>{h.done ? '✓' : press ? 'держи…' : 'зажми'}</span>
        </button>
        <div className="hold-sub">{h.done ? 'Сегодня отмечено. До завтра.' : 'Зажми на секунду, чтобы засчитать день.'}</div>
        <div className="hold-ms">{MILESTONES.map(m => <span key={m} className={h.streak >= m ? 'on' : m === next ? 'next' : ''}>{m}</span>)}</div>
        <div className="hold-best">рекорд: {h.best} {plural(h.best, 'день', 'дня', 'дней')}</div>
        <Urge />
        <div className={'hold-why fold' + (why ? ' open' : '')}>
          <button className="fold-h" onClick={() => setWhy(o => !o)} aria-expanded={why}><b>Что даёт отказ</b><span /><i>›</i></button>
          {why && <>
          <span>Больше времени и сил на то, что важно: тренировки, людей, дела.</span>
          <span>Мозг отвыкает от бесконечной новизны, тяга со временем слабеет. Самые трудные — первые 1–2 недели.</span>
          <span>Многие замечают, что лучше фокус, настроение и сон, меньше стыда и тревоги.</span>
          <span>Живое влечение и близость становятся ярче. Если из-за этой привычки были проблемы с эрекцией, отказ часто помогает.</span>
          <small>Про «тестостерон в разы» — миф: заметного роста нет. Главное, что меняется, — привычка и голова.</small>
          </>}
        </div>
        {!sure ? <button className="hold-reset" onClick={() => setSure(true)}>Сорвался — начать заново</button>
          : <div className="hold-reset-ok"><span>Счётчик начнётся заново. Это не провал — рекорд останется.</span>
            <button onClick={() => { add({ type: 'reset' }); setSure(false) }}>Начать заново</button><button onClick={() => setSure(false)}>Отмена</button></div>}
      </div>
    </Sheet>
  )
}

function Today({ p, today, entries, setTab, add }) {
  const t = L.dayTotals(today, p)
  const { eaten, bike, strength, burned, deficit, protein } = t
  const sets = today.filter(e => e.type === 'set')
  const days = L.daysToGoal(p, deficit)
  const rides = today.filter(e => e.type === 'bike')
  const goal = L.proteinGoal(p)
  const shown = useCountUp(Math.abs(deficit))

  return (
    <>
      <div className={'hero' + (today.length && deficit > 100 ? ' green' : '')}>
        {today.length === 0 ? (
          <><div className="big">0 ккал</div><div className="word">Запиши еду или тренировку.</div></>
        ) : (
          <>
            <div className="big">{deficit > 0 ? '−' : deficit < 0 ? '+' : ''}{fmt(shown)} <small>ккал</small></div>
            <div className="word">{L.verdict(deficit)}</div>
            <div className="mini">съел {fmt(eaten)} · сжёг примерно {fmt(burned)}</div>
            {days && <div className="mini">До цели примерно {fmt(days)} дн.</div>}
          </>
        )}
      </div>
      <div className={'card protein-card' + (protein >= goal ? ' done' : '')}>
        <div className="pc-head"><b>Белок {fmt(protein)} / {goal} г</b><span>{protein >= goal ? '✓' : `ещё ${fmt(goal - protein)} г`}</span></div>
        <Runner progress={protein / goal} />
        <div className={'pc-note ' + L.muscleToday(t, p).tone}>{L.muscleToday(t, p).text}</div>
      </div>
      <StepsCard today={today} p={p} add={add} />
      <div className="tiles">
        <button className="tile" onClick={() => setTab('train')}>
          <span className="dot blue"><IconBolt /></span>
          <b>Тренировка</b>
          <span>{rides.length || sets.length ? <>
            {rides.length > 0 && <>Вело {rides.reduce((s, r) => s + r.minutes, 0)} мин<br /></>}
            {sets.length > 0 && <>Подходов {sets.length}<br /></>}
            ≈{fmt(bike + strength)} ккал
          </> : 'Пока пусто'}</span>
        </button>
        <button className="tile" onClick={() => setTab('food')}>
          <span className="dot orange"><IconBowl /></span>
          <b>Еда</b>
          <span>{eaten || protein ? <>{fmt(eaten)} ккал<br />{fmt(protein)} г белка</> : 'Пока пусто'}</span>
        </button>
      </div>
      <HrMini p={p} add={add} entries={entries} />
      <DayPlan entries={entries} p={p} setTab={setTab} />
      {!__HER__ && <Hold entries={entries} add={add} />}
    </>
  )
}

const entryRow = e => e.type === 'bike'
  ? <><b>Вело {e.minutes} мин</b><span>{rideText(e)}{e.hr ? ` · пульс ${e.hr}` : ''} · ≈{e.kcal} ккал</span></>
  : <><b>{e.name}</b><span>{setText(e)} · ≈{e.kcal} ккал</span></>

const dayLabel = k => {
  if (k === L.todayKey()) return 'сегодня'
  const d = new Date(k + 'T12:00:00'); return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`
}

// every logged set and ride in folding tabs: Кардио, Силовые → Ноги / Руки / ...; deleting updates Fitness at once
function HistoryAccordion({ entries, remove }) {
  const [open, setOpen] = useState({})
  const toggle = k => setOpen(o => ({ ...o, [k]: !o[k] }))
  const rides = entries.filter(e => e.type === 'bike').reverse()
  const sets = entries.filter(e => e.type === 'set').reverse()
  const groups = GROUPS.map(g => [g, sets.filter(e => groupOf(e.exId) === g)]).filter(([, l]) => l.length)
  const row = e => <><b>{e.type === 'bike' ? `Вело ${e.minutes} мин` : e.name}</b><span>{dayLabel(e.date)} · {e.type === 'bike'
    ? `${rideText(e)}${e.hr ? ` · пульс ${e.hr}` : ''}` : setText(e)} · ≈{e.kcal} ккал</span></>
  const Section = ({ id, title, count, children, sub }) => (
    <div className={'acc' + (sub ? ' sub' : '') + (open[id] ? ' open' : '')}>
      <button className="acc-head" onClick={() => toggle(id)}><b>{title}</b><span>{count}</span><i>›</i></button>
      {open[id] && <div className="acc-body">{children}</div>}
    </div>
  )
  return (
    <div className="card hist-card">
      <div className="fb-title">Сегодня</div>
      {!rides.length && !sets.length && <div className="mini dark">Подходы и заезды за сегодня появятся здесь — лишнее можно удалить. Прошлые дни — в календаре.</div>}
      {rides.length > 0 && <Section id="cardio" title="Кардио" count={rides.length}>
        <Section id="bike" title="Велотренажёр" count={rides.length} sub><List items={rides} remove={remove} render={row} /></Section>
      </Section>}
      {sets.length > 0 && <Section id="strength" title="Силовые" count={sets.length}>
        {groups.map(([g, l]) => <Section key={g} id={'g' + g} title={g} count={l.length} sub><List items={l} remove={remove} render={row} /></Section>)}
      </Section>}
    </div>
  )
}

/* ---------- Баланс дня: always stay in a deficit ---------- */
// pinned until done: a bike task logs the ride on "Выполнил", a steps task just tracks the phone's step count
function TaskChip({ task, today, onDone, onCancel }) {
  const steps = today.filter(e => e.type === 'steps').reduce((s, e) => s + e.value, 0)
  const left = task.kind === 'steps' ? Math.max(0, task.target - steps) : 0
  return (
    <div className="task-chip">
      <span className="tc-ico">{task.kind === 'bike' ? '🚴' : '👟'}</span>
      <span className="tc-t"><b>В процессе: {task.what.toLowerCase()}</b>
        <small>{task.kind === 'bike' ? `${task.amount} мин · ≈${fmt(task.kcal)} ккал` : left ? `осталось ${fmt(left)} шагов · ≈${fmt(task.kcal)} ккал` : 'шаги набраны!'}</small></span>
      <button className="tc-done" onClick={onDone}>Выполнил</button>
      <button className="tc-x" onClick={onCancel} aria-label="Отменить">✕</button>
    </div>
  )
}

const balTone = d => d >= L.SAFE_DEFICIT ? 'ok' : d > 0 ? 'mid' : 'bad'
function BalanceCard({ today, entries, p, open }) {
  const b = L.balance(today, p, L.bikeFactor(entries, p))
  return (
    <button className={'card bal-card ' + balTone(b.deficit)} onClick={open}>
      <div className="bal-top"><span>Баланс дня</span><b>{b.deficit >= 0 ? '−' : '+'}{fmt(Math.abs(b.deficit))} ккал</b></div>
      <div className="bal-bar"><i style={{ width: Math.max(4, Math.min(100, b.deficit / 10)) + '%' }} /><em style={{ left: L.SAFE_DEFICIT / 10 + '%' }} /></div>
      <div className="bal-say">{b.deficit >= L.SAFE_DEFICIT ? `Худеешь. Можно съесть ещё ≈${fmt(b.room)} ккал и остаться в минусе.` : b.deficit > 0 ? `На грани — сожги ещё ≈${fmt(b.need)} ккал, чтобы точно худеть.` : `Профицит — нужно сжечь ≈${fmt(b.need)} ккал.`}</div>
    </button>
  )
}

function Balance({ today, entries, p, back, setTask }) {
  const [more, setMore] = useState(0)
  const [mode, setMode] = useState('eat')
  const [pick, setPick] = useState(null)
  const factor = L.bikeFactor(entries, p)
  const kcalOf = w => w.kind === 'bike' ? L.bikeKcal({ minutes: w.amount, main: w.main }, p, factor) : w.kind === 'steps' ? Math.round(w.amount * 0.0005 * p.weight) : 0
  const stepsNow = today.filter(e => e.type === 'steps').reduce((s, e) => s + e.value, 0)
  const eatMore = mode === 'eat' ? more : 0
  const b = L.balance(today, p, factor, eatMore, mode === 'burn' ? more : 0)
  return (
    <>
      <div className="back-row"><button className="round-btn" onClick={back} aria-label="Назад">‹</button><b>Баланс дня</b></div>
      <div className={'card bal-hero ' + balTone(b.deficit)}>
        <div className="bal-nums"><div><small>съел</small><b>{fmt(b.eaten + eatMore)}</b></div><div><small>сжёг</small><b>{fmt(b.burned)}</b></div><div><small>{b.deficit >= 0 ? 'дефицит' : 'профицит'}</small><b>{fmt(Math.abs(b.deficit))}</b></div></div>
        <div className="bal-say">{b.deficit >= L.SAFE_DEFICIT ? 'Ты в минусе с запасом — худеешь.' : b.deficit > 0 ? 'Минус есть, но маленький: ошибка подсчёта может съесть его.' : 'Сейчас ты в плюсе — жир не уходит.'}</div>
      </div>
      <div className="card ex-block">
        <div className="seg2">{[['eat', 'Хочу съесть ещё'], ['burn', 'Хочу сжечь ещё']].map(([k, t]) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => { setMode(k); setPick(null) }}>{t}</button>)}</div>
        <div className="weight">
          <button className="round-btn big orange" onClick={() => setMore(m => Math.max(0, m - 100))} aria-label="Меньше">−</button>
          <div className="weight-in sets-n">{more}<small> ккал</small></div>
          <button className="round-btn big orange" onClick={() => setMore(m => m + 100)} aria-label="Больше">+</button>
        </div>
        <div className="chips">{[200, 400, 600, 1000].map(v => <button key={v} className={more === v ? 'on' : ''} onClick={() => setMore(v)}>{v}</button>)}</div>
      </div>
      {b.need > 0 ? <div className="card bal-ways">
        <div className="ex-label">{mode === 'burn' && more ? `Сжечь ${more} ккал — после этого минус станет ${fmt(b.after)}. Любой вариант:` : more ? `Съешь ${more} — сожги столько же, ≈${fmt(b.need)} ккал. Любой вариант:` : `Чтобы остаться в минусе ${L.SAFE_DEFICIT}, сожги ≈${fmt(b.need)} ккал — любой вариант:`}</div>
        {b.ways.map(w => <div key={w.what} className={'bal-way' + (w.kind ? ' tap' : '') + (pick === w.what ? ' on' : '')} onClick={() => w.kind && setPick(pick === w.what ? null : w.what)}>
          <div className="bw-row"><span>{w.what}</span><b>{fmt(w.amount)} {w.unit}</b></div>
          {pick === w.what && <div className="bw-go"><span>сожжёшь ≈{fmt(kcalOf(w))} ккал</span>
            <button onClick={e => { e.stopPropagation(); setTask({ ...w, kcal: kcalOf(w), ...(w.kind === 'steps' ? { target: stepsNow + w.amount } : {}), at: Date.now() }); back() }}>Начать</button></div>}
        </div>)}
      </div> : <div className="card bal-ways ok"><b>Ничего делать не нужно.</b><span>{eatMore ? `Даже с +${eatMore} ккал` : 'Сейчас'} ты в минусе {fmt(b.deficit)} ккал — запас {fmt(b.room)} ккал.</span></div>}
      <div className="bal-note">Цель — минус {L.SAFE_DEFICIT} ккал в день (≈0,5 кг жира в неделю). Этот запас покрывает ошибку подсчёта, так что даже при неточности ты не уйдёшь в «поддержание».</div>
    </>
  )
}

/* ---------- Тренировка ---------- */
function Training(ctx) {
  const [view, setView] = useState(() => ctx.active ? 'plan:' + ctx.active.planId : 'home')
  const { today, remove } = ctx
  if (view === 'bike') return <Bike {...ctx} done={() => setView('home')} />
  if (view === 'strength') return <Strength {...ctx} done={() => setView('home')} />
  if (view === 'balance') return <Balance {...ctx} back={() => setView('home')} />
  const plan = view.startsWith('plan:') && ctx.plans.find(x => x.id === view.slice(5))
  if (plan) return <PlanView plan={plan} ctx={ctx} back={() => setView('home')} />
  return (
    <>
      <div className="big-choice">
        <button className="choice blue" onClick={() => setView('bike')}><span>Велотренажёр</span><BikeArt /></button>
        <button className="choice green" onClick={() => setView('strength')}><span>Силовая</span><DumbbellPhotoArt /></button>
      </div>
      <BalanceCard {...ctx} open={() => setView('balance')} />
      <Supplements today={today} entries={ctx.entries} add={ctx.add} remove={remove} />
      <HistoryAccordion entries={today} remove={remove} />
    </>
  )
}
// how a logged set reads: 10 × 20 кг, 12 раз (own body weight), 45 сек (holds)
const setText = e => e.unit === 'сек' ? `${e.reps} сек` : e.mode === 'body' ? `${e.reps} раз` : `${e.reps} × ${fmt1(e.lifted)} кг`
const fmt1 = n => String(Math.round(n * 10) / 10).replace('.', ',')

function LevelLine({ change }) {
  return change ? <div className="lvlup">{change}</div> : null
}
function levelChange(name, entries, entry, p) {
  const a = L.form(entries, entry.type, p.weight).lvl
  const b = L.form([...entries, { date: L.todayKey(), ...entry }], entry.type, p.weight).lvl
  return b > a ? `${name}: ${a} → ${b}` : null
}

const TIMES = [[15, '15 мин'], [30, '30 мин'], [45, '45 мин'], [60, '1 ч'], [90, '1.5 ч'], [120, '2 ч'], [180, '3 ч']]

const rideText = r => r.parts?.length > 1 ? r.parts.map(x => `${x.min} ${PACE_SHORT[x.pace]}`).join(' + ') : (L.PACES.find(x => x.id === r.main)?.name || '').toLowerCase()

/* ride timeline: coloured parts by pace, drag the borders, tap a part and pick its pace above */
const PACE_COLOR = { vlight: '#86EFD8', light: '#7CC4FF', mid: '#FBBF24', hard: '#FB923C', max: '#F43F5E' }
const PACE_SHORT = { vlight: 'оч. лёгк', light: 'лёгкий', mid: 'средний', hard: 'тяжёлый', max: 'макс' }
function Timeline({ mins, parts, setParts, sel, setSel }) {
  const bar = useRef(null)
  const drag = useRef(null)
  const starts = parts.reduce((a, x) => [...a, a[a.length - 1] + x.min], [0])
  const move = e => {
    const i = drag.current
    if (i == null) return
    const r = bar.current.getBoundingClientRect()
    const at = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * mins / 5) * 5
    const lo = starts[i] + 5, hi = starts[i + 2] - 5
    const b = Math.max(lo, Math.min(hi, at))
    setParts(ps => ps.map((x, k) => k === i ? { ...x, min: b - starts[i] } : k === i + 1 ? { ...x, min: starts[i + 2] - b } : x))
  }
  const split = () => setParts(ps => {
    const x = ps[sel], a = Math.round(x.min / 10) * 5
    return [...ps.slice(0, sel), { ...x, min: a }, { ...x, min: x.min - a }, ...ps.slice(sel + 1)]
  })
  const drop = () => setParts(ps => {
    const k = sel > 0 ? sel - 1 : 1  // the removed part's minutes go to its neighbour
    return ps.map((x, i) => i === k ? { ...x, min: x.min + ps[sel].min } : x).filter((_, i) => i !== sel)
  })
  if (!parts.length) return <div className="bk-sub">выбери темп — потом здесь можно разбить заезд на куски</div>
  return (
    <div className="tl-wrap">
      <div className="bk-sub">заезд по времени</div>
      <div className="tl" ref={bar} onPointerMove={move} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
        {parts.map((x, i) => (
          <button key={i} className={'tl-part' + (i === sel ? ' on' : '')} style={{ left: starts[i] / mins * 100 + '%', width: x.min / mins * 100 + '%', background: PACE_COLOR[x.pace] }}
            onClick={() => setSel(i)} aria-label={`${x.min} минут, ${PACE_SHORT[x.pace]}`}>
            {x.min / mins > 0.14 && <><b>{x.min}′</b><small>{PACE_SHORT[x.pace]}</small></>}
          </button>
        ))}
        {parts.slice(0, -1).map((_, i) => (
          <span key={'h' + i} className="tl-h" style={{ left: starts[i + 1] / mins * 100 + '%' }}
            onPointerDown={e => { e.preventDefault(); e.currentTarget.parentElement.setPointerCapture(e.pointerId); drag.current = i }} />
        ))}
      </div>
      <div className="tl-scale"><span>0</span><span>{Math.round(mins / 2)}</span><span>{mins} мин</span></div>
      <div className="tl-btns">
        <button disabled={parts[sel]?.min < 10} onClick={split}>✂︎ Разделить кусок</button>
        {parts.length > 1 && <button onClick={drop}>Убрать кусок</button>}
      </div>
      <small className="tl-hint">Нажми на кусок и выбери ему темп сверху. Границу между кусками можно тянуть.</small>
    </div>
  )
}

/* live pulse from the watch (Garmin "Broadcast Heart Rate") or a chest strap; the phone records the workout */
// one live-pulse state for the whole app: native events → every component that shows the pulse
const hrSubs = new Set()
let hrNow = { st: 'idle', bpm: 0, found: [], msg: '' }
window.onHr = e => {
  hrNow = e.type === 'found' ? { ...hrNow, found: hrNow.found.some(x => x.addr === e.addr) ? hrNow.found : [...hrNow.found, e] }
    : e.type === 'hr' ? (hrLog(e.bpm), { ...hrNow, st: 'connected', bpm: e.bpm })
    : e.type === 'error' ? { ...hrNow, st: 'error', msg: e.msg }
    : { ...hrNow, st: e.type, bpm: e.type === 'lost' ? 0 : hrNow.bpm, found: e.type === 'connecting' ? [] : hrNow.found }
  hrSubs.forEach(f => f(hrNow))
}
// today's pulse, averaged per minute, kept on the phone for the chart: { date, m: { minuteOfDay: [sum, count] } }
let hrDay = (() => { try { return JSON.parse(localStorage.getItem('fit.hrDay')) || null } catch { return null } })()
function hrLog(bpm) {
  const now = new Date(), date = L.realToday(now), k = now.getHours() * 60 + now.getMinutes()
  if (!hrDay || hrDay.date !== date) hrDay = { date, m: {} }
  const c = hrDay.m[k] || [0, 0]
  hrDay.m[k] = [c[0] + bpm, c[1] + 1]
  if (c[1] === 0) try { localStorage.setItem('fit.hrDay', JSON.stringify(hrDay)) } catch { /* full */ }  // once a minute is enough
}
const hrScan = () => { hrNow = { ...hrNow, found: [], st: 'scanning' }; hrSubs.forEach(f => f(hrNow)); window.Android.hrScan() }
function useHr() {
  const [s, set] = useState(hrNow)
  useEffect(() => { hrSubs.add(set); return () => hrSubs.delete(set) }, [])
  return s
}
const hrZone = (bpm, p) => bpm < 0.5 * L.maxHr(p) ? 'в покое' : L.PACES.reduce((b, x) => Math.abs(x.hr * L.maxHr(p) - bpm) < Math.abs(b.hr * L.maxHr(p) - bpm) ? x : b).name.toLowerCase() + ' темп'

// connect / pick a sensor (shared by the Today card and the bike screen)
function HrConnect({ hr }) {
  const A = window.Android
  const [help, setHelp] = useState(false)  // how-to stays folded
  if (hr.st === 'scanning' || hr.found.length) return <>
    {hr.found.map(d => <button key={d.addr} className="hr-dev" onClick={() => A.hrConnect(d.addr)}>⌚ {d.name}</button>)}
    {!hr.found.length && <button className="hr-help" onClick={() => setHelp(h => !h)} aria-expanded={help}><span>Ищу часы…</span><i className={help ? 'up' : ''}>Как включить ›</i></button>}
    {!hr.found.length && help && <div className="mini dark">На часах: зажми UP → Настройки → Здоровье и благополучие → Пульс на запястье → «Трансляция пульса» → START.</div>}
  </>
  if (hr.st === 'connecting') return <div className="mini dark">Подключаюсь…</div>
  return <>
    {hr.st === 'error' && <div className="mini dark">{hr.msg === 'bluetooth' ? 'Включи Bluetooth на телефоне.' : hr.msg === 'permission' ? 'Разреши «Форме» доступ к устройствам рядом.' : 'Не получилось, попробуй ещё раз.'}</div>}
    <button className="main-btn" onClick={hrScan}>Подключить часы</button>
  </>
}

// like the watch: red = burned by moving (workouts, steps), blue = resting so far today
function DayBurn({ p, entries }) {
  const today = L.todayKey(), t = L.dayTotals(entries.filter(e => e.date === today), p)
  const active = Math.round(t.bike + t.strength + t.walk), rest = today === L.realToday() ? L.restSoFar(p) : Math.round(L.bmr(p))
  return (
    <div className="day-burn">
      <div className="db-bar2"><i style={{ flex: Math.max(active, 1) }} /><u style={{ flex: Math.max(rest, 1) }} /></div>
      <div className="db-nums"><span><b className="r">{fmt(active)}</b> сжёг движением</span><span>в покое <b className="b">{fmt(rest)}</b></span></div>
    </div>
  )
}

// pulse through the day (recorded while the app is open and the watch broadcasts) + kcal it suggests
function HrDayChart({ p, add, entries }) {
  const [, tick] = useState(0)
  const [sure, setSure] = useState(false)  // second tap records
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 30000); return () => clearInterval(t) }, [])
  const day = hrDay && hrDay.date === L.realToday() ? hrDay : null
  const pts = day ? Object.entries(day.m).map(([k, [s, c]]) => [+k, s / c]).sort((a, b) => a[0] - b[0]) : []
  if (!pts.length) return <div className="mini dark hr-chart-empty">График появится, пока часы транслируют пульс, а Форма открыта.</div>
  const from = pts[0][0], to = Math.max(pts[pts.length - 1][0], from + 30)
  const lo = Math.min(...pts.map(x => x[1])) - 5, hi = Math.max(...pts.map(x => x[1])) + 5
  const X = k => (k - from) / (to - from) * 300, Y = b => 90 - (b - lo) / (hi - lo) * 80
  let d = ''
  pts.forEach(([k, b], i) => { d += (i && k - pts[i - 1][0] <= 3 ? 'L' : 'M') + X(k).toFixed(1) + ',' + Y(b).toFixed(1) })  // gaps stay gaps
  // the pulse formula is only valid under load: minutes below ~55% of max pulse count as rest
  const act = pts.filter(([, b]) => b >= 0.55 * L.maxHr(p)), kcal = Math.round(act.reduce((s, [, b]) => s + L.hrKcal(1, b, p, false), 0))
  const hhmm = k => `${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')}`
  // ride from the chart (when «Старт» was missed or lost): first to last minute under load, gaps (screen off) filled with the last pulse
  const rideFrom = act.length ? act[0][0] : 0, rideTo = act.length ? act[act.length - 1][0] : 0, byMin = new Map(pts)
  const mins = []; for (let k = rideFrom, b = 0; act.length && k <= rideTo; k++) { b = byMin.get(k) ?? b; mins.push(Math.round(b)) }
  const r = mins.length >= 5 ? L.ridePartsFromHr(mins, p) : null
  const ride = r && r.minutes > 0 && { type: 'bike', minutes: r.minutes, main: L.mainPace(r.parts), sometimes: [], ...(r.parts.length > 1 ? { parts: r.parts } : {}), speed: 0, hr: r.hr }
  const rideKcal = ride ? L.bikeKcal(ride, p, L.bikeFactor(entries, p)) : 0
  return (
    <div className="hr-chart">
      <svg viewBox="0 0 300 100" preserveAspectRatio="none"><path d={d} fill="none" stroke="#E8466F" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>
      <div className="hr-chart-x"><span>{hhmm(from)}</span><span>мин {Math.round(Math.min(...pts.map(x => x[1])))} · макс {Math.round(Math.max(...pts.map(x => x[1])))}</span><span>{hhmm(to)}</span></div>
      <div className="mini dark">Под нагрузкой {act.length} из {pts.length} мин: ≈{fmt(kcal)} ккал сверх покоя. В день это не добавляется само — запиши заезд кнопкой «Старт» или ниже.</div>
      {ride && <button className="hr-small" onClick={() => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); return } setSure(false); add({ ...ride, kcal: rideKcal }) }}>{sure ? 'Точно записать?' : `Записать как вело ${hhmm(rideFrom)}–${hhmm(rideTo)}, ${ride.minutes} мин · +${fmt(rideKcal)} ккал`}</button>}
    </div>
  )
}

// Today: live pulse at any time; small start/stop to measure a stretch (a ride, a walk) without opening the bike screen
function HrMini({ p, add, entries }) {
  const A = window.Android
  const hr = useHr()
  const [run, setRun] = useState(() => { try { const s = JSON.parse(A?.hrSummary?.(false) || '{}'); return s.running ? { sec: s.sec, avg: 0 } : null } catch { return null } })
  // last measured stretch, saved: survives closing the app; «Продолжить» glues the next stretch onto it
  const [last, setLast] = usePersist('fit.hrLast', null)  // { mins: [avg bpm per minute], sec, date } | null
  const [resume, setResume] = usePersist('fit.hrResume', null)  // stretch being continued
  const [sure, setSure] = useState(false)  // stop needs a second tap
  const [open, setOpen] = useState(false)  // pulse chart of the day
  const res = useMemo(() => {
    if (!last) return null
    const r = L.ridePartsFromHr(last.mins, p), zones = {}
    for (const x of r.parts) zones[x.pace] = (zones[x.pace] || 0) + x.min
    return { ...r, sec: last.sec, zones }
  }, [last, p])
  useEffect(() => {
    if (!run) return
    const t = setInterval(() => {
      const s = JSON.parse(A.hrSummary(false)), ok = s.mins.filter(b => b > 0)
      setRun({ sec: s.sec, avg: ok.length ? Math.round(ok.reduce((a, b) => a + b, 0) / ok.length) : 0 })
    }, 1000)
    return () => clearInterval(t)
  }, [!!run])
  if (!A?.hrScan) return null
  const stop = () => {
    if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); return }
    const s = JSON.parse(A.hrSummary(true))
    setSure(false); setRun(null)
    setLast(resume ? { mins: [...resume.mins, ...s.mins], sec: resume.sec + s.sec, date: resume.date } : { mins: s.mins, sec: s.sec, date: L.todayKey() })
    setResume(null)
  }
  const start = cont => { A.hrStart(); setResume(cont ? last : null); setLast(null); setRun({ sec: 0, avg: 0 }) }
  const setRes = () => setLast(null)
  const ride = res && res.minutes > 0 && { type: 'bike', minutes: res.minutes, main: L.mainPace(res.parts), sometimes: [], ...(res.parts.length > 1 ? { parts: res.parts } : {}), speed: 0, hr: res.hr }
  const kcal = ride ? L.bikeKcal(ride, p, L.bikeFactor(entries, p)) : 0
  const clock = s => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  return (
    <div className="card hr-panel hr-mini">
      {hr.bpm > 0 ? <div className="hr-mini-row" onClick={() => setOpen(o => !o)}>
        <span className="hr-heart">❤</span>
        <div className="hr-mini-num"><div><b>{hr.bpm}</b><small>уд/мин</small></div><em>{hrZone(hr.bpm, p)}</em></div>
        <i className={'hr-chev' + (open ? ' up' : '')}>›</i>
        {run ? <button className="hr-small stop" onClick={ev => { ev.stopPropagation(); stop() }}>{sure ? 'Точно стоп?' : '■ Стоп'}</button> : <button className="hr-small" onClick={ev => { ev.stopPropagation(); start(false) }}>▶ Старт</button>}
      </div> : <>
        <div className="hr-top"><b>Пульс с часов</b>{hr.st === 'lost' && <span className="hr-lost">связь пропала, ищу…</span>}</div>
        {run ? <div className="mini dark">Замер идёт, жду пульс… <button className="hr-small stop" onClick={stop}>{sure ? 'Точно стоп?' : '■ Стоп'}</button></div> : <HrConnect hr={hr} />}
      </>}
      <DayBurn p={p} entries={entries} />
      {open && <HrDayChart p={p} add={add} entries={entries} />}
      {run && <div className="hr-mini-run"><span>{clock((resume?.sec || 0) + run.sec)}{resume ? ' · продолжение' : ''}</span><span>средний {run.avg || '—'}</span></div>}
      {res && <div className="hr-res">
        <div className="hr-res-h"><b>{res.hr ? `Средний пульс ${res.hr}` : 'Пульса не было'}</b><span>{clock(res.sec)}</span></div>
        {L.PACES.map(x => (  // all five zones, empty ones dimmed
          <div key={x.id} className={'hr-res-z' + (res.zones[x.id] ? '' : ' off')}><span>{x.name}</span><i style={{ width: (res.zones[x.id] || 0) / (res.minutes || 1) * 100 + '%' }} /><b>{res.zones[x.id] || 0} мин</b></div>
        ))}
        <div className="hr-res-btns">
          <button className="hr-small" onClick={() => start(true)}>▶ Продолжить</button>
          {ride && <button className="hr-small" onClick={() => { add({ ...ride, kcal, date: last.date }); setRes() }}>Записать как вело · +{fmt(kcal)} ккал</button>}
          <button className="hr-small ghost" onClick={() => setRes()}>Закрыть</button>
        </div>
      </div>}
    </div>
  )
}

/* live pulse from the watch (Garmin "Broadcast Heart Rate") or a chest strap; the phone records the workout */
function HrPanel({ p, onDone }) {
  const A = window.Android
  const hr = useHr(), bpm = hr.bpm, st = hr.st
  const [run, setRun] = useState(null)  // { sec, avg } while recording
  useEffect(() => {
    if (!A?.hrScan) return
    const s = JSON.parse(A.hrSummary(false) || '{}')
    if (s.running) setRun({ sec: s.sec, avg: 0 })  // came back to a workout that is still being recorded
  }, [])
  useEffect(() => {
    if (!run) return
    const t = setInterval(() => {
      const s = JSON.parse(A.hrSummary(false))
      const ok = s.mins.filter(b => b > 0)
      setRun({ sec: s.sec, avg: ok.length ? Math.round(ok.reduce((a, b) => a + b, 0) / ok.length) : 0 })
    }, 1000)
    return () => clearInterval(t)
  }, [!!run])
  if (!A?.hrScan) return null
  const finish = () => { const s = JSON.parse(A.hrSummary(true)); setRun(null); onDone(L.ridePartsFromHr(s.mins, p)) }
  const clock = s => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  return (
    <div className="card hr-panel">
      <div className="hr-top"><b>Пульс с часов</b>{(st === 'connected' || bpm > 0) && <span className="hr-live">● на связи</span>}{st === 'lost' && <span className="hr-lost">связь пропала, ищу…</span>}</div>
      {bpm > 0 ? <>
        <div className="hr-big"><span className="hr-heart">❤</span><b>{bpm}</b><small>уд/мин</small></div>
        <div className="hr-zone">{hrZone(bpm, p)} · {Math.round(bpm / L.maxHr(p) * 100)}% от максимума</div>
        {run ? <>
          <div className="hr-run"><b>{clock(run.sec)}</b><span>средний пульс {run.avg || '—'}</span></div>
          <button className="main-btn stop" onClick={finish}>■ Закончить тренировку</button>
        </> : <button className="main-btn" onClick={() => { A.hrStart(); setRun({ sec: 0, avg: 0 }) }}>▶ Начать тренировку</button>}
      </> : <HrConnect hr={hr} />}
    </div>
  )
}

function Bike({ p, add, entries, done, onSaved }) {
  const [mins, setMins] = useState(0)
  const [parts, setParts] = useState([])  // [{ min, pace }] along the ride
  const [sel, setSel] = useState(0)
  const main = parts.length ? L.mainPace(parts) : null
  useEffect(() => setParts(ps => L.fitParts(ps, mins)), [mins])
  useEffect(() => { if (sel >= parts.length) setSel(Math.max(0, parts.length - 1)) }, [parts.length])
  const setPace = id => setParts(ps => ps.length ? ps.map((x, i) => i === sel ? { ...x, pace: id } : x) : [{ min: mins, pace: id }])
  const [speed, setSpeed] = useState('')
  const [hr, setHr] = useState('')
  const [dev, setDev] = useState('')
  const [result, setResult] = useState(null)
  const pick = usePicker(BIKE_LINES)
  const factor = useMemo(() => L.bikeFactor(entries, p), [entries, p])
  const multi = parts.length > 1 ? { parts } : {}
  const est = mins && main ? L.bikeKcal({ minutes: mins, main, ...multi, speed: num(speed), hr: num(hr), device: num(dev) }, p, factor) : 0
  const gross = est ? Math.round(est + L.restKcal(p, mins)) : 0  // what a strap would show

  const submit = () => {
    const ride = { minutes: mins, main, sometimes: [], ...multi, speed: num(speed), hr: num(hr), ...(num(dev) ? { device: num(dev) } : {}) }
    const entry = { id: uid(), type: 'bike', ...ride, kcal: L.bikeKcal(ride, p, factor) }
    const change = levelChange('Кардио', entries, entry, p)
    add(entry)
    onSaved?.(entry.id)
    setResult({ kcal: entry.kcal, gross: Math.round(entry.kcal + L.restKcal(p, mins)), line: pick(), change })
  }
  const again = () => { setResult(null); setMins(0); setParts([]); setSel(0); setDev('') }

  if (result) return (
    <div className="card result">
      <Check />
      <div className="r1">Ты сжёг примерно {result.gross} ккал.</div>
      <div className="r2">В день засчитано +{result.kcal}: ещё {result.gross - result.kcal} — это покой, он уже в норме дня.</div>
      <div className="r3">{result.line}</div>
      <LevelLine change={result.change} />
      <button className="main-btn" onClick={again}>Ещё заезд</button>
      <button className="ghost-btn" onClick={done}>Хватит</button>
    </div>
  )

  return (
    <>
      <BackRow title="Велотренажёр" onBack={done} />
      <HrPanel p={p} onDone={r => { if (!r.minutes) return; setMins(r.minutes); setParts(r.parts.length > 1 ? r.parts : [{ min: r.minutes, pace: r.parts[0].pace }]); setHr(String(r.hr)); setSel(0) }} />
      <div className="bk-hero">
        <div className="bk-est">
          <span>примерно</span>
          <b>{gross ? fmt(gross) : '—'}<small> ккал</small></b>
          <span>{mins ? `${mins} мин` : 'выбери время'}{parts.length > 1 ? ` · ${parts.length} темпа` : main ? ` · ${L.PACES.find(x => x.id === main).name.toLowerCase()}` : ''}{num(dev) ? ' · с датчика' : num(hr) ? ' · по пульсу' : factor !== 1 ? ' · под тебя' : ''}</span>
          {est > 0 && <span className="bk-net">в день +{fmt(est)} (покой уже учтён)</span>}
        </div>
        <BikeArt />
      </div>
      <div className="card bk-card">
        <div className="ex-label">Время</div>
        <div className="bk-time">
          <button className="round-btn orange" onClick={() => setMins(m => Math.max(0, m - 5))} aria-label="Минус 5 минут">−</button>
          <label className="bk-min"><input inputMode="numeric" value={mins || ''} placeholder="0" onChange={e => setMins(+e.target.value.replace(/\D/g, '').slice(0, 3))} /><span>мин</span></label>
          <button className="round-btn orange" onClick={() => setMins(m => m + 5)} aria-label="Плюс 5 минут">+</button>
        </div>
        <div className="chips bk-chips">{TIMES.map(([m, t]) => <button key={m} className={mins === m ? 'on' : ''} onClick={() => setMins(m)}>{t}</button>)}</div>
      </div>
      <div className="card bk-card">
        <div className="ex-label">Темп</div>
        <div className="bk-paces">
          {L.PACES.map((x, i) => (
            <button key={x.id} className={'bk-pace' + (parts[sel]?.pace === x.id ? ' on' : '') + (parts.some((y, j) => j !== sel && y.pace === x.id) ? ' some' : '')}
              onClick={() => setPace(x.id)}>
              <span className="bars">{[0, 1, 2, 3, 4].map(j => <i key={j} className={j <= i ? 'f' : ''} style={{ height: 8 + j * 6 }} />)}</span>
              <b>{['Оч. лёгкий', 'Лёгкий', 'Средний', 'Тяжёлый', 'Макс'][i]}</b>
            </button>
          ))}
        </div>
        {main && <>
          {mins >= 10 && <Timeline mins={mins} parts={parts} setParts={setParts} sel={sel} setSel={setSel} />}
          <div className="bk-why">Темп = зона пульса, как на Polar: {L.PACES.find(x => x.id === main).name.toLowerCase()} ≈ {Math.round(L.PACES.find(x => x.id === main).hr * L.maxHr(p))} уд/мин. Считаю той же формулой, что и по пульсу (Keytel): пульс, вес, возраст, пол.</div>
        </>}
      </div>
      <div className="card bk-card bk-dev">
        <label><span className="ex-label">Ккал с датчика</span><input inputMode="numeric" placeholder="что показал пульсометр" value={dev} onChange={e => setDev(e.target.value.replace(/\D/g, '').slice(0, 4))} /></label>
        <small>{factor !== 1 ? `По твоим заездам с датчиком ты сжигаешь в ${fmt1(factor)}× больше таблицы — без датчика считаю с этой поправкой.` : 'Введи хотя бы раз — приложение подстроится под тебя и без датчика будет считать точнее.'}</small>
      </div>
      <div className="card bk-card bk-two">
        <label><span className="ex-label">Пульс</span><input inputMode="numeric" placeholder="уд/мин" value={hr} onChange={e => setHr(e.target.value.replace(/\D/g, '').slice(0, 3))} /><small>ккал точнее</small></label>
        <label className={num(hr) ? 'off' : ''}><span className="ex-label">Скорость</span><input inputMode="decimal" placeholder="км/ч" value={speed} disabled={!!num(hr)} onChange={e => setSpeed(e.target.value)} /><small>{num(hr) ? 'не нужна с пульсом' : 'необязательно'}</small></label>
      </div>
      <button className="main-btn" disabled={!mins || !main} onClick={submit}>Засчитать{gross ? ` · ≈${fmt(gross)} ккал` : ''}</button>
    </>
  )
}

/* ---------- поздравления с уровнем ---------- */
const LEVEL_META = {
  set: { name: 'Силовая', c1: '#F2B8D6', c2: '#C97BA6', Icon: () => <IconHeart /> },
  bike: { name: 'Кардио', c1: '#86EFD8', c2: '#38BDF8', Icon: () => <IconBoltFill /> },
  focus: { name: 'Фокус', c1: '#C9B0FF', c2: '#9F7AEA', Icon: () => <IconEye /> },
}
const LEVEL_LINES = { 2: 'Первый шаг сделан — тело уже отвечает.', 3: 'Это уже привычка. Так держать!', 4: 'Максимум! Ты в лучшей своей форме.' }

function LevelUp({ k, lvl, onClose }) {
  const m = LEVEL_META[k], R = 88, C = 2 * Math.PI * R
  return createPortal(
    <div className="lvl-glass" onClick={onClose}>
      <div className="lvl-orb" style={{ '--c1': m.c1, '--c2': m.c2 }}>
        <svg viewBox="0 0 200 200" className="lvl-ring">
          <defs><linearGradient id="lvg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={m.c1} /><stop offset="1" stopColor={m.c2} /></linearGradient></defs>
          <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="8" />
          <circle cx="100" cy="100" r={R} fill="none" stroke="url(#lvg)" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} transform="rotate(-90 100 100)" style={{ '--c': C }} className="lvl-arc" />
        </svg>
        <span className="lvl-icon" style={{ color: m.c1 }}><m.Icon /></span>
        <div className="lvl-num">Уровень {lvl}</div>
        <div className="lvl-name" style={{ color: m.c1 }}>{m.name}</div>
      </div>
      <div className="lvl-text">
        <b>Ты молодец!</b>
        <span>{LEVEL_LINES[lvl] || 'Продолжай в том же духе.'}</span>
        <small>нажми, чтобы закрыть</small>
      </div>
    </div>,
    document.body
  )
}

const levelNotice = (k, lvl) => {
  const m = LEVEL_META[k]
  return { title: `Поздравляем! ${m.name} — уровень ${lvl}`, text: LEVEL_LINES[lvl] || 'Так держать!', c1: m.c1, c2: m.c2, Icon: m.Icon }
}

function Notice({ n, onOpen, onHide }) {
  useEffect(() => { const t = setTimeout(onHide, 5000); return () => clearTimeout(t) }, [])
  return createPortal(
    <button className="lvl-banner" onClick={onOpen}>
      <span className="lb-icon" style={{ background: `linear-gradient(135deg, ${n.c1}, ${n.c2})` }}><n.Icon /></span>
      <span className="lb-text"><span className="lb-app">Форма · сейчас</span><b>{n.title}</b><span>{n.text}</span></span>
    </button>,
    document.body
  )
}

function Recap({ a, onClose }) {
  const good = a.good.length > 0
  return createPortal(
    <div className="glass recap" onClick={onClose}>
      <div className="glass-card" onClick={e => e.stopPropagation()}>
        <div className={'recap-emoji' + (good ? '' : ' sad')}>{good ? (a.good.length >= 3 ? '🔥' : '🌟') : '😔'}</div>
        <div className="g-title">{good ? a.title.replace(' 🔥', '') : 'Вчера без достижений'}</div>
        <div className="g-sub">{good ? 'Вот что у тебя получилось:' : 'Ничего не отмечено. Не страшно — сегодня новый день.'}</div>
        {good && <div className="recap-list">{a.good.map((g, i) => <div key={i} style={{ animationDelay: `${.15 + i * .12}s` }}>{g}</div>)}</div>}
        {a.miss.length > 0 && <div className="recap-miss">Можно лучше: {a.miss.join(', ')}</div>}
        {!good && <div className="recap-tip">Начни с малого: 10 минут на велике или белок к обеду — и завтра здесь будет ачивка.</div>}
        <button className="main-btn" onClick={onClose}>{good ? 'Продолжаем!' : 'Сегодня исправлюсь'}</button>
      </div>
    </div>,
    document.body
  )
}

// reminder time passed and something is not taken yet: a card that stays until marked
function Nag({ today, reminders, add, goTrain }) {
  const [hm, setHm] = useState(() => new Date().toTimeString().slice(0, 5))
  useEffect(() => { const t = setInterval(() => setHm(new Date().toTimeString().slice(0, 5)), 30000); return () => clearInterval(t) }, [])
  const miss = reminders.kinds.filter(k => !today.some(e => e.type === 'supp' && e.kind === k))
  const noCardio = reminders.cardio && hm >= reminders.cardioTime && !today.some(e => e.type === 'bike')
  const cardioCard = noCardio && (
    <div className="nag cardio">
      <span className="nag-bell">🚴</span>
      <div><b>Кардио сегодня ещё не было</b><span>30 минут на велике ≈ −350 ккал</span></div>
      <button onClick={goTrain}>Крутить</button>
    </div>
  )
  if (!miss.length || hm < reminders.time) return cardioCard || null
  const names = miss.map(k => SUPPS.find(s => s.id === k)?.name.toLowerCase()).join(' и ')
  return (
    <>{cardioCard}<div className="nag">
      <span className="nag-bell">🔔</span>
      <div><b>Не забудь: {names}</b><span>напоминание не уйдёт, пока не отметишь</span></div>
      <button onClick={() => miss.forEach(kind => add({ type: 'supp', kind }))}>Выпил ✓</button>
    </div></>
  )
}

function StepsCard({ today, p, add }) {
  const [state, setState] = useState(() => { try { return window.Android?.stepsState?.() || 'web' } catch { return 'web' } })
  useEffect(() => { const t = setInterval(() => { try { setState(window.Android?.stepsState?.() || 'web') } catch { /* old APK */ } }, 3000); return () => clearInterval(t) }, [])
  const steps = today.filter(e => e.type === 'steps').reduce((a, e) => a + e.value, 0)
  const goal = 10000, kcal = L.stepKcal(steps, p)
  return (
    <div className={'card steps-card' + (steps >= goal ? ' done' : '')}>
      <div className="st-head">
        <div><span className="ex-label">Шаги</span><b>{steps.toLocaleString('ru-RU')}</b><small>из {goal.toLocaleString('ru-RU')}{kcal ? ` · +${kcal} ккал` : ''}</small></div>
        <IconShoe />
      </div>
      <div className="st-bar"><i style={{ width: Math.min(100, steps / goal * 100) + '%' }} /></div>
      <div className="st-row">
        {state === 'off' && <button className="st-enable" onClick={() => window.Android.enableSteps()}>Считать шаги телефоном</button>}
        {state === 'on' && <span className="st-live">● телефон считает шаги</span>}
        {(state === 'none' || state === 'web') && <span className="st-live off">датчика шагов нет — добавляй вручную</span>}
        <div className="st-add">{[500, 1000, 2000].map(n => <button key={n} onClick={() => add({ type: 'steps', value: n })}>+{n}</button>)}</div>
      </div>
    </div>
  )
}

/* ---------- комплексы ---------- */
function Plans({ plans, setPlans, active, open }) {
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const create = () => {
    const plan = { id: uid(), name: name.trim(), items: [] }
    setPlans(ps => [...ps, plan]); setNaming(false); setName(''); open(plan.id)
  }
  return (
    <div className="plans-big">
      <div className="pb-head"><span>Мои комплексы</span><PlanArt /></div>
      <div className="pb-list">
        {plans.map(pl => (
          <button key={pl.id} className={'pb-chip' + (active?.planId === pl.id ? ' live' : '')} onClick={() => open(pl.id)}>
            <b>{pl.name}</b><span>{active?.planId === pl.id ? 'идёт сейчас' : pl.items.length ? `${pl.items.length} упр.` : 'пусто'}</span>
          </button>
        ))}
        {!naming && <button className="pb-chip add" onClick={() => setNaming(true)}><b>+</b><span>новый</span></button>}
      </div>
      {naming && <div className="pb-new">
        <input className="field" autoFocus placeholder="Например, Ноги" value={name} onChange={e => setName(e.target.value)} />
        <button className="pb-create" disabled={!name.trim()} onClick={create}>Создать</button>
      </div>}
    </div>
  )
}

function PlanArt() {
  return (
    <svg viewBox="0 0 110 100" className="choice-art plan-art">
      <ellipse cx="55" cy="95" rx="36" ry="3.5" fill="rgba(0,0,0,.12)" />
      <rect x="24" y="12" width="62" height="80" rx="10" fill="#FFFFFF" stroke="#D9CCF5" strokeWidth="2" />
      <rect x="40" y="6" width="30" height="13" rx="5" fill="#9F7AEA" />
      <circle cx="55" cy="12" r="2.6" fill="#E9E1FB" />
      {[32, 50, 68].map((y, i) => (
        <g key={y}>
          <rect x="33" y={y - 5} width="11" height="11" rx="3.5" fill={i < 2 ? '#86E0B0' : '#EFE9FB'} />
          {i < 2 && <path d={`M35.5 ${y + .5}l2.6 2.6 4-4.8`} stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="49" y={y - 3} width={i === 1 ? 22 : 28} height="5" rx="2.5" fill="#D9CCF5" />
        </g>
      ))}
      <g transform="translate(74 70) rotate(-25)"><rect x="-13" y="-2.2" width="26" height="4.4" rx="2.2" fill="#2B2F35" /><rect x="-17" y="-7" width="5" height="14" rx="2" fill="#15171A" /><rect x="12" y="-7" width="5" height="14" rx="2" fill="#15171A" /></g>
    </svg>
  )
}

function PlanView({ plan, ctx, back }) {
  const { entries, active, setActive, setPlans, runs, setRuns, p, custom } = ctx
  const [run, setRun] = useState(null)
  const [picking, setPicking] = useState(false)
  const [summary, setSummary] = useState(null)
  const [sure, setSure] = useState(false)
  const mine = active?.planId === plan.id
  useEffect(() => { if (!mine && !summary) setActive({ planId: plan.id, start: Date.now(), ids: [] }) }, [mine, summary])
  const ids = mine ? active.ids : []
  const addId = id => setActive(a => ({ ...a, ids: [...a.ids, id] }))
  const sess = entries.filter(e => ids.includes(e.id))
  const all = allEx(custom)
  const setItems = f => setPlans(ps => ps.map(x => x.id === plan.id ? { ...x, items: f(x.items) } : x))

  if (summary) return <PlanDone s={summary} onClose={() => { setSummary(null); back() }} />
  if (run?.kind === 'ex') return <Exercise ex={run.ex} {...ctx} onSet={addId} other={() => setRun(null)} finish={() => setRun(null)} />
  if (run?.kind === 'bike') return <Bike {...ctx} onSaved={addId} done={() => setRun(null)} />

  const finish = () => {
    const w = p.weight, before = entries.filter(e => !ids.includes(e.id))
    const ring = (list, t) => { const f = L.form(list, t, w); return { lvl: f.lvl, v: f.lvl + f.progress } }
    const s0 = ring(before, 'set'), s1 = ring(entries, 'set'), c0 = ring(before, 'bike'), c1 = ring(entries, 'bike')
    const sets = sess.filter(e => e.type === 'set')
    const data = {
      name: plan.name,
      kcal: sess.reduce((a, e) => a + (e.kcal || 0), 0),
      sets: sets.length,
      volume: Math.round(sets.reduce((a, e) => a + (e.mode === 'body' || e.unit ? 0 : e.reps * e.lifted), 0)),
      bikeMin: sess.filter(e => e.type === 'bike').reduce((a, e) => a + e.minutes, 0),
      minutes: Math.max(1, Math.round((Date.now() - active.start) / 60000)),
      strength: { gain: (s1.v - s0.v) * 100, from: s0.lvl, to: s1.lvl },
      cardio: { gain: (c1.v - c0.v) * 100, from: c0.lvl, to: c1.lvl },
      focus: L.focus(entries).days - L.focus(before).days,
    }
    const prev = [...runs].reverse().find(r => r.planId === plan.id)
    data.vsVolume = prev?.volume ? (data.volume / prev.volume - 1) * 100 : null
    data.vsKcal = prev?.kcal ? (data.kcal / prev.kcal - 1) * 100 : null
    data.first = !prev
    setRuns(rs => [...rs, { planId: plan.id, date: L.todayKey(), kcal: data.kcal, volume: data.volume, sets: data.sets, minutes: data.minutes }])
    setActive(null)
    setSummary(data)
    ctx.notify({ title: `Достижение: «${plan.name}» 🏆`, text: `Комплекс выполнен · ≈${fmt(data.kcal)} ккал`, c1: '#C9B0FF', c2: '#9F7AEA', Icon: () => <IconCheckBold /> })
  }

  return (
    <>
      <BackRow title={plan.name} onBack={back} />
      <div className="plan-items">
        {plan.items.map(it => {
          const ex = it.kind === 'ex' && all.find(x => x.id === it.exId)
          if (it.kind === 'ex' && !ex) return null
          const done = it.kind === 'bike' ? sess.filter(e => e.type === 'bike') : sess.filter(e => e.type === 'set' && e.exId === it.exId)
          const note = !done.length ? 'не начато'
            : it.kind === 'bike' ? `${done.reduce((a, e) => a + e.minutes, 0)} мин · ≈${done.reduce((a, e) => a + e.kcal, 0)} ккал`
              : `${done.length} ${done.length === 1 ? 'подход' : done.length < 5 ? 'подхода' : 'подходов'} · ${done.map(setText).join(', ')}`
          return (
            <div key={it.id} className={'plan-item' + (done.length ? ' done' : '')}>
              <button className="pi-main" onClick={() => setRun(it.kind === 'bike' ? { kind: 'bike' } : { kind: 'ex', ex })}>
                <span className="pi-art">{it.kind === 'bike' ? <BikeArt /> : <Figure pose={ex.pose} size={56} />}</span>
                <span className="pi-text"><b>{it.kind === 'bike' ? 'Велотренажёр' : ex.name}</b><span>{note}</span></span>
                <span className="pi-check">{done.length ? '✓' : '›'}</span>
              </button>
              {!done.length && <button className="del" onClick={() => setItems(items => items.filter(x => x.id !== it.id))} aria-label="Убрать">✕</button>}
            </div>
          )
        })}
        {!plan.items.length && <div className="mini dark">Пока пусто — добавь упражнения.</div>}
      </div>
      <button className="link-btn" onClick={() => setPicking(true)}>+ Добавить упражнение</button>
      <button className="main-btn" disabled={!sess.length} onClick={finish}>Комплекс выполнен</button>
      <button className="ghost-btn danger" onClick={() => {
        if (!sure) return setSure(true)
        setPlans(ps => ps.filter(x => x.id !== plan.id)); if (mine) setActive(null); back()
      }}>{sure ? 'Точно удалить комплекс?' : 'Удалить комплекс'}</button>
      {picking && <Sheet title="Добавить" onClose={() => setPicking(false)}>
        <PickRow label="Велотренажёр" on={plan.items.some(x => x.kind === 'bike')} art={<BikeArt />}
          onPick={() => setItems(items => items.some(x => x.kind === 'bike') ? items : [...items, { id: uid(), kind: 'bike' }])} />
        {[...CATS.map(c => [c[1], c[2]]), ['Мои', custom]].filter(([, l]) => l.length).map(([t, l]) => (
          <div key={t}>
            <h2>{t}</h2>
            {l.map(x => <PickRow key={x.id} label={x.name} on={plan.items.some(i => i.exId === x.id)} art={<Figure pose={x.pose} size={44} />}
              onPick={() => setItems(items => items.some(i => i.exId === x.id) ? items.filter(i => i.exId !== x.id) : [...items, { id: uid(), kind: 'ex', exId: x.id }])} />)}
          </div>
        ))}
        <button className="main-btn" onClick={() => setPicking(false)}>Готово</button>
      </Sheet>}
    </>
  )
}

const PickRow = ({ label, on, art, onPick }) => (
  <button className={'pick-row' + (on ? ' on' : '')} onClick={onPick}>
    <span className="pick-art">{art}</span><b>{label}</b><span className="pick-mark">{on ? '✓' : '+'}</span>
  </button>
)

function PlanDone({ s, onClose }) {
  const pct = v => `${v > 0 ? '+' : ''}${fmt1(Math.round(v * 10) / 10)}%`
  const dark = document.querySelector('.app.dark') !== null
  return createPortal(
    <div className={'glass' + (dark ? ' dark' : '')} onClick={onClose}>
      <div className="glass-card" onClick={e => e.stopPropagation()}>
        <Check />
        <div className="g-title">Молодец!</div>
        <div className="g-sub">Комплекс «{s.name}» выполнен</div>
        <div className="g-grid">
          <div><b>≈{fmt(s.kcal)}</b><span>ккал сжёг</span></div>
          <div><b>{s.minutes}</b><span>минут</span></div>
          {s.sets > 0 && <div><b>{s.sets}</b><span>подходов</span></div>}
          {s.volume > 0 && <div><b>{fmt(s.volume)}</b><span>кг поднял</span></div>}
          {s.bikeMin > 0 && <div><b>{s.bikeMin}</b><span>мин вело</span></div>}
        </div>
        <div className="g-rows">
          {s.strength.gain > 0.05 && <div><span>Силовая</span><b className="g-pink">{pct(s.strength.gain)} к кольцу{s.strength.to > s.strength.from ? ` · уровень ${s.strength.from} → ${s.strength.to}` : ''}</b></div>}
          {s.cardio.gain > 0.05 && <div><span>Кардио</span><b className="g-teal">{pct(s.cardio.gain)} к кольцу{s.cardio.to > s.cardio.from ? ` · уровень ${s.cardio.from} → ${s.cardio.to}` : ''}</b></div>}
          {s.focus > 0 && <div><span>Фокус</span><b className="g-violet">+1 тренировочный день</b></div>}
          {s.first ? <div><span>Сравнение</span><b>первый раз — в следующий раз сравню</b></div> : <>
            {s.vsVolume !== null && <div><span>Объём к прошлому разу</span><b className={s.vsVolume >= 0 ? 'g-green' : 'g-pink'}>{pct(s.vsVolume)}</b></div>}
            {s.vsKcal !== null && <div><span>Ккал к прошлому разу</span><b className={s.vsKcal >= 0 ? 'g-green' : 'g-pink'}>{pct(s.vsKcal)}</b></div>}
          </>}
        </div>
        <button className="main-btn" onClick={onClose}>Готово</button>
      </div>
    </div>,
    document.body
  )
}

function Strength({ p, setProfile, add, remove, today, entries, custom, setCustom, done }) {
  const [filter, setFilter] = useState('db')
  const [finder, setFinder] = useState(false)
  const [ex, setEx] = useState(null)
  const [sessionIds, setSessionIds] = useState([])
  const [finished, setFinished] = useState(null)
  const [adding, setAdding] = useState(false)

  const finish = () => {
    const total = sumBy(today.filter(e => sessionIds.includes(e.id)), 'kcal')
    if (total > 0) setFinished(total); else done()
  }

  if (finished) return (
    <div className="card result">
      <Check />
      <div className="r1">Силовая засчитана.</div>
      <div className="r2">Всего примерно {finished} ккал.</div>
      <button className="main-btn" onClick={done}>Готово</button>
    </div>
  )

  if (ex) return <Exercise ex={ex} {...{ p, setProfile, add, remove, today, entries }}
    onSet={id => setSessionIds(s => [...s, id])} other={() => setEx(null)} finish={finish} />

  const cats = [...CATS, ...(custom.length ? [['own', 'Мои', custom]] : [])]
  const list = (cats.find(c => c[0] === filter) || cats[0])[2]
  return (
    <>
      <BackRow title="Силовая" onBack={sessionIds.length ? finish : done} />
      <div className={'seg-cats' + (cats.length > 5 ? ' many' : '')} style={{ '--n': cats.length, '--i': Math.max(0, cats.findIndex(c => c[0] === filter)) }}>
        <i className="seg-thumb" />
        {cats.map(([id, label]) => (
          <button key={id} className={(cats.find(c => c[0] === filter) || cats[0])[0] === id ? 'on' : ''} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>
      <div className="ex-tools">
        <button className="link-btn" onClick={() => setAdding(true)}>+ Своё упражнение</button>
        <button className="find-btn" onClick={() => setFinder(true)}><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></svg>На мышцу</button>
      </div>
      <div className="ex-grid">
        {list.map(x => (
          <button key={x.id} className="ex-card" onClick={() => setEx(x)}>
            <span className="ex-pic"><Figure pose={x.pose} size={104} /></span>
            <span className="ex-name">{x.name}</span>
            <small className="ex-grp">{groupOf(x.id)}</small>
          </button>
        ))}
      </div>
      {finder && <MuscleFinder custom={custom} onClose={() => setFinder(false)} onPick={x => { setFinder(false); setEx(x) }} />}
      {adding && <CustomEx onClose={() => setAdding(false)} onSave={x => { setCustom(c => [...c, x]); setFilter('own'); setAdding(false) }} />}
    </>
  )
}

const GEAR = [['all', 'Всё'], ['db', 'Гантели'], ['bar', 'Гриф'], ['none', 'Без снаряжения']]
const gearOf = x => x.mode === 'one' || x.mode === 'pair' ? 'db' : x.mode === 'bar' ? 'bar' : x.mode === 'body' ? 'none' : 'other'

// pick a muscle → every exercise that trains it, main ones first; optional gear filter
function MuscleFinder({ custom, onClose, onPick }) {
  const list = allEx(custom)
  const muscles = Object.keys(MUSCLE_INFO).filter(k => list.some(x => EX_MUSCLES[x.id]?.p.includes(k)))
  const [m, setM] = useState(null)
  const [gear, setGear] = useState('all')
  const [zone, setZone] = useState(null)  // part of the chest / shoulder, e.g. upper chest
  const zr = (x, z) => EX_ZONES[x.id]?.main.includes(z) ? 2 : EX_ZONES[x.id]?.second.includes(z) ? 1 : 0
  const found = m ? list.filter(x => EX_MUSCLES[x.id] && (zone ? zr(x, zone) : EX_MUSCLES[x.id].p.includes(m) || EX_MUSCLES[x.id].s.includes(m)))
    .filter(x => gear === 'all' || gearOf(x) === gear)
    .sort((a, b) => zone ? zr(b, zone) - zr(a, zone) : EX_MUSCLES[b.id].p.includes(m) - EX_MUSCLES[a.id].p.includes(m)) : []
  return (
    <Sheet onClose={onClose} title="Что качаем?">
      <MusclePick value={m} allowed={muscles} onPick={k => { setM(k); setZone(null) }} />
      {m && ZONES[m] && <div className="mf-zones">
        <button className={!zone ? 'on' : ''} onClick={() => setZone(null)}>{m === 'chest' ? 'Вся грудь' : 'Всё плечо'}</button>
        {ZONES[m].map(([z, , , title]) => (
          <button key={z} className={zone === z ? 'on' : ''} style={{ '--zc': ZONE_COLOR[z] }} onClick={() => setZone(z)}><i />{title}</button>
        ))}
      </div>}
      {m && <>
        <div className="mf-gear">{GEAR.map(([g, t]) => <button key={g} className={gear === g ? 'on' : ''} onClick={() => setGear(g)}>{t}</button>)}</div>
        <div className="mf-list">
          {found.length ? found.map(x => (
            <button key={x.id} className="mf-row" onClick={() => onPick(x)}>
              <span className="mf-pic"><Figure pose={x.pose} size={52} /></span>
              <span className="mf-name">{x.name}<small>{zone ? (zr(x, zone) === 2 ? 'основная нагрузка' : 'немного') : EX_MUSCLES[x.id].p.includes(m) ? 'главная мышца' : 'помогает'} · {{ db: 'гантели', bar: 'гриф', none: 'свой вес', other: 'другое' }[gearOf(x)]}</small></span>
              <span className={'mf-dot' + ((zone ? zr(x, zone) === 2 : EX_MUSCLES[x.id].p.includes(m)) ? ' p' : '')} style={zone ? { background: ZONE_COLOR[zone], opacity: zr(x, zone) === 2 ? 1 : 0.4 } : null} />
            </button>
          )) : <div className="mf-none">С таким снаряжением нет — выбери «Всё».</div>}
        </div>
      </>}
      {!m && <div className="mf-none">Нажми на мышцу или её название — покажу упражнения.</div>}
    </Sheet>
  )
}

function CustomEx({ onSave, onClose }) {
  const [name, setName] = useState('')
  const [kg, setKg] = useState('')
  const [compound, setCompound] = useState(true)
  return (
    <Sheet onClose={onClose} title="Своё упражнение">
      <input className="field" placeholder="Название" value={name} onChange={e => setName(e.target.value)} />
      <input className="field" inputMode="decimal" placeholder="Вес, кг (0 — вес тела)" value={kg} onChange={e => setKg(e.target.value)} />
      <div className="seg">
        <button className={compound ? 'on' : ''} onClick={() => setCompound(true)}>Базовое</button>
        <button className={!compound ? 'on' : ''} onClick={() => setCompound(false)}>Изолирующее</button>
      </div>
      <button className="main-btn" disabled={!name.trim()} onClick={() => onSave({
        id: 'c' + uid(), name: name.trim(), kg: num(kg), mode: num(kg) ? 'own' : 'body', compound, pose: compound ? 'dbSquat' : 'curl',
      })}>Сохранить</button>
    </Sheet>
  )
}

function Exercise({ ex, p, setProfile, add, remove, today, entries, onSet, other, finish }) {
  const invKey = ex.mode === 'bar' ? 'bar' : ex.mode === 'one' || ex.mode === 'pair' ? 'dumbbell' : null
  const [kg, setKg] = useState(String(invKey ? p[invKey] : ex.kg || 0).replace('.', ','))
  const [reps, setReps] = useState(ex.unit === 'сек' ? 30 : 10)
  const [own, setOwn] = useState('')
  const [count, setCount] = useState(1)
  const [result, setResult] = useState(null)
  const pick = usePicker(SET_LINES)
  const w = num(kg)
  const lifted = ex.mode === 'body' ? Math.round(p.weight * (ex.load ?? 1) * 10) / 10 : L.liftedKg(ex.mode, w, p.weight)
  const secs = ex.unit === 'сек'
  const r = own ? num(own) : reps
  const sets = today.filter(e => e.type === 'set' && e.exId === ex.id)
  // last time → today's target (one more rep, or heavier at 15)
  const last = useMemo(() => L.lastBest(entries, ex.id, L.todayKey()), [entries, ex.id])
  const perKg = l => ex.mode === 'pair' ? l / 2 : l  // the weight you pick up (one dumbbell of the pair)
  const target = last && L.nextTarget(last, ex.mode === 'pair' ? 5 : ex.mode === 'one' || ex.mode === 'bar' ? 2.5 : 0)
  const applyTarget = () => { if (ex.mode !== 'body' && ex.mode !== 'own') setKg(fmt1(perKg(target.lifted))); if ([6, 8, 10, 12, 15].includes(target.reps) && !secs) { setReps(target.reps); setOwn('') } else setOwn(String(target.reps)) }

  const step = d => setKg(fmt1(Math.max(0, w + d)))
  const submit = () => {
    if (invKey && w !== p[invKey]) setProfile({ ...p, [invKey]: w })
    const eff = secs ? r / 3 : r // ~3 s of holding ≈ one rep of work
    const made = Array.from({ length: count }, () => ({ id: uid(), type: 'set', exId: ex.id, name: ex.name, reps: r, lifted, compound: ex.compound, mode: ex.mode, ...(secs ? { unit: 'сек' } : {}), kcal: ex.met ? Math.round((ex.met - 1) * L.bmr(p) / 1440 * r / 60) : L.setKcal(eff, lifted, p.weight, ex.compound) }))  // timed cardio: net MET burn
    const change = levelChange('Силовая масса', [...entries, ...made.slice(0, -1).map(e => ({ date: L.todayKey(), ...e }))], made[made.length - 1], p)
    made.forEach(e => { add(e); onSet(e.id) })
    setResult({ kcal: made.reduce((a, e) => a + e.kcal, 0), count, line: pick(), change, up: L.beats(made[0], last) })
    setCount(1)
  }

  const caption = { one: 'одна гантель', pair: `пара, вместе ${fmt1(w * 2)} кг`, bar: 'вес штанги', own: 'вес', body: 'вес тела' }[ex.mode]

  return (
    <>
      <BackRow title={ex.name} onBack={other} />
      <div className="card ex-head">
        <Figure pose={ex.pose} size={170} />
        <div className="ex-tags"><span>{{ one: 'одна гантель', pair: 'две гантели', bar: 'штанга', own: 'свой вес', body: 'вес тела' }[ex.mode]}</span><span>{ex.compound ? 'базовое' : 'изолирующее'}</span></div>
        {sets.length > 0 && <div className="set-chips">{sets.map((s, i) => (
          <span key={s.id} className="set-chip"><i>{i + 1}</i>{setText(s)}<button onClick={() => remove(s.id)} aria-label="Удалить подход">✕</button></span>
        ))}</div>}
      </div>
      <MuscleCard exId={ex.id} name={ex.name} />
      {last && !result && <div className="card prog">
        <div className="prog-row"><span>В прошлый раз · {new Date(last.date + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>
          <b>{ex.mode === 'body' ? '' : `${fmt1(perKg(last.lifted))} кг × `}{last.reps}{last.secs ? ' сек' : ''}</b></div>
        <div className="prog-row goal"><span>Сегодня попробуй</span>
          <b>{ex.mode === 'body' ? '' : `${fmt1(perKg(target.lifted))} кг × `}{target.reps}{last.secs ? ' сек' : ''}</b></div>
        {sets.some(s => L.beats(s, last)) ? <div className="prog-up">📈 Уже больше, чем в прошлый раз</div>
          : <button className="ghost-btn prog-set" onClick={applyTarget}>Поставить цель</button>}
      </div>}
      {result ? (
        <div className="card result">
          <Check />
          <div className="r1">Отлично. Достаточно.</div>
          {result.up && <div className="prog-up">📈 Прогресс: больше, чем в прошлый раз</div>}
          <div className="r2">Вы потеряли примерно {result.kcal} ккал.</div>
          <div className="r2">{result.count > 1 ? `Засчитано подходов: ${result.count}.` : 'Подход засчитан.'}</div>
          <div className="r3">{result.line}</div>
          <LevelLine change={result.change} />
          <button className="main-btn" onClick={() => setResult(null)}>Ещё подход</button>
          <div className="row2">
            <button className="ghost-btn" onClick={other}>Другое упражнение</button>
            <button className="ghost-btn" onClick={finish}>Закончить</button>
          </div>
        </div>
      ) : (
        <>
          {ex.mode !== 'body' && <div className="card ex-block">
            <div className="ex-label">Вес</div>
            <div className="weight">
              <button className="round-btn big orange" onClick={() => step(-2.5)}>−2.5</button>
              <input className="weight-in" inputMode="decimal" value={kg} onChange={e => setKg(e.target.value)} />
              <button className="round-btn big orange" onClick={() => step(2.5)}>+2.5</button>
            </div>
            <div className="caption">{caption}</div>
          </div>}
          {ex.mode === 'body' && <div className="caption body-cap">свой вес · работаешь примерно с {fmt1(lifted)} кг</div>}
          <div className="card ex-block">
            <div className="ex-label">{secs ? 'Секунды' : 'Повторения'}</div>
            <div className="grid3">
              {(secs ? [20, 30, 45, 60, 90] : [6, 8, 10, 12, 15]).map(n => <button key={n} className={'pill' + (!own && reps === n ? ' sel green' : '')} onClick={() => { setReps(n); setOwn('') }}>{n}</button>)}
              <input className="pill input" inputMode="numeric" placeholder="своё" value={own} onChange={e => setOwn(e.target.value.replace(/\D/g, ''))} />
            </div>
          </div>
          <div className="card ex-block">
            <div className="ex-label">Подходы</div>
            <div className="weight">
              <button className="round-btn big orange" onClick={() => setCount(c => Math.max(1, c - 1))} aria-label="Меньше подходов">−</button>
              <div className="weight-in sets-n">{count}</div>
              <button className="round-btn big orange" onClick={() => setCount(c => Math.min(10, c + 1))} aria-label="Больше подходов">+</button>
            </div>
            <div className="caption">{count === 1 ? 'один подход' : `${count} одинаковых подхода — запишу все сразу`.replace('подхода', count > 4 ? 'подходов' : 'подхода')}</div>
          </div>
          <button className="main-btn" disabled={!r || (ex.mode !== 'body' && !w)} onClick={submit}>{count > 1 ? `Засчитать ${count} подход${count > 4 ? 'ов' : 'а'}` : 'Засчитать подход'}</button>
        </>
      )}
    </>
  )
}

/* ---------- Еда ---------- */
// honest weight: readings jump with water, the trend line is what is really happening; profile weight follows the trend
function WeightRow({ entries, p, add, remove, setProfile }) {
  const [open, setOpen] = useState(false)
  const [val, setVal] = useState('')
  const pts = L.weightTrend(entries)
  const last = pts[pts.length - 1]
  const weekAgo = [...pts].reverse().find(x => Date.parse(last?.date) - Date.parse(x.date) >= 6 * 864e5)
  const chk = L.weightCheck(entries, p)
  const save = () => {
    const v = num(val); if (!(v > 25 && v < 300)) return
    const next = [...entries, { type: 'weight', value: v, date: L.todayKey() }]
    add({ type: 'weight', value: v }); setVal('')
    const t = L.weightTrend(next).pop().trend
    setProfile(pp => ({ ...pp, weight: t }))
  }
  const W = 300, H = 70, ws = pts.flatMap(x => [x.w, x.trend]), lo = Math.min(...ws) - .3, hi = Math.max(...ws) + .3
  const X = i => pts.length < 2 ? W / 2 : 8 + i * (W - 16) / (pts.length - 1), Y = v => H - 6 - (v - lo) / (hi - lo || 1) * (H - 12)
  return (
    <div className={'week-row wt-row' + (open ? ' open' : '')}>
      <button className="wt-head" onClick={() => setOpen(o => !o)}>
        <span>Вес</span><b>{last ? `${fmt1(last.trend)} кг` : 'добавь'}</b>
        {weekAgo && <small className={last.trend <= weekAgo.trend ? 'down' : 'up'}>{last.trend <= weekAgo.trend ? '↓' : '↑'}{fmt1(Math.abs(last.trend - weekAgo.trend))} за неделю</small>}
      </button>
      {open && <div className="wt-body">
        {pts.length > 0 && <svg viewBox={`0 0 ${W} ${H}`} className="wt-chart">
          <polyline points={pts.map((x, i) => `${X(i)},${Y(x.trend)}`).join(' ')} />
          {pts.map((x, i) => <circle key={x.date} cx={X(i)} cy={Y(x.w)} r="3" />)}
        </svg>}
        <small>Точки — весы, линия — «честный» вес: он не прыгает от воды, соли и цикла. По нему и подстраивается профиль.</small>
        <div className="wt-add"><input inputMode="decimal" placeholder="вес утром, кг" value={val} onChange={e => setVal(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))} /><button onClick={save} disabled={!val}>Записать</button></div>
        {chk && chk.offset != null && <small className="wt-chk">За {chk.span} дн. по калориям должно было быть {chk.predicted > 0 ? '+' : ''}{fmt1(chk.predicted)} кг, по весам {chk.actual > 0 ? '+' : ''}{fmt1(chk.actual)} кг. {Math.abs(chk.offset) < 100 ? 'Подсчёт точный.' : chk.offset > 0 ? `Ты тратишь ≈${fmt(chk.offset)} ккал/день больше, чем считает приложение.` : `Ты тратишь ≈${fmt(-chk.offset)} ккал/день меньше расчёта — ешь чуть меньше или добавь кардио.`}</small>}
        {chk && chk.offset == null && <small className="wt-chk">Через 2 недели взвешиваний и записанной еды скажу, насколько точно приложение считает твой расход.</small>}
        {[...entries].filter(e => e.type === 'weight').slice(-4).reverse().map(e => <div key={e.id} className="wt-item"><span>{e.date.slice(8)}.{e.date.slice(5, 7)}</span><b>{fmt1(e.value)} кг</b><button onClick={() => remove(e.id)} aria-label="Удалить">✕</button></div>)}
      </div>}
    </div>
  )
}

// quiet weekly view: one bad day inside a good week still nets a loss
function WeekRow({ entries, p }) {
  const [open, setOpen] = useState(false)
  const w = L.weekBalance(entries, p, L.todayKey())
  if (p.week > 0) {
    const u = L.weekUsed(entries, L.todayKey()), left = p.week - u.eaten
    return (
      <button className={'week-row' + (left >= 0 ? ' ok' : ' bad')} onClick={() => setOpen(o => !o)}>
        <span>Неделя</span><b>{fmt(u.eaten)} / {fmt(p.week)}</b>
        <small>{left >= 0 ? `осталось ${fmt(left)} ккал на ${u.daysLeft} ${plural(u.daysLeft, 'день', 'дня', 'дней')} — ≈${fmt(left / u.daysLeft)} в день` : `перебор ${fmt(-left)} ккал — раздели его на оставшиеся дни или сожги в «Балансе дня»`}</small>
        {open && w.days > 0 && <small>Баланс за 7 дней: {w.deficit > 0 ? '−' : '+'}{fmt(Math.abs(w.deficit))} ккал (≈{w.deficit > 0 ? '−' : '+'}{fmt(Math.abs(w.fatG))} г жира).</small>}
      </button>
    )
  }
  if (!w.days) return null
  return (
    <button className={'week-row' + (w.deficit > 0 ? ' ok' : ' bad')} onClick={() => setOpen(o => !o)}>
      <span>Неделя</span><b>{w.deficit > 0 ? '−' : '+'}{fmt(Math.abs(w.deficit))} ккал</b>
      {open && <small>За {w.days} {plural(w.days, 'день', 'дня', 'дней')} с едой: {w.deficit > 0 ? `≈ −${fmt(w.fatG)} г жира. Один плохой день не перечёркивает неделю — смотри на сумму.` : `в плюсе ≈ ${fmt(-w.fatG)} г. Пара дней с минусом 500 вернут всё назад.`}</small>}
    </button>
  )
}

function Food({ p, today, entries, add, remove, setProfile }) {
  const [mode, setMode] = useState('kcal')
  const [val, setVal] = useState('')
  const kcal = sumBy(today.filter(e => e.type === 'kcal'), 'value')
  const protein = sumBy(today.filter(e => e.type === 'protein'), 'value')
  const goal = L.proteinGoal(p)
  const left = goal - protein
  const shown = useCountUp(protein)
  const quick = mode === 'kcal' ? [100, 250, 500] : [10, 20, 30]

  const press = k => setVal(v => {
    if (k === '⌫') return v.slice(0, -1)
    if (k === ',' && (v.includes(',') || !v)) return v
    return v.length < 6 ? v + k : v
  })
  const save = () => { if (num(val) > 0) { add({ type: mode, value: num(val) }); setVal('') } }
  const items = today.filter(e => e.type === 'kcal' || e.type === 'protein').reverse()

  return (
    <>
      <div className={'hero' + (left <= 0 ? ' green' : '')}>
        <div className="big">{fmt(shown)} <small>г белка</small></div>
        <div className="word">{left > 0 ? `ещё ${fmt(left)} г белка` : 'белок закрыт'}</div>
        <Runner progress={protein / goal} light />
        <div className="mini">сегодня {fmt(kcal)} ккал · {L.muscleToday(L.dayTotals(today, p), p).text.toLowerCase()}</div>
      </div>
      <div className="seg big">
        <button className={mode === 'kcal' ? 'on' : ''} onClick={() => { setMode('kcal'); setVal('') }}>Ккал</button>
        <button className={mode === 'protein' ? 'on' : ''} onClick={() => { setMode('protein'); setVal('') }}>Белок</button>
      </div>
      <div className="display">{val || '0'} <small>{mode === 'kcal' ? 'ккал' : 'г'}</small></div>
      <div className="grid3">
        {quick.map(q => <button key={q} className="pill sel orange" onClick={() => setVal(v => fmt1(num(v) + q))}>+{q}</button>)}
      </div>
      <div className="pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map(k => <button key={k} onClick={() => press(k)}>{k}</button>)}
      </div>
      <button className="main-btn" disabled={!num(val)} onClick={save}>Записать</button>
      <List items={items} remove={remove} render={e => <b>{e.type === 'kcal' ? `${fmt1(e.value)} ккал` : `${fmt1(e.value)} г белка`}</b>} />
      <WeightRow entries={entries} p={p} add={add} remove={remove} setProfile={setProfile} />
      <WeekRow entries={entries} p={p} />
      <WeekEaten entries={entries} />
      {!__HER__ && <ShopList />}
    </>
  )
}

const DOW = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
function WeekEaten({ entries }) {
  const [start, setStart] = usePersist('fit.weekStart', 0)
  const [back, setBack] = useState(0)
  const w = L.weekEaten(entries, L.todayKey(), start, back)
  const max = Math.max(1, ...w.days.map(x => x.kcal))
  const label = k => { const [, m, d] = k.split('-'); return `${+d}.${m}` }
  return (
    <div className="card we">
      <div className="we-h">
        <button className="we-arrow" onClick={() => setBack(b => b + 1)} aria-label="Неделя раньше">‹</button>
        <div><b>Съедено за неделю</b><small>{label(w.days[0].date)} – {label(w.days[6].date)}</small></div>
        <button className="we-arrow" disabled={!back} onClick={() => setBack(b => b - 1)} aria-label="Неделя позже">›</button>
      </div>
      <div className="we-big">{fmt(w.kcal)} <small>ккал</small></div>
      <div className="mini">белок {fmt(w.protein)} г{w.filled ? ` · в среднем ${fmt(w.kcal / w.filled)} ккал в день` : ''}</div>
      <div className="we-bars">{w.days.map(x => (
        <div key={x.date} className={'we-day' + (x.future ? ' future' : '')}>
          <small>{x.kcal ? fmt(x.kcal) : x.future ? '' : '—'}</small>
          <i style={{ height: `${Math.round(x.kcal / max * 100)}%` }} />
          <span>{DOW[(start + w.days.indexOf(x)) % 7]}</span>
        </div>))}</div>
      <div className="we-start"><small>Неделя с</small>{DOW.map((n, i) => <button key={n} className={start === i ? 'on' : ''} onClick={() => { setStart(i); setBack(0) }}>{n}</button>)}</div>
    </div>
  )
}

// folded reminder: what to buy for cutting (lots of protein, few kcal)
const SHOP = [['Тунец в собственном соку, банка 130 г', '30 г белка · 130 ккал'], ['Skyr 400 г', '44 г · 250 ккал'], ['Творог обезжиренный (tvaroh) 250 г', '30 г · 160 ккал'],
  ['Куриная грудка 200 г', '46 г · 220 ккал'], ['Протеин (whey), порция 30 г', '24 г · 120 ккал'], ['Протеиновый пудинг Lidl 200 г', '20 г · 150 ккал'], ['Яйца, 3 шт', '19 г · 230 ккал']]
function ShopList() {
  const [open, setOpen] = useState(false)
  return (
    <div className={'card fold' + (open ? ' open' : '')}>
      <button className="fold-h" onClick={() => setOpen(o => !o)} aria-expanded={open}><b>🛒 Что купить для сушки</b><span /><i>›</i></button>
      {open && <>{SHOP.map(([n, v]) => <div key={n} className="shop-row"><span>{n}</span><small>{v}</small></div>)}
        <small className="shop-note">Цель: 170–180 г белка в день.</small></>}
    </div>
  )
}

/* ---------- Фитнес ---------- */
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c }

const EX_NAMES = Object.fromEntries(CATS.flatMap(c => c[2]).map(x => [x.id, x.name]))

// creatine is a slow stack, not a boost: show the store and what a full store gives (Rawson & Volek 2003: +8% strength, +14% reps vs placebo with training)
function CreatineCard({ entries }) {
  const sat = L.creatineSat(entries, L.todayKey())
  const [open, setOpen] = useState(false)
  if (!sat) return null
  return (
    <div className={'db-cr' + (open ? ' open' : '')}>
      <button className="db-cr-h" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <b>Креатин</b><span className="db-cr-mini"><i style={{ width: sat + '%' }} /></span><span>{sat}%</span><i className="db-cr-chev">›</i>
      </button>
      {open && <>
      <div className="db-cr-fx">
        <div><b>+{fmt1(8 * sat / 100)}%</b>к силе</div>
        <div><b>+{fmt1(14 * sat / 100)}%</b>к повторам</div>
        <div><b>{sat >= 100 ? 'полный' : `≈${Math.ceil((100 - sat) / 100 * 24)} дн.`}</b>{sat >= 100 ? 'бак' : 'до полного'}</div>
      </div>
      <small>Креатин копит энергию в мышцах для коротких тяжёлых усилий. В исследованиях с силовыми при полном запасе сила росла на ~8%, а повторы на ~14% больше, чем без него. Чем выше запас — тем ближе к этому.</small>
      </>}
    </div>
  )
}

// what to do today, from the last week
// enough for today (several muscles hard, or lots of sets, or a long ride + sets) → recovery tips instead of more work
const RECOVER = [
  ['🛁', 'Тёплый душ или ванна 10–15 минут', 'мышцы расслабляются, крепатура мягче'],
  ['🚿', 'В конце 30–60 секунд прохладной воды', 'снимает «гудение» в мышцах'],
  ['🧘', 'Растяжка 5–10 минут', 'спокойно, без боли, тех мышц, что качал'],
  ['🚶', 'Неспешная прогулка 15–20 минут', 'кровь разгоняется — восстановление быстрее'],
  ['💧', '2–3 стакана воды', 'после пота и креатина вода нужна больше'],
]
// morning plan: picked from the last days only (stays the same all day), today's sets tick items off
function DayPlan({ entries, setTab }) {
  const today = L.todayKey()
  const a = todayPlan(entries.filter(e => e.date < today), today, EX_NAMES)
  if (!a.todo.length) return null
  const done = {}
  for (const e of entries) if (e.date === today && e.type === 'set' && EX_MUSCLES[e.exId]) for (const k of EX_MUSCLES[e.exId].p) done[k] = (done[k] || 0) + 1
  const small = t => ['abs', 'forearms', 'calves'].includes(t.k)
  return (
    <button className="card day-plan" onClick={() => setTab('train')}>
      <div className="dp-h"><b>Сегодня лучше</b><span>чтобы за неделю всё тело росло ровно</span></div>
      {a.todo.map(t => {
        const need = small(t) ? 2 : 3, ok = (done[t.k] || 0) >= need
        return <div key={t.k} className={'dp-row' + (ok ? ' ok' : '')}>
          <i>{ok ? '✓' : '•'}</i>
          <span><b>{t.name.replace(/ \(.*\)/, '')}{t.zone ? ` · ${t.zone}` : ''}</b>{small(t) ? ' — немного' : ''}<small>{need}–{need + 1} подхода{t.ex ? ` · ${t.ex.toLowerCase()}` : ''}</small></span>
        </div>
      })}
      {a.rest.length > 0 && <div className="dp-rest">Отдыхают: {a.rest.map(r => r.name.replace(/ \(.*\)/, '').toLowerCase()).join(', ')}</div>}
    </button>
  )
}

function Advice({ entries, p }) {
  const today = L.todayKey()
  const list = entries.filter(e => e.date === today)
  const dm = dayMuscles(list, [], L.rideLoad)
  const hard = dm.rows.filter(r => r.sets >= 5)
  const sets = list.filter(e => e.type === 'set').length
  const tired = hard.length >= 3 || sets >= 18 || (dm.cardio >= 260 && sets >= 8)
  const a = todayPlan(entries, today, EX_NAMES)
  a.todo = a.todo.filter(t => !hard.some(h => h.k === t.k))  // already worked hard today
  const [open, setOpen] = useState(false)
  if (tired) {
    const left = p ? L.proteinGoal(p) - L.dayTotals(list, p).protein : 0
    return (
      <div className={'db-todo fold rest' + (open ? ' open' : '')}>
        <button className="fold-h" onClick={() => setOpen(o => !o)} aria-expanded={open}><b>На сегодня хватит 💪</b><span>восстановление</span><i>›</i></button>
        {open && <>
          <span className="rest-why">Мышцы получили своё: растут они во время отдыха, а не от новых подходов. Больше сегодня — только хуже восстановишься.</span>
          {RECOVER.map(([i, t, d]) => <div key={t} className="adv"><span className="adv-m">{i} {t}</span><span className="adv-w">{d}</span></div>)}
          {left > 0 && <div className="adv"><span className="adv-m">🥩 Добери белок: ещё {fmt(left)} г</span><span className="adv-w">это то, из чего мышцы восстанавливаются</span></div>}
        </>}
      </div>
    )
  }
  if (!a.todo.length && !a.rest.length) return null
  return (
    <div className={'db-todo fold' + (open ? ' open' : '')}>
      <button className="fold-h" onClick={() => setOpen(o => !o)} aria-expanded={open}><b>Совет на сегодня</b><span>{a.todo.map(t => t.name.replace(/ \(.*\)/, '').toLowerCase()).join(', ')}</span><i>›</i></button>
      {open && <>
      {a.todo.map(t => (
        <div key={t.k} className="adv">
          <span className="adv-m">{t.name}</span>
          <span className="adv-w">{t.why} · {fmt1(t.week)} из 10 подходов за неделю{t.ex ? ` · например, ${t.ex.toLowerCase()}` : ''}</span>
        </div>
      ))}
      {a.rest.length > 0 && <span className="adv-rest">Отдых: {a.rest.map(r => `${r.name.toLowerCase()} (вчера ${fmt1(r.sets)} подх.)`).join(', ')} — им нужно ~48 ч</span>}
      </>}
    </div>
  )
}

// the "Ты" card opened: today's body — red where sets landed, blue where cardio worked, fat burned, what is left
function DayBody({ entries, p }) {
  const today = L.todayKey()
  const list = entries.filter(e => e.date === today)
  const two = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10)
  const d = dayMuscles(list, entries.filter(e => e.date < today && e.date >= two), L.rideLoad)
  const rides = list.filter(e => e.type === 'bike')
  const burned = list.filter(e => e.type === 'set' || e.type === 'bike').reduce((a, e) => a + (e.kcal || 0), 0)
  const fatG = Math.round(burned / 7.7)  // ~7700 kcal per kg of body fat
  const byEx = Object.values(list.filter(e => e.type === 'set').reduce((g, e) => ((g[e.exId] ||= { name: e.name, sets: [] }).sets.push(e), g), {}))
  const tone = { 'мало для роста': 'lv0', 'растут': 'lv1', 'забиты': 'lv3', 'перегруз': 'lv4', 'разминка': 'lv1', 'жиросжигание': 'lv2', 'мощно': 'lv3', 'на пределе': 'lv4' }
  const [setsOpen, setSetsOpen] = useState(false)
  if (!list.some(e => e.type === 'set' || e.type === 'bike')) return (
    <div className="db-empty"><BodyMap load={{}} /><p>Сегодня пока пусто. Сделай упражнение или заезд — тело загорится.</p><CreatineCard entries={entries} /><Advice entries={entries} p={p} /></div>
  )
  return (
    <div className="db">
      <BodyMap load={d.load} />
      <div className="db-legend"><span className="r">силовая</span><span className="b">кардио</span></div>
      {fatG > 0 && <div className="db-fat">
        <div className="db-arrow" aria-hidden="true"><i /><i /><i /></div>
        <div><b>−{fatG >= 1000 ? fmt1(fatG / 1000) + ' кг' : fatG + ' г'}</b><span>жира сожгли тренировки сегодня · {fmt(burned)} ккал</span></div>
      </div>}
      <CreatineCard entries={entries} />
      {d.rows.length > 0 && <div className="db-sec">Мышцы</div>}
      {d.rows.map(r => (
        <div key={r.k} className="db-row">
          <span className="db-name">{r.name}</span>
          <span className="db-bar"><i className={tone[r.level]} style={{ width: Math.min(100, r.sets / 10 * 100) + '%' }} /></span>
          <span className={'db-lv ' + tone[r.level]}>{r.level}</span>
        </div>
      ))}
      {rides.length > 0 && (() => {  // all rides of the day as one: load adds up, pace mix shown under it
        const load = rides.reduce((t, e) => t + L.rideLoad(e), 0)
        return <div className="db-row cardio">
          <span className="db-name">Вело {rides.reduce((t, e) => t + e.minutes, 0)} мин{rides.length > 1 && <small className="db-sub">{rides.map(e => `${e.minutes} ${(L.PACES.find(x => x.id === e.main)?.name || '').toLowerCase()}`).join(' + ')}</small>}</span>
          <span className="db-bar"><i className="blue" style={{ width: Math.min(100, load / 3) + '%' }} /></span>
          <span className={'db-lv ' + tone[rideLevel(load)]}>{rideLevel(load)}</span>
        </div>
      })()}
      <Advice entries={entries} p={p} />
      {byEx.length > 0 && <button className="db-sec fold-sec" onClick={() => setSetsOpen(o => !o)} aria-expanded={setsOpen}>Подходы за сегодня · {byEx.reduce((n, g) => n + g.sets.length, 0)}<i className={setsOpen ? 'on' : ''}>›</i></button>}
      {setsOpen && byEx.map(g => (
        <div key={g.name} className="db-ex">
          <span>{g.name}</span>
          <b>{g.sets.length} {plural(g.sets.length, 'подход', 'подхода', 'подходов')} · {[...new Set(g.sets.map(setText))].join(', ')}</b>
        </div>
      ))}
    </div>
  )
}

const NUDGES = __HER__ ? ['Ты забыл сделать кардио', 'Не забудь белок', 'Пора на велик 🚴', 'Горжусь тобой ❤️'] : ['Ты забыла сделать кардио', 'Не забудь белок', 'Пора на велик 🚴', 'Горжусь тобой ❤️']

// partner's day from their synced file: food, burn, workouts, body map; plus quick notes to them
function PartnerCard({ d, send }) {
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(null)
  const [own, setOwn] = useState('')
  const today = L.todayKey(), pp = d.profile
  const list = (d.entries || []).filter(e => e.date === today)
  const two = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10)
  const t = L.dayTotals(list, pp)
  const m = dayMuscles(list, (d.entries || []).filter(e => e.date < today && e.date >= two), L.rideLoad)
  const rides = list.filter(e => e.type === 'bike'), sets = list.filter(e => e.type === 'set').length
  const who = __HER__ ? 'Он' : 'Она'
  // same rule as «Ты»: trained today or a noticeable recent load
  const all = d.entries || []
  const active = L.form(all, 'set', pp.weight).todayLoad + L.form(all, 'bike', pp.weight).todayLoad > 0 || L.form(all, 'set', pp.weight).atl + L.form(all, 'bike', pp.weight).atl > 3
  const go = text => { if (!text.trim()) return; send(text.trim()); setSent(text.trim()); setOwn(''); setTimeout(() => setSent(null), 2500) }
  return (
    <div className="pt-card">
      <button className="fx-head pt-head" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <div><b>{who}</b><span className={active ? 'ok' : 'warn'}>{active ? 'В форме' : 'Пора двигаться'}</span></div>
        <span className="fx-head-r"><span className={'pulse' + (active ? ' on' : '')} /></span>
      </button>
      {open && <div className="db pt-body">
        <div className="pt-nums"><div><small>{__HER__ ? 'съел' : 'съела'}</small><b>{fmt(t.eaten)}</b></div><div><small>{__HER__ ? 'сжёг' : 'сожгла'}</small><b>{fmt(Math.round(t.burned))}</b></div><div><small>{t.deficit > 0 ? 'минус' : 'плюс'}</small><b className={t.deficit > 0 ? 'ok' : 'bad'}>{fmt(Math.abs(Math.round(t.deficit)))}</b></div></div>
        <div className="pt-prot"><span>белок</span><span className="db-bar"><i className="lv1" style={{ width: Math.min(100, t.protein / L.proteinGoal(pp) * 100) + '%' }} /></span><b>{fmt(t.protein)}/{L.proteinGoal(pp)} г</b></div>
        <BodyMap load={m.load} />
        <div className="pt-line">{rides.length ? `Вело ${rides.reduce((s, r) => s + r.minutes, 0)} мин` : 'Без кардио'} · {sets ? `${sets} ${plural(sets, 'подход', 'подхода', 'подходов')}` : 'без силовых'} · шаги {fmt(t.steps)}</div>
        <div className="pt-send">
          <b>Написать {__HER__ ? 'ему' : 'ей'}</b>
          <div className="pt-chips">{NUDGES.map(n => <button key={n} onClick={() => go(n)}>{n}</button>)}</div>
          <div className="wt-add"><input placeholder="своё сообщение" value={own} onChange={e => setOwn(e.target.value.slice(0, 80))} /><button onClick={() => go(own)} disabled={!own.trim()}>→</button></div>
          {sent && <small className="pt-sent">✓ отправлено: «{sent}» — {__HER__ ? 'он увидит' : 'она увидит'}, когда откроет приложение</small>}
        </div>
        <small className="pt-at">обновлено {new Date(d.exported).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</small>
      </div>}
    </div>
  )
}

function Fitness({ entries, p, partner, sendNudge }) {
  const [detail, setDetail] = useState(null)
  const [open, setOpen] = useState(false)
  const s = L.form(entries, 'set', p.weight), c = L.form(entries, 'bike', p.weight)
  const fo = L.focus(entries)
  const body = L.bodyStatus(entries, p)
  const active = s.todayLoad + c.todayLoad > 0 || s.atl + c.atl > 3
  return (
    <div className="fx">
      <button className={'fx-head' + (open ? ' open' : '')} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <div><b>Ты</b><span className={active ? 'ok' : 'warn'}>{active ? 'В форме' : 'Пора двигаться'}</span></div>
        <span className="fx-head-r"><small>{open ? 'свернуть' : 'тело за день'}</small><span className={'pulse' + (active ? ' on' : '')} /></span>
      </button>
      <div className={'fx-day' + (open ? ' open' : '')}><div>{open && <DayBody entries={entries} p={p} />}</div></div>
      {partner ? <PartnerCard d={partner} send={sendNudge} /> : <div className="pt-card"><div className="fx-head pt-head pt-off"><div><b>{__HER__ ? 'Он' : 'Она'}</b><span className="warn">{getToken() ? (__HER__ ? 'ждём его данные — пусть откроет приложение' : 'ждём её данные — вставь ей токен в профиле') : 'вставь токен: Профиль → «Доступ для Claude»'}</span></div><span className="fx-head-r"><span className="pulse" /></span></div></div>}
      <div className="fx-sec">Фитнес</div>
      <FxCard title="Силовая" lvl={s.lvl} progress={s.progress} c1="#F2B8D6" c2="#C97BA6" titleColor="#fff" icon={<IconHeart />}
        plate="rgba(201,123,166,.32)" fill="#F7D4E7" f={s} onOpen={() => setDetail('set')} />
      <FxCard title="Кардио" lvl={c.lvl} progress={c.progress} c1="#86EFD8" c2="#38BDF8" titleColor="#86EFD8" icon={<IconBoltFill />}
        plate="rgba(56,189,248,.22)" fill="#BDF5EA" f={c} onOpen={() => setDetail('bike')} />
      <FxCard title="Фокус" lvl={fo.lvl} progress={fo.progress} c1="#D8C2FF" c2="#9F7AEA" titleColor="#C9B0FF" icon={<IconEye />}
        onOpen={() => setDetail('focus')} />
      <div className="fx-sec">Тело и питание</div>
      <div className="fx-card fx-body">
        {body ? <>
          <div className="fb-row"><span>Мышцы</span><b className={body.muscle === 'Под риском' ? 'bad' : 'good'}>{body.muscle}</b></div>
          <div className="fb-row"><span>Жир</span><b className={body.fat === 'Уходит' ? 'good' : body.fat === 'Стоит' ? '' : 'bad'}>{body.fat}</b></div>
          <div className="fb-row"><span>Баланс калорий</span><b>{Math.abs(body.kgWeek) < 0.05 ? 'Вес держится' : `${body.kgWeek > 0 ? '−' : '+'}${fmt1(Math.abs(body.kgWeek))} кг в неделю`}</b></div>
        </> : <div className="fx-note">Запиши еду пару дней — здесь появится картина.</div>}
      </div>
      {detail && <FxDetail kind={detail} entries={entries} p={p} onClose={() => setDetail(null)} />}
    </div>
  )
}

function FxCard({ title, lvl, progress, c1, c2, titleColor, icon, plate, fill, f, note, onOpen, ticks }) {
  const R = 30, C = 2 * Math.PI * R, id = 'fx' + title.length
  const ang = (-90 + 360 * progress) * Math.PI / 180
  const done = f && f.done
  return (
    <button className="fx-card" onClick={onOpen}>
      <div className="fx-row">
        <div><b style={{ color: titleColor }}>{title}</b><span>Уровень {lvl}/4</span></div>
        <div className="fx-ring">
          <svg viewBox="0 0 80 80" width="80" height="80">
            <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient></defs>
            <circle cx="40" cy="40" r={R} fill="none" stroke="#35303B" strokeWidth="7" />
            <circle className="ring-fill" cx="40" cy="40" r={R} fill="none" stroke={`url(#${id})`} strokeWidth="7" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - progress)} transform="rotate(-90 40 40)" style={{ '--c': C }} />
            {ticks && Array.from({ length: ticks }, (_, i) => <line key={i} x1="40" y1={40 - R - 5} x2="40" y2={40 - R + 5} stroke="#19161D" strokeWidth="2.5" transform={`rotate(${i * 360 / ticks} 40 40)`} />)}
            {progress > 0 && progress < 1 && <circle cx={40 + R * Math.cos(ang)} cy={40 + R * Math.sin(ang)} r="2.6" fill="#fff" className="ring-dot" />}
          </svg>
          <span style={{ color: c1 }}>{icon}</span>
        </div>
      </div>
      {f && <div className="fx-plate" style={{ background: plate }}>
        {f.over ? <><div><b>Много нагрузки</b><span>Дай телу день отдыха</span></div><IconPause /></>
          : done ? <><div><b>Тренировка выполнена</b><span>Отдыхай и восстанавливайся</span></div><IconClock /></>
            : <><div className="grow"><b>Окно тренировки</b>{f.easy && <span>вчера было много — сегодня полегче</span>}<div className="fx-bar"><i style={{ width: f.fill * 100 + '%', background: fill }} /></div></div><IconTimer /></>}
      </div>}
      {note && <div className="fx-note">{note}</div>}
    </button>
  )
}

const dateLabel = (k, ago) => ago === 0 ? 'сегодня' : ago === 1 ? 'вчера' : `${+k.slice(8)} ${MONTHS_GEN[+k.slice(5, 7) - 1]}`

function FxDetail({ kind, entries, p, onClose }) {
  const meta = {
    set: { title: 'Силовая', color: '#F2B8D6', Art: DumbbellPhotoArt },
    bike: { title: 'Кардио', color: '#86EFD8', Art: BikeArt },
    focus: { title: 'Фокус', color: '#C9B0FF' },
  }[kind]
  let body
  if (kind === 'focus') {
    const fo = L.focus(entries)
    const need = fo.days >= 28 ? 0 : 7 - fo.days % 7
    const from = new Date(); from.setDate(from.getDate() - 27)
    const days = [...new Set(entries.filter(e => (e.type === 'bike' || e.type === 'set') && e.date >= L.todayKey(from)).map(e => e.date))].sort().reverse()
    body = <>
      <div className="fd-sum"><b>{fo.days}/28</b><span>день с тренировкой +1, пропуск −1 · 7 = один круг = уровень</span></div>
      {need > 0 && <div className="fd-row minus"><span>{fo.lvl < 4 ? `До уровня ${fo.lvl + 1}` : 'До полного кольца'}</span><b>{need} дн. тренировок</b></div>}
      {days.map(d => {
        const list = entries.filter(e => e.date === d)
        const bike = list.filter(e => e.type === 'bike'), sets = list.filter(e => e.type === 'set')
        return <div key={d} className="fd-row plus"><span>{dateLabel(d, Math.round((new Date(L.todayKey() + 'T12:00:00') - new Date(d + 'T12:00:00')) / 864e5))}</span>
          <b>{[bike.length && `вело ${bike.reduce((s, r) => s + r.minutes, 0)} мин`, sets.length && `${sets.length} подх.`].filter(Boolean).join(' · ')}</b></div>
      })}
      {!days.length && <div className="fx-note">Тренировок пока нет — каждый день с тренировкой поднимает фокус.</div>}
    </>
  } else {
    const { sessions, rest, lost } = L.contributions(entries, kind, p.weight)
    body = <>
      {lost > 0.05 && <div className="fd-row minus"><span>{rest} {rest === 1 ? 'день' : rest < 5 ? 'дня' : 'дней'} без тренировки</span><b>−{fmt1(Math.round(lost * 10) / 10)}</b></div>}
      {sessions.map(ss => {
        const summary = kind === 'bike'
          ? ss.items.map(r => `${r.minutes} мин · ${rideText(r)}`).join(', ')
          : Object.entries(ss.items.reduce((m, e) => ({ ...m, [e.name]: (m[e.name] || 0) + 1 }), {})).map(([n, k]) => `${n} ${k}×`).join(', ')
        return (
          <div key={ss.date} className="fd-sess">
            <meta.Art />
            <div className="grow"><b>{dateLabel(ss.date, ss.ago)}</b><span>{summary}</span></div>
            <b className="fd-plus" style={{ color: meta.color }}>+{fmt1(Math.max(0.1, Math.round(ss.effect * 10) / 10))}</b>
          </div>
        )
      })}
      {!sessions.length && <div className="fx-note">За 6 недель записей нет — первая тренировка сразу поднимет кольцо.</div>}
      <div className="fx-note">Число — сколько эта тренировка сейчас держит в твоей форме. Со временем вклад тает, свежие весят больше.</div>
    </>
  }
  return createPortal(
    <div className="overlay" onClick={onClose}>
      <div className="sheet fd" onClick={e => e.stopPropagation()}>
        <div className="sheet-head"><h1 style={{ color: meta.color }}>{meta.title}</h1><button className="round-btn fd-x" onClick={onClose} aria-label="Закрыть">✕</button></div>
        <div className="fd-sub">Что повлияло</div>
        {body}
      </div>
    </div>,
    document.body
  )
}

function BikeArt() {
  return (
    <svg viewBox="0 0 120 110" className="choice-art">
      <ellipse cx="60" cy="104" rx="46" ry="4" fill="rgba(0,0,0,.18)" />
      <rect x="10" y="94" width="44" height="7" rx="3.5" fill="#1F2227" />
      <rect x="66" y="94" width="46" height="7" rx="3.5" fill="#1F2227" />
      <path d="M40 96l18-12 22 12" stroke="#2A2E35" strokeWidth="6" fill="none" strokeLinejoin="round" />
      <path d="M38 50l8 34" stroke="#2A2E35" strokeWidth="6" strokeLinecap="round" />
      <path d="M27 44h24q4 0 3 4l-1 2H30q-4 0-4-3z" fill="#1A1C20" />
      <path d="M78 88L92 22" stroke="#2A2E35" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M44 66q2-16 18-16h10q8 0 8 10v18q0 16-16 16H54q-12 0-11-12z" fill="#4A4F57" />
      <path d="M46 70q4-10 16-12" stroke="#2A2E35" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M48 76h14M47 81h14" stroke="#2A2E35" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="66" cy="76" r="7" fill="#1A1C20" stroke="#38BDF8" strokeWidth="2.5" />
      <path d="M66 76l7 10" stroke="#C9CED6" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="69" y="85" width="9" height="3.5" rx="1.5" fill="#1A1C20" />
      <rect x="84" y="42" width="7" height="15" rx="3" fill="#F2F4F7" />
      <rect x="84.5" y="40" width="6" height="3" rx="1" fill="#38BDF8" />
      <path d="M86 20h14l2-6" stroke="#1A1C20" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M86 21l-8-8" stroke="#1A1C20" strokeWidth="5" strokeLinecap="round" />
      <rect x="86" y="15" width="12" height="7" rx="2" fill="#3A3F47" />
    </svg>
  )
}

function DumbbellPhotoArt() {
  const plate = (cx, s) => (
    <g>
      <ellipse cx={cx} cy="55" rx={11 * s} ry={30 * s} fill="#15171A" />
      <ellipse cx={cx + 3 * s} cy="55" rx={11 * s} ry={30 * s} fill="#25282D" />
      <ellipse cx={cx + 3 * s} cy="55" rx={7 * s} ry={20 * s} fill="none" stroke="#1A1C20" strokeWidth="1.5" />
    </g>
  )
  return (
    <svg viewBox="0 0 130 110" className="choice-art">
      <ellipse cx="65" cy="100" rx="50" ry="4" fill="rgba(0,0,0,.18)" />
      <rect x="4" y="51" width="22" height="8" rx="3" fill="url(#chrome)" />
      <path d="M8 51v8M12 51v8M16 51v8M20 51v8" stroke="#8C939E" strokeWidth="1.2" />
      {plate(22, 0.85)}{plate(31, 1)}
      <rect x="30" y="50" width="70" height="10" rx="5" fill="#0E0F11" />
      <path d="M36 52.2h58" stroke="#3A3F47" strokeWidth="1.5" strokeLinecap="round" />
      {plate(86, 1)}{plate(97, 0.85)}
      <rect x="98" y="51" width="28" height="8" rx="3" fill="url(#chrome)" />
      <path d="M106 51v8M110 51v8M114 51v8M118 51v8M122 51v8" stroke="#8C939E" strokeWidth="1.2" />

      <defs><linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F5F6F8" /><stop offset=".5" stopColor="#B8BEC8" /><stop offset="1" stopColor="#E6E8EC" /></linearGradient></defs>
    </svg>
  )
}

const SUPPS = [
  { id: 'pre', name: 'Предтрен', sub: '200 мг кофеина · 7 г', Art: PreArt },
  { id: 'energy', name: 'Энергетик', sub: 'банка', Art: EnergyArt },
  { id: 'creatine', name: 'Креатин', sub: '5 г', Art: CreatineArt },
  { id: 'pills', name: 'Таблетки', sub: __HER__ ? 'по графику' : 'мои добавки', Art: __HER__ ? BlisterArt : PillsArt },
]

function Supplements({ today, entries, add, remove }) {
  const taken = id => today.find(e => e.type === 'supp' && e.kind === id)
  const [show, setShow] = useState(null)
  const tap = id => {
    const t = taken(id)
    if (t) return remove(t.id)
    if (id === 'pre') return setShow({ id })
    if (id === 'creatine') {
      const from = L.creatineSat(entries, L.todayKey())
      add({ type: 'supp', kind: id })
      const to = L.creatineSat([...entries, { type: 'supp', kind: 'creatine', date: L.todayKey() }], L.todayKey())
      return setShow({ id, from, to, days: Math.round(to / 100 * 24) })
    }
    if (__HER__ && id === 'pills') { add({ type: 'supp', kind: id }); return setShow({ id }) }
    add({ type: 'supp', kind: id })
  }
  return (
    <div className="card supp-card">
      <div className="fb-title">Перед тренировкой</div>
      <div className="supps">
        {SUPPS.map(({ id, name, sub, Art }) => {
          const t = taken(id)
          return (
            <button key={id} className={'supp' + (t ? ' on' : '')} onClick={() => tap(id)} aria-pressed={!!t}>
              <span className="supp-check">✓</span>
              <Art />
              <b>{name}</b>
              <small>{t ? 'принял' : sub}</small>
            </button>
          )
        })}
      </div>
      {show?.id === 'pre' && <PreShow onDone={boost => { add({ type: 'supp', kind: 'pre', ...(boost ? { boost: Date.now() } : {}) }); setShow(null) }} />}
      {show?.id === 'pills' && <PillsShow onDone={() => setShow(null)} />}
      {show?.id === 'creatine' && <CreatineShow from={show.from} to={show.to} days={show.days} onDone={() => setShow(null)} />}
    </div>
  )
}

function PreArt() {
  return (
    <svg viewBox="0 0 80 80" className="supp-art">
      <ellipse cx="40" cy="71" rx="24" ry="4" fill="rgba(43,27,58,.15)" />
      <rect x="15" y="22" width="50" height="48" rx="9" fill="#1E1A22" />
      <rect x="13" y="13" width="54" height="13" rx="5" fill="#2C2730" />
      <rect x="13" y="23" width="54" height="3" fill="#121014" />
      <rect x="22" y="31" width="9" height="32" rx="2" fill="url(#preg)" />
      <text x="40" y="43" fill="#FF8A3D" fontSize="9" fontWeight="800" fontFamily="system-ui">200</text>
      <text x="40" y="52" fill="#FF8A3D" fontSize="6" fontWeight="700" fontFamily="system-ui">мг</text>
      <path d="M41 56h18" stroke="#FF4D8D" strokeWidth="1.5" />
      <circle cx="44" cy="62" r="2.3" fill="#D9F25B" />
      <path d="M54 64l3-7h-3l2-6" stroke="#FF8A3D" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <defs><linearGradient id="preg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF4D8D" /></linearGradient></defs>
    </svg>
  )
}

// two original cans crossed: a white "ultra" can and a blue-silver can, no real brand marks
function EnergyArt() {
  return (
    <svg viewBox="0 0 80 80" className="supp-art">
      <ellipse cx="40" cy="72" rx="26" ry="4" fill="rgba(43,27,58,.15)" />
      <g transform="rotate(-16 32 42)">
        <rect x="19" y="12" width="24" height="58" rx="6" fill="url(#canw)" stroke="#C9CED6" strokeWidth="1" />
        <rect x="21" y="9" width="20" height="5" rx="2" fill="#B8BEC8" />
        <path d="M24 26c4 6 2 14 6 22M29 24c3 8 1 16 5 26M34 25c2 7 0 13 4 21" stroke="#8C939E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <rect x="23" y="58" width="16" height="3" rx="1.5" fill="#5BC8F5" />
      </g>
      <g transform="rotate(16 48 42)">
        <rect x="37" y="14" width="22" height="56" rx="6" fill="#E9EDF2" stroke="#C9CED6" strokeWidth="1" />
        <path d="M37 52L59 26V48L37 70Z" fill="#2F9BE0" />
        <path d="M37 40L59 18V26L37 52Z" fill="#7CCBF5" />
        <rect x="39" y="11" width="18" height="5" rx="2" fill="#B8BEC8" />
        <path d="M50 30l-5 9h5l-3 8" stroke="#FF8A3D" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <defs><linearGradient id="canw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".6" stopColor="#F1F3F6" /><stop offset="1" stopColor="#D9DDE3" /></linearGradient></defs>
    </svg>
  )
}

function BlisterArt() { return <img src={pillsCover} alt="" className="supp-art supp-img" /> }

function PillsArt() {
  return (
    <svg viewBox="0 0 80 80" className="supp-art">
      <ellipse cx="40" cy="73" rx="22" ry="4" fill="rgba(43,27,58,.15)" />
      <rect x="25" y="8" width="30" height="12" rx="4" fill="#F3F4F6" stroke="#D9DDE3" strokeWidth="1.2" />
      <rect x="27" y="19" width="26" height="5" fill="#E5E7EB" />
      <rect x="19" y="23" width="42" height="49" rx="11" fill="url(#bot)" stroke="#D9DDE3" strokeWidth="1.2" />
      <rect x="19" y="31" width="42" height="2.2" fill="#5B6168" />
      <rect x="29" y="31" width="22" height="2.2" fill="#FF6A2B" />
      <rect x="27" y="44" width="26" height="6" rx="1" fill="#5B6168" />
      <rect x="27" y="52" width="26" height="7" rx="1" fill="#FF6A2B" />
      <rect x="27" y="63" width="14" height="2" rx="1" fill="#FF6A2B" opacity=".6" />
      <defs><linearGradient id="bot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E9ECEF" /><stop offset=".35" stopColor="#FFFFFF" /><stop offset="1" stopColor="#E3E6EA" /></linearGradient></defs>
    </svg>
  )
}

function CreatineArt() {
  return (
    <svg viewBox="0 0 80 80" className="supp-art">
      <ellipse cx="40" cy="73" rx="24" ry="4" fill="rgba(43,27,58,.15)" />
      <path d="M17 10h46l1 6-1 53q0 3-3 3H20q-3 0-3-3l-1-53z" fill="#F0522A" />
      <rect x="17" y="15" width="46" height="2" fill="#C93A16" opacity=".6" />
      <rect x="16" y="30" width="48" height="13" fill="#F7F7F8" />
      <text x="20" y="40" fill="#2B2F35" fontSize="8.5" fontWeight="700" fontFamily="system-ui">Креатин</text>
      <rect x="16" y="43" width="28" height="8" fill="#B3261E" />
      <rect x="44" y="43" width="20" height="8" fill="#26343A" />
      <path d="M17 54h46v15q0 3-3 3H20q-3 0-3-3z" fill="url(#foil)" />
      <path d="M40 52c12 0 18 6 18 12s-6 8-12 8" stroke="#F0522A" strokeWidth="7" fill="none" />
      <text x="20" y="25" fill="#fff" fontSize="7" fontWeight="800" fontFamily="system-ui">5 г</text>
      <defs><linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#D7DADF" /><stop offset=".5" stopColor="#FFFFFF" /><stop offset="1" stopColor="#B9BEC5" /></linearGradient></defs>
    </svg>
  )
}

/* ---------- Профиль ---------- */
const toProfile = f => {
  const d = L.DEFAULT_PROFILE, n = k => num(f[k]) > 0 ? num(f[k]) : d[k]
  return { sex: f.sex, age: n('age'), weight: n('weight'), height: n('height'), goal: num(f.goal) || 0, fat: Math.min(60, num(f.fat) || 0), dumbbell: n('dumbbell'), bar: n('bar'), proteinPerKg: n('proteinPerKg'), week: Math.round(num(f.week) || 0) }
}

function Stepper({ value, onChange, step, unit }) {
  const bump = d => onChange(fmt1(Math.max(0, Math.round((num(value) + d) * 10) / 10)))
  return (
    <div className="stepper">
      <button className="round-btn orange" onClick={() => bump(-step)} aria-label="Меньше">−</button>
      <label><input inputMode="decimal" value={value} onChange={e => onChange(e.target.value)} /><small>{unit}</small></label>
      <button className="round-btn orange" onClick={() => bump(step)} aria-label="Больше">+</button>
    </div>
  )
}

const Chips = ({ values, value, onPick, unit }) => (
  <div className="chips">{values.map(v => (
    <button key={v} className={num(value) === v ? 'on' : ''} onClick={() => onPick(fmt1(v))}>{fmt1(v)}{unit}</button>
  ))}</div>
)

function DumbbellArt({ kg }) {
  const r = Math.min(26, 11 + kg * 0.6)
  return (
    <svg viewBox="0 0 160 64" className="art">
      <rect x="40" y="28" width="80" height="8" rx="4" fill="#2B1B3A" />
      {[30, 130].map(x => <rect key={x} x={x - 9} y={32 - r} width="18" height={r * 2} rx="6" fill="url(#artg)" stroke="#2B1B3A" strokeWidth="3" style={{ transition: 'all .3s' }} />)}
      <defs><linearGradient id="artg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF4D8D" /></linearGradient></defs>
    </svg>
  )
}

function BarbellArt({ kg }) {
  const plates = Math.max(0, Math.min(5, Math.round((kg - 15) / 15)))
  return (
    <svg viewBox="0 0 240 70" className="art">
      <rect x="6" y="32" width="228" height="6" rx="3" fill="#2B1B3A" />
      {Array.from({ length: plates }, (_, i) => {
        const h = 54 - i * 7
        return [52 - i * 9, 188 + i * 9 - 8].map(x => <rect key={x} x={x - 4} y={35 - h / 2} width="8" height={h} rx="3" fill={i % 2 ? '#FF4D8D' : '#FF8A3D'} stroke="#2B1B3A" strokeWidth="2.5" />)
      })}
    </svg>
  )
}

// copy the last 4 weeks as text to paste into a chat with Claude
function Report({ text, onClose }) {
  const ref = useRef(null)
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(text) } catch { ref.current.select(); document.execCommand('copy') }  // WebView on file:// may block the async API
    setDone(true)
  }
  return (
    <Sheet onClose={onClose} title="Отчёт для Claude">
      <div className="report">
        <span>Скопируй и вставь в чат с Claude с фразой «сделай как видишь».</span>
        <textarea ref={ref} readOnly value={text} onFocus={e => e.target.select()} />
        <button className="main-btn" onClick={copy}>{done ? '✓ Скопировано' : 'Скопировать'}</button>
      </div>
    </Sheet>
  )
}

function Profile({ p, entries, sync, doSync, theme, setTheme, reminders, setReminders, onSave, onClose }) {
  const [f, setF] = useState(() => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, typeof v === 'number' ? fmt1(v) : v])))
  const [page, setPage] = useState(0)
  const pager = useRef(null)
  const [report, setReport] = useState(false)
  const [tok, setTok] = useState(getToken)
  const [pushSt, setPushSt] = useState('')
  const [supp, setSupp] = useState(() => { try { return localStorage.getItem('fit.suppStyle') || 'b' } catch { return 'b' } })
  const set = k => v => setF(o => ({ ...o, [k]: v }))
  const d = toProfile(f)
  const go = i => pager.current.scrollTo({ left: i * pager.current.clientWidth, behavior: 'smooth' })
  const bmi = d.weight / (d.height / 100) ** 2
  const maint = L.maintenance(entries, d, L.todayKey())
  const plans = L.weekPlans(maint, d)
  const goalG = L.proteinGoal(d)

  const pages = [
    <>
      <div className="pg-title">О тебе</div>
      <div className="sex">
        {[['m', 'Мужчина', '♂'], ['f', 'Женщина', '♀']].map(([k, t, ic]) => (
          <button key={k} className={f.sex === k ? 'on' : ''} onClick={() => set('sex')(k)}><span>{ic}</span>{t}</button>
        ))}
      </div>
      <div className="pg-label">Возраст</div>
      <Stepper value={f.age} onChange={set('age')} step={1} unit="лет" />
    </>,
    <>
      <div className="pg-title">Тело</div>
      <div className="pg-label">Вес</div>
      <Stepper value={f.weight} onChange={set('weight')} step={0.5} unit="кг" />
      <div className="pg-label">Рост</div>
      <Stepper value={f.height} onChange={set('height')} step={1} unit="см" />
      <div className="pg-label">Цель веса <small>можно оставить 0</small></div>
      <Stepper value={f.goal} onChange={set('goal')} step={0.5} unit="кг" />
      <div className="pg-label">% жира <small>если знаешь (весы, замер), иначе 0</small></div>
      <Stepper value={f.fat ?? '0'} onChange={set('fat')} step={1} unit="%" />
    </>,
    <>
      <div className="pg-title">Мой инвентарь</div>
      <div className="inv">
        <div className="inv-head"><b>Гантели</b><span>вес одной</span></div>
        <DumbbellArt kg={d.dumbbell} />
        <Stepper value={f.dumbbell} onChange={set('dumbbell')} step={1} unit="кг" />
        <Chips values={[5, 7.5, 10, 12.5, 15, 20, 25]} value={f.dumbbell} onPick={set('dumbbell')} unit="" />
        <div className="inv-note">пара — {fmt1(d.dumbbell * 2)} кг</div>
      </div>
      <div className="inv">
        <div className="inv-head"><b>Штанга</b><span>гриф + блины целиком</span></div>
        <BarbellArt kg={d.bar} />
        <Stepper value={f.bar} onChange={set('bar')} step={2.5} unit="кг" />
        <Chips values={[20, 30, 40, 50, 60, 80, 100]} value={f.bar} onPick={set('bar')} unit="" />
      </div>
    </>,
    <>
      <div className="pg-title">Белок</div>
      <div className="pg-text">Белок не даёт телу сжигать мышцы, пока ты худеешь. Чем больше дефицит — тем он важнее.</div>
      <div className="prot">
        {[[1.6, 'Минимум', 'чтобы не терять'], [1.8, 'Норма', 'для похудения'], [2.2, 'Максимум', 'жёсткий дефицит']].map(([v, t, s]) => (
          <button key={v} className={num(f.proteinPerKg) === v ? 'on' : ''} onClick={() => set('proteinPerKg')(fmt1(v))}>
            <b>{fmt1(v)}</b><span>{t}</span><small>{s}</small>
          </button>
        ))}
      </div>
      <div className="prot-goal"><span>Твоя цель</span><b>{goalG} г в день</b></div>
      <div className="eq">
        <div><b>{Math.round(goalG / 0.23)} г</b><span>куриной грудки</span></div>
        <div><b>{Math.round(goalG / 6)} шт</b><span>яиц</span></div>
        <div><b>{Math.round(goalG / 0.17)} г</b><span>творога</span></div>
      </div>
      <div className="pg-text small">Лучше делить на 3–5 приёмов по {Math.round(d.weight * 0.4)} г — так усваивается лучше.</div>
    </>,
    <>
      <div className="pg-title">Неделя</div>
      <div className="pg-text">Твой реальный расход ≈ {fmt(maint)} ккал в день (по последним дням с едой). Выбери, сколько есть за неделю:</div>
      <div className="wk-plans">
        {plans.map(w => (
          <button key={w.id} className={num(f.week) === w.week ? 'on' : ''} onClick={() => { set('week')(String(w.week)); set('proteinPerKg')(fmt1(w.prot)) }}>
            <b>{w.name}</b><span className="wk-k">{fmt(w.week)}</span><small>≈{fmt(w.perDay)}/день · −{fmt1(w.kgWeek)} кг/нед</small><small>белок {fmt1(w.prot)} г/кг</small>
          </button>
        ))}
      </div>
      <div className="pg-label">Своё число на неделю <small>0 — без лимита</small></div>
      <Stepper value={f.week ?? '0'} onChange={set('week')} step={500} unit="ккал" />
      {d.week > 0 && <div className="pg-text small wk-say">{(() => {
        const perDay = d.week / 7, def = maint - perDay, kg = def * 7 / 7700
        return perDay < L.bmr(d) ? `≈${fmt(perDay)} в день — меньше обмена в покое (${fmt(L.bmr(d))}). Так тело начнёт экономить энергию и есть мышцы — лучше выбрать больше.`
          : def <= 0 ? `≈${fmt(perDay)} в день — это поддержание или набор, не похудение.`
          : `≈${fmt(perDay)} в день, минус ≈${fmt(def)} → ≈−${fmt1(kg)} кг в неделю. Белок держи ${def >= 750 ? '2,0–2,2' : def >= 500 ? '1,8–2,0' : '1,6–1,8'} г/кг, силовые 2–3 раза в неделю — чтобы уходил жир, а не мышцы.`
      })()}</div>}
    </>,
    <>
      <div className="pg-title">Напоминания</div>
      <div className="pg-text">Если к этому времени не отметишь — телефон будет напоминать каждые 30 минут, пока не нажмёшь «Выпил».</div>
      <div className="rem-list">
        {SUPPS.map(sp => (
          <button key={sp.id} className={'rem-item' + (reminders.kinds.includes(sp.id) ? ' on' : '')}
            onClick={() => setReminders(r => ({ ...r, kinds: reminders.kinds.includes(sp.id) ? reminders.kinds.filter(k => k !== sp.id) : [...reminders.kinds, sp.id] }))}>
            <span className="rem-art"><sp.Art /></span><b>{sp.name}</b><i>{reminders.kinds.includes(sp.id) ? '🔔' : '🔕'}</i>
          </button>
        ))}
      </div>
      <label className="pf rem-time"><span>Время напоминания</span><input type="time" value={reminders.time} onChange={e => e.target.value && setReminders(r => ({ ...r, time: e.target.value }))} /></label>
      <button className={'rem-item wide' + (reminders.cardio ? ' on' : '')} onClick={() => setReminders(r => ({ ...r, cardio: !reminders.cardio }))}>
        <span className="rem-art">🚴</span><b>Если не было кардио</b><i>{reminders.cardio ? '🔔' : '🔕'}</i>
      </button>
      {reminders.cardio && <label className="pf rem-time"><span>Напомнить про кардио в</span><input type="time" value={reminders.cardioTime} onChange={e => e.target.value && setReminders(r => ({ ...r, cardioTime: e.target.value }))} /></label>}
      <button className={'rem-item wide' + (reminders.morning ? ' on' : '')} onClick={() => setReminders(r => ({ ...r, morning: !reminders.morning }))}>
        <span className="rem-art">☀️</span><b>Итоги вчерашнего дня в 8:00</b><i>{reminders.morning ? '🔔' : '🔕'}</i>
      </button>
    </>,
    <>
      <div className="pg-title">Твой день</div>
      <div className="sum">
        <div className="big-sum"><span>Тратишь без спорта</span><b>≈ {fmt(L.baseDay(d))} ккал</b></div>
        <div><span>Обмен в покое</span><b>{fmt(L.bmr(d))} ккал</b></div>
        <div><span>Индекс массы</span><b>{fmt1(Math.round(bmi * 10) / 10)} · {bmi < 18.5 ? 'мало' : bmi < 25 ? 'норма' : bmi < 30 ? 'выше нормы' : 'много'}</b></div>
        <div><span>Белок</span><b>{goalG} г</b></div>
        {d.goal > 0 && d.weight > d.goal && <div><span>До цели</span><b>{fmt1(d.weight - d.goal)} кг</b></div>}
        <div><span>Чтобы −0,5 кг/нед</span><b>≈ {fmt(L.baseDay(d) - 550)} ккал</b></div>
      </div>
    </>,
  ]
  const last = page === pages.length - 1
  return (
    <div className="profile">
      <div className="sheet-head"><h1>Профиль</h1>{onClose && <button className="round-btn white" onClick={onClose} aria-label="Закрыть">✕</button>}</div>
      <div className="theme-pick">
        <span>Стиль</span>
        {[['light', 'Светлый'], ['dark', 'Тёмный']].map(([k, t]) => (
          <button key={k} className={theme === k ? 'on' : ''} onClick={() => setTheme(k)}><i className={'sw ' + k} />{t}</button>
        ))}
      </div>
      <div className="sync-box">
        <b>Доступ для Claude</b>
        <input type="password" placeholder="вставь токен GitHub" value={tok} onChange={e => setTok(e.target.value)} />
        <div className="sync-row">
          <button onClick={() => { setToken(tok); doSync() }} disabled={!tok.trim()}>Сохранить и отправить</button>
          <span className={sync?.ok ? 'ok' : ''}>{sync ? (sync.ok ? `✓ отправлено ${new Date(sync.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : `✕ ${sync.why}`) : getToken() ? 'подключено' : 'не подключено'}</span>
        </div>
      </div>
      {__HER__ && <div className="sync-box">
        <b>Уведомления на телефон</b>
        <span className="push-note">Таблетки, кардио и его сообщения — даже когда приложение закрыто.</span>
        <div className="sync-row">
          <button onClick={() => enablePush().then(r => { setPushSt(r.ok ? '✓ включены' : '✕ ' + r.why); if (r.ok) doSync() }).catch(e => setPushSt('✕ ' + e.message))}>{getPush() ? 'Обновить' : 'Включить'}</button>
          <span className={pushSt.startsWith('✓') || (!pushSt && getPush()) ? 'ok' : ''}>{pushSt || (getPush() ? '✓ включены' : 'выключены')}</span>
        </div>
      </div>}
      <button className="report-btn" onClick={() => setReport(true)}>📋 Отчёт для Claude</button>
      {report && <Report text={L.reportText(entries, p, L.todayKey())} onClose={() => setReport(false)} />}
      <div className="theme-pick">
        <span>Добавки</span>
        {[['a', 'Снизу'], ['b', 'Центр'], ['c', 'Сверху']].map(([k, t]) => (
          <button key={k} className={supp === k ? 'on' : ''} onClick={() => { setSupp(k); try { localStorage.setItem('fit.suppStyle', k) } catch { /* private mode */ } }}>{t}</button>
        ))}
      </div>
      <div className="pager" ref={pager} onScroll={e => setPage(Math.round(e.target.scrollLeft / e.target.clientWidth))}>
        {pages.map((pg, i) => <section key={i} className={'pg' + (i === page ? ' cur' : '')}>{pg}</section>)}
      </div>
      <div className="dots">{pages.map((_, i) => <button key={i} className={i === page ? 'on' : ''} onClick={() => go(i)} aria-label={`Шаг ${i + 1}`} />)}</div>
      <button className="main-btn" onClick={() => last ? onSave(d) : go(page + 1)}>{last ? 'Сохранить' : 'Дальше'}</button>
    </div>
  )
}

/* ---------- анимации и обновление ---------- */
function useCountUp(v) {
  const [x, setX] = useState(0)
  const cur = useRef(0)
  useEffect(() => {
    const from = cur.current, t0 = performance.now()
    let raf
    const tick = t => {
      const k = Math.min(1, (t - t0) / 700), e = 1 - (1 - k) ** 3
      cur.current = from + (v - from) * e
      setX(cur.current)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [v])
  return x
}

function Runner({ progress, light }) {
  const pct = Math.min(1, Math.max(0, progress || 0)), done = pct >= 1
  return (
    <div className={'runner' + (light ? ' light' : '') + (done ? ' done' : '')}>
      <div className="track"><i style={{ width: pct * 100 + '%' }} /></div>
      <svg className="flag" viewBox="0 0 34 40" width="30" height="36">
        <defs>
          <pattern id="chk" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff" /><rect width="3" height="3" fill="#2B1B3A" /><rect x="3" y="3" width="3" height="3" fill="#2B1B3A" /></pattern>
          <linearGradient id="pole" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF4D8D" /></linearGradient>
        </defs>
        <rect x="3" y="4" width="3.5" height="35" rx="1.75" fill="url(#pole)" />
        <circle cx="4.75" cy="3.5" r="3" fill="#FFC53D" />
        <g className="cloth"><path d="M6.5 6h22q-3 5 0 10t0 10h-22z" fill="url(#chk)" stroke="#FF4D8D" strokeWidth="1.6" strokeLinejoin="round" /></g>
      </svg>
      <div className="mover" style={{ left: `calc((100% - 74px) * ${pct})` }}>
        <img src={runnerImg} alt="" className="runner-img" />
      </div>
    </div>
  )
}

/* ---------- календарь ---------- */
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']

function CalendarButton({ entries, p, onPick }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="round-btn cal-btn" onClick={() => setOpen(true)} aria-label="Календарь">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /><circle cx="12" cy="15" r="1.4" fill="currentColor" stroke="none" /></svg>
      </button>
      {open && <Calendar entries={entries} p={p} onClose={() => setOpen(false)} onPick={k => { onPick(k); setOpen(false) }} />}
    </>
  )
}

// calendar: what the last weeks built up to the chosen day, and what is fading from neglect
function BodyTrend({ entries, date }) {
  const t = bodyTrend(entries, date, L.rideLoad)
  if (!t.grow.length && !t.fade.length && !Object.keys(t.load).length) return null
  return (
    <div className="card trend">
      <div className="trend-h"><b>Тело за 6 недель</b><span>на {new Date(date + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</span></div>
      <BodyMap load={t.load} />
      <div className="db-legend"><span className="r">развивается</span><span className="b">кардио</span><span className="f">затухает</span></div>
      {t.grow.length > 0 && <div className="trend-row g"><b>Развивается</b><span>{t.grow.join(', ').toLowerCase()}</span></div>}
      {t.fade.length > 0 && <div className="trend-row f"><b>Затухает</b><span>{Object.entries(t.fade.reduce((g, x) => ((g[x.off] ||= []).push(x.name.toLowerCase()), g), {})).sort((a, b) => b[0] - a[0]).map(([off, n]) => `${n.join(', ')} — ${off} дн. без нагрузки`).join('; ')}</span></div>}
    </div>
  )
}

function Calendar({ entries, p, onClose, onPick }) {
  const today = L.realToday()
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [sel, setSel] = useState(today)
  const byDate = {}
  for (const e of entries) (byDate[e.date] ||= []).push(e)
  const goal = L.proteinGoal(p)

  const first = (month.getDay() + 6) % 7 // monday first
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => L.todayKey(new Date(month.getFullYear(), month.getMonth(), i + 1)))]
  const shift = d => setMonth(m => new Date(m.getFullYear(), m.getMonth() + d, 1))

  return (
    <div className="profile cal">
      <div className="sheet-head"><h1>Календарь</h1><button className="round-btn white" onClick={onClose} aria-label="Закрыть">✕</button></div>
      <div className="cal-scroll">
        <div className="card cal-card">
          <div className="cal-nav">
            <button onClick={() => shift(-1)} aria-label="Прошлый месяц">‹</button>
            <b>{MONTHS[month.getMonth()]} {month.getFullYear()}</b>
            <button onClick={() => shift(1)} aria-label="Следующий месяц">›</button>
          </div>
          <div className="cal-grid">
            {['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map(w => <span key={w} className="cal-wd">{w}</span>)}
            {cells.map((k, i) => {
              if (!k) return <span key={'e' + i} />
              const list = byDate[k] || []
              const has = t => list.some(e => e.type === t)
              const protein = list.filter(e => e.type === 'protein').reduce((s, e) => s + e.value, 0)
              return (
                <button key={k} className={'cal-day' + (k === sel ? ' sel' : '') + (k === today ? ' today' : '') + (protein >= goal ? ' full' : '') + (k > today ? ' future' : '')} onClick={() => setSel(k)}>
                  {+k.slice(8)}
                  <span className="cal-dots">
                    {has('bike') && <i className="d-bike" />}{has('set') && <i className="d-set" />}{(has('kcal') || has('protein')) && <i className="d-food" />}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="cal-legend"><span><i className="d-bike" />вело</span><span><i className="d-set" />силовая</span><span><i className="d-food" />еда</span><span><i className="d-full" />белок добран</span></div>
        </div>
        {sel < today && <button className="main-btn cal-write" onClick={() => onPick(sel)}>✏️ Записать в этот день</button>}
        {sel === today && L.todayKey() !== today && <button className="main-btn cal-write" onClick={() => onPick(null)}>Вернуться в сегодня</button>}
        <DayDetail key={sel} date={sel} list={byDate[sel] || []} p={p} />
        <BodyTrend entries={entries} date={sel} />
      </div>
    </div>
  )
}

function DayDetail({ date, list, p }) {
  const d = new Date(date + 'T12:00:00')
  const t = L.dayTotals(list, p)
  const goal = L.proteinGoal(p)
  const rides = list.filter(e => e.type === 'bike')
  const sets = list.filter(e => e.type === 'set')
  const supps = SUPPS.filter(s => list.some(e => e.type === 'supp' && e.kind === s.id))
  const groups = {}
  for (const s of sets) (groups[s.name] ||= []).push(s)
  const ate = list.some(e => e.type === 'kcal')
  const m = L.muscleToday(t, p)

  return (
    <div className="card day-detail">
      <div className="dd-date"><b>{d.getDate()} {MONTHS_GEN[d.getMonth()]}</b><span>{WEEKDAYS[d.getDay()]}</span></div>
      {!list.length ? <div className="mini dark">В этот день записей нет.</div> : <>
        <div className="dd-block">
          <div className="dd-row"><span>Белок</span><b>{fmt(t.protein)} / {goal} г</b></div>
          <div className={'pc-note ' + m.tone}>{m.text}</div>
        </div>
        {ate && <div className="dd-block">
          <div className="dd-row"><span>Съел</span><b>{fmt(t.eaten)} ккал</b></div>
          <div className="dd-row"><span>Итог дня</span><b>{t.deficit > 0 ? '−' : '+'}{fmt(Math.abs(t.deficit))} ккал · {L.verdict(t.deficit).toLowerCase()}</b></div>
        </div>}
        <div className="dd-block">
          <div className="dd-label">Перед тренировкой</div>
          {supps.length ? <div className="dd-chips">{supps.map(s => <span key={s.id}><s.Art />{s.name}</span>)}</div> : <div className="mini dark">ничего не отмечено</div>}
        </div>
        <div className="dd-block">
          <div className="dd-label">Тренировка</div>
          {!rides.length && !sets.length && <div className="mini dark">не было</div>}
          {rides.map(r => <div key={r.id} className="dd-row"><span>Вело {r.minutes} мин · {rideText(r)}</span><b>≈{r.kcal} ккал</b></div>)}
          {Object.entries(groups).map(([name, g]) => (
            <div key={name} className="dd-ex"><b>{name}</b><span>{g.map(setText).join(' · ')}</span></div>
          ))}
          {(rides.length > 0 || sets.length > 0) && <div className="dd-row total"><span>Сожжено на тренировке</span><b>≈{fmt(t.bike + t.strength)} ккал</b></div>}
        </div>
      </>}
    </div>
  )
}

const WEB_VERSION = __WEB_VERSION__
const UPDATE_TEXT = {
  checking: 'Проверяю…', latest: 'У тебя последняя версия', done: 'Обновлено',
  apk: 'Есть новая версия приложения — открываю загрузку', error: 'Нет связи. Попробуй позже',
}
function UpdateButton() {
  const [st, setSt] = useState('')
  useEffect(() => {
    window.onUpdate = s => { setSt(s); if (s !== 'checking') setTimeout(() => setSt(''), 3500) }
  }, [])
  const run = () => {
    if (st === 'checking') return
    if (window.Android?.update) { setSt('checking'); window.Android.update(WEB_VERSION) }
    else { // web / iPhone home-screen app: compare with the published version.json, reload past caches if newer
      setSt('checking')
      fetch('./version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json())
        .then(v => { if (v.web > WEB_VERSION) { window.onUpdate('done'); setTimeout(() => location.replace('./?v=' + v.web), 600) } else window.onUpdate('latest') })
        .catch(() => window.onUpdate('error'))
    }
  }
  return (
    <>
      <button className={'round-btn sky' + (st === 'checking' ? ' spin' : '')} onClick={run} aria-label="Обновить">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
      </button>
      {st && <div className="toast">{UPDATE_TEXT[st] || st}</div>}
    </>
  )
}

/* ---------- мелочи ---------- */
function Sheet({ title, onClose, children }) {
  return (
    <div className="overlay" onClick={onClose || undefined}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="sheet-head"><h1>{title}</h1>{onClose && <button className="round-btn white" onClick={onClose} aria-label="Закрыть">✕</button>}</div>
        {children}
      </div>
    </div>
  )
}
const BackRow = ({ title, onBack }) => (
  <div className="back-row"><button className="round-btn white" onClick={onBack} aria-label="Назад">‹</button><b>{title}</b></div>
)
const List = ({ items, remove, render }) => items.length ? (
  <div className="list">{items.map(e => (
    <div key={e.id} className="row"><div className="row-text">{render(e)}</div><button className="del" onClick={() => remove(e.id)} aria-label="Удалить">✕</button></div>
  ))}</div>
) : null
const Check = () => (
  <svg className="check" viewBox="0 0 80 80" width="84" height="84"><defs><linearGradient id="ck" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF4D8D" /></linearGradient></defs><circle cx="40" cy="40" r="38" fill="url(#ck)" /><path d="M24 41 l11 11 l21 -23" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

const I = ({ children }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
const IconSun = () => <I><circle cx="12" cy="12" r="4.5" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></I>
const IconBolt = () => <I><path d="M4 12h3l2-5 4 10 2-5h5" /></I>
const IconBowl = () => <I><path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" /></I>
const IconRing = () => <I><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" strokeWidth="3.5" /></I>
const IconBike = () => <I><circle cx="6" cy="16" r="4" /><circle cx="18" cy="16" r="4" /><path d="M6 16l4-8h5l3 8M10 8l2 8M9 5h3" /></I>
const IconDumbbell = () => <I><path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12" /></I>
const IconWave = () => <I><path d="M2 12c2.5-5 5-5 7.5 0s5 5 7.5 0 3.5-3 5-1" /></I>
const IconPause = () => <span className="fs-ic"><I><path d="M9 6v12M15 6v12" /></I></span>
const IconCheck = () => <span className="fs-ic ok"><I><path d="M5 12.5l4.5 4.5L19 7.5" /></I></span>
const IconTimer = () => (
  <span className="fs-ic">
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 3h11M6.5 21h11" strokeWidth="2.4" />
      <path d="M8 3v2.5c0 2.6 4 4.3 4 6.5s-4 3.9-4 6.5V21M16 3v2.5c0 2.6-4 4.3-4 6.5s4 3.9 4 6.5V21" />
      <path d="M9.6 7h4.8c-.7 1.5-2.4 2.5-2.4 3.4 0-.9-1.7-1.9-2.4-3.4z" fill="currentColor" stroke="none" />
      <path d="M9 20h6c0-1.7-1.8-2.9-3-3.2-1.2.3-3 1.5-3 3.2z" fill="currentColor" stroke="none" />
      <path d="M12 12.5v3.5" strokeWidth="1.2" strokeDasharray="1 1.4" />
    </svg>
  </span>
)
const IconHeart = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" /></svg>
const IconBoltFill = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M13.5 2.5L5 13.5h6l-1.5 8L18 10.5h-6z" /></svg>
const IconEye = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" fill="currentColor" /></svg>
const IconClock = () => <span className="fs-ic"><I><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></I></span>
const IconCheckBold = () => <I><path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth="3" /></I>
const IconShoe = () => <svg className="shoe" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 16.5V9.5c0-.8.7-1.3 1.4-1l2.6 1.2 2-2.7 3 3.5c1.5 1.7 3.6 2.7 5.9 2.7H19c1.1 0 2 .9 2 2v1.3c0 .5-.4 1-1 1H4c-.6 0-1-.5-1-1z" /><path d="M3 15h18M9 12l1.5-1.2M11.5 13.5l1.4-1.2" /></svg>
