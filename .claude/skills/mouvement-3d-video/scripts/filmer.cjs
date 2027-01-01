// Filme un mouvement hors ligne, image par image (rendu exact, independant de la vitesse de la machine).
// node filmer.cjs CONFIG.json LECTEUR.js SORTIE.mp4 [largeur=480] [hauteur=480] [fond=#f4f1ec] [ips=30]
// "image" et "modele" dans CONFIG.json : chemins locaux, relatifs a CONFIG.json.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");
(async () => {
  const [conf, lecteur, sortie, l = 480, h = 480, fond = "#f4f1ec", ips = 30] = process.argv.slice(2);
  const c = { ...JSON.parse(fs.readFileSync(conf, "utf8")), manuel: true };
  for (const k of ["image", "modele"]) if (c[k]) {
    const f = path.resolve(path.dirname(conf), c[k]);
    const type = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".glb": "model/gltf-binary" }[path.extname(f).toLowerCase()];
    c[k] = `data:${type};base64,${fs.readFileSync(f).toString("base64")}`;
  }
  const nav = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await nav.newPage({ viewport: { width: +l, height: +h } });
  page.on("console", (m) => ["warning", "error"].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.error("page :", m.text()));
  page.on("pageerror", (e) => console.error("page :", e.message));
  await page.setContent(`<body style="margin:0;background:${fond}"><style>canvas{position:absolute;inset:0;width:100%;height:100%}</style>
    <mouvement-3d style="display:block;position:relative;width:100vw;height:100vh"><script type="application/json" data-mouvement>${JSON.stringify(c).replace(/</g, "\\u003c")}</script></mouvement-3d>`);
  await page.addScriptTag({ path: lecteur, type: "module" });
  await page.waitForFunction(() => document.querySelector("mouvement-3d").mouvement3d, null, { timeout: 30000 });
  const duree = await page.evaluate(() => document.querySelector("mouvement-3d").mouvement3d.duree);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mvt-"));
  for (let i = 0; i < Math.round(duree * ips); i++) {
    await page.evaluate((t) => new Promise((ok) => requestAnimationFrame(() => { document.querySelector("mouvement-3d").mouvement3d.dessiner(t); ok(); })), i / ips);
    await page.screenshot({ path: path.join(tmp, String(i).padStart(5, "0") + ".png") });
  }
  await nav.close();
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(ips), "-i", path.join(tmp, "%05d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", sortie]);
  fs.rmSync(tmp, { recursive: true });
  console.log(sortie, duree + " s");
})().catch((e) => { console.error(e.message); process.exit(1); });
