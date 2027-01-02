// Verhalten der Gegner. Jede Funktion liefert die gewünschte Bewegung [vx, vy] und darf über
// `mittel` handeln: schiessen(e, winkel, tempo, Teil des Schadens), rufen(art, x, y).
(function (G) {
  'use strict';
  const Z = G.Zufall, { laenge } = G.Feld;
  const zu = (S, e, v) => {
    const dx = S.x - e.x, dy = S.y - e.y, d = laenge(dx, dy) || 1;
    return [dx / d * v, dy / d * v, d];
  };

  // Sprung eines Vampirs, der Anführer oder Wächter ist: so lange duckt er sich, so lange springt er. Wie schnell, steht in ANFUEHRER. Die Darstellung zeigt danach seine Bahn an.
  // Wohin er springt, steht fest, sobald er sich duckt (vom Nutzer): Die Warnung bleibt liegen, und wer sie sieht, kann ausweichen, auch verlangsamt
  const SPRUNG = { ducken: 0.7, dauer: 0.6 };

  const VERHALTEN = {
    daemon: (S, e) => zu(S, e, e.v),
    gargoyle: (S, e) => zu(S, e, e.v), lavagargoyle: (S, e) => zu(S, e, e.v), aschdaemon: (S, e) => zu(S, e, e.v), skelett: (S, e) => zu(S, e, e.v), werwolf: (S, e) => zu(S, e, e.v), ritter: (S, e) => zu(S, e, e.v),
    sarg: () => [0, 0],   // steht nur da, was herauskommt, steht in regie.js

    // Flattert in Wellenlinien heran
    fledermaus(S, e, dt) {
      e.t += dt;
      const [vx, vy] = zu(S, e, e.v), s = Math.sin(e.t * 5 + e.nr) * 0.8;
      return [vx - vy * s, vy + vx * s];
    },

    // Gleitet in weiten, ruhigen Bögen heran. Andere Gegner halten ihn nicht auf, siehe auseinander in feld.js
    gespenst(S, e, dt) {
      e.t += dt;
      const [vx, vy] = zu(S, e, e.v), s = Math.sin(e.t * 1.6 + e.nr) * 0.55;
      return [vx - vy * s, vy + vx * s];
    },

    // Hält Abstand, lässt ihre Kugel aufleuchten und wirft dann einen einzelnen Dorn. z: 0 = laufen, 1 = zielen
    // Fliegt schon genug, wartet sie: Geschosse sind die Ausnahme, die Gefahr ist das Gedränge
    succubus(S, e, dt, mittel) {
      const [vx, vy, d] = zu(S, e, e.v), A = S.W.gegner.succubus;
      e.t += dt;
      if (e.z === 1) {
        if (e.t > 0.6) { e.z = 0; e.t = Z.zwischen(S, 0, 0.8); mittel.schiessen(e, Math.atan2(S.y - e.y, S.x - e.x), A.dorntempo, A.dornkraft); }
        return [0, 0];
      }
      // Es fliegen nie mehr als A.dornen zugleich. Wer schon ausholt, zählt mit, sonst werfen alle auf einmal
      if (e.t > A.pause && d < A.weit && S.feind.length + S.gegner.filter(x => x.art === 'succubus' && x.z === 1).length < A.dornen) { e.z = 1; e.t = 0; return [0, 0]; }
      if (d < 190) return [-vx * 0.8, -vy * 0.8];
      if (d < 260) return [-vy * 0.4, vx * 0.4];
      return [vx, vy];
    },

    // Läuft einfach heran. Nur als Anführer duckt er sich und springt. z: 0 = laufen, 1 = ducken, 2 = springen
    vampir(S, e, dt) {
      const [vx, vy, d] = zu(S, e, e.v);
      if (!e.elite) { e.z = 0; return [vx, vy]; }
      e.t += dt;
      if (e.z === 1) {
        if (e.t > SPRUNG.ducken) { e.z = 2; e.t = 0; }
        return [0, 0];
      }
      if (e.z === 2) {
        if (e.t > SPRUNG.dauer) { e.z = 0; e.t = 0; }
        const v = S.W.gegner.anfuehrer.sprung; return [Math.cos(e.w) * v, Math.sin(e.w) * v];
      }
      if (d < 200 && e.t > 2.4) { e.z = 1; e.t = 0; e.w = Math.atan2(S.y - e.y, S.x - e.x); }
      return [vx, vy];
    },

    // Der Endgegner wechselt zwischen Schreiten, Ansturm, Ruf und einem einzelnen Dornenkranz mit breiten Lücken.
    // z: 0 schreiten, 1 ausholen (Ansturm), 2 Ansturm, 3 Dornen, 4 Ruf
    engel(S, e, dt, mittel) {
      const [vx, vy] = zu(S, e, e.v), wild = e.leben < e.voll * 0.5, A = S.W.gegner.engel;
      e.t += dt;
      if (e.z === 0) {
        if (e.t > (wild ? A.eile : A.pause)) {
          e.t = 0; e.folge = (e.folge || 0) + 1;
          e.z = [1, 3, 1, 4][e.folge % 4];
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
        return [Math.cos(e.w) * A.sturm, Math.sin(e.w) * A.sturm];
      }
      if (e.z === 3) {   // kurz stillstehen, dann ein Kranz
        const n = A.dornen && A.dornen + (wild ? 2 : 0);
        if (e.t > 0.8) {
          e.t = 0; e.z = 0;
          for (let i = 0; i < n; i++) mittel.schiessen(e, e.w + i / n * Math.PI * 2, 120, 0.6);
        }
        return [0, 0];
      }
      if (e.t > 0.7) {
        const n = A.ruf && A.ruf + (wild ? 2 : 0);
        for (let i = 0; i < n; i++) {
          const w = i / n * Math.PI * 2;
          mittel.rufen(wild && i % 3 === 0 ? 'gargoyle' : 'daemon', e.x + Math.cos(w) * 80, e.y + Math.sin(w) * 80);
        }
        e.z = 0; e.t = 0;
      }
      return [0, 0];
    }
  };
  VERHALTEN.blutfledermaus = VERHALTEN.fledermaus; VERHALTEN.fuerst = VERHALTEN.vampir;
  G.KI = G.KI || {};
  G.KI.gegner = VERHALTEN; G.KI.SPRUNG = SPRUNG;
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
