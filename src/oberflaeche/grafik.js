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
      glas([['#ffd34a', '64,1 57,11 64,13'], ['#ff8a1f', '64,1 71,11 64,13'], ['#ff5a1a', '57,11 64,13 64,22'], ['#d93a10', '71,11 64,13 64,22']], 4, 1.4)],

    moorling: [48, 48, () => glas(spiegeln([
      ['#5cc46e', '24,6 24,17 13,20 11,12 17,7'], ['#2f9a5c', '11,12 13,20 11,32 4,30 5,20'], ['#1f7a52', '4,30 11,32 12,43 5,44 1,38'],
      ['#3fb06a', '24,28 24,45 12,43 11,32 16,29'], ['#74d27a', '24,17 24,28 16,29 11,32 13,20']], 48)) +
      auge(18.5, 21.5, 3.3, '#ffe14d') + auge(29.5, 21.5, 3.3, '#ffe14d') + linie('M18 34l3-2 3 2.4 3-2.4 3 2', 2)],

    falter: [52, 42, () => glas(spiegeln([
      ['#b48cf5', '25,18 7,3 2,10 5,21 16,23'], ['#7d55d6', '25,20 16,23 9,28 12,38 21,37 25,28']], 52)) +
      '<g>' + auge(11.5, 13, 2.6, '#ffc94a') + auge(40.5, 13, 2.6, '#ffc94a') + '</g>' +
      glas([['#f3e6ff', '26,8 29.5,14 28.5,30 26,37 23.5,30 22.5,14']], 3.5, 1.3) + linie('M25 9Q22 3 18 2M27 9Q30 3 34 2', 1.8) +
      '<circle cx="24.6" cy="14" r="1.1" fill="' + BLEI + '"/><circle cx="27.4" cy="14" r="1.1" fill="' + BLEI + '"/>'],

    wicht: [60, 66, () => glas([['#8d5524', '14,24 6,12 3,3 11,10 14,4 18,18'], ['#6b3d18', '46,24 53,13 58,5 50,11 46,3 42,18']], 5) +
      glas(spiegeln([
        ['#c98435', '30,24 30,40 18,38 13,26'], ['#9c5f26', '13,26 18,38 16,52 7,50 9,34'], ['#b2702c', '18,38 30,40 30,55 16,52'],
        ['#7a4519', '7,50 16,52 14,64 3,63'], ['#8d5524', '16,52 30,55 26,64 18,64']], 60)) +
      glas([['#f0c27a', '13,25 20,18 40,18 47,25 40,29 20,29']], 3, 1.6) + linie('M22 23.5q8 3.4 16 0', 1.3) +
      auge(22, 36, 3.4, '#5ff0ff') + auge(38, 36, 3.4, '#5ff0ff') + '<path d="M23 47l4-2.5 3 2 3-2 4 2.5-3 4h-8z" fill="' + BLEI + '"/>'],

    spucker: [52, 56, () => glas([['#1f9d8a', '24,34 28,34 30,50 22,50'], ['#2fc4a2', '23,48 6,42 3,51 14,55'], ['#17806f', '29,48 46,42 49,51 38,55']], 5) +
      glas([['#ff5fa2', '26,22 14,8 20,2 26,9'], ['#d93a84', '26,22 26,9 32,2 38,8'], ['#ff86ba', '26,22 14,8 5,14 9,25'], ['#c02a74', '26,22 38,8 47,14 43,25'],
        ['#e8458e', '26,22 9,25 10,35 22,38'], ['#a31f62', '26,22 43,25 42,35 30,38']], 5) +
      '<circle cx="26" cy="22" r="9.4" fill="' + BLEI + '"/>' + glas([['#ffe14d', '26,15 31,18 26,22'], ['#ffb52e', '31,18 32,24 26,22'], ['#ffe14d', '32,24 26,29 26,22'], ['#ffb52e', '26,29 20,24 26,22'], ['#ffe14d', '20,24 21,18 26,22'], ['#ffb52e', '21,18 26,15 26,22']], 1, 1.1) +
      '<circle cx="26" cy="22" r="2.6" fill="' + BLEI + '"/>'],

    hund: [74, 54, () => glas([
      ['#ff9a2b', '16,22 8,16 1,4 13,10 20,17'], ['#ff5a1a', '16,22 8,16 2,18 9,25'],
      ['#6d8dcb', '16,22 20,15 32,8 36,24 20,31'], ['#8fa9d6', '32,8 41,4 52,14 48,27 36,24'], ['#ff6a1f', '20,31 36,24 48,27 42,33 28,32'],
      ['#2f4a80', '15,25 23,31 17,38 19,50 11,50 9,38'], ['#3a5891', '24,31 32,32 28,40 30,50 23,50 21,40'],
      ['#2f4a80', '37,32 44,31 43,40 47,50 39,50 37,41'], ['#3a5891', '45,30 51,24 53,37 59,48 51,49 47,40'],
      ['#4a6aa8', '52,14 48,3 57,9'], ['#8fa9d6', '52,14 57,9 64,15 62,23 50,26'], ['#6d8dcb', '64,15 73,22 71,26 62,23'], ['#4a6aa8', '50,26 62,23 68,31 56,32']], 5) +
      auge(59, 16.5, 2.2, '#ff3b30') + '<path d="M61.5 24.5l1.6 3 1.6-2.4 1.6 3 1.6-1.6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>'],

    koenig: [132, 140, () => glas([['#d9b36a', '50,36 34,30 20,12 26,14 27,3 35,16 42,20 44,8 50,22 56,32'], ['#a9803d', '82,36 98,30 112,12 106,14 105,3 97,16 90,20 88,8 82,22 76,32']], 6, 2) +
      glas(spiegeln([
        ['#137d84', '66,72 66,100 44,104 36,84 48,70'], ['#0f656d', '36,84 44,104 40,130 20,132 16,106'], ['#1a9a98', '66,100 66,134 40,132 44,104'],
        ['#25b3a5', '48,70 36,84 16,88 14,72 28,62'], ['#0f656d', '14,72 16,88 14,110 4,112 2,90'], ['#7ccf6b', '4,112 14,110 16,122 8,128 1,122'],
        ['#1d8f86', '66,40 66,56 48,58 44,44 52,38'], ['#137d84', '44,44 48,58 46,70 36,62 37,50']], 132, 0.76), 7, 2.4) +
      glas([['#7ccf6b', '48,60 58,62 54,90 44,78'], ['#a6e07f', '58,62 66,64 66,104 54,90'], ['#6cbb5f', '74,62 66,64 66,104 78,90'], ['#4f9c4c', '84,60 74,62 78,90 88,78']], 4, 2) +
      glas([['#ffcf45', '46,40 42,22 53,31'], ['#ffe08a', '46,40 53,31 66,14 66,38'], ['#f0a92c', '86,40 79,31 66,14 66,38'], ['#d98a1b', '86,40 90,22 79,31'], ['#ffcf45', '45,40 66,37 87,40 86,47 66,44 46,47']], 4.5, 2) +
      glas([['#ff3b57', '66,24 70,31 66,37 62,31']], 2.5, 1.4) + auge(56.5, 53, 4, '#ff4a3d') + auge(75.5, 53, 4, '#ff4a3d') + linie('M50 47l11 4M82 47l-11 4', 2.6)]
  };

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
    dornfeind: () => glas([['#ff86ba', '29,16 15,10 13,16'], ['#d93a84', '29,16 15,22 13,16'], ['#2fc4a2', '15,10 4,16 13,16'], ['#17806f', '15,22 4,16 13,16']], 3, 1.1),
    kugel: () => glas(kranz(16, 16, 5, 12, 7, ['#8f7bff', '#c9b8ff', '#6b5cf0'], 0.4).concat([['#fffbe0', 'M16 11a5 5 0 1 0 .01 0Z']]), 3, 1.2),
    stern: () => glas([['#fff3b8', '16,2 20,12 16,16 12,12'], ['#ffc53d', '30,16 20,20 16,16 20,12'], ['#ff7a1c', '16,30 12,20 16,16 20,20'], ['#ffc53d', '2,16 12,12 16,16 12,20']], 3, 1.2)
  });

  // ---------- Orte und Bewuchs des Moors ----------
  const ORTE = {
    truhe: [52, 46, () => glas([['#c9762f', '5,20 8,8 26,5 26,20'], ['#a85a20', '26,5 44,8 47,20 26,20'], ['#b0662a', '5,22 26,22 26,42 7,41'], ['#8a4818', '26,22 47,22 45,41 26,42']], 5) +
      glas([['#ffcf45', '4,18 48,18 48,24 4,24'], ['#ffe08a', '20,15 32,15 32,31 26,35 20,31']], 3, 1.5) + glas([['#ff3b57', '26,18 30,23 26,29 22,23']], 1.5, 1.2)],
    schrein: [48, 72, () => glas([['#5b6b8f', '10,58 38,58 42,68 6,68'], ['#7f93b8', '14,30 34,30 36,58 12,58'], ['#93a7cc', '10,24 38,24 36,31 12,31']], 5) +
      glas(kranz(24, 14, 4, 11, 8, ['#7de0ff', '#ffcf45', '#b9f0ff', '#ff9a2b'], 0.39).concat([['#fff', 'M24 10a4 4 0 1 0 .01 0Z']]), 4, 1.3) + glas([['#7de0ff', '24,35 30,44 24,53 18,44']], 2, 1.3)],
    schilf: [40, 50, () => glas([['#1d3f3c', '12,48 9,20 13,14 16,48'], ['#234a42', '20,48 21,8 25,14 24,48'], ['#1a3835', '29,48 33,22 35,28 33,48'], ['#4a3524', '9,20 8,8 12,6 14,18'], ['#4a3524', '32,24 33,12 37,13 36,25']], 3.5, 1.2)],
    grabstein: [40, 44, () => glas([['#2b3346', '6,42 8,14 20,5 20,42'], ['#232a3b', '20,5 32,14 34,42 20,42']], 4) + linie('M20 15v14M14.5 20h11', 2.4)],
    pilz: [36, 32, () => glas([['#4b2440', '4,17 10,6 18,4 18,18'], ['#3a1c33', '32,17 26,6 18,4 18,18'], ['#3d3a4c', '14,18 22,18 23,30 13,30']], 3.5, 1.4)]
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
    glutherz: () => herz('#ffb52e', '#ff8a2b', '#ff5a1a', '#c92f10'),
    eisdorn: () => '<g transform="rotate(-45 24 24)">' + glas([['#f2fdff', '46,24 18,16 14,24'], ['#8fe4ff', '46,24 18,32 14,24'], ['#4fb8f0', '18,16 3,24 14,24'], ['#2c8bd0', '18,32 3,24 14,24']], 4.5, 1.6) + '</g>',
    frostring: () => glas(kranz(24, 24, 11, 19, 10, ['#d9f7ff', '#8fe4ff', '#4fb8f0'], 0.1), 4.5, 1.6),
    reifmantel: () => glas([['#8fe4ff', '24,5 24,43 8,40 12,14'], ['#4fb8f0', '24,5 36,14 40,40 24,43']], 4.5) + glas([['#f2fdff', '12,13 24,5 36,13 31,19 24,14 17,19']], 3, 1.4) + glas(splitter(24, 29, 0.6), 2, 1),
    hagel: () => glas([['#dcecff', '5,20 13,9 24,7 24,22 7,24'], ['#a9c6ea', '24,7 35,9 43,20 40,24 24,22']], 4.5) + glas(splitter(13, 34, 0.55), 3, 1.1) + glas(splitter(24, 38, 0.6), 3, 1.1) + glas(splitter(35, 34, 0.55), 3, 1.1),
    eisspiegel: () => glas([['#f2fdff', '24,3 24,24 8,18'], ['#a9e8ff', '24,3 40,18 24,24'], ['#6cc9f5', '8,18 24,24 24,45'], ['#3b9fdd', '40,18 24,24 24,45']], 5) + '<path d="M17 16l5-7" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
    winterherz: () => herz('#f2fdff', '#a9e8ff', '#5fc0f0', '#2c8bd0'),
    zuckblitz: () => glas(blitz(24, 24, 1.15), 5, 1.6),
    springfunke: () => '<path d="M9 34L19 14L29 32L40 13" fill="none" stroke="' + BLEI + '" stroke-width="8" stroke-linejoin="round"/><path d="M9 34L19 14L29 32L40 13" fill="none" stroke="#b48cf5" stroke-width="4" stroke-linejoin="round"/>' + [[9, 34], [19, 14], [29, 32], [40, 13]].map(([x, y]) => glas([['#ffe14d', `${x},${y - 5.5} ${x + 5.5},${y} ${x},${y + 5.5} ${x - 5.5},${y}`]], 3, 1)).join(''),
    windschritt: () => glas([['#d8c9ff', '4,16 30,6 42,11 34,18'], ['#b48cf5', '8,28 34,18 45,25 33,30'], ['#7d55d6', '4,40 28,32 36,37 26,42']], 4.5, 1.5),
    sturmkugel: () => glas(kranz(24, 24, 7, 17, 9, ['#8f7bff', '#c9b8ff', '#6b5cf0'], 0.4).concat([['#fff6c9', 'M24 17a7 7 0 1 0 .01 0Z']]), 4.5, 1.5),
    donner: () => glas([['#a99bd6', '4,17 13,6 24,4 24,18'], ['#7d6cb8', '24,4 35,6 44,17 24,18']], 4.5) + glas(blitz(24, 29, 0.9), 4, 1.4),
    hochspannung: () => herz('#ffe14d', '#ffc53d', '#b48cf5', '#7d55d6'),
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
  // Dunkelt die Mitte des Fensters ab, damit sich das Stück abhebt
  const DUNKEL = '<radialGradient id="d"><stop offset="0" stop-color="#08070d" stop-opacity=".72"/><stop offset=".6" stop-color="#08070d" stop-opacity=".42"/><stop offset="1" stop-color="#08070d" stop-opacity="0"/></radialGradient>';

  const huelle = (b, h, inhalt, zug) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + b + '" height="' + h + '" viewBox="' + (zug || '0 0 ' + b + ' ' + h) + '"><defs>' + LICHT + DUNKEL + '</defs>' + inhalt + '</svg>';

  G.Grafik = {
    BLEI, FIGUREN, DINGE, KLEIN, ORTE, ZEICHEN, ASTFARBEN, FENSTER, ton, glas, kranz, huelle,
    // Figuren mit etwas Rand, damit keine Kontur abgeschnitten wird
    masse: n => [FIGUREN[n][0] + 8, FIGUREN[n][1] + 8],
    figur: n => huelle(FIGUREN[n][0] + 8, FIGUREN[n][1] + 8, FIGUREN[n][2](), '-4 -4 ' + (FIGUREN[n][0] + 8) + ' ' + (FIGUREN[n][1] + 8)),
    ding: n => huelle(64, 64, DINGE[n]()),
    klein: n => huelle(32, 32, KLEIN[n]()),
    ort: n => huelle(ORTE[n][0] + 8, ORTE[n][1] + 8, ORTE[n][2](), '-4 -4 ' + (ORTE[n][0] + 8) + ' ' + (ORTE[n][1] + 8)),
    medaillon: (id, ast, matt) => huelle(72, 72, medaillon(id, ast, matt)),
    titel: (b, h) => huelle(b, h, titel(b, h)),
    symbol: () => huelle(512, 512, symbol()),
    fenster: (guete, ding) => huelle(64, 80, fenster(guete, ding))
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
