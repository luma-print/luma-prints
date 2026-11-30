"""Convert short phrases to SVG path outlines using SIL OFL fonts already on the machine.
The fonts themselves are not copied into the repo — only vector outlines of Luma's phrases.
"""
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.misc.transform import Transform

FONTS = {
    "great-vibes": "/usr/share/fonts/truetype/sand-box/google/Great Vibes/GreatVibes-Regular.ttf",
    "pacifico": "/usr/share/fonts/truetype/sand-box/google/Pacifico/Pacifico-Regular.ttf",
    "playfair-italic": ("/usr/share/fonts/truetype/sand-box/google/Playfair Display/PlayfairDisplay-Italic-VariableFont_wght.ttf", 600),
    "cinzel": ("/usr/share/fonts/truetype/sand-box/google/Cinzel/Cinzel-VariableFont_wght.ttf", 700),
    "dancing": ("/usr/share/fonts/truetype/sand-box/google/Dancing Script/DancingScript-VariableFont_wght.ttf", 600),
}

_cache = {}

def load_font(key):
    if key in _cache:
        return _cache[key]
    spec = FONTS[key]
    if isinstance(spec, tuple):
        font = instantiateVariableFont(TTFont(spec[0]), {"wght": spec[1]})
    else:
        font = TTFont(spec)
    _cache[key] = font
    return font

def _layout(font, text, font_size, tracking=0):
    upem = font["head"].unitsPerEm
    scale = font_size / upem
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    hmtx = font["hmtx"]
    x = 0.0
    commands = []
    bounds = None
    for ch in text:
        if ch in "’‘`":
            ch = "'"
        if ch == " ":
            adv = hmtx.metrics["space"][0] if "space" in getattr(hmtx, "metrics", {}) else upem * 0.33
            x += adv + tracking
            continue
        name = cmap.get(ord(ch))
        if not name:
            continue
        glyph = glyph_set[name]
        t = Transform(scale, 0, 0, -scale, x * scale, 0)
        pen = SVGPathPen(glyph_set)
        glyph.draw(TransformPen(pen, t))
        d = pen.getCommands()
        if d:
            commands.append(d)
        bp = BoundsPen(glyph_set)
        glyph.draw(TransformPen(bp, t))
        if bp.bounds:
            minx, miny, maxx, maxy = bp.bounds
            if bounds is None:
                bounds = [minx, miny, maxx, maxy]
            else:
                bounds[0] = min(bounds[0], minx)
                bounds[1] = min(bounds[1], miny)
                bounds[2] = max(bounds[2], maxx)
                bounds[3] = max(bounds[3], maxy)
        x += hmtx[name][0] + tracking
    return commands, bounds, x * scale

def fit_groups(groups, vb_w, vb_h, pad=10):
    """groups: list of (commands, bounds, fill, shadow_fill or None)
    Scale and center the union of bounds into the viewBox. Returns SVG markup."""
    alive = [g for g in groups if g[1]]
    if not alive:
        return ""
    minx = min(g[1][0] for g in alive)
    miny = min(g[1][1] for g in alive)
    maxx = max(g[1][2] for g in alive)
    maxy = max(g[1][3] for g in alive)
    bw = max(1e-3, maxx - minx)
    bh = max(1e-3, maxy - miny)
    scale = min((vb_w - 2 * pad) / bw, (vb_h - 2 * pad) / bh)
    tx = (vb_w - bw * scale) / 2 - minx * scale
    ty = (vb_h - bh * scale) / 2 - miny * scale
    out = []
    for commands, _b, fill, shadow in groups:
        if shadow:
            out.append(f'<g transform="translate({tx + 1.6:.2f} {ty + 1.8:.2f}) scale({scale:.5f})" fill="{shadow}">')
            for d in commands:
                out.append(f'<path d="{d}"/>')
            out.append("</g>")
        out.append(f'<g transform="translate({tx:.2f} {ty:.2f}) scale({scale:.5f})" fill="{fill}">')
        for d in commands:
            out.append(f'<path d="{d}"/>')
        out.append("</g>")
    return "".join(out)

def line(font_key, text, size, tracking=0):
    return _layout(load_font(font_key), text, size, tracking)

def stacked(lines, gap=0.12):
    """lines: list of (commands, bounds). Stack vertically with relative gap, return new groups bounds in a shared space."""
    items = []
    heights = []
    widths = []
    for commands, bounds, *_rest in lines:
        if not bounds:
            heights.append(0); widths.append(0); continue
        heights.append(bounds[3] - bounds[1])
        widths.append(bounds[2] - bounds[0])
    total_h = sum(heights) + gap * (max(0, len(heights) - 1)) * (sum(heights) / max(1, len(heights)))
    # use absolute gap based on mean height
    mean_h = (sum(heights) / max(1, len([h for h in heights if h]))) if heights else 1
    abs_gap = gap * mean_h
    total_h = sum(heights) + abs_gap * (len(heights) - 1)
    y = 0
    moved = []
    max_w = max(widths) if widths else 1
    for (commands, bounds, *rest), h, w in zip(lines, heights, widths):
        if not bounds:
            continue
        # center this line in x, place at y
        dx = (max_w - w) / 2 - bounds[0]
        dy = y - bounds[1]
        t = Transform(1, 0, 0, 1, dx, dy)
        # transform path commands is hard; instead record offset and raw commands
        moved.append((commands, [bounds[0] + dx, bounds[1] + dy, bounds[2] + dx, bounds[3] + dy], rest, dx, dy))
        y += h + abs_gap
    # We need to apply dx,dy to paths via a group transform later; stash in bounds only
    # and wrap each line in a translate when emitting. Return a special structure.
    return moved, [0, 0, max_w, y - abs_gap if len(heights) else 0]

def stacked_svg(line_specs, vb_w, vb_h, pad=10, shadow=None):
    """line_specs: list of dicts {font, text, size, tracking, fill}
    Stack centered lines and fit into viewBox."""
    laid = []
    for spec in line_specs:
        cmds, bounds, _w = line(spec["font"], spec["text"], spec.get("size", 72), spec.get("tracking", 0))
        laid.append((cmds, bounds, spec.get("fill", "{{P}}")))
    moved, _union = stacked([(c, b, f) for c, b, f in laid])
    # Build groups with translates baked as an extra group, compute union bounds
    groups = []
    for commands, bounds, rest, dx, dy in moved:
        fill = rest[0] if rest else "{{P}}"
        # Represent as commands with a pre-transform; we'll wrap in <g transform=translate>
        groups.append((commands, bounds, fill, dx, dy))
    if not groups:
        return ""
    minx = min(g[1][0] for g in groups)
    miny = min(g[1][1] for g in groups)
    maxx = max(g[1][2] for g in groups)
    maxy = max(g[1][3] for g in groups)
    bw = max(1e-3, maxx - minx)
    bh = max(1e-3, maxy - miny)
    scale = min((vb_w - 2 * pad) / bw, (vb_h - 2 * pad) / bh)
    tx = (vb_w - bw * scale) / 2 - minx * scale
    ty = (vb_h - bh * scale) / 2 - miny * scale
    out = []
    for commands, _b, fill, dx, dy in groups:
        # path coords are in original glyph space (before dx,dy). Wait:
        # _layout already placed glyphs along x, y=0 baseline.
        # stacked() computed dx,dy to move that line, and bounds include dx,dy,
        # but commands were NOT transformed. So we must translate by dx,dy first,
        # then the global fit scale/tx/ty.
        # Final: translate(tx,ty) scale(s) translate(dx,dy) paths
        if shadow:
            out.append(
                f'<g transform="translate({tx + 1.4:.2f} {ty + 1.6:.2f}) scale({scale:.5f}) translate({dx:.2f} {dy:.2f})" fill="{shadow}">'
            )
            for d in commands:
                out.append(f'<path d="{d}"/>')
            out.append("</g>")
        out.append(
            f'<g transform="translate({tx:.2f} {ty:.2f}) scale({scale:.5f}) translate({dx:.2f} {dy:.2f})" fill="{fill}">'
        )
        for d in commands:
            out.append(f'<path d="{d}"/>')
        out.append("</g>")
    return "".join(out)
