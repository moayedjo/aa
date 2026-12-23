// وضع تجريبي: كل شيء محفوظ في متصفح المستخدم، ولا يوجد دفع حقيقي
import { EMPTY, missing } from '../content.js';
import { dataUrl } from '../raster.js';

const open = new Promise((ok, no) => {
  const q = indexedDB.open('candidate-platform-demo', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('kv');
  q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
});
const run = async (mode, fn) => { const db = await open; return new Promise((ok, no) => { const t = db.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }); };
const get = (k, d) => run('readonly', s => s.get(k)).then(v => v ?? d);
const set = (k, v) => run('readwrite', s => s.put(v, k));

const admin = async () => { if ((await get('user'))?.admin !== true) throw new Error('forbidden'); };
const SETTINGS = { price: 75, cliq_alias: 'DEMO', cliq_name: 'حساب وهمي للتجربة', support_phone: '', hidden_builtin: [] };

export default {
  session: () => get('user', null),
  signIn: as => set('user', { id: 'demo', email: as === 'admin' ? 'مدير تجريبي' : 'مرشح تجريبي', admin: as === 'admin' }),
  signOut: () => set('user', null),
  campaign: () => get('campaign', null),
  async saveCampaign(patch) {
    const old = await get('campaign', EMPTY);
    if (['active', 'pending'].includes(old.status) && ['name', 'municipality', 'role'].some(k => k in patch && patch[k] !== old[k])) throw new Error('identity_locked');
    const c = { ...old, ...patch, status: old.status }; await set('campaign', c); return c;
  },
  uploadPhoto: dataUrl,
  photoUrl: async p => p,
  publishPhoto: dataUrl,
  removePagePhoto: async () => {},
  async publicPage(slug) { const c = await get('campaign'); return c?.slug === slug && c.page_on && !c.page_blocked && c.status === 'active' ? { ...c, photo: c.page_photo } : null; },
  async blockPage(id, page_blocked) { await admin(); await set('campaign', { ...await get('campaign'), page_blocked }); },
  async deleteCampaign() { await set('campaign', null); await set('payments', []); },
  payment: async () => (await get('payments', [])).at(-1) || null,
  async submitPayment(reference) {
    const c = await get('campaign');
    if (!c) throw new Error('no_campaign');
    if (missing(c).length) throw new Error('incomplete');
    if (!['draft', 'rejected'].includes(c.status)) throw new Error('already_submitted');
    const { price } = await this.settings();
    await set('payments', [...await get('payments', []), { id: crypto.randomUUID(), amount: price, reference, status: 'pending', note: '', created_at: new Date().toISOString() }]);
    await set('campaign', { ...c, status: 'pending' });
  },
  async templates(all) { return (await get('templates', [])).filter(t => all || t.published); },
  settings: async () => ({ ...SETTINGS, ...await get('settings', {}) }),
  async saveSettings(s) { await admin(); await set('settings', s); },
  async reviews() { await admin(); const c = await get('campaign'); return (await get('payments', [])).map(p => ({ ...p, campaign: c })).reverse(); },
  async review(id, ok, note) {
    await admin();
    await set('payments', (await get('payments', [])).map(p => p.id === id ? { ...p, status: ok ? 'approved' : 'rejected', note } : p));
    await set('campaign', { ...await get('campaign'), status: ok ? 'active' : 'rejected' });
  },
  async addTemplate(t) { await admin(); await set('templates', [...await get('templates', []), { ...t, id: crypto.randomUUID(), published: false }]); },
  async updateTemplate(id, patch) { await admin(); await set('templates', (await get('templates', [])).map(t => t.id === id ? { ...t, ...patch } : t)); },
  async deleteTemplate(id) { await admin(); await set('templates', (await get('templates', [])).filter(t => t.id !== id)); },
};
