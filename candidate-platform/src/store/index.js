// نفس الواجهة لمخزنين: تجريبي داخل المتصفح، أو Supabase عند ضبط المفاتيح
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env;
export const isDemo = !url || !key;
export const store = isDemo ? (await import('./demo.js')).default : (await import('./supabase.js')).create(url, key);

const MESSAGES = {
  identity_locked: 'الاسم والبلدية ونوع الترشح مثبتة بعد إرسال الدفع. تواصل معنا لتعديلها.',
  campaigns_slug_key: 'هذا الرابط مستخدم. اختر اسماً ثاني.', campaigns_slug_check: 'الرابط أحرف إنجليزية صغيرة وأرقام وشرطة، من 3 إلى 40.', campaigns_contact_check: 'رقم التواصل أرقام فقط، مع + بالبداية إن أردت.',
  incomplete: 'بيانات الحملة غير مكتملة.', already_submitted: 'وصلنا طلب الدفع من قبل، وهو قيد المراجعة.', no_campaign: 'احفظ بيانات حملتك أولاً.',
  reference_once: 'رقم الحوالة هذا مستخدم لمرشح آخر.', not_pending: 'تمت مراجعة هذا الطلب من قبل.', forbidden: 'هذه الصفحة للإدارة فقط.',
  'Invalid login credentials': 'البريد أو كلمة المرور غير صحيحة.', 'Email not confirmed': 'افتح رسالة التأكيد في بريدك أولاً.',
  'already registered': 'هذا البريد مسجّل. سجّل الدخول بدلاً من إنشاء حساب.', 'Password should be': 'كلمة المرور قصيرة. استخدم 8 أحرف أو أكثر.',
  'Failed to fetch': 'لا يوجد اتصال بالإنترنت. حاول مرة ثانية.', 'payments_reference_check': 'رقم الحوالة غير صحيح.',
};
export const say = e => {
  const m = String(e?.message || e);
  for (const k in MESSAGES) if (m.includes(k)) return MESSAGES[k];
  return /[\u0600-\u06ff]/.test(m) ? m : 'صار خطأ غير متوقع. حاول مرة ثانية.';
};
