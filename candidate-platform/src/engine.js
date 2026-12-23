// محرك التصميم: يرسم أي قالب على canvas. الإحداثيات دائماً على عرض 1080.
const images = new Map();
export const loadImage = src => {
  if (!src) return Promise.resolve(null);
  if (!images.has(src)) images.set(src, new Promise(ok => {
    const i = new Image();
    if (/^https?:/.test(src)) i.crossOrigin = 'anonymous';
    i.onload = () => ok(i);
    i.onerror = () => { images.delete(src); ok(null); };
    i.src = src;
  }));
  return images.get(src);
};

const fonts = new Set();
async function loadFonts(t) {
  for (const f of t.fonts || []) {
    if (fonts.has(f.n)) continue;
    try { document.fonts.add(await new FontFace(f.n, `url(${f.d})`).load()); fonts.add(f.n); } catch { /* يُستخدم الخط البديل */ }
  }
  await Promise.all(Object.values(t.slots).filter(s => s.font).map(s => document.fonts.load(font(s, 40), 'لج').catch(() => {})));
}

const FAMILY = { Alexandria: 'Alexandria Variable', 'Noto Kufi Arabic': 'Noto Kufi Arabic Variable' };
const font = (s, z) => `${s.weight || (s.font === 'Lalezar' ? 400 : 700)} ${z}px "${FAMILY[s.font] || s.font}","IBM Plex Sans Arabic",sans-serif`;

/** يقسم النص على أسطر لا تتجاوز العرض، ويوازن السطرين في العناوين. */
export function wrap(measure, text, width, max) {
  const greedy = w => {
    const out = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (line && measure(next) > w) { out.push(line); line = word; } else line = next;
      }
      out.push(line);
    }
    return out;
  };
  if (max < 2) return [text.replace(/\s+/g, ' ')];
  const lines = greedy(width);
  if (lines.length !== 2 || text.includes('\n')) return lines;
  for (let w = width * .5; w < width; w += width * .04) { const l = greedy(w); if (l.length === 2) return l; }
  return lines;
}

/** أكبر حجم يدخل فيه النص داخل خانته. */
export function fit(measureAt, text, s) {
  const max = s.lines || 1;
  for (let z = s.size; ; z -= 1) {
    const m = v => measureAt(v, z), lines = wrap(m, text, s.w, max);
    const ok = lines.length <= max && lines.every(l => m(l) <= s.w) && lines.length * z * 1.35 <= s.h * 1.15 + z * .35;
    if (ok || z <= 14) return { z, lines };
  }
}

function drawText(c, s, value, tint) {
  if (!value?.trim()) return null;
  c.direction = 'rtl'; c.textBaseline = 'alphabetic';
  const { z, lines } = fit((v, size) => { c.font = font(s, size); return c.measureText(v).width; }, value.trim(), s);
  c.font = font(s, z);
  const m = c.measureText('لجي'), lh = z * (lines.length > 2 ? 1.5 : 1.35), shift = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
  c.fillStyle = s.color === 'tint' ? tint : s.color; c.textAlign = s.align || 'center';
  const x = c.textAlign === 'center' ? s.x + s.w / 2 : c.textAlign === 'right' ? s.x + s.w : s.x;
  const mid = s.top ? s.y + lines.length * lh / 2 : s.y + s.h / 2;
  lines.forEach((l, i) => c.fillText(l, x, mid + (i - (lines.length - 1) / 2) * lh + shift));
  return z;
}

function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 - 1.47, q = i % 2 ? r * .46 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.fillStyle = '#fff'; c.fill();
}

// العلم مرسوم مرة واحدة بألوانه ونسبه؛ لا يمكن للمرشح تغيير ألوانه أو مطّه.
export function drawFlag(c, s) {
  const { x, y, w, h } = s, rib = s.style === 'ribbon', A = rib ? h * .2 : s.style === 'flat' ? 0 : h * .05;
  const ph = rib ? .5 : 0, k = rib ? 6.2832 : 7.5, t = (h - 2 * A) / 3, Y = u => y + A + A * Math.sin(u * k + ph), TW = rib ? w * .305 : w * .5;
  const band = (a, b, fill) => {
    c.beginPath();
    for (let i = 0; i <= 60; i++) c.lineTo(x + i / 60 * w, Y(i / 60) + a);
    for (let i = 60; i >= 0; i--) c.lineTo(x + i / 60 * w, Y(i / 60) + b);
    c.fillStyle = fill; c.fill();
  };
  band(0, t + 1, '#111'); band(t, 2 * t + 1, '#fff'); band(2 * t, 3 * t, '#007A3D');
  c.beginPath();
  for (let i = 0; i <= 30; i++) c.lineTo(x + i / 30 * TW, Y(i / 30 * TW / w) + i / 30 * 1.5 * t);
  for (let i = 30; i >= 0; i--) c.lineTo(x + i / 30 * TW, Y(i / 30 * TW / w) + 3 * t - i / 30 * 1.5 * t);
  c.fillStyle = '#CE1126'; c.fill();
  star(c, x + TW * .31, Y(TW * .31 / w) + 1.5 * t, t * (rib ? .64 : .3));
  if (s.style === 'wave') {
    const g = c.createLinearGradient(x, 0, x + w, 0);
    for (let i = 0; i <= 20; i++) { const v = Math.cos(i / 20 * 7.5); g.addColorStop(i / 20, `rgba(${v > 0 ? '0,0,0' : '255,255,255'},${Math.abs(v) * .13})`); }
    band(0, 3 * t, g);
  }
}

const opaque = new WeakMap();
function isOpaque(img) {
  if (!opaque.has(img)) {
    const c = document.createElement('canvas'); c.width = c.height = 40;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 40, 40);
    const d = g.getImageData(0, 0, 40, 40).data; let clear = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 40) clear++;
    opaque.set(img, clear < 80);
  }
  return opaque.get(img);
}

function drawPhoto(c, s, img, fit) {
  const f = fit || {};
  const frame = ['circle', 'round', 'cover'].includes(s.fit) ? s.fit : isOpaque(img) ? 'round' : null;
  const r = (frame ? Math.max : Math.min)(s.w / img.width, s.h / img.height) * (f.s || 1), w = img.width * r, h = img.height * r;
  c.save();
  if (frame) { c.beginPath(); frame === 'circle' ? c.ellipse(s.x + s.w / 2, s.y + s.h / 2, s.w / 2, s.h / 2, 0, 0, 7) : c.roundRect(s.x, s.y, s.w, s.h, frame === 'cover' ? 0 : 40); c.clip(); }
  let dx = (f.x || 0) * s.w, dy = (f.y || 0) * s.h;
  // الصورة داخل إطار لا تترك فراغاً عند تحريكها
  if (frame && w >= s.w && h >= s.h) { const m = (w - s.w) / 2; dx = Math.max(-m, Math.min(m, dx)); dy = Math.max(s.h - h, Math.min(0, dy)); }
  c.drawImage(img, s.x + (s.w - w) / 2 + dx, (frame ? s.y : s.y + s.h - h) + dy, w, h);
  c.restore();
}

function paintLayer(c, img, H, tint) {
  if (!img) return;
  if (!tint) return c.drawImage(img, 0, 0, 1080, H);
  const o = document.createElement('canvas'); o.width = c.canvas.width; o.height = c.canvas.height;
  const g = o.getContext('2d'); g.drawImage(img, 0, 0, o.width, o.height);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = tint; g.fillRect(0, 0, o.width, o.height);
  c.drawImage(o, 0, 0, 1080, H);
}

/** أي علم سيظهر فعلاً: اختيار المرشح إن كان القالب يدعمه، وإلا أقرب بديل. */
export const flagFor = (t, choice) => choice === 'none' ? null : t.flags?.[choice] || Object.values(t.flags || {})[0] || null;

/** يرسم القالب ويرجع أسماء الخانات التي صغر خطها كثيراً. */
export async function render(canvas, t, { fields, color, flag, photo, photoFit, width = 1080, watermark }) {
  const L = t.layers || {};
  const [bg, tintL, fg, img] = await Promise.all([loadImage(L.bg), loadImage(L.color), loadImage(L.fg), loadImage(photo), loadFonts(t)]);
  canvas.width = width; canvas.height = Math.round(width * t.H / 1080);
  const c = canvas.getContext('2d'), k = width / 1080;
  c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high';
  c.fillStyle = '#fff'; c.fillRect(0, 0, 1080, t.H);
  paintLayer(c, bg, t.H);
  const F = flagFor(t, flag);
  if (F?.back) drawFlag(c, F);
  if (t.slots.photo && img) drawPhoto(c, t.slots.photo, img, photoFit);
  paintLayer(c, tintL, t.H, color); paintLayer(c, fg, t.H);
  if (F && !F.back) drawFlag(c, F);
  const small = [];
  for (const [key, s] of Object.entries(t.slots)) if (key !== 'photo') { const z = drawText(c, s, fields[key], color); if (z && z < 24) small.push(key); }
  if (watermark) {
    c.save(); c.translate(540, t.H / 2); c.rotate(-.5); c.font = '700 74px "IBM Plex Sans Arabic"'; c.textAlign = 'center'; c.direction = 'rtl';
    for (let i = -4; i <= 4; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.13)'; c.fillText(Array(5).fill(watermark).join('      '), 0, i * 270); }
    c.restore();
  }
  return small;
}

export const toBlob = (canvas, type = 'image/png', q) => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('blob')), type, q));
