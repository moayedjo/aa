#!/usr/bin/env python3
"""يولّد صفحات «دليل الاستقدام» (/guide/...) ثم صفحات الجنسيات وملف sitemap.xml كاملاً.
الاستخدام: python3 tools/build_guides.py   (يشغّل build_pages أيضاً)

قواعد المحتوى:
- الحقائق عن الشركة من ملف الشركة (brief) فقط: لا أسعار، لا مدد إجراءات، لا ساعات دوام، لا شروط كفالة غير مكتوبة.
- النصائح العامة مسموحة إذا كانت مفيدة للزائر ولا تُنسب للشركة كحقيقة.
- الصفحات غير موجودة في القائمة الرئيسية، لكنها مربوطة من الفوتر ومن بعضها ومن sitemap — لا نصوص مخفية ولا حشو كلمات.
"""
import json, html, re, pathlib
import build_pages as bp

ROOT, SITE, TODAY, PHONE = bp.ROOT, bp.SITE, bp.TODAY, bp.PHONE
ADDRESS = "إربد – شارع وصفي التل – مقابل مخابز أبو راشد – مجمّع د. مأمون الحمادشة – الطابق الثاني"
MAP_EMBED = ("https://maps.google.com/maps?q=%D8%B4%D8%A7%D8%B1%D8%B9%20%D9%88%D8%B5%D9%81%D9%8A%20%D8%A7%D9%84%D8%AA%D9%84%20"
             "%D8%A5%D8%B1%D8%A8%D8%AF%20%D9%85%D8%AE%D8%A7%D8%A8%D8%B2%20%D8%A3%D8%A8%D9%88%20%D8%B1%D8%A7%D8%B4%D8%AF&z=16&output=embed")
TEL = '<a href="tel:+962792373330" dir="ltr">0792373330</a>'
ORG = {"@type": "EmploymentAgency", "name": "شركة السواعد لاستقدام العاملين والعاملات في المنازل",
       "telephone": "+962792373330", "url": SITE + "/", "logo": SITE + "/img/logo.webp",
       "address": {"@type": "PostalAddress", "addressLocality": "إربد", "addressCountry": "JO",
                   "streetAddress": "شارع وصفي التل – مقابل مخابز أبو راشد – مجمّع د. مأمون الحمادشة – الطابق الثاني"}}


def nat_links():
    return '<div class="nat-links">' + "".join(
        f'<a href="/{n["slug"]}/">{bp.flag(n["code"], n["name"])} {n["name"]}{" (جديد)" if n.get("is_new") else ""}</a>'
        for n in bp.NATS) + "</div>"


def cta(title, text, wa):
    return f'''<div class="cta-box"><p><b>{title}</b>{text}</p>
<div class="hero-ctas"><a class="btn btn-wa" data-wa="{wa}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg> واتساب</a>
<a class="btn btn-outline" data-tel><svg><use href="#i-phone"/></svg> اتصال</a></div></div>'''


def g(slug):
    return f"/guide/{slug}/"


GUIDES = [
  dict(slug="istiqdam-steps", crumb="خطوات الاستقدام",
       title="خطوات استقدام عاملة منزلية في الأردن خطوة بخطوة | السواعد",
       desc="دليل عملي لخطوات استقدام عاملة منزلية مع مكتب السواعد في إربد: شو تجهّزي قبل الاتصال، اختيار الجنسية والخبرة، متابعة الإجراءات، التسليم، والمتابعة طوال العقد.",
       h1="خطوات استقدام عاملة منزلية… من أول اتصال لآخر يوم بالعقد",
       lead="إذا أول مرة بتستقدمي عاملة، طبيعي يكون عندك أسئلة كثير. رتّبنالك الطريق خطوة بخطوة، مع اللي بتحتاجي تجهّزيه قبل ما تتصلي.",
       card="شو تجهّزي قبل الاتصال، وكيف بتمشي الإجراءات لحد التسليم وبعده.",
       wa="مرحبا، بدي أعرف خطوات استقدام عاملة منزلية",
       body=f'''
<h2 id="prepare">قبل ما تتصلي: جهّزي هالمعلومات</h2>
<p>كل ما كانت فكرتك عن احتياج بيتك أوضح، كان الاختيار أدق والإجراءات أسرع. فكّري بهالنقاط:</p>
<ul>
<li><strong>الجنسية المفضّلة:</strong> أوغندا، إثيوبيا، غانا، الفلبين أو بوروندي — أو اطلبي استشارة إذا مش متأكدة.</li>
<li><strong>الخبرة:</strong> بدك عاملة بخبرة سابقة، بدون خبرة، أو ما بتفرق معك؟</li>
<li><strong>طبيعة البيت:</strong> عدد أفراد الأسرة، في أطفال أو كبار سن، هل الطبخ جزء أساسي من الشغل.</li>
<li><strong>التوقيت:</strong> متى تقريباً بتحتاجي العاملة تكون عندك.</li>
</ul>
<p>هاي نفس الأسئلة الموجودة بنموذج الحجز أسفل الصفحة، فبتقدري تعبّيها وتبعتيها إلنا على واتساب مباشرة.</p>

<h2 id="step1">الخطوة 1: تواصلي مع المكتب</h2>
<p>اتصلي على {TEL} أو راسلينا واتساب، أو زوري <a href="{g("irbid-office")}">مكتبنا في إربد</a>. احكيلنا عن احتياجك، وبنوضحلك الخيارات المتاحة والأوراق المطلوبة حسب حالتك.</p>

<h2 id="step2">الخطوة 2: اختيار العاملة</h2>
<p>بنعرضلك الخيارات من الجنسيات المتوفرة، بخبرة أو بدون خبرة. ولو محتارة بين الخيارات، اقرأي دليل <a href="{g("choose-worker")}">كيف تختارين العاملة المناسبة</a>.</p>
{nat_links()}
<p>بعد الاختيار بنوضحلك تفاصيل العقد والتكلفة. عقودنا <a href="{g("hourly-or-monthly-worker")}">سنوية فقط</a>، واسألي عن أي نقطة مش واضحة قبل التوقيع.</p>

<h2 id="step3">الخطوة 3: متابعة الإجراءات</h2>
<p>إحنا بنتابع معاملات الاستقدام، وبنطمّنك أول بأول وين وصلت. سرعة المتابعة ودقة المواعيد من أهم الأشياء اللي بنهتم فيها.</p>

<h2 id="step4">الخطوة 4: التسليم</h2>
<p>بنسلّمك العاملة بالموعد، وبنهتم فيها قبل وصولها وأثناء التسليم وبعده — لأنه راحتها جزء من راحة بيتك. ومن هون بتبدأ معك <a href="{g("guarantee-follow-up")}">كفالة 3 أشهر</a>.</p>

<h2 id="step5">الخطوة 5: متابعة طوال فترة العقد</h2>
<p>دورنا ما بينتهي يوم التسليم. عنا نظام متابعة للعملاء، وخدمة ودعم مستمر بعد توقيع العقد لحد نهايته.</p>

{cta("جاهزة تبدأي؟", "احكيلنا عن احتياج بيتك ونرتّب معك الخطوة الأولى.", "مرحبا، بدي أبدأ إجراءات استقدام عاملة منزلية")}

<h2 id="tips">نصائح لتجربة استقدام مريحة</h2>
<ul>
<li>كوني واضحة من البداية بالشغل المطلوب، حتى يكون الاختيار مناسب لبيتك.</li>
<li>اسألي عن كل تفصيلة قبل التوقيع: التكلفة، مدة العقد، والكفالة وشروطها.</li>
<li>أعطي العاملة وقت تتعرّف على البيت وطريقتكم بالشغل، خصوصاً بالأيام الأولى.</li>
<li>خلّي رقم المكتب قريب منك، وتواصلي معنا بأي وقت بتحتاجي فيه متابعة.</li>
</ul>''',
       faq=[("كم بتاخد إجراءات الاستقدام؟", f"المدة بتختلف من حالة لحالة. تواصلي معنا على {PHONE} ونعطيكِ تقدير واضح لطلبك، وبنتابع المعاملات بسرعة وبنطمّنك أول بأول."),
            ("هل لازم أزور المكتب حتى أبدأ؟", "لا، بتقدري تبدأي بالاتصال أو الواتساب. وإذا حابة تزورينا، مكتبنا في إربد على شارع وصفي التل — اتصلي قبل لتأكيد الموعد."),
            ("مش عارفة أي جنسية بدي، شو أعمل؟", "اختاري «مش متأكدة – بدي استشارة» بنموذج الحجز، أو احكيلنا عن بيتك واحتياجك وبنساعدك تختاري."),
            ("هل بتتابعوا معي بعد التسليم؟", "نعم، معك كفالة 3 أشهر، ومتابعة مستمرة طوال فترة العقد.")]),

  dict(slug="choose-worker", crumb="اختيار العاملة المناسبة",
       title="كيف تختارين العاملة المنزلية المناسبة؟ الجنسية والخبرة | السواعد",
       desc="دليل لاختيار العاملة المنزلية المناسبة لبيتك: أسئلة تحددي فيها احتياجك، الفرق بين عاملة بخبرة وبدون خبرة، والجنسيات المتوفرة في مكتب السواعد بإربد.",
       h1="كيف تختارين العاملة المنزلية المناسبة لبيتك؟",
       lead="كل بيت إله خصوصيته… والاختيار الصح بيبدأ من احتياج بيتك، مش من اسم الجنسية بس.",
       card="أسئلة تحددي فيها احتياجك، والفرق بين عاملة بخبرة وبدون خبرة.",
       wa="مرحبا، بدي استشارة باختيار عاملة منزلية مناسبة",
       body=f'''
<h2 id="needs">ابدئي من احتياج بيتك</h2>
<p>قبل ما تفكري بالجنسية، جاوبي على هالأسئلة. رح تسهّل عليكِ الاختيار وعلينا كمان:</p>
<ul>
<li>كم فرد بالبيت؟ وقديش حجم البيت والشغل اليومي فيه؟</li>
<li>في أطفال صغار، أو كبار سن بحاجة اهتمام؟</li>
<li>الطبخ جزء أساسي من الشغل، ولا التركيز على التنظيف والترتيب؟</li>
<li>بدك حدا يبدأ بسرعة بشغل البيت، ولا عندك وقت تعلّمي طريقتكم من البداية؟</li>
</ul>

<h2 id="experience">عاملة بخبرة أو بدون خبرة؟</h2>
<p>في السواعد يتوفر الخياران. الفرق مش «أحسن وأسوأ»، الفرق بشو بيناسب بيتك:</p>
<ul>
<li><strong>بخبرة سابقة:</strong> مناسبة إذا بدك تبدأ بشغل البيت الأساسي بسرعة وبأقل وقت تعليم.</li>
<li><strong>بدون خبرة:</strong> مناسبة إذا عندك وقت تعلّميها طريقة بيتك وتفاصيله من البداية.</li>
<li><strong>لا فرق:</strong> بنعرضلك الخيارين، وبنختار سوا حسب المتوفر واحتياجك.</li>
</ul>

<h2 id="nationalities">الجنسيات المتوفرة في السواعد</h2>
<p>حالياً بنوفّر عاملات من خمس جنسيات. اضغطي على أي جنسية لتشوفي تفاصيلها وأسئلتها الشائعة:</p>
{nat_links()}
<p><strong>بوروندي</strong> أحدث جنسية عنا: العاملات من بوروندي معروفات بالنشاط وسرعة التعلّم والالتزام، وبنختارهن من خلال مقابلات مباشرة واختيار دقيق. <a href="/burundi/">اقرأي أكثر عن عاملات بوروندي</a>.</p>
<p>ما في جنسية «أفضل» لكل البيوت. الأنسب هي اللي بتناسب احتياجك، وفريقنا بيساعدك تقارني بين الخيارات المتوفرة.</p>
<div class="note-box">«ما منضيف أي جنسية جديدة إلا بعد دراسة واختيار دقيق.» — مكتب السواعد</div>

<h2 id="consult">مش متأكدة؟ اطلبي استشارة</h2>
<p>بنموذج الحجز تحت في خيار «مش متأكدة – بدي استشارة». اكتبي بالملاحظات عن بيتك (عدد الأفراد، أطفال، كبار سن، طبخ)، وبنرجعلك باقتراح يناسبك.</p>
{cta("بدك حدا يساعدك تختاري؟", "احكيلنا عن بيتك وبنقترح عليكِ الأنسب من المتوفر.", "مرحبا، بدي استشارة باختيار عاملة منزلية مناسبة")}''',
       faq=[("أي جنسية أنسب لبيت فيه أطفال؟", "ما في جواب واحد لكل البيوت. احكيلنا عن عيلتك واحتياجك، وبنساعدك تختاري من الجنسيات المتوفرة."),
            ("هل بقدر أختار عاملة بدون خبرة وأعلّمها؟", "نعم، يتوفر عاملات بخبرة وبدون خبرة، وبتقدري تختاري اللي بيناسبك."),
            ("شو الجديد بعاملات بوروندي؟", "بوروندي جنسية جديدة ومميزة عنا. العاملات معروفات بالنشاط وسرعة التعلّم والالتزام، وبنختارهن من خلال مقابلات مباشرة."),
            ("ما الجنسيات المتوفرة حالياً؟", "أوغندا، إثيوبيا، غانا، الفلبين، وبوروندي.")]),

  dict(slug="recruitment-cost", crumb="تكلفة الاستقدام",
       title="تكلفة استقدام عاملة منزلية في الأردن – كيف تعرفين السعر؟ | السواعد",
       desc="كم تكلفة استقدام عاملة منزلية؟ ليش السعر بيختلف حسب الجنسية، وشو لازم تسألي عنه قبل التوقيع، وكيف تعرفي السعر الحالي من مكتب السواعد في إربد.",
       h1="كم تكلفة استقدام عاملة منزلية؟",
       lead="أول سؤال عند أغلب الناس. الجواب الأدق بتاخديه مباشرة من المكتب، لأنه السعر بيختلف حسب الجنسية.",
       card="ليش السعر بيختلف، وشو تسألي عنه قبل ما توقّعي.",
       wa="مرحبا، بدي أعرف تكلفة استقدام عاملة منزلية",
       body=f'''
<h2 id="why-no-price">ليش ما في أسعار منشورة على الموقع؟</h2>
<p>تكلفة الاستقدام بتختلف حسب الجنسية المطلوبة. وحتى تكون المعلومة اللي بتوصلك دقيقة ومحدّثة، بنعطيكِ السعر مباشرة على الهاتف أو الواتساب حسب طلبك.</p>
<p>اتصلي على {TEL}، أو اكتبي لنا الجنسية اللي بتفكري فيها ونرد عليكِ بالتفاصيل.</p>

<h2 id="ask">اسألي عن هالأمور قبل ما توقّعي</h2>
<p>مع أي مكتب استقدام، السعر لحاله ما بيكفي للمقارنة. تأكدي من هالنقاط:</p>
<ul>
<li><strong>شو بتشمل التكلفة بالضبط؟</strong> اطلبي توضيح كامل لكل بند.</li>
<li><strong>مدة العقد:</strong> عقودنا <a href="{g("hourly-or-monthly-worker")}">سنوية فقط</a>.</li>
<li><strong>الكفالة:</strong> مدتها وشروطها. عنا <a href="{g("guarantee-follow-up")}">كفالة 3 أشهر</a> بتنوضح تفاصيلها قبل التوقيع.</li>
<li><strong>المتابعة بعد التسليم:</strong> مين بتتواصلي معه إذا احتجتي شي؟ عنا متابعة مستمرة طوال فترة العقد.</li>
<li><strong>التوقيت:</strong> متى متوقع تكون العاملة عندك.</li>
</ul>

<h2 id="value">قارني بالخدمة، مش بالسعر بس</h2>
<p>الفرق الحقيقي بين مكتب وثاني بيبان بعد التسليم. في السواعد بنهتم بـ:</p>
<ul>
<li>كفالة 3 أشهر لضمان راحتك.</li>
<li>متابعة مستمرة طوال فترة العقد، ودعم بعد التوقيع.</li>
<li>سرعة في متابعة المعاملات ودقة في المواعيد.</li>
<li>جودة الاختيار، وعاملات بخبرة وبدون خبرة.</li>
</ul>

<h2 id="by-nationality">السعر حسب الجنسية</h2>
<p>اختاري الجنسية اللي بتفكري فيها، واسألينا عن تكلفتها الحالية من صفحتها:</p>
{nat_links()}
{cta("بدك تعرفي السعر الحالي؟", "ابعتيلنا الجنسية اللي بتفكري فيها ونرد عليكِ بالتفاصيل.", "مرحبا، بدي أعرف تكلفة استقدام عاملة منزلية")}''',
       faq=[("هل التكلفة نفسها لكل الجنسيات؟", "لا، التكلفة بتختلف حسب الجنسية. تواصلي معنا ونعطيكِ تفاصيل الجنسية اللي بتهمك."),
            ("كيف بعرف السعر بسرعة؟", f"اتصلي على {PHONE} أو راسلينا واتساب واكتبي الجنسية المطلوبة."),
            ("هل في خيار شهري أو يومي أرخص؟", "لا، عقودنا سنوية فقط، وما في استخدام شهري أو يومي أو أسبوعي."),
            ("هل في عروض على الاستقدام؟", "أحياناً بيكون في عروض موسمية، مثل قبل رمضان. اسألينا عن المتوفر حالياً.")]),

  dict(slug="hourly-or-monthly-worker", crumb="عقود سنوية",
       title="عاملة منزلية بالساعة أو بالشهر؟ عقود الاستقدام السنوية | السواعد",
       desc="بتدوري على عاملة منزلية بالساعة أو باليوم أو بالشهر؟ في مكتب السواعد بإربد عقودنا سنوية فقط. اعرفي شو بيعني العقد السنوي ولمين بيناسب.",
       h1="بتدوري على عاملة بالساعة أو باليوم أو بالشهر؟",
       lead="خلينا نكون واضحين من البداية: في مكتب السواعد عقودنا سنوية فقط، وما بنوفّر عاملات بالساعة أو باليوم أو بالأسبوع أو بالشهر.",
       card="ليش عقودنا سنوية فقط، ولمين بيناسب العقد السنوي.",
       wa="مرحبا، عندي سؤال عن عقود استقدام العاملات السنوية",
       body=f'''
<h2 id="annual">شو يعني عقد سنوي؟</h2>
<p>الاستقدام عنا بيكون بعقد مدته سنة. ومع العقد معك:</p>
<ul>
<li>كفالة 3 أشهر لضمان راحتك.</li>
<li>متابعة مستمرة طوال فترة العقد.</li>
<li>خدمة ودعم بعد توقيع العقد.</li>
</ul>

<h2 id="who">لمين بيناسب العقد السنوي؟</h2>
<ul>
<li>للعائلات اللي بتحتاج مساعدة مستمرة بشغل البيت، مش لمرة وحدة.</li>
<li>للبيوت اللي فيها أطفال أو كبار سن، والشغل فيها يومي ومتكرر.</li>
<li>لكل حدا بدو استقرار، بدل ما يدوّر على حدا جديد كل فترة.</li>
</ul>

<h2 id="temporary">إذا احتياجك مؤقت</h2>
<p>إذا بتحتاجي مساعدة لكم ساعة أو ليوم أو لفترة قصيرة، هاي الخدمة مش متوفرة عنا، وبنفضّل نحكيلك هالشي بصراحة من البداية.</p>
<p>وإذا مش متأكدة شو الأنسب إلك، اتصلي على {TEL} واحكيلنا وضعك، وبنوضحلك.</p>

<h2 id="next">إذا العقد السنوي بيناسبك</h2>
<p>ابدئي من <a href="{g("istiqdam-steps")}">خطوات الاستقدام</a>، أو اختاري الجنسية مباشرة:</p>
{nat_links()}
{cta("العقد السنوي بيناسبك؟", "احجزي الآن ونرتّب معك كل الخطوات.", "مرحبا، بدي أستقدم عاملة منزلية بعقد سنوي")}''',
       faq=[("هل يوجد عاملات بالساعة أو باليوم؟", "لا، ما بنوفّر عاملات بالساعة أو باليوم. عقودنا سنوية فقط."),
            ("هل في عقد شهري أو أسبوعي؟", "لا، ما في استخدام شهري أو أسبوعي. كل عقودنا سنوية."),
            ("شو معي مع العقد السنوي؟", "كفالة 3 أشهر، ومتابعة مستمرة طوال فترة العقد، ودعم بعد التوقيع.")]),

  dict(slug="irbid-office", crumb="مكتبنا في إربد",
       title="مكتب استقدام عاملات منزليات في إربد – العنوان والتواصل | السواعد",
       desc="مكتب السواعد لاستقدام العاملات في إربد، شارع وصفي التل مقابل مخابز أبو راشد، مجمّع د. مأمون الحمادشة – الطابق الثاني. هاتف وواتساب: 0792373330",
       h1="مكتب السواعد لاستقدام العاملات في إربد",
       lead="مكتبنا في إربد على شارع وصفي التل. تواصلي معنا على الهاتف أو الواتساب قبل الزيارة، أو ابدئي طلبك أونلاين من نفس الصفحة.",
       card="العنوان، الخريطة، وشو تجهّزي قبل الزيارة.",
       wa="مرحبا، بدي أزور مكتب السواعد في إربد",
       body=f'''
<h2 id="address">العنوان</h2>
<p><strong>{ADDRESS}</strong></p>
<ul>
<li>الشارع: شارع وصفي التل، إربد.</li>
<li>العلامة المميزة: مقابل مخابز أبو راشد.</li>
<li>المبنى: مجمّع د. مأمون الحمادشة – الطابق الثاني.</li>
</ul>
<div class="map-box"><iframe title="موقع مكتب السواعد على الخريطة" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="{MAP_EMBED}"></iframe></div>
<p><a href="https://www.google.com/maps/search/?api=1&amp;query=%D8%B4%D8%A7%D8%B1%D8%B9%20%D9%88%D8%B5%D9%81%D9%8A%20%D8%A7%D9%84%D8%AA%D9%84%D8%8C%20%D8%A5%D8%B1%D8%A8%D8%AF" target="_blank" rel="noopener">افتحي الموقع على خرائط جوجل</a></p>

<h2 id="before-visit">قبل الزيارة</h2>
<p>اتصلي على {TEL} أو راسلينا واتساب لتأكيد موعد زيارتك. وحتى تستفيدي من الزيارة، جهّزي فكرة عن احتياجك: الجنسية، الخبرة، وطبيعة بيتك. التفاصيل في <a href="{g("istiqdam-steps")}">دليل خطوات الاستقدام</a>.</p>

<h2 id="services">شو بتلاقي عنا؟</h2>
<ul>
<li>عاملات منزليات من خمس جنسيات، بخبرة وبدون خبرة.</li>
<li>عقود سنوية، وكفالة 3 أشهر.</li>
<li>متابعة مستمرة طوال فترة العقد، ودعم بعد التوقيع.</li>
<li>سرعة في متابعة المعاملات ودقة في المواعيد.</li>
</ul>
{nat_links()}

<h2 id="reviews">شو بيحكوا عملاؤنا</h2>
<div class="note-box">«يعطيكم العافية، أفضل مكتب بإربد ما شاء الله» — أم يمان</div>
<div class="note-box">«أفضل مكتب، شكراً على حُسن تعاملكم ودقتكم بالمواعيد» — نورهان</div>
<p>100% من المقيّمين على صفحتنا في فيسبوك بيوصوا فينا (11 تقييم).</p>
{cta("بدك تزورينا؟", "اتصلي أو راسلينا لتأكيد موعد الزيارة.", "مرحبا، بدي أزور مكتب السواعد في إربد")}''',
       faq=[("وين مكتب السواعد؟", f"{ADDRESS}."),
            ("ما رقم التواصل مع المكتب؟", f"الهاتف والواتساب: {PHONE}."),
            ("هل لازم أزور المكتب حتى أحجز؟", "لا، بتقدري تحجزي من خلال الاتصال أو الواتساب أو نموذج الحجز على الموقع.")]),

  dict(slug="guarantee-follow-up", crumb="الكفالة والمتابعة",
       title="كفالة 3 أشهر ومتابعة طوال العقد – شو بتعني لك؟ | السواعد",
       desc="الاستقدام ما بينتهي يوم التسليم: كفالة 3 أشهر ومتابعة مستمرة طوال فترة العقد مع مكتب السواعد في إربد، وأسئلة مهمة تسأليها عن أي كفالة قبل التوقيع.",
       h1="كفالة 3 أشهر ومتابعة طوال فترة العقد",
       lead="الاستقدام ما بينتهي يوم التسليم. في السواعد معك كفالة 3 أشهر لضمان راحتك، ومتابعة مستمرة لحد آخر يوم بالعقد.",
       card="شو بتعني الكفالة والمتابعة، وشو تسألي عنه قبل التوقيع.",
       wa="مرحبا، عندي سؤال عن الكفالة والمتابعة بعد الاستقدام",
       body=f'''
<h2 id="guarantee">كفالة 3 أشهر</h2>
<p>مع كل استقدام معك كفالة 3 أشهر لضمان راحتك. تفاصيل الكفالة وشروطها بتكون مكتوبة بالعقد، وبنوضحها إلك كاملة قبل التوقيع — فاسألي عن أي نقطة مش واضحة.</p>

<h2 id="follow-up">متابعة طوال فترة العقد</h2>
<p>عنا نظام متابعة للعملاء واهتمام بأدق التفاصيل. خدمتنا بتكمل بعد توقيع العقد، وبتضل معك متابعة ودعم طوال فترة العقد.</p>

<h2 id="worker-care">اهتمامنا بالعاملة كمان</h2>
<p>بنهتم بالعاملة قبل وصولها، وأثناء التسليم، وبعده. «راحتها جزء من نجاحنا»، ولما تكون العاملة مرتاحة ومستقرة، بينعكس هالشي على راحة البيت كله.</p>

<h2 id="questions">أسئلة مهمة اسأليها عن أي كفالة</h2>
<p>سواء معنا أو مع أي مكتب، تأكدي من هالنقاط قبل التوقيع:</p>
<ul>
<li>قديش مدة الكفالة، ومن أي تاريخ بتبدأ؟</li>
<li>شو الحالات اللي بتغطيها الكفالة بالضبط؟</li>
<li>شو المطلوب منك خلال فترة الكفالة؟</li>
<li>مين بتتواصلي معه إذا صار أي إشكال، وكيف؟</li>
</ul>
<p>وكمان اقرأي دليل <a href="{g("recruitment-cost")}">شو تسألي عنه قبل التوقيع</a>.</p>
{cta("عندك سؤال عن الكفالة؟", "اتصلي أو راسلينا ونوضحلك كل التفاصيل.", "مرحبا، عندي سؤال عن الكفالة والمتابعة بعد الاستقدام")}''',
       faq=[("قديش مدة الكفالة؟", "كفالة 3 أشهر لضمان راحتك."),
            ("هل بتتابعوا بعد ما تخلص الكفالة؟", "نعم، المتابعة مستمرة طوال فترة العقد، مع دعم بعد التوقيع."),
            ("شو بتشمل الكفالة؟", f"التفاصيل والشروط بتكون مكتوبة بالعقد، وبنوضحها لك قبل التوقيع. لأي سؤال اتصلي على {PHONE}.")]),

  dict(slug="before-ramadan", crumb="قبل رمضان",
       title="استقدام عاملة منزلية قبل رمضان – احجزي قبل الزحمة | السواعد",
       desc="بتحضّري لرمضان؟ ليش الأفضل تحجزي العاملة المنزلية بدري، وخطة بسيطة للحجز مع مكتب السواعد في إربد قبل الزحمة.",
       h1="استقدمي مساعدتك المنزلية قبل رمضان",
       lead="رمضان بيجي معه سفرات وعزايم وشغل أكثر بالبيت. احجزي بدري قبل الزحمة، وخلّي التحضير أريح.",
       card="ليش الحجز بدري أفضل، وخطة بسيطة قبل الموسم.",
       wa="مرحبا، بدي أحجز عاملة منزلية قبل رمضان",
       body=f'''
<h2 id="why-early">ليش الحجز بدري أفضل؟</h2>
<ul>
<li><strong>قبل الزحمة:</strong> الطلب على الاستقدام بيزيد قبل المواسم، والحجز المبكر بيريحك.</li>
<li><strong>وقت للإجراءات:</strong> الاستقدام بياخد وقت، وكل ما بكّرتي كان أفضل.</li>
<li><strong>اختيار على رواق:</strong> بتاخدي وقتك بالاختيار بدل ما تقرري على عجل.</li>
<li><strong>وقت للتأقلم:</strong> العاملة بتتعرّف على البيت وطريقتكم قبل ضغط الشهر.</li>
</ul>

<h2 id="plan">خطة بسيطة</h2>
<ol>
<li>حددي احتياجك: طبخ وسفرات، ضيوف، أطفال، كبار سن.</li>
<li>تواصلي معنا على {TEL} أو واتساب.</li>
<li>اختاري الجنسية والخبرة — شوفي <a href="{g("choose-worker")}">دليل الاختيار</a>.</li>
<li>خلّي متابعة الإجراءات علينا، وبنطمّنك أول بأول.</li>
</ol>
{nat_links()}

<h2 id="with-us">شو معك مع السواعد</h2>
<ul>
<li>كفالة 3 أشهر لضمان راحتك.</li>
<li>متابعة مستمرة طوال فترة العقد.</li>
<li>دقة في المواعيد وسرعة في متابعة المعاملات.</li>
<li>عاملات بخبرة وبدون خبرة.</li>
</ul>
{cta("احجزي قبل الزحمة", "ابعتيلنا طلبك اليوم ونبدأ معك.", "مرحبا، بدي أحجز عاملة منزلية قبل رمضان")}''',
       faq=[("قديش لازم أبكّر بالحجز قبل رمضان؟", f"كل ما بكّرتي كان أفضل. تواصلي معنا على {PHONE} ونعطيكِ تقدير للمدة حسب طلبك."),
            ("هل في عروض قبل رمضان؟", "أحياناً بيكون في عروض موسمية. تابعي صفحتنا على فيسبوك أو اسألينا مباشرة عن المتوفر حالياً."),
            ("هل بقدر أستقدم عاملة لشهر رمضان بس؟", "لا، عقودنا سنوية فقط، وما في استخدام شهري.")]),
]


def ld_json(*objs):
    return "\n".join(f'<script type="application/ld+json">{json.dumps(o, ensure_ascii=False)}</script>' for o in objs)


def crumbs_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(items)]}


def booking(wa_title):
    opts = "".join(f"<option>{n['name']}</option>" for n in bp.NATS)
    return f'''<section class="section booking" id="booking">
  <div class="container book-grid">
    <div class="book-side">
      <span class="eyebrow">احجزي الآن</span>
      <h2>{wa_title}</h2>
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
        <div class="field full"><label for="fNat">الجنسية المطلوبة</label><select id="fNat" name="nat"><option value="بحاجة لاستشارة">مش متأكدة – بدي استشارة</option>{opts}</select></div>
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
</section>'''


def shell(*, title, desc, url, ld, wa, main):
    return f'''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#004f6d">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:locale" content="ar_JO">
<meta property="og:site_name" content="السواعد لاستقدام الأيدي العاملة">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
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

{bp.SPRITE}

<header>
  <div class="container nav">
    <a href="/" class="logo" aria-label="السواعد – الرئيسية">
      <img src="/img/logo.webp" alt="السواعد لاستقدام الأيدي العاملة" width="387" height="96">
    </a>
    <ul class="nav-links" id="navLinks">
      <li><a href="/">الرئيسية</a></li>
      <li><a href="/#nationalities">الجنسيات</a></li>
      <li><a href="/#why">لماذا نحن</a></li>
      <li><a href="/#faq">الأسئلة</a></li>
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
{main}
</main>

{bp.footer_html()}

<a class="wa-float" data-wa="{wa}" target="_blank" rel="noopener" aria-label="تواصل عبر واتساب">
  <svg><use href="#i-wa"/></svg><span class="wa-tip">راسلينا على واتساب</span>
</a>
<div class="mobile-bar">
  <a class="btn btn-outline" data-tel><svg><use href="#i-phone"/></svg> اتصال</a>
  <a class="btn btn-wa" data-wa="{wa}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg> واتساب</a>
</div>

<script src="/js/site.js"></script>
</body>
</html>
'''


def guide_cards(exclude=None):
    return '<nav class="guide-cards" aria-label="أدلة الاستقدام">' + "".join(
        f'<a href="{g(x["slug"])}"><b>{x["h1"]}</b><span>{x["card"]}</span></a>'
        for x in GUIDES if x["slug"] != exclude) + "</nav>"


def guide_page(x):
    url = SITE + g(x["slug"])
    heads = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', x["body"])
    toc = '<nav class="toc" aria-label="محتويات الصفحة"><b>بهالصفحة:</b><ol>' + "".join(
        f'<li><a href="#{i}">{t}</a></li>' for i, t in heads) + '<li><a href="#faq">أسئلة شائعة</a></li></ol></nav>'
    faq_html = "".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q, a in x["faq"])
    article = {"@context": "https://schema.org", "@type": "Article", "headline": x["h1"], "description": x["desc"],
               "inLanguage": "ar", "mainEntityOfPage": url, "image": SITE + "/img/office.webp",
               "datePublished": TODAY, "dateModified": TODAY, "author": ORG, "publisher": ORG}
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in x["faq"]]}
    crumbs = crumbs_ld([("الرئيسية", SITE + "/"), ("دليل الاستقدام", SITE + "/guide/"), (x["crumb"], url)])
    extra = [dict(ORG, **{"@context": "https://schema.org", "areaServed": "إربد"})] if x["slug"] == "irbid-office" else []
    main = f'''<section class="g-hero">
  <div class="container"><div class="inner">
    <nav class="crumbs" aria-label="مسار التنقل"><ol>
      <li><a href="/">الرئيسية</a></li><li><a href="/guide/">دليل الاستقدام</a></li><li aria-current="page">{x["crumb"]}</li>
    </ol></nav>
    <h1>{x["h1"]}</h1>
    <p class="lead">{x["lead"]}</p>
    <div class="hero-ctas">
      <a class="btn btn-primary" href="#booking">احجزي الآن</a>
      <a class="btn btn-wa" data-wa="{x["wa"]}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg> اسألي على واتساب</a>
    </div>
    <p class="g-meta">آخر تحديث: <time datetime="{TODAY}">{TODAY}</time> · مكتب السواعد – إربد</p>
  </div></div>
</section>

<section class="section" style="padding-top:24px">
  <div class="container prose">
    {toc}
    {x["body"]}
  </div>
</section>

<section class="section" id="faq" style="padding-top:0">
  <div class="container">
    <div class="section-head"><span class="eyebrow">أسئلة شائعة</span><h2>أسئلة بتتكرر عن هالموضوع</h2></div>
    <div class="faq">{faq_html}</div>
  </div>
</section>

{booking("ابدئي طلبك الآن")}

<section class="section">
  <div class="container">
    <div class="section-head"><span class="eyebrow">دليل الاستقدام</span><h2>أدلة ممكن تفيدك كمان</h2></div>
    {guide_cards(exclude=x["slug"])}
  </div>
</section>'''
    return shell(title=x["title"], desc=x["desc"], url=url, wa=x["wa"], main=main,
                 ld=ld_json(article, faq, crumbs, *extra))


def hub_page():
    url = SITE + "/guide/"
    title = "دليل استقدام العاملات المنزليات في الأردن | السواعد – إربد"
    desc = "دليل عملي من مكتب السواعد في إربد: خطوات الاستقدام، اختيار العاملة المناسبة، التكلفة، العقود السنوية، الكفالة والمتابعة، والحجز قبل رمضان."
    wa = "مرحبا، بدي أستفسر عن استقدام عاملة منزلية"
    coll = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "دليل الاستقدام", "url": url,
            "inLanguage": "ar", "publisher": ORG,
            "hasPart": [{"@type": "Article", "headline": x["h1"], "url": SITE + g(x["slug"])} for x in GUIDES]}
    main = f'''<section class="g-hero">
  <div class="container"><div class="inner">
    <nav class="crumbs" aria-label="مسار التنقل"><ol>
      <li><a href="/">الرئيسية</a></li><li aria-current="page">دليل الاستقدام</li>
    </ol></nav>
    <h1>دليل استقدام العاملات المنزليات</h1>
    <p class="lead">جمعنالك أهم الأسئلة اللي بتوصلنا يومياً، ورتّبناها بأدلة قصيرة وواضحة — حتى تاخدي قرارك وإنتِ مرتاحة.</p>
    <div class="hero-ctas">
      <a class="btn btn-primary" href="#booking">احجزي الآن</a>
      <a class="btn btn-wa" data-wa="{wa}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg> اسألي على واتساب</a>
    </div>
  </div></div>
</section>

<section class="section" style="padding-top:24px">
  <div class="container">
    {guide_cards()}
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="container prose">
    <h2>الجنسيات المتوفرة</h2>
    <p>لكل جنسية صفحة فيها التفاصيل والأسئلة الشائعة:</p>
    {nat_links()}
  </div>
</section>

{booking("ابدئي طلبك الآن")}'''
    return shell(title=title, desc=desc, url=url, wa=wa, main=main,
                 ld=ld_json(coll, crumbs_ld([("الرئيسية", SITE + "/"), ("دليل الاستقدام", url)])))


def main():
    bp.main()  # صفحات الجنسيات
    (ROOT / "guide").mkdir(exist_ok=True)
    (ROOT / "guide" / "index.html").write_text(hub_page(), encoding="utf-8")
    for x in GUIDES:
        d = ROOT / "guide" / x["slug"]
        d.mkdir(exist_ok=True)
        (d / "index.html").write_text(guide_page(x), encoding="utf-8")
    urls = ([(SITE + "/", "1.0")] + [(f"{SITE}/{n['slug']}/", "0.8") for n in bp.NATS]
            + [(SITE + "/guide/", "0.7")] + [(SITE + g(x["slug"]), "0.6") for x in GUIDES])
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sm += "".join(f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{TODAY}</lastmod>\n    <priority>{p}</priority>\n  </url>\n" for u, p in urls)
    sm += "</urlset>\n"
    (ROOT / "sitemap.xml").write_text(sm, encoding="utf-8")
    print("built guide hub +", len(GUIDES), "guides; sitemap has", len(urls), "urls")


if __name__ == "__main__":
    main()
