import { useEffect, useState } from 'react';
import { EMPTY, ROLES, TOPICS } from '../content.js';
import { BUILTIN } from '../families.js';
import { importTemplate } from '../importTemplate.js';
import { dataUrl } from '../raster.js';
import { store } from '../store/index.js';
import { Design, familiesOf, Field, Top, useAction, useApp } from '../ui.jsx';

const SAMPLE = { ...EMPTY, name: 'عبد الرحمن سالم أبو النور', title: 'المحامي', kunya: 'أبو سالم', municipality: 'بلدية السهل', slogan: 'شارع أنظف، ومعاملة أسرع.', list_name: 'قائمة السهل', number: '4' };
const TAG = { pending: 'بانتظار المراجعة', approved: 'مقبول', rejected: 'مرفوض' };

export default function Admin() {
  const [tab, setTab] = useState('orders');
  return <><Top /><main className="in sec" style={{ paddingTop: 24 }}><h1 style={{ fontSize: 28, marginBottom: 10 }}>الإدارة</h1>
    <div className="tabs" role="tablist">{[['orders', 'الطلبات'], ['templates', 'القوالب'], ['settings', 'الإعدادات']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'orders' ? <Orders /> : tab === 'templates' ? <Templates /> : <Settings />}</main></>;
}

function Orders() {
  const { fail, tell } = useApp(), [list, setList] = useState(null), [note, setNote] = useState({}), [photos, setPhotos] = useState({}), [busy, act] = useAction();
  const load = async () => { const l = await store.reviews(); setList(l); const e = await Promise.all(l.filter(p => p.campaign?.photo).map(async p => [p.id, await store.photoUrl(p.campaign.photo).catch(() => null)])); setPhotos(Object.fromEntries(e)); };
  useEffect(() => { load().catch(fail); }, []); // eslint-disable-line
  const review = (p, ok) => act(async () => { await store.review(p.id, ok, note[p.id] || ''); tell(ok ? 'تفعّل حساب المرشح.' : 'رُفض الطلب، والسبب ظاهر للمرشح.'); await load(); });
  if (!list) return <p role="status">جارٍ التحميل…</p>;
  if (!list.length) return <p className="box">ما في طلبات لسا. أول ما يرسل مرشح رقم حوالته بيظهر هنا.</p>;
  return <div className="adm">{list.map(p => { const c = p.campaign || {}, t = BUILTIN.find(x => x.family === c.family && x.layout === 'hero') || BUILTIN[0];
    return <article className="order" key={p.id}><Design t={t} c={{ ...EMPTY, ...c }} topic={TOPICS[0]} photoUrl={photos[p.id]} width={330} /><div className="stack">
      <div className="row"><h3>{c.title} {c.name}</h3><span className={'tag ' + p.status}>{TAG[p.status]}</span></div>
      <p>{ROLES[c.role]?.label}، {c.municipality}<br />الحوالة <bdi>{p.reference}</bdi>، <bdi>{Number(p.amount)}</bdi> دينار، {new Date(p.created_at).toLocaleString('ar-JO-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })}</p>
      {p.status === 'pending' ? <><p className="note">قبل القبول: وصول المبلغ فعلاً، وأن الصورة والاسم لنفس الشخص، وعدم وجود صور ملكية أو شعار رسمي بالصورة.</p>
        <Field label="ملاحظة للمرشح (عند الرفض)" maxLength={300} value={note[p.id] || ''} onChange={e => setNote({ ...note, [p.id]: e.target.value })} />
        <div className="row"><button className="btn pri" disabled={busy} onClick={() => review(p, true)}>اقبل وفعّل</button><button className="btn danger" disabled={busy} onClick={() => review(p, false)}>ارفض</button></div></> : c.page_on && p.status === 'approved' ? <div className="row"><a className="btn" href={'#/c/' + c.slug}>افتح صفحته</a><button className="btn danger" disabled={busy} onClick={() => act(async () => { await store.blockPage(c.id, !c.page_blocked); await load(); })}>{c.page_blocked ? 'رجّع الصفحة' : 'أوقف الصفحة'}</button></div> : p.note && <p className="note">{p.note}</p>}
    </div></article>; })}</div>;
}

function Templates() {
  const { settings, setSettings, fail, tell } = useApp(), [list, setList] = useState([]), [t, setT] = useState(null), [busy, act] = useAction(), [ask, setAsk] = useState(null);
  const load = async () => setList(await store.templates(true, true));
  useEffect(() => { load().catch(fail); }, []); // eslint-disable-line
  const read = f => act(async () => {
    let j; try { j = JSON.parse(await f.text()); } catch { throw new Error('هذا ليس ملف قالب. نزّله من أداة رفع القوالب.'); }
    const n = importTemplate(j), base = n.name.replace(/[،,\s-]*(بوست|ستوري).*$/, '').trim() || n.name;
    setT({ ...n, id: 'new', familyName: base });
  });
  const add = () => act(async () => { const familyName = t.familyName.trim(); if (!familyName) throw new Error('اكتب اسم العائلة.'); await store.addTemplate({ ...t, family: 'u:' + familyName, familyName }); setT(null); await load(); tell('انحفظ القالب كمسودة. جرّبه ثم انشره.'); });
  const hide = (f, on) => act(async () => { const s = { ...settings, hidden_builtin: on ? settings.hidden_builtin.filter(x => x !== f) : [...settings.hidden_builtin, f] };
    if (!on && s.hidden_builtin.length === 3 && !list.some(x => x.published && x.layout === 'hero')) throw new Error('لازم يبقى قالب واحد ظاهر على الأقل.');
    await store.saveSettings(s); setSettings(s); });
  const show = (x, extra) => <figure key={x.id} className="stack"><Design t={x} c={{ ...SAMPLE, family: x.family }} topic={TOPICS.find(k => k.layout === x.layout)} width={440} /><figcaption>{x.familyName}، {x.H > 1500 ? 'ستوري' : 'بوست'}{x.layout === 'message' ? '، رسالة' : ''}</figcaption>{extra}</figure>;
  return <div className="stack" style={{ gap: 28 }}>
    <section className="stack"><h2>ارفع قالبك</h2><p className="note">جهّز القالب في أداة «رفع قوالب الحملة»، ونزّل ملفه، ثم ارفعه هنا. ارفع نسخة البوست ونسخة الستوري بنفس اسم العائلة.</p>
      <div className="row"><label className="btn pri">اختر ملف القالب<input type="file" accept=".json,application/json" onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) read(f); }} /></label></div>
      {t && <div className="work box"><div className="stack">
        <Field label="اسم العائلة" hint="القوالب بنفس الاسم بتظهر للمرشح كقالب واحد." maxLength={50} value={t.familyName} onChange={e => setT({ ...t, familyName: e.target.value })} />
        <div className="stack"><p className="note">بدك المرشح يغيّر لون القالب؟ ارفع الجزء الملوّن لحاله PNG شفاف بنفس المقاس، والمنصة بتلوّنه. بدونه اللون ثابت.</p>
          <div className="row"><label className="btn">طبقة اللون (اختياري)<input type="file" accept="image/png,image/webp" onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) act(async () => { const color = await dataUrl(f); setT(o => ({ ...o, layers: { ...o.layers, color } })); }); }} /></label>{t.layers.color && <button className="btn" onClick={() => setT({ ...t, layers: { ...t.layers, color: null } })}>إزالة طبقة اللون</button>}</div></div>
        <div className="row"><button className="btn pri" disabled={busy} onClick={add}>احفظ القالب</button><button className="btn" onClick={() => setT(null)}>إلغاء</button></div></div>
        <div className="side"><Design t={t} c={SAMPLE} topic={TOPICS[0]} width={440} /></div></div>}
    </section>
    {list.length > 0 && <section className="stack"><h2>قوالبك</h2><div className="thumbs">{list.map(x => show(x, <div className="row"><button className="btn" disabled={busy} onClick={() => act(async () => { await store.updateTemplate(x.id, { published: !x.published }); await load(); })}>{x.published ? 'أخفِ' : 'انشر'}</button>
      {ask === x.id ? <button className="btn danger" disabled={busy} onClick={() => act(async () => { await store.deleteTemplate(x.id); setAsk(null); await load(); })}>أكّد الحذف</button> : <button className="btn danger" onClick={() => setAsk(x.id)}>احذف</button>}</div>))}</div></section>}
    <section className="stack"><h2>القوالب المدمجة</h2><div className="thumbs">{familiesOf(BUILTIN).map(([f]) => show(BUILTIN.find(b => b.family === f), <label className="check"><input type="checkbox" disabled={busy} checked={!settings.hidden_builtin.includes(f)} onChange={e => hide(f, e.target.checked)} />ظاهر للمرشحين</label>))}</div></section>
  </div>;
}

function Settings() {
  const { settings, setSettings, tell } = useApp(), [s, setS] = useState(settings), [busy, act] = useAction(), on = k => e => setS({ ...s, [k]: e.target.value });
  return <form className="stack" style={{ maxWidth: 520 }} onSubmit={e => { e.preventDefault(); act(async () => { const n = { ...s, price: Number(s.price) }; await store.saveSettings(n); setSettings(n); tell('انحفظت الإعدادات.'); }); }}>
    <Field label="سعر الباقة بالدينار" type="number" min="0" step="0.5" required className="ltr" value={s.price} onChange={on('price')} />
    <Field label="الاسم المستعار على كليك" className="ltr" maxLength={60} value={s.cliq_alias} onChange={on('cliq_alias')} />
    <Field label="اسم صاحب الحساب" maxLength={80} value={s.cliq_name} onChange={on('cliq_name')} />
    <Field label="رقم الدعم" type="tel" className="ltr" maxLength={20} value={s.support_phone} onChange={on('support_phone')} />
    <button className="btn pri" disabled={busy}>احفظ</button></form>;
}
