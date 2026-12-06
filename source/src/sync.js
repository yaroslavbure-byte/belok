// Push app data to the user's private GitHub repo so Claude can read it on request.
// Token is the user's own fine-grained token (Contents: read/write on this one repo), kept only in this phone's storage.
const REPO = 'yaroslavbure-byte/forma-data'
const FILE = __HER__ ? 'her.json' : 'data.json', OTHER = __HER__ ? 'data.json' : 'her.json'  // each app writes its own file, reads the partner's
const URL = `https://api.github.com/repos/${REPO}/contents/${FILE}`
const PRIVATE = new Set(['mark', 'reset'])  // the check-in streak stays on the phone

export const getToken = () => { try { return localStorage.getItem('fit.ghToken') || '' } catch { return '' } }
export const setToken = t => { try { localStorage.setItem('fit.ghToken', t.trim()) } catch { /* private mode */ } }

const b64 = s => btoa(unescape(encodeURIComponent(s)))

export async function pushData(entries, profile, extra = {}) {
  const token = getToken()
  if (!token) return { ok: false, why: 'нет токена' }
  const h = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  const body = JSON.stringify({ exported: new Date().toISOString(), profile, entries: entries.filter(e => !PRIVATE.has(e.type)), ...extra })
  const cur = await fetch(URL, { headers: h })
  if (cur.status === 401 || cur.status === 403) return { ok: false, why: 'токен не подходит' }
  if (cur.status === 404 && !(await fetch(`https://api.github.com/repos/${REPO}`, { headers: h })).ok) return { ok: false, why: 'нет репозитория forma-data' }
  const sha = cur.ok ? (await cur.json()).sha : undefined
  const res = await fetch(URL, { method: 'PUT', headers: h, body: JSON.stringify({ message: 'sync', content: b64(body), sha }) })
  return res.ok ? { ok: true } : { ok: false, why: `ошибка ${res.status}` }
}

const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))))

// partner's synced file (same repo, same token); null if not there yet
export async function readPartner() {
  const token = getToken()
  if (!token) return null
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${OTHER}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }, cache: 'no-store' })
  if (!r.ok) return null
  const j = await r.json()
  // files over 1 MB come without inline content: fetch the raw blob instead
  if (j.content) return JSON.parse(unb64(j.content))
  const raw = await fetch(j.download_url, { cache: 'no-store' })
  return raw.ok ? raw.json() : null
}

// her iPhone: Web Push subscription (sent by GitHub Actions in the data repo); needs the home-screen app (iOS 16.4+)
const VAPID = 'BLapiF6a6pgyi8empad0hbFYmteZQZDhju4b92EWz0brDTZO4XtAAJ8jmzww_hKtLAgwBSIyZN7SJ4Q5a3T__L8'
export const getPush = () => { try { return JSON.parse(localStorage.getItem('fit.push') || 'null') } catch { return null } }
export async function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return { ok: false, why: navigator.standalone === false ? 'открой «Форму» с иконки на экране Домой' : 'этот браузер не умеет уведомления' }
  await navigator.serviceWorker.register('./sw.js')
  const reg = await navigator.serviceWorker.ready  // subscribe needs an active worker
  if (await Notification.requestPermission() !== 'granted') return { ok: false, why: 'уведомления запрещены в настройках' }
  const key = Uint8Array.from(atob(VAPID.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - VAPID.length % 4) % 4)), c => c.charCodeAt(0))
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  try { localStorage.setItem('fit.push', JSON.stringify(sub.toJSON())) } catch { /* private mode */ }
  return { ok: true }
}
