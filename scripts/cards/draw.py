"""
Draws the eight heritage card illustrations as SVG (400 x 500, 4:5). Colours: xlrAID kit only, no orange.
Objects and places only; no people are drawn.

Run from the repository root:  python3 scripts/cards/draw.py            (writes to public/cards)
"""
import random, sys, os
IV, W, NV, NN, NH = "#F7F5EF", "#FFFFFF", "#0B2038", "#06172B", "#0D3153"
EM, JD, CH, SK = "#117568", "#3AB77E", "#B7CF45", "#C5ECFF"

def stars(seed, n=26, ymax=230, avoid=None):
    r = random.Random(seed); out = []
    for _ in range(n):
        x, y = r.uniform(18, 382), r.uniform(18, ymax)
        if avoid and avoid(x, y): continue
        out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r.choice([1,1,1.4,1.8]):.1f}" fill="{SK}" opacity="{r.uniform(.35,.9):.2f}"/>')
    return "".join(out)

def frame(body, seed, sky=True, ymax=230, avoid=None):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500" role="img">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{NN}"/><stop offset=".55" stop-color="{NV}"/><stop offset="1" stop-color="{NH}"/></linearGradient></defs>
<rect width="400" height="500" fill="url(#g)"/>
{stars(seed, ymax=ymax, avoid=avoid) if sky else ""}
{body}
</svg>'''

def dunes(y=400, a=.10, b=.16):
    return (f'<path d="M0 {y} C70 {y-34} 130 {y-6} 200 {y-22} C270 {y-40} 330 {y-8} 400 {y-26} V500 H0 Z" fill="{SK}" opacity="{a}"/>'
            f'<path d="M0 {y+44} C90 {y+10} 170 {y+52} 250 {y+30} C310 {y+14} 360 {y+34} 400 {y+24} V500 H0 Z" fill="{SK}" opacity="{b}"/>')

def sadu(x, y, w, h, n=None):
    """A band of woven triangles, in the manner of Sadu weaving."""
    n = n or int(w // (h * 1.1)); s = w / n
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{EM}"/>']
    for i in range(n):
        c = [CH, IV, JD][i % 3]
        out.append(f'<path d="M{x+i*s:.1f} {y+h} L{x+i*s+s/2:.1f} {y+2} L{x+(i+1)*s:.1f} {y+h} Z" fill="{c}"/>')
    out.append(f'<path d="M{x} {y} H{x+w} M{x} {y+h} H{x+w}" stroke="{IV}" stroke-width="1.5"/>')
    return "".join(out)

CAMEL = "M40,78 C38,62 55,58 68,56 C76,40 84,31 93,31 C103,31 108,44 114,54 C124,56 132,60 138,66 C146,60 152,44 157,31 C159,22 167,17 176,19 L191,23 C195,25 195,31 191,33 L177,35 C171,37 169,43 167,51 C163,67 157,81 149,89 L147,142 L141,142 L139,101 C135,99 131,99 127,99 L125,142 L119,142 L117,99 C101,103 85,103 71,99 L69,142 L63,142 L61,97 C57,97 55,95 53,93 L51,142 L45,142 L45,91 C42,88 40,84 40,78 Z"
def camel(x, y, s, fill=IV, load=True):
    extra = f'<path d="M72,54 C82,40 104,40 114,54 L112,72 L74,72 Z" fill="{EM}"/><path d="M74,72 H112" stroke="{CH}" stroke-width="3"/>' if load else ""
    return f'<g transform="translate({x} {y}) scale({s})"><path d="{CAMEL}" fill="{fill}"/><path d="M41,76 C36,84 35,92 37,100" stroke="{fill}" stroke-width="3" fill="none" stroke-linecap="round"/>{extra}</g>'

def falconer():
    b = dunes(410)
    b += f'<circle cx="300" cy="110" r="46" fill="{SK}" opacity=".12"/><circle cx="300" cy="110" r="30" fill="{SK}" opacity=".16"/>'
    # tail, behind the perch
    b += f'<path d="M184 350 L170 452 L190 458 L200 392 L210 458 L230 452 L216 350 Z" fill="{IV}"/><path d="M174 432 l16 4 M210 436 l16 -4" stroke="{NV}" stroke-width="3"/>'
    # perch
    b += f'<rect x="194" y="398" width="12" height="80" fill="{IV}"/><path d="M170 478 H230" stroke="{IV}" stroke-width="6" stroke-linecap="round"/>'
    b += f'<rect x="120" y="372" width="160" height="30" rx="15" fill="{EM}"/>' + sadu(140, 379, 120, 16, 8)
    # tail
    # body
    b += f'<path d="M150 322 C138 256 160 190 206 170 C246 158 274 190 270 242 C266 304 240 350 206 372 C184 382 158 368 150 322 Z" fill="{IV}"/>'
    # wing
    b += f'<path d="M172 238 C208 214 250 232 254 270 C252 320 228 354 204 370 C182 344 164 292 172 238 Z" fill="{JD}"/>'
    b += f'<path d="M186 262 C206 252 228 258 238 272 M184 290 C204 282 224 288 234 300 M188 318 C202 312 216 316 226 326 M196 344 C204 340 212 342 218 348" stroke="{NV}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>'
    # chest marks
    for (x, y) in [(246, 232), (254, 256), (244, 276), (250, 298), (236, 316), (232, 244)]:
        b += f'<path d="M{x-5} {y} l5 6 l5 -6" stroke="{EM}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    # head, hood, beak
    b += f'<circle cx="224" cy="168" r="36" fill="{IV}"/>'
    b += f'<path d="M190 160 C192 134 214 126 232 130 C250 134 260 150 260 166 C240 158 214 158 190 172 Z" fill="{EM}"/>'
    b += f'<path d="M226 130 C224 112 230 100 240 96 M228 130 C234 114 244 108 254 110 M224 130 C216 116 216 106 220 98" stroke="{CH}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    b += f'<circle cx="226" cy="130" r="5" fill="{CH}"/>'
    b += f'<path d="M256 164 C272 164 280 176 272 190 C269 183 263 180 256 180 Z" fill="{CH}"/>'
    b += f'<circle cx="240" cy="172" r="4.5" fill="{NV}"/>'
    # talons and jesses
    b += f'<path d="M196 366 v10 M206 368 v8 M216 366 v10" stroke="{CH}" stroke-width="5" stroke-linecap="round"/>'
    b += f'<path d="M200 376 C190 400 176 410 160 420" stroke="{CH}" stroke-width="2.5" fill="none"/>'
    return frame(b, 11, avoid=lambda x, y: 140 < x < 290 and y > 80)

def caravan():
    b = f'<circle cx="92" cy="120" r="54" fill="{SK}" opacity=".14"/><circle cx="92" cy="120" r="38" fill="{IV}"/><circle cx="108" cy="110" r="34" fill="{NV}"/>'
    b += f'<path d="M0 330 C80 300 150 300 230 270 C300 244 350 250 400 232 V500 H0 Z" fill="{SK}" opacity=".10"/>'
    # ridge the caravan walks on
    b += f'<path d="M0 392 C70 372 140 366 210 344 C280 322 340 318 400 300 V500 H0 Z" fill="{NH}"/>'
    b += f'<path d="M0 392 C70 372 140 366 210 344 C280 322 340 318 400 300" stroke="{JD}" stroke-width="3" fill="none"/>'
    b += camel(4, 300, .50, fill=SK)
    b += camel(86, 262, .64, fill=SK)
    b += camel(176, 186, .96, fill=IV)
    b += f'<path d="M98 330 C108 330 114 324 122 322 M206 292 C218 292 226 286 236 282" stroke="{SK}" stroke-width="2" fill="none" opacity=".8"/>'
    # leader's standard
    b += f'<path d="M268 240 V158" stroke="{IV}" stroke-width="4" stroke-linecap="round"/><path d="M270 160 L312 172 L270 186 Z" fill="{CH}"/>'
    b += f'<path d="M0 452 C90 428 180 462 270 440 C320 428 360 440 400 432 V500 H0 Z" fill="{SK}" opacity=".16"/>'
    return frame(b, 23, ymax=200, avoid=lambda x, y: (x - 92) ** 2 + (y - 120) ** 2 < 70 ** 2 or (x > 190 and y > 150))

def guide():
    b = ""
    for r, o in [(92, .06), (66, .10), (42, .16)]:
        b += f'<circle cx="250" cy="128" r="{r}" fill="{SK}" opacity="{o}"/>'
    b += f'<path d="M250 58 L262 116 L320 128 L262 140 L250 198 L238 140 L180 128 L238 116 Z" fill="{IV}"/>'
    b += f'<path d="M250 92 L258 120 L286 128 L258 136 L250 164 L242 136 L214 128 L242 120 Z" fill="{CH}"/>'
    b += f'<path d="M218 96 l12 12 M282 96 l-12 12 M218 160 l12 -12 M282 160 l-12 -12" stroke="{IV}" stroke-width="3" stroke-linecap="round"/>'
    pts = [(60, 70), (104, 112), (84, 168), (140, 196), (150, 250)]
    b += '<path d="M' + " L".join(f"{x} {y}" for x, y in pts) + f'" stroke="{SK}" stroke-width="1.5" fill="none" opacity=".6" stroke-dasharray="3 5"/>'
    for x, y in pts: b += f'<circle cx="{x}" cy="{y}" r="4" fill="{IV}"/>'
    b += f'<path d="M0 340 C70 300 150 330 230 300 C300 276 350 300 400 280 V500 H0 Z" fill="{SK}" opacity=".09"/>'
    b += f'<path d="M0 390 C80 350 170 400 260 362 C320 338 360 356 400 344 V500 H0 Z" fill="{NH}"/>'
    b += f'<path d="M0 390 C80 350 170 400 260 362 C320 338 360 356 400 344" stroke="{JD}" stroke-width="3" fill="none"/>'
    b += f'<path d="M0 452 C100 420 200 470 300 440 C340 430 372 438 400 432 V500 H0 Z" fill="{SK}" opacity="0.16"/>'
    # footsteps leading away, getting smaller
    steps = [(96, 478, 9), (126, 458, 8), (120, 436, 7.2), (148, 420, 6.4), (146, 402, 5.6), (170, 390, 5), (172, 376, 4.2), (192, 368, 3.6), (198, 358, 3)]
    for i, (x, y, r) in enumerate(steps):
        b += f'<ellipse cx="{x}" cy="{y}" rx="{r*.62:.1f}" ry="{r:.1f}" fill="{IV}" opacity="{.95 - i*.06:.2f}" transform="rotate({24 if i%2 else 12} {x} {y})"/>'
    # staff planted in the sand
    b += f'<path d="M58 474 L84 300" stroke="{IV}" stroke-width="6" stroke-linecap="round"/><path d="M84 300 C88 284 104 282 106 296" stroke="{IV}" stroke-width="6" fill="none" stroke-linecap="round"/>'
    b += f'<path d="M66 420 l10 2 M70 396 l10 2" stroke="{EM}" stroke-width="5"/>'
    return frame(b, 37, ymax=250, avoid=lambda x, y: (x - 250) ** 2 + (y - 128) ** 2 < 100 ** 2)

def diver():
    b = ""
    # light from above
    b += f'<path d="M120 92 L40 500 H150 L180 92 Z" fill="{SK}" opacity=".06"/><path d="M200 92 L210 500 H300 L250 92 Z" fill="{SK}" opacity=".07"/>'
    # sky strip, sea surface and dhow
    b += f'<path d="M0 92 C30 84 60 100 90 92 C120 84 150 100 180 92 C210 84 240 100 270 92 C300 84 330 100 360 92 C375 88 390 90 400 92" stroke="{SK}" stroke-width="3" fill="none"/>'
    b += f'<path d="M150 70 C170 96 250 96 282 66 L270 66 L164 70 Z" fill="{IV}"/>'
    b += f'<path d="M214 68 V14" stroke="{IV}" stroke-width="4"/><path d="M218 16 C262 26 282 44 288 60 L218 60 Z" fill="{CH}"/><path d="M210 18 L168 60 L210 60 Z" fill="{JD}"/>'
    # rope with weight and basket
    b += f'<path d="M186 86 C184 190 196 280 190 352" stroke="{IV}" stroke-width="3" fill="none" stroke-dasharray="1 0"/>'
    b += f'<path d="M172 352 h36 l-6 34 h-24 Z" fill="{EM}"/><path d="M172 352 h36 M176 364 h28 M178 376 h24" stroke="{CH}" stroke-width="2.5"/>'
    # seabed
    b += f'<path d="M0 430 C80 404 150 438 230 418 C300 400 350 420 400 410 V500 H0 Z" fill="{NH}"/>'
    b += f'<path d="M0 468 C90 446 190 480 290 456 C340 446 372 454 400 450 V500 H0 Z" fill="{SK}" opacity=".14"/>'
    # seaweed
    for x, h in [(52, 96), (74, 64), (344, 84), (364, 56)]:
        b += f'<path d="M{x} 440 C{x-14} {440-h*.4} {x+14} {440-h*.7} {x} {440-h}" stroke="{JD}" stroke-width="7" fill="none" stroke-linecap="round"/>'
    # oyster: lower shell, pearl, raised upper shell
    b += f'<path d="M214 438 C214 400 246 388 284 388 C322 388 354 400 354 438 C330 456 238 456 214 438 Z" fill="{IV}"/>'
    b += f'<path d="M236 444 C240 420 256 404 284 400 M262 448 C264 424 272 410 284 400 M284 450 V400 M306 448 C304 424 296 410 284 400 M332 444 C328 420 312 404 284 400" stroke="{EM}" stroke-width="2.5" fill="none" opacity=".7"/>'
    b += f'<circle cx="284" cy="398" r="34" fill="{SK}" opacity=".22"/><circle cx="284" cy="398" r="20" fill="{W}"/><circle cx="278" cy="391" r="6" fill="{SK}"/>'
    b += f'<path d="M210 400 C196 350 226 312 280 300 C330 294 362 322 362 356 C330 346 250 356 210 400 Z" fill="{IV}"/>'
    b += f'<path d="M222 384 C226 350 250 328 290 316 M246 366 C256 344 276 330 306 322 M272 356 C284 342 304 334 328 330 M300 350 C312 342 328 338 346 338" stroke="{EM}" stroke-width="2.5" fill="none" opacity=".7"/>'
    # bubbles
    for x, y, r in [(150, 300, 6), (140, 262, 4), (156, 230, 8), (146, 190, 5), (160, 150, 3.5), (318, 250, 5), (326, 214, 3.5)]:
        b += f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{SK}" stroke-width="2" opacity=".8"/>'
    return frame(b, 41, sky=False)

def host():
    b = dunes(330, .07, .10)
    b += f'<circle cx="304" cy="96" r="30" fill="{IV}"/><circle cx="318" cy="88" r="27" fill="{NV}"/>'
    # mat
    b += f'<path d="M30 410 H370 L400 500 H0 Z" fill="{NH}"/>' + sadu(30, 402, 340, 20, 17)
    b += f'<path d="M20 452 H380" stroke="{JD}" stroke-width="3" opacity=".7"/><path d="M10 476 H390" stroke="{CH}" stroke-width="3" opacity=".7"/>'
    # steam
    b += f'<path d="M76 196 C62 176 88 162 74 140 C64 124 82 112 76 96" stroke="{SK}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>'
    b += f'<path d="M104 180 C94 166 110 156 102 140" stroke="{SK}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>'
    # dallah: handle, spout, body, neck, lid
    b += f'<path d="M222 232 C296 226 304 330 240 352" stroke="{IV}" stroke-width="13" fill="none" stroke-linecap="round"/>'
    b += f'<path d="M160 322 C128 312 98 276 74 212 C98 246 132 268 166 284 Z" fill="{IV}"/>'
    b += f'<path d="M146 402 C116 366 122 314 158 292 C170 284 172 270 166 256 L234 256 C228 270 230 284 242 292 C278 314 284 366 254 402 Z" fill="{IV}"/>'
    b += f'<path d="M166 256 C156 240 158 224 170 214 L230 214 C242 224 244 240 234 256 Z" fill="{SK}"/>'
    b += f'<path d="M170 214 C172 186 186 172 200 150 C214 172 228 186 230 214 Z" fill="{IV}"/>'
    b += f'<circle cx="200" cy="140" r="9" fill="{CH}"/><path d="M200 131 V116" stroke="{CH}" stroke-width="5" stroke-linecap="round"/>'
    b += f'<path d="M130 340 C160 352 240 352 270 340" stroke="{EM}" stroke-width="7" fill="none"/><path d="M128 360 C160 372 240 372 272 360" stroke="{JD}" stroke-width="4" fill="none"/>'
    b += f'<path d="M166 256 H234 M170 214 H230" stroke="{EM}" stroke-width="5"/>'
    for i in range(5): b += f'<circle cx="{168 + i*16}" cy="312" r="4" fill="{EM}"/>'
    # cups
    for x in (292, 330):
        b += f'<path d="M{x} 366 h30 l-5 36 h-20 Z" fill="{IV}"/><path d="M{x+2} 378 h26" stroke="{JD}" stroke-width="4"/>'
    # dates on a small dish
    b += f'<ellipse cx="76" cy="398" rx="46" ry="9" fill="{IV}"/>'
    for x, y in [(52, 388), (70, 384), (88, 386), (62, 376), (80, 374), (100, 390)]:
        b += f'<ellipse cx="{x}" cy="{y}" rx="10" ry="6.5" fill="{EM}" transform="rotate(-18 {x} {y})"/>'
    return frame(b, 53, ymax=190, avoid=lambda x, y: (x - 304) ** 2 + (y - 96) ** 2 < 46 ** 2 or 60 < x < 300 and y > 100)

def elder():
    b = ""
    # room seen through an arch
    b += f'<path d="M44 500 V214 C44 112 112 48 200 48 C288 48 356 112 356 214 V500 Z" fill="{NH}"/>'
    b += f'<path d="M44 500 V214 C44 112 112 48 200 48 C288 48 356 112 356 214 V500" stroke="{IV}" stroke-width="8" fill="none"/>'
    b += f'<path d="M64 500 V218 C64 126 124 68 200 68 C276 68 336 126 336 218 V500" stroke="{JD}" stroke-width="2.5" fill="none" opacity=".8"/>'
    # triangular wall openings
    for i, x in enumerate([124, 162, 200, 238, 276]):
        b += f'<path d="M{x-11} 212 L{x} 192 L{x+11} 212 Z" fill="{SK}" opacity=".85"/>'
    for x in [143, 181, 219, 257]:
        b += f'<path d="M{x-9} 184 L{x} 168 L{x+9} 184 Z" fill="{SK}" opacity=".55"/>'
    # lantern
    b += f'<path d="M200 68 V118" stroke="{IV}" stroke-width="2.5"/>'
    b += f'<circle cx="200" cy="148" r="40" fill="{CH}" opacity=".14"/>'
    b += f'<path d="M186 122 h28 l8 14 v26 l-8 12 h-28 l-8 -12 v-26 Z" fill="{CH}"/><path d="M186 122 h28 M178 136 h44 M178 162 h44 M200 122 v52" stroke="{NV}" stroke-width="2.5"/><path d="M192 122 l8 -8 l8 8" fill="{IV}"/>'
    # back cushions and seat along the wall
    cols = [EM, JD, EM, JD, EM]
    for i, c in enumerate(cols):
        x = 72 + i * 52
        b += f'<rect x="{x}" y="262" width="48" height="62" rx="9" fill="{c}"/><path d="M{x+8} 276 h32 M{x+8} 310 h32" stroke="{CH}" stroke-width="3"/><path d="M{x+24} 284 l8 9 l-8 9 l-8 -9 Z" fill="{IV}"/>'
    b += f'<rect x="60" y="322" width="280" height="34" rx="8" fill="{IV}"/>' + sadu(60, 350, 280, 14, 20)
    # armrests
    for x in (60, 310):
        b += f'<rect x="{x}" y="296" width="30" height="36" rx="6" fill="{SK}"/><path d="M{x+5} 308 h20 M{x+5} 320 h20" stroke="{EM}" stroke-width="3"/>'
    # rug in perspective
    b += f'<path d="M96 380 H304 L352 500 H48 Z" fill="{EM}"/><path d="M110 392 H290 L330 488 H70 Z" fill="none" stroke="{CH}" stroke-width="3"/>'
    for (x, y, s) in [(200, 420, 14), (200, 462, 20), (146, 440, 10), (254, 440, 10)]:
        b += f'<path d="M{x} {y-s} L{x+s*1.5:.0f} {y} L{x} {y+s} L{x-s*1.5:.0f} {y} Z" fill="{IV}"/>'
    return frame(b, 61, ymax=120, avoid=lambda x, y: 30 < x < 370 and y > 40)

def builder():
    b = dunes(416, .08, .16)
    b += f'<circle cx="86" cy="104" r="34" fill="{SK}" opacity=".14"/><circle cx="86" cy="104" r="22" fill="{IV}"/>'
    # palm
    b += f'<path d="M318 430 C312 360 320 300 326 250" stroke="{EM}" stroke-width="12" fill="none" stroke-linecap="round"/>'
    for d in ["C300 220 270 214 246 230", "C310 208 296 186 272 178", "C330 204 340 184 362 178", "C350 222 372 224 388 244", "C332 228 352 250 356 276", "C312 236 292 252 286 276"]:
        b += f'<path d="M326 250 {d}" stroke="{JD}" stroke-width="9" fill="none" stroke-linecap="round"/>'
    # tower: lit face and shaded side
    b += f'<path d="M92 432 L108 156 H232 L248 432 Z" fill="{IV}"/><path d="M232 156 L262 170 L276 432 H248 Z" fill="{SK}" opacity=".75"/>'
    # stepped parapet
    for i in range(5):
        x = 108 + i * 24.8
        b += f'<path d="M{x:.1f} 156 v-16 h6 v-8 h6 v-8 h1 v8 h6 v8 h6 v16 Z" fill="{IV}"/>'
    b += f'<path d="M232 156 l30 14 v-14 l-10 -5 v-8 l-10 -4 v-9 l-10 -3 Z" fill="{SK}" opacity=".75"/>'
    b += f'<path d="M104 182 H236" stroke="{EM}" stroke-width="5"/><path d="M103 196 H237" stroke="{JD}" stroke-width="2.5"/>'
    # triangular openings in rows
    for row, (y, xs) in enumerate([(232, [136, 170, 204]), (270, [153, 187]), (308, [136, 170, 204])]):
        for x in xs:
            b += f'<path d="M{x-11} {y+18} L{x} {y} L{x+11} {y+18} Z" fill="{NV}"/>'
    b += f'<path d="M100 344 H240" stroke="{EM}" stroke-width="3" stroke-dasharray="6 6"/>'
    # door
    b += f'<path d="M146 432 V376 C146 362 194 362 194 376 V432 Z" fill="{EM}"/><path d="M170 366 V432" stroke="{NV}" stroke-width="2.5"/>'
    for x, y in [(158, 388), (182, 388), (158, 410), (182, 410)]:
        b += f'<circle cx="{x}" cy="{y}" r="6" fill="none" stroke="{CH}" stroke-width="2.5"/><circle cx="{x}" cy="{y}" r="1.8" fill="{CH}"/>'
    # mud bricks still to be laid, and a plumb line
    for (x, y) in [(20, 446), (56, 446), (38, 430), (300, 452), (336, 452), (318, 436)]:
        b += f'<rect x="{x}" y="{y}" width="34" height="15" rx="2" fill="{IV}" stroke="{NV}" stroke-width="2"/>'
    b += f'<path d="M262 132 V250" stroke="{CH}" stroke-width="2"/><path d="M255 250 h14 l-7 20 Z" fill="{CH}"/>'
    return frame(b, 71, ymax=140, avoid=lambda x, y: (x - 86) ** 2 + (y - 104) ** 2 < 50 ** 2 or 100 < x < 270 and y > 100)

def poet():
    b = f'<circle cx="92" cy="96" r="40" fill="{IV}"/><circle cx="110" cy="86" r="36" fill="{NV}"/>'
    b += f'<path d="M0 470 C100 446 200 482 300 458 C340 450 372 456 400 452 V500 H0 Z" fill="{SK}" opacity=".14"/>'
    # sheet with a poem in two columns of half-lines
    b += f'<g transform="rotate(-7 190 300)"><rect x="70" y="150" width="236" height="300" rx="6" fill="{IV}"/>'
    b += f'<path d="M96 184 H280" stroke="{EM}" stroke-width="5" stroke-linecap="round"/><path d="M150 198 H226" stroke="{JD}" stroke-width="3" stroke-linecap="round"/>'
    for i in range(7):
        y = 232 + i * 28
        l1, l2 = [78, 70, 82, 66, 80, 72, 60][i], [72, 80, 66, 82, 70, 78, 0][i]
        b += f'<path d="M96 {y} h{l1}" stroke="{NV}" stroke-width="4.5" stroke-linecap="round"/>'
        if l2: b += f'<path d="M{280 - l2} {y} h{l2}" stroke="{NV}" stroke-width="4.5" stroke-linecap="round"/>'
        b += f'<circle cx="188" cy="{y}" r="3" fill="{JD}"/>'
    b += '</g>'
    # inkwell
    b += f'<path d="M286 430 C272 404 284 380 300 376 V364 H340 V376 C356 380 368 404 354 430 Z" fill="{EM}"/><rect x="294" y="356" width="52" height="12" rx="5" fill="{CH}"/><path d="M300 396 C304 388 312 384 320 384" stroke="{SK}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    # reed pen with a cut nib
    b += f'<path d="M352 86 L372 98 L244 356 L224 344 Z" fill="{JD}"/><path d="M352 86 L372 98 L364 114 L344 102 Z" fill="{CH}"/>'
    b += f'<path d="M224 344 L244 356 L214 396 Z" fill="{IV}"/><path d="M229 366 L214 396" stroke="{NV}" stroke-width="2.5"/>'
    b += f'<path d="M210 402 C196 410 184 404 170 410" stroke="{NV}" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
    return frame(b, 83, ymax=160, avoid=lambda x, y: (x - 92) ** 2 + (y - 96) ** 2 < 56 ** 2 or y > 120)

CARDS = {"falconer": falconer, "caravan_leader": caravan, "guide": guide, "diver": diver, "host": host, "elder": elder, "builder": builder, "poet": poet}
out = sys.argv[1] if len(sys.argv) > 1 else "public/cards"; os.makedirs(out, exist_ok=True)
for name, fn in CARDS.items():
    open(f"{out}/{name.replace('_', '-')}.svg", "w").write(fn())
print("written", len(CARDS))
