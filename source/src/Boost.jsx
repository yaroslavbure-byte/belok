import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import * as L from './logic.js'
import bodyFront from './body_front.webp'
import pill1 from './pills1.webp'
import pill2 from './pills2.webp'
import pill3 from './pills3.webp'
import bag1 from './bag_cre1.webp'
import bag2 from './bag_cre2.webp'
import bag3 from './bag_cre3.webp'
import bag4 from './bag_cre4.webp'
import jar1 from './jar_pre1.webp'
import jar2 from './jar_pre2.webp'
import jar3 from './jar_pre3.webp'
import jar4 from './jar_pre4.webp'
import jar5 from './jar_pre5.webp'
import jar6 from './jar_pre6.webp'

const hm = m => m >= 60 ? `${Math.floor(m / 60)} ч ${String(Math.round(m % 60)).padStart(2, '0')} мин` : `${Math.max(1, Math.round(m))} мин`

// tub + screw lid + scoop; lid unscrews, scoop dips and lifts a heap, then tips it out
function Tub({ kind }) {
  const pre = kind === 'pre'
  return (
    <svg viewBox="0 0 300 300" className={'tub ' + kind}>
      <defs>
        <linearGradient id={kind + 'Body'} x1="0" x2="1">
          <stop offset="0" stopColor={pre ? '#17121F' : '#E9EEF6'} /><stop offset=".55" stopColor={pre ? '#2B2238' : '#FFFFFF'} /><stop offset="1" stopColor={pre ? '#100C16' : '#CDD6E4'} />
        </linearGradient>
        <linearGradient id={kind + 'Label'} x1="0" x2="1">
          <stop offset="0" stopColor={pre ? '#FF4D8D' : '#3B82F6'} /><stop offset="1" stopColor={pre ? '#FF9F43' : '#22D3EE'} />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="268" rx="78" ry="10" fill="rgba(0,0,0,.25)" />
      <path d="M78 120 h144 l-6 140 a12 12 0 0 1 -12 11 h-108 a12 12 0 0 1 -12 -11z" fill={`url(#${kind}Body)`} />
      <rect x="84" y="160" width="132" height="64" rx="6" fill={`url(#${kind}Label)`} />
      {pre
        ? <path d="M156 168 l-22 30 h16 l-8 22 l26 -32 h-16z" fill="#fff" />
        : <g fill="#fff"><circle cx="150" cy="192" r="15" fill="none" stroke="#fff" strokeWidth="4" /><text x="150" y="198" textAnchor="middle" fontSize="16" fontWeight="900">Cr</text></g>}
      <ellipse cx="150" cy="120" rx="72" ry="12" fill={pre ? '#3A1F2E' : '#DCE4EE'} />
      <ellipse cx="150" cy="121" rx="64" ry="9" fill={pre ? '#FF7AB0' : '#FFFFFF'} className="powder-top" />
      <g className="lid">
        <rect x="72" y="96" width="156" height="26" rx="8" fill={pre ? '#FF4D8D' : '#2563EB'} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <rect key={i} x={84 + i * 18} y="99" width="6" height="20" rx="3" fill="rgba(255,255,255,.25)" />)}
      </g>
      <g className="scoop">
        <path d="M128 0 h44 l-5 30 a17 17 0 0 1 -34 0z" fill="#F5F7FA" stroke="#C9D1DC" strokeWidth="2" />
        <rect x="146" y="-62" width="8" height="64" rx="4" fill="#F5F7FA" stroke="#C9D1DC" strokeWidth="2" />
        <ellipse cx="150" cy="2" rx="22" ry="8" fill={pre ? '#FF7AB0' : '#FFFFFF'} className="heap" />
      </g>
    </svg>
  )
}

function Burst() {
  return (
    <svg viewBox="-100 -100 200 200" className="burst" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x="-2" y="-96" width="4" height="34" rx="2" transform={`rotate(${i * 22.5})`} />)}
    </svg>
  )
}

const JAR = [jar1, jar2, jar3, jar4, jar5, jar6]
const BAG = [bag1, bag2, bag3, bag4]
const BAG_AT = [0, 1500, 1950, 2450]  // after the fly-in + shake
const JAR_AT = [0, 1500, 1850, 2200, 2650, 3100]  // ms when each frame shows (after the fly-in + shake)

// design is picked by the user: a = bottom card, b = hero with rays, c = top banner
// shortcut: style stored in localStorage only — move into the profile once one is chosen
const styleOf = () => { try { return localStorage.getItem('fit.suppStyle') || 'b' } catch { return 'b' } }

function useFrames(times) {
  const [f, setF] = useState(0)
  useEffect(() => { const ts = times.map((t, i) => setTimeout(() => setF(i), t)); return () => ts.forEach(clearTimeout) }, [])
  return f
}

function SuppShow({ kind, frames, f, color, title, sub, note, pct, onClose, children }) {
  const v = styleOf()
  return createPortal(
    <div className={`ss ss-${v} ss-${kind}`} style={{ '--c': color }} onClick={onClose}>
      <div className="ss-box" onClick={e => children && e.stopPropagation()}>
        <div className="ss-art">
          {v === 'b' && <i className="ss-rays" />}
          <div className="ss-fly">{frames.map((src, i) => <img key={i} src={src} alt="" style={{ opacity: i === f ? 1 : 0 }} />)}</div>
          <i className="fly-flash" />
        </div>
        <div className="ss-text">
          <b>{title}</b>
          <span>{sub}</span>
          {pct != null && <div className="ss-bar"><i style={{ width: pct + '%' }} /></div>}
          <small>{note}</small>
          {children}
        </div>
      </div>
    </div>,
    document.body
  )
}

export function PreShow({ onDone }) {
  const f = useFrames(JAR_AT)
  return (
    <SuppShow kind="pre" frames={JAR} f={f} color="#4ADE80" title="Предтрен" sub="энергия · фокус · выносливость" note="пик через ≈1 ч · действует 3–5 ч">
      <div className="ss-btns">
        <button className="ss-yes" onClick={() => onDone(true)}>⚡ До тренировки</button>
        <button className="ss-no" onClick={() => onDone(false)}>Выпил после</button>
      </div>
    </SuppShow>
  )
}

export function CreatineShow({ from, to, days, onDone }) {
  const f = useFrames(BAG_AT)
  const [pct, setPct] = useState(from)
  useEffect(() => {
    const t = setTimeout(() => {
      const t0 = performance.now()
      const tick = n => { const k = Math.min(1, (n - t0) / 1100); setPct(Math.round(from + (to - from) * k)); if (k < 1) requestAnimationFrame(tick) }
      requestAnimationFrame(tick)
    }, 1500)
    return () => clearTimeout(t)
  }, [])
  const left = Math.max(0, Math.ceil((100 - to) / 100 * 24))
  return <SuppShow kind="cre" frames={BAG} f={f} color="#38BDF8" title={`Креатин · запас ${pct}%`} sub={`день ${days} из ~24`} pct={pct}
    note={to >= 100 ? 'бак полный — 3–5 г в день держат уровень · нажми, чтобы закрыть' : `до полного ≈ ${left} дн. · нажми, чтобы закрыть`} onClose={onDone} />
}

const PILLS = [pill1, pill2, pill3]
// blister spins in, a pill gets pushed out and drops
export function PillsShow({ onDone }) {
  const f = useFrames([0, 1500, 2100])
  return <SuppShow kind="pills" frames={PILLS} f={f} color="#F472B6" title="Таблетки" sub="приняла ✓" note="отмечено на сегодня · нажми, чтобы закрыть" onClose={onDone} />
}

// pinned under the header while the pre-workout works; tap → buffs and an off switch
export function BoostChip({ entry, onOff }) {
  const [now, setNow] = useState(Date.now())
  const [open, setOpen] = useState(false)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 20000); return () => clearInterval(t) }, [])
  const b = L.boostPhase(entry.boost, now)
  if (b.phase === 'off') return null
  const text = { up: `разгон · пик через ${hm(b.left)}`, peak: `на пике · ещё ${hm(b.left)}`, fade: `спадает · ${hm(b.left)}` }[b.phase]
  const buffs = [['Энергия', 1], ['Фокус', 0.9], ['Выносливость', 0.8], ['Сила', 0.45]]
  return (
    <div className={'boost-chip ' + b.phase + (open ? ' open' : '')}>
      <button className="bc-head" onClick={() => setOpen(o => !o)}>
        <span className="bc-bolt">⚡</span>
        <span className="bc-t"><b>Предтрен</b><small>{text}</small></span>
        <span className="bc-meter"><i style={{ width: b.level * 100 + '%' }} /></span>
      </button>
      {open && <div className="bc-body">
        {buffs.map(([n, k]) => (
          <div key={n} className="bc-buff"><span>{n}</span><span className="bc-bar"><i style={{ width: k * b.level * 100 + '%' }} /></span></div>
        ))}
        <small>Это визуал, а не замер: кофеин 3–6 мг/кг в среднем даёт пару процентов к силе и выносливости.</small>
        <button className="ghost-btn" onClick={onOff}>Выключить буст</button>
      </div>}
    </div>
  )
}
