// Перевод: сначала Google, при отказе — MyMemory. Оба без ключа, как в версиях для Windows и Android.
const GOOGLE = { zh: 'zh-CN' }, MEMORY = { ru: 'ru-RU', ja: 'ja-JP', zh: 'zh-CN', ko: 'ko-KR', en: 'en-US' };
const PAUSE = 10 * 60 * 1000, cache = new Map();
let googleBlockedUntil = 0;

/** message — ключ надписи из texts.js: offline или limit. */
export class Failure extends Error {}

async function get(url) {
  const answer = await fetch(url, { signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer' });
  if (answer.status === 429) throw new Failure('limit');
  if (!answer.ok) throw Error(answer.status);
  return answer.json();
}

async function google(text, from, to) {
  const data = await get(`https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=${GOOGLE[from] ?? from}&tl=${GOOGLE[to] ?? to}&q=${encodeURIComponent(text)}`);
  return data[0].map(part => part[0] ?? '').join('');
}

async function memory(text, from, to) {
  const data = await get(`https://api.mymemory.translated.net/get?mt=1&onlyprivate=1&langpair=${MEMORY[from]}|${MEMORY[to]}&q=${encodeURIComponent(text)}`);
  if (data.quotaFinished || +data.responseStatus === 429) throw new Failure('limit');
  if (+data.responseStatus !== 200) throw Error(data.responseDetails);
  return data.responseData.translatedText;
}

/** Режет длинный текст по строкам и предложениям; куски без букв не переводит. */
export async function byChunks(service, text, limit) {
  let result = '';
  while (text) {
    let cut = text.length;
    if (cut > limit) cut = ['\n', '. ', '! ', '? ', '。', ' '].map(s => { const at = text.lastIndexOf(s, limit - s.length); return at > 0 ? at + s.length : 0; }).find(Boolean) ?? limit;
    const chunk = text.slice(0, cut), core = chunk.trim();
    text = text.slice(cut);
    if (!/\p{L}/u.test(core)) {
      result += chunk;
      continue;
    }
    const translated = (await service(core)).trim();
    if (!translated) throw Error('пустой ответ');
    result += chunk.replace(core, () => translated);
  }
  return result;
}

export async function translate(text, from, to) {
  const key = from + to + text;
  if (cache.has(key)) return cache.get(key);
  let result;
  if (Date.now() >= googleBlockedUntil)
    try {
      result = await byChunks(t => google(t, from, to), text, 1000);
    } catch {
      googleBlockedUntil = Date.now() + PAUSE;
    }
  if (!result)
    try {
      result = await byChunks(t => memory(t, from, to), text, 450);
    } catch (error) {
      if (error instanceof Failure) throw error;
      googleBlockedUntil = 0; // скорее всего, нет сети, и Google ни при чём
      throw new Failure('offline');
    }
  cache.set(key, result);
  return result;
}

/** Несколько сообщений одним запросом: каждое на своей строке. */
export async function translateMany(texts, from, to) {
  const flat = texts.map(t => t.replace(/\s+/g, ' ').trim()), lines = (await translate(flat.join('\n'), from, to)).split('\n');
  return lines.length === flat.length ? lines : Promise.all(flat.map(t => translate(t, from, to)));
}

/** Язык текста; иероглифы без каны — японский, только если китайского в паре нет. */
export function detect(text, pair) {
  if (/[가-힣ㄱ-ㅣ]/.test(text)) return 'ko';
  if (/[ぁ-ヿ]/.test(text)) return 'ja';
  if (/[一-鿿]/.test(text)) return pair.includes('ja') && !pair.includes('zh') ? 'ja' : 'zh';
  return /[а-яё]/i.test(text) ? 'ru' : /\p{L}/u.test(text) ? 'en' : null;
}
