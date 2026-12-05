// what each exercise trains: p = main muscles, s = helpers
export const EX_MUSCLES = {
  dbBench: { p: ['chest'], s: ['delts', 'triceps'] },
  dbIncline: { p: ['chest', 'delts'], s: ['triceps'] },
  dbSeated: { p: ['delts'], s: ['triceps', 'traps'] },
  dbRow: { p: ['lats', 'upperBack'], s: ['biceps', 'forearms'] },
  curl: { p: ['biceps'], s: ['forearms'] },
  french: { p: ['triceps'], s: [] },
  fly: { p: ['chest'], s: ['delts'] },
  lateral: { p: ['delts'], s: ['traps'] },
  dbSquat: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'] },
  dbLunge: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'] },
  dbRow2: { p: ['lats', 'upperBack'], s: ['biceps', 'lowerBack'] },
  squat: { p: ['quads', 'glutes'], s: ['hamstrings', 'lowerBack'] },
  deadlift: { p: ['glutes', 'hamstrings', 'lowerBack'], s: ['quads', 'traps', 'forearms'] },
  rdl: { p: ['hamstrings', 'glutes'], s: ['lowerBack'] },
  bench: { p: ['chest'], s: ['delts', 'triceps'] },
  ohp: { p: ['delts'], s: ['triceps', 'traps'] },
  row: { p: ['lats', 'upperBack'], s: ['biceps', 'lowerBack'] },
  lunge: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'] },
}

export const MUSCLE_INFO = {
  chest: ['Грудные', 'Делают грудь шире и плотнее, футболка сидит лучше. Толкают вес от себя.'],
  delts: ['Дельты (плечи)', 'Ширина плеч и силуэт «V» — визуально тело шире, талия уже.'],
  biceps: ['Бицепс', 'Объём руки спереди, «горка» при сгибании. Сгибает локоть.'],
  triceps: ['Трицепс', 'Около ⅔ объёма руки — именно он делает руку толще. Разгибает локоть.'],
  forearms: ['Предплечья', 'Сильный хват и рельеф ниже локтя.'],
  traps: ['Трапеции', 'Мощная шея и верх спины, плечи не опускаются.'],
  lats: ['Широчайшие', 'Ширина спины — главная мышца V-силуэта.'],
  upperBack: ['Верх спины', 'Ровная осанка и плотная спина, плечи развёрнуты.'],
  lowerBack: ['Поясница', 'Держит корпус ровно, защищает спину в тяге и приседе.'],
  quads: ['Квадрицепс', 'Передняя поверхность бедра — сила и объём ног.'],
  glutes: ['Ягодицы', 'Форма и мощность: самые сильные мышцы тела, двигают таз.'],
  hamstrings: ['Бицепс бедра', 'Задняя поверхность бедра, бережёт колени, делает ногу объёмной сбоку.'],
  calves: ['Икры', 'Форма голени и устойчивость стопы.'],
}

const GROUP_OF = { chest: 'Грудь', delts: 'Плечи', biceps: 'Руки', triceps: 'Руки', forearms: 'Руки', traps: 'Спина', lats: 'Спина', upperBack: 'Спина', lowerBack: 'Спина', quads: 'Ноги', glutes: 'Ноги', hamstrings: 'Ноги', calves: 'Ноги' }
export const GROUPS = ['Ноги', 'Руки', 'Грудь', 'Спина', 'Плечи', 'Другое']
export const groupOf = exId => GROUP_OF[EX_MUSCLES[exId]?.p[0]] || 'Другое'

// stylised body, front (x≈50) and back (x≈150); each muscle shape gets class p / s / none
const SHAPES = {
  delts: [['e', 28, 38, 8, 7], ['e', 72, 38, 8, 7], ['e', 128, 38, 8, 7], ['e', 172, 38, 8, 7]],
  chest: [['e', 41, 48, 9.5, 7.5], ['e', 59, 48, 9.5, 7.5]],
  biceps: [['e', 24, 57, 5.2, 10], ['e', 76, 57, 5.2, 10]],
  forearms: [['e', 21, 81, 4.4, 11], ['e', 79, 81, 4.4, 11], ['e', 121, 81, 4.4, 11], ['e', 179, 81, 4.4, 11]],
  quads: [['e', 42, 123, 8, 20], ['e', 58, 123, 8, 20]],
  calves: [['e', 42, 166, 5.5, 15], ['e', 58, 166, 5.5, 15], ['e', 142, 166, 6, 14], ['e', 158, 166, 6, 14]],
  traps: [['p', 'M138 31 L162 31 L150 47 Z']],
  upperBack: [['e', 150, 52, 14, 8]],
  lats: [['e', 136, 66, 7, 13], ['e', 164, 66, 7, 13]],
  lowerBack: [['r', 143, 75, 14, 17]],
  triceps: [['e', 124, 57, 5.2, 10], ['e', 176, 57, 5.2, 10]],
  glutes: [['e', 142, 106, 9, 8], ['e', 158, 106, 9, 8]],
  hamstrings: [['e', 142, 131, 7.5, 16], ['e', 158, 131, 7.5, 16]],
}
const shape = (sh, cls, key) => sh[0] === 'e' ? <ellipse key={key} className={cls} cx={sh[1]} cy={sh[2]} rx={sh[3]} ry={sh[4]} />
  : sh[0] === 'r' ? <rect key={key} className={cls} x={sh[1]} y={sh[2]} width={sh[3]} height={sh[4]} rx="4" />
    : <path key={key} className={cls} d={sh[1]} />

export function BodyMap({ exId }) {
  const m = EX_MUSCLES[exId] || { p: [], s: [] }
  const cls = k => 'mus' + (m.p.includes(k) ? ' p' : m.s.includes(k) ? ' s' : '')
  return (
    <svg viewBox="0 0 200 196" className="bodymap" aria-hidden="true">
      {[50, 150].map(x => (
        <g key={x} className="body-base">
          <circle cx={x} cy="16" r="10" />
          <rect x={x - 4} y="24" width="8" height="8" rx="2" />
          <rect x={x - 21} y="30" width="42" height="70" rx="14" />
          <rect x={x - 18} y="94" width="36" height="16" rx="7" />
          <ellipse cx={x - 26} cy="60" rx="6" ry="16" /><ellipse cx={x + 26} cy="60" rx="6" ry="16" />
          <ellipse cx={x - 8} cy="140" rx="9" ry="44" /><ellipse cx={x + 8} cy="140" rx="9" ry="44" />
        </g>
      ))}
      <rect className={cls('abs')} x="42" y="58" width="16" height="34" rx="5" />
      {Object.entries(SHAPES).map(([k, list]) => list.map((sh, i) => shape(sh, cls(k), k + i)))}
      <text x="50" y="194" className="bm-label">спереди</text>
      <text x="150" y="194" className="bm-label">сзади</text>
    </svg>
  )
}

export function MuscleCard({ exId }) {
  const m = EX_MUSCLES[exId]
  if (!m) return null
  return (
    <div className="card muscle-card">
      <div className="mc-title">Что качает</div>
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
