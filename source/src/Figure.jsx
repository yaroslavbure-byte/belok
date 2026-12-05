import { useEffect, useState } from 'react'
import bench1 from './bench1.webp'
import bench2 from './bench2.webp'
import seat1 from './seat1.webp'
import seat2 from './seat2.webp'
import row1 from './row1.webp'
import row2 from './row2.webp'
import french1 from './french1.webp'
import french2 from './french2.webp'
import incline1 from './incline1.webp'
import incline2 from './incline2.webp'
import lateral1 from './lateral1.webp'
import lateral2 from './lateral2.webp'
import dbsquat1 from './dbsquat1.webp'
import dbsquat2 from './dbsquat2.webp'
import dblunge1 from './dblunge1.webp'
import dblunge2 from './dblunge2.webp'
import row21 from './row21.webp'
import row22 from './row22.webp'
import bsquat1 from './bsquat1.webp'
import bsquat2 from './bsquat2.webp'
import bdead1 from './bdead1.webp'
import bdead2 from './bdead2.webp'
import brdl1 from './brdl1.webp'
import brdl2 from './brdl2.webp'
import bbench1 from './bbench1.webp'
import bbench2 from './bbench2.webp'
import bohp1 from './bohp1.webp'
import bohp2 from './bohp2.webp'
import brow1 from './brow1.webp'
import brow2 from './brow2.webp'
import blunge1 from './blunge1.webp'
import blunge2 from './blunge2.webp'
import curl1 from './curl1.webp'
import curl2 from './curl2.webp'

// the user's own drawn frames: [bottom, top] of the movement, crossfaded
const IMG_POSES = { dbBench: [bench1, bench2], dbSeated: [seat1, seat2], dbRow: [row1, row2], curl: [curl1, curl2],
  french: [french1, french2], dbIncline: [incline1, incline2], lateral: [lateral1, lateral2],
  dbSquat: [dbsquat1, dbsquat2], dbLunge: [dblunge1, dblunge2], dbRow2: [row21, row22],
  squat: [bsquat1, bsquat2], deadlift: [bdead1, bdead2], rdl: [brdl1, brdl2], bench: [bbench1, bbench2],
  ohp: [bohp1, bohp2], row: [brow1, brow2], lunge: [blunge1, blunge2] }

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


export default function Figure({ pose, size = 120 }) {
  if (IMG_POSES[pose]) return (
    <div className="img-fig" style={{ width: size, height: size }} aria-hidden="true">
      <img src={IMG_POSES[pose][0]} alt="" />
      <img src={IMG_POSES[pose][1]} alt="" className="img-top" />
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
  const frames = POSES[pose] || POSES.curl
  return (
    <svg viewBox="0 0 120 116" width={size} height={size} aria-hidden="true">
      <line x1="8" y1="111" x2="112" y2="111" stroke="#F3D5D8" strokeWidth="3" strokeLinecap="round" />
      {frames.map((f, i) => (
        <g key={i} style={{ opacity: (i === 1) === up ? 1 : 0, transition: 'opacity .35s' }}><Pose f={f} /></g>
      ))}
    </svg>
  )
}
