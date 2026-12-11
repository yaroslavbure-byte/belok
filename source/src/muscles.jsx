import { useState } from 'react'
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
  pushupPlus: { p: ['serratus', 'chest'], s: ['triceps', 'delts'], say: 'Зубчатая — «пальцы» на рёбрах, лопатки прижаты и не торчат.' },
  dbPunch: { p: ['serratus', 'delts'], s: ['triceps'], say: 'Мышца боксёра: удар вперёд с дотягиванием плеча.' },
  floorPullover: { p: ['chest', 'lats'], s: ['triceps', 'serratus'], say: 'Грудная клетка и спина шире — торс объёмнее.' },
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
  serratus: ['Зубчатая', 'Мышца боксёра: «пальцы» на рёбрах у пресса, лопатки не торчат.'],
}

const GROUP_OF = { chest: 'Грудь', delts: 'Плечи', biceps: 'Руки', triceps: 'Руки', forearms: 'Кисть', traps: 'Спина', lats: 'Спина', upperBack: 'Спина', lowerBack: 'Спина', quads: 'Ноги', glutes: 'Ноги', hamstrings: 'Ноги', calves: 'Ноги', abs: 'Пресс', obliques: 'Пресс', serratus: 'Грудь' }
export const GROUPS = ['Ноги', 'Руки', 'Грудь', 'Спина', 'Плечи', 'Пресс', 'Кисть', 'Другое']
export const groupOf = exId => GROUP_OF[EX_MUSCLES[exId]?.p[0]] || 'Другое'

// worked muscles light up red over the grey body; outlines traced from the user's markup (tools/musclemap.py)
// exId: one exercise (main / helper). load: { muscle: { r: strength 0..1, b: cardio 0..1, f: fading 0..1 } }
// chest / shoulder parts drawn over the silhouette (body_*.webp pixels), left side; the right side is mirrored
// pec fibres fan out from the armpit: upper (clavicular), middle (sternal), lower (abdominal) — like an anatomy chart
const PEC = {
  upper: 'M246,121 C230,118 205,115 188,119 C181,123 178,130 180,137 Q214,133 246,141 Z',
  mid: 'M180,137 Q214,133 246,141 L246,163 C228,168 204,160 182,145 C181,142 180,140 180,137 Z',
  lower: 'M182,145 C204,160 228,168 246,163 L246,173 C236,180 218,180 205,174 C193,168 186,157 182,145 Z',
}
const DELTS = {
  front: {
    side: 'M190,111 C174,111 160,119 154,132 C149,142 148,151 150,157 L157,155 C160,140 166,125 178,115 Z',
    front: 'M190,111 L178,115 C166,125 160,140 157,155 L167,152 C173,147 178,142 180,137 C179,130 181,123 188,119 C192,116 196,114 200,113 C197,111 194,111 190,111 Z',
  },
  back: {
    side: 'M200,110 C186,110 175,118 171,130 C168,139 168,146 170,150 L180,147 C183,136 189,124 200,116 Z',
    rear: 'M200,110 L200,116 C189,124 183,136 180,147 L192,144 C204,138 214,128 222,116 C215,111 207,110 200,110 Z',
  },
}
const MIRROR = { front: 'translate(496,0) scale(-1,1)', back: 'translate(541,0) scale(-1,1)' }

// coloured chest / shoulder parts over one view of the silhouette (needs that view's alpha mask with id `${pre}-${view}`)
function zoneLayer(exId, view, pre) {
  const ez = EX_ZONES[exId]
  const parts = (list, faint) => Object.entries(list).map(([z, d]) => {
    const o = zoneOpacity(ez, z) || faint
    return o > 0 && [0, 1].map(j => <path key={z + j} d={d} transform={j ? MIRROR[view] : ''} className="pec-part" style={{ fill: ZONE_COLOR[z], fillOpacity: o }} />)
  })
  const chest = ZONES.chest.some(([z]) => zoneOpacity(ez, z)), delts = ZONES.delts.some(([z]) => zoneOpacity(ez, z))
  return <g mask={`url(#${pre}-${view})`}>
    {view === 'front' && chest && parts(PEC, 0.08)}
    {delts && parts(DELTS[view], 0.08)}
  </g>
}

// big close-up of the chest / shoulders, like an anatomy chart
function Closeup({ exId, view }) {
  const img = view === 'front' ? bodyFront : bodyBack
  const box = view === 'front' ? '138 92 220 112' : '158 92 228 100'
  return (
    <svg viewBox={box} className="zm-close" aria-hidden="true">
      <mask id={'zm-' + view} style={{ maskType: 'alpha' }}><image href={img} width="520" height="610" /></mask>
      <image href={img} width="520" height="610" />
      {zoneLayer(exId, view, 'zm')}
    </svg>
  )
}

const zoneOpacity = (ez, z) => ez.main.includes(z) ? 0.9 : ez.second.includes(z) ? 0.45 : 0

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
          if (EX_ZONES[exId] && (k === 'chest' || k === 'delts')) return null  // drawn part by part below
          const t = m.p.includes(k) ? 'p' : m.s.includes(k) ? 's' : null
          return t && <path key={k} className={'mus ' + t} d={d} />
        })}
      </g></g>
      {!load && EX_ZONES[exId] && zoneLayer(exId, view, 'bm')}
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
  chest: [['upper', 'верх груди', 'Ближе к ключицам. Поднимает руку вперёд-вверх и даёт объём верху груди — грудь «приподнятая».', 'Верхняя часть', 'ключичная'],
    ['mid', 'середина груди', 'Основная масса груди. Делает грудь полнее и шире.', 'Средняя часть', 'грудино-рёберная'],
    ['lower', 'низ груди', 'Ближе к рёбрам. Отвечает за нижний контур груди — форма и «глубина».', 'Нижняя часть', 'брюшная']],
  delts: [['front', 'передняя дельта', 'Плечо спереди. Работает во всех жимах и подъёмах рук перед собой.', 'Передняя дельта', 'плечо спереди'],
    ['side', 'средняя дельта', 'Плечо сбоку. Даёт ширину плеч — силуэт буквой V.', 'Средняя дельта', 'плечо сбоку'],
    ['rear', 'задняя дельта', 'Плечо сзади. Делает плечи круглыми и держит осанку.', 'Задняя дельта', 'плечо сзади']],
}
export const ZONE_COLOR = { upper: '#F0435A', mid: '#3B82F6', lower: '#22C55E', front: '#F97316', side: '#A855F7', rear: '#14B8A6' }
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
  const rows = Object.values(ZONES).filter(list => list.some(([z]) => zoneOpacity(ez, z))).flat()
  return (
    <div className="zone-map">
      <div className="zm-closes">
        {(ZONES.chest.some(([z]) => zoneOpacity(ez, z)) || zoneOpacity(ez, 'front') > 0 || zoneOpacity(ez, 'side') > 0) && <figure><Closeup exId={exId} view="front" /><figcaption>спереди</figcaption></figure>}
        {zoneOpacity(ez, 'rear') > 0 && <figure><Closeup exId={exId} view="back" /><figcaption>сзади</figcaption></figure>}
      </div>
      {rows.map(([z, , desc, title, sub]) => {
        const o = zoneOpacity(ez, z)
        return (
          <div key={z} className={'zm-row' + (o ? '' : ' off')} style={{ '--zc': ZONE_COLOR[z] }}>
            <i />
            <div><b>{title} <small>({sub})</small></b><span>{desc}</span></div>
            {o > 0 && <em>{o > 0.5 ? 'основная' : 'немного'}</em>}
          </div>
        )
      })}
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
// what the dose means for growth: 1 set barely counts, 2–4 grows, 5–8 the muscle is pumped (great), 9+ too much for one day
export const setLevel = n => n < 2 ? 'мало для роста' : n < 5 ? 'растут' : n < 9 ? 'забиты' : 'перегруз'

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
export const rideLevel = t => t < 60 ? 'разминка' : t < 150 ? 'жиросжигание' : t < 260 ? 'мощно' : 'на пределе'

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

const UPPER = ['chest', 'lats', 'upperBack', 'delts', 'biceps', 'triceps', 'abs', 'forearms', 'serratus']
// his plan: arms and torso only (legs get the bike); hers keeps the legs
const TARGET = typeof __HER__ !== 'undefined' && __HER__ ? [...UPPER, 'quads', 'hamstrings', 'glutes', 'calves'] : UPPER
const SMALL = ['abs', 'forearms', 'calves', 'serratus']  // recover within a day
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

// tap-to-pick anatomy map for «Что качаем?»: tap a muscle or its label; anchors = centre of each muscle's side (from bodyPaths)
const PICK = {
  front: { L: { delts: [174, 131], chest: [224, 148], biceps: [154, 174], serratus: [194, 198], forearms: [90, 225] },
    R: { traps: [274, 104], abs: [269, 262], obliques: [289, 253], quads: [291, 370], calves: [296, 499] } },
  back: { L: { delts: [198, 128], upperBack: [244, 127], triceps: [172, 175], forearms: [113, 224], glutes: [234, 305], calves: [225, 497] },
    R: { traps: [280, 112], lats: [304, 198], lowerBack: [277, 249], hamstrings: [299, 382] } },
}
const PICK_VIEW = Object.fromEntries(['back', 'front'].flatMap(v => [...Object.keys(PICK[v].L), ...Object.keys(PICK[v].R)].map(k => [k, v])))
export function MusclePick({ value, allowed, onPick }) {
  const [view, setView] = useState(PICK_VIEW[value] || 'front')
  const img = view === 'front' ? bodyFront : bodyBack
  const can = k => allowed.includes(k)
  const labels = (side, x) => {
    let prev = -1e9
    return Object.entries(PICK[view][side]).sort((a, b) => a[1][1] - b[1][1]).map(([k, [ax, ay]]) => {
      const y = Math.max(ay, prev + 52); prev = y
      const lx = side === 'L' ? x + 8 : x - 8
      return <g key={k} className={'mp-lab' + (value === k ? ' on' : '') + (can(k) ? '' : ' off')} onClick={() => can(k) && onPick(k)}>
        <rect x={side === 'L' ? x - 205 : x} y={y - 30} width="205" height="46" fill="transparent" />
        <line x1={lx} y1={y - 8} x2={ax} y2={ay} /><circle cx={ax} cy={ay} r="5" />
        <text x={side === 'L' ? x : x} y={y} textAnchor={side === 'L' ? 'end' : 'start'}>{MUSCLE_INFO[k][0].replace(/ \(.*\)/, '')}</text>
      </g>
    })
  }
  return (
    <div className="mp">
      <div className="mf-gear">{[['front', 'Спереди'], ['back', 'Сзади']].map(([v, t]) => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{t}</button>)}</div>
      <svg viewBox="-215 0 995 620" className="mp-svg">
        <mask id={'mp-' + view} style={{ maskType: 'alpha' }}><image href={img} width="520" height="610" /></mask>
        <image href={img} width="520" height="610" />
        <g className="mus-glow" mask={`url(#mp-${view})`}>
          {Object.entries(BODY_PATHS[view]).map(([k, d]) => <path key={k} d={d} className={'mp-mus' + (value === k ? ' on' : '')} onClick={() => can(k) && onPick(k)} />)}
        </g>
        {labels('L', -20)}{labels('R', 540)}
      </svg>
    </div>
  )
}
