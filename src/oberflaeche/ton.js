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
  const glas = (f, laut, wann) => { klang(f, 0.35, laut, 'sine', 0, wann); klang(f * 2.76, 0.2, laut * 0.4, 'sine', 0, wann); klang(f * 5.4, 0.1, laut * 0.2, 'sine', 0, wann); };
  let glutTon = 0;
  // [Mindestabstand in s, Klang]
  const TOENE = {
    glut: [0.045, () => { glutTon = (glutTon + 1) % 8; klang([659, 740, 784, 880, 988, 1047, 1175, 1319][glutTon], 0.09, 0.05, 'sine'); }],
    wurf: [0.09, () => zischen(0.12, 0.05, 1800, 500)],
    tod: [0.05, () => { zischen(0.09, 0.07, 5200, 2600); klang(1800 + Math.random() * 1400, 0.07, 0.035, 'sine'); }],
    blitz: [0.08, () => { zischen(0.1, 0.12, 6500, 1200); klang(220, 0.08, 0.05, 'sawtooth', 60); }],
    ring: [0.2, () => { zischen(0.4, 0.12, 3500, 900); glas(1320, 0.05); }],
    einschlag: [0.08, () => { klang(150, 0.3, 0.2, 'sine', 40); zischen(0.25, 0.15, 900, 200); }],
    donner: [0.2, () => { klang(90, 0.6, 0.28, 'sine', 32); zischen(0.4, 0.2, 2500, 180); }],
    verletzt: [0.12, () => { klang(190, 0.16, 0.16, 'square', 90); zischen(0.08, 0.1, 1200, 400); }],
    splitter: [0.2, () => { for (let i = 0; i < 5; i++) glas(1400 + Math.random() * 1500, 0.05, i * 0.03); }],
    gold: [0.06, () => { klang(1568, 0.07, 0.05, 'square'); klang(2093, 0.12, 0.04, 'square', 0, 0.05); }],
    trank: [0.2, () => { klang(392, 0.15, 0.1, 'sine', 784); klang(523, 0.2, 0.08, 'sine', 1047, 0.08); }],
    ding0: [0.1, () => glas(660, 0.12)], ding1: [0.1, () => { glas(784, 0.13); glas(1175, 0.1, 0.09); }],
    ding2: [0.1, () => [784, 988, 1319].forEach((f, i) => glas(f, 0.13, i * 0.09))],
    ding3: [0.1, () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => glas(f, 0.16, i * 0.1))],
    aufstieg: [0.3, () => [523, 659, 784, 1047].forEach((f, i) => klang(f, 0.3, 0.1, 'triangle', 0, i * 0.07))],
    karte: [0.1, () => { glas(880, 0.12); zischen(0.2, 0.06, 1500, 4000); }],
    truhe: [0.2, () => { klang(160, 0.12, 0.15, 'square', 110); [659, 880, 1175].forEach((f, i) => glas(f, 0.1, 0.1 + i * 0.07)); }],
    schrein: [0.2, () => [440, 554, 659, 880].forEach((f, i) => klang(f, 0.7, 0.07, 'sine', 0, i * 0.05))],
    fenster: [0.5, () => { for (let i = 0; i < 7; i++) glas(1200 + Math.random() * 1400, 0.05, i * 0.07); [392, 523, 659, 784, 1047].forEach((f, i) => glas(f, 0.15, 0.5 + i * 0.11)); }],
    ansage: [0.5, () => { klang(98, 0.9, 0.2, 'triangle', 82); klang(147, 0.9, 0.12, 'triangle', 123, 0.02); }],
    endgegner: [1, () => { [65, 69, 98].forEach((f, i) => klang(f, 1.8, 0.2, 'sawtooth', f * 0.8, i * 0.12)); }],
    sieg: [1, () => [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => glas(f, 0.16, i * 0.14))],
    tot: [1, () => [392, 330, 262, 196].forEach((f, i) => klang(f, 0.6, 0.14, 'triangle', f * 0.94, i * 0.22))],
    tippen: [0.04, () => klang(620, 0.05, 0.06, 'sine', 480)], nein: [0.1, () => klang(180, 0.12, 0.1, 'square', 140)]
  };
  function spielen(n) {
    if (!an || !ac || ac.state !== 'running' || !TOENE[n]) return;
    const t = ac.currentTime; if (t - (zuletzt[n] || -9) < TOENE[n][0]) return;
    zuletzt[n] = t; try { TOENE[n][1](); } catch (e) { /* Ton ist entbehrlich */ }
  }
  const NACH = { kette: 'blitz', zack: null, puff: null, schaden: null, zweites: 'splitter', sog: 'schrein', splitterfund: 'schrein', anfuehrer: 'ansage', waechter: 'ansage', spiegel: null };
  function ereignis(e) {
    if (e.a === 'ding') return spielen('ding' + e.ding.guete);
    if (e.a === 'ende') return spielen(e.sieg ? 'sieg' : 'tot');
    spielen(e.a in NACH ? NACH[e.a] : e.a);
  }
  G.Ton = { wecken, spielen, ereignis, schalten(x) { an = x; if (!x && ac) ac.suspend().catch(() => {}); else if (x) wecken(); } };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
