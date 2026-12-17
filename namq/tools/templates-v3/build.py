"""Build Namq v3 templates: bg 1080x1920, editor definition, text preview, 540x960 thumb.
usage: python3 build.py <src_dir_with_72_jpgs> <out_dir> [key,key]"""
import sys, os, glob, json, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
import importlib; _m = importlib.import_module(os.environ.get("CATALOG", "catalog")); ITEMS, K = _m.ITEMS, _m.K

SRC, OUT = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
FILES = sorted(glob.glob(os.path.join(SRC, "*.jpg")))
assert max(i[0] for i in ITEMS) < len(FILES), len(FILES)
FD = "/home/claude/nb/fonts/"
FONT = {("Tajawal",400):"Tajawal-Regular.ttf",("Tajawal",500):"Tajawal-Medium.ttf",("Tajawal",700):"Tajawal-Bold.ttf",
        ("Aref Ruqaa",400):"ArefRuqaa-Regular.ttf",("Aref Ruqaa",700):"ArefRuqaa-Bold.ttf",
        ("Amiri",400):"Amiri-Regular.ttf",("Amiri",700):"Amiri-Regular.ttf",
        ("Reem Kufi",400):"ReemKufi[wght].ttf",("Reem Kufi",700):"ReemKufi[wght].ttf"}
_c = {}
def font(fam, w, size):
    k = (fam, w, size)
    if k not in _c:
        f = ImageFont.truetype(FD + FONT[(fam, w)], size, layout_engine=ImageFont.Layout.RAQM)
        if fam == "Reem Kufi":
            try: f.set_variation_by_axes([w])
            except Exception: pass
        _c[k] = f
    return _c[k]
def tl(d, s, f): return d.textlength(s, font=f, direction="rtl", language="ar")
def wrap(d, text, f, maxw):
    out = []
    for para in text.split("\n"):
        line = ""
        for w in para.split():
            t = (line + " " + w) if line else w
            if line and tl(d, t, f) > maxw: out.append(line); line = w
            else: line = t
        out.append(line)
    return out

def lum(rgb):
    c = np.asarray(rgb, float) / 255
    c = np.where(c <= .03928, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    return .2126 * c[..., 0] + .7152 * c[..., 1] + .0722 * c[..., 2]
def contrast(a, b):
    la, lb = lum(a), lum(b); return (max(la, lb) + .05) / (min(la, lb) + .05)
def hexc(c): return "#%02X%02X%02X" % tuple(int(round(x)) for x in c)
def push(c, bg, target, dark):
    """scale colour toward black/white until it meets target contrast with bg"""
    c = np.array(c, float)
    for _ in range(60):
        if contrast(c, bg) >= target: break
        c = c * 0.93 if dark else c + (255 - c) * 0.08
    return c

def analyse(im):
    a = np.asarray(im.resize((270, 480)), float)
    g = a.mean(2)
    # detail per row in the central column (x 25%..75%)
    cx = g[:, 70:200]
    det = np.abs(np.diff(cx, axis=1)).mean(1) + np.abs(np.diff(cx, axis=0, append=cx[-1:])).mean(1)
    det = np.convolve(det, np.ones(9) / 9, "same")
    calm = det < max(3.0, np.percentile(det[60:420], 35) * 1.6)
    best, cur, start = (0, 0), 0, 0
    for y in range(40, 440):
        if calm[y]:
            if cur == 0: start = y
            cur += 1
            if cur > best[1] - best[0]: best = (start, y + 1)
        else: cur = 0
    y0, y1 = best[0] * 4, best[1] * 4
    if y1 - y0 < 800:  # fall back to the middle
        y0, y1 = 520, 1400
    y0, y1 = max(y0, 300) + 40, min(y1, 1700) - 40
    centre = a[int(y0/4):int(y1/4), 80:190].reshape(-1, 3)
    bg = np.median(centre, 0)
    # accent: saturated mid-tone pixels anywhere
    flat = a.reshape(-1, 3) / 255
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in flat[::7]])
    m = (hsv[:, 1] > .28) & (hsv[:, 2] > .25) & (hsv[:, 2] < .95)
    acc = (flat[::7][m].mean(0) * 255) if m.sum() > 40 else np.array([176, 140, 70])
    return y0, y1, bg, acc

def palette(bg, acc):
    dark = lum(bg) < .3
    if dark:
        body = np.array([246, 240, 226]); body = push(body, bg, 7, False)
        gold = np.array([236, 205, 140])
        head = push((acc * .3 + gold * .7), bg, 4.5, False)
        accent = push(gold, bg, 4.5, False)
    else:
        body = push(np.array([74, 62, 52]) * .7 + acc * .3, bg, 7, True)
        head = push(acc, bg, 4.5, True)
        accent = push(acc * .8 + np.array([90, 70, 40]) * .2, bg, 4.5, True)
    return dark, {"h": hexc(head), "a": hexc(accent), "b": hexc(body)}

def layout(spec, y0, y1, cols, d):
    els, blocks = [], []
    for s in spec:
        if len(s) == 3:
            kind = s[2]
            if kind == "img": blocks.append(("img", s, 340))
            elif kind == "imgmov": blocks.append(("imgmov", s, 300))
            else: blocks.append(("logo", s, 110))
        else:
            blocks.append(("t", s, None))
    boxw = 700
    def heights(scale):
        hs = []
        for b in blocks:
            if b[0] != "t": hs.append(b[2] * min(1, scale + .1)); continue
            _id, lab, text, fam, w, size, role, req = b[1]
            sz = max(28, int(size * scale)); f = font(fam, w, sz)
            n = len(wrap(d, text, f, boxw)); hs.append(n * sz * 1.4)
        return hs
    gap = 34; scale = 1.0
    while True:
        hs = heights(scale); tot = sum(hs) + gap * (len(hs) - 1)
        if tot <= (y1 - y0) or scale <= .66: break
        scale -= .04
    y = (y0 + y1) / 2 - tot / 2
    for b, h in zip(blocks, hs):
        cy = round(y + h / 2)
        if b[0] == "t":
            _id, lab, text, fam, w, size, role, req = b[1]
            sz = max(28, int(size * scale))
            els.append({"id": _id, "type": "text", "label": lab, "text": text, "font": fam, "weight": w, "size": sz,
                        "color": cols[role], "align": "center", "x": 540, "y": cy,
                        "box": {"w": boxw, "h": round(max(h, sz * 1.4) + 20)}, "required": bool(req)})
        else:
            _id, lab, kind = b[1]; side = round(h)
            if kind == "img":
                fr = {"x": 540, "y": cy, "w": side, "h": side, "round": True}; e = {"movable": False}
            elif kind == "imgmov":
                fr = {"x": 540, "y": cy, "w": round(side * 1.35), "h": side, "round": False}; e = {"movable": True}
            else:
                fr = {"x": 540, "y": cy, "w": 260, "h": 110, "round": False}; e = {"movable": True, "kind": "logo"}
            els.append({"id": _id, "type": "image", "label": lab, "frame": fr, "resizable": True, "required": False, **e})
        y += h + gap
    return els, scale

def render(im, els):
    d = ImageDraw.Draw(im, "RGBA")
    for e in els:
        if e["type"] == "image":
            fr = e["frame"]; x0, y0, x1, y1 = fr["x"]-fr["w"]/2, fr["y"]-fr["h"]/2, fr["x"]+fr["w"]/2, fr["y"]+fr["h"]/2
            if fr.get("round"): d.ellipse([x0, y0, x1, y1], fill=(255,255,255,70), outline=(255,255,255,210), width=4)
            else: d.rounded_rectangle([x0, y0, x1, y1], 22, fill=(255,255,255,70), outline=(255,255,255,210), width=4)
            lab = "شعارك" if e.get("kind") == "logo" else "صورتك"
            d.text((fr["x"], fr["y"]), lab, font=font("Tajawal", 700, 40), fill=(90,80,70,230), anchor="mm", direction="rtl", language="ar")
            continue
        f = font(e["font"], e["weight"], e["size"]); lines = wrap(d, e["text"], f, e["box"]["w"])
        lh = e["size"] * 1.4; y = e["y"] - len(lines) * lh / 2 + lh / 2
        for l in lines:
            d.text((e["x"], y), l, font=f, fill=e["color"], anchor="mm", direction="rtl", language="ar"); y += lh
    return im

report = []
for idx, cat, key, title, kind in ITEMS:
    if ONLY and key not in ONLY: continue
    im = Image.open(FILES[idx]).convert("RGB").resize((1080, 1920), Image.LANCZOS)
    im.save(f"{OUT}/{key}.jpg", quality=86, optimize=True, progressive=True)
    y0, y1, bg, acc = analyse(im)
    band = getattr(_m, "BAND", {}).get(key)
    if band:
        y0, y1 = band
        a = np.asarray(im.resize((270, 480)), float); bg = np.median(a[int(y0/4):int(y1/4), 80:190].reshape(-1, 3), 0)
    dark, cols = palette(bg, acc)
    d = ImageDraw.Draw(im)
    els, scale = layout(K[kind], y0, y1, cols, d)
    ov = getattr(_m, "OVR", {}).get(key)
    if ov:
        for e in els:
            if e["type"] == "text":
                e["x"], e["box"]["w"], e["y"] = ov[0], ov[1], e["y"] + ov[2]
                if len(ov) > 3:
                    e["size"] = round(e["size"] * ov[3]); e["y"] = round(ov[2] + (y0 + y1) / 2 + (e["y"] - ov[2] - (y0 + y1) / 2) * ov[3])
            else: e["frame"]["x"], e["frame"]["y"] = ov[0], e["frame"]["y"] + ov[2]
    ph = getattr(_m, "PHOTO", {}).get(key)
    if ph:
        els.insert(0, {"id": "photo", "type": "image", "label": "صورة العرسان", "frame": dict(ph), "resizable": True, "required": False, "movable": False})
    fonts = ["Aref Ruqaa", "Amiri", "Reem Kufi", "Tajawal"]
    defn = {"name": title, "kind": "static", "w": 1080, "h": 1920, "fonts": fonts, "customFonts": [],
            "bgUrl": "", "newText": {"in": 0.5, "out": 99}, "elements": els}
    json.dump({"idx": idx, "cat": cat, "key": key, "title": title, "kind": kind, "def": defn},
              open(f"{OUT}/{key}.json", "w"), ensure_ascii=False)
    pv = render(im.copy(), els)
    pv.save(f"{OUT}/{key}-preview.jpg", quality=88)
    pv.resize((540, 960), Image.LANCZOS).save(f"{OUT}/{key}-thumb.jpg", quality=86, optimize=True, progressive=True)
    report.append(f"{idx:2d} {key:26s} band {y0}-{y1} {'dark ' if dark else 'light'} scale {scale:.2f} {cols}")
print("\n".join(report))
