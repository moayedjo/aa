// إطار المؤيدين: مربع، ونصوصه داخل الدائرة حتى لا تنقص إذا قصها واتساب أو فيسبوك
import { svg, curve, T } from './families.js';
const B = 800, A = 30; // خط أعلى اللوحة وارتفاع الموجة، والعلم يتبعهما
export const FRAME = {
  id: 'frame', H: 1080,
  layers: { bg: svg(1080, '<rect width="1080" height="1080" fill="#DDE2E6"/>'), color: svg(1080, `<polygon points="${curve(B, A)} 1080,1080 0,1080"/>`), fg: svg(1080, `<polyline points="${curve(B - 6, A)}" fill="none" stroke="#fff" stroke-width="12"/>`) },
  slots: { photo: { x: 0, y: 0, w: 1080, h: B + 50, fit: 'cover' }, headline: T(240, 838, 600, 50, 38, '#fff'), name: T(170, 884, 740, 100, 100, '#fff', { font: 'Lalezar' }), role: T(280, 990, 520, 46, 32, '#fff') },
  flags: { ribbon: { x: 0, y: B - 126, w: 1080, h: 150, style: 'ribbon' } },
};
export const frameArgs = (c, photo, photoFit) => ({ fields: { headline: 'أدعم', name: c.name, role: c.municipality }, color: c.color, flag: c.flag, photo, photoFit });
