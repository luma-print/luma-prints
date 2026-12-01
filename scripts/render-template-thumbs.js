/* Pre-render static JPEG thumbnails for the template gallery (phone-safe: no live Konva on open).
   THUMB_ONLY=id1,id2 re-renders just those templates and keeps the rest of the manifest. */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const puppeteer = require("puppeteer-core");

const PORT = Number(process.env.THUMB_PORT || 3492);
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "public", "img", "template-thumbs");

function startServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["server.js"], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(PORT), DATA_DIR: "/tmp/luma-tpl-thumbs" },
      stdio: ["ignore", "pipe", "pipe"]
    });
    let log = "";
    child.stdout.on("data", d => { log += d; });
    child.stderr.on("data", d => { log += d; });
    const deadline = Date.now() + 20000;
    (async function wait() {
      if (Date.now() > deadline) {
        child.kill();
        return reject(new Error("server did not start: " + log));
      }
      try {
        const r = await fetch("http://127.0.0.1:" + PORT + "/order.html");
        if (r.ok) return resolve(child);
      } catch (e) {}
      setTimeout(wait, 200);
    })();
  });
}

function writeJpeg(dataUrl, dest) {
  const m = String(dataUrl || "").match(/^data:image\/\w+;base64,(.+)$/);
  if (!m) throw new Error("no data url for " + dest);
  fs.writeFileSync(dest, Buffer.from(m[1], "base64"));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer();
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"]
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(180000);
    await page.setViewport({ width: 1280, height: 900 });
    await page.goto("http://127.0.0.1:" + PORT + "/order.html", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.querySelector("#open-studio-card").click());
    await page.waitForFunction(() => window.LumaStudio && document.querySelector("#ls-stage-host canvas"));
    await page.evaluate(() => LumaStudio.ensureFontsLoaded());
    const only = (process.env.THUMB_ONLY || "").split(",").map(s => s.trim()).filter(Boolean);
    const items = await page.evaluate(async (only) => {
      const list = LumaStudio.designTemplates().filter(t => !only.length || only.includes(t.id));
      const out = [];
      for (const t of list) {
        const front = await LumaStudio.renderTemplatePreview(t.id, { side: "front", maxEdge: 360, samples: true });
        const frontLg = await LumaStudio.renderTemplatePreview(t.id, { side: "front", maxEdge: 720, samples: true });
        let back = null, backLg = null;
        if (t.hasBack) {
          back = await LumaStudio.renderTemplatePreview(t.id, { side: "back", maxEdge: 360, samples: true });
          backLg = await LumaStudio.renderTemplatePreview(t.id, { side: "back", maxEdge: 720, samples: true });
        }
        out.push({
          id: t.id,
          front: front.dataUrl,
          frontLg: frontLg.dataUrl,
          back: back && back.dataUrl,
          backLg: backLg && backLg.dataUrl
        });
      }
      return out;
    }, only);
    const manifestPath = path.join(OUT, "manifest.json");
    const previous = only.length && fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : [];
    const manifest = previous.filter(r => !items.some(t => t.id === r.id));
    for (const t of items) {
      writeJpeg(t.front, path.join(OUT, t.id + "-front.jpg"));
      writeJpeg(t.frontLg, path.join(OUT, t.id + "-front-lg.jpg"));
      const rec = { id: t.id, front: "img/template-thumbs/" + t.id + "-front.jpg", frontLg: "img/template-thumbs/" + t.id + "-front-lg.jpg" };
      if (t.back) {
        writeJpeg(t.back, path.join(OUT, t.id + "-back.jpg"));
        writeJpeg(t.backLg, path.join(OUT, t.id + "-back-lg.jpg"));
        rec.back = "img/template-thumbs/" + t.id + "-back.jpg";
        rec.backLg = "img/template-thumbs/" + t.id + "-back-lg.jpg";
      }
      manifest.push(rec);
      console.log("wrote", t.id);
    }
    const order = await page.evaluate(() => LumaStudio.designTemplates().map(t => t.id));
    manifest.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    console.log("done", items.length, "templates ->", OUT);
  } finally {
    await browser.close();
    server.kill();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
