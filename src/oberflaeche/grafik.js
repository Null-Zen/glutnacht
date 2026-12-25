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

  // ---------- Ausrüstung, 64 × 64 ----------
  const DINGE = {
    stab: () => glas([['#a8642a', '9,63 3,58 36,23 41,28'], ['#ffcf45', '15,57 9,52 13,47.5 19,52.5']], 5) + glas([['#2fb8a0', '34,31 20,24 33,19'], ['#1c8f80', '37,32 45,45 48,31']], 4, 1.5) +
      glas([['#ffe08a', '52,-2 35,13 48,17'], ['#ffb52e', '52,-2 65,13 48,17'], ['#ff6a1f', '35,13 48,17 40,31'], ['#d93a10', '65,13 48,17 40,31']], 5),
    dolch: () => glas([['#d8f3ff', '32,2 32,38 25,36 24,14'], ['#8fc6e8', '32,2 40,14 39,36 32,38']], 5) + glas([['#ffcf45', '16,36 48,36 45,43 19,43'], ['#a3234e', '28,43 36,43 35,55 29,55'], ['#ffcf45', '32,53 37,57.5 32,62 27,57.5']], 5),
    kugel: () => glas(kranz(32, 27, 9, 22, 7, ['#6b5cf0', '#8f7bff', '#4b3fd0', '#a99bff'], 0.3).concat([['#e6dcff', 'M32 18a9 9 0 1 0 .01 0Z']]), 5) +
      glas([['#ffcf45', '14,48 50,48 46,55 18,55'], ['#c98a1f', '18,55 46,55 52,62 12,62']], 5),
    krone: () => glas([['#ffcf45', '10,46 5,18 20,31'], ['#ffe08a', '10,46 20,31 32,8 32,45'], ['#f0a92c', '54,46 44,31 32,8 32,45'], ['#d98a1b', '54,46 59,18 44,31'], ['#ffcf45', '9,46 32,44 55,46 53,56 32,54 11,56']], 5) +
      glas([['#ff3b57', '32,24 37,32 32,40 27,32'], ['#3fc7ff', '16,49 20,50.5 16,53 13,50.5'], ['#3fc7ff', '48,49 51,50.5 48,53 44,50.5']], 2, 1.3),
    robe: () => glas(spiegeln([['#b13fd6', '32,12 32,34 21,34 19,14 25,7'], ['#7a2ba8', '19,14 21,30 13,42 4,36 11,18'], ['#d766f2', '32,34 32,60 11,60 21,34']], 64)) + glas([['#ffcf45', '20,32 44,32 45,37 19,37'], ['#ffcf45', '32,12 25,7 39,7']], 2, 1.5),
    stiefel: () => glas([['#d9692b', '18,6 36,6 35,24 19,24'], ['#a8431a', '19,24 35,24 36,40 18,44'], ['#e88a3f', '18,44 36,40 52,48 54,56 18,56'], ['#5b2a16', '16,56 55,56 55,61 16,61']], 5) + glas([['#ffcf45', '16,4 38,4 37,11 17,11']], 3, 1.5),
    ring: () => glas(kranz(32, 41, 11, 19, 8, ['#ffcf45', '#f0a92c', '#ffe08a', '#d98a1b'], 0.2), 5) + glas([['#7dffcf', '32,3 22,12 32,16'], ['#2fd6a0', '32,3 42,12 32,16'], ['#17a67a', '22,12 32,16 32,27'], ['#0d7d5c', '42,12 32,16 32,27']], 5),
    amulett: () => linie('M12 4Q14 28 32 30Q50 28 52 4', 6) + '<path d="M12 4Q14 28 32 30Q50 28 52 4" fill="none" stroke="#ffcf45" stroke-width="2.4" stroke-dasharray="3 2.2"/>' +
      glas(kranz(32, 44, 7, 16, 8, ['#ff3b57', '#ff7a8c', '#c8163a', '#ff5a72'], 0.39).concat([['#ffe9b0', 'M32 37a7 7 0 1 0 .01 0Z']]), 5)
  };

  Object.assign(DINGE, {
    rute: () => glas([['#e9dcc0', '10,60 6,55 34,24 39,29'], ['#a8987a', '16,54 11.5,49 17,43 22,47.5'], ['#a8987a', '27,41 22.5,37 27.5,31 32,36']], 5) +
      glas([['#d8f3ff', '46,2 42,14 50,16'], ['#8fe4ff', '61,13 50,16 53,24'], ['#6fb8ff', '42,14 50,16 40,30'], ['#5b8cf0', '50,16 53,24 40,30'], ['#fff6c9', '46,2 61,13 50,16']], 5),
    buch: () => glas([['#1c7a6a', '10,10 44,5 44,52 10,57'], ['#f3e6c8', '44,5 54,10 54,55 44,52'], ['#125a4e', '10,57 44,52 54,55 20,61']], 5) + glas([['#ffcf45', '27,18 36,29 27,42 18,31'], ['#ff5a72', '27,25 31,30 27,36 23,31']], 2.5, 1.4),
    schild: () => glas(spiegeln([['#3f8fd6', '32,4 32,30 9,30 8,10'], ['#2563ad', '9,30 32,30 32,61 15,47']], 64)) + glas([['#ffcf45', '32,17 43,30 32,45 21,30'], ['#ffe9b0', '32,24 37,30 32,37 27,30']], 3, 1.5),
    kapuze: () => glas(spiegeln([['#3fae6c', '32,3 32,16 20,24 15,42 7,30 14,12'], ['#2a8152', '7,30 15,42 20,52 10,60 3,50'], ['#58c684', '20,52 32,58 32,63 10,60']], 64)) + '<path d="M32 17L44 25L48 42L43 51L32 57L21 51L16 42L20 25Z" fill="' + BLEI + '"/>',
    reif: () => glas([['#cfd8ea', '4,36 12,22 20,30 14,44'], ['#eef3ff', '20,30 32,24 32,40 14,44'], ['#aab6d0', '44,30 32,24 32,40 50,44'], ['#8c99b6', '60,36 52,22 44,30 50,44']], 5) + glas([['#7de0ff', '32,8 24,24 32,28'], ['#3fa9f0', '32,8 40,24 32,28'], ['#2b7fd0', '24,24 32,28 32,46'], ['#1d5fae', '40,24 32,28 32,46']], 4, 1.5),
    harnisch: () => glas(spiegeln([['#7f93b8', '26,8 32,14 32,28 18,28 14,14'], ['#c0cbe0', '14,14 18,28 6,30 3,18'], ['#5f7299', '18,28 32,28 32,43 17,43'], ['#8fa2c6', '17,43 32,43 32,60 13,57']], 64)) + glas([['#ff5a72', '32,20 37,26 32,33 27,26']], 3, 1.4),
    handschuhe: () => glas([['#c98a4a', '16,34 14,12 21,10 25,26'], ['#e0a663', '25,26 23,5 31,4 33,25'], ['#c98a4a', '33,25 34,7 41,9 41,28'], ['#e0a663', '41,30 48,18 55,22 45,42'], ['#b0733a', '16,34 25,26 41,28 45,42 40,48 18,48']], 5) + glas([['#7a2ba8', '15,47 43,47 46,60 12,60'], ['#ffcf45', '15,47 43,47 44,51.5 14,51.5']], 4, 1.5),
    guertel: () => glas([['#8a4a22', '2,24 20,28 20,44 3,41'], ['#a8642a', '20,28 44,28 44,44 20,44'], ['#7a3f1c', '44,28 62,24 61,41 44,44']], 5) + glas([['#ffcf45', '22,20 42,20 42,26 22,26'], ['#f0a92c', '36,26 42,26 42,46 36,46'], ['#ffe08a', '22,26 28,26 28,46 22,46'], ['#d98a1b', '22,46 42,46 42,52 22,52'], ['#3fc7ff', '32,29 36,36 32,43 28,36']], 4, 1.4)
  });

  // ---------- Kleines am Boden, 32 × 32 ----------
  const KLEIN = {
    glut: () => glas([['#ffe08a', '16,5 9,16 16,18'], ['#ff9a2b', '16,5 23,16 16,18'], ['#ff6a1f', '9,16 16,18 16,28'], ['#d93a10', '23,16 16,18 16,28']], 3.4, 1.3),
    gold: () => glas(kranz(16, 16, 4, 9, 6, ['#ffcf45', '#f0a92c', '#ffe08a'], 0).concat([['#fff0bd', 'M16 12a4 4 0 1 0 .01 0Z']]), 3.4, 1.2),
    trank: () => glas([['#cfe9ef', '13,4 19,4 19,11 13,11'], ['#ff3b57', '13,11 16,11 16,29 7,25 8,17'], ['#b3123f', '16,11 19,11 24,17 25,25 16,29']], 3.4, 1.3),
    funke: () => glas([['#fff3b8', '27,16 17,10 15,16'], ['#ffc53d', '27,16 17,22 15,16'], ['#ff7a1c', '17,10 3,14 15,16'], ['#e8480f', '17,22 3,18 15,16']], 2.6, 1),
    dorn: () => glas([['#f2fdff', '30,16 12,11 10,16'], ['#8fe4ff', '30,16 12,21 10,16'], ['#4fb8f0', '12,11 2,16 10,16'], ['#2c8bd0', '12,21 2,16 10,16']], 2.6, 1)
  };

  Object.assign(KLEIN, {
    sog: () => glas(kranz(16, 16, 5, 13, 8, ['#7dffcf', '#2fd6a0', '#b9ffe6', '#17a67a'], 0.2).concat([['#fff', 'M16 11a5 5 0 1 0 .01 0Z']]), 3.4, 1.2),
    splitter: () => glas([['#fff6d0', '17,1 24,9 17,14'], ['#ffb52e', '17,1 9,8 17,14'], ['#ff7a1c', '9,8 6,19 17,14'], ['#8fe4ff', '24,9 26,18 17,14'], ['#3b9fdd', '26,18 19,31 17,14'], ['#8a63e0', '6,19 19,31 17,14']], 3, 1.2),
    dornfeind: () => glas([['#ff86ba', '29,16 15,10 13,16'], ['#d93a84', '29,16 15,22 13,16'], ['#2fc4a2', '15,10 4,16 13,16'], ['#17806f', '15,22 4,16 13,16']], 3, 1.1),
    kugel: () => glas(kranz(16, 16, 5, 12, 7, ['#8f7bff', '#c9b8ff', '#6b5cf0'], 0.4).concat([['#fffbe0', 'M16 11a5 5 0 1 0 .01 0Z']]), 3, 1.2),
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

  // ---------- Zauber, 48 × 48 ----------
  const flamme = (x, y, k, a, b, c) => [[a, `${x},${y - 14 * k} ${x - 9 * k},${y} ${x},${y + 2 * k}`], [b, `${x},${y - 14 * k} ${x + 9 * k},${y} ${x},${y + 2 * k}`], [c, `${x - 9 * k},${y} ${x},${y + 2 * k} ${x + 9 * k},${y} ${x},${y + 11 * k}`]];
  const blitz = (x, y, k) => [['#fff6c9', `${x + 3 * k},${y - 17 * k} ${x - 9 * k},${y + 2 * k} ${x},${y + 2 * k}`], ['#ffd84a', `${x + 3 * k},${y - 17 * k} ${x + 1 * k},${y - 4 * k} ${x + 9 * k},${y - 4 * k} ${x},${y + 2 * k}`], ['#b48cf5', `${x},${y + 2 * k} ${x + 9 * k},${y - 4 * k} ${x - 5 * k},${y + 18 * k}`]];
  const herz = (a, b, c, d) => glas([[a, '24,14 17,7 7,11 6,21 24,24'], [b, '24,14 31,7 41,11 42,21 24,24'], [c, '6,21 24,24 24,42'], [d, '42,21 24,24 24,42']], 4.5, 1.6);
  const splitter = (x, y, k) => [['#f2fdff', `${x},${y - 12 * k} ${x - 5 * k},${y} ${x},${y + 2 * k}`], ['#8fe4ff', `${x},${y - 12 * k} ${x + 5 * k},${y} ${x},${y + 2 * k}`], ['#4fb8f0', `${x - 5 * k},${y} ${x},${y + 2 * k} ${x + 5 * k},${y} ${x},${y + 10 * k}`]];
  const ZEICHEN = {
    funken: () => glas(flamme(30, 22, 1.05, '#ffe08a', '#ffb52e', '#ff6a1f'), 4.5, 1.5) + glas(flamme(13, 34, 0.6, '#ffe08a', '#ff9a2b', '#e8480f'), 3.5, 1.2),
    irrlicht: () => '<circle cx="24" cy="25" r="15" fill="none" stroke="#ff9a2b" stroke-width="2" stroke-dasharray="4 4"/>' + glas(flamme(24, 11, 0.62, '#ffe08a', '#ff9a2b', '#e8480f'), 3.5, 1.2) + glas(flamme(10, 34, 0.62, '#ffe08a', '#ff9a2b', '#e8480f'), 3.5, 1.2) + glas(flamme(38, 34, 0.62, '#ffe08a', '#ff9a2b', '#e8480f'), 3.5, 1.2),
    zunder: () => glas([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * 6.283, p = (r, w) => (24 + Math.cos(w) * r).toFixed(1) + ',' + (24 + Math.sin(w) * r).toFixed(1); return [i % 2 ? '#ffc53d' : '#ff6a1f', p(5, a - 0.39) + ' ' + p(i % 2 ? 15 : 20, a) + ' ' + p(5, a + 0.39) + ' 24,24']; }), 4.5, 1.4),
    glutspur: () => glas(flamme(12, 28, 0.75, '#ffe08a', '#ffb52e', '#ff6a1f'), 4, 1.3) + glas(flamme(36, 28, 0.75, '#ffe08a', '#ffb52e', '#ff6a1f'), 4, 1.3) + glas(flamme(24, 25, 1.05, '#fff3b8', '#ffc53d', '#ff7a1c'), 4, 1.4) + glas([['#a83210', '4,37 44,37 40,43 8,43']], 3, 1.2),
    sternenfall: () => glas([['#a83210', '8,5 14,4 27,22 22,27'], ['#d93a10', '4,14 9,10 22,27 17,29']], 3.5, 1.3) + '<g transform="translate(13 14) scale(1.05)">' + KLEIN.stern() + '</g>',
    '*zauber': () => herz('#ffb52e', '#ff8a2b', '#ff5a1a', '#c92f10'),
    eisdorn: () => '<g transform="rotate(-45 24 24)">' + glas([['#f2fdff', '46,24 18,16 14,24'], ['#8fe4ff', '46,24 18,32 14,24'], ['#4fb8f0', '18,16 3,24 14,24'], ['#2c8bd0', '18,32 3,24 14,24']], 4.5, 1.6) + '</g>',
    frostring: () => glas(kranz(24, 24, 11, 19, 10, ['#d9f7ff', '#8fe4ff', '#4fb8f0'], 0.1), 4.5, 1.6),
    reifmantel: () => glas([['#8fe4ff', '24,5 24,43 8,40 12,14'], ['#4fb8f0', '24,5 36,14 40,40 24,43']], 4.5) + glas([['#f2fdff', '12,13 24,5 36,13 31,19 24,14 17,19']], 3, 1.4) + glas(splitter(24, 29, 0.6), 2, 1),
    hagel: () => glas([['#dcecff', '5,20 13,9 24,7 24,22 7,24'], ['#a9c6ea', '24,7 35,9 43,20 40,24 24,22']], 4.5) + glas(splitter(13, 34, 0.55), 3, 1.1) + glas(splitter(24, 38, 0.6), 3, 1.1) + glas(splitter(35, 34, 0.55), 3, 1.1),
    eisspiegel: () => glas([['#f2fdff', '24,3 24,24 8,18'], ['#a9e8ff', '24,3 40,18 24,24'], ['#6cc9f5', '8,18 24,24 24,45'], ['#3b9fdd', '40,18 24,24 24,45']], 5) + '<path d="M17 16l5-7" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
    zuckblitz: () => glas(blitz(24, 24, 1.15), 5, 1.6),
    springfunke: () => '<path d="M9 34L19 14L29 32L40 13" fill="none" stroke="' + BLEI + '" stroke-width="8" stroke-linejoin="round"/><path d="M9 34L19 14L29 32L40 13" fill="none" stroke="#b48cf5" stroke-width="4" stroke-linejoin="round"/>' + [[9, 34], [19, 14], [29, 32], [40, 13]].map(([x, y]) => glas([['#ffe14d', `${x},${y - 5.5} ${x + 5.5},${y} ${x},${y + 5.5} ${x - 5.5},${y}`]], 3, 1)).join(''),
    sturmkugel: () => glas(kranz(24, 24, 7, 17, 9, ['#8f7bff', '#c9b8ff', '#6b5cf0'], 0.4).concat([['#fff6c9', 'M24 17a7 7 0 1 0 .01 0Z']]), 4.5, 1.5),
    donner: () => glas([['#a99bd6', '4,17 13,6 24,4 24,18'], ['#7d6cb8', '24,4 35,6 44,17 24,18']], 4.5) + glas(blitz(24, 29, 0.9), 4, 1.4),
    jagdlichter: () => '<path d="M5 40Q8 17 30 12" fill="none" stroke="#ff9a2b" stroke-width="2.4" stroke-dasharray="4 4"/><path d="M14 44Q22 30 38 32" fill="none" stroke="#ff9a2b" stroke-width="2.4" stroke-dasharray="4 4"/><g transform="translate(20 -3) rotate(18 16 16) scale(.86)">' + KLEIN.funke() + '</g><g transform="translate(24 18) rotate(8 16 16) scale(.72)">' + KLEIN.funke() + '</g>',
    eislanze: () => '<g transform="rotate(-45 24 24)">' + glas([['#f2fdff', '52,24 26,17 22,24'], ['#8fe4ff', '52,24 26,31 22,24'], ['#6cc9f5', '26,17 -5,22 -5,24 22,24'], ['#2c8bd0', '26,31 -5,26 -5,24 22,24']], 4.5, 1.5) + glas([['#d9f7ff', '17,24 9,11 12,24'], ['#4fb8f0', '17,24 9,37 12,24']], 3, 1.2) + '</g>',
    gewitterkrone: () => glas([['#c9b8ff', '8,42 5,22 17,31'], ['#8f7bff', '8,42 17,31 24,18 24,42'], ['#6b5cf0', '40,42 31,31 24,18 24,42'], ['#5a45d0', '40,42 43,22 31,31']], 4.5, 1.5) + glas(kranz(24, 10, 3, 7, 6, ['#fff6c9', '#ffd84a', '#c9b8ff'], 0.3), 3, 1),
    wirbelsturm: () => glas([['#e2d8ff', 'M6 8Q24 1 42 8Q43 15 24 16Q5 15 6 8Z'], ['#a99bff', 'M10 18Q25 23 39 17Q38 26 24 26Q12 25 10 18Z'], ['#7d6cf0', 'M15 28Q25 32 34 27Q33 35 25 35Q17 34 15 28Z'], ['#5a45d0', 'M20 37Q26 39 30 36Q29 43 22 46Q24 41 20 37Z']], 4, 1.5),
    // Ein Weg, den die Zauberin noch nicht entdeckt hat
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
    fund: () => glas([['#7dffcf', 'M24 24Q9 22 8 13Q10 6 17 8Q24 11 24 24Z'], ['#2fd6a0', 'M24 24Q26 9 35 8Q42 10 40 17Q37 24 24 24Z'], ['#17a67a', 'M24 24Q39 26 40 35Q38 42 31 40Q24 37 24 24Z'], ['#2fae83', 'M24 24Q22 39 13 40Q6 38 8 31Q11 24 24 24Z']], 4.5, 1.6) + '<circle cx="24" cy="24" r="4" fill="#ffcf45" stroke="' + BLEI + '" stroke-width="1.8"/>',
    sammeln: () => glas(kranz(24, 24, 14, 21, 10, ['#2fd6a0', '#7dffcf', '#17a67a'], 0.2), 4, 1.5) + glas(flamme(24, 26, 0.68, '#ffe08a', '#ff9a2b', '#e8480f'), 3, 1.2),
    erfahrung: () => glas([['#3fb6a8', '5,27 24,32 24,44 5,38'], ['#24807a', '43,27 24,32 24,44 43,38']], 4.5, 1.6) + glas(flamme(24, 18, 0.95, '#ffe08a', '#ffb52e', '#ff6a1f'), 3.5, 1.3),
    schonfrist: () => glas([['#e8efff', 'M24 3Q9 9 6 43L17 38Q15 20 24 12Z'], ['#a9b9ff', 'M24 3Q39 9 42 43L31 38Q33 20 24 12Z']], 4.5, 1.6) + glas([['#ff8a9c', '24,17 31,26 24,26'], ['#ff3b57', '24,17 17,26 24,26'], ['#c21f45', '17,26 31,26 24,38']], 3, 1.2),
    wiederkehr: () => glas([['#ffcf45', '22,34 3,9 5,26 13,37'], ['#f0a92c', '22,34 13,37 19,44'], ['#ffcf45', '26,34 45,9 43,26 35,37'], ['#f0a92c', '26,34 35,37 29,44']], 4.5, 1.6) + glas(flamme(24, 23, 0.9, '#fff3b8', '#ff9a2b', '#e8480f'), 3.5, 1.3),
    flug: () => glas([['#fff3b8', '45,5 17,18 26,23'], ['#ffb52e', '45,5 26,23 31,32']], 4.5, 1.6) + glas([['#7de0ff', '20,25 24,28 6,43 4,40'], ['#d9f7ff', '12,21 16,23 4,31 3,28'], ['#2c8bd0', '27,33 29,37 18,45 16,43']], 3.2, 1.2),
    geschosse: () => glas([['#ffcf45', '9,10 15,20 11,34 4,22'], ['#ff7a1c', '39,10 44,22 37,34 33,20'], ['#fff3b8', '24,3 31,17 24,30'], ['#ffc53d', '24,3 24,30 17,17']], 4.5, 1.6) + glas([['#c9762f', 'M11 37Q24 31 37 37Q35 45 24 45Q13 45 11 37Z']], 4, 1.5),
    gold: () => glas([['#c9762f', 'M6 32Q24 25 42 32L41 39Q24 47 7 39Z'], ['#f0a92c', 'M8 23Q24 16 40 23L39 30Q24 37 9 30Z'], ['#ffcf45', 'M10 14Q24 3 38 14Q38 21 24 24Q10 21 10 14Z']], 4.2, 1.6) + glas([['#fff3b8', '24,9 29,14 24,19 19,14']], 2, 1),
    fluch: () => glas([['#e9dff2', 'M24 5Q42 6 41 22Q41 30 34 32L33 41H24Z'], ['#b9a5d0', 'M24 5Q6 6 7 22Q7 30 14 32L15 41H24Z']], 4.5, 1.6) + glas([['#ff3b57', '12,20 21,23 18,29 13,27'], ['#ff3b57', '36,20 27,23 30,29 35,27']], 2.6, 1.1) + glas([['#141826', '24,28 27,34 21,34']], 1.5, 0.6) + '<path d="M20 36v5M24 36v5M28 36v5" stroke="' + BLEI + '" stroke-width="1.6"/>',
    mischen: () => glas([['#8f7bff', '5,13 21,5 32,33 16,41'], ['#5a45d0', '9,16 19,11 27,30 17,35']], 4, 1.5) + glas([['#fff3b8', '23,9 41,14 34,42 16,37'], ['#ffc53d', '26,15 36,18 31,36 21,33']], 4, 1.5) + glas([['#e8480f', '28.5,20 32,26 28.5,31 25,25']], 2, 1),
    '*heilung': () => '<g transform="translate(3 2) scale(1.32)">' + KLEIN.trank() + '</g>',
    '*gold': () => '<g transform="translate(3 3) scale(1.32)">' + KLEIN.gold() + '</g>',
    '*sog': () => '<g transform="translate(3 3) scale(1.32)">' + KLEIN.sog() + '</g>'
  };
  const ASTFARBEN = { glut: ['#a8300f', '#d9581f', '#8a240b'], frost: ['#1f6fa8', '#3b9fdd', '#17557f'], sturm: ['#5d3bb0', '#8a63e0', '#472a8c'] };
  // Medaillon: Zauberzeichen in einem Kranz aus Scheiben in der Farbe des Astes
  const medaillon = (id, ast, matt) => {
    const f = ASTFARBEN[ast] || ['#8a6a1f', '#c9992e', '#6b5015'];
    return '<g' + (matt ? ' opacity=".5"' : '') + '><circle cx="36" cy="36" r="27" fill="#141826"/>' + glas(kranz(36, 36, 26, 33, 12, matt ? ['#2c3140', '#3a4152', '#262a37'] : f, 0.26), 4, 1.5) + '<g transform="translate(9.6 9.6) scale(1.1)">' + ZEICHEN[id]() + '</g></g>';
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

  // ---------- Fenster hinter den Beutestücken ----------
  // Je seltener, desto mehr Strahlen. farben: Scheiben, leuchten: Farbe des Scheins
  const FENSTER = [
    { n: 3, farben: ['#2c3140', '#343a4b', '#262a37'], rahmen: '#5b6377', leuchten: null },
    { n: 6, farben: ['#0f4f63', '#12617a', '#0c4152'], rahmen: '#35c3e0', leuchten: '#1fa6c9' },
    { n: 10, farben: ['#4a2596', '#6233bd', '#3b1c7c', '#7440d6'], rahmen: '#b78cff', leuchten: '#8a4dff' },
    { n: 16, farben: ['#c21f45', '#f08a24', '#a01238', '#ffc23a'], rahmen: '#ffe08a', leuchten: '#ff8a2b' }
  ];
  const BOGEN = 'M5 75V32Q5 11 32 3Q59 11 59 32V75Z';
  function fenster(guete, ding) {
    const F = FENSTER[guete], strahlen = [], p = a => (32 + Math.cos(a) * 80).toFixed(1) + ',' + (43 + Math.sin(a) * 80).toFixed(1);
    for (let i = 0; i < F.n; i++) strahlen.push([F.farben[i % F.farben.length], '32,43 ' + p(i / F.n * 6.2832 - 1.2) + ' ' + p((i + 1) / F.n * 6.2832 - 1.2)]);
    let punkte = '';
    for (let i = 0; i < guete; i++) { const x = 32 + (i - (guete - 1) / 2) * 9; punkte += '<path d="M' + x + ' 68.5l3.6 3.6-3.6 3.6-3.6-3.6z" fill="' + F.rahmen + '" stroke="' + BLEI + '" stroke-width="1.4"/>'; }
    return '<clipPath id="b"><path d="' + BOGEN + '"/></clipPath><g clip-path="url(#b)">' + glas(strahlen, 1, 1.5) +
      '<circle cx="32" cy="40" r="30" fill="url(#d)"/></g><path d="' + BOGEN + '" fill="none" stroke="' + BLEI + '" stroke-width="5.5"/><path d="' + BOGEN + '" fill="none" stroke="' + F.rahmen + '" stroke-width="2"/>' +
      (ding ? '<g transform="translate(9 17) scale(.72)">' + DINGE[ding]() + '</g>' : '') + punkte;
  }
  // Hohes Fenster der Ruine, 100 × 156: zerbrochen mit ein paar Scheiben am Rand oder ganz und leuchtend.
  // art: glut | frost | sturm | gabe (birgt Beute)
  const RUINE = [100, 156], RUINENBOGEN = 'M18 142V60Q20 28 50 12Q80 28 82 60V142Z', RUINENFARBEN = Object.assign({ gabe: ['#c9762f', '#ffcf45', '#8a4818'] }, ASTFARBEN);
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
  // Der Zauberbaum als rundes Kirchenfenster: innen die sechs Grundzauber, außen je zwei Wege.
  // felder: je Grundzauber { ast, an, wege: [an, an] }. Was offen oder wach ist, leuchtet. Maße siehe ROSETTE
  const ROSETTE = { breite: 396, mitte: 198, innen: 84, aussen: 162, r: [40, 122, 194] };
  function rosette(felder) {
    const { mitte: M, r } = ROSETTE, l = [], T = Math.PI / 180;
    const p = (q, a) => (M + Math.cos(a * T) * q).toFixed(2) + ' ' + (M + Math.sin(a * T) * q).toFixed(2);
    const scheibe = (farbe, a0, a1, r0, r1) => l.push([farbe, 'M' + p(r0, a0) + 'L' + p(r1, a0) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + p(r1, a1) + 'L' + p(r0, a1) + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + p(r0, a0) + 'Z']);
    felder.forEach((f, i) => {
      const a = i * 60 - 150, [f0, f1, f2] = ASTFARBEN[f.ast], aus = ['#1b2132', '#161b2a', '#1e2437'];
      for (let k = 0; k < 2; k++) scheibe(f.an ? [f1, f0][k] : aus[k], a + k * 30, a + k * 30 + 30, r[0], r[1]);
      for (let k = 0; k < 4; k++) scheibe(f.wege[k >> 1] ? [f0, f2, f0, f2][k] : aus[(k + i) % 3], a + k * 15, a + k * 15 + 15, r[1], r[2]);
    });
    const speichen = felder.map((f, i) => '<path d="M' + p(r[0], i * 60 - 150) + 'L' + p(r[2], i * 60 - 150) + '" stroke="' + BLEI + '" stroke-width="7"/>').join('');
    return glas(l, 4, 2) + '<circle cx="' + M + '" cy="' + M + '" r="' + r[1] + '" fill="none" stroke="' + BLEI + '" stroke-width="5"/>' + speichen +
      '<circle cx="' + M + '" cy="' + M + '" r="' + (r[2] + 1) + '" fill="none" stroke="#c9992e" stroke-width="2"/>' +
      glas(kranz(M, M, 24, 40, 12, ['#ffc53d', '#ff7a1c', '#ffe08a', '#ff9a2b'], 0), 6, 1.6) + '<circle cx="' + M + '" cy="' + M + '" r="24" fill="#141826"/><g transform="translate(' + (M - 19) + ' ' + (M - 19) + ') scale(.8)">' + ZEICHEN['*zauber']() + '</g>';
  }
  // Dunkelt die Mitte des Fensters ab, damit sich das Stück abhebt
  const DUNKEL = '<radialGradient id="d"><stop offset="0" stop-color="#08070d" stop-opacity=".72"/><stop offset=".6" stop-color="#08070d" stop-opacity=".42"/><stop offset="1" stop-color="#08070d" stop-opacity="0"/></radialGradient>';

  const huelle = (b, h, inhalt, zug) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + b + '" height="' + h + '" viewBox="' + (zug || '0 0 ' + b + ' ' + h) + '"><defs>' + LICHT + DUNKEL + '</defs>' + inhalt + '</svg>';

  G.Grafik = {
    BLEI, FIGUREN, DINGE, KLEIN, ORTE, ZEICHEN, ASTFARBEN, FENSTER, ROSETTE, ton, glas, kranz, huelle,
    // Figuren mit etwas Rand, damit keine Kontur abgeschnitten wird
    masse: n => [FIGUREN[n][0] + 8, FIGUREN[n][1] + 8],
    figur: n => huelle(FIGUREN[n][0] + 8, FIGUREN[n][1] + 8, FIGUREN[n][2](), '-4 -4 ' + (FIGUREN[n][0] + 8) + ' ' + (FIGUREN[n][1] + 8)),
    ding: n => huelle(64, 64, DINGE[n]()),
    klein: n => huelle(32, 32, KLEIN[n]()),
    ort: n => huelle(ORTE[n][0] + 8, ORTE[n][1] + 8, ORTE[n][2](), '-4 -4 ' + (ORTE[n][0] + 8) + ' ' + (ORTE[n][1] + 8)),
    medaillon: (id, ast, matt) => huelle(72, 72, medaillon(id, ast, matt)),
    rosette: felder => huelle(ROSETTE.breite, ROSETTE.breite, rosette(felder)),
    titel: (b, h) => huelle(b, h, titel(b, h)),
    symbol: () => huelle(512, 512, symbol()),
    fenster: (guete, ding) => huelle(64, 80, fenster(guete, ding)),
    ruinenfenster: (art, ganz) => huelle(RUINE[0], RUINE[1], ruinenfenster(art, ganz)), RUINE
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
