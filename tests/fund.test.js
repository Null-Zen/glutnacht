// Ringe links und rechts vergleichen, Fundmeldung antippen
const test = require('node:test'), assert = require('node:assert/strict');
const { starten } = require('./browser'), { G } = require('./hilfe');
const ring = (nr, wert) => ({ nr, basis: 'ring', guete: 1, stufe: 5, name: 'Ring ' + nr, werte: [['leben', wert]] });

test('Ring: Vergleich umschalten, angelegt wird die gewählte Seite', async () => {
  const st = G.Stand.neu(1), P = st.profil; P.angelegt = { ring1: ring(1, 10), ring2: Object.assign(ring(2, 30), { werte: [['leben', 30], ['krit', 0.05]] }) }; P.rucksack = [ring(3, 20)]; P.naechste = 4;
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  try {
    await tippen('[data-tat="reiter:ausruestung"]'); await tippen('[data-tat="ding:3"]');
    assert.match(await p.textContent('.vergleich'), /Statt Ring 1:.*\+10/); assert.equal(await p.locator('.blatt [data-tat^="anlegen:"]').count(), 1);
    const oben = async () => Math.round((await p.locator('.seiten').boundingBox()).y); await p.waitForTimeout(300); const vorher = await oben();
    await tippen('[data-tat="seite:ring2"]'); assert.match(await p.textContent('.vergleich'), /Statt Ring 2:.*[−-]10/);
    assert.equal(await oben(), vorher, 'der Schalter bleibt stehen');
    await tippen('[data-tat="seite:ring1"]'); assert.match(await p.textContent('.vergleich'), /Statt Ring 1:/);
    await tippen('[data-tat="seite:ring2"]'); await tippen('.blatt [data-tat^="anlegen:"]');
    let A = await lesen(() => Glutnacht.App.A.stand.profil); assert.equal(A.angelegt.ring2.nr, 3); assert.equal(A.angelegt.ring1.nr, 1); assert.equal(A.rucksack[0].nr, 2);
    // Eine Hand frei: Sie ist vorgewählt, die andere lässt sich trotzdem vergleichen
    await lesen(() => { Glutnacht.Heldin.ablegen(Glutnacht.App.A.stand.profil, 'ring1'); Glutnacht.App.zeigen(); }); await tippen('[data-tat="ding:2"]');
    assert.match(await p.textContent('.vergleich'), /noch frei/); assert.match(await p.textContent('.seiten [aria-pressed]'), /Links \(frei\)/); await tippen('[data-tat="seite:ring2"]'); assert.match(await p.textContent('.vergleich'), /Statt Ring 3/);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Tipp auf die Fundmeldung öffnet die Ausrüstung, Ziehen darüber steuert weiter', async () => {
  const st = G.Stand.neu(2); st.profil.raenge = { funken: 1 }; st.profil.punkte = 0; G.Nacht.neu(st, 3);
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  const fund = async () => { await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.leben = S.W.leben; S.gegner.length = 0; S.funde.push({ art: 'ding', x: S.x, y: S.y, ding: Glutnacht.Beute.erzeugen(Glutnacht.App.A.stand.profil, 5, 0) }); }); await p.waitForSelector('.meldung.fund'); await p.waitForTimeout(400); const r = await p.locator('.meldung.fund').last().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  try {
    await tippen('[data-tat=fortsetzen]'); let [x, y] = await fund();
    const vor = await lesen(() => Glutnacht.App.A.stand.nacht.x); await finger.ziehen(x, y, x + 100, y, 14);
    assert.equal(await lesen(() => Glutnacht.App.A.fenster), null, 'Ziehen öffnet nichts'); assert.ok(await lesen(() => Glutnacht.App.A.stand.nacht.x) > vor + 15);
    [x, y] = await fund(); await p.touchscreen.tap(x, y); await p.waitForSelector('.voll .puppe'); await p.waitForTimeout(400);
    assert.equal(await lesen(() => Glutnacht.App.A.blatt), null, 'der Tipp trifft nichts dahinter'); assert.equal(await p.locator('.zelle.frisch').count(), 1);
    const z = await lesen(() => Glutnacht.App.A.stand.nacht.zeit); await tippen('.zelle.frisch'); await tippen('.blatt [data-tat^="anlegen:"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.zeit), z);
    await tippen('[data-tat=weiter]'); await p.waitForFunction(z => Glutnacht.App.A.stand.nacht.zeit > z, z);
    // Über das Pausemenü bleibt es beim Knopf „Zurück“
    await tippen('[data-tat=pause]'); await tippen('[data-tat="unter:ausruestung"]'); assert.equal(await p.locator('.voll [data-tat=weiter]').count(), 0);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Aufstieg: Die Auswahl überdeckt Fundmeldungen, danach sind sie wieder da', async () => {
  const st = G.Stand.neu(2); st.profil.raenge = { funken: 1 }; st.profil.punkte = 0; G.Nacht.neu(st, 3);
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  // Was liegt in der Mitte der Meldung obenauf? Meldungen sind für den Finger durchlässig, deshalb hier kurz greifbar
  const oben = () => lesen(() => { const m = document.querySelector('.meldung.fund'), r = m.getBoundingClientRect(); m.style.pointerEvents = 'auto'; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); m.style.pointerEvents = ''; return m.contains(e) ? 'fund' : e.closest('.tafel') ? 'auswahl' : e.id; });
  try {
    await tippen('[data-tat=fortsetzen]');
    await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.leben = S.W.leben; S.gegner.length = 0; S.funde.push({ art: 'ding', x: S.x, y: S.y, ding: Glutnacht.Beute.erzeugen(Glutnacht.App.A.stand.profil, 5, 0) }); });
    await p.waitForSelector('.meldung.fund'); await p.waitForTimeout(300); assert.equal(await oben(), 'fund');
    await lesen(() => { const S = Glutnacht.App.A.stand.nacht; S.erf = Glutnacht.Nacht.bedarf(S.stufe); }); await p.waitForSelector('.karte'); await p.waitForTimeout(400);
    assert.equal(await oben(), 'auswahl'); if (process.env.BILD) await p.screenshot({ path: process.env.BILD });
    await p.waitForTimeout(4600); assert.equal(await p.locator('.meldung.fund').count(), 1, 'ihre Zeit steht still');
    await tippen('[data-tat="karte:0"]'); await p.waitForFunction(() => !Glutnacht.App.A.fenster); assert.equal(await oben(), 'fund');
    await p.waitForFunction(() => !document.querySelector('.meldung.fund'), null, { timeout: 8000 });
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
