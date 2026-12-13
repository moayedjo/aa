import json, sys, io, cairosvg
from PIL import Image, ImageDraw, ImageFont
F = "/home/claude/nb/fonts/"
FONT = {("Tajawal",400):"Tajawal-Regular.ttf",("Tajawal",500):"Tajawal-Medium.ttf",("Tajawal",700):"Tajawal-Bold.ttf",("Aref Ruqaa",400):"ArefRuqaa-Regular.ttf",("Aref Ruqaa",700):"ArefRuqaa-Bold.ttf",("Amiri",400):"Amiri-Regular.ttf",("Amiri",700):"Amiri-Regular.ttf",("Reem Kufi",400):"ReemKufi[wght].ttf",("Reem Kufi",700):"ReemKufi[wght].ttf"}
cache = {}
def font(fam, w, size):
    k = (fam, w, size)
    if k not in cache:
        f = ImageFont.truetype(F + FONT[(fam, w)], size, layout_engine=ImageFont.Layout.RAQM)
        if fam == "Reem Kufi":
            try: f.set_variation_by_axes([w])
            except Exception: pass
        cache[k] = f
    return cache[k]
def tl(d, s, f): return d.textlength(s, font=f, direction="rtl", language="ar")
def wrap(d, text, f, maxw):
    out = []
    for para in text.split("\n"):
        line = ""
        for w in [x for x in para.split() if x]:
            t = (line + " " + w) if line else w
            if line and tl(d, t, f) > maxw: out.append(line); line = w
            else: line = t
        out.append(line)
    return out
only = sys.argv[1].split(",") if len(sys.argv) > 1 else None
for dd in json.load(open("out/defs.json")):
    k = dd["key"]
    if only and k not in only: continue
    W, H = dd.get("w", 1080), dd.get("h", 1920)
    png = cairosvg.svg2png(url=f"out/{k}.svg", output_width=W, output_height=H)
    im = Image.open(io.BytesIO(png)).convert("RGB"); im.save(f"out/{k}.jpg", quality=90, optimize=True, progressive=True)
    d = ImageDraw.Draw(im, "RGBA"); notes = []
    for e in dd["els"]:
        if e["type"] == "image":
            fr = e["frame"]; x0, y0, x1, y1 = fr["x"]-fr["w"]/2, fr["y"]-fr["h"]/2, fr["x"]+fr["w"]/2, fr["y"]+fr["h"]/2
            if fr.get("round"):
                r = min(fr["w"], fr["h"])/2; d.ellipse([fr["x"]-r, fr["y"]-r, fr["x"]+r, fr["y"]+r], fill=(255,255,255,60), outline=(255,255,255,200), width=4)
            else: d.rounded_rectangle([x0, y0, x1, y1], 24, fill=(255,255,255,60), outline=(255,255,255,200), width=4)
            lab = "شعارك" if e.get("kind") == "logo" else "صورتك"; f = font("Tajawal", 700, 44)
            d.text((fr["x"], fr["y"]), lab, font=f, fill=(255,255,255,235), anchor="mm", direction="rtl", language="ar"); continue
        size = e["size"]; mn = max(18, round(e["size"]*.45))
        while True:
            f = font(e["font"], e["weight"], size); lines = wrap(d, e["text"], f, e["box"]["w"]); lh = size*1.4; h = len(lines)*lh
            wide = any(tl(d, l, f) > e["box"]["w"]+1 for l in lines)
            if (h <= e["box"]["h"] and not wide) or size <= mn: break
            size = max(mn, size-2)
        if size != e["size"]: notes.append(f"{e['id']}:{e['size']}->{size}")
        y = e["y"] - h/2 + lh/2
        for l in lines:
            d.text((e["x"], y), l, font=f, fill=e["color"], anchor="mm", direction="rtl", language="ar"); y += lh
    im.save(f"out/{k}-preview.jpg", quality=90)
    im.resize((W//2, H//2), Image.LANCZOS).save(f"out/{k}-thumb.jpg", quality=86, optimize=True, progressive=True)
    print(k, "ok", " ".join(notes))
