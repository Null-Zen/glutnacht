// Was im Feld zu sehen ist: jede Gestalt der Zauber, Zeichen am Rand, Ebenen, Bilder je Sekunde
const test = require('node:test'), assert = require('node:assert/strict');
const { starten } = require('./browser');
const { G } = require('./hilfe');

test('Jede Gestalt lässt sich zeichnen, auch mit allen Wirkungen im Feld', { timeout: 120000 }, async () => {
  const st = G.Stand.neu(3); G.Nacht.neu(st, 4); const s = await starten({ stand: G.Stand.schreiben(st) }), { tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]');
    const aus = await lesen(() => {
      const { Nacht: N, Zauber: Z, Leinwand: L, App } = Glutnacht, A = App.A, S = A.stand.nacht, aus = {}; A.fenster = 'pause';   // hier läuft die Zeit nur im Test
      for (const [k, form] of Object.keys(Z.FORMEN).entries()) for (const linse of [['bannlinse', 'strudellinse', 'seelenlinse'][k % 3], 'glutlinse']) {
        const F = Z.FORMEN[form], id = Z.grundzauber(form), arten = new Set();
        Object.assign(S, { raenge: { [id]: Glutnacht.Zauber.grenze(F.von) }, evo: F.von ? { [id]: form } : {}, linse: { [id]: linse }, seelen: {}, nach: {}, takt: {}, folge: {}, wirkungen: [], gegner: [], orte: [] /* sonst bliebe das Fenster des vorigen Zaubers stehen */, schadenNach: {}, phase: 'lauf', panzer: 0, schon: 0 }); Object.assign(S.regie, { naechste: 1e4, i: 99, schrein: 1e4 }); N.werteNeu(A.stand);
        for (let i = 0; i < 16; i++) Object.assign(N.gegnerNeu(S, 'daemon', S.x + Math.cos(i) * (60 + i * 12), S.y + Math.sin(i) * (60 + i * 12)), { leben: 1e6, voll: 1e6, v: 30, s: 1 });
        for (let i = 0; i < 170; i++) { S.leben = S.W.leben; S.erf = 0; S.stufe = 900; /* kein Aufstieg, der hielte die Zeit an */ if (i > 60 && i % 30 === 0 && i < 160) S.gegner[0].leben = 0; for (const e of N.schritt(A.stand, { x: 1, y: 0 })) { L.ereignis(e, S, A.stand.optionen); arten.add('Ereignis ' + e.a); } for (const p of S.wirkungen) arten.add(p.art); if (i % 3 === 0) L.malen(A.stand, 0.5, 1 / 30); }
        aus[form + ' ' + linse] = { arten: [...arten], schaden: S.schadenNach[id] || 0 };
      }
      return aus;
    });
    assert.equal(Object.keys(aus).length, 72); for (const f in aus) assert.ok(aus[f].arten.length && aus[f].schaden > 0, f + ' ' + JSON.stringify(aus[f])); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Bilder je Sekunde: gezählt und am Ende gezeigt, „Akku sparen“ halbiert sie, die Nacht läuft gleich schnell', { timeout: 60000 }, async () => {
  const s = await starten(), { p, tippen, lesen } = s;
  // Zählt in zwei Sekunden, wie oft gemalt wird und wie weit die Nacht kommt
  const zaehlen = () => lesen(() => new Promise(ja => { const L = Glutnacht.Leinwand, alt = L.malen, S = Glutnacht.App.A.stand.nacht, von = S.zeit, t = performance.now(); let n = 0; L.malen = (...a) => { n++; alt(...a); }; setTimeout(() => { L.malen = alt; const d = (performance.now() - t) / 1000; ja({ bilder: n / d, schritte: (S.zeit - von) / d }); }, 2000); }));
  try {
    await tippen('[data-tat=los]'); await p.waitForTimeout(1500); const voll = await zaehlen(); await lesen(() => { Glutnacht.App.A.stand.optionen.akku = true; }); const spar = await zaehlen();
    assert.ok(spar.bilder <= 31.5, 'höchstens 30: ' + JSON.stringify(spar)); if (voll.bilder > 50) assert.ok(spar.bilder > 20, JSON.stringify([voll, spar])); assert.ok(Math.abs(spar.schritte - 30) < 4, 'gleiches Tempo: ' + JSON.stringify([voll, spar]));
    await tippen('[data-tat=pause]'); await tippen('[data-tat=insLager]'); await tippen('[data-tat="frage:aufgeben"]'); await tippen('[data-tat=aufgeben]'); assert.match(await p.textContent('.welche small'), /^\d+ Bilder\/s, langsamste Sekunde \d+ bei \d+ Gegnern · Akku sparen/); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Pfeile: von mehreren Truhen wird nur die nächste gezeigt, dazu Schrein und schlafende Fenster', { timeout: 40000 }, async () => {
  const s = await starten();
  try {
    assert.deepEqual(await s.lesen(() => { const o = (art, x, ganz, waechter) => ({ art, x, y: 0, ganz, waechter }); return Glutnacht.Leinwand.gezeigt({ x: 100, y: 0, orte: [o('truhe', 900), o('fenster', 2000, false), o('truhe', -500), o('schrein', 700), o('truhe', 3000), o('fenster', -2000, true), o('fenster', 1500, false, 7)] }).map(z => z.art + z.x); }), ['fenster2000', 'truhe-500', 'schrein700']);
    assert.deepEqual(await s.lesen(() => Glutnacht.Leinwand.gezeigt({ x: 0, y: 0, orte: [] })), []); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Ebenen: Truhe, Schrein, Trank, Sog und Sammelstein liegen über der Menge, aber unter Anführern, Wächtern und dem Endgegner', { timeout: 40000 }, async () => {
  const s = await starten();
  try {
    const l = await s.lesen(() => {
      const G = Glutnacht, L = G.Leinwand, st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const S = st.nacht, c = document.querySelector('canvas'), aus = {}; S.zeit = 9000;
      const bild = (ding, wer) => { L.leeren(); S.orte = []; S.funde = []; S.gegner = []; S.feind = []; S.wirkungen = []; S.endgegner = 0;
        if (ding === 'glut') S.funde = [{ art: 'glut', x: 100, y: -90, ax: 100, ay: -90, n: 700, rot: true, groesse: 2, zu: 0 }]; else if (ding === 'trank' || ding === 'sog') S.funde = [{ art: ding, x: 100, y: -90, ax: 100, ay: -90, n: 1, zu: 0 }]; else S.orte = [{ art: ding, x: 100, y: -80, segen: ding === 'schrein' ? 'eile' : '' }];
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
        await s.lesen(voll => { const G = Glutnacht, A = G.App.A; if (!A.stand.nacht) G.Nacht.neu(A.stand, 4, 'feuerball'); const S = A.stand.nacht; S.schon = 1e4; Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99 }); A.ansicht = 'nacht'; A.fenster = null;
          if (voll) { for (const x of Object.keys(G.Nacht.SEGEN)) S.segen[x] = 30; const e = G.Nacht.gegnerNeu(S, 'daemon', 900, 0); e.v = 0; e.leben = e.voll = 1e9; S.endgegner = e.nr; } G.App.zeigen(); }, voll);
        await s.p.waitForTimeout(1500);
        const drunter = await s.lesen(() => { const L = Glutnacht.Leinwand, w = innerWidth, h = innerHeight, l = [], teile = [...document.querySelectorAll('#h-zauber, #anzeige .rechts, #anzeige #h-zeit, #anzeige #h-gegner, #anzeige #h-segen')].filter(e => e.offsetHeight).map(e => [e.id || e.className, e.getBoundingClientRect()]); if (teile.length < 3) l.push('Anzeige fehlt'); const [b, g] = ['h-gegner', 'h-segen'].map(n => (teile.find(t => t[0] === n) || [])[1]); if (b && g && g.top < b.bottom) l.push('Segen über dem Lebensbalken');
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
      const G = Glutnacht, st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const S = st.nacht; S.takt.feuerball = 1e4; Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99 }); S.schon = 1e4;
      const e = G.Nacht.gegnerNeu(S, 'vampir', 150, -110, 'eisig'); Object.assign(e, { t: 9, leben: 1e6, voll: 1e6, lang }); let schritte = 0, gewarnt = 0, bahn = null, von = null; const winkel = new Set();
      const vorher = G.Leinwand.sprungbahn(S, e); while (e.z !== 2 && schritte++ < 99) { G.Nacht.schritt(st, { x: 0, y: e.z === 1 ? 1 : 0 }); if (e.z === 1) { gewarnt++; bahn = G.Leinwand.sprungbahn(S, e); winkel.add(bahn[0]); von = [e.x, e.y]; } }   // sie läuft weg, die Spur bleibt liegen
      S.x = S.ax = 400; S.y = S.ay = 300;   // die Zauberin ist längst woanders, der Sprung geht trotzdem geradeaus
      while (e.z === 2) G.Nacht.schritt(st, { x: 0, y: 0 });
      return { vorher, gewarnt, winkel: winkel.size, daneben: Math.hypot(von[0] + Math.cos(bahn[0]) * bahn[1] - e.x, von[1] + Math.sin(bahn[0]) * bahn[1] - e.y), danach: G.Leinwand.sprungbahn(S, e) };
    }));
    for (const x of l) { assert.equal(x.vorher, null); assert.equal(x.danach, null); assert.ok(x.gewarnt >= 20, '0,7 Sekunden Warnung: ' + x.gewarnt); assert.equal(x.winkel, 1, 'die Spur dreht sich nicht mit'); assert.ok(x.daneben < 22, 'daneben ' + x.daneben); }
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Platz der Zauberin: Er wächst mit den Hüllen, die gerade da sind. Explosionen blitzen über den Gegnern auf und sparen sie aus', { timeout: 40000 }, async () => {
  const s = await starten();
  try {
    const l = await s.lesen(() => {
      const G = Glutnacht, L = G.Leinwand, st = G.Stand.neu(3); G.Nacht.neu(st, 4, 'feuerball'); const S = st.nacht, c = document.querySelector('canvas'); S.zeit = 9000;
      const bild = (knall, panzer) => { L.leeren(); S.orte = []; S.funde = []; S.gegner = []; S.feind = []; S.wirkungen = []; S.panzer = panzer; S.schon = 0;
        for (const x of [45, 100]) Object.assign(G.Nacht.gegnerNeu(S, 'daemon', x, 0), { x, y: 0, ax: x, ay: 0, seit: 0 });
        L.malen(st, 1, 0); if (knall) L.ereignis({ a: 'einschlag', x: 40, y: 0, r: 120 }, S, {}); L.malen(st, 1, 0.05);
        const k = c.width / G.Nacht.BREITE, Y = Math.round(L.MITTE * c.height); return [0, 45, 100].map(x => [...c.getContext('2d').getImageData(Math.round(c.width / 2 + x * k) - 3, Y - 3, 6, 6).data]); };
      const weit = panzer => { S.zeit = 9000; const ohne = bild(false, panzer), mit = bild(true, panzer); return ohne.map((a, i) => a.reduce((q, v, j) => q + Math.abs(v - mit[i][j]), 0) / a.length); };
      const platz = [0, 1, 2, 3].map(panzer => { S.panzer = panzer; return [G.Zauberbilder(new Proxy({}, { get: () => () => {} })).platzVon(S), panzer]; });
      return { frei: weit(0), platz: platz.map(p => p[0]) };
    });
    assert.ok(l.frei[2] > 18 && l.frei[1] > 18, 'über den Gegnern zu sehen: ' + l.frei); assert.ok(l.frei[0] < 8, 'sie selbst bleibt frei: ' + l.frei);
    assert.ok(l.platz[0] < 50, 'ohne Hüllen dicht bei ihr: ' + l.platz); for (let i = 1; i < 4; i++) { assert.ok(l.platz[i] > l.platz[i - 1]); assert.ok(l.platz[i] > (37 + (i - 1) * 8) * 1.12 + 6, 'außerhalb der Hüllen: ' + l.platz); } assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
