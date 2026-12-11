// Print-ready PDFs for a customer-built photo book. Two files:
//   cover    — the front cover, 1 page
//   interior — exactly 60 pages
// Every page is the trim size plus 0.125 in bleed on each side (TrimBox and BleedBox are set),
// so the file prints at 100% with no scaling. Photos are embedded at full resolution (the
// original JPEG bytes; PNGs are re-encoded losslessly by the PDF library), cropped with a clip path.
//
// Memory: a 120-photo book can be 500 MB of JPEGs, more than a small server has. So the PDF is
// laid out with a tiny placeholder for each JPEG, and the real JPEG bytes are streamed from disk
// into the file as it is written (one photo in memory at a time), with the xref offsets fixed up.
const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb, pushGraphicsState, popGraphicsState, rectangle, clip, endPath, concatTransformationMatrix, drawObject } = require('pdf-lib');
const fontkit = require('@pdf-lib/fontkit');
const JpegEmbedder = require('pdf-lib/cjs/core/embedders/JpegEmbedder').default;
const crypto = require('crypto');
const os = require('os');
const B = require('./public/book-layouts.js');

const FONT_DIR = path.join(__dirname, 'public', 'fonts', 'book');
const fontBytes = {};
const readFont = f => (fontBytes[f] = fontBytes[f] || fs.readFileSync(path.join(FONT_DIR, f)));
const PT = 72;
const hexRgb = h => rgb(parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255);

function imageKind(bytes) {
  if (bytes[0] === 0xFF && bytes[1] === 0xD8) return 'jpg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return 'png';
  return null;
}
// Matrix that draws the raw image (unit square) into x,y,w,h (PDF points, y up) so it looks the
// way the EXIF orientation says it should (the same way browsers show it).
function orientMatrix(o, x, y, w, h) {
  switch (o) {
    case 2: return [-w, 0, 0, h, x + w, y];
    case 3: return [-w, 0, 0, -h, x + w, y + h];
    case 4: return [w, 0, 0, -h, x, y + h];
    case 5: return [0, -h, -w, 0, x + w, y + h];
    case 6: return [0, -h, w, 0, x, y + h];
    case 7: return [0, h, w, 0, x, y];
    case 8: return [0, h, -w, 0, x + w, y];
    default: return [w, 0, 0, h, x, y];
  }
}

class BookDoc {
  constructor(doc, trim, photoFiles) { this.doc = doc; this.trim = trim; this.photoFiles = photoFiles; this.images = {}; this.fonts = {}; }
  async font(f) {
    if (!this.fonts[f.file]) this.fonts[f.file] = await this.doc.embedFont(readFont(f.file), { subset: true });
    return this.fonts[f.file];
  }
  async image(id) {
    if (this.images[id]) return this.images[id];
    const file = this.photoFiles[id];
    if (!file) throw new Error('Missing photo file for ' + id);
    const fd = fs.openSync(file, 'r');
    let head;
    try { const size = fs.fstatSync(fd).size; head = Buffer.alloc(Math.min(size, 1 << 20)); fs.readSync(fd, head, 0, head.length, 0); head = { bytes: new Uint8Array(head), size }; } finally { fs.closeSync(fd); }
    const kind = imageKind(head.bytes);
    if (!kind) throw new Error('Photo ' + path.basename(file) + ' is not a JPEG or PNG.');
    let img, width, height;
    if (kind === 'jpg') {
      // size and colour space from the JPEG header; the bytes themselves are streamed in at save time
      let info;
      try { info = await JpegEmbedder.for(head.bytes); } catch (e) { if (head.size > head.bytes.length) info = await JpegEmbedder.for(new Uint8Array(fs.readFileSync(file))); else throw e; }
      const token = Buffer.from(`@@LUMAIMG${String(this.doc.__lumaJpegs.length).padStart(8, '0')}@@`, 'latin1');
      const stream = this.doc.context.stream(new Uint8Array(token), { Type: 'XObject', Subtype: 'Image', BitsPerComponent: info.bitsPerComponent, Width: info.width, Height: info.height, ColorSpace: info.colorSpace, Filter: 'DCTDecode', Decode: info.colorSpace === 'DeviceCMYK' ? [1, 0, 1, 0, 1, 0, 1, 0] : undefined });
      img = { ref: this.doc.context.register(stream) };
      this.doc.__lumaJpegs.push({ token, file, size: head.size });
      width = info.width; height = info.height;
    } else {
      const e = await this.doc.embedPng(new Uint8Array(fs.readFileSync(file)));
      img = { ref: e.ref }; width = e.width; height = e.height;
    }
    const orientation = kind === 'jpg' ? B.readExif(head.bytes.subarray(0, 262144)).orientation : 1;
    const swap = orientation >= 5;
    this.images[id] = { img, orientation, w: swap ? height : width, h: swap ? width : height };
    return this.images[id];
  }
  newPage() {
    const { w, h } = this.trim, b = B.BLEED;
    const page = this.doc.addPage([(w + 2 * b) * PT, (h + 2 * b) * PT]);
    page.setMediaBox(0, 0, (w + 2 * b) * PT, (h + 2 * b) * PT);
    page.setBleedBox(0, 0, (w + 2 * b) * PT, (h + 2 * b) * PT);
    page.setTrimBox(b * PT, b * PT, w * PT, h * PT);
    return page;
  }
  // inches from the trim's top-left -> PDF points from the page's bottom-left
  box(r) { const b = B.BLEED, H = this.trim.h; return { x: (b + r.x) * PT, y: (b + H - r.y - r.h) * PT, w: r.w * PT, h: r.h * PT }; }
  fill(page, r, colorId) { const q = this.box(r); page.drawRectangle({ x: q.x, y: q.y, width: q.w, height: q.h, color: hexRgb(B.colorOf(colorId).hex) }); }
  async photo(page, id, rect, crop) {
    const im = await this.image(id);
    const s = B.cropSource(im.w, im.h, rect.w, rect.h, crop);
    const k = rect.w / s.sw; // inches per photo pixel
    const full = this.box({ x: rect.x - s.sx * k, y: rect.y - s.sy * k, w: im.w * k, h: im.h * k });
    const slot = this.box(rect);
    const name = page.node.newXObject('Image', im.img.ref);
    page.pushOperators(pushGraphicsState(), rectangle(slot.x, slot.y, slot.w, slot.h), clip(), endPath(),
      concatTransformationMatrix(...orientMatrix(im.orientation, full.x, full.y, full.w, full.h)), drawObject(name), popGraphicsState());
  }
  async text(page, str, rect, fontDef, pt, colorHex, opts) {
    const o = opts || {};
    if (!str) return;
    const font = await this.font(fontDef);
    const lines = B.wrapText(str, rect.w * PT, t => font.widthOfTextAtSize(t, pt));
    const lh = pt * 1.25, total = lines.length * lh;
    const q = this.box(rect);
    let top = o.top ? q.y + q.h : q.y + q.h / 2 + total / 2;
    lines.forEach((ln, i) => {
      const w = font.widthOfTextAtSize(ln, pt);
      const baseline = top - (i + 1) * lh + (lh - pt) / 2 + pt * 0.22;
      page.drawText(ln, { x: q.x + (q.w - w) / 2, y: baseline, size: pt, font, color: hexRgb(colorHex) });
    });
  }
}

async function drawInterior(bd, pg) {
  const { w: W, h: H } = bd.trim, page = bd.newPage();
  bd.fill(page, { x: -B.BLEED, y: -B.BLEED, w: W + 2 * B.BLEED, h: H + 2 * B.BLEED }, pg.bg);
  const ink = B.inkFor(pg.bg);
  if (pg.layout === 'text') { await bd.text(page, pg.caption, B.textRect(W, H), B.BODY_FONT, B.textPt(W, H), ink); return; }
  const rects = B.slotRects(pg.layout, W, H, { caption: !!pg.caption });
  for (let i = 0; i < rects.length; i++) if (pg.slots[i] && pg.slots[i].photo) await bd.photo(page, pg.slots[i].photo, rects[i], pg.slots[i].crop);
  if (pg.caption && pg.layout !== 'full') await bd.text(page, pg.caption, B.captionRect(W, H), B.BODY_FONT, B.captionPt(W, H), ink);
}
async function drawCover(bd, f) {
  const { w: W, h: H } = bd.trim, page = bd.newPage(), g = B.coverGeometry(f.style, W, H);
  bd.fill(page, { x: -B.BLEED, y: -B.BLEED, w: W + 2 * B.BLEED, h: H + 2 * B.BLEED }, f.bg);
  if (f.photo) await bd.photo(page, f.photo, g.photo, f.crop);
  if (g.box) bd.fill(page, g.box, 'cream');
  const ink = g.onBg ? B.inkFor(f.bg) : B.inkFor('cream');
  const tf = B.fontOf(f.font), titleFont = await bd.font(tf), subFont = await bd.font(B.BODY_FONT);
  const tLines = f.title ? B.wrapText(f.title, g.text.w * PT, t => titleFont.widthOfTextAtSize(t, g.titlePt)) : [];
  const tH = tLines.length * g.titlePt * 1.25, sH = f.subtitle ? g.subPt * 1.25 + g.subPt * 0.5 : 0;
  const block = tH + sH, mid = g.text.y + g.text.h / 2, topIn = mid - block / PT / 2;
  if (f.title) await bd.text(page, f.title, { x: g.text.x, y: topIn, w: g.text.w, h: tH / PT }, tf, g.titlePt, ink);
  if (f.subtitle) await bd.text(page, f.subtitle, { x: g.text.x, y: topIn + (tH + g.subPt * 0.5) / PT, w: g.text.w, h: g.subPt * 1.25 / PT }, B.BODY_FONT, g.subPt, ink);
}

// Save a document to `out`, streaming each placeholder's JPEG from disk. Returns { bytes, sha256 }.
async function writeDoc(doc, out) {
  const jpegs = doc.__lumaJpegs;
  const raw = Buffer.from(await doc.save({ useObjectStreams: false }));
  // find each placeholder (and its /Length) in the laid-out file
  const reps = [];
  for (const j of jpegs) {
    const at = raw.indexOf(j.token);
    if (at < 0) continue; // photo not used on any page
    const lenStr = `/Length ${j.token.length}`;
    const objStart = raw.lastIndexOf(' obj', at);
    const lenAt = raw.lastIndexOf(lenStr, at);
    if (lenAt < objStart) throw new Error('PDF layout: image length not found');
    const size = fs.statSync(j.file).size;
    if (size !== j.size) throw new Error('A photo changed while its book was being made.');
    reps.push({ at: lenAt, len: lenStr.length, data: Buffer.from(`/Length ${size}`, 'latin1') });
    reps.push({ at, len: j.token.length, file: j.file, size });
  }
  reps.sort((a, b) => a.at - b.at);
  const shift = off => { let d = 0; for (const r of reps) { if (r.at >= off) break; d += (r.data ? r.data.length : r.size) - r.len; } return d; };
  // the classic xref table: rewrite every offset, keeping the 10-digit fields
  const sx = raw.lastIndexOf('startxref');
  const xrefAt = Number(raw.subarray(sx + 9, raw.indexOf('%%EOF', sx)).toString('latin1').trim());
  if (raw.subarray(xrefAt, xrefAt + 4).toString('latin1') !== 'xref') throw new Error('PDF layout: xref table not found');
  const tail = Buffer.from(raw.subarray(xrefAt));
  const tailStr = tail.toString('latin1').replace(/^(\d{10}) (\d{5}) n/gm, (m, off, gen) => String(Number(off) + shift(Number(off))).padStart(10, '0') + ' ' + gen + ' n')
    .replace(/startxref\s+\d+/, 'startxref\n' + (xrefAt + shift(xrefAt)));
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(out, 'w');
  let bytes = 0;
  const put = b => { fs.writeSync(fd, b); hash.update(b); bytes += b.length; };
  try {
    let pos = 0;
    for (const r of reps) {
      put(raw.subarray(pos, r.at));
      if (r.data) put(r.data);
      else {
        const src = fs.openSync(r.file, 'r'), chunk = Buffer.alloc(1 << 20);
        try { let n, left = r.size; while (left > 0 && (n = fs.readSync(src, chunk, 0, Math.min(chunk.length, left), null)) > 0) { put(chunk.subarray(0, n)); left -= n; } if (left) throw new Error('A photo could not be read in full.'); } finally { fs.closeSync(src); }
      }
      pos = r.at + r.len;
    }
    put(raw.subarray(pos, xrefAt));
    put(Buffer.from(tailStr, 'latin1'));
  } finally { fs.closeSync(fd); }
  return { bytes, sha256: hash.digest('hex') };
}

// project: a validated project (B.validateProject). photoFiles: { photoId: absolute path }.
// Writes the cover and interior PDFs to out.cover / out.interior.
async function writeBook(project, photoFiles, out, meta) {
  const trim = B.trimOf(project.size);
  const m = meta || {};
  const make = async () => {
    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);
    doc.__lumaJpegs = [];
    doc.setProducer('Luma Prints'); doc.setCreator('Luma Prints photo book builder');
    doc.setAuthor(''); doc.setKeywords([]);
    return doc;
  };
  const coverDoc = await make();
  coverDoc.setTitle(`${m.orderId || 'Photo book'} cover ${project.size} ${project.cover} (trim + 0.125 in bleed)`);
  await drawCover(new BookDoc(coverDoc, trim, photoFiles), project.front);
  const cover = await writeDoc(coverDoc, out.cover);
  const inDoc = await make();
  inDoc.setTitle(`${m.orderId || 'Photo book'} interior ${project.size} ${B.PAGES} pages (trim + 0.125 in bleed)`);
  const bd = new BookDoc(inDoc, trim, photoFiles);
  for (const pg of project.pages) await drawInterior(bd, pg);
  const interior = await writeDoc(inDoc, out.interior);
  return { cover, interior, pageSize: { w: trim.w + 2 * B.BLEED, h: trim.h + 2 * B.BLEED } };
}
// In-memory version (tests and samples): same files, read back.
async function renderBook(project, photoFiles, meta) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-bookpdf-'));
  try {
    const out = { cover: path.join(tmp, 'cover.pdf'), interior: path.join(tmp, 'interior.pdf') };
    const r = await writeBook(project, photoFiles, out, meta);
    return { cover: new Uint8Array(fs.readFileSync(out.cover)), interior: new Uint8Array(fs.readFileSync(out.interior)), pageSize: r.pageSize };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

module.exports = { renderBook, writeBook, orientMatrix };
