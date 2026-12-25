// Lager, Fenster, Spielstand und Darstellung auf verschiedenen Bildschirmen
const test = require('node:test'), assert = require('node:assert/strict');
const { starten, IPHONE } = require('./browser');
const { G } = require('./hilfe');
function erfahren() {
  const st = G.Stand.neu(21), P = st.profil; P.gold = 5000; P.freierGrad = 2; P.bilanz.naechte = 9; P.wege = { zunder: true };
  for (let i = 0; i < 30; i++) P.rucksack.push(G.Beute.erzeugen(P, 18, 0.4)); P.rucksack.push(G.Beute.erzeugen(P, 18, 0, { einzel: 'gewittertochter' })); P.gesehen.gewittertochter = 1;
  return st;
}
const profil = () => Glutnacht.App.A.stand.profil;

test('Lager: anlegen, verkaufen, aufräumen, Wege, Talente, wagen, einstellen, löschen', { timeout: 60000 }, async () => {
  const s = await starten({ stand: G.Stand.schreiben(erfahren()) }), { p, tippen, lesen } = s;
  try {
    await tippen('[data-tat="reiter:ausruestung"]'); const n = (await lesen(profil)).rucksack.length;
    await tippen('.raster .zelle'); await tippen('[data-tat^="anlegen:"]'); let P = await lesen(profil); assert.equal(P.rucksack.length, n - 1); assert.equal(Object.keys(P.angelegt).length, 1);
    await tippen('.puppe [data-tat^="platz:"]'); await tippen('[data-tat^="ablegen:"]'); P = await lesen(profil); assert.equal(P.rucksack.length, n);
    await tippen('.raster .zelle'); await tippen('[data-tat^="verkaufen:"]'); let Q = await lesen(profil); assert.equal(Q.rucksack.length, n - 1); assert.ok(Q.gold > P.gold);
    // Alles Bessere anlegen, bis kein Pfeil mehr da ist
    for (let i = 0; i < 40 && await p.locator('.raster .zelle:has(.auf)').count(); i++) { await tippen('.raster .zelle:has(.auf)'); await tippen('[data-tat^="anlegen:"]'); }
    assert.equal(await p.locator('.raster .auf').count(), 0); await tippen('[data-tat="frage:aufraeumen"]'); await tippen('[data-tat=aufraeumen]'); assert.ok((await lesen(profil)).rucksack.length < n - 5);
    await tippen('[data-tat="reiter:zauber"]'); await tippen('[data-tat="zauber:sturmkugel"]'); assert.match(await p.textContent('.zauberinfo'), /Sturmkugel.*erwacht mit Rang/s); P = await lesen(profil);
    assert.match(await p.textContent('.kopf'), /1 von 12 Wegen/); await tippen('[data-tat="zauber:zunder"]'); assert.match(await p.textContent('.zauberinfo'), /Zunder.*entdeckt/s);
    await tippen('[data-tat="zauber:donner"]'); assert.match(await p.textContent('.zauberinfo'), /Unbekannter Weg/); assert.doesNotMatch(await p.textContent('.zauberinfo'), new RegExp(G.Zauber.WEGE.donner.name)); assert.equal(await p.locator('.zauberinfo .knopf').count(), 0, 'nichts zu kaufen');
    await tippen('[data-tat="reiter:haendlerin"]'); const g = (await lesen(profil)).gold; await tippen('[data-tat="wagen:ring"]'); assert.equal((await lesen(profil)).ware, 2); assert.ok((await lesen(profil)).gold < g); await tippen('.blatt [data-tat=zu]');
    assert.doesNotMatch(await p.textContent('#lager'), /Weg/, 'keine Wege bei der Händlerin');
    await tippen('[data-tat="talent:regen"]'); await tippen('[data-tat="talent:regen"]'); assert.equal((await lesen(profil)).talente.regen, 2); assert.equal(await p.locator('[data-tat="talent:regen"] .an').count(), 2);
    const g0 = (await lesen(profil)).gold; await tippen('[data-tat="frage:talente"]'); await tippen('[data-tat=talenteZurueck]'); const zP = await lesen(profil); assert.deepEqual(zP.talente, {}); assert.equal(zP.gold, g0 + 210); assert.ok(await p.locator('[data-tat="frage:talente"]').isDisabled());
    await tippen('[data-tat="reiter:mehr"]'); await tippen('[data-tat="option:zahlen"]'); assert.equal(await lesen(() => Glutnacht.App.A.stand.optionen.zahlen), false); await tippen('[data-tat="verwerten:1"]'); await tippen('[data-tat="unter:regeln"]'); assert.match(await p.textContent('.regeln'), /Zauberbaum/); await tippen('[data-tat="unter:"]');
    await tippen('[data-tat="frage:loeschen"]'); await tippen('[data-tat=loeschen]'); P = await lesen(profil); assert.equal(P.gold, 0); assert.equal(P.rucksack.length, 0);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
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
  try { await s.tippen('[data-tat=fortsetzen]'); await s.lesen(() => { Glutnacht.App.A.stand.nacht.gegner = null; }); await s.p.waitForSelector('[data-tat=los]'); const P = await s.lesen(profil); assert.equal(P.gold, 5000); assert.equal(P.rucksack.length, 31); assert.equal(await s.lesen(() => Glutnacht.App.A.stand.nacht), null); } finally { await s.ende(); }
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
    await lesen(() => { const A = Glutnacht.App.A; A.stand.profil.wege = { donner: true, eislanze: true, sternenfall: true }; A.blatt = { art: 'frage', was: 'neues' }; Glutnacht.App.zeigen(); }); await pruefen('neues'); await tippen('.blatt [data-tat=zu]');
    await tippen('[data-tat="reiter:nacht"]'); await tippen('[data-tat=los]'); await pruefen('beginn'); await tippen('[data-tat="beginn:irrlicht"]'); assert.deepEqual(await lesen(() => Object.keys(Glutnacht.App.A.stand.nacht.wach)), ['irrlicht']); await tippen('[data-tat=pause]'); await pruefen('pause');
    for (const u of ['ausruestung', 'baum', 'regeln']) { await tippen(`[data-tat="unter:${u}"]`); await pruefen('pause ' + u); await tippen('.voll [data-tat="unter:"]'); }
    await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht; S.W.besonders.vierkarten = true; S.offen = 1; Glutnacht.Nacht.kartenLegen(A.stand); S.wahl[0] = 'ruestung'; A.fenster = 'karten'; Glutnacht.App.zeigen(); }); await pruefen('karten');
    await lesen(() => { const A = Glutnacht.App.A, S = A.stand.nacht; for (const w of Glutnacht.Zauber.WEGLISTE) A.stand.profil.wege[w] = true; S.wach.funken = true; S.wach.eisdorn = S.wach.frostring = S.wach.zuckblitz = S.wach.sturmkugel = true; Glutnacht.Nacht.werteNeu(A.stand); S.offen = 0; S.splitter = 1; Glutnacht.Nacht.entwickelnLegen(A.stand); Glutnacht.App.zeigen(); }); await pruefen('entwickeln'); assert.equal(await s.p.locator('.karte').count(), 6); await s.p.waitForTimeout(380); await tippen('.karte:has-text("Funkenwurf")'); await pruefen('wege'); assert.match(await s.p.textContent('#fenster h2'), /Funkenwurf entwickeln/);
    await tippen('[data-tat=zurueck]'); await s.p.waitForTimeout(380); await tippen('.karte:has-text("Funkenwurf")'); await s.p.waitForTimeout(380); await tippen('.karte:has-text("Sternenfall")'); assert.equal(await lesen(() => Glutnacht.App.A.stand.nacht.wege.funken), 'sternenfall');
    await lesen(() => { const A = Glutnacht.App.A; A.fenster = 'pause'; A.unter = 'baum'; A.zauber = 'sternenfall'; Glutnacht.App.zeigen(); }); await pruefen('baum entwickelt');
    for (const weg in G.Zauber.WEGE) { await lesen(`(A => { A.fund = { weg: '${weg}', geweckt: true, entwickelt: ${weg !== 'donner'} }; A.fenster = 'entdeckung'; A.unter = ''; Glutnacht.App.zeigen(); })(Glutnacht.App.A)`); await s.p.waitForTimeout(weg === 'zunder' ? 2000 : 0); if (weg === 'zunder' || weg === 'jagdlichter') await s.p.addStyleTag({ content: '.scherben * { animation: none !important; }' }); await pruefen('entdeckung ' + weg); }
    await lesen(() => { const A = Glutnacht.App.A; A.stand.nacht.entdeckt = ['zunder', 'gewitterkrone']; for (let i = 0; i < 25; i++) A.stand.nacht.dinge.push(Object.assign({}, A.stand.profil.rucksack[i % 9])); A.stand.nacht.schadenNach = { funken: 123456, gewitterkrone: 90000, eisdorn: 40000, dornen: 200 }; for (const art in Glutnacht.Nacht.ARTEN) for (const rang of ['', 'anfuehrer', 'waechter']) for (const weise of ['nah', 'wucht', 'dorn']) A.stand.nacht.erlitten[art + ':' + rang + ':' + weise] = { n: 1234, summe: 123456, max: 1234 }; Glutnacht.App.TATEN.aufgeben(); }); await pruefen('ende'); assert.equal(await s.p.locator('.erlitten li').count(), 54); const kopf = await lesen(() => { const e = document.querySelector('.welche'); document.querySelector('.ende .rollen').scrollTop = 1e5; const r = e.getBoundingClientRect(); return [e.textContent, r.top >= 0 && r.bottom < 120, Glutnacht.App.A.stand.profil.bilanz.naechte]; }); assert.ok(kopf[0].startsWith('Nacht ' + kopf[2] + ' ·'), kopf[0]); assert.ok(kopf[1], 'bleibt beim Blättern stehen');
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
