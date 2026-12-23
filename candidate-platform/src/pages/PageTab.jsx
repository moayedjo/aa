import { useState } from 'react';
import { DATES, TOPICS } from '../content.js';
import { raster } from '../raster.js';
import { store } from '../store/index.js';
import { Field, useAction, useApp } from '../ui.jsx';

const link = (kind, slug) => `${location.href.split('#')[0]}#/${kind}/${slug}`;

export default function PageTab({ c, setC, photo, flush }) {
  const { tell, demo } = useApp(), [busy, act] = useAction();
  const [slug, setSlug] = useState(c.slug || 'c-' + crypto.randomUUID().slice(0, 6)), [contact, setContact] = useState(c.contact), [topics, setTopics] = useState(c.page_topics);
  const list = TOPICS.filter(t => t.layout === 'message' && !['soon', 'vote'].includes(t.id)), body = t => (c.texts?.[t.id]?.body ?? t.body).trim();
  const early = new Date() < new Date(DATES.start + 'T00:00:00+03:00');
  const publish = () => act(async () => {
    await flush();
    const patch = { slug: slug.trim(), contact: contact.replace(/[\s()-]/g, ''), page_topics: topics.filter(id => list.some(t => t.id === id && body(t))) };
    // نتأكد من الرابط والبيانات قبل نشر الصورة
    await store.saveCampaign(patch);
    const page_photo = c.page_photo && c.page_on ? c.page_photo : await store.publishPhoto(await raster(photo, 1000, 'image/webp', .88));
    await store.saveCampaign({ page_on: true, page_photo });
    setC(o => ({ ...o, ...patch, page_on: true, page_photo })); tell(c.page_on ? 'تحدّثت صفحتك.' : 'صفحتك صارت ظاهرة لأي شخص معه الرابط.');
  });
  const hide = () => act(async () => { await store.saveCampaign({ page_on: false, page_photo: null }); await store.removePagePhoto(); setC(o => ({ ...o, page_on: false, page_photo: null })); tell('أخفينا الصفحة وحذفنا نسخة الصورة العامة.'); });
  const copy = url => act(async () => { await navigator.clipboard.writeText(url).catch(() => { throw new Error('ما قدرنا ننسخ. انسخ الرابط يدوياً.'); }); tell('نسخنا الرابط.'); });
  const row = (t, kind, note) => <div className="box stack"><h3>{t}</h3><p className="note">{note}</p><a className="url" dir="ltr" href={`#/${kind}/${c.slug}`}>{link(kind, c.slug)}</a>
    <div className="row"><button className="btn" onClick={() => copy(link(kind, c.slug))}>انسخ الرابط</button><a className="btn" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(link(kind, c.slug))}`}>أرسله على واتساب</a></div></div>;
  return <div className="work"><form className="stack" onSubmit={e => { e.preventDefault(); publish(); }}>
    <h2>صفحتي العامة</h2>
    {early && <p className="box">الدعاية الانتخابية بتبدأ 6 آذار 2027. جهّز صفحتك هسا، وأجّل نشر الرابط لوقتها.</p>}
    {c.page_blocked && <p className="box err">الإدارة أوقفت الصفحة مؤقتاً. تواصل معنا.</p>}
    <Field label="اسم الرابط" hint="أحرف إنجليزية صغيرة وأرقام وشرطة، مثل samer-odeh" className="ltr" required pattern="[a-z0-9\-]{3,40}" title="أحرف إنجليزية صغيرة وأرقام وشرطة، من 3 إلى 40" value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} />
    <Field label="رقم واتساب للتواصل (اختياري)" hint="بيظهر للجميع. اكتبه مع رمز الدولة، مثل 962790000000" className="ltr" type="tel" maxLength={20} value={contact} onChange={e => setContact(e.target.value)} />
    <fieldset className="stack"><legend>النصوص اللي بتظهر بالصفحة</legend>{list.map(t => <label className="check" key={t.id}><input type="checkbox" disabled={!body(t)} checked={topics.includes(t.id) && !!body(t)} onChange={e => setTopics(e.target.checked ? [...topics, t.id] : topics.filter(x => x !== t.id))} /><span><b>{t.name}</b><br /><span className="note">{body(t) || 'اكتب نصه من التصاميم أولاً.'}</span></span></label>)}</fieldset>
    <div className="row"><button className="btn pri" disabled={busy}>{c.page_on ? 'حدّث الصفحة' : 'انشر صفحتي'}</button>{c.page_on && <button type="button" className="btn danger" disabled={busy} onClick={hide}>أخفِ الصفحة</button>}</div>
  </form><aside className="stack">{c.page_on ? <>{row('رابط صفحتك', 'c', 'اسمك وصورتك وبرنامجك بصفحة وحدة.')}{row('رابط إطار المؤيدين', 'support', 'المؤيد بيحط صورته داخل إطار حملتك وبينزّلها.')}{demo && <p className="note">بالوضع التجريبي الرابط بيفتح على هذا المتصفح فقط.</p>}</> : <p className="box">بعد النشر بتطلع هنا روابط صفحتك وإطار المؤيدين.</p>}</aside></div>;
}
