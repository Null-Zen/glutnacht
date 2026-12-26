// Malt die Zauber im Feld: was in S.wirkungen steht und die kurzen Effekte, die ihre Ereignisse auslösen. Liest den Spielstand nur.
// Drei Ebenen: UNTEN liegt am Boden, BODEN rollt oder streicht darüber, immer noch unter allen Gegnern, OBEN liegt über den Figuren. Dort steht nur, was
// fliegt, dazu schmale Klingen und Blitze. STETS: was zu einer Gestalt immer dazugehört, solange sie wach ist.
// Startzauber sind schlicht. Evolutionen tragen Gold im Rand, sind größer und haben mehr Schichten.
(function (G) {
  'use strict';
  // P: der Pinsel aus leinwand.js, mit seinen Hilfen zum Malen
  G.Zauberbilder = P => {
    const { BLEI, SPLITTER, FENSTERLICHT, vorrat, vieleck, leuchten, st, stDreh, kreis, blitz, blitzen, dazu, splittern, splitterring, grenze, zufall, beben } = P, N = G.Nacht, Wi = G.Wirken, Ln = G.Linsen;
    const { feuer: FEUER, eis: EIS, blitz: BLITZ, wasser: WASSER, licht: LICHT, klinge: KLINGE, gabe: GOLD } = SPLITTER, VOLL = 6.2832;
    const PRISMA = ['#ff5a72', '#6fa8ff', '#b48cf5', '#2fd6a0', '#ffb52e'];   // die ersten vier in der Reihenfolge der Wirkungen des Regenbogens
    const SCHEIN = { feuer: 'glutschein', eis: 'eisschein', blitz: 'lila', wasser: 'gruen', licht: 'gelb', klinge: 'silber' }, elementVon = p => G.Zauber.ZAUBER[p.id].element;
    let cx = null, B = {}, uhr = 0;
    const jetzt = (c, b, u) => { cx = c; B = b; uhr = u; };

    // ---------- Hilfen ----------
    const zw = (p, n, a) => p['a' + n] == null ? p[n] : p['a' + n] + (p[n] - p['a' + n]) * a;
    const richtung = p => Math.atan2(p.vy, p.vx), auftauchen = (p, schnell) => Math.min(1, p.rest * (schnell || 4)), beginnen = (p, schnell) => Math.min(1, (p.dauer - p.rest) * schnell);
    // Ein Bild mit Umkreis 100 flach auf den Boden legen, so groß wie r
    const flach = (s, x, y, r, w, a) => { cx.globalAlpha = a; stDreh(s, x, y, w, r / 100, r / 100); cx.globalAlpha = 1; };
    const reif = (x, y, r, farbe, breite, a, strich, lauf) => {
      cx.globalAlpha = a; cx.strokeStyle = BLEI; cx.lineWidth = breite * 2.1; cx.beginPath(); cx.arc(x, y, r, 0, VOLL); cx.stroke();
      cx.strokeStyle = farbe; cx.lineWidth = breite; if (strich) { cx.setLineDash(strich); cx.lineDashOffset = lauf || 0; } cx.stroke(); if (strich) cx.setLineDash([]);
    };
    // Ein Bogen, der nach hinten spitz zuläuft, je Farbe eine Schicht, die nächste schmaler. w: wo er beginnt, lang: Bogenmaß, sinn: Drehsinn
    const schweif = (x, y, r, w, lang, sinn, farben, breite, a) => {
      farben.forEach((f, i) => {
        const b = breite / 2 * (1 - i * 0.3), l = lang * (1 - i * 0.18), n = 14; cx.beginPath();
        for (let k = 0; k <= n; k++) { const g = w - sinn * l * k / n, R = r + b * (1 - k / n); cx.lineTo(x + Math.cos(g) * R, y + Math.sin(g) * R); }
        for (let k = n; k >= 0; k--) { const g = w - sinn * l * k / n, R = r - b * (1 - k / n); cx.lineTo(x + Math.cos(g) * R, y + Math.sin(g) * R); }
        cx.globalAlpha = a; cx.fillStyle = f; cx.fill();
      }); cx.globalAlpha = 1;
    };
    // Goldfunken, die ringsum aufsteigen: das Zeichen der Evolutionen
    const goldfunken = (x, y, r, n, a, farben = GOLD) => { for (let i = 0; i < n; i++) { const q = (uhr * 0.7 + i * 0.618) % 1, g = i * 2.4 + Math.floor(uhr * 0.7 + i * 0.618), k = 0.4 * (1 - q) + 0.12; cx.globalAlpha = a * (1 - q); stDreh(P.rautenbild(farben[i % farben.length]), x + Math.cos(g) * r, y + Math.sin(g) * r - q * 40, 1.571, k, k); } cx.globalAlpha = 1; };
    const FL = (x, y, w, sx, sy) => stDreh(B.flamme, x, y, w, sx, sy);

    // Bilder, die einmal gemalt und dann kopiert werden, alle mit Umkreis 100
    const scheiben = (x, r0, r1, n, farben, dreh, zug) => { for (let i = 0; i < n; i++) { const a = i / n * VOLL + dreh, b = a + VOLL / n; x.beginPath(); x.arc(0, 0, r1, a, b); x.arc(0, 0, r0, b, a, true); x.closePath(); x.fillStyle = farben[i % farben.length]; x.fill(); x.strokeStyle = BLEI; x.lineWidth = zug || 3; x.stroke(); } };
    const blaetter = (x, r0, r1, n, farben, dreh, dick) => { for (let i = 0; i < n; i++) { const a = i / n * VOLL + dreh, b = Math.PI / n * (dick || 0.8); vieleck(x, [[Math.cos(a - b) * r0, Math.sin(a - b) * r0], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a + b) * r0, Math.sin(a + b) * r0]]); x.fillStyle = farben[i % farben.length]; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 3; x.stroke(); } };
    const goldrand = (x, r) => { x.strokeStyle = BLEI; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, r, 0, VOLL); x.stroke(); x.strokeStyle = '#ffcf45'; x.lineWidth = 3; x.stroke(); };
    // Pentagramm der Bannlinse in der Farbe des Elements
    const drudenfuss = f => vorrat('drudenfuss' + f, 236, 236, x => {
      const p = [0, 1, 2, 3, 4].map(i => { const a = i * 2 / 5 * VOLL - 1.5708; return [Math.cos(a) * 98, Math.sin(a) * 98]; });
      x.globalAlpha = 0.16; x.fillStyle = FENSTERLICHT[f]; x.beginPath(); x.arc(0, 0, 98, 0, VOLL); x.fill(); x.globalAlpha = 1;
      for (const [farbe, d] of [[BLEI, 11], [FENSTERLICHT[f], 5.5], ['#fff8e0', 1.8]]) { x.strokeStyle = farbe; x.lineWidth = d; x.beginPath(); x.arc(0, 0, 98, 0, VOLL); x.stroke(); vieleck(x, p); x.stroke(); }
      blaetter(x, 105, 113, 20, SPLITTER[f], 0, 0.3);
    });
    // Strudel der Strudellinse: fünf Arme aus Glas, die sich nach innen winden
    const strudelbild = f => vorrat('strudel' + f, 216, 216, x => {
      const p = (i, u, v) => { const r = 100 * Math.exp(-0.44 * u), a = i / 5 * VOLL + u + v; return [Math.cos(a) * r, Math.sin(a) * r]; };
      x.globalAlpha = 0.2; x.fillStyle = FENSTERLICHT[f]; x.beginPath(); x.arc(0, 0, 97, 0, VOLL); x.fill(); x.globalAlpha = 1; x.strokeStyle = BLEI;
      for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) {
        const l = [], u = q => (k + q / 5) * 0.56; for (let q = 0; q <= 5; q++) l.push(p(i, u(q), 0)); for (let q = 5; q >= 0; q--) l.push(p(i, u(q), 0.78 - k * 0.03));
        vieleck(x, l); x.fillStyle = SPLITTER[f][(i + k) % 3]; x.fill(); x.lineWidth = 3.4 - k * 0.35; x.stroke();
      }
    });
    // Rosette, die bei einer Evolution unter der Zauberin aufblüht
    const rosette = f => vorrat('rosette' + f, 212, 212, x => { scheiben(x, 66, 98, 24, SPLITTER[f].concat('#ffcf45'), 0, 3.4); blaetter(x, 30, 72, 12, SPLITTER[f], 0.13, 0.95); scheiben(x, 12, 32, 12, GOLD, 0, 2.6); goldrand(x, 99); });
    const brandfleck = () => vorrat('brandfleck', 156, 156, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 74); g.addColorStop(0, 'rgba(176,58,14,.62)'); g.addColorStop(0.5, 'rgba(140,38,12,.5)'); g.addColorStop(0.8, 'rgba(96,22,10,.3)'); g.addColorStop(1, 'rgba(60,12,8,0)'); x.fillStyle = g; x.fillRect(-76, -76, 152, 152); });
    const gralbild = () => vorrat('gral', 216, 216, x => { x.globalAlpha = 0.8; scheiben(x, 70, 96, 20, ['#14917b', '#0f7a68', '#1fae94'], 0, 3); scheiben(x, 38, 70, 12, ['#1fae94', '#2bc4a6'], 0.26, 3); blaetter(x, 26, 84, 8, ['#f0a92c', '#ffcf45'], 0, 0.5); blaetter(x, 22, 60, 8, ['#ffe08a', '#fff3b8'], 0.393, 0.55); scheiben(x, 2, 27, 8, ['#d9fff6', '#7df0d6'], 0, 2.4); x.globalAlpha = 1; goldrand(x, 98); });
    const strahlenkranz = () => vorrat('strahlenkranz', 270, 270, x => { blaetter(x, 99, 131, 24, ['#ffe08a', '#ff9a2b', '#ffcf45', '#f07a1f'], 0, 0.86); });
    const sonnenbild = () => vorrat('sonne', 216, 216, x => { x.globalAlpha = 0.62; scheiben(x, 72, 95, 28, ['#d9581f', '#f07a1f', '#ffb52e'], 0, 3); scheiben(x, 44, 72, 18, ['#ffb52e', '#ffcf45', '#f0a92c'], 0.1, 3); scheiben(x, 16, 44, 12, ['#ffe08a', '#ffd84a'], 0, 2.6); x.globalAlpha = 1; goldrand(x, 97); });
    const eisblume = () => vorrat('eisblume', 216, 216, x => { x.globalAlpha = 0.85; blaetter(x, 44, 98, 12, ['#8fe4ff', '#4fb8f0'], 0, 0.62); blaetter(x, 18, 74, 12, ['#d9f7ff', '#a9e8ff'], 0.262, 0.5); scheiben(x, 2, 22, 6, ['#ffffff', '#d9f7ff'], 0, 2.4); });
    // Eisfläche aus Schollen, die gleich zerspringt
    const schollen = () => vorrat('schollen', 212, 212, x => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [r0, r1, n] of [[66, 98, 13], [34, 66, 9], [0, 34, 5]]) for (let i = 0; i < n; i++) { const a = i / n * VOLL + r0, b = a + VOLL / n, m = (a + b) / 2 + (r() - 0.5) * 0.2, p = (q, w) => [Math.cos(w) * q, Math.sin(w) * q]; vieleck(x, [p(r0 + r() * 8, a), p(r1, a), p(r1 * 1.02, m), p(r1, b), p(r0 + r() * 8, b)]); x.fillStyle = ['#8fe4ff', '#d9f7ff', '#4fb8f0', '#6cc9f5'][Math.floor(r() * 4)]; x.globalAlpha = 0.72; x.fill(); x.globalAlpha = 1; x.strokeStyle = BLEI; x.lineWidth = 3; x.stroke(); } });
    const blitzstern = () => vorrat('blitzstern', 216, 216, x => { blaetter(x, 26, 98, 8, ['#b9a0ff', '#8f7bff'], 0, 0.55); blaetter(x, 20, 66, 8, ['#fff6c9', '#ffe14d'], 0.393, 0.5); scheiben(x, 0.5, 24, 8, ['#ffffff', '#fff6c9'], 0, 2); });
    const spiegel = () => vorrat('spiegel', 40, 74, x => { vieleck(x, [[0, -33], [15, -20], [15, 28], [-15, 28], [-15, -20]]); x.fillStyle = '#5fb8ea'; x.fill(); vieleck(x, [[0, -33], [-15, -20], [-15, 28], [-3, 28]]); x.fillStyle = '#d9f7ff'; x.fill(); vieleck(x, [[4, -24], [9, -20], [-4, 24], [-9, 24]]); x.fillStyle = '#ffffffcc'; x.fill(); vieleck(x, [[0, -33], [15, -20], [15, 28], [-15, 28], [-15, -20]]); x.strokeStyle = BLEI; x.lineWidth = 6; x.stroke(); x.strokeStyle = '#ffcf45'; x.lineWidth = 2.6; x.stroke(); });
    const farbrose = () => vorrat('farbrose', 216, 216, x => { blaetter(x, 50, 98, 10, PRISMA, 0, 0.9); scheiben(x, 24, 54, 10, PRISMA.slice().reverse(), 0.31, 3.4); scheiben(x, 1, 26, 5, ['#fff6c9', '#ffffff'], 0, 3); });
    // Vollmond aus Glas: silbern oder golden
    const vollmond = g => vorrat('mond' + g, 216, 216, x => {
      const f = g ? ['#ffe08a', '#ffcf45', '#f0a92c', '#fff6d0'] : ['#dfe8fb', '#b9c9ee', '#9fb4dc', '#f4f8ff']; x.fillStyle = f[1]; x.beginPath(); x.arc(0, 0, 92, 0, VOLL); x.fill();
      scheiben(x, 58, 92, 11, f, 0.2, 4.5); scheiben(x, 2, 58, 6, f.slice().reverse(), 0.5, 4.5); x.strokeStyle = BLEI; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 93, 0, VOLL); x.stroke(); x.strokeStyle = g ? '#fff3b8' : '#ffffff'; x.lineWidth = 3.5; x.stroke();
    });
    // Ring des Feuerwirbels in zwölf Drehungen, für schmale und weite Ringe eigene Bilder, damit die Linien gleich dick bleiben
    const WIRBEL = 12;
    function wirbelring(r, dreh) {
      const R = r < 45 ? 30 : 60, i = Math.floor(dreh / VOLL * WIRBEL) % WIRBEL;
      return [vorrat('wirbel' + R + '/' + i, 2 * R + 16, R * 0.72 + 16, x => {
        x.strokeStyle = BLEI; x.lineWidth = 13; x.beginPath(); x.ellipse(0, 0, R, R * 0.36, 0, 0, VOLL); x.stroke(); x.lineWidth = 8;
        for (let k = 0; k < 3; k++) { const g = i / WIRBEL * VOLL + k * 2.094; x.strokeStyle = FEUER[k]; x.beginPath(); x.ellipse(0, 0, R, R * 0.36, 0, g, g + 1.75); x.stroke(); }
      }), r / R];
    }
    // Wassersäule eines Geysirs, 100 breit, der Fuß bei y = 0
    const saeule = () => vorrat('saeule', 190, 330, x => {
      const l = [['#14917b', [[-30, -168], [-62, -196], [-84, -158], [-60, -168], [-26, -140]]], ['#14917b', [[30, -168], [62, -196], [84, -158], [60, -168], [26, -140]]], ['#0f7a68', [[-52, 0], [-32, -40], [-26, -110], [-36, -190], [-12, -206], [-10, 0]]], ['#1fae94', [[-10, 0], [-12, -206], [0, -238], [14, -206], [12, 0]]], ['#4fd6bb', [[12, 0], [14, -206], [36, -190], [26, -110], [32, -40], [52, 0]]], ['#d9fff6', [[-4, -14], [-6, -196], [0, -222], [7, -190], [5, -14]]]];
      x.translate(0, 125); for (const [f, p] of l) { vieleck(x, p); x.fillStyle = f; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 5; x.stroke(); }
      for (const [a, b, r] of [[-82, -150, 8], [82, -150, 8], [-58, -196, 11], [58, -198, 12], [-34, -206, 15], [34, -204, 15], [-14, -228, 15], [15, -230, 16], [0, -248, 12]]) { x.beginPath(); x.arc(a, b, r, 0, VOLL); x.fillStyle = b < -220 ? '#f2fffb' : '#a6f7e6'; x.fill(); x.lineWidth = 4; x.stroke(); }
    });

    // Ein Lichtband aus Glasscheiben, die nach außen wandern. gold: mit goldenem Rand
    function band(x, y, w, von, bis, breit, farben, a, gold) {
      if (bis - von < 6) return;
      cx.save(); cx.translate(x, y); cx.rotate(w); cx.globalAlpha = a;
      const spitze = Math.min(breit * 1.6, (bis - von) * 0.4), ende = bis - spitze, L = 44, form = d => { cx.beginPath(); cx.moveTo(von, -breit - d); cx.lineTo(ende, -breit - d); cx.lineTo(bis + d * 1.6, 0); cx.lineTo(ende, breit + d); cx.lineTo(von, breit + d); cx.fill(); };
      if (gold) { cx.fillStyle = BLEI; form(6.5); cx.fillStyle = '#ffcf45'; form(4.4); }
      cx.fillStyle = BLEI; form(2.2);
      for (let s = (uhr * 170) % (2 * L) - 2 * L + von, i = 0; s < ende; s += L, i++) { const l = Math.max(von, s + 1.2), r = Math.min(ende, s + L - 1.2); if (r > l) { cx.fillStyle = farben[i % 2]; cx.fillRect(l, -breit, r - l, breit * 2); } }
      cx.fillStyle = farben[0]; cx.beginPath(); cx.moveTo(ende + 1, -breit); cx.lineTo(bis, 0); cx.lineTo(ende + 1, breit); cx.fill();
      cx.globalAlpha = a * 0.75; cx.fillStyle = '#fffbe6'; cx.fillRect(von, -breit * 0.26, ende - von, breit * 0.52);
      cx.restore();
    }
    function schimmer(x, y, w, von, bis, breit, farbe, a) { cx.save(); cx.translate(x, y); cx.rotate(w); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = farbe; for (const [k, h] of [[2.2, 0.1], [1.5, 0.12]]) { cx.globalAlpha = a * h; cx.beginPath(); cx.moveTo(von, -breit * 0.6); cx.lineTo((von + bis) / 2, -breit * k); cx.lineTo(bis, 0); cx.lineTo((von + bis) / 2, breit * k); cx.lineTo(von, breit * 0.6); cx.fill(); } cx.restore(); }
    const SONNE = ['#ffd978', '#f5b02e'], MITTAG = ['#ffb52e', '#f07a1f'], drehung = p => p.aw == null ? 0 : p.w - p.aw, winkel = (p, a) => p.w - drehung(p) * (1 - a);
    // Gebrochene Strahlen des Prismas: [Richtung, Farbe]
    const farbstrahlen = (p, w, g) => Array.from({ length: p.n }, (_, i) => [G.Wirken.faecher(p, i) - p.w + g, PRISMA[w.bunt ? i % 4 : i % 5]]);

    // ---------- Am Boden ----------
    const UNTEN = {
      feld(S, p, w, M, da) {
        if (!da(p.x, p.y, p.r)) return;
        const q = Math.min(1, p.rest / p.dauer * 2.5);
        if (p.kalt) { cx.globalAlpha = 0.6 * q; const s = p.r * 2 / 152; stDreh(B.becken_e, p.x, p.y, (p.x + p.y) % 6, s, s); return; }
        // Versengter Boden mit etwas Glut, die Stücke einer Spur gehen ineinander über
        const s = p.r / 60, gross = w.form === 'sternenfall', n = gross ? 7 : 3; if (gross) leuchten(B.glutschein, p.x, p.y, p.r * 1.35, 0.7 * q); cx.globalAlpha = 0.55 * q; stDreh(brandfleck(), p.x, p.y, (p.x + p.y) % 6, s, s);
        for (let i = 0; i < n; i++) { const g = i * 2.1 + p.x, r = p.r * (gross ? 0.75 * Math.sqrt((i + 0.4) / n) : 0.3 + 0.2 * i), k = gross ? 1.7 : 1, h = 0.42 + 0.08 * Math.sin(uhr * 9 + i * 2 + p.x); cx.globalAlpha = 0.65 * q; FL(p.x + Math.cos(g) * r, p.y + Math.sin(g) * r, 0.12 * Math.sin(uhr * 7 + i), 0.42 * k, h * k); }
      },
      becken(S, p, w, M, da) {
        if (!da(p.x, p.y, w.radius)) return;
        const q = auftauchen(p, 3) * beginnen(p, 5), s = w.radius * 2 / 152 * (0.9 + 0.1 * q);
        cx.globalAlpha = (p.mal ? 0.45 : 0.62) * q; stDreh(B.becken, p.x, p.y, uhr * 0.08, s, s);
        for (const k of [0, 0.5]) { const r = (uhr * 0.7 + k) % 1; cx.globalAlpha = q * 0.6 * (1 - r); cx.strokeStyle = '#d9fff6'; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y, w.radius * r, 0, VOLL); cx.stroke(); }
      },
      quelle(S, p, w, M) {   // der Gral: eine Rosette aus Wasser und Gold, die mitgeht
        const q = auftauchen(p, 3), r = w.radius * (1 + 0.012 * Math.sin(uhr * 4)); leuchten(B.gruen, M.x, M.y, r * 1.35, 0.6); flach(gralbild(), M.x, M.y, r, uhr * 0.22, 0.62 * q); leuchten(B.goldschein, M.x, M.y, 74 + 6 * Math.sin(uhr * 5), 0.5);
        goldfunken(M.x, M.y, r * 0.66, 9, 0.9, ['#ffe08a', '#d9fff6', '#ffcf45']);
      },
      puls(S, p, w, M) { const q = 1 - p.rest / p.dauer, r = w.radius * (0.2 + 0.8 * (1 - (1 - q) ** 2)); reif(M.x, M.y, r, '#a6f7e6', 7 * (1 - q) + 1.5, 0.85 * (1 - q * q)); cx.globalAlpha = 0.8 * (1 - q); kreis(M.x, M.y, r, ['#d9fff6', '#ffe08a', '#7df0d6'], 18, 0.8, q); },
      walze(S, p, w, M) {   // Flammenkreis: Jede Walze zieht einen Bogen aus Feuer hinter sich her, bis zur nächsten
        if (p.ab == null) return;
        const q = auftauchen(p), g = winkel(p, M.a), r = Math.hypot(zw(p, 'x', M.a) - M.x, zw(p, 'y', M.a) - M.y), lang = VOLL / w.anzahl * 0.92, n = 12, b = w.radius * 0.85; cx.lineCap = 'butt';
        leuchten(B.glutschein, M.x + Math.cos(g - lang / 2) * r, M.y + Math.sin(g - lang / 2) * r, r * 0.75, 0.55 * q);
        for (let i = 0; i < n; i++) { const a = g - lang * i / n, k = 1 - i / n; cx.globalAlpha = 0.9 * q; for (const [farbe, d] of [['#2a0d06', b * (0.55 + 0.45 * k)], [i < 3 ? '#ffd23f' : i < 6 ? '#ff9a2b' : i < 9 ? '#e8480f' : '#a83210', b * (0.35 + 0.45 * k)]]) { cx.strokeStyle = farbe; cx.lineWidth = d; cx.beginPath(); cx.arc(M.x, M.y, r, a - lang / n * 0.93, a); cx.stroke(); } }
        for (let i = 0; i < 9; i++) { const a = g - (i + 0.5) * lang / 9, k = 1.55 - i * 0.09, d = (i % 2 ? 0.32 : -0.24) * b; cx.globalAlpha = q; FL(M.x + Math.cos(a) * (r + d), M.y + Math.sin(a) * (r + d) - 9, 0.2 * Math.sin(uhr * 8 + i * 2), k, k * (1.05 + 0.25 * Math.sin(uhr * 11 + i * 2))); }
      },
      welle(S, p, w, M, da) {
        const r = Math.max(6, p.r - w.radius * N.DT / 0.36 * (1 - M.a)), q = r / w.radius; if (!da(p.x, p.y, w.radius)) return;
        const evo = w.form !== 'frostwelle' && !p.klein; leuchten(B.eisschein, p.x, p.y, r * 1.25, (evo ? 0.85 : 0.55) * (1 - q * 0.5));
        if (evo) flach(eisblume(), p.x, p.y, r, p.x + q * 0.5, 0.62 * (1 - q * 0.45));
        cx.globalAlpha = 1 - q * q * 0.45; kreis(p.x, p.y, r, EIS, 26, 0.8 + 0.5 * q, p.x); if (r > 40) { cx.globalAlpha *= 0.6; kreis(p.x, p.y, r * 0.74, EIS, 16, 0.6, 1); }
        if (!evo) return;
        const n = w.bruch ? 22 : 14, k = (w.bruch ? 1.5 : 1.1) * (0.5 + 0.5 * q); for (let i = 0; i < n; i++) { const a = i / n * VOLL + p.x; cx.globalAlpha = 0.95 - 0.35 * q; stDreh(B.scherbe, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, a, k, k); }
        reif(p.x, p.y, r * 0.93, '#ffcf45', 2.4, 0.7 * (1 - q * 0.5));
      },
      bruch(S, p, w, M, da) {   // das Eis spannt sich, bevor es birst
        if (!da(p.x, p.y, p.r)) return;
        const q = 1 - p.rest / p.dauer; leuchten(B.eisschein, p.x, p.y, p.r * 1.2, 0.35 + 0.5 * q); flach(schollen(), p.x, p.y, p.r * (1 + 0.012 * q * Math.sin(uhr * 60)), p.x, 0.34 + 0.4 * q);
        cx.globalAlpha = 0.35 + 0.6 * q; cx.strokeStyle = '#ffffff'; cx.lineWidth = 3; cx.lineJoin = 'round'; cx.beginPath();
        for (let i = 0; i < 9; i++) { const a = i / 9 * VOLL + p.x; cx.moveTo(p.x, p.y); for (let k = 1; k <= 5; k++) { const r = p.r * q * k / 5, b = a + (k % 2 ? 0.13 : -0.13); cx.lineTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); } }
        cx.stroke();
      },
      wall(S, p, w, M, da) { if (!da(p.x, p.y, p.r)) return; const q = auftauchen(p, 3); leuchten(B.eisschein, p.x, p.y, p.r * 1.4, 0.55 * q); reif(p.x, p.y, p.r, '#a9e8ff', 12, 0.55 * q); zapfen(p, -1); },
      polar(S, p, w, M) {
        const q = auftauchen(p, 2) * beginnen(p, 3), F = ['#7dffcf', '#7de0ff', '#a98bff', '#ff9ad5', '#ffe08a'];
        leuchten(B.gruen, M.x, M.y, w.radius * 1.2, 0.42 * q); leuchten(B.lila, M.x, M.y, w.radius * 0.8, 0.4 * q);
        for (let i = 0; i < 5; i++) {
          const R = w.radius * (0.98 - i * 0.17), radius = g => R * (1 + 0.05 * Math.sin(g * (3 + i) + uhr * (1.6 + i * 0.4) * (i % 2 ? -1 : 1)) + 0.03 * Math.sin(g * 11 - uhr * 2 + i)), n = 56;
          cx.beginPath(); for (let k = 0; k < n; k++) { const g = k / n * VOLL, r = radius(g), h = w.radius * (0.2 + 0.1 * Math.sin(k * 2.4 + uhr * 3)); cx.moveTo(M.x + Math.cos(g) * r, M.y + Math.sin(g) * r); cx.lineTo(M.x + Math.cos(g) * (r - h), M.y + Math.sin(g) * (r - h)); }   // der Vorhang fällt nach innen
          cx.lineCap = 'butt'; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.24 * q; cx.strokeStyle = F[i]; cx.lineWidth = R * VOLL / n * 0.72; cx.stroke(); cx.globalCompositeOperation = 'source-over';
          cx.beginPath(); for (let k = 0; k <= n; k++) { const g = k / n * VOLL, r = radius(g); cx.lineTo(M.x + Math.cos(g) * r, M.y + Math.sin(g) * r); }
          cx.lineJoin = 'round'; cx.globalAlpha = 0.55 * q; cx.strokeStyle = BLEI; cx.lineWidth = 11; cx.stroke(); cx.globalAlpha = 0.85 * q; cx.strokeStyle = F[i]; cx.lineWidth = 6.5; cx.stroke(); cx.globalAlpha = 0.7 * q; cx.strokeStyle = '#f6fff9'; cx.lineWidth = 1.8; cx.stroke();
        }
        goldfunken(M.x, M.y, w.radius * 0.7, 10, 0.9 * q, ['#fff', '#7dffcf', '#ffe08a']);
      },
      stern(S, p, w, M, da) {   // zeigt, wo der Stern einschlägt
        const r = w.radius * (p.gross ? 1.6 : 1); if (!da(p.x, p.y, r)) return;
        const q = 1 - p.rest / p.dauer; cx.globalAlpha = 0.2 + 0.45 * q; cx.strokeStyle = p.gross ? '#ffcf45' : '#ff9a2b'; cx.lineWidth = p.gross ? 4.5 : 2; cx.beginPath(); cx.arc(p.x, p.y, r * (1.25 - 0.25 * q), 0, VOLL); cx.stroke();
      },
      wolke(S, p, w, M, da) { const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (da(x, y, w.radius)) leuchten(B.lila, x, y, w.radius * 1.08, 0.5 * auftauchen(p)); },
      auge(S, p, w, M) {   // die Bahn, in der der Sturm tobt
        const q = auftauchen(p, 3) * beginnen(p, 4); cx.globalAlpha = 0.34 * q; cx.strokeStyle = '#2a1b52'; cx.lineWidth = w.radius * 2; cx.beginPath(); cx.arc(M.x, M.y, w.kreis, 0, VOLL); cx.stroke();
        for (const [r, s] of [[-1, 1], [1, -1]]) reif(M.x, M.y, w.kreis + r * w.radius, r < 0 ? '#ffcf45' : '#a98bff', 3, 0.7 * q, [26, 9], uhr * 60 * s);
      },
      geysir(S, p, w, M, da) {   // der Boden reißt auf und brodelt
        if (!da(p.x, p.y, w.radius)) return;
        const q = Math.min(1, p.t / Wi.SPALT); if (p.los) return; leuchten(B.gruen, p.x, p.y, w.radius * 1.3 * q, 0.8 * q); reif(p.x, p.y, w.radius * (0.4 + 0.6 * q), '#7df0d6', 3, 0.7 * q, [12, 7], -uhr * 80);
        for (let i = 0; i < 6; i++) { const k = (uhr * 3 + i * 0.37) % 1, a = i * 2.4; cx.globalAlpha = q * (1 - k); cx.fillStyle = '#d9fff6'; cx.beginPath(); cx.arc(p.x + Math.cos(a) * w.radius * 0.45, p.y + Math.sin(a) * w.radius * 0.45 - k * 12, 5 * k + 1.5, 0, VOLL); cx.fill(); }
      },
      bann(S, p, w, M, da) {   // zeichnet sich in den Boden, bevor er ausbricht
        const x = p.folgt ? M.x : p.x, y = p.folgt ? M.y : p.y; if (!da(x, y, p.r)) return;
        const q = 1 - Math.max(0, p.rest / p.dauer), f = elementVon(p); leuchten(B[SCHEIN[f]], x, y, p.r * 1.2, 0.5 * q); flach(drudenfuss(f), x, y, p.r * (0.55 + 0.45 * Math.sqrt(q)), (1 - q) * 0.9, 0.25 + 0.6 * q);
      },
      strudel(S, p, w, M, da) {
        const x = p.folgt ? M.x : p.x, y = p.folgt ? M.y : p.y; if (!da(x, y, p.r)) return;
        const q = auftauchen(p, 4) * beginnen(p, 5), f = elementVon(p); leuchten(B[SCHEIN[f]], x, y, p.r * 1.25, 0.55 * q); flach(strudelbild(f), x, y, p.r * (0.7 + 0.3 * q), uhr * 5, (p.folgt ? 0.32 : 0.75) * q);
      },
      strahl(S, p, w, M) { const q = auftauchen(p, 6); band(M.x, M.y, p.w, 4, Wi.BRUCH, w.radius * (0.4 + 0.6 * q), [PRISMA[p.ton], PRISMA[p.ton]], 0.92 * q); },
      rad(S, p, w, M) {
        const q = auftauchen(p, 4) * beginnen(p, 6), g = winkel(p, M.a), form = p.klein ? '' : w.form;
        if (form === 'leuchtfeuer') {   // ein Fächer aus Licht zieht hinter dem Strahl her
          cx.save(); cx.translate(M.x, M.y); cx.rotate(g); cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { cx.globalAlpha = 0.075 * q; cx.fillStyle = '#ffd84a'; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, w.radius * 0.97, -0.28 * (i + 1), 0); cx.fill(); } cx.restore();
          leuchten(B.gelb, M.x, M.y, 170, 0.8 * q); band(M.x, M.y, g, 26, w.radius, w.breit * (0.5 + 0.5 * q), SONNE, 0.94 * q, true); flach(strahlenkranz(), M.x, M.y, 36, -uhr, 0.95 * q); flach(sonnenbild(), M.x, M.y, 36, uhr, 0.95 * q); return;
        }
        if (form === 'mittagssonne') {
          leuchten(B.gelb, M.x, M.y, w.radius * 1.25, 0.8 * q); flach(strahlenkranz(), M.x, M.y, w.radius * (0.87 + 0.02 * Math.sin(uhr * 6)), g * 0.4, 0.9 * q); flach(sonnenbild(), M.x, M.y, w.radius, -g * 0.5, 0.6 * q);
        } else leuchten(B.gelb, M.x, M.y, w.radius * 1.1, 0.35 * q);
        for (let i = 0; i < w.anzahl; i++) band(M.x, M.y, g + i / w.anzahl * VOLL, p.klein ? 4 : 30, w.radius, 8, form === 'mittagssonne' ? MITTAG : SONNE, 0.88 * q);
      },
      prisma(S, p, w, M) {
        const q = auftauchen(p, 6) * beginnen(p, 8), g = winkel(p, M.a), k = Wi.KRISTALL, l = w.zweig ? Wi.ZWEIG : Wi.BRUCH, evo = w.form !== 'prisma', x = M.x + Math.cos(g) * k, y = M.y + Math.sin(g) * k, strahlen = farbstrahlen(p, w, g);
        band(M.x, M.y, g, 26, k, w.radius * (0.4 + 0.6 * q), ['#fff6c9', '#ffe97a'], 0.92 * q, evo);
        if (w.bunt) {   // Regenbogen: farbige Bögen verbinden die Strahlen
          const a0 = strahlen[0][0], a1 = strahlen[strahlen.length - 1][0]; leuchten(B.gelb, x, y, 190, 0.45 * q);
          [0.94, 0.86, 0.78, 0.7].forEach((r, i) => { cx.lineCap = 'butt'; cx.globalAlpha = 0.85 * q; cx.beginPath(); cx.arc(x, y, l * r, a0, a1); cx.strokeStyle = BLEI; cx.lineWidth = 21; cx.stroke(); cx.strokeStyle = PRISMA[[0, 4, 3, 1][i]]; cx.lineWidth = 16; cx.stroke(); });
        }
        strahlen.forEach(([r, f], i) => {
          band(x, y, r, 8, l, w.radius * 0.8, [f, f], 0.85 * q);
          if (w.zweig) for (const z of [-1, 1]) band(x + Math.cos(r) * l, y + Math.sin(r) * l, r + z * Wi.GABEL, 4, Wi.ZWEIG, w.radius * 0.6, [PRISMA[(i + 2 + z) % 5], f], 0.85 * q);
        });
        if (w.zweig) for (const [r] of strahlen) flach(farbrose(), x + Math.cos(r) * l, y + Math.sin(r) * l, 26, uhr * 2.4 + r, 0.95 * q);
      }
    };

    // Strudellinse: Was den Sog selbst trägt, dreht ihn blass unter sich
    const SOG = ['walze', 'wirbel', 'flut', 'wolke', 'sichel', 'mond', 'prisma'];
    function sog(S, p, w, M, da) {
      if (w.sog !== 'traegt' || p.klein || p.zurueck || !SOG.includes(p.art)) return;
      let x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (p.art === 'prisma') { const g = winkel(p, M.a); x = M.x + Math.cos(g) * Wi.KRISTALL; y = M.y + Math.sin(g) * Wi.KRISTALL; }
      const r = w.radius + 75 * (1 + S.W.weite); if (da(x, y, r)) flach(strudelbild(elementVon(p)), x, y, r, uhr * 3.5, 0.34 * auftauchen(p, 4));
    }
    // Der Wall steht auf dem Boden: Was hinter der Mitte ist (-1), liegt unter den Figuren, was davor ist (1), über ihnen
    function zapfen(p, seite) {
      const n = Math.round(p.r / 4.6), hoch = beginnen(p, 5) * auftauchen(p, 3);
      for (let i = 0; i < n; i++) { const a = i / n * VOLL, s = Math.sin(a); if ((s < 0) !== (seite < 0)) continue; const turm = i % 5 === 0, g = turm ? 2 : 1 + 0.4 * ((i * 0.618) % 1), y = p.y + s * (p.r + (turm ? 0 : i % 2 ? 7 : -5)); cx.globalAlpha = 0.92; stDreh(B.zapfen, p.x + Math.cos(a) * p.r, y - (turm ? 34 : 18) * hoch, ((i * 7) % 5 - 2) * 0.07, g, g * hoch || 0.01); }
      cx.globalAlpha = 1;
    }
    // Wie weit ein Hieb gerade ausgeholt hat: [Fortschritt, von, bis, Drehsinn]
    const schwung = (p, M) => { const q = Math.max(0, Math.min(1, 1 - (p.rest + N.DT * (1 - M.a)) / p.dauer)), von = -1.3 * p.seite; return [q, von, von + 2.6 * (1 - (1 - q) ** 2) * p.seite, p.seite < 0]; };

    // ---------- Rollt oder streicht über den Boden ----------
    const BODEN = {
      walze(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), q = auftauchen(p), s = w.radius * 2 / 114;
        if (!da(x, y, w.radius * 2)) return; leuchten(B.glutschein, x, y, w.radius * (p.ab != null ? 2.4 : 1.9), 0.8 * q); cx.globalAlpha = q; stDreh(B.walze, x, y, uhr * 7 * (p.vx < 0 ? -1 : 1), s, s);
      },
      wirbel(S, p, w, M, da) {   // Feuersturm: ein Turm aus Feuerringen, der nach oben weiter wird und schwankt
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), q = auftauchen(p) * beginnen(p, 5); if (!da(x, y, w.radius * 3)) return;
        leuchten(B.glutschein, x, y, w.radius * 2.5, 0.95 * q); cx.globalAlpha = q; const R = w.radius;
        for (let i = 0; i < 8; i++) { const a = i / 8 * VOLL + uhr * 5; if (Math.sin(a) < 0) FL(x + Math.cos(a) * R * 0.85, y + R * 0.4 + Math.sin(a) * R * 0.34 - 10, 0, 1, 1.15); }
        for (let i = 0; i < 8; i++) { const r = R * (0.26 + i * 0.125), X = x + Math.sin(uhr * 6 + i * 0.8) * (3 + i * 2.4), Y = y + R * 0.42 - i * R * 0.31; const [s, k] = wirbelring(r, uhr * (12 - i) + i * 3); stDreh(s, X, Y, 0, k, k); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * VOLL + uhr * 5; if (Math.sin(a) >= 0) FL(x + Math.cos(a) * R * 0.85, y + R * 0.4 + Math.sin(a) * R * 0.34 - 10, 0, 1, 1.15); }
        goldfunken(x, y - R, R * 0.9, 6, q, ['#ffe08a', '#ff9a2b']);
      },
      flut(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (!da(x, y, w.radius)) return;
        const a = auftauchen(p, 5), s = w.radius / 98, g = richtung(p), c = Math.cos(g), n = Math.sin(g), evo = w.form !== 'flutwelle' && !p.klein;
        if (evo) leuchten(w.eis ? B.eisschein : B.gruen, x, y, w.radius * 1.4, 0.6 * a);
        for (const i of evo && !w.eis ? [3, 2, 1] : [2, 1]) { cx.globalAlpha = (w.eis ? 0.3 : 0.5) * a; stDreh(w.eis ? B.flut_e : B.flut, x - c * i * 20, y - n * i * 20, g, 0.8, s * (1 - i * 0.08)); }
        cx.globalAlpha = 0.94 * a; stDreh(w.eis ? B.flut_e : B.flut, x, y, g, (evo ? 1.25 : 1) + 0.08 * Math.sin(uhr * 14), s);
        if (!evo) return;
        if (w.eis) for (let i = -4; i <= 4; i++) { const d = i / 4.4 * w.radius, v = 12 - i * i * 1.1, k = 1.15 - Math.abs(i) * 0.08 + 0.12 * ((i * i * 0.618) % 1); cx.globalAlpha = a; stDreh(B.zapfen, x - n * d + c * v, y + c * d + n * v, g + 1.571 + i * 0.07, k, k * 1.15); }   // Eiszacken auf dem Kamm
        else for (let i = 0; i < 9; i++) { const d = ((i * 0.618) % 1 * 2 - 1) * w.radius, k = (uhr * 2.4 + i * 0.27) % 1; cx.globalAlpha = a * (1 - k); cx.fillStyle = i % 3 ? '#d9fff6' : '#ffe08a'; cx.beginPath(); cx.arc(x - n * d + c * (18 + k * 26), y + c * d + n * (18 + k * 26), 5 * (1 - k) + 1.5, 0, VOLL); cx.fill(); }   // Gischt
      },
      rad(S, p, w, M) { const g = winkel(p, M.a), q = auftauchen(p) * beginnen(p, 6); if (w.breit) { schimmer(M.x, M.y, g, 26, w.radius, w.breit * 1.2, '#ffd84a', q); return; } for (let i = 0; i < w.anzahl; i++) schimmer(M.x, M.y, g + i / w.anzahl * VOLL, 30, w.radius, 9, '#ffd84a', q); },
      auge(S, p, w, M) {   // zwei Kränze schwarzer Wolken, die gegeneinander ziehen
        const q = auftauchen(p, 3) * beginnen(p, 4); for (const [r, n, v, k] of [[w.kreis + w.radius * 0.42, 9, 0.5, 0.86], [w.kreis - w.radius * 0.34, 7, -0.7, 0.7]]) for (let i = 0; i < n; i++) { const a = i / n * VOLL + uhr * v; cx.globalAlpha = 0.8 * q; stDreh(B.wolke_d, M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, 0, k * (1 + w.radius / 700), k * (1 + w.radius / 700)); }
      },
      mond(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), q = auftauchen(p) * beginnen(p, 5), gold = p.gold; if (!da(x, y, 230)) return;
        schweif(M.x, M.y, Math.hypot(x - M.x, y - M.y), Math.atan2(y - M.y, x - M.x), Math.min(1.3, 190 / p.r), 1, gold ? ['#c9762f', '#f0a92c', '#ffe08a'] : ['#5a45d0', '#8f7bff', '#dfe8fb'], w.radius * 1.5, 0.5 * q);
        leuchten(gold ? B.goldschein : B.silber, x, y, w.radius * 2.1, 0.9 * q); flach(vollmond(gold), x, y, w.radius, uhr * 0.9, q);
      },
      geysir(S, p, w, M, da) { if (!p.los || !da(p.x, p.y, w.radius)) return; const q = grenze((p.t - Wi.SPALT) / 0.6); reif(p.x, p.y, w.radius * (0.5 + 0.6 * q), '#d9fff6', 8 * (1 - q) + 1, 0.9 * (1 - q)); },
      hieb(S, p, w, M) {   // die überstrichene Fläche. Die Klinge selbst liegt oben
        const [q, von, bis, um] = schwung(p, M), R = w.radius; cx.save(); cx.translate(M.x, M.y); cx.rotate(p.w);
        cx.beginPath(); cx.arc(0, 0, R, von, bis, um); cx.arc(0, 0, R * 0.52, bis, von + (bis - von) * 0.25, !um); cx.closePath();
        cx.globalAlpha = 0.6 * (1 - q * q); cx.fillStyle = '#c4d4f5'; cx.fill(); cx.strokeStyle = BLEI; cx.lineWidth = 3; cx.lineJoin = 'round'; cx.stroke(); cx.restore();
      },
      kranz(S, p, w, M) {   // die Bahn der Schwerter: breite Schweife unter den Figuren
        const g = winkel(p, M.a), q = auftauchen(p, w.ausfall ? 99 : 4) * beginnen(p, 5), r = w.radius * p.teil, gold = p.teil < 1; if (p.teil === 1) leuchten(B.lila, M.x, M.y, r * 1.35, 0.4 * q);
        reif(M.x, M.y, r, gold ? '#ffcf45' : '#b48cf5', 2, 0.45 * q); for (let i = 0; i < w.anzahl; i++) schweif(M.x, M.y, r, g + i / w.anzahl * VOLL - p.sinn * 0.15, 4.6 / w.anzahl, p.sinn, gold ? ['#c9762f', '#ffcf45', '#fff3b8'] : ['#5a45d0', '#8f7bff', '#e6dcff'], 46, 0.5 * q);
      }
    };

    // ---------- Über den Figuren ----------
    const spur = (p, x, y, farbe, breite, a, lang = 0.07) => { cx.globalAlpha = a; cx.strokeStyle = farbe; cx.lineCap = 'round'; cx.lineWidth = breite; cx.beginPath(); cx.moveTo(x - p.vx * lang, y - p.vy * lang); cx.lineTo(x, y); cx.stroke(); cx.globalAlpha = 1; };
    const OBEN = {
      wall(S, p, w, M, da) { if (da(p.x, p.y, p.r)) zapfen(p, 1); },
      jaeger(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), f = elementVon(p); if (!da(x, y, 40)) return;
        const q = auftauchen(p, 4) * (p.t < 0.3 && p.traf.length === 0 ? 0.4 + p.t * 2 : 1), v = 1 + 0.06 * Math.sin(uhr * 9 + p.y * 0.05);
        if (p.bild === 'vogel') { leuchten(B.glutschein, x, y, 58, 0.9 * q); for (const i of [3, 2, 1]) { cx.globalAlpha = q * 0.24 * (4 - i); FL(x - p.vx * 0.04 * i, y - p.vy * 0.04 * i, richtung(p) - 1.571, 1.4 - i * 0.24, 1.4 - i * 0.24); } cx.globalAlpha = q; stDreh(B.vogel, x, y, richtung(p), 1.02, 0.86 + 0.24 * Math.sin(uhr * 15 + p.x * 0.01)); }
        else if (p.bild === 'schwert') { leuchten(B.lila, x, y, 44, 0.8 * q); spur(p, x, y, '#b48cf5', 9, 0.5 * q); stDreh(B.schwert, x, y, richtung(p) + 1.571, 1.3, 1.3); }
        else { leuchten(B[SCHEIN[f]], x, y, 34, 0.75 * q); cx.globalAlpha = 0.3 * q; stDreh(B['geist_' + f], x - p.vx * 0.04, y - p.vy * 0.04, p.vx * 0.0014, 0.85, 0.85); cx.globalAlpha = 0.92 * q; stDreh(B['geist_' + f], x, y, p.vx * 0.0014, v, 2 - v); }
      },
      ball(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (!da(x, y, 60)) return;
        const g = Math.atan2(p.zy - p.y, p.zx - p.x), h = Math.sin(Math.PI * (1 - p.rest / p.dauer)) * 26, evo = w.vogel && !p.klein;
        for (let i = evo ? 5 : 3; i; i--) { const k = (evo ? 1.6 : 1.1) - i * 0.2; cx.globalAlpha = Math.max(0.1, 0.5 - i * 0.1); FL(x - Math.cos(g) * i * 11, y - h - Math.sin(g) * i * 11, g - 1.571, k, k); }
        cx.globalAlpha = 1; leuchten(B.glutschein, x, y - h, evo ? 82 : 48, 0.8); if (evo) stDreh(B.vogel, x, y - h, g, 1.25, 1.05 + 0.25 * Math.sin(uhr * 18)); else stDreh(B.ball, x, y - h, uhr * 9, 1, 1);
      },
      stern(S, p, w) {
        const q = Math.max(0, p.rest / p.dauer), x = p.x + 90 * q, y = p.y - 380 * q, k = p.gross ? 2.7 : 1.05;
        cx.globalAlpha = 0.35; FL(x + 13 * k, y - 50 * k, 0.23, 0.8 * k, 2.6 * k); cx.globalAlpha = 0.7; FL(x + 6 * k, y - 24 * k, 0.23, k, 1.8 * k); cx.globalAlpha = 1; if (p.gross) leuchten(B.goldschein, x, y, 120, 0.9); stDreh(B.stern, x, y, uhr * 7, k, k);
      },
      funke(S, p, w, M, da) { const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (da(x, y, 20)) { cx.globalAlpha = auftauchen(p, 6); FL(x, y, richtung(p) - 1.571, 0.85, 0.85); } },
      scherbe(S, p, w, M, da) { const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (da(x, y, 20)) { spur(p, x, y, '#a9e8ff', 4, 0.5); stDreh(B.scherbe, x, y, richtung(p), 0.95, 0.95); } },
      splitter(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), evo = !p.klein && w.form !== 'eispanzer', k = w.radius / 11 * (p.klein ? 0.9 : evo ? 1.25 : 1); if (!da(x, y, 30)) return;
        cx.globalAlpha = auftauchen(p, 8); if (evo) { spur(p, x, y, w.spiegel ? (p.zurueck ? '#ffe08a' : '#d9f7ff') : '#8fe4ff', 7, 0.45); cx.globalAlpha = auftauchen(p, 8); } stDreh(B.scherbe, x, y, richtung(p), k, k);
      },
      wolke(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a) - 46 + Math.sin(uhr * 2 + (p.ab || 0)) * 3; if (!da(x, y, 90)) return;
        const q = 0.9 * auftauchen(p) * beginnen(p, 4), s = (p.klein ? 0.3 : 0.75) + w.radius / 420;
        // Über der Zauberin wird sie durchscheinend, damit man sie nie aus den Augen verliert
        const zx = S.ax + (S.x - S.ax) * M.a, zy = S.ay + (S.y - S.ay) * M.a, d = Math.hypot((x - zx) / (B.wolke.w * s / 2 + 16), (y - zy) / (B.wolke.h * s / 2 + 32)); cx.globalAlpha = q * (0.28 + 0.72 * grenze((d - 0.65) / 0.45)); stDreh(B.wolke, x, y, 0, s, s);
      },
      flasche(S, p, w, M) { const q = 1 - p.rest / p.dauer; stDreh(B.flasche, zw(p, 'x', M.a), zw(p, 'y', M.a) - Math.sin(Math.PI * Math.min(1, q)) * 58, q * 9, 1, 1); },
      geysir(S, p, w, M, da) {   // die Säule schießt empor und fällt in sich zusammen
        if (!p.los || !da(p.x, p.y, 200)) return;
        const q = grenze((p.t - Wi.SPALT) / 0.6), h = Math.sin(Math.PI * Math.min(1, 0.18 + q * 0.82)) * (0.75 + w.radius / 260), b = (0.55 + w.radius / 200) * (1 - q * 0.35), s = saeule();
        cx.globalAlpha = 0.9 * (1 - q ** 4); stDreh(s, p.x, p.y - 125 * h, 0, b, h);
      },
      strahl(S, p, w, M) { const q = auftauchen(p, 6); schimmer(M.x, M.y, p.w, 4, Wi.BRUCH, w.radius, PRISMA[p.ton], q); leuchten(B.gelb, M.x, M.y, 34, 0.9 * q); },
      prisma(S, p, w, M) {
        const q = auftauchen(p, 6) * beginnen(p, 8), g = winkel(p, M.a), l = Wi.KRISTALL, x = M.x + Math.cos(g) * l, y = M.y + Math.sin(g) * l, evo = w.form !== 'prisma'; schimmer(M.x, M.y, g, 26, l, w.radius, '#ffe97a', q);
        leuchten(B.silber, x, y, evo ? 62 : 34, 0.9 * q); if (evo) { flach(farbrose(), x, y, w.zweig ? 38 : 44, uhr * 1.6, q); return; }
        cx.save(); cx.translate(x, y); cx.rotate(g); cx.globalAlpha = q; cx.lineJoin = 'round'; cx.lineWidth = 3; cx.strokeStyle = BLEI;
        for (const [f, a] of [['#f4f8ff', [[-11, 0], [9, -14], [4, 0]]], ['#a9bbdc', [[-11, 0], [4, 0], [9, 14]]]]) { cx.beginPath(); a.forEach(([u, v]) => cx.lineTo(u, v)); cx.closePath(); cx.fillStyle = f; cx.fill(); cx.stroke(); }
        cx.restore();
      },
      hieb(S, p, w, M) {
        const [q, von, bis, um] = schwung(p, M), R = w.radius; cx.save(); cx.translate(M.x, M.y); cx.rotate(p.w);
        cx.globalAlpha = 0.95 * (1 - q * q); cx.strokeStyle = '#ffffff'; cx.lineWidth = 3.5; cx.beginPath(); cx.arc(0, 0, R - 3, von + (bis - von) * 0.35, bis, um); cx.stroke();
        cx.globalAlpha = 1 - q ** 4; cx.rotate(bis); const s = R / 88; stDreh(B.schwert, R - 32 * s, 0, 1.571, s, s); cx.restore();
      },
      kranz(S, p, w, M) {
        const g = winkel(p, M.a), q = auftauchen(p, w.ausfall ? 99 : 4) * beginnen(p, 5), r = w.radius * p.teil, s = p.teil < 1 ? B.schwert_g : B.schwert;
        for (let i = 0; i < w.anzahl; i++) { const b = g + i / w.anzahl * VOLL; cx.globalAlpha = q; stDreh(s, M.x + Math.cos(b) * r, M.y + Math.sin(b) * r, b + (p.sinn > 0 ? 3.1416 : 0), 1.35, 1.12); }
      },
      sichel(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), evo = !p.klein && w.form !== 'mondsichel', s = w.radius * 2 / 64 * (p.splitter ? 0.62 : evo ? 1.15 : 1), b = evo && !p.splitter ? B.sichel_g : B.sichel; if (!da(x, y, 60)) return;
        if (evo) { leuchten(p.splitter ? B.silber : B.goldschein, x, y, w.radius * (p.splitter ? 1.1 : 2), 0.7); spur(p, x, y, p.splitter ? '#b9c9ee' : '#ffcf45', p.splitter ? 7 : 13, 0.38, 0.09); }
        cx.globalAlpha = 0.3; stDreh(b, x - p.vx * 0.03, y - p.vy * 0.03, uhr * 17 - 0.7, s, s); cx.globalAlpha = 1; stDreh(b, x, y, uhr * 17, s, s);
      }
    };

    // ---------- Gehört immer dazu ----------
    let blinkt = 0;   // bis wann die Spiegel aufblitzen
    const STETS = {
      spiegelsaal(S, w, M) {   // zwölf Spiegel in dem Abstand, in dem die Splitter umkehren
        const r = Wi.SPLITTER * w.dauer / 2 + 14, hell = S.wirkungen.some(p => p.art === 'splitter' && p.id === 'eispanzer' && Math.abs(p.t - p.dauer / 2) < 0.12); if (hell) blinkt = uhr + 0.15; const q = Math.max(0, Math.min(1, (blinkt - uhr) / 0.15));
        reif(M.x, M.y, r, '#6cc9f5', 2.4, 0.4); for (let i = 0; i < 12; i++) { const a = i / 12 * VOLL + uhr * 0.12; cx.globalAlpha = 0.5 + 0.45 * q; stDreh(spiegel(), M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, a + 1.571, 1.05, 1.05); if (q) leuchten(B.eisschein, M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, 46, 0.8 * q); }
      }
    };
    function malen(ebene, S, M, da) {
      if (ebene === UNTEN) for (const id in S.W.zauber) { const w = S.W.zauber[id]; if (STETS[w.form]) STETS[w.form](S, w, M); }
      for (const p of S.wirkungen) {
        const w = p.warte > 0 ? null : Wi.werteVon(S, p); if (!w) continue; const m = p.fest ? { x: p.x, y: p.y, a: M.a } : M;
        if (ebene === UNTEN) sog(S, p, w, m, da); if (ebene[p.art]) ebene[p.art](S, p, w, m, da); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      }
    }

    // ---------- Ereignisse ----------
    const EREIGNIS = {
      kette(e) { const p = e.weg.slice(1).map((z, i) => blitz(e.weg[i], z, 2.2, 10)); dazu(0.24, q => { cx.globalAlpha = 1 - q; p.forEach(blitzen); }); },
      zack(e) { const p = blitz([e.x, e.y], [e.zx, e.zy], 1.4, 7); dazu(0.14, q => { cx.globalAlpha = 1 - q; blitzen(p); }); },
      donner(e) {
        const stark = !e.klein, p = [blitz([e.x + zufall(-60, 60), e.y - (stark ? 440 : 320)], [e.x, e.y], stark ? 5.6 : 3.8, stark ? 22 : 17)];
        if (stark) for (const k of [-1, 1]) p.push(blitz([e.x + k * zufall(40, 90), e.y - zufall(150, 230)], [e.x + k * 8, e.y - 8], 2.4, 12));
        dazu(stark ? 0.42 : 0.3, q => { cx.globalAlpha = 1 - q; p.forEach(blitzen); }); dazu(stark ? 0.6 : 0.45, q => { leuchten(B.lila, e.x, e.y, e.r * 1.7, 0.9 * (1 - q)); flach(blitzstern(), e.x, e.y, e.r * (0.6 + 0.5 * Math.sqrt(q)), e.x, (1 - q) ** 1.5); }, true);
        splitterring(e.x, e.y, e.r, stark ? ['#fff6c9', '#b9a0ff', '#ffd84a'] : BLITZ, 0.4, stark ? 20 : 12); beben(stark ? 6 : 2.5);
      },
      einschlag(e) {
        splitterring(e.x, e.y, e.r, FEUER, e.gross ? 0.7 : 0.38, e.gross ? 34 : 16); splittern(e.x, e.y, FEUER, e.gross ? 26 : 6, e.gross ? 280 : 170, e.gross ? 9 : 6); beben(e.gross ? 7 : 1.5);
        dazu(e.gross ? 0.55 : 0.3, p => leuchten(e.gross ? B.goldschein : B.glutschein, e.x, e.y, e.r * (e.gross ? 2.1 : 1.7), 1 - p), true);
      },
      zerbricht(e) { splittern(e.x, e.y, WASSER, 8, 150, 5); dazu(0.3, p => { cx.globalAlpha = 1 - p; cx.strokeStyle = '#a6f7e6'; cx.lineWidth = 3; cx.beginPath(); cx.arc(e.x, e.y, e.r * (0.4 + 0.6 * p), 0, VOLL); cx.stroke(); }, true); },
      zerspringt(e) { splittern(e.x, e.y, EIS, 22, 260, 8); splitterring(e.x, e.y, e.r, EIS, 0.35, 20); beben(3); },
      bann(e) { const f = elementVon(e), b = drudenfuss(f); dazu(0.45, q => { leuchten(B[SCHEIN[f]], e.x, e.y, e.r * 1.5, 0.9 * (1 - q)); flach(b, e.x, e.y, e.r * (1 + 0.16 * q), 0, 0.75 * (1 - q)); }, true); splitterring(e.x, e.y, e.r * 1.15, SPLITTER[f], 0.35, 24); beben(2.5); },
      bruch(e) {
        splitterring(e.x, e.y, e.r, EIS, 0.5, 44); dazu(0.35, q => leuchten(B.eisschein, e.x, e.y, e.r * 1.3, 0.95 * (1 - q)), true); beben(8);
        dazu(0.5, q => { for (let i = 0; i < 18; i++) { const a = i / 18 * VOLL + e.x, r = e.r * (0.25 + (i % 3) * 0.25) + 110 * q; cx.globalAlpha = 1 - q; stDreh(B.scherbe, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r - 60 * Math.sin(Math.PI * q), a + q * 3, 1.7, 1.7); } });
      },
      zusammen(e) {   // zwei Wogen schlagen zusammen: Eine Wand aus Wasser schießt empor
        splittern(e.x, e.y, WASSER, 26, 320, 9); splitterring(e.x, e.y, e.r, WASSER.concat('#ffcf45'), 0.5, 30); beben(5); const s = saeule();
        dazu(0.35, q => leuchten(B.gruen, e.x, e.y, e.r * 1.5, 0.9 * (1 - q)), true); dazu(0.5, q => { const h = Math.sin(Math.PI * Math.min(1, 0.2 + q * 0.8)); cx.globalAlpha = 0.85 * (1 - q ** 3); for (const [d, k] of [[-0.42, 0.62], [0.42, 0.62], [0, 0.95]]) stDreh(s, e.x + d * e.r, e.y - 125 * h * k, 0, 0.9 * k, h * k || 0.01); });
      },
      geysir(e) { splittern(e.x, e.y - 20, WASSER, 9, 230, 6); dazu(0.3, q => leuchten(B.gruen, e.x, e.y, e.r * 1.6, 0.9 * (1 - q)), true); beben(2.5); },
      splittert(e) { splittern(e.x, e.y, KLINGE, 9, 190, 6); splitterring(e.x, e.y, 58, ['#ffcf45', '#f4f8ff', '#a9bbdc'], 0.35, 14); },
      seele(e) { dazu(0.35, q => { cx.globalAlpha = 0.7 * (1 - q); cx.strokeStyle = '#f4f0ff'; cx.lineWidth = 2.5; cx.beginPath(); cx.ellipse(e.x, e.y + 8, 6 + 16 * q, 3 + 7 * q, 0, 0, VOLL); cx.stroke(); }); },
      scherben(e) { splittern(e.x, e.y, EIS, 5, 150, 6); },
      funkenflug(e) { for (const [x, y] of e.zu) dazu(0.24, p => { cx.globalAlpha = 1 - p * 0.6; FL(e.x + (x - e.x) * p, e.y + (y - e.y) * p - Math.sin(p * 3.14) * 16, 0, 0.7, 0.7); }); },
      quelle(e) { splitterring(e.x, e.y, 150, WASSER.concat('#ffcf45'), 0.7, 28); },
      entwickelt(e, S) {   // eine Rosette blüht unter ihr auf
        const r = rosette(e.element), schein = B[SCHEIN[e.element]]; dazu(1.5, q => { const k = 1 - (1 - q) ** 3; leuchten(schein, S.x, S.y, 330 * k, 1 - q); flach(r, S.x, S.y, 60 + 230 * k, q * 1.4, q < 0.55 ? 0.9 : 0.9 * (1 - (q - 0.55) / 0.45)); }, true);
        splitterring(S.x, S.y, 260, SPLITTER[e.element], 1, 46); splittern(S.x, S.y, SPLITTER[e.element].concat('#ffcf45'), 40, 330, 10); beben(7);
      }
    };
    return { jetzt, malen, UNTEN, BODEN, OBEN, EREIGNIS, SCHEIN };
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
