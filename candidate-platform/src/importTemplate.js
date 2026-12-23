// يحول ملف JSON من أداة «رفع قوالب الحملة» إلى قالب المنصة
const IMG = /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/, FONT = /^data:[\w/+.-]*(font|octet-stream)[\w/+.-]*;base64,/;
const TEXT = ['title', 'name', 'kunya', 'role', 'mun', 'slogan', 'list', 'num'];
const n = (v, lo, hi) => { if (typeof v !== 'number' || !isFinite(v) || v < lo || v > hi) throw new Error('قيمة غير صالحة داخل ملف القالب.'); return v; };
const box = s => ({ x: n(s.x, -3000, 3000), y: n(s.y, -4000, 4000), w: n(s.w, 1, 4000), h: n(s.h, 1, 4000) });

export function importTemplate(json) {
  const t = json?.template;
  if (json?.kind !== 'campaign-template' || !t?.slots) throw new Error('هذا ليس ملف قالب. نزّله من أداة رفع القوالب.');
  if (!IMG.test(t.bg || '') || (t.fg && !IMG.test(t.fg))) throw new Error('صور القالب غير صالحة.');
  const slots = {}, H = n(t.H, 300, 4000), on = k => t.slots[k]?.on;
  if (on('photo')) slots.photo = { ...box(t.slots.photo), fit: String(t.slots.photo.fit) };
  for (const k of TEXT) if (on(k)) {
    const s = t.slots[k];
    slots[k] = {
      ...box(s), size: n(s.size, 8, 600), lines: s.lines === 2 ? 2 : 1, font: String(s.font).replace(/["\\,;]/g, ''),
      color: /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#111822', align: ['right', 'left'].includes(s.align) ? s.align : 'center',
    };
  }
  if (!slots.name) throw new Error('القالب بدون خانة اسم. فعّلها في الأداة ثم نزّل الملف من جديد.');
  const flags = {}, f = t.slots.flag;
  if (f?.on) flags[f.style === 'ribbon' ? 'ribbon' : f.back ? 'back' : 'side'] = { ...box(f), style: ['ribbon', 'flat'].includes(f.style) ? f.style : 'wave', back: !!f.back };
  const fonts = (Array.isArray(t.fonts) ? t.fonts : []).filter(x => FONT.test(x?.d || '')).map(x => ({ n: String(x.n).replace(/["\\,;]/g, ''), d: x.d }));
  return { name: String(t.name || 'قالب').slice(0, 80), layout: 'hero', H, slots, flags, fonts, layers: { bg: t.bg, fg: t.fg || null, color: null } };
}
