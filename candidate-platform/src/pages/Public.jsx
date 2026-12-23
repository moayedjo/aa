import { useEffect, useRef, useState } from 'react';
import { ROLES, TOPICS } from '../content.js';
import { drawFlag, render, toBlob } from '../engine.js';
import { PLACEHOLDER } from '../families.js';
import { FRAME, frameArgs } from '../frame.js';
import { raster } from '../raster.js';
import { store } from '../store/index.js';
import { Demo, Field, Legal, save, shareImage, useAction, useApp } from '../ui.jsx';

export default function Public({ slug, frame }) {
  const { fail } = useApp(), [c, setC] = useState();
  useEffect(() => { store.publicPage(slug).then(p => { setC(p); if (p) document.title = `${p.name}، ${p.municipality}`; }, e => { fail(e); setC(null); }); const old = document.title; return () => { document.title = old; }; }, [slug]); // eslint-disable-line
  if (c === undefined) return <p className="in sec" role="status">جارٍ التحميل…</p>;
  if (!c) return <main className="in sec stack"><h1>الصفحة غير متاحة</h1><p>تأكد من الرابط، أو اطلبه من جديد من حملة المرشح.</p></main>;
  return <><Demo />{frame ? <Frame c={c} slug={slug} /> : <Page c={c} slug={slug} />}<Foot c={c} /></>;
}

function Foot({ c }) {
  const { settings } = useApp(), tel = settings.support_phone;
  return <footer><div className="in stack"><p>مادة دعائية على مسؤولية {c.gender === 'f' ? 'المرشحة' : 'المرشح'}. ليست صفحة رسمية ولا تابعة للهيئة المستقلة للانتخاب.{tel && <> للإبلاغ عن محتوى: <a href={'tel:' + tel}><bdi dir="ltr">{tel}</bdi></a></>}</p><Legal /></div></footer>;
}

function Ribbon() {
  const ref = useRef();
  useEffect(() => { drawFlag(ref.current.getContext('2d'), { x: 0, y: 0, w: 1600, h: 150, style: 'ribbon' }); }, []);
  return <canvas className="ribbon" ref={ref} width={1600} height={150} role="img" aria-label="علم الأردن" />;
}

function Page({ c, slug }) {
  const list = TOPICS.filter(t => c.page_topics.includes(t.id)).map(t => ({ id: t.id, h: c.texts?.[t.id]?.headline ?? t.headline, b: c.texts?.[t.id]?.body ?? t.body })), wa = c.contact.replace(/\D/g, '');
  return <main style={{ '--c': c.color }}>
    <section className="cand"><div className="in"><div className="stack"><p>{ROLES[c.role][c.gender]}، {c.municipality}</p><h1>{c.title && <span>{c.title}</span>}{c.name}</h1>
      {c.slogan && <p className="slogan">{c.slogan}</p>}
      {(c.list_name || c.number) && <p>{[c.list_name, c.number && `الرقم الانتخابي ${c.number}`].filter(Boolean).join('، ')}</p>}
      <div className="row"><a className="btn" href={'#/support/' + slug}>اعمل صورتك بإطار الحملة</a>{wa && <a className="btn line" target="_blank" rel="noreferrer" href={'https://wa.me/' + wa}>تواصل على واتساب</a>}</div></div>
      {c.photo && <img src={c.photo} alt={`صورة ${c.name}`} />}</div>{c.flag !== 'none' && <Ribbon />}</section>
    {list.length > 0 && <section className="in sec prog">{list.map(t => <article key={t.id}><h2>{t.h}</h2><p>{t.b}</p></article>)}</section>}
  </main>;
}

function Frame({ c, slug }) {
  const { tell } = useApp(), ref = useRef(), n = useRef(0), [photo, setPhoto] = useState(null), [fit, setFit] = useState({ s: 1, x: 0, y: -.1 }), [busy, act] = useAction();
  const args = frameArgs(c, photo || PLACEHOLDER.m, fit);
  useEffect(() => { const mine = ++n.current, o = document.createElement('canvas'); render(o, FRAME, args).then(() => { if (mine === n.current && ref.current) ref.current.getContext('2d').drawImage(o, 0, 0); }); }, [photo, fit]); // eslint-disable-line
  const upload = f => act(async () => { if (!/^image\/(png|jpeg|webp)$/.test(f.type)) throw new Error('الصورة لازم تكون PNG أو JPG أو WebP.'); const u = URL.createObjectURL(f), b = await raster(u, 1600, 'image/jpeg', .92); URL.revokeObjectURL(u); setFit({ s: 1, x: 0, y: -.1 }); setPhoto(URL.createObjectURL(b)); });
  const file = async () => { const o = document.createElement('canvas'); await render(o, FRAME, args); return toBlob(o); }, name = `أدعم ${c.name}.png`;
  const slide = (k, l, min, max) => <Field label={l} type="range" dir="ltr" min={min} max={max} step=".01" value={fit[k]} onChange={e => setFit({ ...fit, [k]: +e.target.value })} />;
  return <main className="in sec"><div className="work"><div className="stack"><h1>صورتك بإطار حملة {c.name}</h1><p>ارفع صورتك، عدّل مكانها، ونزّلها لصورة البروفايل أو الستوري.</p>
    <div className="row"><label className={'btn' + (photo ? '' : ' pri')}>{photo ? 'غيّر الصورة' : 'ارفع صورتك'}<input type="file" disabled={busy} accept="image/png,image/jpeg,image/webp" onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) upload(f); }} /></label>
      {photo && <><button className="btn pri" disabled={busy} onClick={() => act(async () => save(await file(), name))}>نزّل الصورة</button><button className="btn" disabled={busy} onClick={() => act(async () => { if (await shareImage(await file(), name)) tell('نزّلنا الصورة. شاركها من جهازك.'); })}>شاركها</button></>}</div>
    {photo && <div className="stack box">{slide('s', 'حجم الصورة', 1, 2.5)}{slide('x', 'يسار ويمين', -.5, .5)}{slide('y', 'فوق وتحت', -1, 0)}</div>}
    <p className="note">صورتك بتضل على جهازك. ما بنرفعها ولا بنحفظ مين استخدم الإطار.</p><p><a href={'#/c/' + slug}>صفحة {c.name}</a></p></div>
    <div className="side"><canvas ref={ref} width={1080} height={1080} role="img" aria-label="معاينة صورتك داخل الإطار" /></div></div></main>;
}
