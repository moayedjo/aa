/* نمق — مفتاح الدفع.
   اقلبه إلى true بعد ترقية خطة Wix وربط Stripe واختبار عملية شراء حقيقية.
   عند التفعيل: يختفي شعار «نسخة تجريبية»، ويصير التنزيل بعد شراء القالب أو الاشتراك. */
window.NAMQ_PAYMENTS_ON = false;
(function () {
  var on = !!window.NAMQ_PAYMENTS_ON;
  document.documentElement.classList.toggle("pay-on", on);
  var P = new URLSearchParams(location.search), p = P.get("p"), touched = false;
  try {
    /* العودة من صفحة الشكر في Wix: نفتح القالب أو الاشتراك على هذا الجهاز */
    if (P.get("paid") === "1" && p) { localStorage.setItem("namq-paid-" + p, String(Date.now())); touched = true; }
    var s = P.get("sub");
    if (s === "m" || s === "y") { localStorage.setItem("namq-sub-until", String(Date.now() + (s === "y" ? 366 : 31) * 864e5)); touched = true; }
  } catch (e) {}
  if (touched && history.replaceState) { var x = new URL(location.href); x.searchParams.delete("paid"); x.searchParams.delete("sub"); history.replaceState(null, "", x); }
  var APP = "215238eb-22a5-4c36-9e7b-e7c08025e04e";
  window.NAMQ_PAY = {
    on: on,
    unlocked: function (slug) {
      if (!on) return true;
      try { return !!(slug && localStorage.getItem("namq-paid-" + slug)) || +localStorage.getItem("namq-sub-until") > Date.now(); } catch (e) { return false; }
    },
    /* شراء قالب واحد: سلة فيها هذا القالب فقط، ثم صفحة الدفع المستضافة في Wix، ثم الرجوع للمحرّر */
    buy: async function (slug) {
      var c = await import("/js/wix/client.js"), cat = await import("/js/wix/catalog.js");
      var pr = await cat.fetchProductBySlug(slug);
      if (!pr || !pr.id) throw new Error("NOPRODUCT");
      var cart = null;
      try { cart = (await c.wixRequest("/ecom/v2/carts/current", { method: "GET" })).cart; } catch (e) {}
      var old = ((cart && cart.lineItems) || []).map(function (l) { return l._id || l.id; }).filter(Boolean);
      if (old.length) await c.wixRequest("/ecom/v2/carts/current/remove-line-items", { body: { lineItemIds: old } });
      cart = (await c.wixRequest("/ecom/v2/carts/current/add-line-items", { body: { catalogItems: [{ quantity: 1, catalogReference: { catalogItemId: pr.id, appId: APP } }] } })).cart;
      if (!cart || !(cart.lineItems || []).length) throw new Error("NOTADDED");
      var q = new URLSearchParams(location.search); q.delete("paid");
      var back = location.origin + location.pathname + "?" + q.toString();
      var r = await c.wixRequest("/headless/v1/redirect-session", { body: { ecomCheckout: { checkoutId: cart._id || cart.id }, callbacks: { postFlowUrl: back, thankYouPageUrl: back + "&paid=1" } } });
      var url = r && r.redirectSession && r.redirectSession.fullUrl;
      if (!url) throw new Error("NOURL");
      location.href = url;
    }
  };
})();
