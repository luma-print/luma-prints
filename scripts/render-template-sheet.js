/* Render a contact sheet of every design template with sample photos. */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const puppeteer = require("puppeteer-core");

const PORT = Number(process.env.SHEET_PORT || 3491);
const OUT = process.env.SHEET_OUT || "/workspace/editor-shots/template-sheet.png";
const ROOT = path.join(__dirname, "..");

function startServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["server.js"], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(PORT), DATA_DIR: "/tmp/luma-tpl-sheet" },
      stdio: ["ignore", "pipe", "pipe"]
    });
    let log = "";
    child.stdout.on("data", d => { log += d; });
    child.stderr.on("data", d => { log += d; });
    const deadline = Date.now() + 15000;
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

(async () => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const server = await startServer();
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"]
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(120000);
    await page.setViewport({ width: 1280, height: 900 });
    await page.goto("http://127.0.0.1:" + PORT + "/order.html", { waitUntil: "domcontentloaded" });
    await page.click("#open-studio-card");
    await page.waitForSelector("#luma-studio:not([hidden])");
    await page.waitForFunction(() => document.querySelector("#ls-stage-host canvas"));
    await page.evaluate(() => LumaStudio.ensureFontsLoaded());
    const items = await page.evaluate(async () => {
      const list = LumaStudio.designTemplates();
      const out = [];
      for (const t of list) {
        const front = await LumaStudio.renderTemplatePreview(t.id, { side: "front", maxEdge: 640, samples: true });
        let back = null;
        if (t.hasBack) {
          back = await LumaStudio.renderTemplatePreview(t.id, { side: "back", maxEdge: 320, samples: true });
        }
        out.push({
          id: t.id,
          name: t.name,
          category: t.category,
          product: t.product,
          sizeKey: t.sizeKey,
          front: front.dataUrl,
          frontW: front.width,
          frontH: front.height,
          back: back && back.dataUrl,
          backW: back && back.width,
          backH: back && back.height
        });
      }
      return out;
    });
    const dir = "/tmp/luma-tpl-previews";
    fs.mkdirSync(dir, { recursive: true });
    const manifest = [];
    for (const t of items) {
      const frontPath = path.join(dir, t.id + "-front.jpg");
      fs.writeFileSync(frontPath, Buffer.from(t.front.split(",")[1], "base64"));
      let backPath = null;
      if (t.back) {
        backPath = path.join(dir, t.id + "-back.jpg");
        fs.writeFileSync(backPath, Buffer.from(t.back.split(",")[1], "base64"));
      }
      manifest.push({ ...t, frontPath, backPath, front: undefined, back: undefined });
    }
    fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
    console.log("rendered", items.length, "templates");
  } finally {
    await browser.close();
    server.kill();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
