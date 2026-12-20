/* ===== بيانات الشركة: عدّل هنا فقط (تُستخدم في كل صفحات الموقع) ===== */
const CONFIG = {
  whatsapp: "962792373330",
  phone:    "0792373330",
  phoneIntl:"+962792373330",
  facebook: "https://www.facebook.com/Alsawaed2025/",
  map:      "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("شارع وصفي التل، إربد، مخابز أبو راشد")
};
/* ===================================================================== */

const waLink = msg => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;

document.querySelectorAll('[data-wa]').forEach(a => a.href = waLink(a.dataset.wa));
document.querySelectorAll('[data-tel]').forEach(a => a.href = 'tel:' + CONFIG.phoneIntl);
document.querySelectorAll('[data-fb]').forEach(a => a.href = CONFIG.facebook);
document.querySelectorAll('[data-map]').forEach(a => a.href = CONFIG.map);
document.querySelectorAll('[data-show="tel"]').forEach(e => e.textContent = CONFIG.phone);
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const form = document.getElementById('reqForm');
if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim(), phone = f.phone.value.trim();
    if (!name)  { f.name.classList.add('err');  f.name.focus();  return; }
    if (!phone) { f.phone.classList.add('err'); f.phone.focus(); return; }
    const lines = [
      'مرحبا، بدي أحجز عاملة منزلية',
      `الاسم: ${name}`,
      `الهاتف: ${phone}`,
      `الجنسية: ${f.nat.value || 'غير محددة'}`,
      `خبرة سابقة: ${f.exp.value}`,
      f.notes.value.trim() && `ملاحظات: ${f.notes.value.trim()}`
    ].filter(Boolean);
    window.open(waLink(lines.join('\n')), '_blank', 'noopener');
  });
  form.querySelectorAll('input').forEach(i => i.addEventListener('input', () => i.classList.remove('err')));
}

const menuBtn = document.getElementById('menuBtn'), links = document.getElementById('navLinks');
if (menuBtn && links) {
  menuBtn.addEventListener('click', () => { const o = links.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); });
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); }));
}
