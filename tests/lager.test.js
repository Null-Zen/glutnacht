// Lager, Fenster, Spielstand und Darstellung auf verschiedenen Bildschirmen
const test = require('node:test'), assert = require('node:assert/strict');
const { starten, IPHONE } = require('./browser');
const { G } = require('./hilfe');
function erfahren() {
  const st = G.Stand.neu(21), P = st.profil; P.stufe = 18; P.punkte = 6; P.gold = 5000; P.freierGrad = 2; P.raenge = { funken: 7, irrlicht: 2, eisdorn: 1, frostring: 2 }; P.wege = { zunder: true };
  for (let i = 0; i < 30; i++) P.rucksack.push(G.Beute.erzeugen(P, 18, 0.4)); P.rucksack.push(G.Beute.erzeugen(P, 18, 0, { einzel: 'gewittertochter' })); P.gesehen.gewittertochter = 1;
  return st;
}
const profil = () => Glutnacht.App.A.stand.profil;

test('Lager: anlegen, verkaufen, aufräumen, lernen, vergessen, wagen, einstellen, löschen', { timeout: 60000 }, async () => {
  const s = await starten({ stand: G.Stand.schreiben(erfahren()) }), { p, tippen, lesen } = s;
  try {
    await tippen('[data-tat="reiter:ausruestung"]'); const n = (await lesen(profil)).rucksack.length;
    await tippen('.raster .zelle'); await tippen('[data-tat^="anlegen:"]'); let P = await lesen(profil); assert.equal(P.rucksack.length, n - 1); assert.equal(Object.keys(P.angelegt).length, 1);
    await tippen('.puppe [data-tat^="platz:"]'); await tippen('[data-tat^="ablegen:"]'); P = await lesen(profil); assert.equal(P.rucksack.length, n);
    await tippen('.raster .zelle'); await tippen('[data-tat^="verkaufen:"]'); let Q = await lesen(profil); assert.equal(Q.rucksack.length, n - 1); assert.ok(Q.gold > P.gold);
    // Alles Bessere anlegen, bis kein Pfeil mehr da ist
    for (let i = 0; i < 40 && await p.locator('.raster .zelle:has(.auf)').count(); i++) { await tippen('.raster .zelle:has(.auf)'); await tippen('[data-tat^="anlegen:"]'); }
    assert.equal(await p.locator('.raster .auf').count(), 0); await tippen('[data-tat="frage:aufraeumen"]'); await tippen('[data-tat=aufraeumen]'); assert.ok((await lesen(profil)).rucksack.length < n - 5);
    await tippen('[data-tat="reiter:zauber"]'); await tippen('[data-tat="zauber:sturmkugel"]'); await tippen('[data-tat="lernen:sturmkugel"]'); P = await lesen(profil); assert.equal(P.raenge.sturmkugel, 1); assert.equal(P.punkte, 5);
    await tippen('[data-tat="zauber:zunder"]'); assert.equal(await p.locator('.zauberinfo .knopf').count(), 0, 'offener Weg: nichts zu kaufen');
    await tippen('[data-tat="zauber:donner"]'); await tippen('.zauberinfo [data-tat="weg:donner"]'); Q = await lesen(profil); assert.deepEqual(Q.wege, { zunder: true, donner: true }); assert.equal(P.gold - Q.gold, G.Zauber.WEGPREISE[1]); assert.equal(await p.locator('.schloss').count(), 10); await tippen('[data-tat="zauber:funken"]');
    await tippen('[data-tat="frage:umlernen"]'); await tippen('[data-tat=umlernen]'); P = await lesen(profil); assert.deepEqual(P.raenge, {}); assert.equal(P.punkte, 18);
    // Ohne Zauber keine Nacht, sondern der Zauberbaum
    if (!(await lesen(() => Object.keys(Glutnacht.Heldin.werte(Glutnacht.App.A.stand.profil).raenge))).length) { await tippen('[data-tat="reiter:nacht"]'); await tippen('[data-tat=los]'); assert.equal(await lesen(() => Glutnacht.App.A.reiter), 'zauber'); }
    await tippen('[data-tat="reiter:haendlerin"]'); const g = (await lesen(profil)).gold; await tippen('[data-tat="wagen:ring"]'); assert.equal((await lesen(profil)).ware, 2); assert.ok((await lesen(profil)).gold < g); await tippen('.blatt [data-tat=zu]');
    await tippen('[data-tat="weg:eislanze"]'); assert.ok((await lesen(profil)).wege.eislanze); await tippen('[data-tat="zeigeweg:eislanze"]'); assert.match(await p.textContent('.zauberinfo'), /Eislanze.*offen/s); await tippen('[data-tat="reiter:haendlerin"]');
    await tippen('[data-tat="talent:regen"]'); await tippen('[data-tat="talent:regen"]'); assert.equal((await lesen(profil)).talente.regen, 2); assert.equal(await p.locator('[data-tat="talent:regen"] .an').count(), 2);
    await tippen('[data-tat="reiter:mehr"]'); await tippen('[data-tat="option:zahlen"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.optionen.zahlen), false); await tippen('[data-tat="verwerten:1"]'); await tippen('[data-tat="unter:regeln"]'); assert.match(await p.textContent('.regeln'), /Zauberbaum/); await tippen('[data-tat="unter:"]');
    await tippen('[data-tat="frage:loeschen"]'); await tippen('[data-tat=loeschen]'); P = await lesen(profil); assert.equal(P.stufe, 1); assert.equal(P.rucksack.length, 0);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Unlesbarer Spielstand: Hinweis, neuer Stand, der alte bleibt aufgehoben', async () => {
  const s = await starten({ stand: '{kaputt' });
  try { assert.match(await s.p.textContent('#meldungen'), /nicht lesbar/); assert.equal((await s.lesen(profil)).stufe, 1); assert.equal(await s.lesen(() => localStorage.getItem('glutnacht.alt')), '{kaputt'); } finally { await s.ende(); }
});

test('Fehler in der Nacht beendet nur die Nacht', async () => {
  const st = erfahren(); G.Nacht.neu(st, 2); const s = await starten({ stand: G.Stand.schreiben(st) });
  try { await s.tippen('[data-tat=fortsetzen]'); await s.lesen(() => { Glutnacht.App.A.stand.nacht.gegner = null; }); await s.p.waitForSelector('[data-tat=los]'); const P = await s.lesen(profil); assert.equal(P.stufe, 18); assert.equal(P.rucksack.length, 31); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.nacht), null); } finally { await s.ende(); }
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
  const st = erfahren(); for (const d of st.profil.rucksack.slice(0, 14)) G.Heldin.anlegen(st.profil, d.nr);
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
    for (const r of ['nacht', 'ausruestung', 'zauber', 'haendlerin', 'mehr']) { await tippen(`[data-tat="reiter:${r}"]`); await pruefen(r); }
    await tippen('[data-tat="unter:regeln"]'); await pruefen('regeln');
    await tippen('[data-tat="reiter:ausruestung"]'); await tippen('.raster .zelle'); await pruefen('stück'); await tippen('.blatt [data-tat=zu]');
    for (const id in G.Zauber.ALLES) { await lesen(`Glutnacht.App.A.reiter='zauber',Glutnacht.App.A.zauber='${id}',Glutnacht.App.zeigen()`); await pruefen(id); }
    await lesen(() => { const A = Glutnacht.App.A; A.stand.profil.wege = { donner: true, eislanze: true, sternenfall: true }; A.blatt = { art: 'frage', was: 'neues', schlaf: true }; Glutnacht.App.zeigen(); }); await pruefen('neues'); await tippen('.blatt [data-tat=zu]');
    await tippen('[data-tat="reiter:nacht"]'); await tippen('[data-tat=los]'); await pruefen('beginn'); await tippen('[data-tat="beginn:irrlicht"]'); assert.deepEqual(await lesen(() => Object.keys(Glutnacht.App.A.stand.nacht.wach)), ['irrlicht']); await tippen('[data-tat=pause]'); await pruefen('pause');
    for (const u of ['ausruestung', 'baum', 'regeln']) { await tippen(`[data-tat="unter:${u}"]`); await pruefen('pause ' + u); await tippen('.voll [data-tat="unter:"]'); }
    await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht; S.W.besonders.vierkarten = true; S.offen = 1; do Glutnacht.Nacht.kartenLegen(A.stand); while (!S.wahl.some(id => Glutnacht.Talente.TALENTE[id])); A.fenster = 'karten'; Glutnacht.App.zeigen(); }); await pruefen('karten');
    await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht; for (const w of Glutnacht.Zauber.WEGLISTE) A.stand.profil.wege[w] = true; S.wach.funken = true; S.wach.eisdorn = S.wach.frostring = S.wach.zuckblitz = S.wach.sturmkugel = true; Glutnacht.Nacht.werteNeu(A.stand); S.offen = 0; S.splitter = 1; Glutnacht.Nacht.entwickelnLegen(A.stand); Glutnacht.App.zeigen(); }); await pruefen('entwickeln'); assert.equal(await s.p.locator('.karte').count(), 6); await s.p.waitForTimeout(380); await tippen('.karte:has-text("Funkenwurf")'); await pruefen('wege'); assert.match(await s.p.textContent('#fenster h2'), /Funkenwurf entwickeln/);
    await tippen('[data-tat=zurueck]'); await s.p.waitForTimeout(380); await tippen('.karte:has-text("Funkenwurf")'); await s.p.waitForTimeout(380); await tippen('.karte:has-text("Sternenfall")'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.wege.funken), 'sternenfall');
    await lesen(() => { const A = Glutnacht.App.A; A.fenster = 'pause'; A.unter = 'baum'; A.zauber = 'sternenfall'; Glutnacht.App.zeigen(); }); await pruefen('baum entwickelt');
    await lesen(() => { const A = Glutnacht.App.A; for (let i = 0; i < 25; i++) A.stand.nacht.dinge.push(Object.assign({}, A.stand.profil.rucksack[i % 9])); A.stand.nacht.schadenNach = { funken: 123456, gewitterkrone: 90000, eisdorn: 40000, dornen: 200 }; Glutnacht.App.TATEN.aufgeben(); }); await pruefen('ende');
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
