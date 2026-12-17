import json,glob,os,sys
sys.path.insert(0,'.')
from catalog import ITEMS
CAT={"wed":"f8300ae4-823e-4ad6-955a-f4ffc232e7f6","baby":"749dad80-a9c0-44f2-a4d8-423467ae3974","eid":"9132c731-b568-423b-85dc-aba1db5338da","personal":"c8e468fb-8604-4659-a7c2-b2f8621b86d0","social":"6733faad-af18-463f-86bc-8c0f38ed54d1"}
D="../../assets/templates/v3/"
out=[]
for idx,cat,key,title,kind in ITEMS:
    j=json.load(open(D+key+".json"))
    labels=[e["label"] for e in j["def"]["elements"]]
    style=title.split(" · ")[1]
    desc=f"{title.split(' · ')[0]} بتصميم «{style}» بمقاس ستوري 1080×1920. عدّل بنفسك: "+"، ".join(labels)+"."
    out.append({"key":key,"cat":CAT[cat],"title":title,"name":f"{title} — ستوري 1080×1920","desc":desc,"def":j["def"]})
for o in out: assert len(o["name"])<=80,o["name"]
json.dump(out,open(D+"bundle.txt","w"),ensure_ascii=False,separators=(",",":"))
print(len(out), os.path.getsize(D+"bundle.txt")); print(out[0]["desc"])
