// Zauber, Linsen, Talente: was sie an Werten bringen
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich } = require('./hilfe');
const { Talente: Ta, Zauber: Zb, Heldin: H, Zufall: Z } = G;
const ohne = mehr => Object.assign(H.werte(H.neu(1)), mehr), nah = (a, b, was) => assert.ok(Math.abs(a - b) < 1e-9, `${was}: ${a} statt ${b}`);

test('Zufall ist wiederholbar und gleichmäßig', () => {
  const a = { zufall: 42 }, b = { zufall: 42 }; let s = 0;
  for (let i = 0; i < 20000; i++) { const x = Z.zahl(a); assert.equal(x, Z.zahl(b)); assert.ok(x >= 0 && x < 1); s += x; }
  assert.ok(Math.abs(s / 20000 - 0.5) < 0.01);
});

test('Sechs Zauber mit sechs Elementen, jeder mit zwei Wegen, jeder Weg mit einer erreichbaren Verwandlung', () => {
  assert.equal(Zb.LISTE.length, 6); assert.deepEqual(Zb.LISTE.map(id => Zb.ZAUBER[id].element), Object.keys(Zb.ELEMENTE));
  assert.equal(Zb.WEGLISTE.length, 12); assert.equal(Object.keys(Zb.WANDEL).length, 12); assert.equal(Zb.LINSENLISTE.length, 6);
  for (const id of Zb.LISTE) assert.equal(Zb.ZAUBER[id].wege.length, 2);
  for (const w of Zb.WEGLISTE) { const v = Zb.WANDEL[Zb.WEGE[w].wandel]; assert.equal(v.weg, w); assert.ok(Zb.passt(v.linse, v.von, []), w + ': die Linse der Verwandlung passt in den Zauber'); }
  // Beide Wege eines Zaubers brauchen verschiedene Linsen, und jede Linse führt gleich oft zu einer Verwandlung
  for (const id of Zb.LISTE) assert.equal(new Set(Zb.ZAUBER[id].wege.map(w => Zb.WANDEL[Zb.WEGE[w].wandel].linse)).size, 2, id);
  for (const l of Zb.LINSENLISTE) assert.equal(Object.values(Zb.WANDEL).filter(v => v.linse === l).length, 2, l);
  const namen = [Zb.ZAUBER, Zb.WEGE, Zb.WANDEL, Zb.LINSEN, Ta.TALENTE].flatMap(l => Object.values(l).map(x => x.name)); assert.equal(new Set(namen).size, namen.length, 'jeder Name nur einmal');
});

test('Jeder Rang bringt sichtbar Neues, verschlechtert nichts und ist nicht immer nur Schaden', () => {
  for (const id in Zb.FORMEN) {
    const z = Zb.FORMEN[id], w = r => Zb.werte(id, r, ohne(), Zb.WANDEL[id] ? [Zb.WANDEL[id].linse] : []), arten = new Set();
    for (let r = 1; r <= Zb.HOECHSTRANG; r++) { endlich(w(r)); assert.ok(z.zeilen(w(r)).every(([k, v]) => k && !/NaN|undefined/.test(String(v))), id); }
    for (let r = 1; r < Zb.HOECHSTRANG; r++) {
      const a = w(r), b = w(r + 1), neu = Object.keys(b).filter(k => typeof b[k] === 'number' && Math.abs(b[k] - a[k]) > 1e-9); assert.ok(neu.length, `${id} Rang ${r + 1}`);
      for (const k of neu) { assert.ok(k === 'takt' ? b[k] < a[k] && b[k] > 0.2 : b[k] > a[k], `${id} Rang ${r + 1}: ${k} ${a[k]} → ${b[k]}`); arten.add(k); }
      const [za, zb] = [z.zeilen(a), z.zeilen(b)]; assert.ok(zb.some((x, i) => String(x[1]) !== String(za[i][1])), `${id} Rang ${r + 1}: Die Karte zeigt nichts Neues`);
    }
    assert.ok([...arten].some(k => k !== 'schaden'), id);
  }
});

test('Keine Synergien: Ein Zauber hängt nur von Rang, Linsen und Talenten ab, nie von anderen Zaubern', () => {
  const { Nacht: N, Stand } = G, s = Stand.neu(1), S = N.neu(s, 1, 'feuerball'), allein = {};
  for (const id of Zb.LISTE) { S.raenge = { [id]: 5 }; N.werteNeu(s); allein[id] = JSON.stringify(S.W.zauber[id]); }
  S.raenge = Object.fromEntries(Zb.LISTE.map(id => [id, 5])); N.werteNeu(s); for (const id of Zb.LISTE) assert.equal(JSON.stringify(S.W.zauber[id]), allein[id], id);
});

test('Talente gelten für jede Gestalt gleich: Schaden, Tempo, Weite, Dauer, Anzahl', () => {
  for (const id of [...Zb.LISTE, ...Zb.WEGLISTE]) {
    const w = mehr => Zb.werte(id, 5, ohne(mehr)), a = w();
    nah(w({ schaden: 0.3 }).schaden, a.schaden * 1.3, id); nah(w({ zaubertempo: 0.25 }).takt, a.takt / 1.25, id); nah(w({ weite: 0.2 }).radius, a.radius * 1.2, id); assert.equal(w({ geschosse: 1 }).anzahl, a.anzahl + 1, id);
    for (const k of ['dauer', 'starr', 'langsam', 'weihe', 'brand']) if (a[k]) nah(w({ dauer: 0.1 })[k], a[k] * 1.1, id + ' ' + k);
  }
  // Auch jede Verwandlung hat etwas von jedem Zaubertalent
  for (const id in Zb.WANDEL) for (const stat of ['schaden', 'zaubertempo', 'weite', 'dauer', 'geschosse']) {
    const w = mehr => Zb.werte(id, 5, ohne(mehr), [Zb.WANDEL[id].linse]), a = w(), b = w({ [stat]: stat === 'geschosse' ? 1 : 0.2 });
    assert.notDeepEqual(b, a, `${id}: ${stat}`);
  }
});

test('Linsen: Farblinsen nie ins eigene Element, Bündeln und Fächern nie zusammen, höchstens zwei', () => {
  for (const [l, id] of [['glutlinse', 'feuerball'], ['frostlinse', 'frostwelle'], ['sturmlinse', 'kettenblitz']]) for (const z of Zb.LISTE) assert.equal(Zb.passt(l, z, []), z !== id, l + ' in ' + z);
  assert.ok(!Zb.passt('sammellinse', 'feuerball', ['streulinse']) && !Zb.passt('streulinse', 'feuerball', ['sammellinse'])); assert.ok(!Zb.passt('sturmlinse', 'feuerball', ['sturmlinse']), 'keine zweimal');
  assert.ok(Zb.passt('sturmlinse', 'feuerball', ['frostlinse'])); assert.ok(!Zb.passt('zwillingslinse', 'feuerball', ['frostlinse', 'sturmlinse']), 'kein Platz mehr');
  for (const form of [...Zb.LISTE, ...Zb.WEGLISTE]) for (const l of Zb.LINSENLISTE) {
    const id = Zb.grundzauber(form); if (!Zb.passt(l, id, [])) continue;
    for (const r of [1, 4, 8]) {
      const a = Zb.werte(form, r, ohne()), b = Zb.werte(form, r, ohne(), [l]); endlich(b); assert.notDeepEqual(a, b, l + ' in ' + form); assert.ok(b.anzahl >= 1 && b.anzahl <= 16, `${form} mit ${l}: ${b.anzahl}`);
      if (l === 'sammellinse') { assert.ok(b.schaden > a.schaden * 1.4 && b.anzahl <= a.anzahl, form); } if (l === 'streulinse') assert.ok(b.anzahl > a.anzahl && b.schaden < a.schaden && b.schaden * b.anzahl > a.schaden * a.anzahl * 1.2, form);
    }
  }
});

test('Talente: Kaufen kostet Gold, wirkt auf den richtigen Wert und endet beim letzten Rang', () => {
  assert.equal(Ta.LISTE.length, 17); assert.ok(!Ta.TALENTE.krit); assert.deepEqual(Ta.TALENTE.glueck.werte.map(w => w.stat), ['krit', 'fund'], 'Glück bringt auch Volltreffer'); assert.ok(Ta.LISTE.every(id => Ta.GRUPPEN[Ta.TALENTE[id].gruppe]));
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
  const fs = require('fs'), path = require('path'), code = ['zauber', 'wirken', 'feld', 'nacht'].map(f => fs.readFileSync(path.join(__dirname, '../src/regeln', f + '.js'), 'utf8')).join('');
  for (const k in ohne()) assert.match(code, new RegExp('\\bW\\.' + k + '\\b'), k);
});

test('Talente zurücksetzen: alle auf einmal, das ganze Gold kommt wieder', () => {
  const P = H.neu(3), leer = JSON.stringify(H.werte(P)); P.gold = 100000; for (const id of Ta.LISTE) for (let r = 0; r < Ta.TALENTE[id].preise.length; r++) assert.ok(H.talentKaufen(P, id));
  const weg = 100000 - P.gold; assert.ok(weg > 0); assert.equal(H.talentWert(P), weg); assert.equal(H.talenteZurueck(P), weg); assert.equal(P.gold, 100000); assert.deepEqual(P.talente, {}); assert.equal(JSON.stringify(H.werte(P)), leer); assert.equal(H.talenteZurueck(P), 0); assert.equal(P.gold, 100000);
});
