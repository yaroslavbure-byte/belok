import { useEffect, useState } from 'react'
import bpBase from './bp_base.webp'
import bpArm from './bp_arm.webp'
import bpBell from './bp_bell.webp'

// the user's own drawing split into layers: arms fold toward the shoulder while the dumbbells follow the hands
const LAYER_POSES = { dbBench: { base: bpBase, arm: bpArm, bell: bpBell, shoulder: 46.85, hand: 19.96, ratio: 320 / 288 } }

const INK = '#2B1B3A', FRONT = '#FF8A3D', BACK = '#FF5E8A', BODY = '#FF6F61'

// standing legs + torso, side view
const S = { h: [60, 28], n: [60, 38], p: [60, 68], k1: [58, 89], f1: [57, 110], k2: [62, 89], f2: [63, 110] }
const hang = { e1: [61, 53], w1: [62, 70], e2: [61, 53], w2: [62, 70] }
const bench = { bench: [36, 80, 64] }
const lie = { h: [94, 70], n: [84, 74], p: [50, 74], k1: [32, 86], f1: [30, 110], k2: [34, 86], f2: [33, 110], ...bench }
const sqDown = { h: [62, 49], n: [56, 58], p: [42, 86], k1: [64, 88], f1: [59, 110], k2: [67, 88], f2: [62, 110] }
const lungeDown = { h: [58, 42], n: [58, 52], p: [58, 82], k1: [46, 104], f1: [30, 107], k2: [80, 84], f2: [80, 110] }
const rowBody = { h: [85, 44], n: [76, 50], p: [50, 68], k1: [58, 89], f1: [56, 110], k2: [61, 89], f2: [59, 110] }
const seat = { h: [56, 38], n: [56, 48], p: [56, 78], k1: [74, 80], f1: [74, 110], k2: [77, 80], f2: [77, 110], box: [44, 80, 22] }
const bar = (x, y) => ({ plate: [x, y] })
const db2 = (a, b) => ({ db: [a, b] })

// front view: shoulders s1/s2, legs apart
const F = { front: true, h: [60, 26], n: [60, 36], s1: [49, 39], s2: [71, 39], p: [60, 68], k1: [53, 89], f1: [51, 110], k2: [67, 89], f2: [69, 110] }
const armsOut = { e1: [34, 40], w1: [18, 42], e2: [86, 40], w2: [102, 42] }

export const POSES = {
  squat: [
    { ...sqDown, e1: [46, 64], w1: [54, 56], e2: [47, 65], w2: [55, 56], ...bar(54, 56) },
    { ...S, e1: [48, 44], w1: [56, 36], e2: [50, 46], w2: [57, 36], ...bar(57, 36) },
  ],
  deadlift: [
    { h: [75, 50], n: [66, 56], p: [42, 80], k1: [62, 92], f1: [58, 110], k2: [65, 92], f2: [61, 110], e1: [67, 72], w1: [67, 88], e2: [67, 72], w2: [67, 88], ...bar(67, 94) },
    { ...S, ...hang, ...bar(62, 72) },
  ],
  rdl: [
    { h: [87, 54], n: [77, 58], p: [48, 66], k1: [58, 88], f1: [57, 110], k2: [61, 88], f2: [60, 110], e1: [77, 73], w1: [77, 88], e2: [77, 73], w2: [77, 88], ...bar(77, 90) },
    { ...S, ...hang, ...bar(62, 72) },
  ],
  bench: [
    { ...lie, e1: [72, 86], w1: [78, 66], e2: [72, 86], w2: [78, 66], ...bar(78, 64) },
    { ...lie, e1: [83, 58], w1: [82, 42], e2: [83, 58], w2: [82, 42], ...bar(82, 40) },
  ],
  ohp: [
    { ...S, e1: [54, 52], w1: [62, 38], e2: [55, 53], w2: [63, 38], ...bar(62, 36) },
    { ...S, e1: [61, 24], w1: [61, 8], e2: [62, 24], w2: [62, 8], ...bar(61, 8) },
  ],
  row: [
    { ...rowBody, e1: [76, 66], w1: [76, 82], e2: [76, 66], w2: [76, 82], ...bar(76, 84) },
    { ...rowBody, e1: [64, 56], w1: [72, 68], e2: [64, 56], w2: [72, 68], ...bar(72, 70) },
  ],
  lunge: [
    { ...lungeDown, e1: [48, 58], w1: [56, 50], e2: [49, 59], w2: [57, 50], ...bar(56, 50) },
    { ...S, e1: [48, 44], w1: [56, 36], e2: [50, 46], w2: [57, 36], ...bar(57, 36) },
  ],
  dbBench: [
    { ...lie, e1: [72, 88], w1: [76, 68], e2: [72, 88], w2: [76, 68], ...db2(true, true) },
    { ...lie, e1: [83, 58], w1: [83, 42], e2: [83, 58], w2: [83, 42], ...db2(true, true) },
  ],
  dbSeated: [
    { ...seat, e1: [58, 64], w1: [62, 48], e2: [59, 64], w2: [63, 48], ...db2(true, true) },
    { ...seat, e1: [57, 32], w1: [57, 16], e2: [58, 32], w2: [58, 16], ...db2(true, true) },
  ],
  dbRow: [
    { h: [86, 50], n: [76, 54], p: [46, 66], k1: [46, 88], f1: [46, 110], k2: [66, 78], f2: [88, 78], e1: [80, 66], w1: [82, 78], e2: [74, 70], w2: [74, 86], box: [62, 80, 40], ...db2(false, true) },
    { h: [86, 50], n: [76, 54], p: [46, 66], k1: [46, 88], f1: [46, 110], k2: [66, 78], f2: [88, 78], e1: [80, 66], w1: [82, 78], e2: [62, 58], w2: [68, 70], box: [62, 80, 40], ...db2(false, true) },
  ],
  curl: [
    { ...S, e1: [60, 54], w1: [62, 71], e2: [61, 54], w2: [63, 71], ...db2(true, true) },
    { ...S, e1: [60, 54], w1: [70, 41], e2: [61, 54], w2: [71, 41], ...db2(true, true) },
  ],
  french: [
    { ...seat, e1: [60, 28], w1: [48, 40], e2: [61, 28], w2: [49, 40], ...db2(false, true) },
    { ...seat, e1: [57, 32], w1: [57, 15], e2: [58, 32], w2: [58, 15], ...db2(false, true) },
  ],
  fly: [
    { ...F, bench: [50, 14, 20, 'v'], ...armsOut, ...db2(true, true) },
    { ...F, bench: [50, 14, 20, 'v'], e1: [46, 32], w1: [56, 30], e2: [74, 32], w2: [64, 30], ...db2(true, true) },
  ],
  lateral: [
    { ...F, e1: [45, 55], w1: [44, 72], e2: [75, 55], w2: [76, 72], ...db2(true, true) },
    { ...F, ...armsOut, ...db2(true, true) },
  ],
  dbSquat: [
    { ...sqDown, e1: [58, 74], w1: [60, 90], e2: [59, 74], w2: [61, 90], ...db2(true, true) },
    { ...S, ...hang, ...db2(true, true) },
  ],
  dbLunge: [
    { ...lungeDown, e1: [59, 68], w1: [60, 85], e2: [60, 68], w2: [61, 85], ...db2(true, true) },
    { ...S, ...hang, ...db2(true, true) },
  ],
  dbRow2: [
    { ...rowBody, e1: [76, 66], w1: [76, 82], e2: [77, 66], w2: [77, 82], ...db2(true, true) },
    { ...rowBody, e1: [64, 56], w1: [72, 68], e2: [65, 56], w2: [73, 68], ...db2(true, true) },
  ],
}

const Limb = ({ pts, color }) => {
  const d = 'M' + pts.map(p => p.join(' ')).join(' L')
  return (
    <>
      <path d={d} stroke={INK} strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={color} strokeWidth="6.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

const Dumbbell = ({ at, front }) => (
  <rect x={at[0] - (front ? 4 : 6)} y={at[1] - (front ? 6 : 4)} width={front ? 8 : 12} height={front ? 12 : 8} rx="2.5" fill={INK} />
)

function Pose({ f }) {
  const s1 = f.s1 || f.n, s2 = f.s2 || f.n
  return (
    <g>
      {f.bench && (f.bench[3] === 'v'
        ? <rect x={f.bench[0]} y={f.bench[1]} width={f.bench[2]} height="62" rx="5" fill="#E9DDF7" />
        : <g fill="#D9C8F0"><rect x={f.bench[0]} y={f.bench[1]} width={f.bench[2]} height="7" rx="3" /><rect x={f.bench[0] + 6} y={f.bench[1]} width="5" height={110 - f.bench[1]} /><rect x={f.bench[0] + f.bench[2] - 11} y={f.bench[1]} width="5" height={110 - f.bench[1]} /></g>)}
      {f.box && <rect x={f.box[0]} y={f.box[1]} width={f.box[2]} height={110 - f.box[1]} rx="4" fill="#D9C8F0" />}
      <Limb pts={[f.p, f.k1, f.f1]} color={BACK} />
      <Limb pts={[s1, f.e1, f.w1]} color={BACK} />
      {f.db?.[0] && <Dumbbell at={f.w1} front={f.front} />}
      <Limb pts={[f.n, f.p]} color={BODY} />
      <circle cx={f.h[0]} cy={f.h[1]} r="9" fill={FRONT} stroke={INK} strokeWidth="2.5" />
      <Limb pts={[f.p, f.k2, f.f2]} color={FRONT} />
      <Limb pts={[s2, f.e2, f.w2]} color={FRONT} />
      {f.db?.[1] && <Dumbbell at={f.w2} front={f.front} />}
      {f.plate && <><circle cx={f.plate[0]} cy={f.plate[1]} r="10" fill={INK} /><circle cx={f.plate[0]} cy={f.plate[1]} r="3.5" fill={FRONT} /></>}
    </g>
  )
}

// the user as a flat sticker character: dark short hair, no beard, blue palm shirt, khaki pants, white sneakers
const SKIN = '#F2A46C', SKIN_D = '#D9884F', HAIR = '#4A3326', SHIRT = '#2F7FD0', SHIRT_D = '#2468B0', PANTS = '#CFA77A', PANTS_D = '#B88D60'
const Palm = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity=".9">
    <path d="M0 0v4" stroke="#fff" strokeWidth=".9" /><path d="M0 0c-1.6-.4-2.6.4-3 1.2M0 0c1.6-.4 2.6.4 3 1.2M0 0c-.6-1.4-1.8-1.8-2.6-1.6M0 0c.6-1.4 1.8-1.8 2.6-1.6" stroke="#fff" strokeWidth=".9" fill="none" strokeLinecap="round" />
  </g>
)
const Bell = ({ x, y }) => (
  <g><rect x={x - 7} y={y - 1.6} width="14" height="3.2" rx="1.6" fill="#22252A" />
    <rect x={x - 9} y={y - 5} width="4.2" height="10" rx="1.6" fill="#15171A" /><rect x={x + 4.8} y={y - 5} width="4.2" height="10" rx="1.6" fill="#15171A" /></g>
)
function MeArm({ hand, back }) {
  const sh = back ? [57, 41] : [61, 41], el = back ? [56, 58] : [60, 58]
  const fore = `M${el[0]} ${el[1]} L${hand[0]} ${hand[1]}`
  return (
    <g>
      <path d={`M${sh[0]} ${sh[1]} L${el[0]} ${el[1]}`} stroke={back ? SKIN_D : SKIN} strokeWidth="7.5" strokeLinecap="round" />
      <path d={`M${sh[0]} ${sh[1]} L${(sh[0] + el[0]) / 2} ${(sh[1] + el[1]) / 2 + 1}`} stroke={back ? SHIRT_D : SHIRT} strokeWidth="11" strokeLinecap="round" />
      <path d={fore} stroke={back ? SKIN_D : SKIN} strokeWidth="6.5" strokeLinecap="round" />
      <Bell x={hand[0]} y={hand[1]} />
      <circle cx={hand[0]} cy={hand[1]} r="3.4" fill={back ? SKIN_D : SKIN} />
    </g>
  )
}
function Me({ hand }) {
  return (
    <g>
      <path d="M57 70l-1.5 34M63 70l1.5 34" stroke={PANTS} strokeWidth="9" strokeLinecap="round" />
      <path d="M57 72l-1.5 32" stroke={PANTS_D} strokeWidth="2" opacity=".5" />
      <path d="M50 106h11q2 0 2 2v1H49q-1 0-1-1.4 0-1.6 2-1.6zM60 106h11q3 0 3 2v1H60z" fill="#F4F5F7" stroke="#D5D9DE" strokeWidth=".8" />
      <MeArm hand={[hand[0] - 4, hand[1] - 1]} back />
      <path d="M51 40q9-5 18 0l2 30H49z" fill={SHIRT} />
      <path d="M57 39l3 8 3-8z" fill="#fff" />
      <path d="M56 39l4 9-3 3M64 39l-4 9 3 3" stroke={SHIRT_D} strokeWidth="1.3" fill="none" />
      <Palm x={54} y={52} /><Palm x={65} y={57} s={.9} /><Palm x={55} y={63} s={.8} /><Palm x={66} y={46} s={.8} />
      <rect x="58" y="31" width="5" height="8" rx="2" fill={SKIN_D} />
      <circle cx="61" cy="24" r="9.5" fill={SKIN} />
      <path d="M70 23.5q2.4 1.2.4 2.8" stroke={SKIN} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M51.5 23q-1-11 9.5-12 9 0 10 7l-3 .5q-4-3-9-2.4-1.5 3-1.5 6.5l-2 2z" fill={HAIR} />
      <circle cx="56.5" cy="25" r="2.4" fill={SKIN_D} />
      <circle cx="66.5" cy="23" r="1.1" fill="#1D1B1A" />
      <path d="M64.5 20q2.2-.9 4.2.1" stroke={HAIR} strokeWidth="1.3" strokeLinecap="round" />
      <path d="M65 29q2 .8 3.6-.2" stroke="#B5653A" strokeWidth="1" fill="none" strokeLinecap="round" />
      <MeArm hand={hand} />
    </g>
  )
}
const ME_POSES = { curl: [[63, 73], [70, 45]] }

export default function Figure({ pose, size = 120 }) {
  const lp = LAYER_POSES[pose]
  if (lp) return (
    <div className="img-fig" style={{ width: size, height: size }} aria-hidden="true">
      <div className="lp" style={{ aspectRatio: lp.ratio, '--sh': lp.shoulder + '%', '--drop': (lp.shoulder - lp.hand) * 0.7 + '%' }}>
        <img src={lp.base} alt="" />
        <img src={lp.arm} alt="" className="lp-arm" />
        <img src={lp.bell} alt="" className="lp-bell" />
      </div>
    </div>
  )
  return <SvgFigure pose={pose} size={size} />
}

function SvgFigure({ pose, size }) {
  const [up, setUp] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setUp(u => !u), 1000)
    return () => clearInterval(t)
  }, [])
  const me = ME_POSES[pose]
  const frames = POSES[pose] || POSES.curl
  return (
    <svg viewBox="0 0 120 116" width={size} height={size} aria-hidden="true">
      <defs><filter id="sticker" x="-20%" y="-20%" width="140%" height="140%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="d" />
        <feFlood floodColor="#fff" /><feComposite in2="d" operator="in" result="o" />
        <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor="#2B1B3A" floodOpacity=".18" in="o" result="s" />
        <feMerge><feMergeNode in="s" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter></defs>
      <line x1="8" y1="111" x2="112" y2="111" stroke="#F3D5D8" strokeWidth="3" strokeLinecap="round" />
      {me ? me.map((h, i) => (
        <g key={i} style={{ opacity: (i === 1) === up ? 1 : 0, transition: 'opacity .35s' }}><g transform="translate(60 111) scale(1.1) translate(-61 -110)"><Me hand={h} /></g></g>
      )) : frames.map((f, i) => (
        <g key={i} style={{ opacity: (i === 1) === up ? 1 : 0, transition: 'opacity .35s' }}><Pose f={f} /></g>
      ))}
    </svg>
  )
}
