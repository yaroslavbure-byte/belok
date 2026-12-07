import { useEffect, useRef, useState } from 'react'
import * as L from './logic.js'
import { BASICS, byBarcode } from './basics.js'
import { searchLocal, foodTr } from './aurum.js'

// data lives in two places: the app's own file (survives updates) and localStorage; on start take whichever has more
const size = x => Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0
function usePersist(key, init) {
  const [v, setV] = useState(() => {
    let nat = null, loc = null
    try { nat = JSON.parse(window.Android?.load?.(key) || 'null') } catch { /* broken file */ }
    try { loc = JSON.parse(localStorage.getItem(key) || 'null') } catch { /* storage blocked */ }
    const best = size(nat) >= size(loc) ? nat ?? loc : loc
    return best ?? init
  })
  const first = useRef(true)
  useEffect(() => {
    const s = JSON.stringify(v)
    // never let the untouched default overwrite saved data on the first render
    if (first.current) { first.current = false; if (v === init) return }
    try { localStorage.setItem(key, s) } catch { /* storage full or blocked */ }
    window.Android?.save?.(key, s)
  }, [key, v])
  return [v, setV]
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const fmt = n => Math.round(n || 0).toLocaleString('ru-RU')
const fmt1 = n => (Math.round((n || 0) * 10) / 10).toLocaleString('ru-RU')
const num = s => parseFloat(String(s).replace(',', '.')) || 0
const A = () => window.Android
const parse = s => { try { return s ? JSON.parse(s) : null } catch { return null } }

/* ---------- product lookup: my products → local base → Open Food Facts online ---------- */
const OFF_FIELDS = 'product_name,product_name_sk,product_name_cs,product_name_en,product_name_de,generic_name,brands,nutriments,quantity,product_quantity,serving_quantity,image_front_small_url'
async function offProduct(code) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF_FIELDS}`)
  if (!r.ok) return null
  const j = await r.json()
  return j.status === 1 ? L.fromOff(code, j.product) : null
}
// search-a-licious: fast, no 10-requests-a-minute limit like the old cgi search (lesson from Aurum Food)
const pick = v => typeof v === 'string' ? v : Array.isArray(v) ? String(v[0] || '') : v && typeof v === 'object' ? String(Object.values(v)[0] || '') : ''
async function offSearch(q) {
  const one = async (query, sk) => {
    const r = await fetch('https://search.openfoodfacts.org/search?' + new URLSearchParams({ q: query + (sk ? ' countries_tags:"en:slovakia"' : ''), page_size: 30, langs: 'sk,cs,en,ru',
      fields: 'code,product_name,product_name_sk,product_name_cs,product_name_en,brands,nutriments,quantity,product_quantity,serving_quantity' }))
    if (!r.ok) return []
    const j = await r.json()
    return (j.hits || j.products || []).map(p => L.fromOff(String(p.code || ''), { ...p, product_name: pick(p.product_name_sk) || pick(p.product_name_cs) || pick(p.product_name) || pick(p.product_name_en), product_name_sk: '', product_name_cs: '', brands: pick(p.brands) }))
  }
  const lists = await Promise.all([one(q, true), one(q, false)].map(x => x.catch(() => [])))
  const seen = new Set()
  return lists.flat().filter(p => p && p.code && !seen.has(p.code) && seen.add(p.code))
}

/* ---------- photo: shown only if it really loads and looks like a product shot ---------- */
function Thumb({ img, size = 44 }) {
  const [ok, setOk] = useState(false)
  const src = L.imgUrl(img)
  useEffect(() => setOk(false), [src])
  if (!src) return null
  const check = e => { const { naturalWidth: w, naturalHeight: h } = e.target; setOk(w >= 40 && h >= 40 && w / h > 0.25 && w / h < 4) }
  return <img className="thumb" src={src} alt="" width={size} height={size} onLoad={check} onError={() => setOk(false)} style={{ display: ok ? 'block' : 'none', width: size, height: size }} />
}

/* ---------- kcal ring ---------- */
function Ring({ eaten, goal }) {
  const R = 78, C = 2 * Math.PI * R, k = Math.min(1, eaten / goal), over = eaten > goal
  return (
    <div className="ring">
      <svg viewBox="0 0 180 180" width="180" height="180">
        <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={over ? '#FF8A8A' : '#FF8FB8'} /><stop offset="1" stopColor={over ? '#E5484D' : '#9F7AEA'} /></linearGradient></defs>
        <circle cx="90" cy="90" r={R} fill="none" stroke="#2A2530" strokeWidth="14" />
        <circle className="ring-fill" cx="90" cy="90" r={R} fill="none" stroke="url(#rg)" strokeWidth="14" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - k)} transform="rotate(-90 90 90)" />
      </svg>
      <div className="ring-in"><b>{fmt(eaten)}</b><span>из {fmt(goal)} ккал</span></div>
      <div className="ring-left">{over ? `перебор ${fmt(eaten - goal)} ккал` : `осталось ${fmt(goal - eaten)} ккал`}</div>
    </div>
  )
}

function Macros({ t, g }) {
  const colors = { p: '#FF6FA3', f: '#E8B04A', c: '#9F7AEA' }
  return (
    <div className="card macros">
      <div className="mac3">{L.NUTRS.map(([k, name]) => (
        <div key={k} className="mac">
          <span>{name}</span><b>{fmt(t[k])}<small> / {g[k]} г</small></b>
          <div className="mbar"><i style={{ width: Math.min(100, t[k] / g[k] * 100) + '%', background: colors[k] }} /></div>
        </div>))}
      </div>
      <div className="extra">{L.EXTRA.map(([k, name]) => <span key={k} className={t[k] > g[k] && k !== 'fiber' ? 'warn' : ''}>{name} <b>{fmt1(t[k])}</b> / {g[k]} г</span>)}</div>
    </div>
  )
}

/* ---------- scanner: BarcodeDetector when the WebView has it, zxing otherwise ---------- */
function Scanner({ onCode, onClose }) {
  const video = useRef(null)
  const [typed, setTyped] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => {
    let stop = () => {}, done = false
    const hit = code => { if (done) return; done = true; navigator.vibrate?.(60); stop(); onCode(code) }
    ;(async () => {
      try {
        if ('BarcodeDetector' in window && (await window.BarcodeDetector.getSupportedFormats()).includes('ean_13')) {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
          stop = () => stream.getTracks().forEach(t => t.stop())
          video.current.srcObject = stream; await video.current.play()
          const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
          const tick = async () => { if (done) return; try { const r = await det.detect(video.current); if (r[0]) return hit(r[0].rawValue) } catch { /* frame not ready */ } setTimeout(tick, 150) }
          tick()
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser')
          const { DecodeHintType, BarcodeFormat } = await import('@zxing/library')
          const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]]])
          const ctl = await new BrowserMultiFormatReader(hints).decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current, r => r && hit(r.getText()))
          stop = () => ctl.stop()
          if (done) stop()
        }
      } catch { setErr('Нет доступа к камере. Разреши камеру или впиши штрихкод ниже.') }
    })()
    return () => { done = true; stop() }
  }, [])
  return (
    <div className="scan">
      <video ref={video} playsInline muted />
      <div className="scan-frame" />
      <div className="scan-top"><b>Наведи на штрихкод</b><button className="round-btn white" onClick={onClose} aria-label="Закрыть">✕</button></div>
      <div className="scan-bottom">
        {err && <p>{err}</p>}
        <div className="scan-type">
          <input className="field" inputMode="numeric" placeholder="или впиши цифры" value={typed} onChange={e => setTyped(e.target.value.replace(/\D/g, ''))} />
          <button className="round-btn orange" disabled={typed.length < 8} onClick={() => onCode(typed)} aria-label="Найти">›</button>
        </div>
      </div>
    </div>
  )
}

function Sheet({ title, onClose, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="sheet-head"><h1>{title}</h1><button className="round-btn white" onClick={onClose} aria-label="Закрыть">✕</button></div>
        {children}
      </div>
    </div>
  )
}

/* ---------- product → how many grams ---------- */
function Portion({ prod, grams0, meal0, meals, onSave, onDelete, onFix }) {
  const [meal, setMeal] = useState(meal0 || L.guessMeal())
  const [g, setG] = useState(String(grams0 || prod.serving_g || (prod.pack_g && prod.pack_g <= 150 ? prod.pack_g : 100)))
  const v = L.portion(prod, num(g))
  const chips = [[50, '50 г'], [100, '100 г'], [200, '200 г'], prod.serving_g && [prod.serving_g, `${prod.pname || 'порция'} · ${fmt1(prod.serving_g)} г`], prod.pack_g && [prod.pack_g, `вся упаковка ${fmt1(prod.pack_g)} г`]]
    .filter((x, i, all) => x && all.findIndex(y => y && y[0] === x[0]) === i)
  const r1 = v => String(Math.max(0, Math.round(v * 10) / 10))  // keep 12.5 as 12.5
  const step = d => setG(r1(num(g) + d))
  const sv = prod.serving_g, count = sv ? Math.round(num(g) / sv * 10) / 10 : 0
  const pcs = n => n === 1 ? 'порция' : n > 1 && n < 5 && Number.isInteger(n) ? 'порции' : 'порций'
  return (
    <>
      <div className="prod-head"><Thumb img={prod.img} size={64} /><div><b>{prod.name}</b><span>{[prod.brand, `${fmt(prod.kcal)} ккал на 100 г`].filter(Boolean).join(' · ')}</span></div></div>
      <div className="grams">
        <button className="step" onClick={() => step(-10)} aria-label="Минус 10 грамм">−10</button>
        <label><input inputMode="decimal" value={g} onChange={e => setG(e.target.value)} onFocus={e => e.target.select()} /><span>г</span></label>
        <button className="step" onClick={() => step(10)} aria-label="Плюс 10 грамм">+10</button>
      </div>
      {sv > 0 && <div className="portions">
        <button className="step" onClick={() => setG(r1(Math.max(0, (Math.ceil(count) - 1)) * sv))} aria-label="Минус порция">−</button>
        <span><b>{fmt1(count)}</b> {pcs(count)} <small>по {fmt1(sv)} г</small></span>
        <button className="step" onClick={() => setG(r1((Math.floor(count) + 1) * sv))} aria-label="Плюс порция">+</button>
      </div>}
      <div className="chips">{chips.map(([n, t]) => <button key={t} className={'chip' + (num(g) === n ? ' on' : '')} onClick={() => setG(String(n))}>{t}</button>)}</div>
      <div className="card por">
        <div className="por-k"><b>{fmt(v.kcal)}</b> ккал</div>
        <div className="por-m">{L.NUTRS.map(([k, n]) => <span key={k}>{n}<b>{v[k] == null ? '—' : fmt1(v[k]) + ' г'}</b></span>)}</div>
        <div className="por-x">{L.EXTRA.map(([k, n]) => v[k] != null && <span key={k}>{n} {fmt1(v[k])} г</span>)}</div>
      </div>
      {meals && <div className="chips meal-pick">{L.MEALS.map(([k, n, ic]) => <button key={k} className={'chip' + (meal === k ? ' on' : '')} onClick={() => setMeal(k)}>{ic} {n}</button>)}</div>}
      <button className="main-btn" disabled={!num(g)} onClick={() => onSave(num(g), meals ? meal : undefined)}>{grams0 ? 'Сохранить' : 'Добавить'}</button>
      <div className="sub-btns">
        {onFix && <button onClick={onFix}>На упаковке другое</button>}
        {onDelete && <button className="danger" onClick={onDelete}>Удалить</button>}
      </div>
    </>
  )
}

/* ---------- manual product: per 100 g like on the pack ---------- */
function ManualForm({ code, base, onSave }) {
  const [f, setF] = useState(() => ({ name: base?.name || '', kcal: base?.kcal ?? '', p: base?.p ?? '', fat: base?.f ?? '', c: base?.c ?? '', pack: base?.pack_g ?? '' }))
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const ok = f.name.trim() && num(f.kcal) > 0
  const save = () => onSave({ ...(base || {}), code: code || 'my' + uid(), name: f.name.trim(), kcal: num(f.kcal), p: num(f.p), f: num(f.fat), c: num(f.c), pack_g: num(f.pack) || null, src: 'my' })
  return (
    <>
      {code && !base && <p className="hint">Этого штрихкода нет в базах. Впиши с упаковки один раз — дальше он запомнится.</p>}
      <input className="field" placeholder="Название" value={f.name} onChange={set('name')} />
      <div className="lbl">На 100 г</div>
      <div className="row2">
        <input className="field" inputMode="decimal" placeholder="Ккал" value={f.kcal} onChange={set('kcal')} />
        <input className="field" inputMode="decimal" placeholder="Белки, г" value={f.p} onChange={set('p')} />
        <input className="field" inputMode="decimal" placeholder="Жиры, г" value={f.fat} onChange={set('fat')} />
        <input className="field" inputMode="decimal" placeholder="Углеводы, г" value={f.c} onChange={set('c')} />
      </div>
      <input className="field" inputMode="decimal" placeholder="Вес упаковки, г (необязательно)" value={f.pack} onChange={set('pack')} />
      <button className="main-btn" disabled={!ok} onClick={save}>Дальше</button>
    </>
  )
}

/* ---------- quick entry: just kcal and/or protein, no product (stored as a 100 g "product" with those totals) ---------- */
function Quick({ prod, meal0, meals, onSave, onDelete }) {
  const [k, setK] = useState(prod?.kcal ? String(prod.kcal) : '')
  const [pr, setPr] = useState(prod?.p ? String(prod.p) : '')
  const [meal, setMeal] = useState(meal0 || L.guessMeal())
  const ok = num(k) > 0 || num(pr) > 0
  const save = () => onSave({ code: 'quick', src: 'quick', name: num(k) ? (num(pr) ? 'Ккал и белок' : 'Ккал') : 'Белок', kcal: num(k) || Math.round(num(pr) * 4), p: num(pr) || null, f: null, c: null }, meals ? meal : undefined)
  return (
    <>
      <div className="row2 quick">
        <label>Ккал<input className="field" inputMode="decimal" placeholder="0" value={k} onChange={e => setK(e.target.value)} autoFocus /></label>
        <label>Белок, г<input className="field" inputMode="decimal" placeholder="0" value={pr} onChange={e => setPr(e.target.value)} /></label>
      </div>
      <p className="hint">Если впишешь только белок, ккал посчитаются сами: 4 ккал на грамм.</p>
      {meals && <div className="chips meal-pick">{L.MEALS.map(([m, n, ic]) => <button key={m} className={'chip' + (meal === m ? ' on' : '')} onClick={() => setMeal(m)}>{ic} {n}</button>)}</div>}
      <button className="main-btn" disabled={!ok} onClick={save}>{prod ? 'Сохранить' : 'Записать'}</button>
      {onDelete && <div className="sub-btns"><button className="danger" onClick={onDelete}>Удалить</button></div>}
    </>
  )
}

/* ---------- meals card ---------- */
function MealRing({ k, icon }) {
  const R = 25, C = 2 * Math.PI * R
  return (
    <div className="meal-ring">
      <svg viewBox="0 0 60 60" width="56" height="56">
        <circle cx="30" cy="30" r={R} fill="none" className="mr-bg" strokeWidth="5" />
        {k > 0 && <circle cx="30" cy="30" r={R} fill="none" className={'mr-fill' + (k > 1 ? ' over' : '')} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, k))} transform="rotate(-90 30 30)" />}
      </svg>
      <span>{icon}</span>
    </div>
  )
}
function Meals({ list, goal, open, setOpen, row, onAdd }) {
  return (
    <div className="card meals">{L.MEALS.map(([k, name, icon, share]) => {
      const items = list.filter(e => L.mealOf(e) === k), kcal = L.totals(items).kcal, budget = Math.round(goal * share)
      return (
        <div key={k} className="meal">
          <div className="meal-row" onClick={() => setOpen(open === k ? null : k)}>
            <MealRing k={kcal / budget} icon={icon} />
            <div className="meal-text"><b>{name} <i className={open === k ? 'up' : ''}>›</i></b><span>{fmt(kcal)} / {fmt(budget)} ккал</span>
              {items.length > 0 && <small>{items.map(e => e.prod.name).join(', ')}</small>}</div>
            <button className="plus big" onClick={ev => { ev.stopPropagation(); onAdd(k) }} aria-label={`Добавить в ${name.toLowerCase()}`}>+</button>
          </div>
          {open === k && items.length > 0 && <div className="list meal-items">{[...items].reverse().map(row)}</div>}
        </div>)
    })}</div>
  )
}

/* ---------- search ---------- */
function Search({ mine, recent, onPick, onManual, onScan }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const t = q.trim()
    if (t.length < 2) { setRes([]); return }
    const groups = L.queryGroups(t)
    const text = p => `${p.name} ${p.brand || ''} ${p.alt || ''}`
    const pool = [...Object.values(mine), ...BASICS]
    let local = searchLocal(t, pool)
    // nothing has every word ("французский багет") → show what matches most of them
    if (!local.length && groups.length > 1) {
      const hits = new Map()
      for (const w of t.split(/\s+/)) for (const p of searchLocal(w, pool, 60)) hits.set(p.code, [(hits.get(p.code)?.[0] || 0) + 1, p])
      local = [...hits.values()].sort((a, b) => b[0] - a[0]).slice(0, 40).map(x => x[1])
    }
    if (/^\d{8,14}$/.test(t)) { setRes(local); return }
    let db = A()?.search ? parse(A().search(JSON.stringify(groups))) || [] : []
    if (!db.length && groups.length > 1 && A()?.search) {  // same for the base: products matching most of the words
      const seen = new Map()
      for (const g of groups) for (const p of parse(A().search(JSON.stringify([g]))) || []) seen.set(p.code, [(seen.get(p.code)?.[0] || 0) + 1, p])
      db = [...seen.values()].sort((a, b) => b[0] - a[0]).slice(0, 40).map(x => x[1])
    }
    if (db.length < 5 && !local.length && A()?.vocab) {  // typo? add base words that are 1–2 letters away
      window.__vocab ||= A().vocab().split(' ')
      const wide = groups.map(gr => [...new Set([...gr, ...L.fuzzy(gr[0], window.__vocab)])])
      const more = parse(A().search(JSON.stringify(wide))) || []
      const have = new Set(db.map(p => p.code)); db = [...db, ...more.filter(p => !have.has(p.code))]
    }
    setRes([...local, ...db])
    const online = foodTr(t)?.sk || L.onlineQuery(t)
    if ((A()?.search && db.length >= 5) || local.length >= 3 || !online) return
    setBusy(true)  // too little offline → ask Open Food Facts too
    const id = setTimeout(() => offSearch(online).then(on => {
      setRes(r => { const have = new Set(r.map(p => p.code)); return [...r, ...on.filter(p => !have.has(p.code))] })
    }).catch(() => {}).finally(() => setBusy(false)), 500)
    return () => { clearTimeout(id); setBusy(false) }
  }, [q])
  const [tab, setTab] = useState('recent')
  const own = Object.values(mine).filter(p => p.src === 'my').reverse()
  const empty = q.trim().length < 2
  const list = empty ? (tab === 'recent' ? recent : own) : res
  return (
    <>
      <input className="field" placeholder="Например: chlieb, skyr, курица" value={q} onChange={e => setQ(e.target.value)} autoFocus />
      {empty && <div className="mini-tabs">
        <button className={tab === 'recent' ? 'on' : ''} onClick={() => setTab('recent')}>Недавние</button>
        <button className={tab === 'own' ? 'on' : ''} onClick={() => setTab('own')}>Мои{own.length ? ` · ${own.length}` : ''}</button>
      </div>}
      {empty && !list.length && <p className="empty">{tab === 'recent' ? 'Здесь будут продукты, которые ты добавлял.' : 'Здесь будут продукты, которые ты ввёл вручную.'}</p>}
      <div className="list">{list.slice(0, 40).map(p => (
        <button key={p.code} className="row prod" onClick={() => onPick(p)}>
          <Thumb img={p.img} /><div className="row-text"><b>{p.name}</b><span>{[p.brand, `${fmt(p.kcal)} ккал`, p.p != null && `Б ${fmt1(p.p)}`, p.f != null && `Ж ${fmt1(p.f)}`, p.c != null && `У ${fmt1(p.c)}`].filter(Boolean).join(' · ')}</span></div>
        </button>))}
      </div>
      {busy && <p className="hint">Ищу в Open Food Facts…</p>}
      {q.trim().length >= 2 && !busy && !res.length && <p className="hint">Ничего не нашёл.</p>}
      <div className="grid2 s-btns"><button className="main-btn ghost" onClick={onScan}>Сканировать</button><button className="main-btn ghost" onClick={onManual}>Вручную</button></div>
    </>
  )
}

/* ---------- product base download (native) ---------- */
function DbCard({ info, setInfo, compact, fresh }) {
  const [st, setSt] = useState(null)
  useEffect(() => { window.onDb = (s, pct) => { if (s === 'done') { setSt(null); setInfo(parse(A().dbInfo())) } else setSt({ s, pct }) } }, [])
  if (!A()?.dbDownload) return null
  const old = info && fresh > (+info.ver || 1)
  if (info && compact && !old) return null
  return (
    <div className="card db">
      <b>{old ? 'Есть новая база — товаров в 3 раза больше' : info ? `База: ${fmt(+info.count)} товаров` : 'База продуктов Словакии'}</b>
      <span>{info ? `обновлена ${info.built} · Open Food Facts` : 'Словакия, Lidl, Kaufland, Tesco, Billa и вся Европа — сканер и поиск работают без интернета. ~90 МБ, лучше по Wi-Fi.'}</span>
      {st?.s === 'progress' ? <div className="mbar big"><i style={{ width: st.pct + '%', background: '#FF6FA3' }} /></div>
        : <button className="main-btn small" onClick={() => { setSt({ s: 'progress', pct: 0 }); A().dbDownload() }}>{info ? 'Обновить базу' : 'Скачать'}</button>}
      {st?.s === 'error' && <span className="warn">Не получилось. Проверь интернет и попробуй ещё.</span>}
    </div>
  )
}

/* ---------- settings ---------- */
function Settings({ p, setP, info, setInfo }) {
  const set = (k, v) => setP({ ...p, [k]: v })
  const g = L.goals({ ...p, kcal: null })
  return (
    <>
      <div className="lbl">Вид</div>
      <div className="seg"><button className={p.theme !== 'dark' ? 'on' : ''} onClick={() => set('theme', 'light')}>Светлая</button><button className={p.theme === 'dark' ? 'on' : ''} onClick={() => set('theme', 'dark')}>Тёмная</button></div>
      <button className="toggle-row" onClick={() => set('meals', !p.meals)} aria-pressed={!!p.meals}><span>Приёмы пищи<small>завтрак, обед, ужин, перекус</small></span><i className={p.meals ? 'on' : ''} /></button>
      <div className="lbl">О тебе</div>
      <div className="seg"><button className={p.sex === 'm' ? 'on' : ''} onClick={() => set('sex', 'm')}>Мужчина</button><button className={p.sex === 'f' ? 'on' : ''} onClick={() => set('sex', 'f')}>Женщина</button></div>
      <div className="row3">
        <label>Вес, кг<input className="field" inputMode="decimal" value={p.weight} onChange={e => set('weight', num(e.target.value))} /></label>
        <label>Рост, см<input className="field" inputMode="numeric" value={p.height} onChange={e => set('height', num(e.target.value))} /></label>
        <label>Возраст<input className="field" inputMode="numeric" value={p.age} onChange={e => set('age', num(e.target.value))} /></label>
      </div>
      <div className="lbl">Активность</div>
      <div className="chips">{L.ACTIVITY.map(([v, t]) => <button key={v} className={'chip' + (p.activity === v ? ' on' : '')} onClick={() => set('activity', v)}>{t}</button>)}</div>
      <div className="lbl">Ккал в день</div>
      <input className="field" inputMode="numeric" placeholder={`авто: ${g.kcal} (на похудение, −500)`} value={p.kcal || ''} onChange={e => set('kcal', num(e.target.value) || null)} />
      <p className="hint">Авто = твой расход минус 500 ккал: около −0,5 кг в неделю. Белок {g.p} г, жиры {g.f} г, углеводы — остальное.</p>
      <DbCard info={info} setInfo={setInfo} />
      <p className="hint">Версия {__WEB_VERSION__}. Данные товаров: Open Food Facts (ODbL).</p>
    </>
  )
}

const UPDATE_TEXT = { checking: 'Проверяю…', latest: 'У тебя последняя версия', done: 'Обновлено', apkdl: 'Скачиваю обновление…', allow: 'Разреши «Еде» устанавливать обновления и нажми ещё раз', error: 'Нет связи. Попробуй позже' }
function UpdateButton() {
  const [st, setSt] = useState('')
  useEffect(() => {
    window.onUpdate = s => { setSt(s); if (s !== 'checking') setTimeout(() => setSt(''), s === 'apkdl' ? 20000 : 3500) }
    if (A()?.justUpdated?.()) window.onUpdate('done')
  }, [])
  const run = () => { if (st !== 'checking' && st !== 'apkdl' && A()?.update) { setSt('checking'); A().update(String(__WEB_VERSION__)) } }
  return (
    <>
      <button className={'round-btn sky' + (st === 'checking' || st === 'apkdl' ? ' spin' : '')} onClick={run} aria-label="Обновить">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
      </button>
      {st && <div className="toast">{UPDATE_TEXT[st] || st}</div>}
    </>
  )
}

const dayTitle = (d, today) => d === today ? 'Сегодня' : d === L.shiftDay(today, -1) ? 'Вчера' : new Date(d + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })

export default function App() {
  const today = L.todayKey()
  const [entries, setEntries] = usePersist('eda.entries', [])
  const [mine, setMine] = usePersist('eda.mine', {})  // code → product typed from a pack or found online
  const [p0, setP] = usePersist('eda.profile', L.DEFAULT_PROFILE)
  const p = { ...L.DEFAULT_PROFILE, ...p0 }
  useEffect(() => { document.body.classList.toggle('dark', p.theme === 'dark'); A()?.setBars?.(p.theme === 'dark') }, [p.theme])
  const [day, setDay] = useState(today)
  const [info, setInfo] = useState(() => parse(A()?.dbInfo?.()))
  const [sheet, setSheet] = useState(null)  // {kind: scan|search|portion|manual|settings, ...}
  const [toast, setToast] = useState('')
  const say = t => { setToast(t); clearTimeout(window.__toastT); window.__toastT = setTimeout(() => setToast(''), 1800) }

  const list = entries.filter(e => e.date === day)
  const t = L.totals(list), g = L.goals(p)
  const recentMap = new Map()
  for (const e of [...entries].reverse()) { const k = e.prod.code || e.prod.name; if (e.prod.src !== 'quick' && !recentMap.has(k)) recentMap.set(k, { prod: e.prod, grams: e.grams }) }
  const recent = [...recentMap.values()].slice(0, 30)
  const [view, setView] = useState('eaten')
  const [fresh, setFresh] = useState(0)  // newest base version on the branch
  useEffect(() => { fetch('https://raw.githubusercontent.com/yaroslavbure-byte/belok/eda-app/version.json?t=' + Date.now()).then(r => r.json()).then(v => setFresh(v.db || 0)).catch(() => {}) }, [])

  const lookup = async (code, meal) => {
    setSheet({ kind: 'loading' })
    let prod = mine[code] || byBarcode(code) || parse(A()?.find?.(code))
    if (!prod) { try { prod = await offProduct(code) } catch { /* offline */ } if (prod) setMine(m => ({ ...m, [code]: prod })) }
    setSheet(prod ? { kind: 'portion', prod, meal } : { kind: 'manual', code, meal })
  }
  const addEntry = (prod, grams, meal) => { setEntries(es => [...es, { id: uid(), t: Date.now(), date: day, grams, prod, ...(meal && { meal }) }]); setSheet(null); say(`+${fmt(L.portion(prod, grams).kcal)} ккал`) }
  const saveMine = prod => { setMine(m => ({ ...m, [prod.code]: prod })); setSheet({ kind: 'portion', prod, grams: sheet?.grams, id: sheet?.id, meal: sheet?.meal }) }
  const [openMeal, setOpenMeal] = useState(null)
  const entryRow = e => {
    const v = L.portion(e.prod, e.grams)
    return (
      <div key={e.id} className="row prod" onClick={() => edit(e)}>
        <Thumb img={e.prod.img} />
        <div className="row-text"><b>{e.prod.name}</b><span>{e.prod.src === 'quick' ? `${fmt(v.kcal)} ккал${v.p ? ` · белок ${fmt1(v.p)} г` : ''}` : `${fmt(e.grams)} г · ${fmt(v.kcal)} ккал · Б ${fmt1(v.p)} Ж ${fmt1(v.f)} У ${fmt1(v.c)}`}</span></div>
        <button className="plus" onClick={ev => { ev.stopPropagation(); addEntry(e.prod, e.grams, L.mealOf(e)) }} aria-label="Добавить ещё такую же порцию">+</button>
      </div>)
  }
  const edit = e => setSheet(e.prod.src === 'quick' ? { kind: 'quick', id: e.id, prod: e.prod, meal: L.mealOf(e) } : { kind: 'portion', prod: e.prod, grams: e.grams, id: e.id, meal: L.mealOf(e) })
  const saveQuick = (prod, meal) => sheet.id ? (setEntries(es => es.map(e => e.id === sheet.id ? { ...e, prod, ...(meal && { meal }) } : e)), setSheet(null)) : addEntry(prod, 100, meal)

  return (
    <div className="app">
      <div className="top">
        <div className="daynav">
          <button onClick={() => setDay(L.shiftDay(day, -1))} aria-label="Предыдущий день">‹</button>
          <h1>{dayTitle(day, today)}</h1>
          {day < today && <button onClick={() => setDay(L.shiftDay(day, 1))} aria-label="Следующий день">›</button>}
        </div>
        <div className="top-btns"><UpdateButton /><button className="round-btn white gear" onClick={() => setSheet({ kind: 'settings' })} aria-label="Настройки">⚙</button></div>
      </div>

      <div className={'hero ring-hero' + (t.kcal > g.kcal ? ' over' : '')}><Ring eaten={t.kcal} goal={g.kcal} /></div>
      <Macros t={t} g={g} />

      <div className="acts">
        <button className="act main" onClick={() => setSheet({ kind: 'scan' })}><ScanIcon />Сканировать</button>
        <button className="act" onClick={() => setSheet({ kind: 'search' })}><SearchIcon />Найти</button>
        <button className="act" onClick={() => setSheet({ kind: 'manual' })}><PenIcon />Вручную</button>
      </div>

      <button className="quick-btn" onClick={() => setSheet({ kind: 'quick' })}>⚡ Просто записать ккал или белок</button>
      <DbCard info={info} setInfo={setInfo} fresh={fresh} compact />

      <div className="mini-tabs">
        <button className={view === 'eaten' ? 'on' : ''} onClick={() => setView('eaten')}>Съедено{list.length ? ` · ${list.length}` : ''}</button>
        <button className={view === 'recent' ? 'on' : ''} onClick={() => setView('recent')}>Недавние</button>
      </div>
      {view === 'eaten' ? <>
        {p.meals && <Meals list={list} goal={g.kcal} open={openMeal} setOpen={setOpenMeal} row={entryRow} onAdd={meal => setSheet({ kind: 'search', meal })} />}
        {!p.meals && <div className="list">{[...list].reverse().map(entryRow)}</div>}
        {!list.length && !p.meals && <p className="empty">Пока пусто. Отсканируй штрихкод или найди продукт.</p>}
      </> : <>
        <div className="list">{recent.map(({ prod, grams }) => (
          <div key={prod.code || prod.name} className="row prod" onClick={() => setSheet({ kind: 'portion', prod })}>
            <Thumb img={prod.img} />
            <div className="row-text"><b>{prod.name}</b><span>в прошлый раз {fmt(grams)} г · {fmt(L.portion(prod, grams).kcal)} ккал</span></div>
            <button className="plus" onClick={ev => { ev.stopPropagation(); addEntry(prod, grams, p.meals ? L.guessMeal() : undefined) }} aria-label="Добавить как в прошлый раз">+</button>
          </div>))}
        </div>
        {!recent.length && <p className="empty">Здесь появятся продукты, которые ты добавлял.</p>}
      </>}

      {sheet?.kind === 'scan' && <Scanner onClose={() => setSheet(null)} onCode={code => lookup(code, sheet.meal)} />}
      {sheet?.kind === 'loading' && <Sheet title="Ищу…" onClose={() => setSheet(null)}><p className="hint">Смотрю в базе и в Open Food Facts</p></Sheet>}
      {sheet?.kind === 'search' && <Sheet title="Найти" onClose={() => setSheet(null)}>
        <Search mine={mine} recent={recent.map(r => r.prod)} onPick={prod => setSheet({ kind: 'portion', prod, meal: sheet.meal })} onManual={() => setSheet({ kind: 'manual', meal: sheet.meal })} onScan={() => setSheet({ kind: 'scan', meal: sheet.meal })} /></Sheet>}
      {sheet?.kind === 'manual' && <Sheet title={sheet.base ? 'Как на упаковке' : 'Вручную'} onClose={() => setSheet(null)}>
        <ManualForm code={sheet.code || sheet.base?.code} base={sheet.base} onSave={saveMine} /></Sheet>}
      {sheet?.kind === 'portion' && <Sheet title={sheet.id ? 'Изменить' : 'Сколько съел'} onClose={() => setSheet(null)}>
        <Portion prod={sheet.prod} grams0={sheet.grams} meal0={sheet.meal} meals={p.meals}
          onSave={(grams, meal) => sheet.id ? (setEntries(es => es.map(e => e.id === sheet.id ? { ...e, grams, prod: sheet.prod, ...(meal && { meal }) } : e)), setSheet(null)) : addEntry(sheet.prod, grams, meal || sheet.meal)}
          onDelete={sheet.id ? () => { setEntries(es => es.filter(e => e.id !== sheet.id)); setSheet(null) } : null}
          onFix={sheet.prod.src !== 'base' ? () => setSheet({ kind: 'manual', base: sheet.prod, grams: sheet.grams, id: sheet.id }) : null} /></Sheet>}
      {sheet?.kind === 'quick' && <Sheet title={sheet.id ? 'Изменить' : 'Быстрая запись'} onClose={() => setSheet(null)}>
        <Quick prod={sheet.prod} meal0={sheet.meal} meals={p.meals} onSave={saveQuick}
          onDelete={sheet.id ? () => { setEntries(es => es.filter(e => e.id !== sheet.id)); setSheet(null) } : null} /></Sheet>}
      {sheet?.kind === 'settings' && <Sheet title="Настройки" onClose={() => setSheet(null)}><Settings p={p} setP={setP} info={info} setInfo={setInfo} /></Sheet>}
      {toast && <div key={toast + entries.length} className="added">{toast}</div>}
    </div>
  )
}

const I = ({ children }) => <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
const ScanIcon = () => <I><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M17 9v6" /></I>
const SearchIcon = () => <I><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></I>
const PenIcon = () => <I><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></I>
