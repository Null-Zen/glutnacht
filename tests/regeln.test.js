// Zauber, Linsen, Talente: was sie an Werten bringen
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich } = require('./hilfe');
const { Talente: Ta, Zauber: Zb, Linsen: Ln, Heldin: H, Zufall: Z } = G;
const ohne = mehr => Object.assign(H.werte(H.neu(1)), mehr), nah = (a, b, was) => assert.ok(Math.abs(a - b) < 1e-9, `${was}: ${a} statt ${b}`);

test('Zufall ist wiederholbar und gleichmäßig', () => {
  const a = { zufall: 42 }, b = { zufall: 42 }; let s = 0;
  for (let i = 0; i < 20000; i++) { const x = Z.zahl(a); assert.equal(x, Z.zahl(b)); assert.ok(x >= 0 && x < 1); s += x; }
  assert.ok(Math.abs(s / 20000 - 0.5) < 0.01);
});

test('Zwölf Zauber aus sechs Elementen, jeder mit zwei eigenen Evolutionen. Nur ein Drittel sucht sich Gegner', () => {
  assert.equal(Zb.LISTE.length, 12); assert.equal(Zb.EVOLISTE.length, 24); assert.equal(Ln.LISTE.length, 18);
  for (const e in Zb.ELEMENTE) assert.equal(Zb.LISTE.filter(id => Zb.ZAUBER[id].element === e).length, 2, e);
  for (const id of Zb.LISTE) { assert.equal(Zb.ZAUBER[id].evolutionen.length, 2); for (const e of Zb.ZAUBER[id].evolutionen) { assert.equal(Zb.EVOLUTIONEN[e].von, id); assert.equal(Zb.EVOLUTIONEN[e].element, Zb.ZAUBER[id].element); assert.equal(Zb.grundzauber(e), id); } }
  for (const l of [Zb.LISTE, Zb.EVOLISTE]) for (const a in Zb.ARTEN) { const n = l.filter(id => Zb.FORMEN[id].art === a).length / l.length; assert.ok(n >= 0.2 && n <= (a === 'sucht' ? 0.34 : 0.5), `${a}: ${n}`); }
  assert.ok(1 < Zb.REIF && Zb.REIF < Zb.HOECHSTRANG && Zb.PLAETZE.anfang < Zb.PLAETZE.hoechst);
  const namen = [Zb.FORMEN, Ln.LINSEN, Ta.TALENTE].flatMap(l => Object.values(l).map(x => x.name)); assert.equal(new Set(namen).size, namen.length, 'jeder Name nur einmal'); for (const z of Object.values(Zb.FORMEN)) assert.ok(z.text.length > 20 && z.text.length < 140, z.id + ': ' + z.text.length);
});

// Zauber gehen von Stufe 1 bis 5, ihre Evolutionen von 6 bis 10
const spanne = form => Zb.FORMEN[form].von ? [Zb.REIF + 1, Zb.HOECHSTRANG] : [1, Zb.REIF];
test('Jede Stufe bringt sichtbar Neues, verschlechtert nichts und ist nicht immer nur Schaden', () => {
  for (const id in Zb.FORMEN) {
    const z = Zb.FORMEN[id], w = r => Zb.werte(id, r, ohne()), arten = new Set(), [von, bis] = spanne(id);
    for (let r = von; r <= bis; r++) { endlich(w(r)); assert.ok(z.zeilen(w(r)).every(([k, v]) => k && !/NaN|undefined/.test(String(v))), id); }
    assert.equal(Zb.grenze(von > 1), bis);
    for (let r = von; r < bis; r++) {
      const a = w(r), b = w(r + 1), neu = Object.keys(b).filter(k => typeof b[k] === 'number' && Math.abs(b[k] - a[k]) > 1e-9); assert.ok(neu.length, `${id} Rang ${r + 1}`);
      for (const k of neu) { assert.ok(k === 'takt' ? b[k] < a[k] && b[k] > 0.2 : b[k] > a[k], `${id} Rang ${r + 1}: ${k} ${a[k]} → ${b[k]}`); arten.add(k); }
      const [za, zb] = [z.zeilen(a), z.zeilen(b)]; assert.ok(zb.some((x, i) => String(x[1]) !== String(za[i][1])), `${id} Rang ${r + 1}: Die Karte zeigt nichts Neues`);
    }
    assert.ok([...arten].some(k => k !== 'schaden'), id);
  }
});

test('Startzauber fangen klein an: auf Stufe 1 ein einziges Teil (der Eispanzer vier Splitter), auf Stufe 5 mindestens doppelt so viele', () => {
  for (const id of Zb.LISTE) {
    const [a, b] = [1, Zb.REIF].map(r => { const w = Zb.werte(id, r, ohne()); return Math.round(w.anzahl * (id === 'sonnenuhr' ? w.dauer * Zb.SALVE : 1)); });
    assert.equal(a, id === 'eispanzer' ? 4 : 1, id); assert.ok(b >= a * 2, `${id}: ${a} → ${b}`);
  }
});
test('Keine Synergien: Ein Zauber hängt nur von Rang, Linse und Talenten ab, nie von anderen Zaubern', () => {
  const { Nacht: N, Stand } = G, s = Stand.neu(1), S = N.neu(s, 1, 'feuerball'), allein = {};
  for (const id of Zb.LISTE) { S.raenge = { [id]: 5 }; N.werteNeu(s); allein[id] = JSON.stringify(S.W.zauber[id]); }
  S.raenge = Object.fromEntries(Zb.LISTE.map(id => [id, 5])); N.werteNeu(s); for (const id of Zb.LISTE) assert.equal(JSON.stringify(S.W.zauber[id]), allein[id], id);
});

test('Talente gelten für jede Gestalt gleich: Schaden, Tempo, Weite, Dauer, Anzahl', () => {
  for (const id in Zb.FORMEN) {
    const w = mehr => Zb.werte(id, 5, ohne(mehr)), a = w();
    nah(w({ schaden: 0.3 }).schaden, a.schaden * 1.3, id); nah(w({ zaubertempo: 0.25 }).takt, a.takt * 0.75, id); nah(w({ weite: 0.2 }).radius, a.radius * 1.2, id); assert.equal(w({ geschosse: 1 }).anzahl, a.anzahl + 1, id);
    for (const k of ['dauer', 'starr', 'langsam', 'weihe', 'brand']) if (a[k]) nah(w({ dauer: 0.1 })[k], a[k] * 1.1, id + ' ' + k);
  }
  // Und jede hat etwas von jedem Zaubertalent, mit jeder Linse
  for (const id in Zb.FORMEN) for (const l of [null, ...Ln.LISTE]) for (const stat of ['schaden', 'zaubertempo', 'weite', 'dauer', 'geschosse']) {
    const w = mehr => Zb.werte(id, 5, ohne(mehr), l); if (stat === 'dauer' && !['dauer', 'starr', 'langsam', 'weihe', 'brand', 'wall', 'eis', 'weit', 'strudeldauer'].some(k => w()[k])) continue; assert.notDeepEqual(w({ [stat]: stat === 'geschosse' ? 1 : 0.2 }), w(), `${id} mit ${l}: ${stat}`);
  }
});

test('Nur Talente ändern den Angriff selbst: Keine Linse rührt an Anzahl, Schaden, Größe, Dauer oder Cooldown', () => {
  for (const form in Zb.FORMEN) for (const l of Ln.LISTE) for (const r of spanne(form)) { const a = Zb.werte(form, r, ohne()), b = Zb.werte(form, r, ohne(), l); for (const k in a) assert.deepEqual(b[k], a[k], `${l} in ${form}: ${k}`); }
});
test('Linsen: Jede passt in jede Gestalt und bringt dort etwas dazu', () => {
  for (const form in Zb.FORMEN) for (const l of Ln.LISTE) {
    assert.ok(Ln.LINSEN[l].bei(form).length > 15); for (const r of spanne(form)) {
      const a = Zb.werte(form, r, ohne()), b = Zb.werte(form, r, ohne(), l); endlich(b); assert.notDeepEqual(a, b, l + ' in ' + form); assert.ok(b.anzahl >= 1 && b.anzahl <= 32, `${form} mit ${l}: ${b.anzahl}`); if (Ln.LINSEN[l].zeilen) assert.ok(Ln.LINSEN[l].zeilen(b).every(z => !/NaN|undefined/.test(z.join())), l);
    }
  }
  // In der Testphase sind alle offen. Eine Linse mit ab bleibt zu, bis die Tat getan ist
  const P = H.neu(1); assert.deepEqual(Ln.LISTE, ['bannlinse', 'strudellinse', 'seelenlinse', 'berstlinse', 'siegellinse', 'glutlinse', 'vergeltungslinse', 'zeitlinse', 'querschlaegerlinse', 'jagdlinse', 'fadenlinse', 'schattenlinse', 'erntelinse', 'risslinse', 'rankenlinse', 'katalyselinse', 'essenzlinse', 'elementlinse']); assert.deepEqual(Ln.offen(P), Ln.LISTE);
  Ln.LINSEN.glutlinse.ab = ['steine', 40, 'Hebe 40 rote Steine auf']; try { P.bilanz.steine = 39; assert.ok(!Ln.offen(P).includes('glutlinse')); P.bilanz.steine++; assert.ok(Ln.offen(P).includes('glutlinse')); } finally { delete Ln.LINSEN.glutlinse.ab; }
});

test('Flinke Finger nennt den Cooldown so, wie er wirklich kürzer wird', () => {
  const t = Ta.TALENTE.zaubertempo.werte[0]; for (let r = 1; r <= 5; r++) { const P = H.neu(1); P.talente.zaubertempo = r; const kurz = 1 - Zb.werte('feuerball', 1, H.werte(P)).takt / Zb.werte('feuerball', 1, H.werte(H.neu(1))).takt; assert.deepEqual(Ta.zeilen('zaubertempo', r), [[t.was, '−' + Math.round(kurz * 100) + '\u00a0%']]); nah(kurz, 0.04 * r, 'jeder Rang kürzt um 4 % des Grundwerts'); } assert.match(t.was, /Cooldown/);
});
test('Talente: Kaufen kostet Gold, wirkt auf den richtigen Wert und endet beim letzten Rang', () => {
  assert.equal(Ta.LISTE.length, 18); assert.ok(!Ta.TALENTE.krit); assert.deepEqual(Ta.TALENTE.glueck.werte.map(w => w.stat), ['krit', 'fund', 'vierte', 'doppelt'], 'Glück'); assert.ok(Ta.LISTE.every(id => Ta.GRUPPEN[Ta.TALENTE[id].gruppe]));
  for (const id of Ta.LISTE) {
    const P = H.neu(3), t = Ta.TALENTE[id], vor = H.werte(P); assert.equal(H.talentKaufen(P, id), false, 'ohne Gold nichts'); P.gold = 20000;
    for (let r = 1; r <= t.preise.length; r++) {
      const k = H.talentPreis(P, id), g = P.gold; assert.equal(k, t.preise[r - 1]); assert.ok(r === 1 || k > t.preise[r - 2]); assert.ok(H.talentKaufen(P, id)); assert.equal(g - P.gold, k);
      for (const w of t.werte) { assert.ok(w.stat in vor, id + ': unbekannter Wert ' + w.stat); nah(H.werte(P)[w.stat] - vor[w.stat], w.je * r, id); }
      assert.equal(Ta.zeilen(id, r).length, t.werte.length); assert.ok(Ta.zeilen(id, r).every(z => /\d/.test(z[1]) && !/NaN|undefined/.test(z.join())), id);
    }
    const g = P.gold; assert.equal(H.talentPreis(P, id), 0); assert.equal(H.talentKaufen(P, id), false); assert.equal(P.gold, g);
  }
  assert.equal(H.talentKaufen(Object.assign(H.neu(1), { gold: 999 }), 'toString'), false);
  // Der Fluch hat nur zwei Ränge zu 5 und 10 Prozent und lohnt sich in Gold
  assert.deepEqual([1, 2].map(r => H.werte(Object.assign(H.neu(1), { talente: { fluch: r } }))).map(W => [W.fluch, W.gold]), [[0.05, 0.2], [0.1, 0.4]]); assert.equal(Ta.TALENTE.fluch.preise.length, 2);
});

test('Jeder Wert der Zauberin wirkt irgendwo in den Regeln', () => {
  const fs = require('fs'), path = require('path'), code = ['zauber', 'linsen', 'wirken', 'feld', 'regie', 'funde', 'karten', 'nacht'].map(f => fs.readFileSync(path.join(__dirname, '../src/regeln', f + '.js'), 'utf8')).join('');
  for (const k in ohne()) assert.match(code, new RegExp('\\bW\\.' + k + '\\b'), k);
});

test('Zum Testen: Talente gratis kosten nichts und bringen beim Zurücksetzen kein Gold, bezahlte schon. Alle Evolutionen zeigen ändert nichts am Entdecken', () => {
  const P = H.neu(1); P.gold = 200; assert.ok(H.talentKaufen(P, 'leben')); const weg = 200 - P.gold; assert.ok(weg > 0); for (let i = 0; i < 9; i++) H.talentKaufen(P, 'leben', true); assert.ok(H.talentKaufen(P, 'wiederkehr', true)); assert.equal(P.gold, 200 - weg); assert.equal(P.talente.leben, Ta.TALENTE.leben.raenge || Ta.TALENTE.leben.preise.length); assert.ok(!H.talentKaufen(P, 'leben', true), 'voll ist voll');
  assert.equal(H.talentWert(P), weg); assert.equal(H.talenteZurueck(P), weg); assert.deepEqual([P.gold, P.talente, P.geschenkt], [200, {}, 0]); assert.ok(!H.talentKaufen(H.neu(1), 'leben'), 'ohne den Schalter kostet es weiter');
  const st = G.Stand.neu(1); st.profil.entdeckt.sternenfall = true; assert.deepEqual(['sternenfall', 'prisma'].map(e => !!H.kennt(st, e)), [true, false]); st.optionen.evolutionen = true; assert.ok(Zb.EVOLISTE.every(e => H.kennt(st, e))); assert.deepEqual(st.profil.entdeckt, { sternenfall: true }); st.optionen.evolutionen = false; assert.ok(!H.kennt(st, 'prisma'));
});
test('Zum Testen: „Linsen frei wählen“ legt jede Linse für jeden wachen Zauber in die Truhe, mischen gibt es dann nicht. Sind alle versorgt, bleibt ein Ausweg', () => {
  const N = G.Nacht, st = G.Stand.neu(3), S = N.neu(st, 1, 'feuerball'), L = G.Linsen.LISTE.length, legen = () => { S.truhen = 1; N.truheLegenKarten(st); return S.wahl; }; Object.assign(S.raenge, { frostwelle: 2 }); N.werteNeu(st);
  assert.equal(legen().length, 3); assert.ok(!N.freieTruhe(S)); st.optionen.linsenwahl = true; assert.equal(new Set(legen()).size, 2 * L); assert.ok(N.freieTruhe(S)); assert.ok(!N.andereKarten(st)); S.mischen = 1; assert.equal(N.mischen(st), false);
  const P = G.Protokoll.neu(st, 'x', 'y'), i = S.wahl.indexOf('rankenlinse:frostwelle'), wahl = S.wahl; assert.ok(N.waehlen(st, i)); assert.equal(S.linse.frostwelle, 'rankenlinse'); assert.equal(S.phase, 'lauf'); G.Protokoll.karte(P, st, 'truhe', wahl, i); assert.deepEqual(P.k[0].slice(1), ['w', ['rankenlinse:frostwelle'], 0]);
  assert.equal(legen().length, 2 * L - 1); S.linse.feuerball = 'bannlinse'; assert.equal(legen().filter(id => id[0] === '*').length, 1); assert.ok(N.waehlen(st, S.wahl.length - 1)); assert.deepEqual(S.linse, { frostwelle: 'rankenlinse', feuerball: 'bannlinse' }); st.optionen.linsenwahl = false; assert.equal(legen().length, 3);
});
test('Talente zurücksetzen: alle auf einmal, das ganze Gold kommt wieder', () => {
  const P = H.neu(3), leer = JSON.stringify(H.werte(P)); P.gold = 100000; for (const id of Ta.LISTE) for (let r = 0; r < Ta.TALENTE[id].preise.length; r++) assert.ok(H.talentKaufen(P, id));
  const weg = 100000 - P.gold; assert.ok(weg > 0); assert.equal(H.talentWert(P), weg); assert.equal(H.talenteZurueck(P), weg); assert.equal(P.gold, 100000); assert.deepEqual(P.talente, {}); assert.equal(JSON.stringify(H.werte(P)), leer); assert.equal(H.talenteZurueck(P), 0); assert.equal(P.gold, 100000);
});
