/* Verdura — pre-render /plants/[slug]/ pages from data.js for SEO.
   Run: npm run build   (also runs automatically on Vercel via vercel.json)
   To add a plant: add it to window.PLANTS in data.js, re-run build, deploy. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "data.js"), "utf8"), sandbox);
const PLANTS = sandbox.window.PLANTS;

const DIFF = { easy: "Easy", moderate: "Moderate", diva: "Advanced" };
const LIGHT = { low: "Low light", medium: "Medium light", bright: "Bright light" };
const DIFF_ICON = { easy: "i-sprout", moderate: "i-leaf", diva: "i-sparkle" };
const LIGHT_ICON = { low: "i-moon", medium: "i-cloudsun", bright: "i-sun" };
const iconSpan = (c) => `<span class="ic ${c}" aria-hidden="true"></span>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function card(p) {
  const media = p.img
    ? `<img src="../../${p.img}" alt="${esc(p.name)} in a pot" loading="lazy">`
    : `<div class="plant-art" style="background:var(--sage-soft)" aria-hidden="true">${p.art}</div>`;
  return `<article class="plant-card"><a class="card-media" href="../${p.id}/index.html" aria-label="${esc(p.name)} care guide">${media}</a><div class="body">
    <h3><a href="../${p.id}/index.html">${esc(p.name)}</a></h3><p class="latin">${esc(p.latin)}</p>
    <p style="color:var(--ink-soft);font-size:.96rem">${esc(p.blurb)}</p>
    <div class="chips"><span class="chip">${iconSpan(LIGHT_ICON[p.light])} ${LIGHT[p.light]}</span><span class="chip">${iconSpan(DIFF_ICON[p.difficulty])} ${DIFF[p.difficulty]}</span>${p.petSafe ? `<span class="chip pet">${iconSpan("i-paw")} Pet-safe</span>` : ""}</div>
    <a class="more" href="../${p.id}/index.html">Read the care guide →</a></div></article>`;
}

function page(p) {
  const media = p.img
    ? `<div class="arch"><img src="../../${p.img}" alt="${esc(p.name)}"></div>`
    : `<div class="plant-art rounded" style="background:var(--sage-soft);aspect-ratio:4/4.2;font-size:7rem">${p.art}</div>`;
  const related = PLANTS.filter((x) => x.id !== p.id && (x.light === p.light || x.petSafe === p.petSafe)).slice(0, 3);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", headline: `${p.name} Care Guide`, about: p.latin, author: { "@type": "Organization", name: "Verdura" }, mainEntityOfPage: `https://verdura.co/plants/${p.id}/` },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Plant Library", item: "https://verdura.co/library.html" },
        { "@type": "ListItem", position: 2, name: `${p.name} Care Guide`, item: `https://verdura.co/plants/${p.id}/` }
      ]}
    ]
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.name)} Care Guide (${esc(p.latin)}) — Verdura Plant Library</title>
<meta name="description" content="${esc(p.blurb)} Light, water, difficulty and pet-safety explained in plain English by Verdura.">
<link rel="canonical" href="https://verdura.co/plants/${p.id}/">
<meta property="og:title" content="${esc(p.name)} Care Guide — Verdura">
<meta property="og:description" content="${esc(p.blurb)}">
${p.img ? `<meta property="og:image" content="https://verdura.co/${p.img}">` : ""}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M16 2C9 6 4 11 4 19a12 12 0 0 0 24 0C28 11 23 6 16 2Z' fill='%230C3B34'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,600;9..40,700;9..40,800&family=DM+Serif+Display&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../styles.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<section style="padding-top:40px"><div class="wrap">
<p><a href="../../library.html">← All plants</a></p>
<div class="detail-grid">
  <div>${media}</div>
  <div>
    <span class="eyebrow">Plant Library · Care Guide</span>
    <h1 style="font-size:clamp(2.2rem,5vw,3.2rem)">${esc(p.name)}</h1>
    <p class="latin" style="font-size:1.05rem">${esc(p.latin)}</p>
    <p class="lead">${esc(p.blurb)}</p>
    <div class="care-facts">
      <div class="fact"><small>Light</small><p class="ico">${iconSpan(LIGHT_ICON[p.light])}</p><b>${LIGHT[p.light]}</b></div>
      <div class="fact"><small>Water</small><p class="ico"><span class='ic i-drop' aria-hidden='true'></span></p><b>${esc(p.water)}</b></div>
      <div class="fact"><small>Difficulty</small><p class="ico">${iconSpan(DIFF_ICON[p.difficulty])}</p><b>${DIFF[p.difficulty]}</b></div>
      <div class="fact"><small>Pets</small><p class="ico"><span class='ic i-paw' aria-hidden='true'></span></p><b>${p.petSafe ? "Pet-safe <span class='ic i-checkc' aria-hidden='true'></span>" : "Keep from pets"}</b></div>
      <div class="fact"><small>Size</small><p class="ico"><span class='ic i-ruler' aria-hidden='true'></span></p><b>${esc(p.size)}</b></div>
      <div class="fact"><small>In your box?</small><p class="ico"><span class='ic i-box' aria-hidden='true'></span></p><b>Matched via the quiz</b></div>
    </div>
    <h2 style="font-size:1.6rem">Care instructions</h2>
    <p>${esc(p.care)}</p>
    <div class="demo-note" style="background:var(--sage-soft);border-color:var(--sage);color:var(--forest)"><span class='ic i-bulb' aria-hidden='true'></span> <b>Verdura tip:</b> ${esc(p.tip)}</div>
    <div class="hero-cta"><a class="btn" href="../../quiz.html">Is this plant right for me? Take the quiz</a><a class="btn ghost" href="../../shop.html">See subscription plans</a></div>
  </div>
</div>
<h2 style="margin-top:64px">You might also like</h2>
<div class="plant-grid">${related.map(card).join("")}</div>
</div></section>
<script src="../../data.js"></script>
<script src="../../app.js"></script>
<script src="../../accounts.js"></script>
</body>
</html>`;
}

let n = 0;
for (const p of PLANTS) {
  const dir = path.join(__dirname, "plants", p.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), page(p));
  n++;
}
console.log(`Pre-rendered ${n} plant pages into /plants/[slug]/`);
