// Lager, Fenster, Spielstand und Darstellung auf verschiedenen Bildschirmen
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { bauen } = require('../werkzeuge/bauen.js');
const { starten, IPHONE } = require('./browser');
const { G, allesOffen } = require('./hilfe');
function erfahren() { const st = allesOffen(21), P = st.profil; P.gold = 5000; P.freierGrad = 2; P.bilanz.naechte = 9; P.bilanz.waechter = 3; P.entdeckt = { feuersturm: true }; return st; }
const profil = () => Glutnacht.App.A.stand.profil;

test('Zauberbuch: Der Rand eines Startzaubers zeigt, wie weit man mit ihm kam. Beim Umstieg trägt es die gespeicherten Berichte nach', { timeout: 40000 }, async () => {
  const st = G.Stand.neu(3); st.profil.bilanz.naechte = 4; st.version = 42; st.profil.weit = [{ geisterklinge: 2 }]; const s = await starten(), { p, tippen, lesen } = s, info = () => p.textContent('.zauberinfo');
  try {
    await p.addInitScript(([t, l]) => { if (!sessionStorage.alt) { sessionStorage.alt = 1; localStorage.setItem('glutnacht.stand', t); localStorage.setItem('glutnacht.auswertungen', l); } }, [G.Stand.schreiben(st).replace(/"version":\d+/, '"version":42'), JSON.stringify([{ n: { id: 'a', grad: 0, beginn: 'feuerball', t: 1300, aus: 'sieg', offen: {}, k: [[400, 'f', ['phoenixschwarm', 'sternenfall'], 0]] }, weg: true }])]);
    await p.reload(); await p.waitForFunction(() => Glutnacht.Leinwand.bereit()); assert.deepEqual(await lesen(() => { const P = Glutnacht.App.A.stand.profil; return [P.weit[0], P.erste, P.taten.zaubertempo]; }), [{ feuerball: 6, geisterklinge: 2 }, { feuerball: true }, 1]);
    await tippen('[data-tat="reiter:zauber"]'); assert.equal(await p.locator('.knoten .weite').count(), 4, 'nur um offene'); assert.deepEqual(await lesen(() => ['feuerball', 'geisterklinge', 'flutwelle'].map(id => { const k = document.querySelector(`[data-tat="zauber:${id}"]`); return [k.querySelectorAll('.weite path[stroke="#ffcf45"]').length, k.querySelectorAll('.weite path[fill="#fff1c4"]').length, k.getAttribute('aria-label')]; })), [[5, 1, 'Feuerball, Endgegner besiegt'], [2, 0, 'Geisterklinge, bis Minute 5'], [0, 0, 'Flutwelle, noch keine Phase überstanden']]);
    await tippen('[data-tat="zauber:geisterklinge"]'); assert.match(await info(), /Als Startzauber:2:005:009:0014:0020:00★/); assert.equal(await p.locator('.weit .an').count(), 2); await tippen('[data-tat="zauber:eispanzer"]'); assert.equal(await p.locator('.weit').count(), 0);
    await tippen('[data-tat="reiter:grossfenster"]'); await tippen('.gross [data-tat="scheibe:zaubertempo"]'); assert.match(await p.textContent('.scheibe'), /Entwickle in 4 Nächten jeweils einen anderen Zauber zuerst.*Bisher 1 von 4: Feuerball/s); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Lager: Zauberbuch, Talente, Einstellungen, Regeln, löschen', { timeout: 60000 }, async () => {
  const s = await starten({ stand: G.Stand.schreiben(erfahren()) }), { p, tippen, lesen } = s, info = () => p.textContent('.zauberinfo');
  try {
    assert.equal(await p.locator('.leiste button').count(), 5); await tippen('[data-tat="reiter:zauber"]'); assert.match(await p.textContent('.kopf'), /1 von 24 Evolutionen/); assert.equal(await p.locator('.baum .knoten').count(), 12 + 24); assert.equal(await p.locator('.linsen').count(), 0, 'Linsen haben ihre eigene Seite');
    await tippen('[data-tat="zauber:weihwasser"]'); assert.match(await info(), /Weihwasser.*Geweihte schlagen schwächer.*Beide sind noch unentdeckt/s); await tippen('[data-tat="zauber:feuerwalze"]'); assert.match(await info(), /Feuerwalze.*Feste Bahn.*Du kennst: Feuersturm.*Eine ist noch unentdeckt/s); assert.doesNotMatch(await info(), /Flammenkreis/, 'verrät keine unentdeckte Evolution');
    await tippen('[data-tat="zauber:feuersturm"]'); assert.match(await info(), /Feuersturm.*aus Feuerwalze/s); await tippen('[data-tat="zauber:prisma"]'); assert.match(await info(), /Unbekannte Evolution.*aus Sonnenuhr.*auf Stufe 8\. Dann leuchtet/s); assert.doesNotMatch(await info(), /Prisma|Leuchtfeuer/); assert.equal(await p.locator('.zauberinfo .knopf').count(), 0, 'nichts zu kaufen');
    await tippen('[data-tat="buch:linsen"]'); assert.equal(await p.locator('.linsen .linse').count(), G.Linsen.LISTE.length); assert.equal(await p.locator('.baum').count(), 0); await tippen('[data-tat="zauber:strudellinse"]'); assert.match(await info(), /Strudellinse.*Passt in jeden Zauber/s); await tippen('[data-tat="zauber:vergeltungslinse"]'); assert.match(await info(), /Vergeltungslinse.*Passt in jeden Zauber/s); assert.equal(await p.locator('.linsen .linse[aria-label*=verschlossen]').count(), 0); await tippen('[data-tat="buch:zauber"]'); assert.match(await info(), /Unbekannte Evolution/, 'die Wahl bleibt je Seite');
    await tippen('[data-tat="reiter:haendlerin"]'); assert.doesNotMatch(await p.textContent('#lager'), /Evolution|linse/i, 'Evolutionen und Linsen gibt es nicht zu kaufen');
    await tippen('[data-tat="talent:regen"]'); await tippen('[data-tat="talent:regen"]'); assert.equal((await lesen(profil)).talente.regen, 2); assert.equal(await p.locator('[data-tat="talent:regen"] .an').count(), 2); assert.equal((await lesen(profil)).gold, 5000 - G.Talente.TALENTE.regen.preise[0] - G.Talente.TALENTE.regen.preise[1]);
    await tippen('[data-tat="frage:talente"]'); await tippen('[data-tat=talenteZurueck]'); const P = await lesen(profil); assert.deepEqual(P.talente, {}); assert.equal(P.gold, 5000); assert.ok(await p.locator('[data-tat="frage:talente"]').isDisabled());
    // Zum Testen: Talente gratis und alle Evolutionen. Beides lässt sich wieder abstellen, ohne Spuren zu hinterlassen
    await tippen('[data-tat="option:gratis"]'); assert.match(await p.textContent('[data-tat="talent:wiederkehr"]'), /gratis/); await tippen('[data-tat="talent:wiederkehr"]'); await tippen('[data-tat="option:gratis"]'); assert.doesNotMatch(await p.textContent('[data-tat="talent:regen"]'), /gratis/); const Q = await lesen(profil); assert.deepEqual([Q.gold, Q.talente], [5000, { wiederkehr: 1 }]);
    await tippen('[data-tat="frage:talente"]'); assert.match(await p.textContent('#blatt'), /gratis waren, gibt es kein Gold/); await tippen('[data-tat=talenteZurueck]'); assert.deepEqual([(await lesen(profil)).gold, (await lesen(profil)).talente], [5000, {}]);
    await tippen('[data-tat="reiter:mehr"]'); await tippen('[data-tat="option:evolutionen"]'); await tippen('[data-tat="reiter:zauber"]'); assert.match(await p.textContent('.kopf'), /24 von 24 Evolutionen/); await tippen('[data-tat="zauber:prisma"]'); assert.match(await info(), /Prisma/); await tippen('[data-tat="reiter:mehr"]'); await tippen('[data-tat="option:evolutionen"]'); await tippen('[data-tat="reiter:zauber"]'); assert.match(await p.textContent('.kopf'), /1 von 24 Evolutionen/);
    await tippen('[data-tat="reiter:mehr"]'); await tippen('[data-tat="option:zahlen"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.optionen.zahlen), false); await tippen('[data-tat="option:akku"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.optionen.akku), true); assert.equal(await lesen(() => JSON.parse(localStorage.getItem('glutnacht.stand')).optionen.akku), true, 'gleich gespeichert'); await tippen('[data-tat="unter:regeln"]'); const r = await p.textContent('.regeln'); assert.doesNotMatch(r, /undefined|NaN|\$\{|Vollendung|Verwandlung/); assert.match(r, /in Minute 6, 10 und 15 eine viel größere Mauer/); assert.doesNotMatch(r, /Gargoyle|Dämon|Succubus|Vampir|Fledermaus|Fledermäuse/, 'Gegner tragen keine Namen'); for (const x of [...Object.values(G.Linsen.LINSEN), ...Object.values(G.Zauber.ZAUBER)]) assert.ok(r.includes(x.name), 'Regeln nennen ' + x.name); await tippen('[data-tat="unter:"]');
    const frage = '#blatt'; await tippen('[data-tat="frage:loeschen"]'); assert.match(await p.textContent(frage), /Auswertungen/); assert.doesNotMatch(await p.textContent(frage), /Noch nicht gesendet/); await tippen('.schleier'); assert.equal(await p.locator('#blatt .blatt').count(), 0, 'Antippen daneben schließt das Fenster');
    await lesen(() => { Glutnacht.Auswertung.merken({ id: 'a', nr: 1 }); Glutnacht.Auswertung.merken({ id: 'b', nr: 2 }); Glutnacht.Auswertung.abhaken(['a']); }); await tippen('[data-tat="frage:loeschen"]'); assert.match(await p.textContent(frage), /Noch nicht gesendet: (1|eine) Nacht/); assert.equal(await p.locator('#blatt [data-tat=senden]').count(), 1);
    await tippen('.schleier'); const vorher = await lesen(profil); await lesen(() => { Glutnacht.Auswertung.sichern({ id: 'laeuft' }); Glutnacht.App.zeigen(); });
    await tippen('[data-tat="frage:berichte"]'); assert.match(await p.textContent(frage), /2 Nächte.*Talente und Evolutionen bleiben/s); await tippen('[data-tat=berichteLoeschen]'); assert.equal(await lesen(() => Glutnacht.Auswertung.alle().length), 0); assert.deepEqual(await lesen(profil), vorher, 'der Fortschritt bleibt'); assert.equal(await lesen(() => Glutnacht.Auswertung.laufend().id), 'laeuft'); assert.ok(await p.locator('[data-tat="frage:berichte"]').isDisabled(), 'nichts mehr zu löschen');
    await lesen(() => Glutnacht.Auswertung.merken({ id: 'c', nr: 3 })); await tippen('[data-tat="frage:loeschen"]');
    await tippen('[data-tat=loeschen]'); assert.equal(await lesen(() => Glutnacht.Auswertung.alle().length), 0, 'auch die Auswertungen sind weg'); assert.equal((await lesen(profil)).gold, 0); assert.deepEqual((await lesen(profil)).entdeckt, {});
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Gegner einstellen: eigene Seite für jeden, ziehen und tippen, mit einem Tipp zurück, auch in der Pause, und alles steht im Bericht', { timeout: 60000 }, async () => {
  const s = await starten({ stand: G.Stand.schreiben(erfahren()) }), { p, tippen, lesen } = s, regler = () => lesen(() => Glutnacht.App.A.stand.regler), text = q => p.textContent(q), zeile = id => `.regler[data-regler="${id}"]`;
  try {
    await tippen('[data-tat="reiter:mehr"]'); await tippen('[data-tat="unter:gegner"]'); assert.equal(await p.locator('.wahl').count(), G.Regler.SEITEN.length); assert.ok(await p.locator('[data-tat="standard:"]').isDisabled());
    for (const seite of G.Regler.SEITEN) { await tippen(`[data-tat="unter:gegner.${seite}"]`); assert.equal(await p.locator('.regler').count(), G.Regler.LISTE.filter(id => id.startsWith(seite + '.')).length, seite); assert.ok(await lesen(() => document.querySelector('.einstellen').scrollWidth <= innerWidth), seite + ' passt in die Breite'); assert.doesNotMatch(await text('#lager'), /undefined|NaN|Dämon|Succubus|Vampir|Gargoyle|Fledermaus/); await tippen('[data-tat="unter:gegner"]'); }
    await tippen('[data-tat="unter:gegner.succubus"]'); const vorher = await text('#wirklich'); await tippen('[data-tat="regler:succubus.v:1"]'); assert.match(await text(zeile('succubus.v')), /Geschwindigkeit54.Punkte\/s.*Standard 53/); assert.deepEqual(await regler(), { 'succubus.v': 54 });
    await p.locator(zeile('succubus.leben') + ' input').fill('48'); assert.deepEqual(await regler(), { 'succubus.v': 54, 'succubus.leben': 48 }); assert.notEqual(await text('#wirklich'), vorher); assert.ok(await p.locator('[data-tat="standard:succubus"]').isEnabled());
    // Mit dem Finger ziehen, der Regler folgt und bleibt unter ihm
    const b = await p.locator(zeile('succubus.v') + ' input').boundingBox(), y = b.y + b.height / 2, x0 = b.x + 15 + (b.width - 30) * 44 / 190; await s.finger.runter(x0, y); for (let i = 1; i <= 8; i++) await s.finger.zu(x0 + i * 10, y); await s.finger.hoch(); const v = (await regler())['succubus.v']; assert.ok(v > 90 && v < 130, 'gezogen: ' + v);
    await tippen('[data-tat="standard:succubus.v"]'); assert.deepEqual(await regler(), { 'succubus.leben': 48 }); await tippen('[data-tat="unter:gegner"]'); assert.match(await text('.wahl[data-tat="unter:gegner.succubus"]'), /1 geändert/);
    assert.deepEqual(await lesen(() => Glutnacht.Stand.lesen(localStorage.getItem('glutnacht.stand'), 1).stand.regler), { 'succubus.leben': 48 }, 'gleich gespeichert');
    // In der Nacht über die Pause: Es gilt sofort, und der Bericht nennt es
    await lesen(() => { const T = Glutnacht.App.TATEN; T.los(); T.beginn('feuerball'); T.pause(); }); await tippen('[data-tat="unter:gegner"]'); await tippen('[data-tat="unter:gegner.daemon"]'); await tippen('[data-tat="regler:daemon.v:-1"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.W.gegner.daemon.v), 53);
    await tippen('[data-tat="unter:gegner"]'); await tippen('[data-tat="unter:"]'); await tippen('[data-tat=weiter]'); await lesen(() => Glutnacht.App.TATEN.aufgeben()); assert.match(await text('.voll.ende'), /Gegner umgestellt.*Geschwindigkeit 53.*Leben 48/s);
    assert.match(await lesen(() => Glutnacht.Auswertung.paket().then(x => x.text + decodeURIComponent(x.link))), /Geänderte Gegnerwerte: daemon\.v 53 statt 54, succubus\.leben 48 statt 24[\s\S]*Geänderte Gegnerwerte/, 'im Text und in der Adresse für GitHub');
    await p.waitForTimeout(400); await tippen('[data-tat=abschluss]'); await tippen('[data-tat="reiter:mehr"]'); await tippen('[data-tat="unter:gegner"]'); await tippen('[data-tat="standard:"]'); assert.deepEqual(await regler(), {}); assert.ok(await p.locator('#blatt').isHidden(), 'ohne Rückfrage'); assert.ok(await p.locator('[data-tat="standard:"]').isDisabled());
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Levelwahl: Jedes Level ist ein Fenster mit vier, fünf und sechs Feldern, darunter steht seine Frage. Was noch zu ist, lässt sich nicht wählen', async () => {
  const st = G.Stand.neu(3); st.profil.bilanz.naechte = 9; st.profil.freierGrad = 1; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s, frage = () => p.textContent('.frage-des-levels');
  try {
    assert.equal(await p.locator('.grad img').count(), 3); assert.deepEqual(await p.locator('.grad').evaluateAll(l => l.map(e => [e.disabled, /(\d) Felder/.exec(e.getAttribute('aria-label'))[1]])), [[false, '4'], [false, '5'], [true, '6']]); assert.match(await frage(), /Anführer kommen zu dir.*Wann zünde ich\?/);
    await tippen('[data-tat="grad:1"]'); assert.match(await frage(), /Du gehst zu den Anführern.*Wohin gehe ich\?/); assert.equal((await lesen(profil)).grad, 1);
    // Mit dem Level kommt Neues dazu, und was noch fehlt, sagt das Zauberbuch
    await tippen('[data-tat="reiter:zauber"]'); await tippen('[data-tat="zauber:feuerwalze"]'); assert.doesNotMatch(await p.textContent('.zauberinfo'), /Kommt mit/); await tippen('[data-tat="zauber:eispanzer"]'); assert.match(await p.textContent('.zauberinfo'), /Kommt mit Level 3, Schwarznacht/); await tippen('[data-tat="buch:linsen"]'); await tippen('[data-tat="zauber:jagdlinse"]'); assert.match(await p.textContent('.zauberinfo'), /bisher nur unter „Alles offen“/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Alter Spielstand: Hinweis auf den Neuanfang, Töne bleiben aus, danach nie wieder', async () => {
  // Über eine Webadresse wie auf dem Handy: Bei Datei-Adressen verliert der Testbrowser beim Neuladen manchmal seinen Speicher, auch ohne das Spiel
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'glutnacht-alt-')); bauen(ordner, 'v-Test'); const seite = fs.readFileSync(path.join(ordner, 'Glutnacht.html'));
  const server = http.createServer((q, a) => { a.writeHead(q.url === '/' ? 200 : 204, { 'content-type': 'text/html; charset=utf-8' }); a.end(q.url === '/' ? seite : undefined); }); await new Promise(r => server.listen(0, '127.0.0.1', r));
  const s = await starten({ url: `http://127.0.0.1:${server.address().port}/`, stand: JSON.stringify({ version: 11, profil: { gold: 900, rucksack: [] }, nacht: null, optionen: { ton: false, zahlen: true } }) });
  try {
    assert.match(await s.p.textContent('#blatt'), /Alles neu.*20 Minuten.*großen Fenster.*von vorne/s); await s.tippen('#blatt [data-tat=zu] >> text=Verstanden'); assert.equal((await s.lesen(profil)).gold, 0); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.optionen.ton), false);
    await s.p.reload(); await s.p.waitForFunction(() => globalThis.Glutnacht && Glutnacht.App && Glutnacht.Leinwand.bereit()); assert.equal(await s.p.locator('#blatt').isHidden(), true); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.optionen.ton), false); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); server.closeAllConnections(); server.close(); fs.rmSync(ordner, { recursive: true, force: true }); }
});

test('Stand aus der Zeit vor dem Umbau: Hinweis, Level 1 beginnt von vorne, der alte Fortschritt liegt hinter „Alles offen“', async () => {
  const st = JSON.parse(G.Stand.schreiben(erfahren())); st.version = 16; delete st.profil.entdeckt; st.profil.wege = { sternenfall: true }; st.nacht = { v: 4, zeit: 900 }; const s = await starten({ stand: JSON.stringify(st) });
  try { assert.match(await s.p.textContent('#blatt'), /Level 1 ist neu.*bisheriger Stand ist nicht weg.*Alles offen/s); await s.tippen('#blatt [data-tat=zu] >> text=Verstanden'); const P = await s.lesen(profil); assert.deepEqual([P.gold, P.entdeckt, P.alles], [0, {}, false]); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.nacht), null);
    await s.tippen('[data-tat="reiter:mehr"]'); assert.equal(await s.p.locator('[data-tat="option:gratis"], [data-tat="option:evolutionen"]').count(), 0, 'übrige Schalter nur, wenn alles offen ist'); await s.tippen('[data-tat=alles]'); const Q = await s.lesen(profil); assert.deepEqual([Q.gold, Q.entdeckt, Q.alles], [5000, { sternenfall: true }, true]); await s.tippen('[data-tat=alles]'); assert.deepEqual(await s.lesen(profil), P, 'und zurück'); assert.deepEqual(s.fehler, []); } finally { await s.ende(); }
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
  try { await s.tippen('[data-tat=fortsetzen]'); await s.lesen(() => { Glutnacht.App.A.stand.nacht.gegner = null; }); await s.p.waitForSelector('[data-tat=los]'); const P = await s.lesen(profil); assert.equal(P.gold, 5000); assert.deepEqual(P.entdeckt, { feuersturm: true }); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.nacht), null); } finally { await s.ende(); }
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
        if (e.tagName === 'BUTTON') { if (!e.closest('.rollen') && (r.top < 0 || r.bottom > H + 1)) f.push('außerhalb: ' + t); if (e.scrollWidth > e.clientWidth + 2 && !e.querySelector('img')) f.push('Text zu breit: ' + t); if (Math.min(r.width, r.height) < (B < 400 && e.closest('.baum') ? 30 : 38)) f.push('zu klein zum Tippen: ' + t + ' ' + r.width + '×' + r.height); }
        if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14) f.push('Schrift zu klein: ' + t);
      }
      const info = wurzel.querySelector('.zauberinfo'); if (info) for (const k of wurzel.querySelectorAll('.knoten, .linse')) if (k.getBoundingClientRect().bottom > info.getBoundingClientRect().top + 1) f.push('verdeckt: ' + k.dataset.tat);
      if (info) for (const e of info.querySelectorAll('p, h3, li')) if (e.getBoundingClientRect().top < info.getBoundingClientRect().top) f.push('nicht in der Tafel: ' + e.textContent.slice(0, 30));
      return f;
    });
    assert.deepEqual(f, [], name);
  };
  try {
    for (const r of ['nacht', 'grossfenster', 'zauber', 'haendlerin', 'mehr']) { await tippen(`[data-tat="reiter:${r}"]`); await pruefen(r); if (r === 'grossfenster') for (const id of [...G.Fortschritt.SCHEIBEN, 'mond']) { await tippen(`[data-tat="scheibe:${id}"]`); await pruefen('scheibe ' + id);
      // Der Rahmen der Auswahl bleibt in seiner Bahn, auch oben im Spitzbogen
      assert.equal(await lesen(() => { const l = [...document.querySelectorAll('.gross .auswahl')], bahn = [0, 1].map(i => document.querySelector(`#gf${i} path`)); return l.filter(e => bahn.some(b => Array.from({ length: 60 }, (_, k) => e.getPointAtLength(e.getTotalLength() * k / 60)).every(p => b.isPointInFill(p)))).length + '/' + l.length; }), id === 'mond' ? '0/0' : '1/1', id); } }
    await tippen('[data-tat="unter:regeln"]'); await pruefen('regeln');
    for (const was of ['talente', 'neuanfang', 'umbau', 'talenteNeu', 'unlesbar', 'nachtweg', 'berichte', 'loeschen', 'aufgeben']) { await lesen(`Glutnacht.App.A.blatt = { was: '${was}' }, Glutnacht.App.zeigen()`); await pruefen('blatt ' + was); } await tippen('.blatt [data-tat=zu]');
    for (const bekannt of [false, true]) { await lesen(`for (const w of Glutnacht.Zauber.EVOLISTE) Glutnacht.App.A.stand.profil.entdeckt[w] = ${bekannt}`); for (const id of [...G.Zauber.LISTE, ...G.Zauber.EVOLISTE, ...G.Linsen.LISTE]) { await lesen(`Glutnacht.App.A.reiter = 'zauber', Glutnacht.App.A.buch = '${G.Linsen.LINSEN[id] ? 'linsen' : 'zauber'}', Glutnacht.App.A['${G.Linsen.LINSEN[id] ? 'linse' : 'zauber'}'] = '${id}', Glutnacht.App.zeigen()`); await pruefen(id); } }
    await tippen('[data-tat="reiter:nacht"]'); await tippen('[data-tat=los]'); await pruefen('beginn'); await tippen('[data-tat="beginn:kettenblitz"]'); assert.deepEqual(await lesen(() => Object.keys(Glutnacht.App.A.stand.nacht.raenge)), ['kettenblitz']); await tippen('[data-tat=pause]'); await pruefen('pause');
    for (const u of ['zauber', 'regeln']) { await tippen(`[data-tat="unter:${u}"]`); await pruefen('pause ' + u); await tippen('.voll [data-tat="unter:"]'); }
    // Jede Karte, die es geben kann, je drei auf einmal: Zauber wecken und stärken, Evolutionen, Linsen, Gaben
    const Zb = G.Zauber, legen = (setzen, wahl, aus, truhen = 1) => lesen(`(A => { Object.assign(A.stand.nacht, { raenge: {}, evo: {}, linse: {}, truhen: ${truhen}, phase: 'karten', aus: '${aus}', wahl: ${JSON.stringify(wahl)} }, ${JSON.stringify(setzen)}); Glutnacht.Nacht.werteNeu(A.stand); A.fenster = 'karten'; A.unter = ''; Glutnacht.App.zeigen(); document.querySelector('#fenster').style.animation = 'none'; })(Glutnacht.App.A)`);
    const alleKarten = async (setzen, liste, aus) => { while (liste.length % 3) liste.push('*sog'); for (let i = 0; i < liste.length; i += 3) { const l = liste.slice(i, i + 3); await legen(setzen, l, aus); await pruefen('karten ' + l); assert.doesNotMatch(await s.p.textContent('#fenster'), /undefined|NaN/); } };
    await alleKarten({ raenge: { feuerball: 1 } }, Zb.LISTE.slice(1).concat('*heilung', '*gold'), 'aufstieg');
    for (const teil of [0, 4, 8].map(i => Zb.LISTE.slice(i, i + 4))) {
      const je = fn => Object.fromEntries(teil.map((id, i) => [id, fn(Zb.ZAUBER[id], i)])), linsen = teil.flatMap((id, i) => G.Linsen.LISTE.filter((l, k) => (k + i) % 2).map(l => l + ':' + id));
      await alleKarten({ raenge: je(() => 3) }, teil.concat(linsen), 'truhe'); await alleKarten({ raenge: je(() => 8), linse: je(() => 'strudellinse') }, teil.flatMap(id => Zb.ZAUBER[id].evolutionen), 'fenster');
      for (const k of [0, 1]) { await alleKarten({ raenge: je(() => 10), evo: je(z => z.evolutionen[k]), linse: je(() => 'vergeltungslinse') }, teil.concat(linsen.filter(l => !l.startsWith('vergeltung'))), 'aufstieg'); await lesen(() => { const A = Glutnacht.App.A; A.fenster = 'pause'; A.unter = 'zauber'; Glutnacht.App.zeigen(); }); await pruefen('diese Nacht ' + k); }
    }
    // Beim Aufstieg steht es auch dort, dazu grün, was die Karte bringt, und die Linse, die darin steckt. Was noch schläft, hat beides nicht
    await legen({ raenge: { feuerball: 3, geisterklinge: 7 }, linse: { geisterklinge: 'bannlinse' } }, ['feuerball', 'geisterklinge', 'frostwelle'], 'aufstieg');
    assert.deepEqual(await lesen(() => [...document.querySelectorAll('.karte')].map(k => [k.querySelectorAll('.stufen .an').length, k.querySelectorAll('.stufen .dazu').length, k.querySelector('.drin')?.getAttribute('aria-label') || ''])), [[3, 2, ''], [7, 1, 'mit Bannlinse'], [0, 0, '']]);
    assert.deepEqual(await lesen(() => [...document.querySelectorAll('.karte em strong')].map(e => [e.textContent, getComputedStyle(e).color === getComputedStyle(document.querySelector('.kz strong')).color])), [['5', true], ['8', true], ['2', true]], 'neben einer Karte auf Stufe 8 bringen die anderen zwei Stufen');
    // An der Truhe steht unter jedem Zauber, wie weit er ist: ein Kästchen je Stufe, nach der Evolution ein goldener Balken
    await legen({ raenge: { feuerball: 3, geisterklinge: 8, frostwelle: 10 }, evo: { frostwelle: 'scherbenfrost' } }, ['berstlinse:feuerball', 'bannlinse:geisterklinge', 'glutlinse:frostwelle'], 'truhe');
    assert.deepEqual(await lesen(() => [...document.querySelectorAll('.karte .fuer .stufen')].map(e => [e.querySelectorAll('.an').length, e.getAttribute('aria-label'), e.className])), [[3, 'Stufe 3', 'stufen'], [8, 'Stufe 8', 'stufen reif'], [8, 'Evolution', 'stufen evo']]);
    // Zum Testen: Truhe mit freier Wahl. Erst Zauber und Linse antippen, dann einsetzen
    { const sechs = G.Zauber.LISTE.slice(0, 6), rang = Object.fromEntries(sechs.map(id => [id, 3])), alle = sechs.flatMap(id => G.Linsen.LISTE.map(l => l + ':' + id)); await legen({ raenge: rang, linse: Object.fromEntries(sechs.map(id => [id, 'glutlinse'])) }, alle.filter(k => !k.startsWith('glutlinse')).concat('*heilung'), 'truhe', 1);
      for (const l of G.Linsen.LISTE) { await tippen(`#fenster [data-tat="zauber:${l}"]`); await pruefen('freie Truhe ' + l); } await tippen('#fenster [data-tat="zauber:glutlinse"]'); assert.match(await s.p.textContent('#fenster'), /steckt schon/); assert.ok(await s.p.locator('#fenster .glut').isDisabled());
      await tippen('#fenster [data-tat="zauber:risslinse"]'); await tippen(`#fenster [data-tat="ziel:${sechs[3]}"]`); await s.p.waitForTimeout(400); await tippen('#fenster .glut'); assert.deepEqual(await lesen(() => [Glutnacht.App.A.stand.nacht.linse, Glutnacht.App.A.fenster]), [Object.assign(Object.fromEntries(sechs.map(id => [id, 'glutlinse'])), { [sechs[3]]: 'risslinse' }), null]); }
    // Mit Glück: vier Karten mit viel Text, und zwei Funde in einer Truhe
    for (const [aus, truhen, wahl, text] of [['aufstieg', 0, ['feuerball', 'kettenblitz', 'geisterklinge', 'sonnenuhr'], /vierte Karte/], ['truhe', 2, ['bannlinse:feuerball', '*gold', '*sog'], /zweimal wählen/]]) { await legen({ raenge: { feuerball: 3 } }, wahl, aus, truhen); await pruefen('glück ' + aus); assert.match(await s.p.textContent('#fenster'), text); assert.equal(await s.p.locator('.karte').count(), wahl.length); }
    await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht, Z = Glutnacht.Zauber; Object.assign(S, { entdeckt: ['feuersturm', 'polarlicht'], raenge: { feuerball: 5, frostwelle: 10, geisterklinge: 5, weihwasser: 5, sonnenrad: 4, mondsichel: 3 }, evo: { frostwelle: 'scherbenfrost' }, linse: { frostwelle: 'glutlinse' }, schadenNach: { feuerball: 1234567, frostwelle: 900000, geisterklinge: 40000, weihwasser: 200 } }); for (const art in Glutnacht.Nacht.ARTEN) for (const rang of ['', 'anfuehrer', 'waechter']) for (const weise of ['nah', 'wucht', 'dorn']) S.erlitten[art + ':' + rang + ':' + weise] = { n: 1234, summe: 123456, max: 1234 }; Glutnacht.App.TATEN.aufgeben(); }); await pruefen('ende');
    assert.equal(await s.p.locator('.erlitten li').count(), 13, 'die kleinsten zusammengefasst'); assert.match(await s.p.textContent('.erlitten'), new RegExp((Object.keys(G.Nacht.ARTEN).length * 9 - 12) + ' weitere')); assert.match(await s.p.textContent('.ende'), /Scherbenfrost.*Glutlinse/s); const kopf = await lesen(() => { const e = document.querySelector('.welche'); document.querySelector('.ende .rollen').scrollTop = 1e5; const r = e.getBoundingClientRect(); return [e.textContent, r.top >= 0 && r.bottom < 120, Glutnacht.App.A.stand.profil.bilanz.naechte]; }); assert.ok(kopf[0].startsWith('Nacht ' + kopf[2] + ' ·'), kopf[0]); assert.ok(kopf[1], 'bleibt beim Blättern stehen');
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Nachglühen: Führt eine Karte auf Stufe 8, glühen die anderen und sagen es, danach ist es vorbei', async () => {
  const st = G.Stand.neu(4), S = G.Nacht.neu(st, 9, 'feuerball'); Object.assign(S.raenge, { feuerball: 7, flutwelle: 2, sonnenrad: 4, geisterklinge: 7 }); const s = await starten({ stand: G.Stand.schreiben(st) });
  try {
    await s.tippen('[data-tat=fortsetzen]'); await s.p.evaluate(() => { const A = Glutnacht.App.A; A.stand.nacht.offen = 1; Glutnacht.Karten.aufstiegLegen(A.stand); }); await s.p.waitForSelector('.karte.glueht');
    const t = await s.p.locator('.karte').allTextContents(), glut = await s.p.locator('.karte.glueht').allTextContents(); assert.equal(t.length, 4, 'alle wachen Zauber liegen da'); assert.match(await s.p.textContent('.einleitung'), /^Evolution oder zwei Stufen/);
    assert.equal(glut.length, 2); assert.ok(glut.every(x => /Glüht: zwei Stufen auf einmal/.test(x))); assert.ok(glut.some(x => /Flutwelle.*Stufe 2 → 4/s.test(x)) && glut.some(x => /Sonnenrad.*Stufe 4 → 6/s.test(x))); assert.equal(t.filter(x => /Stufe 7 → 8.*Bereit zur Evolution/s.test(x)).length, 2);
    await s.p.waitForTimeout(700); await s.tippen('.karte.glueht:has-text("Flutwelle")'); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.nacht.raenge.flutwelle), 4); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Erntelinse: Der Ring um den Zauber bleibt rund, leer, halb und voll', async () => {
  const st = G.Stand.neu(4), S = G.Nacht.neu(st, 9, 'feuerball'); S.linse.feuerball = 'erntelinse'; const s = await starten({ stand: G.Stand.schreiben(st) });
  try {
    await s.p.addStyleTag({ content: ':root { --oben: 68px !important; --unten: 34px !important; }' }); await s.tippen('[data-tat=fortsetzen]');
    for (const n of [0, 20, 40]) { await s.p.evaluate(n => { Glutnacht.App.A.stand.nacht.ladung.feuerball = n; }, n); await s.p.waitForFunction(v => document.querySelector('#h-zauber .ernte').style.getPropertyValue('--v') === v, n / 0.4 + '%', { timeout: 5000 }); assert.deepEqual(await s.lesen(() => { const r = document.querySelector('#h-zauber .ernte').getBoundingClientRect(); return [r.width, r.height]; }), [41, 41], `${n} Seelen`); if (process.env.BILD) await s.p.screenshot({ path: `${process.env.BILD}/ring-${n}.png`, clip: { x: 0, y: 60, width: 200, height: 160 } }); }
  } finally { await s.ende(); }
});

test('Endbildschirm: Ist die Überschrift weggescrollt, passt auch die vollste Nacht auf ein einziges Bildschirmfoto', { timeout: 40000 }, async () => {
  const st = G.Stand.neu(4); for (const t of G.Talente.LISTE) st.profil.talente[t] = G.Talente.TALENTE[t].preise.length; G.Nacht.neu(st, 9, 'feuerball');
  const s = await starten({ stand: G.Stand.schreiben(st) });
  try {
    await s.p.addStyleTag({ content: ':root { --oben: 47px !important; --unten: 34px !important; }' });   // Ränder des iPhone 13 Pro Max
    const m = await s.lesen(() => {
      const A = Glutnacht.App.A, S = A.stand.nacht;
      Object.assign(S, { zeit: 17000, entdeckt: ['feuersturm', 'polarlicht', 'mondsplitter'], raenge: { feuerball: 10, frostwelle: 10, geisterklinge: 10, weihwasser: 10, sonnenrad: 5, mondsichel: 4 }, evo: { frostwelle: 'scherbenfrost', feuerball: 'phoenixschwarm', geisterklinge: 'klingensturm', weihwasser: 'geysire' }, linse: { frostwelle: 'glutlinse', feuerball: 'vergeltungslinse', geisterklinge: 'seelenlinse', weihwasser: 'strudellinse', sonnenrad: 'bannlinse', mondsichel: 'seelenlinse' }, schadenNach: { feuerball: 1234567, frostwelle: 900000, geisterklinge: 400000, weihwasser: 300000, sonnenrad: 200000, mondsichel: 100000 }, leben: 0, letzter: 'engel::dorn' });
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

test('Ton nach dem Minimieren: Die erste Berührung danach öffnet eine frische Ausgabe, und jeder Ton spielt sofort wieder', { timeout: 40000 }, async () => {
  const s = await starten();
  try {
    await s.lesen(() => { const E = window.AudioContext || window.webkitAudioContext; globalThis.auf = []; globalThis.toene = 0; window.AudioContext = window.webkitAudioContext = class extends E { constructor() { super(); auf.push(this); } createOscillator() { toene++; return super.createOscillator(); } }; });
    const sicht = weg => s.p.evaluate(weg => { Object.defineProperty(document, 'hidden', { configurable: true, value: weg }); document.dispatchEvent(new Event('visibilitychange')); }, weg), stand = () => s.lesen(() => auf.map(a => a.state)), laeuft = n => s.p.waitForFunction(n => auf.length === n && auf[n - 1].state === 'running', n, { timeout: 8000 });
    const spielt = () => s.lesen(() => { const vor = toene; Glutnacht.Ton.spielen('tot'); return toene - vor; });
    await sicht(true); await sicht(false); await s.tippen('[data-tat="reiter:mehr"]'); await laeuft(1);   // die erste Ausgabe ist älter als das Zählen
    await s.p.waitForTimeout(600); assert.equal(await spielt(), 4);
    await sicht(true); await s.p.waitForFunction(() => auf[0].state === 'closed'); assert.equal(await spielt(), 0, 'im Hintergrund still'); await sicht(false); assert.equal((await stand()).length, 1, 'erst die Berührung weckt');
    await s.tippen('[data-tat="reiter:nacht"]'); await laeuft(2); assert.equal(await spielt(), 4, 'sofort, obwohl die Uhr neu beginnt'); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Auswertung: Nächte werden gemerkt, überstehen ein Neuladen und gehen als fertiger Eintrag oder kopiert hinaus', { timeout: 60000 }, async () => {
  const { auspacken } = require('../werkzeuge/auswertung'), s = await starten(), { p, lesen, tippen } = s, gemerkt = () => lesen(() => Glutnacht.Auswertung.alle().map(x => [x.n.nr, x.weg]));
  try {
    await lesen(() => { Glutnacht.App.A.reiter = 'mehr'; Glutnacht.App.zeigen(); }); await tippen('[data-tat=senden]'); await p.waitForSelector('text=noch keine abgeschlossene Nacht'); await tippen('#blatt [data-tat=zu] >> nth=1');
    await lesen(() => { Glutnacht.App.A.reiter = 'nacht'; Glutnacht.App.zeigen(); }); await tippen('[data-tat=los]'); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht && Glutnacht.App.A.stand.nacht.zeit > 40);
    await lesen(() => { const N = Glutnacht.App.A.stand.nacht; N.offen = 1; Glutnacht.Nacht.aufstiegLegen(Glutnacht.App.A.stand); }); await p.waitForSelector('.karte'); await p.waitForTimeout(400); await tippen('[data-tat=mischen]'); await p.waitForTimeout(400); await tippen('[data-tat="karte:1"]');
    // Neu laden mitten in der Nacht: Das Protokoll läuft weiter
    await lesen(() => Glutnacht.App.pausieren()); const id = await lesen(() => Glutnacht.App.A.protokoll.id); await p.reload(); await p.waitForFunction(() => Glutnacht.Leinwand.bereit()); await tippen('[data-tat=fortsetzen]'); assert.equal(await lesen(() => Glutnacht.App.A.protokoll.id), id);
    await lesen(() => Glutnacht.App.TATEN.aufgeben()); assert.deepEqual(await gemerkt(), [[1, false]]); await p.waitForTimeout(400); await tippen('.ende [data-tat=senden]'); await p.waitForSelector('#blatt a.knopf');
    const link = await p.getAttribute('#blatt a.knopf', 'href'), u = new URL(link), [n] = auspacken(u.searchParams.get('body')); assert.equal(u.origin + u.pathname, 'https://github.com/Null-Zen/glutnacht/issues/new'); assert.equal(u.searchParams.get('title'), 'Auswertung Nacht 1');
    assert.equal(n.id, id); assert.equal(n.beginn, 'feuerball'); assert.equal(n.aus, 'auf'); assert.deepEqual(n.k.map(k => k[3]), [-1, 1]); assert.equal(n.ab, 0); assert.match(u.searchParams.get('body'), /^Nacht 1, v-Test, Zwielicht/);
    // Kopieren hakt ab, danach lässt sich alles noch einmal senden
    await lesen(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.kopiert = t; } } }); }); await tippen('[data-tat=kopieren]'); await p.waitForFunction(() => window.kopiert && document.querySelector('#blatt').hidden); assert.equal(auspacken(await lesen(() => window.kopiert))[0].id, id); assert.deepEqual(await gemerkt(), [[1, true]]);
    // Viele lange Nächte: höchstens 20 bleiben, die Adresse bleibt kurz genug, nur die enthaltenen werden abgehakt
    const viele = await p.evaluate(async n => { for (let i = 2; i < 26; i++) Glutnacht.Auswertung.merken(Object.assign({}, n, { id: 'n' + i, nr: i, h: Array.from({ length: 60 }, (_, k) => [k * 7 + i / 10, ['daemon::nah', 'vampir::wucht', 'gargoyle::nah'][(k * i) % 3], (k * 7 + i) % 40, (k * 13 + i) % 100]) })); const P = await Glutnacht.Auswertung.paket(); return { l: Glutnacht.Auswertung.alle().length, P }; }, n);
    assert.equal(viele.l, 20); assert.ok(viele.P.link.length <= 7600 && viele.P.linkIds.length > 1 && viele.P.linkIds.length < 20, viele.P.link.length + ' ' + viele.P.linkIds.length); assert.equal(viele.P.ids.length, 20); assert.equal(auspacken(viele.P.text).length, 20); assert.equal(auspacken(new URL(viele.P.link).searchParams.get('body')).length, viele.P.linkIds.length);
    await s.c.route('https://github.com/**', r => r.fulfill({ body: 'da' })); await tippen('.ende [data-tat=senden]'); await p.waitForSelector('#blatt a.knopf'); const [seite] = await Promise.all([s.c.waitForEvent('page'), tippen('#blatt a.knopf')]); assert.match(seite.url(), /^https:\/\/github\.com\/Null-Zen/); await seite.close();
    // Abgehakt wird erst nach der Antwort: Nein führt zurück zum Senden, Schließen ändert nichts, Ja hakt ab
    const weg = () => lesen(() => Glutnacht.Auswertung.alle().filter(x => x.weg).length), oeffnen = async () => { const [x] = await Promise.all([s.c.waitForEvent('page'), tippen('#blatt a.knopf')]); await x.close(); await p.waitForSelector('text=Hast du den Eintrag abgeschickt?'); };
    await p.waitForSelector('text=Hast du den Eintrag abgeschickt?'); const vorher = await weg(); assert.ok(vorher < viele.P.linkIds.length); await tippen('#blatt [data-tat=senden]'); await p.waitForSelector('#blatt a.knopf'); assert.equal(await weg(), vorher);
    await oeffnen(); await lesen(() => Glutnacht.App.TATEN.zu()); assert.equal(await weg(), vorher); await tippen('.ende [data-tat=senden]'); await p.waitForSelector('#blatt a.knopf'); await oeffnen(); if (process.env.BILD) await p.screenshot({ path: process.env.BILD }); await tippen('#blatt [data-tat=gesendet]');
    await p.waitForFunction(n => Glutnacht.Auswertung.alle().filter(x => x.weg).length === n, viele.P.linkIds.length); await tippen('[data-tat=abschluss]'); await lesen(() => Glutnacht.App.TATEN.loeschen()); assert.deepEqual(await gemerkt(), []); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
