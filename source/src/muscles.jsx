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

// smooth body silhouette (100×200) for both sides; muscles are clipped to it so they stay inside the outline
const BODY = 'M50 3c-7.5 0-12 5.2-12 12.5 0 5.4 2.6 9.4 6 11.4l-.6 4.6c-6.3 1.4-13.6 3.4-17.6 7.2-3.6 3.4-4.6 8.6-5.4 15.4l-3.2 24c-.9 6.4-2.4 12.4-2.2 17.2l3.6 1.2 3.4-14.4 4.6-21.4 2.2-9.2c.4 6.6.8 12.6.6 18.4-.2 7.2-2.2 13.8-3.4 20.6-1.9 10.4-2.4 21.6-1.4 32l2.4 30c.4 6.2.2 12 1 18.2h8.2l1-19.2 2-30.4 2.4-24.6h1.6l2.4 24.6 2 30.4 1 19.2h8.2c.8-6.2.6-12 1-18.2l2.4-30c1-10.4.5-21.6-1.4-32-1.2-6.8-3.2-13.4-3.4-20.6-.2-5.8.2-11.8.6-18.4l2.2 9.2 4.6 21.4 3.4 14.4 3.6-1.2c.2-4.8-1.3-10.8-2.2-17.2l-3.2-24c-.8-6.8-1.8-12-5.4-15.4-4-3.8-11.3-5.8-17.6-7.2l-.6-4.6c3.4-2 6-6 6-11.4C62 8.2 57.5 3 50 3z'
const FRONT = {
  delts: [['e', 28, 45, 8, 9, -25], ['e', 72, 45, 8, 9, 25]],
  chest: [['e', 40, 56, 11, 8, 8], ['e', 60, 56, 11, 8, -8]],
  biceps: [['e', 22.5, 67, 5, 11, 12], ['e', 77.5, 67, 5, 11, -12]],
  forearms: [['e', 17.5, 92, 4.6, 12, 12], ['e', 82.5, 92, 4.6, 12, -12]],
  abs: [['r', 43, 66, 14, 34]],
  obliques: [['e', 36.5, 84, 4.2, 11, -6], ['e', 63.5, 84, 4.2, 11, 6]],
  quads: [['e', 42.5, 128, 8.5, 22, 4], ['e', 57.5, 128, 8.5, 22, -4]],
  calves: [['e', 42, 174, 5, 14, 0], ['e', 58, 174, 5, 14, 0]],
}
const BACK = {
  traps: [['p', 'M50 28L64 41 50 58 36 41z']],
  delts: [['e', 28, 45, 8, 9, -25], ['e', 72, 45, 8, 9, 25]],
  upperBack: [['e', 50, 52, 12, 7, 0]],
  lats: [['e', 38, 68, 8, 15, 14], ['e', 62, 68, 8, 15, -14]],
  triceps: [['e', 22.5, 67, 5, 11, 12], ['e', 77.5, 67, 5, 11, -12]],
  forearms: [['e', 17.5, 92, 4.6, 12, 12], ['e', 82.5, 92, 4.6, 12, -12]],
  lowerBack: [['r', 44, 78, 12, 20]],
  glutes: [['e', 42, 112, 9, 9, 0], ['e', 58, 112, 9, 9, 0]],
  hamstrings: [['e', 42.5, 140, 7.5, 19, 3], ['e', 57.5, 140, 7.5, 19, -3]],
  calves: [['e', 42, 174, 6, 14, 0], ['e', 58, 174, 6, 14, 0]],
}
const shape = (sh, cls, key) => sh[0] === 'e'
  ? <ellipse key={key} className={cls} cx={sh[1]} cy={sh[2]} rx={sh[3]} ry={sh[4]} transform={`rotate(${sh[5]} ${sh[1]} ${sh[2]})`} />
  : sh[0] === 'r' ? <rect key={key} className={cls} x={sh[1]} y={sh[2]} width={sh[3]} height={sh[4]} rx="5" />
    : <path key={key} className={cls} d={sh[1]} />

export function BodyMap({ exId }) {
  const m = EX_MUSCLES[exId] || { p: [], s: [] }
  const cls = k => 'mus' + (m.p.includes(k) ? ' p' : m.s.includes(k) ? ' s' : '')
  const side = (map, x, label, id) => (
    <g transform={`translate(${x} 0)`}>
      <clipPath id={id}><path d={BODY} /></clipPath>
      <path d={BODY} className="body-base" />
      <g clipPath={`url(#${id})`}>
        {Object.entries(map).map(([k, list]) => list.map((sh, i) => shape(sh, cls(k), k + i)))}
        {id === 'bmF' && <path d="M50 66v34M43 77.5h14M43 88.5h14" className="abs-lines" />}
      </g>
      <path d={BODY} className="body-line" />
      <text x="50" y="214" className="bm-label">{label}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 210 218" className="bodymap" aria-hidden="true">
      {side(FRONT, 0, 'спереди', 'bmF')}
      {side(BACK, 110, 'сзади', 'bmB')}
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
