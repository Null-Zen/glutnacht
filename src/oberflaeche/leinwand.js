// Zeichnet die Burgruine und alles darin auf die Leinwand. Liest den Spielstand nur, ändert ihn nie.
(function (G) {
  'use strict';
  const Gr = G.Grafik, N = G.Nacht, BLEI = Gr.BLEI;
  const BREITE = N.BREITE;
  const MITTE = 0.52;           // Höhe der Zauberin auf dem Bildschirm
  const KACHEL = 780;
  const FARBEN = {
    daemon: ['#ef4640', '#c22a30', '#ff7a4a'], fledermaus: ['#a44cf0', '#6a2fb8', '#ff5f8a'], gargoyle: ['#8ba0b8', '#50617a', '#5ff0ff'],
    succubus: ['#e04aa6', '#7a45c4', '#ffc24a'], vampir: ['#c81e3c', '#3a3f6b', '#f4e4e6'], engel: ['#474d78', '#8089bd', '#ff7a1e', '#e0a83a'],
    skelett: ['#fff4d8', '#d8c8a4', '#6a2440'], gespenst: ['#c8f5d4', '#8fd8ac', '#5fae86'], werwolf: ['#a06c40', '#5a3820', '#d8b384'], ritter: ['#aab4cc', '#5a6480', '#d9a63c', '#c0284a'],
    aschdaemon: ['#4d4756', '#2c2836', '#ffb52e'], blutfledermaus: ['#e8343c', '#84141f', '#ffb13a'], lavagargoyle: ['#4f3e50', '#251c28', '#ff8a1e'], fuerst: ['#e8e2ee', '#5c2a78', '#c99a2e'], sarg: ['#8a3aa8', '#54206c', '#ffcf45', '#8c93b4']
  };
  // Je Element: Farbe der Schadenszahlen, Schein der Fenster, Farben der Splitter
  const ZAHLFARBE = { feuer: '#ffb35c', eis: '#a9e8ff', blitz: '#d8c9ff', wasser: '#7df0d6', licht: '#ffe97a', klinge: '#e8eefb', vergeltung: '#ff86ba' };
  const { truhe, schrein, engel, sarg, schlaf, ...FENSTERLICHT } = G.Grafik.RANDFARBE;   // Farben der Fenster je Element
  const EIS = ['#d9f7ff', '#8fe4ff', '#4fb8f0'], FEUER = ['#ffe08a', '#ff9a2b', '#e8480f', '#ffc53d'], GOLD = ['#ffcf45', '#ffe08a', '#c9762f'], ROT = ['#ff8fa0', '#ff2f4f', '#fff0d8'];
  const SPLITTER = { feuer: FEUER, eis: EIS, blitz: ['#fff6c9', '#b9a0ff', '#8f7bff'], wasser: ['#d9fff6', '#7df0d6', '#1fae94'], licht: ['#fffbe0', '#ffe97a', '#f0a92c'], klinge: ['#f4f8ff', '#a9bbdc', '#ffcf45'], gabe: GOLD };
  const fensterart = o => o.birgt ? G.Zauber.FORMEN[o.birgt].element : o.element;
  let cv, cx, px = 2, breit = 428, hoch = 926, zoom = 1, B = {}, fx = [], scherben = [], uhr = 0, beben = 0, schmerz = 0, bereit = false, abgang = null, fall = null, gefallen = null;   // gefallen: der zuletzt besiegte Wächter oder der Endgegner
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
  // Glut, die von unten durch die Figur schlägt. Sie behält ihre Zeichnung
  function durchgluehen(s) {
    const c = leer(s.c.width, s.c.height), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#d8330c'); g.addColorStop(0.55, '#ff7a1c'); g.addColorStop(1, '#ffd23f');
    x.drawImage(s.c, 0, 0); x.fillStyle = g;
    for (const [art, a] of [['hard-light', 0.45], ['lighter', 0.3]]) { x.globalCompositeOperation = art; x.globalAlpha = a; x.fillRect(0, 0, c.width, c.height); }
    x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(s.c, 0, 0);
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
    const STEIN = ['#323c53', '#353f57', '#303a50', '#37415a', '#333d55', '#343e56'], MOOS = ['#313d50', '#33404f'];
    x.setTransform(k, 0, 0, k, 0, 0); x.lineJoin = 'round'; x.lineCap = 'round'; x.fillStyle = '#242c3f'; x.fillRect(0, 0, KACHEL, KACHEL);
    let y = 0;
    for (const h of HOEHEN) {
      const n = 6 + Math.floor(r() * 3), teile = []; let summe = 0;
      for (let i = 0; i < n; i++) { teile.push(0.7 + r()); summe += teile[i]; }
      let X = r() * KACHEL;
      for (const t of teile) {
        const w = t / summe * KACHEL, e = () => 2 + r() * 5, l = r(), farbe = l < 0.07 ? '#2a3348' : l < 0.2 ? MOOS[Math.floor(r() * 2)] : STEIN[Math.floor(r() * STEIN.length)];
        const p = [[X + e(), y + e()], [X + w - e(), y + e()], [X + w - e(), y + h - e()], [X + e(), y + h - e()]], riss = l > 0.72, q = 0.3 + r() * 0.4, o = 0.3 + r() * 0.4;
        for (const d of [0, -KACHEL]) {
          const weg = v => { x.beginPath(); v.forEach((a, i) => i ? x.lineTo(a[0] + d, a[1]) : x.moveTo(a[0] + d, a[1])); };
          weg(p); x.closePath(); x.fillStyle = farbe; x.fill();
          if (l < 0.07) continue;
          x.strokeStyle = 'rgba(150,170,215,0.07)'; x.lineWidth = 1.6; weg([p[3], p[0], p[1]]); x.stroke();
          if (riss) { x.strokeStyle = '#262e42'; x.lineWidth = 1.8; weg([[X + w * q, p[0][1]], [X + w * (q + 0.08), y + h * o], [X + w * o, y + h * (o + 0.2)], [X + w * (o + 0.05), p[2][1]]]); x.stroke(); }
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
    g.addColorStop(0, '#05060b00'); g.addColorStop(1, '#05060b80');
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
      if (G.Regie.GROSSE.includes(a)) nimm(a + '!', backen(Gr.figur(a), w * K * 1.65, h * K * 1.65));
    }
    nimm('glut1', backen(Gr.klein('glut'), 19, 19, '#ff7a1c')); nimm('glut2', backen(Gr.klein('glut'), 25, 25, '#ff7a1c')); nimm('glut3', backen(Gr.klein('glut'), 33, 33, '#ffb52e', 10));
    [30, 41, 54].forEach((g, i) => nimm('glutrot' + (i + 1), backen(Gr.klein('glutrot'), g, g, '#ff5a70', 9 + i * 4)));   // Sammelsteine: klein, halb, voll
    nimm('gold', backen(Gr.klein('gold'), 34, 34, '#ffe08a', 7)); nimm('trank', backen(Gr.klein('trank'), 31, 31, '#ff3b57', 6)); nimm('sog', backen(Gr.klein('sog'), 31, 31, '#2fd6a0')); nimm('seele1', backen(Gr.klein('seele'), 27, 27, '#8fd0ff', 8)); nimm('seele2', backen(Gr.klein('seele2'), 42, 42, '#8fd0ff', 11));
    nimm('dornfeind', backen(Gr.klein('dornfeind'), 54, 54, '#ff3b7a', 6)); nimm('stern', backen(Gr.klein('stern'), 40, 40));
    // Zauber: Name des Bildes, Größe im Feld. Sie leuchten nie über ihren Rand hinaus
    for (const [n, k] of [['ball', 1], ['flamme', 0.8], ['walze', 1], ['scherbe', 1], ['wolke', 1], ['flasche', 0.9], ['becken', 1], ['flut', 1], ['tsunami', 1], ['schwert', 1], ['sturm1', 1], ['sturm2', 1.5], ['sturm3', 1.8], ['sichel', 1], ['geist', 1.1], ['vogel', 1.02], ['zapfen', 1]]) nimm(n, backen(Gr.wirkung(n), Gr.WIRKUNG[n][0] * k, Gr.WIRKUNG[n][1] * k));
    for (const o in Gr.ORTE) { const g = o === 'truhe' || o === 'schrein' ? 1.35 : 0.9; nimm(o, backen(Gr.ort(o), (Gr.ORTE[o][0] + 8) * g, (Gr.ORTE[o][1] + 8) * g, o === 'truhe' ? '#ffcf45' : o === 'schrein' ? '#7de0ff' : null)); }
    for (const f in FENSTERLICHT) for (const g of [0, 1]) nimm('fenster_' + f + g, backen(Gr.ruinenfenster(f, g), Gr.RUINE[0] * 1.7, Gr.RUINE[1] * 1.7, FENSTERLICHT[f], g ? 16 : 9));
    for (const f of ['truhe', 'schrein', 'engel', 'sarg']) nimm('rand_' + f, backen(Gr.randzeichen(f), 44, 44)); nimm('rubin', backen(Gr.rubin(), 16, 16)); for (const l of G.Linsen.LISTE) nimm('linse_' + l, backen(Gr.medaillon(l), 42, 42));
    for (const f in FENSTERLICHT) nimm('rand_' + f, backen(Gr.randzeichen('fenster', FENSTERLICHT[f]), 48, 48));
    await Promise.all(auf);
    const grosse = (n, u, treffer = '#ffffff') => { T[n] = u; T[n + '_w'] = toenen(u, treffer, 0.6); T[n + '_e'] = toenen(u, '#8fe4ff', 0.45); T[n + '_k'] = toenen(u, '#5fb8ff', 0.2); };   // Anführer und Wächter in allen Zuständen
    const GLUEHT = [...G.Regie.FUEHREN, ...G.Regie.kommt(8).wer, ...G.Regie.kommt(12.5).wer];   // wer glühen kann: in Level 1 Minute 8 und 12,5
    for (const a in Gr.FIGUREN) {
      T[a + '_w'] = toenen(T[a], '#ffffff', 0.7); T[a + '_e'] = toenen(T[a], '#8fe4ff', 0.55); T[a + '_k'] = toenen(T[a], '#5fb8ff', 0.22);
      const gross = T[a + '!']; if (!gross) continue;
      if (GLUEHT.includes(a)) grosse(a + '!!', umranden(durchgluehen(gross), '#ffa53c', 3), '#ffb04a');   // der glühende
      if (G.Regie.FUEHREN.includes(a)) T[a + '!_s'] = toenen(umranden(gross, '#8fa6e8', 2.2), '#0a1030', 0.62);   // der schlafende
      grosse(a + '!', umranden(gross, '#ffcf45', 2.2));
    }
    T.boden = boden(); T.licht = schein('#ff9a3a', 230); T.glutschein = schein('#ff7a1c', 60); T.jagdschein = schein('#ff6a1a', 120); T.goldschein = schein('#ffb52e', 90);
    T.eisschein = schein('#5fd0ff', 60); T.lila = schein('#8a6bff', 70); T.rosa = schein('#ff5fb4', 40); T.gruen = schein('#2fd6b0', 60); T.gelb = schein('#ffe14d', 90); T.rot = schein('#ff2440', 60); T.silber = schein('#b9c9ee', 60); T.schatten = schein('#000000', 26);
    T.schwert_g = toenen(T.schwert, '#ffcf45', 0.5); T.sichel_g = toenen(T.sichel, '#ffc53d', 0.62); T.wolke_d = toenen(T.wolke, '#1c1140', 0.5);
    for (const f in Zauberbild.SCHEIN) T['geist_' + f] = toenen(T.geist, FENSTERLICHT[f], 0.38);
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
  // boden: false: über den Figuren, true: darunter, für alles, was eine Fläche füllt, 'mitte': blitzt über den Gegnern auf. Ohne diese Angabe liefe ein Effekt nie ab
  const dazu = (dauer, malen, boden) => { if (fx.length < 180) fx.push({ t: 0, dauer, malen, boden: boden || false }); };
  const effekte = (boden, dt) => { for (const f of fx) { if (f.boden !== boden) continue; f.t += dt; const p = f.t / f.dauer; if (p >= 1) continue; if (f.zahl) zahlen++; cx.globalAlpha = 1; f.malen(p); } cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; };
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
  // Blitze: gezackte Glasscherben, halb hell, halb violett, mit Ästen und schwachem Schein, in sechs Längen und drei Formen. Gezeichnet wird das passende Bild, gedreht und leicht gestreckt.
  // q läuft von 0 bis 1, solange er steht. Dabei springt er zweimal in eine andere Form, so zuckt er
  const LAENGEN = [30, 60, 110, 190, 300, 430];
  function blitz(a, b, d, streu) { return { a, b, d, streu, form: Math.floor(Math.random() * 3), um: Math.random() < 0.5 ? -1 : 1 }; }
  function blitzen({ a, b, d, streu, form, um }, q) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); if (l < 1) return;
    const L = LAENGEN.reduce((x, y) => Math.abs(y - l) < Math.abs(x - l) ? y : x), zuck = Math.min(2, Math.floor((q || 0) * 4)), f = (form + zuck) % 3, h = d * 1.1 + 0.5;
    const s = vorrat('blitz' + d + '/' + L + '/' + f, L + 7 * h, 2 * (streu * 1.1 + h * 3.5 + 2), x => {
      // Lange Schräge, kurzer steiler Knick zurück, so liest man ihn als Blitz. Die Ecken laufen spitz aus
      const n = 2 * Math.max(1, Math.round(L / (24 + 1.9 * streu))) + 1, w = L / n, wert = (k, v) => (k * v + f * 0.37) % 1;
      const P = Array.from({ length: n + 1 }, (_, k) => k && k < n ? [-L / 2 + w * (k + (k % 2 ? 0.34 : -0.34) + (wert(k, 0.755) - 0.5) * 0.3), (k % 2 ? -1 : 1) * (0.5 + 0.5 * wert(k, 0.618)) * streu] : [k ? L / 2 : -L / 2, 0]);
      const quer = (p, r) => { const ex = r[0] - p[0], ey = r[1] - p[1], m = Math.sqrt(ex * ex + ey * ey) || 1; return [-ey / m, ex / m]; }, teile = [];
      const ecke = P.map((p, k) => { if (!k || k === n) return [0, 0]; const u = quer(P[k - 1], p), v = quer(p, P[k + 1]), sx = u[0] + v[0], sy = u[1] + v[1], m = Math.max(0.55, sx * sx + sy * sy); return [sx * 2 * h / m, sy * 2 * h / m]; });
      for (let k = 1; k < n; k++) if ((k + f) % 3 || n < 4) { const p = P[k - 1], r = P[k], [qx, qy] = quer(p, r), t = 0.45 + 0.4 * wert(k, 0.43), o = Math.min(1, streu * 0.9 / (Math.abs(r[1] - p[1]) * t + 0.1)) * t, z = [r[0] + (r[0] - p[0]) * o, r[1] + (r[1] - p[1]) * o], b = h * 0.6; teile.push(['#8a5cf0', [[r[0] - qx * b, r[1] - qy * b], [r[0] + qx * b, r[1] + qy * b], z]]); }
      for (let k = 0; k < n; k++) { const p = P[k], r = P[k + 1], u = ecke[k], v = ecke[k + 1]; teile.push([k % 2 ? '#ffffff' : '#fff2a6', [p, [p[0] - u[0], p[1] - u[1]], [r[0] - v[0], r[1] - v[1]], r]], [k % 2 ? '#7a45e6' : '#a77bff', [p, [p[0] + u[0], p[1] + u[1]], [r[0] + v[0], r[1] + v[1]], r]]); }
      x.lineJoin = 'round'; x.strokeStyle = '#a77bff'; x.globalAlpha = 0.045; for (let i = 7; i > 1; i--) { x.lineWidth = h * i; x.beginPath(); P.slice(1, -1).forEach(p => x.lineTo(p[0], p[1])); x.stroke(); } x.globalAlpha = 1;
      x.lineJoin = 'miter'; x.miterLimit = 3; x.strokeStyle = BLEI; x.lineWidth = d * 0.4 + 2.2; for (const [, p] of teile) { vieleck(x, p); x.stroke(); } for (const [c, p] of teile) { vieleck(x, p); x.fillStyle = c; x.fill(); }
    });
    stDreh(s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(dy, dx), l / L, zuck % 2 ? -um : um);
  }
  // Wo ein Blitz einschlägt: gelbe Raute im Kranz aus Funken, wie auf seiner Karte
  const funkenstern = f => vorrat('funkenstern' + f, 64, 64, x => {
    const n = 7, teile = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + f * 0.4, r = 15 + 14 * ((i * 0.618 + f * 0.37) % 1), p = (w, q) => [Math.cos(w) * q, Math.sin(w) * q]; teile.push(['#e4dcff', [[0, 0], p(a - 0.32, 9), p(a, r)]], ['#8f6bf0', [[0, 0], p(a + 0.32, 9), p(a, r)]]); }
    teile.push(['#fff6c9', [[0, -9], [-9, 0], [0, 9]]], ['#ffd84a', [[0, -9], [9, 0], [0, 9]]]); x.lineJoin = 'round'; x.strokeStyle = BLEI; x.lineWidth = 3.2; for (const [c, p] of teile) { vieleck(x, p); x.stroke(); x.fillStyle = c; x.fill(); }
  });
  function einschlagen({ b, form, um }, q, gr) { const s = gr * (0.55 + 0.45 * Math.min(1, q * 6)); stDreh(funkenstern(form), b[0], b[1], um * (0.3 + form), s, s); }
  // Kreis aus n Splittern
  function kreis(x, y, R, farben, n, gross, dreh) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (dreh || 0), s = (7 + (i % 3) * 3) * gross / 10; stDreh(rautenbild(farben[i % farben.length]), x + Math.cos(a) * R, y + Math.sin(a) * R, a, s, s); }
  }
  // Ring aus Splittern, der sich bis r ausdehnt
  function splitterring(x, y, r, farben, dauer, n) {
    dazu(dauer, p => { cx.globalAlpha = 1 - p * p; kreis(x, y, r * (0.35 + 0.65 * (1 - (1 - p) ** 3)), farben, n, 1); }, true);
  }
  const leuchten = (s, x, y, r, a) => { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a; cx.drawImage(s.c, x - r, y - r, 2 * r, 2 * r); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; };
  // Ende der Nacht: Die Zauberin zerspringt und das Licht zieht sich zu. Oder der Endgegner bekommt Risse und zerspringt, und von dort fegt der Morgen die Gegner fort.
  // Sekunden: wann das Ergebnis erscheint, fall: wann der Endgegner zerspringt
  const ABGANG = { tot: 2.5, sieg: 3.8, fall: 0.9 }, BRUCH = 0.45, GLAS = ['#ff9a2b', '#e8480f', '#ffe08a', '#b4283c', '#fff6d0'];
  const grenze = v => Math.max(0, Math.min(1, v));
  function abgangWelt(S, X, Y, dt) {
    abgang.t += dt;
    if (abgang.sieg) {
      const a = abgang; a.r = Math.max(0, a.t - ABGANG.fall) * 700; if (a.bruch || a.t < ABGANG.fall) return;
      a.bruch = true; beben = 10; const n = scherben.length; splittern(a.x, a.y, FARBEN.engel, 44, 380, 17); splittern(a.x, a.y, FARBEN.engel, 36, 200, 10); for (const s of scherben.slice(n)) s.l *= 1.7; splitterring(a.x, a.y, 210, GOLD, 0.7, 36); return;
    }
    if (abgang.bruch || abgang.t < BRUCH) return;
    abgang.bruch = true; beben = 7; scherben = []; fx = [];
    splittern(X, Y, GLAS, 34, 330, 15); splittern(X, Y, GLAS, 30, 170, 9); for (const s of scherben) s.l *= 1.7; splitterring(X, Y, 150, FEUER, 0.55, 28);
  }
  // Der Wächter fällt: Alles steht still, Risse laufen durch ihn, er zerspringt, und seine Scherben fliegen ins Fenster und machen es ganz.
  // Fällt er weit weg davon, fliegen sie zur Zauberin oder setzen sich zur Truhe zusammen
  // Sekunden: wann er zerspringt, wann das Fenster ganz ist, wann alles vorbei ist. app.js hält das Spiel so lange an
  const FALL = { bruch: 0.6, ganz: 1.35, dauer: 1.9 };
  const RISSE = Array.from({ length: 9 }, (_, i) => { let w = i / 9 * 6.283 + (i % 2) * 0.25, x = 0, y = 0; return Array.from({ length: 4 }, (_, k) => { w += ((i * 7 + k * 5) % 5 - 2) * 0.2; x += Math.cos(w) * 11; y += Math.sin(w) * 12; return [x, y]; }); });
  // Risse laufen von der Mitte aus durch die Figur, q von 0 bis 1
  function risse(x, y, q, k) {
    cx.lineJoin = cx.lineCap = 'round';
    for (const [farbe, b] of [[BLEI, 5], ['#fffbe8', 2.2]]) { cx.strokeStyle = farbe; cx.lineWidth = b * Math.sqrt(k); cx.beginPath(); for (const r of RISSE) { cx.moveTo(x, y); const n = grenze(q * 1.25) * r.length; r.forEach(([a, c], j) => { if (j < n) cx.lineTo(x + a * k * Math.min(1, n - j), y + c * k * Math.min(1, n - j)); }); } cx.stroke(); }
  }
  function fallBild(X, Y, hb, ho, hu, dt) {
    const f = fall, vor = f.t; f.t += dt; const t = f.t, farben = SPLITTER[f.element].concat(FARBEN[f.art].slice(0, 2)), schein = B[Zauberbild.SCHEIN[f.element]] || B.goldschein;
    cx.fillStyle = `rgba(6,7,13,${0.5 * Math.min(grenze(t / 0.25), grenze((FALL.dauer - t) / 0.3))})`; cx.fillRect(X - hb - 20, Y - ho - 20, 2 * hb + 40, ho + hu + 40);
    if (t < FALL.bruch) {
      const q = t / FALL.bruch, x = f.x + zufall(-2.5, 2.5) * q, y = f.y + zufall(-2, 2) * q;
      leuchten(schein, x, y, 60 + 70 * q, 0.9 * q); st(B[f.art + (q > 0.75 ? '!_w' : '!')], x, y);
      risse(x, y, q, 1); return;
    }
    if (vor < FALL.bruch) {
      beben = 8; const n = scherben.length; splittern(f.x, f.y, farben, 30, 300, 14); splittern(f.x, f.y, farben, 26, 150, 9); for (const s of scherben.slice(n)) s.l *= 1.5;
      splitterring(f.x, f.y, 130, SPLITTER[f.element], 0.5, 26);
    }
    if (t < FALL.bruch + 0.35) leuchten(schein, f.x, f.y, 190, 1 - (t - FALL.bruch) / 0.35);
    // Die Scherben steigen im Bogen an ihr Ziel
    for (let i = 0; i < 22 && t < FALL.ganz; i++) {
      const ab = FALL.bruch + 0.05 + (i % 11) * 0.022, q = grenze((t - ab) / (FALL.ganz - ab)), s = q * q * (3 - 2 * q), a = i * 2.4, r = 26 + (i * 17) % 60, bogen = Math.sin(Math.PI * q);
      const x = f.x + (f.zx - f.x) * s + Math.cos(a) * r * bogen, y = f.y + (f.zy - f.y) * s + Math.sin(a) * r * bogen - 30 * bogen;
      cx.globalAlpha = 1; stDreh(splitterbild(farben[i % farben.length], i % 3), x, y, a + t * 9, 1.3 - 0.5 * q, 1.3 - 0.5 * q);
    }
    if (vor < FALL.ganz && t >= FALL.ganz) { splitterring(f.zx, f.zy, 260, SPLITTER[f.element], 0.9, 40); splittern(f.zx, f.zy, ['#fff6c9', '#ffcf45', '#8fe4ff'], 26, 230, 9); beben = 4; }
    if (t >= FALL.ganz) leuchten(schein, f.zx, f.zy, 300, grenze((FALL.dauer - t) / 0.5));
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
  // Der Endgegner fällt: Alles andere tritt zurück, er bebt, bekommt Risse und zerspringt
  function siegVor(X, Y, hb, ho, hu) {
    const { t, x, y } = abgang, q = t / ABGANG.fall;
    cx.fillStyle = `rgba(6,7,13,${0.6 * Math.min(grenze(t / 0.25), grenze((ABGANG.fall + 0.4 - t) / 0.4))})`; cx.fillRect(X - hb - 20, Y - ho - 20, 2 * hb + 40, ho + hu + 40);
    if (abgang.bruch) { leuchten(B.goldschein, x, y, 300, grenze(1 - (t - ABGANG.fall) / 0.6)); return; }
    const u = x + zufall(-4, 4) * q, v = y + zufall(-3, 3) * q; leuchten(B.goldschein, u, v, 110 + 110 * q, 0.9 * q); st(B[q > 0.8 ? 'engel_w' : 'engel'], u, v); risse(u, v, q, 1.9);
  }
  function abgangBild(X, Y) {
    const t = abgang.t, x = breit / 2, y = hoch * MITTE;
    if (abgang.sieg) {
      if (!abgang.bruch) return;
      const u = x + (abgang.x - X) * zoom, v = y + (abgang.y - Y) * zoom, r = Math.max(1, abgang.r * zoom), g = cx.createRadialGradient(u, v, 0, u, v, r), a = grenze((t - ABGANG.fall) / 0.4);
      g.addColorStop(0, `rgba(255,214,130,${0.5 * a})`); g.addColorStop(0.85, `rgba(255,150,70,${0.34 * a})`); g.addColorStop(1, 'rgba(255,150,70,0)');
      cx.fillStyle = g; cx.fillRect(0, 0, breit, hoch);
      const h = grenze((t - ABGANG.sieg + 0.9) / 0.8); if (h) { cx.fillStyle = `rgba(74,33,80,${0.92 * h})`; cx.fillRect(0, 0, breit, hoch); }
      return;
    }
    const q = grenze((t - 0.9) / 1.4), r = Math.max(1, hoch * 0.75 * (1 - q) ** 1.3), g = cx.createRadialGradient(x, y, r * 0.35, x, y, r), a = grenze((t - 0.3) / 0.9);
    g.addColorStop(0, `rgba(8,9,16,${0.97 * q * q})`); g.addColorStop(1, `rgba(8,9,16,${0.97 * a})`);
    cx.fillStyle = g; cx.fillRect(0, 0, breit, hoch);
  }
  // Je Phase die Farbe des Lichts auf dem Boden: kühl, mondblau, bernstein, moosgrün, glutrot. Als Letztes der Endgegner. Nie Violett, darauf verschwinden die Fledermäuse
  const PHASENLICHT = [[0, 0, 0], [0, 9, 22], [23, 13, 0], [3, 17, 8], [31, 9, 7], [40, 18, 6]], licht = { farbe: [0, 0, 0], stoss: 0, nacht: null };
  let zahlen = 0;
  function ereignis(e, S, opt) {
    Zauberbild.jetzt(cx, B, uhr); if (Zauberbild.EREIGNIS[e.a]) { Zauberbild.EREIGNIS[e.a](e, S); return; }
    switch (e.a) {
      case 'schaden': {
        if (!opt.zahlen || zahlen > 45 || e.leise) return;   // was über einen Lichtfaden mitgefühlt wird, zeigt der Faden
        zahlen++;
        const x = e.x + zufall(-8, 8), y = e.y, n = String(e.n), g = e.k ? 29 : 20, f = e.k ? '#fff3b8' : ZAHLFARBE[e.farbe];
        fx.push({ t: 0, dauer: e.k ? 0.75 : 0.5, zahl: true, boden: false, malen(p) {
          const s = zahlbild(n, g, f); cx.globalAlpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
          cx.drawImage(s.c, x - s.w / 2, y - 24 * (1 - (1 - p) ** 2) - g * 1.1, s.w, s.h);
        } });
        return;
      }
      case 'tod': if (e.waechter || e.art === 'engel') { gefallen = e; return; } if (e.art === 'sarg') { splitterring(e.x, e.y, 120, GOLD, 0.5, 22); splittern(e.x, e.y, FARBEN.sarg, 34, 260, 10); beben = Math.max(beben, 7); return; } if (e.verbrannt) Zauberbild.verbrennen(e); splittern(e.x, e.y, FARBEN[e.art], e.elite ? 26 : 6, e.elite ? 220 : 130, e.elite ? 9 : 6); if (e.elite) beben = Math.max(beben, 5); if (e.art === 'engel') beben = 14; return;
      case 'phase': licht.stoss = 1; return;
      case 'sarg': splittern(e.x, e.y + 30, ['#3a4560', '#5a6186', '#2e374e'], 20, 170, 8); beben = Math.max(beben, 6); return;
      case 'zerfallen': for (const [x, y] of e.orte) splittern(x, y, FARBEN.gargoyle, 3, 90, 7); return;
      case 'sargweg': splittern(e.x, e.y + 40, ['#3a4560', '#5a6186', '#2e374e'], 14, 110, 7); return;
      case 'ende': {
        abgang = { t: 0, sieg: e.sieg, r: 0, weg: new Set() }; schmerz = e.sieg ? 0 : 1; if (!e.sieg) return;
        // Fällt er außerhalb des Bildes, zerspringt er am Rand. So sieht man immer, wer besiegt ist
        const f = gefallen || S, hb = breit / zoom / 2, zwischen = (v, a, b) => Math.max(a, Math.min(b, v)); fall = null;
        abgang.x = zwischen(f.x, S.x - hb + 75, S.x + hb - 75); abgang.y = zwischen(f.y, S.y - hoch * MITTE / zoom + 190, S.y + hoch * (1 - MITTE) / zoom - 130); return;
      }
      case 'verletzt': schmerz = 1; beben = Math.max(beben, 3 + Math.min(5, e.n / 6)); return;
      case 'wiederkehr': splitterring(e.x, e.y, 210, GOLD, 0.9, 40); splittern(e.x, e.y, FEUER, 26, 260, 9); beben = 8; return;
      case 'glut': if (e.rot) { splitterring(e.x, e.y, 40 + 22 * e.rot, ROT, 0.45, 8 + 5 * e.rot); splittern(e.x, e.y, ROT, 2 + 4 * e.rot, 120 + 35 * e.rot, 7); } return;
      case 'glutstein': splitterring(e.x, e.y, 34 + 12 * (e.groesse || 1), ROT, 0.5, 14); return;   // gewachsen oder ins Bild gesprungen
      case 'truhe': splittern(e.x, e.y, GOLD, 18, 200, 7); dazu(1, p => schrift('+' + e.n, e.x, e.y - 40 - p * 22, 24, '#ffcf45', 1 - p)); return;
      case 'schrein': splitterring(e.x, e.y, 90, ['#7de0ff', '#ffcf45', '#fff'], 0.6, 20); return;
      case 'ernte': splitterring(S.x, S.y, e.gross ? 74 : 44, ['#ffffff', '#bfe6ff', '#5fb0ff'], 0.4, e.gross ? 16 : 9); if (e.n > 0) dazu(0.8, p => schrift('+' + e.n, S.x, S.y - 46 - p * 22, e.gross ? 24 : 18, '#7dffcf', 1 - p)); return;
      case 'trank': dazu(0.8, p => schrift('+' + e.n, S.x, S.y - 46 - p * 22, 24, '#7dffcf', 1 - p)); return;
      case 'sog': splitterring(S.x, S.y, 200, ['#7dffcf', '#2fd6a0'], 0.6, 26); return;
      case 'waechter': splitterring(e.x, e.y - 20, 110, ['#8ba0b8', '#50617a', '#ffcf45'], 0.6, 24); splittern(e.x, e.y - 40, ['#8ba0b8', '#50617a', '#5ff0ff'], 14, 170, 8); beben = Math.max(beben, 5); return;
      case 'fensterfrei': {
        const x = (e.x - S.x) * zoom + breit / 2, y = (e.y - 80 - S.y) * zoom + hoch * MITTE, [zx, zy] = x > 0 && x < breit && y > 0 && y < hoch ? [e.x, e.y - 80]  : [S.x, S.y - 20];
        fall = { t: 0, x: gefallen.x, y: gefallen.y, art: gefallen.art, fx: e.x, fy: e.y, zx, zy, element: S.orte.find(o => o.art === 'fenster' && o.x === e.x && o.y === e.y).element }; return;
      }
      case 'aufstieg': splitterring(S.x, S.y, 110, FEUER, 0.7, 24); return;
      case 'rekord': splitterring(S.x, S.y, 170, GOLD, 0.9, 34); return;
    }
  }
  function schrift(t, x, y, g, f, a) {
    cx.globalAlpha = Math.max(0, a); cx.font = '700 ' + g + 'px Overlock'; cx.textAlign = 'center'; cx.lineJoin = 'round';
    cx.lineWidth = 5.5; cx.strokeStyle = BLEI; cx.strokeText(t, x, y); cx.fillStyle = f; cx.fillText(t, x, y);
  }

  // ---------- Malen ----------
  const Zauberbild = G.Zauberbilder({ BLEI, SPLITTER, FENSTERLICHT, vorrat, vieleck, rautenbild, leuchten, st: (...a) => st(...a), stDreh: (...a) => stDreh(...a), kreis, blitz, blitzen, einschlagen, dazu, splittern, splitterring, grenze, zufall, beben: b => { beben = Math.max(beben, b); } });
  // Kurzes Aufblitzen auf Münzen. q: Stelle im Umlauf von 0 bis 1, nur am Anfang ist etwas zu sehen
  function glanz(x, y, q) { if (q > 0.25) return; const r = 13 * Math.sin(q * 4 * Math.PI), k = r * 0.16; cx.fillStyle = '#fffdf0'; cx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.7854, l = i % 2 ? k : r; cx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } cx.fill(); }
  const st = (s, x, y) => cx.drawImage(s.c, x - s.w / 2, y - s.h / 2, s.w, s.h);
  function stDreh(s, x, y, w, sx, sy) { cx.save(); cx.translate(x, y); if (w) cx.rotate(w); cx.scale(sx || 1, sy || 1); cx.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); cx.restore(); }
  const streu = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // Bahn eines Anführers, der sich zum Sprung duckt oder gerade springt: [Richtung, Länge, wie weit er ausgeholt hat], sonst null
  function sprungbahn(S, e) {
    if (!G.Regie.SPRINGER.includes(e.art) || !e.z || e.leben <= 0) return null;
    const P = G.KI.SPRUNG, v = S.W.gegner.anfuehrer.sprung * (e.lang > 0 ? G.Feld.LANGSAM : 1);
    return e.z === 1 ? [e.w, v * P.dauer, Math.min(1, e.t / P.ducken)] : [e.w, v * Math.max(0, P.dauer - e.t), 1];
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
    if (abgang) { abgangWelt(S, S.x, S.y, dt); dt *= !abgang.sieg ? 0.5 : abgang.bruch ? 0.7 : 0.2; }   // die Welt läuft langsamer aus
    uhr += dt; beben *= Math.pow(0.002, dt); schmerz = Math.max(0, schmerz - dt * 3);
    const ip = (o, n) => o['a' + n] + (o[n] - o['a' + n]) * a;
    const X = ip(S, 'x'), Y = ip(S, 'y'), hb = breit / zoom / 2, ho = hoch * MITTE / zoom, hu = hoch * (1 - MITTE) / zoom;
    const bx = beben > 0.3 ? zufall(-beben, beben) : 0, by = beben > 0.3 ? zufall(-beben, beben) : 0;
    cx.setTransform(k, 0, 0, k, (hb - X + bx) * k, (ho - Y + by) * k);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    const da = (x, y, r) => x > X - hb - r && x < X + hb + r && y > Y - ho - r && y < Y + hu + r;

    for (let i = Math.floor((X - hb - 20) / KACHEL); i * KACHEL < X + hb + 20; i++) for (let j = Math.floor((Y - ho - 20) / KACHEL); j * KACHEL < Y + hu + 20; j++) cx.drawImage(B.boden.c, i * KACHEL, j * KACHEL, KACHEL + 0.6, KACHEL + 0.6);
    // Das Licht der Phase liegt nur auf dem Boden. Beim Wechsel wird er kurz hell und gleitet dann in die neue Farbe
    const ziel = PHASENLICHT[Math.min(S.regie.phase, PHASENLICHT.length - 1)], hin = licht.nacht === S ? Math.min(1, dt * 0.9) : 1; licht.nacht = S; licht.stoss = Math.max(0, licht.stoss - dt * 0.9); for (let i = 0; i < 3; i++) licht.farbe[i] += (ziel[i] - licht.farbe[i]) * hin;
    const stoss = licht.stoss ** 2, [lr, lg, lb] = [90, 74, 52].map((x, i) => Math.round(licht.farbe[i] + x * stoss));
    cx.globalCompositeOperation = 'lighter';
    if (lr + lg + lb > 1) { cx.fillStyle = `rgb(${lr},${lg},${lb})`; cx.fillRect(X - hb - 20, Y - ho - 20, 2 * hb + 40, ho + hu + 40); }
    cx.globalAlpha = 0.34 + 0.03 * Math.sin(uhr * 3); st(B.licht, X, Y); cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'source-over';
    // Rosetten im Boden und Trümmer. Alles liegt hinter den Figuren und versperrt keinen Weg
    const verteilen = (Z, rand, was) => {
      for (let i = Math.floor((X - hb - rand) / Z) - 1; i * Z < X + hb + rand; i++) for (let j = Math.floor((Y - ho - rand) / Z) - 1; j * Z < Y + hu + rand; j++) {
        const n = was(streu(i, j)), x = (i + 0.2 + 0.6 * streu(j, i + 99)) * Z, y = (j + 0.2 + 0.6 * streu(i + 7, j)) * Z;
        if (n && da(x, y, rand)) { cx.globalAlpha = 0.45; st(B[n], x, y); cx.globalAlpha = 1; }
      }
    };
    verteilen(940, 130, r => r < 0.55 && 'rosette');
    verteilen(230, 70, r => r < 0.12 ? 'schutt' : r < 0.2 ? 'saeule' : r < 0.27 ? 'umgestuerzt' : r < 0.34 && 'mauer');
    const mitte = { x: X, y: Y, a };
    Zauberbild.jetzt(cx, B, uhr); Zauberbild.malen(Zauberbild.GRUND, S, mitte, da); Zauberbild.malen(Zauberbild.UNTEN, S, mitte, da);
    // Fenster, Glut und Münzen liegen unter allen Figuren, ebenso der Schein von Truhen, Schreinen und Sammelsteinen. Die Dinge selbst malt schaetze()
    const muenzen = [], seltene = [], schaetzeDa = S.orte.filter(o => o.art !== 'fenster' && o.art !== 'schlaf' && da(o.x, o.y, 130) && !(fall && o.x === fall.x && o.y === fall.y));   // die Truhe des Wächters erst, wenn er zersprungen ist
    for (const o of S.orte) if (o.art === 'fenster' && da(o.x, o.y, 330)) {   // glimmt zerbrochen und strahlt, wenn es wieder ganz ist
      const f = fensterart(o), ganz = o.ganz && !(fall && fall.t < FALL.ganz && o.x === fall.fx && o.y === fall.fy), R = ganz ? 320 : 180 + 16 * Math.sin(uhr * (o.waechter ? 7 : 2)), l = B[Zauberbild.SCHEIN[f]] || B.goldschein;
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = ganz ? 0.9 : 0.55; cx.drawImage(l.c, o.x - R, o.y - 80 - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; st(B['fenster_' + f + (ganz ? 1 : 0)], o.x, o.y - 80);
    }
    for (const f of S.funde) { if (f.rot || f.art === 'trank' || f.art === 'sog' || f.art === 'seele') { if (da(f.x, f.y, 60)) seltene.push(f); continue; } if (f.art === 'gold') { muenzen.push(f); continue; } const x = ip(f, 'x'), y = ip(f, 'y'); if (!da(x, y, 20)) continue;
      st(f.n >= 8 ? B.glut3 : f.n > 1 ? B.glut2 : B.glut1, x, y); }
    for (const f of muenzen) { const x = ip(f, 'x'), y = ip(f, 'y'); if (da(x, y, 30)) { st(B.gold, x, y); glanz(x + 6, y - 6, (uhr * 0.6 + f.n * 0.37) % 1); } }   // Münzen über der Glut
    for (const o of schaetzeDa) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5; cx.drawImage((o.art === 'truhe' ? B.goldschein : B.eisschein).c, o.x - 115, o.y - 125, 230, 230); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    for (const f of seltene) if (f.rot) leuchten(B.rot, ip(f, 'x'), ip(f, 'y'), 34 + 14 * f.groesse, 0.55 + 0.25 * Math.sin(uhr * 4 + f.n));

    Zauberbild.malen(Zauberbild.BODEN, S, mitte, da);
    for (const o of S.orte) if (o.art === 'schlaf' && da(o.x, o.y, 120)) schlafend(o);
    effekte(true, dt);

    // Figuren von hinten nach vorn: erst die Menge, darüber Truhen, Schreine, Tränke, Sog und Sammelsteine, damit man sie im Gedränge findet,
    // darüber Anführer, Wächter und Endgegner, denn ihre Angriffe muss man kommen sehen
    const vorn = e => e.art === 'engel' ? 2 : e.elite ? 1 : 0;
    const schaetze = () => { for (const o of schaetzeDa) st(B[o.art], o.x, o.y - 10); for (const f of seltene) { const seele = f.art === 'seele', s = f.rot ? 1 + 0.07 * Math.sin(uhr * 4 + f.n) : 1; stDreh(B[f.rot ? 'glutrot' + f.groesse : seele ? 'seele' + (f.n > 1 ? 2 : 1) : f.art], ip(f, 'x'), ip(f, 'y') + (seele ? 2.5 * Math.sin(uhr * 3 + f.x) : 0), 0, s, s); } };
    reihe.length = 0; const springer = S.gegner.filter(e => e.z && !abgang && da(e.x, e.y, 70)).map(e => [e, sprungbahn(S, e)]).filter(p => p[1]).sort((p, q) => Math.hypot(p[0].x - S.x, p[0].y - S.y) - Math.hypot(q[0].x - S.x, q[0].y - S.y));
    for (const [e, b] of springer) spur(ip(e, 'x'), ip(e, 'y'), b, 1);
    for (const e of S.gegner) {
      if (abgang && abgang.sieg && (abgang.weg.has(e.nr) || Math.hypot(e.x - abgang.x, e.y - abgang.y) < abgang.r)) { if (!abgang.weg.has(e.nr)) { abgang.weg.add(e.nr); splittern(e.x, e.y, FARBEN[e.art], 4, 120, 6); } continue; }
      e.art === 'engel' || da(ip(e, 'x'), ip(e, 'y'), 70) ? reihe.push(e) : 0; }
    reihe.sort((p, q) => vorn(p) - vorn(q) || p.y - q.y);
    let gelegt = false;
    for (const e of reihe) {
      if (!gelegt && vorn(e)) { schaetze(); gelegt = true; }
      const [x, y] = druck(ip(e, 'x'), ip(e, 'y'), X, Y);
      const glut = e.elite === G.Regie.GLUEHEND.art, bild = e.art + (glut ? '!!' : e.elite ? '!' : ''), s = B[bild + (e.starr > 0 && e.kalt > 0 ? '_e' : e.wund ? '_w' : e.starr > 0 || e.lang > 0 ? '_k' : '')];   // gefroren sieht nur aus, wen Eis festhält
      const { ARTEN, ANFUEHRER } = G.Regie, gross = e.r / (ARTEN[e.art].r * (e.elite ? ANFUEHRER.groesse : 1)), hoehe = s.h * gross;   // zum Testen lässt sich die Größe umstellen, dann wächst das Bild mit
      const fuss = Math.max(e.r + 3, hoehe * 0.44);   // so weit reicht die Figur unter ihre Mitte, der Trefferkreis sitzt im Körper
      cx.globalAlpha = 0.5; cx.drawImage(B.schatten.c, x - e.r * 1.4, y + fuss - e.r * 0.65, e.r * 2.8, e.r * 1.1); cx.globalAlpha = 1;
      if (e.elite) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = glut ? 1 : 0.5; const m = glut ? B.jagdschein : { eisig: B.eisschein, dornig: B.lila }[e.elite] || B.goldschein; const R = glut ? 160 * (1 + 0.05 * Math.sin(uhr * 5)) : e.elite === 'eisig' ? 138 : 62; cx.drawImage(m.c, x - R, y - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
      if (e.art === 'engel' && e.z === 1) {
        cx.save(); cx.translate(x, y); cx.rotate(e.w); cx.globalAlpha = 0.18 + 0.3 * Math.min(1, e.t); cx.fillStyle = '#ff3b30'; cx.fillRect(0, -30, 350 * S.W.gegner.engel.sturm / G.Regie.ARTEN.engel.sturm, 60); cx.restore(); cx.globalAlpha = 1;
      }
      const u = e.starr > 0 || G.Nacht.haelt(e) ? 0 : uhr, wuchs = Math.min(1, (S.zeit - e.seit + a) / 9);
      let w = 0, sx = 1, sy = 1, dy = 0;
      if (e.art === 'fledermaus' || e.art === 'blutfledermaus') { sx = 0.72 + 0.28 * Math.abs(Math.sin(u * 11 + e.nr)); dy = -6 + Math.sin(u * 4 + e.nr) * 3; }
      else if (G.Regie.SPRINGER.includes(e.art)) { if (e.z === 1) { sy = 0.8; sx = 1.1; } else w = e.z === 2 ? Math.cos(e.w) * 0.4 : Math.sin(u * 7 + e.nr) * 0.06; }   // duckt sich, dann springt er
      else if (e.art === 'engel') { w = e.z === 1 ? zufall(-0.03, 0.03) : Math.sin(u * 2.4) * 0.035; sy = 1 + Math.sin(u * 3) * 0.02; if (e.z === 3) sx = sy = 1 + 0.18 * Math.min(1, e.t / 0.7); }
      else if (e.art === 'sarg') { const A = S.W.gegner.sarg; w = !abgang && e.t > A.takt - 0.35 ? zufall(-0.035, 0.035) : 0; sy = grenze(e.rest / 0.8); }   // rüttelt, bevor der nächste Schub kommt, am Ende versinkt er
      else if (e.art === 'succubus') { dy = -4 + Math.sin(u * 3.4 + e.nr) * 3; if (e.z === 1) sx = sy = 1 + 0.12 * Math.min(1, e.t / 0.5); }
      else if (e.art === 'gespenst') { dy = -5 + Math.sin(u * 2.6 + e.nr) * 4; w = Math.sin(u * 1.6 + e.nr) * 0.1; }   // schwebt
      else if (e.art === 'werwolf') { const l = u * 9 + e.nr; dy = -5 * Math.abs(Math.sin(l)); w = Math.sin(l) * 0.07; }   // rennt in Sätzen
      else if (e.art === 'ritter') { w = Math.sin(u * 3.2 + e.nr) * 0.05; dy = -2 * Math.abs(Math.sin(u * 3.2 + e.nr)); }   // schreitet
      else { w = Math.sin(u * 5.5 + e.nr) * 0.09; sy = 1 + Math.sin(u * 11 + e.nr) * 0.04; }
      const holt = S.W.gegner.anfuehrer.dornen - 1.4; if (e.elite === 'dornig' && e.tt > holt) { const q = 1 + 0.25 * Math.min(1, (e.tt - holt) / 0.5); sx *= q; sy *= q; }
      const my = y + fuss - hoehe / 2 * sy + dy;
      stDreh(s, x, my, w, sx * wuchs * gross, sy * wuchs * gross); if (e.siegel) Zauberbild.siegel(e, x, my); if (e.anfaellig || e.vielfalt) Zauberbild.marken(S, e, x, y + fuss - hoehe * wuchs - (e.elite ? 15 : 5));
      if (e.brand > 1) Zauberbild.brennt(e, x, y + fuss);
      if (e.weihe > 0) st(heiligenschein(), x, y - e.r - 6);
      if (e.art === 'succubus' && e.z === 1) {   // ihre Kugel leuchtet auf, bevor sie wirft
        const R = 12 + 26 * Math.min(1, e.t / 0.6); cx.globalCompositeOperation = 'lighter'; cx.drawImage(B.rosa.c, x + s.w * gross * 0.29 - R, my - hoehe * 0.25 - R, 2 * R, 2 * R); cx.globalCompositeOperation = 'source-over';
      }
      if ((e.elite || e.art === 'sarg') && e.leben < e.voll) { const b = 58, Y0 = y + fuss - hoehe - 6; cx.fillStyle = BLEI; cx.fillRect(x - b / 2 - 1.5, Y0 - 1.5, b + 3, 7); cx.fillStyle = '#ff3b57'; cx.fillRect(x - b / 2, Y0, b * Math.max(0, e.leben / e.voll), 4); }
    }
    if (!gelegt) schaetze();
    Zauberbild.malen(Zauberbild.HOCH, S, mitte, da); cx.globalAlpha = 1;
    // Auch im Gedränge soll man den Sprung kommen sehen: Bahn und Glut liegen zart über den Figuren, die Bahn aber nur bei
    // den sechs nächsten, sonst wird spät in der Nacht alles rot
    springer.forEach(([e, b], i) => {
      const x = ip(e, 'x'), y = ip(e, 'y'), R = 34 + 26 * b[2]; if (i < 6) spur(x, y, b, 0.4);
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.95; cx.drawImage(B.rot.c, x - R, y - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    });
    if (abgang) { (abgang.sieg ? siegVor : abgangVor)(X, Y, hb, ho, hu); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    if (fall && !abgang) { fallBild(X, Y, hb, ho, hu, dt); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    // Explosionen blitzen über den Gegnern auf, die Fläche der Zauberin bleibt frei
    if (fx.some(f => f.boden === 'mitte')) { cx.save(); cx.beginPath(); cx.rect(X - hb - 40, Y - ho - 40, 2 * hb + 80, ho + hu + 80); Zauberbild.flaeche(S, X, Y); cx.clip('evenodd'); effekte('mitte', dt); cx.restore(); }
    if (!abgang || abgang.sieg || !abgang.bruch) zauberin(S, X, Y);   // immer obenauf, damit sie im Gedränge sichtbar bleibt
    Zauberbild.malen(Zauberbild.OBEN, S, mitte, da);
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
    if (abgang) { abgangBild(X, Y); return; }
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
      const R = Zauberbild.huelle(i), d = uhr * (i % 2 ? -0.35 : 0.35), p = q => [x + Math.cos(q) * R, y + Math.sin(q) * R * 1.12];
      cx.lineJoin = 'round'; cx.beginPath(); for (let k = 0; k <= 7; k++) cx.lineTo(...p(d + k / 7 * 6.283)); cx.closePath();
      cx.globalAlpha = 0.13; cx.fillStyle = '#a9e8ff'; cx.fill(); cx.globalAlpha = 0.85; cx.strokeStyle = BLEI; cx.lineWidth = 5.5; cx.stroke(); cx.strokeStyle = S.evo.eispanzer ? '#ffcf45' : i % 2 ? '#6cc9f5' : '#d9f7ff'; cx.lineWidth = 2.6; cx.stroke(); cx.globalAlpha = 1;
    }
    const b = 46; cx.fillStyle = BLEI; cx.fillRect(x - b / 2 - 2, fuss - 3, b + 4, 10); cx.fillStyle = '#ff3b57'; cx.fillRect(x - b / 2, fuss - 1, b * Math.max(0, S.leben / S.W.leben), 6);
  }
  // Was ein schlafender Anführer bewacht und wie stark er ist: seine Linsen, darunter ein bis drei Rubine. So steht es über ihm und am Rand des Bildes
  function beschriftung(o, x, y) {
    o.linsen.forEach((l, i) => st(B['linse_' + l], x + (i - (o.linsen.length - 1) / 2) * 32, y));
    for (let i = 0; i <= o.stark; i++) st(B.rubin, x + (i - o.stark / 2) * 15, y + 23);
  }
  // Er sitzt dunkel da und atmet langsam. Der Kreis zeigt, ab wo er erwacht
  function schlafend(o) {
    const s = B[o.wer + '!_s'], atem = Math.sin(uhr * 1.5 + o.x), R = 96, fuss = o.y + s.h * 0.44;
    cx.globalAlpha = 0.5; cx.drawImage(B.schatten.c, o.x - 46, fuss - 20, 92, 36); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.4 + 0.1 * atem; cx.drawImage(B.eisschein.c, o.x - R, o.y - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    cx.beginPath(); cx.arc(o.x, o.y, G.Regie.SCHLAF.weck, 0, 6.2832); cx.setLineDash([10, 12]); cx.strokeStyle = '#ff5a7255'; cx.lineWidth = 2.5; cx.stroke(); cx.setLineDash([]);
    stDreh(s, o.x, fuss - s.h / 2 * (0.94 + 0.025 * atem), 0, 1.02, 0.94 + 0.025 * atem); beschriftung(o, o.x, fuss - s.h - 36 + 2 * atem);
  }
  // Pfeile am Rand zeigen auf schlafende Anführer, schlafende Fenster, Schreine und den Endgegner, von allen Truhen aber nur auf die nächste
  function gezeigt(S) {
    const weit = o => (o.x - S.x) ** 2 + (o.y - S.y) ** 2, truhe = S.orte.filter(o => o.art === 'truhe').sort((a, b) => weit(a) - weit(b))[0];
    return S.orte.filter(o => !o.ganz && !o.waechter && (o.art !== 'truhe' || o === truhe));
  }
  // Unter der Anzeige oben bleibt Platz für das Zeichen samt Pfeil. Wie weit sie reicht, misst app.js und meldet es mit frei()
  const PFEIL = 36; let randZiel = 138, randOben = 138, zeichen = [];   // zeichen: wo am Rand gerade welche stehen
  function frei(unterkante, sofort) { randZiel = unterkante + PFEIL + 6; if (sofort) randOben = randZiel; }
  // Wo steht das Zeichen für ein Ziel? null, wenn das Ziel selbst zu sehen ist
  function randplatz(sx, sy) {
    const l = PFEIL, r = breit - PFEIL, o = randOben, u = hoch - 64; if (sx > l - 14 && sx < r + 14 && sy > o - 20 && sy < u + 20) return null;
    const mx = breit / 2, my = hoch * MITTE, dx = sx - mx, dy = sy - my, k = Math.min(dx ? (dx > 0 ? r - mx : mx - l) / Math.abs(dx) : 9, dy ? (dy > 0 ? u - my : my - o) / Math.abs(dy) : 9);
    return [mx + dx * k, my + dy * k, Math.atan2(dy, dx)];
  }
  function zeiger(S, X, Y, ho) {
    randOben += (randZiel - randOben) * 0.15;
    const ziele = gezeigt(S).map(o => o.art === 'fenster' ? [o.x, o.y - 60, fensterart(o)] : [o.x, o.y, o.art, o]);
    const e = S.endgegner && S.gegner.find(g => g.nr === S.endgegner); if (e) ziele.push([e.x, e.y, 'engel']);
    for (const e of S.gegner) if (e.art === 'sarg') ziele.push([e.x, e.y, 'sarg']);
    zeichen = [];
    for (const [x, y, art, o] of ziele) {
      const platz = randplatz((x - X) * zoom + breit / 2, (y - Y + ho) * zoom); if (!platz) continue;
      const [zx, zy, w] = platz, s = B['rand_' + art]; zeichen.push([zx, zy]); const spitze = (d, a) => [zx + Math.cos(w + a) * d, zy + Math.sin(w + a) * d];
      vieleck(cx, [spitze(PFEIL, 0), spitze(27, 0.36), spitze(27, -0.36)]); cx.fillStyle = G.Grafik.RANDFARBE[art]; cx.fill(); cx.strokeStyle = BLEI; cx.lineWidth = 2; cx.stroke();
      if (art === 'schlaf') beschriftung(o, grenze2(zx, o.linsen.length > 1 ? 52 : 36, breit), zy - 6); else cx.drawImage(s.c, zx - s.w / 2, zy - s.h / 2, s.w, s.h);
    }
  }
  const grenze2 = (x, r, b) => Math.max(r, Math.min(b - r, x));   // zwei Linsen nebeneinander ragen sonst aus dem Bild
  // Der freie Teil des Bildes, in den ein ferner roter Stein springt, von der Zauberin aus in Welteinheiten: ohne Anzeige oben, Rand und Leiste unten. Zeichen am Rand und der Finger sind zu meiden
  // hand: so viele Evolutionen liegen unten rechts bereit. ruf: unten links hängt die Glocke
  const RAND = 12, LEISTE = 34;
  function freiraum(hand = 0, ruf = false) {
    const mx = breit / 2, my = hoch * MITTE, um = (x, y, r) => ({ x: (x - mx) / zoom, y: (y - my) / zoom, r: r / zoom }), oben = randZiel - PFEIL - 6;
    return { l: (RAND - mx) / zoom, r: (mx - RAND) / zoom, o: (oben + RAND - my) / zoom, u: (hoch - LEISTE - RAND - my) / zoom, meiden: zeichen.map(z => um(z[0], z[1], 34)).concat(stick.an ? [um(stick.kx, stick.ky, 44)] : [], ruf ? [um(50, hoch - 92, 46)] : [], Array.from({ length: hand }, (_, i) => um(breit - 50, hoch - 92 - 78 * i, 46))) };
  }
  const leeren = () => { zeichen = []; licht.stoss = 0; licht.nacht = null; fx = []; scherben = []; beben = 0; schmerz = 0; abgang = fall = gefallen = null; };

  G.Leinwand = { anlegen, groesse, malen, ereignis, leeren, sparen, stick, gezeigt, frei, freiraum, randplatz, sprungbahn, MITTE, ABGANG, FALL, bereit: () => bereit, effekte: () => fx.length, voll: () => feinheit >= 2 };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
