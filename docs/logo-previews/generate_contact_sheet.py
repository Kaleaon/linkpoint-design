#!/usr/bin/env python3
"""Generate theme contact sheets for the Linkpoint logo.

Renders the logo's STATIC frame (t=0: aligned, closed octahedron) with the
same geometry math as LinkpointCanvasLogo.tsx, once per theme, over the
theme's own background, with a swatch row of the eight logo colour roles
plus key contrast ratios. Pure PIL port for preview purposes — the canvas
component remains the canonical implementation (see ../linkpoint-logo-spec.md).

Usage: python3 generate_contact_sheet.py
Inputs: logo-themes.json (snapshot of EVERY theme representation in
linkpoint-design + Ktheme, mapped onto the logo's nine roles by
logo-verify/collect-themes.mjs).
Outputs: logo-themes-contact-sheet.png (Ktheme JSON themes),
         logo-palettes-contact-sheet.png (mockup palettes + legacy set).
The static frame includes the 2026-11-28 enhancement layer as it appears
at t=0: aura, 3-stop faces with bg separation halo, core halo rings,
inner jewel, ring node dots.
"""
import json, math, pathlib
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).parent
THEMES_SNAPSHOT = HERE/'logo-themes.json'

def hx(c):
    c = str(c).strip().lstrip('#')
    if len(c) == 3: c = ''.join(ch*2 for ch in c)
    if len(c) == 8: c = c[:6]
    return tuple(int(c[i:i+2], 16) for i in (0, 2, 4))
def lum(c):
    def f(v):
        v /= 255
        return v/12.92 if v <= 0.03928 else ((v+0.055)/1.055)**2.4
    r, g, b = hx(c)
    return 0.2126*f(r) + 0.7152*f(g) + 0.0722*f(b)
def ratio(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb)+0.05)/(min(la, lb)+0.05)
def mix(a, b, t):
    ca, cb = hx(a), hx(b)
    return tuple(round(ca[i]+(cb[i]-ca[i])*t) for i in range(3))

def shade(col, t):
    target = 255 if t >= 0 else 0
    k = abs(t)
    return tuple(round(c + (target - c) * k) for c in col)

def gradient_polygon(size, p1, p2, colA, colB, poly):
    """RGBA image of `poly` filled with the enhanced 3-stop gradient:
    apex lightened toward white -> colA at 0.45 -> colB at the base edge."""
    img = Image.new('RGBA', size, (0, 0, 0, 0))
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).polygon(poly, fill=255)
    grad = Image.new('RGBA', size, (0, 0, 0, 0))
    px = grad.load()
    dx, dy = p2[0]-p1[0], p2[1]-p1[1]
    denom = dx*dx + dy*dy or 1
    xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
    for y in range(max(0, int(min(ys))), min(size[1], int(max(ys))+1)):
        for x in range(max(0, int(min(xs))), min(size[0], int(max(xs))+1)):
            if mask.getpixel((x, y)):
                t = max(0.0, min(1.0, ((x-p1[0])*dx + (y-p1[1])*dy)/denom))
                if t < 0.45:
                    la = shade(colA, 0.38); u = t/0.45
                    px[x, y] = tuple(round(la[i]+(colA[i]-la[i])*u) for i in range(3)) + (255,)
                else:
                    u = (t-0.45)/0.55
                    px[x, y] = tuple(round(colA[i]+(colB[i]-colA[i])*u) for i in range(3)) + (255,)
    return grad

def draw_static_logo(V, scale=1.0, tid=''):
    """The logo static frame on a transparent 512x580 canvas, PIL port."""
    W, H = 512, 580
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, 'RGBA')
    def A(colour, a): return hx(colour) + (round(a*255),)
    motes = []
    for i in range(12):
        motes.append(dict(off=(i/12)*math.pi*2, rx=190 if i % 2 == 0 else 210,
                          ry=76 if i % 2 == 0 else 84, size=3 if i % 3 == 0 else 2,
                          col=V['pri'] if i % 3 == 0 else V['sec2']))
    def ellipse_half(rx, ry, stroke, width, alpha, top, dash=None):
        bbox = [256-rx, 256-ry, 256+rx, 256+ry]
        start, end = (180, 360) if top else (0, 180)
        if dash:
            a = start
            while a < end:
                seg = 5 if ((a-start)//5) % 3 != 2 else 0
                if seg: d.arc(bbox, a, min(a+5, end), fill=A(stroke, alpha), width=width)
                a += 5
        else:
            d.arc(bbox, start, end, fill=A(stroke, alpha), width=width)
    def polyline(pts, stroke, width, alpha, dash=None):
        if dash:
            for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
                length = math.hypot(x2-x1, y2-y1)
                n = int(length//2)
                for i in range(n):
                    if (i*2) % (dash[0]+dash[1]) < dash[0]:
                        t0, t1 = i/n, (i+0.9)/n
                        d.line([x1+(x2-x1)*t0, y1+(y2-y1)*t0, x1+(x2-x1)*t1, y1+(y2-y1)*t1],
                               fill=A(stroke, alpha), width=width)
        else:
            d.line(pts, fill=A(stroke, alpha), width=width, joint='curve')
    # enhancement z0: ambient aura (t=0: charge 0, open 0 -> pri @ 0.10)
    for r in range(245, 8, -3):
        a = 0.10 * (1 - r/245) ** 1.6
        d.ellipse([256-r, 256-r, 256+r, 256+r], fill=A(V['pri'], a))
    # LCARS Sweep frame (mirrors the canvas core exactly) for lcars themes:
    # flat opaque segments, square corners, end-cap rounding on bars only,
    # every segment labelled with a real screen name, condensed face
    # (Noto Sans Condensed Bold stands in for Antonio in this port).
    if 'lcars' in tid:
        from PIL import ImageFont as _IF
        def cfont(sz):
            return _IF.truetype('/usr/share/fonts/truetype/noto/NotoSans-CondensedBold.ttf', sz)
        def vlabel(text, cx, cy, sz=13):
            tl = Image.new('RGBA', (90, 20), (0, 0, 0, 0))
            td = ImageDraw.Draw(tl)
            td.text((45, 10), text, font=cfont(sz), fill=A(V['bg'], 1), anchor='mm')
            tl = tl.rotate(90, expand=True)
            img.alpha_composite(tl, (round(cx - tl.width / 2), round(cy - tl.height / 2)))
        seg_cols = [V['pri'], V['sec2'], V['sec'], V['priC'], V['sec2'], V['pri'], V['sec']]
        seg_h = [54, 30, 84, 44, 70, 36, 69]
        seg_names = ['3D VIEW', 'MAP', 'INVENTORY', 'RADAR', 'FRIENDS', 'CHAT', 'SETTINGS']
        sy = 43
        for i, hh in enumerate(seg_h):
            d.rectangle([10, sy, 40, sy + hh], fill=A(seg_cols[i], 1))
            vlabel(seg_names[i], 25, sy + hh / 2)
            sy += hh + 4
        # Elbows to the Sweep standard: band between a quarter ELLIPSE
        # (outer radii inner+rail x inner+bar) and a quarter CIRCLE
        # (inner radius), one centre — outer pieslice, then the inner
        # circle cut back out in bg.
        d.pieslice([10, 10, 98, 68], 180, 270, fill=A(V['pri'], 1))
        d.pieslice([40, 25, 68, 53], 180, 270, fill=A(V['bg'], 1))
        d.pieslice([10, 429, 98, 487], 90, 180, fill=A(V['sec2'], 1))
        d.pieslice([40, 444, 68, 472], 90, 180, fill=A(V['bg'], 1))
        def bar(y, col):
            d.rectangle([40, y, 495, y + 15], fill=A(col, 1))
            d.ellipse([487, y, 502, y + 15], fill=A(col, 1))
        bar(10, V['pri'])
        d.rectangle([318, 10, 436, 25], fill=A(V['sec2'], 1))
        d.text((54, 12), 'LINKPOINT', font=cfont(15), fill=A(V['bg'], 1))
        d.text((377, 12), 'LOGIN', font=cfont(13), fill=A(V['bg'], 1), anchor='ma')
        bar(472, V['sec2'])
        d.rectangle([40, 472, 158, 487], fill=A(V['pri'], 1))
        d.text((99, 474), 'CHAT', font=cfont(13), fill=A(V['bg'], 1), anchor='ma')
        d.text((170, 474), 'SECONDLIFE COMMUNICATOR', font=cfont(13), fill=A(V['bg'], 1))
        d.rectangle([478, 118, 502, 172], fill=A(V['sec2'], 1))
        vlabel('SEARCH', 490, 145, 12)
        d.rectangle([478, 330, 502, 384], fill=A(V['pri'], 1))
        vlabel('PROFILE', 490, 357, 12)
    # far motes
    for m in motes:
        x = 256 + m['rx']*math.cos(m['off']); y = 256 + m['ry']*math.sin(m['off'])
        if y < 256:
            a = max(0.1, (y-(256-m['ry']))/m['ry'])*0.6
            d.ellipse([x-m['size'], y-m['size'], x+m['size'], y+m['size']], fill=A(m['col'], a))
    # far ring
    polyline([(106, 256), (256, 190), (406, 256)], V['outv'], 2, 0.6)
    polyline([(82, 256), (256, 180), (430, 256)], V['outv'], 2, 0.6)
    polyline([(256, 20), (256, 492)], V['outv'], 2, 0.6, dash=[4, 6])
    polyline([(22, 256), (490, 256)], V['outv'], 2, 0.6, dash=[4, 6])
    ellipse_half(190, 76, V['sec2'], 2, 0.16, True, dash=[4, 12])
    ellipse_half(210, 84, V['outv'], 1, 0.55, True)
    # pyramids at rotation 0, gap 0
    def base_verts(angle):
        return [(256 + 150*math.cos(angle + i*math.pi/2), 256 + 66*math.sin(angle + i*math.pi/2)) for i in range(4)]
    pal_top = [(V['sec2'], V['sec']), (V['pri'], V['priC']), (V['priC'], V['surf']), (V['sec'], V['surf'])]
    pal_bot = [(V['sec'], V['surf']), (V['pri'], V['sec2']), (V['sec2'], V['priC']), (V['surf'], V['sec'])]
    for is_top in (False, True):
        apex = (256, 256 + (-165 if is_top else 165))
        verts = base_verts(0)
        d.polygon(verts, fill=A(V['surf'], 1), outline=A(V['pri'] if is_top else V['sec'], 0.6), width=2)
        pal = pal_top if is_top else pal_bot
        for i in range(4):
            v1, v2 = verts[i], verts[(i+1) % 4]
            cross = ((v1[0]-apex[0])*(v2[1]-apex[1]) - (v1[1]-apex[1])*(v2[0]-apex[0])) if is_top else \
                    ((v2[0]-apex[0])*(v1[1]-apex[1]) - (v2[1]-apex[1])*(v1[0]-apex[0]))
            if cross > 0:
                face = [apex, v1, v2] if is_top else [apex, v2, v1]
                mid = ((v1[0]+v2[0])/2, (v1[1]+v2[1])/2)
                g = gradient_polygon((W, H), apex, mid, hx(pal[i][0]), hx(pal[i][1]), face)
                img.alpha_composite(g)
                d = ImageDraw.Draw(img, 'RGBA')
                d.polygon(face, outline=A(V['bg'], 0.5), width=4)
                d.polygon(face, outline=A(V['ink'], 1), width=2)
    # core (scale 1, opacity 0.8 at rest)
    core = Image.new('RGBA', (90, 90), (0, 0, 0, 0))
    cp = core.load()
    for y in range(90):
        for x in range(90):
            r = math.hypot(x-45, y-45)/45
            if r <= 1:
                if r < 0.35: col = mix('#FFFFFF', V['pri'], r/0.35)
                else: col = mix(V['pri'], V['sec'], (r-0.35)/0.65)
                cp[x, y] = col + (round(255*0.8*(1-r*0.35)),)
    img.alpha_composite(core, (256-45, 256-45))
    d = ImageDraw.Draw(img, 'RGBA')
    # enhancement: core halo rings (t=0 dash offsets)
    for rr, col, al, dash in ((57, V['pri'], 0.4, (3, 9)), (68, V['sec2'], 0.26, (12, 18))):
        a = 0
        while a < 360:
            seg = math.radians(dash[0]/(dash[0]+dash[1])*360/ (360/ (2*math.pi*rr) * (dash[0]+dash[1])) ) if False else None
            a += 1
            break
        # simpler: step around the circle in dash-length arc increments
        circ = 2*math.pi*rr
        pos = 0.0
        while pos < circ:
            a0 = pos/circ*360; a1 = (pos+dash[0])/circ*360
            d.arc([256-rr, 256-rr, 256+rr, 256+rr], a0, a1, fill=A(col, al), width=2)
            pos += dash[0]+dash[1]
    d.polygon([(242, 256), (256, 242), (270, 256), (256, 270)], fill=A(V['ink'], 0.8), outline=A(V['bg'], 0.55), width=1)
    d.polygon([(250.5, 256), (256, 250.5), (261.5, 256), (256, 261.5)], fill=A(V['pri'], 0.8))
    # near motes
    for m in motes:
        x = 256 + m['rx']*math.cos(m['off']); y = 256 + m['ry']*math.sin(m['off'])
        if y >= 256:
            a = max(0.4, (y-256)/m['ry'])
            r = m['size'] + a*1.5
            d.ellipse([x-r, y-r, x+r, y+r], fill=A(m['col'], a))
    # near ring
    ellipse_half(190, 76, V['sec2'], 2, 0.38, False, dash=[4, 12])
    ellipse_half(210, 84, V['outv'], 1, 1.0, False)
    polyline([(406, 256), (256, 322), (106, 256)], V['outv'], 2, 0.6)
    polyline([(430, 256), (256, 332), (82, 256)], V['outv'], 2, 0.6)
    for nx in (106, 406, 82, 430):
        d.ellipse([nx-2.5, 253.5, nx+2.5, 258.5], fill=A(V['sec2'], 0.8))
    if scale != 1.0:
        img = img.resize((round(W*scale), round(H*scale)), Image.LANCZOS)
    return img

def font(size, bold=False):
    name = 'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'
    for base in ('/usr/share/fonts/truetype/dejavu/', '/usr/share/fonts/'):
        p = pathlib.Path(base)/name
        if p.exists(): return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()

ROLES = ['pri', 'priC', 'sec', 'sec2', 'surf', 'ink', 'ink2', 'outv']
def sheet(entries, title, out_name):
    cols = 5
    cw, chh = 360, 500
    rows = math.ceil(len(entries)/cols)
    img = Image.new('RGB', (cols*cw, rows*chh + 60), (24, 24, 28))
    d = ImageDraw.Draw(img)
    d.text((20, 14), title, font=font(26, True), fill=(240, 240, 240))
    for idx, (tid, name, V, note) in enumerate(entries):
        x0, y0 = (idx % cols)*cw, 60 + (idx//cols)*chh
        plate = Image.new('RGB', (cw-16, 340), hx(V['bg']))
        logo = draw_static_logo(V, scale=0.62, tid=tid)
        plate.paste(logo, ((cw-16-logo.width)//2, 6), logo)
        img.paste(plate, (x0+8, y0+8))
        d = ImageDraw.Draw(img)
        ty = y0 + 356
        d.text((x0+12, ty), name, font=font(17, True), fill=(240, 240, 240))
        d.text((x0+12, ty+24), tid, font=font(13), fill=(170, 170, 180))
        # lockup sample in theme colours, right-aligned block
        d.text((x0+208, ty+2), 'LINKPOINT', font=font(15, True), fill=hx(V['pri']))
        d.text((x0+208, ty+24), 'SECONDLIFE COMMUNICATOR', font=font(9), fill=hx(V['ink2'] if ratio(V['ink2'], V['bg']) >= 4.5 else V['ink']))
        # swatches
        sw = (cw - 24) // len(ROLES)
        for j, role in enumerate(ROLES):
            sx = x0 + 12 + j*sw
            d.rectangle([sx, ty+52, sx+sw-4, ty+76], fill=hx(V[role]), outline=(90, 90, 100))
            d.text((sx, ty+80), role, font=font(10), fill=(180, 180, 190))
        d.text((x0+12, ty+100), note, font=font(12), fill=(200, 200, 210))
    img.save(HERE/out_name)
    print('wrote', out_name, img.size)

# All themes from the snapshot (every representation, logo roles pre-mapped)
all_themes = json.loads(THEMES_SNAPSHOT.read_text())
def entries_for(prefixes):
    out = []
    for t in all_themes:
        if not any(t['source'].startswith(p) for p in prefixes): continue
        V = t['V']
        note = f"pri/bg {ratio(V['pri'], V['bg']):.1f}:1 · ink2/bg {ratio(V['ink2'], V['bg']):.1f}:1 · sec2/bg {ratio(V['sec2'], V['bg']):.1f}:1"
        out.append((t['id'], t['name'], V, note))
    return out

e = entries_for(['ktheme-json'])
sheet(e, f'Linkpoint logo (enhanced) x Ktheme JSON — {len(e)} themes, static frame', 'logo-themes-contact-sheet.png')
e = entries_for(['mockup-palettes', 'mockup-legacy'])
sheet(e, f'Linkpoint logo (enhanced) x mockup palettes — {len(e)} palettes incl. legacy, static frame', 'logo-palettes-contact-sheet.png')
