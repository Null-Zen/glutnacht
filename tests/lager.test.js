// Lager, Fenster, Spielstand und Darstellung auf verschiedenen Bildschirmen
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { bauen } = require('../werkzeuge/bauen.js');
const { starten, IPHONE } = require('./browser');
const { G } = require('./hilfe');
function erfahren() { const st = G.Stand.neu(21), P = st.profil; P.gold = 5000; P.freierGrad = 2; P.bilanz.naechte = 9; P.wege = { feuerwalze: true }; return st; }
const profil = () => Glutnacht.App.A.stand.profil;

test('Lager: Zauberfenster, Talente, Einstellungen, Regeln, löschen', { timeout: 60000 }, async () => {
  const s = await starten({ stand: G.Stand.schreiben(erfahren()) }), { p, tippen, lesen } = s, info = () => p.textContent('.zauberinfo');
  try {
    assert.equal(await p.locator('.leiste button').count(), 4); await tippen('[data-tat="reiter:zauber"]'); assert.match(await p.textContent('.kopf'), /1 von 12 Evolutionen/); assert.equal(await p.locator('.knoten').count(), 6 + 12 + 6);
    await tippen('[data-tat="zauber:weihwasser"]'); assert.match(await info(), /Weihwasser.*geweiht.*unentdeckt/s); await tippen('[data-tat="zauber:feuerwalze"]'); assert.match(await info(), /Feuerwalze.*Strudellinse: Feuersturm.*Bannlinse: Flammenkreis/s); await tippen('[data-tat="zauber:strudellinse"]'); assert.match(await info(), /Strudellinse.*Passt in jeden Zauber.*Feuersturm.*aus Feuerwalze.*3 fehlen/s); assert.doesNotMatch(await info(), /Klingenmühle/, 'verrät keine unentdeckten Wege');
    await tippen('[data-tat="zauber:prisma"]'); assert.match(await info(), /Unbekannte Evolution.*Gelb/s); assert.doesNotMatch(await info(), /Prisma|Regenbogen/); assert.equal(await p.locator('.zauberinfo .knopf').count(), 0, 'nichts zu kaufen');
    await tippen('[data-tat="reiter:haendlerin"]'); assert.doesNotMatch(await p.textContent('#lager'), /Evolution/, 'keine Evolutionen bei der Händlerin');
    await tippen('[data-tat="talent:regen"]'); await tippen('[data-tat="talent:regen"]'); assert.equal((await lesen(profil)).talente.regen, 2); assert.equal(await p.locator('[data-tat="talent:regen"] .an').count(), 2); assert.equal((await lesen(profil)).gold, 5000 - 210);
    await tippen('[data-tat="frage:talente"]'); await tippen('[data-tat=talenteZurueck]'); const P = await lesen(profil); assert.deepEqual(P.talente, {}); assert.equal(P.gold, 5000); assert.ok(await p.locator('[data-tat="frage:talente"]').isDisabled());
    await tippen('[data-tat="reiter:mehr"]'); await tippen('[data-tat="option:zahlen"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.optionen.zahlen), false); await tippen('[data-tat="option:akku"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.optionen.akku), true); assert.equal(await lesen(() => JSON.parse(localStorage.getItem('glutnacht.stand')).optionen.akku), true, 'gleich gespeichert'); await tippen('[data-tat="unter:regeln"]'); const r = await p.textContent('.regeln'); for (const x of [...Object.values(G.Zauber.LINSEN), ...Object.values(G.Zauber.ZAUBER)]) assert.ok(r.includes(x.name), 'Regeln nennen ' + x.name); await tippen('[data-tat="unter:"]');
    const frage = '#blatt'; await tippen('[data-tat="frage:loeschen"]'); assert.match(await p.textContent(frage), /Auswertungen/); assert.doesNotMatch(await p.textContent(frage), /Noch nicht gesendet/); await tippen('.schleier'); assert.equal(await p.locator('#blatt .blatt').count(), 0, 'Antippen daneben schließt das Fenster');
    await lesen(() => { Glutnacht.Auswertung.merken({ id: 'a', nr: 1 }); Glutnacht.Auswertung.merken({ id: 'b', nr: 2 }); Glutnacht.Auswertung.abhaken(['a']); }); await tippen('[data-tat="frage:loeschen"]'); assert.match(await p.textContent(frage), /Noch nicht gesendet: (1|eine) Nacht/); assert.equal(await p.locator('#blatt [data-tat=senden]').count(), 1);
    await tippen('.schleier'); const vorher = await lesen(profil); await lesen(() => { Glutnacht.Auswertung.sichern({ id: 'laeuft' }); Glutnacht.App.zeigen(); });
    await tippen('[data-tat="frage:berichte"]'); assert.match(await p.textContent(frage), /2 Nächte.*Talente und Evolutionen bleiben/s); await tippen('[data-tat=berichteLoeschen]'); assert.equal(await lesen(() => Glutnacht.Auswertung.alle().length), 0); assert.deepEqual(await lesen(profil), vorher, 'der Fortschritt bleibt'); assert.equal(await lesen(() => Glutnacht.Auswertung.laufend().id), 'laeuft'); assert.ok(await p.locator('[data-tat="frage:berichte"]').isDisabled(), 'nichts mehr zu löschen');
    await lesen(() => Glutnacht.Auswertung.merken({ id: 'c', nr: 3 })); await tippen('[data-tat="frage:loeschen"]');
    await tippen('[data-tat=loeschen]'); assert.equal(await lesen(() => Glutnacht.Auswertung.alle().length), 0, 'auch die Auswertungen sind weg'); assert.equal((await lesen(profil)).gold, 0); assert.deepEqual((await lesen(profil)).wege, {});
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Alter Spielstand: Hinweis auf den Neuanfang, Töne bleiben aus, danach nie wieder', async () => {
  // Über eine Webadresse wie auf dem Handy: Bei Datei-Adressen verliert der Testbrowser beim Neuladen manchmal seinen Speicher, auch ohne das Spiel
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'glutnacht-alt-')); bauen(ordner, 'v-Test'); const seite = fs.readFileSync(path.join(ordner, 'Glutnacht.html'));
  const server = http.createServer((q, a) => { a.writeHead(q.url === '/' ? 200 : 204, { 'content-type': 'text/html; charset=utf-8' }); a.end(q.url === '/' ? seite : undefined); }); await new Promise(r => server.listen(0, '127.0.0.1', r));
  const s = await starten({ url: `http://127.0.0.1:${server.address().port}/`, stand: JSON.stringify({ version: 11, profil: { gold: 900, rucksack: [] }, nacht: null, optionen: { ton: false, zahlen: true } }) });
  try {
    assert.match(await s.p.textContent('#blatt'), /Alles neu.*sechs Elemente/s); await s.tippen('#blatt [data-tat=zu] >> text=Verstanden'); assert.equal((await s.lesen(profil)).gold, 0); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.optionen.ton), false);
    await s.p.reload(); await s.p.waitForFunction(() => globalThis.Glutnacht && Glutnacht.App && Glutnacht.Leinwand.bereit()); assert.equal(await s.p.locator('#blatt').isHidden(), true); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.optionen.ton), false); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); server.closeAllConnections(); server.close(); fs.rmSync(ordner, { recursive: true, force: true }); }
});

test('Unlesbarer Spielstand: Hinweis, neuer Stand, der alte bleibt aufgehoben', async () => {
  const s = await starten({ stand: '{kaputt' });
  try { await s.p.waitForTimeout(3000); assert.match(await s.p.textContent('#blatt'), /nicht lesbar/, 'bleibt stehen, bis man ihn antippt'); await s.tippen('#blatt [data-tat=zu] >> text=Verstanden'); assert.equal(await s.p.locator('#blatt').isHidden(), true); assert.equal((await s.lesen(profil)).gold, 0); assert.equal(await s.lesen(() => localStorage.getItem('glutnacht.alt')), '{kaputt'); } finally { await s.ende(); }
});

test('Unpassende Nacht: Hinweis, der Rest des Spielstands bleibt', async () => {
  const st = erfahren(); G.Nacht.neu(st, 2); const o = JSON.parse(G.Stand.schreiben(st)); o.nacht.x = null; const s = await starten({ stand: JSON.stringify(o) });
  try { assert.match(await s.p.textContent('#blatt'), /passt nicht zur neuen Fassung/); await s.tippen('#blatt [data-tat=zu] >> text=Verstanden'); assert.equal((await s.lesen(profil)).gold, 5000); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.nacht), null); } finally { await s.ende(); }
});

test('Fehler in der Nacht beendet nur die Nacht', async () => {
  const st = erfahren(); G.Nacht.neu(st, 2); const s = await starten({ stand: G.Stand.schreiben(st) });
  try { await s.tippen('[data-tat=fortsetzen]'); await s.lesen(() => { Glutnacht.App.A.stand.nacht.gegner = null; }); await s.p.waitForSelector('[data-tat=los]'); const P = await s.lesen(profil); assert.equal(P.gold, 5000); assert.deepEqual(P.wege, { feuerwalze: true }); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.nacht), null); } finally { await s.ende(); }
});

test('In den Hintergrund: Nacht pausiert und ist gespeichert', async () => {
  const st = erfahren(); G.Nacht.neu(st, 2); const s = await starten({ stand: G.Stand.schreiben(st) });
  try {
    await s.tippen('[data-tat=fortsetzen]'); await s.p.waitForTimeout(400);
    const [f, z, g] = await s.lesen(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); return [Glutnacht.App.A.fenster, Glutnacht.App.A.stand.nacht.zeit, JSON.parse(localStorage.getItem('glutnacht.stand')).nacht.zeit]; });
    assert.equal(f, 'pause'); assert.equal(g, z);
  } finally { await s.ende(); }
});

// Jede Maske: nichts ragt hinaus, kein Knopftext ist abgeschnitten, keine Schrift unter 14 px, Tippflächen groß genug
for (const groesse of [IPHONE, { width: 375, height: 667 }]) test(`Darstellung bei ${groesse.width}×${groesse.height}`, { timeout: 60000 }, async () => {
  const st = erfahren();
  const s = await starten({ groesse, stand: G.Stand.schreiben(st) }), { tippen, lesen } = s;
  const pruefen = async name => {
    const f = await lesen(() => {
      const f = [], B = innerWidth, H = innerHeight, sicht = e => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; };
      const oben = [...document.querySelectorAll('#blatt:not([hidden]), #fenster:not([hidden]), #lager:not([hidden])')][0], wurzel = !document.getElementById('blatt').hidden ? document.getElementById('blatt') : !document.getElementById('fenster').hidden ? document.getElementById('fenster') : oben;
      for (const e of wurzel.querySelectorAll('button, h1, h2, h3, p, li, dt, dd, span')) {
        if (!sicht(e)) continue; const r = e.getBoundingClientRect(), t = (e.textContent || '').trim().slice(0, 30) || e.dataset.tat;
        if (r.left < -1 || r.right > B + 1) f.push('ragt seitlich hinaus: ' + t);
        if (e.tagName === 'BUTTON') { if (!e.closest('.rollen') && (r.top < 0 || r.bottom > H + 1)) f.push('außerhalb: ' + t); if (e.scrollWidth > e.clientWidth + 2 && !e.querySelector('img')) f.push('Text zu breit: ' + t); if (Math.min(r.width, r.height) < 38) f.push('zu klein zum Tippen: ' + t + ' ' + r.width + '×' + r.height); }
        if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14) f.push('Schrift zu klein: ' + t);
      }
      const info = wurzel.querySelector('.zauberinfo'); if (info) for (const k of wurzel.querySelectorAll('.knoten')) if (k.getBoundingClientRect().bottom > info.getBoundingClientRect().top + 1) f.push('verdeckt: ' + k.dataset.tat);
      return f;
    });
    assert.deepEqual(f, [], name);
  };
  try {
    for (const r of ['nacht', 'zauber', 'haendlerin', 'mehr']) { await tippen(`[data-tat="reiter:${r}"]`); await pruefen(r); }
    await tippen('[data-tat="unter:regeln"]'); await pruefen('regeln');
    for (const was of ['talente', 'neuanfang', 'unlesbar', 'nachtweg', 'berichte', 'loeschen', 'aufgeben']) { await lesen(`Glutnacht.App.A.blatt = { was: '${was}' }, Glutnacht.App.zeigen()`); await pruefen('blatt ' + was); } await tippen('.blatt [data-tat=zu]');
    for (const bekannt of [false, true]) { await lesen(`for (const w of Glutnacht.Zauber.WEGLISTE) Glutnacht.App.A.stand.profil.wege[w] = ${bekannt}`); for (const id of [...G.Zauber.LISTE, ...G.Zauber.WEGLISTE, ...G.Zauber.LINSENLISTE]) { await lesen(`Glutnacht.App.A.reiter = 'zauber', Glutnacht.App.A.zauber = '${id}', Glutnacht.App.zeigen()`); await pruefen(id); } }
    await tippen('[data-tat="reiter:nacht"]'); await tippen('[data-tat=los]'); await pruefen('beginn'); await tippen('[data-tat="beginn:kettenblitz"]'); assert.deepEqual(await lesen(() => Object.keys(Glutnacht.App.A.stand.nacht.raenge)), ['kettenblitz']); await tippen('[data-tat=pause]'); await pruefen('pause');
    for (const u of ['zauber', 'regeln']) { await tippen(`[data-tat="unter:${u}"]`); await pruefen('pause ' + u); await tippen('.voll [data-tat="unter:"]'); }
    // Jede Karte, die es geben kann, je drei auf einmal: Zauber wecken, stärken, Wege, Verwandlungen, Linsen, Gaben
    const alleKarten = async (setzen, liste, aus) => { while (liste.length % 3) liste.push('*sog'); await lesen(`(S => { Object.assign(S, { grad: 1, raenge: {}, wege: {}, wandel: {}, linsen: {} }, ${JSON.stringify(setzen)}); Glutnacht.Nacht.werteNeu(Glutnacht.App.A.stand); })(Glutnacht.App.A.stand.nacht)`); for (let i = 0; i < liste.length; i += 3) { await lesen(`(A => { Object.assign(A.stand.nacht, { phase: 'karten', aus: '${aus}', wahl: ${JSON.stringify(liste.slice(i, i + 3))} }); A.fenster = 'karten'; A.unter = ''; Glutnacht.App.zeigen(); document.querySelector('#fenster').style.animation = 'none'; })(Glutnacht.App.A)`); await pruefen('karten ' + liste.slice(i, i + 3)); } };
    await alleKarten({ raenge: { feuerball: 1 } }, G.Zauber.LISTE.slice(1).concat('*heilung', '*gold'), 'aufstieg');
    for (const teil of [G.Zauber.LISTE.slice(0, 3), G.Zauber.LISTE.slice(3)]) {
      const r = n => Object.fromEntries(teil.map(id => [id, n])), je = fn => Object.fromEntries(teil.map(id => [id, fn(G.Zauber.ZAUBER[id])])); await alleKarten({ raenge: r(5) }, teil.concat(teil.flatMap(id => G.Zauber.ZAUBER[id].wege)), 'truhe');
      for (const k of [0, 1]) { const wandel = z => G.Zauber.WEGE[z.wege[k]].wandel, linsen = teil.flatMap(id => G.Zauber.LINSENLISTE.map(l => l + ':' + id)); await alleKarten({ raenge: r(8), wege: je(z => z.wege[k]), linsen: je(z => wandel(z).map(v => G.Zauber.WANDEL[v].linse)) }, teil.flatMap(id => wandel(G.Zauber.ZAUBER[id])), 'truhe'); await alleKarten({ raenge: r(7), wege: je(z => z.wege[k]) }, linsen.concat(teil), 'truhe'); if (!k) await alleKarten({ raenge: r(3), linsen: je(() => ['zwillingslinse']) }, linsen.filter(l => !l.startsWith('zwil')).concat(teil), 'truhe'); await lesen(() => { const A = Glutnacht.App.A; A.fenster = 'pause'; A.unter = 'zauber'; Glutnacht.App.zeigen(); }); await pruefen('diese Nacht ' + k); }
    }
    // Mit Glück: vier Karten mit viel Text, und zwei Funde in einer Truhe
    for (const [aus, truhen, wahl, text] of [['aufstieg', 0, ['feuerball', 'kettenblitz', 'geisterklinge', 'lichtstrahl'], /Vierte|vierte Karte/], ['truhe', 2, ['bannlinse:feuerball', '*gold', '*sog'], /zweimal wählen/]]) { await lesen(`(A => { Object.assign(A.stand.nacht, { raenge: { feuerball: 3 }, wege: {}, wandel: {}, linsen: {}, phase: 'karten', aus: '${aus}', truhen: ${truhen}, wahl: ${JSON.stringify(wahl)} }); Glutnacht.Nacht.werteNeu(A.stand); A.fenster = 'karten'; Glutnacht.App.zeigen(); })(Glutnacht.App.A)`); await pruefen('glück ' + aus); assert.match(await s.p.textContent('#fenster'), text); assert.equal(await s.p.locator('.karte').count(), wahl.length); }
    for (const weg in G.Zauber.WEGE) { await lesen(`(A => { A.fund = { weg: '${weg}', entwickelt: ${weg !== 'donnerkeil'} }; A.fenster = 'entdeckung'; A.unter = ''; Glutnacht.App.zeigen(); })(Glutnacht.App.A)`); if (weg === 'sternenfall') { await s.p.waitForTimeout(2000); await s.p.addStyleTag({ content: '.scherben * { animation: none !important; }' }); } await pruefen('entdeckung ' + weg); }
    await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht, Z = Glutnacht.Zauber; Object.assign(S, { entdeckt: ['feuerwalze', 'gewitterwolke'], raenge: { feuerball: 8, frostwelle: 8, geisterklinge: 8, weihwasser: 8 }, wege: { frostwelle: 'scherbenfrost' }, wandel: { frostwelle: 'frostbluete' }, linsen: { frostwelle: ['streulinse', 'zwillingslinse'] }, schadenNach: { feuerball: 1234567, frostwelle: 900000, geisterklinge: 40000, vergeltung: 200 } }); for (const art in Glutnacht.Nacht.ARTEN) for (const rang of ['', 'anfuehrer', 'waechter']) for (const weise of ['nah', 'wucht', 'dorn']) S.erlitten[art + ':' + rang + ':' + weise] = { n: 1234, summe: 123456, max: 1234 }; Glutnacht.App.TATEN.aufgeben(); }); await pruefen('ende');
    assert.equal(await s.p.locator('.erlitten li').count(), 13, 'die kleinsten zusammengefasst'); assert.match(await s.p.textContent('.erlitten'), /42 weitere/); assert.match(await s.p.textContent('.ende'), /Frostblüte.*Rang 8, Streulinse, Zwillingslinse/s); const kopf = await lesen(() => { const e = document.querySelector('.welche'); document.querySelector('.ende .rollen').scrollTop = 1e5; const r = e.getBoundingClientRect(); return [e.textContent, r.top >= 0 && r.bottom < 120, Glutnacht.App.A.stand.profil.bilanz.naechte]; }); assert.ok(kopf[0].startsWith('Nacht ' + kopf[2] + ' ·'), kopf[0]); assert.ok(kopf[1], 'bleibt beim Blättern stehen');
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Endbildschirm: Ist die Überschrift weggescrollt, passt auch die vollste Nacht auf ein einziges Bildschirmfoto', { timeout: 40000 }, async () => {
  const st = G.Stand.neu(4); for (const t of G.Talente.LISTE) st.profil.talente[t] = G.Talente.PREISE.length; G.Nacht.neu(st, 9, 'feuerball');
  const s = await starten({ stand: G.Stand.schreiben(st) });
  try {
    await s.p.addStyleTag({ content: ':root { --oben: 47px !important; --unten: 34px !important; }' });   // Ränder des iPhone 13 Pro Max
    const m = await s.lesen(() => {
      const A = Glutnacht.App.A, S = A.stand.nacht;
      Object.assign(S, { zeit: 17000, entdeckt: ['feuerwalze', 'gewitterwolke'], raenge: { feuerball: 8, frostwelle: 8, geisterklinge: 8, weihwasser: 8 }, wege: { frostwelle: 'scherbenfrost' }, wandel: { frostwelle: 'frostbluete' }, linsen: { frostwelle: ['streulinse', 'zwillingslinse'], feuerball: ['sammellinse', 'bannlinse'], geisterklinge: ['zwillingslinse', 'strudellinse'], weihwasser: ['strudellinse', 'zwillingslinse'] }, schadenNach: { feuerball: 1234567, frostwelle: 900000, geisterklinge: 400000, weihwasser: 300000, vergeltung: 20000 }, leben: 0, letzter: 'engel::dorn' });
      let n = 2000; for (const art in Glutnacht.Nacht.ARTEN) for (const rang of ['', 'anfuehrer']) for (const weise of ['nah', 'dorn']) S.erlitten[art + ':' + rang + ':' + weise] = { n: 12, summe: n -= 20, max: 34 };
      A.messung = { bilder: 5800, zeit: 100, langsam: 43, gegner: 287 }; Glutnacht.App.TATEN.aufgeben();
      const r = document.querySelector('.ende .rollen'), a = document.querySelector('.auswertung'); r.scrollTop = 1e5; const R = r.getBoundingClientRect(), K = a.getBoundingClientRect();
      return { oben: K.top - R.top, unten: R.bottom - K.bottom, talente: a.textContent.includes('Glückskind'), toedlich: /tödlich/.test(a.textContent), quer: r.scrollWidth - r.clientWidth };
    });
    assert.ok(m.oben >= -1 && m.unten >= -1, JSON.stringify(m)); assert.ok(m.talente && m.toedlich, JSON.stringify(m)); assert.equal(m.quer, 0); assert.deepEqual(s.fehler, []);
    if (process.env.BILD) await s.p.screenshot({ path: process.env.BILD });
  } finally { await s.ende(); }
});

test('Jeder Ton ist zu hören und keiner übersteuert', { timeout: 40000 }, async () => {
  const s = await starten();
  try {
    const quelle = fs.readFileSync(path.join(__dirname, '../src/oberflaeche/ton.js'), 'utf8');
    const laut = await s.p.evaluate(async code => {   // spielt jeden Ton für sich in einen Speicher statt in den Lautsprecher
      const l = {}, echt = window.AudioContext, G = {};
      for (const n of Glutnacht.Ton.NAMEN) {
        let ac; window.AudioContext = function () { ac = new OfflineAudioContext(1, 44100, 44100); Object.defineProperty(ac, 'state', { value: 'running' }); return ac; };
        new Function('globalThis', code)(G); G.Glutnacht.Ton.wecken(); G.Glutnacht.Ton.spielen(n); l[n] = (await ac.startRendering()).getChannelData(0).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      }
      window.AudioContext = echt; return l;
    }, quelle);
    assert.ok(Object.keys(laut).length > 25); for (const n in laut) assert.ok(laut[n] > 0.001 && laut[n] < 0.9, `${n}: ${laut[n]}`); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Auswertung: Nächte werden gemerkt, überstehen ein Neuladen und gehen als fertiger Eintrag oder kopiert hinaus', { timeout: 60000 }, async () => {
  const { auspacken } = require('../werkzeuge/auswertung'), s = await starten(), { p, lesen, tippen } = s, gemerkt = () => lesen(() => Glutnacht.Auswertung.alle().map(x => [x.n.nr, x.weg]));
  try {
    await lesen(() => { Glutnacht.App.A.reiter = 'mehr'; Glutnacht.App.zeigen(); }); await tippen('[data-tat=senden]'); await p.waitForSelector('text=noch keine abgeschlossene Nacht'); await tippen('#blatt [data-tat=zu] >> nth=1');
    await lesen(() => { Glutnacht.App.A.reiter = 'nacht'; Glutnacht.App.zeigen(); }); await tippen('[data-tat=los]'); await tippen('[data-tat="beginn:kettenblitz"]'); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.zeit > 40);
    await lesen(() => { const N = Glutnacht.App.A.stand.nacht; N.offen = 1; Glutnacht.Nacht.kartenLegen(Glutnacht.App.A.stand); }); await p.waitForSelector('.karte'); await p.waitForTimeout(400); await tippen('[data-tat=mischen]'); await p.waitForTimeout(400); await tippen('[data-tat="karte:1"]');
    // Neu laden mitten in der Nacht: Das Protokoll läuft weiter
    await lesen(() => Glutnacht.App.pausieren()); const id = await lesen(() => Glutnacht.App.A.protokoll.id); await p.reload(); await p.waitForFunction(() => Glutnacht.Leinwand.bereit()); await tippen('[data-tat=fortsetzen]'); assert.equal(await lesen(() => Glutnacht.App.A.protokoll.id), id);
    await lesen(() => Glutnacht.App.TATEN.aufgeben()); assert.deepEqual(await gemerkt(), [[1, false]]); await p.waitForTimeout(400); await tippen('.ende [data-tat=senden]'); await p.waitForSelector('#blatt a.knopf');
    const link = await p.getAttribute('#blatt a.knopf', 'href'), u = new URL(link), [n] = auspacken(u.searchParams.get('body')); assert.equal(u.origin + u.pathname, 'https://github.com/Null-Zen/glutnacht/issues/new'); assert.equal(u.searchParams.get('title'), 'Auswertung Nacht 1');
    assert.equal(n.id, id); assert.equal(n.beginn, 'kettenblitz'); assert.equal(n.aus, 'auf'); assert.deepEqual(n.k.map(k => k[3]), [-1, 1]); assert.equal(n.ab, 0); assert.match(u.searchParams.get('body'), /^Nacht 1, v-Test, Zwielicht/);
    // Kopieren hakt ab, danach lässt sich alles noch einmal senden
    await lesen(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.kopiert = t; } } }); }); await tippen('[data-tat=kopieren]'); await p.waitForFunction(() => window.kopiert && document.querySelector('#blatt').hidden); assert.equal(auspacken(await lesen(() => window.kopiert))[0].id, id); assert.deepEqual(await gemerkt(), [[1, true]]);
    // Viele lange Nächte: höchstens 20 bleiben, die Adresse bleibt kurz genug, nur die enthaltenen werden abgehakt
    const viele = await p.evaluate(async n => { for (let i = 2; i < 26; i++) Glutnacht.Auswertung.merken(Object.assign({}, n, { id: 'n' + i, nr: i, h: Array.from({ length: 60 }, (_, k) => [k * 7 + i / 10, ['daemon::nah', 'vampir::wucht', 'gargoyle::nah'][(k * i) % 3], (k * 7 + i) % 40, (k * 13 + i) % 100]) })); const P = await Glutnacht.Auswertung.paket(); return { l: Glutnacht.Auswertung.alle().length, P }; }, n);
    assert.equal(viele.l, 20); assert.ok(viele.P.link.length <= 7600 && viele.P.linkIds.length > 1 && viele.P.linkIds.length < 20, viele.P.link.length + ' ' + viele.P.linkIds.length); assert.equal(viele.P.ids.length, 20); assert.equal(auspacken(viele.P.text).length, 20); assert.equal(auspacken(new URL(viele.P.link).searchParams.get('body')).length, viele.P.linkIds.length);
    await s.c.route('https://github.com/**', r => r.fulfill({ body: 'da' })); await tippen('.ende [data-tat=senden]'); await p.waitForSelector('#blatt a.knopf'); const [seite] = await Promise.all([s.c.waitForEvent('page'), tippen('#blatt a.knopf')]); assert.match(seite.url(), /^https:\/\/github\.com\/Null-Zen/); await seite.close();
    await p.waitForFunction(n => Glutnacht.Auswertung.alle().filter(x => x.weg).length === n, viele.P.linkIds.length); await tippen('[data-tat=abschluss]'); await lesen(() => Glutnacht.App.TATEN.loeschen()); assert.deepEqual(await gemerkt(), []); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
