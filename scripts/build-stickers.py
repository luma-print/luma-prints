#!/usr/bin/env python3
"""Build the original Luma Prints sticker library.

Hand-authored flat-shaded SVG illustrations (no downloaded, traced, or Canva art).
Lettering outlines come from SIL Open Font License typefaces already on the
build machine: Great Vibes, Playfair Display, Pacifico, Cinzel, and Dancing Script.
Font files are not bundled — only short phrase path outlines are emitted.
"""
from __future__ import annotations
import json, math, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lettering import stacked_svg

GOLD, GOLD_L, GOLD_D = "#C4A36A", "#D8C08A", "#9A7A48"
CREAM, IVORY, WHITE = "#FAF7F2", "#F4EFE8", "#FFFFFF"
INK, BROWN, BROWN_L, BROWN_D = "#2A2622", "#6B4A2B", "#8A6844", "#4A301C"
RED, RED_D, RED_L = "#B23A48", "#8A3B2A", "#C85A64"

def G(*p):
    return "".join(p)

def grad(gid, stops, cx="35%", cy="30%", r="75%", kind="radial"):
    bits = []
    for s in stops:
        if len(s) == 3:
            bits.append(f'<stop offset="{s[0]}" stop-color="{s[1]}" stop-opacity="{s[2]}"/>')
        else:
            bits.append(f'<stop offset="{s[0]}" stop-color="{s[1]}"/>')
    body = "".join(bits)
    if kind == "radial":
        return f'<radialGradient id="{gid}" cx="{cx}" cy="{cy}" r="{r}">{body}</radialGradient>'
    x2, y2 = ("0", "1") if kind == "vertical" else ("1", "0")
    return f'<linearGradient id="{gid}" x1="0" y1="0" x2="{x2}" y2="{y2}">{body}</linearGradient>'

def defs(*els):
    return "<defs>" + "".join(els) + "</defs>"

def hl(cx, cy, rx, ry, op=0.3):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{WHITE}" opacity="{op}"/>'

def ornament(gid):
    return G(
        defs(
            grad(f"{gid}-b", [("0%", "{{PL}}"), ("55%", "{{P}}"), ("100%", "{{PD}}")], "34%", "32%", "70%"),
            grad(f"{gid}-cap", [("0%", GOLD_L), ("100%", GOLD_D)], kind="vertical"),
        ),
        f'<path d="M50 8 C50 3 60 3 60 12" fill="none" stroke="{GOLD}" stroke-width="2.6" stroke-linecap="round"/>',
        f'<rect x="40" y="16" width="20" height="10" rx="2" fill="url(#{gid}-cap)"/>',
        f'<rect x="43" y="15.2" width="14" height="3" rx="1.2" fill="{GOLD_L}"/>',
        f'<circle cx="50" cy="58" r="30" fill="url(#{gid}-b)"/>',
        hl(40, 46, 9, 12, 0.32),
        f'<path d="M50 28 C62 34 68 46 66 58" fill="none" stroke="{WHITE}" stroke-width="2" opacity="0.18" stroke-linecap="round"/>',
    )

def ornament_stripe():
    gid = "orn-stripe"
    return G(
        defs(
            grad(f"{gid}-b", [("0%", "{{PL}}"), ("50%", "{{P}}"), ("100%", "{{PD}}")], "34%", "30%", "72%"),
            grad(f"{gid}-cap", [("0%", GOLD_L), ("100%", GOLD_D)], kind="vertical"),
        ),
        f'<path d="M50 8 C50 3 60 3 60 12" fill="none" stroke="{GOLD}" stroke-width="2.6" stroke-linecap="round"/>',
        f'<rect x="40" y="16" width="20" height="10" rx="2" fill="url(#{gid}-cap)"/>',
        f'<circle cx="50" cy="58" r="30" fill="url(#{gid}-b)"/>',
        f'<clipPath id="{gid}-c"><circle cx="50" cy="58" r="30"/></clipPath>',
        f'<g clip-path="url(#{gid}-c)" fill="{CREAM}" opacity="0.9">',
        '<path d="M20 42 Q50 50 80 38 L80 46 Q50 58 20 50 Z"/>',
        '<path d="M20 58 Q50 66 80 54 L80 62 Q50 74 20 66 Z"/>',
        '<path d="M22 74 Q50 82 78 70 L78 78 Q50 90 22 82 Z"/>',
        "</g>",
        hl(40, 46, 8, 11, 0.28),
    )

def wreath():
    leaves = []
    for i in range(16):
        a = i * 22.5
        rad = math.radians(a)
        cx, cy = 50 + 28 * math.cos(rad), 52 + 28 * math.sin(rad)
        color = "{{P}}" if i % 2 == 0 else "{{PM}}"
        leaves.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="11" ry="6" transform="rotate({a+70:.0f} {cx:.1f} {cy:.1f})" fill="{color}"/>')
    for i in range(12):
        a = i * 30 + 15
        rad = math.radians(a)
        cx, cy = 50 + 20 * math.cos(rad), 52 + 20 * math.sin(rad)
        color = "{{PL}}" if i % 2 == 0 else "{{P}}"
        leaves.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="9" ry="5" transform="rotate({a+70:.0f} {cx:.1f} {cy:.1f})" fill="{color}"/>')
    berries = []
    for ang in (20, 50, 140, 170, 230, 260, 320, 350):
        rad = math.radians(ang)
        bx, by = 50 + 26 * math.cos(rad), 52 + 26 * math.sin(rad)
        berries.append(f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="3.2" fill="{RED}"/>')
        berries.append(f'<circle cx="{bx-1:.1f}" cy="{by-1:.1f}" r="1" fill="{WHITE}" opacity="0.35"/>')
    bow = G(
        f'<path d="M44 82 C38 74 30 78 34 86 C38 90 46 88 50 84 C54 88 62 90 66 86 C70 78 62 74 56 82 C54 84 52 84 50 84 C48 84 46 84 44 82Z" fill="{RED}"/>',
        f'<path d="M47 84 L45 96 L50 90 L55 96 L53 84" fill="{RED_D}"/>',
        f'<circle cx="50" cy="84" r="3.2" fill="{RED_L}"/>',
    )
    return G(*leaves, *berries, bow)

def tree():
    return G(
        defs(
            grad("tree-1", [("0%", "{{PL}}"), ("100%", "{{P}}")], kind="vertical"),
            grad("tree-2", [("0%", "{{P}}"), ("100%", "{{PM}}")], kind="vertical"),
            grad("tree-3", [("0%", "{{P}}"), ("100%", "{{PD}}")], kind="vertical"),
        ),
        f'<rect x="45" y="80" width="10" height="14" rx="1.2" fill="{BROWN}"/>',
        f'<rect x="46" y="80" width="3" height="14" fill="{BROWN_L}" opacity="0.45"/>',
        '<path d="M50 48 L78 80 H22 Z" fill="url(#tree-3)"/>',
        '<path d="M50 32 L72 60 H28 Z" fill="url(#tree-2)"/>',
        '<path d="M50 12 L64 40 H36 Z" fill="url(#tree-1)"/>',
        f'<path d="M50 6 L52.6 13.2 L60 13.6 L54.4 18.2 L56.2 25.4 L50 21.2 L43.8 25.4 L45.6 18.2 L40 13.6 L47.4 13.2 Z" fill="{GOLD}"/>',
        f'<circle cx="40" cy="58" r="3.2" fill="{RED}"/>',
        f'<circle cx="60" cy="54" r="3.2" fill="{GOLD}"/>',
        '<circle cx="48" cy="70" r="3" fill="#5B8FA8"/>',
        f'<circle cx="58" cy="72" r="2.6" fill="{RED}"/>',
        hl(46, 22, 3, 5, 0.2),
    )

def gift():
    return G(
        defs(
            grad("gift-box", [("0%", "{{PL}}"), ("55%", "{{P}}"), ("100%", "{{PD}}")], kind="vertical"),
            grad("gift-lid", [("0%", "{{PL}}"), ("100%", "{{PM}}")], kind="vertical"),
        ),
        '<rect x="18" y="40" width="64" height="46" rx="4" fill="url(#gift-box)"/>',
        f'<rect x="18" y="40" width="6" height="46" rx="2" fill="{WHITE}" opacity="0.12"/>',
        '<rect x="16" y="30" width="68" height="16" rx="3" fill="url(#gift-lid)"/>',
        f'<rect x="16" y="30" width="68" height="5" rx="2" fill="{WHITE}" opacity="0.16"/>',
        f'<rect x="46" y="30" width="8" height="56" fill="{GOLD}"/>',
        f'<rect x="16" y="50" width="68" height="7" fill="{GOLD}"/>',
        f'<rect x="48" y="30" width="2.5" height="56" fill="{GOLD_L}" opacity="0.7"/>',
        f'<path d="M50 30 C50 18 34 16 34 26 C34 34 46 34 50 30 C50 18 66 16 66 26 C66 34 54 34 50 30Z" fill="{GOLD}"/>',
        f'<circle cx="50" cy="30" r="4" fill="{GOLD_D}"/>',
        f'<circle cx="50" cy="29" r="2" fill="{GOLD_L}"/>',
    )

def stocking():
    return G(
        defs(grad("stk-b", [("0%", "{{PL}}"), ("70%", "{{P}}"), ("100%", "{{PD}}")], "40%", "40%", "80%")),
        f'<rect x="34" y="10" width="32" height="16" rx="3" fill="{CREAM}"/>',
        f'<rect x="34" y="10" width="32" height="5" rx="2" fill="{WHITE}" opacity="0.5"/>',
        '<path d="M36 24 H62 V58 C62 64 70 68 78 66 C88 64 90 76 80 82 C66 90 48 88 40 78 C34 70 36 62 36 58 Z" fill="url(#stk-b)"/>',
        hl(44, 40, 6, 14, 0.2),
        f'<path d="M70 70 C76 70 80 74 78 78" fill="none" stroke="{WHITE}" stroke-width="2" opacity="0.25" stroke-linecap="round"/>',
        f'<path d="M58 8 C58 4 66 4 66 10" fill="none" stroke="{GOLD}" stroke-width="2.4" stroke-linecap="round"/>',
    )

def santa_hat():
    return G(
        defs(grad("hat", [("0%", "{{PL}}"), ("60%", "{{P}}"), ("100%", "{{PD}}")], "40%", "30%", "80%")),
        '<path d="M18 68 L50 14 L84 68 Z" fill="url(#hat)"/>',
        hl(44, 40, 8, 12, 0.22),
        f'<ellipse cx="50" cy="72" rx="40" ry="16" fill="#E6DED3"/>',
        f'<ellipse cx="50" cy="70" rx="38" ry="14" fill="{CREAM}"/>',
        f'<ellipse cx="50" cy="66" rx="32" ry="8" fill="{WHITE}" opacity="0.55"/>',
        f'<circle cx="50" cy="16" r="11" fill="#E6DED3"/>',
        f'<circle cx="50" cy="14" r="10" fill="{CREAM}"/>',
        hl(47, 11, 3.5, 3, 0.5),
    )

def reindeer():
    return G(
        defs(grad("deer", [("0%", BROWN_L), ("100%", BROWN)], "40%", "30%", "70%")),
        f'<path d="M28 40 C18 22 12 18 16 14 C20 12 24 20 28 28 C26 16 30 8 36 10 C38 12 34 22 32 32" fill="{BROWN_D}"/>',
        f'<path d="M72 40 C82 22 88 18 84 14 C80 12 76 20 72 28 C74 16 70 8 64 10 C62 12 66 22 68 32" fill="{BROWN_D}"/>',
        f'<path d="M22 22 C16 16 18 10 22 12" fill="none" stroke="{BROWN_D}" stroke-width="3" stroke-linecap="round"/>',
        f'<path d="M78 22 C84 16 82 10 78 12" fill="none" stroke="{BROWN_D}" stroke-width="3" stroke-linecap="round"/>',
        f'<ellipse cx="28" cy="46" rx="8" ry="12" transform="rotate(-20 28 46)" fill="{BROWN}"/>',
        f'<ellipse cx="72" cy="46" rx="8" ry="12" transform="rotate(20 72 46)" fill="{BROWN}"/>',
        '<ellipse cx="28" cy="47" rx="4" ry="7" transform="rotate(-20 28 47)" fill="#C97B84" opacity="0.7"/>',
        '<ellipse cx="72" cy="47" rx="4" ry="7" transform="rotate(20 72 47)" fill="#C97B84" opacity="0.7"/>',
        '<ellipse cx="50" cy="58" rx="24" ry="26" fill="url(#deer)"/>',
        '<ellipse cx="50" cy="70" rx="14" ry="11" fill="#CDB39A"/>',
        f'<ellipse cx="50" cy="74" rx="5" ry="3.4" fill="{BROWN_D}"/>',
        hl(46, 68, 3, 2, 0.35),
        f'<ellipse cx="40" cy="54" rx="3.2" ry="4" fill="{INK}"/>',
        f'<ellipse cx="60" cy="54" rx="3.2" ry="4" fill="{INK}"/>',
        f'<circle cx="41" cy="53" r="1.1" fill="{WHITE}"/>',
        f'<circle cx="61" cy="53" r="1.1" fill="{WHITE}"/>',
    )

def gingerbread():
    body = "#A86A3A"
    return G(
        defs(grad("gb", [("0%", "#C08450"), ("100%", "#8A522C")], "40%", "25%", "80%")),
        '<circle cx="50" cy="24" r="14" fill="url(#gb)"/>',
        '<rect x="36" y="34" width="28" height="32" rx="10" fill="url(#gb)"/>',
        f'<rect x="18" y="36" width="20" height="10" rx="5" fill="{body}"/>',
        f'<rect x="62" y="36" width="20" height="10" rx="5" fill="{body}"/>',
        f'<rect x="36" y="60" width="10" height="24" rx="5" fill="{body}"/>',
        f'<rect x="54" y="60" width="10" height="24" rx="5" fill="{body}"/>',
        f'<path d="M44 40 C48 38 52 42 56 40" fill="none" stroke="{CREAM}" stroke-width="2.2" stroke-linecap="round"/>',
        f'<path d="M44 48 C48 46 52 50 56 48" fill="none" stroke="{CREAM}" stroke-width="2.2" stroke-linecap="round"/>',
        f'<circle cx="44" cy="22" r="1.8" fill="{INK}"/>',
        f'<circle cx="56" cy="22" r="1.8" fill="{INK}"/>',
        f'<path d="M46 28 Q50 32 54 28" fill="none" stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>',
        f'<circle cx="50" cy="52" r="2.4" fill="{RED}"/>',
        f'<circle cx="50" cy="60" r="2.4" fill="{RED}"/>',
        f'<path d="M50 36 L42 32 L42 40 Z" fill="{RED}"/>',
        f'<path d="M50 36 L58 32 L58 40 Z" fill="{RED}"/>',
        hl(44, 18, 4, 3, 0.2),
    )

def candy_cane():
    cane = "M72 26 C88 26 90 48 74 50 L58 90"
    return G(
        f'<path d="{cane}" fill="none" stroke="#E6DED3" stroke-width="18" stroke-linecap="round"/>',
        f'<path d="{cane}" fill="none" stroke="{CREAM}" stroke-width="15" stroke-linecap="round"/>',
        '<path d="M80 28 C86 32 88 42 86 46" fill="none" stroke="{{P}}" stroke-width="6" stroke-linecap="round"/>',
        '<path d="M70 54 L64 68" fill="none" stroke="{{P}}" stroke-width="6" stroke-linecap="round"/>',
        '<path d="M60 80 L58 90" fill="none" stroke="{{P}}" stroke-width="6" stroke-linecap="round"/>',
        hl(78, 32, 3, 5, 0.4),
    )

def holly():
    return G(
        '<ellipse cx="34" cy="60" rx="28" ry="15" transform="rotate(-34 34 60)" fill="{{P}}"/>',
        '<ellipse cx="34" cy="60" rx="20" ry="8" transform="rotate(-34 34 60)" fill="{{PL}}" opacity="0.35"/>',
        '<ellipse cx="70" cy="60" rx="28" ry="15" transform="rotate(34 70 60)" fill="{{PM}}"/>',
        '<ellipse cx="70" cy="60" rx="20" ry="8" transform="rotate(34 70 60)" fill="{{PL}}" opacity="0.3"/>',
        '<path d="M20 50 L44 68" fill="none" stroke="{{PD}}" stroke-width="1.2" opacity="0.5"/>',
        '<path d="M84 50 L60 68" fill="none" stroke="{{PD}}" stroke-width="1.2" opacity="0.5"/>',
        f'<circle cx="44" cy="36" r="8" fill="{RED}"/>',
        f'<circle cx="58" cy="34" r="8" fill="{RED_D}"/>',
        f'<circle cx="51" cy="46" r="8" fill="{RED}"/>',
        hl(42, 33, 2.4, 2, 0.4),
        hl(56, 31, 2.2, 1.8, 0.35),
        hl(49, 43, 2.2, 1.8, 0.35),
    )

def bells():
    def one(x, gid, rot):
        return G(
            f'<g transform="translate({x} 0) rotate({rot} 0 50)">',
            defs(grad(gid, [("0%", GOLD_L), ("55%", GOLD), ("100%", GOLD_D)], "40%", "30%", "70%")),
            f'<path d="M0 22 C-18 22 -22 48 -22 60 C-22 70 -14 76 0 76 C14 76 22 70 22 60 C22 48 18 22 0 22Z" fill="url(#{gid})"/>',
            f'<rect x="-12" y="16" width="24" height="8" rx="2" fill="{GOLD_D}"/>',
            f'<rect x="-8" y="14" width="16" height="3" rx="1" fill="{GOLD_L}"/>',
            hl(-6, 40, 5, 8, 0.28),
            f'<circle cx="0" cy="80" r="5" fill="{GOLD_D}"/>',
            f'<circle cx="0" cy="80" r="2.2" fill="{GOLD_L}"/>',
            "</g>",
        )
    return G(
        one(36, "bell-l", -12),
        one(64, "bell-r", 12),
        f'<path d="M36 16 C36 8 50 8 50 16 C50 8 64 8 64 16" fill="none" stroke="{RED}" stroke-width="3" stroke-linecap="round"/>',
        f'<circle cx="50" cy="16" r="3.4" fill="{RED}"/>',
    )

def mittens():
    def mitten(x, flip):
        return G(
            f'<g transform="translate({x} 0) scale({flip} 1)">',
            defs(grad(f"mit{x}", [("0%", "{{PL}}"), ("100%", "{{PD}}")], "40%", "30%", "80%")),
            f'<path d="M0 40 C-16 40 -20 62 -20 74 C-20 88 -10 96 0 96 C10 96 20 88 20 74 C20 62 16 40 0 40Z" fill="url(#mit{x})"/>',
            '<ellipse cx="16" cy="64" rx="9" ry="13" transform="rotate(28 16 64)" fill="{{P}}"/>',
            f'<rect x="-18" y="30" width="36" height="14" rx="4" fill="{CREAM}"/>',
            f'<rect x="-18" y="30" width="36" height="5" fill="{WHITE}" opacity="0.4"/>',
            f'<g fill="none" stroke="{CREAM}" stroke-width="1.4" stroke-linecap="round" opacity="0.8">',
            '<path d="M0 62 V78"/><path d="M-7 70 H7"/><path d="M-5 65 L5 75"/><path d="M5 65 L-5 75"/>',
            "</g>",
            hl(-6, 56, 4, 8, 0.2),
            "</g>",
        )
    return G(mitten(32, 1), mitten(68, -1), f'<path d="M32 30 C40 16 60 16 68 30" fill="none" stroke="{GOLD}" stroke-width="2.2" stroke-linecap="round"/>')

def hot_cocoa():
    return G(
        defs(
            grad("mug", [("0%", "{{PL}}"), ("60%", "{{P}}"), ("100%", "{{PD}}")], "40%", "30%", "80%"),
            grad("cocoa", [("0%", "#7A5030"), ("100%", "#5A3A24")], "50%", "30%", "70%"),
        ),
        '<path d="M72 52 C90 52 90 80 72 80" fill="none" stroke="{{P}}" stroke-width="7" stroke-linecap="round"/>',
        '<path d="M24 44 H76 L72 90 C72 94 28 94 28 90 Z" fill="url(#mug)"/>',
        hl(34, 60, 6, 14, 0.18),
        '<ellipse cx="50" cy="48" rx="24" ry="8" fill="url(#cocoa)"/>',
        f'<path d="M38 46 C36 36 46 32 50 38 C52 30 64 32 62 44 C68 40 70 50 60 50 H40 C34 50 34 44 38 46Z" fill="{CREAM}"/>',
        hl(46, 40, 4, 3, 0.4),
        f'<g fill="none" stroke="{INK}" stroke-width="1.8" stroke-linecap="round" opacity="0.28">',
        '<path d="M40 28 C38 22 44 20 42 14"/>',
        '<path d="M50 24 C48 18 54 16 52 10"/>',
        '<path d="M60 28 C58 22 64 20 62 14"/>',
        "</g>",
        f'<path d="M64 40 C68 36 72 40 70 44 L66 54" fill="none" stroke="{RED}" stroke-width="2.4" stroke-linecap="round"/>',
    )

def snowman():
    return G(
        defs(
            grad("sn-a", [("0%", WHITE), ("100%", "#E6DFD6")], "35%", "30%", "75%"),
            grad("sn-b", [("0%", WHITE), ("100%", "#E6DFD6")], "35%", "30%", "75%"),
            grad("sn-c", [("0%", WHITE), ("100%", "#E6DFD6")], "35%", "30%", "75%"),
        ),
        '<circle cx="50" cy="80" r="18" fill="url(#sn-c)"/>',
        '<circle cx="50" cy="54" r="15" fill="url(#sn-b)"/>',
        '<circle cx="50" cy="30" r="12" fill="url(#sn-a)"/>',
        hl(44, 74, 5, 6, 0.35), hl(44, 50, 4, 5, 0.35), hl(45, 26, 3.5, 4, 0.4),
        f'<circle cx="46" cy="27" r="1.6" fill="{INK}"/>',
        f'<circle cx="54" cy="27" r="1.6" fill="{INK}"/>',
        f'<circle cx="50" cy="50" r="1.7" fill="{INK}"/>',
        f'<circle cx="50" cy="56" r="1.7" fill="{INK}"/>',
        f'<circle cx="50" cy="62" r="1.7" fill="{INK}"/>',
        '<path d="M50 30 L66 33 L50 36 Z" fill="#E07A2F"/>',
        '<path d="M50 32 L66 33 L50 34.2 Z" fill="#F09A50"/>',
        f'<path d="M45 34 Q50 38 55 34" fill="none" stroke="{INK}" stroke-width="1.3" stroke-linecap="round"/>',
        '<path d="M38 40 Q50 46 62 40 L62 46 Q50 52 38 46 Z" fill="{{P}}"/>',
        '<path d="M56 46 L62 68 L58 68 L54 50 Z" fill="{{PM}}"/>',
        '<path d="M54 50 L66 54 L64 58 L54 54 Z" fill="{{PL}}"/>',
        f'<rect x="38" y="16" width="24" height="6" rx="1" fill="{INK}"/>',
        f'<rect x="42" y="4" width="16" height="14" rx="1" fill="{INK}"/>',
        '<rect x="42" y="4" width="16" height="4" fill="{{P}}"/>',
        f'<path d="M36 54 L20 44 L16 36" fill="none" stroke="{BROWN}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
        f'<path d="M64 54 L80 44 L84 36" fill="none" stroke="{BROWN}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
        f'<path d="M20 44 L14 42" fill="none" stroke="{BROWN}" stroke-width="2" stroke-linecap="round"/>',
        f'<path d="M80 44 L86 42" fill="none" stroke="{BROWN}" stroke-width="2" stroke-linecap="round"/>',
    )

def star():
    return G(
        defs(grad("star-g", [("0%", "{{PL}}"), ("50%", "{{P}}"), ("100%", "{{PD}}")], "40%", "30%", "70%")),
        '<path d="M50 8 L58.2 34.2 L86 36 L64 54 L70.5 82 L50 68 L29.5 82 L36 54 L14 36 L41.8 34.2 Z" fill="url(#star-g)"/>',
        hl(46, 28, 5, 4, 0.35),
    )

def candle():
    return G(
        defs(
            grad("cndl", [("0%", "{{PL}}"), ("100%", "{{PD}}")], kind="vertical"),
            grad("flame", [("0%", "#FFF3C0"), ("55%", "#F0B429"), ("100%", "#E07A2F")], "50%", "30%", "70%"),
        ),
        f'<ellipse cx="50" cy="90" rx="22" ry="6" fill="{GOLD_D}"/>',
        f'<ellipse cx="50" cy="88" rx="22" ry="5" fill="{GOLD}"/>',
        '<rect x="38" y="36" width="24" height="54" rx="3" fill="url(#cndl)"/>',
        hl(42, 50, 4, 16, 0.25),
        f'<rect x="48.5" y="30" width="3" height="8" fill="{INK}" opacity="0.55"/>',
        '<path d="M50 8 C58 20 58 28 50 34 C42 28 42 20 50 8Z" fill="url(#flame)"/>',
        '<ellipse cx="50" cy="24" rx="3" ry="6" fill="#FFF8E0" opacity="0.8"/>',
    )

# ---------- Winter ----------
def snowflake_classic():
    arms = []
    for a in range(0, 360, 60):
        arms.append(
            f'<g transform="translate(50 50) rotate({a})">'
            '<path d="M0 0 L0 -40" fill="none" stroke="{{P}}" stroke-width="4.4" stroke-linecap="round"/>'
            '<path d="M-10 -22 L0 -14 L10 -22" fill="none" stroke="{{P}}" stroke-width="3.6" stroke-linecap="round"/>'
            '<path d="M-8 -32 L0 -26 L8 -32" fill="none" stroke="{{PL}}" stroke-width="3" stroke-linecap="round"/>'
            '<circle cy="-40" r="3.2" fill="{{PL}}"/>'
            "</g>"
        )
    return G(*arms, '<circle cx="50" cy="50" r="6.5" fill="{{P}}"/>', '<circle cx="50" cy="50" r="3" fill="{{PL}}"/>')

def snowflake_lace():
    arms = []
    for a in range(0, 360, 60):
        arms.append(
            f'<g transform="translate(50 50) rotate({a})" fill="none" stroke="' + "{{P}}" + '" stroke-linecap="round" stroke-linejoin="round">'
            '<path d="M0 0 L0 -42" stroke-width="3"/>'
            '<path d="M0 -16 L-14 -28 M0 -16 L14 -28" stroke-width="2.6"/>'
            '<path d="M0 -28 L-8 -38 M0 -28 L8 -38" stroke-width="2.2"/>'
            '<circle cx="0" cy="-42" r="3.4" fill="{{PL}}" stroke="none"/>'
            '<circle cx="-14" cy="-28" r="2.2" fill="{{PL}}" stroke="none"/>'
            '<circle cx="14" cy="-28" r="2.2" fill="{{PL}}" stroke="none"/>'
            "</g>"
        )
    return G(*arms, '<circle cx="50" cy="50" r="7" fill="{{P}}"/>', '<circle cx="50" cy="50" r="3.2" fill="{}"/>'.format(CREAM))

def snowflake_crystal():
    pts = []
    for i in range(6):
        a = math.radians(i * 60 - 90)
        pts.append((50 + 40 * math.cos(a), 50 + 40 * math.sin(a)))
        b = math.radians(i * 60 - 60)
        pts.append((50 + 18 * math.cos(b), 50 + 18 * math.sin(b)))
    poly = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    return G(
        defs(grad("crys", [("0%", "{{PL}}"), ("55%", "{{P}}"), ("100%", "{{PD}}")], "40%", "30%", "70%")),
        f'<polygon points="{poly}" fill="url(#crys)"/>',
        hl(44, 40, 8, 8, 0.28),
        '<circle cx="50" cy="50" r="6" fill="{}"/>'.format(CREAM),
        '<circle cx="50" cy="50" r="3" fill="{{P}}"/>',
    )

def pine_branch():
    needles = []
    # a curved branch with paired needles
    for i, t in enumerate((0.12, 0.24, 0.36, 0.48, 0.60, 0.72, 0.84)):
        x, y = 16 + t * 72, 58 - math.sin(t * math.pi) * 10
        ang = -18 + t * 10
        color = "{{P}}" if i % 2 == 0 else "{{PM}}"
        needles.append(f'<g transform="translate({x:.1f} {y:.1f}) rotate({ang:.0f})">')
        needles.append(f'<ellipse cx="0" cy="-12" rx="4" ry="13" fill="{color}"/>')
        needles.append(f'<ellipse cx="7" cy="-9" rx="3.4" ry="11" fill="{{{{PL}}}}" transform="rotate(28)"/>')
        needles.append(f'<ellipse cx="-7" cy="-9" rx="3.4" ry="11" fill="{{{{PM}}}}" transform="rotate(-28)"/>')
        needles.append("</g>")
    return G(
        f'<path d="M10 64 C30 58 50 48 90 44" fill="none" stroke="{BROWN}" stroke-width="4" stroke-linecap="round"/>',
        f'<path d="M10 64 C30 58 50 48 90 44" fill="none" stroke="{BROWN_L}" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>',
        *needles,
        f'<circle cx="28" cy="70" r="3" fill="{RED}"/>',
        f'<circle cx="46" cy="62" r="3" fill="{RED_D}"/>',
        f'<circle cx="64" cy="58" r="3" fill="{RED}"/>',
    )

def snow_globe():
    return G(
        defs(
            grad("globe", [("0%", "#F2F7FA"), ("70%", "#D5E4EC"), ("100%", "#B7CDD8")], "35%", "30%", "75%"),
            grad("base", [("0%", GOLD_L), ("100%", GOLD_D)], kind="vertical"),
        ),
        # snow inside (behind glass tint)
        f'<circle cx="50" cy="46" r="32" fill="#E8F2F6"/>',
        # tiny tree
        f'<rect x="47" y="50" width="6" height="10" fill="{BROWN}"/>',
        '<path d="M50 24 L62 42 H38 Z" fill="{{P}}"/>',
        '<path d="M50 34 L64 54 H36 Z" fill="{{PM}}"/>',
        # snow dots
        '<g fill="{}" opacity="0.9">'.format(WHITE),
        '<circle cx="34" cy="32" r="1.8"/><circle cx="62" cy="28" r="1.5"/><circle cx="40" cy="44" r="1.4"/>',
        '<circle cx="66" cy="40" r="1.7"/><circle cx="30" cy="50" r="1.3"/><circle cx="70" cy="52" r="1.4"/>',
        '<circle cx="36" cy="60" r="1.6"/><circle cx="58" cy="58" r="1.3"/>',
        "</g>",
        # glass shine
        '<circle cx="50" cy="46" r="32" fill="url(#globe)" opacity="0.35"/>',
        f'<circle cx="50" cy="46" r="32" fill="none" stroke="#9BB8C6" stroke-width="2"/>',
        hl(40, 34, 8, 12, 0.45),
        # base
        '<rect x="24" y="76" width="52" height="14" rx="3" fill="url(#base)"/>',
        f'<ellipse cx="50" cy="90" rx="30" ry="6" fill="{GOLD_D}"/>',
        f'<ellipse cx="50" cy="88" rx="30" ry="5" fill="{GOLD}"/>',
        hl(40, 80, 8, 3, 0.25),
    )

def pinecone():
    scales = []
    rows = [(50, 28, 10, 3), (42, 38, 12, 4), (58, 38, 12, 4), (36, 50, 13, 4),
            (50, 50, 14, 5), (64, 50, 13, 4), (40, 64, 13, 4), (56, 64, 13, 4), (50, 76, 12, 4)]
    for i, (x, y, rx, ry) in enumerate(rows):
        color = BROWN_L if i % 2 == 0 else BROWN
        scales.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{color}"/>')
        scales.append(f'<ellipse cx="{x}" cy="{y-2}" rx="{rx*0.55}" ry="{ry*0.4}" fill="{GOLD_L}" opacity="0.25"/>')
    return G(
        f'<ellipse cx="50" cy="52" rx="22" ry="34" fill="{BROWN_D}"/>',
        *scales,
        f'<path d="M50 14 C50 8 56 10 54 18" fill="none" stroke="{BROWN}" stroke-width="2.4" stroke-linecap="round"/>',
    )

def icicles():
    def ice(x, h, w):
        return G(
            f'<path d="M{x} 18 L{x+w} 18 L{x+w/2} {18+h} Z" fill="' + "{{PL}}" + '"/>',
            f'<path d="M{x+w*0.25} 18 L{x+w*0.55} 18 L{x+w/2} {18+h*0.85} Z" fill="{WHITE}" opacity="0.4"/>',
        )
    return G(
        '<rect x="14" y="12" width="72" height="10" rx="3" fill="{{P}}"/>',
        '<rect x="14" y="12" width="72" height="4" rx="2" fill="{{PL}}" opacity="0.5"/>',
        ice(18, 70, 14), ice(34, 48, 12), ice(48, 64, 13), ice(62, 42, 11), ice(74, 56, 12),
    )

# ---------- Celebration / cute / frames continue in part 2 of this file via functions below

def balloons():
    def ball(cx, cy, color, string_to, rot=0):
        return G(
            f'<g transform="rotate({rot} {cx} {cy})">',
            defs(grad(f"bal{cx}{cy}", [("0%", color[0]), ("60%", color[1]), ("100%", color[2])], "38%", "30%", "70%")),
            f'<ellipse cx="{cx}" cy="{cy}" rx="16" ry="20" fill="url(#bal{cx}{cy})"/>',
            f'<path d="M{cx} {cy+20} L{cx-3} {cy+26} L{cx+3} {cy+26} Z" fill="{color[1]}"/>',
            hl(cx-5, cy-6, 5, 7, 0.32),
            "</g>",
            f'<path d="M{cx} {cy+26} C{cx-4} {cy+40} {string_to[0]} {string_to[1]-10} {string_to[0]} {string_to[1]}" fill="none" stroke="{INK}" stroke-width="1.4" opacity="0.45"/>',
        )
    return G(
        ball(32, 36, ("{{PL}}", "{{P}}", "{{PD}}"), (50, 92), -12),
        ball(68, 32, (RED_L, RED, RED_D), (50, 92), 10),
        ball(50, 42, (GOLD_L, GOLD, GOLD_D), (50, 92), 0),
    )

def balloon():
    return G(
        defs(grad("bal1", [("0%", "{{PL}}"), ("55%", "{{P}}"), ("100%", "{{PD}}")], "38%", "28%", "70%")),
        '<ellipse cx="50" cy="38" rx="24" ry="30" fill="url(#bal1)"/>',
        '<path d="M50 68 L45 76 L55 76 Z" fill="{{P}}"/>',
        hl(42, 26, 8, 11, 0.32),
        f'<path d="M50 76 C44 88 58 92 50 98" fill="none" stroke="{INK}" stroke-width="1.8" opacity="0.45"/>',
    )

def confetti():
    bits = [
        ('<rect x="16" y="18" width="10" height="16" rx="1.5" fill="{{P}}" transform="rotate(-22 21 26)"/>'),
        (f'<rect x="70" y="16" width="10" height="16" rx="1.5" fill="{RED}" transform="rotate(18 75 24)"/>'),
        (f'<rect x="40" y="62" width="10" height="16" rx="1.5" fill="#1F4E3D" transform="rotate(-10 45 70)"/>'),
        (f'<circle cx="30" cy="70" r="6" fill="#3D6B99"/>'),
        ('<circle cx="78" cy="58" r="6" fill="{{P}}"/>'),
        (f'<circle cx="52" cy="26" r="5" fill="{RED}"/>'),
        (f'<rect x="58" y="74" width="14" height="8" rx="1" fill="#3D6B99" transform="rotate(25 65 78)"/>'),
        (f'<polygon points="20,40 26,52 14,52" fill="{GOLD}"/>'),
        (f'<polygon points="84,30 90,42 78,42" fill="{GOLD}"/>'),
        (f'<rect x="46" y="46" width="8" height="12" rx="1" fill="{GOLD}" transform="rotate(12 50 52)"/>'),
    ]
    return G(*bits)

def cake():
    return G(
        defs(
            grad("cake-l", [("0%", "{{PL}}"), ("100%", "{{PD}}")], kind="vertical"),
            grad("cake-t", [("0%", "{{PL}}"), ("100%", "{{P}}")], kind="vertical"),
            grad("flame2", [("0%", "#FFF3C0"), ("100%", "#E07A2F")], "50%", "30%", "70%"),
        ),
        '<rect x="16" y="56" width="68" height="30" rx="4" fill="url(#cake-l)"/>',
        '<rect x="22" y="40" width="56" height="20" rx="4" fill="url(#cake-t)"/>',
        f'<path d="M22 44 C28 36 36 48 44 40 C52 32 60 48 68 40 C74 34 78 44 78 44" fill="{CREAM}"/>',
        f'<rect x="30" y="24" width="6" height="16" rx="1" fill="{CREAM}"/>',
        f'<rect x="47" y="20" width="6" height="20" rx="1" fill="{CREAM}"/>',
        f'<rect x="64" y="24" width="6" height="16" rx="1" fill="{CREAM}"/>',
        '<path d="M33 14 C36 20 36 24 33 26 C30 24 30 20 33 14Z" fill="url(#flame2)"/>',
        '<path d="M50 10 C53 16 53 20 50 22 C47 20 47 16 50 10Z" fill="url(#flame2)"/>',
        '<path d="M67 14 C70 20 70 24 67 26 C64 24 64 20 67 14Z" fill="url(#flame2)"/>',
        hl(28, 66, 6, 8, 0.15),
    )

def party_hat():
    return G(
        defs(grad("phat", [("0%", "{{PL}}"), ("70%", "{{P}}"), ("100%", "{{PD}}")], "40%", "30%", "80%")),
        '<path d="M20 82 L50 10 L80 82 Z" fill="url(#phat)"/>',
        f'<g fill="{CREAM}">',
        '<circle cx="50" cy="40" r="4"/><circle cx="40" cy="58" r="3.4"/><circle cx="60" cy="56" r="3.4"/><circle cx="50" cy="70" r="3.6"/>',
        "</g>",
        f'<ellipse cx="50" cy="82" rx="32" ry="8" fill="{GOLD}"/>',
        f'<ellipse cx="50" cy="80" rx="28" ry="4" fill="{GOLD_L}" opacity="0.5"/>',
        f'<circle cx="50" cy="12" r="7" fill="{GOLD}"/>',
        hl(48, 10, 2.4, 2, 0.45),
        hl(42, 40, 5, 8, 0.18),
    )

def heart():
    return G(
        defs(grad("hrt", [("0%", "{{PL}}"), ("50%", "{{P}}"), ("100%", "{{PD}}")], "36%", "30%", "70%")),
        '<path d="M50 86 C20 64 12 40 28 24 C38 16 50 22 50 34 C50 22 62 16 72 24 C88 40 80 64 50 86 Z" fill="url(#hrt)"/>',
        hl(38, 36, 7, 8, 0.32),
    )

def hearts():
    return G(
        defs(
            grad("hrt2", [("0%", "{{PL}}"), ("50%", "{{P}}"), ("100%", "{{PD}}")], "36%", "30%", "70%"),
            grad("hrt3", [("0%", RED_L), ("50%", RED), ("100%", RED_D)], "36%", "30%", "70%"),
        ),
        '<g transform="translate(-10 8) scale(0.78) rotate(-16 50 50)"><path d="M50 86 C20 64 12 40 28 24 C38 16 50 22 50 34 C50 22 62 16 72 24 C88 40 80 64 50 86 Z" fill="url(#hrt3)"/></g>',
        '<g transform="translate(12 4) scale(0.86) rotate(14 50 50)"><path d="M50 86 C20 64 12 40 28 24 C38 16 50 22 50 34 C50 22 62 16 72 24 C88 40 80 64 50 86 Z" fill="url(#hrt2)"/>',
        hl(38, 36, 7, 8, 0.32),
        "</g>",
    )

# Frames
def ribbon():
    return G(
        defs(grad("rib", [("0%", "{{PL}}"), ("100%", "{{PD}}")], "40%", "30%", "70%")),
        '<circle cx="50" cy="40" r="18" fill="url(#rib)"/>',
        '<path d="M38 50 L18 90 L42 70 L50 54 Z" fill="{{P}}"/>',
        '<path d="M62 50 L82 90 L58 70 L50 54 Z" fill="{{PM}}"/>',
        hl(44, 34, 6, 6, 0.3),
        f'<circle cx="50" cy="40" r="7" fill="{GOLD}"/>',
        f'<circle cx="50" cy="40" r="3.5" fill="{GOLD_L}"/>',
    )

def banner():
    return G(
        defs(grad("ban", [("0%", "{{PL}}"), ("100%", "{{PD}}")], kind="vertical")),
        '<path d="M6 16 H134 L124 40 L134 64 H6 L16 40 Z" fill="url(#ban)"/>',
        f'<path d="M16 16 L24 40 L16 64" fill="none" stroke="{WHITE}" stroke-width="1.5" opacity="0.25"/>',
        hl(40, 28, 16, 6, 0.18),
    )

def banner_notch():
    return G(
        defs(grad("ban2", [("0%", "{{PL}}"), ("100%", "{{PD}}")], kind="vertical")),
        '<path d="M8 20 H132 V60 L120 70 L108 60 H8 Z" fill="url(#ban2)"/>',
        f'<path d="M8 20 H132 V28 H8 Z" fill="{WHITE}" opacity="0.15"/>',
        f'<path d="M8 20 V60 H16 V20 Z" fill="{WHITE}" opacity="0.1"/>',
    )

def label():
    return G(
        defs(grad("lab", [("0%", "{{PL}}"), ("100%", "{{PD}}")], kind="vertical")),
        '<rect x="8" y="28" width="124" height="44" rx="8" fill="url(#lab)"/>',
        f'<rect x="14" y="34" width="112" height="32" rx="5" fill="none" stroke="{CREAM}" stroke-width="1.6" opacity="0.7"/>',
        hl(36, 40, 18, 6, 0.2),
    )

def flourish_corner():
    return G(
        '<g fill="none" stroke="{{P}}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">',
        '<path d="M16 16 Q16 70 70 84" stroke-width="3"/>',
        '<path d="M16 16 Q60 16 84 70" stroke-width="3"/>',
        '<path d="M16 32 Q28 28 36 16" stroke-width="2.2"/>',
        '<path d="M32 16 Q28 28 16 36" stroke-width="2.2"/>',
        '<path d="M54 22 Q64 40 58 58" stroke-width="1.8"/>',
        "</g>",
        '<circle cx="16" cy="16" r="4.5" fill="{{P}}"/>',
        f'<circle cx="70" cy="84" r="3" fill="{GOLD}"/>',
        f'<circle cx="84" cy="70" r="3" fill="{GOLD}"/>',
    )

def badge():
    return G(
        defs(grad("bdg", [("0%", "{{PL}}"), ("100%", "{{PD}}")], "40%", "25%", "80%")),
        '<path d="M50 8 L86 24 V56 C86 76 50 94 50 94 C50 94 14 76 14 56 V24 Z" fill="url(#bdg)"/>',
        f'<path d="M50 16 L78 28 V54 C78 70 50 84 50 84 C50 84 22 70 22 54 V28 Z" fill="none" stroke="{GOLD}" stroke-width="2.4"/>',
        hl(40, 32, 8, 10, 0.22),
    )

def badge_scallop():
    # 12 lobes around a circle
    lobes = []
    for i in range(16):
        a = math.radians(i * 22.5)
        lobes.append(f'{50+36*math.cos(a):.1f},{50+36*math.sin(a):.1f}')
    # actually use circles around the rim
    dots = []
    for i in range(16):
        a = math.radians(i * 22.5)
        dots.append(f'<circle cx="{50+30*math.cos(a):.1f}" cy="{50+30*math.sin(a):.1f}" r="8" fill="{{{{P}}}}"/>')
    return G(
        defs(grad("scall", [("0%", "{{PL}}"), ("100%", "{{PD}}")], "40%", "30%", "70%")),
        *dots,
        '<circle cx="50" cy="50" r="26" fill="url(#scall)"/>',
        f'<circle cx="50" cy="50" r="20" fill="none" stroke="{GOLD}" stroke-width="2"/>',
        hl(42, 42, 7, 7, 0.25),
    )

def circle_badge():
    return G(
        defs(grad("circ", [("0%", "{{PL}}"), ("100%", "{{PD}}")], "36%", "30%", "70%")),
        '<circle cx="50" cy="50" r="40" fill="url(#circ)"/>',
        f'<circle cx="50" cy="50" r="32" fill="none" stroke="{CREAM}" stroke-width="2.4" opacity="0.7"/>',
        f'<circle cx="50" cy="50" r="28" fill="none" stroke="{GOLD}" stroke-width="1.6"/>',
        hl(38, 38, 10, 10, 0.25),
    )

def square_badge():
    return G(
        defs(grad("sq", [("0%", "{{PL}}"), ("100%", "{{PD}}")], kind="vertical")),
        '<rect x="14" y="14" width="72" height="72" rx="10" fill="url(#sq)"/>',
        f'<rect x="22" y="22" width="56" height="56" rx="6" fill="none" stroke="{CREAM}" stroke-width="2" opacity="0.7"/>',
        hl(30, 28, 12, 6, 0.2),
    )

def diamond_badge():
    return G(
        defs(grad("dia", [("0%", "{{PL}}"), ("100%", "{{PD}}")], "40%", "30%", "70%")),
        '<polygon points="50,8 92,50 50,92 8,50" fill="url(#dia)"/>',
        f'<polygon points="50,18 82,50 50,82 18,50" fill="none" stroke="{GOLD}" stroke-width="2"/>',
        hl(40, 40, 8, 8, 0.25),
    )

# Cute
def paw_print():
    return G(
        '<ellipse cx="50" cy="64" rx="18" ry="16" fill="{{P}}"/>',
        '<ellipse cx="28" cy="40" rx="9" ry="11" transform="rotate(-20 28 40)" fill="{{P}}"/>',
        '<ellipse cx="44" cy="30" rx="8.5" ry="10.5" transform="rotate(-6 44 30)" fill="{{P}}"/>',
        '<ellipse cx="60" cy="30" rx="8.5" ry="10.5" transform="rotate(6 60 30)" fill="{{P}}"/>',
        '<ellipse cx="76" cy="40" rx="9" ry="11" transform="rotate(20 76 40)" fill="{{P}}"/>',
        hl(44, 60, 6, 5, 0.25),
    )

def paw_prints():
    def paw(x, y, s, rot, op=1):
        return G(
            f'<g transform="translate({x} {y}) rotate({rot}) scale({s})" fill="{{{{P}}}}" opacity="{op}">',
            '<ellipse cx="0" cy="8" rx="10" ry="9"/>',
            '<ellipse cx="-12" cy="-6" rx="5" ry="6" transform="rotate(-20 -12 -6)"/>',
            '<ellipse cx="-4" cy="-12" rx="4.6" ry="5.8"/>',
            '<ellipse cx="4" cy="-12" rx="4.6" ry="5.8"/>',
            '<ellipse cx="12" cy="-6" rx="5" ry="6" transform="rotate(20 12 -6)"/>',
            "</g>",
        )
    return G(paw(28, 70, 0.85, -30, 0.7), paw(50, 42, 1, 8, 0.85), paw(74, 22, 0.7, 28, 1))

def sparkle():
    def four(cx, cy, s, color="{{P}}"):
        return f'<path d="M{cx} {cy-s} C{cx+s*0.15} {cy-s*0.15} {cx+s*0.15} {cy+s*0.15} {cx} {cy+s} C{cx-s*0.15} {cy+s*0.15} {cx-s*0.15} {cy-s*0.15} {cx} {cy-s} Z M{cx-s} {cy} C{cx-s*0.15} {cy-s*0.15} {cx+s*0.15} {cy-s*0.15} {cx+s} {cy} C{cx+s*0.15} {cy+s*0.15} {cx-s*0.15} {cy+s*0.15} {cx-s} {cy} Z" fill="{color}"/>'
    return G(four(50, 50, 36), four(50, 50, 18, "{{PL}}"))

def sparkles():
    def four(cx, cy, s, color="{{P}}"):
        return f'<path d="M{cx} {cy-s} C{cx+s*0.15} {cy-s*0.15} {cx+s*0.15} {cy+s*0.15} {cx} {cy+s} C{cx-s*0.15} {cy+s*0.15} {cx-s*0.15} {cy-s*0.15} {cx} {cy-s} Z M{cx-s} {cy} C{cx-s*0.15} {cy-s*0.15} {cx+s*0.15} {cy-s*0.15} {cx+s} {cy} C{cx+s*0.15} {cy+s*0.15} {cx-s*0.15} {cy+s*0.15} {cx-s} {cy} Z" fill="{color}"/>'
    return G(
        four(36, 40, 26), four(36, 40, 12, "{{PL}}"),
        four(70, 28, 14, GOLD),
        four(72, 68, 18, "{{P}}"),
        four(24, 72, 10, GOLD),
        four(54, 78, 8, "{{PL}}"),
    )

def star_twinkle():
    return G(
        defs(grad("tw", [("0%", "{{PL}}"), ("100%", "{{PD}}")], "40%", "30%", "70%")),
        '<path d="M50 10 L56 38 L84 40 L62 56 L68 84 L50 68 L32 84 L38 56 L16 40 L44 38 Z" fill="url(#tw)"/>',
        # spark ticks
        '<g stroke="{{P}}" stroke-width="2.4" stroke-linecap="round">',
        '<path d="M50 0 V6"/><path d="M50 94 V100"/><path d="M0 50 H6"/><path d="M94 50 H100"/>',
        "</g>",
        hl(46, 30, 5, 4, 0.35),
    )

def rainbow():
    bands = [
        (40, "#E07A3A"), (34, GOLD), (28, "#6FAE5A"), (22, "#5B8FA8"), (16, "#7B6BB0"),
    ]
    arcs = []
    for r, col in bands:
        arcs.append(
            f'<path d="M{50-r} 70 A{r} {r} 0 0 1 {50+r} 70" fill="none" stroke="{col}" stroke-width="6" stroke-linecap="round"/>'
        )
    # tinted inner band
    arcs.append('<path d="M34 70 A16 16 0 0 1 66 70" fill="none" stroke="{{P}}" stroke-width="6" stroke-linecap="round"/>')
    return G(*arcs)

def heart_sparkle():
    return G(
        defs(grad("hs", [("0%", "{{PL}}"), ("50%", "{{P}}"), ("100%", "{{PD}}")], "36%", "30%", "70%")),
        '<g transform="translate(-6 6) scale(0.82)"><path d="M50 86 C20 64 12 40 28 24 C38 16 50 22 50 34 C50 22 62 16 72 24 C88 40 80 64 50 86 Z" fill="url(#hs)"/>',
        hl(38, 36, 7, 8, 0.3),
        "</g>",
        # sparkles
        f'<g fill="{GOLD}">',
        '<path d="M78 22 L80 28 L86 30 L80 32 L78 38 L76 32 L70 30 L76 28 Z"/>',
        '<path d="M84 48 L85 52 L89 53 L85 54 L84 58 L83 54 L79 53 L83 52 Z"/>',
        '<path d="M18 28 L19 32 L23 33 L19 34 L18 38 L17 34 L13 33 L17 32 Z"/>',
        "</g>",
    )

def flourish_on(lettering_svg, kind="swash"):
    # original decorative marks around lettering
    if kind == "holly":
        deco = G(
            f'<ellipse cx="18" cy="28" rx="10" ry="5" transform="rotate(-30 18 28)" fill="#1F4E3D"/>',
            f'<ellipse cx="26" cy="30" rx="10" ry="5" transform="rotate(30 26 30)" fill="#16382C"/>',
            f'<circle cx="22" cy="22" r="3" fill="{RED}"/>',
            f'<ellipse cx="222" cy="28" rx="10" ry="5" transform="rotate(30 222 28)" fill="#1F4E3D"/>',
            f'<ellipse cx="214" cy="30" rx="10" ry="5" transform="rotate(-30 214 30)" fill="#16382C"/>',
            f'<circle cx="218" cy="22" r="3" fill="{RED}"/>',
        )
        return deco + lettering_svg
    if kind == "stars":
        deco = G(
            f'<path d="M16 24 L18 30 L24 31 L18 33 L16 39 L14 33 L8 31 L14 30 Z" fill="{GOLD}"/>',
            f'<path d="M224 24 L226 30 L232 31 L226 33 L224 39 L222 33 L216 31 L222 30 Z" fill="{GOLD}"/>',
        )
        return deco + lettering_svg
    if kind == "line":
        deco = '<path d="M36 78 C80 90 160 90 204 78" fill="none" stroke="{{P}}" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>'
        return lettering_svg + deco
    if kind == "heart":
        deco = '<path d="M210 22 C210 16 220 16 220 22 C220 16 230 16 230 22 C230 30 220 38 220 38 C220 38 210 30 210 22Z" fill="{{P}}"/>'
        return lettering_svg + deco
    return lettering_svg

def letter(vb, lines, deco=None, shadow="rgba(42,38,34,0.18)"):
    w, h = vb
    svg = stacked_svg(lines, w, h, pad=12, shadow=shadow)
    if deco:
        svg = flourish_on(svg, deco)
    return svg

def build_catalog():
    items = []
    def add(id, group, name, tint, svg, vb="0 0 100 100", scale=None, wide=False):
        items.append({
            "id": id, "group": group, "name": name, "tintable": True, "tint": tint,
            "viewBox": vb, "template": svg if isinstance(svg, str) else svg(),
            "scale": scale, "wide": wide,
        })

    # Holiday (18)
    add("ornament", "holiday", "Ornament", RED, ornament("orn-red"))
    add("ornament-gold", "holiday", "Gold ornament", GOLD, ornament("orn-gold"))
    add("ornament-stripe", "holiday", "Striped ornament", RED, ornament_stripe())
    add("wreath", "holiday", "Wreath", "#1F4E3D", wreath())
    add("tree", "holiday", "Tree", "#1F4E3D", tree())
    add("gift", "holiday", "Gift", RED, gift())
    add("stocking", "holiday", "Stocking", RED, stocking())
    add("santa-hat", "holiday", "Santa hat", RED, santa_hat())
    add("reindeer", "holiday", "Reindeer", BROWN, reindeer())
    add("gingerbread", "holiday", "Gingerbread", "#A86A3A", gingerbread())
    add("candy-cane", "holiday", "Candy cane", RED, candy_cane())
    add("holly", "holiday", "Holly", "#1F4E3D", holly())
    add("bells", "holiday", "Bells", GOLD, bells())
    add("mittens", "holiday", "Mittens", RED, mittens())
    add("hot-cocoa", "holiday", "Hot cocoa", RED, hot_cocoa())
    add("snowman", "holiday", "Snowman", RED, snowman())
    add("star", "holiday", "Star", GOLD, star())
    add("candle", "holiday", "Candle", CREAM, candle())

    # Winter (7)
    add("snowflake", "winter", "Snowflake", "#5B8FA8", snowflake_classic())
    add("snowflake-lace", "winter", "Lace snowflake", "#5B8FA8", snowflake_lace())
    add("snowflake-crystal", "winter", "Crystal snowflake", "#7AA8BC", snowflake_crystal())
    add("pine-branch", "winter", "Pine branch", "#1F4E3D", pine_branch())
    add("snow-globe", "winter", "Snow globe", "#1F4E3D", snow_globe())
    add("pinecone", "winter", "Pinecone", BROWN, pinecone())
    add("icicles", "winter", "Icicles", "#5B8FA8", icicles())

    # Lettering (9) — path outlines of OFL fonts
    vb = (240, 90)
    shadow = "rgba(42,38,34,0.16)"
    add("merry-christmas", "lettering", "Merry Christmas", "#1F4E3D",
        letter(vb, [{"font": "great-vibes", "text": "Merry Christmas", "size": 72, "fill": "{{P}}"}], deco="holly"),
        "0 0 240 90", 0.58, True)
    add("happy-holidays", "lettering", "Happy Holidays", "#1F4E3D",
        letter(vb, [{"font": "playfair-italic", "text": "Happy Holidays", "size": 64, "fill": "{{P}}"}], deco="line"),
        "0 0 240 90", 0.58, True)
    add("happy-new-year", "lettering", "Happy New Year 2027", "#1F4E3D",
        letter(vb, [
            {"font": "great-vibes", "text": "Happy New Year", "size": 68, "fill": "{{P}}"},
            {"font": "cinzel", "text": "2027", "size": 36, "fill": "{{PM}}", "tracking": 40},
        ], deco="stars"),
        "0 0 240 90", 0.58, True)
    add("feliz-navidad", "lettering", "Feliz Navidad", RED_D,
        letter(vb, [{"font": "great-vibes", "text": "Feliz Navidad", "size": 72, "fill": "{{P}}"}], deco="holly"),
        "0 0 240 90", 0.58, True)
    add("seasons-greetings", "lettering", "Season's Greetings", "#1F4E3D",
        letter(vb, [
            {"font": "playfair-italic", "text": "Season's", "size": 56, "fill": "{{P}}"},
            {"font": "playfair-italic", "text": "Greetings", "size": 56, "fill": "{{P}}"},
        ], deco="line"),
        "0 0 240 90", 0.58, True)
    add("joy", "lettering", "Joy", RED,
        letter((160, 90), [{"font": "great-vibes", "text": "Joy", "size": 96, "fill": "{{P}}"}], deco="stars"),
        "0 0 160 90", 0.42, True)
    add("peace", "lettering", "Peace", "#1F4E3D",
        letter((180, 90), [{"font": "cinzel", "text": "PEACE", "size": 56, "tracking": 80, "fill": "{{P}}"}], deco="line"),
        "0 0 180 90", 0.45, True)
    add("love", "lettering", "Love", RED,
        letter((160, 90), [{"font": "great-vibes", "text": "Love", "size": 96, "fill": "{{P}}"}], deco="heart"),
        "0 0 160 90", 0.42, True)
    add("family", "lettering", "Family", "#1F4E3D",
        letter((200, 90), [{"font": "playfair-italic", "text": "Family", "size": 70, "fill": "{{P}}"}], deco="line"),
        "0 0 200 90", 0.5, True)

    # Celebration (9)
    add("balloons", "celebration", "Balloons", "#3D6B99", balloons())
    add("balloon", "celebration", "Balloon", "#3D6B99", balloon())
    add("confetti", "celebration", "Confetti", GOLD, confetti())
    add("cake", "celebration", "Birthday cake", "#8A3B2A", cake())
    add("party-hat", "celebration", "Party hat", "#3D6B99", party_hat())
    add("congrats", "celebration", "Congrats", "#1F4E3D",
        letter((220, 90), [{"font": "pacifico", "text": "Congrats", "size": 68, "fill": "{{P}}"}], deco="stars"),
        "0 0 220 90", 0.52, True)
    add("heart", "celebration", "Heart", RED, heart())
    add("hearts", "celebration", "Hearts", RED, hearts())
    add("happy-birthday", "celebration", "Happy Birthday", "#1F4E3D",
        letter((240, 90), [
            {"font": "pacifico", "text": "Happy", "size": 56, "fill": "{{P}}"},
            {"font": "pacifico", "text": "Birthday", "size": 56, "fill": "{{P}}"},
        ], deco="stars"),
        "0 0 240 90", 0.58, True)

    # Frames (10)
    add("ribbon", "frames", "Ribbon", RED, ribbon())
    add("banner", "frames", "Banner", RED_D, banner(), "0 0 140 80", 0.5, True)
    add("banner-notch", "frames", "Notched banner", "#1F4E3D", banner_notch(), "0 0 140 80", 0.5, True)
    add("label", "frames", "Label", "#1F4E3D", label(), "0 0 140 80", 0.5, True)
    add("flourish-corner", "frames", "Corner flourish", GOLD, flourish_corner())
    add("badge", "frames", "Badge", GOLD, badge())
    add("badge-scallop", "frames", "Scallop badge", GOLD, badge_scallop())
    add("circle", "frames", "Circle badge", "#1F4E3D", circle_badge())
    add("square", "frames", "Square badge", "#1F4E3D", square_badge())
    add("diamond", "frames", "Diamond", "#1F4E3D", diamond_badge())

    # Cute (7)
    add("paw-print", "cute", "Paw print", BROWN, paw_print())
    add("paw-prints", "cute", "Paw prints", BROWN, paw_prints())
    add("sparkle", "cute", "Sparkle", GOLD, sparkle())
    add("sparkles", "cute", "Sparkles", GOLD, sparkles())
    add("star-twinkle", "cute", "Twinkle star", GOLD, star_twinkle())
    add("rainbow", "cute", "Rainbow", "#5B8FA8", rainbow())
    add("heart-sparkle", "cute", "Sparkle heart", RED, heart_sparkle())

    return items

GROUPS = [
    ("holiday", "Holiday"),
    ("winter", "Winter"),
    ("lettering", "Lettering"),
    ("celebration", "Celebration"),
    ("frames", "Frames"),
    ("cute", "Cute"),
]

def js_escape(s):
    return json.dumps(s, ensure_ascii=False)

def emit_js(items):
    rows = []
    for it in items:
        rec = {
            "id": it["id"], "group": it["group"], "name": it["name"],
            "tintable": True, "tint": it["tint"], "viewBox": it["viewBox"],
            "template": it["template"],
        }
        if it.get("scale"):
            rec["scale"] = it["scale"]
        if it.get("wide"):
            rec["wide"] = True
        rows.append(rec)
    payload = json.dumps(rows, ensure_ascii=False)
    return f"""  /* Original Luma Prints sticker illustrations, hand-authored for this studio.
     Lettering outlines were converted from SIL Open Font License typefaces:
     Great Vibes (TypeSETit / Robert E. Leuschke), Playfair Display (Claus Eggers Sørensen),
     Pacifico (Vernon Adams, Barbara Lind, and Anja Meiners), Cinzel (Natanael Gama),
     and Dancing Script (Impallari Type). Font files are not bundled.
     No Canva assets or third-party clipart are used. */
  var STICKER_GROUP = "holiday";
  var STICKER_GROUPS = [
    {{ id: "holiday", label: "Holiday" }},
    {{ id: "winter", label: "Winter" }},
    {{ id: "lettering", label: "Lettering" }},
    {{ id: "celebration", label: "Celebration" }},
    {{ id: "frames", label: "Frames" }},
    {{ id: "cute", label: "Cute" }}
  ];

  function stickerPalette(c) {{
    return {{ P: c, PD: shade(c, -32), PL: shade(c, 40), PM: shade(c, -14) }};
  }}
  function stickerSvg(template, c) {{
    var p = stickerPalette(c || "#1F4E3D");
    return String(template).replace(/\\{{\\{{\\s*(P|PD|PL|PM)\\s*\\}}\\}}/g, function (_, k) {{ return p[k]; }});
  }}
  var STICKER_DATA = {payload};

  function stickerList() {{
    return STICKER_DATA.map(function (d) {{
      return {{
        id: d.id,
        group: d.group,
        name: d.name,
        tintable: d.tintable !== false,
        tint: d.tint,
        viewBox: d.viewBox,
        scale: d.scale,
        wide: !!d.wide,
        svg: function (c) {{ return stickerSvg(d.template, c); }}
      }};
    }});
  }}
"""

def emit_sheet_html(items):
    sections = []
    for gid, label in GROUPS:
        group = [it for it in items if it["group"] == gid]
        cards = []
        for it in group:
            svg = it["template"]
            # apply default tint for the sheet
            pal = {"P": it["tint"]}
            # simple shade
            def sh(hex_, amt):
                h = hex_.lstrip("#")
                if len(h) == 3:
                    h = "".join(c * 2 for c in h)
                def n(v):
                    return f"{max(0, min(255, v + amt)):02x}"
                r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
                return f"#{n(r)}{n(g)}{n(b)}"
            svg = (svg.replace("{{PL}}", sh(it["tint"], 40))
                     .replace("{{PD}}", sh(it["tint"], -32))
                     .replace("{{PM}}", sh(it["tint"], -14))
                     .replace("{{P}}", it["tint"]))
            wide = " wide" if it.get("wide") else ""
            cards.append(
                f'<figure class="card{wide}"><div class="art"><svg viewBox="{it["viewBox"]}" xmlns="http://www.w3.org/2000/svg">{svg}</svg></div>'
                f'<figcaption>{it["name"]}</figcaption></figure>'
            )
        sections.append(f'<section><h2>{label} <span>{len(group)}</span></h2><div class="grid">{"".join(cards)}</div></section>')
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Luma Prints sticker library</title>
<style>
  html,body{{margin:0;background:#F4EFE8;color:#2A2622;font-family:Georgia,"Times New Roman",serif}}
  .page{{max-width:1280px;margin:0 auto;padding:36px 40px 48px}}
  header{{display:flex;align-items:baseline;justify-content:space-between;gap:16px;border-bottom:1px solid #E6DED3;padding-bottom:16px;margin-bottom:28px}}
  .kicker{{margin:0;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#1F4E3D}}
  h1{{margin:6px 0 0;font:700 32px/1.1 Georgia,serif}}
  .count{{font:600 14px/1.3 ui-sans-serif,system-ui,sans-serif;color:#5C534A}}
  h2{{margin:0 0 14px;font:700 13px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#5C534A;display:flex;align-items:center;gap:8px}}
  h2 span{{background:#E8F0EC;color:#1F4E3D;border-radius:999px;padding:2px 8px;font-size:11px;letter-spacing:0}}
  section{{margin:0 0 28px}}
  .grid{{display:grid;grid-template-columns:repeat(8,1fr);gap:12px}}
  .card{{margin:0;background:#FAF7F2;border:1px solid #E6DED3;border-radius:14px;padding:10px 8px 8px;text-align:center}}
  .card.wide{{grid-column:span 2}}
  .art{{height:92px;display:flex;align-items:center;justify-content:center}}
  .art svg{{max-width:100%;max-height:88px;width:auto;height:88px}}
  .card.wide .art svg{{height:64px;width:100%}}
  figcaption{{margin-top:6px;font:600 11px/1.2 ui-sans-serif,system-ui,sans-serif;color:#5C534A}}
  footer{{margin-top:8px;padding-top:16px;border-top:1px solid #E6DED3;font:500 12px/1.5 ui-sans-serif,system-ui,sans-serif;color:#5C534A}}
</style></head>
<body><div class="page">
<header>
  <div><p class="kicker">Luma Prints</p><h1>Original sticker library</h1></div>
  <p class="count">{len(items)} stickers · 6 categories · for the design studio</p>
</header>
{''.join(sections)}
<footer>Hand-authored illustrations for Luma Prints. Lettering outlines use SIL Open Font License typefaces (Great Vibes, Playfair Display, Pacifico, Cinzel). No Canva elements or downloaded clipart.</footer>
</div></body></html>"""

def main():
    items = build_catalog()
    out_dir = Path("/tmp/luma-stickers")
    out_dir.mkdir(parents=True, exist_ok=True)
    js = emit_js(items)
    (out_dir / "sticker-data.js").write_text(js)
    (out_dir / "sticker-sheet.html").write_text(emit_sheet_html(items))
    counts = {}
    for it in items:
        counts[it["group"]] = counts.get(it["group"], 0) + 1
    print("stickers", len(items), counts)
    ids = [it["id"] for it in items]
    if len(ids) != len(set(ids)):
        raise SystemExit("duplicate ids")
    return items

if __name__ == "__main__":
    main()
