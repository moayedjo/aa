// كل النصوص والقيم التي قد تتغير بمكان واحد
export const BRAND = 'منصة المرشح'; // اسم مؤقت

export const DATES = { nominate: '6 إلى 8 آذار 2027', start: '2027-03-06', vote: '27 نيسان 2027' };

// صيغة النوع للمرشح والمرشحة. نائب الرئيس ينتخبه المجلس من أعضائه، فليس نوع ترشح.
export const ROLES = {
  mayor: { label: 'رئيس بلدية', m: 'مرشح لرئاسة البلدية', f: 'مرشحة لرئاسة البلدية' },
  member: { label: 'عضو مجلس بلدي', m: 'مرشح لعضوية المجلس البلدي', f: 'مرشحة لعضوية المجلس البلدي' },
  amman: { label: 'عضو مجلس أمانة عمّان', m: 'مرشح لعضوية مجلس الأمانة', f: 'مرشحة لعضوية مجلس الأمانة' },
};

export const COLORS = [
  ['#B3121F', 'أحمر'], ['#6B1B3A', 'عنابي'], ['#14377D', 'كحلي'], ['#0C4A9E', 'أزرق'],
  ['#0B5B3B', 'أخضر'], ['#0B5C66', 'بترولي'], ['#8A3B12', 'نحاسي'], ['#23272F', 'فحمي'],
];

export const FLAGS = { ribbon: 'شريط', back: 'خلفية كبيرة', side: 'علم جانبي', none: 'بدون علم' };

// layout: hero = صورة كبيرة واسم، message = عنوان ونص
export const TOPICS = [
  { id: 'announce', name: 'إعلان الترشح', layout: 'hero' },
  { id: 'why', name: 'لماذا أترشح', layout: 'message', headline: 'لماذا أترشح؟', body: 'لأن بلدتنا تستحق خدمات أفضل، وقراراً يسمع أهلها قبل أن يُتخذ.' },
  { id: 'streets', name: 'الشوارع والإنارة', layout: 'message', headline: 'شوارع آمنة ومضاءة', body: 'صيانة الشوارع والإنارة حسب الأولوية، وبجدول معلن لكل حي.' },
  { id: 'clean', name: 'النظافة', layout: 'message', headline: 'نظافة كل يوم', body: 'مواعيد ثابتة لجمع النفايات، ومتابعة لكل شكوى حتى تُحل.' },
  { id: 'service', name: 'خدمة المواطن', layout: 'message', headline: 'معاملة أسرع', body: 'خطوات واضحة، ووقت محدد لإنجاز كل معاملة.' },
  { id: 'youth', name: 'الشباب', layout: 'message', headline: 'مساحة للشباب', body: 'ملاعب ومرافق مفتوحة، ومشاركة حقيقية للشباب في القرار.' },
  { id: 'meet', name: 'دعوة للقاء', layout: 'message', headline: 'نلتقي بكم', body: '', hint: 'اكتب اليوم والساعة والمكان.' },
  { id: 'soon', name: 'تذكير بالموعد', layout: 'message', headline: 'موعدنا 27 نيسان', body: 'تأكد من مركز اقتراعك، وجهّز هويتك الشخصية.' },
  { id: 'vote', name: 'يوم الاقتراع', layout: 'message', headline: 'اليوم صوتك', body: 'توجّه إلى مركز الاقتراع، وشارك في اختيار مجلس بلديتك.' },
  { id: 'thanks', name: 'شكراً لكم', layout: 'hero', role: 'شكراً لكل من شارك وساند' },
];

export const EMPTY = {
  name: '', title: '', kunya: '', gender: 'm', role: 'mayor', municipality: '', slogan: '', list_name: '', number: '',
  family: 'wave', color: '#B3121F', flag: 'ribbon', photo: null, photo_fit: { s: 1, x: 0, y: 0 }, texts: {}, declared: false, status: 'draft',
  slug: null, page_on: false, contact: '', page_topics: [], page_photo: null,
};

export const fieldsFor = (c, topic) => {
  const t = c.texts?.[topic?.id] || {};
  return {
    title: c.title, name: c.name, kunya: c.kunya && `(${c.kunya})`, role: topic?.role || ROLES[c.role][c.gender], mun: c.municipality,
    slogan: c.slogan, list: c.list_name, num: c.number, headline: t.headline ?? topic?.headline ?? '', body: t.body ?? topic?.body ?? '',
  };
};

export const missing = c => [
  !c.name.trim() && 'الاسم', !c.municipality.trim() && 'البلدية', !c.photo && 'الصورة', !c.declared && 'الإقرار',
].filter(Boolean);
