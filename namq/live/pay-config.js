/* نمق — الدفع والتحقق منه.
   اقلب المفتاح إلى true بعد ترقية خطة Wix وربط Stripe واختبار عملية شراء حقيقية.
   عند التفعيل: يختفي شعار «نسخة تجريبية»، ويصير التنزيل بعد شراء القالب أو الاشتراك أو المجموعة.
   الفتح لا يعتمد على الرابط ولا على علامة محفوظة بالمتصفح: كل مرة نسأل Wix عن عملية الشراء نفسها. */
window.NAMQ_PAYMENTS_ON = false;
(function () {
  var on = !!window.NAMQ_PAYMENTS_ON;
  document.documentElement.classList.toggle("pay-on", on);
  var P = new URLSearchParams(location.search), returned = "";
  /* الرجوع من صفحة Wix: مجرد إشارة لبدء التحقق، لا تفتح شيئًا بحد ذاتها */
  if (P.get("paid")) returned = "paid"; else if (P.get("sub")) returned = "sub";
  if (returned && history.replaceState) { var x = new URL(location.href); x.searchParams.delete("paid"); x.searchParams.delete("sub"); history.replaceState(null, "", x); }

  var APP = "215238eb-22a5-4c36-9e7b-e7c08025e04e", OWNER = "1145738b-0554-4b65-8569-876118dbab79";
  var FREE_PLAN = "9d8b2e8e-01ea-47de-a3ef-67c1db5eb9c7", KIT = "namq-party-kit", BK = "namq-buys";
  var ok = {}; /* ما تأكدنا منه في هذه الزيارة فقط */
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function buys() { try { var a = JSON.parse(localStorage.getItem(BK) || "[]"); return Array.isArray(a) ? a.filter(function (b) { return b && b.id && b.s; }) : []; } catch (e) { return []; } }
  function saveBuys(a) {
    var week = Date.now() - 6048e5;
    a = a.filter(function (b) { return b.ok || b.t > week; }).slice(-200);
    try { localStorage.setItem(BK, JSON.stringify(a)); } catch (e) {}
    if (window.NAMQ_SYNC) window.NAMQ_SYNC.queue(BK);
  }
  function hasItem(lines, pid) { return (lines || []).some(function (l) { var c = l.catalogReference || (l.source && l.source.catalogReference) || {}; return c.catalogItemId === pid; }); }
  var gone = function (e) { return e && (e.status === 404 || e.status === 403); };

  /* يرجّع: true مدفوع، false غير مدفوع. يرمي خطأ لو تعذّر الاتصال */
  async function verifyBuy(req, b, pid) {
    var get = function (p) { return req(p, { method: "GET" }); };
    var cart = null, orderId = b.o;
    if (!orderId) { try { cart = (await get("/ecom/v2/carts/" + encodeURIComponent(b.id))).cart; orderId = cart && cart.orderId; } catch (e) { if (!gone(e)) throw e; } }
    if (orderId) {
      try {
        var o = (await get("/ecom/v1/orders/" + encodeURIComponent(orderId))).order;
        if (o) { b.o = orderId; return o.status === "APPROVED" && (o.paymentStatus === "PAID" || o.paymentStatus === "PARTIALLY_REFUNDED") && hasItem(o.lineItems, pid); }
      } catch (e) { if (!gone(e)) throw e; /* الطلب لزائر آخر (اشترى قبل تسجيل الدخول): نكمل بالتحقق من عملية الدفع */ }
    }
    try {
      var k = (await get("/ecom/v1/checkouts/" + encodeURIComponent(b.id))).checkout;
      return !!(k && k.completed === true && hasItem(k.lineItems, pid)); /* completed = الطلب أُنشئ ودُفع فعلًا */
    } catch (e) { if (!gone(e)) throw e; }
    return false;
  }

  async function activePlan() {
    var a = await import("/js/namq-auth.js");
    if (!a.isMember()) return null;
    return (await a.myPlans()).find(function (o) { return o.status === "ACTIVE" && o.lastPaymentStatus === "PAID" && o.planId !== FREE_PLAN; }) || null;
  }

  async function check(slug) {
    if (!on || ok[slug]) return true;
    if (!slug) return false;
    var c = await import("/js/wix/client.js"), a = await import("/js/namq-auth.js");
    var failed = null;
    if (a.isMember()) {
      try {
        var m = await a.me();
        if (m && (m.id === OWNER || (window.NAMQ_FREE && slug !== KIT))) return (ok[slug] = true);
        if (slug !== KIT && (await activePlan())) return (ok[slug] = true);
        if (!buys().some(function (b) { return b.s === slug; })) await a.syncAll();
      } catch (e) { failed = e; }
    }
    var list = buys(), mine = list.filter(function (b) { return b.s === slug; }).reverse();
    if (mine.length) {
      var pid = "";
      try { var pr = await (await import("/js/wix/catalog.js")).fetchProductBySlug(slug); pid = pr && pr.id; } catch (e) {}
      for (var i = 0; i < mine.length; i++) {
        try {
          if (await verifyBuy(c.wixRequest, mine[i], pid || mine[i].p)) { if (!mine[i].ok) { mine[i].ok = 1; saveBuys(list); } return (ok[slug] = true); }
        } catch (e) { failed = e; }
      }
    }
    if (failed) throw failed;
    return false;
  }

  window.NAMQ_PAY = {
    on: on, returned: returned, KIT: KIT, activePlan: activePlan, list: buys,
    unlocked: function (slug) { return !on || !!ok[slug]; },
    check: check,
    /* بعد الرجوع من الدفع: قد يتأخر تسجيل الطلب ثواني */
    confirm: async function (slug) {
      for (var i = 0; i < 6; i++) { try { if (await check(slug)) return true; } catch (e) { if (i === 5) throw e; } if (i < 5) await wait(2500); }
      return false;
    },
    /* شراء منتج واحد: سلة فيها هذا المنتج فقط، ثم صفحة الدفع المستضافة في Wix، ثم الرجوع لنفس الصفحة */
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
      var id = cart._id || cart.id, back = new URL(location.href);
      back.hash = ""; back.searchParams.delete("paid");
      var thanks = new URL(back); thanks.searchParams.set("paid", "1");
      var r = await c.wixRequest("/headless/v1/redirect-session", { body: { ecomCheckout: { checkoutId: id }, callbacks: { postFlowUrl: back.href, thankYouPageUrl: thanks.href } } });
      var url = r && r.redirectSession && r.redirectSession.fullUrl;
      if (!url) throw new Error("NOURL");
      saveBuys(buys().filter(function (b) { return !(b.id === id && b.s === slug); }).concat({ id: id, s: slug, p: pr.id, t: Date.now() }));
      location.href = url;
    }
  };
})();
