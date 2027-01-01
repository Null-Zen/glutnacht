// Alle Bilder des Spiels als SVG: Buntglas aus wenigen großen Scheiben mit dunklen Bleiruten.
// Eine Scheibe ist [Farbe, Ecken] mit Ecken als "x,y x,y …" oder als fertiger Pfad ("M…").
(function (G) {
  'use strict';
  const BLEI = '#08070d';

  const pfad = e => e[0] === 'M' ? e : 'M' + e.trim().split(/\s+/).join('L') + 'Z';
  // Farbe abdunkeln (f < 1) oder aufhellen (f > 1)
  function ton(hex, f) {
    const n = parseInt(hex.slice(1), 16), k = v => Math.max(0, Math.min(255, Math.round(f <= 1 ? v * f : v + (255 - v) * (f - 1))));
    return '#' + ((1 << 24) | (k(n >> 16) << 16) | (k((n >> 8) & 255) << 8) | k(n & 255)).toString(16).slice(1);
  }
  // Ergänzt zu jeder linken Scheibe die rechte, etwas dunkler, weil das Licht von links fällt
  const spiegeln = (scheiben, breite, f) => scheiben.concat(scheiben.map(([farbe, e]) =>
    [ton(farbe, f || 0.78), e.trim().split(/\s+/).map(p => { const [x, y] = p.split(','); return (breite - x) + ',' + y; }).join(' ')]));

  const LICHT = '<radialGradient id="l" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".55" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>';
  // Setzt Scheiben zusammen: außen eine kräftige Kontur, innen dünnere Bleiruten
  function glas(scheiben, aussen, innen) {
    const d = scheiben.map(s => pfad(s[1]));
    return '<g stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="' + d.join('') + '" fill="' + BLEI + '" stroke="' + BLEI + '" stroke-width="' + (aussen || 5) + '"/>' +
      scheiben.map((s, i) => '<path d="' + d[i] + '" fill="' + s[0] + '"/><path d="' + d[i] + '" fill="url(#l)" stroke="' + BLEI + '" stroke-width="' + (innen || 1.7) + '"/>').join('') + '</g>';
  }
  const auge = (x, y, r, farbe) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r + 1.3) + '" fill="' + BLEI + '"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + farbe + '"/><circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.3) + '" r="' + r * 0.4 + '" fill="#fff" opacity=".85"/>';
  const linie = (d, b) => '<path d="' + d + '" fill="none" stroke="' + BLEI + '" stroke-width="' + (b || 1.6) + '" stroke-linecap="round" stroke-linejoin="round"/>';

  // Ringstück für Heiligenschein und Rosetten
  function kranz(cx, cy, r0, r1, n, farben, dreh) {
    const l = [], p = (r, a) => (cx + Math.cos(a) * r).toFixed(2) + ',' + (cy + Math.sin(a) * r).toFixed(2);
    for (let i = 0; i < n; i++) {
      const a = (dreh || 0) + i / n * 6.2832, b = (dreh || 0) + (i + 1) / n * 6.2832;
      l.push([farben[i % farben.length], 'M' + p(r0, a) + 'L' + p(r1, a) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + p(r1, b) + 'L' + p(r0, b) + 'Z']);
    }
    return l;
  }

  // ---------- Figuren: [Breite, Höhe, Inhalt] ----------
  const FIGUREN = {
    zauberin: [76, 92, () =>
      glas(kranz(36, 25, 9, 21, 12, ['#ffc53d', '#ff7a1c', '#ffe08a', '#ff9a2b'], -1.83), 4.5, 1.5) +
      glas([
        ['#2457c9', '27,38 13,60 7,84 18,87 29,54'], ['#183f9c', '45,38 57,62 65,84 54,87 43,54'],
        ['#7a2ba8', '29,53 35,53 32,88 17,86'], ['#d81e52', '35,53 40,53 45,88 32,88'], ['#5d1f86', '40,53 44,53 56,86 45,88'],
        ['#ef3b66', '29,37 36,40 44,37 47,46 44,54 29,54 26,46']
      ], 5) +
      glas([['#ffc53d', '28,51.5 45,51.5 45.5,56 27.5,56'], ['#ffc53d', '18,81 32,83 45,83 55,81 56.5,87 45,89 32,89 16.5,87']], 1.5, 1.4) +
      glas([['#d9481f', '36,11 28,15 24,28 21,45 28,43 30,31 30,21 36,17'], ['#a8300f', '36,11 44,15 48,28 51,43 44,42 42,31 42,21 36,17']], 4) +
      glas([['#ffe3c4', '36,16.5 42.5,21 42,30 36,36 30,30 29.5,21']], 1.6, 1.4) +
      linie('M32 26.5q1.4 1.3 2.6 0M37.6 26.5q1.4 1.3 2.6 0', 1.3) + '<path d="M34.6 31.2q1.4 1 2.8 0" stroke="#c22447" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
      glas([['#9a5b22', '62.4,18 65,18.4 60,90 57,90']], 4, 1.2) +
      glas([['#ff5d8a', '44,38 54,42 61,48 57,54 48,50'], ['#ef3b66', '28,38 20,45 15,56 21,59 28,49']], 4) +
      glas([['#ffe3c4', '59,47 64.5,47.5 64,53.5 58.5,53'], ['#ffe3c4', '15,56 20.5,58.5 18.5,63 13.6,61']], 3, 1.2) +
      glas([['#ffd34a', '64,1 57,11 64,13'], ['#ff8a1f', '64,1 71,11 64,13'], ['#ff5a1a', '57,11 64,13 64,22'], ['#d93a10', '71,11 64,13 64,22']], 4, 1.4)]
  };
  Object.assign(FIGUREN, G.Daemonen);

  // Für die Leiste im Lager, 64 × 64
  const BUCH = () => glas([['#1c7a6a', '10,10 44,5 44,52 10,57'], ['#f3e6c8', '44,5 54,10 54,55 44,52'], ['#125a4e', '10,57 44,52 54,55 20,61']], 5) + glas([['#ffcf45', '27,18 36,29 27,42 18,31'], ['#ff5a72', '27,25 31,30 27,36 23,31']], 2.5, 1.4);

  // ---------- Kleines am Boden, 32 × 32 ----------
  const KLEIN = {
    schild: () => glas([['#d9f7ff', 'M16 3Q11 7 5 7L5 14Q6 25 16 30Z'], ['#4fb8f0', 'M16 3Q21 7 27 7L27 14Q26 25 16 30Z']], 4, 1.6),   // steht auf den Karten der Eiszauber
    glut: () => glas([['#ffe08a', '16,5 9,16 16,18'], ['#ff9a2b', '16,5 23,16 16,18'], ['#ff6a1f', '9,16 16,18 16,28'], ['#d93a10', '23,16 16,18 16,28']], 3.4, 1.3),
    glutrot: () => glas([['#ff8fa0', '16,3 7,12 16,14'], ['#ff2f4f', '16,3 25,12 16,14'], ['#d4102f', '7,12 16,14 16,29'], ['#8f0a26', '25,12 16,14 16,29'], ['#fff0d8', '16,9 20,14 16,20 12,14']], 3.4, 1.3),
    gold: () => glas(kranz(16, 16, 4, 9, 6, ['#ffcf45', '#f0a92c', '#ffe08a'], 0).concat([['#fff0bd', 'M16 12a4 4 0 1 0 .01 0Z']]), 3.4, 1.2),
    trank: () => glas([['#cfe9ef', '13,4 19,4 19,11 13,11'], ['#ff3b57', '13,11 16,11 16,29 7,25 8,17'], ['#b3123f', '16,11 19,11 24,17 25,25 16,29']], 3.4, 1.3)
  };

  Object.assign(KLEIN, {
    // Seele der Erntelinse: ein weißblauer Tropfen Licht. Die eines Anführers trägt ein Herz
    seele: () => glas([['#ffffff', 'M16 3Q8 12 8 19A8 8 0 0 0 16 28Z'], ['#a9dcff', 'M16 3Q24 12 24 19A8 8 0 0 1 16 28Z']], 3.2, 1.2) + glas([['#5fb0ff', 'M16 13Q12.4 17.5 12.8 21A3.4 3.4 0 0 0 19.2 21Q19.6 17.5 16 13Z']], 2, 0.8),
    seele2: () => glas([['#ffffff', 'M16 2Q6.5 11 6.5 19A9.5 9.5 0 0 0 16 29Z'], ['#bfe6ff', 'M16 2Q25.5 11 25.5 19A9.5 9.5 0 0 1 16 29Z']], 3, 1.2) + glas([['#ff8a9c', 'M16 16.5Q13 12.5 10.8 15.5Q9.4 19 16 24.5Z'], ['#e0284a', 'M16 16.5Q19 12.5 21.2 15.5Q22.6 19 16 24.5Z']], 2, 0.8),
    sog: () => glas(kranz(16, 16, 5, 13, 8, ['#7dffcf', '#2fd6a0', '#b9ffe6', '#17a67a'], 0.2).concat([['#fff', 'M16 11a5 5 0 1 0 .01 0Z']]), 3.4, 1.2),
    // Heller Rand in der Form des Dorns, darin der schmale schwarze: So hebt er sich von allem ab
    dornfeind: () => '<path d="M26 16L15 11L6 16L15 21Z" fill="#fff0f6" stroke="#fff0f6" stroke-width="6.4" stroke-linejoin="round"/>' + glas([['#ff86ba', '26,16 15,11 13,16'], ['#d93a84', '26,16 15,21 13,16'], ['#2fc4a2', '15,11 6,16 13,16'], ['#17806f', '15,21 6,16 13,16']], 3, 0.9),
    stern: () => glas([['#fff3b8', '16,2 20,12 16,16 12,12'], ['#ffc53d', '30,16 20,20 16,16 20,12'], ['#ff7a1c', '16,30 12,20 16,16 20,20'], ['#ffc53d', '2,16 12,12 16,16 12,20']], 3, 1.2)
  });

  // ---------- Orte und Trümmer der Burgruine ----------
  const ORTE = {
    truhe: [52, 46, () => glas([['#c9762f', '5,20 8,8 26,5 26,20'], ['#a85a20', '26,5 44,8 47,20 26,20'], ['#b0662a', '5,22 26,22 26,42 7,41'], ['#8a4818', '26,22 47,22 45,41 26,42']], 5) +
      glas([['#ffcf45', '4,18 48,18 48,24 4,24'], ['#ffe08a', '20,15 32,15 32,31 26,35 20,31']], 3, 1.5) + glas([['#ff3b57', '26,18 30,23 26,29 22,23']], 1.5, 1.2)],
    schrein: [48, 72, () => glas([['#5b6b8f', '10,58 38,58 42,68 6,68'], ['#7f93b8', '14,30 34,30 36,58 12,58'], ['#93a7cc', '10,24 38,24 36,31 12,31']], 5) +
      glas(kranz(24, 14, 4, 11, 8, ['#7de0ff', '#ffcf45', '#b9f0ff', '#ff9a2b'], 0.39).concat([['#fff', 'M24 10a4 4 0 1 0 .01 0Z']]), 4, 1.3) + glas([['#7de0ff', '24,35 30,44 24,53 18,44']], 2, 1.3)],
    // Trümmer: gedämpfte Farben, damit Gegner und Glut davor hervortreten
    saeule: [48, 66, () => glas([['#38435c', '4,54 44,54 46,64 2,64'], ['#4a5673', '12,18 20,11 21,54 11,54'], ['#3d4862', '20,11 27,17 29,54 21,54'], ['#2e374e', '27,17 36,8 37,54 29,54']], 4, 1.4) + linie('M15 30l4 5M31 24l-3 7 4 4', 1.2)],
    umgestuerzt: [104, 44, () => glas([['#465270', '16,12 40,8 41,20 14,24'], ['#3a4560', '14,24 41,20 42,32 17,36'], ['#414d69', '46,9 72,14 71,25 45,20'], ['#333d56', '45,20 71,25 69,36 46,32'], ['#2e374e', '4,8 14,8 16,40 6,40'], ['#38435c', '82,24 97,20 101,34 88,39']], 4, 1.4) + linie('M24 11l-2 12M58 12l-2 12', 1.1)],
    mauer: [128, 104, () => glas([['#38435c', '4,100 4,44 18,38 30,46 30,100'], ['#323c54', '30,46 30,20 44,8 54,18 46,42 44,100 30,100'], ['#414d69', '54,18 66,4 84,12 72,24 62,22'], ['#2e374e', '84,12 96,30 88,52 84,44 72,24'], ['#38435c', '96,30 104,56 104,100 90,100 88,52'], ['#2b344a', '104,56 116,72 124,100 104,100']], 4.5, 1.6) +
      glas([['#31548a', '48,56 50,42 60,34 60,58'], ['#6a2a5c', '46,78 48,56 60,58 60,72']], 3, 1.4) + linie('M4 62h26M4 80h26M17 62v18M96 74h8M90 86h14M36 28l8 4M34 66h10M34 84h10', 1.3)],
    schutt: [62, 34, () => glas([['#414d69', '4,26 10,14 22,12 26,26 14,31'], ['#333d56', '24,30 28,18 40,20 44,30'], ['#48546f', '28,17 32,6 43,8 41,19'], ['#38435c', '44,30 46,20 56,18 60,28']], 3.6, 1.3)],
    // Zerbrochenes Rosettenfenster, liegt flach im Boden
    rosette: [230, 230, () => glas([].concat(
      kranz(115, 115, 80, 110, 16, ['#142242', '#1a163b', '#132a41'], 0.1).filter((s, i) => i !== 3 && i !== 4 && i !== 11),
      kranz(115, 115, 42, 77, 12, ['#35132d', '#221845', '#411a24'], 0.3).filter((s, i) => i !== 2 && i !== 8),
      kranz(115, 115, 14, 39, 8, ['#423117', '#411a24', '#352817'], 0)), 4, 2.6)]
  };

  // Die Truhe groß und in zwei Teilen, damit ihr Deckel aufgehen kann. Beide liegen genau übereinander
  const TRUHENTEIL = {
    kiste: () => glas([['#fff0b8', '5,24 7,13 26,10 26,24'], ['#ffd45c', '26,10 45,13 47,24 26,24']], 4, 1.2) + glas([['#b0662a', '5,24 26,24 26,43 7,42'], ['#8a4818', '26,24 47,24 45,42 26,43']], 4.4) + glas([['#ffcf45', '4,23 48,23 48,28 4,28']], 3, 1.5),
    deckel: () => glas([['#c9762f', '5,19 8,7 26,4 26,19'], ['#a85a20', '26,4 44,7 47,19 26,19']], 4.4) + glas([['#ffcf45', '4,17 48,17 48,22 4,22'], ['#ffe08a', '20,14 32,14 32,30 26,34 20,30']], 3, 1.5) + glas([['#ff3b57', '26,17 30,22 26,28 22,22']], 1.5, 1.2)
  };

  // ---------- Bausteine für Zauber ----------
  const flamme = (x, y, k, a, b, c) => [[a, `${x},${y - 14 * k} ${x - 9 * k},${y} ${x},${y + 2 * k}`], [b, `${x},${y - 14 * k} ${x + 9 * k},${y} ${x},${y + 2 * k}`], [c, `${x - 9 * k},${y} ${x},${y + 2 * k} ${x + 9 * k},${y} ${x},${y + 11 * k}`]];
  const blitz = (x, y, k) => [['#fff6c9', `${x + 3 * k},${y - 17 * k} ${x - 9 * k},${y + 2 * k} ${x},${y + 2 * k}`], ['#ffd84a', `${x + 3 * k},${y - 17 * k} ${x + 1 * k},${y - 4 * k} ${x + 9 * k},${y - 4 * k} ${x},${y + 2 * k}`], ['#b48cf5', `${x},${y + 2 * k} ${x + 9 * k},${y - 4 * k} ${x - 5 * k},${y + 18 * k}`]];
  const herz = (a, b, c, d) => glas([[a, '24,14 17,7 7,11 6,21 24,24'], [b, '24,14 31,7 41,11 42,21 24,24'], [c, '6,21 24,24 24,42'], [d, '42,21 24,24 24,42']], 4.5, 1.6);
  const splitter = (x, y, k) => [['#f2fdff', `${x},${y - 12 * k} ${x - 5 * k},${y} ${x},${y + 2 * k}`], ['#8fe4ff', `${x},${y - 12 * k} ${x + 5 * k},${y} ${x},${y + 2 * k}`], ['#4fb8f0', `${x - 5 * k},${y} ${x},${y + 2 * k} ${x + 5 * k},${y} ${x},${y + 10 * k}`]];
  const drehen = (w, x, y, inhalt) => `<g transform="rotate(${w} ${x} ${y})">${inhalt}</g>`;
  // Schwert mit der Spitze nach oben, Mitte auf (x, y), b macht es breiter
  const schwert = (x, y, k, b) => {
    const p = l => l.map(([a, c]) => (x + a * k * (b || 1)).toFixed(1) + ',' + (y + c * k).toFixed(1)).join(' '), blei = 4 * k * Math.sqrt(b || 1);
    return glas([['#f4f8ff', p([[0, -26], [-4, -19], [-3, 10], [0, 10]])], ['#a9bbdc', p([[0, -26], [4, -19], [3, 10], [0, 10]])]], blei, 1.2) +
      glas([['#ffcf45', p([[-8, 10], [8, 10], [6.5, 14], [-6.5, 14]])], ['#7a2ba8', p([[-2, 14], [2, 14], [2, 21], [-2, 21]])], ['#ffcf45', p([[0, 20], [3, 23], [0, 26], [-3, 23]])]], blei * 0.85, 1.1);
  };
  // Schwert des Klingensturms: lange Klinge aus vier Scherben, geschwungene Parierstange, dahinter drei schmale Splitter. a bis d: die Klinge, e, f: die Splitter
  const sturmschwert = (a, b, c, d, e, f) => glas([[e, '15,66 12.6,74 15,82 17.4,74']], 2.4, 0.9) + glas([[f, '8,57 6,64 8.6,71 10.4,63'], [e, '22,57 24,64 21.4,71 19.6,63']], 2.4, 0.9) +
    glas([[a, '15,2 10,13 10.8,27 15,22'], [b, '15,2 20,13 19.2,27 15,22'], [c, '10.8,27 15,22 15,47 11.4,47'], [d, '19.2,27 15,22 15,47 18.6,47']], 4, 1.2) +
    glas([['#ffcf45', '3,41 9,45 21,45 27,41 24.5,48.5 18,51 12,51 5.5,48.5'], ['#7a2ba8', '13,51 17,51 17,58 13,58'], ['#ffe08a', '15,57 18,60.5 15,64 12,60.5']], 3.2, 1);
  // Mondsichel, die Schneide zeigt nach links, r: Größe
  const sichel = (x, y, r, a, b) => {
    const p = (u, v) => (x + u * r).toFixed(1) + ' ' + (y + v * r).toFixed(1), R = (r * 0.896).toFixed(1);
    return glas([[a, `M${p(0.454, -0.891)}A${r} ${r} 0 0 0 ${p(-1, 0)}L${p(-0.35, 0)}A${R} ${R} 0 0 1 ${p(0.454, -0.891)}Z`], [b, `M${p(0.454, 0.891)}A${r} ${r} 0 0 1 ${p(-1, 0)}L${p(-0.35, 0)}A${R} ${R} 0 0 0 ${p(0.454, 0.891)}Z`]], 4.5, 1.5);
  };
  // Pentagramm, Strudel aus n Armen, Geist
  const drudenfuss = (x, y, r, f, d) => {
    const p = 'M' + [0, 2, 4, 1, 3].map(i => { const a = i / 5 * 6.2832 - 1.5708; return (x + Math.cos(a) * r).toFixed(1) + ' ' + (y + Math.sin(a) * r).toFixed(1); }).join('L') + 'Z';
    return [[BLEI, d * 2.3], [f, d]].map(([c, b]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + b + '"/><path d="' + p + '" fill="none" stroke="' + c + '" stroke-width="' + b + '" stroke-linejoin="round"/>').join('');
  };
  const wirbel = (x, y, r, n, farben) => Array.from({ length: n }, (_, i) => {
    const a = i / n * 6.2832, p = (q, w) => (x + Math.cos(a + w) * r * q).toFixed(1) + ' ' + (y + Math.sin(a + w) * r * q).toFixed(1);
    return [farben[i % farben.length], 'M' + p(1, 0) + 'Q' + p(0.95, 0.95) + ' ' + p(0.5, 1.7) + 'Q' + p(0.25, 2.3) + ' ' + p(0.08, 3) + 'Q' + p(0.2, 1.2) + ' ' + p(0.5, 0.85) + 'Q' + p(0.75, 0.5) + ' ' + p(1, 0) + 'Z'];
  });
  const geist = (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + glas([['#f4f0ff', 'M0 -18C-9 -18 -15 -6 -13 16L-8 9L-3 17L0 12Z'], ['#cdbcff', 'M0 -18C9 -18 15 -6 13 16L7 9L2 17L0 12Z']], 4, 1.4) + '<g fill="' + BLEI + '"><circle cx="-4.6" cy="-5" r="2.6"/><circle cx="4.6" cy="-5" r="2.6"/></g></g>';
  // Vogel aus Feuer von oben, fliegt nach rechts
  // Phönix von oben, er fliegt nach rechts: geschwungene Flügel aus je drei Federn, drei lange Schwanzfedern
  const vogel = () => {
    const halb = [['#b3240c', '3,17 13,17 32,27 27,31'], ['#c92f0e', '36,28 13,5 27,4 45,24'], ['#f0641a', '40,28 26,3 40,6 50,25'], ['#ffab2e', '46,28 41,6 52,14 56,27']], um = p => p.split(' ').map(q => { const [x, y] = q.split(','); return x + ',' + (64 - y); }).join(' ');
    return glas(halb.concat(halb.map(([f, p]) => [f, um(p)]), [['#ff8a1f', '1,32 14,28 31,29 31,35 14,36'], ['#ffc53d', '27,32 38,25 55,26 60,32 55,38 38,39'], ['#fff3b8', '55,26 63,27 73,32 63,37 55,38 58,32']]), 3.4, 1.2);
  };
  const KERN = (x, y, r, f) => [[f, `M${x} ${y - r}a${r} ${r} 0 1 0 .01 0Z`]];
  const strahlen = (x, y, r0, r1, n, farben, dreh) => Array.from({ length: n }, (_, i) => { const a = (dreh || 0) + i / n * 6.2832, b = 3.1416 / n * 0.8, p = (r, w) => (x + Math.cos(w) * r).toFixed(1) + ',' + (y + Math.sin(w) * r).toFixed(1); return [farben[i % farben.length], p(r0, a - b) + ' ' + p(r1, a) + ' ' + p(r0, a + b)]; });

  // ---------- Was Zauber ins Feld setzen: [Breite, Höhe, Inhalt] ----------
  const WIRKUNG = {
    ball: [36, 36, () => glas(kranz(18, 18, 6, 14, 8, ['#ff8a1f', '#e8480f', '#ffb52e', '#d93a10'], 0.3).concat(KERN(18, 18, 6, '#fff3b8')), 4, 1.4)],
    flamme: [26, 35, () => glas([['#d93a10', 'M13 2Q24 13 24 23Q24 33 13 33Q2 33 2 23Q2 16 7 11Q8 17 11 17Q14 11 13 2Z'], ['#ffb52e', 'M13 14Q19 20 18.5 25Q18 31 13 31Q8 31 8 26Q8 22 12 20Q14 18 13 14Z']], 3, 1.3)],
    walze: [120, 120, () => glas(strahlen(60, 60, 40, 57, 12, ['#ffc53d', '#ff7a1c'], 0.1).concat(kranz(60, 60, 26, 44, 12, ['#e8480f', '#ff8a1f', '#d93a10', '#ffb52e'], 0.2), kranz(60, 60, 10, 26, 7, ['#ffc53d', '#ff9a2b'], 0), KERN(60, 60, 10, '#fff3b8')), 5, 2)],
    scherbe: [32, 32, () => glas([['#f2fdff', '30,16 12,11 10,16'], ['#8fe4ff', '30,16 12,21 10,16'], ['#4fb8f0', '12,11 2,16 10,16'], ['#2c8bd0', '12,21 2,16 10,16']], 2.6, 1)],
    wolke: [130, 70, () => glas([['#6d5fa8', '8,40 14,22 34,16 40,38'], ['#a99bd6', '34,16 52,5 76,8 70,34 40,38'], ['#8677c2', '76,8 100,14 108,32 70,34'], ['#5a4b92', '108,32 122,42 116,54 84,56 70,34'], ['#4a3d7c', '8,40 40,38 46,58 18,56'], ['#3d3268', '40,38 70,34 84,56 46,58']], 5, 1.8)],
    flasche: [28, 34, () => glas([['#f0a92c', '10,3 18,3 18,8 10,8'], ['#e6fbf6', '10,8 18,8 18,14 10,14'], ['#7df0d6', '10,14 14,14 14,31 4,27 5,19'], ['#1fae94', '14,14 18,14 23,19 24,27 14,31']], 3.4, 1.3)],
    becken: [160, 160, () => '<g opacity=".82">' + glas(kranz(80, 80, 52, 76, 14, ['#0f7a68', '#14917b', '#0b6456'], 0.1).concat(kranz(80, 80, 24, 52, 9, ['#1fae94', '#17977f', '#2bc4a6'], 0.4), KERN(80, 80, 24, '#7df0d6')), 3, 2.4) + '</g>'],
    flut: [76, 200, () => {
      const p = (s, d) => (3 + d + 30 * Math.sin(Math.PI * s)).toFixed(1) + ',' + (4 + s * 192).toFixed(1), l = [];
      for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, m = (a + b) / 2; l.push([i % 2 ? '#0f7a68' : '#14917b', p(a, 0) + ' ' + p(a, 14) + ' ' + p(b, 14) + ' ' + p(b, 0)], [i % 2 ? '#2bc4a6' : '#1fae94', p(a, 14) + ' ' + p(a, 26) + ' ' + p(m, 28) + ' ' + p(b, 26) + ' ' + p(b, 14)], [i % 2 ? '#d9fff6' : '#a6f7e6', 'M' + p(a, 26) + 'Q' + p(a, 41) + ' ' + p(m, 40) + 'Q' + p(b, 41) + ' ' + p(b, 26) + 'L' + p(m, 28) + 'Z']); }
      return glas(l, 5, 1.8);
    }],
    schwert: [24, 60, () => schwert(12, 30, 1.05)],
    sturm1: [30, 84, () => sturmschwert('#9aa6d8', '#6f79b4', '#7c87c2', '#555e98', '#6a46c9', '#4a2f9a')],
    sturm2: [30, 84, () => sturmschwert('#e3eaff', '#a9b8e4', '#c3cff2', '#8594c8', '#8a63e0', '#6440b8')],
    sturm3: [30, 84, () => sturmschwert('#ffffff', '#c6d4f8', '#e6eeff', '#9fb0dc', '#c3a2ff', '#8a63e0')],
    geist: [34, 42, () => geist(17, 21, 1.05)],
    vogel: [76, 64, () => vogel()],
    // Riesenwoge: hinten tiefes Wasser, darüber der Kamm, vorn lange Finger aus Schaum. Zu den Enden hin läuft sie schmal aus, damit im Ring keine auf der anderen liegt
    tsunami: [130, 200, () => {
      const p = (s, d) => { const h = Math.sin(Math.PI * s); return (3 + (d < 69 ? 69 - (69 - d) * (0.34 + 0.66 * h) : d) + 32 * h).toFixed(1) + ',' + (4 + s * 192).toFixed(1); }, eck = (...l) => l.map(q => p(...q)).join(' '), l = [], glanz = [], n = 7;
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n, m = (a + b) / 2, v = i % 2, w = v ? 91 : 82;
        l.push([v ? '#062f3e' : '#083a4b', eck([a, 0], [a, 18], [m, 23], [b, 18], [b, 0])], [v ? '#0c5566' : '#0a4a5b', eck([a, 18], [m, 23], [b, 18], [b, 42], [m, 36], [a, 42])], [v ? '#118797' : '#0f7485', eck([a, 42], [m, 36], [b, 42], [b, 58], [m, 62], [a, 58])], [v ? '#1fae94' : '#2bc4a6', eck([a, 58], [m, 62], [b, 58], [b, 69], [a, 69])], [v ? '#ffffff' : '#d9fff6', 'M' + p(a, 69) + 'Q' + p(a, w) + ' ' + p(m, w) + 'Q' + p(b, w) + ' ' + p(b, 69) + 'Z']);
        glanz.push('M' + p(a + 0.03, 50) + 'Q' + p(m, 44) + ' ' + p(b - 0.03, 50));
      }
      return glas(l, 5, 1.8) + '<path d="' + glanz.join('') + '" fill="none" stroke="#a6f7e6" stroke-width="3" stroke-linecap="round" opacity=".8"/>';
    }],
    zapfen: [30, 48, () => glas([['#f2fdff', '15,2 5,40 14,45'], ['#8fe4ff', '15,2 21,18 14,45'], ['#4fb8f0', '21,18 26,40 14,45']], 3.6, 1.3)],
    sichel: [70, 70, () => drehen(180, 35, 35, sichel(43, 35, 31, '#f4f8ff', '#9fb4dc'))]
  };

  // ---------- Zauber, 48 × 48 ----------
  const linse = (x, y, r, a, b, c) => glas(kranz(x, y, r * 0.7, r, 10, ['#ffcf45', '#d98a1b', '#ffe08a'], 0.2).concat([[a, `M${x - r * 0.7} ${y}A${r * 0.7} ${r * 0.7} 0 0 1 ${x + r * 0.7} ${y}Z`], [b, `M${x - r * 0.7} ${y}A${r * 0.7} ${r * 0.7} 0 0 0 ${x} ${y + r * 0.7}L${x} ${y}Z`], [c, `M${x} ${y + r * 0.7}A${r * 0.7} ${r * 0.7} 0 0 0 ${x + r * 0.7} ${y}L${x} ${y}Z`]]), 4, 1.4) + `<path d="M${x - r * 0.42} ${y - r * 0.2}q${r * 0.1} ${-r * 0.24} ${r * 0.36} ${-r * 0.26}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const ZEICHEN = {
    // Feuer
    feuerball: () => glas([['#ffb52e', '4,4 25,15 16,25'], ['#ff7a1c', '3,17 14,20 12,29'], ['#ff7a1c', '18,3 29,12 20,14']], 3.5, 1.3) + glas(kranz(30, 30, 6, 14, 8, ['#ff8a1f', '#e8480f', '#ffb52e', '#d93a10'], 0.3).concat(KERN(30, 30, 6, '#fff3b8')), 4.5, 1.4),
    sternenfall: () => glas([['#a83210', '8,5 14,4 27,22 22,27'], ['#d93a10', '4,14 9,10 22,27 17,29']], 3.5, 1.3) + '<g transform="translate(13 14) scale(1.05)">' + KLEIN.stern() + '</g>',
    feuerwalze: () => glas(strahlen(24, 21, 13, 20, 10, ['#ffc53d', '#ff7a1c'], 0.1).concat(kranz(24, 21, 6, 14, 8, ['#e8480f', '#ff9a2b', '#d93a10'], 0.2), KERN(24, 21, 6, '#fff3b8')), 4.5, 1.4) + glas([['#a83210', '3,41 45,41 41,46 7,46']], 3, 1.2),
    feuersturm: () => glas([['#ffe08a', 'M6 8Q24 1 42 8Q43 15 24 16Q5 15 6 8Z'], ['#ffb52e', 'M10 18Q25 23 39 17Q38 26 24 26Q12 25 10 18Z'], ['#ff7a1c', 'M15 28Q25 32 34 27Q33 35 25 35Q17 34 15 28Z'], ['#d93a10', 'M20 37Q26 39 30 36Q29 43 22 46Q24 41 20 37Z']], 4, 1.5),
    phoenixschwarm: () => glas([['#ff8a1f', '22,25 2,5 5,21 12,31'], ['#d93a10', '22,25 12,31 19,35'], ['#ff8a1f', '26,25 46,5 43,21 36,31'], ['#d93a10', '26,25 36,31 29,35'], ['#e8480f', '21,33 15,46 24,41'], ['#ffb52e', '27,33 33,46 24,41'], ['#ffc53d', '24,13 19,22 21,35 24,41 27,35 29,22'], ['#fff3b8', '24,3 20,11 24,16 28,11']], 4.5, 1.5),
    flammenkreis: () => '<circle cx="24" cy="24" r="16.5" fill="none" stroke="' + BLEI + '" stroke-width="8"/><circle cx="24" cy="24" r="16.5" fill="none" stroke="#ff7a1c" stroke-width="4" stroke-dasharray="6 2.6"/>' + [[24, 7.5], [38.3, 32.3], [9.7, 32.3]].map(([x, y]) => glas(strahlen(x, y, 5, 8.5, 8, ['#ffc53d', '#ff7a1c'], 0.1).concat(KERN(x, y, 5, '#fff3b8')), 3, 1.1)).join('') + glas(flamme(24, 26, 0.5, '#ffe08a', '#ff9a2b', '#e8480f'), 2.6, 1),
    // Eis
    frostwelle: () => glas(kranz(24, 24, 14, 21, 12, ['#d9f7ff', '#8fe4ff', '#4fb8f0'], 0.1), 4.5, 1.6) + glas(kranz(24, 24, 4, 9, 8, ['#8fe4ff', '#4fb8f0'], 0.1), 3.4, 1.3),
    scherbenfrost: () => [0, 72, 144, 216, 288].map(w => drehen(w, 24, 24, glas(splitter(24, 13, 0.85), 3.4, 1.2))).join('') + glas(KERN(24, 24, 4.5, '#fff'), 2.6, 1),
    eispanzer: () => glas([['#f2fdff', '24,3 24,24 6,13'], ['#a9e8ff', '24,3 42,13 24,24'], ['#6cc9f5', '6,13 24,24 6,35'], ['#3b9fdd', '42,13 42,35 24,24'], ['#4fb8f0', '6,35 24,24 24,45'], ['#2c8bd0', '42,35 24,45 24,24']], 5, 1.7) + '<path d="M13 17l6-4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
    spiegelsaal: () => { const s = (x, y, k) => glas([['#f2fdff', `${x},${y - 14 * k} ${x},${y} ${x - 9 * k},${y - 3 * k}`], ['#a9e8ff', `${x},${y - 14 * k} ${x + 9 * k},${y - 3 * k} ${x},${y}`], ['#6cc9f5', `${x - 9 * k},${y - 3 * k} ${x},${y} ${x},${y + 14 * k}`], ['#3b9fdd', `${x + 9 * k},${y - 3 * k} ${x},${y} ${x},${y + 14 * k}`]], 3.6, 1.3); return s(10, 24, 0.95) + s(38, 24, 0.95) + s(24, 24, 1.45); },
    eisbruch: () => glas([['#f2fdff', '22,3 5,9 3,22 20,20'], ['#8fe4ff', '27,3 25,19 40,22 45,9'], ['#6cc9f5', '3,27 20,25 16,43 6,40'], ['#3b9fdd', '25,25 45,27 41,41 21,45']], 4.5, 1.5) + '<path d="M24.5 1L22.5 14L27 22L19 24L23 32L18 46M22 23L2 24.5M27 22L46 24.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
    eisfestung: () => glas([['#d9f7ff', '4,14 9,8 14,14 14,42 4,42'], ['#6cc9f5', '34,14 39,8 44,14 44,42 34,42'], ['#a9e8ff', '16,9 24,2 24,42 16,42'], ['#4fb8f0', '24,2 32,9 32,42 24,42']], 4.5, 1.5) + glas([['#1f6fa8', 'M20 42V33Q24 27 28 33V42Z'], ['#2c8bd0', '2,42 46,42 44,47 4,47']], 3, 1.2),
    // Blitz
    kettenblitz: () => '<path d="M9 34L19 14L29 32L40 13" fill="none" stroke="' + BLEI + '" stroke-width="8" stroke-linejoin="round"/><path d="M9 34L19 14L29 32L40 13" fill="none" stroke="#b48cf5" stroke-width="4" stroke-linejoin="round"/>' + [[9, 34], [19, 14], [29, 32], [40, 13]].map(([x, y]) => glas([['#ffe14d', `${x},${y - 5.5} ${x + 5.5},${y} ${x},${y + 5.5} ${x - 5.5},${y}`]], 3, 1)).join(''),
    donnerkeil: () => glas([['#cfc4ff', '13,9 22,2 34,7 30,18 18,17'], ['#5b46c4', '13,9 18,17 24,45 9,20'], ['#a392f5', '18,17 30,18 24,45'], ['#46359c', '34,7 39,21 24,45 30,18']], 4.5, 1.5) + glas([['#ffe14d', '25,19 21,29 24,28.5 23,36 28,26 25.5,26.5 28,19']], 2, 0.8) + glas([['#8f7bff', '4,41 17,36 13,46'], ['#8f7bff', '44,41 31,36 35,46']], 3, 1.2),
    gewitterwolke: () => glas([['#a99bd6', '4,17 13,6 24,4 24,18'], ['#7d6cb8', '24,4 35,6 44,17 24,18']], 4.5) + glas(blitz(24, 29, 0.9), 4, 1.4),
    donnerschritt: () => glas(blitz(10, 15, 0.62), 3.4, 1.2) + glas(blitz(23, 22, 0.8), 4, 1.4) + glas(blitz(37, 28, 0.98), 4.5, 1.5),
    polarlicht: () => glas([['#7dffcf', 'M3 16Q14 3 24 12Q34 21 45 7L45 16Q34 30 24 21Q14 12 3 25Z'], ['#7de0ff', 'M3 26Q14 13 24 22Q34 31 45 17L45 26Q34 40 24 31Q14 22 3 35Z'], ['#a98bff', 'M3 36Q14 23 24 32Q34 41 45 27L45 36Q34 50 24 41Q14 32 3 45Z']], 4, 1.5),
    sturmauge: () => glas(wirbel(24, 24, 22, 4, ['#a99bd6', '#7d6cb8', '#c9b8ff', '#5a4b92']), 4, 1.4) + glas(KERN(24, 24, 5.5, '#ffe14d'), 3, 1),
    // Wasser
    weihwasser: () => glas([['#f0a92c', '18,2 30,2 30,8 18,8'], ['#e6fbf6', '19,8 29,8 29,17 19,17'], ['#7df0d6', '19,17 24,17 24,45 7,39 9,26'], ['#1fae94', '24,17 29,17 39,26 41,39 24,45']], 4.5, 1.6) + glas([['#fff6d8', '21.5,24 26.5,24 26.5,28 31,28 31,32.5 26.5,32.5 26.5,39 21.5,39 21.5,32.5 17,32.5 17,28 21.5,28']], 1.6, 0.8),
    geysire: () => glas([['#0f7a68', 'M3 38Q24 29 45 38Q43 46 24 47Q5 46 3 38Z'], ['#1fae94', 'M10 38Q24 33 38 38Q36 43 24 43.5Q12 43 10 38Z']], 4.5, 1.5) + glas([['#14917b', '17,40 20,17 24,12 24,41'], ['#4fd6bb', '31,40 28,17 24,12 24,41']], 4, 1.4) +
      glas([['#7df0d6', 'M24 14Q14 10 8 17Q5 9 13 6Q20 4 24 14Z'], ['#d9fff6', 'M24 14Q34 10 40 17Q43 9 35 6Q28 4 24 14Z'], ['#f2fffb', 'M24 13Q18 6 24 1Q30 6 24 13Z']], 3.2, 1.2),
    flutwelle: () => glas([['#0f7a68', 'M2 44Q4 22 22 14L22 44Z'], ['#1fae94', 'M22 14Q34 8 44 16Q34 17 33 26Q33 36 46 44L22 44Z']], 4.5, 1.6) + glas([['#d9fff6', 'M11 21Q22 4 38 6Q46 9 45 18Q38 10 28 14Q18 16 11 21Z']], 3.4, 1.3),
    gral: () => glas([['#7df0d6', 'M9 11Q24 3 39 11Q24 18 9 11Z'], ['#ffcf45', 'M8 12Q24 20 24 20L24 33Q9 30 8 12Z'], ['#d98a1b', 'M40 12Q24 20 24 20L24 33Q39 30 40 12Z'], ['#f0a92c', '21,33 27,33 28,40 20,40'], ['#ffcf45', '13,40 35,40 38,46 10,46']], 4.5, 1.6),
    tsunami: () => glas([['#0a4d60', 'M1 45Q1 13 23 5L19 24Q18 36 27 45Z'], ['#0e6c7c', 'M23 5Q39 1 45 15Q35 11 28 18Q23 25 27 45Q18 36 19 24Z'], ['#1fae94', 'M27 45Q23 25 30 27Q32 37 46 45Z']], 4.5, 1.5) + glas([['#ffffff', 'M8 18Q12 6 25 3Q43 0 46 17Q47 23 42 25Q42 19 37 21Q36 15 31 18Q31 11 23 12Q15 12 8 18Z']], 3.2, 1.2),
    sturmflut: () => { const h = f => glas([[f[0], 'M2 45Q1 20 14 12L22 45Z'], [f[1], 'M14 12Q21 8 23.5 15Q17 17 17 26Q18 37 23.5 45L16 45Z']], 4.5, 1.5) + glas([['#d9fff6', 'M6 19Q12 5 21 6Q24 9 23.5 15Q17 11 6 19Z']], 3, 1.1); return h(['#0f7a68', '#1fae94']) + '<g transform="translate(48 0) scale(-1 1)">' + h(['#14917b', '#2bc4a6']) + '</g>'; },
    // Licht
    sonnenrad: () => glas(kranz(24, 24, 17, 21.5, 12, ['#ffcf45', '#d98a1b', '#ffe08a'], 0), 4.2, 1.4) + glas(strahlen(24, 24, 5, 18, 6, ['#fff6c9', '#ffd84a'], 0.26), 3.4, 1.3) + glas(KERN(24, 24, 5, '#c21f45'), 2.6, 1),
    prisma: () => glas([['#fff6c9', '1,28 18,23 18,27']], 3, 1.1) + glas([['#ff5a72', '30,20 47,8 47,15'], ['#ffcf45', '31,23 47,15 47,23'], ['#2fd6a0', '32,26 47,23 47,31'], ['#6fa8ff', '33,29 47,31 47,40']], 3, 1.1) + glas([['#f4f8ff', '24,6 12,38 24,38'], ['#a9bbdc', '24,6 24,38 36,38']], 4.5, 1.6),
    mittagssonne: () => glas(strahlen(24, 24, 13, 22.5, 14, ['#ffcf45', '#ff8a1f'], 0).concat(kranz(24, 24, 7, 14, 10, ['#ffe08a', '#ffc53d', '#ffb52e'], 0.1), KERN(24, 24, 7, '#fffbe0')), 4.5, 1.4),
    sonnenuhr: () => glas(kranz(24, 24, 16, 22, 12, ['#ffcf45', '#d98a1b'], 0), 4.4, 1.5) + glas(KERN(24, 24, 16, '#3a2a12'), 3, 1) + glas([['#fff6c9', '24,24 34,3 42,9'], ['#ffd23f', '24,24 42,9 45,17']], 3.4, 1.2) + glas(KERN(24, 24, 5, '#ff7a1c'), 2.4, 1),
    leuchtfeuer: () => glas([['#fff6c9', '20,13.5 47,3 47,14'], ['#ffc53d', '20,14.5 47,14 47,25'], ['#fff6c9', '19,13.5 1,6 1,14'], ['#ffc53d', '19,14.5 1,14 1,22']], 4, 1.4) + glas([['#e6edf9', '14,19 25,19 27,45 12,45'], ['#c21f45', '13.4,26 25.7,26 26.3,33 12.8,33'], ['#ffcf45', '13,10 26,10 26,19 13,19'], ['#8a1745', '12,10 19.5,3 27,10']], 4, 1.4),
    kaleidoskop: () => glas([0, 1, 2, 3, 4, 5].flatMap(i => { const p = (r, w) => (24 + Math.cos(w) * r).toFixed(1) + ',' + (24 + Math.sin(w) * r).toFixed(1), a = i * 1.0472 - 1.5708; return [[['#ff5a72', '#ffcf45', '#2fd6a0', '#6fa8ff', '#b48cf5', '#ff9a2b'][i], '24,24 ' + p(13, a) + ' ' + p(13, a + 1.0472)], [i % 2 ? '#fff6c9' : '#d9e6ff', p(13, a) + ' ' + p(22, a + 0.5236) + ' ' + p(13, a + 1.0472)]]; }), 4, 1.4),
    // Klinge
    geisterklinge: () => drehen(45, 24, 24, schwert(24, 24, 0.95)),
    mondsichel: () => drehen(-35, 24, 24, sichel(29, 24, 21, '#f4f8ff', '#9fb4dc')),
    klingensturm: () => [0, 90, 180, 270].map(w => drehen(w, 24, 24, drehen(28, 24, 12, schwert(24, 12.5, 0.46, 1.9)))).join('') + glas(kranz(24, 24, 2.5, 6, 6, ['#b48cf5', '#8f7bff'], 0), 2.6, 1),
    klingenmuehle: () => glas(wirbel(24, 24, 13, 3, ['#b48cf5', '#8f7bff', '#c9b8ff']), 2.8, 1) + [0, 90, 180, 270].map(w => drehen(w, 24, 24, drehen(90, 24, 7.5, schwert(24, 7.5, 0.5, 1.7)))).join(''),
    mondsplitter: () => drehen(-35, 24, 24, sichel(27, 24, 15, '#f4f8ff', '#9fb4dc')) + [[41, 9, 30], [43, 34, 110], [9, 42, 200], [7, 10, 300]].map(([x, y, w]) => drehen(w, x, y, sichel(x + 1, y, 6.5, '#fff3b8', '#a9bbdc').replace(/stroke-width="[\d.]+"/g, 'stroke-width="2"'))).join(''),
    doppelmond: () => drehen(20, 24, 24, sichel(24, 24, 20, '#f4f8ff', '#9fb4dc')) + drehen(200, 24, 24, sichel(24, 24, 20, '#fff3b8', '#f0a92c')),
    // Linsen
    bannlinse: () => linse(24, 24, 21, '#ff8a6a', '#c21f45', '#8a1745') + drudenfuss(24, 24, 14, '#ffe08a', 2.4),
    strudellinse: () => linse(24, 24, 21, '#5fd0ff', '#2457c9', '#1a3d8f') + glas(wirbel(24, 24, 14.5, 3, ['#f2fdff', '#8fe4ff', '#c9b8ff']), 2.6, 1),
    seelenlinse: () => linse(24, 24, 21, '#8a6bff', '#5a45d0', '#3d2f95') + geist(24, 24, 0.86),
    berstlinse: () => linse(24, 24, 21, '#ffe08a', '#f0a92c', '#c9681a') + glas([['#fff8e0', '24,24 21,10 28,11'], ['#ffb52e', '24,24 34,13 37,19'], ['#fff8e0', '24,24 38,26 35,32'], ['#ff7a1c', '24,24 28,38 22,37'], ['#fff8e0', '24,24 15,36 11,31'], ['#ff7a1c', '24,24 10,23 13,16']], 2.6, 1),
    siegellinse: () => linse(24, 24, 21, '#5fe0b4', '#1fae94', '#0f6e62') + glas([0, 1, 2, 3, 4].map(i => { const p = (a, r) => { const w = (a / 5 - 0.25) * 2 * Math.PI; return (24 + Math.cos(w) * r).toFixed(1) + ',' + (24 + Math.sin(w) * r).toFixed(1); }; return [i % 2 ? '#fff3b8' : '#ffcf45', [p(i - 0.4, 14), p(i, 15.5), p(i + 0.4, 14), p(i + 0.36, 7.5), p(i - 0.36, 7.5)].join(' ')]; }), 2.6, 1),
    glutlinse: () => linse(24, 24, 21, '#ff8a6a', '#e8480f', '#8a240b') + glas(flamme(24, 25, 0.92, '#fff3b8', '#ffb52e', '#ff6a1f'), 3.2, 1.2),
    vergeltungslinse: () => linse(24, 24, 21, '#5a2338', '#3a1426', '#2a0d1c') + glas(kranz(24, 24, 9.4, 14.6, 8, ['#ff3b57', '#c21f45'], 0.2), 2.6, 1) + '<g transform="translate(15.4 15.1) scale(.36)">' + herz('#ffe3ea', '#ffc2cf', '#ff8a9c', '#e2547a') + '</g>',
    querschlaegerlinse: () => linse(24, 24, 21, '#6fe0ff', '#1f8fb8', '#125b7d') + '<path d="M12 18L18.5 33L25 16" fill="none" stroke="' + BLEI + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 18L18.5 33L25 16" fill="none" stroke="#fff3b8" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' + glas(kranz(30, 26, 2.6, 7.6, 6, ['#ffd84a', '#ff7a4a', '#f4f8ff'], 0.3).concat(KERN(30, 26, 2.8, '#ffffff')), 2.6, 1),
    jagdlinse: () => linse(24, 24, 21, '#ffb35c', '#c9562a', '#7d2c1c') + glas([['#ffe08a', '10.5,35 21.5,24 24.5,27.5'], ['#ffb52e', '10,28 19,22 21,25']], 2.4, 1) + glas(strahlen(28, 21, 4.6, 11, 8, ['#fff8e0', '#ffd84a'], 0.39).concat(KERN(28, 21, 4.8, '#ffffff')), 2.4, 1),
    fadenlinse: () => linse(24, 24, 21, '#d58aff', '#8a45c9', '#552688') + [[BLEI, 4.6], ['#fff3c9', 1.8]].map(([f, d]) => '<path d="M14 20L25 12.5L34.5 22L29.5 34L17 33ZM14 20L34.5 22M25 12.5L17 33M14 20L29.5 34" fill="none" stroke="' + f + '" stroke-width="' + d + '" stroke-linejoin="round"/>').join('') + [[14, 20], [25, 12.5], [34.5, 22], [29.5, 34], [17, 33]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#ffd84a" stroke="' + BLEI + '" stroke-width="1.5"/>').join(''),
    schattenlinse: () => linse(24, 24, 21, '#8f97b8', '#5a6288', '#3b4163') + glas([['#1d1830', 'M24 9.5Q14.5 12 15 24L11.5 36L18 33L21 37.5L24 33.5Z'], ['#120e20', 'M24 9.5Q33.5 12 33 24L36.5 36L30 33L27 37.5L24 33.5Z']], 3.4, 1.2) + '<path d="M17.8 20.5L22.6 22.4L18.6 24.4Z M30.2 20.5L25.4 22.4L29.4 24.4Z" fill="#ff5a70"/>',
    erntelinse: () => linse(24, 24, 21, '#a8e86a', '#5a9e2c', '#356618') + glas([['#ffffff', 'M24 10Q17 18 16.5 25.5A7.5 7.5 0 0 0 24 33.5Z'], ['#bfe9ff', 'M24 10Q31 18 31.5 25.5A7.5 7.5 0 0 1 24 33.5Z'], ['#8fd0ff', 'M24 19Q20.5 23 20.8 26.6A3.3 3.3 0 0 0 27.2 26.6Q27.5 23 24 19Z']], 3, 1.1) + glas([['#ffd84a', 'M12 30Q18 39 24 38.5Q30 39 36 30Q30 34.5 24 34.8Q18 34.5 12 30Z']], 2.6, 1),
    risslinse: () => linse(24, 24, 21, '#d9b48a', '#9a6a42', '#5f3d24') + [[BLEI, 5], ['#fff3b8', 1.9]].map(([f, d]) => '<path d="M11 17L18 20L21.5 26L27.5 23.5L31 29L37 30M21.5 26L18.5 36M27.5 23.5L30 12.5M18 20L20 12" fill="none" stroke="' + f + '" stroke-width="' + d + '" stroke-linejoin="round" stroke-linecap="round"/>').join(''),
    rankenlinse: () => linse(24, 24, 21, '#4fc27a', '#1f7d4a', '#0f4c33') + '<path d="M13 35Q15 24 24 27Q34 29 35 15" fill="none" stroke="' + BLEI + '" stroke-width="5" stroke-linecap="round"/><path d="M13 35Q15 24 24 27Q34 29 35 15" fill="none" stroke="#8be08a" stroke-width="2.2" stroke-linecap="round"/>' + glas([['#8be08a', '29,29 34,33 28,33'], ['#8be08a', '16,27 11,24 16,22']], 2, 0.9) + glas(kranz(23, 20, 4.4, 9, 5, ['#ff5a80', '#d9284f', '#ff8aa4'], 0.3).concat(kranz(23, 20, 0.4, 4.6, 3, ['#ffc2cf', '#ff8aa4'], 0.9)), 2.4, 1),
    elementlinse: () => linse(24, 24, 21, '#4a4668', '#322e4d', '#211e36') + glas([['#ffcf45', '12.5,13 24,22 35.5,13 35.5,19.5 24,28.5 12.5,19.5'], ['#ffcf45', '12.5,24 24,33 35.5,24 35.5,30.5 24,39 12.5,30.5']], 3, 1.2),
    vielfaltlinse: () => linse(24, 24, 21, '#4a4668', '#322e4d', '#211e36') + glas([0, 1, 2, 3, 4, 5].map(i => { const p = (r, w) => (24 + Math.cos(w) * r).toFixed(1) + ',' + (24 + Math.sin(w) * r).toFixed(1), a = i * 1.0472 - 1.5708; return [['#ff8a2b', '#ffe14d', '#2fd6b0', '#5fd0ff', '#a98bff', '#b9c9ee'][i], '24,24 ' + p(14, a) + ' ' + p(14, a + 1.0472)]; }), 2.6, 1),
    '*zauber': () => herz('#ffb52e', '#ff8a2b', '#ff5a1a', '#c92f10'),
    // Eine Evolution, die sie noch nicht entdeckt hat
    '*unbekannt': () => glas([['#2b3246', '14,42 14,20 24,7 24,42'], ['#232a3c', '34,42 34,20 24,7 24,42']], 5, 1.8) + '<path d="M19.5 21a4.6 4.6 0 1 1 6.6 4.2q-2 1-2 3.6" fill="none" stroke="#8d99b8" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="34.5" r="2" fill="#8d99b8"/>',
    // Talente
    leben: () => herz('#ff8a9c', '#ff3b57', '#c21f45', '#8a1745'),
    regen: () => glas([['#d5ffe9', '24,4 13,25 24,29'], ['#5fe3b0', '24,4 35,25 24,29'], ['#2fae83', '13,25 24,29 24,44 12,36'], ['#17806f', '35,25 36,36 24,44 24,29']], 4.5, 1.6) + '<path d="M18 32a7 7 0 0 0 5 6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>',
    ruestung: () => glas([['#e6edf9', '24,5 24,24 7,22 8,10'], ['#a9b9d8', '24,5 40,10 41,22 24,24'], ['#7f93b8', '7,22 24,24 24,44 11,34'], ['#56668a', '41,22 37,34 24,44 24,24']], 4.5, 1.6) + glas([['#ffcf45', '24,17 30,24 24,31 18,24']], 2.5, 1.2),
    schaden: () => glas([['#fff3b8', '24,3 30,18 24,24 18,18'], ['#ffc53d', '45,24 30,30 24,24 30,18'], ['#ff7a1c', '24,45 18,30 24,24 30,30'], ['#ffc53d', '3,24 18,18 24,24 18,30']], 4.5, 1.6) + glas([['#c21f45', '24,18 30,24 24,30 18,24']], 2, 1.2),
    tempo: () => glas([['#d9f7ff', '4,16 30,6 42,11 34,18'], ['#7de0ff', '8,28 34,18 45,25 33,30'], ['#2c8bd0', '4,40 28,32 36,37 26,42']], 4.5, 1.5),
    zaubertempo: () => glas(kranz(24, 24, 14, 21, 12, ['#ffcf45', '#f0a92c', '#ffe08a'], 0), 4.5, 1.5) + glas([['#fff6c9', '27,6 14,26 23,26'], ['#b48cf5', '23,26 34,21 20,42'], ['#ffd84a', '27,6 25,20 34,21 23,26']], 4, 1.4),
    weite: () => glas(kranz(24, 24, 16, 21.5, 12, ['#5fd0ff', '#2c8bd0', '#8fe4ff'], 0.26), 4, 1.5) + glas(kranz(24, 24, 6, 11, 8, ['#c9b8ff', '#8f7bff'], 0), 3.4, 1.3) + '<circle cx="24" cy="24" r="3" fill="#fff6d8" stroke="' + BLEI + '" stroke-width="1.5"/>',
    dauer: () => glas([['#c9762f', '9,4 39,4 39,10 9,10'], ['#ffe08a', '13,10 35,10 24,24'], ['#cfe9ef', '13,38 24,24 24,38'], ['#ffb52e', '24,24 35,38 24,38'], ['#c9762f', '9,38 39,38 39,44 9,44']], 4.5, 1.6),
    glueck: () => glas([['#7dffcf', 'M24 24Q9 22 8 13Q10 6 17 8Q24 11 24 24Z'], ['#2fd6a0', 'M24 24Q26 9 35 8Q42 10 40 17Q37 24 24 24Z'], ['#17a67a', 'M24 24Q39 26 40 35Q38 42 31 40Q24 37 24 24Z'], ['#2fae83', 'M24 24Q22 39 13 40Q6 38 8 31Q11 24 24 24Z']], 4.5, 1.6) + '<circle cx="24" cy="24" r="4" fill="#ffcf45" stroke="' + BLEI + '" stroke-width="1.8"/>',
    sammeln: () => glas(kranz(24, 24, 14, 21, 10, ['#2fd6a0', '#7dffcf', '#17a67a'], 0.2), 4, 1.5) + glas(flamme(24, 26, 0.68, '#ffe08a', '#ff9a2b', '#e8480f'), 3, 1.2),
    erfahrung: () => glas([['#3fb6a8', '5,27 24,32 24,44 5,38'], ['#24807a', '43,27 24,32 24,44 43,38']], 4.5, 1.6) + glas(flamme(24, 18, 0.95, '#ffe08a', '#ffb52e', '#ff6a1f'), 3.5, 1.3),
    schonfrist: () => glas([['#e8efff', 'M24 3Q9 9 6 43L17 38Q15 20 24 12Z'], ['#a9b9ff', 'M24 3Q39 9 42 43L31 38Q33 20 24 12Z']], 4.5, 1.6) + glas([['#ff8a9c', '24,17 31,26 24,26'], ['#ff3b57', '24,17 17,26 24,26'], ['#c21f45', '17,26 31,26 24,38']], 3, 1.2),
    wiederkehr: () => glas([['#ffcf45', '22,34 3,9 5,26 13,37'], ['#f0a92c', '22,34 13,37 19,44'], ['#ffcf45', '26,34 45,9 43,26 35,37'], ['#f0a92c', '26,34 35,37 29,44']], 4.5, 1.6) + glas(flamme(24, 23, 0.9, '#fff3b8', '#ff9a2b', '#e8480f'), 3.5, 1.3),
    geschosse: () => glas([['#ffcf45', '9,10 15,20 11,34 4,22'], ['#ff7a1c', '39,10 44,22 37,34 33,20'], ['#fff3b8', '24,3 31,17 24,30'], ['#ffc53d', '24,3 24,30 17,17']], 4.5, 1.6) + glas([['#c9762f', 'M11 37Q24 31 37 37Q35 45 24 45Q13 45 11 37Z']], 4, 1.5),
    gold: () => glas([['#c9762f', 'M6 32Q24 25 42 32L41 39Q24 47 7 39Z'], ['#f0a92c', 'M8 23Q24 16 40 23L39 30Q24 37 9 30Z'], ['#ffcf45', 'M10 14Q24 3 38 14Q38 21 24 24Q10 21 10 14Z']], 4.2, 1.6) + glas([['#fff3b8', '24,9 29,14 24,19 19,14']], 2, 1),
    fluch: () => glas([['#e9dff2', 'M24 5Q42 6 41 22Q41 30 34 32L33 41H24Z'], ['#b9a5d0', 'M24 5Q6 6 7 22Q7 30 14 32L15 41H24Z']], 4.5, 1.6) + glas([['#ff3b57', '12,20 21,23 18,29 13,27'], ['#ff3b57', '36,20 27,23 30,29 35,27']], 2.6, 1.1) + glas([['#141826', '24,28 27,34 21,34']], 1.5, 0.6) + '<path d="M20 36v5M24 36v5M28 36v5" stroke="' + BLEI + '" stroke-width="1.6"/>',
    weihrauch: () => glas([['#d9c9ff', 'M24 21Q15 16 21 10Q25 6 22 2Q31 7 28 13Q26 17 30 20Z'], ['#b39cf0', 'M14 20Q8 16 11 11Q17 14 18 20Z'], ['#b39cf0', 'M34 20Q40 16 37 11Q31 14 30 20Z']], 3.4, 1.3) + glas([['#ffe08a', '8,22 24,22 24,30 11,30'], ['#ffcf45', '24,22 40,22 37,30 24,30'], ['#f0a92c', '11,30 24,30 24,39 17,38'], ['#c9762f', '24,30 37,30 31,38 24,39'], ['#ffb52e', '16,39 32,39 36,45 12,45']], 4.5, 1.6) + glas([['#e8480f', '24,24 28,28.5 24,33 20,28.5']], 2, 1),
    mischen: () => glas([['#8f7bff', '5,13 21,5 32,33 16,41'], ['#5a45d0', '9,16 19,11 27,30 17,35']], 4, 1.5) + glas([['#fff3b8', '23,9 41,14 34,42 16,37'], ['#ffc53d', '26,15 36,18 31,36 21,33']], 4, 1.5) + glas([['#e8480f', '28.5,20 32,26 28.5,31 25,25']], 2, 1),
    // Glocke, mit der sie im dritten Level Anführer ruft
    '*ruf': () => glas([['#ffcf45', 'M24 7Q14.5 8 13.5 20Q13 30 7.5 35H24Z'], ['#f0a92c', 'M24 7Q33.5 8 34.5 20Q35 30 40.5 35H24Z'], ['#ffe9a8', 'M19.5 12Q16.8 15 16.6 21L16 28L19.6 28.6Z']], 4.5, 1.5) + glas([['#c9762f', '6,34 42,34 43,39 5,39']], 4, 1.5) + glas([['#ff5a72', 'M24 39.5a4 4 0 1 0 .01 0Z'], ['#fff3b8', 'M24 2.6a3 3 0 1 0 .01 0Z']], 3.4, 1.2),
    '*heilung': () => '<g transform="translate(3 2) scale(1.32)">' + KLEIN.trank() + '</g>',
    '*gold': () => '<g transform="translate(3 3) scale(1.32)">' + KLEIN.gold() + '</g>',
    '*sog': () => '<g transform="translate(3 3) scale(1.32)">' + KLEIN.sog() + '</g>'
  };
  // Je Element drei Scheibenfarben. Linsen ohne Element und Talente sind golden
  const FARBEN = {
    feuer: ['#a8300f', '#d9581f', '#8a240b'], eis: ['#1f6fa8', '#3b9fdd', '#17557f'], blitz: ['#5d3bb0', '#8a63e0', '#472a8c'],
    wasser: ['#0f7a68', '#1fae94', '#0b5a4e'], licht: ['#b08a12', '#f0c630', '#86680c'], klinge: ['#5a6a8c', '#9aabcc', '#434f6d']
  };
  // Medaillon: Zauberzeichen in einem Kranz aus Scheiben in der Farbe des Elements. prunk: Evolutionen tragen dazu einen Kranz aus goldenen Zacken
  const medaillon = (id, element, matt, prunk) => {
    const f = matt ? ['#2c3140', '#3a4152', '#262a37'] : FARBEN[element] || (element === 'ruf' && ['#8a1745', '#c21f45', '#6b1036']) || ['#8a6a1f', '#c9992e', '#6b5015'];
    return '<g' + (matt ? ' opacity=".5"' : '') + '><circle cx="36" cy="36" r="27" fill="#141826"/>' + (prunk && !matt ? glas(strahlen(36, 36, 26, 35.4, 12, ['#ffc02e', '#ffe28a'], 0), 1.8, 0.9) + glas(kranz(36, 36, 24, 29.5, 12, f, 0.26), 3.2, 1.3) : glas(kranz(36, 36, 26, 33, 12, f, 0.26), 4, 1.5)) +
      '<g transform="translate(9.6 9.6) scale(1.1)">' + ZEICHEN[id]() + '</g></g>';
  };

  // ---------- Titelfenster: Rosette um die Zauberin ----------
  function titel(b, h) {
    let z = 11; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
    const cx = b / 2, cy = h * 0.43, ringe = [[46, 78, 14, ['#ffe08a', '#ffc53d', '#ffb52e']], [78, 118, 18, ['#ff8a1f', '#ff6a1f', '#e8480f', '#ff9a2b']], [118, 166, 22, ['#c21f45', '#a01238', '#d81e52', '#8a1745']], [166, 226, 24, ['#5d2a9c', '#7336b8', '#4a2287', '#6a2ba0']], [226, 420, 26, ['#1d2f72', '#24408f', '#182660', '#1b3580']]];
    const l = [];
    ringe.forEach(([r0, r1, n, f], k) => {
      const w = []; for (let i = 0; i < n; i++) w.push((i + (r() - 0.5) * 0.35) / n * 6.2832 + k * 0.13); w.push(w[0] + 6.2832);
      const p = (R, a) => (cx + Math.cos(a) * R).toFixed(1) + ',' + (cy + Math.sin(a) * R).toFixed(1);
      for (let i = 0; i < n; i++) l.push([f[Math.floor(r() * f.length)], 'M' + p(r0, w[i]) + 'L' + p(r1, w[i]) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + p(r1, w[i + 1]) + 'L' + p(r0, w[i + 1]) + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + p(r0, w[i]) + 'Z']);
    });
    // Moor am unteren Rand
    const u = h - 44, m = [['#123c3a', `0,${u - 96} ${b * 0.2},${u - 118} ${b * 0.34},${u - 84} ${b * 0.22},${h} 0,${h}`], ['#1a5049', `${b * 0.34},${u - 84} ${b * 0.5},${u - 66} ${b * 0.66},${u - 84} ${b * 0.6},${h} ${b * 0.22},${h}`], ['#0f3331', `${b * 0.66},${u - 84} ${b * 0.8},${u - 118} ${b},${u - 96} ${b},${h} ${b * 0.6},${h}`]];
    const halme = []; for (const x of [0.06, 0.13, 0.2, 0.8, 0.87, 0.94]) { const X = b * x, H = 70 + r() * 60; halme.push(['#2f8f6b', `${X - 4},${u - 70} ${X - 2 + (r() - 0.5) * 14},${u - 90 - H} ${X + 4},${u - 70}`]); }
    const bogen = `M5 ${h - 4}V${h * 0.36}Q5 ${h * 0.1} ${b / 2} 6Q${b - 5} ${h * 0.1} ${b - 5} ${h * 0.36}V${h - 4}Z`, k = h / 270;
    return '<clipPath id="t"><path d="' + bogen + '"/></clipPath><g clip-path="url(#t)"><rect width="' + b + '" height="' + h + '" fill="' + BLEI + '"/><circle cx="' + cx + '" cy="' + cy + '" r="48" fill="#fff3c9"/>' + glas(l, 1, 2.8) + glas(halme, 4, 1.6) + glas(m, 3, 2.8) +
      '<g transform="translate(' + (cx - 38 * k * 1.62) + ' ' + (cy - 27 * k * 1.62) + ') scale(' + k * 1.62 + ')">' + FIGUREN.zauberin[2]() + '</g></g>' +
      '<path d="' + bogen + '" fill="none" stroke="' + BLEI + '" stroke-width="10"/><path d="' + bogen + '" fill="none" stroke="#c9992e" stroke-width="3"/>';
  }
  // App-Symbol, 512 × 512
  const symbol = () => '<rect width="512" height="512" fill="#0e1020"/><g transform="translate(256 256) scale(8.6) translate(-32 -32)">' +
    glas(kranz(32, 32, 21, 42, 16, ['#4a2287', '#7336b8', '#3b1c7c', '#5d2a9c'], 0.1), 2, 1.3) + glas(kranz(32, 32, 13, 21.5, 12, ['#ffc53d', '#ff7a1c', '#ffe08a', '#ff9a2b'], 0.13), 3, 1.3) + '<circle cx="32" cy="32" r="13.5" fill="#1a0f1e"/>' +
    glas([['#ffe9b0', '32,14 22,32 32,35'], ['#ffb52e', '32,14 42,32 32,35'], ['#ff6a1f', '22,32 32,35 32,51'], ['#d93a10', '42,32 32,35 32,51']], 4, 1.5) + '</g>';

  // ---------- Fenster ----------
  // Hohes Fenster der Ruine, 100 × 156: zerbrochen mit ein paar Scheiben am Rand oder ganz und leuchtend.
  // art: ein Element oder „gabe“ (birgt eine Truhe)
  const RUINE = [100, 156], RUINENBOGEN = 'M18 142V60Q20 28 50 12Q80 28 82 60V142Z', RUINENFARBEN = Object.assign({ gabe: ['#c9762f', '#ffcf45', '#8a4818'] }, FARBEN);
  function ruinenfenster(art, ganz) {
    const [f0, f1, f2] = RUINENFARBEN[art], hell = ton(f1, 1.45), leer = ['#0d101b', '#10131f', '#0b0e17'];
    const aussen = kranz(50, 62, 42, 130, 14, [f0, f1, f2, f1, f0], 0.22), mitte = kranz(50, 62, 17, 42, 10, [f1, hell, f0], 0.1), kern = kranz(50, 62, 0.5, 17, 6, [hell, '#fff6d8', f1], 0);
    // Im zerbrochenen Fenster fehlt die Mitte, nur am Rand stecken noch Scheiben
    const rest = (l, da) => l.map(([f, e], i) => [ganz || da.includes(i) ? f : leer[i % 3], e]);
    const scheiben = rest(aussen, [1, 2, 4, 5, 8, 12]).concat(rest(mitte, [2, 6]), rest(kern, []));
    return '<clipPath id="r"><path d="' + RUINENBOGEN + '"/></clipPath><g clip-path="url(#r)">' + glas(scheiben, 1, 2.4) + '</g>' +
      '<path d="' + RUINENBOGEN + '" fill="none" stroke="' + BLEI + '" stroke-width="17" stroke-linejoin="round"/><path d="' + RUINENBOGEN + '" fill="none" stroke="' + (ganz ? '#8b9ac0' : '#56627f') + '" stroke-width="11.5" stroke-dasharray="19 2.2"/>' +
      glas([[ganz ? '#7f8db2' : '#4a5673', '4,140 96,140 98,154 2,154']], 4, 1.4) +
      (ganz ? '' : glas([[f1, '24,150 31,139 37,151'], [f0, '66,152 70,141 79,149'], [hell, '45,153 49,145 55,152']], 2.4, 1.2));
  }
  // Das Zauberbuch als rundes Kirchenfenster: innen die zwölf Zauber, außen zu jedem seine beiden Evolutionen.
  // felder: je Zauber { element, zu: noch verschlossen, evo: [entdeckt, entdeckt] }. Was entdeckt ist, leuchtet. innen, aussen: wo die Knöpfe sitzen, r: die Ringe
  const ROSETTE = { breite: 396, mitte: 198, innen: 97, aussen: 167, r: [66, 128, 194] };
  function rosette(felder) {
    const { mitte: M, r } = ROSETTE, l = [], T = Math.PI / 180, je = 360 / felder.length, ab = -90 - je / 2, aus = ['#1b2132', '#161b2a', '#1e2437'];
    const p = (q, a) => (M + Math.cos(a * T) * q).toFixed(2) + ' ' + (M + Math.sin(a * T) * q).toFixed(2);
    const scheibe = (farbe, a0, a1, r0, r1) => l.push([farbe, 'M' + p(r0, a0) + 'L' + p(r1, a0) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + p(r1, a1) + 'L' + p(r0, a1) + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + p(r0, a0) + 'Z']);
    felder.forEach((f, i) => {
      const a = ab + i * je, [f0, f1, f2] = FARBEN[f.element]; scheibe(f.zu ? aus[i % 3] : [f0, f1][i % 2], a, a + je, r[0], r[1]);
      for (let k = 0; k < 4; k++) scheibe(f.evo[k >> 1] ? [f1, f2, f0, f2][k] : aus[(k + i) % 3], a + k * je / 4, a + (k + 1) * je / 4, r[1], r[2]);
    });
    const speichen = felder.map((f, i) => '<path d="M' + p(r[0], ab + i * je) + 'L' + p(r[2], ab + i * je) + '" stroke="' + BLEI + '" stroke-width="5"/>').join('');
    return glas(l, 4, 2) + '<circle cx="' + M + '" cy="' + M + '" r="' + r[1] + '" fill="none" stroke="' + BLEI + '" stroke-width="5"/>' + speichen +
      '<circle cx="' + M + '" cy="' + M + '" r="' + (r[2] + 1) + '" fill="none" stroke="#c9992e" stroke-width="2"/>' +
      glas(kranz(M, M, 48, 65, 18, ['#c21f45', '#8a1745', '#a01238'], 0), 6, 1.6) + glas(kranz(M, M, 32, 48, 12, ['#ffc53d', '#ff7a1c', '#ffe08a', '#ff9a2b'], 0), 6, 1.6) + '<circle cx="' + M + '" cy="' + M + '" r="32" fill="#141826"/><g transform="translate(' + (M - 25) + ' ' + (M - 25) + ') scale(1.04)">' + ZEICHEN['*zauber']() + '</g>';
  }
  // Das Fenster der Zauberin, 400 × 400 (vom Nutzer: es wächst mit den Levels). Innen brennt das Feuer, ringsum hat jeder Platz für einen Zauber ein Feld in der Farbe seines Elements, entwickelt leuchtet es.
  // felder: je Platz { id, element, evo, linse }, { element } ohne Medaillon, {} noch frei oder { zu: true } noch nicht eingesetzt. matt: das ganze Fenster ist noch verschlossen
  function levelfenster(felder, matt) {
    const M = 200, n = felder.length, T = Math.PI * 2 / n, teile = n < 6 ? 4 : 3, l = [], p = (r, a) => (M + Math.cos(a) * r).toFixed(1) + ' ' + (M + Math.sin(a) * r).toFixed(1), da = (r, i, inhalt, g) => { const a = -Math.PI / 2 + (i + 0.5) * T; return `<g transform="translate(${(M + Math.cos(a) * r - g / 2).toFixed(1)} ${(M + Math.sin(a) * r - g / 2).toFixed(1)}) scale(${(g / 72).toFixed(3)})">${inhalt}</g>`; };
    const TON = { leer: [1, 1.15, 0.9, 1.05, 1.2, 1], wach: [0.72, 0.56, 0.64, 0.8, 0.6, 0.7], evo: [1.12, 0.96, 1.04, 1.18, 1, 1.08] };
    felder.forEach((f, i) => { const farbe = f.zu ? '#0d101b' : f.element ? FARBEN[f.element][1] : '#24345f', ts = f.evo || (f.element && !f.id) ? TON.evo : f.element ? TON.wach : TON.leer;
      [[62, 122], [122, 184]].forEach(([r0, r1], q) => { for (let j = 0; j < teile; j++) { const a0 = -Math.PI / 2 + i * T + T * j / teile, a1 = a0 + T / teile; l.push([matt ? ['#232a3c', '#1b2132', '#2a3247'][(i + q + j) % 3] : ton(farbe, ts[(q * 3 + j) % 6]), `M${p(r0, a0)}L${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`]); } }); });
    const speichen = felder.map((f, i) => `<path d="M${p(60, -Math.PI / 2 + i * T)}L${p(186, -Math.PI / 2 + i * T)}" stroke="${BLEI}" stroke-width="10"/><path d="M${p(64, -Math.PI / 2 + i * T)}L${p(186, -Math.PI / 2 + i * T)}" stroke="${matt ? '#39435f' : '#8b7433'}" stroke-width="3"/>`).join('');
    const herz = matt ? ['#39415a', '#2c3349', '#333b52'] : ['#ffcf45', '#ff8a1f', '#e8480f'];
    return `<circle cx="200" cy="200" r="194" fill="${matt ? '#39435f' : '#5d6b91'}" stroke="${BLEI}" stroke-width="5"/>` + glas(l, 7, 2) + speichen + glas(kranz(M, M, 30, 58, 12, herz, 0.1).concat([[matt ? '#4a5470' : '#fff3b8', `M${M} ${M - 28}a28 28 0 1 0 .01 0Z`]]), 6, 1.6) + `<circle cx="200" cy="200" r="190" fill="none" stroke="${matt ? '#4f5a78' : '#c9992e'}" stroke-width="5"/>` +
      felder.map((f, i) => f.id ? (f.evo ? da(f.linse ? 106 : 122, i, '<circle cx="36" cy="36" r="44" fill="#ffe08a" opacity=".35"/>', 74) : '') + da(f.linse ? 106 : 122, i, medaillon(f.id, f.element, false, f.evo), 74) + (f.linse ? da(163, i, medaillon(f.linse), 44) : '') : f.zu || f.element || matt ? '' : da(122, i, '<circle cx="36" cy="36" r="27" fill="#10131f" stroke="#8d99b8" stroke-width="2.6" stroke-dasharray="7 6"/>', 74)).join('');
  }
  // Wie weit sie mit einem Startzauber kam (vom Nutzer): fünf Bögen um sein Medaillon, im Uhrzeigersinn leuchtet einer je überstandener Phase. Ist der Endgegner besiegt, steckt oben ein Stern
  const STERN = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = (i / 10 - 0.25) * 2 * Math.PI, q = i % 2 ? r * 0.45 : r; return (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); }).join('L') + 'Z';
  function phasenrand(n, sieg) {
    const p = a => { const w = (a / 360 - 0.25) * 2 * Math.PI; return (27 + Math.cos(w) * 22.6).toFixed(2) + ' ' + (27 + Math.sin(w) * 22.6).toFixed(2); };
    const bogen = (i, f) => `<path d="M${p(i * 72 + 6)}A22.6 22.6 0 0 1 ${p(i * 72 + 66)}" fill="none" stroke="${f}" stroke-width="3"/>`;
    return `<svg class="weite" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="22.6" fill="none" stroke="${BLEI}" stroke-width="6"/>${[0, 1, 2, 3, 4].map(i => bogen(i, i < n ? '#ffcf45' : '#465070')).join('')}${sieg ? `<path d="${STERN(27, 5, 8.6)}" fill="#fff1c4" stroke="${BLEI}" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/>` : ''}</svg>`;
  }
  // Das große Fenster im Lager: zwei Bahnen aus je fünf Scheiben, darüber der Mond, der nach dem Sieg über den Endgegner leuchtet. Jede Scheibe ist zerbrochen und füllt sich mit dem Fortschritt ihrer Tat.
  // bahnen: je Bahn von unten nach oben { id, name, farbe, n: Stücke, da: davon eingesetzt, alt: so viele steckten schon beim letzten Blick }. Die übrigen leuchten nacheinander auf (Klasse neu)
  const GROSS = { breite: 362, hoehe: 608, x: [24, 188], b: 150, h: 77, unten: 582 }, GLASFARBEN = Object.assign({ linse: ['#7a1a44', '#b8325f', '#5a1233'], talent: ['#96701c', '#d6a436', '#6e5116'] }, FARBEN);
  function grossfenster({ bahnen, mond, wahl }) {
    const { breite: W, x: XX, b: B, h: H, unten: U } = GROSS, fuss = U - 4 * H, T = Math.PI / 180, spitze = fuss - B * 0.866, dunkel = ['#1b2132', '#161b2a', '#222940'], MX = W / 2, SP = fuss + 42, R = W - 12, ry = 99;
    const lanzette = x => `M${x} ${U}V${fuss}A${B} ${B} 0 0 1 ${x + B / 2} ${spitze}A${B} ${B} 0 0 1 ${x + B} ${fuss}V${U}Z`;
    // Die Auswahl folgt der Form der Scheibe, auch oben im Spitzbogen
    const umriss = (x, y1, i, g = 5) => { const r = B - g, y = y1 - g; return i === 4 ? `M${x + g} ${y}A${r} ${r} 0 0 1 ${x + B / 2} ${(fuss - Math.sqrt(r * r - B * B / 4)).toFixed(1)}A${r} ${r} 0 0 1 ${x + B - g} ${y}Z` : `M${x + g} ${y}V${y1 - H + g}H${x + B - g}V${y}Z`; };
    let teile = '', rahmen = '', scheine = '', zeichen = '', leuchtet = 0, auswahl = '';
    bahnen.forEach((l, nr) => l.forEach(({ id, name, farbe, n, da, alt }, i) => {
      const x = XX[nr], y1 = U - i * H, y0 = i === 4 ? spitze : y1 - H, my = i === 4 ? fuss - 46 : y1 - H / 2 - 9, mx = x + B / 2, ganz = da === n, f = GLASFARBEN[farbe], k = `gf${nr}${i}`, ab = -90 + (n % 2 ? 0 : 38) + i * 9;
      let s = `<clipPath id="${k}"><path d="M${x} ${y0}H${x + B}V${y1}H${x}Z"/></clipPath><g clip-path="url(#gf${nr})"><g clip-path="url(#${k})">`;
      for (let j = 0; j < n; j++) {
        const w = [ab + 360 / n * (j + (j % 2 ? 0.1 : -0.06)), ab + 360 / n * (j + 1 + ((j + 1) % n % 2 ? 0.1 : -0.06))], p = a => `${(mx + Math.cos(a * T) * 220).toFixed(1)} ${(my + Math.sin(a * T) * 220).toFixed(1)}`;
        const weg = `M${mx} ${my}L${p(w[0])}A220 220 0 ${w[1] - w[0] > 180 ? 1 : 0} 1 ${p(w[1])}Z`;
        s += `<path d="${weg}" fill="${dunkel[j % 3]}" stroke="${BLEI}" stroke-width="3.4"/>`;
        if (j < da) s += `<g${j >= alt ? ` class="neu" style="animation-delay:${(leuchtet++ * 0.2 + 0.3).toFixed(2)}s"` : ''}><path d="${weg}" fill="${f[ganz ? j % 2 : 1 - j % 2]}" stroke="${BLEI}" stroke-width="3.4"/><path d="${weg}" fill="url(#gflicht)" opacity=".5"/></g>`;
      }
      // Ist sie ganz, brennt hinter dem Zeichen ein Licht: runder Schein, der vor der Schrift ausläuft und über dem Blei liegt, damit ihn keine Kante abschneidet, warmer Rand, goldener Reif. Kam das letzte Stück eben erst dazu, geht es danach an
      const an = da > alt ? ` class="neu" style="animation-delay:${(leuchtet++ * 0.2 + 0.3).toFixed(2)}s"` : '';
      teile += s + '</g></g>'; if (ganz) scheine += `<g${an}><circle cx="${mx}" cy="${my}" r="36" fill="url(#gfschein)"/></g>`;
      zeichen += `<circle cx="${mx}" cy="${my}" r="24" fill="#10131f" stroke="${BLEI}" stroke-width="3"/>${ganz ? `<g${an}><circle cx="${mx}" cy="${my}" r="24" fill="url(#gfglut)" stroke="${BLEI}" stroke-width="6"/><circle cx="${mx}" cy="${my}" r="24" fill="none" stroke="#ffd75e" stroke-width="3"/></g>` : ''}<g transform="translate(${mx - 20.5} ${my - 20.5}) scale(.855)"${ganz ? '' : ' opacity=".62"'}>${ZEICHEN[id]()}</g><text x="${mx}" y="${my + 39}" class="${ganz ? 'ganz' : ''}">${name}</text>`;
      if (id === wahl) auswahl = `<path class="auswahl" d="${umriss(x, y1, i)}"/>`;
      rahmen += `<path d="M${x} ${y1}H${x + B}" stroke="${BLEI}" stroke-width="7"/><path d="M${x} ${y1}H${x + B}" stroke="#4d5a7c" stroke-width="2.4"/>`;
    }));
    const aussen = `M8 ${U + 8}V${SP}A${R} ${R} 0 0 1 ${MX} ${SP - Math.sqrt(R * R - (R - MX + 8) ** 2)}A${R} ${R} 0 0 1 ${W - 8} ${SP}V${U + 8}Z`, scheiben = (r0, r1, n, f, d) => glas(kranz(MX, ry, r0, r1, n, f, d), 4, 1.6);
    const rose = `<circle cx="${MX}" cy="${ry}" r="54" fill="${BLEI}"/>` + scheiben(35, 50, 12, mond ? ['#24408f', '#5d2a9c', '#1d2f72'] : dunkel, 0.13) + scheiben(26, 35, 12, mond ? ['#ffc53d', '#ffe08a'] : ['#2a3150', '#1e2437'], 0) + `<circle cx="${MX}" cy="${ry}" r="26" fill="${mond ? '#182660' : '#0d101b'}"/><path d="M${MX + 7} ${ry - 17}a17 17 0 1 0 10 25a14.3 14.3 0 1 1 -10 -25Z" fill="${mond ? '#fff3c9' : '#59658a'}" stroke="${BLEI}" stroke-width="2"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${GROSS.hoehe}" aria-hidden="true"><defs>${LICHT}<linearGradient id="gflicht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><radialGradient id="gfschein"><stop offset=".7" stop-color="#fff3c4"/><stop offset=".82" stop-color="#ffdf85" stop-opacity=".5"/><stop offset=".92" stop-color="#ffd560" stop-opacity=".14"/><stop offset="1" stop-color="#ffcf45" stop-opacity="0"/></radialGradient><radialGradient id="gfglut"><stop offset=".55" stop-color="#10131f"/><stop offset="1" stop-color="#7a5518"/></radialGradient>${XX.map((x, i) => `<clipPath id="gf${i}"><path d="${lanzette(x)}"/></clipPath>`).join('')}</defs>
      <path d="${aussen}" fill="#2b3552" stroke="${BLEI}" stroke-width="16"/><path d="${aussen}" fill="#232b44" stroke="#5d6b91" stroke-width="9" stroke-dasharray="26 2.4"/>${XX.map(x => `<path d="${lanzette(x)}" fill="#0d101b" stroke="${BLEI}" stroke-width="9"/>`).join('')}${teile}${rahmen}${scheine}${zeichen}
      ${XX.map(x => `<path d="${lanzette(x)}" fill="none" stroke="${BLEI}" stroke-width="8"/><path d="${lanzette(x)}" fill="none" stroke="#6a789f" stroke-width="3.4"/>`).join('')}${auswahl}${rose}<path d="M0 ${U + 9}H${W}V${U + 24}H0Z" fill="#5d6b91" stroke="${BLEI}" stroke-width="3"/></svg>`;
  }
  // Wo die Knöpfe der Scheiben sitzen, in Prozent der ganzen Fläche: links, oben, Breite, Höhe. Ohne Bahn: der Mond
  const grossort = (nr, i) => { const { breite: W, hoehe: H0, x, b, h, unten: U } = GROSS, hoch = i === 4 ? b * 0.75 : h; return (nr === undefined ? [(W / 2 - 52) / W, 47 / H0, 104 / W, 104 / H0] : [x[nr] / W, (U - i * h - hoch) / H0, b / W, hoch / H0]).map(n => (n * 100).toFixed(2) + '%'); };
  // Zeichen für den Reiter
  const fensterzeichen = () => `<path d="M8 152V60Q12 26 50 6Q88 26 92 60V152Z" fill="#c21f45" stroke="${BLEI}" stroke-width="12"/><path d="M14 66H46V102H14Z" fill="#5fd0ff"/><path d="M54 110H88V148H54Z" fill="#ffcf45"/><path d="M54 66H88V102H54Z" fill="#8a63e0"/><path d="M50 8V150M10 62H90M10 106H90" stroke="${BLEI}" stroke-width="9"/>`;
  const huelle = (b, h, inhalt, zug) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + b + '" height="' + h + '" viewBox="' + (zug || '0 0 ' + b + ' ' + h) + '"><defs>' + LICHT + '</defs>' + inhalt + '</svg>';

  // Zeichen am Rand des Bildes: Jede Art hat ihre eigene Form, damit man sie aus dem Augenwinkel erkennt.
  // Truhe: Quadrat, Sarg: Sarg, Schrein: leuchtende Kugel auf einem Sockel wie im Feld, Fenster: Spitzbogen in der Farbe des Elements, Endgegner: Stern
  const RANDFARBE = { truhe: '#ffc53d', schrein: '#6fd3ff', engel: '#ff3b30', schlaf: '#ff5a72', sarg: '#d07bff', feuer: '#ff8a2b', eis: '#5fd0ff', blitz: '#a98bff', wasser: '#2fd6b0', licht: '#ffe14d', klinge: '#b9c9ee', gabe: '#ffcf45' };
  const zacken = Array.from({ length: 20 }, (_, i) => { const r = i % 2 ? 18 : 27, a = i * Math.PI / 10 - Math.PI / 2; return (28 + Math.cos(a) * r).toFixed(1) + ' ' + (28 + Math.sin(a) * r).toFixed(1); }).join('L');
  const RANDFORM = {
    truhe: ['M8 8H48V48H8Z', '<path d="M14 25Q14 15 24 15H32Q42 15 42 25Z M14 29H42V42H14Z"/><path d="M25 25H31V34H25Z" fill="#fff3b8"/>'],
    schrein: ['M11 29H45L42 37H39V44H45L49 53H7L11 44H17V37H14Z', '<circle cx="28" cy="17" r="14" fill="#6fd3ff" stroke-width="4.5"/><path d="M28 6L32.5 12.5L39 17L32.5 21.5L28 28L23.5 21.5L17 17L23.5 12.5Z" fill="#fff"/>', '#c9d5f0'],
    fenster: ['M10 54V26Q12 10 28 1Q44 10 46 26V54Z', '<path d="M28 3V53M12 27H44M12 41H44M28 14L14 27M28 14L42 27" fill="none" stroke-width="4"/>'],
    sarg: ['M20 2H36L47 17L39 54H17L9 17Z', '<path d="M28 14L32 19L41 16L38 25L33 24L28 32L23 24L18 25L15 16L24 19Z"/>'],
    engel: ['M' + zacken + 'Z', '<path d="M16 22L26 27Q24 34 18 31Z M40 22L30 27Q32 34 38 31Z M20 38H36L32 42H24Z"/>']
  };
  const randzeichen = (art, farbe) => { const [form, bild, eigen] = RANDFORM[art]; return huelle(56, 56, `<g stroke-linejoin="round" stroke="${BLEI}" stroke-width="0" fill="${BLEI}"><path d="${form}" stroke-width="5" fill="${farbe || eigen || RANDFARBE[art]}"/>${bild}</g>`); };

  G.Grafik = {
    randzeichen, RANDFARBE,
    BLEI, FIGUREN, KLEIN, ORTE, WIRKUNG, ZEICHEN, FARBEN, ROSETTE, ton, glas, kranz, huelle,
    // Figuren mit etwas Rand, damit keine Kontur abgeschnitten wird
    masse: n => [FIGUREN[n][0] + 8, FIGUREN[n][1] + 8],
    figur: n => huelle(FIGUREN[n][0] + 8, FIGUREN[n][1] + 8, FIGUREN[n][2](), '-4 -4 ' + (FIGUREN[n][0] + 8) + ' ' + (FIGUREN[n][1] + 8)),
    buch: () => huelle(64, 64, BUCH()),
    wirkung: n => huelle(WIRKUNG[n][0], WIRKUNG[n][1], WIRKUNG[n][2]()),
    klein: n => huelle(32, 32, KLEIN[n]()),
    truhenteil: n => huelle(60, 54, TRUHENTEIL[n](), '-4 -4 60 54'),
    ort: n => huelle(ORTE[n][0] + 8, ORTE[n][1] + 8, ORTE[n][2](), '-4 -4 ' + (ORTE[n][0] + 8) + ' ' + (ORTE[n][1] + 8)),
    medaillon: (id, element, matt, prunk) => huelle(72, 72, medaillon(id, element, matt, prunk)),
    grossfenster, grossort, fensterzeichen: () => huelle(34, 34, fensterzeichen(), '-31 -3 162 162'),
    levelfenster: (felder, matt) => huelle(400, 400, levelfenster(felder, matt)), rubin: () => huelle(20, 20, glas([['#ff3b57', '10,1 18,10 10,10'], ['#ff8a9c', '10,1 2,10 10,10'], ['#b3123f', '18,10 10,19 10,10'], ['#e0284a', '2,10 10,19 10,10']], 3, 1)),
    phasenrand, rosette: felder => huelle(ROSETTE.breite, ROSETTE.breite, rosette(felder)),
    titel: (b, h) => huelle(b, h, titel(b, h)),
    symbol: () => huelle(512, 512, symbol()),
    ruinenfenster: (art, ganz) => huelle(RUINE[0], RUINE[1], ruinenfenster(art, ganz)), RUINE
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
