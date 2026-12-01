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

  // Classic 1 · Sage Gingham Mistletoe
  (function () {
    var px = 31, py = 156, pw = 438, ph = 390;
    var oval = { cx: 250, cy: 274, rx: 107, ry: 78 };
    ART["sage-gingham"] = {
      bg: check(58, "#F2EEE2", "#BDC1A6", "#949C7B", "#3d4a2a"),
      panel: svg(shadow(wavyRect(px, py, pw, ph, 4.5, 21)) + path(wavyRect(px, py, pw, ph, 4.5, 21), "#F8F2E6", "#3F5A2C", 2.4), BLUR),
      over: over(
        '<ellipse cx="' + oval.cx + '" cy="' + oval.cy + '" rx="' + oval.rx + '" ry="' + oval.ry + '" fill="none" stroke="#4D6438" stroke-width="1.6"/>' +
        mistletoe(214, 360, 1.15, 6, true) + mistletoe(286, 360, 1.15, -6, false) +
        mistletoe(226, 190, 0.78, 0, true, true) + mistletoe(274, 190, 0.78, 0, false, true) +
        // ribbon tails trailing down the sides of the frame
        path("M236 182 C 196 196, 170 230, 168 290", null, "#B31B22", 3.2, ' stroke-linecap="round"') +
        path("M264 182 C 304 196, 330 230, 332 290", null, "#B31B22", 3.2, ' stroke-linecap="round"') +
        bow(250, 180, 0.62, "#C0222B", "#86121A") +
        laurel(140, 469, 60, "#8A9A62") + laurel(360, 469, 60, "#8A9A62", true) +
        laurel(180, 530, 38, "#8A9A62") + laurel(320, 530, 38, "#8A9A62", true))
    };
    layout("art-oval-mistletoe", "Oval photo (mistletoe)", [slot("main", oval.cx - oval.rx, oval.cy - oval.ry, oval.rx * 2, oval.ry * 2, "oval")]);
  })();

  // Classic 2 · Navy Tartan Ticket
  (function () {
    var px = 25, py = 143, pw = 450, ph = 418;
    ART["navy-tartan"] = {
      bg: tartan("#121C33", [
        { at: 0, w: 46, c: "#0D162B", o: 0.85 }, { at: 70, w: 30, c: "#24406A", o: 0.38 },
        { at: 58, w: 2.2, c: "#E6E6E2", o: 0.9 }, { at: 112, w: 2, c: "#A3303A", o: 0.95 },
        { at: 22, w: 1.6, c: "#A3303A", o: 0.9 }, { at: 132, w: 10, c: "#0D162B", o: 0.6 }
      ], 150, "#000"),
      panel: svg(shadow(ticket(px, py, pw, ph, 22)) + path(ticket(px, py, pw, ph, 22), "#F4E8D6") +
        path(ticket(px + 9, py + 9, pw - 18, ph - 18, 16), null, "#8B2A2A", 1, ' stroke-dasharray="5 3.5"'), BLUR),
      over: over(
        frameRect(62.5, 284, 383.5, 169, "#CFC4B2", 1.4) +
        pine(244, 166, 74, 186, 1, "#B69A62") + pine(256, 166, 74, -6, 1, "#B69A62") + pinecone(250, 166, 0.7, 0) +
        arrowRule(110, 160, 164, "#B69A62", 1) + arrowRule(340, 390, 164, "#B69A62", -1) +
        line(86, 473, 225, 473, "#B69A62", 0.9) + line(275, 473, 414, 473, "#B69A62", 0.9) +
        g("translate(250 471)", hollyLeaf(0, 0, -160, 0.75, "#B69A62") + hollyLeaf(0, 0, -20, 0.75, "#B69A62")) +
        berry(246, 476, 3.4) + berry(254, 476, 3.4) + berry(250, 470, 3.4))
    };
    layout("art-wide-ticket", "Wide photo (ticket)", [slot("main", 62.5, 284, 383.5, 169)]);
  })();

  // Classic 3 · Buffalo Check Holly
  (function () {
    var px = 29, py = 166, pw = 442, ph = 356;
    var a = { x: 157, y: 169, w: 193, h: 202 };
    ART["buffalo-check"] = {
      bg: check(130, "#F3EBDF", "#B4262E", "#78121A", "#3a0a0a"),
      panel: svg(shadow(scallopRect(px, py, pw, ph, 8)) + path(scallopRect(px, py, pw, ph, 8), "#F7EFE3") +
        rect(px + 9, py + 9, pw - 18, ph - 18, "none", ' stroke="#C6474D" stroke-width=".8" rx="6"'), BLUR),
      over: over(
        path(arch(a.x - 5, a.y - 5, a.w + 10, a.h + 10), null, "#D3CBBF", 1.2) + path(arch(a.x, a.y, a.w, a.h), null, "#BDB4A6", 1) +
        // garland over the arch top
        holly(205, 152, 1.25, -20) + holly(250, 142, 1.4, 0) + holly(295, 152, 1.25, 20) +
        holly(168, 176, 1.15, -40) + holly(332, 176, 1.15, 40) +
        hollyLeaf(150, 165, -170, 1.3) + hollyLeaf(350, 165, -10, 1.3) +
        // side clusters
        holly(118, 238, 1.3, -60) + holly(382, 238, 1.3, 60) + hollyLeaf(108, 262, 110, 1.3) + hollyLeaf(392, 262, 70, 1.3) +
        holly(134, 205, 1.0, -80) + holly(366, 205, 1.0, 80) +
        diamondRule(250, 398, 92, "#A3202A", 0.9) +
        laurel(182, 502, 30, "#3E6B46") + laurel(318, 502, 30, "#3E6B46", true) + berry(216, 502, 2.6) + berry(284, 502, 2.6))
    };
    layout("art-arch-holly", "Arched photo (holly)", [slot("main", a.x, a.y, a.w, a.h, "arch")]);
  })();

  // Classic 4 · Green Tartan Gold
  (function () {
    var px = 87.5, py = 156, pw = 325, ph = 396;
    var a = { x: 158, y: 278, w: 188, h: 207 };
    ART["green-tartan"] = {
      bg: tartan("#1C3E29", [
        { at: 0, w: 52, c: "#11291A", o: 0.85 }, { at: 80, w: 34, c: "#2F5C3C", o: 0.7 },
        { at: 66, w: 2.2, c: "#D4B460", o: 0.9 }, { at: 120, w: 2, c: "#B4402F", o: 0.9 },
        { at: 30, w: 1.4, c: "#B4402F", o: 0.8 }, { at: 140, w: 3, c: "#8FB08A", o: 0.45 }
      ], 160, "#000"),
      panel: svg(shadow(arch(px, py, pw, ph)) + path(arch(px, py, pw, ph), "#F3EFE4") + path(arch(px + 6, py + 6, pw - 12, ph - 12), null, "#B8954A", 1.2), BLUR),
      over: over(
        path(arch(a.x - 4, a.y - 4, a.w + 8, a.h + 8), null, "#B8954A", 1.4) +
        holly(250, 176, 0.9, 0) + laurel(212, 178, 24, "#C2A15C") + laurel(288, 178, 24, "#C2A15C", true) +
        pine(127, 440, 115, -82, 1, "#3E6B46") + pine(130, 430, 70, -60, 0.9, "#55805A") + pinecone(130, 405, 0.85, 8) + holly(124, 380, 0.6, -30) +
        pine(373, 440, 115, -98, 1, "#3E6B46") + pine(370, 430, 70, -120, 0.9, "#55805A") + pinecone(370, 405, 0.85, -8) + holly(376, 380, 0.6, 30) +
        diamondRule(250, 494, 52, "#B8954A", 0.8) +
        laurel(194, 540, 24, "#B8954A") + laurel(306, 540, 24, "#B8954A", true))
    };
    layout("art-arch-pine", "Arched photo (pine)", [slot("main", a.x, a.y, a.w, a.h, "arch")]);
  })();

  // Classic 5 · Candy Cane Stripe
  (function () {
    var px = 31, py = 190, pw = 440, ph = 318;
    ART["candy-cane"] = {
      bg: stripes("#E04A33", "#F6E5CE", 66, -38),
      panel: svg(shadow(bracket(px, py, pw, ph, 26)) + path(bracket(px, py, pw, ph, 26), "#F8EEDD") +
        path(bracket(px + 8, py + 8, pw - 16, ph - 16, 20), null, "#E37465", 0.9), BLUR),
      over: over(
        frameRect(83, 250, 334, 144, "#DCCFBE", 1) +
        bow(250, 226, 1.05, "#D2232C", "#8F1219") +
        holly(130, 488, 0.9, -15) + holly(370, 488, 0.9, 15) +
        path("M160 494 C 175 482, 190 500, 205 490 S 225 486, 232 494", null, "#D25145", 1, ' stroke-linecap="round"') +
        path("M340 494 C 325 482, 310 500, 295 490 S 275 486, 268 494", null, "#D25145", 1, ' stroke-linecap="round"'))
    };
    layout("art-wide-bow", "Wide photo (bow)", [slot("main", 83, 250, 334, 144)]);
  })();

  // Classic 6 · Two-Photo Plaid
  (function () {
    var px = 25, py = 148, pw = 450, ph = 409;
    var l = { x: 52, y: 327, w: 152, h: 142 }, r = { x: 225, y: 327, w: 223, h: 142 };
    function corners(b) {
      return cornerFlourish(b.x + 5, b.y + 5, 0, "#B8954A") + cornerFlourish(b.x + b.w - 5, b.y + 5, 90, "#B8954A") +
        cornerFlourish(b.x + b.w - 5, b.y + b.h - 5, 180, "#B8954A") + cornerFlourish(b.x + 5, b.y + b.h - 5, 270, "#B8954A");
    }
    ART["royal-plaid"] = {
      bg: tartan("#B0222B", [
        { at: 0, w: 40, c: "#7A121A", o: 0.85 }, { at: 54, w: 16, c: "#1F3A2A", o: 0.85 }, { at: 76, w: 8, c: "#1C2742", o: 0.85 },
        { at: 47, w: 2, c: "#E2B748", o: 0.95 }, { at: 96, w: 1.6, c: "#F2EEE4", o: 0.9 }, { at: 122, w: 12, c: "#7A121A", o: 0.6 },
        { at: 140, w: 2, c: "#E2B748", o: 0.85 }
      ], 156, "#000"),
      panel: svg(shadow(ticket(px, py, pw, ph, 24)) + path(ticket(px, py, pw, ph, 24), "#EFE9DE") +
        path(ticket(px + 8, py + 8, pw - 16, ph - 16, 18), null, "#9C2A2E", 1.1), BLUR),
      over: over(
        frameRect(l.x - 3, l.y - 3, l.w + 6, l.h + 6, "#D6CCBC", 1.2) + frameRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, "#D6CCBC", 1.2) +
        corners(l) + corners(r) +
        pine(250, 184, 50, 180, 1, "#3E6B46") + pine(250, 184, 50, 0, 1, "#3E6B46") + holly(250, 182, 0.85, 0) +
        diamondRule(250, 312, 160, "#B8954A", 0.8) +
        holly(88, 494, 0.75, -20) + holly(412, 494, 0.75, 20) +
        arrowRule(170, 212, 531, "#B8954A", 1) + arrowRule(288, 330, 531, "#B8954A", -1))
    };
    layout("art-two-plaid", "Two photos (plaid)", [slot("left", l.x, l.y, l.w, l.h), slot("right", r.x, r.y, r.w, r.h)]);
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

  ART["thank-you"] = {
    bg: flat("#FBF7EF"),
    over: svg(frameRect(117, 62, 266, 290, "#E1D9CA", 2) + rect(233, 504, 34, 2, "#D9764F"))
  };
  layout("art-square-center", "Centred photo", [slot("main", 122, 67, 256, 280)]);

  ART["birthday-minimal"] = {
    bg: flat("#FCF7EE"),
    panel: svg(rect(22, 40, 40, 353, "#E8775A")),
    over: svg(line(90, 47, 90, 265, "#BDB3A4", 1.4) + line(464, 47, 464, 265, "#BDB3A4", 1.4) + rect(126, 549, 112, 2.2, "#E8775A"))
  };
  layout("art-top-right", "Top photo, side bar", [slot("main", 90, 47, 374, 218)]);

  ART["birthday-playful"] = {
    bg: flat("#EE5B42"),
    panel: svg(path("M385 233 L385 700 L355 700 L200 538 Z", "#FBF1E2") + path("M150 511 L115 594 L115 700 L267 700 L267 553 Z", "#F7CF6B")),
    over: svg(rect(150, 428, 210, 207, "none", ' stroke="#FBF1E2" stroke-width="8"') + rect(136, 352, 74, 2.4, "#F8D16C"))
  };
  layout("art-low-square", "Square photo", [slot("main", 154, 432, 202, 199)]);

  ART["birthday-bleed"] = {
    bg: flat("#E7DED2"),
    panel: svg(rect(6, 476, 488, 224, "#0B2A5E")),
    over: svg(path("M22 468 V47 H478 V468", null, "#BCAF9D", 2.2))
  };
  layout("art-tall-frame", "Tall photo", [slot("main", 26, 51, 448, 417)]);

  ART["birthday-mono"] = {
    bg: flat("#FBFAF7"),
    over: svg(frameRect(97.5, 263, 304, 222, "#2B2B2E", 1.3) + rect(148, 515, 204, 1.2, "#8D8A86"))
  };
  layout("art-mid-frame", "Middle photo", [slot("main", 98, 263.5, 303, 221)]);

  ART["baby-modern"] = {
    bg: flat("#FBF6EF"),
    over: svg(rect(44, 88, 18, 1, "#CFC8BE") + rect(186, 88, 10, 1, "#CFC8BE") + rect(442, 88, 18, 1, "#CFC8BE") +
      rect(100, 245, 300, 327, "none", ' stroke="#FFFFFF" stroke-width="6"') + rect(182, 592, 136, 2, "#B5B79A"))
  };
  layout("art-baby", "Tall centred photo", [slot("main", 103, 248, 294, 321)]);

  global.LUMA_TEMPLATE_ART = ART;
  global.LUMA_ART_LAYOUTS = LAYOUTS;
})(window);
