// Was in einer Nacht geschieht: Fenster, Plätze, Anführer, Truhen, Ableben und der letzte Kampf
// Getrennt von partie.test.js, damit GitHub beide auf verschiedenen Rechnern prüft
const test = require('node:test'), assert = require('node:assert/strict');
const { starten } = require('./browser');
const { G, allesOffen } = require('./hilfe');

// Eine stille Nacht mit allem, was es gibt: Es kommt nichts, was der Test nicht will
const stille = (beginn, mehr = {}, entdeckt = {}) => { const st = allesOffen(3); st.profil.entdeckt = entdeckt; st.profil.grad = 2; G.Nacht.neu(st, 4, beginn); Object.assign(st.nacht, mehr); G.Nacht.werteNeu(st); Object.assign(st.nacht.regie, { naechste: 1e4, schrein: 1e4, i: 99 }); return st; };
const fensterBei = (x, y = 0) => ({ art: 'fenster', x, y, segen: '', nr: 0, element: 'feuer', birgt: '', waechter: 0, ganz: false });

test('Fenster: hinlaufen, Wächter wecken und besiegen, Evolution wählen, dann geht der Aufstieg vor sich, und gezündet verwandelt sich der Zauber', { timeout: 60000 }, async () => {
  const st = stille('feuerball', { raenge: { feuerball: 8 }, linse: { feuerball: 'bannlinse' } }); st.nacht.orte = [fensterBei(520)]; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForTimeout(200); await finger.runter(214, 640); await finger.zu(300, 640, 8);
    await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.gegner.some(e => e.waechter), null, { timeout: 15000 }); assert.match(await p.textContent('#ansage'), /Wächter/);
    await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.erf = Glutnacht.Nacht.bedarf(1); S.gegner.find(e => e.waechter).leben = -1; });
    // Solange der Wächter zerspringt, steht die Nacht still: kein Fenster, keine Pause, kein Schaden
    await p.waitForFunction(() => Glutnacht.App.A.fund); const halt = await lesen(() => { const { A, pausieren } = Glutnacht.App; pausieren(); return [A.fenster, A.stand.nacht.zeit, A.stand.nacht.leben]; }); assert.equal(halt[0], null, 'erst zerspringt der Wächter');
    await p.waitForTimeout(500); assert.deepEqual(await lesen(() => [Glutnacht.App.A.stand.nacht.zeit, Glutnacht.App.A.stand.nacht.leben]), halt.slice(1));
    await p.waitForSelector('.aus-fenster .karte.evo'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.zeit), halt[1]); assert.equal(await p.locator('.karte.evo').count(), 2); assert.match(await p.textContent('#fenster'), /Evolution.*Feuerball entwickelt sich.*aus Feuerball.*Neu/s);
    await finger.hoch(); assert.equal(await lesen(() => Glutnacht.App.A.fenster), 'karten', 'Loslassen wählt nichts');
    await p.waitForTimeout(400); await tippen('.karte:has-text("Sternenfall")'); assert.deepEqual(await lesen(() => Glutnacht.App.A.stand.nacht.hand), ['sternenfall']); assert.match(await p.textContent('#ansage'), /Zünde Sternenfall, wann du willst/); assert.ok(await lesen(() => JSON.parse(localStorage.getItem('glutnacht.stand')).profil.entdeckt.sternenfall), 'gleich gesichert');
    await p.waitForSelector('.aus-aufstieg .karte'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.zeit), halt[1]); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]'); assert.equal(await lesen(() => Glutnacht.App.A.fenster), null); await lesen(() => { Glutnacht.App.A.stand.nacht.schon = 1e4; });
    // Gezündet: Einen Augenblick lang steht die Nacht still, und der Zauber hat seine neue Gestalt
    await p.waitForSelector('#hand button'); await tippen('#hand button'); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.W.zauber.feuerball.form === 'sternenfall'); await p.waitForFunction(() => !Glutnacht.App.A.fund);
    await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); assert.match(await p.textContent('.plaetze'), /Sternenfall.*Evolution/s); await lesen(() => Glutnacht.App.TATEN.aufgeben()); assert.match(await p.textContent('.voll.ende'), /Entdeckt: Sternenfall/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Zwei reife Zauber am Fenster: drei Evolutionen zur Wahl. Danach leuchtet für den anderen gleich das nächste auf', { timeout: 60000 }, async () => {
  const st = stille('feuerball', { raenge: { feuerball: 8, sonnenuhr: 8 }, linse: { feuerball: 'glutlinse', sonnenuhr: 'bannlinse' } }, { prisma: true, leuchtfeuer: true }); st.nacht.orte = [fensterBei(200)]; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  const besiegen = async () => { await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.gegner.some(e => e.waechter), null, { timeout: 15000 }); await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.schon = 1e4; S.gegner.find(e => e.waechter).leben = -1; }); };
  try {
    await tippen('[data-tat=fortsetzen]'); await besiegen(); await p.waitForSelector('.karte.evo'); assert.equal(await p.locator('.karte.evo').count(), 3); const text = await p.textContent('#fenster'); assert.match(text, /Welcher\?/); assert.match(text, /aus Feuerball/); assert.match(text, /aus Sonnenuhr/); assert.match(text, /Bannlinse bleibt darin/);
    await p.waitForTimeout(400); await tippen('.karte:has-text("aus Feuerball")'); await p.waitForFunction(() => /leuchtet ein Fenster/.test(document.querySelector('#ansage').textContent), null, { timeout: 15000 });
    assert.deepEqual(await lesen(() => { const S = Glutnacht.App.A.stand.nacht; return [S.hand.map(e => Glutnacht.Zauber.EVOLUTIONEN[e].von), S.orte.filter(o => o.art === 'fenster' && !o.birgt).map(o => o.element)]; }), [['feuerball'], ['licht']], 'auch ungezündet'); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Das Fenster wächst: Der zweite und der dritte besiegte Anführer setzen je ein Feld ein, das Spiel sagt es an, und die Pause zeigt es', { timeout: 40000 }, async () => {
  const st = stille('sonnenrad', { anfuehrer: 1 }); const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]');
    const plan = async () => { await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); assert.ok(await p.locator('.meinfenster').isVisible()); return p.textContent('.plaetze'); }; assert.match(await plan(), /Noch 3 Felder frei\. Dein Fenster wächst mit dem zweiten und dritten besiegten Anführer/); await tippen('.voll [data-tat="unter:"]'); await tippen('[data-tat=weiter]');
    for (const n of [5, 6]) { await lesen(() => { document.querySelector('#ansage').textContent = ''; const S = Glutnacht.App.A.stand.nacht; S.orte = []; S.schon = 1e4; Glutnacht.Nacht.gegnerNeu(S, 'daemon', S.x + 300, S.y, 'flink').leben = -1; }); await p.waitForFunction(() => /Dein Fenster wächst: Platz für einen Zauber/.test(document.querySelector('#ansage').textContent), null, { timeout: 8000 }); assert.equal(await lesen(() => Glutnacht.Nacht.plaetze(Glutnacht.App.A.stand.nacht)), n); }
    const text = await plan(); assert.match(text, /Noch 5 Felder frei/); assert.doesNotMatch(text, /wächst/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Das Fenster im ersten Level: vier Felder, und mit der dritten gezündeten Evolution ein fünftes. Das Spiel sagt erst ihren Namen und dann das neue Feld an', { timeout: 40000 }, async () => {
  const evo = Object.fromEntries(['feuerball', 'frostwelle'].map(id => [id, G.Zauber.ZAUBER[id].evolutionen[0]])), st = stille('flutwelle', { raenge: { flutwelle: 8, feuerball: 10, frostwelle: 10, sonnenrad: 3 }, evo }); st.profil.grad = st.nacht.grad = 0; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  try {
    const ansage = t => p.waitForFunction(t => document.querySelector('#ansage').classList.contains('an') && document.querySelector('#ansage').textContent === t, t, { timeout: 9000 });
    await tippen('[data-tat=fortsetzen]'); await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); assert.match(await p.textContent('.plaetze'), /Dein Fenster wächst mit der dritten gezündeten Evolution/); await tippen('.voll [data-tat="unter:"]'); await tippen('[data-tat=weiter]');
    await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht; S.schon = 1e4; Object.assign(S, { phase: 'karten', aus: 'fenster', wahl: ['tsunami'], orte: [{ art: 'fenster', x: S.x + 200, y: S.y, segen: '', nr: 0, element: 'wasser', birgt: '', waechter: 0, ganz: true, nah: true }] }); A.fenster = 'karten'; Glutnacht.App.zeigen(); });
    assert.match(await p.textContent('.einleitung'), /Flutwelle entwickelt sich, sobald du es willst\. Wähle die neue Gestalt/); await p.waitForTimeout(400); await tippen('.karte.evo'); await ansage('Zünde Tsunami, wann du willst'); await tippen('#hand button'); await ansage('Tsunami'); await ansage('Dein Fenster wächst: Platz für einen Zauber'); assert.equal(await lesen(() => Glutnacht.Nacht.plaetze(Glutnacht.App.A.stand.nacht)), 5);
    await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); const text = await p.textContent('.plaetze'); assert.match(text, /Noch ein Feld frei/); assert.doesNotMatch(text, /wächst/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Ein Anführer wird angekündigt, und die Ansage wartet, solange eine Auswahl offen ist', { timeout: 40000 }, async () => {
  const st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const N = st.nacht; st.profil.bilanz.naechte = 1; N.zeit = G.Nacht.REGIE[0][0][0] * 60 * G.Nacht.SCHRITTE - 5; Object.assign(N.regie, { naechste: 1e4, schrein: 1e4, i: 0 });
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s, an = () => lesen(() => document.querySelector('#ansage').classList.contains('an'));
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForFunction(() => /^Ein (flinker|dorniger|eisiger) Anführer naht$/.test(document.querySelector('#ansage').textContent)); assert.ok(await lesen(() => { const S = Glutnacht.App.A.stand.nacht, e = S.gegner.find(e => e.elite); S.schon = 1e4; return { flink: 'flinker', dornig: 'dorniger', eisig: 'eisiger' }[e.elite] === document.querySelector('#ansage').textContent.split(' ')[1]; }));
    await lesen(() => Glutnacht.App.pausieren()); assert.equal(await p.locator('#ansage').isVisible(), false); await p.waitForTimeout(3600); assert.ok(await an(), 'wartet'); await tippen('[data-tat=weiter]'); assert.ok(await p.locator('#ansage').isVisible());
    await p.waitForFunction(() => !document.querySelector('#ansage').classList.contains('an'), null, { timeout: 6000 }); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Der glühende Anführer: Die Ansage nennt beide Wege, besiegt liegen glühende Karten da, ohne Knopf zum Mischen', { timeout: 40000 }, async () => {
  const st = stille('sonnenrad', { raenge: { sonnenrad: 5, flutwelle: 2, feuerball: 7 } }); const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s, ansage = t => p.waitForFunction(t => new RegExp(t).test(document.querySelector('#ansage').textContent), t, { timeout: 8000 });
  try {
    await tippen('[data-tat=fortsetzen]'); await lesen(() => { const N = Glutnacht.Nacht, S = Glutnacht.App.A.stand.nacht; S.schon = 1e4; S.zeit = 8 * 1800 - 5; S.grad = 0; S.regie.i = N.REGIE[0].findIndex(r => r[1] === 'gluehend'); }); await ansage('glühender Anführer: Besieg ihn für zwei Stufen oder häng ihn ab!');
    await lesen(() => { Glutnacht.App.A.stand.nacht.gegner.find(e => e.elite === 'gluehend').leben = -1; }); await p.waitForSelector('.karte.glueht'); assert.match(await p.textContent('.tafel h2'), /Glut des Anführers/); assert.equal(await p.locator('.karte').count(), 2); assert.equal(await p.locator('.karte.glueht').count(), 2); assert.equal(await p.locator('[data-tat=mischen]').count(), 0);
    await p.waitForTimeout(700); await tippen('.karte:has-text("Sonnenrad")'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.raenge.sonnenrad), 7); assert.equal(await p.textContent('#ansage'), 'Sonnenrad steigt auf Stufe 7'); assert.equal(await lesen(() => [...document.querySelectorAll('#h-zauber span')].findIndex(e => e.classList.contains('steigt'))), 0, 'sein Zeichen oben leuchtet auf');
    await lesen(() => { const N = Glutnacht.Nacht, S = Glutnacht.App.A.stand.nacht; Object.assign(N.gegnerNeu(S, 'daemon', S.x + N.SICHT_X + 60, S.y, 'gluehend'), { gesehen: true }); }); await ansage('Du bist ihm entkommen'); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Ableben: erst zerspringt die Zauberin, dann kommt das Ergebnis', { timeout: 60000 }, async () => {
  const st = G.Stand.neu(3); G.Nacht.neu(st, 4); st.nacht.zeit = 30 * 100;
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  const fenster = () => lesen(() => Glutnacht.App.A.fenster);
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForTimeout(200);
    await lesen(() => { Glutnacht.App.A.stand.nacht.leben = -5; }); const t = Date.now();
    await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.phase === 'ende'); assert.equal(await fenster(), null, 'nicht sofort');
    // Schon gesichert, und Pause geht nicht dazwischen
    assert.equal(await lesen(() => JSON.parse(localStorage.getItem('glutnacht.stand')).nacht.phase), 'ende');
    await lesen(() => Glutnacht.App.pausieren()); assert.equal(await fenster(), null);
    await p.waitForSelector('.voll.ende', { timeout: 15000 }); assert.ok(Date.now() - t > 1500, 'Zeit für den Effekt'); assert.match(await p.textContent('.ende h2'), /Ruine/);
    await p.waitForTimeout(400); await tippen('[data-tat=abschluss]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht), null);
    // Die nächste Nacht beginnt wieder normal
    await tippen('[data-tat="reiter:nacht"]'); await tippen('[data-tat=los]'); await tippen('[data-tat="beginn:geisterklinge"]'); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht && Glutnacht.App.A.stand.nacht.zeit > 5); assert.equal(await p.locator('#anzeige.fort').count(), 0); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Der letzte Kampf: Der Endgegner zerspringt, das Spiel sagt den Sieg groß an, das nächste Level wird frei', { timeout: 120000 }, async () => {
  // Starke Zauberin kurz vor Mitternacht ihrer ersten Nacht
  const st = G.Stand.neu(3), P = st.profil; for (const id of G.Talente.LISTE) if (id !== 'fluch') P.talente[id] = G.Talente.TALENTE[id].preise.length;
  G.Nacht.neu(st, 4); Object.assign(st.nacht, { raenge: { feuerball: 10, kettenblitz: 10, geisterklinge: 10, frostwelle: 10 }, evo: { feuerball: 'sternenfall', kettenblitz: 'donnerkeil', geisterklinge: 'klingenmuehle', frostwelle: 'eisbruch' }, linse: { feuerball: 'strudellinse' } }); G.Nacht.werteNeu(st); st.nacht.zeit = 30 * (G.Nacht.DAUER - 63); st.nacht.regie.i = G.Nacht.REGIE[0].length - 2;
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]'); await lesen(() => { Glutnacht.App.A.tempo = 6; Glutnacht.App.A.stand.nacht.schon = 1e6; });   // unverwundbar: hier geht es um den Ablauf, nicht ums Überleben
    let w = 0, balken = false; const start = Date.now();
    for (;;) {
      const f = await lesen(() => Glutnacht.App.A.fenster); if (f === 'ende') break; assert.ok(Date.now() - start < 90000, 'Kampf endet nicht');
      if (f === 'karten') { await p.waitForTimeout(380); await tippen('[data-tat="karte:0"]'); continue; }
      balken = balken || await p.locator('#h-gegner').isVisible(); w += 0.7; await finger.wischen(214, 640, 214 + Math.cos(w) * 130, 640 + Math.sin(w) * 130, 120);
    }
    assert.ok(balken, 'Lebensbalken war zu sehen'); assert.equal(await p.textContent('#ansage'), 'Endgegner besiegt', 'schon im Spiel, bevor das Ergebnis erscheint'); assert.equal(await p.locator('#ansage').isVisible(), false);
    assert.equal(await p.textContent('.ende h2'), 'Endgegner besiegt'); assert.match(await p.textContent('.ende .geschafft'), /gewonnen.*Level 2 ist offen: Mitternacht/);
    await p.waitForTimeout(400); await tippen('[data-tat=abschluss]'); await tippen('[data-tat="reiter:nacht"]'); await tippen('[data-tat="grad:1"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.profil.grad), 1);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Truhe: Linse nehmen und später ersetzen. Die Karten sagen, was sich ändert, die Pause zeigt den Plan', { timeout: 60000 }, async () => {
  const st = stille('geisterklinge', { raenge: { geisterklinge: 7 } }, { klingensturm: true }); st.nacht.orte = [{ art: 'truhe', x: 120, y: 0, segen: '' }]; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s, text = i => p.locator('.karte').nth(i).textContent();
  const zeigen = (mehr, wahl, aus) => lesen(`(A => { Object.assign(A.stand.nacht, { phase: 'karten', aus: '${aus}', truhen: ${aus === 'truhe' ? 1 : 0}, offen: ${aus === 'aufstieg' ? 1 : 0}, wahl: ${JSON.stringify(wahl)} }, ${JSON.stringify(mehr)}); Glutnacht.Nacht.werteNeu(A.stand); A.fenster = 'karten'; A.unter = ''; Glutnacht.App.zeigen(); })(Glutnacht.App.A)`);
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForTimeout(200); await finger.runter(214, 640); await finger.zu(300, 640); await p.waitForSelector('.karte'); await finger.hoch(); assert.match(await p.textContent('#fenster h2'), /Truhe/); assert.equal(await p.locator('.karte.mitlinse:has-text("für Geisterklinge")').count(), 3, 'nur Linsen');
    await zeigen({}, ['bannlinse:geisterklinge', '*gold', '*sog'], 'truhe'); assert.equal(await p.locator('.karte .warnung').count(), 0); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.linse.geisterklinge), 'bannlinse'); assert.equal(await lesen(() => Glutnacht.App.A.fenster), null);
    await zeigen({}, ['seelenlinse:geisterklinge', '*gold', '*sog'], 'truhe'); assert.match(await text(0), /Seelenlinse.*für Geisterklinge.*Ersetzt die Bannlinse/s); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.linse.geisterklinge), 'seelenlinse');
    // Aufstieg: neu geweckt auf höherer Stufe, Stufe mit Werten, reif. Neben einer reifen Karte glüht die andere
    await zeigen({ anfuehrer: 3, raenge: { geisterklinge: 6 } }, ['geisterklinge', 'sonnenrad', '*gold'], 'aufstieg'); assert.match(await text(0), /Stufe 6 → 7.*Evolution: noch eine Stufe/s); assert.match(await text(1), /Neu, Stufe 3.*Rund um dich/s); assert.match(await p.textContent('.einleitung'), /Noch 5 Plätze/); assert.equal(await p.locator('.karte.glueht').count(), 0);
    await zeigen({ anfuehrer: 3, raenge: { geisterklinge: 4 } }, ['geisterklinge', 'sonnenrad', '*gold'], 'aufstieg'); assert.match(await text(0), /Stufe 4 → 5.*Die Hiebe treffen jetzt rundum/s); assert.doesNotMatch(await text(0), /Evolution/, 'das zeigen schon die Kästchen');
    await zeigen({ anfuehrer: 3, raenge: { geisterklinge: 7 } }, ['geisterklinge', 'sonnenrad', '*gold'], 'aufstieg'); assert.match(await text(0), /Stufe 7 → 8.*\d+ → \d+.*Bereit zur Evolution\. Ein Fenster leuchtet auf\. Besiege dort den Wächter/s); assert.match(await text(1), /Neu, Stufe 4.*Glüht/s); assert.equal(await p.locator('.karte.glueht').count(), 1);
    const knopf = () => lesen(() => { const k = document.querySelector('[data-tat=mischen]'); return [k.textContent, k.disabled]; }), [t, aus] = await knopf(); assert.match(t, /^Neu mischen \(\d\)$/); assert.equal(aus, false); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]');
    await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); assert.match(await p.textContent('.platz'), /Geisterklinge.*Stufe 8\/8.*Seelenlinse.*Bereit zur Evolution.*Klingensturm.*oder.*Unentdeckt/s); await tippen('.voll [data-tat="unter:"]'); await tippen('[data-tat=weiter]');
    // Alles reif und kein Platz frei: Es gibt Gaben, und mischen hilft nicht
    await zeigen({ anfuehrer: 0, linse: {}, raenge: { feuerball: 8, sonnenuhr: 8, weihwasser: 8, geisterklinge: 8 } }, ['*gold', '*heilung', '*sog'], 'aufstieg'); assert.match(await p.textContent('.einleitung'), /Weiter geht es an einem Fenster/); assert.deepEqual(await knopf(), ['Keine anderen Karten', true]); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Effekte: Jeder läuft ab, auch Schadenszahlen. Sonst ist die Obergrenze bald voll, und Blitze und Explosionen bleiben unsichtbar', { timeout: 60000 }, async () => {
  const s = await starten({}), { lesen } = s; try {
    const [voll, leer, blitz] = await lesen(() => {
      const G = Glutnacht, L = G.Leinwand, st = G.Stand.neu(3), S = G.Nacht.neu(st, 4, 'feuerball'), los = e => L.ereignis(e, S, { zahlen: true }), malen = n => { for (let i = 0; i < n; i++) L.malen(st, 1, 1 / 30); };
      G.App.A.stand.nacht = null; malen(60);
      for (let k = 0; k < 20; k++) { for (let i = 0; i < 12; i++) los({ a: 'schaden', x: i, y: 0, n: 7, k: i % 5 === 0, farbe: 'feuer' }); los({ a: 'einschlag', x: 90, y: 0, r: 60 }); los({ a: 'kette', weg: [[0, 0], [60, 0], [90, 40]] }); malen(1); }
      const voll = L.effekte(); malen(60); const leer = L.effekte(); los({ a: 'kette', weg: [[0, 0], [60, 0]] }); return [voll, leer, L.effekte()];
    }); assert.ok(voll > 20, String(voll)); assert.equal(leer, 0); assert.equal(blitz, 1); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Roter Stein: Aus zwei Bildschirmbreiten springt er ins freie Bild, ohne Pfeil und Hinweis, und beim Aufheben steht der ganze Betrag da', { timeout: 60000 }, async () => {
  for (const groesse of [{ width: 428, height: 926 }, { width: 375, height: 667 }]) {
    const s = await starten({ groesse }), { p, lesen } = s; try {
      await lesen(() => { const G = Glutnacht, A = G.App.A; G.App.TATEN.beginn('feuerball'); const S = A.stand.nacht; S.stufe = 9; S.regie.i = 99; S.regie.naechste = 1e4; S.gegner = []; S.takt.feuerball = 1e4; document.querySelector('#ansage').textContent = '';
        for (let i = 0; i < 400; i++) S.funde.push({ art: 'glut', x: 800, y: i, ax: 800, ay: i, zu: 0, n: 1 }); G.Nacht.fund(S, 'glut', S.x + 1500, S.y, 700); });
      await p.waitForFunction(() => { const G = Glutnacht, S = G.App.A.stand.nacht, f = G.Nacht.roterStein(S); return f && f.x < S.x + 345; }); await p.waitForTimeout(150); assert.equal(await p.textContent('#ansage'), '');
      const lage = await lesen(() => { const G = Glutnacht, S = G.App.A.stand.nacht, f = G.Nacht.roterStein(S), z = innerWidth / G.Nacht.BREITE, u = Math.max(...[...document.querySelectorAll('#h-zauber, .rechts button')].map(e => e.getBoundingClientRect().bottom)); return { x: innerWidth / 2 + (f.x - S.x) * z, y: innerHeight * G.Leinwand.MITTE + (f.y - S.y) * z, u, n: f.n }; });
      assert.equal(lage.n, 700); assert.ok(lage.x > 28 && lage.x < groesse.width - 28 && lage.y - 24 > lage.u + 11 && lage.y < groesse.height - 60, JSON.stringify(lage));
      // Noch einer, kurz nacheinander geholt: Die Beträge zählen zusammen und warten hinter den Karten
      await lesen(() => { const G = Glutnacht, S = G.App.A.stand.nacht, f = G.Nacht.roterStein(S); S.funde = [Object.assign({}, f, { n: 5, x: S.x + 58, y: S.y, zu: 120 }), f]; f.x = f.ax = S.x + 6; f.y = f.ay = S.y; });
      await p.waitForSelector('.karte'); for (let i = 0; i < 20 && await lesen(() => Glutnacht.App.A.stand.nacht.phase === 'karten'); i++) { await p.waitForTimeout(360); await lesen(() => Glutnacht.App.TATEN.karte(0)); }
      await p.waitForFunction(() => document.querySelector('#ansage').textContent === '+705 Glut'); assert.deepEqual(s.fehler, []);
    } finally { await s.ende(); }
  }
});

test('Eine Truhe geht auf: Alles steht still, ihre Linsen kreisen, dann liegen genau diese auf den Karten. Ein Tipp kürzt ab, ohne etwas zu wählen', { timeout: 60000 }, async () => {
  const st = stille('feuerball', { raenge: { feuerball: 5, frostwelle: 4 } }); st.nacht.orte = [{ art: 'truhe', x: 20, y: 0, segen: '' }]; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  const lage = () => lesen(() => { const { A } = Glutnacht.App, S = A.stand.nacht; return { f: A.fenster, zeit: S.zeit, linse: Object.keys(S.linse).length, kreist: document.querySelectorAll('.kreist').length, da: document.querySelectorAll('.karte').length, ids: S.wahl ? Glutnacht.Masken.truhenfund(S) : [], wahl: S.wahl }; });
  try {
    await p.evaluate(() => { const T = Glutnacht.Ton; globalThis.toene = []; const alt = T.spielen; T.spielen = (n, e) => { toene.push([n, e && e.n]); alt(n, e); }; }); await tippen('[data-tat=fortsetzen]'); await p.waitForSelector('.fund'); const a = await lage();
    assert.equal(a.f, 'truhe'); assert.equal(a.kreist, new Set(a.wahl.map(k => k.split(':')[0])).size, 'es kreist nur, was es gleich gibt'); assert.ok(a.kreist >= 3); await p.waitForSelector('.aus-truhe .karte', { timeout: 9000 }); const b = await lage(); assert.equal(b.zeit, a.zeit, 'die Nacht steht still'); assert.deepEqual([b.f, b.da, b.linse, b.wahl], ['karten', 3, 0, a.wahl]);
    assert.deepEqual(await lesen(() => toene.slice(toene.findIndex(t => t[0] === 'pocht'))), [['pocht', 0], ['pocht', 1], ['truheauf', undefined], ...a.ids.map((_, i) => ['linse', i]), ['truheganz', undefined]]);
    await p.waitForTimeout(400); await tippen('.karte'); assert.equal((await lage()).f, null); await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.orte = [{ art: 'truhe', x: S.x + 20, y: S.y, segen: '' }]; }); await p.waitForSelector('.fund'); await p.waitForTimeout(250);
    await p.touchscreen.tap(214, 800); await p.touchscreen.tap(214, 800); const c = await lage(); assert.deepEqual([c.f, c.linse], ['karten', 1], 'auch ein doppelter Tipp wählt nichts'); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Selbst zünden: Die Evolution wartet unten rechts. Ziehen lenkt, ein kurzer Tipp zündet, und ein zweiter Finger zündet sofort, während der erste weiterlenkt', { timeout: 60000 }, async t => {
  const st = stille('feuerball', { zeit: 90, raenge: { feuerball: 8, frostwelle: 7 } }); st.nacht.orte = [Object.assign(fensterBei(60), { ganz: true })]; G.Nacht.weiter(st);   // nach dem ersten Hinweis zur Glocke, sonst verdrängt er die Ansage
  st.nacht.wahl = ['sternenfall', 'phoenixschwarm']; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  const lage = () => lesen(() => { const { A } = Glutnacht.App, S = A.stand.nacht; return { hand: S.hand, evo: S.evo, geht: S.geht, x: S.x }; }), knopf = async i => { const b = await p.locator('#hand button').nth(i).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  try {
    await tippen('[data-tat=fortsetzen]'); assert.match(await p.textContent('#fenster'), /sobald du es willst/); await p.waitForTimeout(400); await tippen('.karte:has-text("Sternenfall")'); assert.match(await p.textContent('#ansage'), /Zünde Sternenfall, wann du willst/); await p.waitForSelector('#hand button'); assert.deepEqual(await lage().then(l => [l.hand, l.evo]), [['sternenfall'], {}]);
    await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.orte = []; S.raenge.frostwelle = 8; S.hand = ['sternenfall', 'scherbenfrost']; for (let i = 0; i < 8; i++) Glutnacht.Nacht.gegnerNeu(S, 'daemon', S.x + 160, S.y + i * 9); S.schon = 1e4; }); await p.waitForFunction(() => document.querySelectorAll('#hand button').length === 2);
    const [x, y] = await knopf(0), [, y2] = await knopf(1); assert.ok(y2 < y - 70, 'die nächste steht darüber'); await finger.runter(x, y); await finger.zu(x - 50, y); await finger.zu(x - 90, y); await p.waitForTimeout(400); const l = await lage(); assert.ok(l.geht && l.x < -10, 'ziehen lenkt'); await finger.hoch(); await p.waitForTimeout(150); assert.deepEqual(await lage().then(l => [l.hand.length, l.geht]), [2, false]);
    await finger.runter(x, y); await p.waitForTimeout(600); await finger.hoch(); await p.waitForTimeout(150); assert.equal((await lage()).hand.length, 2, 'auch langes Halten zündet nicht');
    await finger.runter(x, y); await finger.hoch(); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.evo.feuerball === 'sternenfall'); assert.match(await p.textContent('#ansage'), /^Sternenfall$/); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.gegner.length), 0); await p.waitForFunction(() => !Glutnacht.App.A.fund);
    await tippen('[data-tat=pause]'); assert.ok(await p.locator('#hand').isHidden()); await tippen('[data-tat="unter:zauber"]'); assert.match(await p.textContent('.plaetze'), /Liegt bereit\. Zünde sie, wann du willst/); await tippen('.voll [data-tat="unter:"]'); await tippen('[data-tat=weiter]');
    if (process.env.BROWSER === 'webkit') { t.diagnostic('zwei Finger nur in Chromium'); return; }
    const cdp = await s.c.newCDPSession(p), [a, b] = await knopf(0), finger2 = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y], id) => ({ x, y, id })) });
    await finger2('touchStart', [[150, 600]]); await finger2('touchMove', [[90, 600]]); await finger2('touchStart', [[90, 600], [a, b]]); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.evo.frostwelle === 'scherbenfrost'); await finger2('touchMove', [[88, 600]]); await p.waitForFunction(() => !Glutnacht.App.A.fund); const v = await lage(); await p.waitForTimeout(300); const n = await lage();
    assert.ok(n.geht && n.x < v.x - 10, 'der erste lenkt weiter'); await finger2('touchEnd', []); await p.waitForTimeout(200); assert.equal((await lage()).geht, false); assert.equal(await p.locator('#hand button').count(), 0); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Level 2: Am Rand stehen die schlafenden Anführer mit ihrer Linse. Wer hingeht, weckt einen, und in seiner Truhe liegt genau diese Linse', { timeout: 60000 }, async () => {
  const st = allesOffen(3); st.profil.grad = 1; G.Nacht.neu(st, 4, 'feuerball'); Object.assign(st.nacht.regie, { naechste: 1e4, schrein: 1e4, i: 99 }); Object.assign(st.nacht, { raenge: { feuerball: 3, frostwelle: 2 }, schon: 1e4 }); const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s, ansage = t => p.waitForFunction(t => new RegExp(t).test(document.querySelector('#ansage').textContent), t, { timeout: 8000 });
  try {
    await tippen('[data-tat=fortsetzen]'); await ansage('In der Ferne schlafen Anführer'); assert.equal(await lesen(() => Glutnacht.Leinwand.gezeigt(Glutnacht.App.A.stand.nacht).filter(o => o.art === 'schlaf').length), 3); assert.equal(await lesen(() => Glutnacht.Leinwand.freiraum().meiden.length), 3, 'drei Zeichen am Rand'); assert.equal(await p.locator('#ruf button').count(), 0, 'rufen kann sie hier nicht');
    const linse = await lesen(() => { const S = Glutnacht.App.A.stand.nacht, o = S.orte.find(o => o.stark === 1); Object.assign(o, { x: S.x + 200, y: S.y }); return o.linsen[0]; }); await ansage('Der Anführer erwacht'); await lesen(() => { const S = Glutnacht.App.A.stand.nacht; Object.assign(S.gegner.find(e => e.stark === 1), { x: S.x + 20, y: S.y, leben: -1 }); });
    await p.waitForSelector('.aus-truhe .karte', { timeout: 15000 }); assert.equal(await p.locator('.karte').count(), 2); assert.match(await p.textContent('.einleitung'), new RegExp(G.Linsen.LINSEN[linse].name + ': In welchen Zauber\\?')); await p.waitForTimeout(400); await tippen('.karte:has-text("für Frostwelle")'); assert.deepEqual(await lesen(() => Glutnacht.App.A.stand.nacht.linse), { frostwelle: linse }); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Level 3: Die Glocke unten links ruft Anführer. Ziehen lenkt, ein kurzer Tipp ruft, und die Zahl sagt, der wievielte es wäre', { timeout: 60000 }, async () => {
  const st = stille('feuerball', { schon: 1e4 }), s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s, lage = () => lesen(() => { const S = Glutnacht.App.A.stand.nacht; return [S.rufe, S.gegner.filter(e => e.ruf).length]; }), zahl = () => p.textContent('#ruf i');
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForSelector('#ruf button'); assert.equal(await zahl(), '1'); const b = await p.locator('#ruf button').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; assert.ok(x < 100 && y > 700);
    await finger.runter(x, y); await finger.zu(x + 50, y); await finger.zu(x + 90, y); await p.waitForTimeout(300); assert.ok(await lesen(() => Glutnacht.App.A.stand.nacht.geht)); await finger.hoch(); await p.waitForTimeout(150); assert.deepEqual(await lage(), [0, 0], 'ziehen ruft nicht');
    await finger.runter(x, y); await finger.hoch(); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.rufe === 1); assert.match(await p.textContent('#ansage'), /^Ein (flinker|dorniger|eisiger) Anführer folgt deinem Ruf$/); await p.waitForFunction(() => document.querySelector('#ruf i').textContent === '2'); await finger.runter(x, y); await finger.hoch(); await p.waitForTimeout(200); assert.deepEqual(await lage(), [1, 1], 'sie ruht kurz');
    await p.waitForFunction(() => !document.querySelector('#ruf .ruht'), null, { timeout: 15000 }); await finger.runter(x, y); await finger.hoch(); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.rufe === 2); await tippen('[data-tat=pause]'); assert.ok(await p.locator('#ruf').isHidden()); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Rekord: Das Spiel sagt es an, und am Ende steht es dabei. Was sie nicht mehr gezündet hat, auch', { timeout: 40000 }, async () => {
  const st = stille('feuerball', { zeit: 30 * 99, raenge: { feuerball: 8 }, hand: ['sternenfall'] }); st.profil.bilanz.laengste = 100; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForFunction(() => document.querySelector('#ansage').classList.contains('an') && /So lange hast du noch nie überlebt/.test(document.querySelector('#ansage').textContent), null, { timeout: 15000 });
    await lesen(() => Glutnacht.App.TATEN.aufgeben()); const text = await p.textContent('.voll.ende'); assert.match(text, /Deine bisher längste Nacht/); assert.match(text, /Nicht mehr gezündet: Sternenfall/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
