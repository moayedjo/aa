import { useState } from 'react';
import { BRAND, DATES, EMPTY, ROLES, TOPICS } from '../content.js';
import { allTemplates, ColorPick, Design, familiesOf, Field, FlagPick, Options, Legal, pick, Top, useApp } from '../ui.jsx';

export const DRAFT = 'candidate-draft';
const SAMPLE = { ...EMPTY, name: 'رامي الحداد', title: 'المهندس', municipality: 'بلدية السهل' };

export default function Landing() {
  const { settings, user, go } = useApp(), [c, setC] = useState(SAMPLE), [family, setFamily] = useState('wave');
  const set = p => setC(o => ({ ...o, ...p })), ts = allTemplates([], settings), cur = { ...c, family: ts.some(t => t.family === family) ? family : ts[0]?.family };
  const start = () => {
    const { name, title, municipality, role, gender, color, flag } = cur;
    const typed = Object.fromEntries(Object.entries({ name, title, municipality }).filter(([k, v]) => v !== SAMPLE[k]));
    try { localStorage.setItem(DRAFT, JSON.stringify({ ...typed, role, gender, color, flag, family: cur.family })); } catch { /* تخزين المتصفح مغلق */ }
    go(user ? '/campaign' : '/login');
  };
  return <>
    <Top />
    <main>
      <section className="hero"><div className="in">
        <div><h1>حملتك البلدية جاهزة للنشر باسمك وصورتك</h1><p>اكتب اسمك وشوف التصميم قبل ما تدفع. 20 تصميم بوست وستوري بهوية وحدة.</p></div>
        <div className="pair"><Design t={pick(ts, cur.family, 'hero', false)} c={cur} topic={TOPICS[0]} label="معاينة البوست" /><Design t={pick(ts, cur.family, 'hero', true)} c={cur} topic={TOPICS[0]} width={540} label="معاينة الستوري" /></div>
          <form className="form stack" onSubmit={e => { e.preventDefault(); start(); }}>
            <div className="g2">
              <Field all label="الاسم" value={c.name} maxLength={80} onChange={e => set({ name: e.target.value })} />
              <Field label="اللقب" value={c.title} maxLength={40} onChange={e => set({ title: e.target.value })} />
              <Field label="البلدية" value={c.municipality} maxLength={80} onChange={e => set({ municipality: e.target.value })} />
              <Field as="select" label="نوع الترشح" value={c.role} onChange={e => set({ role: e.target.value })}>{Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}</Field>
              <Field as="select" label="الصيغة" value={c.gender} onChange={e => set({ gender: e.target.value })}><option value="m">مرشح</option><option value="f">مرشحة</option></Field>
            </div>
            <Options legend="القالب" name="family" value={cur.family} options={familiesOf(ts)} onChange={setFamily} />
            <ColorPick c={c} set={set} /><FlagPick c={cur} set={set} templates={ts} />
            <button className="btn pri">أكمل بصورتي</button>
            <p className="note">الاسم والبلدية هنا مثال وهمي، بدّلهم ببياناتك.</p>
          </form>
      </div></section>
      <section className="in sec"><h2>من إعلان الترشح إلى يوم الاقتراع</h2>
        <div className="thumbs">{TOPICS.filter(t => t.layout === 'message' && t.body).slice(0, 5).map(t => <figure key={t.id}><Design t={pick(ts, cur.family, 'message', false)} c={cur} topic={t} width={440} /><figcaption>{t.name}</figcaption></figure>)}</div>
      </section>
      <section className="in sec" style={{ paddingTop: 0 }}><h2>كيف بتشتغل</h2><ol className="steps">
        <li><h3>عبّي بياناتك</h3><p>الاسم والبلدية ونوع الترشح وصورة وحدة.</p></li>
        <li><h3>اختر الشكل</h3><p>القالب واللون والعلم، والتصميم بيتغير قدامك.</p></li>
        <li><h3>ادفع بكليك</h3><p>بنراجع الحوالة وبنفعّل حسابك.</p></li>
        <li><h3>نزّل وانشر</h3><p>عدّل النصوص، ونزّل التصاميم، وشاركها على واتساب.</p></li></ol></section>
      <section className="price"><div className="in sec">
        <div>باقة واحدة<b><bdi>{Number(settings.price)}</bdi> دينار</b>لمرشح واحد، حتى نهاية الانتخابات</div>
        <ul><li>10 مواضيع، كل موضوع بوست وستوري</li><li>كل القوالب والألوان، وتغييرها متى ما بدك</li><li>تعديل النصوص بدون حد</li><li>صفحة عامة برابط خاص، وإطار صور لمؤيديك</li><li>معاينة كاملة قبل الدفع</li></ul>
      </div></section>
      <section className="in sec"><h2>مواعيد انتخابات 2027</h2><ol className="steps"><li><h3>{DATES.nominate}</h3><p>تقديم طلبات الترشح</p></li><li><h3>6 آذار 2027</h3><p>بداية الدعاية الانتخابية</p></li><li><h3>{DATES.vote}</h3><p>يوم الاقتراع</p></li></ol>
        <p className="note" style={{ marginTop: 16 }}>تأكد من التعليمات النهائية للهيئة المستقلة للانتخاب قبل النشر.</p></section>
    </main>
    <footer><div className="in stack"><p>{BRAND} خدمة تصميم مستقلة، غير تابعة للهيئة المستقلة للانتخاب ولا لأي جهة رسمية، ولا تدعم مرشحاً ضد آخر.</p><p>لا نستخدم الصور الملكية ولا شعار الدولة الرسمي في التصاميم.</p><Legal /></div></footer>
  </>;
}
