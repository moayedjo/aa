// قص خلفية الصورة على جهاز المرشح: الصورة لا تُرسل لأي خدمة خارجية ولا تتغير ملامح الوجه.
import { loadImage, toBlob } from './engine.js';
let model;
async function load() {
  const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
  const base = new URL('mediapipe/', document.baseURI).href;
  return ImageSegmenter.createFromOptions(await FilesetResolver.forVisionTasks(base + 'wasm'), {
    baseOptions: { modelAssetPath: base + 'selfie_segmenter.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false,
  });
}

export async function cutout(src) {
  const seg = await (model ||= load().catch(e => { model = null; throw e; })), img = await loadImage(src);
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const res = seg.segment(c), masks = res.confidenceMasks, mask = masks[masks.length - 1], W = mask.width, H = mask.height;
  const a = mask.getAsFloat32Array().slice(); res.close();
  // القناع يُرسم بحجمه ثم يُكبَّر بنعومة فوق الصورة
  const m = document.createElement('canvas'); m.width = W; m.height = H;
  const mg = m.getContext('2d'), d = mg.createImageData(W, H);
  let l = W, t = H, r = 0, b = 0, count = 0;
  for (let i = 0; i < a.length; i++) {
    const v = Math.max(0, Math.min(1, (a[i] - .35) / .45)), x = i % W, y = i / W | 0;
    d.data[i * 4 + 3] = v * 255;
    if (v > .5) { count++; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  }
  if (count < W * H * .03) throw new Error('ما قدرنا نميّز الشخص بالصورة. جرّب صورة أوضح بخلفية بسيطة.');
  mg.putImageData(d, 0, 0);
  g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.width, c.height);
  const kx = c.width / W, ky = c.height / H, o = document.createElement('canvas');
  o.width = Math.max(1, Math.round((r - l + 1) * kx)); o.height = Math.max(1, Math.round((b - t + 1) * ky));
  o.getContext('2d').drawImage(c, -Math.round(l * kx), -Math.round(t * ky));
  return toBlob(o);
}
