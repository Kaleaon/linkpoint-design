#!/usr/bin/env python3
"""Generate theme contact sheets for the Linkpoint logo.

Renders the logo's STATIC frame (t=0: aligned, closed octahedron) with the
same geometry math as LinkpointCanvasLogo.tsx, once per theme, over the
theme's own background, with a swatch row of the eight logo colour roles
plus key contrast ratios. Pure PIL port for preview purposes — the canvas
component remains the canonical implementation (see ../linkpoint-logo-spec.md).

Usage: python3 generate_contact_sheet.py
Outputs: logo-themes-contact-sheet.png (34 Ktheme JSON themes),
         logo-palettes-contact-sheet.png (27 design-mockup palettes).
"""
import json, math, pathlib
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).parent
WORK = HERE.parents[2]  # linkpoint-design-work/
RUNTIME_THEMES = WORK/'Ktheme/libs/ktheme-runtime/src/main/resources/themes'
PALETTES_DUMP = pathlib.Path('/tmp/kt-audit/palettes.json')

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

def gradient_polygon(size, p1, p2, colA, colB, poly):
    """RGBA image of `poly` filled with a linear gradient p1->p2 (colA->colB)."""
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
                px[x, y] = tuple(round(colA[i]+(colB[i]-colA[i])*t) for i in range(3)) + (255,)
    return grad

def draw_static_logo(V, scale=1.0):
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
    d.polygon([(242, 256), (256, 242), (270, 256), (256, 270)], fill=A(V['ink'], 0.8))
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
        logo = draw_static_logo(V, scale=0.62)
        plate.paste(logo, ((cw-16-logo.width)//2, 6), logo)
        img.paste(plate, (x0+8, y0+8))
        d = ImageDraw.Draw(img)
        ty = y0 + 356
        d.text((x0+12, ty), name, font=font(17, True), fill=(240, 240, 240))
        d.text((x0+12, ty+24), tid, font=font(13), fill=(170, 170, 180))
        # lockup sample in theme colours
        d.text((x0+150, ty+2), 'LINKPOINT', font=font(15, True), fill=hx(V['pri']))
        d.text((x0+150, ty+24), 'SECONDLIFE COMMUNICATOR', font=font(9), fill=hx(V['ink2']))
        # swatches
        sw = (cw - 24) // len(ROLES)
        for j, role in enumerate(ROLES):
            sx = x0 + 12 + j*sw
            d.rectangle([sx, ty+52, sx+sw-4, ty+76], fill=hx(V[role]), outline=(90, 90, 100))
            d.text((sx, ty+80), role, font=font(10), fill=(180, 180, 190))
        d.text((x0+12, ty+100), note, font=font(12), fill=(200, 200, 210))
    img.save(HERE/out_name)
    print('wrote', out_name, img.size)

# Ktheme JSON themes (spec mapping: pri<-primary, priC<-primaryContainer,
# sec<-secondary, sec2<-tertiary, outv<-outline, surf<-surface,
# ink<-onSurface, ink2<-onSurfaceVariant, bg<-background)
entries = []
for f in sorted(RUNTIME_THEMES.glob('*.json')):
    data = json.loads(f.read_text())
    cs = data['colorScheme']
    V = dict(pri=cs['primary'], priC=cs['primaryContainer'], sec=cs['secondary'],
             sec2=cs['tertiary'], outv=cs['outline'], surf=cs['surface'],
             ink=cs['onSurface'], ink2=cs['onSurfaceVariant'], bg=cs['background'])
    note = f"ink/surf {ratio(cs['onSurface'], cs['surface']):.1f}:1 · pri/bg {ratio(cs['primary'], cs['background']):.1f}:1 · {'dark' if data.get('darkMode') else 'light'}"
    entries.append((data['metadata']['id'], data['metadata']['name'], V, note))
sheet(entries, f'Linkpoint logo x Ktheme — {len(entries)} themes, static frame', 'logo-themes-contact-sheet.png')

# Mockup palettes (V tokens direct)
pal = json.loads(PALETTES_DUMP.read_text())
entries = []
for pid, p in sorted(pal['palettes'].items()):
    c = p['c']
    V = dict(pri=c['pri'], priC=c['priC'], sec=c['sec'], sec2=c['sec2'], outv=c['outv'],
             surf=c['surf'], ink=c['ink'], ink2=c['ink2'], bg=c['bg'])
    note = f"ink/surf {ratio(c['ink'], c['surf']):.1f}:1 · pri/bg {ratio(c['pri'], c['bg']):.1f}:1 · {'light' if p['light'] else 'dark'}"
    entries.append((pid, p['name'], V, note))
sheet(entries, f'Linkpoint logo x mockup palettes — {len(entries)} palettes, static frame', 'logo-palettes-contact-sheet.png')
