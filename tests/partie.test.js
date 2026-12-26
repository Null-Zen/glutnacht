// Eine ganze Nacht mit dem Finger, vom ersten Start bis zurück ins Lager
const test = require('node:test'), assert = require('node:assert/strict');
const { starten } = require('./browser');
const { G } = require('./hilfe');

test('Erste Nacht komplett: Zauber wählen, wischen, Karten, Pause, Ende, zurück ins Lager', { timeout: 170000 }, async () => {
  const s = await starten(), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=los]'); await p.waitForSelector('[data-tat="beginn:lichtstrahl"]'); assert.equal(await p.locator('.karte').count(), 6); await tippen('[data-tat="beginn:lichtstrahl"]');
    assert.match(await p.textContent('#ansage'), /Ziehe den Finger/);
    // Wischen in vier Richtungen bewegt die Zauberin dorthin
    for (const [dx, dy] of [[120, 0], [0, 120], [-120, 0], [0, -120]]) {
      const vor = await lesen(() => [Glutnacht.App.A.stand.nacht.x, Glutnacht.App.A.stand.nacht.y]);
      await finger.ziehen(214, 640, 214 + dx, 640 + dy, 14);
      const nach = await lesen(() => [Glutnacht.App.A.stand.nacht.x, Glutnacht.App.A.stand.nacht.y]);
      const weg = (nach[0] - vor[0]) * Math.sign(dx) + (nach[1] - vor[1]) * Math.sign(dy); assert.ok(weg > 15, `Richtung ${dx},${dy}: ${weg}`);
      assert.ok(Math.abs(dx ? nach[1] - vor[1] : nach[0] - vor[0]) < 6);
    }
    // Losgelassen bleibt sie stehen
    const a = await lesen(() => Glutnacht.App.A.stand.nacht.x); await p.waitForTimeout(150); const b = await lesen(() => Glutnacht.App.A.stand.nacht.x); await p.waitForTimeout(150);
    assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.x), b, 'steht still, vorher ' + a);
    // Pause hält die Zeit an
    await tippen('[data-tat=pause]'); const z = await lesen(() => Glutnacht.App.A.stand.nacht.zeit); await p.waitForTimeout(300); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.zeit), z);
    for (const u of ['zauber', 'regeln']) { await tippen(`[data-tat="unter:${u}"]`); await tippen('.voll [data-tat="unter:"]'); }
    await tippen('[data-tat=weiter]');
    // Schneller, damit die Nacht im Test nicht Minuten dauert
    await lesen(() => { Glutnacht.App.A.tempo = 10; });
    let karten = 0, geladen = false, w = 0; const start = Date.now();
    for (;;) {
      const f = await lesen(() => Glutnacht.App.A.fenster);
      if (f === 'ende') break;
      assert.ok(Date.now() - start < 120000, 'Nacht endet nicht');
      if (f === 'karten') {
        assert.equal(await p.locator('.karte').count(), 3); await p.waitForTimeout(380); await tippen(`[data-tat="karte:${karten++ % 3}"]`); continue;
      }
      if (f === 'entdeckung') { await p.waitForTimeout(380); await tippen('[data-tat=weiter]'); continue; }
      if (karten === 3 && !geladen) {
        // Mitten in der Nacht neu laden: sie geht genau dort weiter
        geladen = true; await lesen(() => Glutnacht.App.pausieren()); const vor = await lesen(() => [Glutnacht.App.A.stand.nacht.zeit, Glutnacht.App.A.stand.nacht.besiegt]);
        await p.reload(); await p.waitForFunction(() => Glutnacht.Leinwand.bereit()); await tippen('[data-tat=fortsetzen]');
        const nach = await lesen(() => [Glutnacht.App.A.stand.nacht.zeit, Glutnacht.App.A.stand.nacht.besiegt]); assert.ok(nach[0] >= vor[0] && nach[0] < vor[0] + 60 && nach[1] >= vor[1]);
        await lesen(() => { Glutnacht.App.A.tempo = 10; }); continue;
      }
      // Blindes Wischen endet manchmal sehr früh und findet nicht immer Gold. Bis zur vierten Karte bleibt sie darum gesund
      // und hat etwas Gold, danach gilt es.
      if (karten < 4) await lesen(() => { const N = Glutnacht.App.A.stand.nacht; N.leben = N.W.leben; N.gold = Math.max(N.gold, 5); });
      w += 0.9; await finger.wischen(214, 640, 214 + Math.cos(w) * 130, 640 + Math.sin(w) * 130, 160);
    }
    assert.ok(karten >= 3, 'Karten: ' + karten); assert.ok(geladen);
    assert.ok(await lesen(() => Glutnacht.App.A.stand.nacht.besiegt) > 20);
    await p.waitForTimeout(400); await tippen('[data-tat=abschluss]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht), null);
    const P = await lesen(() => Glutnacht.App.A.stand.profil); assert.equal(P.bilanz.naechte, 1); assert.ok(P.gold >= 5, 'Gold ' + P.gold); assert.match(await p.textContent('#lager .stufe'), /Nacht 2/);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Fenster entdecken: hinlaufen, Wächter besiegen, der Weg erscheint, dann geht der Aufstieg vor sich', { timeout: 60000 }, async () => {
  const st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const N = st.nacht; Object.assign(N.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 });
  N.raenge.feuerball = 3; G.Nacht.werteNeu(st); N.orte = [{ art: 'fenster', x: 520, y: 0, segen: '', von: 'feuerball', birgt: 'feuerwalze', waechter: 0, rest: 1, ganz: false, nah: false }];
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForTimeout(200); await finger.runter(214, 640); await finger.zu(300, 640, 8);
    await p.waitForFunction(() => /Öffnet sich, sobald Feuerball Rang 4 hat/.test(document.querySelector('#ansage').textContent), null, { timeout: 15000 }); await lesen(() => { const A = Glutnacht.App.A; A.stand.nacht.raenge.feuerball = 4; Glutnacht.Nacht.werteNeu(A.stand); });
    await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.gegner.some(e => e.waechter), null, { timeout: 15000 }); assert.match(await p.textContent('#ansage'), /Wächter/);
    await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.erf = Glutnacht.Nacht.bedarf(1); S.gegner.find(e => e.waechter).leben = -1; });
    // Solange der Wächter zerspringt, steht die Nacht still: kein Fenster, keine Pause, kein Schaden
    await p.waitForFunction(() => Glutnacht.App.A.fund); const halt = await lesen(() => { const { A, pausieren } = Glutnacht.App; pausieren(); return [A.fenster, A.stand.nacht.zeit, A.stand.nacht.leben]; }); assert.equal(halt[0], null, 'erst zerspringt der Wächter');
    await p.waitForTimeout(500); assert.deepEqual(await lesen(() => [Glutnacht.App.A.stand.nacht.zeit, Glutnacht.App.A.stand.nacht.leben]), halt.slice(1));
    await p.waitForSelector('.entdeckung'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.zeit), halt[1]); assert.match(await p.textContent('.entdeckung'), /Neue Evolution entdeckt.*Feuerwalze.*entwickelt sich sofort.*für immer/s);
    assert.ok(await lesen(() => JSON.parse(localStorage.getItem('glutnacht.stand')).profil.wege.feuerwalze), 'gleich gesichert');
    await finger.hoch(); assert.equal(await lesen(() => Glutnacht.App.A.fenster), 'entdeckung', 'Loslassen schließt nichts');
    await p.waitForTimeout(400); await tippen('[data-tat=weiter]'); await p.waitForSelector('.karte'); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]');
    assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.wege.feuerball), 'feuerwalze'); await lesen(() => Glutnacht.App.TATEN.aufgeben()); assert.match(await p.textContent('.voll.ende'), /Entdeckt: Feuerwalze/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Zweite Evolution am Fenster: wechseln oder behalten und eine Truhe nehmen', { timeout: 60000 }, async () => {
  const st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const N = st.nacht; Object.assign(N.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 });
  Object.assign(N, { raenge: { feuerball: 6 }, wege: { feuerball: 'feuerwalze' }, linsen: { feuerball: ['bannlinse'] } }); st.profil.wege.feuerwalze = true; G.Nacht.werteNeu(st);
  N.orte = [{ art: 'fenster', x: 260, y: 0, segen: '', von: 'feuerball', birgt: 'sternenfall', waechter: 0, rest: 1, ganz: false, nah: false }];
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s, nacht = () => lesen(() => { const S = Glutnacht.App.A.stand.nacht; return [S.wege.feuerball, S.raenge.feuerball, S.orte.filter(o => o.art === 'truhe').length, Glutnacht.App.A.fenster]; });
  try {
    for (const [tat, soll] of [['wechseln', ['sternenfall', 6, 0, null]], ['behalten', ['feuerwalze', 6, 1, null]]]) {
      await p.evaluate(t => { const App = Glutnacht.App; App.A.stand = Glutnacht.Stand.lesen(t, 1).stand; App.TATEN.insLager(); }, G.Stand.schreiben(st));
      await tippen('[data-tat=fortsetzen]'); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.gegner.some(e => e.waechter), null, { timeout: 15000 }); await lesen(() => { Glutnacht.App.A.stand.nacht.gegner.find(e => e.waechter).leben = -1; });
      await p.waitForSelector('.entdeckung'); assert.match(await p.textContent('.entdeckung'), /Jetzt.*Feuerwalze.*Neu.*Sternenfall.*Bannlinse wird:.*Rang 6 und seine Linsen.*Behalten \+ Truhe.*Wechseln/s); assert.equal(await p.locator('.entdeckung [data-tat=weiter]').count(), 0);
      await p.waitForTimeout(400); await tippen(`[data-tat=${tat}]`); assert.deepEqual(await nacht(), soll, tat); assert.equal(await lesen(() => Glutnacht.App.A.protokoll.e.at(-1)[1]), tat === 'wechseln' ? 'gewechselt' : 'behalten');
    }
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Ein Anführer wird angekündigt, und die Ansage wartet, solange eine Auswahl offen ist', { timeout: 40000 }, async () => {
  const st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const N = st.nacht; st.profil.bilanz.naechte = 1; N.zeit = 60 * G.Nacht.SCHRITTE - 5; Object.assign(N.regie, { naechste: 1e4, schrein: 1e4, i: 0, fenster: 1 });
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s, an = () => lesen(() => document.querySelector('#ansage').classList.contains('an'));
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForFunction(() => /^Ein (flinker|dorniger|eisiger) Anführer naht$/.test(document.querySelector('#ansage').textContent)); assert.ok(await lesen(() => { const S = Glutnacht.App.A.stand.nacht, e = S.gegner.find(e => e.elite); S.schon = 1e4; return { flink: 'flinker', dornig: 'dorniger', eisig: 'eisiger' }[e.elite] === document.querySelector('#ansage').textContent.split(' ')[1]; }));
    await lesen(() => Glutnacht.App.pausieren()); assert.equal(await p.locator('#ansage').isVisible(), false); await p.waitForTimeout(3600); assert.ok(await an(), 'wartet'); await tippen('[data-tat=weiter]'); assert.ok(await p.locator('#ansage').isVisible());
    await p.waitForFunction(() => !document.querySelector('#ansage').classList.contains('an'), null, { timeout: 6000 }); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Zugeschlossenes Fenster: Hinweis und Truhe, wenn beide Evolutionen des Zaubers bekannt sind', { timeout: 60000 }, async () => {
  const st = G.Stand.neu(3); st.profil.wege.feuerwalze = st.profil.wege.sternenfall = true; G.Nacht.neu(st, 4, 'feuerball'); const N = st.nacht; Object.assign(N.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 });
  N.orte = [{ art: 'fenster', x: 420, y: 0, segen: '', von: 'feuerball', birgt: '', waechter: 0, rest: 1, ganz: false, nah: false }];
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForTimeout(200); await finger.runter(214, 640); await finger.zu(300, 640, 8); await p.waitForFunction(() => /Von Feuerball kennst du schon beide Evolutionen/.test(document.querySelector('#ansage').textContent), null, { timeout: 15000 }); await finger.hoch();
    assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.orte.filter(o => o.art === 'truhe').length), 1); assert.deepEqual(s.fehler, []);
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
    await tippen('[data-tat=los]'); await tippen('[data-tat="beginn:geisterklinge"]'); await p.waitForFunction(() => Glutnacht.App.A.stand.nacht && Glutnacht.App.A.stand.nacht.zeit > 5); assert.equal(await p.locator('#anzeige.fort').count(), 0); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Der letzte Kampf: Sieg, Morgen, nächste Nacht wird frei', { timeout: 120000 }, async () => {
  // Starke Zauberin kurz vor Mitternacht ihrer ersten Nacht
  const st = G.Stand.neu(3), P = st.profil; for (const id of G.Talente.LISTE) if (id !== 'fluch') P.talente[id] = G.Talente.TALENTE[id].preise.length;
  G.Nacht.neu(st, 4); Object.assign(st.nacht, { raenge: { feuerball: 8, kettenblitz: 8, geisterklinge: 8, frostwelle: 8 }, wege: { feuerball: 'sternenfall', kettenblitz: 'donnerkeil' }, wandel: { feuerball: 'sonnensturz' }, linsen: { feuerball: ['sammellinse'] } }); G.Nacht.werteNeu(st); st.nacht.zeit = 30 * 597; st.nacht.regie.i = G.Nacht.REGIE.length - 2;
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]'); await lesen(() => { Glutnacht.App.A.tempo = 6; setInterval(() => { const N = Glutnacht.App.A.stand.nacht; if (N && N.phase === 'lauf') N.leben = N.W.leben; }, 10); });   // hier geht es um den Ablauf, nicht ums Überleben
    let w = 0, balken = false; const start = Date.now();
    for (;;) {
      const f = await lesen(() => Glutnacht.App.A.fenster); if (f === 'ende') break; assert.ok(Date.now() - start < 90000, 'Kampf endet nicht');
      if (f === 'karten') { await p.waitForTimeout(380); await tippen('[data-tat="karte:0"]'); continue; }
      balken = balken || await p.locator('#h-gegner').isVisible(); w += 0.7; await finger.wischen(214, 640, 214 + Math.cos(w) * 130, 640 + Math.sin(w) * 130, 120);
    }
    assert.ok(balken, 'Lebensbalken war zu sehen'); assert.match(await p.textContent('.ende h2'), /Morgen/); assert.match(await p.textContent('.ende'), /Neu geöffnet: Mitternacht/);
    await p.waitForTimeout(400); await tippen('[data-tat=abschluss]'); await tippen('[data-tat="grad:1"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.profil.grad), 1);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Truhe und Aufstieg: Linse nehmen, Evolution wählen, der Zauber wechselt sichtbar die Gestalt', { timeout: 60000 }, async () => {
  const st = G.Stand.neu(3); st.profil.wege.mondsichel = true; st.profil.grad = st.profil.freierGrad = 1; G.Nacht.neu(st, 4, 'geisterklinge'); const N = st.nacht; N.raenge.geisterklinge = G.Zauber.SCHWELLE.weg; G.Nacht.werteNeu(st); Object.assign(N.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 }); N.orte = [{ art: 'truhe', x: 120, y: 0, segen: '' }];
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForTimeout(200); await finger.runter(214, 640); await finger.zu(300, 640); await p.waitForSelector('.karte'); await finger.hoch(); assert.match(await p.textContent('#fenster h2'), /Truhe/); assert.equal(await p.locator('.karte').count(), 3);
    await p.waitForTimeout(400); assert.equal(await p.locator('.karte:has-text("für Geisterklinge")').count(), 3, 'nur Linsen'); await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.wahl = ['bannlinse:geisterklinge', '*gold', '*sog']; Glutnacht.App.zeigen(); }); const plaetze = () => lesen(() => [...document.querySelectorAll('.mitlinse')].map(k => [k.querySelectorAll('.bild .drin img').length, k.querySelectorAll('.bild .drin i').length].join())); assert.deepEqual(await plaetze(), ['0,2'], 'zwei leere Plätze'); await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht; S.linsen.geisterklinge = ['strudellinse']; Glutnacht.App.zeigen(); }); assert.deepEqual(await plaetze(), ['1,1'], 'einer ist schon gefüllt'); await lesen(() => { Glutnacht.App.A.stand.nacht.linsen = {}; Glutnacht.App.zeigen(); }); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]'); await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.erf = Glutnacht.Nacht.bedarf(S.stufe); });
    await p.waitForSelector('.karte:has-text("Mondsichel")'); assert.match(await p.textContent('#fenster h2'), /Aufstieg/); await p.waitForTimeout(400); await tippen('.karte:has-text("Mondsichel")'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.W.zauber.geisterklinge.form), 'mondsichel'); assert.match(await p.textContent('#ansage'), /Mondsichel/); assert.equal(await lesen(() => Glutnacht.App.A.fenster), null);
    await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); assert.match(await p.textContent('.plaetze'), /Mondsichel.*Rang 4\/8.*Doppelmond.*Linse fehlt.*Mondsplitter.*Linse fehlt.*ab Rang 8/s); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Hinweise: goldener Rand für die passende Linse, Warnung in Rot, Rangschwellen und der Plan in der Pause', { timeout: 60000 }, async () => {
  const st = G.Stand.neu(3); st.profil.wege.sternenfall = st.profil.wege.donnerkeil = true; st.profil.grad = st.profil.freierGrad = 1; G.Nacht.neu(st, 4, 'feuerball');
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s, text = i => p.locator('.karte').nth(i).textContent();
  const zeigen = (mehr, wahl, aus = 'truhe') => lesen(`(A => { Object.assign(A.stand.nacht, { raenge: { feuerball: 5 }, wege: {}, wandel: {}, linsen: {}, phase: 'karten', aus: '${aus}', truhen: 1, offen: 1, wahl: ${JSON.stringify(wahl)} }, ${JSON.stringify(mehr)}); Glutnacht.Nacht.werteNeu(A.stand); A.fenster = 'karten'; A.unter = ''; Glutnacht.App.zeigen(); })(Glutnacht.App.A)`);
  try {
    await tippen('[data-tat=fortsetzen]');
    await zeigen({ linsen: { feuerball: ['zwillingslinse'] } }, ['sammellinse:feuerball', 'bannlinse:feuerball', 'sternenfall']);
    assert.match(await text(0), /Als Sternenfall später: Sonnensturz/); assert.equal(await p.locator('.karte.gut').count(), 1); assert.match(await text(1), /keine Vollendung mehr/); assert.equal(await p.locator('.karte .warnung').count(), 1); assert.match(await text(2), /Sonnensturz.*Phönixschwarm.*Feuerball entwickelt sich/s);
    await zeigen({ wege: { feuerball: 'sternenfall' } }, ['seelenlinse:feuerball', '*gold', '*sog']); assert.match(await text(0), /Schaden \d+.*Führt zu Phönixschwarm/s);
    await zeigen({ raenge: { feuerball: 7, kettenblitz: 3, weihwasser: 3 }, wege: { feuerball: 'sternenfall' }, linsen: { feuerball: ['sammellinse'] } }, ['feuerball', 'kettenblitz', 'weihwasser'], 'aufstieg');
    const knopf = () => lesen(() => { const k = document.querySelector('[data-tat=mischen]'); return [k.textContent, k.disabled]; }), vorher = await knopf();
    assert.match(vorher[0], /^Neu mischen \(\d\)$/); assert.equal(vorher[1], false);
    assert.match(await text(0), /Mit Rang 8 liegt Sonnensturz in der nächsten Truhe/); assert.match(await text(1), /Danach kann er sich entwickeln/); assert.doesNotMatch(await text(2), /entwickeln|Fenster/, 'von Weihwasser ist keine entdeckt');
    await lesen(() => { const A = Glutnacht.App.A; Object.assign(A.stand.nacht, { phase: 'lauf', wahl: null, linsen: { feuerball: ['sammellinse', 'bannlinse'] } }); Glutnacht.Nacht.werteNeu(A.stand); A.fenster = 'pause'; A.unter = 'zauber'; Glutnacht.App.zeigen(); });
    const l = await p.locator('.platz').allTextContents(); assert.match(l[0], /Bannlinse: Schaden.*Sonnensturz.*Linse steckt.*Phönixschwarm.*heute nicht mehr.*Ab Rang 8 liegt Sonnensturz/s); assert.match(l[1], /Rang 3\/4.*Donnerkeil.*Unentdeckt.*Mit Rang 4 liegt seine Evolution beim Aufstieg bereit/s); assert.match(l[2], /zerbrochenen Fenstern/);
    await zeigen({ raenge: { feuerball: 4, weihwasser: 4 } }, ['*gold', '*heilung', '*sog'], 'aufstieg'); assert.match(await p.textContent('.einleitung'), /Höher geht es heute nicht. Dafür fehlen noch Evolutionen/);
    await zeigen({ raenge: { lichtstrahl: 4, frostwelle: 4, weihwasser: 4, geisterklinge: 4 } }, ['*heilung', '*gold', '*sog'], 'aufstieg'); assert.deepEqual(await knopf(), ['Keine anderen Karten', true]);
    // Im Zwielicht ist von Vollendungen auf keiner Karte die Rede
    await zeigen({ grad: 0, linsen: { feuerball: ['zwillingslinse'] } }, ['sammellinse:feuerball', 'bannlinse:feuerball', 'sternenfall']); assert.equal(await p.locator('.karte.gut, .karte .warnung, .karte .paare').count(), 0);
    await lesen(() => { const A = Glutnacht.App.A; Object.assign(A.stand.nacht, { phase: 'lauf', wahl: null }); A.fenster = 'pause'; A.unter = 'zauber'; Glutnacht.App.zeigen(); }); assert.match(await p.textContent('.platz'), /Sternenfall.*Vollendungen gibt es ab Mitternacht/s); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Jede Gestalt lässt sich zeichnen, auch mit allen Wirkungen im Feld', { timeout: 120000 }, async () => {
  const st = G.Stand.neu(3); G.Nacht.neu(st, 4); const s = await starten({ stand: G.Stand.schreiben(st) }), { tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]');
    const aus = await lesen(() => {
      const { Nacht: N, Zauber: Z, Leinwand: L, App } = Glutnacht, A = App.A, S = A.stand.nacht, aus = {}; A.fenster = 'pause';   // hier läuft die Zeit nur im Test
      for (const form in Z.FORMEN) {
        const F = Z.FORMEN[form], id = Z.grundzauber(form), arten = new Set();
        Object.assign(S, { raenge: { [id]: 6 }, wege: F.weg ? { [id]: F.weg } : F.von ? { [id]: form } : {}, wandel: F.weg ? { [id]: form } : {}, linsen: { [id]: F.weg ? [F.linse] : F.von ? ['seelenlinse', 'bannlinse'] : ['strudellinse', 'bannlinse'] }, seelen: {}, takt: {}, folge: {}, wirkungen: [], gegner: [], schadenNach: {}, phase: 'lauf', panzer: 0, schon: 0 }); Object.assign(S.regie, { naechste: 1e4, i: 99, schrein: 1e4, fenster: 1 }); N.werteNeu(A.stand);
        for (let i = 0; i < 16; i++) Object.assign(N.gegnerNeu(S, 'daemon', S.x + Math.cos(i) * (60 + i * 12), S.y + Math.sin(i) * (60 + i * 12)), { leben: 1e6, voll: 1e6, v: 30, s: 1 });
        for (let i = 0; i < 260; i++) { S.leben = S.W.leben; S.erf = 0; S.stufe = 900; /* kein Aufstieg, der hielte die Zeit an */ if (i > 60 && i % 30 === 0 && i < 250) S.gegner[0].leben = 0; for (const e of N.schritt(A.stand, { x: 1, y: 0 })) { L.ereignis(e, S, A.stand.optionen); arten.add('Ereignis ' + e.a); } for (const p of S.wirkungen) arten.add(p.art); if (i % 3 === 0) L.malen(A.stand, 0.5, 1 / 30); }
        aus[form] = { arten: [...arten], schaden: S.schadenNach[id] || 0 };
      }
      return aus;
    });
    for (const f in G.Zauber.FORMEN) assert.ok(aus[f].arten.length && aus[f].schaden > 0, f + ' ' + JSON.stringify(aus[f])); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Bilder je Sekunde: gezählt und am Ende gezeigt, „Akku sparen“ halbiert sie, die Nacht läuft gleich schnell', { timeout: 60000 }, async () => {
  const s = await starten(), { p, tippen, lesen } = s;
  // Zählt in zwei Sekunden, wie oft gemalt wird und wie weit die Nacht kommt
  const zaehlen = () => lesen(() => new Promise(ja => { const L = Glutnacht.Leinwand, alt = L.malen, S = Glutnacht.App.A.stand.nacht, von = S.zeit, t = performance.now(); let n = 0; L.malen = (...a) => { n++; alt(...a); }; setTimeout(() => { L.malen = alt; const d = (performance.now() - t) / 1000; ja({ bilder: n / d, schritte: (S.zeit - von) / d }); }, 2000); }));
  try {
    await tippen('[data-tat=los]'); await tippen('[data-tat="beginn:feuerball"]'); await p.waitForTimeout(1500); const voll = await zaehlen(); await lesen(() => { Glutnacht.App.A.stand.optionen.akku = true; }); const spar = await zaehlen();
    assert.ok(spar.bilder <= 31.5, 'höchstens 30: ' + JSON.stringify(spar)); if (voll.bilder > 50) assert.ok(spar.bilder > 20, JSON.stringify([voll, spar])); assert.ok(Math.abs(spar.schritte - 30) < 4, 'gleiches Tempo: ' + JSON.stringify([voll, spar]));
    await tippen('[data-tat=pause]'); await tippen('[data-tat=insLager]'); await tippen('[data-tat="frage:aufgeben"]'); await tippen('[data-tat=aufgeben]'); assert.match(await p.textContent('.welche small'), /^\d+ Bilder\/s, langsamste Sekunde \d+ bei \d+ Gegnern · Akku sparen/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Pfeile: von mehreren Truhen wird nur die nächste gezeigt, dazu Schrein und offene Fenster', { timeout: 40000 }, async () => {
  const s = await starten();
  try {
    assert.deepEqual(await s.lesen(() => { const o = (art, x, ganz) => ({ art, x, y: 0, ganz }); return Glutnacht.Leinwand.gezeigt({ x: 100, y: 0, orte: [o('truhe', 900), o('fenster', 2000, false), o('truhe', -500), o('schrein', 700), o('truhe', 3000), o('fenster', -2000, true)] }).map(z => z.art + z.x); }), ['fenster2000', 'truhe-500', 'schrein700']);
    assert.deepEqual(await s.lesen(() => Glutnacht.Leinwand.gezeigt({ x: 0, y: 0, orte: [] })), []); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Ebenen: Truhe, Schrein, Trank, Sog und Sammelstein liegen über der Menge, aber unter Anführern, Wächtern und dem Endgegner', { timeout: 40000 }, async () => {
  const s = await starten();
  try {
    const l = await s.lesen(() => {
      const G = Glutnacht, L = G.Leinwand, st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const S = st.nacht, c = document.querySelector('canvas'), aus = {}; S.zeit = 9000;
      const bild = (ding, wer) => { L.leeren(); S.orte = []; S.funde = []; S.gegner = []; S.feind = []; S.wirkungen = []; S.endgegner = 0;
        if (ding === 'glut') S.funde = [{ art: 'glut', x: 100, y: -90, ax: 100, ay: -90, n: 700, rot: true, zu: 0 }]; else if (ding === 'trank' || ding === 'sog') S.funde = [{ art: ding, x: 100, y: -90, ax: 100, ay: -90, n: 1, zu: 0 }]; else S.orte = [{ art: ding, x: 100, y: -80, segen: ding === 'schrein' ? 'eile' : '' }];
        if (wer) { const e = G.Nacht.gegnerNeu(S, wer === 'engel' ? 'engel' : 'daemon', 100, -88, wer === 'anfuehrer' ? 'eisig' : undefined); Object.assign(e, { x: 100, y: -88, ax: 100, ay: -88, seit: 0 }); }
        L.malen(st, 1, 0);
        const k = c.width / G.Nacht.BREITE, Y = Math.round(L.MITTE * c.height - 90 * k), X = Math.round(c.width / 2 + 100 * k); return [...c.getContext('2d').getImageData(X - 3, Y - 3, 6, 6).data]; }, weit = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
      for (const ding of ['truhe', 'schrein', 'glut', 'trank', 'sog']) { const leer = bild(ding); aus[ding] = ['menge', 'anfuehrer', 'engel'].map(w => weit(bild(ding, w), leer)); } return aus;
    });
    for (const ding in l) assert.deepEqual(l[ding].map(d => d < 3), [true, false, false], ding + ' ' + l[ding] + ': gleich zu sehen hinter Menge, Anführer, Endgegner'); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Zeichen am Rand liegen nie unter der Anzeige, auch mit Kameraaussparung, Segen und Endgegner', { timeout: 40000 }, async () => {
  for (const [breite, hoehe, oben] of [[428, 926, 68], [375, 667, 14]]) {
    const s = await starten(); try {
      await s.p.setViewportSize({ width: breite, height: hoehe }); await s.p.addStyleTag({ content: `:root{--oben:${oben}px!important}` }); await s.p.waitForTimeout(400);
      for (const voll of [false, true]) {
        await s.lesen(voll => { const G = Glutnacht, A = G.App.A; if (!A.stand.nacht) G.Nacht.neu(A.stand, 4, 'feuerball'); const S = A.stand.nacht; S.schon = 1e4; Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 }); A.ansicht = 'nacht'; A.fenster = null;
          if (voll) { for (const x of Object.keys(G.Nacht.SEGEN)) S.segen[x] = 30; const e = G.Nacht.gegnerNeu(S, 'daemon', 900, 0); e.v = 0; e.leben = e.voll = 1e9; S.endgegner = e.nr; } G.App.zeigen(); }, voll);
        await s.p.waitForTimeout(1500);
        const drunter = await s.lesen(() => { const L = Glutnacht.Leinwand, w = innerWidth, h = innerHeight, l = [], teile = [...document.querySelectorAll('#anzeige .links, #anzeige .rechts, #anzeige #h-zeit, #anzeige #h-gegner, #anzeige #h-segen')].filter(e => e.offsetHeight).map(e => [e.id || e.className, e.getBoundingClientRect()]); if (teile.length < 3) l.push('Anzeige fehlt'); const [b, g] = ['h-gegner', 'h-segen'].map(n => (teile.find(t => t[0] === n) || [])[1]); if (b && g && g.top < b.bottom) l.push('Segen über dem Lebensbalken');
          for (let i = 0; i < 360; i++) { const a = i / 57.3, p = L.randplatz(w / 2 + Math.cos(a) * 3000, h * 0.52 + Math.sin(a) * 3000); if (!p) { l.push('kein Zeichen ' + i); continue; } if (p[0] < 35 || p[0] > w - 35 || p[1] > h - 35) l.push('draußen ' + i);
            for (const [n, r] of teile) if (Math.hypot(p[0] - Math.max(r.left, Math.min(r.right, p[0])), p[1] - Math.max(r.top, Math.min(r.bottom, p[1]))) < 36) l.push(n + ' ' + i); } return l; });
        assert.deepEqual(drunter, [], `${breite} × ${hoehe}, ${voll ? 'mit' : 'ohne'} Segen und Endgegner`);
      }
      assert.deepEqual(s.fehler, []);
    } finally { await s.ende(); }
  }
});

test('Die rote Spur zeigt genau, wohin ein Anführer springt, auch wenn er ausgekühlt ist', { timeout: 40000 }, async () => {
  const s = await starten();
  try {
    const l = await s.lesen(() => [0, 9].map(lang => {
      const G = Glutnacht, st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const S = st.nacht; S.takt.feuerball = 1e4; Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 }); S.schon = 1e4;
      const e = G.Nacht.gegnerNeu(S, 'vampir', 150, -110, 'eisig'); Object.assign(e, { t: 9, leben: 1e6, voll: 1e6, lang }); let schritte = 0, gewarnt = 0, bahn = null, von = null;
      const vorher = G.Leinwand.sprungbahn(S, e); while (e.z !== 2 && schritte++ < 99) { G.Nacht.schritt(st, { x: 0, y: 0 }); if (e.z === 1) { gewarnt++; bahn = G.Leinwand.sprungbahn(S, e); von = [e.x, e.y]; } }
      S.x = S.ax = 400; S.y = S.ay = 300;   // die Zauberin ist längst woanders, der Sprung geht trotzdem geradeaus
      while (e.z === 2) G.Nacht.schritt(st, { x: 0, y: 0 });
      return { vorher, gewarnt, daneben: Math.hypot(von[0] + Math.cos(bahn[0]) * bahn[1] - e.x, von[1] + Math.sin(bahn[0]) * bahn[1] - e.y), danach: G.Leinwand.sprungbahn(S, e) };
    }));
    for (const x of l) { assert.equal(x.vorher, null); assert.equal(x.danach, null); assert.ok(x.gewarnt >= 15, 'eine halbe Sekunde Warnung: ' + x.gewarnt); assert.ok(x.daneben < 22, 'daneben ' + x.daneben); }
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
