import { useEffect, useRef, useState } from 'react';
import { DATES, EMPTY, missing, ROLES, TOPICS } from '../content.js';
import { cutout } from '../cutout.js';
import { raster } from '../raster.js';
import { store } from '../store/index.js';
import { allTemplates, ColorPick, Design, familiesOf, Field, FlagPick, Options, pick, Top, useAction, useApp } from '../ui.jsx';
import { DRAFT } from './Landing.jsx';
import Library from './Library.jsx';
import PageTab from './PageTab.jsx';

const STATUS = { draft: 'لم تُرسل بعد', pending: 'الدفع قيد المراجعة', active: 'مفعّلة', rejected: 'الدفع مرفوض' };
const AR = { title: 'اللقب', name: 'الاسم', role: 'نوع الترشح', mun: 'البلدية', slogan: 'الشعار', headline: 'العنوان', body: 'النص', num: 'الرقم', list: 'القائمة', kunya: 'الكنية' };

export default function Campaign() {
  const { settings, fail, tell, go } = useApp();
  const [c, setC] = useState(null), [photo, setPhoto] = useState(null), [ts, setTs] = useState([]), [pay, setPay] = useState(null), [tab, setTab] = useState('data'), [small, setSmall] = useState([]), [saved, setSaved] = useState('');
  const dirty = useRef({}), timer = useRef(), saving = useRef(Promise.resolve());

  useEffect(() => { (async () => {
    let row = await store.campaign();
    if (!row) {
      let draft = {}; try { draft = JSON.parse(localStorage.getItem(DRAFT)) || {}; } catch { /* لا توجد مسودة */ }
      row = await store.saveCampaign(Object.fromEntries(Object.entries(draft).filter(([k]) => k in EMPTY && k !== 'status')));
    }
    const active = row.status === 'active';
    const [p, up, last] = await Promise.all([row.photo ? store.photoUrl(row.photo) : null, store.templates(false, active), store.payment()]);
    setPhoto(p); setTs(allTemplates(up, settings)); setPay(last); setC({ ...EMPTY, ...row });
    if (active) setTab('designs'); else if (row.status !== 'draft') setTab('pay');
  })().catch(fail); }, []); // eslint-disable-line

  // حفظ تلقائي: يجمع التعديلات ويرسلها بالترتيب
  const flush = () => {
    clearTimeout(timer.current); const patch = dirty.current; dirty.current = {};
    if (!Object.keys(patch).length) return saving.current;
    setSaved('جارٍ الحفظ…');
    saving.current = saving.current.then(() => store.saveCampaign(patch)).then(() => setSaved('تم الحفظ'), e => { dirty.current = { ...patch, ...dirty.current }; setSaved('لم يُحفظ آخر تعديل'); fail(e); });
    return saving.current;
  };
  const set = p => { setC(o => ({ ...o, ...p })); Object.assign(dirty.current, p); clearTimeout(timer.current); timer.current = setTimeout(flush, 700); };
  useEffect(() => { const f = () => document.hidden && flush(); document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); flush(); }; }, []); // eslint-disable-line

  if (!c) return <><Top /><p className="in sec" role="status">جارٍ التحميل…</p></>;
  const locked = ['active', 'pending'].includes(c.status), active = c.status === 'active';
  const cur = { ...c, family: ts.some(t => t.family === c.family) ? c.family : ts[0]?.family };
  const tabs = [['data', 'البيانات'], ['photo', 'الصورة'], ['look', 'الشكل'], ...(active ? [['designs', 'التصاميم'], ['page', 'صفحتي']] : [['pay', 'الدفع']])];
  const next = tabs[tabs.findIndex(t => t[0] === tab) + 1];
  const props = { c: cur, set, photo, setPhoto, ts, locked, pay, setPay, setC, flush };
  return <><Top /><main className="in sec" style={{ paddingTop: 24 }}>
    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}><h1 style={{ fontSize: 28 }}>{c.name || 'حملتي'}</h1><span className="row"><span className="note" role="status">{saved}</span><span className={'tag ' + c.status}>{STATUS[c.status]}</span></span></div>
    <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'designs' && active ? <Library {...props} /> : tab === 'page' && active ? <PageTab {...props} /> : <div className="work">
      <div className="stack">
        {tab === 'data' && <Data {...props} />}{tab === 'photo' && <Photo {...props} />}{tab === 'look' && <Look {...props} />}{tab === 'pay' && <Pay {...props} goTab={setTab} />}
        {next && <div className="row"><button className="btn pri" onClick={() => { flush(); setTab(next[0]); scrollTo(0, 0); }}>التالي: {next[1]}</button></div>}
        {tab === 'data' && <Erase onDone={() => { dirty.current = {}; clearTimeout(timer.current); try { localStorage.removeItem(DRAFT); } catch { /* تخزين المتصفح مغلق */ } tell('حُذفت بيانات الحملة.'); go('/'); }} />}
      </div>
      <aside className="side stack"><Design t={pick(ts, cur.family, 'hero', false)} c={cur} topic={TOPICS[0]} photoUrl={photo} watermark={active ? null : 'معاينة'} onSmall={setSmall} />
        {small.length > 0 && <p className="err">الخط صغير في: {small.map(k => AR[k]).join('، ')}. اختصر النص إن أمكن.</p>}
        <p className="note">{active ? 'كل تعديل بينعكس على كل تصاميمك.' : 'كلمة «معاينة» بتختفي بعد التفعيل.'}</p></aside>
    </div>}
  </main></>;
}

function Data({ c, set, locked }) {
  const { settings } = useApp();
  const f = (k, label, max, o) => <Field label={label} value={c[k]} maxLength={max} onChange={e => set({ [k]: e.target.value })} {...o} />;
  return <><h2>بيانات المرشح</h2>{locked && <p className="box">الاسم والبلدية ونوع الترشح مثبتة، لأن الاشتراك لمرشح واحد. تواصل معنا إذا فيها خطأ{settings.support_phone && <>: <bdi dir="ltr">{settings.support_phone}</bdi></>}.</p>}
    <div className="g2">
      {f('name', 'الاسم كما يظهر على التصميم', 80, { all: true, disabled: locked, autoComplete: 'name' })}
      <Field as="select" label="نوع الترشح" disabled={locked} value={c.role} onChange={e => set({ role: e.target.value })}>{Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}</Field>
      <Field as="select" label="الصيغة" value={c.gender} onChange={e => set({ gender: e.target.value })}><option value="m">مرشح</option><option value="f">مرشحة</option></Field>
      {f('municipality', 'البلدية', 80, { all: true, disabled: locked, placeholder: 'مثال: بلدية السهل' })}
      {f('title', 'اللقب (اختياري)', 40, { placeholder: 'المهندس، المحامية، الدكتور' })}{f('number', 'الرقم الانتخابي (إن وجد)', 6, { inputMode: 'numeric' })}
      {f('slogan', 'شعار الحملة (اختياري)', 120, { all: true, hint: 'جملة قصيرة. تظهر في قالب لوحة الشارع والقوالب التي فيها خانة شعار.' })}
      {f('kunya', 'الكنية (اختياري)', 40, { placeholder: 'أبو سالم', hint: 'تظهر في القوالب التي فيها خانة كنية.' })}{f('list_name', 'اسم القائمة (إن وجد)', 60, { hint: 'تظهر في القوالب التي فيها خانة قائمة.' })}
    </div>
    <label className="check"><input type="checkbox" checked={c.declared} onChange={e => set({ declared: e.target.checked })} /><span>أنا المرشح أو مفوّض منه، ولي الحق باستخدام الصورة، ومسؤول عن محتوى النصوص والتزامها بتعليمات الدعاية الانتخابية.</span></label></>;
}

function Photo({ c, set, photo, setPhoto }) {
  const [busy, act] = useAction(), [orig, setOrig] = useState(null), fit = c.photo_fit || EMPTY.photo_fit;
  const use = async blob => { const p = await store.uploadPhoto(blob); setPhoto(await store.photoUrl(p)); set({ photo: p, photo_fit: { s: 1, x: 0, y: 0 }, ...(c.page_on ? { page_photo: await store.publishPhoto(await raster(URL.createObjectURL(blob), 1000, 'image/webp', .88)) } : {}) }); };
  const upload = file => act(async () => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('الصورة لازم تكون PNG أو JPG أو WebP.');
    if (file.size > 25e6) throw new Error('الصورة أكبر من 25 ميغابايت. جرّب صورة أصغر.');
    const url = URL.createObjectURL(file), blob = await raster(url, 1600, file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', .92);
    setOrig(blob); await use(blob);
  });
  const slide = (k, l, min, max) => <Field label={l} type="range" dir="ltr" min={min} max={max} step=".01" value={fit[k]} onChange={e => set({ photo_fit: { ...fit, [k]: +e.target.value } })} />;
  return <><h2>صورة المرشح</h2><p className="note">صورة واضحة من الخصر أو الصدر، والوجه باتجاه الكاميرا، والإضاءة قدامك.</p>
    <div className="row"><label className={'btn' + (photo ? '' : ' pri')}>{photo ? 'غيّر الصورة' : 'ارفع صورتك'}<input type="file" disabled={busy} accept="image/png,image/jpeg,image/webp" onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) upload(f); }} /></label>
      {photo && <button className="btn pri" disabled={busy} onClick={() => act(async () => use(await cutout(photo)))}>قص الخلفية</button>}
      {orig && <button className="btn" disabled={busy} onClick={() => act(() => use(orig))}>رجّع الأصلية</button>}{busy && <span className="note" role="status">لحظة، بنجهز الصورة…</span>}</div>
    {photo && <div className="stack box">{slide('s', 'حجم الصورة', .6, 2)}{slide('x', 'يسار ويمين', -.5, .5)}{slide('y', 'فوق وتحت', -.3, .5)}</div>}
    <p className="note">قص الخلفية بيصير على جهازك، وما بيغيّر ملامح الوجه.</p></>;
}

function Look({ c, set, ts }) {
  return <><h2>شكل الحملة</h2><Options legend="القالب" name="family" value={c.family} options={familiesOf(ts)} onChange={v => set({ family: v })} /><ColorPick c={c} set={set} /><FlagPick c={c} set={set} templates={ts} />
    <p className="note">إذا القالب المرفوع ألوانه ثابتة، تغيير اللون ما بيأثر عليه.</p></>;
}

function Pay({ c, pay, setPay, setC, flush, goTab }) {
  const { settings, tell } = useApp(), [ref, setRef] = useState(''), [busy, act] = useAction(), miss = missing(c);
  if (c.status === 'pending') return <><h2>وصلنا طلبك</h2><p className="box">بنراجع الحوالة رقم <bdi>{pay?.reference}</bdi> بقيمة <bdi>{Number(pay?.amount)}</bdi> دينار. بتلاقي تصاميمك هنا بعد التفعيل.</p>
    <button className="btn" disabled={busy} onClick={() => act(async () => { const r = await store.campaign(); if (r.status === 'pending') tell('لسا قيد المراجعة.'); else location.reload(); })}>حدّث الحالة</button></>;
  return <><h2>الدفع بكليك</h2>
    {c.status === 'rejected' && <p className="box err">ما قدرنا نأكد الحوالة. {pay?.note} راجع الرقم وأرسله مرة ثانية.</p>}
    {miss.length > 0 ? <div className="box stack"><p>باقي عليك: {miss.join('، ')}.</p><button className="btn" onClick={() => goTab(miss[0] === 'الصورة' ? 'photo' : 'data')}>أكمل البيانات</button></div> : <>
      <div className="box stack"><p>المبلغ<br /><span className="pay"><bdi>{Number(settings.price)}</bdi> دينار</span></p>
        {settings.cliq_alias ? <p>الاسم المستعار (CliQ)<br /><span className="pay"><bdi dir="ltr">{settings.cliq_alias}</bdi></span>{settings.cliq_name && <><br />باسم: {settings.cliq_name}</>}</p> : <p className="err">بيانات كليك لم تُضف بعد من لوحة الإدارة.</p>}
        <p className="note">راجع بياناتك قبل الإرسال: الاسم والبلدية ونوع الترشح بتتثبت بعدها.</p></div>
      <form className="stack" onSubmit={e => { e.preventDefault(); act(async () => { await flush(); await store.submitPayment(ref.trim()); setPay(await store.payment()); setC(o => ({ ...o, status: 'pending' })); }); }}>
        <Field label="رقم مرجع الحوالة" hint="بتلاقيه في إشعار التحويل من البنك أو المحفظة." className="ltr" required minLength={3} maxLength={60} value={ref} onChange={e => setRef(e.target.value)} />
        <button className="btn pri" disabled={busy || !settings.cliq_alias}>حوّلت المبلغ، أرسل للمراجعة</button></form></>}
    <p className="note">بداية الدعاية 6 آذار 2027، والاقتراع {DATES.vote}.</p></>;
}

function Erase({ onDone }) {
  const [ask, setAsk] = useState(false), [busy, act] = useAction();
  return <div className="row" style={{ marginTop: 24 }}>{ask ? <><span>حذف الصورة وكل البيانات نهائياً، بما فيها الاشتراك؟</span><button className="btn danger" disabled={busy} onClick={() => act(async () => { await store.deleteCampaign(); onDone(); })}>نعم، احذف</button><button className="btn" onClick={() => setAsk(false)}>تراجع</button></> : <button className="btn danger" onClick={() => setAsk(true)}>احذف بيانات حملتي</button>}</div>;
}
