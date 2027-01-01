// Malt die Zauber im Feld: was in S.wirkungen steht und die kurzen Effekte, die ihre Ereignisse auslösen. Liest den Spielstand nur.
// Vier Ebenen: UNTEN liegt am Boden, BODEN rollt oder streicht darüber, immer noch unter allen Gegnern, HOCH sind die Wolken über allen Gegnern, OBEN liegt über den Figuren. Dort steht nur, was
// fliegt, dazu schmale Klingen und Blitze. STETS: was zu einer Gestalt immer dazugehört, solange sie wach ist.
// Gezeigt wird nur, was wirkt: die Schadenszone und das, woraus der Schaden kommt. Kein Schein, kein Nachleuchten, keine Linie an der Grenze, kein
// Wackeln. Ein- und Ausblenden ist erlaubt. Evolutionen beeindrucken durch Form und Größe.
(function (G) {
  'use strict';
  // P: der Pinsel aus leinwand.js, mit seinen Hilfen zum Malen
  G.Zauberbilder = P => {
    const { BLEI, SPLITTER, FENSTERLICHT, vorrat, vieleck, leuchten, stDreh, kreis, blitz, blitzen, einschlagen, dazu, splittern, splitterring, grenze, zufall, beben } = P, N = G.Nacht, Wi = G.Wirken, Ln = G.Linsen;
    const { feuer: FEUER, eis: EIS, blitz: BLITZ, wasser: WASSER, licht: LICHT, klinge: KLINGE, gabe: GOLD } = SPLITTER, VOLL = 6.2832;
    const PRISMA = ['#ff5a72', '#6fa8ff', '#b48cf5', '#2fd6a0', '#ffb52e'];   // in der Reihenfolge, in der die Farben des Prismas wirken
    const SCHEIN = { feuer: 'glutschein', eis: 'eisschein', blitz: 'lila', wasser: 'gruen', licht: 'gelb', klinge: 'silber' }, elementVon = p => G.Zauber.ZAUBER[p.id].element;
    let cx = null, B = {}, uhr = 0;
    const jetzt = (c, b, u) => { cx = c; B = b; uhr = u; };

    // ---------- Hilfen ----------
    const zw = (p, n, a) => p['a' + n] == null ? p[n] : p['a' + n] + (p[n] - p['a' + n]) * a;
    const richtung = p => Math.atan2(p.vy, p.vx), auftauchen = (p, schnell) => Math.min(1, p.rest * (schnell || 4)), beginnen = (p, schnell) => Math.min(1, (p.dauer - p.rest) * schnell);
    // Ein Bild mit Umkreis 100 flach auf den Boden legen, so groß wie r
    const flach = (s, x, y, r, w, a) => { cx.globalAlpha = a; stDreh(s, x, y, w, r / 100, r / 100); cx.globalAlpha = 1; };
    const FL = (x, y, w, sx, sy) => stDreh(B.flamme, x, y, w, sx, sy);

    // Bilder, die einmal gemalt und dann kopiert werden, alle mit Umkreis 100
    const scheiben = (x, r0, r1, n, farben, dreh, zug) => { for (let i = 0; i < n; i++) { const a = i / n * VOLL + dreh, b = a + VOLL / n; x.beginPath(); x.arc(0, 0, r1, a, b); x.arc(0, 0, r0, b, a, true); x.closePath(); x.fillStyle = farben[i % farben.length]; x.fill(); x.strokeStyle = BLEI; x.lineWidth = zug || 3; x.stroke(); } };
    const blaetter = (x, r0, r1, n, farben, dreh, dick, zug) => { for (let i = 0; i < n; i++) { const a = i / n * VOLL + dreh, b = Math.PI / n * (dick || 0.8); vieleck(x, [[Math.cos(a - b) * r0, Math.sin(a - b) * r0], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a + b) * r0, Math.sin(a + b) * r0]]); x.fillStyle = farben[i % farben.length]; x.fill(); x.strokeStyle = BLEI; x.lineWidth = zug || 3; x.stroke(); } };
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
    // Berstlinse: ein Fenster, das von der Mitte aus in Scherben springt. Der äußere Rand ist der Umkreis, in dem es verletzt
    const berstbild = f => vorrat('berst' + f, 212, 212, x => {
      x.globalAlpha = 0.22; x.fillStyle = FENSTERLICHT[f]; x.beginPath(); x.arc(0, 0, 98, 0, VOLL); x.fill(); x.globalAlpha = 1; x.strokeStyle = BLEI;
      const rand = (i, k) => { const a = (i + (k % 2) * 0.5 + 0.18 * Math.sin(i * 7 + k * 3)) / 11 * VOLL, r = [0, 26, 60, 99][k]; return [Math.cos(a) * r, Math.sin(a) * r]; };
      for (let k = 1; k < 4; k++) for (let i = 0; i < 11; i++) {   // je Ring elf Scherben, nach außen größer und mit Lücken dazwischen
        const l = k === 1 ? [[0, 0], rand(i, 1), rand(i + 1, 1)] : k === 2 ? [rand(i, 1), rand(i + 1, 1), rand(i, 2)] : [rand(i, 2), rand(i, 3), rand(i + 1, 3)], m = l.reduce((s, p) => [s[0] + p[0] / 3, s[1] + p[1] / 3], [0, 0]);
        vieleck(x, l.map(p => [m[0] + (p[0] - m[0]) * 0.86, m[1] + (p[1] - m[1]) * 0.86])); x.fillStyle = k === 1 ? '#fff8e0' : SPLITTER[f][(i + k) % SPLITTER[f].length]; x.fill(); x.lineWidth = 2.6; x.stroke();
      }
      x.strokeStyle = FENSTERLICHT[f]; x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, 98, 0, VOLL); x.stroke();
    });
    // Vergeltungslinse: Acht rote Glasstücke liegen als Rüstung um sie. Die Welle ist ein Ring aus roten Zacken
    const panzerstueck = i => vorrat('ruestung' + i, 40, 30, x => {
      const l = [[-13, 7], [0, 9], [13, 7], [11, -5], [0, -9], [-11, -5]]; vieleck(x, l); x.fillStyle = i ? '#c21f45' : '#ff3b57'; x.fill(); vieleck(x, [[-13, 7], [0, 9], [0, -9], [-11, -5]]); x.fillStyle = '#ffffff38'; x.fill(); vieleck(x, l); x.strokeStyle = BLEI; x.lineWidth = 2.6; x.stroke();
    });
    // Sie liegt immer außen um die Hüllen des Eispanzers, sonst ginge sie darunter unter. weit: wie weit sie gerade aufspringt
    const ruesten = (S, x, y, weit, a) => { const r = (S.panzer ? huelle(S.panzer - 1) + 12 : 36) + weit; cx.globalAlpha = a; for (let i = 0; i < 8; i++) { const w = i / 8 * VOLL + uhr * 0.5; stDreh(panzerstueck(i % 2), x + Math.cos(w) * r, y + Math.sin(w) * r, w + 1.571, 0.95, 0.95); } cx.globalAlpha = 1; };
    const vergeltungsbild = () => vorrat('vergeltung', 212, 212, x => { blaetter(x, 70, 99, 18, ['#ff3b57', '#c21f45', '#ff8a9c'], 0, 0.8); x.globalAlpha = 0.85; scheiben(x, 58, 72, 18, ['#8a1745', '#c21f45', '#ff5a70'], 0.17, 3); });
    // Glutlinse: ein kleiner Glasrhombus in der Farbe des Elements
    const funkebild = f => vorrat('glutfunke' + f, 30, 30, x => { vieleck(x, [[0, -13], [8, 0], [0, 13], [-8, 0]]); x.fillStyle = FENSTERLICHT[f]; x.fill(); vieleck(x, [[0, -13], [8, 0], [0, 0]]); x.fillStyle = '#fff8e0'; x.fill(); vieleck(x, [[0, -13], [8, 0], [0, 13], [-8, 0]]); x.strokeStyle = BLEI; x.lineWidth = 2.4; x.stroke(); });
    // Siegellinse: Fünf Glasstücke im Kreis, dem Gegner auf den Leib gebrannt. n davon leuchten
    const siegelbild = (f, n) => vorrat('siegel' + f + n, 40, 40, x => {
      const N = Ln.SIEGEL, ort = (a, r) => { const w = a / N * VOLL - 1.5708; return [Math.cos(w) * r, Math.sin(w) * r]; };
      x.globalAlpha = 0.55; x.fillStyle = BLEI; x.beginPath(); x.arc(0, 0, 17, 0, VOLL); x.fill(); x.globalAlpha = 1;
      for (let i = 0; i < N; i++) {
        vieleck(x, [ort(i - 0.42, 15), ort(i, 17.5), ort(i + 0.42, 15), ort(i + 0.36, 6), ort(i - 0.36, 6)]); x.fillStyle = i < n ? FENSTERLICHT[f] : '#2b2740'; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 2; x.stroke();
        if (i < n) { const [a, b] = ort(i, 11.5); x.fillStyle = '#fff8e0'; x.beginPath(); x.arc(a, b, 2.2, 0, VOLL); x.fill(); }
      }
    });
    const siegelgroesse = e => e.elite || e.art === 'engel' ? Math.max(0.85, e.r / 26) : Math.max(0.42, e.r / 36);
    // x, y: Mitte der Figur. Trägt er Siegel mehrerer Zauber, sieht man die, von denen am meisten da sind
    function siegel(e, x, y) {
      let id = '', n = 0; for (const k in e.siegel) if (e.siegel[k][0] > n) { id = k; n = e.siegel[k][0]; } if (!n) return;
      const g = siegelgroesse(e); stDreh(siegelbild(G.Zauber.ZAUBER[id].element, n), x, y, 0, g, g);
    }
    // Querschlägerlinse: eine Murmel aus Glas, darin windet sich ein buntes Band. Umkreis 100
    const murmel = f => vorrat('murmel' + f, 216, 216, x => {
      x.fillStyle = BLEI; x.beginPath(); x.arc(0, 0, 100, 0, VOLL); x.fill(); x.save(); x.beginPath(); x.arc(0, 0, 86, 0, VOLL); x.clip(); x.fillStyle = '#e8f6ff'; x.fillRect(-90, -90, 180, 180);
      [FENSTERLICHT[f], '#ffffff', SPLITTER[f][2], '#ffcf45'].forEach((c, i) => { x.strokeStyle = c; x.lineWidth = 34; x.beginPath(); x.moveTo(-100, -70 + i * 38); x.bezierCurveTo(-30, -130 + i * 38, 30, 20 + i * 38, 100, -50 + i * 38); x.stroke(); });
      x.restore(); x.fillStyle = '#ffffffd0'; x.beginPath(); x.ellipse(-34, -42, 24, 14, -0.7, 0, VOLL); x.fill();
    });
    // Jagdlinse: ein Stern aus Licht, und wie er am Ziel zerspringt
    // Stern mit n Zacken, jede aus einer hellen und einer dunklen Hälfte
    const zackenstern = (x, ri, ra, n, hell, dunkel, dreh) => { for (let i = 0; i < n; i++) { const a = i / n * VOLL + (dreh || 0), b = Math.PI / n, p = (r, w) => [Math.cos(w) * r, Math.sin(w) * r]; for (const [s, c] of [[-1, hell], [1, dunkel]]) { vieleck(x, [[0, 0], p(ri, a + s * b), p(ra, a)]); x.fillStyle = c; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 3; x.stroke(); } } };
    const lichtstern = f => vorrat('lichtstern' + f, 216, 216, x => { zackenstern(x, 42, 98, 4, FENSTERLICHT[f], SPLITTER[f][1], 0.785); zackenstern(x, 38, 99, 4, '#fffbe6', '#ffe08a'); x.beginPath(); x.arc(0, 0, 25, 0, VOLL); x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 5; x.stroke(); });
    const sternbruch = f => vorrat('sternbruch' + f, 212, 212, x => { zackenstern(x, 60, 99, 8, FENSTERLICHT[f], SPLITTER[f][1], 0.393); zackenstern(x, 44, 90, 8, '#fffbe6', '#ffe08a'); x.beginPath(); x.arc(0, 0, 26, 0, VOLL); x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 3; x.stroke(); });
    // Schattenlinse: die dunkle Gestalt des Besiegten mit einem Rand in der Farbe des Elements, und die Splitter, in die sie zerspringt
    const schattenbild = (art, f) => { const s = B[art]; return vorrat('schatten' + art + f, s.w + 8, s.h + 8, x => {
      for (const [farbe, d] of [[FENSTERLICHT[f], 2.6], ['#171028', 0]]) for (let i = 0; i < (d ? 12 : 1); i++) {
        const c = document.createElement('canvas'); c.width = s.c.width; c.height = s.c.height; const y = c.getContext('2d'); y.drawImage(s.c, 0, 0); y.globalCompositeOperation = 'source-atop'; y.globalAlpha = d ? 1 : 0.86; y.fillStyle = farbe; y.fillRect(0, 0, c.width, c.height);
        if (d) { for (let k = 0; k < 12; k++) x.drawImage(c, -s.w / 2 + Math.cos(k / 12 * VOLL) * d, -s.h / 2 + Math.sin(k / 12 * VOLL) * d, s.w, s.h); break; } x.drawImage(c, -s.w / 2, -s.h / 2, s.w, s.h);
      }
    }); };
    const schattenbruch = f => vorrat('schattenbruch' + f, 212, 212, x => {   // dunkle Scherben, die nach außen fliegen, dazwischen Splitter in der Farbe des Elements
      const stueck = (a, r, l, b, c) => { const p = (q, s) => [Math.cos(a) * (r + q) - Math.sin(a) * s, Math.sin(a) * (r + q) + Math.cos(a) * s]; vieleck(x, [p(-l, b * 0.3), p(-l * 0.2, -b), p(l, 0), p(l * 0.1, b)]); x.fillStyle = c; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 3; x.stroke(); };
      for (let i = 0; i < 11; i++) { const a = i / 11 * VOLL; stueck(a, 74, 24, 13, ['#3a2b5e', '#5a478c', '#2a2047'][i % 3]); stueck(a + 0.286, 52, 15, 7, i % 2 ? FENSTERLICHT[f] : '#6f5aa8'); } for (let i = 0; i < 6; i++) stueck(i / 6 * VOLL + 0.2, 24, 15, 10, ['#5a478c', '#3a2b5e'][i % 2]);
    });
    // Risslinse: Sprünge im Boden, von der Mitte aus verzweigt, und die Platten, die danach hochbrechen
    const sprungnetz = f => vorrat('sprungnetz' + f, 212, 212, x => {
      const n = 9, ort = (i, k) => { const a = ((i % n) + 0.3 * Math.sin(i % n * 7.3) + 0.16 * Math.sin((i % n) * 3.1 + k * 2.4)) / n * VOLL, r = [0, 26, 52, 76, 98][k] * (k && k < 4 ? 1 + 0.14 * Math.sin((i % n) * 5 + k) : 1); return [Math.cos(a) * r, Math.sin(a) * r]; }, wege = [];
      for (let i = 0; i < n; i++) { wege.push([0, 1, 2, 3, 4].map(k => ort(i, k))); for (const k of [1, 2, 3]) if ((i * 2 + k) % 3) wege.push([ort(i, k), ort(i + 1, k)]); }
      for (const [c, d] of [[BLEI, 7], [FENSTERLICHT[f], 3.4], ['#fff8e0', 1.3]]) { x.strokeStyle = c; x.lineWidth = d; for (const l of wege) { x.beginPath(); l.forEach(([a, b]) => x.lineTo(a, b)); x.stroke(); } }
    });
    const platten = f => vorrat('platten' + f, 212, 212, x => {
      let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, p = (q, a) => [Math.cos(a) * q, Math.sin(a) * q]; x.strokeStyle = BLEI; x.lineWidth = 3;
      for (const [r0, r1, n] of [[58, 98, 11], [14, 55, 7]]) for (let i = 0; i < n; i++) { const a = i / n * VOLL + r0, b = a + VOLL / n * 0.86, m = (a + b) / 2, k = r() * 10; vieleck(x, [p(r0 + k, a), p(r1 - r() * 10, a + 0.05), p(r1, m), p(r1 - r() * 14, b), p(r0 + k * 0.5, b)]); x.fillStyle = i % 3 === 2 ? FENSTERLICHT[f] : ['#5b6580', '#474f69', '#6d7896'][Math.floor(r() * 3)]; x.fill(); x.stroke(); }
    });
    // Rankenlinse: gläserne Dornenranken winden sich hinaus, darauf Rosen in der Farbe des Elements
    const rosenbusch = f => vorrat('rosenbusch' + f, 216, 216, x => {
      x.globalAlpha = 0.42; x.fillStyle = '#12593a'; x.beginPath(); x.arc(0, 0, 97, 0, VOLL); x.fill(); x.globalAlpha = 1; const ort = (i, u) => { const a = i / 7 * VOLL + u * 1.5 + 0.12 * Math.sin(i * 5), r = 12 + 84 * u; return [Math.cos(a) * r, Math.sin(a) * r, a]; };
      const blatt = (a, b, w, g, c) => { const p = (q, s) => [a + Math.cos(w) * q * g - Math.sin(w) * s * g, b + Math.sin(w) * q * g + Math.cos(w) * s * g]; vieleck(x, [p(0, 0), p(8, -5.5), p(19, 0), p(8, 5.5)]); x.fillStyle = c; x.strokeStyle = BLEI; x.lineWidth = 2.4; x.fill(); x.stroke(); };
      for (let i = 0; i < 7; i++) for (const [u, s] of [[0.2, 1], [0.42, -1], [0.62, 1], [0.8, -1], [0.9, 1]]) { const [a, b, w] = ort(i, u); blatt(a, b, w + s * 0.95, 1 + 0.3 * u, ['#3fae66', '#23804a', '#6fcf7c'][(i + Math.round(u * 10)) % 3]); }
      for (const [c, d] of [[BLEI, 9], ['#2f9e5c', 4.6], ['#9be8a0', 1.4]]) { x.strokeStyle = c; x.lineWidth = d; for (let i = 0; i < 7; i++) { x.beginPath(); for (let u = 0; u <= 1.001; u += 0.1) { const [a, b] = ort(i, u); x.lineTo(a, b); } x.stroke(); } }
      x.lineWidth = 2; x.strokeStyle = BLEI; for (let i = 0; i < 7; i++) for (const u of [0.35, 0.6, 0.82]) { const [a, b, w] = ort(i, u), k = u === 0.6 ? 1 : -1, n = w + k * 1.1; vieleck(x, [[a + Math.cos(w + 1.6) * 4, b + Math.sin(w + 1.6) * 4], [a + Math.cos(n) * 13, b + Math.sin(n) * 13], [a - Math.cos(w + 1.6) * 4, b - Math.sin(w + 1.6) * 4]]); x.fillStyle = '#d9ffd0'; x.fill(); x.stroke(); }
      const rose = (a, b, g) => { x.save(); x.translate(a, b); x.scale(g, g); scheiben(x, 5, 12, 5, SPLITTER[f], a, 2); scheiben(x, 0.5, 6, 3, ['#fff8e0', SPLITTER[f][0]], b, 1.6); x.restore(); };
      for (let i = 0; i < 7; i++) { const [a, b] = ort(i, 0.94); rose(a, b, 1.15); const [c, d] = ort(i, 0.5); if (i % 2) rose(c, d, 0.95); } rose(0, 0, 1.4);
    });
    // Der doppelte Winkel über einem Gegner: Er nimmt mehr Schaden. In einer Farbe von der Elementlinse, bunt von der Vielfaltlinse
    const BUNT = ['feuer', 'licht', 'wasser', 'blitz'], offen = f => vorrat('offen' + f, 22, 18, x => {
      const arme = [[-6, -4], [6, -4], [-6, 2], [6, 2]]; x.lineCap = 'round';
      for (const dick of [6.4, 3]) arme.forEach(([a, y], i) => { x.strokeStyle = dick > 5 ? BLEI : FENSTERLICHT[f === 'bunt' ? BUNT[i] : f]; x.lineWidth = dick; x.beginPath(); x.moveTo(a, y - 1.5); x.lineTo(0, y + 3.5); x.stroke(); });
    });
    // x: Mitte der Figur, y: knapp über ihrem Kopf
    function marken(S, e, x, y) {
      const g = e.elite || e.art === 'engel' ? 1.5 : 1, l = Object.keys(e.anfaellig || {}).filter(f => e.anfaellig[f] > S.zeit); if (Object.values(e.vielfalt || {}).some(t => t > S.zeit)) l.push('bunt');
      l.forEach((f, i) => stDreh(offen(f), x + (i - (l.length - 1) / 2) * 14 * g, y - 1, 0, g * 0.85, g * 0.85));
    }
    // Rosette, die bei einer Evolution unter der Zauberin aufblüht
    const rosette = f => vorrat('rosette' + f, 212, 212, x => { scheiben(x, 66, 98, 24, SPLITTER[f].concat('#ffcf45'), 0, 3.4); blaetter(x, 30, 72, 12, SPLITTER[f], 0.13, 0.95); scheiben(x, 12, 32, 12, GOLD, 0, 2.6); goldrand(x, 99); });
    // glühendes Glas unter den Flammen: unregelmäßige Scherben, damit eine Spur nicht wie eine Kette aus Rädern aussieht
    const brandglas = n => vorrat('brandglas' + n, 156, 156, x => {
      const rand = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * VOLL + n * 1.3, r = 56 + 12 * Math.sin(i * 2.4 + n * 3); return [Math.cos(a) * r, Math.sin(a) * r]; }), m = [14 * Math.cos(n * 2), 12 * Math.sin(n * 2)]; x.lineJoin = 'round'; x.strokeStyle = BLEI; x.lineWidth = 3;
      for (let i = 0; i < 9; i += 2) { vieleck(x, [m, rand[i], rand[(i + 1) % 9], rand[Math.min(9, i + 2) % 9]]); x.fillStyle = ['#8a2410', '#5c160a', '#a83210', '#701c0b', '#b83c12'][(i / 2 + n) % 5]; x.fill(); x.stroke(); }
    });
    // Drei Flammen nebeneinander, als ein Bild je Gegner und eng beschnitten: Auch leere Fläche kostet beim Malen, und im Gedränge brennen Hunderte. FUSS: so weit liegt ihr Fuß unter der Bildmitte
    const FUSS = 15, lohe = () => vorrat('lohe', 42, 33, x => { x.translate(0, FUSS); for (const [f, k, w] of [[-12, 0.72, -0.16], [12, 0.8, 0.16], [0, 1.12, 0]]) { x.save(); x.translate(f, 0); x.rotate(w); x.drawImage(B.flamme.c, -B.flamme.w * k / 2, -B.flamme.h * k, B.flamme.w * k, B.flamme.h * k); x.restore(); } });
    // Wer brennt, dem lodern Flammen von den Füßen herauf. (x, y): seine Füße
    function brennt(e, x, y) { const q = uhr * 9 + e.nr, g = e.r / 15, h = g * (0.92 + 0.12 * Math.sin(q)); stDreh(lohe(), x, y - FUSS * h, 0.07 * Math.sin(q * 0.7), g, h); }
    // Wer verbrennt, vergeht in einem Auflodern
    function verbrennen(e) { const g = e.r / 15; dazu(0.42, q => { cx.globalAlpha = 1 - q * q; const h = g * (1.1 + 0.75 * Math.sin(Math.min(1, q * 1.5) * 1.571)); stDreh(lohe(), e.x, e.y + e.r - FUSS * h, 0, g * (1.25 - 0.45 * q), h); cx.globalAlpha = 1; }); }
    // Explosion aus Glas, so groß wie ihr Umkreis
    const knall = () => vorrat('knall', 212, 212, x => { blaetter(x, 52, 99, 14, ['#e8480f', '#ff9a2b', '#d93a10'], 0, 0.95); blaetter(x, 30, 74, 10, ['#ffc53d', '#ff9a2b'], 0.2, 0.9); scheiben(x, 2, 36, 7, ['#ffe08a', '#fff3b8'], 0.1, 3); });
    // Nimmt einem Bild die Mitte, damit man die Zauberin und nahe Gegner erkennt: innen bleibt nur ein Hauch, ab r1 ist es voll da
    const lichten = (x, r0, r1, weg) => { const g = x.createRadialGradient(0, 0, r0, 0, 0, r1); g.addColorStop(0, 'rgba(0,0,0,' + weg + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(-r1, -r1, r1 * 2, r1 * 2); x.globalCompositeOperation = 'source-over'; };
    const gralbild = () => vorrat('gral', 216, 216, x => { x.globalAlpha = 0.8; scheiben(x, 70, 96, 20, ['#14917b', '#0f7a68', '#1fae94'], 0, 3); scheiben(x, 36, 70, 12, ['#1fae94', '#2bc4a6'], 0.26, 3); scheiben(x, 12, 36, 8, ['#2bc4a6', '#7df0d6'], 0, 2.4); lichten(x, 16, 58, 0.7); x.globalAlpha = 0.6; blaetter(x, 17, 47, 8, ['#f0b94a', '#ffdf8a'], 0, 0.55); x.globalAlpha = 1; goldrand(x, 98); });
    // Geschoss der Sonnenuhr: eine kleine Sonne wie auf alten Uhren, gerade und geschwungene Strahlen im Wechsel. n: Farbe, von Morgengold bis Abendrot
    const TAGESLAUF = [['#fffbe6', '#ffe98a', '#ffd23f'], ['#fff3b8', '#ffd23f', '#ffb52e'], ['#ffe98a', '#ffb52e', '#ff9226'], ['#ffd98a', '#ff9226', '#f26a1b'], ['#ffc08a', '#f26a1b', '#d63c1a']];
    const kleinesonne = n => vorrat('kleinesonne' + n, 216, 216, x => {
      const [hell, mitte, rand] = TAGESLAUF[n]; x.lineJoin = 'round'; x.strokeStyle = BLEI; x.lineWidth = 9;
      for (let i = 0; i < 12; i++) { x.save(); x.rotate(i / 12 * VOLL); x.beginPath(); if (i % 2) { x.moveTo(44, -13); x.lineTo(84, 0); x.lineTo(44, 13); } else { x.moveTo(42, -17); x.bezierCurveTo(62, -24, 70, 4, 101, -10); x.bezierCurveTo(84, 14, 66, 22, 42, 15); } x.closePath(); x.stroke(); x.fillStyle = i % 2 ? mitte : rand; x.fill(); x.restore(); }
      x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 50, 0, VOLL); x.fillStyle = mitte; x.fill(); x.stroke(); x.beginPath(); x.arc(0, 0, 32, 0, VOLL); x.fillStyle = hell; x.fill(); x.lineWidth = 5; x.stroke();
    });
    const sonnenbild = () => vorrat('sonne', 216, 216, x => { blaetter(x, 70, 99, 24, ['#ffe08a', '#ff9a2b', '#ffcf45', '#f07a1f'], 0, 0.86); x.globalAlpha = 0.72; scheiben(x, 50, 74, 24, ['#d9581f', '#f07a1f', '#ffb52e'], 0, 3); scheiben(x, 30, 50, 14, ['#ffb52e', '#ffcf45', '#f0a92c'], 0.1, 3); scheiben(x, 12, 30, 10, ['#ffe08a', '#ffd84a'], 0, 2.6); lichten(x, 22, 68, 0.78); });
    // Was der Tsunami stehen lässt: flaches Wasser ohne Bleiruten, damit die Flächen ineinanderlaufen, mit ein paar Kräuselungen
    const lache = () => vorrat('lache', 216, 216, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 98); g.addColorStop(0, '#118797'); g.addColorStop(0.8, '#0d6577'); g.addColorStop(1, '#0d657766'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 98, 0, VOLL); x.fill(); x.strokeStyle = '#a6f7e6'; x.lineCap = 'round'; x.lineWidth = 3.6; for (const [r, a, l] of [[74, 0.4, 0.6], [42, 1.9, 0.9], [66, 3.1, 0.7], [30, 4.6, 0.9], [80, 5.1, 0.45]]) { x.beginPath(); x.arc(0, 0, r, a, a + l); x.stroke(); } });
    // Scherbenfrost: So birst das Eis um einen Gegner, ein Kranz aus Scherben
    const eisstern = () => vorrat('eisstern', 212, 212, x => { const raute = (a, r0, r1, b, f) => { const c = Math.cos(a), n = Math.sin(a), m = r0 + (r1 - r0) * 0.36; for (const [k, i] of [[1, 0], [-1, 1]]) { vieleck(x, [[c * r0, n * r0], [c * m - n * b * k, n * m + c * b * k], [c * r1, n * r1]]); x.fillStyle = f[i]; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 2.4; x.lineJoin = 'round'; x.stroke(); } };
      for (let i = 0; i < 9; i++) raute(i / 9 * VOLL, 44, 98, 11, ['#d9f7ff', '#4fb8f0']); for (let i = 0; i < 9; i++) raute((i + 0.5) / 9 * VOLL, 24, 62, 9, ['#ffffff', '#8fe4ff']); });
    // Die Welle des Scherbenfrosts: ein hoher Kristall aus drei Flächen. Seine Spitze liegt 62 neben der Mitte des Bildes, sie zeigt den Rand der Welle
    const eiszacke = n => vorrat('eiszacke' + n, 132, 52, x => {
      const [hell, mitte, dunkel] = [['#ffffff', '#8fe4ff', '#2c8bd0'], ['#d9f7ff', '#4fb8f0', '#2377bd'], ['#f2fdff', '#a9e8ff', '#4fb8f0']][n]; x.translate(62, 0); x.lineJoin = 'round'; x.strokeStyle = BLEI; x.lineWidth = 4.5;
      for (const [f, p] of [[dunkel, [[0, 0], [-46, 19], [-124, 0], [-60, 4]]], [mitte, [[0, 0], [-60, 4], [-124, 0], [-58, -6]]], [hell, [[0, 0], [-58, -6], [-124, 0], [-46, -19]]]]) { vieleck(x, p); x.fillStyle = f; x.fill(); x.stroke(); }
    });
    // Ein Kranz aus Kristallen wächst mit der Welle, steht, solange das Eis hält, und zerspringt mit ihm. bruch: 0 heil bis 1 zersprungen. Sie wachsen erst außerhalb der Hüllen des Eispanzers und reichen nie hinein
    function eiskranz(x, y, r, dreh, bruch) {
      const n = 22, lang = Math.min(1, Math.max(0, r - 47) / 97); if (!lang) return;
      for (const [um, k, tief, art] of [[0.5, 0.62, 0.9, 1], [0, 1, 1, 0]]) for (let i = 0; i < n; i++) {
        const a = (i + um) / n * VOLL + dreh, s = lang * k * (0.5 + 0.14 * ((i * 7) % 3)) * (1 - 0.5 * bruch), R = r * tief - 62 * s - bruch * 26 * ((i * 5) % 3) / 2; cx.globalAlpha = 1 - bruch * bruch;
        stDreh(eiszacke(art), x + Math.cos(a) * R, y + Math.sin(a) * R, a + bruch * 0.7 * ((i % 2) * 2 - 1), s, s);
      }
    }
    const eisblume = () => vorrat('eisblume', 216, 216, x => { x.globalAlpha = 0.85; blaetter(x, 44, 98, 12, ['#8fe4ff', '#4fb8f0'], 0, 0.62); blaetter(x, 18, 74, 12, ['#d9f7ff', '#a9e8ff'], 0.262, 0.5); scheiben(x, 2, 22, 6, ['#ffffff', '#d9f7ff'], 0, 2.4); });
    // Eisfläche aus Schollen, die gleich zerspringt
    const schollen = () => vorrat('schollen', 212, 212, x => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [r0, r1, n] of [[66, 98, 13], [34, 66, 9], [0, 34, 5]]) for (let i = 0; i < n; i++) { const a = i / n * VOLL + r0, b = a + VOLL / n, m = (a + b) / 2 + (r() - 0.5) * 0.2, p = (q, w) => [Math.cos(w) * q, Math.sin(w) * q]; vieleck(x, [p(r0 + r() * 8, a), p(r1, a), p(r1 * 1.02, m), p(r1, b), p(r0 + r() * 8, b)]); x.fillStyle = ['#8fe4ff', '#d9f7ff', '#4fb8f0', '#6cc9f5'][Math.floor(r() * 4)]; x.globalAlpha = 0.72; x.fill(); x.globalAlpha = 1; x.strokeStyle = BLEI; x.lineWidth = 3; x.stroke(); } });
    const blitzstern = () => vorrat('blitzstern', 216, 216, x => { x.lineJoin = 'round'; blaetter(x, 26, 98, 8, ['#a77bff', '#7f4fe6'], 0, 0.62, 2); blaetter(x, 20, 66, 8, ['#fff2a6', '#f2cf4a'], 0.393, 0.55, 2); scheiben(x, 0.5, 24, 8, ['#ece4ff', '#a077f2'], 0, 2); });   // die Farben des Blitzes, gedämpft, denn viele liegen nebeneinander
    // Donnerkeil: ein schwerer Keil aus Glas, die Spitze unten, und die Platten, die er aus dem Boden bricht
    const donnerkeil = () => vorrat('donnerkeil', 104, 214, x => {
      x.lineJoin = 'round'; for (const [f, p] of [['#5b46c4', [[0, 100], [-42, -34], [-30, -76], [-15, -44]]], ['#a392f5', [[0, 100], [-15, -44], [17, -40]]], ['#46359c', [[0, 100], [17, -40], [28, -82], [42, -30]]], ['#cfc4ff', [[-30, -76], [-6, -100], [28, -82], [17, -40], [-15, -44]]]]) { vieleck(x, p); x.fillStyle = f; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 4.5; x.stroke(); }
      vieleck(x, [[4, -36], [-8, 6], [0, 4], [-3, 44], [9, -4], [1, -2], [10, -36]]); x.fillStyle = '#ffe14d'; x.fill(); x.lineWidth = 2; x.stroke();   // der Blitz, der darin steckt
    });
    const keilbruch = () => vorrat('keilbruch', 212, 212, x => {
      let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, p = (q, a) => [Math.cos(a) * q, Math.sin(a) * q]; x.lineJoin = 'round';
      const n = 11, w = Array.from({ length: n }, (_, i) => (i + 0.5 * r()) / n * VOLL); w.push(w[0] + VOLL);
      for (let i = 0; i < n; i++) { const a = w[i] + 0.05, b = w[i + 1] - 0.05, m = a + (b - a) * (0.3 + 0.4 * r()), innen = 20 + r() * 26; vieleck(x, [p(innen, m), p(60 + r() * 14, a), p(97, a + 0.04), p(90 + r() * 8, m), p(97, b - 0.04), p(56 + r() * 14, b)]); x.fillStyle = ['#3d3474', '#4d4292', '#332b62'][i % 3]; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 4; x.stroke(); }
    });
    const spiegel = () => vorrat('spiegel', 40, 74, x => { vieleck(x, [[0, -33], [15, -20], [15, 28], [-15, 28], [-15, -20]]); x.fillStyle = '#5fb8ea'; x.fill(); vieleck(x, [[0, -33], [-15, -20], [-15, 28], [-3, 28]]); x.fillStyle = '#d9f7ff'; x.fill(); vieleck(x, [[4, -24], [9, -20], [-4, 24], [-9, 24]]); x.fillStyle = '#ffffffcc'; x.fill(); vieleck(x, [[0, -33], [15, -20], [15, 28], [-15, 28], [-15, -20]]); x.strokeStyle = BLEI; x.lineWidth = 6; x.stroke(); x.strokeStyle = '#ffcf45'; x.lineWidth = 2.6; x.stroke(); });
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

    // Ein Lichtband aus Glasscheiben, die nach außen wandern. gold: mit goldenem Rand, spitz: auch innen spitz, wenn es frei beginnt
    function band(x, y, w, von, bis, breit, farben, a, gold, spitz) {
      if (bis - von < 6) return;
      cx.save(); cx.translate(x, y); cx.rotate(w); cx.globalAlpha = a;
      const spitze = Math.min(breit * 1.6, (bis - von) * 0.4), ende = bis - spitze, L = 44, form = d => { cx.beginPath(); cx.moveTo(von, -breit - d); cx.lineTo(ende, -breit - d); cx.lineTo(bis + d * 1.6, 0); cx.lineTo(ende, breit + d); cx.lineTo(von, breit + d); if (spitz) cx.lineTo(von - spitze - d * 1.6, 0); cx.fill(); };
      if (gold) { cx.fillStyle = BLEI; form(6.5); cx.fillStyle = '#ffcf45'; form(4.4); }
      cx.fillStyle = BLEI; form(2.2);
      for (let s = (uhr * 170) % (2 * L) - 2 * L + von, i = 0; s < ende; s += L, i++) { const l = Math.max(von, s + 1.2), r = Math.min(ende, s + L - 1.2); if (r > l) { cx.fillStyle = farben[i % 2]; cx.fillRect(l, -breit, r - l, breit * 2); } }
      cx.fillStyle = farben[0]; cx.beginPath(); cx.moveTo(ende + 1, -breit); cx.lineTo(bis, 0); cx.lineTo(ende + 1, breit); cx.fill(); if (spitz) { cx.beginPath(); cx.moveTo(von, -breit); cx.lineTo(von - spitze, 0); cx.lineTo(von, breit); cx.fill(); }
      cx.globalAlpha = a * 0.75; cx.fillStyle = '#fffbe6'; cx.fillRect(von, -breit * 0.26, ende - von, breit * 0.52);
      cx.restore();
    }
    const SONNE = ['#ffd978', '#f5b02e'], MITTAG = ['#ffb52e', '#f07a1f'], LASER = ['#fff6c9', '#ffe97a'], drehung = p => p.aw == null ? 0 : p.w - p.aw, winkel = (p, a) => p.w - drehung(p) * (1 - a);
    // Lichtkegel des Leuchtfeuers, so breit wie sein Schaden: innen weiß, außen bernstein, und Ringe aus hellem Glas laufen darin nach außen.
    // auf: wie weit er offen ist, blitz: wie weiß er gerade aufflammt
    // LAMPE: so weit draußen beginnt der Kegel im Bild, außerhalb der Hüllen des Eispanzers und des Lebensbalkens. Weh tut er schon von ihr an
    let LAMPE = 70;
    // Der Platz der Zauberin: So weit um sie herum bleibt das Bild anderer Zauber frei. Ohne Hüllen beginnen Strahlen dicht bei ihr, mit Hüllen oder der Rüstung der
    // Vergeltungslinse außerhalb davon. Kommt oder geht eine Hülle, gleitet er, damit nichts springt. Auf den Schaden hat das keinen Einfluss
    const huellen = S => S.panzer > 0 ? huelle(S.panzer - 1) * 1.12 : 33, platzVon = S => huellen(S) + (Ln.inNot(S) ? 24 : 11);
    let platz = 44, vorhin = 0;
    function platzNeu(S) { const dt = Math.max(0, Math.min(0.1, uhr - vorhin)); vorhin = uhr; platz += (platzVon(S) - platz) * Math.min(1, dt * 14); LAMPE = Math.max(70, platz + 18); }
    // Ihre Fläche mit allen Hüllen, die Explosionen über den Gegnern aussparen
    const flaeche = (S, x, y) => { const h = S.panzer > 0 ? huelle(S.panzer - 1) + 3 : 0; cx.ellipse(x, y, Math.max(25, h), Math.max(36, h * 1.12), 0, 0, VOLL); };
    function lichtkegel(x, y, r, w, auf, a, weiss) {
      const bis = Wi.bisZumRand(r) + 60, h = d => Wi.kegel(w, d) * auf, keil = (t, d) => vieleck(cx, [[LAMPE, -h(LAMPE) * t - d], [bis, -h(bis) * t - d], [bis, h(bis) * t + d], [LAMPE, h(LAMPE) * t + d]]);
      cx.save(); cx.translate(x, y); cx.rotate(r); cx.globalAlpha = a;
      for (const [t, f] of [[1, '#ee9626'], [0.68, '#ffcb3d'], [0.3, '#fffbe6']]) { keil(t, 2); cx.fillStyle = BLEI; cx.fill(); keil(t, 0); cx.fillStyle = f; cx.fill(); }
      keil(1, 0); cx.clip(); const G = 1.3, lauf = uhr * 4.5 % 2, bogen = d => { cx.moveTo(d, -h(d)); cx.quadraticCurveTo(d + h(d) * 0.7, 0, d, h(d)); };
      for (let k = -2; k < 11; k += 2) { const d = LAMPE * G ** (k + lauf), e = d * G; if (e < LAMPE) continue; cx.beginPath(); bogen(d); cx.lineTo(e, h(e)); cx.quadraticCurveTo(e + h(e) * 0.7, 0, e, -h(e)); cx.closePath(); cx.fillStyle = '#fff6c98c'; cx.fill(); cx.beginPath(); bogen(d); bogen(e); cx.strokeStyle = BLEI; cx.lineWidth = 2; cx.stroke(); }
      if (weiss > 0) { cx.globalAlpha = a * weiss * 0.7; keil(1, 0); cx.fillStyle = '#fffbe6'; cx.fill(); }
      cx.restore();
    }
    // Die Linse vor der Lampe, aus geschliffenen Scheiben in Gold gefasst. Sie glüht auf, bevor der Kegel aufblitzt. hell: 0 bis 1
    function lampe(x, y, r, hell, a) {
      cx.save(); cx.translate(x, y); cx.rotate(r); cx.lineJoin = 'round'; const teil = (u, v, r0, r1) => { cx.beginPath(); cx.arc(0, 0, r1, u, v); cx.arc(0, 0, r0, v, u, true); cx.closePath(); };
      cx.globalAlpha = a; teil(-0.42, 0.42, LAMPE - 14, LAMPE + 3); cx.strokeStyle = BLEI; cx.lineWidth = 7; cx.stroke(); cx.strokeStyle = '#ffcf45'; cx.lineWidth = 3.4; cx.stroke();
      for (const [u, v, f] of [[-0.42, -0.27, '#b8651a'], [-0.27, -0.12, '#e08a22'], [-0.12, 0.12, '#ffcf45'], [0.12, 0.27, '#e08a22'], [0.27, 0.42, '#b8651a']]) { teil(u, v, LAMPE - 14, LAMPE + 3); cx.globalAlpha = a; cx.fillStyle = f; cx.fill(); cx.globalAlpha = a * hell * 0.85; cx.fillStyle = '#fffbe6'; cx.fill(); cx.globalAlpha = a; cx.strokeStyle = BLEI; cx.lineWidth = 2; cx.stroke(); }
      cx.restore();
    }
    // Scherbe des Kaleidoskops, Umkreis 100
    const raute = f => vorrat('raute_k' + f, 212, 212, x => { const um = [[98, 0], [0, 70], [-98, 0], [0, -70]]; x.lineJoin = 'round'; vieleck(x, um); x.fillStyle = f; x.fill(); vieleck(x, [[98, 0], [-98, 0], [0, -70]]); x.fillStyle = '#ffffff40'; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 7; vieleck(x, um); x.stroke(); }), SCHERBENFARBE = ['#f2b532', '#fff0c8', '#b17cf5', '#33bd8e'];   // jedes Muster hat nur eine Farbe. Blau gehört dem Eis

    const huelle = i => 37 + i * 8;   // Umkreis der i-ten Schicht des Eispanzers

    // ---------- Am Boden ----------
    const UNTEN = {
      feld(S, p, w, M, da) {
        if (!da(p.x, p.y, p.r)) return;
        const q = Math.min(1, p.rest / p.dauer * 2.5);
        if (p.nass) { flach(lache(), p.x, p.y, p.r, (p.x + p.y) % 6, 0.5 * q); return; }
        // Der Boden brennt: Flammen auf glühendem Glas, so weit, wie es weh tut
        const s = p.r / 66 * 0.8, n = Math.abs(Math.round(p.x + p.y)) % 3; cx.globalAlpha = (S.evo && S.evo[p.id] === 'feuersturm' && !p.klein ? 0.85 : 0.5) * q; stDreh(brandglas(n), p.x, p.y, 0, s, s);
        for (let i = 0; i < 3; i++) { const g = i * 2.1 + p.x, r = p.r * (0.2 + 0.2 * i), k = (0.8 + 0.12 * Math.sin(uhr * 9 + i * 2 + p.x)) * Math.min(1, p.r / 26); cx.globalAlpha = 0.92 * q; FL(p.x + Math.cos(g) * r, p.y + Math.sin(g) * r - 5, 0.14 * Math.sin(uhr * 7 + i), k * 0.85, k * q); }
      },
      becken(S, p, w, M, da) {
        const r = w.radius * (p.gross || 1); if (!da(p.x, p.y, r)) return;
        const q = auftauchen(p, 3) * beginnen(p, 5), s = r * 2 / 152 * (0.9 + 0.1 * q);
        cx.globalAlpha = (p.mal ? 0.45 : 0.62) * q; stDreh(B.becken, p.x, p.y, uhr * 0.08, s, s);
        for (const k of [0, 0.5]) { const weit = (uhr * 0.7 + k) % 1; cx.globalAlpha = q * 0.6 * (1 - weit); cx.strokeStyle = '#d9fff6'; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y, r * weit, 0, VOLL); cx.stroke(); }
      },
      quelle(S, p, w, M) {   // der Gral: eine Rosette aus Wasser und Gold, die mitgeht
        const q = auftauchen(p, 3), r = w.radius * (1 + 0.012 * Math.sin(uhr * 4)); flach(gralbild(), M.x, M.y, r, uhr * 0.22, 0.66 * q);
      },
      puls(S, p, w, M) { const q = 1 - p.rest / p.dauer, r = w.radius * (0.2 + 0.78 * (1 - (1 - q) ** 2)); cx.globalAlpha = 0.95 * (1 - q * q); kreis(M.x, M.y, r, ['#d9fff6', '#ffe08a', '#7df0d6'], 24, 1.15, q); },
      walze(S, p, w, M) {   // Flammenkreis: Der Ring brennt, wo er gelegt wurde, von einer Walze bis zur nächsten
        if (p.mx == null) return;
        const q = auftauchen(p), g = winkel(p, M.a), X = p.mx, Y = p.my, r = Math.hypot(zw(p, 'x', M.a) - X, zw(p, 'y', M.a) - Y), lang = VOLL / w.anzahl * 0.92, n = 12, b = w.radius * 0.85; cx.lineCap = 'butt';
        for (let i = 0; i < n; i++) { const a = g - lang * i / n, k = 1 - i / n; cx.globalAlpha = 0.9 * q; for (const [farbe, d] of [['#2a0d06', b * (0.55 + 0.45 * k)], [i < 3 ? '#ffd23f' : i < 6 ? '#ff9a2b' : i < 9 ? '#e8480f' : '#a83210', b * (0.35 + 0.45 * k)]]) { cx.strokeStyle = farbe; cx.lineWidth = d; cx.beginPath(); cx.arc(X, Y, r, a - lang / n * 0.93, a); cx.stroke(); } }
        for (let i = 0; i < 9; i++) { const a = g - (i + 0.5) * lang / 9, k = 1.55 - i * 0.09, d = (i % 2 ? 0.32 : -0.24) * b; cx.globalAlpha = q; FL(X + Math.cos(a) * (r + d), Y + Math.sin(a) * (r + d) - 9, 0.2 * Math.sin(uhr * 8 + i * 2), k, k * (1.05 + 0.25 * Math.sin(uhr * 11 + i * 2))); }
      },
      welle(S, p, w, M, da) {
        const r = Math.max(6, p.r - Wi.WELLE * N.DT * (1 - M.a)), q = r / w.radius; if (!da(p.x, p.y, w.radius)) return;
        const evo = w.bruch && !p.klein;
        if (evo) flach(eisblume(), p.x, p.y, r, p.x + q * 0.5, 0.62 * (1 - q * 0.45));
        cx.globalAlpha = 1 - q * q * 0.45; kreis(p.x, p.y, r * 0.96, EIS, 26, 0.8 + 0.5 * q, p.x); if (r > 40) { cx.globalAlpha *= 0.6; kreis(p.x, p.y, r * 0.74, EIS, 16, 0.6, 1); }
        if (!evo) return;
        const n = 22, k = 1.5 * (0.5 + 0.5 * q); for (let i = 0; i < n; i++) { const a = i / n * VOLL + p.x; cx.globalAlpha = 0.95 - 0.35 * q; stDreh(B.scherbe, p.x + Math.cos(a) * r * 0.94, p.y + Math.sin(a) * r * 0.94, a, k, k); }
      },
      kettenfrost(S, p, w, M, da) {   // Scherbenfrost: erst die Welle, die zündet, danach birst das Eis dort, wo die Vereisten stehen
        if (!p.gezuendet || !p.sprung) { if (da(p.x, p.y, w.radius)) eiskranz(p.x, p.y, p.gezuendet ? p.r : Math.max(6, p.r - Wi.WELLE * N.DT * (1 - M.a)), p.x, 0); return; }
        const q = Math.max(0, p.seit - N.DT * (1 - M.a)) / Wi.EIS.nachbild; if (q < 1) for (const [nr, x, y] of p.alt) if (da(x, y, 70)) flach(eisstern(), x, y, 54 * (0.4 + 0.6 * (1 - (1 - q) ** 3)), nr, 1 - q ** 3);
        if (q < 1 && p.sprung === 1 && da(p.x, p.y, w.radius)) eiskranz(p.x, p.y, p.r, p.x, q);
      },
      bruch(S, p, w, M, da) {   // das Eis spannt sich, bevor es birst
        if (!da(p.x, p.y, p.r)) return;
        const q = 1 - p.rest / p.dauer; flach(schollen(), p.x, p.y, p.r * (1 + 0.012 * q * Math.sin(uhr * 60)), p.x, 0.34 + 0.4 * q);
        cx.globalAlpha = 0.35 + 0.6 * q; cx.strokeStyle = '#ffffff'; cx.lineWidth = 3; cx.lineJoin = 'round'; cx.beginPath();
        for (let i = 0; i < 9; i++) { const a = i / 9 * VOLL + p.x; cx.moveTo(p.x, p.y); for (let k = 1; k <= 5; k++) { const r = p.r * q * k / 5, b = a + (k % 2 ? 0.13 : -0.13); cx.lineTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); } }
        cx.stroke();
      },
      polar(S, p, w, M, da) {   // ein Vorhang aus Licht, quer zu seiner Bahn, in Falten. Er steht auf seiner Schadenszone und füllt sie ganz
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (!da(x, y, w.radius + 80)) return;
        const q = auftauchen(p, 1.6) * beginnen(p, 2), F = ['#7dffcf', '#5fc9ff', '#9a7dff', '#f58ad0'], T = Wi.VORHANG.tief, R = w.radius, n = 44, tief = 2 * T / F.length;
        cx.save(); cx.translate(x, y); cx.rotate(richtung(p)); cx.lineJoin = 'round';
        F.forEach((f, i) => {
          // Zu den Enden hin läuft er aus, und der ganze Vorhang schlägt dieselben Falten
          const a = -T + tief * i, b = a + tief, ort = (d, k) => [d * (1 - Math.abs(2 * k / n - 1) ** 5 * 0.8) + (Math.sin(k * 0.55 + uhr * 1.6) * 9 + Math.sin(k * 0.23 - uhr) * 8), -R + 2 * R * k / n], l = (d, u) => { const s = []; for (let k = 0; k <= n; k++) s.push(ort(d, u ? n - k : k)); return s; };
          cx.fillStyle = f; vieleck(cx, l(a).concat(l(b, true))); cx.globalAlpha = 0.58 * q; cx.fill(); cx.strokeStyle = BLEI; cx.lineWidth = 3.4; cx.globalAlpha = 0.85 * q; cx.stroke();
          for (let k = 0; k < n; k++) { const h = Math.sin(k * 1.1 + uhr * 2.2); cx.fillStyle = h > 0 ? '#ffffff' : '#1c1240'; cx.globalAlpha = 0.42 * q * Math.abs(h); vieleck(cx, [ort(a, k), ort(b, k), ort(b, k + 1), ort(a, k + 1)]); cx.fill(); }
        });
        cx.restore();
      },
      geysir(S, p, w, M, da) {   // der Boden reißt auf und brodelt
        if (!da(p.x, p.y, w.radius)) return;
        const q = Math.min(1, p.t / Wi.SPALT); if (p.los) return; const s = w.radius * 2 / 152 * (0.35 + 0.65 * q); cx.globalAlpha = 0.5 * q; stDreh(B.becken, p.x, p.y, -uhr * 2, s, s);
        for (let i = 0; i < 6; i++) { const k = (uhr * 3 + i * 0.37) % 1, a = i * 2.4; cx.globalAlpha = q * (1 - k); cx.fillStyle = '#d9fff6'; cx.beginPath(); cx.arc(p.x + Math.cos(a) * w.radius * 0.45, p.y + Math.sin(a) * w.radius * 0.45 - k * 12, 5 * k + 1.5, 0, VOLL); cx.fill(); }
      },
      bann(S, p, w, M, da) {   // zeichnet sich in den Boden, bevor er ausbricht
        const x = p.folgt ? M.x : p.x, y = p.folgt ? M.y : p.y; if (!da(x, y, p.r)) return;
        const q = 1 - Math.max(0, p.rest / p.dauer), f = elementVon(p); flach(drudenfuss(f), x, y, p.r * (0.55 + 0.45 * Math.sqrt(q)), (1 - q) * 0.9, 0.25 + 0.6 * q);
      },
      strudel(S, p, w, M, da) {
        const q = auftauchen(p, 4) * beginnen(p, 5), f = elementVon(p), malen = (x, y) => { if (da(x, y, p.r)) flach(strudelbild(f), x, y, p.r * (0.7 + 0.3 * q), uhr * 5, (p.folgt ? 0.4 : 0.75) * q); };   // mehrere zugleich sind zarter, sonst übertönten sie den Zauber
        if (p.folgt) for (const [a, b] of Ln.strudelmitten(w)) malen(M.x + a, M.y + b); else malen(p.x, p.y);
      },
      riss(S, p, w, M, da) { if (!da(p.x, p.y, p.r)) return; const q = 1 - Math.max(0, p.rest / p.dauer); flach(sprungnetz(elementVon(p)), p.x, p.y, p.r * (0.35 + 0.65 * Math.min(1, q * 2.4)), p.x, 0.95); },   // springt schnell auf, dann wartet es
      busch(S, p, w, M, da) { if (!da(p.x, p.y, p.r)) return; const q = auftauchen(p, 2.5) * beginnen(p, 3.5); flach(rosenbusch(elementVon(p)), p.x, p.y, p.r * (0.3 + 0.7 * q), p.x + (1 - q) * 0.8, 0.92 * q); },
      rad(S, p, w, M) {   // geht auf, dreht sich und verblasst, außer das nächste schließt direkt an. Zu sehen ist es erst außerhalb des Platzes der Zauberin
        const q = dabei(S, p, 4, 2), g = winkel(p, M.a), sonne = w.form === 'mittagssonne' && !p.klein; if (sonne && gleiche(S, p)[0] === p) flach(sonnenbild(), M.x, M.y, w.radius * (0.7 + 0.3 * (nahtlos.get(p) ? 1 : beginnen(p, 4))), -g * 0.5, 0.72 * nurEiner(S, p, 4, 2));
        for (let i = 0; i < w.anzahl; i++) band(M.x, M.y, g + i / w.anzahl * VOLL, p.klein ? 4 : platz + 13, w.radius * (sonne ? 0.8 : 1), sonne ? 7 : 9, sonne ? MITTAG : SONNE, 0.9 * q, false, !p.klein);
      },
      muster(S, p, w, M) {   // Kaleidoskop: Die Scherben fügen sich von innen nach außen und klappen am Ende wieder zu
        const g = winkel(p, M.a); for (const [a, d, r, k, quer] of Wi.scherben(p, w, g)) { const q = grenze((p.dauer - p.rest) * 6 - k * 0.6) * grenze(p.rest * 5 - (2 - k) * 0.4); if (q <= 0) continue; cx.globalAlpha = q; const s = r / 100 * 1.12; stDreh(raute(SCHERBENFARBE[p.nummer]), M.x + Math.cos(a) * d, M.y + Math.sin(a) * d, a + quer, s, s * (0.2 + 0.8 * q)); }
      },
      zeiger(S, p, w, M) {   // Prisma und Leuchtfeuer: schießt hinaus, steht kurz und erlischt
        const t = p.dauer - p.rest - (1 - M.a) * N.DT, laden = w.laden || 0, q = Math.min(1, p.rest / Math.min(0.22, w.dauer * 0.5));
        if (w.turm) {   // Leuchtfeuer: Ein Puls schwillt an, blitzt auf und schließt sich wieder
          const k = grenze(t / laden), auf = t < laden ? 0.04 + 0.16 * k * k : Math.min(grenze(0.2 + (t - laden) * 9), 0.55 + 0.45 * q);
          lichtkegel(M.x, M.y, p.w, w, auf, t < laden ? 0.3 + 0.5 * k : q, grenze(1 - (t - laden) * 7) * (t < laden ? 0 : 1)); lampe(M.x, M.y, p.w, t < laden ? k * k : 1, Math.min(k * 3, q)); return;
        }
        const weit = grenze(t * 12 + 0.25), K = Wi.KRISTALL, x = M.x + Math.cos(p.w) * K, y = M.y + Math.sin(p.w) * K; band(M.x, M.y, p.w, platz, K, w.radius * 0.7, LASER, q);
        for (let i = 0; i < w.anzahl; i++) { const f = PRISMA[i % 5]; band(x, y, Wi.faecher(p, w, i), 16, (Wi.bisZumRand(Wi.faecher(p, w, i)) - K + 40) * weit, w.radius * 0.8, [f, f], 0.92 * q); }
      }
    };

    // Strudellinse: Was den Sog selbst trägt, dreht ihn blass unter sich
    const SOG = ['walze', 'wirbel', 'flut', 'wolke', 'sichel', 'mond'];
    function sog(S, p, w, M, da) {
      if (w.sog !== 'traegt' || p.klein || p.zurueck || !SOG.includes(p.art)) return;
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), r = w.radius + 75 * (1 + S.W.weite); if (da(x, y, r)) flach(strudelbild(elementVon(p)), x, y, r, uhr * 3.5, 0.34 * auftauchen(p, 4));
    }
    // Der Wall steht auf dem Boden, unter allen Figuren und unter allem, was über ihn fliegt. Von hinten nach vorn gemalt
    function zapfen(p) {
      const n = Math.round(p.r / 4.6), hoch = beginnen(p, 5) * auftauchen(p, 3);
      for (const [i, a, s] of Array.from({ length: n }, (_, i) => [i, i / n * VOLL, Math.sin(i / n * VOLL)]).sort((p, q) => p[2] - q[2])) { const turm = i % 5 === 0, g = turm ? 2 : 1 + 0.4 * ((i * 0.618) % 1), y = p.y + s * (p.r + (turm ? 0 : i % 2 ? 7 : -5)); cx.globalAlpha = 0.92; stDreh(B.zapfen, p.x + Math.cos(a) * p.r, y - (turm ? 34 : 18) * hoch, ((i * 7) % 5 - 2) * 0.07, g, g * hoch || 0.01); }
      cx.globalAlpha = 1;
    }
    const GRUND = { wall(S, p, w, M, da) { if (da(p.x, p.y, p.r)) zapfen(p); } };
    // Wie weit ein Hieb gerade ausgeholt hat: [Fortschritt, von, bis, Drehsinn]
    // Wo der Griff der Geisterklinge beginnt: außerhalb der Schilde des Eispanzers
    const griff = (S, p, R) => Math.max(R * 0.3, S.panzer > 0 && !p.klein ? huelle(S.panzer - 1) * 1.12 + 5 : 0);
    const schwung = (p, M, w) => { const q = Math.max(0, Math.min(1, 1 - (p.rest + N.DT * (1 - M.a)) / p.dauer)), b = w.bogen * Math.PI / 180, von = -b / 2 * p.seite; return [q, von, von + b * (1 - (1 - q) ** 2) * p.seite, p.seite < 0]; };

    // Was so lange dauert wie sein Cooldown, soll ohne Flackern dableiben: Folgt der nächste Einsatz an derselben Stelle, blendet das alte nicht aus und
    // das neue nicht ein. zuletzt: wann eine Wirkung dieser Art zu sehen war, jetzt und im Bild davor, nahtlos: welche an eine frühere anschließen
    const zuletzt = {}, nahtlos = new WeakMap(), gleiche = (S, p) => S.wirkungen.filter(o => o.art === p.art && o.id === p.id && !o.klein && !(o.warte > 0));
    function dabei(S, p, ein, aus) {
      if (p.klein) return beginnen(p, ein) * auftauchen(p, aus);
      const z = zuletzt[p.art] || (zuletzt[p.art] = [-9, -9]); if (z[0] !== uhr) { z[1] = z[0]; z[0] = uhr; }
      if (!nahtlos.has(p)) nahtlos.set(p, Math.abs(uhr - z[1]) < 0.12 && !gleiche(S, p).some(o => o.rest < p.rest - 0.01 && o.rest > 0.3));
      return (nahtlos.get(p) ? 1 : beginnen(p, ein)) * (S.takt[p.id] < p.rest + 0.07 ? 1 : auftauchen(p, aus));
    }
    // Was ein ganzer Kranz ist, sähe man doppelt nicht. Darum malt nur der erste, so kräftig wie der kräftigste
    const nurEiner = (S, p, ein, aus) => { const l = gleiche(S, p), q = Math.max(...l.map(o => dabei(S, o, ein, aus))); return p.klein || l[0] === p ? q : 0; };

    // ---------- Rollt oder streicht über den Boden ----------
    const BODEN = {
      geysir(S, p, w, M, da) {   // die Säule schießt empor und fällt in sich zusammen. Sie bleibt niedrig, denn Schaden macht nur ihr Becken am Boden (vom Nutzer)
        if (!p.los || !da(p.x, p.y, 200)) return;
        const q = grenze((p.t - Wi.SPALT) / 0.6), h = Math.sin(Math.PI * Math.min(1, 0.18 + q * 0.82)) * w.radius / 135, b = w.radius / 74 * (1 - q * 0.2), s = saeule();
        cx.globalAlpha = 0.9 * (1 - q ** 4); stDreh(s, p.x, p.y - 125 * h, 0, b, h);
      },
      sichel(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), evo = !p.klein && w.form !== 'mondsichel', s = w.radius * 2 / 64 * (p.splitter ? 0.62 : evo ? 1.15 : 1), b = evo && !p.splitter ? B.sichel_g : B.sichel; if (!da(x, y, 60)) return;
        if (p.splitter) cx.globalAlpha = auftauchen(p, 6); stDreh(b, x, y, uhr * 17, s, s);
      },
      walze(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), q = auftauchen(p), s = w.radius * 2 / 114;
        if (!da(x, y, w.radius)) return; cx.globalAlpha = q; stDreh(B.walze, x, y, uhr * 7 * (p.vx < 0 ? -1 : 1), s, s);
      },
      wirbel(S, p, w, M, da) {   // Feuersturm: ein Turm aus Feuerringen, der nach oben weiter wird und schwankt
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), q = auftauchen(p) * beginnen(p, 5); if (!da(x, y, w.radius * 3)) return;
        cx.globalAlpha = q; const R = w.radius;
        for (let i = 0; i < 8; i++) { const a = i / 8 * VOLL + uhr * 5; if (Math.sin(a) < 0) FL(x + Math.cos(a) * R * 0.85, y + R * 0.4 + Math.sin(a) * R * 0.34 - 10, 0, 1, 1.15); }
        for (let i = 0; i < 8; i++) { const r = R * (0.26 + i * 0.125), X = x + Math.sin(uhr * 6 + i * 0.8) * (3 + i * 2.4), Y = y + R * 0.42 - i * R * 0.31; const [s, k] = wirbelring(r, uhr * (12 - i) + i * 3); stDreh(s, X, Y, 0, k, k); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * VOLL + uhr * 5; if (Math.sin(a) >= 0) FL(x + Math.cos(a) * R * 0.85, y + R * 0.4 + Math.sin(a) * R * 0.34 - 10, 0, 1, 1.15); }
      },
      flut(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (!da(x, y, w.radius)) return;
        const a = auftauchen(p, 5) * beginnen(p, 9), B0 = Wi.breite(p, w), s = B0 / 98, dick = 0.55 + 0.45 * B0 / w.radius, g = richtung(p), c = Math.cos(g), n = Math.sin(g), evo = w.form !== 'flutwelle' && !p.klein;
        if (w.lache && !p.klein) { cx.globalAlpha = 0.96 * a; const k = dick * (1 + 0.05 * Math.sin(uhr * 11)); stDreh(B.tsunami, x - c * 14 * k, y - n * 14 * k, g, k, s); return; }   // vorn schließt die Riesenwoge mit ihrer Schadenszone ab, nach hinten ist sie tief
        const bild = B.flut; if (evo) { cx.globalAlpha = 0.6 * a; stDreh(bild, x - c * 14 * dick, y - n * 14 * dick, g, 1.05 * dick, s * 0.94); }
        cx.globalAlpha = 0.94 * a; stDreh(bild, x, y, g, dick * ((evo ? 1.2 : 1) + 0.08 * Math.sin(uhr * 14)), s);
      },
      mond(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (da(x, y, w.radius)) flach(vollmond(p.gold), x, y, w.radius, uhr * 0.9, auftauchen(p) * beginnen(p, 5));
      },
      hieb(S, p, w, M) {   // die überstrichene Fläche. Die Klinge selbst liegt oben
        const [q, von, bis, um] = schwung(p, M, w), R = w.radius; cx.save(); cx.translate(M.x, M.y); cx.rotate(p.w);
        cx.beginPath(); cx.arc(0, 0, R, von, bis, um); cx.arc(0, 0, Math.max(R * 0.52, griff(S, p, R)), bis, von + (bis - von) * 0.25, !um); cx.closePath();
        cx.globalAlpha = 0.6 * (1 - q * q); cx.fillStyle = '#c4d4f5'; cx.fill(); cx.strokeStyle = BLEI; cx.lineWidth = 3; cx.lineJoin = 'round'; cx.stroke(); cx.restore();
      }
    };

    // ---------- Wolken: hoch über allen Gegnern und Funden, nur Warnungen, die Zauberin und OBEN liegen noch darüber ----------
    const HOCH = {
      wolke(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a) - 46 + Math.sin(uhr * 2 + (p.ab || 0)) * 3; if (!da(x, y, 90)) return;
        const q = 0.8 * dabei(S, p, 4), s = (p.klein ? 0.3 : 0.75) + w.radius / 420;
        cx.globalAlpha = q; stDreh(B.wolke, x, y, 0, s, s);
      },
      auge(S, p, w, M) {   // zwei Kränze schwarzer Wolken, die gegeneinander ziehen. Durchscheinend, damit man nahe Gegner darunter sieht. Wirkt es doppelt, sieht man doppelt so viele Blitze
        const q = nurEiner(S, p, 4, 3); if (q) for (const [r, n, v, k] of [[w.kreis + w.radius * 0.42, 9, 0.5, 0.86], [w.kreis - w.radius * 0.34, 7, -0.7, 0.7]]) for (let i = 0; i < n; i++) { const a = i / n * VOLL + uhr * v; cx.globalAlpha = 0.6 * q; stDreh(B.wolke_d, M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, 0, k * (1 + w.radius / 700), k * (1 + w.radius / 700)); }
      }
    };

    Object.assign(HOCH, {
      schatten(S, p, w, M, da) {   // steht auf, wird angegriffen und zittert, kurz bevor er zerspringt
        if (!da(p.x, p.y, 60)) return; const q = beginnen(p, 4), k = grenze(1 - p.rest / 0.5), s = schattenbild(B[p.bild] ? p.bild : 'daemon', elementVon(p)); cx.globalAlpha = 0.9 * Math.min(1, q * 2);
        stDreh(s, p.x + k * 1.8 * Math.sin(uhr * 60), p.y + s.h * 0.5 * (1 - q), 0, 1.15 + 0.1 * k, Math.max(0.05, q) * (1.15 + 0.1 * k));
      }
    });

    // ---------- Über den Figuren ----------
    const OBEN = {
      murmel(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), k = p.r / 100, v = Math.hypot(p.vx, p.vy), f = elementVon(p); if (!da(x, y, 60)) return;
        if (v > 1) { cx.globalAlpha = 0.5; cx.lineCap = 'round'; cx.strokeStyle = FENSTERLICHT[f]; cx.lineWidth = p.r * 1.1; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - p.vx / v * p.r * 2.1, y - p.vy / v * p.r * 2.1); cx.stroke(); }
        cx.globalAlpha = 1; stDreh(murmel(f), x, y, uhr * 9, k, k);
      },
      licht(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), f = elementVon(p), g = p.r * 1.9 / 100; if (!da(x, y, 60)) return; const v = Math.hypot(p.vx, p.vy) || 1;
        for (let i = 3; i > 0; i--) { cx.globalAlpha = 0.5 - i * 0.12; stDreh(lichtstern(f), x - p.vx / v * p.r * 0.95 * i, y - p.vy / v * p.r * 0.95 * i, uhr * 3 - i, g * (1 - i * 0.2), g * (1 - i * 0.2)); }
        cx.globalAlpha = 1; const s = g * (1 + 0.08 * Math.sin(uhr * 11)); stDreh(lichtstern(f), x, y, uhr * 3, s, s);
      },
      faden(S, p, w, M) {   // immer golden, damit man ihn nicht für einen Blitz hält. Spannt sich reihum von einem zum nächsten und leuchtet auf, wenn einer getroffen wird
        const l = S.gegner.filter(e => e.faden === p.bund && e.leben > 0).map(e => [zw(e, 'x', M.a), zw(e, 'y', M.a)]); if (l.length < 2) return; const mx = l.reduce((a, o) => a + o[0], 0) / l.length, my = l.reduce((a, o) => a + o[1], 0) / l.length; l.sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx));
        const q = auftauchen(p, 5) * beginnen(p, 7), hell = grenze(1 - (S.zeit - p.zuckt) / 6); cx.lineCap = cx.lineJoin = 'round';
        const zug = () => { cx.beginPath(); l.forEach(([x, y], i) => { if (i === l.length - 1 && l.length < 3) return; const [a, b] = l[(i + 1) % l.length]; cx.moveTo(x, y); cx.quadraticCurveTo((x + a) / 2, (y + b) / 2 + 9 + 3 * Math.sin(uhr * 7 + i), a, b); }); cx.stroke(); };
        for (const [c, d, a] of [[BLEI, 6, 0.75], ['#ffcf45', 3.4 + 1.6 * hell, 1], ['#fffbe6', 1.2 + 1.5 * hell, 0.7 + 0.3 * hell]]) { cx.strokeStyle = c; cx.lineWidth = d; cx.globalAlpha = a * q; zug(); }
        for (const [x, y] of l) { cx.globalAlpha = q; cx.fillStyle = BLEI; cx.beginPath(); cx.arc(x, y, 6.6, 0, VOLL); cx.fill(); cx.fillStyle = hell > 0.4 ? '#ffffff' : '#ffe08a'; cx.beginPath(); cx.arc(x, y, 4.3, 0, VOLL); cx.fill(); }
      },
      glutfunke(S, p, w, M, da) {
        if (!da(p.x, p.y, 40)) return; const f = G.Zauber.ZAUBER[p.id].element, dx = p.x - p.ax, dy = p.y - p.ay, a = Math.atan2(dy, dx), l = Math.min(34, 8 + Math.hypot(dx, dy) * 1.6);
        cx.globalAlpha = 0.85; cx.lineCap = 'round'; for (const [c, d] of [[FENSTERLICHT[f], 5], ['#fff8e0', 1.8]]) { cx.strokeStyle = c; cx.lineWidth = d; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - Math.cos(a) * l, p.y - Math.sin(a) * l); cx.stroke(); }
        cx.globalAlpha = 1; stDreh(funkebild(f), p.x, p.y, a + 1.571, 0.9, 0.9);
      },
      jaeger(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), f = elementVon(p); if (!da(x, y, 40)) return;
        const q = auftauchen(p, 4) * (p.t < 0.3 && p.traf.length === 0 ? 0.4 + p.t * 2 : 1), v = 1 + 0.06 * Math.sin(uhr * 9 + p.y * 0.05);
        cx.globalAlpha = q; if (p.bild === 'vogel') stDreh(B.vogel, x, y, richtung(p), 1.1, 0.92 + 0.26 * Math.sin(uhr * 15 + p.x * 0.01)); else stDreh(B['geist_' + f], x, y, p.vx * 0.0014, v, 2 - v);
      },
      ball(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (!da(x, y, 60)) return;
        const g = Math.atan2(p.zy - p.y, p.zx - p.x), evo = w.vogel && !p.klein;
        if (evo) cx.globalAlpha = grenze((Math.hypot(x - M.x, y - M.y) - 20) / 24);   // der große Vogel wird erst neben der Zauberin sichtbar, sonst verdeckt er sie
        if (evo) stDreh(B.vogel, x, y, g, 1.25, 1.05 + 0.25 * Math.sin(uhr * 18)); else stDreh(B.ball, x, y, uhr * 9, 1, 1);
      },
      stern(S, p, w) {
        const q = Math.max(0, p.rest / p.dauer), x = p.x + 90 * q, y = p.y - 380 * q, k = 1.7;
        cx.globalAlpha = Math.min(1, (1 - q) * 5); stDreh(B.stern, x, y, uhr * 7, k, k);
      },
      funke(S, p, w, M, da) { const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (da(x, y, 20)) { cx.globalAlpha = auftauchen(p, 6); FL(x, y, richtung(p) - 1.571, 0.85, 0.85); } },
      kettenfrost(S, p, w, M, da) {   // zu jedem, der als Nächster vereist, fliegt genau eine Scherbe
        if (!p.fliegt) return; const q = 1 - (p.uhr + N.DT * (1 - M.a)) / Wi.EIS.fliegt;
        for (const [, x, y, vx, vy] of p.eis) { const X = vx + (x - vx) * q, Y = vy + (y - vy) * q; if (da(X, Y, 30)) stDreh(B.scherbe, X, Y, Math.atan2(y - vy, x - vx), 1.5, 1.5); }
      },
      splitter(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), evo = !p.klein && w.form !== 'eispanzer', k = w.radius / 11 * (p.klein ? 0.9 : evo ? 1.4 : 1); if (!da(x, y, 30)) return;
        // Sichtbar erst außerhalb der Hüllen, die den Panzer zeigen: Von dort brechen sie hervor, und dort enden sie auf dem Rückweg
        const frei = p.klein ? 1 : grenze((Math.hypot(x - M.x, y - M.y) - huelle(w.schichten - 1) - 9 * k - 8) / 10); if (!frei) return;
        cx.globalAlpha = frei * auftauchen(p, 8); stDreh(B.scherbe, x, y, richtung(p), k, k);
      },
      flasche(S, p, w, M) { const q = 1 - p.rest / p.dauer; stDreh(B.flasche, zw(p, 'x', M.a), zw(p, 'y', M.a) - Math.sin(Math.PI * Math.min(1, q)) * 58, q * 9, 1, 1); },
      zeiger(S, p, w, M) {   // der Kristall des Prismas
        if (w.turm) return; const q = Math.min(1, p.rest / 0.22); cx.save(); cx.translate(M.x + Math.cos(p.w) * Wi.KRISTALL, M.y + Math.sin(p.w) * Wi.KRISTALL); cx.rotate(p.w); cx.scale(1.7, 1.7); cx.globalAlpha = q; cx.lineJoin = 'round'; cx.lineWidth = 2.6; cx.strokeStyle = BLEI;
        for (const [f, a] of [['#f4f8ff', [[-11, 0], [9, -14], [4, 0]]], ['#a9bbdc', [[-11, 0], [4, 0], [9, 14]]]]) { vieleck(cx, a); cx.fillStyle = f; cx.fill(); cx.stroke(); }
        cx.restore();
      },
      sonne(S, p, w, M, da) {   // außerhalb der Hüllen des Eispanzers geht jede auf, rollt über den Himmel und zieht hinaus
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), k = w.radius * 1.15 / 100, frei = p.klein ? auftauchen(p, 6) : grenze((Math.hypot(x - M.x, y - M.y) - platz + 4 - k * 100) / 12); if (!frei || !da(x, y, 40)) return;
        cx.globalAlpha = frei; stDreh(kleinesonne(Math.min(4, p.nummer)), x, y, uhr * 4 + p.nummer, k, k);
      },
// Klingensturm: Kleine sind dunkler und wirken weiter weg. Die Klinge liegt auf dem Treffer, die Splitter dahinter. Sichtbar erst, wenn auch sie ihre Fläche verlassen haben
      schwert(S, p, w, M, da) {
        const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), g = p.gross || 1, k = w.radius / 24 * g, r = richtung(p), b = g < 0.8 ? B.sturm1 : g < 1.06 ? B.sturm2 : B.sturm3, s = k * 84 / b.h; if (!da(x, y, 90)) return;
        cx.globalAlpha = auftauchen(p, 6) * grenze((Math.hypot(x - M.x, y - M.y) - huellen(S) - 40 * k) / 26); stDreh(b, x - Math.cos(r) * 11 * k, y - Math.sin(r) * 11 * k, r + 1.571, s, s);
      },
      hieb(S, p, w, M) {
        const [q, von, bis, um] = schwung(p, M, w), R = w.radius; cx.save(); cx.translate(M.x, M.y); cx.rotate(p.w);
        cx.globalAlpha = 1 - q ** 4; cx.rotate(bis); const s = (R - griff(S, p, R)) / 62; stDreh(B.schwert, R - 32 * s, 0, 1.571, s, s); cx.restore();
      },
      kranz(S, p, w, M) {
        const g = winkel(p, M.a), q = dabei(S, p, 5, 4), r = w.radius * p.teil, s = p.teil < 1 ? B.schwert_g : B.schwert, zahl = Wi.schwerter(p, w);
        for (let i = 0; i < zahl; i++) { const b = g + i / zahl * VOLL; cx.globalAlpha = q; stDreh(s, M.x + Math.cos(b) * r, M.y + Math.sin(b) * r, b + (p.sinn > 0 ? 3.1416 : 0), 1.7, 1.3); }
      }
    };

    // ---------- Gehört immer dazu ----------
    let blinkt = 0;   // bis wann die Spiegel aufblitzen
    const STETS = {
      spiegelsaal(S, w, M) {   // zwölf Spiegel in dem Abstand, in dem die Splitter umkehren
        const { r, w: dreh } = Wi.spiegel(S, w, M.a - 1), hell = S.wirkungen.some(p => p.art === 'splitter' && p.id === 'eispanzer' && Math.abs(p.t - p.dauer / 2) < 0.12); if (hell) blinkt = uhr + 0.15; const q = Math.max(0, Math.min(1, (blinkt - uhr) / 0.15));
        for (let i = 0; i < Wi.SPIEGEL.zahl; i++) { const a = i / Wi.SPIEGEL.zahl * VOLL + dreh; cx.globalAlpha = 0.5 + 0.45 * q; stDreh(spiegel(), M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, a + 1.571, 1.05, 1.05); }
      }
    };
    function malen(ebene, S, M, da) {
      if (ebene === UNTEN) platzNeu(S);
      if (ebene === UNTEN && Ln.inNot(S)) ruesten(S, M.x, M.y, 1.2 * Math.sin(uhr * 7), 0.95);   // die Rüstung der Vergeltungslinse, solange sie wirkt
      if (ebene === UNTEN) for (const id in S.W.zauber) { const w = S.W.zauber[id]; if (STETS[w.form]) STETS[w.form](S, w, M); }
      for (const p of S.wirkungen) {
        const w = p.warte > 0 ? null : Wi.werteVon(S, p); if (!w) continue; const m = p.fest ? { x: p.x, y: p.y, a: M.a } : M;
        if (ebene === UNTEN) sog(S, p, w, m, da); if (ebene[p.art]) ebene[p.art](S, p, w, m, da); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      }
    }

    // ---------- Ereignisse ----------
    const blass = q => q < 0.5 ? 1 : 2 - 2 * q;   // Blitze stehen erst klar da und vergehen dann
    const EREIGNIS = {
      // Der Blitz springt sichtbar von einem zum anderen, höchstens eine Fünftelsekunde lang. Getroffen sind alle schon beim ersten. Er beginnt am Rand ihrer Fläche, spätere Sprünge laufen hinter ihr vorbei
      kette(e, S) {
        const weg = e.weg.slice(), [x, y] = weg[0], [zx, zy] = weg[1], l = Math.hypot(zx - x, zy - y); if (Math.hypot(x - S.x, y - S.y) < 20) { const k = Math.min(0.7, platzVon(S) / (l || 1)); weg[0] = [x + (zx - x) * k, y + (zy - y) * k]; }
        const p = weg.slice(1).map((z, i) => blitz(weg[i], z, 2.4, 13)), n = p.length, je = Math.min(0.035, 0.2 / n), steht = 0.3, dauer = steht + je * (n - 1);
        const zeigen = (von, bis) => q => { for (let i = von; i < bis; i++) { const u = (q * dauer - i * je) / steht; if (u < 0 || u >= 1) continue; cx.globalAlpha = blass(u); blitzen(p[i], u); einschlagen(p[i], u, 0.68); } };
        dazu(dauer, zeigen(0, 1)); if (n > 1) dazu(dauer, zeigen(1, n), 'mitte');
      },
      zack(e) { const g = e.stark, p = blitz([e.x, e.y], [e.zx, e.zy], g ? 3.2 : 1.8, g ? 17 : 9); dazu(g ? 0.3 : 0.18, q => { cx.globalAlpha = blass(q); blitzen(p, q); einschlagen(p, q, g ? 0.95 : 0.55); }); },   // stark: im Auge des Sturms
      donner(e, S) {
        if (!e.klein) {   // Donnerkeil: Der Keil fährt in den Boden und bricht ihn auf, so weit der Schlag trifft
          const k = e.r / 52, a = e.seite * 0.45;   // hoch wie ein Turm und von der Zauberin weg geneigt, damit er sie nicht verdeckt. Der Boden bricht genau so weit, wie der Schlag trifft
          dazu(0.42, q => { const fall = Math.max(0, 1 - q * 7); cx.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4; const d = (80 + fall * 260) * k; stDreh(donnerkeil(), e.x + Math.sin(a) * d, e.y - Math.cos(a) * d, a, k, k); });
          dazu(0.42, q => { if (q > 0.1) flach(keilbruch(), e.x, e.y, e.r * (0.8 + 0.2 * Math.min(1, (q - 0.1) * 8)), e.x, 0.75 * (1 - q * q)); }, true);
          const p = [0.2, 1.5, 2.7, 3.7, 5].map((w, i) => { const c = Math.cos(w + e.x), s = Math.sin(w + e.x); return blitz([e.x + c * e.r * 0.25, e.y + s * e.r * 0.25], [e.x + c * e.r * (0.85 + i % 2 * 0.15), e.y + s * e.r * (0.85 + i % 2 * 0.15)], 2.4, 13); });
          dazu(0.42, q => { if (q < 0.12) return; const u = (q - 0.12) / 0.88; cx.globalAlpha = blass(u); for (const b of p) blitzen(b, u); }, true); return;
        }
        const p = blitz([e.x + (e.x < S.x ? -1 : 1) * zufall(20, 55), e.y - 160], [e.x, e.y], 2.4, 15);   // Donnerschritt: der Blitz, von der Zauberin weg geneigt, und, was er am Boden trifft
        dazu(0.3, q => { cx.globalAlpha = blass(q); blitzen(p, q); }, 'mitte'); dazu(0.36, q => flach(blitzstern(), e.x, e.y, e.r * (0.7 + 0.3 * Math.min(1, q * 4)), e.x, 1 - q * q), true);
      },
      dornbruch(e) { splittern(e.x, e.y, SPLITTER.eis, 5, 150, 6); },   // ein Dorn zerspringt am Eis
      einschlag(e) {   // Die Explosion liegt am Boden und blitzt kurz durchscheinend über den Gegnern auf, sonst sähe man sie im Gedränge nicht
        const auf = (a, ebene) => dazu(0.3, q => flach(knall(), e.x, e.y, e.r * (0.5 + 0.5 * Math.min(1, q * 4)), e.x, a * (1 - q * q)), ebene); auf(0.95, true); auf(0.6, 'mitte');
      },
      bann(e) { const b = drudenfuss(elementVon(e)); dazu(0.3, q => flach(b, e.x, e.y, e.r, 0, 1 - q), true); },
      berst(e) {
        const f = elementVon(e), b = berstbild(f); dazu(0.34, q => flach(b, e.x, e.y, e.r * (0.45 + 0.55 * Math.min(1, q * 3.2)), e.x, 0.9 * (1 - q * q)), true);
        splittern(e.x, e.y, SPLITTER[f], 7, e.r * 2.6, 7);
      },
      siegel(e) {   // die fünf Siegel springen auseinander
        const f = elementVon(e), b = siegelbild(f, Ln.SIEGEL), g = siegelgroesse(e); dazu(0.32, q => { const s = g * (1 + 1.5 * (1 - (1 - q) ** 2)); cx.globalAlpha = 1 - q * q; stDreh(b, e.x, e.y, q * 0.5, s, s); });
        splittern(e.x, e.y, SPLITTER[f], 5, 170, 7);
      },
      prall(e) { splittern(e.x, e.y, SPLITTER[elementVon(e)].concat('#ffffff'), 3, 130, 5); },
      murmel(e) {   // die Murmel zerplatzt in runde Stücke
        const f = elementVon(e); dazu(0.32, q => { const k = 1 - (1 - q) ** 2; cx.globalAlpha = 0.95 * (1 - q * q); kreis(e.x, e.y, e.r * (0.25 + 0.7 * k), SPLITTER[f].concat('#ffffff'), 16, 1.3, q * 2); kreis(e.x, e.y, e.r * (0.1 + 0.4 * k), ['#ffffff', FENSTERLICHT[f]], 9, 1.1, -q); cx.globalAlpha = 1; }, true); splittern(e.x, e.y, SPLITTER[f].concat('#ffffff'), 8, 210, 7);
      },
      jagd(e) { const f = elementVon(e), b = sternbruch(f), auf = (a, ebene) => dazu(0.36, q => flach(b, e.x, e.y, e.r * (0.4 + 0.6 * Math.min(1, q * 4)), q * 0.35, a * (1 - q * q)), ebene); auf(0.95, true); auf(0.55, 'mitte'); splittern(e.x, e.y, SPLITTER[f].concat('#ffffff'), 9, 240, 7); },
      schatten(e) { splittern(e.x, e.y, ['#241a3d', '#4a3a78'], 5, 90, 6); },
      schattenbruch(e) { const f = elementVon(e), b = schattenbruch(f); dazu(0.42, q => flach(b, e.x, e.y, e.r * (0.3 + 0.7 * Math.min(1, q * 3)), q * 0.3, 0.9 * (1 - q * q)), true); splittern(e.x, e.y, ['#241a3d', '#4a3a78', FENSTERLICHT[f]], 12, 250, 8); },
      aufbruch(e) { const f = elementVon(e), b = platten(f); dazu(0.36, q => { const k = Math.sin(Math.min(1, q * 1.6) * 3.14); flach(b, e.x, e.y - 9 * k, e.r * (0.94 + 0.08 * k), e.x, 0.95 * (1 - q ** 3)); }, true); splittern(e.x, e.y, ['#6d7896', SPLITTER[f][1]], 6, 190, 6); },
      glutfunke(e) { splittern(e.x, e.y, SPLITTER[elementVon(e)], 3, 120, 5); },
      gepanzert(e, S) { dazu(0.3, q => ruesten(S, S.x, S.y, 16 * q, 0.9 * (1 - q)), true); },   // die Rüstung hält etwas ab
      vergolten(e) { const b = vergeltungsbild(); dazu(0.45, q => flach(b, e.x, e.y, e.r * (0.25 + 0.75 * Math.min(1, q * 2.6)), q * 0.4, 0.95 * (1 - q * q)), true); splitterring(e.x, e.y, e.r * 1.15, ['#ff3b57', '#c21f45', '#ff8a9c'], 0.45, 16); },
      bruch(e) { dazu(0.4, q => { flach(schollen(), e.x, e.y, e.r, e.x, 0.8 * (1 - q)); for (let i = 0; i < 24; i++) { const a = i / 24 * VOLL + e.x, r = e.r * (0.2 + (i % 4) * 0.2 + 0.14 * q); cx.globalAlpha = 1 - q * q; stDreh(B.scherbe, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, a + q * 2, 1.7, 1.7); } }, true); },
      zusammen(e) {   // zwei Wogen schlagen zusammen: Tropfen spritzen flach auseinander, so weit der Schlag trifft
        dazu(0.32, q => { const k = 1 - (1 - q) ** 2; cx.globalAlpha = 0.95 * (1 - q * q); kreis(e.x, e.y, e.r * (0.3 + 0.64 * k), ['#d9fff6', '#7df0d6', '#2bc4a6'], 22, 1.2, q); kreis(e.x, e.y, e.r * (0.12 + 0.45 * k), ['#7df0d6', '#d9fff6', '#1fae94'], 13, 1, q); cx.globalAlpha = 1; }, true);
      },
      gezuendet(e, S) {   // dieselbe Rosette, dazu eine Welle aus Glas, die genau so weit reicht, wie das Feld frei wird
        const f = SPLITTER[e.element]; this.entwickelt({ element: e.element, dauer: 1.2 }, S); beben(11);
        for (const [n, r, d] of [[64, e.weit, 0.5], [44, e.weit * 0.72, 0.62]]) splitterring(S.x, S.y, r, f.concat('#fffbe0'), d, n);
      },
      entwickelt(e, S) {   // eine Rosette blüht unter ihr auf
        const r = rosette(e.element), schein = B[SCHEIN[e.element]]; dazu(e.dauer, q => { const k = 1 - (1 - q) ** 3; leuchten(schein, S.x, S.y, 330 * k, 1 - q); flach(r, S.x, S.y, 60 + 230 * k, q * 1.4, q < 0.55 ? 0.9 : 0.9 * (1 - (q - 0.55) / 0.45)); }, true);
        splitterring(S.x, S.y, 260, SPLITTER[e.element], 1, 46); splittern(S.x, S.y, SPLITTER[e.element].concat('#ffcf45'), 40, 330, 10); beben(7);
      }
    };
    return { jetzt, malen, huelle, platzVon, flaeche, siegel, marken, brennt, verbrennen, GRUND, UNTEN, BODEN, HOCH, OBEN, EREIGNIS, SCHEIN };
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
