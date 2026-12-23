// القوالب المدمجة: 3 عائلات، لكل واحدة صورة كبيرة (hero) ورسالة (message)، بوست وستوري.
export const svg = (H, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${H}" viewBox="0 0 1080 ${H}">${body}</svg>`);
const rect = (y, h, fill, extra = '') => `<rect x="0" y="${y}" width="1080" height="${h}" fill="${fill}" ${extra}/>`;
export const T = (x, y, w, h, size, color, o = {}) => ({ x, y, w, h, size, color, font: 'IBM Plex Sans Arabic', align: 'center', lines: 1, ...o });
const right = { align: 'right' }, INK = '#14181F';

export const curve = (base, amp = 46) => { let p = ''; for (let x = 0; x <= 1080; x += 12) p += `${x},${(base + amp * Math.sin(x / 1080 * 6.2832 + .5)).toFixed(1)} `; return p; };
export const ribbonAt = base => ({ x: 0, y: base - 192, w: 1080, h: 230, style: 'ribbon' });
const make = (family, familyName, layout, H, layers, slots, flags) => ({ id: `${family}-${layout}-${H === 1350 ? 'post' : 'story'}`, family, familyName, layout, H, layers, slots, flags, builtin: true });

function wave(H) {
  const st = H > 1350, up = st ? 210 : 0, top = st ? 205 : 0, b = H - 455 - up, m = H - 330 - up;
  const layers = base => ({ bg: svg(H, rect(0, H, '#ECEEF0')), color: svg(H, `<polygon points="${curve(base)} 1080,${H} 0,${H}"/>`), fg: svg(H, `<polyline points="${curve(base - 8)}" fill="none" stroke="#fff" stroke-width="16"/>`) });
  return [
    make('wave', 'الشريط', 'hero', H, layers(b), {
      photo: { x: 110, y: st ? 330 : 48, w: 860, h: b + 60 - (st ? 330 : 48) },
      mun: T(720, 46 + top, 300, 120, 42, 'tint', { ...right, lines: 2 }), num: T(60, 50 + top, 170, 130, 110, 'tint', { font: 'Alexandria', align: 'left' }),
      title: T(90, b + 77, 900, 76, 46, '#fff'), name: T(65, b + 143, 950, 190, 170, '#fff', { font: 'Lalezar' }), role: T(90, b + 349, 900, 70, 40, '#fff'),
    }, { ribbon: ribbonAt(b), back: { x: -60, y: 190 + top, w: 1200, h: 640, style: 'wave', back: true } }),
    make('wave', 'الشريط', 'message', H, layers(m), {
      mun: T(560, 46 + top, 460, 70, 40, INK, right),
      headline: T(60, 130 + top, 960, 280, 128, 'tint', { ...right, font: 'Lalezar', lines: 2 }),
      body: T(490, 430 + top, 530, 330, 58, INK, { ...right, weight: 500, lines: 6, top: true }),
      photo: { x: -30, y: 450 + top, w: 540, h: m + 60 - 450 - top },
      name: T(65, m + 62, 950, 150, 120, '#fff', { font: 'Lalezar' }), role: T(90, m + 226, 900, 64, 38, '#fff'),
    }, { ribbon: ribbonAt(m) }),
  ];
}

function wall(H) {
  let g = rect(0, H, '#C9D0D2'), y = 0, k = 0, seed = 9;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  while (y < H) {
    const h = k % 3 === 1 ? 70 : 104; let x = -rnd() * 180;
    while (x < 1080) { const w = 150 + rnd() * 170; g += `<rect x="${x + 2 | 0}" y="${y + 2}" width="${w - 4 | 0}" height="${h - 4}" fill="${['#DDE2E3', '#D5DBDD', '#E1E5E6', '#D9DFE0'][rnd() * 4 | 0]}"/>`; x += w; }
    y += h; k++;
  }
  return g;
}
const plate = (H, y, h) => ({
  color: `<rect x="46" y="${y}" width="988" height="${h}" rx="34"/>`,
  fg: `<rect x="66" y="${y + 20}" width="948" height="${h - 40}" rx="20" fill="none" stroke="#fff" stroke-width="12"/><g fill="#C9D3DA"><circle cx="104" cy="${y + h / 2}" r="13"/><circle cx="976" cy="${y + h / 2}" r="13"/></g>`,
});

function street(H) {
  const st = H > 1350, up = st ? 230 : 0, top = st ? 205 : 0, py = H - 520 - up, a = plate(H, py, 370), n = plate(H, 140 + top, 300), by = H - 250 - up;
  return [
    make('street', 'لوحة الشارع', 'hero', H, { bg: svg(H, wall(H)), color: svg(H, a.color), fg: svg(H, a.fg) }, {
      photo: { x: 125, y: 130 + (st ? 200 : 0), w: 830, h: py + 90 - 130 - (st ? 200 : 0) },
      mun: T(720, 46 + top, 300, 120, 42, 'tint', { ...right, lines: 2 }),
      role: T(140, py + 42, 800, 70, 40, '#fff', { weight: 500 }), name: T(140, py + 112, 800, 190, 116, '#fff', { font: 'Noto Kufi Arabic', weight: 800 }),
      slogan: T(70, H - 130 - up, 940, 90, 44, 'tint'),
    }, { side: { x: -10, y: 190 + top, w: 330, h: 200, style: 'wave', back: true }, back: { x: -60, y: 200 + top, w: 1200, h: 600, style: 'wave', back: true } }),
    make('street', 'لوحة الشارع', 'message', H, { bg: svg(H, wall(H) + `<rect x="0" y="${by}" width="1080" height="${H - by}" fill="#fff"/>`), color: svg(H, n.color), fg: svg(H, n.fg) }, {
      mun: T(560, 40 + top, 460, 70, 40, 'tint', right),
      headline: T(140, 190 + top, 800, 200, 90, '#fff', { font: 'Noto Kufi Arabic', weight: 800, lines: 2 }),
      body: T(490, 490 + top, 520, 560, 60, INK, { ...right, lines: 7, top: true }),
      photo: { x: -30, y: 480 + top, w: 540, h: by - 480 - top },
      name: T(60, by + 32, 960, 120, 84, 'tint', { font: 'Noto Kufi Arabic', weight: 800 }), role: T(60, by + 152, 960, 64, 38, INK, { weight: 500 }),
    }, { side: { x: 60, y: 26 + top, w: 170, h: 92, style: 'wave' } }),
  ];
}

function clear(H) {
  const st = H > 1350, up = st ? 220 : 0, top = st ? 205 : 0, b = H - 320 - up;
  const hero = { bg: svg(H, rect(0, H, '#F1F3F5')), color: svg(H, rect(b, 14, '#000')), fg: svg(H, rect(b + 14, H - b, '#fff')) };
  const msg = { bg: svg(H, rect(0, H, '#fff')), color: svg(H, `<rect x="0" y="0" width="1080" height="${430 + top}"/>` + rect(b + 40, 12, '#000')), fg: svg(H, rect(b + 52, H - b, '#fff')) };
  return [
    make('clear', 'الأبيض الواضح', 'hero', H, hero, {
      photo: { x: 100, y: 110 + (st ? 210 : 0), w: 880, h: b + 6 - 110 - (st ? 210 : 0) },
      mun: T(560, 34 + top, 460, 70, 42, INK, right), num: T(60, 34 + top, 200, 70, 60, 'tint', { font: 'Alexandria', align: 'left' }),
      title: T(90, b + 26, 900, 62, 42, 'tint'), name: T(65, b + 84, 950, 130, 104, INK, { font: 'Alexandria', weight: 800 }), role: T(90, b + 244, 900, 60, 38, INK, { weight: 500 }),
    }, { back: { x: -80, y: 120 + top, w: 1240, h: st ? 860 : 760, style: 'wave', back: true }, ribbon: { x: 0, y: b - 150, w: 1080, h: 180, style: 'ribbon' } }),
    make('clear', 'الأبيض الواضح', 'message', H, msg, {
      mun: T(560, 40 + top, 460, 70, 40, '#fff', right),
      headline: T(60, 130 + top, 960, 270, 104, '#fff', { ...right, font: 'Alexandria', weight: 800, lines: 2 }),
      body: T(490, 480 + top, 530, 500, 60, INK, { ...right, weight: 500, lines: 7, top: true }),
      photo: { x: -30, y: 470 + top, w: 540, h: b + 46 - 470 - top },
      name: T(65, b + 70, 950, 130, 92, INK, { font: 'Alexandria', weight: 800 }), role: T(90, b + 206, 900, 64, 38, 'tint'),
    }, { side: { x: 60, y: 30 + top, w: 170, h: 92, style: 'wave' } }),
  ];
}

export const BUILTIN = [wave, street, clear].flatMap(f => [...f(1350), ...f(1920)]);

// شخصيات مرسومة تظهر قبل رفع الصورة، حتى لا نستخدم صورة شخص حقيقي
const suit = '<path fill="#22283A" d="M30 900C40 690 130 610 300 555L400 680L500 555C670 610 760 690 770 900Z"/>';
const lapel = '<path fill="#363E55" d="M300 555L262 640L318 668L292 700L385 900H368L400 760L312 545ZM500 555L538 640L482 668L508 700L415 900H432L400 760L488 545Z"/>';
const person = body => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="900" viewBox="0 0 800 900">${body}</svg>`);
export const PLACEHOLDER = {
  m: person(suit + '<path fill="#fff" d="M312 545L400 760L488 545L400 590Z"/><path fill="#A5182B" d="M400 598L432 632L414 664L436 900H364L386 664L368 632Z"/>' + lapel + '<path fill="#AE7654" d="M325 400H475V552L400 625L325 552Z"/><path fill="#C98F6B" d="M400 90C505 90 540 170 532 280C525 400 460 470 400 470C340 470 275 400 268 280C260 170 295 90 400 90Z"/><path fill="#1B1720" d="M262 285C235 120 300 50 415 52C530 54 568 140 538 285C528 230 515 200 490 180C430 195 340 190 305 175C282 205 272 240 262 285Z"/>'),
  f: person(suit + '<path fill="#8C2F45" d="M400 40C560 40 590 180 572 330C566 430 590 520 560 600C520 690 440 740 400 760C360 740 280 690 240 600C210 520 234 430 228 330C210 180 240 40 400 40Z"/><path fill="#363E55" d="M262 600L318 668L292 700L385 900H368L400 760ZM538 600L482 668L508 700L415 900H432L400 760Z"/><path fill="#D8A583" d="M400 125C492 125 516 200 508 290C500 390 450 455 400 455C350 455 300 390 292 290C284 200 308 125 400 125Z"/><path fill="#752437" d="M262 440C330 530 470 530 538 440C550 560 480 640 400 700C320 640 250 560 262 440Z"/>'),
};
