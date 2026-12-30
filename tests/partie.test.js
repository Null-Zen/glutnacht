// Eine ganze Nacht mit dem Finger, vom ersten Start bis zurück ins Lager
const test = require('node:test'), assert = require('node:assert/strict');
const { starten } = require('./browser');
const { G } = require('./hilfe');

test('Erste Nacht komplett: gleich mit dem Feuerball hinein, wischen, Karten, Pause, Ende, eine Scherbe einsetzen, zweite Nacht', { timeout: 170000 }, async () => {
  const s = await starten(), { p, finger, tippen, lesen } = s;
  try {
    await tippen('[data-tat=los]'); assert.deepEqual(await lesen(() => [Glutnacht.App.A.fenster, Glutnacht.App.A.stand.nacht.raenge]), [null, { feuerball: 1 }], 'die erste Nacht fragt nichts');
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
      if (!geladen) await lesen(() => { const N = Glutnacht.App.A.stand.nacht; N.leben = N.W.leben; N.schon = 6; N.gold = Math.max(N.gold, 5); });
      // Eine Phase soll sie überstehen, sonst gäbe es keine Scherbe
      else await lesen(() => { const N = Glutnacht.App.A.stand.nacht; if (!N.scherben) { N.leben = N.W.leben; N.schon = 6; } });   // geschützt: mit zehnfachem Tempo fiele sie zwischen zwei Blicken
      w += 0.9; await finger.wischen(214, 640, 214 + Math.cos(w) * 130, 640 + Math.sin(w) * 130, 160);
    }
    assert.ok(karten >= 3, 'Karten: ' + karten); assert.ok(geladen);
    assert.ok(await lesen(() => Glutnacht.App.A.stand.nacht.besiegt) > 20);
    await p.waitForTimeout(400); await tippen('[data-tat=abschluss]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht), null);
    const P = await lesen(() => Glutnacht.App.A.stand.profil); assert.equal(P.bilanz.naechte, 1); assert.ok(P.gold >= 5, 'Gold ' + P.gold); 
    // Mit Scherben geht es gleich zum großen Fenster. Die erste steckt schon darin und bringt die Frostwelle, danach wählt man, woran es weitergeht
    assert.equal(P.scherben.da[0], 1); assert.equal(await lesen(() => Glutnacht.Fortschritt.istOffen(Glutnacht.App.A.stand.profil, 'frostwelle')), true, 'die erste Scherbe bringt die Frostwelle'); assert.match(await p.textContent('#lager .lage'), /Woran baust du/); assert.match(await p.textContent('#lager .scheibe'), /Frostwelle.*frei/s);
    const bahn = await lesen(() => Glutnacht.Fortschritt.waehlbar(Glutnacht.App.A.stand.profil)); assert.deepEqual(bahn, [0, 1]); const neben = G.Fortschritt.FENSTER[1][0][0]; await tippen(`.gross [data-tat="scheibe:${neben}"]`); await tippen('[data-tat="bauen:1"]'); assert.deepEqual(await lesen(() => [Glutnacht.App.A.stand.profil.scherben.bahn, Glutnacht.App.A.stand.profil.scherben.hand]), [1, 0]); assert.match(await p.textContent('#lager .scheibe'), /Daran baust du gerade/);
    // Die zweite Nacht lässt wählen, auch das Neue
    await tippen('[data-tat="reiter:nacht"]'); assert.match(await p.textContent('#lager .stufe'), /Nacht 2/); await tippen('[data-tat=los]'); await p.waitForSelector('[data-tat="beginn:frostwelle"]'); assert.ok(await p.locator('.karte').count() >= 5); await tippen('[data-tat="beginn:frostwelle"]'); assert.deepEqual(await lesen(() => Glutnacht.App.A.stand.nacht.raenge), { frostwelle: 1 });
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
