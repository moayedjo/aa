"""صور Flow الأصلية -> خلفيات ستوري 1080x1920 وبوست 1080x1350. الاستخدام: python3 backgrounds.py <مجلد الصور>"""
import sys,os,glob
from PIL import Image,ImageDraw,ImageFilter,ImageChops,ImageOps
src=sys.argv[1]; out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/templates/v8/')
N={'Eid_gifts':('v8-eid-kids-gift',1920),'Laylat':('v8-laylat-alqadr',1920),'Ramadan_daily':('v8-ramadan-imsakiya',1920),'Ramadan_shop':('v8-ramadan-shop-offer',1920),
'Mixed_grill':('v8-restaurant-grill',1350),'Iced_coffee':('v8-cafe-terracotta',1350),'Limestone':('v8-realestate-villa',1350),'Stethoscope':('v8-clinic-teal',1350),'Orange_office':('v8-hiring-chair',1350),'Shopping_bags':('v8-sale-coral',1350),'Beauty_salon':('v8-salon-blush',1350)}
# تهدئة منطقة النص فقط ليبقى الكلام مقروءًا
TONE={'v8-cafe-terracotta':((40,20,1040,900),(150,135,130)),'v8-sale-coral':((110,20,970,960),(180,115,122))}
for k,(n,h) in N.items():
    m=ImageOps.fit(Image.open(glob.glob(os.path.join(src,k+'*'))[0]).convert('RGB'),(1080,h),Image.LANCZOS)
    if n in TONE:
        box,col=TONE[n]; g=Image.new('L',m.size,0); ImageDraw.Draw(g).ellipse(box,fill=255)
        m=Image.composite(ImageChops.multiply(m,Image.new('RGB',m.size,col)),m,g.filter(ImageFilter.GaussianBlur(90)))
    m.save(out+n+'.jpg',quality=90,optimize=True,progressive=True)
