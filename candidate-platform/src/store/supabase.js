import { createClient } from '@supabase/supabase-js';
import { EMPTY } from '../content.js';
import { raster } from '../raster.js';

const FIELDS = Object.keys(EMPTY).filter(k => k !== 'status');
const LAYERS = ['bg', 'color', 'fg'];

export function create(url, key) {
  const db = createClient(url, key);
  const must = async q => { const { data, error } = await q; if (error) throw error; return data; };
  const uid = async () => { const { data } = await db.auth.getSession(); if (!data.session) throw new Error('سجّل الدخول أولاً.'); return data.session.user.id; };
  const put = (bucket, path, blob) => must(db.storage.from(bucket).upload(path, blob, { contentType: blob.type, upsert: true }));
  const previewUrl = p => db.storage.from('tpl-preview').getPublicUrl(p).data.publicUrl;

  return {
    async session() {
      const { data } = await db.auth.getSession(), u = data.session?.user;
      return u ? { id: u.id, email: u.email, admin: await must(db.rpc('is_admin')) } : null;
    },
    signIn: (email, password) => must(db.auth.signInWithPassword({ email, password })),
    /** يرجع true إذا كان الحساب يحتاج تأكيد البريد */
    async signUp(email, password) { return !(await must(db.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0] } }))).session; },
    resetPassword: email => must(db.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })),
    onRecovery: fn => db.auth.onAuthStateChange(e => { if (e === 'PASSWORD_RECOVERY') fn(); }),
    setPassword: password => must(db.auth.updateUser({ password })),
    signOut: () => db.auth.signOut(),

    async campaign() { return must(db.from('campaigns').select('*').eq('owner', await uid()).maybeSingle()); },
    async saveCampaign(patch) {
      const row = Object.fromEntries(FIELDS.filter(k => k in patch).map(k => [k, patch[k]])), owner = await uid();
      const done = await must(db.from('campaigns').update(row).eq('owner', owner).select().maybeSingle());
      return done || must(db.from('campaigns').insert(row).select().single());
    },
    async uploadPhoto(blob) {
      const id = await uid(), path = `${id}/${crypto.randomUUID()}.${blob.type.split('/')[1]}`;
      await put('photos', path, blob);
      const old = (await must(db.storage.from('photos').list(id))).map(f => `${id}/${f.name}`).filter(p => p !== path);
      if (old.length) await db.storage.from('photos').remove(old);
      return path;
    },
    // نسخة عامة من الصورة لصفحة المرشح فقط، والأصل يبقى خاصاً
    async publishPhoto(blob) {
      const id = await uid(), path = `${id}/${crypto.randomUUID()}.webp`;
      const old = (await must(db.storage.from('pages').list(id))).map(f => `${id}/${f.name}`);
      await must(db.storage.from('pages').upload(path, blob, { contentType: blob.type }));
      if (old.length) await db.storage.from('pages').remove(old);
      return path;
    },
    async removePagePhoto() { const id = await uid(), l = await must(db.storage.from('pages').list(id)); if (l.length) await must(db.storage.from('pages').remove(l.map(f => `${id}/${f.name}`))); },
    async publicPage(p_slug) { const p = await must(db.rpc('public_page', { p_slug })); return p && { ...p, photo: p.page_photo && db.storage.from('pages').getPublicUrl(p.page_photo).data.publicUrl }; },
    blockPage: (p_campaign, p_blocked) => must(db.rpc('block_page', { p_campaign, p_blocked })),
    async photoUrl(path) { return path ? (await must(db.storage.from('photos').createSignedUrl(path, 86400))).signedUrl : null; },
    async deleteCampaign() {
      const id = await uid(), files = await must(db.storage.from('photos').list(id));
      if (files.length) await must(db.storage.from('photos').remove(files.map(f => `${id}/${f.name}`)));
      await this.removePagePhoto();
      await must(db.from('campaigns').delete().eq('owner', id));
    },
    async payment() {
      const c = await this.campaign();
      return c && must(db.from('payments').select('*').eq('campaign_id', c.id).order('created_at', { ascending: false }).limit(1).maybeSingle());
    },
    submitPayment: p_reference => must(db.rpc('submit_payment', { p_reference })),

    // full: الملفات الأصلية، ولا تُقرأ إلا لمشترك مفعّل أو مدير
    async templates(all, full) {
      let q = db.from('templates').select('*').order('created_at');
      if (!all) q = q.eq('published', true);
      return Promise.all((await must(q)).map(async t => {
        const layers = {};
        for (const k of LAYERS) if (t.layers[k]) layers[k] = full ? (await must(db.storage.from('tpl-full').createSignedUrl(`${t.id}/${k}.png`, 86400))).signedUrl : previewUrl(`${t.id}/${k}.webp`);
        return { ...t, H: t.height, familyName: t.family_name, layers };
      }));
    },
    settings: () => must(db.from('settings').select('*').single()),
    saveSettings: ({ price, cliq_alias, cliq_name, support_phone, hidden_builtin }) => must(db.from('settings').update({ price, cliq_alias, cliq_name, support_phone, hidden_builtin }).eq('id', 1).select().single()),
    reviews: () => must(db.from('payments').select('*, campaign:campaigns(*)').order('created_at', { ascending: false }).limit(200)),
    review: (p_id, p_approve, p_note) => must(db.rpc('review_payment', { p_id, p_approve, p_note })),
    async addTemplate(t) {
      const id = crypto.randomUUID(), has = {};
      for (const k of LAYERS) if (t.layers[k]) {
        await put('tpl-full', `${id}/${k}.png`, await raster(t.layers[k], 1080));
        await put('tpl-preview', `${id}/${k}.webp`, await raster(t.layers[k], 480, 'image/webp', .8));
        has[k] = true;
      }
      await must(db.from('templates').insert({ id, family: t.family, family_name: t.familyName, layout: t.layout, height: t.H, slots: t.slots, flags: t.flags, fonts: t.fonts || [], layers: has }));
    },
    updateTemplate: (id, patch) => must(db.from('templates').update(patch).eq('id', id)),
    async deleteTemplate(id) {
      await must(db.from('templates').delete().eq('id', id));
      await db.storage.from('tpl-full').remove(LAYERS.map(k => `${id}/${k}.png`));
      await db.storage.from('tpl-preview').remove(LAYERS.map(k => `${id}/${k}.webp`));
    },
  };
}
