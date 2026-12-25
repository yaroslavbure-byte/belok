// Чтение текста со скриншота моделями PP-OCRv5 прямо на устройстве. Повторяет ScreenText.java из версии для Android.
import * as ort from './ort.wasm.bundle.min.mjs';

ort.env.wasm.numThreads = 1; // без особых заголовков сервера Safari не даёт потоки
ort.env.wasm.wasmPaths = new URL('./', import.meta.url).href;
ort.env.logLevel = 'error';

const MAX_SIDE = 1440, MIN_CONFIDENCE = 0.7, SURE = 0.88;
const HANGUL = /[가-힣ㄱ-ㅣ]/, KANA = /[ぁ-ヿ]/, HAN = /[一-鿿]/, CYRILLIC = /[а-яё]/i;
const TIME = /^[^\p{L}\d]*\d{1,2}[:.]\d{2}(\s*[ap]m)?[^\p{L}\d]*$/iu, SENT = /\s*\d{1,2}:\d{2}(\s*[ap]m)?\s*[√✓✔/]+\s*$/i;
const OWN = { ru: /\p{Script=Cyrillic}/u, ko: /\p{Script=Hangul}/u, zh_ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u };
const sessions = {}, alphabets = {};
let lastModel = 'zh_ja', image;

const load = async name => {
  const answer = await fetch(new URL('./models/' + name, import.meta.url));
  if (!answer.ok) throw Error('нет файла ' + name);
  return answer;
};

async function run(name, data, shape) {
  sessions[name] ??= load(name + '.onnx').then(r => r.arrayBuffer()).then(b => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: ['wasm'], logSeverityLevel: 3 }));
  sessions[name].catch(() => delete sessions[name]); // не загрузилось — в следующий раз попробуем снова
  const session = await sessions[name];
  if (name !== 'det') alphabets[name] ??= (await (await load(name + '.txt')).text()).split('\n');
  const result = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', data, shape) });
  const output = result[session.outputNames[0]];
  return { data: output.data, dims: output.dims };
}

// --- картинка: {width, height, data (RGBA)}, рамка: [left, top, right, bottom] ---
const W = b => b[2] - b[0], H = b => b[3] - b[1];

function weights(from, size) {
  const scale = from / size, support = Math.max(1, scale), all = [];
  for (let i = 0; i < size; i++) {
    const center = (i + 0.5) * scale;
    let start = Math.max(0, Math.trunc(center - support + 0.5));
    const count = Math.max(1, Math.min(from, Math.trunc(center + support + 0.5)) - start), w = new Float32Array(count);
    start = Math.min(start, from - count);
    let sum = 0;
    for (let j = 0; j < count; j++) sum += w[j] = Math.max(1e-6, 1 - Math.abs(start + j + 0.5 - center) / support);
    for (let j = 0; j < count; j++) w[j] /= sum;
    all.push({ start, w });
  }
  return all;
}

/** Вырезает рамку, меняет размер и возвращает плоскости B, G, R подряд. */
function resizedBgr(box, width, height) {
  const w = W(box), h = H(box), xs = weights(w, width), ys = weights(h, height);
  const rows = new Float32Array(3 * h * width), out = new Float32Array(3 * height * width);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, at = ((box[1] + y) * image.width + box[0] + xs[x].start) * 4;
      for (const k of xs[x].w) {
        r += k * image.data[at]; g += k * image.data[at + 1]; b += k * image.data[at + 2];
        at += 4;
      }
      rows[y * width + x] = b; rows[(h + y) * width + x] = g; rows[(2 * h + y) * width + x] = r;
    }
  for (let c = 0; c < 3; c++)
    for (let y = 0; y < height; y++)
      ys[y].w.forEach((k, i) => {
        const from = (c * h + ys[y].start + i) * width, to = (c * height + y) * width;
        for (let x = 0; x < width; x++) out[to + x] += k * rows[from + x];
      });
  return out;
}

// --- где строки ---
async function findLines() {
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const width = Math.max(32, Math.round(image.width * scale / 32) * 32), height = Math.max(32, Math.round(image.height * scale / 32) * 32);
  const data = resizedBgr([0, 0, image.width, image.height], width, height), size = width * height;
  [[0.485, 0.229], [0.456, 0.224], [0.406, 0.225]].forEach(([mean, deviation], c) => {
    for (let i = c * size; i < (c + 1) * size; i++) data[i] = (data[i] / 255 - mean) / deviation;
  });
  const heat = (await run('det', data, [1, 3, height, width])).data, fx = image.width / width, fy = image.height / height, lines = [];
  for (const { box: r, confidence } of regions(heat, width, height)) {
    const w = W(r), h = H(r), grow = w * h * 0.8 / (w + h);
    if (Math.min(w, h) < 3 || confidence < 0.6) continue;
    lines.push({ text: '', box: [Math.max(0, Math.trunc((r[0] - grow) * fx)), Math.max(0, Math.trunc((r[1] - grow) * fy)),
      Math.min(image.width, Math.trunc((r[2] + grow) * fx + 1)), Math.min(image.height, Math.trunc((r[3] + grow) * fy + 1))] });
  }
  return lines;
}

/** Прямоугольники связных областей. */
function regions(heat, width, height) {
  const found = [], seen = new Uint8Array(heat.length), stack = [];
  for (let start = 0; start < heat.length; start++) {
    if (seen[start] || heat[start] <= 0.3) continue;
    const box = [width, height, 0, 0];
    let sum = 0, count = 0;
    stack.push(start);
    seen[start] = 1;
    while (stack.length) {
      const at = stack.pop(), x = at % width, y = (at - x) / width;
      box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x + 1); box[3] = Math.max(box[3], y + 1);
      sum += heat[at];
      count++;
      for (const next of [x > 0 ? at - 1 : at, x < width - 1 ? at + 1 : at, y > 0 ? at - width : at, y < height - 1 ? at + width : at])
        if (!seen[next] && heat[next] > 0.3) {
          seen[next] = 1;
          stack.push(next);
        }
    }
    found.push({ box, confidence: sum / count });
  }
  return found;
}

// --- какие строки составляют одно сообщение ---
const sameRow = (a, b) => Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5 * Math.min(H(a), H(b));

function group(lines) {
  const bubbleOf = bubbles(), blocks = [];
  lines.sort((a, b) => a.box[1] - b.box[1] || a.box[0] - b.box[0]);
  for (const line of lines) line.bubble = bubbleOf(line.box);
  for (const line of lines) {
    const block = blocks.find(lined => lined.some(member => belongs(line, member, lines)));
    if (block) block.push(line);
    else blocks.push([line]);
  }
  return blocks.map(arrange);
}

function belongs(line, member, lines) {
  const a = member.box, b = line.box, size = Math.min(H(a), H(b));
  const together = line.bubble >= 0 && line.bubble === member.bubble;
  if (Math.max(H(a), H(b)) >= (together ? 1.6 : 1.35) * size || line.bubble >= 0 && member.bubble >= 0 && !together) return false;
  if (sameRow(a, b)) return Math.max(a[0], b[0]) - Math.min(a[2], b[2]) < (together ? 1.5 : 0.5) * size;
  const left = Math.abs(b[0] - a[0]) < size, center = Math.abs(b[0] + b[2] - a[0] - a[2]) < size, gap = b[1] - a[3];
  if (!left && !center || gap <= -0.5 * size || gap >= (together ? 2 : 0.45) * size) return false;
  return together || !isNewMessage(a, b, Math.max(0, ...lines.filter(o => Math.abs(o.box[0] - a[0]) < size).map(o => o.box[2])));
}

/** Сверху вниз, а куски одной строки — слева направо. */
function arrange(lines) {
  lines.sort((a, b) => a.box[1] + a.box[3] - b.box[1] - b.box[3]);
  const rows = [];
  for (const line of lines)
    if (rows.length && sameRow(rows.at(-1)[0].box, line.box)) rows.at(-1).push(line);
    else rows.push([line]);
  return rows.flatMap(row => row.sort((a, b) => a.box[0] - b.box[0]));
}

/** Одноцветные (или плавно переходящие) участки: так видно, какие строки лежат в одном пузыре. */
function bubbles() {
  const width = image.width >> 1, height = image.height >> 1, d = image.data, parent = new Int32Array(width * height).map((_, i) => i);
  const pixel = at => ((at / width | 0) * 2 * image.width + at % width * 2) * 4;
  const root = at => {
    while (parent[at] !== at) at = parent[at] = parent[parent[at]];
    return at;
  };
  const join = (a, b) => {
    const p = pixel(a), q = pixel(b);
    if (Math.abs(d[p] - d[q]) > 3 || Math.abs(d[p + 1] - d[q + 1]) > 3 || Math.abs(d[p + 2] - d[q + 2]) > 3) return;
    a = root(a);
    b = root(b);
    if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
  };
  for (let at = 0; at < parent.length; at++) {
    if (at % width) join(at, at - 1);
    if (at >= width) join(at, at - width);
  }
  const x0 = new Int32Array(parent.length).fill(1e9), y0 = x0.slice(), x1 = new Int32Array(parent.length), y1 = x1.slice();
  for (let at = 0; at < parent.length; at++) {
    const r = root(at), x = at % width, y = at / width | 0;
    if (x < x0[r]) x0[r] = x;
    if (x > x1[r]) x1[r] = x;
    if (y < y0[r]) y0[r] = y;
    if (y > y1[r]) y1[r] = y;
  }
  return box => {
    const votes = new Map(), l = box[0] >> 1, t = box[1] >> 1, r = Math.min(width - 1, box[2] >> 1), b = Math.min(height - 1, box[3] >> 1);
    const vote = (x, y) => { const v = root(y * width + x); votes.set(v, (votes.get(v) ?? 0) + 1); };
    for (let x = l; x <= r; x++) { vote(x, t); vote(x, b); }
    for (let y = t; y <= b; y++) { vote(l, y); vote(r, y); }
    const best = [...votes].reduce((m, v) => v[1] > m[1] ? v : m)[0];
    const around = x0[best] <= l + 1 && x1[best] >= r - 1 && y0[best] <= t + 1 && y1[best] >= b - 1;
    return around && x1[best] - x0[best] < 0.95 * width ? best : -1;
  };
}

function background(box) {
  const counts = [0, 1, 2].map(() => new Uint32Array(256));
  for (let y = box[1]; y < box[3]; y++)
    for (let x = box[0]; x < box[2]; x++) for (let c = 0; c < 3; c++) counts[c][image.data[(y * image.width + x) * 4 + c]]++;
  return counts.map(count => {
    let sum = 0;
    return count.findIndex(n => (sum += n) > W(box) * H(box) / 2);
  });
}

const differs = (x, y, color) => {
  const at = (y * image.width + x) * 4;
  return Math.abs(image.data[at] - color[0]) > 10 || Math.abs(image.data[at + 1] - color[1]) > 10 || Math.abs(image.data[at + 2] - color[2]) > 10;
};

/** Без общего пузыря: граница видна по краю, а в сплошном тексте — по незаполненной строке. */
function isNewMessage(last, line, columnRight) {
  const x0 = Math.max(last[0], line[0]), x1 = Math.min(last[2], line[2]), y0 = (last[1] + last[3]) >> 1, y1 = (line[1] + line[3]) >> 1;
  if (x1 <= x0 || y1 <= y0) return false;
  const color = background(line);
  let most = 0, least = 1;
  for (let y = y0; y < y1; y++) {
    let foreign = 0;
    for (let x = x0; x < x1; x++) if (differs(x, y, color)) foreign++;
    most = Math.max(most, foreign / (x1 - x0));
    least = Math.min(least, foreign / (x1 - x0));
  }
  if (most > 0.9 && least < 0.3) return true;
  const size = Math.min(H(last), H(line));
  return Math.abs(last[0] - line[0]) < size && !differs(Math.max(0, Math.trunc(line[0] - 2.5 * size)), y1, color) && last[2] < columnRight - 5 * size;
}

// --- что написано ---
async function readLine(box) {
  const width = Math.max(8, Math.min(2400, Math.round(W(box) * 48 / H(box)))), padded = Math.max(width, 160);
  const pixels = resizedBgr(box, width, 48), data = new Float32Array(3 * 48 * padded);
  for (let row = 0; row < 3 * 48; row++) for (let x = 0; x < width; x++) data[row * padded + x] = pixels[row * width + x] / 127.5 - 1;
  let best = '', bestConfidence = MIN_CONFIDENCE;
  for (const model of new Set([lastModel, 'zh_ja', 'ko', 'ru'])) { // соседние строки обычно на том же языке
    const { data: output, dims } = await run(model, data, [1, 3, 48, padded]), [steps, classes] = dims.slice(-2);
    let text = '', confidence = 0, count = 0, previous = 0;
    for (let step = 0; step < steps; step++) {
      let top = step * classes;
      const first = top;
      for (let c = first + 1; c < first + classes; c++) if (output[c] > output[top]) top = c;
      const letter = top - first;
      if (letter && letter !== previous) {
        text += alphabets[model][letter - 1] || ' ';
        confidence += output[top];
        count++;
      }
      previous = letter;
    }
    text = text.trim();
    if (!text || confidence / count < bestConfidence) continue;
    bestConfidence = confidence / count;
    best = text;
    const letters = [...text].filter(c => /\p{L}/u.test(c)), own = letters.filter(c => OWN[model].test(c)).length;
    if (bestConfidence >= SURE && own >= 2 && own >= letters.length * 0.6) {
      lastModel = model;
      break; // остальные модели уже не нужны
    }
  }
  return best;
}

/** Время отправки мельче или ниже строки сообщения. */
function isSendTime(text, line, block) {
  if (block.length === 1 || !TIME.test(text)) return false;
  const beside = block.find(other => other !== line && sameRow(other.box, line.box));
  return !beside || Math.abs(beside.box[1] + beside.box[3] - line.box[1] - line.box[3]) > 0.2 * H(beside.box) || H(line.box) < 0.85 * H(beside.box);
}

const union = lines => lines.map(l => l.box).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);

const languageOf = text => HANGUL.test(text) ? 'ko' : KANA.test(text) ? 'ja' : HAN.test(text) ? 'zh' : CYRILLIC.test(text) ? 'ru' : /\p{L}{2}/u.test(text) ? 'en' : null;

async function read(block) {
  const lines = [];
  for (const line of block) {
    const text = (await readLine(line.box)).replace(SENT, '');
    if (text && !isSendTime(text, line, block)) lines.push({ box: line.box, text });
  }
  if (!lines.length) return null;
  // под азиатским оригиналом может уже стоять чужой перевод: берём только язык первой строки
  const first = lines.map(l => languageOf(l.text)).find(Boolean), kin = l => [l, 'en', null].includes(first) || [first, 'en', null].includes(l) || /ja|zh/.test(l) && /ja|zh/.test(first);
  const own = lines.filter(line => kin(languageOf(line.text))), right = union(own)[2];
  let text = own[0].text;
  own.slice(1).forEach((line, i) => {
    const previous = own[i].box;
    text += (!sameRow(previous, line.box) && right - previous[2] > 4 * H(previous) ? '\n' : KANA.test(text) || HAN.test(text) ? '' : ' ') + line.text;
  });
  return { text, language: languageOf(text), ...place(own) };
}

/** Где раздвинуть картинку под сообщением: ряд точек, в котором меньше всего посторонних. */
function place(lines) {
  const box = union(lines), last = lines.reduce((a, b) => b.box[3] > a.box[3] ? b : a).box, color = background(lines[0].box);
  let row = last[3], least = Infinity;
  for (let y = last[3] - 2; y < Math.min(image.height, last[3] + 0.6 * H(last)); y++) {
    let foreign = 0, run = 0;
    for (let x = box[0]; x < box[2]; x++) if (differs(x, y, color)) foreign++;
    for (let x = box[2]; x < Math.min(image.width, box[2] + 0.3 * image.width); x++) // время и галочки справа от текста
      if (!differs(x, y, color)) {
        foreign += run;
        run = 0;
      } else if (++run > 0.02 * image.width) break; // это уже край пузыря
    if (foreign < least) {
      least = foreign;
      row = y;
    }
  }
  let edge = box[2];
  for (let x = edge, foreign = 0; x < image.width && foreign <= 0.02 * image.width; x++)
    if (differs(x, row, color)) foreign++;
    else {
      edge = x;
      foreign = 0;
    }
  const clean = least < 0.05 * W(box) && edge - box[0] > 0.28 * image.width; // в узкой кнопке перевод не поместится
  return { box, row, edge, color, clean, size: lines.reduce((s, l) => s + H(l.box), 0) / lines.length };
}

const jobs = {
  async find(picture) {
    image = picture;
    return group(await findLines()).map(lines => ({ lines, box: union(lines), small: lines.every(l => W(l.box) < 1.5 * H(l.box)) }));
  },
  read,
};

let queue = Promise.resolve();
onmessage = ({ data: { id, job, value } }) => {
  queue = queue.then(() => jobs[job](value)).then(result => postMessage({ id, result }), error => postMessage({ id, error: String(error) }));
};
