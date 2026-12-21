#!/usr/bin/env python3
"""يولّد صفحات الجنسيات (/uganda/ ، /ethiopia/ ...) وملف sitemap.xml.
الاستخدام: python3 tools/build_pages.py   (من داخل مجلد alsawaed)
المحتوى مأخوذ فقط من ملف الشركة (brief) — لا تضف أسعاراً أو معلومات غير مؤكدة.
"""
import json, html, pathlib, datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://alsawaedjo.com"
TODAY = datetime.date.today().isoformat()
PHONE = "0792373330"

FLAGS = {
  "ug":'<rect width="60" height="40" fill="#000"/><rect y="6.67" width="60" height="6.67" fill="#fcdc04"/><rect y="13.33" width="60" height="6.67" fill="#d90000"/><rect y="26.67" width="60" height="6.67" fill="#fcdc04"/><rect y="33.33" width="60" height="6.67" fill="#d90000"/><rect y="20" width="60" height="6.67" fill="#000"/><circle cx="30" cy="20" r="8" fill="#fff"/><circle cx="30" cy="20" r="3.5" fill="#9ca69c"/>',
  "et":'<rect width="60" height="40" fill="#da121a"/><rect width="60" height="26.67" fill="#fcdd09"/><rect width="60" height="13.33" fill="#078930"/><circle cx="30" cy="20" r="9" fill="#0f47af"/><path d="M30 13.5l1.9 5.8h6.1l-4.9 3.6 1.9 5.8-5-3.6-5 3.6 1.9-5.8-4.9-3.6h6.1z" fill="none" stroke="#fcdd09" stroke-width="1"/>',
  "gh":'<rect width="60" height="40" fill="#006b3f"/><rect width="60" height="26.67" fill="#fcd116"/><rect width="60" height="13.33" fill="#ce1126"/><path d="M30 13.8l1.6 4.9h5.1l-4.1 3 1.6 4.9-4.2-3-4.2 3 1.6-4.9-4.1-3h5.1z" fill="#000"/>',
  "ph":'<rect width="60" height="40" fill="#ce1126"/><rect width="60" height="20" fill="#0038a8"/><path d="M0 0l34.6 20L0 40z" fill="#fff"/><circle cx="11.5" cy="20" r="4.2" fill="#fcd116"/><circle cx="4" cy="5" r="1.4" fill="#fcd116"/><circle cx="4" cy="35" r="1.4" fill="#fcd116"/><circle cx="27" cy="20" r="1.4" fill="#fcd116"/>',
  "bi":'<rect width="60" height="40" fill="#ce1126"/><path d="M0 0l30 20L0 40zM60 0L30 20l30 20z" fill="#1eb53a"/><path d="M0 0l60 40M60 0L0 40" stroke="#fff" stroke-width="6"/><circle cx="30" cy="20" r="10" fill="#fff"/><g fill="#ce1126"><circle cx="30" cy="15.5" r="2"/><circle cx="26" cy="22.5" r="2"/><circle cx="34" cy="22.5" r="2"/></g>',
}

NATS = [
  dict(slug="uganda", code="ug", name="أوغندا", adj="الأوغندية", en="Uganda",
       title="استقدام عاملات منزليات من أوغندا في إربد | السواعد",
       desc="استقدام عاملة منزلية من أوغندا عبر مكتب السواعد في إربد. عاملات بخبرة وبدون خبرة، عقد سنوي، كفالة 3 أشهر ومتابعة طوال فترة العقد. اتصل: 0792373330",
       h1='استقدام عاملات منزليات من <span>أوغندا</span> في إربد',
       lead="بدك عاملة من أوغندا؟ في السواعد بنساعدك تختاري العاملة المناسبة لبيتك، وبنتابع كل الإجراءات لحد ما توصلك، ومعك كفالة 3 أشهر.",
       intro=["أوغندا من الجنسيات المتوفرة باستمرار في مكتب السواعد، وعنا عاملات أوغنديات بخبرة سابقة وبدون خبرة، حسب احتياج بيتك.",
              "دورنا ما بينتهي عند الاختيار: بنتابع معاملات الاستقدام بسرعة، وبنسلّمك العاملة بالموعد، وبنضل معك طوال فترة العقد."],
       faq=[("هل يوجد عاملات من أوغندا بدون خبرة؟","نعم، يتوفر عاملات من أوغندا بخبرة وبدون خبرة، وبنساعدك تختاري حسب احتياجك."),
            ("كم تكلفة استقدام عاملة من أوغندا؟",f"التكلفة بتختلف حسب الجنسية. اتصلي على {PHONE} أو راسلينا واتساب ونعطيكِ كل التفاصيل."),
            ("هل في ضمان على العاملة الأوغندية؟","نعم، كفالة 3 أشهر لضمان راحتك، مع متابعة مستمرة طوال فترة العقد."),
            ("هل بقدر أستقدم عاملة أوغندية بالشهر أو باليوم؟","لا، عقودنا سنوية فقط. ما في استخدام شهري أو يومي أو أسبوعي.")]),
  dict(slug="ethiopia", code="et", name="إثيوبيا", adj="الإثيوبية", en="Ethiopia",
       title="استقدام عاملات منزليات من إثيوبيا في إربد | السواعد",
       desc="مكتب السواعد في إربد يوفّر عاملات منزليات من إثيوبيا بخبرة وبدون خبرة. عقد سنوي وكفالة 3 أشهر ومتابعة مستمرة. اتصل: 0792373330",
       h1='عاملة منزلية من <span>إثيوبيا</span>… مع السواعد في إربد',
       lead="اختيار العاملة الإثيوبية صار أسهل. خبّرينا عن احتياج بيتك، وإحنا بنتابع الباقي من أول اتصال لآخر يوم بالعقد.",
       intro=["إثيوبيا من الجنسيات المتوفرة لدى مكتب السواعد لاستقدام الأيدي العاملة في إربد، مع خيارات لعاملات بخبرة وبدون خبرة.",
              "بنهتم بالتفاصيل: سرعة في متابعة المعاملات، ودقة في المواعيد، وخدمة مميزة بعد توقيع العقد."],
       faq=[("هل العاملات الإثيوبيات متوفرات حالياً؟","نعم، إثيوبيا من الجنسيات المتوفرة. تواصلي معنا لمعرفة الخيارات المتاحة الآن."),
            ("ما مدة عقد العاملة الإثيوبية؟","عقودنا سنوية فقط، ولا يوجد استخدام شهري أو يومي أو أسبوعي."),
            ("ماذا لو ما ناسبتني العاملة؟","معك كفالة 3 أشهر لضمان راحتك، ومتابعة مستمرة طوال فترة العقد."),
            ("كم تكلفة استقدام عاملة من إثيوبيا؟",f"تواصلي معنا على {PHONE} أو عبر واتساب ونعطيكِ التكلفة وكل التفاصيل.")]),
  dict(slug="ghana", code="gh", name="غانا", adj="الغانية", en="Ghana",
       title="استقدام عاملات منزليات من غانا في إربد | السواعد",
       desc="استقدام عاملة منزلية من غانا مع مكتب السواعد في إربد. خيارات بخبرة وبدون خبرة، كفالة 3 أشهر، ومتابعة طوال العقد. 0792373330",
       h1='استقدام عاملة منزلية من <span>غانا</span> في إربد',
       lead="عاملات من غانا متوفرات في مكتب السواعد، بخبرة وبدون خبرة. احجزي الآن ونتابع معك كل خطوة.",
       intro=["غانا من الجنسيات المتوفرة في مكتب السواعد. بنعرضلك الخيارات المتاحة، وبنساعدك تختاري العاملة اللي بتناسب بيتك وعيلتك.",
              "مع السواعد: نظام متابعة للعملاء، وسرعة في المعاملات، وكفالة 3 أشهر بعد التسليم."],
       faq=[("هل يوجد عاملات من غانا بخبرة سابقة؟","نعم، يتوفر عاملات من غانا بخبرة وبدون خبرة."),
            ("هل في كفالة على العاملة من غانا؟","نعم، كفالة 3 أشهر لضمان راحتك."),
            ("هل بتتابعوا معي بعد التسليم؟","أكيد، متابعة مستمرة طوال فترة العقد ودعم بعد التوقيع."),
            ("كم تكلفة استقدام عاملة من غانا؟",f"اتصلي على {PHONE} أو راسلينا واتساب ونعطيكِ التكلفة الحالية.")]),
  dict(slug="philippines", code="ph", name="الفلبين", adj="الفلبينية", en="Philippines",
       title="استقدام عاملات منزليات من الفلبين في إربد | السواعد",
       desc="استقدام عاملة منزلية فلبينية عبر مكتب السواعد في إربد. عاملات بخبرة وبدون خبرة، عقد سنوي، كفالة 3 أشهر. اتصل: 0792373330",
       h1='عاملات منزليات من <span>الفلبين</span>… مع مكتب السواعد',
       lead="بدك عاملة فلبينية؟ في السواعد بنوفّرلك خيارات من الفلبين، وبنرافقك من أول اتصال لحد التسليم وبعده.",
       intro=["الفلبين من الجنسيات المتوفرة لدى مكتب السواعد في إربد، ويتوفر عاملات بخبرة سابقة وبدون خبرة.",
              "بنحرص على جودة الاختيار وسرعة الإجراءات، وبنهتم بالعاملة قبل وصولها وأثناء التسليم وبعده، لأنه راحتها جزء من نجاحنا."],
       faq=[("هل العاملات الفلبينيات متوفرات؟","نعم، الفلبين من الجنسيات المتوفرة. تواصلي معنا لمعرفة الخيارات المتاحة."),
            ("هل في عاملات فلبينيات بدون خبرة؟","نعم، يتوفر عاملات بخبرة وبدون خبرة."),
            ("هل يوجد عقد شهري للعاملة الفلبينية؟","لا، عقودنا سنوية فقط."),
            ("كم تكلفة استقدام عاملة من الفلبين؟",f"التكلفة بتختلف حسب الجنسية. اتصلي على {PHONE} ونعطيكِ كل التفاصيل.")]),
  dict(slug="burundi", code="bi", name="بوروندي", adj="البوروندية", en="Burundi", is_new=True,
       title="استقدام عاملات منزليات من بوروندي في إربد – جنسية جديدة | السواعد",
       desc="جديد في مكتب السواعد بإربد: عاملات منزليات من بوروندي، معروفات بالنشاط وسرعة التعلّم والالتزام. مقابلات مباشرة واختيار دقيق، كفالة 3 أشهر. 0792373330",
       h1='جديد: عاملات منزليات من <span>بوروندي</span>',
       lead="جنسية جديدة ومميزة في مكتب السواعد. عاملات معروفات بالنشاط وسرعة التعلّم والالتزام، وبنختارهن بدقة من خلال مقابلات مباشرة في بوروندي.",
       intro=["بوروندي هي أحدث جنسية أضفناها في مكتب السواعد. العاملات من بوروندي معروفات بالنشاط وسرعة التعلّم والالتزام، ومتوفرات بخبرة وبدون خبرة.",
              "قبل ما نضيف بوروندي، عملنا دراسة واختيار دقيق، وبنجري مقابلات مباشرة مع العاملات في بوروندي حتى نضمن جودة الاختيار."],
       quote="«ما منضيف أي جنسية جديدة إلا بعد دراسة واختيار دقيق.»",
       faq=[("ليش أختار عاملة من بوروندي؟","بوروندي جنسية جديدة ومميزة، والعاملات معروفات بالنشاط وسرعة التعلّم والالتزام، وبنختارهن من خلال مقابلات مباشرة."),
            ("هل في عاملات من بوروندي بخبرة؟","نعم، يتوفر عاملات من بوروندي بخبرة وبدون خبرة."),
            ("كيف بتختاروا العاملات من بوروندي؟","من خلال مقابلات مباشرة واختيار دقيق في بوروندي، وما منضيف أي جنسية جديدة إلا بعد دراسة."),
            ("هل في كفالة على العاملة البوروندية؟","نعم، كفالة 3 أشهر لضمان راحتك، ومتابعة طوال فترة العقد."),
            ("كم تكلفة استقدام عاملة من بوروندي؟",f"تواصلي معنا على {PHONE} أو عبر واتساب ونعطيكِ كل التفاصيل.")]),
]

SPRITE = (ROOT / "index.html").read_text(encoding="utf-8")
SPRITE = SPRITE[SPRITE.index('<svg width="0" height="0"'):]
SPRITE = SPRITE[:SPRITE.index('</svg>\n') + len('</svg>')]


def flag(code, name, cls="flag"):
    return f'<svg class="{cls}" viewBox="0 0 60 40" role="img" aria-label="علم {name}">{FLAGS[code]}</svg>'


def footer_html():
    links = "".join(f'<a href="/{o["slug"]}/">عاملات {o["name"]}</a>' for o in NATS)
    return f'''<footer>
  <div class="container foot">
    <a href="/" class="foot-logo"><img src="/img/logo.webp" alt="السواعد" width="174" height="44" loading="lazy"></a>
    <p class="foot-slogan">السواعد… <span>للثقة عنوان</span></p>
    <nav class="foot-links" aria-label="روابط مفيدة">
      {links}<a href="/guide/">دليل الاستقدام</a>
    </nav>
    <p>© <span id="year"></span> شركة السواعد لاستقدام العاملين والعاملات في المنازل – إربد، شارع وصفي التل</p>
  </div>
</footer>'''


def page(n):
    url = f"{SITE}/{n['slug']}/"
    wa_msg = f"مرحبا، بدي أستفسر عن استقدام عاملة من {n['name']}"
    faq_schema = {"@context": "https://schema.org", "@type": "FAQPage",
                  "mainEntity": [{"@type": "Question", "name": q,
                                  "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in n["faq"]]}
    crumbs_schema = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": "الجنسيات", "item": SITE + "/#nationalities"},
        {"@type": "ListItem", "position": 3, "name": f"عاملات {n['name']}", "item": url}]}
    service_schema = {"@context": "https://schema.org", "@type": "Service",
                      "name": f"استقدام عاملات منزليات من {n['name']}",
                      "serviceType": "استقدام عاملات منزليات", "areaServed": "JO", "url": url,
                      "provider": {"@type": "EmploymentAgency", "name": "شركة السواعد لاستقدام العاملين والعاملات في المنازل",
                                   "telephone": "+962792373330", "url": SITE + "/",
                                   "address": {"@type": "PostalAddress", "addressLocality": "إربد", "addressCountry": "JO",
                                               "streetAddress": "شارع وصفي التل – مقابل مخابز أبو راشد – مجمّع د. مأمون الحمادشة – الطابق الثاني"}}}
    ld = "\n".join(f'<script type="application/ld+json">{json.dumps(s, ensure_ascii=False)}</script>'
                   for s in (service_schema, faq_schema, crumbs_schema))

    facts = [("i-users", "بخبرة وبدون خبرة", "خيارات تناسب احتياج بيتك"),
             ("i-shield", "كفالة 3 أشهر", "لضمان راحتك بعد التسليم"),
             ("i-clock", "عقد سنوي", "لا يوجد استخدام شهري أو يومي أو أسبوعي"),
             ("i-eye", "متابعة طوال العقد", "خدمة مميزة ودعم بعد التوقيع")]
    if n.get("is_new"):
        facts[0] = ("i-zap", "نشاط وسرعة تعلّم والتزام", "متوفرات بخبرة وبدون خبرة")
        facts.append(("i-heart", "مقابلات مباشرة", "اختيار دقيق للعاملات من بوروندي"))
    facts_html = "".join(f'<div class="fact"><span class="ic"><svg><use href="#{i}"/></svg></span><div><b>{t}</b><span>{d}</span></div></div>'
                         for i, t, d in facts)
    intro_html = "".join(f"<p>{p}</p>" for p in n["intro"])
    quote_html = f'<div class="quote-box">{n["quote"]}<small>— مكتب السواعد</small></div>' if n.get("quote") else ""
    faq_html = "".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q, a in n["faq"])
    others = "".join(f'<a href="/{o["slug"]}/">{flag(o["code"], o["name"])} عاملات {o["name"]}</a>' for o in NATS if o["slug"] != n["slug"])
    nat_options = "".join(f'<option{" selected" if o["slug"] == n["slug"] else ""}>{o["name"]}</option>' for o in NATS)
    badge = "جنسية جديدة · مقابلات مباشرة" if n.get("is_new") else "متوفرة · بخبرة وبدون خبرة"

    return f'''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{n["title"]}</title>
<meta name="description" content="{n["desc"]}">
<meta name="theme-color" content="#004f6d">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ar_JO">
<meta property="og:site_name" content="السواعد لاستقدام الأيدي العاملة">
<meta property="og:title" content="{n["title"]}">
<meta property="og:description" content="{n["desc"]}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/img/office.webp">
<link rel="icon" type="image/png" href="/img/favicon.png">
<link rel="apple-touch-icon" href="/img/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
{ld}
</head>
<body>

{SPRITE}

<header>
  <div class="container nav">
    <a href="/" class="logo" aria-label="السواعد – الرئيسية">
      <img src="/img/logo.webp" alt="السواعد لاستقدام الأيدي العاملة" width="387" height="96">
    </a>
    <ul class="nav-links" id="navLinks">
      <li><a href="/">الرئيسية</a></li>
      <li><a href="/#nationalities">الجنسيات</a></li>
      <li><a href="/#why">لماذا نحن</a></li>
      <li><a href="#faq">الأسئلة</a></li>
      <li><a href="/#contact">تواصل</a></li>
    </ul>
    <div class="nav-actions">
      <a class="btn btn-outline" data-tel aria-label="اتصل بنا"><svg><use href="#i-phone"/></svg> اتصل</a>
      <a class="btn btn-primary" href="#booking">احجزي الآن</a>
    </div>
    <button class="menu-btn" id="menuBtn" aria-label="القائمة" aria-expanded="false" aria-controls="navLinks"><svg><use href="#i-menu"/></svg></button>
  </div>
</header>

<main>
<section class="n-hero">
  <div class="container">
    <nav class="crumbs" aria-label="مسار التنقل"><ol>
      <li><a href="/">الرئيسية</a></li><li><a href="/#nationalities">الجنسيات</a></li><li aria-current="page">عاملات {n["name"]}</li>
    </ol></nav>
    <div class="n-hero-grid" style="margin-top:1.6rem">
      <div>
        <span class="badge"><svg><use href="#i-shield"/></svg> {badge}</span>
        <h1>{n["h1"]}</h1>
        <p class="lead">{n["lead"]}</p>
        <div class="hero-ctas">
          <a class="btn btn-primary" href="#booking">احجزي الآن</a>
          <a class="btn btn-wa" data-wa="{wa_msg}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg> اسألي على واتساب</a>
        </div>
        <div class="hero-phone"><svg width="22" height="22" style="color:var(--accent)"><use href="#i-phone"/></svg> اتصل الآن: <a data-tel data-show="tel"></a></div>
      </div>
      <div class="n-flag">
        {flag(n["code"], n["name"])}
        <ul>
          <li><svg><use href="#i-check"/></svg> عاملات {n["name"]} متوفرات</li>
          <li><svg><use href="#i-check"/></svg> كفالة 3 أشهر</li>
          <li><svg><use href="#i-check"/></svg> متابعة طوال فترة العقد</li>
        </ul>
      </div>
    </div>
  </div>
</section>

<section class="section" style="padding-top:24px">
  <div class="container prose">
    <h2>عاملات {n["name"]} في مكتب السواعد</h2>
    {intro_html}
    <div class="facts">{facts_html}</div>
    {quote_html}
  </div>
</section>

<section class="section why">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">كيف نشتغل</span>
      <h2>خطوات استقدام عاملة من {n["name"]}</h2>
    </div>
    <div class="steps">
      <div class="step"><h3>تواصلي معنا</h3><p>اتصال أو واتساب، وخبّرينا إنك بدك عاملة من {n["name"]}.</p></div>
      <div class="step"><h3>اختيار العاملة</h3><p>بخبرة أو بدون خبرة، حسب احتياج بيتك.</p></div>
      <div class="step"><h3>متابعة الإجراءات</h3><p>نتابع المعاملات بسرعة ونطمّنك أول بأول.</p></div>
      <div class="step"><h3>التسليم</h3><p>نسلّمك العاملة بالموعد، مع كفالة 3 أشهر.</p></div>
      <div class="step"><h3>متابعة طوال العقد</h3><p>دعم مستمر بعد التوقيع حتى نهاية العقد.</p></div>
    </div>
  </div>
</section>

<section class="section" id="faq">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">الأسئلة الشائعة</span>
      <h2>أسئلة عن استقدام عاملات {n["name"]}</h2>
    </div>
    <div class="faq">{faq_html}</div>
  </div>
</section>

<section class="section booking" id="booking">
  <div class="container book-grid">
    <div class="book-side">
      <span class="eyebrow">احجزي الآن</span>
      <h2>احجزي عاملتك من {n["name"]}</h2>
      <p>عبّي البيانات، وبتفتح معك رسالة واتساب جاهزة. اضغطي «إرسال» ونرجعلك بأسرع وقت.</p>
      <ul>
        <li><svg><use href="#i-check"/></svg> رد سريع على واتساب</li>
        <li><svg><use href="#i-check"/></svg> كفالة 3 أشهر</li>
        <li><svg><use href="#i-check"/></svg> متابعة طوال فترة العقد</li>
      </ul>
    </div>
    <form class="form-wrap" id="reqForm" novalidate>
      <div class="form-grid">
        <div class="field"><label for="fName">الاسم</label><input id="fName" name="name" required autocomplete="name" placeholder="الاسم الكامل"></div>
        <div class="field"><label for="fPhone">رقم الهاتف</label><input id="fPhone" name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="07XXXXXXXX" dir="ltr" style="text-align:right"></div>
        <div class="field full"><label for="fNat">الجنسية المطلوبة</label><select id="fNat" name="nat">{nat_options}<option value="بحاجة لاستشارة">مش متأكدة – بدي استشارة</option></select></div>
        <fieldset class="field full"><legend>خبرة سابقة؟</legend>
          <div class="seg">
            <label><input type="radio" name="exp" value="نعم"><span>نعم</span></label>
            <label><input type="radio" name="exp" value="لا"><span>لا</span></label>
            <label><input type="radio" name="exp" value="لا فرق" checked><span>لا فرق</span></label>
          </div>
        </fieldset>
        <div class="field full"><label for="fNotes">ملاحظات (اختياري)</label><textarea id="fNotes" name="notes" placeholder="عدد أفراد الأسرة، أطفال، كبار سن، طبخ…"></textarea></div>
      </div>
      <button type="submit" class="btn btn-wa"><svg><use href="#i-wa"/></svg> أرسلي الطلب عبر واتساب</button>
      <p class="form-note">ما بنحفظ بياناتك على الموقع، بتوصلنا بس من خلال رسالتك على واتساب.</p>
    </form>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">جنسيات أخرى</span>
      <h2>جنسيات متوفرة كمان</h2>
    </div>
    <nav class="other-nats" aria-label="جنسيات أخرى">{others}</nav>
  </div>
</section>
</main>

{footer_html()}

<a class="wa-float" data-wa="{wa_msg}" target="_blank" rel="noopener" aria-label="تواصل عبر واتساب">
  <svg><use href="#i-wa"/></svg><span class="wa-tip">راسلينا على واتساب</span>
</a>
<div class="mobile-bar">
  <a class="btn btn-outline" data-tel><svg><use href="#i-phone"/></svg> اتصال</a>
  <a class="btn btn-wa" data-wa="{wa_msg}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg> واتساب</a>
</div>

<script src="/js/site.js"></script>
</body>
</html>
'''


def main():
    for n in NATS:
        d = ROOT / n["slug"]
        d.mkdir(exist_ok=True)
        (d / "index.html").write_text(page(n), encoding="utf-8")
    urls = [(SITE + "/", "1.0")] + [(f"{SITE}/{n['slug']}/", "0.8") for n in NATS]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sm += "".join(f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{TODAY}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>{p}</priority>\n  </url>\n" for u, p in urls)
    sm += "</urlset>\n"
    (ROOT / "sitemap.xml").write_text(sm, encoding="utf-8")
    print("built", len(NATS), "pages + sitemap")


if __name__ == "__main__":
    main()
