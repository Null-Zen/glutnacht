// Eine ganze Nacht mit dem Finger, vom ersten Start bis zurück ins Lager
const test = require('node:test'), assert = require('node:assert/strict');
const { starten } = require('./browser');
const { G } = require('./hilfe');

test('Erste Nacht komplett: Zauber wählen, wischen, Karten, Pause, Ende, zurück ins Lager', { timeout: 170000 }, async () => {
  const s = await starten(), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=los]'); await p.waitForSelector('[data-tat="beginn:kettenblitz"]'); assert.equal(await p.locator('.karte').count(), 12); await tippen('[data-tat="beginn:kettenblitz"]');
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
        const n = await p.locator('.karte').count(); assert.ok(n === 3 || n === 2 && await p.locator('.karte.evo').count() === 2, 'Karten: ' + n); await p.waitForTimeout(380); await tippen(`[data-tat="karte:${karten++ % n}"]`); continue;
      }
      if (karten >= 3 && !geladen) {
        // Mitten in der Nacht neu laden: sie geht genau dort weiter
        geladen = true; await lesen(() => Glutnacht.App.pausieren()); const vor = await lesen(() => [Glutnacht.App.A.stand.nacht.zeit, Glutnacht.App.A.stand.nacht.besiegt]);
        await p.reload(); await p.waitForFunction(() => Glutnacht.Leinwand.bereit()); await tippen('[data-tat=fortsetzen]');
        const nach = await lesen(() => [Glutnacht.App.A.stand.nacht.zeit, Glutnacht.App.A.stand.nacht.besiegt]); assert.ok(nach[0] >= vor[0] && nach[0] < vor[0] + 60 && nach[1] >= vor[1]);
        await lesen(() => { Glutnacht.App.A.tempo = 10; }); continue;
      }
      // Blindes Wischen endet manchmal sehr früh und findet nicht immer Gold. Bis zur vierten Karte bleibt sie darum gesund
      // und hat etwas Gold, danach gilt es.
      if (!geladen) await lesen(() => { const N = Glutnacht.App.A.stand.nacht; N.leben = N.W.leben; N.gold = Math.max(N.gold, 5); });
      w += 0.9; await finger.wischen(214, 640, 214 + Math.cos(w) * 130, 640 + Math.sin(w) * 130, 160);
    }
    assert.ok(karten >= 3, 'Karten: ' + karten); assert.ok(geladen);
    assert.ok(await lesen(() => Glutnacht.App.A.stand.nacht.besiegt) > 20);
    await p.waitForTimeout(400); await tippen('[data-tat=abschluss]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht), null);
    const P = await lesen(() => Glutnacht.App.A.stand.profil); assert.equal(P.bilanz.naechte, 1); assert.ok(P.gold >= 5, 'Gold ' + P.gold); assert.match(await p.textContent('#lager .stufe'), /Nacht 2/);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

// Eine stille Nacht: Es kommt nichts, was der Test nicht will
const stille = (beginn, mehr = {}, entdeckt = {}) => { const st = G.Stand.neu(3); st.profil.entdeckt = entdeckt; G.Nacht.neu(st, 4, beginn); Object.assign(st.nacht, mehr); G.Nacht.werteNeu(st); Object.assign(st.nacht.regie, { naechste: 1e4, schrein: 1e4, i: 99 }); return st; };
const fensterBei = (x, y = 0) => ({ art: 'fenster', x, y, segen: '', nr: 0, element: 'feuer', birgt: '', waechter: 0, ganz: false, nah: false });

test('Fenster: hinlaufen, Wächter wecken und besiegen, Evolution wählen, der Zauber verwandelt sich, dann geht der Aufstieg vor sich', { timeout: 60000 }, async () => {
  const st = stille('feuerball', { raenge: { feuerball: 4 } }); st.nacht.orte = [fensterBei(520)]; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForTimeout(200); await finger.runter(214, 640); await finger.zu(300, 640, 8);
    await p.waitForFunction(() => /Es wartet auf einen Zauber auf Stufe 5/.test(document.querySelector('#ansage').textContent), null, { timeout: 15000 }); await lesen(() => { const A = Glutnacht.App.A; A.stand.nacht.raenge.feuerball = 5; Glutnacht.Nacht.werteNeu(A.stand); });
    await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.gegner.some(e => e.waechter), null, { timeout: 15000 }); assert.match(await p.textContent('#ansage'), /Wächter/);
    await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.erf = Glutnacht.Nacht.bedarf(1); S.gegner.find(e => e.waechter).leben = -1; });
    // Solange der Wächter zerspringt, steht die Nacht still: kein Fenster, keine Pause, kein Schaden
    await p.waitForFunction(() => Glutnacht.App.A.fund); const halt = await lesen(() => { const { A, pausieren } = Glutnacht.App; pausieren(); return [A.fenster, A.stand.nacht.zeit, A.stand.nacht.leben]; }); assert.equal(halt[0], null, 'erst zerspringt der Wächter');
    await p.waitForTimeout(500); assert.deepEqual(await lesen(() => [Glutnacht.App.A.stand.nacht.zeit, Glutnacht.App.A.stand.nacht.leben]), halt.slice(1));
    await p.waitForSelector('.aus-fenster .karte.evo'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.zeit), halt[1]); assert.equal(await p.locator('.karte.evo').count(), 2); assert.match(await p.textContent('#fenster'), /Evolution.*Feuerball entwickelt sich.*aus Feuerball.*Neu, Stufe 6/s);
    await finger.hoch(); assert.equal(await lesen(() => Glutnacht.App.A.fenster), 'karten', 'Loslassen wählt nichts');
    await p.waitForTimeout(400); await tippen('.karte:has-text("Sternenfall")'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.W.zauber.feuerball.form), 'sternenfall'); assert.match(await p.textContent('#ansage'), /Sternenfall/); assert.ok(await lesen(() => JSON.parse(localStorage.getItem('glutnacht.stand')).profil.entdeckt.sternenfall), 'gleich gesichert');
    // Solange die Rosette blüht, steht die Nacht still, erst danach kommt der Aufstieg
    const blueht = () => lesen(() => { const A = Glutnacht.App.A; return [!!A.fund, A.fenster, A.stand.nacht.zeit]; }), an = await blueht(); assert.deepEqual(an.slice(0, 2), [true, null]); await p.waitForTimeout(500); assert.deepEqual(await blueht(), an);
    await p.waitForSelector('.aus-aufstieg .karte'); assert.equal((await blueht())[2], an[2]); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]'); assert.equal(await lesen(() => Glutnacht.App.A.fenster), null); await p.waitForTimeout(900);
    await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); assert.match(await p.textContent('.plaetze'), /Sternenfall.*Stufe \d\/10/s); await lesen(() => Glutnacht.App.TATEN.aufgeben()); assert.match(await p.textContent('.voll.ende'), /Entdeckt: Sternenfall/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Zwei reife Zauber am Fenster: drei Evolutionen zur Wahl. Hat alles sich schon entwickelt, bleibt eine Truhe', { timeout: 60000 }, async () => {
  const st = stille('feuerball', { raenge: { feuerball: 5, sonnenuhr: 5 }, linse: { sonnenuhr: 'bannlinse' } }, { prisma: true, leuchtfeuer: true }); st.nacht.orte = [fensterBei(200)]; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  const besiegen = async () => { await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.gegner.some(e => e.waechter), null, { timeout: 15000 }); await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.schon = 1e4; S.gegner.find(e => e.waechter).leben = -1; }); };
  try {
    await tippen('[data-tat=fortsetzen]'); await besiegen(); await p.waitForSelector('.karte.evo'); assert.equal(await p.locator('.karte.evo').count(), 3); const text = await p.textContent('#fenster'); assert.match(text, /Welcher\?/); assert.match(text, /aus Feuerball/); assert.match(text, /aus Sonnenuhr/); assert.match(text, /Bannlinse bleibt darin/);
    await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht; Object.assign(S, { anfuehrer: 9, raenge: { feuerball: 5 }, evo: {} }); for (const id of Glutnacht.Zauber.LISTE.slice(0, 6)) { S.raenge[id] = 7; S.evo[id] = Glutnacht.Zauber.ZAUBER[id].evolutionen[0]; } delete S.evo.feuerball; S.raenge.feuerball = 5; S.wahl = ['sternenfall', 'phoenixschwarm']; Glutnacht.Nacht.werteNeu(A.stand); Glutnacht.App.zeigen(); }); await p.waitForTimeout(400); await tippen('[data-tat="karte:1"]');
    await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.wirkungen = []; S.orte.push({ art: 'fenster', x: S.x + 160, y: S.y, segen: '', nr: 1, element: 'eis', birgt: '', waechter: 0, ganz: false, nah: false }); }); await besiegen();
    await p.waitForFunction(() => Glutnacht.App.A.stand.nacht.orte.some(o => o.art === 'truhe') && !Glutnacht.App.A.fund, null, { timeout: 15000 }); assert.equal(await lesen(() => Glutnacht.App.A.fenster), null, 'keine leere Auswahl'); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Plätze: Der zweite und der dritte besiegte Anführer öffnen je einen, das Spiel sagt es an', { timeout: 40000 }, async () => {
  const st = stille('sonnenrad', { anfuehrer: 1 }); const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]');
    for (const text of [/Ein neuer Platz für einen Zauber/, /Noch ein Platz für einen Zauber/]) { await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.orte = []; S.schon = 1e4; Glutnacht.Nacht.gegnerNeu(S, 'daemon', S.x + 300, S.y, 'flink').leben = -1; }); await p.waitForFunction(t => new RegExp(t).test(document.querySelector('#ansage').textContent), text.source, { timeout: 8000 }); }
    await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); assert.match(await p.textContent('.plaetze'), /Noch 5 Plätze frei/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Ein Anführer wird angekündigt, und die Ansage wartet, solange eine Auswahl offen ist', { timeout: 40000 }, async () => {
  const st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const N = st.nacht; st.profil.bilanz.naechte = 1; N.zeit = 60 * G.Nacht.SCHRITTE - 5; Object.assign(N.regie, { naechste: 1e4, schrein: 1e4, i: 0 });
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s, an = () => lesen(() => document.querySelector('#ansage').classList.contains('an'));
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForFunction(() => /^Ein (flinker|dorniger|eisiger) Anführer naht$/.test(document.querySelector('#ansage').textContent)); assert.ok(await lesen(() => { const S = Glutnacht.App.A.stand.nacht, e = S.gegner.find(e => e.elite); S.schon = 1e4; return { flink: 'flinker', dornig: 'dorniger', eisig: 'eisiger' }[e.elite] === document.querySelector('#ansage').textContent.split(' ')[1]; }));
    await lesen(() => Glutnacht.App.pausieren()); assert.equal(await p.locator('#ansage').isVisible(), false); await p.waitForTimeout(3600); assert.ok(await an(), 'wartet'); await tippen('[data-tat=weiter]'); assert.ok(await p.locator('#ansage').isVisible());
    await p.waitForFunction(() => !document.querySelector('#ansage').classList.contains('an'), null, { timeout: 6000 }); assert.deepEqual(s.fehler, []);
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
  G.Nacht.neu(st, 4); Object.assign(st.nacht, { raenge: { feuerball: 10, kettenblitz: 10, geisterklinge: 10, frostwelle: 10 }, evo: { feuerball: 'sternenfall', kettenblitz: 'donnerkeil', geisterklinge: 'klingenmuehle', frostwelle: 'eisbruch' }, linse: { feuerball: 'sammellinse' } }); G.Nacht.werteNeu(st); st.nacht.zeit = 30 * (G.Nacht.DAUER - 63); st.nacht.regie.i = G.Nacht.REGIE.length - 2;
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

test('Truhe: Linse nehmen und später ersetzen. Die Karten sagen, was sich ändert, die Pause zeigt den Plan', { timeout: 60000 }, async () => {
  const st = stille('geisterklinge', { raenge: { geisterklinge: 4 } }, { klingensturm: true }); st.nacht.orte = [{ art: 'truhe', x: 120, y: 0, segen: '' }]; const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s, text = i => p.locator('.karte').nth(i).textContent();
  const zeigen = (mehr, wahl, aus) => lesen(`(A => { Object.assign(A.stand.nacht, { phase: 'karten', aus: '${aus}', truhen: ${aus === 'truhe' ? 1 : 0}, offen: ${aus === 'aufstieg' ? 1 : 0}, wahl: ${JSON.stringify(wahl)} }, ${JSON.stringify(mehr)}); Glutnacht.Nacht.werteNeu(A.stand); A.fenster = 'karten'; A.unter = ''; Glutnacht.App.zeigen(); })(Glutnacht.App.A)`);
  try {
    await tippen('[data-tat=fortsetzen]'); await p.waitForTimeout(200); await finger.runter(214, 640); await finger.zu(300, 640); await p.waitForSelector('.karte'); await finger.hoch(); assert.match(await p.textContent('#fenster h2'), /Truhe/); assert.equal(await p.locator('.karte.mitlinse:has-text("für Geisterklinge")').count(), 3, 'nur Linsen');
    await zeigen({}, ['bannlinse:geisterklinge', '*gold', '*sog'], 'truhe'); assert.equal(await p.locator('.karte .warnung').count(), 0); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.linse.geisterklinge), 'bannlinse'); assert.equal(await lesen(() => Glutnacht.App.A.fenster), null);
    await zeigen({}, ['zwillingslinse:geisterklinge', '*gold', '*sog'], 'truhe'); assert.match(await text(0), /Zwillingslinse.*für Geisterklinge.*Ersetzt die Bannlinse/s); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.linse.geisterklinge), 'zwillingslinse');
    // Aufstieg: Stufe mit Werten, reif, neu geweckt auf höherer Stufe
    await zeigen({ anfuehrer: 3 }, ['geisterklinge', 'sonnenrad', '*gold'], 'aufstieg'); assert.match(await text(0), /Stufe 4 → 5.*\d+ → \d+.*reif für eine Evolution/s); assert.match(await text(1), /Neu, Stufe 3.*Rund um dich/s); assert.match(await p.textContent('.einleitung'), /Noch 5 Plätze/);
    const knopf = () => lesen(() => { const k = document.querySelector('[data-tat=mischen]'); return [k.textContent, k.disabled]; }), [t, aus] = await knopf(); assert.match(t, /^Neu mischen \(\d\)$/); assert.equal(aus, false); await p.waitForTimeout(400); await tippen('[data-tat="karte:0"]');
    await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:zauber"]'); assert.match(await p.textContent('.platz'), /Geisterklinge.*Stufe 5\/5.*Zwillingslinse.*Er ist reif.*Klingensturm.*oder.*Unentdeckt/s); await tippen('.voll [data-tat="unter:"]'); await tippen('[data-tat=weiter]');
    // Alles reif und kein Platz frei: Es gibt Gaben, und mischen hilft nicht
    await zeigen({ anfuehrer: 0, linse: {}, raenge: { feuerball: 5, sonnenuhr: 5, weihwasser: 5, geisterklinge: 5 } }, ['*gold', '*heilung', '*sog'], 'aufstieg'); assert.match(await p.textContent('.einleitung'), /reif. Weiter geht es an einem Fenster/); assert.deepEqual(await knopf(), ['Keine anderen Karten', true]); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
