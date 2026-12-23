import { useState } from 'react';
import { store } from '../store/index.js';
import { Field, Legal, Top, useAction, useApp } from '../ui.jsx';

export default function Login() {
  const { demo, refresh, go, tell } = useApp(), [mode, setMode] = useState('up'), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [sent, setSent] = useState(''), [busy, act] = useAction();
  const enter = async () => { const u = await refresh(); go(u?.admin ? '/admin' : '/campaign'); };
  if (demo) return <><Top /><main className="in sec stack" style={{ maxWidth: 520 }}><h1>جرّب المنصة</h1><p>اختر الدور. فيك تبدّل بينهم متى ما بدك.</p>
    <button className="btn pri" onClick={() => act(async () => { await store.signIn('user'); await enter(); })}>دخول كمرشح</button>
    <button className="btn" onClick={() => act(async () => { await store.signIn('admin'); await enter(); })}>دخول كمدير</button></main></>;
  const submit = e => { e.preventDefault(); act(async () => {
    if (mode === 'reset') { await store.resetPassword(email); return setSent('إذا كان البريد مسجلاً، وصلك رابط لتغيير كلمة المرور.'); }
    if (mode === 'up') { if (await store.signUp(email, pw)) return setSent('أرسلنا رابط تأكيد إلى بريدك. افتحه ثم سجّل الدخول.'); } else await store.signIn(email, pw);
    await enter(); tell('أهلاً بك.');
  }); };
  return <><Top /><main className="in sec stack" style={{ maxWidth: 520 }}><h1>{{ up: 'إنشاء حساب', in: 'تسجيل الدخول', reset: 'نسيت كلمة المرور' }[mode]}</h1>
    {sent ? <p className="box" role="status">{sent}</p> : <form className="stack" onSubmit={submit}>
      <Field label="البريد الإلكتروني" type="email" className="ltr" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
      {mode !== 'reset' && <Field label="كلمة المرور" hint={mode === 'up' ? '8 أحرف أو أكثر' : ''} type="password" className="ltr" required minLength={mode === 'up' ? 8 : 1} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={pw} onChange={e => setPw(e.target.value)} />}
      <button className="btn pri" disabled={busy}>{{ up: 'أنشئ حسابي', in: 'دخول', reset: 'أرسل الرابط' }[mode]}</button>{mode === 'up' && <div className="note">إنشاء الحساب يعني موافقتك على: <Legal /></div>}</form>}
    <div className="row"><button className="btn" onClick={() => { setSent(''); setMode(mode === 'up' ? 'in' : 'up'); }}>{mode === 'up' ? 'عندي حساب' : 'حساب جديد'}</button>{mode === 'in' && <button className="btn" onClick={() => setMode('reset')}>نسيت كلمة المرور</button>}</div>
  </main></>;
}

export function NewPassword({ done }) {
  const [pw, setPw] = useState(''), [busy, act] = useAction();
  return <main className="in sec stack" style={{ maxWidth: 520 }}><h1>كلمة مرور جديدة</h1><form className="stack" onSubmit={e => { e.preventDefault(); act(async () => { await store.setPassword(pw); done(); }); }}>
    <Field label="كلمة المرور" hint="8 أحرف أو أكثر" type="password" className="ltr" required minLength={8} autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /><button className="btn pri" disabled={busy}>حفظ</button></form></main>;
}
