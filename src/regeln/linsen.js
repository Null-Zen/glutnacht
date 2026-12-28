// Linsen: Der Zauber bestimmt Element, Form und Bahn, die Linse, was dazu geschieht. Jeder Zauber fasst genau eine, sie gilt nur diese Nacht.
// Nur Talente ändern den Angriff selbst (Anzahl, Schaden, Größe, Dauer, Cooldown). Eine Linse hängt am Angriff und bewirkt etwas anderes.
// Die Mechaniken sind getrennt: Pentagramm, Sog, Geister, Explosion, Siegel, Heilkreis, Aufladen und Wagnis gibt es nur hier, nie bei einem Zauber.
// Manche ändern nur Werte (aendern). Andere greifen beim Wirken ein, wirken.js und nacht.js rufen dafür die Funktionen unten auf.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, Zb = G.Zauber, { DT, laenge, imKreis, nachbarn, gedraenge, zuSehen, stossen } = F, { f0, s } = Zb;
  const KREIS = Math.PI * 2, prozent = x => Math.round(x * 100) + '\u00a0%';
  // Pentagramm und Strudel haben eigenen Schaden. Er wächst mit der Stufe so schnell wie die Zauber selbst
  const eigen = (r, W, grund) => grund * Math.pow(1.285, r - 1) * (1 + W.schaden);
  // Kettenblitz und Sonnenuhr treffen anfangs nur einen oder zwei. Dort wäre das Pentagramm die Pflichtwahl, darum hat es bis Stufe 3 nur halb so viel Schaden, reif den vollen
  const BANN_JUNG = ['kettenblitz', 'sonnenuhr'];
  // Die Explosion ist überall gleich stark. Wer sonst nur wenige zugleich trifft, gewönne damit zu viel, bei ihm fällt sie schwächer aus
  const BERST = { kettenblitz: 0.3, gewitterwolke: 0.55, eispanzer: 0.5, eisfestung: 0.7, sonnenrad: 0.75, sonnenuhr: 0.6, spiegelsaal: 0.7 };
  const SIEGEL = 5, AUFBRUCH = 0.6;   // so viele Siegel trägt ein Gegner, bis sie aufbrechen, und so viel von ihrem Schaden trifft ihn dann noch einmal
  const HOECHSTENS = { geister: 8, jaeger: 28 };   // so viele Geister der Seelenlinse und so viele Jäger insgesamt fliegen zugleich

  // Wo der Sog der Strudellinse wirkt, richtet sich danach, wie der Zauber seinen Ort findet. Wenige Gestalten weichen ab
  //   ziel: vor dem Einsatz am Ziel, voraus: auf seiner Bahn, ringsum: um die Zauberin, traegt: was sich bewegt, nimmt ihn mit
  const SOG = { sucht: 'ziel', bahn: 'traegt', rund: 'ringsum' }, ABWEICHEND = { gewitterwolke: 'traegt', donnerschritt: 'voraus', sonnenuhr: 'voraus', prisma: 'voraus', leuchtfeuer: 'voraus', polarlicht: 'ringsum' };
  const sogart = form => ABWEICHEND[form] || SOG[Zb.FORMEN[form].art];
  // Wer Gegner auf Abstand hält, braucht ein größeres Pentagramm, sonst stünde keiner darin
  const HAELT_FERN = { eisfestung: 'wallkreis', klingenmuehle: 'radius' };
  // Wie weit eine Gestalt rund um die Zauberin reicht
  const reichweite = w => w.schichten ? 170 : w.kreis || w.radius;

  const LINSEN = {
    bannlinse: {
      name: 'Bannlinse', text: 'Ein Pentagramm flammt auf, wo der Zauber trifft. Es verletzt alle darin und wirft sie zurück.',
      bei: form => ({ sucht: 'Wo er trifft,', bahn: 'Mitten auf seiner Bahn', rund: 'Unter dir' })[Zb.FORMEN[form].art] + ' flammt immer wieder ein Pentagramm auf. Es verletzt alle darin und wirft sie zurück.',
      aendern(w, r, W, form) { w.bann = eigen(r, W, 36) * (BANN_JUNG.includes(form) ? Math.min(1, Math.max(0.5, (r - 1) / (Zb.REIF - 1))) : 1); w.bannkreis = Math.max(118 * (1 + W.weite), w[HAELT_FERN[form]] + 40 || 0); w.banntakt = 4.4 / (1 + W.zaubertempo); },
      zeilen: w => [['Schaden', f0(w.bann)], ['Umkreis', f0(w.bannkreis)], ['Alle', s(w.banntakt)]]
    },
    strudellinse: {
      name: 'Strudellinse', text: 'Ein Sog zieht Gegner dort zusammen, wo der Zauber wirkt.',
      bei: form => ({ ziel: 'Vor dem Einsatz reißt ein Strudel auf und zieht Gegner zusammen. Dann schlägt er mitten hinein.', voraus: 'Auf seiner Bahn reißt ein Strudel auf und zieht Gegner hinein.', traegt: 'Was über das Feld zieht, reißt Gegner an sich und nimmt sie mit.', ringsum: 'Ein großer Strudel zieht Gegner von weit her in seine Reichweite, aber nie bis zu dir.' })[sogart(form)],
      aendern(w, r, W, form) { w.sog = sogart(form); w.strudel = eigen(r, W, 3); w.strudelkreis = 120 * (1 + W.weite); w.strudeldauer = 1.6 * (1 + W.dauer); w.strudeltakt = 5 / (1 + W.zaubertempo); },
      zeilen: w => w.sog === 'traegt' ? [['Sog', f0(w.radius + 75)]] : [['Schaden je 0,4 s', f0(w.strudel)], ['Umkreis', f0(w.sog === 'ringsum' ? reichweite(w) + 100 : w.strudelkreis)], ['Alle', s(w.strudeltakt)]]
    },
    seelenlinse: {
      name: 'Seelenlinse', text: 'Wen der Zauber besiegt, der wird zum Geist und wirkt ihn beim nächsten Gegner noch einmal, nur kleiner.',
      bei: form => 'Immer wieder wird ein Besiegter zum Geist. Beim nächsten Gegner ' + GEIST[Zb.grundzauber(form)].text,
      aendern(w, r, W) { w.seelentakt = 0.9 / (1 + W.zaubertempo); },
      zeilen: w => [['Höchstens alle', s(w.seelentakt)]]
    },
    berstlinse: {
      name: 'Berstlinse', text: 'Wen der Zauber besiegt, der zerspringt wie ein Fenster und verletzt alle ringsum.',
      bei: () => 'Immer wieder zerspringt ein Besiegter wie ein Fenster und verletzt alle ringsum.',
      aendern(w, r, W, form) { w.berst = eigen(r, W, 23) * (BERST[form] || 1); w.berstkreis = 86 * (1 + W.weite); w.bersttakt = 1; },
      zeilen: w => [['Schaden', f0(w.berst)], ['Umkreis', f0(w.berstkreis)], ['Höchstens alle', s(w.bersttakt)]]
    },
    siegellinse: {
      name: 'Siegellinse', text: 'Jeder Treffer brennt dem Gegner ein Siegel ein. Das fünfte lässt alle aufbrechen. Stark gegen Anführer und Wächter.',
      bei: () => `Jeder Treffer brennt dem Gegner ein Siegel ein. Das ${['', '', '', 'dritte', 'vierte', 'fünfte', 'sechste'][SIEGEL]} lässt alle aufbrechen und trifft ihn schwer.`,
      aendern(w) { w.siegel = AUFBRUCH; },
      zeilen: w => [['Siegel', SIEGEL], ['Aufbruch', prozent(w.siegel) + ' ihres Schadens']]
    },
    ruhelinse: {
      name: 'Ruhelinse', text: 'Bist du verletzt, wartet dort, wo der Zauber trifft, ein Kreis auf dich. Trittst du hinein, heilt er dich ein paar Sekunden.',
      bei: () => 'Bist du verletzt, wartet dort, wo er trifft, ein Kreis auf dich. Trittst du hinein, beginnt er zu heilen, solange du darin bleibst.',
      aendern(w, r, W) { w.ruhe = 5; w.ruhekreis = 64 * (1 + W.weite); w.ruhedauer = 5 * (1 + W.dauer); w.ruhetakt = 10 / (1 + W.zaubertempo); },
      zeilen: w => [['Heilt', f0(w.ruhe * w.ruhedauer)], ['In', s(w.ruhedauer)], ['Alle', s(w.ruhetakt)]]
    },
    glutlinse: {
      name: 'Glutlinse', text: 'Glut lädt den Zauber auf. Ein roter Stein entfesselt ihn gleich dreimal.', bei: () => 'Jede Glut, die du aufhebst, lädt ihn auf. Ein roter Stein entfesselt ihn gleich dreimal.',
      aendern(w) { w.lade = 0.07; },
      zeilen: w => [['Je Glut', prozent(w.lade)]]
    },
    wagnislinse: {
      name: 'Wagnislinse', text: 'Je weniger Leben du hast, desto öfter wirkt der Zauber.', bei: () => 'Je weniger Leben du hast, desto öfter wirkt er: bei der Hälfte 60 % öfter, kurz vor dem Ende doppelt so oft.',
      aendern(w) { w.wagnis = 1.2; },
      zeilen: () => [['Bei halbem Leben', '+60\u00a0%']]
    }
  };
  const LISTE = Object.keys(LINSEN); for (const id of LISTE) LINSEN[id].id = id;
  // Linsen kann man sich durch Taten verdienen lassen, nie durch Gold. ab: [Zähler in der Bilanz, wie viel, was zu tun ist]. In der Testphase trägt keine ein ab
  const offen = P => LISTE.filter(l => !LINSEN[l].ab || P.bilanz[LINSEN[l].ab[0]] >= LINSEN[l].ab[1]);

  // ---------- Takt ----------
  const tempo = (S, w) => w.wagnis ? 1 + w.wagnis * (1 - S.leben / S.W.leben) : 1;
  // Die Zeit bis zum nächsten Einsatz. S.nach zählt Einsätze, die sofort folgen, S.folge alle bisherigen: Daran hängt, wohin der nächste geht
  function pause(S, w, id) {
    S.folge[id] = (S.folge[id] || 0) + 1;
    if (S.nach[id] > 0) { S.nach[id]--; return 0.3; }
    return w.takt;
  }
  // Glutlinse: rot: ob es ein Sammelstein war
  function aufgesammelt(S, rot) {
    for (const id in S.W.zauber) { const w = S.W.zauber[id]; if (!w.lade || S.takt[id] == null) continue; if (rot) { S.nach[id] = (S.nach[id] || 0) + 2; S.takt[id] = 0; } else S.takt[id] -= w.takt * w.lade; }
  }
  // Pentagramm, Strudel, Explosion und Heilkreis haben ihren eigenen Takt, S.seelen zählt die Schritte bis zum nächsten Geist
  function nebenher(S, w, id) {
    if (S.seelen[id] > 0) S.seelen[id]--;
    if (w.bann || w.strudel || w.berst || w.ruhe) { const k = 'linse:' + id; S.takt[k] = Math.max(-2, (S.takt[k] == null ? 1.5 : S.takt[k]) - DT); }
  }

  // ---------- Bannlinse ----------
  // Trifft der Zauber, flammt dort ein Pentagramm auf, wenn sein Takt um ist. Es wartet kurz auf ein Gedränge und zählt nur, wer nach
  // dem Treffer noch steht, damit es nicht ins Leere geht. n: wie viele er gerade trifft. Rund um die Zauberin geht es mit ihr
  function einschlag(S, w, id, x, y, n, mit) {
    const k = 'linse:' + id; if (w.ruhe && n) ruhen(S, w, id, x, y, mit); if (!w.bann || !n || S.takt[k] == null || S.takt[k] > 0) return;
    let da = 0; imKreis(x, y, w.bannkreis * 0.95, () => { da++; }); if (!da || (da < 4 && S.takt[k] > -1)) return;
    S.takt[k] = w.banntakt; G.Wirken.dazu(S, 'bann', id, { x, y, r: w.bannkreis, rest: 0.5, dauer: 0.5, folgt: !!mit });
  }

  // ---------- Strudellinse ----------
  const offenerStrudel = (S, id) => S.wirkungen.find(p => p.art === 'strudel' && p.id === id && !p.folgt && p.rest > 0.1);
  // Zieht einen Gegner ein Stück zu (x, y) hin, höchstens bis auf den Abstand nah
  function ziehen(e, x, y, v, nah) {
    const dx = x - e.x, dy = y - e.y, d = laenge(dx, dy); if (e.art === 'engel' || d <= nah) return;
    const k = Math.min(d - nah, v * DT * (e.elite ? 0.3 : 1)) / d; e.x += dx * k; e.y += dy * k;
  }
  // Was sich über das Feld bewegt, nimmt den Sog mit, zieht aber niemanden bis zur Zauberin
  function tragen(S, p, w, x = p.x, y = p.y) { if (w.sog === 'traegt' && !p.klein) imKreis(x, y, w.radius + 75 * (1 + S.W.weite), e => { const d = laenge(e.x - S.x, e.y - S.y); if (d > 75 || laenge(x - S.x, y - S.y) > d) ziehen(e, x, y, 125, Math.max(16, w.radius * 0.25)); }); }
  // Alle anderen öffnen kurz vor dem Einsatz einen Strudel, damit der Zauber hineinschlägt. Nur wer Gegner sucht, wartet damit auf sie
  function strudeln(S, w, id, ev) {
    const k = 'linse:' + id; if (!w.strudel || w.sog === 'traegt' || S.takt[k] > 0) return;
    const auf = mehr => { S.takt[k] = w.strudeltakt; G.Wirken.dazu(S, 'strudel', id, Object.assign({ rest: w.strudeldauer, dauer: w.strudeldauer }, mehr)); ev.push({ a: 'strudel' }); };
    if (w.sog === 'ringsum') { const r = reichweite(w); auf({ r: r + 100, nah: Math.min(130, r * 0.6), folgt: true }); return; }
    // voraus: dorthin, wohin er gleich zielt
    if (w.sog === 'voraus') { const r = id === 'sonnenuhr' ? G.Wirken.stunde(S, w, id) : Math.atan2(S.ly, S.lx), x = S.x + Math.cos(r) * 170, y = S.y + Math.sin(r) * 170; auf({ x, y, r: w.strudelkreis }); return; }
    const hieb = w.form === 'geisterklinge', o = w.form === 'donnerkeil' ? zuSehen(S, 620).reduce((a, e) => !a || e.leben > a.leben ? e : a, null) : gedraenge(S, 1, w.strudelkreis, hieb ? w.radius + 80 : 340)[0]; if (!o) return;
    const q = hieb ? Math.min(1, w.radius * 0.7 / (laenge(o.x - S.x, o.y - S.y) || 1)) : 1;   // die Klinge muss ihn erreichen
    auf({ x: S.x + (o.x - S.x) * q, y: S.y + (o.y - S.y) * q, r: w.strudelkreis });
  }

  // ---------- Seelenlinse ----------
  // Der Geist wirkt den Grundzauber noch einmal im Kleinen, auch wenn der sich schon entwickelt hat. x, y: dort steht der Gegner e,
  // a: Richtung von der Zauberin weg, d: Faktor der Wirkungsdauer, w: siehe geistwerte
  const mini = (S, art, id, x, y, rest, mehr) => G.Wirken.dazu(S, art, id, Object.assign({ x, y, rest, dauer: rest, klein: true, fest: true }, mehr));
  const GEIST = {
    feuerball: { text: 'explodiert er.', los(S, w, id, x, y) { mini(S, 'ball', id, x, y, 0.05, { zx: x, zy: y }); } },
    kettenblitz: { text: 'springen von ihm Blitze weiter.', los(S, w, id, x, y, a, d, e, ev) { G.Wirken.kette(S, w, id, e, [[x, y]], ev); } },
    weihwasser: { text: 'zerfließt er zu Weihwasser.', los(S, w, id, x, y, a, d) { mini(S, 'becken', id, x, y, 1.6 * d); } },
    geisterklinge: { text: 'schlägt er rundum zu.', los(S, w, id, x, y, a) { for (const k of [0, 1]) mini(S, 'hieb', id, x, y, 0.22, { w: a + k * Math.PI, seite: k ? -1 : 1, warte: k * 0.1, los: false }); } },
    feuerwalze: { text: 'rollt er als zwei kleine Walzen weiter.', los(S, w, id, x, y, a, d) { for (const k of [-0.5, 0.5]) mini(S, 'walze', id, x, y, 1.6 * d, { vx: Math.cos(a + k) * 145, vy: Math.sin(a + k) * 145, t: 0.2 }); } },
    flutwelle: { text: 'rollt er als kleine Woge los.', los(S, w, id, x, y, a, d) { mini(S, 'flut', id, x, y, d, { vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, traf: [] }); } },
    sonnenuhr: { text: 'vergeht er in drei kleinen Sonnen.', los(S, w, id, x, y, a, d, e) { for (const k of [-1, 0, 1]) mini(S, 'sonne', id, x, y, 0.8 * d, G.Wirken.sonne(a + k * 0.5, k + 1, w, e)); } },
    mondsichel: { text: 'wirft er eine kleine Sichel, die zu dir zurückkehrt.', los(S, w, id, x, y, a) { mini(S, 'sichel', id, x, y, 3, { vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, t: 0.4, zurueck: false, traf: [] }); } },
    frostwelle: { text: 'löst er eine kleine Frostwelle aus.', los(S, w, id, x, y, a, d, e, ev) { mini(S, 'welle', id, x, y, 1, { r: 0 }); ev.push({ a: 'welle' }); } },
    eispanzer: { text: 'zerspringt er in Splitter.', los(S, w, id, x, y) { G.Wirken.splittern(S, id, x, y, 6, { rest: 0.4, durch: 2, klein: true }); } },
    gewitterwolke: { text: 'wird er zu einer kleinen Wolke.', los(S, w, id, x, y, a, d) { mini(S, 'wolke', id, x, y, 1.6 * d); } },
    sonnenrad: { text: 'wird er zu einem kleinen Sonnenrad.', los(S, w, id, x, y, a, d) { mini(S, 'rad', id, x, y, d, { w: a, sinn: 1 }); } }
  };
  // Die Werte, mit denen ein Geist wirkt: der Grundzauber, kleiner, aber so stark, wie es zur Stufe passt
  function geistwerte(id, rang, W) {
    const w = Zb.werte(id, Math.min(rang, Zb.REIF), W, null); w.schaden *= 0.8 * Math.pow(1.24, Math.max(0, rang - Zb.REIF)); w.radius *= 0.6; if (w.bogen) w.bogen = 180;
    for (const [k, t] of [['anzahl', 2], ['ziele', 3], ['spruenge', 2]]) if (w[k]) w[k] = Math.ceil(w[k] / t);
    return w;
  }
  // Ist der Takt um, steigt der Nächste, den der Zauber besiegt, als Geist auf
  function beseelen(S, e, ev) {
    const id = e.von, w = S.W.zauber[id]; if (!w || !w.seelentakt || S.seelen[id] > 0 || S.wirkungen.filter(p => p.wirkt).length >= HOECHSTENS.geister) return;
    if (G.Wirken.jaeger(S, id, e.x, e.y, { wirkt: true, bild: 'geist' })) { S.seelen[id] = Math.round(w.seelentakt / DT); ev.push({ a: 'seele', x: e.x, y: e.y }); }
  }
  function geistWirkt(S, id, z, ev) { const w = S.W.geist[id]; if (w) GEIST[id].los(S, w, id, z.x, z.y, Math.atan2(z.y - S.y, z.x - S.x), 1 + S.W.dauer, z, ev); }

  // ---------- Berstlinse ----------
  // Ist der Takt um, zerspringt der Nächste, den der Zauber besiegt, wenn jemand nahe genug steht. Wer so stirbt, zerspringt nicht auch noch
  function bersten(S, e) {
    const id = e.von, w = S.W.zauber[id], k = 'linse:' + id; if (!w || !w.berst || e.geborsten || S.takt[k] > 0) return;
    let da = 0; imKreis(e.x, e.y, w.berstkreis, g => { if (g.leben > 0) da++; }); if (!da) return;
    S.takt[k] = w.bersttakt; G.Wirken.dazu(S, 'berst', id, { x: e.x, y: e.y, r: w.berstkreis, rest: 0.1, dauer: 0.1 });
  }

  // ---------- Siegellinse ----------
  // e.siegel: je Zauber, wie viele Siegel der Gegner trägt und wie viel Schaden darin steckt
  function siegeln(S, e, menge, w, id, ev) {
    if (e.leben <= 0) return;
    const l = e.siegel || (e.siegel = {}), a = l[id] || (l[id] = [0, 0]); a[0]++; a[1] += menge; if (a[0] < SIEGEL) return;
    delete l[id]; ev.push({ a: 'siegel', x: e.x, y: e.y, r: e.r, id }); F.schaden(S, e, a[1] * w.siegel / (S.segen.wut ? 1.5 : 1), id, ev, { nach: true });
  }

  // ---------- Ruhelinse ----------
  // Ist sie verletzt und der Takt um, wartet ein Kreis, wo der Zauber trifft: rund um die Zauberin bei einem der Getroffenen, nie weiter als weg.
  // Er wartet höchstens ein paar Sekunden. Erst wenn sie hineintritt, läuft seine Zeit (an). Es liegt immer nur einer da, auch mit mehreren
  // Ruhelinsen, dann kommt der nächste nur eher. mit: der Zauber geht mit ihr
  const RUHE = { weg: 120, wartet: 10 };
  function ruhen(S, w, id, x, y, mit) {
    const k = 'linse:' + id; if (S.leben >= S.W.leben || S.takt[k] > 0 || S.wirkungen.some(p => p.art === 'ruhe')) return;
    if (mit) { const l = []; imKreis(S.x, S.y, Math.min(RUHE.weg, reichweite(w)), e => { l.push(e); }); if (l.length) { const e = Z.waehle(S, l); x = e.x; y = e.y; } }
    const d = laenge(x - S.x, y - S.y), q = d > RUHE.weg ? RUHE.weg / d : 1; x = S.x + (x - S.x) * q; y = S.y + (y - S.y) * q;
    S.takt[k] = w.ruhetakt; G.Wirken.dazu(S, 'ruhe', id, { x, y, r: w.ruhekreis, rest: RUHE.wartet, dauer: RUHE.wartet });
  }
  const darin = (S, p) => laenge(p.x - S.x, p.y - S.y) <= p.r;
  // Was sie gerade je Sekunde heilt
  const erholung = S => { const p = S.wirkungen.find(p => p.art === 'ruhe' && p.an && darin(S, p)), w = p && S.W.zauber[p.id]; return w && w.ruhe || 0; };

  // ---------- Was sie ins Feld setzen ----------
  const LAUF = {
    ruhe(S, p, w, ev) {   // liegt nur da und wartet, siehe erholung
      if (p.an || p.rest <= 0 || !w.ruhe || S.leben >= S.W.leben || !darin(S, p)) return;
      p.an = true; p.rest = p.dauer = w.ruhedauer; ev.push({ a: 'ruhe', x: p.x, y: p.y, r: p.r, id: p.id });
    },
    berst(S, p, w, ev) {   // glüht kurz auf, dann fliegen die Scherben
      if (p.rest > 0) return;
      imKreis(p.x, p.y, p.r, e => { if (e.leben <= 0) return; F.schaden(S, e, w.berst || 0, p.id, ev, { wirkt: w, x: p.x, y: p.y }); if (e.leben <= 0) e.geborsten = true; });
      ev.push({ a: 'berst', x: p.x, y: p.y, r: p.r, id: p.id });
    },
    bann(S, p, w, ev) {   // zeichnet sich erst in den Boden und bricht dann aus
      if (p.folgt) { p.x = S.x; p.y = S.y; }
      if (p.rest > 0) return;
      imKreis(p.x, p.y, p.r, e => { F.schaden(S, e, w.bann || 0, p.id, ev, { wirkt: w }); stossen(e, S.x, S.y, Math.max(50, p.r + 30 - laenge(e.x - p.x, e.y - p.y))); });
      ev.push({ a: 'bann', x: p.x, y: p.y, r: p.r, id: p.id });
    },
    strudel(S, p, w, ev) {
      if (p.folgt) { p.x = S.x; p.y = S.y; }
      imKreis(p.x, p.y, p.r * 1.15, e => { ziehen(e, p.x, p.y, 135, p.nah || 16); });
      if (p.t >= 0.4) { p.t = 0; const wirkt = Object.assign({}, w, { stoss: 0 }); imKreis(p.x, p.y, p.r, e => { F.schaden(S, e, w.strudel || 0, p.id, ev, { wirkt }); }); }
    }
  };

  G.Linsen = { LINSEN, LISTE, LAUF, GEIST, HOECHSTENS, SIEGEL, offen, sogart, reichweite, tempo, pause, aufgesammelt, nebenher, einschlag, offenerStrudel, tragen, strudeln, geistwerte, beseelen, geistWirkt, bersten, siegeln, RUHE, erholung };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
