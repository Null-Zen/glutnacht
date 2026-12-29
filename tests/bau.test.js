// Der Build ergibt eine Datei ohne fremde Quellen
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const { bauen } = require('../werkzeuge/bauen.js');
const { G } = require('./hilfe'); require('../src/oberflaeche/daemonen.js'); require('../src/oberflaeche/grafik.js');
const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'glutnacht-')); test.after(() => fs.rmSync(ziel, { recursive: true, force: true }));
test('Einzeldatei ist vollständig und lädt nichts nach', () => {
  bauen(ziel, 'v-Test'); const h = fs.readFileSync(path.join(ziel, 'Glutnacht.html'), 'utf8');
  assert.equal((h.match(/font\/woff2;base64/g) || []).length, 3); assert.ok(h.includes('"v-Test"')); assert.ok(!/\ssrc="(?!data:|\$)/.test(h)); assert.ok(!/<link[^>]+href="(?!data:)/.test(h)); assert.ok(!/@import|url\((?!data:|#)/.test(h));
  // Die einzige fremde Adresse öffnet der Spieler selbst, wenn er eine Auswertung senden will
  assert.deepEqual((h.match(/https?:\/\/[^\s"'<>)]+/g) || []).filter(u => !u.startsWith('http://www.w3.org/')), ['https://github.com/Null-Zen/glutnacht/issues/new']); assert.ok(h.length < 1.5e6);
});
test('Die Kennung ändert sich nur mit dem Inhalt', () => { const a = bauen(ziel, 'v1').kennung; assert.equal(bauen(ziel, 'v1').kennung, a); assert.notEqual(bauen(ziel, 'v2').kennung, a); assert.ok(fs.readFileSync(path.join(ziel, 'seite/sw.js'), 'utf8').includes(JSON.parse(fs.readFileSync(path.join(ziel, 'seite/fassung.json'), 'utf8')).kennung)); });
test('Zu allem gibt es ein Bild', () => {
  for (const a in G.Nacht.ARTEN) assert.ok(G.Grafik.FIGUREN[a], a); for (const z of [...Object.keys(G.Zauber.FORMEN), ...G.Linsen.LISTE, ...G.Talente.LISTE]) assert.ok(G.Grafik.ZEICHEN[z], z); for (const e in G.Zauber.ELEMENTE) assert.ok(G.Grafik.FARBEN[e], e);
  for (const s of [...Object.keys(G.Grafik.FIGUREN).map(G.Grafik.figur), ...Object.keys(G.Grafik.WIRKUNG).map(G.Grafik.wirkung), G.Grafik.titel(400, 520), G.Grafik.symbol()]) assert.ok(!/NaN|undefined/.test(s));
});
test('GitHub prüft jede Testdatei: einmal bei den Regeln oder einmal je Browser, mit dem Playwright des Projekts', () => {
  const ort = path.join(__dirname, '..'), ablauf = fs.readFileSync(path.join(ort, '.github/workflows/pruefen.yml'), 'utf8'), paket = JSON.parse(fs.readFileSync(path.join(ort, 'package.json'), 'utf8'));
  const teile = job => [...ablauf.split(`\n  ${job}:\n`)[1].split(/\n  [a-z#]/)[0].matchAll(/tests: ([a-z ]+) }/g)].flatMap(m => m[1].split(' ')).sort(), skript = n => [...paket.scripts[n].matchAll(/tests\/(\w+)\.test/g)].map(m => m[1]).sort();
  assert.deepEqual(teile('regeln'), skript('test:regeln')); for (const b of ['chromium', 'webkit']) assert.deepEqual(teile(b), skript('test:oberflaeche'), b);
  assert.deepEqual([...teile('regeln'), ...teile('webkit')].sort(), fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).map(f => f.slice(0, -8)).sort());
  assert.ok(ablauf.includes(`playwright:v${paket.devDependencies.playwright}-noble`)); for (const j of ['release', 'seite']) assert.match(ablauf.split(`\n  ${j}:\n`)[1], /^[^]{0,60}needs: \[regeln, chromium, webkit\]/, j);
});
