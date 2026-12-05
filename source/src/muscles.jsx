import bodyFront from './body_front.webp'
import bodyBack from './body_back.webp'
// what each exercise trains: p = main muscles, s = helpers, say = the result in plain words
export const EX_MUSCLES = {
  // гантели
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

// muscle spots in body_front/back.webp pixels (370×740); only worked muscles are drawn, as a blurred red glow
const FRONT = {
  traps: [[166, 140, 14, 9], [206, 140, 14, 9]],
  delts: [[116, 162, 19, 24, -20], [256, 162, 19, 24, 20]],
  chest: [[152, 188, 32, 21, 8], [220, 188, 32, 21, -8]],
  biceps: [[101, 226, 13, 30, 12], [271, 226, 13, 30, -12]],
  forearms: [[78, 300, 12, 34, 14], [294, 300, 12, 34, -14]],
  abs: [[186, 268, 24, 52]],
  obliques: [[150, 272, 11, 34, -6], [222, 272, 11, 34, 6]],
  quads: [[150, 432, 27, 66, 4], [222, 432, 27, 66, -4]],
  calves: [[142, 572, 15, 42, 0], [230, 572, 15, 42, 0]],
}
const BACK = {
  traps: [[188, 162, 44, 30]],
  delts: [[118, 166, 19, 23, -20], [258, 166, 19, 23, 20]],
  upperBack: [[188, 206, 30, 24]],
  lats: [[150, 244, 22, 42, 12], [226, 244, 22, 42, -12]],
  triceps: [[103, 218, 13, 30, 12], [273, 218, 13, 30, -12]],
  forearms: [[80, 298, 12, 34, 14], [296, 298, 12, 34, -14]],
  lowerBack: [[188, 288, 22, 26]],
  glutes: [[164, 342, 27, 26], [212, 342, 27, 26]],
  hamstrings: [[156, 432, 22, 56, 3], [222, 432, 22, 56, -3]],
  calves: [[150, 562, 18, 42, 0], [228, 562, 18, 42, 0]],
}

export function BodyMap({ exId }) {
  const m = EX_MUSCLES[exId] || { p: [], s: [] }
  const side = (map, img, x, label, id) => (
    <g transform={`translate(${x} 0)`}>
      <mask id={id}><image href={img} width="370" height="740" /></mask>
      <image href={img} width="370" height="740" />
      <g mask={`url(#${id})`} filter="url(#bmGlow)">
        {Object.entries(map).flatMap(([k, list]) => {
          const t = m.p.includes(k) ? 'p' : m.s.includes(k) ? 's' : null
          return t ? list.map(([cx, cy, rx, ry, r = 0], i) =>
            <ellipse key={k + i} className={'mus ' + t} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${r} ${cx} ${cy})`} />) : []
        })}
      </g>
      <text x="185" y="768" className="bm-label">{label}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 760 780" className="bodymap" aria-hidden="true">
      <filter id="bmGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
      {side(FRONT, bodyFront, 0, 'спереди', 'bmF')}
      {side(BACK, bodyBack, 390, 'сзади', 'bmB')}
    </svg>
  )
}

export function MuscleCard({ exId }) {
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
    </div>
  )
}
