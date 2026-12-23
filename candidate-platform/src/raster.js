import { loadImage, toBlob } from './engine.js';

/** يحوّل أي صورة إلى نقطية بالعرض المطلوب (بدون تكبير). */
export async function raster(src, width, type = 'image/png', q = .9) {
  const img = await loadImage(src);
  if (!img) throw new Error('تعذّر فتح الصورة. جرّب صورة PNG أو JPG ثانية.');
  const c = document.createElement('canvas'), k = Math.min(1, width / img.width);
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return toBlob(c, type, q);
}

export const dataUrl = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
