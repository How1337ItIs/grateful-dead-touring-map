#!/usr/bin/env node
/* Throwaway mock renderer for the first-stop chapter card options (not part of the page build).
   Usage: NODE_PATH=<dir with playwright-core> node tests/mocks/first-stop-card-mock.js <base url> <out dir> */
const { chromium } = require("playwright-core");
const OPTIONS = {
  current: { k: "New chapter", t: "Pigpen. Ron \u201cPigpen\u201d McKernan, organ and vocals, from the first show with the band, Magoo\u2019s Pizza Parlor, May 5, 1965." },
  a: { k: "The first show", t: "Magoo\u2019s Pizza Parlor, May 5, 1965: the Warlocks, who became the Grateful Dead, play their first show, with Pigpen on organ. Press Play to ride along." },
  b: { k: "Where it starts", t: "The Warlocks, who became the Grateful Dead, play their first show here, May 5, 1965, with Pigpen on organ. Click any dot on the map to move the van." },
  c: { k: "Welcome aboard", t: "First show, May 5, 1965, with Pigpen on organ. The windshield is where the van is; the notebook is the show. Play, Prev and Next move on." }
};
(async () => {
  const [base, out] = [process.argv[2], process.argv[3]];
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/local/bin/google-chrome", args: ["--no-sandbox"] });
  for (const [name, o] of Object.entries(OPTIONS)) for (const w of [1440, 390]) {
    const mob = w < 800, tag = mob ? "phone" : "desktop";
    const p = await (await b.newContext({ viewport: { width: w, height: mob ? 844 : 900 }, deviceScaleFactor: mob ? 2 : 1, isMobile: mob, hasTouch: mob })).newPage();
    await p.goto(base, { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
    await p.evaluate((o) => {
      const v = window.__vanView; v.seek(v.engine.pace.open + 0.3); v.pause();
      document.getElementById("vPopK").textContent = o.k; document.getElementById("vPopT").textContent = o.t;
    }, o);
    await p.waitForTimeout(600);
    const file = out + "/first-stop-card-" + (name === "current" ? "current" : "option-" + name) + "-" + tag + ".png";
    if (mob) {
      await p.addStyleTag({ content: ".nav{display:none !important}" });
      await p.evaluate(() => document.getElementById("vShield").scrollIntoView({ block: "start" })); await p.waitForTimeout(500);
      const c = await p.evaluate(() => { const r = document.getElementById("vShield").getBoundingClientRect(); return { x: 0, y: r.top + scrollY - 50, width: 390, height: 640 }; });
      await p.screenshot({ path: file, clip: c, fullPage: true });
    } else {
      await p.evaluate(() => { const m = document.getElementById("map-section"); scrollTo(0, m.getBoundingClientRect().top + scrollY + 20); }); await p.waitForTimeout(400);
      await p.screenshot({ path: file });
    }
    console.log(file);
    await p.context().close();
  }
  await b.close();
})();
