// Push app data to the user's private GitHub repo so Claude can read it on request.
// Token is the user's own fine-grained token (Contents: read/write on this one repo), kept only in this phone's storage.
const REPO = 'yaroslavbure-byte/forma-data'
const URL = `https://api.github.com/repos/${REPO}/contents/data.json`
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
