#!/usr/bin/env node
/*
 * Builds docs/assets/social-preview-v2.png (1200 x 630), the og:image / twitter:image.
 * Map and plain type only: no band logo, no wordmark lettering.
 *
 * One-time setup, outside the repo (these packages are not committed):
 *   mkdir /tmp/sp && cd /tmp/sp && npm i d3-geo topojson-client us-atlas world-atlas
 * Run:
 *   NODE_PATH=/tmp/sp/node_modules node src/make_social_preview.js [out.png]
 * Needs Chrome or Chromium on the PATH (headless screenshot). Numbers come from the data files,
 * so rerun it whenever the show, venue or mile counts change.
 *
 * Map: state and country outlines from us-atlas and world-atlas (Natural Earth and US Census
 * public-domain data); dots are the venue points in data/venues.csv (OpenStreetMap-derived
 * coordinates, ODbL; the page credits OpenStreetMap contributors).
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");
const { geoAlbersUsa, geoAlbers, geoPath } = require("d3-geo");
const { feature, mesh, merge } = require("topojson-client");

const ROOT = path.join(__dirname, "..");
const OUT = path.resolve(process.argv[2] || path.join(ROOT, "docs/assets/social-preview-v2.png"));
const W = 1200, H = 630, PANEL = 520;

function readCsv(file) {
  const text = fs.readFileSync(file, "utf8");
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  const head = rows.shift();
  return rows.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const shows = readCsv(path.join(ROOT, "data/shows-clean.csv"));
const venues = readCsv(path.join(ROOT, "data/venues.csv"));
const travel = JSON.parse(fs.readFileSync(path.join(ROOT, "data/travel-summary.json"), "utf8"));
const fmt = n => n.toLocaleString("en-US");
const nShows = shows.length, nVenues = venues.length;
const years = shows.map(s => +s.year);
const y0 = Math.min(...years), y1 = Math.max(...years);
const milesKey = "est_total";
const miles = Math.round(travel[milesKey] / 50000) * 50000;
console.log({ nShows, nVenues, y0, y1, milesKey, miles });

const us = require("us-atlas/states-10m.json");
const world = require("world-atlas/countries-50m.json");
const states = feature(us, us.objects.states);
const countries = feature(world, world.objects.countries);
const neighbors = { type: "FeatureCollection", features: countries.features.filter(f => ["124", "484"].includes(String(f.id))) };

const mapX = PANEL + 8, mapW = W - PANEL - 24, mapH = H - 80;
const proj = geoAlbers().rotate([96, 0]).center([0, 38.2]).parallels([29.5, 45.5]);
const OFF = ["02", "15", "60", "66", "69", "72", "78"];
const lower48 = { type: "FeatureCollection", features: states.features.filter(f => !OFF.includes(f.id)) };
const geoms = us.objects.states.geometries.filter(g => !OFF.includes(g.id));
proj.fitExtent([[0, 0], [mapW, mapH]], lower48);
const path_ = geoPath(proj);

const dots = [];
for (const v of venues) {
  const p = proj([+v.lon, +v.lat]);
  if (!p || isNaN(p[0]) || p[0] < 0 || p[0] > mapW || p[1] < 0 || p[1] > mapH) continue;
  dots.push(p);
}
const dotSvg = dots.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4"/>`).join("");
const neighborPath = neighbors.features.map(f => `<path d="${path_(f)}"/>`).join("");
const statePath = `<path d="${path_(mesh(us, { type: "GeometryCollection", geometries: geoms }, (a, b) => a !== b))}"/>`;
const nationPath = `<path d="${path_(merge(us, geoms))}"/>`;

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#f7ecd2}
body{position:relative;font-family:"Liberation Sans",Arial,Helvetica,sans-serif;color:#26170f}
.panel{position:absolute;left:0;top:0;width:${PANEL}px;height:${H}px;background:#26170f;color:#f7ecd2;padding:52px 44px 44px 52px}
h1{font-size:62px;line-height:1.04;font-weight:700;letter-spacing:-.5px}
.stats{margin-top:40px}
.stats div{font-size:38px;line-height:1.28;font-weight:400;white-space:nowrap}
.stats b{color:#f3b61f;font-weight:700}
.foot{position:absolute;left:52px;bottom:44px;font-size:27px;line-height:1.3;color:#dccba2}
.map{position:absolute;left:${mapX}px;top:40px;width:${mapW}px;height:${mapH}px}
.map svg{display:block;width:100%;height:100%;overflow:visible}
</style></head><body>
<div class="panel">
<h1>Grateful Dead touring map</h1>
<div class="stats">
<div><b>${fmt(nShows)}</b> shows</div>
<div><b>${fmt(nVenues)}</b> venues</div>
<div><b>About ${fmt(miles)}</b> miles</div>
</div>
<div class="foot">${y0}\u2013${y1} &middot; Unofficial fan project</div>
</div>
<div class="map"><svg viewBox="0 0 ${mapW} ${mapH}" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="f"><rect width="${mapW}" height="${mapH}"/></clipPath></defs><g clip-path="url(#f)">
<g fill="#ead9b0" stroke="none">${neighborPath}</g>
<g fill="#fffaf0" stroke="none">${nationPath}</g>
<g fill="none" stroke="#c9b585" stroke-width="1.2" stroke-linejoin="round">${statePath}</g>
<g fill="none" stroke="#6b5a3e" stroke-width="2" stroke-linejoin="round">${nationPath}</g>
<g fill="#c42b1b" fill-opacity=".78" stroke="#26170f" stroke-opacity=".55" stroke-width=".8">${dotSvg}</g></g>
</svg></div>
</body></html>`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "socprev-"));
const htmlFile = path.join(tmp, "card.html");
fs.writeFileSync(htmlFile, html);
const chrome = ["google-chrome", "chromium", "chrome"].find(c => { try { execFileSync("which", [c]); return true; } catch (e) { return false; } });
// Some Chrome wrappers do not exit after the screenshot, so stop it after a timeout and check the file.
if (fs.existsSync(OUT)) fs.unlinkSync(OUT);
spawnSync(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
  `--user-data-dir=${path.join(tmp, "profile")}`, `--window-size=${W},${H}`, `--screenshot=${OUT}`, "file://" + htmlFile],
  { stdio: "inherit", timeout: 20000, killSignal: "SIGKILL" });
if (!fs.existsSync(OUT)) throw new Error("screenshot was not written");
console.log("wrote", OUT);
