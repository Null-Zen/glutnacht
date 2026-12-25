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
  const ASTLICHT = { glut: '#ffb35c', frost: '#a9e8ff', sturm: '#d8c9ff', dorn: '#ff86ba' };
  const FENSTERLICHT = { glut: '#ff8a2b', frost: '#5fd0ff', sturm: '#a98bff', gabe: '#ffcf45' };
  const fensterart = o => o.birgt ? G.Zauber.WEGE[o.birgt].ast : 'gabe';
  let cv, cx, px = 2, breit = 428, hoch = 926, zoom = 1, B = {}, fx = [], scherben = [], uhr = 0, beben = 0, schmerz = 0, bereit = false, abgang = null;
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
  function strahl(farbe, h) {
    const k = px * zoom * 0.5, w = 30, c = leer(w * k, h * k), x = c.getContext('2d'), g = x.createLinearGradient(0, h * k, 0, 0);
    g.addColorStop(0, farbe + 'dd'); g.addColorStop(1, farbe + '00');
    x.scale(k, k); x.fillStyle = g; x.beginPath(); x.moveTo(9, h); x.lineTo(21, h); x.lineTo(w, 0); x.lineTo(0, 0); x.fill();
    return { c, w, h };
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
    nimm('gold', backen(Gr.klein('gold'), 24, 24)); nimm('trank', backen(Gr.klein('trank'), 31, 31, '#ff3b57', 6)); nimm('sog', backen(Gr.klein('sog'), 31, 31, '#2fd6a0')); nimm('splitter', backen(Gr.klein('splitter'), 44, 44, '#fff0bd', 8));
    nimm('funke', backen(Gr.klein('funke'), 36, 36, '#ff8a2b', 10)); nimm('dorn', backen(Gr.klein('dorn'), 38, 38, '#5fd0ff', 10));
    nimm('dornfeind', backen(Gr.klein('dornfeind'), 30, 30, '#ff3b7a', 8)); nimm('kugel', backen(Gr.klein('kugel'), 40, 40)); nimm('stern', backen(Gr.klein('stern'), 40, 40, '#ff8a2b', 14));
    for (const o in Gr.ORTE) { const g = o === 'truhe' || o === 'schrein' ? 1.35 : 0.9; nimm(o, backen(Gr.ort(o), (Gr.ORTE[o][0] + 8) * g, (Gr.ORTE[o][1] + 8) * g, o === 'truhe' ? '#ffcf45' : o === 'schrein' ? '#7de0ff' : null)); }
    for (const f in FENSTERLICHT) for (const g of [0, 1]) nimm('fenster_' + f + g, backen(Gr.ruinenfenster(f, g), Gr.RUINE[0] * 1.7, Gr.RUINE[1] * 1.7, FENSTERLICHT[f], g ? 16 : 9));
    for (let q = 0; q < 4; q++) for (const d in Gr.DINGE) nimm('ding' + q + d, backen(Gr.fenster(q, d), 60, 75, Gr.FENSTER[q].leuchten));
    await Promise.all(auf);
    for (const a in Gr.FIGUREN) {
      T[a + '_w'] = toenen(T[a], '#ffffff', 0.7); T[a + '_e'] = toenen(T[a], '#8fe4ff', 0.5);
      if (T[a + '!']) { const u = umranden(T[a + '!'], '#ffcf45', 2.2); T[a + '!'] = u; T[a + '!_w'] = toenen(u, '#ffffff', 0.6); T[a + '!_e'] = toenen(u, '#8fe4ff', 0.45); }
    }
    T.boden = boden(); T.licht = schein('#ff9a3a', 230); T.glutschein = schein('#ff7a1c', 60); T.goldschein = schein('#ffb52e', 90);
    T.eisschein = schein('#5fd0ff', 60); T.lila = schein('#8a6bff', 70); T.rosa = schein('#ff5fb4', 40); T.schatten = schein('#000000', 26);
    T.strahls = strahl('#fff0bd', 210);
    for (let q = 0; q < 4; q++) T['strahl' + q] = strahl(Gr.FENSTER[q].leuchten || '#9aa3b8', [105, 170, 230, 310][q]);
    T.dunkel = dunkel();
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
  const dazu = (dauer, malen) => { if (fx.length < 180) fx.push({ t: 0, dauer, malen }); };
  function splittern(x, y, farben, n, tempo, gr) {
    for (let i = 0; i < n && scherben.length < 260; i++) {
      const w = zufall(0, 6.283), v = zufall(0.35, 1) * tempo;
      scherben.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 40, d: zufall(0, 6), vd: zufall(-9, 9), t: 0, l: zufall(0.35, 0.7), g: zufall(0.6, 1.2) * gr, f: farben[i % farben.length], a: zufall(-0.5, 0.5) });
    }
  }
  function zacken(a, b, streu) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(2, Math.round(L / 22)), p = [];
    for (let k = 1; k <= n; k++) { const t = k / n, j = k < n ? (k % 2 ? 1 : -1) * zufall(0.4, 1) * streu : 0; p.push([a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * j, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * j]); }
    return p;
  }
  function linienzug(p, d) {
    const zug = () => { cx.beginPath(); p.forEach((q, i) => i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])); cx.stroke(); };
    cx.lineJoin = 'round'; cx.lineCap = 'round';
    cx.strokeStyle = '#7d55d6'; cx.globalAlpha *= 0.45; cx.lineWidth = d * 4; zug(); cx.globalAlpha /= 0.45;
    cx.strokeStyle = BLEI; cx.lineWidth = d * 2.3; zug(); cx.strokeStyle = '#b9a0ff'; cx.lineWidth = d * 1.45; zug(); cx.strokeStyle = '#fff6c9'; cx.lineWidth = d * 0.6; zug();
  }
  const EIS = ['#d9f7ff', '#8fe4ff', '#4fb8f0'], FEUER = ['#ffe08a', '#ff9a2b', '#e8480f', '#ffc53d'];
  // Ring aus Splittern, der sich bis r ausdehnt
  function splitterring(x, y, r, farben, dauer, n) {
    dazu(dauer, p => {
      const R = r * (0.35 + 0.65 * (1 - (1 - p) ** 3)); cx.globalAlpha = 1 - p * p;
      cx.lineWidth = 1.6; cx.strokeStyle = BLEI; cx.lineJoin = 'round';
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283, s = 7 + (i % 3) * 3, c = Math.cos(a), q = Math.sin(a), X = x + c * R, Y = y + q * R;
        cx.beginPath(); cx.moveTo(X + c * s, Y + q * s); cx.lineTo(X - q * s * 0.6, Y + c * s * 0.6); cx.lineTo(X - c * s, Y - q * s); cx.lineTo(X + q * s * 0.6, Y - c * s * 0.6); cx.closePath();
        cx.fillStyle = farben[i % farben.length]; cx.fill(); cx.stroke();
      }
    });
  }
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
        const x = e.x + zufall(-8, 8), y = e.y, n = String(e.n), g = e.k ? 29 : 20, f = e.k ? '#fff3b8' : ASTLICHT[e.ast];
        fx.push({ t: 0, dauer: e.k ? 0.75 : 0.5, zahl: true, malen(p) {
          cx.globalAlpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4; cx.font = '700 ' + g + 'px Overlock'; cx.textAlign = 'center';
          cx.lineWidth = 5; cx.lineJoin = 'round'; cx.strokeStyle = BLEI; cx.fillStyle = f;
          const Y = y - 24 * (1 - (1 - p) ** 2); cx.strokeText(n, x, Y); cx.fillText(n, x, Y);
        } });
        return;
      }
      case 'tod': splittern(e.x, e.y, FARBEN[e.art], e.art === 'engel' ? 60 : e.elite ? 26 : 6, e.art === 'engel' ? 340 : e.elite ? 220 : 130, e.elite || e.art === 'engel' ? 9 : 6); if (e.elite) beben = Math.max(beben, 5); if (e.art === 'engel') beben = 14; return;
      case 'ende': abgang = { t: 0, sieg: e.sieg, r: 0, weg: new Set() }; schmerz = e.sieg ? 0 : 1; return;
      case 'verletzt': schmerz = 1; beben = Math.max(beben, 3 + Math.min(5, e.n / 6)); return;
      case 'vergeltung': splitterring(e.x, e.y, 46, ['#e6edf9', '#a9b9d8', '#ffcf45'], 0.28, 14); return;
      case 'ausgewichen': dazu(0.6, p => schrift('Ausgewichen', e.x, e.y - 46 - p * 18, 21, '#d8c9ff', 1 - p)); return;
      case 'ring': splitterring(e.x, e.y, e.r, EIS, 0.5, 30); return;
      case 'splitter': splitterring(e.x, e.y, e.r, EIS, 0.45, 22); splittern(e.x, e.y, EIS, 16, 200, 7); return;
      case 'zweites': splitterring(e.x, e.y, 390, FEUER, 0.9, 56); beben = 10; return;
      case 'kette': { const p = [e.weg[0]]; for (let i = 1; i < e.weg.length; i++) p.push(...zacken(e.weg[i - 1], e.weg[i], 10)); dazu(0.24, q => { cx.globalAlpha = 1 - q; linienzug(p, 2.2); }); return; }
      case 'blitz': { const a = [e.x + zufall(-50, 50), e.y - 240], p = [a, ...zacken(a, [e.x, e.y], 13)]; dazu(0.22, q => { cx.globalAlpha = 1 - q; linienzug(p, 2.3); }); return; }
      case 'donner': {
        const a = [e.x + zufall(-60, 60), e.y - 420], p = [a, ...zacken(a, [e.x, e.y], 20)];
        dazu(0.4, q => { cx.globalAlpha = 1 - q; linienzug(p, 4.6); }); splitterring(e.x, e.y, e.r, ['#fff6c9', '#b9a0ff', '#ffd84a'], 0.4, 18); beben = Math.max(beben, 6); return;
      }
      case 'zack': { const p = [[e.x, e.y], ...zacken([e.x, e.y], [e.zx, e.zy], 7)]; dazu(0.14, q => { cx.globalAlpha = 1 - q; linienzug(p, 1.4); }); return; }
      case 'puff': dazu(0.26, p => { cx.globalAlpha = 1 - p; const r = e.r * (0.5 + 0.5 * p); cx.globalCompositeOperation = 'lighter'; cx.drawImage(B.glutschein.c, e.x - r * 1.3, e.y - r * 1.3, r * 2.6, r * 2.6); cx.globalCompositeOperation = 'source-over'; cx.lineWidth = 3; cx.strokeStyle = '#ffb52e'; cx.beginPath(); cx.arc(e.x, e.y, r, 0, 6.283); cx.stroke(); }); return;
      case 'einschlag': splitterring(e.x, e.y, e.r, FEUER, 0.42, 20); splittern(e.x, e.y, FEUER, 10, 190, 7); beben = Math.max(beben, 4);
        dazu(0.35, p => { cx.globalAlpha = 1 - p; cx.globalCompositeOperation = 'lighter'; const r = e.r * 1.7; cx.drawImage(B.glutschein.c, e.x - r, e.y - r, 2 * r, 2 * r); cx.globalCompositeOperation = 'source-over'; }); return;
      case 'truhe': splittern(e.x, e.y, ['#ffcf45', '#ffe08a', '#c9762f'], 18, 200, 7); return;
      case 'schrein': splitterring(e.x, e.y, 90, ['#7de0ff', '#ffcf45', '#fff'], 0.6, 20); return;
      case 'trank': dazu(0.8, p => schrift('+' + e.n, S.x, S.y - 46 - p * 22, 24, '#7dffcf', 1 - p)); return;
      case 'splitterfund': splitterring(S.x, S.y, 120, ['#ffb52e', '#8fe4ff', '#8a63e0', '#fff6d0'], 0.6, 28); return;
      case 'sog': splitterring(S.x, S.y, 200, ['#7dffcf', '#2fd6a0'], 0.6, 26); return;
      case 'entwickelt': splitterring(S.x, S.y, 170, { glut: FEUER, frost: EIS, sturm: ['#fff6c9', '#b9a0ff', '#8f7bff'] }[e.ast], 0.8, 34); return;
      case 'waechter': splitterring(e.x, e.y - 20, 110, ['#8ba0b8', '#50617a', '#ffcf45'], 0.6, 24); splittern(e.x, e.y - 40, ['#8ba0b8', '#50617a', '#5ff0ff'], 14, 170, 8); beben = Math.max(beben, 5); return;
      case 'fenster': splitterring(e.x, e.y - 80, 260, !e.weg ? ['#ffcf45', '#ffe08a'] : { glut: FEUER, frost: EIS, sturm: ['#fff6c9', '#b9a0ff', '#8f7bff'] }[G.Zauber.WEGE[e.weg].ast], 1, 40); splittern(e.x, e.y - 80, ['#fff6c9', '#ffcf45', '#8fe4ff'], 26, 230, 9); return;
      case 'aufstieg': splitterring(S.x, S.y, 110, FEUER, 0.7, 24); return;
    }
  }
  function schrift(t, x, y, g, f, a) {
    cx.globalAlpha = Math.max(0, a); cx.font = '700 ' + g + 'px Overlock'; cx.textAlign = 'center'; cx.lineJoin = 'round';
    cx.lineWidth = 5.5; cx.strokeStyle = BLEI; cx.strokeText(t, x, y); cx.fillStyle = f; cx.fillText(t, x, y);
  }

  // ---------- Malen ----------
  const st = (s, x, y) => cx.drawImage(s.c, x - s.w / 2, y - s.h / 2, s.w, s.h);
  function stDreh(s, x, y, w, sx, sy) { cx.save(); cx.translate(x, y); if (w) cx.rotate(w); cx.scale(sx || 1, sy || 1); cx.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); cx.restore(); }
  const streu = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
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
    // Felder am Boden
    for (const f of S.felder) {
      if (!da(f.x, f.y, f.r + 300)) continue;
      if (f.art === 'spur') {
        const p = f.rest / f.dauer; cx.globalAlpha = Math.min(1, p * 2) * (0.75 + 0.2 * Math.sin(uhr * 11 + f.x));
        cx.globalCompositeOperation = 'lighter'; cx.drawImage(B.glutschein.c, f.x - f.r * 1.25, f.y - f.r * 1.1, f.r * 2.5, f.r * 2.2); cx.globalCompositeOperation = 'source-over';
        stDreh(B.glut2, f.x + Math.sin(f.y) * 6, f.y - 3 + Math.sin(uhr * 9 + f.y) * 2, 0, 0.9, 0.9 + 0.15 * Math.sin(uhr * 12 + f.x));
      } else if (f.art === 'hagel') {
        cx.globalAlpha = Math.min(1, f.rest * 2) * 0.55; cx.drawImage(B.eisschein.c, f.x - f.r * 1.2, f.y - f.r * 1.2, f.r * 2.4, f.r * 2.4);
        cx.globalAlpha = Math.min(1, f.rest * 2) * 0.6; cx.strokeStyle = '#8fe4ff'; cx.lineWidth = 2; cx.setLineDash([9, 7]); cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.283); cx.stroke(); cx.setLineDash([]);
      } else if (f.dauer > 0) {
        const p = 1 - f.rest / f.dauer; cx.globalAlpha = 0.25 + 0.45 * p; cx.strokeStyle = '#ff9a2b'; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(f.x, f.y, f.r * (1.25 - 0.25 * p), 0, 6.283); cx.stroke();
      }
    }
    cx.globalAlpha = 1;
    // Kleine Funde, Truhen und Schreine
    for (const f of S.funde) {
      if (f.art === 'ding') continue;
      const x = ip(f, 'x'), y = ip(f, 'y'); if (!da(x, y, f.art === 'splitter' ? 260 : 20)) continue;
      if (f.art === 'splitter') {   // Splitter eines Anführers: Lichtsäule, Schein und Schweben
        const l = B.strahls; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.8 + 0.2 * Math.sin(uhr * 5); cx.drawImage(l.c, x - l.w / 2, y - l.h, l.w, l.h); cx.drawImage(B.eisschein.c, x - 70, y - 70, 140, 140); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
        stDreh(B.splitter, x, y - 6 + Math.sin(uhr * 3) * 4, Math.sin(uhr * 1.7) * 0.25, 1, 1); continue;
      }
      st(f.art === 'glut' ? (f.n >= 8 ? B.glut3 : f.n > 1 ? B.glut2 : B.glut1) : B[f.art], x, y);
    }
    for (const o of S.orte) if (o.art === 'fenster' && da(o.x, o.y, 330)) {   // glimmt zerbrochen und strahlt, wenn es wieder ganz ist
      const f = fensterart(o), R = o.ganz ? 320 : 180 + 16 * Math.sin(uhr * (o.waechter ? 7 : 2)), l = { glut: B.goldschein, gabe: B.goldschein, frost: B.eisschein, sturm: B.lila }[f];
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = o.ganz ? 0.9 : 0.55; cx.drawImage(l.c, o.x - R, o.y - 80 - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; st(B['fenster_' + f + (o.ganz ? 1 : 0)], o.x, o.y - 80);
    }
    for (const o of S.orte) if (o.art !== 'fenster' && da(o.x, o.y, 130)) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5; cx.drawImage((o.art === 'truhe' ? B.goldschein : B.eisschein).c, o.x - 115, o.y - 125, 230, 230); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; st(B[o.art], o.x, o.y - 10); }

    // Figuren von hinten nach vorn
    reihe.length = 0;
    for (const e of S.gegner) {
      if (abgang && abgang.sieg && (abgang.weg.has(e.nr) || Math.hypot(e.x - X, e.y - Y) < abgang.r)) { if (!abgang.weg.has(e.nr)) { abgang.weg.add(e.nr); splittern(e.x, e.y, FARBEN[e.art], 4, 120, 6); } continue; }
      e.art === 'engel' || da(ip(e, 'x'), ip(e, 'y'), 70) ? reihe.push(e) : 0; }
    reihe.sort((p, q) => (p.art === 'engel') - (q.art === 'engel') || p.y - q.y);   // der Endgegner steht immer vor der Menge
    for (const e of reihe) {
      const [x, y] = druck(ip(e, 'x'), ip(e, 'y'), X, Y);
      const s0 = B[e.art + (e.elite ? '!' : '')], s = e.starr > 0 ? B[e.art + (e.elite ? '!' : '') + '_e'] : e.wund ? B[e.art + (e.elite ? '!' : '') + '_w'] : s0;
      const fuss = Math.max(e.r + 3, s.h * 0.44);   // so weit reicht die Figur unter ihre Mitte, der Trefferkreis sitzt im Körper
      cx.globalAlpha = 0.5; cx.drawImage(B.schatten.c, x - e.r * 1.4, y + fuss - e.r * 0.65, e.r * 2.8, e.r * 1.1); cx.globalAlpha = 1;
      if (e.elite) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5; const m = { eisig: B.eisschein, dornig: B.lila }[e.elite] || B.goldschein; const R = e.elite === 'eisig' ? 138 : 62; cx.drawImage(m.c, x - R, y - R, 2 * R, 2 * R); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
      if (e.art === 'engel' && e.z === 1) {
        cx.save(); cx.translate(x, y); cx.rotate(e.w); cx.globalAlpha = 0.18 + 0.3 * Math.min(1, e.t); cx.fillStyle = '#ff3b30'; cx.fillRect(0, -30, 350, 60); cx.restore(); cx.globalAlpha = 1;
      }
      const u = e.starr > 0 ? 0 : uhr, wuchs = Math.min(1, (S.zeit - e.seit + a) / 9);
      let w = 0, sx = 1, sy = 1, dy = 0;
      if (e.art === 'fledermaus') { sx = 0.72 + 0.28 * Math.abs(Math.sin(u * 11 + e.nr)); dy = -6 + Math.sin(u * 4 + e.nr) * 3; }
      else if (e.art === 'vampir') { if (e.z === 1) { sy = 0.8; sx = 1.1; } else w = e.z === 2 ? Math.cos(e.w) * 0.4 : Math.sin(u * 7 + e.nr) * 0.06; }   // duckt sich, dann springt er
      else if (e.art === 'engel') { w = e.z === 1 ? zufall(-0.03, 0.03) : Math.sin(u * 2.4) * 0.035; sy = 1 + Math.sin(u * 3) * 0.02; if (e.z === 3) sx = sy = 1 + 0.18 * Math.min(1, e.t / 0.7); }
      else if (e.art === 'succubus') { dy = -4 + Math.sin(u * 3.4 + e.nr) * 3; if (e.z === 1) sx = sy = 1 + 0.12 * Math.min(1, e.t / 0.5); }
      else { w = Math.sin(u * 5.5 + e.nr) * 0.09; sy = 1 + Math.sin(u * 11 + e.nr) * 0.04; }
      if (e.elite === 'dornig' && e.tt > 3.8) { const q = 1 + 0.25 * Math.min(1, (e.tt - 3.8) / 0.5); sx *= q; sy *= q; }
      const my = y + fuss - s.h / 2 * sy + dy;
      stDreh(s, x, my, w, sx * wuchs, sy * wuchs);
      if (e.art === 'succubus' && e.z === 1) {   // ihre Kugel leuchtet auf, bevor sie wirft
        const R = 12 + 26 * Math.min(1, e.t / 0.6); cx.globalCompositeOperation = 'lighter'; cx.drawImage(B.rosa.c, x + s.w * 0.29 - R, my - s.h * 0.25 - R, 2 * R, 2 * R); cx.globalCompositeOperation = 'source-over';
      }
      if (e.elite && e.leben < e.voll) { const b = 58, Y0 = y + fuss - s.h - 6; cx.fillStyle = BLEI; cx.fillRect(x - b / 2 - 1.5, Y0 - 1.5, b + 3, 7); cx.fillStyle = '#ff3b57'; cx.fillRect(x - b / 2, Y0, b * Math.max(0, e.leben / e.voll), 4); }
    }
    if (abgang && !abgang.sieg) abgangVor(X, Y, hb, ho, hu);
    if (!abgang || !abgang.bruch) zauberin(S, X, Y);   // immer obenauf, damit sie im Gedränge sichtbar bleibt
    // Geschosse
    const wl = S.W.zauber.irrlicht;
    if (wl) for (let i = 0; i < wl.anzahl; i++) { const q = S.dreh + (a - 1) * wl.dreh * N.DT + i / wl.anzahl * 6.283; stDreh(B.funke, X + Math.cos(q) * wl.radius, Y + Math.sin(q) * wl.radius, q + 1.571, wl.dick / 15, wl.dick / 15); }
    for (const l of S.lichter) stDreh(B.funke, ip(l, 'x'), ip(l, 'y'), l.z ? Math.atan2(l.y - l.ay, l.x - l.ax) : uhr * 3, l.z ? 1.15 : 0.95, l.z ? 1.15 : 0.95);
    if (S.W.zauber.gewitterkrone) {   // schwebt über ihrem Kopf
      const y = Y - 62 + Math.sin(uhr * 2.4) * 3; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.75; cx.drawImage(B.lila.c, X - 40, y - 40, 80, 80); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; stDreh(B.kugel, X, y, uhr * 2.6, 0.72, 0.72);
    }
    for (const p of S.schuss) {
      const x = ip(p, 'x'), y = ip(p, 'y'); if (!da(x, y, 40)) continue;
      if (p.art === 'lanze') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.7; cx.drawImage(B.eisschein.c, x - 58, y - 58, 116, 116); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; stDreh(B.dorn, x, y, Math.atan2(p.vy, p.vx), 2.6, p.r / 10); continue; }
      if (p.art === 'wirbel') {   // Bänder, die sich nach innen drehen
        const auf = Math.min(1, p.rest * 3); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5 * auf; const R = p.r * 1.1; cx.drawImage(B.lila.c, x - R, y - R, 2 * R, 2 * R); cx.globalCompositeOperation = 'source-over'; cx.lineCap = 'round';
        for (let i = 0; i < 6; i++) { const q = (uhr * 0.9 + i / 6) % 1, r = p.r * (1 - q) + 16, w = i * 2.4 + uhr * 5; cx.globalAlpha = 0.85 * Math.min(1, q * 4) * auf; for (const [f, b] of [[BLEI, 7], ['#b9a0ff', 3.6]]) { cx.strokeStyle = f; cx.lineWidth = b; cx.beginPath(); cx.arc(x, y, r, w, w + 1.5); cx.stroke(); } }
        cx.globalAlpha = 1; stDreh(B.kugel, x, y, uhr * 6, 1, 1); continue;
      }
      if (p.art === 'kugel') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.6; const R = p.r * 1.15; cx.drawImage(B.lila.c, x - R, y - R, 2 * R, 2 * R); cx.globalAlpha = 0.9; cx.drawImage(B.lila.c, x - 42, y - 42, 84, 84); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; stDreh(B.kugel, x, y, uhr * 4); }
      else stDreh(B[p.art], x, y, Math.atan2(p.vy, p.vx));
    }
    for (const p of S.feind) { const x = ip(p, 'x'), y = ip(p, 'y'); if (da(x, y, 20)) stDreh(B.dornfeind, x, y, Math.atan2(p.vy, p.vx)); }
    for (const f of S.felder) {
      if (f.art === 'stern' && f.dauer > 0) { const q = f.rest / f.dauer; stDreh(B.stern, f.x + 90 * q, f.y - 330 * q, uhr * 7); }
      if (f.art === 'hagel' && da(f.x, f.y, f.r)) for (let i = 0; i < 9; i++) {
        const q = (uhr * 2.2 + i * 0.37) % 1, n = Math.floor(uhr * 2.2 + i * 0.37), w = streu(n, i) * 6.283, r = Math.sqrt(streu(i, n + 5)) * f.r;
        cx.globalAlpha = Math.min(1, f.rest * 3); stDreh(B.dorn, f.x + Math.cos(w) * r, f.y + Math.sin(w) * r - (1 - q) * 150, 1.571, 0.8, 0.8);
      }
    }
    cx.globalAlpha = 1;
    // Beute liegt über allem, damit man sie nicht übersieht
    for (const f of S.funde) if (f.art === 'ding') {
      const x = ip(f, 'x'), y = ip(f, 'y'), q = f.ding.guete; if (!da(x, y, 260)) continue;
      const l = B['strahl' + q]; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.75 + 0.2 * Math.sin(uhr * 4); cx.drawImage(l.c, x - l.w / 2, y - l.h, l.w, l.h); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      st(B['ding' + q + G.Beute.BASEN[f.ding.basis].bild], x, y - 4 + Math.sin(uhr * 3 + f.ding.nr) * 2);
    }
    // Scherben und Effekte
    cx.lineWidth = 1.2; cx.strokeStyle = BLEI; cx.lineJoin = 'round';
    for (const s of scherben) {
      s.t += dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.d += s.vd * dt;
      const q = s.t / s.l; if (q >= 1) continue;
      cx.globalAlpha = 1 - q * q; const c = Math.cos(s.d) * s.g, d = Math.sin(s.d) * s.g;
      cx.beginPath(); cx.moveTo(s.x + c, s.y + d); cx.lineTo(s.x - d * (0.7 + s.a), s.y + c * (0.7 + s.a)); cx.lineTo(s.x - c * 0.8, s.y - d * 0.8); cx.closePath(); cx.fillStyle = s.f; cx.fill(); cx.stroke();
    }
    scherben = scherben.filter(s => s.t < s.l);
    zahlen = 0;
    for (const f of fx) { f.t += dt; const p = f.t / f.dauer; if (p >= 1) continue; if (f.zahl) zahlen++; cx.globalAlpha = 1; f.malen(p); }
    fx = fx.filter(f => f.t < f.dauer);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';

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
    if (S.spiegel) { cx.globalAlpha = 0.6 + 0.2 * Math.sin(uhr * 4); cx.strokeStyle = '#a9e8ff'; cx.lineWidth = 2.5; cx.beginPath(); for (let i = 0; i <= 8; i++) { const q = i / 8 * 6.283 + uhr * 0.4; cx.lineTo(x + Math.cos(q) * 40, y + Math.sin(q) * 44); } cx.stroke(); cx.globalAlpha = 1; }
    const b = 46; cx.fillStyle = BLEI; cx.fillRect(x - b / 2 - 2, fuss + 5, b + 4, 10); cx.fillStyle = '#ff3b57'; cx.fillRect(x - b / 2, fuss + 7, b * Math.max(0, S.leben / S.W.leben), 6);
  }
  // Pfeile am Rand zeigen auf Fenster, Truhen, Schreine, Splitter, Beute und den Endgegner
  function zeiger(S, X, Y, ho) {
    const ziele = S.orte.filter(o => !o.ganz).map(o => o.art === 'fenster' ? [o.x, o.y - 60, B['fenster_' + fensterart(o) + 1], FENSTERLICHT[fensterart(o)], 36] : [o.x, o.y, B[o.art], o.art === 'truhe' ? '#ffcf45' : '#7de0ff']);
    for (const f of S.funde) if (f.art === 'splitter') ziele.push([f.x, f.y, B.splitter, '#fff0bd']);
    const dinge = S.funde.filter(f => f.art === 'ding').sort((p, q) => q.ding.guete - p.ding.guete || Math.hypot(p.x - X, p.y - Y) - Math.hypot(q.x - X, q.y - Y)).slice(0, 3);
    for (const f of dinge) ziele.push([f.x, f.y, B['ding' + f.ding.guete + G.Beute.BASEN[f.ding.basis].bild], Gr.FENSTER[f.ding.guete].leuchten || '#9aa3b8']);
    const e = S.endgegner && S.gegner.find(g => g.nr === S.endgegner); if (e) ziele.push([e.x, e.y, B.engel, '#ff3b30']);
    for (const [x, y, s, f, gross] of ziele) {
      const sx = (x - X) * zoom + breit / 2, sy = (y - Y + ho) * zoom, l = 30, r = breit - 30, o = 138, u = hoch - 64;
      if (sx > l - 14 && sx < r + 14 && sy > o - 20 && sy < u + 20) continue;
      const mx = breit / 2, my = hoch * MITTE, dx = sx - mx, dy = sy - my, k = Math.min(dx ? (dx > 0 ? r - mx : mx - l) / Math.abs(dx) : 9, dy ? (dy > 0 ? u - my : my - o) / Math.abs(dy) : 9);
      const zx = mx + dx * k, zy = my + dy * k, w = Math.atan2(dy, dx), g = (gross || 26) / Math.max(s.w, s.h);
      cx.fillStyle = BLEI; cx.globalAlpha = 0.8; cx.beginPath(); cx.arc(zx, zy, 18, 0, 6.283); cx.fill(); cx.globalAlpha = 1; cx.strokeStyle = f; cx.lineWidth = 2; cx.stroke();
      cx.drawImage(s.c, zx - s.w * g / 2, zy - s.h * g / 2, s.w * g, s.h * g);
      cx.fillStyle = f; cx.beginPath(); cx.moveTo(zx + Math.cos(w) * 28, zy + Math.sin(w) * 28); cx.lineTo(zx + Math.cos(w + 0.35) * 20, zy + Math.sin(w + 0.35) * 20); cx.lineTo(zx + Math.cos(w - 0.35) * 20, zy + Math.sin(w - 0.35) * 20); cx.fill();
    }
  }
  const leeren = () => { fx = []; scherben = []; beben = 0; schmerz = 0; abgang = null; };

  G.Leinwand = { anlegen, groesse, malen, ereignis, leeren, sparen, stick, ABGANG, bereit: () => bereit };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
