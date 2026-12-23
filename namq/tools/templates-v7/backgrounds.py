"""صور Flow الأصلية -> خلفيات 1080x1920. الاستخدام: python3 backgrounds.py <مجلد الصور>"""
import sys,os
from PIL import Image,ImageDraw,ImageFilter,ImageChops
src=sys.argv[1]; out=os.path.join(os.path.dirname(__file__),'../../assets/templates/v7/')
N=dict(envelope='v7-wedding-olive-envelope',velvet='v7-nikah-velvet-arch',henna='v7-henna-arch',satin='v7-wedding-satin-doors',papercut='v7-ramadan-papercut',iftar='v7-iftar-linen',iftar2='v7-ramadan-dates-coffee',window='v7-ramadan-window',eid='v7-eid-maamoul',opening='v7-opening-emerald',bear='v7-newborn-moon-bear',scrap='v7-memories-polaroid',news='v7-wedding-newspaper-photo')
TONE=dict(henna=((300,430,790,1350),(135,115,110),1),iftar2=((60,430,1020,1330),(95,88,78),1),iftar=((60,380,1020,1480),(60,56,50),1))
def patch(m,box,dx,dy):
    x0,y0,x1,y1=box; f=5
    p=m.crop((x0+dx-f,y0+dy-f,x1+dx+f,y1+dy+f)); k=Image.new('L',p.size,0)
    ImageDraw.Draw(k).rectangle((f,f,p.width-f,p.height-f),fill=255); m.paste(p,(x0-f,y0-f),k.filter(ImageFilter.GaussianBlur(2.5)))
for k,n in N.items():
    m=Image.open(os.path.join(src,'f_'+k+'.png')).convert('RGB').resize((1080,1920),Image.LANCZOS)
    if k=='news':  # إزالة الفواصل التي تمر تحت النص في العمود الأوسط
        patch(m,(455,428,625,450),0,34)
        for y in(1534,1687): patch(m,(545,y-12,772,y+12),0,40)
        for a,b in((424,762),(1180,1448),(1476,1832)): patch(m,(531,a,550,b),30,0)
    if k=='scrap':  # مساحة الصورة المائلة تصبح بلون الورقة، والصورة توضع مستقيمة فوقها
        g=Image.new('L',m.size,0); ImageDraw.Draw(g).polygon([(204,254),(836,220),(870,873),(237,908)],fill=255)
        m.paste(m.crop((300,925,800,985)).resize((1080,1920)).filter(ImageFilter.GaussianBlur(20)),(0,0),g.filter(ImageFilter.GaussianBlur(1.5)))
    if k in TONE:  # تهدئة منطقة النص فقط ليبقى الكلام مقروءًا
        box,col,op=TONE[k]; g=Image.new('L',m.size,0); ImageDraw.Draw(g).ellipse(box,fill=int(255*op))
        c=Image.new('RGB',m.size,col); mode=ImageChops.multiply if k=='henna' else ImageChops.screen
        m=Image.composite(mode(m,c),m,g.filter(ImageFilter.GaussianBlur(70)))
    m.save(out+n+'.jpg',quality=90,optimize=True,progressive=True)
