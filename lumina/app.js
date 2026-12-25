import { LANGUAGES, TEXTS } from './texts.js';
import { Failure, detect, translate, translateMany } from './translate.js';

const $ = id => document.getElementById(id);
const store = (key, value) => { try { key = 'lumina.' + key; if (value === undefined) return localStorage[key]; localStorage[key] = value; } catch { /* приватный режим */ } };
const t = key => TEXTS[me][key];

// --- языки: надписи на языке хозяина телефона ---
let me = store('me') ?? navigator.languages.map(l => l.slice(0, 2)).find(l => l in LANGUAGES) ?? 'en';
let friend = store('friend') ?? (me === 'ru' ? 'zh' : 'ru');
const target = from => from === me ? friend : me;

function draw() {
  document.documentElement.lang = me;
  for (const [id, value] of [['me', me], ['friend', friend]]) $(id).value = value;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  $('source').placeholder = $('source').ariaLabel = t('hint');
  $('help').replaceChildren(...t('steps').flatMap(([title, steps]) => {
    const head = document.createElement('h2'), list = document.createElement('ol');
    head.textContent = title;
    list.append(...steps.map(step => Object.assign(document.createElement('li'), { textContent: step })));
    return [head, list];
  }));
}

for (const id of ['me', 'friend']) {
  $(id).append(...Object.entries(LANGUAGES).map(([code, name]) => new Option(name, code)));
  $(id).onchange = () => {
    const chosen = $(id).value, other = id === 'me' ? friend : me;
    if (chosen === other) [me, friend] = [friend, me];
    else if (id === 'me') me = chosen;
    else friend = chosen;
    store('me', me);
    store('friend', friend);
    draw();
    write();
    if (photo) restart();
  };
}

for (const tab of document.querySelectorAll('[data-tab]'))
  tab.onclick = () => {
    for (const other of document.querySelectorAll('[data-tab]')) {
      other.ariaSelected = String(other === tab);
      $(other.dataset.tab).hidden = other !== tab;
    }
    scrollTo(0, 0);
  };

// --- текст: перевод на лету в обе стороны ---
let timer;
function write() {
  clearTimeout(timer);
  const text = $('source').value.trim(), from = detect(text, [me, friend]), answer = $('answer');
  $('source').style.height = 'auto';
  $('source').style.height = $('source').scrollHeight + 'px';
  $('copy').textContent = t('copy');
  if (!from) {
    answer.textContent = '';
    answer.className = '';
    return;
  }
  answer.classList.add('wait'); // прежний перевод уже не к этому тексту
  const to = target(from), current = () => $('source').value.trim() === text && target(from) === to;
  timer = setTimeout(async () => {
    try {
      const result = await translate(text, from, to);
      if (!current()) return;
      answer.textContent = result;
      answer.lang = to;
      answer.className = '';
    } catch (error) {
      if (!current()) return;
      answer.textContent = t(error instanceof Failure ? error.message : 'offline');
      answer.className = 'bad';
    }
  }, 600);
}
const ready = () => $('answer').textContent && !$('answer').className; // не отдаём ошибку или устаревший перевод
$('source').oninput = write;
$('clear').onclick = () => { $('source').value = ''; write(); $('source').focus(); };
$('paste').hidden = !navigator.clipboard?.readText;
$('paste').onclick = async () => {
  try {
    $('source').value = await navigator.clipboard.readText();
    write();
  } catch { $('source').focus(); /* не разрешили: можно вставить долгим нажатием */ }
};
$('copy').onclick = async () => {
  if (!ready()) return;
  try {
    await navigator.clipboard.writeText($('answer').textContent);
    $('copy').textContent = t('copied');
    setTimeout(() => { $('copy').textContent = t('copy'); }, 1500);
  } catch { getSelection().selectAllChildren($('answer')); }
};
$('share').hidden = !navigator.share;
$('share').onclick = () => { if (ready()) navigator.share({ text: $('answer').textContent }).catch(() => {}); };

// --- скриншот ---
const MANY_SMALL = 12; // больше одиночных букв бывает только на картинках с клавиатурой
let reader, calls = 0, photo, job = 0;
const waiting = new Map();
function ask(name, value, transfer = []) {
  if (!reader) {
    reader = new Worker('ocr.js', { type: 'module' });
    reader.onmessage = ({ data }) => {
      const { resolve, reject } = waiting.get(data.id);
      waiting.delete(data.id);
      if ('error' in data) reject(Error(data.error));
      else resolve(data.result);
    };
    reader.onerror = () => {
      for (const { reject } of waiting.values()) reject(Error('распознавание остановилось'));
      waiting.clear();
      reader = null;
    };
  }
  return new Promise((resolve, reject) => {
    waiting.set(++calls, { resolve, reject });
    reader.postMessage({ id: calls, job: name, value }, transfer);
  });
}

const say = (key, ...values) => {
  $('state').dataset.t = key;
  $('state').textContent = t(key).replace(/\{(\d)\}/g, (_, i) => values[i]);
  $('state').classList.toggle('bad', ['offline', 'limit', 'broken'].includes(key));
};

for (const input of document.querySelectorAll('input[type=file]'))
  input.onchange = async () => {
    const file = input.files[0];
    input.value = ''; // чтобы тот же снимок можно было выбрать ещё раз
    if (!file) return;
    const mine = ++job;
    photo = null;
    $('picture').replaceChildren();
    try {
      const bitmap = await createImageBitmap(file), scale = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d', { willReadFrequently: true }).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      if (mine !== job) return;
      photo = { canvas, blocks: [], replies: [] };
    } catch (error) {
      console.warn(error);
      if (mine === job) say('broken');
      return;
    }
    $('first').hidden = true;
    $('tools').hidden = false;
    render();
    recognize();
  };

async function recognize() {
  const mine = ++job, shot = photo, { width, height } = shot.canvas;
  say(store('loaded') ? 'looking' : 'loading');
  try {
    const { data } = shot.canvas.getContext('2d').getImageData(0, 0, width, height);
    const blocks = await ask('find', { data, width, height }, [data.buffer]);
    if (mine !== job) return;
    shot.blocks = blocks;
    render();
    if (!blocks.length) return say('nothing');
    await everything();
  } catch (error) {
    console.warn(error);
    if (mine === job) say(navigator.onLine ? 'broken' : 'offline');
  }
}

function restart() {
  if (!photo.blocks.length) return recognize();
  photo.replies = [];
  for (const block of photo.blocks) delete block.reply;
  render();
  everything();
}
$('all').onclick = () => photo.blocks.length ? everything() : recognize();

/** Весь скриншот: всё, что написано не на моём языке. Переводы появляются по мере готовности. */
function everything() {
  const { blocks } = photo, small = blocks.filter(b => b.small), todo = blocks.filter(b => !b.small && !b.reply).concat(small.length > MANY_SMALL ? [] : small.filter(b => !b.reply));
  return work(todo, language => language !== me);
}

async function work(todo, wanted) {
  const mine = ++job, shot = photo;
  let pending = [], since = Date.now(), done = 0, shown = 0;
  const flush = async () => {
    const parts = Map.groupBy ? Map.groupBy(pending, p => p.from) : pending.reduce((m, p) => m.set(p.from, [...m.get(p.from) ?? [], p]), new Map());
    pending = [];
    for (const [from, items] of parts) {
      const answers = await translateMany(items.map(i => i.text), from, target(from));
      if (mine !== job) return;
      items.forEach((item, i) => {
        if (answers[i].trim().toLowerCase() === item.text.trim().toLowerCase()) return;
        shot.replies.push(item.block.reply = { ...item, text: answers[i] });
        shown++;
      });
    }
    since = Date.now();
    render();
  };
  say('reading', 0, todo.length);
  try {
    for (const block of todo) {
      block.known ??= await ask('read', block.lines) ?? { language: null };
      if (mine !== job) return;
      store('loaded', 1);
      const from = block.known.language && detect(block.known.text, [me, friend]);
      if (from && wanted(from) && !(todo.length > 1 && from === 'en' && !/\p{L}{2,}\s+\p{L}{2,}/u.test(block.known.text))) pending.push({ ...block.known, from, block }); // одиночные слова латиницей — имена и кнопки
      say('reading', ++done, todo.length);
      if (pending.length && (pending.reduce((n, p) => n + p.text.length, 0) > 300 || Date.now() - since > 1500)) await flush();
      if (mine !== job) return;
    }
    await flush();
    if (mine === job) say(shown || shot.replies.length ? 'done' : 'nothing');
  } catch (error) {
    console.warn(error);
    if (mine === job) say(error instanceof Failure ? error.message : 'broken');
  }
}

/** Картинка режется на полосы, между ними раздвигается место для перевода. */
function render() {
  const { canvas, blocks, replies } = photo, box = $('picture'), k = 100 / canvas.width;
  const scale = (box.clientWidth || 360) / canvas.width, slices = [];
  let from = 0;
  const slice = to => {
    if (to <= from) return;
    const part = document.createElement('canvas'), holder = document.createElement('div');
    part.width = canvas.width;
    part.height = to - from;
    part.getContext('2d').drawImage(canvas, 0, -from);
    holder.className = 'slice';
    holder.append(part);
    for (const block of blocks) {
      const [l, top, r, b] = block.box;
      if (block.small || block.reply || block.known && !block.known.language || top < from || top >= to) continue;
      const spot = document.createElement('button');
      spot.className = 'spot';
      spot.ariaLabel = block.known?.text ?? t('all');
      spot.style = `left:${l * k - 0.8}%;width:${(r - l) * k + 1.6}%;top:${(top - from) / (to - from) * 100}%;height:${(b - top) / (to - from) * 100}%`;
      spot.onclick = () => {
        spot.classList.add('busy');
        work([block], () => true);
      };
      holder.append(spot);
    }
    slices.push(holder);
    from = to;
  };
  for (const reply of [...replies].sort((a, b) => a.row - b.row)) {
    slice(reply.row);
    const strip = document.createElement('div'), row = document.createElement('canvas'), text = document.createElement('div');
    strip.className = 'reply' + (reply.clean ? '' : ' card') + (reply.shut ? ' shut' : '');
    row.width = canvas.width;
    row.height = 1;
    row.getContext('2d').drawImage(canvas, 0, -Math.min(reply.row, canvas.height - 1));
    const [r, g, b] = reply.color, left = reply.box[0] * k, wide = reply.clean ? (reply.edge - reply.box[0]) * k - 1.5 : Math.max((reply.box[2] - reply.box[0]) * k, 62);
    text.textContent = reply.text;
    text.lang = target(reply.from);
    text.style = `margin-left:${Math.min(left, 100 - wide)}%;width:${wide}%;color:${r * 0.3 + g * 0.6 + b * 0.1 > 140 ? '#1b4fa8' : '#a9c8ff'};font-size:${Math.max(14, Math.min(20, reply.size * scale * 0.72))}px`;
    strip.append(row, text);
    strip.onclick = () => {
      if (!getSelection().isCollapsed) return; // выделяют текст, а не сворачивают
      reply.shut = !reply.shut;
      strip.classList.toggle('shut', reply.shut);
    };
    slices.push(strip);
  }
  slice(canvas.height);
  box.replaceChildren(...slices);
}

draw();
document.querySelector('[data-tab=text]').click();
navigator.serviceWorker?.register('sw.js').catch(() => {});
