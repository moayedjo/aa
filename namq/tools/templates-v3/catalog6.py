# Batch v6: 20 wedding backgrounds (Flow, Nano Banana 2.1); styles noted from design.andalusi.app wedding page, designs original
from catalog5 import K as K5
W = "wed"
ITEMS = [
 (0,  W, "v6-wedding-bouquet-satin", "دعوة زفاف · باقة فاوانيا على ساتان", "wedding"),
 (1,  W, "v6-wedding-veil-chair",    "دعوة زفاف · طرحة على كرسي مخمل", "wedding"),
 (2,  W, "v6-wedding-terrace",       "دعوة زفاف · عرسان على التراس", "wedding"),
 (3,  W, "v6-bridal-window",         "حفلة العروس · عروس عند الشباك", "bridal"),
 (4,  W, "v6-nikah-burgundy",        "دعوة عقد قران · عنابي مطرّز", "nikah"),
 (5,  W, "v6-wedding-navy-gold",     "دعوة زفاف · كحلي وزخرفة ذهبية", "wedding"),
 (6,  W, "v6-photo-emerald-arch",    "دعوة زفاف بصورتكم · قوس ذهبي زمردي", "wedding_photo"),
 (7,  W, "v6-wedding-goldline-bride","دعوة زفاف · عروس بخطوط ذهبية", "wedding"),
 (8,  W, "v6-photo-blush-circle",    "دعوة زفاف بصورتكم · إطار ورد دائري", "wedding_photo"),
 (9,  W, "v6-wedding-walk-watercolor","دعوة زفاف · بشت وطرحة بالألوان المائية", "wedding"),
 (10, W, "v6-engagement-rose-arch",  "دعوة خطوبة · قوس ورد", "engagement"),
 (11, W, "v6-engagement-ring-hands", "دعوة خطوبة · لبس المحبس", "engagement"),
 (12, W, "v6-newspaper-coffee",      "دعوة زفاف · جريدة وقهوة", "newspaper"),
 (13, W, "v6-wedding-black-crystal", "دعوة زفاف · أسود وكريستال", "wedding"),
 (14, W, "v6-wedding-red-curtains",  "دعوة زفاف · ستائر حمراء وإطار ذهبي", "wedding"),
 (15, W, "v6-photo-lace-oval",       "دعوة زفاف بصورتكم · إطار دانتيل", "wedding_photo"),
 (16, W, "v6-photo-gold-oval",       "دعوة زفاف بصورتكم · إطار ذهبي وورد", "wedding_photo"),
 (17, W, "v6-nikah-relief-couple",   "دعوة عقد قران · عرسان بارز", "nikah"),
 (18, W, "v6-newspaper-page",        "دعوة زفاف · صفحة جريدة", "newspaper"),
 (19, W, "v6-wedding-gown-window",   "دعوة زفاف · فستان عند الشباك", "wedding"),
]
L = lambda kid, lab, txt, f, w, s, r, q=0: (kid, lab, txt, f, w, s, r, q)
K = dict(K5)
K.update({
 "wedding_photo": [L("kicker","السطر الافتتاحي","بكل الحب والفرح ندعوكم لحفل زفاف","Tajawal",500,44,"b"), L("names","اسما العروسين","أحمد و سارة","Aref Ruqaa",700,130,"h",1), L("date","اليوم والتاريخ","الخميس ١٥ أبريل ٢٠٢٧ · الثامنة مساءً","Tajawal",700,44,"b",1), L("venue","المكان","قاعة الماسة — أبوظبي","Tajawal",500,42,"b",1), L("closing","العبارة الختامية","حضوركم يكمل فرحتنا","Aref Ruqaa",400,54,"a")],
 "newspaper": [L("kicker","السطر الافتتاحي","خبر سعيد · العدد الأجمل","Tajawal",700,42,"a"), L("title","العنوان","حدث كبير: زفاف أحمد وسارة","Aref Ruqaa",700,96,"h",1), L("body","الخبر","بكل الحب يسعدنا دعوتكم لمشاركتنا فرحة العمر","Amiri",400,48,"b"), L("date","اليوم والتاريخ","الخميس ١٥ أبريل ٢٠٢٧","Tajawal",700,46,"b",1), L("venue","المكان","قاعة الماسة — أبوظبي","Tajawal",500,42,"b",1)],
})
# photo frame over the empty frame drawn in the background, and the text band under it
PHOTO = {
 "v6-photo-emerald-arch": {"x": 540, "y": 640, "w": 480, "h": 680, "round": False},
 "v6-photo-blush-circle": {"x": 540, "y": 560, "w": 640, "h": 640, "round": True},
 "v6-photo-lace-oval":    {"x": 535, "y": 590, "w": 420, "h": 620, "round": True},
 "v6-photo-gold-oval":    {"x": 550, "y": 620, "w": 500, "h": 680, "round": True},
}
BAND = {"v6-bridal-window": (130, 760), "v6-engagement-rose-arch": (150, 1060), "v6-nikah-relief-couple": (130, 880), "v6-photo-emerald-arch": (1110, 1800), "v6-photo-blush-circle": (960, 1700), "v6-photo-lace-oval": (1160, 1760), "v6-photo-gold-oval": (1120, 1680)}
OVR = {}
