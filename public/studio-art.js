/* Luma Prints original template artwork.
   Every pattern and ornament here is drawn in code (SVG) for Luma Prints:
   gingham, tartan, buffalo check and candy stripes are built from plain
   rectangles; holly, mistletoe, pine, pinecones and bows are simple hand-made
   paths. No third-party design assets.

   Each art set has up to three layers, all on a 500 x 700 canvas (5x7 card):
     bg     full-page pattern or colour (replaced if the customer picks a background)
     panel  label/ticket/colour blocks that sit under the photo frames
     over   ornaments and rules that sit above the photo frames
   Layouts (photo frame positions) live next to the art so they always line up. */
(function (global) {
  "use strict";

  var W = 500, H = 700;

  function svg(body, defs) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W * 3 + '" height="' + H * 3 + '" viewBox="0 0 ' + W + " " + H + '">' +
      (defs ? "<defs>" + defs + "</defs>" : "") + body + "</svg>";
  }
  function g(tf, body) { return '<g transform="' + tf + '">' + body + "</g>"; }
  function rect(x, y, w, h, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (extra || "") + "/>"; }
  function line(x1, y1, x2, y2, stroke, sw, extra) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + (extra || "") + "/>"; }

  /* ---------- Fabric and paper patterns ---------- */

  // Fine diagonal twill so woven patterns read as cloth, not flat blocks.
  function twill(id, color, opacity) {
    return '<pattern id="' + id + '" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      rect(0, 0, 1.2, 4, color, ' opacity="' + opacity + '"') + "</pattern>";
  }

  // Two-colour check (gingham or buffalo): base, single band, band crossing.
  function check(cell, base, band, cross, texture) {
    var c = cell, h = cell / 2;
    var defs = '<pattern id="chk" width="' + c + '" height="' + c + '" patternUnits="userSpaceOnUse">' +
      rect(0, 0, c, c, base) + rect(0, 0, h, c, band) + rect(0, 0, c, h, band) + rect(0, 0, h, h, cross) +
      // soft woven edges where bands meet
      rect(h - 1, 0, 1, c, cross, ' opacity=".18"') + rect(0, h - 1, c, 1, cross, ' opacity=".18"') +
      "</pattern>" + twill("tw", texture || "#000", 1);
    return svg(rect(0, 0, W, H, "url(#chk)") + rect(0, 0, W, H, "url(#tw)", ' opacity=".07"'), defs);
  }

  // Tartan: a sett of stripes repeated in both directions, with twill on top.
  function tartan(base, sett, size, texture) {
    var defs = '<pattern id="tt" width="' + size + '" height="' + size + '" patternUnits="userSpaceOnUse">' + rect(0, 0, size, size, base);
    sett.forEach(function (s) {
      var op = s.o == null ? 1 : s.o;
      defs += rect(s.at, 0, s.w, size, s.c, ' opacity="' + op + '"');
      defs += rect(0, s.at, size, s.w, s.c, ' opacity="' + op * 0.85 + '"');
    });
    defs += "</pattern>" + twill("tw", texture || "#000", 1);
    return svg(rect(0, 0, W, H, "url(#tt)") + rect(0, 0, W, H, "url(#tw)", ' opacity=".09"'), defs);
  }

  function stripes(a, b, period, angle) {
    var defs = '<pattern id="st" width="' + period + '" height="' + period + '" patternUnits="userSpaceOnUse" patternTransform="rotate(' + angle + ')">' +
      rect(0, 0, period, period, b) + rect(0, 0, period / 2, period, a) + "</pattern>" + twill("tw", "#7a2a1a", 1);
    return svg(rect(0, 0, W, H, "url(#st)") + rect(0, 0, W, H, "url(#tw)", ' opacity=".05"'), defs);
  }

  function flat(color) { return svg(rect(0, 0, W, H, color)); }

  /* ---------- Panel shapes ---------- */

  // Rectangle with a gently waving (scalloped) edge.
  function wavyRect(x, y, w, h, amp, period) {
    var d = "M" + x + " " + y, i, n, step;
    function edge(x0, y0, x1, y1, nx, ny) {
      var len = Math.hypot(x1 - x0, y1 - y0);
      n = Math.max(2, Math.round(len / period));
      step = 1 / n;
      var out = "";
      for (i = 0; i < n; i++) {
        var t0 = i * step, t1 = (i + 1) * step, tm = (t0 + t1) / 2;
        var mx = x0 + (x1 - x0) * tm + nx * amp, my = y0 + (y1 - y0) * tm + ny * amp;
        var ex = x0 + (x1 - x0) * t1, ey = y0 + (y1 - y0) * t1;
        out += " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + ex.toFixed(1) + " " + ey.toFixed(1);
      }
      return out;
    }
    d += edge(x, y, x + w, y, 0, -1) + edge(x + w, y, x + w, y + h, 1, 0) + edge(x + w, y + h, x, y + h, 0, 1) + edge(x, y + h, x, y, -1, 0) + "Z";
    return d;
  }

  // Rounded scallops (bumps outward) all the way round.
  function scallopRect(x, y, w, h, r) {
    var d = "M" + x + " " + y;
    function run(x0, y0, x1, y1) {
      var len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / (2 * r))), out = "";
      for (var i = 1; i <= n; i++) {
        var ex = x0 + (x1 - x0) * i / n, ey = y0 + (y1 - y0) * i / n;
        out += " A" + (len / n / 2).toFixed(2) + " " + (len / n / 2).toFixed(2) + " 0 0 1 " + ex.toFixed(1) + " " + ey.toFixed(1);
      }
      return out;
    }
    return d + run(x, y, x + w, y) + run(x + w, y, x + w, y + h) + run(x + w, y + h, x, y + h) + run(x, y + h, x, y) + "Z";
  }

  // Ticket: rectangle with concave (notched) quarter-circle corners.
  function ticket(x, y, w, h, r) {
    return "M" + (x + r) + " " + y + " H" + (x + w - r) + " A" + r + " " + r + " 0 0 0 " + (x + w) + " " + (y + r) +
      " V" + (y + h - r) + " A" + r + " " + r + " 0 0 0 " + (x + w - r) + " " + (y + h) +
      " H" + (x + r) + " A" + r + " " + r + " 0 0 0 " + x + " " + (y + h - r) +
      " V" + (y + r) + " A" + r + " " + r + " 0 0 0 " + (x + r) + " " + y + " Z";
  }

  // Arch: straight sides with a half-round top.
  function arch(x, y, w, h) {
    var r = w / 2;
    return "M" + x + " " + (y + h) + " V" + (y + r) + " A" + r + " " + r + " 0 0 1 " + (x + w) + " " + (y + r) + " V" + (y + h) + " Z";
  }

  // Label with concave corners and softly bowed sides.
  function bracket(x, y, w, h, r) {
    var mx = x + w / 2, my = y + h / 2;
    return "M" + (x + r) + " " + y + " Q" + mx + " " + (y - 10) + " " + (x + w - r) + " " + y +
      " A" + r + " " + r + " 0 0 0 " + (x + w) + " " + (y + r) +
      " Q" + (x + w + 10) + " " + my + " " + (x + w) + " " + (y + h - r) +
      " A" + r + " " + r + " 0 0 0 " + (x + w - r) + " " + (y + h) +
      " Q" + mx + " " + (y + h + 10) + " " + (x + r) + " " + (y + h) +
      " A" + r + " " + r + " 0 0 0 " + x + " " + (y + h - r) +
      " Q" + (x - 10) + " " + my + " " + x + " " + (y + r) +
      " A" + r + " " + r + " 0 0 0 " + (x + r) + " " + y + " Z";
  }

  function path(d, fill, stroke, sw, extra) {
    return '<path d="' + d + '" fill="' + (fill || "none") + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + sw + '"' : "") + (extra || "") + "/>";
  }
  function shadow(d) { return path(d, "#000", null, 0, ' opacity=".18" transform="translate(0 3)" filter="url(#blur)"'); }
  var BLUR = '<filter id="blur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4"/></filter>';

  /* ---------- Ornaments (all original) ---------- */

  var HOLLY_LEAF = "M0 0 L4 -4.5 L7 -3 L10 -7.5 L13 -4.5 L17 -8.5 L19 -4.5 L25 -5 L22 0 L25 5 L19 4.5 L17 8.5 L13 4.5 L10 7.5 L7 3 L4 4.5 Z";
  function hollyLeaf(x, y, rot, s, shade) {
    return g("translate(" + x + " " + y + ") rotate(" + rot + ") scale(" + s + ")",
      path(HOLLY_LEAF, shade || "#2F6B3A", "#1F4A28", 0.6) + line(1, 0, 22, 0, "#6E9A5C", 0.9, ' stroke-linecap="round"'));
  }
  function berry(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#berry)"/>' +
      '<circle cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.35) + '" r="' + r * 0.28 + '" fill="#fff" opacity=".55"/>';
  }
  var BERRY_DEF = '<radialGradient id="berry" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#E0453F"/><stop offset=".7" stop-color="#B4161F"/><stop offset="1" stop-color="#7E0F16"/></radialGradient>';
  // A sprig: 3 leaves fanned out with a berry cluster at the centre.
  function holly(x, y, s, rot) {
    s = s || 1;
    return g("translate(" + x + " " + y + ") rotate(" + (rot || 0) + ") scale(" + s + ")",
      hollyLeaf(0, 0, -150, 1.05, "#2E6A3B") + hollyLeaf(0, 0, -30, 1.05, "#357540") + hollyLeaf(0, 0, 95, 0.85, "#28603A") +
      berry(-3, -2, 4) + berry(3.5, -3, 4) + berry(0.5, 3, 4));
  }

  // Mistletoe: a curving stem with paired soft oval leaves and white berries.
  function mistletoe(x, y, s, rot, flip, flipY) {
    var body = path("M0 0 C 20 -10, 45 -18, 75 -40 S 110 -95, 112 -120", null, "#7C8A4E", 2.2, ' stroke-linecap="round"');
    var leaves = [[18, -7, -20], [34, -14, -45], [52, -24, -10], [66, -36, -60], [82, -52, -20], [94, -70, -75], [104, -90, -35], [110, -108, -80]];
    leaves.forEach(function (l, i) {
      var side = i % 2 ? 1 : -1;
      body += g("translate(" + l[0] + " " + l[1] + ") rotate(" + (l[2] + side * 55) + ")",
        path("M0 0 C 6 -7, 22 -8, 30 0 C 22 8, 6 7, 0 0 Z", i % 3 ? "#8EA266" : "#7A9157", "#5E7240", 0.5) +
        line(2, 0, 26, 0, "#B7C58E", 0.7, ' opacity=".8"'));
    });
    [[60, -30], [88, -60], [101, -84], [46, -18]].forEach(function (b) {
      body += '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="3.2" fill="#F4F1E4" stroke="#C9CDB0" stroke-width=".6"/>';
    });
    return g("translate(" + x + " " + y + ") rotate(" + (rot || 0) + ") scale(" + (flip ? -s : s) + " " + (flipY ? -s : s) + ")", body);
  }

  // Pine sprig: a stem with short needles on both sides.
  function pine(x, y, len, rot, s, color) {
    var c = color || "#3E6B46", body = path("M0 0 L" + len + " 0", null, "#6B4E32", 1.6, ' stroke-linecap="round"');
    for (var i = 4; i < len; i += 3.2) {
      var k = Math.min(1, (len - i) / (len * 0.35)) * 7 + 2;
      body += line(i, 0, i + k * 0.55, -k, c, 1.1, ' stroke-linecap="round"') + line(i, 0, i + k * 0.55, k, c, 1.1, ' stroke-linecap="round"');
    }
    return g("translate(" + x + " " + y + ") rotate(" + (rot || 0) + ") scale(" + (s || 1) + ")", body);
  }
  function pinecone(x, y, s, rot) {
    var body = '<ellipse cx="0" cy="0" rx="10" ry="15" fill="#6E4527"/>';
    for (var r = -11; r <= 11; r += 4.5) {
      for (var c = -7; c <= 7; c += 4.6) {
        if ((c * c) / 100 + (r * r) / 225 > 0.9) continue;
        body += path("M" + (c - 2.6) + " " + r + " Q" + c + " " + (r + 4.2) + " " + (c + 2.6) + " " + r, "#8A5A33", "#4D2F18", 0.7);
      }
    }
    return g("translate(" + x + " " + y + ") rotate(" + (rot || 0) + ") scale(" + (s || 1) + ")", body);
  }

  // Bow: two loops, a knot and two tails, with a soft fold shadow.
  function bow(x, y, s, color, dark) {
    var c = color || "#C3242C", d = dark || "#8C141B";
    var body = '<linearGradient id="bowg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + d + '"/></linearGradient>' +
      path("M-4 2 C -18 26, -26 40, -34 60 L -24 56 L -18 66 C -12 44, -6 24, 0 4 Z", "url(#bowg)", d, 0.8) +
      path("M4 2 C 18 26, 26 40, 34 60 L 24 56 L 18 66 C 12 44, 6 24, 0 4 Z", "url(#bowg)", d, 0.8) +
      path("M-4 -2 C -20 -28, -52 -30, -56 -10 C -58 6, -30 10, -4 4 Z", "url(#bowg)", d, 0.9) +
      path("M4 -2 C 20 -28, 52 -30, 56 -10 C 58 6, 30 10, 4 4 Z", "url(#bowg)", d, 0.9) +
      path("M-8 -6 C -22 -20, -42 -20, -46 -10", null, "#E25A5F", 1.2, ' opacity=".6" stroke-linecap="round"') +
      path("M8 -6 C 22 -20, 42 -20, 46 -10", null, "#E25A5F", 1.2, ' opacity=".6" stroke-linecap="round"') +
      '<ellipse cx="0" cy="0" rx="9" ry="8" fill="' + d + '"/><ellipse cx="-1.5" cy="-1.5" rx="6" ry="5" fill="' + c + '"/>';
    return g("translate(" + x + " " + y + ") scale(" + (s || 1) + ")", body);
  }

  // Divider: a fine line with a small diamond (or berries) in the middle.
  function diamondRule(cx, y, half, color, sw) {
    return line(cx - half, y, cx - 8, y, color, sw || 0.8) + line(cx + 8, y, cx + half, y, color, sw || 0.8) +
      path("M" + (cx - 6) + " " + y + " L" + cx + " " + (y - 3.5) + " L" + (cx + 6) + " " + y + " L" + cx + " " + (y + 3.5) + " Z", color);
  }
  function arrowRule(x1, x2, y, color, dir) {
    var tip = dir > 0 ? x2 : x1, back = dir > 0 ? -6 : 6;
    return line(x1, y, x2, y, color, 0.8) + path("M" + (tip + back) + " " + (y - 3) + " L" + tip + " " + y + " L" + (tip + back) + " " + (y + 3), null, color, 0.8);
  }
  // Tiny laurel sprig for dividers next to names and years.
  function laurel(x, y, len, color, flip) {
    var body = line(0, 0, len, 0, color, 0.9);
    for (var i = 4; i < len - 2; i += 6) {
      body += g("translate(" + i + " 0) rotate(-35)", path("M0 0 C 2 -2.5, 6 -2.5, 8 0 C 6 2.5, 2 2.5, 0 0 Z", color));
      body += g("translate(" + (i + 3) + " 0) rotate(35)", path("M0 0 C 2 -2.5, 6 -2.5, 8 0 C 6 2.5, 2 2.5, 0 0 Z", color));
    }
    return g("translate(" + x + " " + y + ") scale(" + (flip ? -1 : 1) + " 1)", body);
  }
  function cornerFlourish(x, y, rot, color) {
    return g("translate(" + x + " " + y + ") rotate(" + rot + ")",
      path("M0 14 L0 0 L14 0", null, color, 1) + path("M3 12 C 3 6, 6 3, 12 3", null, color, 0.8) + '<circle cx="5" cy="5" r="1.4" fill="' + color + '"/>');
  }

  function over(body, extraDefs) { return svg(body, BERRY_DEF + BLUR + (extraDefs || "")); }

  /* ---------- Art sets and their layouts ---------- */

  var ART = {};
  var LAYOUTS = [];
  function layout(id, name, slots) {
    LAYOUTS.push({ id: id, name: name, hidden: true, texts: [], slots: slots });
  }
  function slot(id, x, y, w, h, shape) {
    var s = { id: id, x: +(x / W).toFixed(4), y: +(y / H).toFixed(4), w: +(w / W).toFixed(4), h: +(h / H).toFixed(4) };
    if (shape) s.shape = shape;
    return s;
  }
  function frameRect(x, y, w, h, color, sw) { return rect(x, y, w, h, "none", ' stroke="' + color + '" stroke-width="' + (sw || 1) + '"'); }

  /* Classic Holiday (v2): large photo frames that fill most of the card. */

  // A loose ribbon curl (for bow tails and bottom flourishes).
  function ribbon(d, color, sw) { return path(d, null, color, sw || 2, ' stroke-linecap="round" stroke-linejoin="round"'); }
  // Thin photo mat line just outside a frame.
  function mat(s, color, sw, gap) {
    gap = gap == null ? 3 : gap;
    return frameRect(s.x - gap, s.y - gap, s.w + gap * 2, s.h + gap * 2, color, sw || 1.2);
  }

  // Mistletoe garland: a curving stem (cubic Bezier) with paired leaves and
  // white berry clusters placed along it.
  function mistletoeArc(p0, c1, c2, p3, opts) {
    opts = opts || {};
    function pt(t) {
      var u = 1 - t;
      return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]];
    }
    var out = path("M" + p0.join(" ") + " C " + c1.join(" ") + ", " + c2.join(" ") + ", " + p3.join(" "), null, "#6F7F45", 2.2, ' stroke-linecap="round"');
    var n = opts.leaves || 14, size = opts.size || 1;
    for (var i = 1; i < n; i++) {
      var t = i / n, a = pt(t), b = pt(Math.min(1, t + 0.01));
      var ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      for (var side = -1; side <= 1; side += 2) {
        var k = size * (0.8 + 0.25 * Math.sin(i * 1.7 + side));
        out += g("translate(" + a[0].toFixed(1) + " " + a[1].toFixed(1) + ") rotate(" + (ang + side * (48 + (i % 3) * 8)).toFixed(1) + ") scale(" + k.toFixed(2) + ")",
          line(0, 0, 8, 0, "#6F7F45", 1.2) +
          path("M6 0 C 12 -8, 30 -9, 40 0 C 30 9, 12 8, 6 0 Z", (i + side) % 3 ? "#7E9653" : "#6A8146", "#4E6235", 0.6) +
          line(9, 0, 36, 0, "#B7C58E", 0.7, ' opacity=".7"'));
      }
      if (i % 3 === 1) {
        [[4, -5], [-3, 3], [6, 4]].forEach(function (d) {
          out += '<circle cx="' + (a[0] + d[0] * size).toFixed(1) + '" cy="' + (a[1] + d[1] * size).toFixed(1) + '" r="' + (3.4 * size).toFixed(1) + '" fill="#F6F3E6" stroke="#C9CDB0" stroke-width=".6"/>';
        });
      }
    }
    return out;
  }

  // Classic 1 · Sage Gingham Mistletoe (v2)
  (function () {
    var p = { x: 20, y: 18, w: 460, h: 664 };
    var s = { x: 50, y: 58, w: 400, h: 470 };
    ART["sage-gingham"] = {
      bg: check(64, "#ECF0E6", "#B0C4A8", "#849C7A", "#2f4a2a"),
      panel: svg(shadow(scallopRect(p.x, p.y, p.w, p.h, 9)) + path(scallopRect(p.x, p.y, p.w, p.h, 9), "#F8F1E5", "#2E5333", 2.6), BLUR),
      over: over(
        // mistletoe garlands curving down both sides of the photo
        mistletoeArc([176, 146], [64, 196], [40, 420], [150, 540], { leaves: 14, size: 1.12 }) +
        mistletoeArc([92, 300], [120, 310], [140, 330], [150, 356], { leaves: 4, size: 0.8 }) +
        mistletoeArc([324, 146], [436, 196], [460, 420], [350, 540], { leaves: 14, size: 1.12 }) +
        mistletoeArc([408, 300], [380, 310], [360, 330], [350, 356], { leaves: 4, size: 0.8 }) +
        // red bow at the top with a tail falling down the left
        ribbon("M244 60 C 220 80, 190 92, 172 130 C 164 146, 160 160, 158 172", "#B31B22", 3) +
        ribbon("M256 60 C 282 74, 318 82, 336 96", "#B31B22", 3) +
        bow(250, 56, 0.95, "#C0222B", "#86121A") +
        laurel(150, 614, 56, "#8A9A62") + laurel(350, 614, 56, "#8A9A62", true) +
        laurel(196, 662, 34, "#8A9A62") + laurel(304, 662, 34, "#8A9A62", true))
    };
    layout("art-oval-mistletoe", "Large photo (mistletoe)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Classic 2 · Navy Tartan Ticket (v2)
  (function () {
    var p = { x: 8, y: 6, w: 484, h: 688 };
    var s = { x: 34, y: 116, w: 432, h: 492 };
    ART["navy-tartan"] = {
      bg: tartan("#121C33", [
        { at: 0, w: 46, c: "#0D162B", o: 0.85 }, { at: 70, w: 30, c: "#24406A", o: 0.38 },
        { at: 58, w: 2.2, c: "#E6E6E2", o: 0.9 }, { at: 112, w: 2, c: "#A3303A", o: 0.95 },
        { at: 22, w: 1.6, c: "#A3303A", o: 0.9 }, { at: 132, w: 10, c: "#0D162B", o: 0.6 }
      ], 150, "#000"),
      panel: svg(path(ticket(p.x, p.y, p.w, p.h, 20), "#F5E8D5") +
        path(ticket(p.x + 6, p.y + 6, p.w - 12, p.h - 12, 15), null, "#8B2A2A", 2.4) +
        path(ticket(p.x + 12, p.y + 12, p.w - 24, p.h - 24, 10), null, "#8B2A2A", 0.9)),
      over: over(
        mat(s, "#CFC4B2", 1.4) +
        pine(244, 46, 66, 186, 0.9, "#B69A62") + pine(256, 46, 66, -6, 0.9, "#B69A62") + pinecone(250, 46, 0.62, 0) +
        arrowRule(122, 170, 44, "#B69A62", 1) + arrowRule(330, 378, 44, "#B69A62", -1) +
        line(80, 632, 226, 632, "#B69A62", 0.9) + line(274, 632, 420, 632, "#B69A62", 0.9) +
        g("translate(250 630)", hollyLeaf(0, 0, -160, 0.8, "#B69A62") + hollyLeaf(0, 0, -20, 0.8, "#B69A62")) +
        berry(246, 634, 3.4) + berry(254, 634, 3.4))
    };
    layout("art-wide-ticket", "Large photo (ticket)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Classic 3 · Buffalo Check Holly (v2)
  (function () {
    var p = { x: 22, y: 22, w: 456, h: 656 };
    var s = { x: 62, y: 56, w: 376, h: 522 };
    ART["buffalo-check"] = {
      bg: check(130, "#F3EBDF", "#B02A30", "#7A141C", "#3a0a0a"),
      panel: svg(shadow(scallopRect(p.x, p.y, p.w, p.h, 9)) + path(scallopRect(p.x, p.y, p.w, p.h, 9), "#F8F0E4"), BLUR),
      over: over(
        mat(s, "#BDB4A6", 1.6) +
        // corner and side holly
        holly(58, 92, 1.25, -30) + hollyLeaf(40, 74, -140, 1.1) +
        ribbon("M92 98 C 110 108, 126 92, 140 100 S 160 112, 174 98", "#D2463F", 1.4) +
        holly(84, 180, 1.4, -70) + hollyLeaf(66, 166, -120, 1.2) +
        holly(74, 262, 1.3, -100) + hollyLeaf(60, 280, 160, 1.2) +
        // top-right garland
        laurel(218, 70, 56, "#C9A96A") + laurel(330, 70, 56, "#C9A96A", true) +
        holly(278, 64, 1.35, 0) + hollyLeaf(262, 52, -150, 1.2) + hollyLeaf(296, 52, -30, 1.2) +
        ribbon("M318 68 C 336 56, 352 80, 370 66 S 398 60, 412 66", "#D2463F", 1.4) +
        holly(424, 64, 1.1, 20) + hollyLeaf(440, 52, -40, 1.1) +
        diamondRule(250, 600, 104, "#A3202A", 0.9) +
        laurel(170, 668, 30, "#3E6B46") + laurel(330, 668, 30, "#3E6B46", true) + berry(204, 668, 2.6) + berry(296, 668, 2.6))
    };
    layout("art-arch-holly", "Large photo (holly)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Classic 4 · Green Tartan Gold (v2)
  (function () {
    var s = { x: 40, y: 196, w: 420, h: 418 };
    function archPanel(x0, top, x1, spring, bottom) {
      var cx = (x0 + x1) / 2;
      return "M" + x0 + " " + bottom + " V" + spring + " C " + x0 + " " + (top + 70) + ", " + (cx - 120) + " " + top + ", " + cx + " " + top +
        " C " + (cx + 120) + " " + top + ", " + x1 + " " + (top + 70) + ", " + x1 + " " + spring + " V" + bottom + " Z";
    }
    function sprig(x, flip) {
      var f = flip ? -1 : 1;
      return g("translate(" + x + " 0) scale(" + f + " 1)",
        pine(0, 410, 150, -84, 1.3, "#2F5A3A") + pine(2, 392, 110, -66, 1.2, "#4A7A52") + pine(-2, 372, 90, -100, 1.15, "#6C8F5E") +
        pine(4, 300, 70, -52, 1.1, "#55805A") + pine(6, 330, 60, -118, 1.05, "#3E6B46") +
        pinecone(12, 352, 1.25, 8) + holly(8, 300, 0.7, -30) + holly(14, 380, 0.55, 40) +
        ribbon("M2 404 C -10 420, 4 432, 12 422", "#B8954A", 1.2));
    }
    ART["green-tartan"] = {
      bg: tartan("#10281C", [
        { at: 0, w: 52, c: "#0A1912", o: 0.85 }, { at: 80, w: 34, c: "#2A5236", o: 0.7 },
        { at: 66, w: 2.2, c: "#D4B460", o: 0.8 }, { at: 120, w: 2, c: "#9C3A2C", o: 0.8 },
        { at: 30, w: 1.4, c: "#9C3A2C", o: 0.7 }, { at: 140, w: 3, c: "#8FB08A", o: 0.35 }
      ], 160, "#000"),
      panel: svg(shadow(archPanel(22, 12, 478, 210, 690)) + path(archPanel(22, 12, 478, 210, 690), "#F6EFE3", "#B8954A", 1.4), BLUR),
      over: over(
        rect(s.x - 5, s.y - 5, s.w + 10, s.h + 10, "none", ' stroke="#B08D45" stroke-width="5"') +
        holly(250, 46, 0.9, 0) + laurel(208, 52, 30, "#C2A15C") + laurel(292, 52, 30, "#C2A15C", true) +
        sprig(58, false) + sprig(442, true) +
        diamondRule(250, 626, 58, "#B8954A", 0.8) +
        laurel(188, 668, 24, "#B8954A") + laurel(312, 668, 24, "#B8954A", true))
    };
    layout("art-arch-pine", "Large photo (gold frame)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Classic 5 · Candy Cane Stripe (v2)
  (function () {
    var p = { x: 22, y: 22, w: 456, h: 656 };
    var s = { x: 56, y: 64, w: 386, h: 534 };
    ART["candy-cane"] = {
      bg: stripes("#C41E32", "#F8F0E3", 64, -40),
      panel: svg(path(scallopRect(p.x - 3, p.y - 3, p.w + 6, p.h + 6, 10), "#D9584C") + path(scallopRect(p.x, p.y, p.w, p.h, 9), "#F8F0E4")),
      over: over(
        mat(s, "#D8CCBC", 1.4) +
        bow(250, 60, 1.45, "#D2232C", "#8F1219") +
        holly(58, 662, 1.0, -15) + holly(442, 662, 1.0, 15) +
        ribbon("M80 668 C 100 656, 116 676, 134 664 S 152 656, 160 666", "#D25145", 1.2) +
        ribbon("M420 668 C 400 656, 384 676, 366 664 S 348 656, 340 666", "#D25145", 1.2))
    };
    layout("art-wide-bow", "Large photo (bow)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Classic 6 · Two-Photo Plaid (v2)
  (function () {
    var p = { x: 10, y: 8, w: 480, h: 684 };
    var l = { x: 28, y: 164, w: 219, h: 454 }, r = { x: 253, y: 164, w: 219, h: 454 };
    function corners(b) {
      return cornerFlourish(b.x + 5, b.y + 5, 0, "#B8954A") + cornerFlourish(b.x + b.w - 5, b.y + 5, 90, "#B8954A") +
        cornerFlourish(b.x + b.w - 5, b.y + b.h - 5, 180, "#B8954A") + cornerFlourish(b.x + 5, b.y + b.h - 5, 270, "#B8954A");
    }
    ART["royal-plaid"] = {
      bg: tartan("#9A1822", [
        { at: 0, w: 40, c: "#6E0F17", o: 0.9 }, { at: 54, w: 16, c: "#1F3A2A", o: 0.85 }, { at: 76, w: 8, c: "#1C2742", o: 0.85 },
        { at: 47, w: 2, c: "#E2B748", o: 0.9 }, { at: 96, w: 1.6, c: "#F2EEE4", o: 0.85 }, { at: 122, w: 12, c: "#6E0F17", o: 0.6 },
        { at: 140, w: 2, c: "#E2B748", o: 0.8 }
      ], 156, "#000"),
      panel: svg(path(ticket(p.x, p.y, p.w, p.h, 20), "#F5E8D5") +
        path(ticket(p.x + 7, p.y + 7, p.w - 14, p.h - 14, 14), null, "#8E1B22", 1.6)),
      over: over(
        mat(l, "#D6CCBC", 1.2) + mat(r, "#D6CCBC", 1.2) + corners(l) + corners(r) +
        pine(246, 62, 56, 184, 1, "#3E6B46") + pine(254, 62, 56, -4, 1, "#3E6B46") +
        pine(246, 58, 40, 200, 0.85, "#55805A") + pine(254, 58, 40, -20, 0.85, "#55805A") + holly(250, 60, 0.85, 0) +
        diamondRule(250, 148, 176, "#B8954A", 0.8) + cornerFlourish(78, 144, 0, "#B8954A") + cornerFlourish(422, 144, 90, "#B8954A") +
        holly(58, 648, 0.85, -20) + holly(442, 648, 0.85, 20) +
        arrowRule(150, 200, 676, "#B8954A", 1) + arrowRule(300, 350, 676, "#B8954A", -1))
    };
    layout("art-two-plaid", "Two large photos (plaid)", [slot("left", l.x, l.y, l.w, l.h), slot("right", r.x, r.y, r.w, r.h)]);
  })();

  /* ---------- Modern sets: colour blocks and fine rules ---------- */

  ART["modern-minimal"] = {
    bg: flat("#FBF6EE"),
    over: svg(frameRect(47, 57.5, 418, 235, "#163626", 3) + rect(40, 434, 99, 1.6, "#D9705A"))
  };
  layout("art-top-wide", "Top photo", [slot("main", 47, 57.5, 418, 235)]);

  ART["modern-block"] = {
    bg: flat("#FCF3E5"),
    panel: svg(rect(0, 297, 500, 403, "#0B3A24")),
    over: svg(frameRect(78, 36, 344, 233, "#E3DACA", 3) + frameRect(86, 44, 328, 217, "#EFE8DC", 1))
  };
  layout("art-top-block", "Top photo, colour block", [slot("main", 86, 44, 328, 217)]);

  ART["modern-bleed"] = {
    bg: flat("#173424"),
    over: svg(rect(36, 583, 30, 1.4, "#E8E1D4"))
  };
  layout("art-top-bleed", "Full-width photo", [slot("main", 0, 0, 500, 397)]);

  ART["modern-navy"] = {
    bg: flat("#0B1B33"),
    over: svg(frameRect(52, 58, 404, 290, "#EDE6DA", 1.4) + frameRect(56, 62, 396, 282, "#0B1B33", 1) + rect(174, 517, 152, 1.2, "#A98E5E"))
  };
  layout("art-top-navy", "Top photo, framed", [slot("main", 58, 64, 392, 278)]);

  /* ---------- Classic Occasions: birthday, thank-you and baby (classic style) ---------- */

  // Five-point star.
  function star(x, y, r, color) {
    var d = "";
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      d += (i ? " L" : "M") + (x + Math.cos(a) * rr).toFixed(1) + " " + (y + Math.sin(a) * rr).toFixed(1);
    }
    return path(d + " Z", color);
  }
  // Dotted line for little garlands.
  function dots(x1, x2, y, color) { return line(x1, y, x2, y, color, 1.1, ' stroke-dasharray="1.2 3.4" stroke-linecap="round"'); }
  // Small leaf (two arcs) at a point and angle.
  function leaf(x, y, rot, s, color) {
    return g("translate(" + x + " " + y + ") rotate(" + rot + ") scale(" + (s || 1) + ")",
      path("M0 0 C 3 -5, 10 -5, 14 0 C 10 5, 3 5, 0 0 Z", color || "#4F6B3C") + line(1, 0, 12, 0, "#88A070", 0.5, ' opacity=".8"'));
  }
  // Round blossom: layered petals around a centre.
  function blossom(x, y, r, petal, dark, centre) {
    var body = "";
    for (var i = 0; i < 5; i++) {
      var a = i * 72 * Math.PI / 180;
      body += '<circle cx="' + (Math.cos(a) * r * 0.55).toFixed(1) + '" cy="' + (Math.sin(a) * r * 0.55).toFixed(1) + '" r="' + (r * 0.55).toFixed(1) + '" fill="' + petal + '" stroke="' + dark + '" stroke-width=".6"/>';
    }
    body += '<circle cx="0" cy="0" r="' + (r * 0.42).toFixed(1) + '" fill="' + dark + '" opacity=".55"/>' +
      '<circle cx="0" cy="0" r="' + (r * 0.2).toFixed(1) + '" fill="' + (centre || "#E7C46A") + '"/>';
    return g("translate(" + x + " " + y + ")", body);
  }
  // A cluster of three blossoms with leaves, used as a top or corner spray.
  function posy(x, y, s, leafColor) {
    var lc = leafColor || "#4F6B3C";
    return g("translate(" + x + " " + y + ") scale(" + (s || 1) + ")",
      leaf(-20, 2, 190, 1.1, lc) + leaf(20, 2, -10, 1.1, lc) + leaf(-12, 8, 150, 0.9, lc) + leaf(12, 8, 30, 0.9, lc) +
      blossom(-15, 0, 9, "#E9BDB5", "#B86F6E") + blossom(15, 0, 9, "#F3DCCB", "#C08A78") + blossom(0, -1, 12, "#C9585C", "#8E2E35"));
  }
  // Balloon on a curly string.
  function balloon(x, y, s, color, dark) {
    return g("translate(" + x + " " + y + ") scale(" + (s || 1) + ")",
      ribbon("M0 13 C -4 20, 4 26, -1 34 S 3 44, 0 50", dark, 0.9) +
      '<ellipse cx="0" cy="0" rx="9" ry="11.5" fill="' + color + '" stroke="' + dark + '" stroke-width=".7"/>' +
      path("M-2.6 11 L2.6 11 L0 14 Z", dark) + '<ellipse cx="-3" cy="-4" rx="2.2" ry="3.4" fill="#fff" opacity=".45"/>');
  }
  function scallopCard(p, fill, stroke, sw) {
    return svg(shadow(scallopRect(p.x, p.y, p.w, p.h, 9)) + path(scallopRect(p.x, p.y, p.w, p.h, 9), fill, stroke, sw), BLUR);
  }

  // Birthday 1 · Blush Gingham Scallop
  (function () {
    var p = { x: 20, y: 18, w: 460, h: 664 };
    var s = { x: 52, y: 66, w: 396, h: 520 };
    ART["blush-gingham"] = {
      bg: check(64, "#F3E6E1", "#D9B3B0", "#C08A88", "#5a2a2a"),
      panel: scallopCard(p, "#F8F1E7", "#9A4F50", 2.4),
      over: over(
        mat(s, "#D9CDBF", 1.4) +
        ribbon("M226 38 C 214 50, 206 58, 198 70", "#8E2E35", 2.4) + ribbon("M274 38 C 286 50, 294 58, 302 70", "#8E2E35", 2.4) +
        bow(250, 36, 0.78, "#B04A50", "#822C32") +
        balloon(52, 628, 0.95, "#C9585C", "#8E2E35") + balloon(448, 628, 0.95, "#C9585C", "#8E2E35") +
        balloon(66, 642, 0.7, "#E9BDB5", "#B86F6E") + balloon(434, 642, 0.7, "#E9BDB5", "#B86F6E") +
        dots(84, 150, 666, "#B86F6E") + dots(350, 416, 666, "#B86F6E"))
    };
    layout("art-occ-blush", "Large photo (bow)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Birthday 2 · Navy Gold Ticket
  (function () {
    var p = { x: 16, y: 14, w: 468, h: 672 };
    var s = { x: 40, y: 168, w: 420, h: 432 };
    ART["navy-gold-ticket"] = {
      bg: tartan("#101A33", [
        { at: 0, w: 44, c: "#0B1328", o: 0.85 }, { at: 70, w: 28, c: "#1E3264", o: 0.5 },
        { at: 58, w: 1.8, c: "#C4A35A", o: 0.95 }, { at: 112, w: 1.4, c: "#C4A35A", o: 0.8 },
        { at: 22, w: 1.2, c: "#E6DCC8", o: 0.5 }, { at: 132, w: 8, c: "#0B1328", o: 0.6 }
      ], 150, "#000"),
      panel: svg(path(ticket(p.x, p.y, p.w, p.h, 18), "#F6EAD6") +
        path(ticket(p.x + 8, p.y + 8, p.w - 16, p.h - 16, 12), null, "#18284E", 1.6)),
      over: over(
        mat(s, "#CFC3AE", 1.4) +
        star(250, 56, 6.5, "#C4A35A") + star(230, 62, 3.6, "#C4A35A") + star(270, 62, 3.6, "#C4A35A") +
        ribbon("M150 60 C 170 52, 196 66, 218 58", "#C4A35A", 1.2) + ribbon("M350 60 C 330 52, 304 66, 282 58", "#C4A35A", 1.2) +
        diamondRule(250, 624, 150, "#C4A35A", 0.8) + star(92, 624, 2.6, "#C4A35A") + star(408, 624, 2.6, "#C4A35A"))
    };
    layout("art-occ-ticket", "Large photo (ticket)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Thank You 1 · Sage Gingham Floral
  (function () {
    var p = { x: 20, y: 18, w: 460, h: 664 };
    var s = { x: 52, y: 76, w: 396, h: 512 };
    ART["sage-floral"] = {
      bg: check(64, "#ECF0E6", "#B0C4A8", "#849C7A", "#2f4a2a"),
      panel: scallopCard(p, "#F8F1E5", "#2E5333", 2.4),
      over: over(
        mat(s, "#D6CDBE", 1.4) +
        dots(150, 212, 48, "#5E7A4E") + dots(288, 350, 48, "#5E7A4E") + leaf(196, 48, 200, 1, "#3F6B3F") + leaf(304, 48, -20, 1, "#3F6B3F") +
        posy(250, 46, 1.05) +
        posy(66, 640, 0.8) + posy(434, 640, 0.8) + dots(92, 150, 646, "#5E7A4E") + dots(350, 408, 646, "#5E7A4E"))
    };
    layout("art-occ-sage", "Large photo (flowers)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Thank You 2 · Caramel Stripe Arch
  (function () {
    var s = { x: 64, y: 252, w: 372, h: 336 };
    ART["caramel-arch"] = {
      bg: stripes("#C4966A", "#F8F0E3", 72, -40),
      panel: svg(shadow(arch(40, 26, 420, 664)) + path(arch(40, 26, 420, 664), "#F8F0E3", "#B2914A", 1.4), BLUR),
      over: over(
        rect(s.x - 8, s.y - 8, s.w + 16, s.h + 16, "none", ' stroke="#B2914A" stroke-width="7"') + mat(s, "#E2D7C6", 1) +
        posy(250, 62, 0.95) + dots(170, 220, 66, "#7C6A4E") + dots(280, 330, 66, "#7C6A4E") +
        path("M250 610 L253 616 L250 622 L247 616 Z", "#B2914A") +
        laurel(178, 616, 52, "#B2914A") + laurel(322, 616, 52, "#B2914A", true))
    };
    layout("art-occ-arch", "Large photo (arch)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Baby 1 · Powder Blue Gingham
  (function () {
    var p = { x: 20, y: 18, w: 460, h: 664 };
    var s = { x: 52, y: 66, w: 396, h: 520 };
    ART["powder-blue"] = {
      bg: check(64, "#F0F3F4", "#B8C9D2", "#8AA3B0", "#1e3440"),
      panel: scallopCard(p, "#F8F3EA", "#5E7A88", 2.4),
      over: over(
        mat(s, "#D5CDC0", 1.4) +
        ribbon("M226 38 C 214 50, 206 58, 198 70", "#506E7C", 2.4) + ribbon("M274 38 C 286 50, 294 58, 302 70", "#506E7C", 2.4) +
        bow(250, 36, 0.78, "#7896A4", "#506E7C") +
        star(54, 640, 7, "#D4B266") + star(74, 628, 4, "#D4B266") + star(446, 640, 7, "#D4B266") + star(426, 628, 4, "#D4B266") +
        ribbon("M92 652 C 104 660, 116 646, 128 654", "#8AA3B0", 1.4) + ribbon("M408 652 C 396 660, 384 646, 372 654", "#8AA3B0", 1.4))
    };
    layout("art-occ-powder", "Large photo (blue bow)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  // Baby 2 · Butter Sage Two-Photo
  (function () {
    var p = { x: 14, y: 14, w: 472, h: 672 };
    var l = { x: 30, y: 186, w: 216, h: 420 }, r = { x: 254, y: 186, w: 216, h: 420 };
    ART["butter-sage"] = {
      bg: tartan("#F3ECD9", [
        { at: 0, w: 30, c: "#E8D6A8", o: 0.8 }, { at: 48, w: 14, c: "#8C9E7A", o: 0.45 },
        { at: 70, w: 2, c: "#5A7056", o: 0.55 }, { at: 96, w: 22, c: "#E8D6A8", o: 0.6 }, { at: 126, w: 1.6, c: "#8C9E7A", o: 0.6 }
      ], 140, "#5a5032"),
      panel: svg(path(ticket(p.x, p.y, p.w, p.h, 16), "#F6EAD3") +
        path(ticket(p.x + 7, p.y + 7, p.w - 14, p.h - 14, 11), null, "#5A5032", 1.2) +
        path(ticket(p.x + 12, p.y + 12, p.w - 24, p.h - 24, 8), null, "#5A5032", 0.6)),
      over: over(
        mat(l, "#D8CDB8", 1.2) + mat(r, "#D8CDB8", 1.2) +
        star(250, 50, 7, "#D4B266") + star(226, 58, 4, "#D4B266") + star(274, 58, 4, "#D4B266") + star(206, 52, 2.6, "#D4B266") + star(294, 52, 2.6, "#D4B266") +
        diamondRule(250, 164, 170, "#B8954A", 0.8) +
        star(52, 646, 10, "#D4B266") + star(448, 646, 10, "#D4B266"))
    };
    layout("art-occ-two", "Two large photos (stars)", [slot("left", l.x, l.y, l.w, l.h), slot("right", r.x, r.y, r.w, r.h)]);
  })();


  // Radiating starburst (New Year fireworks), drawn from simple lines and a centre diamond.
  function starburst(x, y, r, color) {
    var body = "";
    for (var i = 0; i < 16; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 8;
      var len = i % 2 ? r * 0.55 : r;
      var sw = i % 2 ? 0.9 : 1.3;
      body += line(x, y, +(x + Math.cos(a) * len).toFixed(1), +(y + Math.sin(a) * len).toFixed(1), color, sw, ' stroke-linecap="round"');
    }
    body += path("M" + (x - 3.2) + " " + y + " L" + x + " " + (y - 3.2) + " L" + (x + 3.2) + " " + y + " L" + x + " " + (y + 3.2) + " Z", color);
    return body;
  }
  function sparkle(x, y, r, color) {
    return path("M" + (x - r) + " " + y + " L" + x + " " + (y - r) + " L" + (x + r) + " " + y + " L" + x + " " + (y + r) + " Z", color);
  }
  // Vertical awning pinstripes: wide navy bands with a double gold hairline.
  function pinstripes(base, band, gold, period) {
    var defs = '<pattern id="ps" width="' + period + '" height="8" patternUnits="userSpaceOnUse">' +
      rect(0, 0, period, 8, base) +
      rect(0, 0, period / 2, 8, band) +
      rect((period * 0.55).toFixed(2), 0, 0.9, 8, gold) +
      rect((period * 0.68).toFixed(2), 0, 0.9, 8, gold) +
      "</pattern>";
    return svg(rect(0, 0, W, H, "url(#ps)"), defs);
  }

  // New Year · Navy Gold Stripe Scallop
  (function () {
    var p = { x: 19, y: 19, w: 462, h: 662 };
    var s = { x: 48, y: 115, w: 404, h: 428 };
    ART["navy-gold-stripe"] = {
      bg: pinstripes("#16223E", "#1F2F54", "#C9A35A", 25),
      panel: svg(
        shadow(scallopRect(p.x - 2, p.y - 2, p.w + 4, p.h + 4, 9)) +
        path(scallopRect(p.x - 2, p.y - 2, p.w + 4, p.h + 4, 9), "#C9A35A") +
        path(scallopRect(p.x, p.y, p.w, p.h, 9), "#FAF4E8") +
        frameRect(34, 34, 432, 632, "#C9A35A", 1.2),
        BLUR),
      over: over(
        frameRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16, "#C9A35A", 1.6) +
        frameRect(s.x - 4, s.y - 4, s.w + 8, s.h + 8, "#C9A35A", 1.0) +
        starburst(62, 70, 16, "#C9A35A") + starburst(438, 70, 16, "#C9A35A") +
        sparkle(66, 562, 4, "#C9A35A") + sparkle(84, 586, 3, "#1F2F54") + sparkle(60, 612, 3, "#E2C88C") + sparkle(96, 630, 2.5, "#C9A35A") +
        sparkle(434, 562, 4, "#C9A35A") + sparkle(416, 586, 3, "#1F2F54") + sparkle(440, 612, 3, "#E2C88C") + sparkle(404, 630, 2.5, "#C9A35A") +
        sparkle(170, 571, 2.4, "#C9A35A") + sparkle(330, 571, 2.4, "#C9A35A") +
        sparkle(186, 571, 2.0, "#1F2F54") + sparkle(314, 571, 2.0, "#1F2F54"))
    };
    layout("art-nye-scallop", "Large photo (new year)", [slot("main", s.x, s.y, s.w, s.h)]);
  })();

  global.LUMA_TEMPLATE_ART = ART;
  global.LUMA_ART_LAYOUTS = LAYOUTS;
})(window);
