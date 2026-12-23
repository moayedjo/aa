import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flagFor, render } from './engine.js';
import { BUILTIN, PLACEHOLDER } from './families.js';
import { fieldsFor, FLAGS, COLORS } from './content.js';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function Field({ label, hint, all, as: As = 'input', children, ...p }) {
  return <label className={'f' + (all ? ' all' : '')}>{label}<As {...p}>{children}</As>{hint && <small>{hint}</small>}</label>;
}

export function Options({ legend, name, value, options, onChange, color }) {
  return <fieldset className="opts"><legend>{legend}</legend>{options.map(([v, l]) =>
    <label key={v} className={'opt' + (color ? ' c' : '')} style={color ? { '--c': v } : undefined} title={color ? l : undefined}>
      <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} aria-label={color ? l : undefined} /><span>{color ? '' : l}</span>
    </label>)}</fieldset>;
}

export const ColorPick = ({ c, set }) => <Options legend="لون الحملة" name="color" color value={c.color} options={COLORS} onChange={v => set({ color: v })} />;

export function FlagPick({ c, set, templates }) {
  const has = new Set(templates.filter(t => t.family === c.family && t.layout === 'hero').flatMap(t => Object.keys(t.flags || {})));
  if (!has.size) return <p className="note">هذا القالب بدون خانة للعلم.</p>;
  const value = c.flag === 'none' || has.has(c.flag) ? c.flag : [...has][0];
  return <Options legend="علم الأردن" name="flag" value={value} options={Object.entries(FLAGS).filter(([k]) => k === 'none' || has.has(k))} onChange={v => set({ flag: v })} />;
}

export const pick = (templates, family, layout, story) => {
  const own = templates.filter(t => t.family === family && t.layout === layout);
  return own.find(t => (t.H > 1500) === story) || null;
};
export const familiesOf = ts => [...new Map(ts.map(t => [t.family, t.familyName]))];
export const allTemplates = (uploaded, settings) => [...BUILTIN.filter(t => !settings?.hidden_builtin?.includes(t.family)), ...uploaded];

export const drawArgs = (c, topic, photoUrl) => ({ fields: fieldsFor(c, topic), color: c.color, flag: c.flag, photo: photoUrl || PLACEHOLDER[c.gender], photoFit: photoUrl ? c.photo_fit : null });

export function Design({ t, c, topic, photoUrl, watermark, width = 720, onSmall, label }) {
  const ref = useRef(), n = useRef(0);
  const key = JSON.stringify([t?.id, fieldsFor(c, topic), c.color, c.flag, c.photo_fit, c.gender]);
  useEffect(() => {
    if (!t) return;
    const mine = ++n.current, o = document.createElement('canvas');
    render(o, t, { ...drawArgs(c, topic, photoUrl), width, watermark }).then(small => {
      if (mine !== n.current || !ref.current) return; // أحدث رسم فقط
      const e = ref.current; e.width = o.width; e.height = o.height; e.getContext('2d').drawImage(o, 0, 0);
      onSmall?.(small);
    });
  }, [key, photoUrl, watermark, width, t]); // eslint-disable-line
  return t ? <canvas ref={ref} width={width} height={Math.round(width * t.H / 1080)} role="img" aria-label={label || `تصميم ${topic?.name || ''}`} data-flag={flagFor(t, c.flag) ? '1' : '0'} /> : null;
}

export const Demo = () => useApp().demo ? <div className="demo"><div className="in">وضع تجريبي: بياناتك محفوظة في هذا المتصفح فقط، ولا يوجد دفع حقيقي.</div></div> : null;
export const Legal = () => <nav className="row"><a href="#/terms">شروط الاستخدام</a><a href="#/privacy">الخصوصية</a></nav>;

/** تنزيل ملف */
export const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };
/** مشاركة صورة من قائمة الهاتف، وإن لم تتوفر تُنزّل. يرجع true إذا نزّلها. */
export async function shareImage(blob, name) {
  const f = new File([blob], name, { type: 'image/png' });
  if (!navigator.canShare?.({ files: [f] })) { save(f, name); return true; }
  try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') throw e; }
}

export function Top({ children }) {
  const { user, signOut } = useApp();
  return <>
    <Demo />
    <header className="top"><div className="in"><a className="logo" href="#/">منصة المرشح</a><nav className="row">{children}
      {user ? <>{user.admin ? <a className="btn" href="#/admin">الإدارة</a> : <a className="btn" href="#/campaign">حملتي</a>}<button className="btn" onClick={signOut}>خروج</button></> : <a className="btn" href="#/login">دخول</a>}
    </nav></div></header></>;
}

/** يمنع الضغط المزدوج ويعرض الخطأ في مكان الزر */
export function useAction() {
  const { fail } = useApp(), [busy, setBusy] = useState(false);
  return [busy, async fn => { if (busy) return; setBusy(true); try { return await fn(); } catch (e) { fail(e); } finally { setBusy(false); } }];
}
