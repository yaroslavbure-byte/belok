import bodyFront from './body_front.webp'
import bodyBack from './body_back.webp'
import BODY_PATHS from './bodyPaths.js'
// what each exercise trains: p = main muscles, s = helpers, say = the result in plain words
export const EX_MUSCLES = {
  // гантели
  floorPress: { p: ['chest'], s: ['triceps', 'delts'], say: 'Грудь и трицепс сильнее — жим без скамьи, плечам безопаснее.' },
  floorFly: { p: ['chest'], s: ['delts'], say: 'Грудь шире по краям — пол не даёт опустить руки слишком низко.' },
  squeezePress: { p: ['chest'], s: ['triceps'], say: 'Середина груди плотнее — линия между грудными чётче.' },
  svend: { p: ['chest'], s: ['delts'], say: 'Внутренняя часть груди — можно делать стоя где угодно.' },
  floorPullover: { p: ['chest', 'lats'], s: ['triceps'], say: 'Грудная клетка и спина шире — торс объёмнее.' },
  declinePushup: { p: ['chest', 'delts'], s: ['triceps', 'abs'], say: 'Верх груди — как жим на наклонной, только без скамьи.' },
  dbPushup: { p: ['chest', 'triceps'], s: ['delts', 'abs'], say: 'Грудь растягивается сильнее — растёт лучше, чем от обычных отжиманий.' },
  dbBench: { p: ['chest'], s: ['delts', 'triceps'], say: 'Грудь станет шире и плотнее, футболка будет сидеть лучше.' },
  dbIncline: { p: ['chest', 'delts'], s: ['triceps'], say: 'Верх груди станет выпуклым — грудь «заполнит» футболку у ключиц.' },
  dbSeated: { p: ['delts'], s: ['triceps', 'traps'], say: 'Плечи станут шире — фигура превращается в букву V.' },
  dbOhp: { p: ['delts'], s: ['triceps', 'traps', 'abs'], say: 'Плечи станут круглыми и широкими, корпус крепче.' },
  dbRow: { p: ['lats', 'upperBack'], s: ['biceps', 'forearms'], say: 'Спина станет шире и толще, осанка ровнее.' },
  dbRow2: { p: ['lats', 'upperBack'], s: ['biceps', 'lowerBack'], say: 'Спина станет шире и мощнее сзади.' },
  curl: { p: ['biceps'], s: ['forearms'], say: 'Руки станут больше спереди — бицепс «горкой».' },
  concCurl: { p: ['biceps'], s: [], say: 'Бицепс станет выше и рельефнее — пик руки при сгибании.' },
  hammer: { p: ['biceps', 'forearms'], s: [], say: 'Руки станут толще сбоку, предплечья мощнее.' },
  french: { p: ['triceps'], s: [], say: 'Руки станут толще — трицепс это ⅔ объёма руки.' },
  frenchLying: { p: ['triceps'], s: [], say: 'Руки станут толще и плотнее сзади.' },
  kickback: { p: ['triceps'], s: ['delts'], say: 'Задняя часть руки подтянется и станет рельефной — без «кисели».' },
  fly: { p: ['chest'], s: ['delts'], say: 'Грудь растягивается и становится шире по краям.' },
  pullover: { p: ['chest', 'lats'], s: ['triceps'], say: 'Грудная клетка и спина шире — торс объёмнее.' },
  lateral: { p: ['delts'], s: ['traps'], say: 'Средние дельты — плечи станут шире в стороны, талия визуально уже.' },
  frontRaise: { p: ['delts'], s: ['chest'], say: 'Передние дельты — плечи станут объёмнее спереди.' },
  rearFly: { p: ['delts', 'upperBack'], s: [], say: 'Задние дельты — плечи круглые со всех сторон, осанка лучше.' },
  shrug: { p: ['traps'], s: ['forearms'], say: 'Трапеции вырастут — мощная шея и верх спины.' },
  dbSquat: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'], say: 'Ноги станут мускулистее, ягодицы крепче.' },
  dbLunge: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'], say: 'Ноги и ягодицы станут подтянутыми и сильными.' },
  dbRdl: { p: ['hamstrings', 'glutes'], s: ['lowerBack'], say: 'Задняя часть ног и ягодицы — нога объёмнее сбоку, попа крепче.' },
  dbCalf: { p: ['calves'], s: [], say: 'Икры станут больше — голень красивой формы.' },
  // штанга
  squat: { p: ['quads', 'glutes'], s: ['hamstrings', 'lowerBack'], say: 'Ноги станут большими и сильными — король упражнений.' },
  deadlift: { p: ['glutes', 'hamstrings', 'lowerBack'], s: ['quads', 'traps', 'forearms'], say: 'Всё тело станет сильнее: спина, ноги, хват.' },
  rdl: { p: ['hamstrings', 'glutes'], s: ['lowerBack'], say: 'Задняя поверхность ног и ягодицы станут крепкими.' },
  bench: { p: ['chest'], s: ['delts', 'triceps'], say: 'Грудь и руки станут мощнее — главный жим.' },
  ohp: { p: ['delts'], s: ['triceps', 'traps'], say: 'Плечи станут широкими и сильными.' },
  row: { p: ['lats', 'upperBack'], s: ['biceps', 'lowerBack'], say: 'Спина станет толще и шире.' },
  lunge: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'], say: 'Ноги и ягодицы станут сильными и рельефными.' },
  // кисть
  wristCurl: { p: ['forearms'], s: [], say: 'Предплечья станут толще, хват крепче.' },
  revWristCurl: { p: ['forearms'], s: [], say: 'Верх предплечья — рука ниже локтя станет рельефной.' },
  radial: { p: ['forearms'], s: [], say: 'Запястья крепче — меньше травм в жимах.' },
  pronation: { p: ['forearms'], s: [], say: 'Сильные вращения кисти — запястья и локти здоровее.' },
  fingerCurl: { p: ['forearms'], s: [], say: 'Пальцы станут цепкими, гантели не выскальзывают.' },
  farmer: { p: ['forearms', 'traps'], s: ['abs'], say: 'Железный хват и мощные трапеции.' },
  deadHang: { p: ['forearms'], s: ['lats'], say: 'Хват крепче, спина расслабляется и вытягивается.' },
  squeeze: { p: ['forearms'], s: [], say: 'Сильная кисть — рукопожатие как тиски.' },
  roller: { p: ['forearms'], s: ['delts'], say: 'Предплечья «забиваются» — рука толще ниже локтя.' },
  pinch: { p: ['forearms'], s: [], say: 'Сильные пальцы и большой палец — хват не сдаётся.' },
  // свой вес
  pullup: { p: ['lats', 'biceps'], s: ['upperBack', 'forearms'], say: 'Спина станет широкой — главный путь к V-силуэту.' },
  chinup: { p: ['biceps', 'lats'], s: ['forearms'], say: 'Бицепс и спина вырастут одновременно.' },
  dips: { p: ['triceps', 'chest'], s: ['delts'], say: 'Руки толще, низ груди плотнее.' },
  pushup: { p: ['chest', 'triceps'], s: ['delts', 'abs'], say: 'Грудь и руки крепче — можно делать где угодно.' },
  widePushup: { p: ['chest'], s: ['delts'], say: 'Грудь станет шире.' },
  diamondPushup: { p: ['triceps'], s: ['chest'], say: 'Руки станут толще — трицепс работает по максимуму.' },
  bodySquat: { p: ['quads', 'glutes'], s: ['calves'], say: 'Ноги и ягодицы подтянутся без всякого железа.' },
  bwLunge: { p: ['quads', 'glutes'], s: ['hamstrings'], say: 'Ноги станут рельефнее, баланс лучше.' },
  bridge: { p: ['glutes'], s: ['hamstrings', 'lowerBack'], say: 'Ягодицы станут крепче и выше, поясница не болит.' },
  hipThrust: { p: ['glutes'], s: ['hamstrings'], say: 'Лучшее упражнение на ягодицы: они растут и поднимаются.' },
  bulgarian: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'], say: 'Ягодицы и бёдра, каждая нога по отдельности — ровно и сильно.' },
  sumoSquat: { p: ['glutes', 'quads'], s: ['hamstrings'], say: 'Широкая стойка грузит ягодицы и внутреннюю часть бедра.' },
  stepUp: { p: ['quads', 'glutes'], s: ['calves'], say: 'Как подъём по лестнице, только с весом: ноги и попа.' },
  reverseLunge: { p: ['glutes', 'quads'], s: ['hamstrings'], say: 'Шаг назад бережёт колени и больше нагружает ягодицы.' },
  donkeyKick: { p: ['glutes'], s: ['hamstrings'], say: 'Точечно на ягодицы — подтягивает их форму.' },
  sideLeg: { p: ['glutes'], s: [], say: 'Боковая часть ягодиц — делает линию бёдер красивее.' },
  singleBridge: { p: ['glutes'], s: ['hamstrings'], say: 'Мост на одной ноге — вдвое тяжелее обычного, ягодицы горят.' },
  jacks: { p: ['calves', 'quads'], s: ['delts'], say: 'Разгоняет пульс за минуту — быстрое кардио без тренажёра.' },
  highKnees: { p: ['quads'], s: ['abs', 'calves'], say: 'Пульс вверх, ноги и пресс работают.' },
  skaters: { p: ['glutes', 'quads'], s: ['calves'], say: 'Прыжки в стороны: кардио плюс ягодицы.' },
  squatJump: { p: ['quads', 'glutes'], s: ['calves'], say: 'Взрывное кардио — жжёт много за короткое время.' },
  burpeeLite: { p: ['quads', 'chest'], s: ['delts', 'abs'], say: 'Всё тело и пульс — без прыжка, мягче для коленей.' },
  climberC: { p: ['abs'], s: ['delts', 'quads'], say: 'Пресс и пульс одновременно.' },
  // пресс
  crunch: { p: ['abs'], s: [], say: 'Верх пресса — кубики станут заметнее (при низком жире).' },
  legRaise: { p: ['abs'], s: [], say: 'Низ живота подтянется — нижние кубики.' },
  hangRaise: { p: ['abs', 'forearms'], s: ['obliques'], say: 'Весь пресс плюс хват — самое мощное упражнение на живот.' },
  plank: { p: ['abs'], s: ['obliques', 'delts'], say: 'Живот плоский и крепкий, спина защищена.' },
  bicycle: { p: ['obliques', 'abs'], s: [], say: 'Косые мышцы — бока подтянутые, талия красивее.' },
  twist: { p: ['obliques'], s: ['abs'], say: 'Бока и талия — живот выглядит собранным.' },
  climber: { p: ['abs'], s: ['quads', 'delts'], say: 'Пресс плюс сжигание ккал — сердце тоже работает.' },
}

export const MUSCLE_INFO = {
  chest: ['Грудные', 'Делают грудь шире и плотнее. Толкают вес от себя.'],
  delts: ['Дельты (плечи)', 'Ширина плеч и силуэт «V» — тело шире, талия уже.'],
  biceps: ['Бицепс', 'Объём руки спереди, «горка» при сгибании. Сгибает локоть.'],
  triceps: ['Трицепс', 'Около ⅔ объёма руки — именно он делает руку толще.'],
  forearms: ['Предплечья', 'Сильный хват и рельеф ниже локтя.'],
  traps: ['Трапеции', 'Мощная шея и верх спины.'],
  lats: ['Широчайшие', 'Ширина спины — главная мышца V-силуэта.'],
  upperBack: ['Верх спины', 'Ровная осанка, плечи развёрнуты.'],
  lowerBack: ['Поясница', 'Держит корпус ровно, защищает спину.'],
  quads: ['Квадрицепс', 'Передняя поверхность бедра — сила и объём ног.'],
  glutes: ['Ягодицы', 'Самые сильные мышцы тела — форма и мощность.'],
  hamstrings: ['Бицепс бедра', 'Задняя поверхность бедра, бережёт колени.'],
  calves: ['Икры', 'Форма голени и устойчивость стопы.'],
  abs: ['Пресс', 'Кубики и плоский живот, крепкий корпус.'],
  obliques: ['Косые', 'Бока и талия — живот выглядит собранным.'],
}

const GROUP_OF = { chest: 'Грудь', delts: 'Плечи', biceps: 'Руки', triceps: 'Руки', forearms: 'Кисть', traps: 'Спина', lats: 'Спина', upperBack: 'Спина', lowerBack: 'Спина', quads: 'Ноги', glutes: 'Ноги', hamstrings: 'Ноги', calves: 'Ноги', abs: 'Пресс', obliques: 'Пресс' }
export const GROUPS = ['Ноги', 'Руки', 'Грудь', 'Спина', 'Плечи', 'Пресс', 'Кисть', 'Другое']
export const groupOf = exId => GROUP_OF[EX_MUSCLES[exId]?.p[0]] || 'Другое'

// worked muscles light up red over the grey body; outlines traced from the user's markup (tools/musclemap.py)
// exId: one exercise (main / helper). load: { muscle: { r: strength 0..1, b: cardio 0..1, f: fading 0..1 } }
export function BodyMap({ exId, load }) {
  const m = EX_MUSCLES[exId] || { p: [], s: [] }
  const side = (view, img, x, label) => (
    <g transform={`translate(${x} 0)`}>
      <mask id={'bm-' + view} style={{ maskType: 'alpha' }}><image href={img} width="520" height="610" /></mask>
      <image href={img} width="520" height="610" />
      <g className="mus-glow" mask={`url(#bm-${view})`}><g filter="url(#bmGlow)">
        {Object.entries(BODY_PATHS[view]).map(([k, d]) => {
          if (load) {
            const l = load[k]
            return l && <g key={k}>
              {l.b > 0 && <path className="mus b" d={d} style={{ opacity: l.b }} />}
              {l.r > 0 && <path className="mus r" d={d} style={{ opacity: l.r }} />}
              {l.f > 0 && <path className="mus f" d={d} style={{ opacity: l.f }} />}
            </g>
          }
          const t = m.p.includes(k) ? 'p' : m.s.includes(k) ? 's' : null
          return t && <path key={k} className={'mus ' + t} d={d} />
        })}
      </g></g>
      <text x="260" y="640" className="bm-label">{label}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 1050 650" className="bodymap" aria-hidden="true">
      <filter id="bmGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3" /></filter>
      {side('front', bodyFront, 0, 'спереди')}
      {side('back', bodyBack, 530, 'сзади')}
    </svg>
  )
}

/* parts of the chest and shoulders: which one an exercise hits most (EMG studies: incline → upper chest, dips/decline → lower,
   lateral raise → side delt, rear fly/rows → rear delt, presses → front delt) */
export const ZONES = {
  chest: [['upper', 'верх груди', 'ключичная часть — заполняет грудь у ключиц'], ['mid', 'середина груди', 'грудинная часть — основной объём и линия посередине'], ['lower', 'низ груди', 'нижний край — чёткая граница груди снизу']],
  delts: [['front', 'передняя дельта', 'плечо спереди — жимы и подъёмы перед собой'], ['side', 'средняя дельта', 'плечо сбоку — ширина плеч, буква V'], ['rear', 'задняя дельта', 'плечо сзади — круглые плечи и осанка']],
}
// main parts first, then secondary (after '|')
const Z = (main, second = '') => ({ main: main.split(' ').filter(Boolean), second: second.split(' ').filter(Boolean) })
export const EX_ZONES = {
  dbBench: Z('mid', 'lower front'), floorPress: Z('mid', 'front'), bench: Z('mid', 'lower front'), squeezePress: Z('mid', 'upper'),
  dbIncline: Z('upper front'), declinePushup: Z('upper', 'front'), svend: Z('mid', 'upper'), fly: Z('mid', 'upper lower'), floorFly: Z('mid', 'upper'),
  pullover: Z('lower', 'mid'), floorPullover: Z('lower', 'mid'), dips: Z('lower', 'front'), pushup: Z('mid', 'lower front'), widePushup: Z('mid', 'lower front'),
  dbPushup: Z('mid', 'lower front'), diamondPushup: Z('', 'mid front'), burpeeLite: Z('', 'mid front'),
  dbSeated: Z('front', 'side'), dbOhp: Z('front', 'side'), ohp: Z('front', 'side upper'), lateral: Z('side'), frontRaise: Z('front', 'upper'),
  rearFly: Z('rear'), dbRow: Z('', 'rear'), dbRow2: Z('', 'rear'), row: Z('', 'rear'), shrug: Z('', 'side'),
}
const zoneOf = (muscle, z) => ZONES[muscle].find(x => x[0] === z)
export const zoneName = z => (zoneOf('chest', z) || zoneOf('delts', z))[1]

// small schematic: the chest in 3 bands and the shoulder in 3 heads, lit by what the exercise hits
export function ZoneMap({ exId }) {
  const ez = EX_ZONES[exId]
  if (!ez) return null
  const lvl = z => ez.main.includes(z) ? 'on' : ez.second.includes(z) ? 'half' : ''
  const chest = ZONES.chest.some(([z]) => lvl(z)), delts = ZONES.delts.some(([z]) => lvl(z))
  const pec = 'M60,16 C44,11 22,13 15,24 C10,36 15,55 33,60 C45,63 55,58 60,52 Z'
  const sector = (a0, a1, r0 = 13, r1 = 30, cx = 60, cy = 44) => {
    const p = (a, r) => `${cx + r * Math.cos(a * Math.PI / 180)},${cy + r * Math.sin(a * Math.PI / 180)}`
    return `M${p(a0, r0)} L${p(a0, r1)} A${r1},${r1} 0 0 1 ${p(a1, r1)} L${p(a1, r0)} A${r0},${r0} 0 0 0 ${p(a0, r0)} Z`
  }
  const lit = [...ez.main, ...ez.second].map(zoneName)
  return (
    <div className="zone-map">
      {chest && <div className="zm-part">
        <svg viewBox="0 0 120 70" width="120" height="70">
          <defs>{[['u', 0, 31], ['m', 31, 15], ['l', 46, 30]].map(([id, y, h]) => <clipPath key={id} id={'zc' + id}><rect x="0" y={y} width="120" height={h} /></clipPath>)}</defs>
          {['u', 'm', 'l'].map((id, i) => [pec, pec].map((d, j) => (
            <path key={id + j} d={d} transform={j ? 'translate(123,0) scale(-1,1)' : 'translate(-3,0)'} clipPath={`url(#zc${id})`} className={'zm ' + lvl(['upper', 'mid', 'lower'][i])} />
          )))}
          <path d="M14,31 H106 M14,46 H106" stroke="#fff" strokeWidth="1.6" />
        </svg>
        <small>грудь</small>
      </div>}
      {delts && <div className="zm-part">
        <svg viewBox="0 0 120 70" width="120" height="70">
          <rect x="52" y="44" width="16" height="26" rx="8" className="zm-arm" />
          <path d={sector(180, 240)} className={'zm ' + lvl('front')} />
          <path d={sector(240, 300)} className={'zm ' + lvl('side')} />
          <path d={sector(300, 360)} className={'zm ' + lvl('rear')} />
          <text x="22" y="66" className="zm-t">перед</text><text x="98" y="66" className="zm-t" textAnchor="end">зад</text>
        </svg>
        <small>плечо сбоку</small>
      </div>}
      <div className="zm-names">{ez.main.map(z => <b key={z}>{zoneName(z)}</b>)}{ez.second.length > 0 && <span>немного: {ez.second.map(zoneName).join(', ')}</span>}</div>
    </div>
  )
}

export function MuscleCard({ exId, name }) {
  const m = EX_MUSCLES[exId]
  if (!m) return null
  return (
    <div className="card muscle-card">
      <div className="mc-say">{m.say}</div>
      <div className="mc-body">
        <BodyMap exId={exId} />
        <div className="mc-list">
          {m.p.map(k => <div key={k} className="mc-item p"><b>{MUSCLE_INFO[k][0]}</b><span>{MUSCLE_INFO[k][1]}</span></div>)}
          {m.s.length > 0 && <div className="mc-help">помогают: {m.s.map(k => MUSCLE_INFO[k][0].toLowerCase()).join(', ')}</div>}
        </div>
      </div>
      <ZoneMap exId={exId} />
      {name && <a className="mc-video" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' техника выполнения')}`} target="_blank" rel="noopener noreferrer">▶ Как делать — видео</a>}
    </div>
  )
}

const BIG = ['chest', 'lats', 'delts', 'quads', 'hamstrings', 'glutes', 'biceps', 'triceps', 'abs']
const BIKE = { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'] }
// hard sets per muscle in one session: ~2–5 is a normal dose, 6–10 a hard one (Schoenfeld 2017 volume reviews)
export const setLevel = n => n < 2 ? 'легко' : n < 5 ? 'нормально' : n < 9 ? 'тяжело' : 'на пределе'

// what the day did to the body: red = strength sets (main 1, helper ½), blue = cardio by ride load
export function dayMuscles(today, before, rideLoad) {
  const sets = {}, load = {}
  for (const e of today) if (e.type === 'set' && EX_MUSCLES[e.exId]) {
    for (const k of EX_MUSCLES[e.exId].p) sets[k] = (sets[k] || 0) + 1
    for (const k of EX_MUSCLES[e.exId].s) sets[k] = (sets[k] || 0) + 0.5
  }
  for (const [k, n] of Object.entries(sets)) load[k] = { r: Math.min(1, 0.3 + n / 8), b: 0 }
  const cardio = today.filter(e => e.type === 'bike').reduce((a, e) => a + rideLoad(e), 0)
  if (cardio) for (const [ks, w] of [[BIKE.p, 1], [BIKE.s, 0.6]]) for (const k of ks)
    load[k] = { r: 0, ...load[k], b: Math.min(1, 0.3 + cardio / 300) * w }
  const rows = Object.entries(sets).filter(([k]) => MUSCLE_INFO[k]).sort((a, b) => b[1] - a[1])
    .map(([k, n]) => ({ k, name: MUSCLE_INFO[k][0], sets: n, level: setLevel(n) }))
  const recent = new Set(before.filter(e => e.type === 'set' && EX_MUSCLES[e.exId]).flatMap(e => EX_MUSCLES[e.exId].p))
  const fresh = BIG.filter(k => !load[k] && !recent.has(k)).map(k => MUSCLE_INFO[k][0].toLowerCase())
  const light = rows.filter(r => r.sets < 2 && BIG.includes(r.k)).map(r => r.name.toLowerCase())
  return { load, rows, fresh: fresh.slice(0, 3), light, cardio }
}

// ride load → session level (Edwards TRIMP ≈ zone weight × minutes)
export const rideLevel = t => t < 60 ? 'легко' : t < 150 ? 'нормально' : t < 260 ? 'тяжело' : 'на пределе'

// last 6 weeks up to `date`: each set fades with a ~10-day half-life-ish decay (detraining starts after ~2 weeks off)
export function bodyTrend(entries, date, rideLoad) {
  const day = d => Date.parse(d) / 864e5, now = day(date)
  const score = {}, last = {}
  const put = (k, w, d) => { score[k] = (score[k] || 0) + w; if (!last[k] || d > last[k]) last[k] = d }
  for (const e of entries) {
    const age = now - day(e.date)
    if (age < 0 || age > 42) continue
    const w = Math.exp(-age / 10)
    if (e.type === 'set' && EX_MUSCLES[e.exId]) {
      for (const k of EX_MUSCLES[e.exId].p) put(k, w, e.date)
      for (const k of EX_MUSCLES[e.exId].s) put(k, w / 2, e.date)
    }
    if (e.type === 'bike') for (const k of [...BIKE.p, ...BIKE.s]) put('~' + k, w * rideLoad(e) / 120, e.date)
  }
  const load = {}, grow = [], fade = []
  for (const k of Object.keys(score)) {
    const m = k.replace('~', ''), off = now - day(last[k])
    const l = load[m] ||= { r: 0, b: 0, f: 0 }
    if (k[0] === '~') { if (off < 10) l.b = Math.min(1, 0.25 + score[k] / 8); continue }
    if (off >= 10) { l.f = 0.55; if (MUSCLE_INFO[m]) fade.push({ name: MUSCLE_INFO[m][0], off }) }
    else { l.r = Math.min(1, 0.25 + score[k] / 10); if (MUSCLE_INFO[m] && score[k] >= 1) grow.push(MUSCLE_INFO[m][0]) }
  }
  fade.sort((a, b) => b.off - a.off)
  return { load, grow, fade }
}

const TARGET = ['chest', 'lats', 'upperBack', 'delts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'abs', 'forearms', 'calves']
const SMALL = ['abs', 'forearms', 'calves']  // recover within a day
const PARTNERS = { triceps: ['biceps', 'delts', 'chest'], biceps: ['triceps', 'lats'], forearms: ['biceps', 'triceps'], delts: ['chest'],
  upperBack: ['lats'], lats: ['upperBack'], hamstrings: ['quads', 'glutes'], glutes: ['quads', 'hamstrings'], calves: ['quads', 'hamstrings'], quads: ['glutes', 'hamstrings'] }
// advice for today from the last 7 days: big muscles rest ~48 h after a hard day (≥3 sets);
// ~10 hard sets per muscle a week is the usual growth target (Schoenfeld 2017) → suggest the most behind
export function todayPlan(entries, today, names) {
  const day = d => Math.round((Date.parse(today) - Date.parse(d)) / 864e5)
  const week = {}, yday = {}, recent = {}, zweek = {}
  for (const e of entries) {
    const ago = day(e.date)
    if (e.type !== 'set' || !EX_MUSCLES[e.exId] || ago < 0 || ago > 6) continue
    const m = EX_MUSCLES[e.exId], ez = EX_ZONES[e.exId]
    if (ez) for (const [zs, w] of [[ez.main, 1], [ez.second, 0.5]]) for (const z of zs) zweek[z] = (zweek[z] || 0) + w
    for (const [ks, w] of [[m.p, 1], [m.s, 0.5]]) for (const k of ks) {
      week[k] = (week[k] || 0) + w
      if (ago === 1) yday[k] = (yday[k] || 0) + w
      if (ago <= 2 && w === 1) recent[k] = Math.max(recent[k] || 0, ago < 2 ? 12 : 3)  // yesterday/today counts most
    }
  }
  const rest = TARGET.filter(k => !SMALL.includes(k) && (yday[k] || 0) >= 3)
  // chest / shoulders: aim at the part that got least this week, with an exercise that hits it
  const zoneFor = k => ZONES[k] && [...ZONES[k]].sort((a, b) => (zweek[a[0]] || 0) - (zweek[b[0]] || 0))[0][0]
  const BENCH = ['dbBench', 'dbIncline', 'fly', 'pullover', 'bench']  // no bench at home: offer these only if nothing else fits
  const exForZone = (k, z) => Object.keys(names).filter(id => EX_ZONES[id]?.main.includes(z) && EX_MUSCLES[id]?.p.includes(k)).sort((a, b) => BENCH.includes(a) - BENCH.includes(b))[0]
  const exFor = k => Object.keys(names).find(id => EX_MUSCLES[id]?.p[0] === k) || Object.keys(names).find(id => EX_MUSCLES[id]?.p.includes(k))
  // first finish the area you were working (arms done → triceps, forearms), then quick small muscles, then whatever lags most
  const boost = k => Math.max(0, ...(PARTNERS[k] || []).map(o => recent[o] || 0))
  const near = k => boost(k) > 0
  const rank = k => (week[k] || 0) - boost(k)
  const open = TARGET.filter(k => !rest.includes(k) && (week[k] || 0) < 10).sort((a, b) => rank(a) - rank(b))
  // two big muscles that lag this week + one small one "a little" → whole body evens out over the week
  const todo = [...open.filter(k => !SMALL.includes(k)).slice(0, 2), ...open.filter(k => SMALL.includes(k)).slice(0, 1)]
    .map(k => ({ k, name: MUSCLE_INFO[k][0], zone: zoneFor(k) && zoneName(zoneFor(k)), week: week[k] || 0, ex: names[(zoneFor(k) && exForZone(k, zoneFor(k))) || exFor(k)], why: near(k) ? 'добей зону, что качал' : SMALL.includes(k) ? 'восстанавливается быстро' : 'отстаёт за неделю' }))
  return { todo, rest: rest.map(k => ({ name: MUSCLE_INFO[k][0], sets: yday[k] })) }
}
