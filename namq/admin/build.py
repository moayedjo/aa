"""يبني لوحة الإدارة: admin/panel.src.html + حقول المناسبات من tools/templates-v3/catalog.py -> admin/panel.html"""
import sys, os, json
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, "../tools/templates-v3"))
import catalog
W="f8300ae4-823e-4ad6-955a-f4ffc232e7f6"; B="749dad80-a9c0-44f2-a4d8-423467ae3974"; E="9132c731-b568-423b-85dc-aba1db5338da"; P="c8e468fb-8604-4659-a7c2-b2f8621b86d0"; S="6733faad-af18-463f-86bc-8c0f38ed54d1"
N = {"wedding":("زفاف",W),"engagement":("خطوبة",W),"nikah":("عقد قران",W),"henna":("ليلة الحنّاء",W),"bridal":("حفلة العروس",W),"anniversary":("ذكرى زواج",W),
 "baby_b":("مولود",B),"baby_g":("مولودة",B),"baby_n":("مولود جديد (محايد)",B),"twins":("توأم",B),"aqiqah":("عقيقة",B),
 "eid":("تهنئة عيد",E),"eid_fitr":("عيد الفطر",E),"eid_adha":("عيد الأضحى",E),"ramadan":("رمضان",E),"iftar":("دعوة إفطار",E),"hijri":("رأس السنة الهجرية",E),"islamic":("مناسبة إسلامية",E),"hajj":("سلامة الحج",E),
 "birthday":("عيد ميلاد",P),"birthday_kids":("عيد ميلاد أطفال",P),"graduation":("تخرج",P),"success":("نجاح",P),"farewell":("حفل وداع",P),"condolence":("نعي وتعزية",P),"mother":("عيد الأم",P),"getwell":("سلامتك",P),"housewarming":("بيت جديد",P),
 "sale":("تخفيضات",S),"launch":("إطلاق منتج",S),"perfume":("عطور وعود",S),"gym":("نادي رياضي",S),"sweets":("حلويات",S),"cafe":("كافيه",S),"restaurant":("مطعم",S),"salon":("صالون تجميل",S),"realestate":("عقارات",S),"clinic":("عيادة",S)}
assert set(N) == set(catalog.K), set(N) ^ set(catalog.K)
def T(k, n, c):
    if k in ("bridal","condolence"): return n
    if k in ("baby_b","baby_g","twins"): return "إعلان " + n
    if k == "baby_n": return "إعلان مولود"
    if k in ("aqiqah","birthday","birthday_kids","farewell","housewarming") or c == W: return "دعوة " + n
    if k in ("iftar","eid"): return n
    return ("عرض " if c == S and k not in ("launch",) else "تهنئة " if k != "launch" else "") + n
J = json.dumps({k: {"n": n, "t": T(k, n, c), "c": c, "f": catalog.K[k]} for k, (n, c) in N.items()}, ensure_ascii=False, separators=(",", ":"))
src = open(os.path.join(H, "panel.src.html"), encoding="utf-8").read(); assert src.count("/*PRESETS*/null") == 1
open(os.path.join(H, "panel.html"), "w", encoding="utf-8").write(src.replace("/*PRESETS*/null", J)); print("ok", len(src) + len(J))
