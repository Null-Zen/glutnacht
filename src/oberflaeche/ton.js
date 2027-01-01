// Töne aus dem Rechner: kurze Klänge mit WebAudio, keine Dateien.
(function (G) {
  'use strict';
  let ac = null, aus = null, an = true, rausch = null;
  const zuletzt = {};
  // Muss aus einer Berührung heraus aufgerufen werden, sonst bleibt iOS stumm
  function wecken() {
    if (!an) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        aus = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.5; aus.connect(g); g.connect(ac.destination);
        rausch = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  // Die App verschwindet vom Bildschirm: iOS gibt danach oft vor, der Ton liefe, und bleibt stumm. Darum beginnt die nächste Berührung mit einer frischen Ausgabe, deren Uhr wieder bei null steht
  function schlafen() {
    if (!ac) return; const alt = ac; ac = aus = null; for (const n in zuletzt) delete zuletzt[n];
    try { alt.close().catch(() => {}); } catch (e) { /* schon zu */ }
  }
  function klang(f, dauer, laut, art, nach, wann) {
    const t = ac.currentTime + (wann || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = art || 'triangle'; o.frequency.setValueAtTime(f, t); if (nach) o.frequency.exponentialRampToValueAtTime(nach, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(laut, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(aus); o.start(t); o.stop(t + dauer + 0.02);
  }
  function zischen(dauer, laut, von, bis, wann) {
    const t = ac.currentTime + (wann || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = rausch; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); s.connect(f); f.connect(g); g.connect(aus); s.start(t); s.stop(t + dauer);
  }
  // Gestrichenes Glas: schwillt weich an, die Tonhöhe bleibt fest. Zwei fast gleiche Töne schweben gegeneinander
  function streichen(f, dauer, laut, wann) {
    const t = ac.currentTime + (wann || 0), g = ac.createGain(); g.connect(aus);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(laut, t + 0.14); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    for (const [d, l] of [[0, 1], [2.2, 0.7]]) { const o = ac.createOscillator(), m = ac.createGain(); o.frequency.value = f + d; m.gain.value = l; o.connect(m); m.connect(g); o.start(t); o.stop(t + dauer + 0.02); }
  }
  // Leiser Hauch, der mit anschwillt
  function hauch(f, dauer, laut) {
    const t = ac.currentTime, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = rausch; s.loop = true; q.type = 'bandpass'; q.Q.value = 0.8; q.frequency.value = f; s.connect(q); q.connect(g); g.connect(aus);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(laut, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); s.start(t); s.stop(t + dauer);
  }
  const glas = (f, laut, wann) => { klang(f, 0.35, laut, 'sine', 0, wann); klang(f * 2.76, 0.2, laut * 0.4, 'sine', 0, wann); klang(f * 5.4, 0.1, laut * 0.2, 'sine', 0, wann); };
  // Glocke auf dem Ton f, mit den Teiltönen einer gegossenen: Der tiefste summt am längsten nach
  const glocke = (f, laut, wann) => { [[0.5, 0.2, 3.2], [1, 0.13, 2.4], [1.19, 0.09, 2], [1.5, 0.07, 1.6], [2.01, 0.05, 1.1], [3, 0.03, 0.7]].forEach(([k, l, d]) => klang(f * k, d, l * laut, 'sine', f * k * 0.997, wann)); zischen(0.05, 0.05 * laut, 2600, 900, wann); };
  let glutTon = 0;
  // [Mindestabstand in s, Klang]
  const TOENE = {
    glut: [0.045, () => { glutTon = (glutTon + 1) % 8; klang([659, 740, 784, 880, 988, 1047, 1175, 1319][glutTon], 0.09, 0.05, 'sine'); }],
    wurf: [0.09, () => zischen(0.12, 0.05, 1800, 500)],
    tod: [0.05, () => { zischen(0.09, 0.07, 5200, 2600); klang(1800 + Math.random() * 1400, 0.07, 0.035, 'sine'); }],
    blitz: [0.08, () => { zischen(0.1, 0.12, 6500, 1200); klang(220, 0.08, 0.05, 'sawtooth', 60); }],
    welle: [0.2, () => { zischen(0.4, 0.12, 3500, 900); glas(1320, 0.05); }],
    einschlag: [0.08, () => { klang(150, 0.3, 0.2, 'sine', 40); zischen(0.25, 0.15, 900, 200); }],
    donner: [0.2, () => { klang(90, 0.6, 0.28, 'sine', 32); zischen(0.4, 0.2, 2500, 180); }],
    verletzt: [0.12, () => { klang(190, 0.16, 0.16, 'square', 90); zischen(0.08, 0.1, 1200, 400); }],
    zerspringt: [0.2, () => { for (let i = 0; i < 5; i++) glas(1400 + Math.random() * 1500, 0.05, i * 0.03); }],
    scherben: [0.12, () => { for (let i = 0; i < 2; i++) glas(1700 + Math.random() * 1500, 0.03, i * 0.03); }],
    zerbricht: [0.1, () => { glas(2100 + Math.random() * 700, 0.035); zischen(0.22, 0.06, 1400, 500); }],
    quelle: [0.4, () => { [523, 659, 784].forEach((f, i) => klang(f, 0.5, 0.05, 'sine', f * 1.01, i * 0.07)); zischen(0.5, 0.05, 900, 500); }],
    flut: [0.3, () => { zischen(0.7, 0.13, 420, 1300); klang(110, 0.5, 0.08, 'sine', 70); }],
    strahl: [0.4, () => { streichen(659.3, 0.8, 0.025); streichen(987.8, 0.8, 0.0175, 0.05); streichen(1318.5, 0.8, 0.011, 0.1); hauch(3400, 0.6, 0.009); }],
    tick: [0.12, e => { klang(e.tack ? 1175 : 1568, 0.07, 0.035, 'triangle', e.tack ? 988 : 1319); zischen(0.14, 0.03, 5200, 2600); }],
    bann: [0.25, () => { klang(82, 0.45, 0.2, 'sine', 41); [392, 466, 587].forEach(f => klang(f, 0.35, 0.035, 'triangle', f * 0.98)); zischen(0.3, 0.09, 700, 3200); }],
    strudel: [0.4, () => { zischen(0.9, 0.06, 1500, 380); klang(196, 0.8, 0.035, 'sine', 110); }],
    berst: [0.2, () => { for (let i = 0; i < 3; i++) glas(1100 + Math.random() * 1300, 0.04, i * 0.025); klang(130, 0.22, 0.12, 'sine', 48); zischen(0.18, 0.09, 4200, 900); }],
    siegel: [0.2, () => { glas(784, 0.05); glas(1175, 0.045, 0.04); klang(196, 0.35, 0.07, 'triangle', 98); }],
    glutfunke: [0.09, () => { glas(1900 + Math.random() * 900, 0.022); }],
    gepanzert: [0.15, () => { glas(620, 0.05); glas(930, 0.035, 0.03); }],
    vergolten: [0.15, () => { klang(98, 0.45, 0.22, 'sine', 41); for (let i = 0; i < 4; i++) glas(520 + i * 190, 0.045, i * 0.03); zischen(0.35, 0.1, 600, 2600); }],
    prall: [0.07, () => { glas(1250 + Math.random() * 500, 0.035); }],
    murmel: [0.15, () => { for (let i = 0; i < 4; i++) glas(1500 + Math.random() * 1200, 0.04, i * 0.02); }],
    jagd: [0.15, () => { klang(880, 0.3, 0.05, 'triangle', 440); glas(1760, 0.045); zischen(0.2, 0.07, 5200, 1400); }],
    schatten: [0.3, () => { hauch(700, 0.6, 0.02); klang(147, 0.6, 0.05, 'sine', 98); }],
    schattenbruch: [0.2, () => { klang(98, 0.4, 0.16, 'sine', 44); for (let i = 0; i < 3; i++) glas(700 + i * 260, 0.04, i * 0.03); zischen(0.25, 0.07, 1800, 400); }],
    aufbruch: [0.2, () => { klang(120, 0.25, 0.12, 'sine', 50); zischen(0.18, 0.08, 1600, 300); glas(990, 0.03); }],
    ernte: [0.1, e => { [784, 1175].concat(e.gross ? [1568, 2093] : []).forEach((f, i) => glas(f, 0.05, i * 0.06)); }],
    seele: [0.18, () => { hauch(1500, 0.5, 0.02); klang(740, 0.4, 0.018, 'sine', 988); }],
    hieb: [0.1, () => { zischen(0.13, 0.09, 2600, 5200); klang(2400, 0.12, 0.018, 'triangle', 1900, 0.02); }],
    panzer: [0.3, () => { glas(988, 0.05); glas(1480, 0.04, 0.06); }],
    gold: [0.06, () => { klang(1568, 0.07, 0.05, 'square'); klang(2093, 0.12, 0.04, 'square', 0, 0.05); }],
    trank: [0.2, () => { klang(392, 0.15, 0.1, 'sine', 784); klang(523, 0.2, 0.08, 'sine', 1047, 0.08); }],
    aufstieg: [0.3, () => [523, 659, 784, 1047].forEach((f, i) => klang(f, 0.3, 0.1, 'triangle', 0, i * 0.07))],
    karte: [0.1, () => { glas(880, 0.12); zischen(0.2, 0.06, 1500, 4000); }],
    truhe: [0.2, () => { klang(160, 0.12, 0.15, 'square', 110); }],
    // Die Truhe geht auf. Wann was erklingt, steht bei TRUHE in masken.js: Sie pocht, springt auf, jede Linse hat ihren Ton, und am Ende klingen sie zusammen
    pocht: [0.1, e => { klang(98, 0.2, 0.12 + 0.06 * (e.n || 0), 'sine', 52); zischen(0.06, 0.05, 900, 300); }],
    truheauf: [0.5, () => { klang(150, 0.16, 0.12, 'square', 90); zischen(0.7, 0.07, 700, 4200); [392, 587, 784].forEach((f, i) => streichen(f, 1.3, 0.03, i * 0.04)); }],
    linse: [0.03, e => { glas([659, 784, 988, 1175, 1319, 1568][Math.min(5, e.n || 0)], 0.1); }],
    truheganz: [0.3, () => { klang(131, 0.7, 0.14, 'triangle', 128); [784, 988, 1175, 1568].forEach((f, i) => glas(f, 0.11, i * 0.02)); }],
    schrein: [0.2, () => [440, 554, 659, 880].forEach((f, i) => klang(f, 0.7, 0.07, 'sine', 0, i * 0.05))],
    verwandlung: [0.5, () => { klang(131, 1.3, 0.16, 'triangle', 262); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => glas(f, 0.13, i * 0.06)); hauch(2600, 1.2, 0.03); }],
    glutstein: [0.5, () => { klang(330, 0.4, 0.05, 'sine', 495); glas(988, 0.03, 0.12); }],
    geysir: [0.12, () => { zischen(0.45, 0.1, 500, 2600); klang(140, 0.3, 0.07, 'sine', 70); }],
    fenster: [0.5, () => { for (let i = 0; i < 7; i++) glas(1200 + Math.random() * 1400, 0.05, i * 0.07); [392, 523, 659, 784, 1047].forEach((f, i) => glas(f, 0.15, 0.5 + i * 0.11)); }],
    ansage: [0.5, () => { klang(98, 0.9, 0.2, 'triangle', 82); klang(147, 0.9, 0.12, 'triangle', 123, 0.02); }],
    // Eine Phase ist überstanden: ein einzelner, tiefer Schlag der Turmglocke. So lange überlebt wie nie: zwei helle Schläge einer kleineren
    phase: [1, () => glocke(262, 1)],
    rekord: [1, () => { glocke(523, 0.62); glocke(784, 0.62, 0.42); }],
    // Eine Evolution aus der Hand: erst der Schlag, dann steigt das Glas auf
    gezuendet: [0.5, () => { klang(82, 0.9, 0.3, 'sine', 30); zischen(0.6, 0.2, 400, 5200); [523, 784, 1047, 1568].forEach((f, i) => glas(f, 0.13, 0.08 + i * 0.06)); }],
    tat: [0.2, () => { [1319, 1760, 2349].forEach((f, i) => glas(f, 0.05, 0.25 + i * 0.09)); }],
    sarg: [0.5, () => { klang(73, 1.1, 0.2, 'sawtooth', 52); zischen(0.9, 0.09, 260, 900); }],
    sargweg: [0.5, () => { klang(60, 0.8, 0.14, 'sine', 38); zischen(0.7, 0.06, 700, 200); }],
    endgegner: [1, () => { [65, 69, 98].forEach((f, i) => klang(f, 1.8, 0.2, 'sawtooth', f * 0.8, i * 0.12)); }],
    sieg: [1, () => [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => glas(f, 0.16, i * 0.14))],
    tot: [1, () => [392, 330, 262, 196].forEach((f, i) => klang(f, 0.6, 0.14, 'triangle', f * 0.94, i * 0.22))],
    tippen: [0.04, () => klang(620, 0.05, 0.06, 'sine', 480)], nein: [0.1, () => klang(180, 0.12, 0.1, 'square', 140)]
  };
  function spielen(n, e) {
    if (!an || !ac || ac.state !== 'running' || !TOENE[n]) return;
    const t = ac.currentTime; if (t - (zuletzt[n] || -9) < TOENE[n][0]) return;
    zuletzt[n] = t; try { TOENE[n][1](e || {}); } catch (e) { /* Ton ist entbehrlich */ }
  }
  const NACH = { platz: 'schrein', bruch: 'zerspringt', zusammen: 'flut', splittert: 'scherben', frostsprung: 'scherben', dornbruch: 'scherben', kette: 'blitz', sog: 'schrein', anfuehrer: 'ansage', waechter: 'ansage', wiederkehr: 'schrein', erloschen: 'sargweg', entkommen: 'glutstein' };
  function ereignis(e) {
    if (e.a === 'ende') { if (!e.sieg) spielen('tot'); return; }   // beim Sieg erst, wenn der Endgegner zerspringt, siehe app.js
    spielen(NACH[e.a] || e.a, e);
  }
  G.Ton = { NAMEN: Object.keys(TOENE), wecken, schlafen, spielen, ereignis, schalten(x) { an = x; if (!x && ac) ac.suspend().catch(() => {}); else if (x) wecken(); } };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
