import { useState } from 'react';
import { zipSync } from 'fflate';
import { DATES, TOPICS } from '../content.js';
import { render, toBlob } from '../engine.js';
import { Design, drawArgs, Field, pick, useAction, useApp } from '../ui.jsx';

const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };
const kind = story => story ? 'ستوري' : 'بوست';

export default function Library({ c, set, photo, ts }) {
  const { tell } = useApp(), [busy, act] = useAction(), [done, setDone] = useState(0);
  const text = (id, k) => c.texts?.[id]?.[k], ready = t => t.layout === 'hero' || (text(t.id, 'body') ?? t.body).trim();
  // قالب مرفوع بلا نسخة «رسالة» يستعير نسخة القالب المدمج، حتى تبقى المواضيع كاملة
  const tpl = (t, story) => pick(ts, c.family, t.layout, story) || (t.layout === 'message' ? pick(ts, 'wave', 'message', story) || ts.find(x => x.layout === 'message' && (x.H > 1500) === story) : null);
  const file = async (t, story) => { const cv = document.createElement('canvas'); await render(cv, tpl(t, story), drawArgs(c, t, photo)); return toBlob(cv); };
  const name = (t, story) => `${t.name} - ${kind(story)}.png`;
  const share = (t, story) => act(async () => {
    const f = new File([await file(t, story)], name(t, story), { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') throw e; } } else { save(f, f.name); tell('نزّلنا التصميم. افتح واتساب وأرفقه من جهازك.'); }
  });
  const all = () => act(async () => {
    const out = {}; let n = 0;
    try {
      for (const t of TOPICS) if (ready(t)) for (const s of [false, true]) if (tpl(t, s)) { out[name(t, s)] = new Uint8Array(await (await file(t, s)).arrayBuffer()); setDone(++n); }
      save(new Blob([zipSync(out, { level: 0 })], { type: 'application/zip' }), `تصاميم ${c.name}.zip`);
      if (TOPICS.some(t => !ready(t))) tell('نزّلنا التصاميم الجاهزة. «دعوة للقاء» بدها نص أولاً.');
    } finally { setDone(0); }
  });
  const early = new Date() < new Date(DATES.start + 'T00:00:00+03:00');
  return <div className="lib">
    {early && <p className="box">الدعاية الانتخابية بتبدأ 6 آذار 2027. جهّز ونزّل من هسا، وأجّل النشر لوقتها.</p>}
    <div className="row"><button className="btn pri" disabled={busy} onClick={all}>{done ? `جهّزنا ${done}` : 'نزّل كل التصاميم'}</button><span className="note">ملف ZIP واحد فيه كل البوستات والستوريات.</span></div>
    {TOPICS.map(t => <section className="item" key={t.id} aria-label={t.name}>
      <div className="stack"><h2>{t.name}</h2>
        {t.layout === 'message' ? <>
          <Field label="العنوان" maxLength={60} value={text(t.id, 'headline') ?? t.headline} onChange={e => set({ texts: { ...c.texts, [t.id]: { ...c.texts?.[t.id], headline: e.target.value } } })} />
          <Field as="textarea" label="النص" maxLength={220} placeholder={t.hint} value={text(t.id, 'body') ?? t.body} onChange={e => set({ texts: { ...c.texts, [t.id]: { ...c.texts?.[t.id], body: e.target.value } } })} />
          {!ready(t) && <p className="err">{t.hint || 'اكتب النص حتى يصير التصميم جاهزاً.'}</p>}
          {t.body && <p className="note">النص اقتراح. عدّله ليعبّر عن برنامجك فعلاً.</p>}</> : <p className="note">بياخذ بياناتك مباشرة، بدون نص إضافي.</p>}
        {[false, true].map(s => tpl(t, s) && <div className="row" key={kind(s)}><button className="btn" disabled={busy || !ready(t)} onClick={() => act(async () => save(await file(t, s), name(t, s)))}>نزّل {s ? 'الستوري' : 'البوست'}</button><button className="btn" disabled={busy || !ready(t)} onClick={() => share(t, s)}>شارك {s ? 'الستوري' : 'البوست'}</button></div>)}
      </div>
      <div className="pair"><Design t={tpl(t, false)} c={c} topic={t} photoUrl={photo} width={540} /><Design t={tpl(t, true)} c={c} topic={t} photoUrl={photo} width={400} /></div>
    </section>)}
  </div>;
}
