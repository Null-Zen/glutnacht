// Regler zum Testen: Damit stellt der Spieler Werte der Gegner um. Der Spielstand merkt sich nur, was vom Standard abweicht:
// stand.regler = { 'succubus.v': 60 }. Der Standard selbst steht in regie.js. Alle Regeln lesen die Werte aus S.W.gegner, siehe werte.
// Angezeigt, gespeichert und berichtet wird immer dieselbe Zahl, damit eine Rückmeldung sofort zu verstehen ist. Nur „%“ heißt hier 100 statt 1.
(function (G) {
  'use strict';
  const { ARTEN, PHASEN, WELLEN, ANFUEHRER, WAECHTER, ALLE, RING } = G.Regie;
  const KOMMT = [...PHASEN.map(p => p.mischung), ...WELLEN.flatMap(l => l || []).map(w => w.aus)].flatMap(Object.keys);   // Arten, die mit der Menge kommen
  const TEMPO = 'Punkte/s', MAL = '-mal', SEK = 's', WEIT = 'Punkte';

  // Der Standard aller Werte. oft: wie häufig eine Art in der Mischung ist
  const GRUND = { alle: ALLE };
  for (const a in ARTEN) GRUND[a] = Object.assign({}, ARTEN[a], KOMMT.includes(a) ? { oft: 1 } : {});
  Object.assign(GRUND.gargoyle, { kreis: RING.zahl, zu: RING.zu }); Object.assign(GRUND, { anfuehrer: ANFUEHRER, waechter: WAECHTER });

  // Je Zeile: Feld, Name, Einheit, kleinster und größter Wert, Schritt, Erklärung
  const koerper = (leben, schritt) => [['v', 'Geschwindigkeit', TEMPO, 10, 200, 1], ['s', 'Angriffsstärke', 'Leben je Treffer', 0, 60, 0.5], ['leben', 'Leben', '', schritt, leben, schritt]];
  const menge = [['r', 'Größe', WEIT, 5, 40, 1, 'Halbe Breite des Körpers. Das Bild wächst mit'], ['oft', 'Häufigkeit', '%', 0, 400, 10, 'Bei 0 % kommt keiner mehr mit der Menge'], ['glut', 'Glut', '', 0, 10, 1, 'So viel bleibt von jedem liegen']];
  const ZEILEN = {
    alle: [['tempo', 'Geschwindigkeit', '%', 50, 200, 5], ['schaden', 'Angriffsstärke', '%', 0, 300, 5], ['leben', 'Leben', '%', 10, 400, 5], ['menge', 'So viele zugleich', '%', 10, 200, 5, `Im ${G.Heldin.GRADE[0].name} die Mindestzahl jeder Welle, sonst die Höchstzahl`], ['nachschub', 'Nachschub', '%', 10, 300, 5, 'Wie schnell neue nachkommen']],
    daemon: [...koerper(80, 0.5), ...menge],
    fledermaus: [...koerper(60, 0.5), ...menge],
    succubus: [...koerper(200, 1), ['dornkraft', 'Dorn: Angriffsstärke', '%', 0, 300, 5, 'Gemessen an der Angriffsstärke'], ['dorntempo', 'Dorn: Geschwindigkeit', TEMPO, 40, 300, 5], ['pause', 'Dorn: Pause zwischen Würfen', SEK, 0.5, 15, 0.1], ['weit', 'Dorn: Reichweite', WEIT, 100, 700, 10, 'Aus dieser Entfernung fliegt er los'], ['dornen', 'Dornen zugleich in der Luft', '', 0, 20, 1, 'Fliegen schon so viele, warten alle'], ['hoechst', 'Höchstens zugleich im Feld', '', 0, 20, 1, 'In der Phase der Dornen doppelt so viele'], ...menge],
    gargoyle: [...koerper(300, 1), ['kreis', 'Einkreisung: wie viele', '', 40, 100, 1, 'Weniger als 60 lassen Lücken'], ['zu', 'Einkreisung: zieht sich zu', TEMPO, 5, 80, 1], ...menge],
    vampir: [...koerper(300, 1), ['zerfall', 'Zerfällt beim Sterben', '', 0, 10, 1, 'In so viele Kleine'], ...menge],
    skelett: [...koerper(200, 1), ...menge],
    gespenst: [...koerper(200, 1), ...menge],
    werwolf: [...koerper(10000, 10), ...menge],
    ritter: [...koerper(60000, 100), ...menge],
    aschdaemon: [...koerper(10000, 10), ...menge],
    blutfledermaus: [...koerper(5000, 10), ...menge],
    lavagargoyle: [...koerper(60000, 100), ...menge],
    fuerst: [...koerper(60000, 100), ['zerfall', 'Zerfällt beim Sterben', '', 0, 10, 1, 'In so viele Kleine'], ...menge],
    anfuehrer: [['tempo', 'Geschwindigkeit', MAL, 0.5, 3, 0.05, 'Alles hier gemessen an einem gewöhnlichen Gegner'], ['flink', 'Geschwindigkeit der Flinken', MAL, 0.5, 3, 0.05], ['schaden', 'Angriffsstärke', MAL, 0, 5, 0.1], ['leben', 'Leben', MAL, 1, 60, 0.5], ['groesse', 'Größe', MAL, 1, 3, 0.1], ['innehalten', 'Hält nach einem Treffer inne', SEK, 0, 4, 0.1], ['sprung', 'Sprung: Geschwindigkeit', TEMPO, 100, 600, 10], ['dornen', 'Dornige: Pause zwischen Würfen', SEK, 2, 15, 0.1]],
    waechter: [['tempo', 'Geschwindigkeit', '%', 50, 200, 5, 'Alles hier kommt zu den Werten der Anführer dazu'], ['schaden', 'Angriffsstärke', '%', 0, 300, 5], ['leben', 'Leben', '%', 10, 500, 5]],
    sarg: [['leben', 'Leben', '', 10, 2000, 10], ['takt', 'Pause zwischen zwei Schüben', SEK, 0.4, 8, 0.1], ['zahl', 'Fledermäuse je Schub', '', 0, 20, 1], ['dauer', 'Steht so lange', SEK, 5, 120, 5], ['glut', 'Glut darin', '%', 0, 500, 10, 'Gemessen am nächsten Aufstieg']],
    engel: [['v', 'Geschwindigkeit', TEMPO, 10, 200, 1], ['s', 'Angriffsstärke', 'Leben je Treffer', 0, 80, 0.5], ['leben', 'Leben', '', 1000, 150000, 1000], ['sturm', 'Ansturm: Geschwindigkeit', TEMPO, 100, 700, 10], ['pause', 'Pause zwischen Angriffen', SEK, 0.4, 8, 0.1], ['eile', 'Pause, wenn sein halbes Leben weg ist', SEK, 0.4, 8, 0.1], ['dornen', 'Dornen im Kranz', '', 0, 20, 1, 'Mit halbem Leben zwei mehr'], ['ruf', 'Ruft Gegner herbei', '', 0, 20, 1, 'Mit halbem Leben zwei mehr'], ['r', 'Größe', WEIT, 15, 80, 1, 'Halbe Breite des Körpers. Das Bild wächst mit']]
  };
  const SEITEN = Object.keys(ZEILEN), REGLER = {};
  for (const seite of SEITEN) for (const [feld, name, einheit, min, max, schritt, hilfe] of ZEILEN[seite]) {
    const g = GRUND[seite][feld]; REGLER[seite + '.' + feld] = { id: seite + '.' + feld, seite, feld, name, einheit, min, max, schritt, hilfe: hilfe || '', normal: einheit === '%' ? Math.round(g * 100) : g };
  }
  const LISTE = Object.keys(REGLER), kennt = id => typeof id === 'string' && Object.hasOwn(REGLER, id);

  // Auf den nächsten Schritt innerhalb der Grenzen
  const rasten = (r, x) => Number(Math.min(r.max, Math.max(r.min, r.min + Math.round((x - r.min) / r.schritt) * r.schritt)).toFixed(2));
  const wert = (regler, id) => Object.hasOwn(regler, id) ? regler[id] : REGLER[id].normal;
  function setzen(regler, id, x) { if (!kennt(id) || !Number.isFinite(x)) return; const w = rasten(REGLER[id], x); if (w === REGLER[id].normal) delete regler[id]; else regler[id] = w; }
  // was: eine Seite, ein einzelner Regler oder '' für alles
  function standard(regler, was) { for (const id of Object.keys(regler)) if (!was || id === was || id.startsWith(was + '.')) delete regler[id]; }
  const geaendert = (regler, seite) => LISTE.filter(id => Object.hasOwn(regler, id) && (!seite || REGLER[id].seite === seite));
  // Aus einem Spielstand: Unbekanntes und Unsinniges fällt weg
  function pruefen(roh) { const r = {}; if (roh && typeof roh === 'object' && !Array.isArray(roh)) for (const id of LISTE) if (Object.hasOwn(roh, id)) setzen(r, id, roh[id]); return r; }

  // Alle Werte der Gegner, wie sie gerade gelten: { alle, daemon, …, anfuehrer, waechter }
  function werte(regler) {
    const w = {}; for (const seite in GRUND) w[seite] = Object.assign({}, GRUND[seite]);
    for (const id of geaendert(regler || {})) { const r = REGLER[id]; w[r.seite][r.feld] = r.einheit === '%' ? regler[id] / 100 : regler[id]; }
    return w;
  }
  // Für Berichte: 'succubus.v 60 statt 53'
  const text = regler => geaendert(regler).map(id => `${id} ${regler[id]} statt ${REGLER[id].normal}`);

  G.Regler = { SEITEN, REGLER, LISTE, wert, setzen, standard, geaendert, pruefen, werte, text };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
