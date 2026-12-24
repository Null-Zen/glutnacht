// Verhalten der Gegner. Jede Funktion liefert die gewünschte Bewegung [vx, vy] und darf über
// `mittel` handeln: schiessen(e, winkel, tempo, schaden), rufen(art, x, y).
(function (G) {
  'use strict';
  const Z = G.Zufall;
  const zu = (S, e, v) => {
    const dx = S.x - e.x, dy = S.y - e.y, d = Math.hypot(dx, dy) || 1;
    return [dx / d * v, dy / d * v, d];
  };

  const VERHALTEN = {
    moorling: (S, e) => zu(S, e, e.v),
    wicht: (S, e) => zu(S, e, e.v),

    // Flattert in Wellenlinien heran
    falter(S, e, dt) {
      e.t += dt;
      const [vx, vy] = zu(S, e, e.v), s = Math.sin(e.t * 5 + e.nr) * 0.8;
      return [vx - vy * s, vy + vx * s];
    },

    // Hält Abstand und spuckt Dornen
    spucker(S, e, dt, mittel) {
      const [vx, vy, d] = zu(S, e, e.v);
      e.t += dt;
      if (e.t > 3.2 && d < 330) {
        e.t = Z.zwischen(S, 0, 0.6);
        mittel.schiessen(e, Math.atan2(S.y - e.y, S.x - e.x), 125, e.s);
      }
      if (d < 150) return [-vx * 0.8, -vy * 0.8];
      if (d < 200) return [-vy * 0.4, vx * 0.4];
      return [vx, vy];
    },

    // Läuft an, duckt sich, springt. z: 0 = laufen, 1 = ducken, 2 = springen
    hund(S, e, dt) {
      const [vx, vy, d] = zu(S, e, e.v);
      e.t += dt;
      if (e.z === 1) {
        if (e.t > 0.55) { e.z = 2; e.t = 0; e.w = Math.atan2(S.y - e.y, S.x - e.x); }
        return [0, 0];
      }
      if (e.z === 2) {
        if (e.t > 0.6) { e.z = 0; e.t = 0; }
        return [Math.cos(e.w) * 255, Math.sin(e.w) * 255];
      }
      if (d < 165 && e.t > 2.4) { e.z = 1; e.t = 0; }
      return [vx, vy];
    },

    // Der Moorkönig wechselt zwischen Schreiten, Sporenkranz, Ansturm und Ruf.
    // z: 0 schreiten, 1 ausholen (Ansturm), 2 Ansturm, 3 Sporen, 4 Ruf
    koenig(S, e, dt, mittel) {
      const [vx, vy] = zu(S, e, e.v), wild = e.leben < e.voll * 0.5;
      e.t += dt;
      if (e.z === 0) {
        if (e.t > (wild ? 1.8 : 2.8)) {
          e.t = 0; e.folge = (e.folge || 0) + 1;
          e.z = [1, 3, 4, 3][e.folge % 4];
          e.w = Math.atan2(S.y - e.y, S.x - e.x); e.n = 0;
        }
        return [vx, vy];
      }
      if (e.z === 1) {
        if (e.t < 0.6) e.w = Math.atan2(S.y - e.y, S.x - e.x);
        if (e.t > 1) { e.z = 2; e.t = 0; }
        return [0, 0];
      }
      if (e.z === 2) {
        if (e.t > 0.95) { e.z = 0; e.t = 0; }
        return [Math.cos(e.w) * 300, Math.sin(e.w) * 300];
      }
      if (e.z === 3) {
        const ringe = wild ? 3 : 2, n = 12;
        if (e.t > 0.5) {
          e.t = 0;
          for (let i = 0; i < n; i++) mittel.schiessen(e, e.w + (i + e.n * 0.5) / n * Math.PI * 2, 100, e.s * 0.6);
          if (++e.n >= ringe) e.z = 0;
        }
        return [0, 0];
      }
      if (e.t > 0.7) {
        const n = wild ? 7 : 5;
        for (let i = 0; i < n; i++) {
          const w = i / n * Math.PI * 2;
          mittel.rufen(wild && i % 3 === 0 ? 'wicht' : 'moorling', e.x + Math.cos(w) * 80, e.y + Math.sin(w) * 80);
        }
        e.z = 0; e.t = 0;
      }
      return [0, 0];
    }
  };
  G.KI = G.KI || {};
  G.KI.gegner = VERHALTEN;
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
