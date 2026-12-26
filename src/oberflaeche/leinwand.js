// Zeichnet die Burgruine und alles darin auf die Leinwand. Liest den Spielstand nur, ändert ihn nie.
(function (G) {
  'use strict';
  const Gr = G.Grafik, N = G.Nacht, BLEI = Gr.BLEI;
  const BREITE = N.BREITE;
  const MITTE = 0.52;           // Höhe der Zauberin auf dem Bildschirm
  const KACHEL = 780;
  const FARBEN = {
    daemon: ['#ef4640', '#c22a30', '#ff7a4a'], fledermaus: ['#a44cf0', '#6a2fb8', '#ff5f8a'], gargoyle: ['#8ba0b8', '#50617a', '#5ff0ff'],
    succubus: ['#e04aa6', '#7a45c4', '#ffc24a'], vampir: ['#c81e3c', '#3a3f6b', '#f4e4e6'], engel: ['#474d78', '#8089bd', '#ff7a1e', '#e0a83a']
  };
  // Je Element: Farbe der Schadenszahlen, Schein der Fenster, Farben der Splitter
  const ZAHLFARBE = { feuer: '#ffb35c', eis: '#a9e8ff', blitz: '#d8c9ff', wasser: '#7df0d6', licht: '#ffe97a', klinge: '#e8eefb', vergeltung: '#ff86ba' };
  const { truhe, schrein, engel, ...FENSTERLICHT } = G.Grafik.RANDFARBE;   // Farben der Fenster je Element
  const EIS = ['#d9f7ff', '#8fe4ff', '#4fb8f0'], FEUER = ['#ffe08a', '#ff9a2b', '#e8480f', '#ffc53d'], GOLD = ['#ffcf45', '#ffe08a', '#c9762f'];
  const SPLITTER = { feuer: FEUER, eis: EIS, blitz: ['#fff6c9', '#b9a0ff', '#8f7bff'], wasser: ['#d9fff6', '#7df0d6', '#1fae94'], licht: ['#fffbe0', '#ffe97a', '#f0a92c'], klinge: ['#f4f8ff', '#a9bbdc', '#ffcf45'], gabe: GOLD };
  const PRISMA = ['#ff5a72', '#6fa8ff', '#b48cf5', '#2fd6a0', '#ffb52e'];   // die ersten vier in der Reihenfolge der Wirkungen des Regenbogens
  const SCHEIN = { feuer: 'glutschein', eis: 'eisschein', blitz: 'lila', wasser: 'gruen', licht: 'gelb', klinge: 'silber' }, elementVon = p => G.Zauber.ZAUBER[p.id].element;
  const fensterart = o => G.Zauber.ZAUBER[o.von].element;
  let cv, cx, px = 2, breit = 428, hoch = 926, zoom = 1, B = {}, fx = [], scherben = [], uhr = 0, beben = 0, schmerz = 0, bereit = false, abgang = null, fall = null;
  const stick = { an: false, x: 0, y: 0, kx: 0, ky: 0 };

  // ---------- Bilder vorbereiten ----------
  function bild(svg, w, h) {
    const s = svg.replace(/width="[\d.]+" height="[\d.]+"/, 'width="' + w + '" height="' + h + '"');
    return new Promise((ja, nein) => { const i = new Image(); i.onload = () => ja(i); i.onerror = () => nein(new Error('Bild')); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
  }
  const leer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  // Backt ein SVG in Weltgröße w × h (Einheiten), mit Rand für einen Schein
  async function backen(svg, w, h, schein, rand) {
    const k = px * zoom, r = schein ? rand || 8 : 0, c = leer((w + 2 * r) * k, (h + 2 * r) * k), x = c.getContext('2d');
    const i = await bild(svg, Math.ceil(w * k), Math.ceil(h * k));
    if (schein) { x.shadowColor = schein; x.shadowBlur = r * k * 0.8; }
    x.drawImage(i, r * k, r * k, w * k, h * k);
    if (schein) { x.shadowBlur = 0; x.shadowColor = 'transparent'; x.drawImage(i, r * k, r * k, w * k, h * k); }
    return { c, w: w + 2 * r, h: h + 2 * r };
  }
  function toenen(s, farbe, a) {
    const c = leer(s.c.width, s.c.height), x = c.getContext('2d');
    x.drawImage(s.c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = farbe; x.fillRect(0, 0, c.width, c.height);
    return { c, w: s.w, h: s.h };
  }
  function umranden(s, farbe, d) {
    const k = px * zoom, D = d * k, sil = toenen(s, farbe, 1).c, c = leer(s.c.width + 2 * D, s.c.height + 2 * D), x = c.getContext('2d');
    for (let i = 0; i < 16; i++) x.drawImage(sil, D + Math.cos(i / 16 * 6.283) * D, D + Math.sin(i / 16 * 6.283) * D);
    x.drawImage(s.c, D, D);
    return { c, w: s.w + 2 * d, h: s.h + 2 * d };
  }
  function schein(farbe, r) {
    const k = px * zoom * 0.5, c = leer(2 * r * k, 2 * r * k), x = c.getContext('2d'), g = x.createRadialGradient(r * k, r * k, 0, r * k, r * k, r * k);
    // Weicher Abfall, der schon vor dem Bildrand bei null ist, und nur als Kreis gefüllt: So kann nie eine eckige Kante entstehen
    for (let i = 0; i <= 12; i++) { const a = Math.pow(1 - i / 12, 2.2) * 0.8; g.addColorStop(i / 12 * 0.94, farbe + Math.round(a * 255).toString(16).padStart(2, '0')); }
    x.fillStyle = g; x.beginPath(); x.arc(r * k, r * k, r * k * 0.95, 0, 6.2832); x.fill();
    return { c, w: 2 * r, h: 2 * r };
  }
  // Boden: alte Steinplatten in Reihen, manche bemoost, gesprungen oder herausgebrochen; an den Rändern nahtlos
  function boden() {
    const k = px * zoom, c = leer(KACHEL * k, KACHEL * k), x = c.getContext('2d'), HOEHEN = [84, 70, 92, 66, 88, 74, 80, 72, 90, 64];   // zusammen KACHEL
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const STEIN = ['#192030', '#1d2536', '#161c2a', '#20283a', '#1b2331', '#1f2532'], MOOS = ['#17272a', '#1a2b2b'];
    x.setTransform(k, 0, 0, k, 0, 0); x.lineJoin = 'round'; x.lineCap = 'round'; x.fillStyle = '#080a10'; x.fillRect(0, 0, KACHEL, KACHEL);
    let y = 0;
    for (const h of HOEHEN) {
      const n = 6 + Math.floor(r() * 3), teile = []; let summe = 0;
      for (let i = 0; i < n; i++) { teile.push(0.7 + r()); summe += teile[i]; }
      let X = r() * KACHEL;
      for (const t of teile) {
        const w = t / summe * KACHEL, e = () => 2 + r() * 5, l = r(), farbe = l < 0.07 ? '#0d1119' : l < 0.2 ? MOOS[Math.floor(r() * 2)] : STEIN[Math.floor(r() * STEIN.length)];
        const p = [[X + e(), y + e()], [X + w - e(), y + e()], [X + w - e(), y + h - e()], [X + e(), y + h - e()]], riss = l > 0.72, q = 0.3 + r() * 0.4, o = 0.3 + r() * 0.4;
        for (const d of [0, -KACHEL]) {
          const weg = v => { x.beginPath(); v.forEach((a, i) => i ? x.lineTo(a[0] + d, a[1]) : x.moveTo(a[0] + d, a[1])); };
          weg(p); x.closePath(); x.fillStyle = farbe; x.fill();
          if (l < 0.07) continue;
          x.strokeStyle = 'rgba(150,170,215,0.07)'; x.lineWidth = 1.6; weg([p[3], p[0], p[1]]); x.stroke();
          if (riss) { x.strokeStyle = '#0a0d15'; x.lineWidth = 1.8; weg([[X + w * q, p[0][1]], [X + w * (q + 0.08), y + h * o], [X + w * o, y + h * (o + 0.2)], [X + w * (o + 0.05), p[2][1]]]); x.stroke(); }
        }
        X += w; if (X >= KACHEL) X -= KACHEL;
      }
      y += h;
    }
    return { c, w: KACHEL, h: KACHEL };
  }
  function dunkel() {
    const q = 0.25, c = leer(breit * q, hoch * q), x = c.getContext('2d');
    x.scale(q, q); x.translate(breit / 2, hoch * MITTE); x.scale(breit * 0.78, hoch * 0.56);
    const g = x.createRadialGradient(0, 0, 0.45, 0, 0, 1);
    g.addColorStop(0, '#05060b00'); g.addColorStop(1, '#05060bcc');
    x.fillStyle = g; x.fillRect(-2, -2, 4, 4);
    x.setTransform(q, 0, 0, q, 0, 0);
    const o = x.createLinearGradient(0, 0, 0, 150); o.addColorStop(0, '#07080dd8'); o.addColorStop(1, '#07080d00');
    x.fillStyle = o; x.fillRect(0, 0, breit, 150);
    return c;
  }
  async function laden() {
    const T = {}, auf = [], K = 0.78;
    const nimm = (n, p) => auf.push(p.then(s => { T[n] = s; }));
    for (const a in Gr.FIGUREN) {
      const [w, h] = Gr.masse(a);
      nimm(a, backen(Gr.figur(a), w * K, h * K));
      if (a !== 'zauberin' && a !== 'engel') nimm(a + '!', backen(Gr.figur(a), w * K * 1.65, h * K * 1.65));
    }
    nimm('glut1', backen(Gr.klein('glut'), 19, 19, '#ff7a1c')); nimm('glut2', backen(Gr.klein('glut'), 25, 25, '#ff7a1c')); nimm('glut3', backen(Gr.klein('glut'), 33, 33, '#ffb52e', 10));
    nimm('glutrot', backen(Gr.klein('glutrot'), 52, 52, '#ff5a70', 16)); nimm('gold', backen(Gr.klein('gold'), 34, 34, '#ffe08a', 7)); nimm('trank', backen(Gr.klein('trank'), 31, 31, '#ff3b57', 6)); nimm('sog', backen(Gr.klein('sog'), 31, 31, '#2fd6a0'));
    nimm('dornfeind', backen(Gr.klein('dornfeind'), 54, 54, '#ff3b7a', 6)); nimm('stern', backen(Gr.klein('stern'), 40, 40, '#ff8a2b', 14));
    // Zauber: Name des Bildes, Größe im Feld, Schein
    for (const [n, k, licht, rand] of [['ball', 1, '#ff8a2b', 10], ['flamme', 0.8, '#ff7a1c', 5], ['walze', 1, '#ff7a1c', 12], ['scherbe', 1, '#5fd0ff', 6], ['wolke', 1, '#6d4fd0', 10], ['flasche', 0.9, '#2fd6b0', 6], ['becken', 1], ['flut', 1, '#2fd6b0', 8], ['schwert', 1, '#8fb0ff', 7], ['sichel', 1, '#b9c9ee', 9], ['geist', 1.1], ['vogel', 1.02, '#ff8a2b', 9], ['zapfen', 1, '#5fd0ff', 6]]) nimm(n, backen(Gr.wirkung(n), Gr.WIRKUNG[n][0] * k, Gr.WIRKUNG[n][1] * k, licht, rand));
    for (const o in Gr.ORTE) { const g = o === 'truhe' || o === 'schrein' ? 1.35 : 0.9; nimm(o, backen(Gr.ort(o), (Gr.ORTE[o][0] + 8) * g, (Gr.ORTE[o][1] + 8) * g, o === 'truhe' ? '#ffcf45' : o === 'schrein' ? '#7de0ff' : null)); }
    for (const f in FENSTERLICHT) for (const g of [0, 1]) nimm('fenster_' + f + g, backen(Gr.ruinenfenster(f, g), Gr.RUINE[0] * 1.7, Gr.RUINE[1] * 1.7, FENSTERLICHT[f], g ? 16 : 9));
    for (const f of ['truhe', 'schrein', 'engel']) nimm('rand_' + f, backen(Gr.randzeichen(f), 44, 44)); for (const f in FENSTERLICHT) nimm('rand_' + f, backen(Gr.randzeichen('fenster', FENSTERLICHT[f]), 48, 48));
    await Promise.all(auf);
    for (const a in Gr.FIGUREN) {
      T[a + '_w'] = toenen(T[a], '#ffffff', 0.7); T[a + '_e'] = toenen(T[a], '#8fe4ff', 0.55); T[a + '_k'] = toenen(T[a], '#5fb8ff', 0.22);
      if (T[a + '!']) { const u = umranden(T[a + '!'], '#ffcf45', 2.2); T[a + '!'] = u; T[a + '!_w'] = toenen(u, '#ffffff', 0.6); T[a + '!_e'] = toenen(u, '#8fe4ff', 0.45); T[a + '!_k'] = toenen(u, '#5fb8ff', 0.2); }
    }
    T.boden = boden(); T.licht = schein('#ff9a3a', 230); T.glutschein = schein('#ff7a1c', 60); T.goldschein = schein('#ffb52e', 90);
    T.eisschein = schein('#5fd0ff', 60); T.lila = schein('#8a6bff', 70); T.rosa = schein('#ff5fb4', 40); T.gruen = schein('#2fd6b0', 60); T.gelb = schein('#ffe14d', 90); T.rot = schein('#ff2440', 60); T.silber = schein('#b9c9ee', 60); T.schatten = schein('#000000', 26);
    T.becken_e = toenen(T.becken, '#7fd0ff', 0.6); T.flut_e = toenen(T.flut, '#a9e8ff', 0.6);
    for (const f in SCHEIN) T['geist_' + f] = toenen(T.geist, FENSTERLICHT[f], 0.38);
    T.dunkel = dunkel();
    T.vorrat = new Map(); T.texte = new Map();   // füllen sich beim Spielen
    B = T; bereit = true;
  }

  let ladung = 0, feinheit = 2;
  // Ruckelt es, wird gröber gezeichnet. Liefert false, wenn nichts mehr zu sparen ist.
  function sparen() { if (feinheit <= 1.25 || px <= 1) return false; feinheit = feinheit > 1.5 ? 1.5 : 1.25; groesse(breit, hoch).catch(() => {}); return true; }
  async function groesse(w, h) {
    const p = Math.min(feinheit, window.devicePixelRatio || 1);
    if (bereit && w === breit && h === hoch && p === px) return;
    breit = w; hoch = h; px = p; zoom = w / BREITE;
    cv.width = Math.round(w * px); cv.height = Math.round(h * px); cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const n = ++ladung; await laden(); if (n !== ladung) return;
  }
  function anlegen(c) { cv = c; cx = c.getContext('2d', { alpha: false }); }

  // ---------- Ereignisse werden zu kurzen Effekten ----------
  const zufall = (a, b) => a + Math.random() * (b - a);
  // boden: liegt unter den Figuren. Für alles, was eine Fläche füllt
  const dazu = (dauer, malen, boden) => { if (fx.length < 180) fx.push({ t: 0, dauer, malen, boden: !!boden }); };
  const effekte = (boden, dt) => { for (const f of fx) { if (!!f.boden !== boden) continue; f.t += dt; const p = f.t / f.dauer; if (p >= 1) continue; if (f.zahl) zahlen++; cx.globalAlpha = 1; f.malen(p); } cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; };
  function splittern(x, y, farben, n, tempo, gr) {
    for (let i = 0; i < n && scherben.length < 260; i++) {
      const w = zufall(0, 6.283), v = zufall(0.35, 1) * tempo;
      scherben.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 40, d: zufall(0, 6), vd: zufall(-9, 9), t: 0, l: zufall(0.35, 0.7), g: zufall(0.6, 1.2) * gr, f: farben[i % farben.length], v: Math.floor(Math.random() * 3) });
    }
  }
  // Was oft vorkommt, wird beim ersten Mal in ein kleines Bild gemalt und danach nur noch kopiert. Das schont Grafikchip und Akku.
  // name: eindeutig, w × h: Größe in Einheiten, malen(x): zeichnet um die Mitte (0, 0)
  function vorrat(name, w, h, malen) {
    let s = B.vorrat.get(name); if (s) return s;
    const k = px * zoom, c = leer(w * k, h * k), x = c.getContext('2d'); x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); x.lineJoin = x.lineCap = 'round'; malen(x);
    s = { c, w: c.width / k, h: c.height / k }; B.vorrat.set(name, s); return s;
  }
  const vieleck = (x, punkte) => { x.beginPath(); punkte.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); };
  const splitterbild = (f, v) => vorrat('splitter' + f + v, 26, 26, x => { const a = v * 0.4 - 0.4; vieleck(x, [[9, 0], [0, 9 * (0.7 + a)], [-7.2, 0]]); x.fillStyle = f; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 1.6; x.stroke(); });
  const rautenbild = f => vorrat('raute' + f, 24, 17, x => { vieleck(x, [[10, 0], [0, 6], [-10, 0], [0, -6]]); x.fillStyle = f; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 1.6; x.stroke(); });
  const heiligenschein = () => vorrat('heilig', 22, 11, x => { x.globalAlpha = 0.8; x.strokeStyle = '#7df0d6'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 0, 9, 3.5, 0, 0, 6.283); x.stroke(); });
  // Ring des Feuerwirbels in zwölf Drehungen, für schmale und weite Ringe eigene Bilder, damit die Linien gleich dick bleiben
  const WIRBEL = 12;
  function wirbelring(r, dreh) {
    const R = r < 45 ? 30 : 60, i = Math.floor(dreh / 6.2832 * WIRBEL) % WIRBEL;
    return [vorrat('wirbel' + R + '/' + i, 2 * R + 16, R * 0.72 + 16, x => {
      x.strokeStyle = BLEI; x.lineWidth = 13; x.beginPath(); x.ellipse(0, 0, R, R * 0.36, 0, 0, 6.283); x.stroke(); x.lineWidth = 8;
      for (let k = 0; k < 3; k++) { const g = i / WIRBEL * 6.2832 + k * 2.094; x.strokeStyle = FEUER[k]; x.beginPath(); x.ellipse(0, 0, R, R * 0.36, 0, g, g + 1.75); x.stroke(); }
    }), r / R];
  }
  // Pentagramm der Bannlinse und des Himmelsfeuers mit Umkreis 100, in der Farbe des Elements
  const drudenfuss = f => vorrat('drudenfuss' + f, 236, 236, x => {
    const P = [0, 1, 2, 3, 4].map(i => { const a = i * 2 / 5 * 6.2832 - 1.5708; return [Math.cos(a) * 98, Math.sin(a) * 98]; });
    x.globalAlpha = 0.16; x.fillStyle = FENSTERLICHT[f]; x.beginPath(); x.arc(0, 0, 98, 0, 6.283); x.fill(); x.globalAlpha = 1;
    for (const [farbe, d] of [[BLEI, 11], [FENSTERLICHT[f], 5.5], ['#fff8e0', 1.8]]) { x.strokeStyle = farbe; x.lineWidth = d; x.beginPath(); x.arc(0, 0, 98, 0, 6.283); x.stroke(); vieleck(x, P); x.stroke(); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; x.save(); x.rotate(a); vieleck(x, [[105, -5], [113, 0], [105, 5]]); x.fillStyle = SPLITTER[f][i % 3]; x.fill(); x.strokeStyle = BLEI; x.lineWidth = 1.6; x.stroke(); x.restore(); }
  });
  // Strudel mit Umkreis 100: fünf Arme aus Glas, die sich nach innen winden
  const strudelbild = f => vorrat('strudel' + f, 216, 216, x => {
    const p = (i, u, v) => { const r = 100 * Math.exp(-0.44 * u), a = i / 5 * 6.2832 + u + v; return [Math.cos(a) * r, Math.sin(a) * r]; };
    x.globalAlpha = 0.2; x.fillStyle = FENSTERLICHT[f]; x.beginPath(); x.arc(0, 0, 97, 0, 6.283); x.fill(); x.globalAlpha = 1; x.strokeStyle = BLEI;
    for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) {
      const l = [], u = q => (k + q / 5) * 0.56; for (let q = 0; q <= 5; q++) l.push(p(i, u(q), 0)); for (let q = 5; q >= 0; q--) l.push(p(i, u(q), 0.78 - k * 0.03));
      vieleck(x, l); x.fillStyle = SPLITTER[f][(i + k) % 3]; x.fill(); x.lineWidth = 3.4 - k * 0.35; x.stroke();
    }
  });
  const flach = (s, x, y, r, w, a) => { cx.globalAlpha = a; stDreh(s, x, y, w, r / 100, r / 100); cx.globalAlpha = 1; };
  // Schadenszahlen wiederholen sich ständig. Die ältesten fliegen hinaus, sonst sammeln sich über die Nacht Tausende an
  function zahlbild(n, g, f) {
    const name = n + '/' + g + f; let s = B.texte.get(name); if (s) return s;
    const k = px * zoom, font = '700 ' + g + 'px Overlock'; cx.font = font;
    const c = leer((cx.measureText(n).width + 10) * k, g * 1.5 * k), x = c.getContext('2d'); x.setTransform(k, 0, 0, k, c.width / 2, g * 1.1 * k);
    x.font = font; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = BLEI; x.fillStyle = f; x.strokeText(n, 0, 0); x.fillText(n, 0, 0);
    s = { c, w: c.width / k, h: c.height / k };
    if (!document.fonts.check(font)) return s;   // die Schrift lädt noch: nicht mit der Ersatzschrift aufheben
    if (B.texte.size >= 150) B.texte.delete(B.texte.keys().next().value);
    B.texte.set(name, s); return s;
  }
  // Blitze: gezackte Stücke in sechs Längen und drei Formen. Gezeichnet wird das passende, gedreht und leicht gestreckt.
  const LAENGEN = [30, 60, 110, 190, 300, 430];
  function blitz(a, b, d, streu) { return { a, b, d, streu, form: Math.floor(Math.random() * 3), um: Math.random() < 0.5 ? -1 : 1 }; }
  function blitzen({ a, b, d, streu, form, um }) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); if (l < 1) return;
    const L = LAENGEN.reduce((x, y) => Math.abs(y - l) < Math.abs(x - l) ? y : x), rand = d * 2 + 1;
    const s = vorrat('blitz' + d + '/' + L + '/' + form, L + 2 * rand, 2 * (streu + rand), x => {
      const n = Math.max(2, Math.round(L / 22)), hoehe = k => (k % 2 ? 1 : -1) * (0.4 + 0.6 * ((k * 0.618 + form * 0.37) % 1)) * streu;
      const zug = (f, w, alpha) => { x.globalAlpha = alpha; x.strokeStyle = f; x.lineWidth = w; x.beginPath(); for (let k = 0; k <= n; k++) x.lineTo(-L / 2 + L * k / n, k && k < n ? hoehe(k) : 0); x.stroke(); };
      zug('#7d55d6', d * 4, 0.45); zug(BLEI, d * 2.3, 1); zug('#b9a0ff', d * 1.45, 1); zug('#fff6c9', d * 0.6, 1);
    });
    stDreh(s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(dy, dx), l / L, um);
  }
  // Kreis aus n Splittern
  function kreis(x, y, R, farben, n, gross, dreh) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (dreh || 0), s = (7 + (i % 3) * 3) * gross / 10; stDreh(rautenbild(farben[i % farben.length]), x + Math.cos(a) * R, y + Math.sin(a) * R, a, s, s); }
  }
  // Ring aus Splittern, der sich bis r ausdehnt
  function splitterring(x, y, r, farben, dauer, n) {
    dazu(dauer, p => { cx.globalAlpha = 1 - p * p; kreis(x, y, r * (0.35 + 0.65 * (1 - (1 - p) ** 3)), farben, n, 1); }, true);
  }
  const leuchten = (s, x, y, r, a) => { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a; cx.drawImage(s.c, x - r, y - r, 2 * r, 2 * r); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; };
  // Ende der Nacht: Die Zauberin zerspringt und das Licht zieht sich zu, oder der Morgen fegt die Gegner fort
  const ABGANG = { tot: 2.5, sieg: 2 }, BRUCH = 0.45, GLAS = ['#ff9a2b', '#e8480f', '#ffe08a', '#b4283c', '#fff6d0'];
  const grenze = v => Math.max(0, Math.min(1, v));
  function abgangWelt(S, X, Y, dt) {
    abgang.t += dt;
    if (abgang.sieg) { abgang.r = 40 + Math.max(0, abgang.t - 0.15) * 620; return; }
    if (abgang.bruch || abgang.t < BRUCH) return;
    abgang.bruch = true; beben = 7; scherben = []; fx = [];
    splittern(X, Y, GLAS, 34, 330, 15); splittern(X, Y, GLAS, 30, 170, 9); for (const s of scherben) s.l *= 1.7; splitterring(X, Y, 150, FEUER, 0.55, 28);
  }
  // Der Wächter fällt: Alles steht still, Risse laufen durch ihn, er zerspringt, und seine Scherben fliegen ins Fenster und machen es ganz.
  // Sekunden: wann er zerspringt, wann das Fenster ganz ist, wann alles vorbei ist. app.js hält das Spiel so lange an
  const FALL = { bruch: 0.6, ganz: 1.35, dauer: 1.9 };
  const RISSE = Array.from({ length: 9 }, (_, i) => { let w = i / 9 * 6.283 + (i % 2) * 0.25, x = 0, y = 0; return Array.from({ length: 4 }, (_, k) => { w += ((i * 7 + k * 5) % 5 - 2) * 0.2; x += Math.cos(w) * 11; y += Math.sin(w) * 12; return [x, y]; }); });
  function fallBild(X, Y, hb, ho, hu, dt) {
    const f = fall, vor = f.t; f.t += dt; const t = f.t, farben = SPLITTER[f.element].concat('#8ba0b8', '#50617a'), schein = B[SCHEIN[f.element]] || B.goldschein;
    cx.fillStyle = `rgba(6,7,13,${0.5 * Math.min(grenze(t / 0.25), grenze((FALL.dauer - t) / 0.3))})`; cx.fillRect(X - hb - 20, Y - ho - 20, 2 * hb + 40, ho + hu + 40);
    if (t < FALL.bruch) {
      const q = t / FALL.bruch, x = f.x + zufall(-2.5, 2.5) * q, y = f.y + zufall(-2, 2) * q;
      leuchten(schein, x, y, 60 + 70 * q, 0.9 * q); st(B[q > 0.75 ? 'gargoyle!_w' : 'gargoyle!'], x, y);
      cx.lineJoin = cx.lineCap = 'round';
      for (const [farbe, b] of [[BLEI, 5], ['#fffbe8', 2.2]]) { cx.strokeStyle = farbe; cx.lineWidth = b; cx.beginPath(); for (const r of RISSE) { cx.moveTo(x, y); const n = grenze(q * 1.25) * r.length; r.forEach(([a, c], k) => { if (k < n) cx.lineTo(x + a * Math.min(1, n - k), y + c * Math.min(1, n - k)); }); } cx.stroke(); }
      return;
    }
    if (vor < FALL.bruch) {
      beben = 8; const n = scherben.length; splittern(f.x, f.y, farben, 30, 300, 14); splittern(f.x, f.y, farben, 26, 150, 9); for (const s of scherben.slice(n)) s.l *= 1.5;
      splitterring(f.x, f.y, 130, SPLITTER[f.element], 0.5, 26);
    }
    if (t < FALL.bruch + 0.35) leuchten(schein, f.x, f.y, 190, 1 - (t - FALL.bruch) / 0.35);
    // Die Scherben steigen im Bogen ins Fenster
    for (let i = 0; i < 22 && t < FALL.ganz; i++) {
      const ab = FALL.bruch + 0.05 + (i % 11) * 0.022, q = grenze((t - ab) / (FALL.ganz - ab)), s = q * q * (3 - 2 * q), a = i * 2.4, r = 26 + (i * 17) % 60, bogen = Math.sin(Math.PI * q);
      const x = f.x + (f.fx - f.x) * s + Math.cos(a) * r * bogen, y = f.y + (f.fy - 80 - f.y) * s + Math.sin(a) * r * bogen - 30 * bogen;
      cx.globalAlpha = 1; stDreh(splitterbild(farben[i % farben.length], i % 3), x, y, a + t * 9, 1.3 - 0.5 * q, 1.3 - 0.5 * q);
    }
    if (vor < FALL.ganz && t >= FALL.ganz) { splitterring(f.fx, f.fy - 80, 260, SPLITTER[f.element], 0.9, 40); splittern(f.fx, f.fy - 80, ['#fff6c9', '#ffcf45', '#8fe4ff'], 26, 230, 9); beben = 4; }
    if (t >= FALL.ganz) leuchten(schein, f.fx, f.fy - 80, 300, grenze((FALL.dauer - t) / 0.5));
    if (t >= FALL.dauer) fall = null;
  }
  // Beim Zerspringen weicht das Gedränge zurück: nur im Bild, der Spielstand bleibt, wie er ist
  function druck(x, y, X, Y) {
    if (!abgang || !abgang.bruch) return [x, y];
    const dx = x - X, dy = y - Y, r = Math.hypot(dx, dy) || 1, k = 95 * Math.exp(-r / 130) * (1 - (1 - grenze((abgang.t - BRUCH) / 0.55)) ** 3);
    return [x + dx / r * k, y + dy / r * k];
  }
  // Kurz bevor sie zerspringt, tritt alles andere zurück. Danach blitzt es auf.
  function abgangVor(X, Y, hb, ho, hu) {
    cx.fillStyle = `rgba(6,7,13,${0.62 * grenze(abgang.t / 0.3)})`; cx.fillRect(X - hb - 20, Y - ho - 20, 2 * hb + 40, ho + hu + 40);
    const b = abgang.bruch ? 1 - grenze((abgang.t - BRUCH) / 0.7) : 0.35 * grenze(abgang.t / BRUCH); if (b <= 0) return;
    const r = abgang.bruch ? 190 : 80, g = cx.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,236,180,${b})`); g.addColorStop(0.4, `rgba(255,140,50,${0.5 * b})`); g.addColorStop(1, 'rgba(255,110,30,0)');
    cx.globalCompositeOperation = 'lighter'; cx.fillStyle = g; cx.fillRect(X - r, Y - r, 2 * r, 2 * r); cx.globalCompositeOperation = 'source-over';
  }
  function abgangBild() {
    const t = abgang.t, x = breit / 2, y = hoch * MITTE;
    if (abgang.sieg) {
      const r = Math.max(1, abgang.r * zoom), g = cx.createRadialGradient(x, y, 0, x, y, r), a = grenze(t / 0.4);
      g.addColorStop(0, `rgba(255,214,130,${0.5 * a})`); g.addColorStop(0.85, `rgba(255,150,70,${0.34 * a})`); g.addColorStop(1, 'rgba(255,150,70,0)');
      cx.fillStyle = g; cx.fillRect(0, 0, breit, hoch);
      const h = grenze((t - 1.2) / 0.9); if (h) { cx.fillStyle = `rgba(74,33,80,${0.92 * h})`; cx.fillRect(0, 0, breit, hoch); }
      return;
    }
    const q = grenze((t - 0.9) / 1.4), r = Math.max(1, hoch * 0.75 * (1 - q) ** 1.3), g = cx.createRadialGradient(x, y, r * 0.35, x, y, r), a = grenze((t - 0.3) / 0.9);
    g.addColorStop(0, `rgba(8,9,16,${0.97 * q * q})`); g.addColorStop(1, `rgba(8,9,16,${0.97 * a})`);
    cx.fillStyle = g; cx.fillRect(0, 0, breit, hoch);
  }
  let zahlen = 0;
  function ereignis(e, S, opt) {
    switch (e.a) {
      case 'schaden': {
        if (!opt.zahlen || zahlen > 45) return;
        zahlen++;
        const x = e.x + zufall(-8, 8), y = e.y, n = String(e.n), g = e.k ? 29 : 20, f = e.k ? '#fff3b8' : ZAHLFARBE[e.farbe];
        fx.push({ t: 0, dauer: e.k ? 0.75 : 0.5, zahl: true, malen(p) {
          const s = zahlbild(n, g, f); cx.globalAlpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
          cx.drawImage(s.c, x - s.w / 2, y - 24 * (1 - (1 - p) ** 2) - g * 1.1, s.w, s.h);
        } });
        return;
      }
      case 'tod': if (e.waechter) return; splittern(e.x, e.y, FARBEN[e.art], e.art === 'engel' ? 60 : e.elite ? 26 : 6, e.art === 'engel' ? 340 : e.elite ? 220 : 130, e.elite || e.art === 'engel' ? 9 : 6); if (e.elite) beben = Math.max(beben, 5); if (e.art === 'engel') beben = 14; return;
      case 'ende': abgang = { t: 0, sieg: e.sieg, r: 0, weg: new Set() }; schmerz = e.sieg ? 0 : 1; return;
      case 'verletzt': schmerz = 1; beben = Math.max(beben, 3 + Math.min(5, e.n / 6)); return;
      case 'vergeltung': splitterring(e.x, e.y, 46, ['#e6edf9', '#a9b9d8', '#ffcf45'], 0.28, 14); return;
      case 'kette': { const p = e.weg.slice(1).map((z, i) => blitz(e.weg[i], z, 2.2, 10)); dazu(0.24, q => { cx.globalAlpha = 1 - q; p.forEach(blitzen); }); return; }
      case 'donner': {
        if (e.klein) { const p = blitz([e.x + zufall(-40, 40), e.y - 300], [e.x, e.y], 3.4, 16); dazu(0.3, q => { cx.globalAlpha = 1 - q; blitzen(p); }); splitterring(e.x, e.y, e.r, SPLITTER.blitz, 0.3, 12); beben = Math.max(beben, 2.5); return; }
        const p = blitz([e.x + zufall(-60, 60), e.y - 420], [e.x, e.y], 4.6, 20);
        dazu(0.4, q => { cx.globalAlpha = 1 - q; blitzen(p); }); splitterring(e.x, e.y, e.r, ['#fff6c9', '#b9a0ff', '#ffd84a'], 0.4, 18); beben = Math.max(beben, 6); return;
      }
      case 'zack': { const p = blitz([e.x, e.y], [e.zx, e.zy], 1.4, 7); dazu(0.14, q => { cx.globalAlpha = 1 - q; blitzen(p); }); return; }
      case 'einschlag': splitterring(e.x, e.y, e.r, FEUER, e.gross ? 0.7 : 0.38, e.gross ? 34 : 16); splittern(e.x, e.y, FEUER, e.gross ? 26 : 6, e.gross ? 260 : 170, e.gross ? 9 : 6); beben = Math.max(beben, e.gross ? 7 : 1.5);
        dazu(e.gross ? 0.5 : 0.3, p => leuchten(B.glutschein, e.x, e.y, e.r * 1.7, 1 - p), true); return;
      case 'zerbricht': splittern(e.x, e.y, SPLITTER.wasser, 8, 150, 5); dazu(0.3, p => { cx.globalAlpha = 1 - p; cx.strokeStyle = '#a6f7e6'; cx.lineWidth = 3; cx.beginPath(); cx.arc(e.x, e.y, e.r * (0.4 + 0.6 * p), 0, 6.283); cx.stroke(); }, true); return;
      case 'zerspringt': splittern(e.x, e.y, EIS, 22, 260, 8); beben = Math.max(beben, 3); return;
      case 'bann': { const f = elementVon(e), b = drudenfuss(f); dazu(0.45, q => { leuchten(B[SCHEIN[f]], e.x, e.y, e.r * 1.5, 0.9 * (1 - q)); flach(b, e.x, e.y, e.r * (1 + 0.16 * q), 0, 0.75 * (1 - q)); }, true); splitterring(e.x, e.y, e.r * 1.15, SPLITTER[f], 0.35, 24); beben = Math.max(beben, 2.5); return; }
      case 'bruch': splitterring(e.x, e.y, e.r, EIS, 0.45, 40); dazu(0.3, q => leuchten(B.eisschein, e.x, e.y, e.r * 1.25, 0.8 * (1 - q)), true); beben = Math.max(beben, 7); return;
      case 'zusammen': splittern(e.x, e.y, SPLITTER.wasser, 26, 300, 9); splitterring(e.x, e.y, e.r, SPLITTER.wasser, 0.45, 26); dazu(0.3, q => leuchten(B.gruen, e.x, e.y, e.r * 1.4, 0.8 * (1 - q)), true); beben = Math.max(beben, 4); return;
      case 'splittert': splittern(e.x, e.y, SPLITTER.klinge, 9, 190, 6); return;
      case 'erloest': splitterring(e.x, e.y, 44, SPLITTER.wasser, 0.35, 10); return;
      case 'seele': dazu(0.35, q => { cx.globalAlpha = 0.7 * (1 - q); cx.strokeStyle = '#f4f0ff'; cx.lineWidth = 2.5; cx.beginPath(); cx.ellipse(e.x, e.y + 8, 6 + 16 * q, 3 + 7 * q, 0, 0, 6.283); cx.stroke(); }); return;
      case 'scherben': splittern(e.x, e.y, EIS, 5, 150, 6); return;
      case 'funkenflug': for (const [x, y] of e.zu) dazu(0.24, p => { cx.globalAlpha = 1 - p * 0.6; stDreh(B.flamme, e.x + (x - e.x) * p, e.y + (y - e.y) * p - Math.sin(p * 3.14) * 16, 0, 0.7, 0.7); }); return;
      case 'wiederkehr': splitterring(e.x, e.y, 210, GOLD, 0.9, 40); splittern(e.x, e.y, FEUER, 26, 260, 9); beben = 8; return;
      case 'glut': if (e.rot) { splitterring(e.x, e.y, 80, ['#ff8fa0', '#ff2f4f', '#d4102f'], 0.45, 18); splittern(e.x, e.y, ['#ff8fa0', '#ff2f4f', '#fff0d8'], 10, 190, 7); } return;
      case 'truhe': splittern(e.x, e.y, GOLD, 18, 200, 7); dazu(1, p => schrift('+' + e.n, e.x, e.y - 40 - p * 22, 24, '#ffcf45', 1 - p)); return;
      case 'schrein': splitterring(e.x, e.y, 90, ['#7de0ff', '#ffcf45', '#fff'], 0.6, 20); return;
      case 'trank': dazu(0.8, p => schrift('+' + e.n, S.x, S.y - 46 - p * 22, 24, '#7dffcf', 1 - p)); return;
      case 'sog': splitterring(S.x, S.y, 200, ['#7dffcf', '#2fd6a0'], 0.6, 26); return;
      case 'entwickelt': splitterring(S.x, S.y, 170, SPLITTER[e.element], 0.8, 34); return;
      case 'waechter': splitterring(e.x, e.y - 20, 110, ['#8ba0b8', '#50617a', '#ffcf45'], 0.6, 24); splittern(e.x, e.y - 40, ['#8ba0b8', '#50617a', '#5ff0ff'], 14, 170, 8); beben = Math.max(beben, 5); return;
      case 'fensterzu': splitterring(e.x, e.y + 70, 90, GOLD, 0.6, 16); return;
      case 'fenster': fall = { t: 0, x: e.wx, y: e.wy, fx: e.x, fy: e.y, element: G.Zauber.WEGE[e.weg].element }; return;
      case 'aufstieg': splitterring(S.x, S.y, 110, FEUER, 0.7, 24); return;
    }
  }
  function schrift(t, x, y, g, f, a) {
    cx.globalAlpha = Math.max(0, a); cx.font = '700 ' + g + 'px Overlock'; cx.textAlign = 'center'; cx.lineJoin = 'round';
    cx.lineWidth = 5.5; cx.strokeStyle = BLEI; cx.strokeText(t, x, y); cx.fillStyle = f; cx.fillText(t, x, y);
  }

  // ---------- Zauber im Feld ----------
  // Zeichnet, was in S.wirkungen steht. UNTEN liegt am Boden, OBEN vor den Figuren.
  // M: wo die Zauberin gerade ist, und a: wie weit das Bild zwischen zwei Rechenschritten steht
  const zw = (p, n, a) => p['a' + n] == null ? p[n] : p['a' + n] + (p[n] - p['a' + n]) * a;
  const richtung = p => Math.atan2(p.vy, p.vx);
  const auftauchen = (p, schnell) => Math.min(1, p.rest * (schnell || 4));
  // Ein Lichtband aus Glasscheiben, die nach außen wandern
  function band(x, y, w, von, bis, breit, farben, a) {
    if (bis - von < 6) return;
    cx.save(); cx.translate(x, y); cx.rotate(w); cx.globalAlpha = a;
    const spitze = Math.min(breit * 1.6, (bis - von) * 0.4), ende = bis - spitze, L = 44;
    cx.fillStyle = BLEI; cx.beginPath(); cx.moveTo(von, -breit - 2.2); cx.lineTo(ende, -breit - 2.2); cx.lineTo(bis + 4, 0); cx.lineTo(ende, breit + 2.2); cx.lineTo(von, breit + 2.2); cx.fill();
    for (let s = (uhr * 170) % (2 * L) - 2 * L + von, i = 0; s < ende; s += L, i++) { const l = Math.max(von, s + 1.2), r = Math.min(ende, s + L - 1.2); if (r > l) { cx.fillStyle = farben[i % 2]; cx.fillRect(l, -breit, r - l, breit * 2); } }
    cx.fillStyle = farben[0]; cx.beginPath(); cx.moveTo(ende + 1, -breit); cx.lineTo(bis, 0); cx.lineTo(ende + 1, breit); cx.fill();
    cx.globalAlpha = a * 0.75; cx.fillStyle = '#fffbe6'; cx.fillRect(von, -breit * 0.26, ende - von, breit * 0.52);
    cx.restore();
  }
  function schimmer(x, y, w, von, bis, breit, farbe, a) { cx.save(); cx.translate(x, y); cx.rotate(w); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = farbe; for (const [k, h] of [[2.2, 0.1], [1.5, 0.12]]) { cx.globalAlpha = a * h; cx.beginPath(); cx.moveTo(von, -breit * 0.6); cx.lineTo((von + bis) / 2, -breit * k); cx.lineTo(bis, 0); cx.lineTo((von + bis) / 2, breit * k); cx.lineTo(von, breit * 0.6); cx.fill(); } cx.restore(); }
  const SONNE = ['#ffd978', '#f5b02e'], MITTAG = ['#ffb52e', '#f07a1f'];
  const strahlform = (p, a) => zw(p, 'w', a);
  // Gebrochene Strahlen des Prismas: [Abweichung vom Strahl, Farbe]
  const farbstrahlen = (p, w) => Array.from({ length: p.n }, (_, i) => [G.Wirken.faecher(p, i) - p.w, PRISMA[w.bunt ? i % 4 : i % 5]]);

  const brandfleck = () => vorrat('brandfleck', 156, 156, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 74); g.addColorStop(0, 'rgba(176,58,14,.62)'); g.addColorStop(0.5, 'rgba(140,38,12,.5)'); g.addColorStop(0.8, 'rgba(96,22,10,.3)'); g.addColorStop(1, 'rgba(60,12,8,0)'); x.fillStyle = g; x.fillRect(-76, -76, 152, 152); });
  const UNTEN = {
    feld(S, p, w, M, da) {
      if (!da(p.x, p.y, p.r)) return;
      const q = Math.min(1, p.rest / p.dauer * 2.5);
      if (p.kalt) { cx.globalAlpha = 0.6 * q; const s = p.r * 2 / 152; stDreh(B.becken_e, p.x, p.y, (p.x + p.y) % 6, s, s); return; }
      if (!p.stern && w.art === 'feuerwalze') {   // Spur der Walze: versengter Boden mit etwas Glut, die Stücke gehen ineinander über
        const s = p.r / 60; cx.globalAlpha = 0.5 * q; stDreh(brandfleck(), p.x, p.y, (p.x + p.y) % 6, s, s);
        for (let i = 0; i < 3; i++) { const g = i * 2.1 + p.x, r = p.r * (0.3 + 0.2 * i), h = 0.42 + 0.08 * Math.sin(uhr * 9 + i * 2 + p.x); cx.globalAlpha = 0.6 * q; stDreh(B.flamme, p.x + Math.cos(g) * r, p.y + Math.sin(g) * r, 0.12 * Math.sin(uhr * 7 + i), 0.42, h); }
        return;
      }
      leuchten(B.glutschein, p.x, p.y, p.r * 1.35, 0.75 * q); if (p.stern) flach(drudenfuss('feuer'), p.x, p.y, p.r, 0, q);
      const n = p.stern ? 5 : Math.max(1, Math.min(9, Math.round((p.r / 17) ** 1.6)));
      for (let i = 0; i < n; i++) { const g = i * 2.4 + p.x, r = n > 1 ? p.r * 0.8 * Math.sqrt((i + 0.4) / n) : 0; cx.globalAlpha = q; const h = 0.9 + 0.2 * Math.sin(uhr * 11 + i * 2 + p.x); stDreh(B.flamme, p.x + Math.cos(g) * r, p.y + Math.sin(g) * r - 6 * h, 0.12 * Math.sin(uhr * 8 + i), 0.9, h); }
    },
    becken(S, p, w, M, da) {
      const x = w.mit ? M.x : p.x, y = w.mit ? M.y : p.y; if (!da(x, y, w.radius)) return;
      const q = (w.mit ? 1 : auftauchen(p, 3)) * Math.min(1, p.t * 6 + 0.2), s = w.radius * 2 / 152 * (0.9 + 0.1 * q);
      cx.globalAlpha = 0.62 * q; stDreh(B.becken, x, y, uhr * (p.quelle ? 0.25 : 0.08), s, s);
      for (const k of [0, 0.5]) { const r = (uhr * 0.7 + k) % 1; cx.globalAlpha = q * 0.6 * (1 - r); cx.strokeStyle = '#d9fff6'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, w.radius * r, 0, 6.283); cx.stroke(); }
      if (!p.quelle) return;
      cx.globalAlpha = 0.85 * q; cx.strokeStyle = BLEI; cx.lineWidth = 6; cx.beginPath(); cx.arc(x, y, w.radius, 0, 6.283); cx.stroke(); cx.strokeStyle = '#ffcf45'; cx.lineWidth = 2.6; cx.setLineDash([13, 5]); cx.lineDashOffset = -uhr * 14; cx.stroke(); cx.setLineDash([]);
      for (let i = 0; i < 6; i++) { const r = (uhr * 0.8 + i * 0.17) % 1, g = i * 2.4; cx.globalAlpha = q * (1 - r); cx.fillStyle = i % 2 ? '#d9fff6' : '#ffe08a'; const a = x + Math.cos(g) * w.radius * 0.62, b = y + Math.sin(g) * w.radius * 0.62 - r * 34; cx.beginPath(); cx.moveTo(a, b - 6); cx.lineTo(a + 3.4, b); cx.lineTo(a, b + 4); cx.lineTo(a - 3.4, b); cx.fill(); }
    },
    welle(S, p, w, M, da) {
      const r = Math.max(6, p.r - w.radius * N.DT / 0.36 * (1 - M.a)), q = r / w.radius; if (!da(p.x, p.y, w.radius)) return;
      leuchten(B.eisschein, p.x, p.y, r * 1.25, 0.55 * (1 - q * 0.5)); cx.globalAlpha = 1 - q * q * 0.45;
      kreis(p.x, p.y, r, EIS, 26, 0.8 + 0.5 * q, p.x); if (r > 40) { cx.globalAlpha *= 0.6; kreis(p.x, p.y, r * 0.74, EIS, 16, 0.6, 1); }
    },
    polar(S, p, w, M) {
      const q = auftauchen(p, 2) * Math.min(1, (p.dauer - p.rest) * 3), F = ['#7dffcf', '#7de0ff', '#a98bff', '#ff9ad5'];
      leuchten(B.gruen, M.x, M.y, w.radius * 1.15, 0.3 * q);
      for (let i = 0; i < 4; i++) {
        const R = w.radius * (0.98 - i * 0.2); cx.beginPath();
        for (let k = 0; k <= 44; k++) { const g = k / 44 * 6.283, r = R * (1 + 0.075 * Math.sin(g * (4 + i) + uhr * (1.6 + i * 0.4) * (i % 2 ? -1 : 1))); cx.lineTo(M.x + Math.cos(g) * r, M.y + Math.sin(g) * r); }
        cx.lineJoin = 'round'; cx.globalAlpha = 0.5 * q; cx.strokeStyle = BLEI; cx.lineWidth = 13; cx.stroke(); cx.globalAlpha = 0.62 * q; cx.strokeStyle = F[i]; cx.lineWidth = 8.5; cx.stroke();
      }
    },
    stern(S, p, w, M, da) {   // zeigt, wo der Stern einschlägt
      if (!da(p.x, p.y, w.radius)) return;
      const q = 1 - p.rest / p.dauer; cx.globalAlpha = 0.2 + 0.45 * q; cx.strokeStyle = '#ff9a2b'; cx.lineWidth = w.krater ? 4 : 2; cx.beginPath(); cx.arc(p.x, p.y, w.radius * (1.25 - 0.25 * q), 0, 6.283); cx.stroke();
    },
    wolke(S, p, w, M, da) {
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (!da(x, y, w.radius)) return; leuchten(B.lila, x, y, w.radius * 1.08, 0.5 * auftauchen(p));
      if (w.wirbel) { flach(strudelbild('blitz'), x, y, w.radius, uhr * 2.6, 0.5 * auftauchen(p)); flach(strudelbild('blitz'), x, y, w.radius * 0.6, uhr * 4.2, 0.45 * auftauchen(p)); }
    },
    bann(S, p, w, M, da) {   // zeichnet sich in den Boden, bevor er ausbricht
      const x = p.folgt ? M.x : p.x, y = p.folgt ? M.y : p.y; if (!da(x, y, p.r)) return;
      const q = 1 - Math.max(0, p.rest / p.dauer), f = elementVon(p); leuchten(B[SCHEIN[f]], x, y, p.r * 1.2, 0.5 * q); flach(drudenfuss(f), x, y, p.r * (0.55 + 0.45 * Math.sqrt(q)), (1 - q) * 0.9, 0.25 + 0.6 * q);
    },
    strudel(S, p, w, M, da) {
      const x = p.folgt ? M.x : p.x, y = p.folgt ? M.y : p.y; if (!da(x, y, p.r)) return;
      const q = auftauchen(p, 4) * Math.min(1, (p.dauer - p.rest) * 5), f = elementVon(p); leuchten(B[SCHEIN[f]], x, y, p.r * 1.25, 0.55 * q); flach(strudelbild(f), x, y, p.r * (0.7 + 0.3 * q), uhr * 5, (p.folgt ? 0.32 : 0.75) * q);
    },
    bruch(S, p, w, M, da) {   // das Eis spannt sich, bevor es birst
      if (!da(p.x, p.y, p.r)) return;
      const q = 1 - p.rest / p.dauer; leuchten(B.eisschein, p.x, p.y, p.r * 1.2, 0.3 + 0.35 * q); cx.globalAlpha = 0.85; kreis(p.x, p.y, p.r, EIS, 34, 1.1, p.x); cx.globalAlpha = 0.35 + 0.5 * q; cx.strokeStyle = '#e9fbff'; cx.lineWidth = 2.5; cx.lineJoin = 'round'; cx.beginPath();
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + p.x; cx.moveTo(p.x, p.y); for (let k = 1; k <= 5; k++) { const r = p.r * q * k / 5, b = a + (k % 2 ? 0.13 : -0.13); cx.lineTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); } }
      cx.stroke();
    },
    wall(S, p, w, M, da) { if (da(p.x, p.y, p.r)) { leuchten(B.eisschein, p.x, p.y, p.r * 1.3, 0.4 * auftauchen(p, 3)); zapfen(p, -1); } },
    kranz(S, p, w, M) { if (w.mahlt) flach(strudelbild('klinge'), M.x, M.y, w.radius + 70, uhr * 3 * p.sinn, 0.32 * auftauchen(p, 4) * Math.min(1, (p.dauer - p.rest) * 5)); },
    strahl(S, p, w, M) { const q = auftauchen(p, 6); band(M.x, M.y, strahlform(p, M.a), p.fest ? 4 : 26, p.lang || G.Wirken.STRAHL, w.radius * (0.4 + 0.6 * q), p.ton == null ? SONNE : [PRISMA[p.ton], PRISMA[p.ton]], 0.92 * q); },
    rad(S, p, w, M) {
      const q = auftauchen(p, 4), g = p.w - G.Wirken.radtempo(w) * p.sinn * N.DT * (1 - M.a);
      if (w.breit) { leuchten(B.gelb, M.x, M.y, 120, 0.7 * q); band(M.x, M.y, g, 26, w.radius, w.breit * (0.5 + 0.5 * q), SONNE, 0.92 * q); return; }
      leuchten(B.gelb, M.x, M.y, w.radius * 1.1, (w.scheibe ? 0.75 : 0.35) * q);
      for (let i = 0; i < w.anzahl; i++) band(M.x, M.y, g + i / w.anzahl * 6.283, 30, w.radius, 8, w.scheibe ? MITTAG : SONNE, 0.88 * q);
      if (!w.scheibe) return;   // nur wo auch zwischen den Strahlen alles brennt, zeigt ein Rand, wie weit
      cx.globalAlpha = 0.85 * q; cx.strokeStyle = BLEI; cx.lineWidth = 7; cx.beginPath(); cx.arc(M.x, M.y, w.radius + 4, 0, 6.283); cx.stroke(); cx.strokeStyle = '#ff9a2b'; cx.lineWidth = 3.4; cx.setLineDash([w.radius * 0.3, 4]); cx.lineDashOffset = -g * w.radius; cx.stroke(); cx.setLineDash([]);
    },
    prisma(S, p, w, M) {
      const q = auftauchen(p, 6), g = strahlform(p, M.a), l = p.l || G.Wirken.STRAHL; band(M.x, M.y, g, 26, l, w.radius * (0.4 + 0.6 * q), ['#fff6c9', '#ffe97a'], 0.92 * q);
      if (!p.l) return;
      const x = M.x + Math.cos(g) * l, y = M.y + Math.sin(g) * l;
      farbstrahlen(p, w).forEach(([d, f], i) => {
        const l = p.br && p.br[i]; band(x, y, g + d, 8, l || G.Wirken.BRUCH, w.radius * 0.8, [f, f], 0.85 * q); if (!l) return;
        for (const k of [-1, 1]) band(x + Math.cos(g + d) * l, y + Math.sin(g + d) * l, g + d + k * G.Wirken.GABEL, 4, G.Wirken.ZWEIG, w.radius * 0.6, [PRISMA[(i + 2 + k) % 5], f], 0.8 * q);
      });
    }
  };

  // Strudellinse: Was den Sog selbst trägt, dreht ihn blass unter sich
  const SOG = ['walze', 'flut', 'wolke', 'sichel', 'becken', 'rad', 'kranz'];
  function sog(p, w, M, da) {
    if (!w.traegt || p.klein || p.zurueck || !SOG.includes(p.art)) return;
    const eigen = p.art === 'rad' || p.art === 'kranz', x = eigen ? M.x : zw(p, 'x', M.a), y = eigen ? M.y : zw(p, 'y', M.a), r = w.radius + w.traegt[0]; if (da(x, y, r)) flach(strudelbild(elementVon(p)), x, y, r, uhr * 3.5, 0.34 * auftauchen(p, 4) * Math.min(1, p.t * 4 + 0.2));
  }
  // Der Wall steht auf dem Boden: Was hinter der Mitte ist (-1), liegt unter den Figuren, was davor ist (1), über ihnen
  function zapfen(p, seite) {
    const n = Math.round(p.r / 5.4), hoch = Math.min(1, (p.dauer - p.rest) * 5) * auftauchen(p, 3);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, s = Math.sin(a); if ((s < 0) !== (seite < 0)) continue; const g = 0.75 + 0.3 * ((i * 0.618) % 1), y = p.y + s * p.r; cx.globalAlpha = 0.9; stDreh(B.zapfen, p.x + Math.cos(a) * p.r, y - 14 * hoch, ((i * 7) % 5 - 2) * 0.07, g, g * hoch || 0.01); }
    cx.globalAlpha = 1;
  }

  // Wie weit ein Hieb gerade ausgeholt hat: [Fortschritt, von, bis, Drehsinn]
  const schwung = (p, M) => { const q = Math.max(0, Math.min(1, 1 - (p.rest + N.DT * (1 - M.a)) / p.dauer)), von = -1.3 * p.seite; return [q, von, von + 2.6 * (1 - (1 - q) ** 2) * p.seite, p.seite < 0]; };
  // Flächen, die über den Boden rollen oder streichen: über Spuren und Funden, aber immer unter Gegnern und Zauberin.
  // Über den Figuren liegt nur, was fliegt oder eine schmale Klinge ist, siehe OBEN
  const BODEN = {
    walze(S, p, w, M, da) {
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), q = auftauchen(p); if (!da(x, y, w.radius * 2)) return;
      leuchten(B.glutschein, x, y, w.radius * 1.9, 0.8 * q); cx.globalAlpha = q;
      if (!w.sog) { const s = w.radius * 2 / 114; stDreh(B.walze, x, y, uhr * 7 * (p.vx < 0 ? -1 : 1), s, s); return; }
      for (let i = 0; i < 6; i++) {   // Ringe, die nach oben weiter werden und schwanken
        const r = w.radius * (0.3 + i * 0.13), X = x + Math.sin(uhr * 6 + i * 0.9) * (3 + i * 2), Y = y + w.radius * 0.45 - i * w.radius * 0.33;
        const [s, k] = wirbelring(r, uhr * (11 - i) + i * 3); stDreh(s, X, Y, 0, k, k);
      }
    },
    flut(S, p, w, M, da) {
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (!da(x, y, w.radius)) return;
      cx.globalAlpha = 0.92 * auftauchen(p, 5); const s = w.radius / 98, g = richtung(p); if (!w.eis) for (const i of [2, 1]) { cx.globalAlpha *= 0.55; stDreh(B.flut, x - Math.cos(g) * i * 20, y - Math.sin(g) * i * 20, g, 0.8, s * (1 - i * 0.08)); cx.globalAlpha = 0.92 * auftauchen(p, 5); }
      stDreh(w.eis ? B.flut_e : B.flut, x, y, g, 1 + 0.08 * Math.sin(uhr * 14), s);
    },
    rad(S, p, w, M) { const g = p.w - G.Wirken.radtempo(w) * p.sinn * N.DT * (1 - M.a); if (w.breit) { schimmer(M.x, M.y, g, 26, w.radius, w.breit, '#ffd84a', auftauchen(p)); return; } for (let i = 0; i < w.anzahl; i++) schimmer(M.x, M.y, g + i / w.anzahl * 6.283, 30, w.radius, 9, '#ffd84a', auftauchen(p)); },
    mond(S, p, w, M, da) {
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), s = w.radius * 2 / 64, q = auftauchen(p); if (!da(x, y, 90)) return;
      leuchten(B.silber, x, y, w.radius * 1.8, 0.8 * q); cx.globalAlpha = q; stDreh(B.sichel, x, y, p.w + uhr * 3, s, s);
    },
    hieb(S, p, w, M) {   // die überstrichene Fläche. Die Klinge selbst liegt oben
      const [q, von, bis, um] = schwung(p, M), R = w.radius; cx.save(); cx.translate(M.x, M.y); cx.rotate(p.w);
      cx.beginPath(); cx.arc(0, 0, R, von, bis, um); cx.arc(0, 0, R * 0.52, bis, von + (bis - von) * 0.25, !um); cx.closePath();
      cx.globalAlpha = 0.6 * (1 - q * q); cx.fillStyle = '#c4d4f5'; cx.fill(); cx.strokeStyle = BLEI; cx.lineWidth = 3; cx.lineJoin = 'round'; cx.stroke(); cx.restore();
    }
  };

  const OBEN = {
    wall(S, p, w, M, da) { if (da(p.x, p.y, p.r)) zapfen(p, 1); },
    seele(S, p, w, M, da) {
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), f = elementVon(p); if (!da(x, y, 40)) return;
      const q = auftauchen(p, 4) * (p.t < 0.3 && p.traf.length === 0 ? 0.4 + p.t * 2 : 1), v = 1 + 0.06 * Math.sin(uhr * 9 + p.y * 0.05);
      leuchten(B[SCHEIN[f]], x, y, 34, 0.75 * q); cx.globalAlpha = q;
      if (p.bild === 'vogel') { for (const i of [2, 1]) { cx.globalAlpha = q * 0.25 * (3 - i); stDreh(B.flamme, x - p.vx * 0.035 * i, y - p.vy * 0.035 * i, richtung(p) - 1.571, 0.9 - i * 0.2, 0.9 - i * 0.2); } cx.globalAlpha = q; stDreh(B.vogel, x, y, richtung(p), 1, 0.78 + 0.26 * Math.sin(uhr * 17 + p.x * 0.01)); }
      else if (p.bild === 'schwert') stDreh(B.schwert, x, y, richtung(p) + 1.571, 1.05, 1.05);
      else { cx.globalAlpha = 0.3 * q; stDreh(B['geist_' + f], x - p.vx * 0.04, y - p.vy * 0.04, p.vx * 0.0014, 0.85, 0.85); cx.globalAlpha = 0.92 * q; stDreh(B['geist_' + f], x, y, p.vx * 0.0014, v, 2 - v); }
    },
    ball(S, p, w, M, da) {
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (!da(x, y, 60)) return;
      const g = Math.atan2(p.zy - p.y, p.zx - p.x), h = Math.sin(Math.PI * (1 - p.rest / p.dauer)) * 26;
      for (let i = 3; i; i--) { cx.globalAlpha = 0.5 - i * 0.12; stDreh(B.flamme, x - Math.cos(g) * i * 11, y - h - Math.sin(g) * i * 11, g - 1.571, 1.1 - i * 0.2, 1.1 - i * 0.2); }
      cx.globalAlpha = 1; leuchten(B.glutschein, x, y - h, 48, 0.7); stDreh(B.ball, x, y - h, uhr * 9, 1, 1);
    },
    stern(S, p, w) {
      const q = Math.max(0, p.rest / p.dauer), x = p.x + 90 * q, y = p.y - 380 * q;
      if (w.krater) { leuchten(B.glutschein, x, y, w.radius * 1.5, 0.9); const s = w.radius / 74; stDreh(B.walze, x, y, uhr * 2, s, s); } else { cx.globalAlpha = 0.5; stDreh(B.flamme, x + 6, y - 24, 0.23, 1, 1.8); cx.globalAlpha = 1; const s = p.klein ? 0.7 : 1; stDreh(B.stern, x, y, uhr * 7, s, s); }
    },
    scherbe(S, p, w, M, da) { const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a); if (da(x, y, 20)) stDreh(B.scherbe, x, y, richtung(p), 0.95, 0.95); },
    wolke(S, p, w, M, da) {
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a) - 46 + Math.sin(uhr * 2 + p.t) * 3; if (!da(x, y, 90)) return;
      const q = 0.9 * auftauchen(p) * Math.min(1, (p.dauer - p.rest) * 4), s = (p.klein ? 0.3 : 0.75) + w.radius / 420;
      // Über der Zauberin wird sie durchscheinend, damit man sie nie aus den Augen verliert
      const zx = S.ax + (S.x - S.ax) * M.a, zy = S.ay + (S.y - S.ay) * M.a;
      const eine = (x, y, s) => { const d = Math.hypot((x - zx) / (B.wolke.w * s / 2 + 16), (y - zy) / (B.wolke.h * s / 2 + 32)); cx.globalAlpha = q * (0.28 + 0.72 * grenze((d - 0.65) / 0.45)); stDreh(B.wolke, x, y, 0, s, s); };
      if (!w.wirbel) { eine(x, y, s); return; }
      for (const [k, o] of [0, 1, 2, 3].map(k => [k, Math.sin(uhr * 2.6 + k * 1.571)]).sort((a, b) => a[1] - b[1])) eine(x + Math.cos(uhr * 2.6 + k * 1.571) * w.radius * 0.5, y + o * w.radius * 0.24, s * 0.62);
    },
    flasche(S, p, w, M) { const q = 1 - p.rest / p.dauer; stDreh(B.flasche, zw(p, 'x', M.a), zw(p, 'y', M.a) - Math.sin(Math.PI * Math.min(1, q)) * 58, q * 9, 1, 1); },
    strahl(S, p, w, M) { schimmer(M.x, M.y, strahlform(p, M.a), p.fest ? 4 : 26, p.lang || G.Wirken.STRAHL, w.radius, p.ton == null ? '#ffd84a' : PRISMA[p.ton], auftauchen(p, 6)); const v = p.fest ? 0 : 26; leuchten(B.gelb, M.x + Math.cos(p.w) * v, M.y + Math.sin(p.w) * v, 34, 0.9 * auftauchen(p, 6)); },
    prisma(S, p, w, M) {
      const q = auftauchen(p, 6), g = strahlform(p, M.a), l = p.l || G.Wirken.STRAHL; schimmer(M.x, M.y, g, 26, l, w.radius, '#ffe97a', q); if (!p.l) return;
      const x = M.x + Math.cos(g) * l, y = M.y + Math.sin(g) * l; leuchten(B.silber, x, y, 34, 0.9 * q);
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
      const g = p.w - 3.1 * (w.schnell || 1) * p.sinn * N.DT * (1 - M.a), q = auftauchen(p, w.ausfall ? 99 : 4) * Math.min(1, (p.dauer - p.rest) * 5);
      for (let i = 0; i < w.anzahl; i++) {
        const b = g + i / w.anzahl * 6.283; cx.globalAlpha = 0.35 * q; cx.strokeStyle = w.schnell ? '#b48cf5' : '#c4d4f5'; cx.lineCap = 'round'; cx.lineWidth = w.schnell ? 11 : 8; cx.beginPath(); cx.arc(M.x, M.y, w.radius, b - p.sinn * 0.2, b - p.sinn * (w.schnell ? 0.8 : 0.55), p.sinn > 0); cx.stroke();
        cx.globalAlpha = q; stDreh(B.schwert, M.x + Math.cos(b) * w.radius, M.y + Math.sin(b) * w.radius, b + (p.sinn > 0 ? 3.1416 : 0), 1.05, 0.95);
      }
    },
    sichel(S, p, w, M, da) {
      const x = zw(p, 'x', M.a), y = zw(p, 'y', M.a), s = w.radius * 2 / 64 * (p.splitter ? 0.62 : 1); if (!da(x, y, 60)) return;
      cx.globalAlpha = 0.3; stDreh(B.sichel, x - p.vx * 0.03, y - p.vy * 0.03, uhr * 17 - 0.7, s, s); cx.globalAlpha = 1; stDreh(B.sichel, x, y, uhr * 17, s, s);
    },
  };

  // ---------- Malen ----------
  // Kurzes Aufblitzen auf Münzen. q: Stelle im Umlauf von 0 bis 1, nur am Anfang ist etwas zu sehen
  function glanz(x, y, q) { if (q > 0.25) return; const r = 13 * Math.sin(q * 4 * Math.PI), k = r * 0.16; cx.fillStyle = '#fffdf0'; cx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.7854, l = i % 2 ? k : r; cx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } cx.fill(); }
  const st = (s, x, y) => cx.drawImage(s.c, x - s.w / 2, y - s.h / 2, s.w, s.h);
  function stDreh(s, x, y, w, sx, sy) { cx.save(); cx.translate(x, y); if (w) cx.rotate(w); cx.scale(sx || 1, sy || 1); cx.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); cx.restore(); }
  const streu = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // Bahn eines Anführers, der sich zum Sprung duckt oder gerade springt: [Richtung, Länge, wie weit er ausgeholt hat], sonst null
  function sprungbahn(S, e) {
    if (e.art !== 'vampir' || !e.z || e.leben <= 0) return null;
    const P = G.KI.SPRUNG, v = P.tempo * (e.lang > 0 ? G.Feld.LANGSAM : 1);
    return e.z === 1 ? [Math.atan2(S.y - e.y, S.x - e.x), v * P.dauer, Math.min(1, e.t / P.ducken)] : [e.w, v * Math.max(0, P.dauer - e.t), 1];
  }
  const spurbild = () => vorrat('sprungspur', 200, 56, x => {   // nach rechts, vorne spitz. So breit wie der Treffer
    x.beginPath(); x.moveTo(-98, -25); x.lineTo(70, -25); x.lineTo(98, 0); x.lineTo(70, 25); x.lineTo(-98, 25); x.closePath();
    x.fillStyle = '#ff244070'; x.fill(); x.strokeStyle = '#ff5468'; x.lineWidth = 3; x.stroke();
    x.strokeStyle = '#ffd0d0'; x.lineWidth = 5; for (const m of [-50, 0, 50]) { x.beginPath(); x.moveTo(m - 8, -13); x.lineTo(m + 6, 0); x.lineTo(m - 8, 13); x.stroke(); }
  });
  function spur(x, y, [w, lang, q], deckt) {
    if (lang < 8) return;
    const s = spurbild(); cx.save(); cx.translate(x, y); cx.rotate(w); cx.globalAlpha = deckt * (0.35 + 0.65 * q); cx.drawImage(s.c, 0, -s.h / 2, lang, s.h); cx.restore();
  }
  // Hinter jedem Dorn ein Schweif gegen die Flugrichtung. Den hellen Rand trägt der Dorn selbst
  const dornspur = () => vorrat('dornspur', 124, 28, x => {
    const v = x.createLinearGradient(-60, 0, 0, 0); v.addColorStop(0, '#ff3b7a00'); v.addColorStop(1, '#ff3b7acc'); x.fillStyle = v; x.beginPath(); x.moveTo(-60, 0); x.lineTo(0, -10); x.lineTo(0, 10); x.closePath(); x.fill();
  });
  const reihe = [];

  function malen(stand, a, dt) {
    if (!bereit) return;
    const S = stand.nacht, k = px * zoom;
    if (abgang) { abgangWelt(S, S.x, S.y, dt); dt *= abgang.sieg ? 0.7 : 0.5; }   // die Welt läuft langsamer aus
    uhr += dt; beben *= Math.pow(0.002, dt); schmerz = Math.max(0, schmerz - dt * 3);
    const ip = (o, n) => o['a' + n] + (o[n] - o['a' + n]) * a;
    const X = ip(S, 'x'), Y = ip(S, 'y'), hb = breit / zoom / 2, ho = hoch * MITTE / zoom, hu = hoch * (1 - MITTE) / zoom;
    const bx = beben > 0.3 ? zufall(-beben, beben) : 0, by = beben > 0.3 ? zufall(-beben, beben) : 0;
    cx.setTransform(k, 0, 0, k, (hb - X + bx) * k, (ho - Y + by) * k);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    const da = (x, y, r) => x > X - hb - r && x < X + hb + r && y > Y - ho - r && y < Y + hu + r;

    for (let i = Math.floor((X - hb - 20) / KACHEL); i * KACHEL < X + hb + 20; i++) for (let j = Math.floor((Y - ho - 20) / KACHEL); j * KACHEL < Y + hu + 20; j++) cx.drawImage(B.boden.c, i * KACHEL, j * KACHEL, KACHEL + 0.6, KACHEL + 0.6);
    const morgen = Math.max(0, Math.min(1, (N.minute(S) - 6) / 4));
    cx.globalCompositeOperation = 'lighter';
    if (morgen) { cx.fillStyle = 'rgba(190,70,60,' + 0.16 * morgen + ')'; cx.fillRect(X - hb - 20, Y - ho - 20, 2 * hb + 40, ho + hu + 40); }
    cx.globalAlpha = 0.34 + 0.03 * Math.sin(uhr * 3); st(B.licht, X, Y); cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'source-over';
    // Rosetten im Boden und Trümmer. Alles liegt hinter den Figuren und versperrt keinen Weg
    const verteilen = (Z, rand, was) => {
      for (let i = Math.floor((X - hb - rand) / Z) - 1; i * Z < X + hb + rand; i++) for (let j = Math.floor((Y - ho - rand) / Z) - 1; j * Z < Y + hu + rand; j++) {
        const n = was(streu(i, j)), x = (i + 0.2 + 0.6 * streu(j, i + 99)) * Z, y = (j + 0.2 + 0.6 * streu(i + 7, j)) * Z;
        if (n && da(x, y, rand)) st(B[n], x, y);
      }
    };
    verteilen(940, 130, r => r < 0.55 && 'rosette');
    verteilen(230, 70, r => r < 0.12 ? 'schutt' : r < 0.2 ? 'saeule' : r < 0.27 ? 'umgestuerzt' : r < 0.34 && 'mauer');
    const mitte = { x: X, y: Y, a };
    for (const p of S.wirkungen) if (!(p.warte > 0) && S.W.zauber[p.id]) { const w = G.Wirken.werteVon(S, p); sog(p, w, mitte, da); if (UNTEN[p.art]) UNTEN[p.art](S, p, w, p.fest ? { x: p.x, y: p.y, a: mitte.a } : mitte, da); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    if (S.panzer) leuchten(B.eisschein, X, Y, G.Wirken.WEHR * (1 + S.W.weite) * 1.2, 0.4 + 0.08 * Math.sin(uhr * 3));
    // Fenster, Glut und Münzen liegen unter allen Figuren, ebenso der Schein von Truhen, Schreinen und Sammelsteinen. Die Dinge selbst malt schaetze()
    const muenzen = [], seltene = [], schaetzeDa = S.orte.filter(o => o.art !== 'fenster' && da(o.x, o.y, 130) && !(fall && o.x === fall.fx && o.y === fall.fy + 70));   // die Truhe am Fenster erst nach der Wahl
    for (const o of S.orte) if (o.art === 'fenster' && da(o.x, o.y, 330)) {   // glimmt zerbrochen und strahlt, wenn es wieder ganz ist
      const f = fensterart(o), ganz = (o.ganz && !(fall && fall.t < FALL.ganz && o.x === fall.fx && o.y === fall.fy)) || !o.birgt, R = ganz ? 320 : 180 + 16 * Math.sin(uhr * (o.waechter ? 7 : 2)), l = B[SCHEIN[f]] || B.goldschein;
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = ganz ? 0.9 : 0.55; cx.drawImage(l.c, o.x - R, o.y - 80 - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; st(B['fenster_' + f + (ganz ? 1 : 0)], o.x, o.y - 80);
    }
    for (const f of S.funde) { if (f.rot || f.art === 'trank' || f.art === 'sog') { if (da(f.x, f.y, 60)) seltene.push(f); continue; } if (f.art === 'gold') { muenzen.push(f); continue; } const x = ip(f, 'x'), y = ip(f, 'y'); if (da(x, y, 20)) st(f.n >= 8 ? B.glut3 : f.n > 1 ? B.glut2 : B.glut1, x, y); }
    for (const f of muenzen) { const x = ip(f, 'x'), y = ip(f, 'y'); if (da(x, y, 30)) { st(B.gold, x, y); glanz(x + 6, y - 6, (uhr * 0.6 + f.n * 0.37) % 1); } }   // Münzen über der Glut
    for (const o of schaetzeDa) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5; cx.drawImage((o.art === 'truhe' ? B.goldschein : B.eisschein).c, o.x - 115, o.y - 125, 230, 230); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    for (const f of seltene) if (f.rot) leuchten(B.glutschein, ip(f, 'x'), ip(f, 'y'), 58, 0.55 + 0.25 * Math.sin(uhr * 4 + f.n));

    for (const p of S.wirkungen) if (!(p.warte > 0) && BODEN[p.art] && S.W.zauber[p.id]) { BODEN[p.art](S, p, G.Wirken.werteVon(S, p), p.fest ? { x: p.x, y: p.y, a: mitte.a } : mitte, da); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    effekte(true, dt);

    // Figuren von hinten nach vorn: erst die Menge, darüber Truhen, Schreine, Tränke, Sog und Sammelsteine, damit man sie im Gedränge findet,
    // darüber Anführer, Wächter und Endgegner, denn ihre Angriffe muss man kommen sehen
    const vorn = e => e.art === 'engel' ? 2 : e.elite ? 1 : 0;
    const schaetze = () => { for (const o of schaetzeDa) st(B[o.art], o.x, o.y - 10); for (const f of seltene) { const s = f.rot ? 1 + 0.07 * Math.sin(uhr * 4 + f.n) : 1; stDreh(B[f.rot ? 'glutrot' : f.art], ip(f, 'x'), ip(f, 'y'), 0, s, s); } };
    reihe.length = 0; const springer = S.gegner.filter(e => e.z && !abgang && da(e.x, e.y, 70)).map(e => [e, sprungbahn(S, e)]).filter(p => p[1]).sort((p, q) => Math.hypot(p[0].x - S.x, p[0].y - S.y) - Math.hypot(q[0].x - S.x, q[0].y - S.y));
    for (const [e, b] of springer) spur(ip(e, 'x'), ip(e, 'y'), b, 1);
    for (const e of S.gegner) {
      if (abgang && abgang.sieg && (abgang.weg.has(e.nr) || Math.hypot(e.x - X, e.y - Y) < abgang.r)) { if (!abgang.weg.has(e.nr)) { abgang.weg.add(e.nr); splittern(e.x, e.y, FARBEN[e.art], 4, 120, 6); } continue; }
      e.art === 'engel' || da(ip(e, 'x'), ip(e, 'y'), 70) ? reihe.push(e) : 0; }
    reihe.sort((p, q) => vorn(p) - vorn(q) || p.y - q.y);
    let gelegt = false;
    for (const e of reihe) {
      if (!gelegt && vorn(e)) { schaetze(); gelegt = true; }
      const [x, y] = druck(ip(e, 'x'), ip(e, 'y'), X, Y);
      const bild = e.art + (e.elite ? '!' : ''), s = B[bild + (e.starr > 0 ? '_e' : e.wund ? '_w' : e.lang > 0 ? '_k' : '')];
      const fuss = Math.max(e.r + 3, s.h * 0.44);   // so weit reicht die Figur unter ihre Mitte, der Trefferkreis sitzt im Körper
      cx.globalAlpha = 0.5; cx.drawImage(B.schatten.c, x - e.r * 1.4, y + fuss - e.r * 0.65, e.r * 2.8, e.r * 1.1); cx.globalAlpha = 1;
      if (e.elite) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5; const m = { eisig: B.eisschein, dornig: B.lila }[e.elite] || B.goldschein; const R = e.elite === 'eisig' ? 138 : 62; cx.drawImage(m.c, x - R, y - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
      if (e.art === 'engel' && e.z === 1) {
        cx.save(); cx.translate(x, y); cx.rotate(e.w); cx.globalAlpha = 0.18 + 0.3 * Math.min(1, e.t); cx.fillStyle = '#ff3b30'; cx.fillRect(0, -30, 350, 60); cx.restore(); cx.globalAlpha = 1;
      }
      const u = e.starr > 0 || G.Nacht.haelt(e) ? 0 : uhr, wuchs = Math.min(1, (S.zeit - e.seit + a) / 9);
      let w = 0, sx = 1, sy = 1, dy = 0;
      if (e.art === 'fledermaus') { sx = 0.72 + 0.28 * Math.abs(Math.sin(u * 11 + e.nr)); dy = -6 + Math.sin(u * 4 + e.nr) * 3; }
      else if (e.art === 'vampir') { if (e.z === 1) { sy = 0.8; sx = 1.1; } else w = e.z === 2 ? Math.cos(e.w) * 0.4 : Math.sin(u * 7 + e.nr) * 0.06; }   // duckt sich, dann springt er
      else if (e.art === 'engel') { w = e.z === 1 ? zufall(-0.03, 0.03) : Math.sin(u * 2.4) * 0.035; sy = 1 + Math.sin(u * 3) * 0.02; if (e.z === 3) sx = sy = 1 + 0.18 * Math.min(1, e.t / 0.7); }
      else if (e.art === 'succubus') { dy = -4 + Math.sin(u * 3.4 + e.nr) * 3; if (e.z === 1) sx = sy = 1 + 0.12 * Math.min(1, e.t / 0.5); }
      else { w = Math.sin(u * 5.5 + e.nr) * 0.09; sy = 1 + Math.sin(u * 11 + e.nr) * 0.04; }
      if (e.elite === 'dornig' && e.tt > 3.8) { const q = 1 + 0.25 * Math.min(1, (e.tt - 3.8) / 0.5); sx *= q; sy *= q; }
      const my = y + fuss - s.h / 2 * sy + dy;
      stDreh(s, x, my, w, sx * wuchs, sy * wuchs);
      if (e.brand > 1) { const q = uhr * 10 + e.nr; stDreh(B.flamme, x + Math.sin(q * 0.2) * e.r * 0.4, y - 1, 0.15 * Math.sin(q), 0.65, 0.7 + 0.15 * Math.sin(q * 1.3)); }
      if (e.weihe > 0) st(heiligenschein(), x, y - e.r - 6);
      if (e.art === 'succubus' && e.z === 1) {   // ihre Kugel leuchtet auf, bevor sie wirft
        const R = 12 + 26 * Math.min(1, e.t / 0.6); cx.globalCompositeOperation = 'lighter'; cx.drawImage(B.rosa.c, x + s.w * 0.29 - R, my - s.h * 0.25 - R, 2 * R, 2 * R); cx.globalCompositeOperation = 'source-over';
      }
      if (e.elite && e.leben < e.voll) { const b = 58, Y0 = y + fuss - s.h - 6; cx.fillStyle = BLEI; cx.fillRect(x - b / 2 - 1.5, Y0 - 1.5, b + 3, 7); cx.fillStyle = '#ff3b57'; cx.fillRect(x - b / 2, Y0, b * Math.max(0, e.leben / e.voll), 4); }
    }
    if (!gelegt) schaetze();
    // Auch im Gedränge soll man den Sprung kommen sehen: Bahn und Glut liegen zart über den Figuren, die Bahn aber nur bei
    // den sechs nächsten, sonst wird spät in der Nacht alles rot
    springer.forEach(([e, b], i) => {
      const x = ip(e, 'x'), y = ip(e, 'y'), R = 34 + 26 * b[2]; if (i < 6) spur(x, y, b, 0.4);
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.95; cx.drawImage(B.rot.c, x - R, y - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    });
    if (abgang && !abgang.sieg) abgangVor(X, Y, hb, ho, hu);
    if (fall && !abgang) { fallBild(X, Y, hb, ho, hu, dt); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    if (!abgang || !abgang.bruch) zauberin(S, X, Y);   // immer obenauf, damit sie im Gedränge sichtbar bleibt
    for (const p of S.wirkungen) if (!(p.warte > 0) && OBEN[p.art] && S.W.zauber[p.id]) { OBEN[p.art](S, p, G.Wirken.werteVon(S, p), p.fest ? { x: p.x, y: p.y, a: mitte.a } : mitte, da); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    // Scherben und Effekte
    for (const s of scherben) {
      s.t += dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.d += s.vd * dt;
      const q = s.t / s.l; if (q >= 1) continue;
      cx.globalAlpha = 1 - q * q; stDreh(splitterbild(s.f, s.v), s.x, s.y, s.d, s.g / 9, s.g / 9);
    }
    scherben = scherben.filter(s => s.t < s.l);
    zahlen = 0;
    effekte(false, dt);
    fx = fx.filter(f => f.t < f.dauer);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    // Dornen der Gegner liegen über allen Effekten, damit man sie im Gedränge kommen sieht
    for (const p of S.feind) { const x = ip(p, 'x'), y = ip(p, 'y'), w = Math.atan2(p.vy, p.vx), q = 1 + 0.08 * Math.sin(uhr * 12); if (da(x, y, 50)) { stDreh(dornspur(), x, y, w, q, q); stDreh(B.dornfeind, x, y, w); } }

    // Bildschirmebene
    cx.setTransform(px, 0, 0, px, 0, 0);
    cx.drawImage(B.dunkel, 0, 0, breit, hoch);
    if (abgang) { abgangBild(); return; }
    const not = S.leben / S.W.leben < 0.3 ? 0.16 + 0.08 * Math.sin(uhr * 6) : 0, rot = Math.max(not, schmerz * 0.28);
    if (rot > 0.01) { const g = cx.createRadialGradient(breit / 2, hoch * MITTE, breit * 0.4, breit / 2, hoch * MITTE, hoch * 0.6); g.addColorStop(0, 'rgba(220,20,50,0)'); g.addColorStop(1, 'rgba(220,20,50,' + rot + ')'); cx.fillStyle = g; cx.fillRect(0, 0, breit, hoch); }
    zeiger(S, X, Y, ho);
    if (stick.an) {
      cx.globalAlpha = 0.5; cx.lineWidth = 3; cx.strokeStyle = '#ffcf45'; cx.fillStyle = '#0b0d14'; cx.beginPath(); cx.arc(stick.x, stick.y, 34, 0, 6.283); cx.stroke(); cx.globalAlpha = 0.22; cx.fill();
      cx.globalAlpha = 0.85; cx.drawImage(B.glut3.c, stick.kx - 24, stick.ky - 24, 48, 48); cx.globalAlpha = 1;
    }
  }
  // Gezeichnet mit der Mitte auf (x, y), dort sitzt auch die Trefferzone und dorthin fliegt die Glut
  function zauberin(S, x, y) {
    const s = B.zauberin, geht = S.geht, w = geht ? Math.sin(uhr * 9) * 0.06 : Math.sin(uhr * 2) * 0.015, dy = geht ? -Math.abs(Math.sin(uhr * 9)) * 3 : 0;
    const fuss = y + s.h / 2;
    cx.globalAlpha = 0.6; cx.drawImage(B.schatten.c, x - 24, fuss - 9, 48, 18); cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5; st(B.glutschein, x, y - 13); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    if (S.schon > 0 && !abgang) cx.globalAlpha = 0.55;   // durchscheinend, solange nichts sie verletzt
    stDreh(schmerz > 0.6 || (abgang && !abgang.sieg) ? B.zauberin_w : s, x, y + dy, w, S.blick, 1); cx.globalAlpha = 1;
    for (let i = 0; i < S.panzer; i++) {   // je Schicht eine Hülle aus Eisscheiben
      const R = 37 + i * 8, d = uhr * (i % 2 ? -0.35 : 0.35), p = q => [x + Math.cos(q) * R, y + Math.sin(q) * R * 1.12];
      cx.lineJoin = 'round'; cx.beginPath(); for (let k = 0; k <= 7; k++) cx.lineTo(...p(d + k / 7 * 6.283)); cx.closePath();
      cx.globalAlpha = 0.13; cx.fillStyle = '#a9e8ff'; cx.fill(); cx.globalAlpha = 0.85; cx.strokeStyle = BLEI; cx.lineWidth = 5.5; cx.stroke(); cx.strokeStyle = i % 2 ? '#6cc9f5' : '#d9f7ff'; cx.lineWidth = 2.6; cx.stroke(); cx.globalAlpha = 1;
    }
    const b = 46; cx.fillStyle = BLEI; cx.fillRect(x - b / 2 - 2, fuss + 5, b + 4, 10); cx.fillStyle = '#ff3b57'; cx.fillRect(x - b / 2, fuss + 7, b * Math.max(0, S.leben / S.W.leben), 6);
  }
  // Pfeile am Rand zeigen auf Fenster, Schreine und den Endgegner, von allen Truhen aber nur auf die nächste
  function gezeigt(S) {
    const weit = o => (o.x - S.x) ** 2 + (o.y - S.y) ** 2, truhe = S.orte.filter(o => o.art === 'truhe').sort((a, b) => weit(a) - weit(b))[0];
    return S.orte.filter(o => !o.ganz && (o.art !== 'truhe' || o === truhe));
  }
  // Unter der Anzeige oben bleibt Platz für das Zeichen samt Pfeil. Wie weit sie reicht, misst app.js und meldet es mit frei()
  const PFEIL = 36; let randZiel = 138, randOben = 138;
  function frei(unterkante, sofort) { randZiel = unterkante + PFEIL + 6; if (sofort) randOben = randZiel; }
  // Wo steht das Zeichen für ein Ziel? null, wenn das Ziel selbst zu sehen ist
  function randplatz(sx, sy) {
    const l = PFEIL, r = breit - PFEIL, o = randOben, u = hoch - 64; if (sx > l - 14 && sx < r + 14 && sy > o - 20 && sy < u + 20) return null;
    const mx = breit / 2, my = hoch * MITTE, dx = sx - mx, dy = sy - my, k = Math.min(dx ? (dx > 0 ? r - mx : mx - l) / Math.abs(dx) : 9, dy ? (dy > 0 ? u - my : my - o) / Math.abs(dy) : 9);
    return [mx + dx * k, my + dy * k, Math.atan2(dy, dx)];
  }
  function zeiger(S, X, Y, ho) {
    randOben += (randZiel - randOben) * 0.15;
    const ziele = gezeigt(S).map(o => o.art === 'fenster' ? [o.x, o.y - 60, fensterart(o)] : [o.x, o.y, o.art]);
    const e = S.endgegner && S.gegner.find(g => g.nr === S.endgegner); if (e) ziele.push([e.x, e.y, 'engel']);
    for (const [x, y, art] of ziele) {
      const platz = randplatz((x - X) * zoom + breit / 2, (y - Y + ho) * zoom); if (!platz) continue;
      const [zx, zy, w] = platz, s = B['rand_' + art], spitze = (d, a) => [zx + Math.cos(w + a) * d, zy + Math.sin(w + a) * d];
      vieleck(cx, [spitze(PFEIL, 0), spitze(27, 0.36), spitze(27, -0.36)]); cx.fillStyle = G.Grafik.RANDFARBE[art]; cx.fill(); cx.strokeStyle = BLEI; cx.lineWidth = 2; cx.stroke();
      cx.drawImage(s.c, zx - s.w / 2, zy - s.h / 2, s.w, s.h);
    }
  }
  const leeren = () => { fx = []; scherben = []; beben = 0; schmerz = 0; abgang = fall = null; };

  G.Leinwand = { anlegen, groesse, malen, ereignis, leeren, sparen, stick, gezeigt, frei, randplatz, sprungbahn, MITTE, ABGANG, FALL, bereit: () => bereit, voll: () => feinheit >= 2 };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
