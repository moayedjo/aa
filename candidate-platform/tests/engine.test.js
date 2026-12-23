import assert from 'node:assert/strict';
import test from 'node:test';
import { fit, flagFor, wrap } from '../src/engine.js';
import { BUILTIN } from '../src/families.js';
import { importTemplate } from '../src/importTemplate.js';

const at = (v, z) => v.length * z * .5;

test('الاسم الطويل يصغر حتى يدخل بالعرض', () => {
  const s = { w: 500, h: 200, size: 170, lines: 1 }, r = fit(at, 'عبد الرحمن سالم أبو النور', s);
  assert.equal(r.lines.length, 1); assert.ok(at(r.lines[0], r.z) <= s.w);
});
test('النص يتوزع على أسطر ولا يضيع منه شيء', () => {
  const text = 'صيانة الشوارع والإنارة حسب الأولوية وبجدول معلن لكل حي', lines = wrap(v => v.length * 10, text, 200, 6);
  assert.equal(lines.join(' '), text); assert.ok(lines.every(l => l.length * 10 <= 200));
});
test('كل عائلة فيها 4 نسخ وأعلام صالحة', () => {
  assert.equal(BUILTIN.length, 12);
  for (const t of BUILTIN) { assert.equal(flagFor(t, 'none'), null); assert.ok(flagFor(t, 'back')); }
});
test('استيراد ملف القالب', () => {
  const slot = { on: true, x: 1, y: 2, w: 3, h: 4, size: 50, color: '#ffffff', font: 'Lalezar', align: 'center', lines: 1 };
  const file = { kind: 'campaign-template', template: { name: 'أ', H: 1350, bg: 'data:image/png;base64,AA', fg: null, slots: { name: slot, slogan: { ...slot, on: false }, flag: { ...slot, style: 'wave', back: true } } } };
  const t = importTemplate(file);
  assert.deepEqual([Object.keys(t.slots), Object.keys(t.flags)], [['name'], ['back']]);
  assert.throws(() => importTemplate({}));
  assert.throws(() => importTemplate({ ...file, template: { ...file.template, bg: 'https://x.y/a.png' } }));
  assert.throws(() => importTemplate({ ...file, template: { ...file.template, slots: {} } }));
});
test('نصوص إطار المؤيد كلها داخل الدائرة', async () => {
  const { FRAME } = await import('../src/frame.js');
  for (const [k, s] of Object.entries(FRAME.slots)) if (k !== 'photo') { const x = s.w / 2, y = Math.abs(s.y + s.h / 2 - 540); assert.ok(Math.hypot(x, y) <= 541, k); }
});
