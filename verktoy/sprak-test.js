// Tester språkvalget i en nettleser, på PC og mobil: node verktoy/sprak-test.js [mappe for skjermbilder]   (trenger Playwright)
// Værtjenesten er byttet ut med faste tall, så testen ikke trenger nett.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), { chromium } = require("playwright");
const rot = path.join(__dirname, ".."), bilder = process.argv[2];
const type = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2" };
const telling = fs.readFileSync(rot + "/.github/workflows/del-cloudflare.yml", "utf8").match(/hjelp='(.*)'/)[1];
const tjener = http.createServer((q, s) => {
  const f = path.join(rot, q.url.split("?")[0] === "/" ? "index.html" : q.url.split("?")[0]);
  if (!f.startsWith(rot) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  let d = fs.readFileSync(f); if (f.endsWith("index.html")) d = d.toString().replace("<!-- telling-hjelp -->", telling);
  s.writeHead(200, { "Content-Type": type[path.extname(f)] || "text/plain" }); s.end(d);
});
let n = 0; const ok = (b, t) => { assert(b, t); n++; console.log("ok  " + t); };
const NORSK = /[æøÆØ]|\b(ikke|og|hvor|hvem|sted|steder|stedet|neste|siden forrige|måned|trykk|lufttrykk|vær|værvarsel|endring|dager|tir|tor|lør|søn|velg|lagres|hentet \d|lukk)\b/i;
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, svar = o => ({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify(o) });
const dag = i => new Date(Date.now() + (i - 1) * 864e5).toISOString().slice(0, 10), trykk = [1000, 1002, 1012, 1018, 1019, 1019, 1005, 1000];
const vaer = { hourly: { pressure_msl: trykk.flatMap(p => Array(24).fill(p)) }, daily: { time: trykk.map((_, i) => dag(i)), weather_code: [0, 1, 2, 3, 61, 71, 95, 45], temperature_2m_max: trykk.map((_, i) => i), temperature_2m_min: trykk.map((_, i) => -i) } };
(async () => {
  await new Promise(r => tjener.listen(0, r)); const adr = `http://localhost:${tjener.address().port}/`, nett = await chromium.launch();
  await Promise.all([["pc", 1280, 800], ["fold", 690, 830], ["mobil", 390, 780], ["liten", 320, 568]].map(async ([navn, b, h]) => {
    const k = await nett.newContext({ viewport: { width: b, height: h }, reducedMotion: "reduce", serviceWorkers: "block", acceptDownloads: true }), s = await k.newPage(), feil = []; s.setDefaultTimeout(8000);
    s.on("pageerror", e => feil.push(e.message));
    let kall = 0, nede = false; await s.route("https://api.open-meteo.com/**", r => { kall++; return nede ? r.abort() : r.fulfill(svar(vaer)); });
    await s.route("https://geocoding-api.open-meteo.com/**", r => { assert(r.request().url().includes("language=sv")); r.fulfill(svar(r.request().url().includes("Visby") ? { results: [{ name: "Visby", country: "Sverige", latitude: 57.64, longitude: 18.29, timezone: "Europe/Stockholm" }] } : {})); });
    const ta = async t => { if (bilder) await s.screenshot({ path: `${bilder}/${navn}-${t}.png`, fullPage: t.startsWith("side") }); };
    // Stedsnavnene i listen er norske navn og telles ikke med, utenom dem som har et eget svensk navn
    const tekst = () => s.evaluate(() => { const l = document.getElementById("place"), g = l.innerHTML; l.innerHTML = ""; const x = document.body.innerText + [...document.querySelectorAll("[aria-label],[title],[placeholder]")].filter(e => !e.closest("dialog:not([open])")).map(e => ["aria-label", "title", "placeholder"].map(a => e.getAttribute(a) || "").join(" ")).join(" "); l.innerHTML = g; return x; });
    const sjekk = async hva => { const x = (await tekst()).replace(/Tromsø|lufttryck/g, "").match(NORSK); assert(!x, `${navn}, ${hva}: norsk tekst på svensk side, «${x && x.input.slice(Math.max(0, x.index - 40), x.index + 40)}»`); };
    const bredde = async hva => assert.deepEqual(await s.evaluate(() => [...document.querySelectorAll(".hode *,.wd *,.num *,.faner button,.cal *")].filter(e => e.getClientRects().length && !e.closest("svg") && (e.getBoundingClientRect().right > innerWidth + 1 || e.matches(".wd *") && e.scrollWidth > e.clientWidth + 1)).map(e => e.id || e.className || e.textContent).concat(document.documentElement.scrollWidth > innerWidth ? ["siden"] : [])), [], `${navn}, ${hva}: stikker ut`);
    const paa = () => s.waitForSelector(".wx");
    await s.goto(adr); await paa(); ok(await s.evaluate(() => document.documentElement.lang) === "no" && (await tekst()).includes("Neste fullmåner"), navn + ": norsk er standard");
    await bredde("norsk"); const norsk = await tekst(); await ta("side-no"); const foer = kall;
    await s.click("[data-sprak=sv]"); await sjekk("siden"); await bredde("svensk"); await ta("side-sv"); ok(kall === foer && /Snabb ändring/.test(await s.innerText("#wxBox")) && /Vädret hämtat/.test(await s.innerText("#wxBox")), navn + ": været bytter språk uten å hentes på nytt");
    await s.click("[data-sprak=no]"); ok(await tekst() === norsk, navn + ": norsk kommer uendret tilbake");
    await s.goto(adr + "?a#sv"); await paa(); await sjekk("åpnet med #sv"); ok(!s.url().includes("#"), navn + ": #sv i adressen gir svensk");
    await s.goto(adr); await paa(); ok(await s.evaluate(() => SPRAK) === "sv", navn + ": språket huskes til neste gang");
    // Et helt år med dager, også med polarnatt og midnattssol, og en valgt dag skal overleve språkbyttet
    await s.selectOption("#place", { label: "Tromsø" }); await paa();
    for (const d of ["2027-01-22", "2027-01-15", "2027-01-08", "2027-01-29", "2027-01-26", "2027-01-11", "2027-06-21", "2027-12-21", "2027-03-22", "2027-09-01"]) { await s.fill("#pick", d); await s.dispatchEvent("#pick", "change"); await sjekk("dagen " + d); await bredde("dagen " + d); }
    const valgt = await s.inputValue("#pick"), sv = await s.innerText("#dateLine"); await s.click("[data-sprak=no]"); ok(await s.inputValue("#pick") === valgt && /Valgt dag: onsdag 1. september/.test(await s.innerText("#dateLine")) && sv.startsWith("Vald dag: onsdag 1 september"), navn + ": valgt dag blir stående når språket byttes"); await s.click("[data-sprak=sv]"); await s.click("#todayBtn"); await s.click("#nextM"); await sjekk("neste måned");
    // Søk etter sted
    await s.fill("#q", "Köpenh"); await s.press("#q", "Enter"); await paa(); ok(/Köpenhamn$/.test(await s.innerText("#dateLine")), navn + ": svenske stedsnavn kan søkes opp");
    await s.fill("#q", "Visby"); await s.press("#q", "Enter"); await s.waitForFunction(() => /Visby/.test(document.getElementById("dateLine").textContent)); await s.fill("#q", "Xyzq"); await s.press("#q", "Enter"); await s.waitForFunction(() => /Hittade/.test(document.getElementById("msg").textContent)); await sjekk("sted ikke funnet"); await s.click("[data-sprak=no]"); assert(/Fant ikke/.test(await s.innerText("#msg"))); await s.click("[data-sprak=sv]");
    await s.click("#gps"); await s.waitForFunction(() => /Positionen/.test(document.getElementById("msg").textContent)); await sjekk("posisjon");
    // Kalenderfil
    const [fil] = await Promise.all([s.waitForEvent("download"), s.click("#icsBtn")]), ics = fs.readFileSync(await fil.path(), "utf8"); ok(fil.suggestedFilename() === "fullmane.ics" && /SUMMARY:🌕 Fullmåne\r/.test(ics) && /SUMMARY:Fullmåneperiod\r/.test(ics) && (ics.match(/BEGIN:VEVENT/g) || []).length >= 48, navn + ": kalenderfilen er svensk"); await s.evaluate(() => document.querySelector("details").open = true); await sjekk("kalenderfil");
    // Hjelpen
    await s.click("#hjelpBtn"); for (const f of await s.$$eval("[data-fane]", l => l.map(x => x.dataset.fane))) { await s.click(`[data-fane=${f}]`); await sjekk("hjelpen, " + f); await bredde("hjelpen"); if (f === "mane") await ta("hjelp"); }
    ok(await s.evaluate(() => document.querySelector(".flere").href.endsWith("#sv")) && /Ett Enur-program · version 2/.test(await s.innerText("#sig")), navn + ": hjelpen er svensk");
    await s.evaluate(() => { location.hash = "#no"; }); await s.waitForFunction(() => SPRAK === "no"); ok(/Hvem har laget/.test(await s.innerText("#hjelp")), navn + ": hjelpen bytter språk mens den er åpen"); await s.evaluate(() => { location.hash = "#sv"; }); await s.waitForFunction(() => SPRAK === "sv");
    await s.route("**/tommel", r => r.fulfill(svar({ ok: true }))); await s.click("#tommel"); await s.waitForFunction(() => document.getElementById("tommelSvar").textContent); await sjekk("tommel opp");
    await s.click("#tbKnapp"); await sjekk("tilbakemelding"); await s.fill("#tbTekst", "a"); await s.click("#tbSend"); await sjekk("tilbakemelding, feil");
    const sendt = []; await s.route("**/send", r => { if (r.request().method() === "POST") sendt.push(r.request().postDataJSON()); r.fulfill({ ...svar({ feil: "Ikke nå" }), status: r.request().method() === "POST" ? 500 : 200 }); });
    await s.fill("#tbTekst", "Hej, det här är ett prov."); await s.click("#tbSend"); await s.waitForSelector("#tbStatus.feil"); await sjekk("tilbakemelding, svar"); ok(sendt[0].program === "Månefase" && /svenske utgaven/.test(sendt[0].tekst), navn + ": meldingen sier at den kommer fra den svenske utgaven"); await s.click("#tbLukk");
    nede = true; await s.goto(adr); await s.waitForFunction(() => /yr\.no/.test(document.getElementById("wxBox").textContent)); await sjekk("uten vær");
    const m = await s.evaluate(() => [...mangler]); assert(!m.length, "mangler svensk: " + m.join(" / ")); ok(true, navn + ": ingen tekst mangler svensk");
    const kilde = fs.readFileSync(rot + "/index.html", "utf8") + telling, ubrukt = (await s.evaluate(() => Object.keys(SV))).filter(x => !kilde.includes(x)); assert.deepEqual(ubrukt, [], "svensk uten norsk i programmet");
    assert.deepEqual(feil, []); ok(true, navn + ": ingen feil på siden"); await k.close();
  }));
  await nett.close(); tjener.close(); console.log(n + " kontroller. Alt i orden.");
})().catch(e => { console.error("FEIL: " + e.message); process.exit(1); });
