// Ablauf: laden, speichern, Eingaben, Spielschleife, Fenster, Aktualisierung.
(function (G) {
  'use strict';
  const { Heldin: H, Nacht: N, Leinwand: L, Ton: T, Masken: M, Stand, Protokoll: Pr, Auswertung: Aw, Fortschritt: Fo } = G;
  const SCHLUESSEL = 'glutnacht.stand', ALT = 'glutnacht.alt';
  const $ = id => document.getElementById(id);
  // ansicht: lager | nacht. fenster: null | beginn | pause | truhe | karten | ende. fund: der Wächter ist gefallen, solange steht das Spiel still
  const A = { stand: null, ansicht: 'lager', reiter: 'nacht', fenster: null, unter: '', blatt: null, zauber: 'feuerball', linse: 'bannlinse', ziel: '', buch: 'zauber', messung: null, fassungNeu: false, tempo: 1, fund: null, protokoll: null, paket: undefined, scheibe: '', tatenAlt: null };
  // scheibe: am großen Fenster angetippt. tatenAlt: wie weit die Taten vor der letzten Nacht waren, was seitdem dazukam, leuchtet einmal auf
  const same = () => (crypto.getRandomValues(new Int32Array(1))[0]);

  // ---------- Speichern ----------
  let geloescht = false;
  function speichern() {
    if (!A.stand || geloescht) return;
    try { localStorage.setItem(SCHLUESSEL, Stand.schreiben(A.stand)); } catch (e) { /* kein Speicher verfügbar */ }
    Aw.sichern(A.protokoll);
  }
  // Schließt das Protokoll der Nacht ab und merkt es sich für die Auswertung
  function protokollieren(fehler) {
    const p = A.protokoll, m = A.messung; A.protokoll = null; if (!p || !A.stand.nacht) return;
    try { Aw.merken(Pr.ende(p, A.stand, m && m.zeit ? [m.bilder / m.zeit, m.langsam, m.gegner] : null, fehler)); } catch (e) { console.error(e); }   // darf das Ergebnis nie aufhalten
  }
  function laden() {
    let text = null;
    try { text = localStorage.getItem(SCHLUESSEL); } catch (e) { /* kein Speicher verfügbar */ }
    const { stand, meldung, von } = Stand.lesen(text, same());
    A.stand = stand; if (von < 43) try { Fo.erinnern(stand, Aw.alle().map(x => x.n)); } catch (e) { console.error(e); }   // Das Zauberbuch trägt nach, was die gespeicherten Berichte noch wissen
    if (['neuanfang', 'umbau', 'talenteNeu'].includes(meldung)) A.blatt = { was: meldung };
    if (meldung === 'defekt' || meldung === 'zukunft') {
      // Den unlesbaren Stand aufheben, statt ihn zu überschreiben
      try { localStorage.setItem(ALT, text); } catch (e) { /* egal */ }
      // Als Blatt, nicht als Meldung: Die wäre auf langsamen Geräten schon weg, bevor das Spiel zu sehen ist
      A.blatt = { was: 'unlesbar' };
    } else if (meldung === 'nacht') A.blatt = { was: 'nachtweg' };
    T.schalten(stand.optionen.ton); A.protokoll = Pr.lesen(Aw.laufend(), stand);
  }

  // ---------- Anzeige ----------
  function zeigen() {
    const rollen = {}; document.querySelectorAll('.rollen').forEach((e, i) => { rollen[(e.dataset.rolle || '') + A.reiter + A.unter + i] = e.scrollTop; });
    const lager = A.ansicht === 'lager';
    $('lager').hidden = !lager; $('anzeige').hidden = lager; $('feld').style.visibility = lager ? 'hidden' : 'visible';
    $('lager').innerHTML = lager ? M.lager(A.stand, A) : '';
    $('fenster').innerHTML = A.fenster ? M[A.fenster](A.stand, A) : '';
    $('fenster').hidden = !A.fenster; $('ansage').hidden = $('hand').hidden = $('ruf').hidden = lager || !!A.fenster;
    $('blatt').innerHTML = M.blatt(A.stand, A); $('blatt').hidden = !$('blatt').innerHTML;
    document.querySelectorAll('.rollen').forEach((e, i) => { e.scrollTop = rollen[(e.dataset.rolle || '') + A.reiter + A.unter + i] || 0; });
    if (!lager) anzeige(true); else if (A.reiter === 'grossfenster') A.tatenAlt = null;
  }
  function melden(text) {
    const e = document.createElement('div'), m = $('meldungen'); e.className = 'meldung'; e.textContent = text; m.appendChild(e);
    while (m.children.length > 3) m.firstChild.remove();
    setTimeout(() => e.remove(), 2600);
  }
  let ansageRest = 0, rotSumme = 0, danach = '';   // danach: kommt, sobald die Ansage von eben fort ist
  // Steht so lange im Bild, wie die Nacht läuft: Öffnet sich eine Auswahl, wartet der Text und ist danach noch zu lesen
  function ansagen(text, kl) { const e = $('ansage'); e.textContent = text; e.className = 'an ' + (kl || ''); ansageRest = kl === 'lang' ? Infinity : kl === 'gefahr' ? 3.2 : 2.4; }
  function ansageAltern(dt) { if (ansageRest > 0 && (ansageRest -= dt) <= 0) { $('ansage').className = ''; if (danach) ansagen(danach); danach = ''; } }

  const alt = {}; let hudLage = '';
  function setzen(id, wert, art) { if (alt[id] === wert) return; alt[id] = wert; const e = $(id); if (art === 'breite') e.style.transform = 'scaleX(' + wert + ')'; else if (art === 'html') e.innerHTML = wert; else if (art === 'weg') e.hidden = wert; else e.textContent = wert; }
  function anzeige() {
    const S = A.stand.nacht; if (!S) return;
    setzen('h-erf', Math.min(1, S.erf / N.bedarf(S.stufe)).toFixed(3), 'breite');
    setzen('h-stufe', String(S.stufe)); setzen('h-zauber', M.leiste(S), 'html'); setzen('h-zeit', M.zeit(S.zeit / N.SCHRITTE)); setzen('h-gold', M.zahl(S.gold));
    const k = S.endgegner && S.gegner.find(e => e.nr === S.endgegner);
    setzen('hand', M.hand(S), 'html'); setzen('ruf', M.glocke(S), 'html');
    setzen('h-gegner', !k, 'weg'); if (k) setzen('h-gegnerleben', Math.max(0, k.leben / k.voll).toFixed(3), 'breite');
    setzen('h-segen', Object.keys(S.segen).map(s => `<span>${N.SEGEN[s].text} <b>${Math.ceil(S.segen[s])}</b></span>`).join(''), 'html');
    // Die Zeichen am Rand bleiben unter der Anzeige. Gemessen wird nur, wenn sich ihre Höhe ändert
    const lage = Object.keys(S.segen).length + (k ? 'e' : ''); if (lage !== hudLage) { L.frei(Math.max(...[...$('anzeige').querySelectorAll('#h-zauber, .rechts button, #h-gegner, #h-segen')].map(e => e.getBoundingClientRect().bottom)) - $('spiel').getBoundingClientRect().top, !hudLage); hudLage = lage; }
  }

  // Nach der Glut eines Anführers: welcher Zauber gestiegen ist (vom Nutzer). Das Spiel sagt es an, und oben leuchtet sein Zeichen auf
  function gestiegen(S, id) {
    ansagen(`${G.Zauber.ZAUBER[id].name} steigt auf Stufe ${S.raenge[id]}`); anzeige();
    const e = $('h-zauber').children[Object.keys(S.raenge).indexOf(id)]; if (e) e.classList.add('steigt');
  }

  // ---------- Nacht ----------
  function nachtBeginnen(beginn) {
    const P = A.stand.profil;
    const wahl = Fo.beginn(P); if (!wahl.includes(beginn)) { if (wahl.length > 1) { A.fenster = 'beginn'; zeigen(); return; } beginn = wahl[0]; }
    N.neu(A.stand, same(), beginn); A.messung = null; A.protokoll = null; betreten();
    danach = ''; if (!P.bilanz.naechte) ansagen('Ziehe den Finger, um zu laufen', 'lang');
  }
  function betreten() {
    A.ansicht = 'nacht'; A.unter = ''; A.blatt = null; A.fund = null; L.leeren(); stickAus(); abgang = 0; $('anzeige').classList.remove('fort'); $('h-taten').textContent = '';
    if (!A.stand.nacht.ergebnis) N.werteNeu(A.stand);   // im Lager kann sich etwas geändert haben
    if (!A.protokoll && !A.stand.nacht.ergebnis) A.protokoll = Pr.neu(A.stand, (same() >>> 0).toString(36), G.FASSUNG || 'Entwicklung');
    const f = A.stand.nacht.phase; A.fenster = f === 'karten' ? 'karten' : f === 'ende' ? 'ende' : null; oeffnung = performance.now();
    rest = 0; neueTruhe = false; zeigen(); messen(); speichern();
  }
  function pausieren() { if (A.ansicht === 'nacht' && !A.fenster && !abgang && !A.fund && A.stand.nacht) { A.fenster = 'pause'; A.unter = ''; stickAus(); zeigen(); speichern(); } }

  let gefallen = 0;   // Sekunden, seit der Wächter am Fenster besiegt ist. So lange steht alles still, dann erscheinen die Karten
  // Zündet man eine Evolution, steht mitten im Lauf für einen Augenblick alles still
  const ZUENDUNG = 0.6;
  function bluehen(dt) {
    L.malen(A.stand, 1, dt); A.fund.rest -= dt;
    if (A.fund.rest <= 0) { A.fund = null; letzte = performance.now(); if (A.stand.nacht.phase === 'karten') auswaehlen(); }
  }
  function fallen(dt) {
    const vor = gefallen, nach = gefallen += dt, bei = (t, ton) => { if (vor < t && nach >= t) T.spielen(ton); };
    bei(L.FALL.bruch, 'zerspringt'); bei(L.FALL.ganz, 'fenster'); L.malen(A.stand, 1, dt);
    if (nach >= L.FALL.dauer) { A.fund = null; letzte = performance.now(); if (A.stand.nacht.phase === 'karten') auswaehlen(); }
  }
  // Liegt die Auswahl einer Truhe da, die eben gefunden wurde, geht sie erst auf. Was wann geschieht, steht bei TRUHE in masken.js. Ein Tipp kürzt ab.
  // Gemessen wird an der Uhr und nicht an den Bildern, damit der Ton auch dann zum Bild passt, wenn es ruckelt
  let neueTruhe = false, truheAb = 0, truheBis = 0; const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
  function auswaehlen() {
    if (!neueTruhe || A.stand.nacht.aus !== 'truhe') { oeffnen('karten'); return; }
    neueTruhe = false; if (ruhig.matches) { T.spielen('truheganz'); oeffnen('karten'); return; }
    oeffnen('truhe'); truheAb = performance.now(); truheBis = 0;
  }
  function aufgehen() {
    const vor = truheBis, nach = truheBis = (performance.now() - truheAb) / 1000, Z = M.TRUHE, bei = (t, ton, n) => { if (vor < t && nach >= t && nach < t + 0.3) T.spielen(ton, { n }); };
    Z.pocht.forEach((t, i) => bei(t, 'pocht', i)); bei(Z.auf, 'truheauf'); M.truhenfund(A.stand.nacht).forEach((_, i) => bei(Z.linse + i * Z.je, 'linse', i)); bei(Z.ganz, 'truheganz');
    if (nach >= Z.dauer) oeffnen('karten');
  }
  let abgang = 0;   // Sekunden, bis nach dem Ende der Nacht das Ergebnis erscheint
  function abgehen(sieg) {
    abgang = L.ABGANG[sieg ? 'sieg' : 'tot']; stickAus(); $('anzeige').classList.add('fort'); $('ansage').className = '';
    protokollieren(); speichern();   // Gold und Evolutionen sind schon sicher
  }
  function vergehen(dt) {
    const vor = abgang; L.malen(A.stand, 1, dt); abgang -= dt;
    const bruch = L.ABGANG.sieg - L.ABGANG.fall; if (A.stand.nacht.ergebnis.sieg && vor > bruch && abgang <= bruch) { T.spielen('zerspringt'); T.spielen('sieg'); ansagen('Endgegner besiegt', 'sieg'); }
    if (abgang <= 0) { abgang = 0; $('ansage').className = ''; oeffnen('ende'); }
  }
  // Zählt die gemalten Bilder je Sekunde. Das steht am Ende der Nacht und entscheidet, ob gröber gezeichnet wird.
  let zaehler = 0, dauer = 0, zaeh = 0, beste = 0;   // beste: so viele schafft das Gerät. Im Stromsparmodus des iPhones sind es nie mehr als 30
  function bilderZaehlen(echt, gegner) {
    if (echt > 0.5) { zaehler = dauer = 0; return; }   // war im Hintergrund
    const m = A.messung || (A.messung = { sekunden: -1, bilder: 0, zeit: 0, langsam: 0, gegner: 0 });
    dauer += echt; zaehler++; if (dauer < 1) return;
    const je = zaehler / dauer;
    if (++m.sekunden > 0) {   // die erste Sekunde zählt nicht, da wird noch aufgebaut
      m.bilder += zaehler; m.zeit += dauer; if (!m.langsam || je < m.langsam) { m.langsam = je; m.gegner = gegner; } beste = Math.max(beste, je);
      // Zwei zähe Sekunden nacheinander: gröber zeichnen. Malt das Gerät ohnehin nur 30 Bilder, hilft das nicht
      zaeh = !A.stand.optionen.akku && je < 40 && (je < beste * 0.7 || je < 25) || je < 20 ? zaeh + 1 : 0; if (zaeh > 1) { zaeh = 0; L.sparen(); }
    }
    zaehler = dauer = 0;
  }
  let rest = 0, letzte = 0, seitSpeichern = 0, oeffnung = 0, hudUhr = 0;
  const eingabe = { x: 0, y: 0, zuenden: '', rufen: false }, tasten = {};
  const quer = window.matchMedia('(orientation: landscape) and (max-height: 500px) and (pointer: coarse)');
  function schleife(t) {
    requestAnimationFrame(schleife);
    if (A.stand && A.stand.optionen.akku && t - letzte < 1000 / 30 - 4) return;   // Akku sparen: höchstens 30 Bilder je Sekunde
    const echt = (t - letzte) / 1000 || 0, dt = Math.min(0.1, echt); letzte = t;
    if (A.ansicht !== 'nacht' || !A.stand.nacht || !L.bereit()) return;
    try {
      const S = A.stand.nacht;
      if (abgang) { vergehen(dt); return; }
      if (!A.fenster) ansageAltern(dt);
      if (A.fund && !A.fenster) { if (A.fund.a === 'fensterfrei') fallen(dt); else bluehen(dt); return; }
      if (A.fenster === 'truhe') aufgehen();
      if (!A.fenster && quer.matches) pausieren();
      if (!A.fenster) {
        rest += dt * A.tempo; let n = Math.floor(rest / N.DT); rest -= n * N.DT;
        tastatur();
        while (n-- > 0 && S.phase === 'lauf' && !A.fund) { const ev = N.schritt(A.stand, eingabe, L.freiraum(S.hand.length, N.anfuehrer(S) === 'rufen')); eingabe.zuenden = ''; eingabe.rufen = false; if (A.protokoll) Pr.schritt(A.protokoll, A.stand, ev); for (const e of ev) ereignis(e, S); }
        if (S.phase === 'ende') { A.fund = null; abgehen(S.ergebnis.sieg); return; }
        if (!A.fund && S.phase === 'karten') auswaehlen();
        seitSpeichern += dt; if (seitSpeichern > 4) { seitSpeichern = 0; speichern(); }
        bilderZaehlen(echt, S.gegner.length);
        hudUhr += dt; if (hudUhr > 0.1) { hudUhr = 0; anzeige(); }
      }
      if (!A.fenster || A.fenster === 'karten' || A.fenster === 'truhe') L.malen(A.stand, A.fenster ? 1 : rest / N.DT, dt);
    } catch (e) {
      // Ein Fehler in der Nacht darf nie das Spiel kosten: nur die Nacht wird beendet
      console.error(e); A.fehler = String(e && e.stack || e); protokollieren(A.fehler);
      A.stand.nacht = null; A.ansicht = 'lager'; A.fenster = null; abgang = 0; zeigen(); speichern(); melden('Die Nacht ist wegen eines Fehlers zu Ende. Gold und Talente sind noch da.');
    }
  }
  function oeffnen(f) { A.fenster = f; A.unter = ''; oeffnung = performance.now(); stickAus(); zeigen(); }
  // Eine Tat ist gelungen: Was sie freischaltet, leuchtet oben im Bild kurz auf. Das Spiel läuft weiter. Gelingen zwei zugleich, stehen sie nebeneinander
  function tatZeigen(id) { const e = $('h-taten'); e.insertAdjacentHTML('beforeend', M.tatbild(id)); const neu = e.lastElementChild; neu.addEventListener('animationend', () => neu.remove()); T.spielen('tat'); }
  const NEUERPLATZ = 'Dein Fenster wächst: Platz für einen Zauber';
  function ereignis(e, S) {
    L.ereignis(e, S, A.stand.optionen); T.ereignis(e);
    if (e.a === 'ansage') ansagen(e.text); else if (e.a === 'tat') tatZeigen(e.id);
    else if (e.a === 'anfuehrer' && e.eigenart === N.GLUEHEND.art) ansagen(`Ein glühender Anführer: Besieg ihn für ${N.gluehbar(S).length ? 'zwei Stufen' : 'volle Heilung'} oder häng ihn ab!`, 'gefahr');
    else if (e.a === 'entkommen') ansagen('Du bist ihm entkommen');
    else if (e.a === 'anfuehrer' && e.stark) ansagen('Der Anführer erwacht', 'gefahr');
    else if (e.a === 'anfuehrer') ansagen(`Ein ${{ flink: 'flinker', dornig: 'dorniger', eisig: 'eisiger' }[e.eigenart]} Anführer ${e.ruf ? 'folgt deinem Ruf' : 'naht'}`, 'gefahr');
    else if (e.a === 'endgegner') ansagen('Der Himmel reißt auf', 'gross');
    else if (e.a === 'waechter') ansagen('Der Wächter erwacht', 'gefahr');
    else if (e.a === 'fensterfrei') { A.fund = e; gefallen = 0; stickAus(); anzeige(); speichern(); }
    else if (e.a === 'gezuendet') { A.fund = { a: 'gezuendet', rest: ZUENDUNG }; ansagen(G.Zauber.EVOLUTIONEN[e.id].name, 'gross'); if (e.platz) danach = NEUERPLATZ; anzeige(); speichern(); }   // der Finger lenkt weiter
    else if (e.a === 'truhe') neueTruhe = true;
    else if (e.a === 'rekord') ansagen('So lange hast du noch nie überlebt');
    else if (e.a === 'platz') ansagen(NEUERPLATZ);
    else if (e.a === 'schrein') ansagen(N.SEGEN[e.segen].name + ': ' + N.SEGEN[e.segen].text);
    else if (e.a === 'glut' && e.rot) { rotSumme = $('ansage').className === 'an rot' ? rotSumme + e.n : e.n; ansagen(`+${M.zahl(rotSumme)} Glut`, 'rot'); }   // zählt kurz nacheinander Geholtes zusammen. Geht gleich eine Auswahl auf, wartet der Text
    else if (e.a === 'wiederkehr') ansagen('Du stehst wieder auf');
  }

  // ---------- Eingabe: ein Finger irgendwo aufs Feld ----------
  // Nur die Richtung zählt, gelaufen wird immer mit vollem Tempo. ANLAUF: so weit muss sich der Finger mindestens bewegen.
  // WEITE: so dicht folgt der Kreis dem Finger. Je kleiner, desto schneller wirkt eine Kehrtwende.
  const st = L.stick, WEITE = 24, ANLAUF = 4; let finger = null, tipp = null;
  function stickAus() { st.an = false; finger = tipp = null; eingabe.x = eingabe.y = 0; }
  const gesperrt = () => !!(A.fenster || abgang || A.fund);
  function greifen(e) { finger = e.pointerId; try { $('feld').setPointerCapture(finger); } catch (x) { /* egal */ } const [x, y] = stelle(e); st.an = true; st.x = st.kx = x; st.y = st.ky = y; eingabe.x = eingabe.y = 0; }
  // Evolution unten rechts: Lenkt schon ein Finger, zündet der zweite sofort. Sonst könnte es der Daumen sein, der gleich lenken will: Dann zündet nur ein kurzer Tipp,
  // und wer zieht, läuft los wie überall. So zündet man nie aus Versehen. tipp: was ein kurzer Tipp bewirken würde
  function zuenden(id) { if (!gesperrt() && A.stand.nacht.hand.includes(id)) eingabe.zuenden = id; }
  // Ebenso die Glocke unten links, die einen Anführer ruft
  function rufen() { if (!gesperrt() && N.rufbar(A.stand.nacht)) eingabe.rufen = true; }
  const tun = k => k.rufen ? rufen() : zuenden(k.zuenden);
  const TIPP = { dauer: 350, weit: 12 };
  function anfassen(e) { const b = e.target.closest('[data-zuenden],[data-rufen]'); T.wecken(); if (!b || gesperrt()) return; const k = Object.assign({}, b.dataset); if (finger != null) { tun(k); return; } greifen(e); tipp = { k, t: performance.now(), x: e.clientX, y: e.clientY }; }
  function loslassen(e) { const z = tipp; stickAus(); if (z && performance.now() - z.t < TIPP.dauer && Math.hypot(e.clientX - z.x, e.clientY - z.y) < TIPP.weit) tun(z.k); }
  function stelle(e) { const r = $('feld').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function fuehren(e) {
    const [x, y] = stelle(e); let dx = x - st.x, dy = y - st.y; const d = Math.hypot(dx, dy);
    if (d > WEITE) { st.x = x - dx / d * WEITE; st.y = y - dy / d * WEITE; dx = x - st.x; dy = y - st.y; }   // der Kreis folgt dem Finger
    st.kx = x; st.ky = y; const l = Math.hypot(dx, dy);
    if (l >= ANLAUF) { eingabe.x = dx / l; eingabe.y = dy / l; }   // genau in der Mitte gilt die Richtung von eben weiter
  }
  function eingaben() {
    const f = $('feld');
    f.addEventListener('pointerdown', e => { T.wecken(); if (gesperrt() || finger != null) return; greifen(e); if ($('ansage').className === 'an lang') setTimeout(() => { if ($('ansage').className === 'an lang') $('ansage').className = ''; }, 900); });
    $('hand').addEventListener('pointerdown', anfassen); $('ruf').addEventListener('pointerdown', anfassen);
    // Am ganzen Spiel statt nur am Feld: So lenkt auch ein Finger weiter, der auf einer Evolution aufgesetzt hat
    $('spiel').addEventListener('pointermove', e => { if (e.pointerId === finger) fuehren(e); });
    $('spiel').addEventListener('pointerup', e => { if (e.pointerId === finger) loslassen(e); });
    $('spiel').addEventListener('pointercancel', e => { if (e.pointerId === finger) stickAus(); });
    f.addEventListener('lostpointercapture', e => { if (e.pointerId === finger) stickAus(); });
    document.addEventListener('click', e => {
      T.wecken(); if (A.fenster === 'ende' && performance.now() - oeffnung < 350) return; const b = e.target.closest('[data-tat]'); if (!b || b.disabled) return;
      const [tat, ...w] = b.dataset.tat.split(':');
      if (TATEN[tat]) { TATEN[tat](...w); }
    });
    document.addEventListener('touchend', () => T.wecken(), { passive: true });
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('gesturestart', e => e.preventDefault());
    // Nur Listen dürfen rollen, sonst zieht iOS die ganze Seite
    document.addEventListener('touchmove', e => { if (!e.target.closest('.rollen')) e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', e => { tasten[e.key.toLowerCase()] = true; if (e.key === ' ' && A.ansicht === 'nacht' && A.stand.nacht && A.stand.nacht.hand.length) zuenden(A.stand.nacht.hand[0]); if (e.key === 'r' && !e.repeat && A.ansicht === 'nacht' && A.stand.nacht) rufen(); if (e.key === 'Escape') { if (A.blatt) TATEN.zu(); else if (A.fenster === 'pause') TATEN.weiter(); else pausieren(); } });
    window.addEventListener('keyup', e => { delete tasten[e.key.toLowerCase()]; });
    window.addEventListener('blur', () => { for (const k in tasten) delete tasten[k]; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pausieren(); speichern(); T.schlafen(); } else pruefen(); });
    window.addEventListener('pagehide', speichern);
    window.addEventListener('resize', messen);
  }
  let getippt = false;
  function tastatur() {
    if (finger != null) return;
    const x = (tasten.d || tasten.arrowright ? 1 : 0) - (tasten.a || tasten.arrowleft ? 1 : 0), y = (tasten.s || tasten.arrowdown ? 1 : 0) - (tasten.w || tasten.arrowup ? 1 : 0);
    if (x || y || getippt) { eingabe.x = x; eingabe.y = y; getippt = !!(x || y); }
  }

  // ---------- Regler für Gegner ----------
  const gelten = () => { const S = A.stand.nacht; if (S && !S.ergebnis) N.werteNeu(A.stand); };
  const stellen = (id, x) => { G.Regler.setzen(A.stand.regler, id, x); gelten(); };
  const umgestellt = was => { if (A.protokoll && A.stand.nacht) Pr.regler(A.protokoll, A.stand, was); speichern(); };
  // Tauscht nur die Zahlen aus: Würde alles neu gemalt, verlöre der Finger den Regler
  function reglerZeigen(id, auchZug) {
    const e = document.querySelector(`.regler[data-regler="${id}"]`), w = $('wirklich'), seite = id.split('.')[0]; if (!e) return;
    e.querySelector('.stand').innerHTML = M.reglerstand(A.stand, id); if (auchZug) e.querySelector('input').value = G.Regler.wert(A.stand.regler, id);
    if (w) w.innerHTML = M.wirklich(A.stand, seite); const k = document.querySelector(`[data-tat="standard:${seite}"]`); if (k) k.disabled = !G.Regler.geaendert(A.stand.regler, seite).length;
  }
  function reglerZiehen() {
    const id = e => { const r = e.target.closest && e.target.closest('.regler'); return r && e.target.type === 'range' ? r.dataset.regler : ''; };
    document.addEventListener('input', e => { const r = id(e); if (r) { stellen(r, +e.target.value); reglerZeigen(r); } });
    document.addEventListener('change', e => { const r = id(e); if (r) umgestellt(r); });
  }

  // ---------- Was die Knöpfe tun ----------
  const TATEN = {
    reiter(r) { T.spielen('tippen'); A.reiter = r; A.unter = ''; A.blatt = null; zeigen(); },
    unter(u) { T.spielen('tippen'); A.unter = u || ''; A.blatt = null; zeigen(); },
    grad(g) { T.spielen('tippen'); if (H.gradOffen(A.stand.profil, +g)) A.stand.profil.grad = +g; speichern(); zeigen(); },
    los() { T.spielen('tippen'); nachtBeginnen(); },
    beginn(id) { T.spielen('karte'); A.fenster = null; nachtBeginnen(id); },
    fortsetzen() { T.spielen('tippen'); betreten(); },
    weiter() { T.spielen('tippen'); A.fenster = null; A.unter = ''; A.blatt = null; letzte = performance.now(); zeigen(); },
    pause() { T.spielen('tippen'); pausieren(); },
    insLager() { A.ansicht = 'lager'; A.reiter = 'nacht'; A.fenster = null; A.unter = ''; speichern(); zeigen(); pruefen(); },
    // Nach der Nacht geht es zum großen Fenster, wenn sie etwas freigeschaltet hat
    abschluss() { const E = A.stand.nacht.ergebnis; A.stand.nacht = null; TATEN.insLager(); A.tatenAlt = E.vorher; if (E.frei.length) { A.scheibe = E.frei[0]; A.reiter = 'grossfenster'; zeigen(); } T.spielen(E.frei.length ? 'fenster' : 'tippen'); },
    scheibe(id) { T.spielen('tippen'); A.scheibe = id; zeigen(); },
    alles() { if (!Stand.tauschen(A.stand)) return; A.tatenAlt = null; T.spielen('tippen'); speichern(); zeigen(); melden(A.stand.profil.alles ? 'Alles ist offen' : 'Zurück in deinem Fortschritt'); },
    aufgeben() { N.aufgeben(A.stand); protokollieren(); A.blatt = null; A.ansicht = 'nacht'; oeffnen('ende'); speichern(); },
    karte(i) {
      const S = A.stand.nacht; if (performance.now() - oeffnung < 350 || !S.wahl) return;
      const id = S.wahl[+i], neu = G.Zauber.EVOLUTIONEN[id], { wahl, aus } = S, glut = N.gluehende(S); if (!N.waehlen(A.stand, +i)) return; A.ziel = '';
      if (A.protokoll) Pr.karte(A.protokoll, A.stand, aus, wahl, +i, glut);
      T.spielen('karte'); if (neu) ansagen(`Zünde ${neu.name}, wann du willst`);
      if (S.phase === 'karten') auswaehlen(); else { A.fenster = null; letzte = performance.now(); zeigen(); }
      if (aus === 'beute') gestiegen(S, id);
      speichern();
    },
    mischen() { const S = A.stand.nacht || {}, { wahl, aus } = S, glut = N.gluehende(S); if (N.mischen(A.stand)) { if (A.protokoll) Pr.karte(A.protokoll, A.stand, aus, wahl, -1, glut); T.spielen('schrein'); oeffnen('karten'); speichern(); } },
    truhe() { if (A.fenster === 'truhe' && truheBis > 0.15) { if (truheBis < M.TRUHE.ganz) T.spielen('truheganz'); oeffnen('karten'); } },   // abgekürzt
    zu() { A.blatt = null; speichern(); zeigen(); },   // speichern, damit ein gelesener Hinweis nicht wiederkommt
    frage(was) { T.spielen('tippen'); A.blatt = { was }; zeigen(); },
    zauber(id) { T.spielen('tippen'); if (G.Linsen.LINSEN[id]) A.linse = id; else A.zauber = id; zeigen(); },
    ziel(id) { T.spielen('tippen'); A.ziel = id; zeigen(); },   // freie Truhe: der Zauber, in den die Linse kommt
    buch(was) { T.spielen('tippen'); A.buch = was; zeigen(); },
    talent(id) { T.spielen(H.talentKaufen(A.stand.profil, id, H.schalter(A.stand, 'gratis')) ? 'karte' : 'nein'); speichern(); zeigen(); },
    talenteZurueck() { const g = H.talenteZurueck(A.stand.profil); T.spielen('gold'); A.blatt = null; speichern(); zeigen(); melden(M.zahl(g) + ' Gold zurückbekommen'); },
    // Gegner einstellen: ein Schritt weniger oder mehr, und zurück auf den Standard (was: ein Regler, eine Seite oder alles)
    regler(id, richtung) { T.spielen('tippen'); const r = G.Regler.REGLER[id]; stellen(id, G.Regler.wert(A.stand.regler, id) + richtung * r.schritt); umgestellt(id); reglerZeigen(id, true); },
    standard(was) { T.spielen('tippen'); G.Regler.standard(A.stand.regler, was || ''); gelten(); umgestellt(was || ''); zeigen(); if (!was) melden('Alle Gegner stehen auf Standard'); },
    option(k) { const o = A.stand.optionen; o[k] = !o[k]; if (k === 'ton') T.schalten(o.ton); T.spielen('tippen'); speichern(); zeigen(); },
    // Das Paket ist fertig, bevor getippt wird: Nur eine Adresse, die sofort da ist, darf der Browser öffnen
    senden() { T.spielen('tippen'); A.blatt = { was: 'senden' }; A.paket = undefined; zeigen(); Aw.paket().then(p => { A.paket = p; if (A.blatt && A.blatt.was === 'senden') zeigen(); }); },
    // GitHub öffnet sich nur, abschicken muss man dort selbst. Darum hakt erst die Antwort ab. Wer das Blatt ohne Antwort schließt, hat nichts gesendet
    github() { if (A.paket) setTimeout(() => { A.blatt = { was: 'abgeschickt' }; zeigen(); }, 400); },
    gesendet() { const p = A.paket; if (p) { T.spielen('tippen'); Aw.abhaken(p.linkIds); A.blatt = null; zeigen(); } },
    kopieren() { const p = A.paket; if (p) Aw.kopieren(p.text).then(ging => { if (ging) { Aw.abhaken(p.ids); A.blatt = null; zeigen(); } melden(ging ? 'Auswertung kopiert' : 'Kopieren geht hier nicht'); }); },
    berichteLoeschen() { Aw.vergessen(); A.paket = undefined; A.blatt = null; zeigen(); melden('Berichte gelöscht'); },
    loeschen() { Aw.leeren(); A.protokoll = null; try { localStorage.removeItem(SCHLUESSEL); } catch (e) { /* egal */ } A.stand = Stand.neu(same()); A.blatt = null; A.reiter = 'nacht'; speichern(); zeigen(); },
    erneuern() { speichern(); $('lager').classList.add('laedt'); const weiter = () => location.reload(); const w = navigator.serviceWorker; if (w) w.getRegistration().then(r => r && r.update()).then(weiter, weiter); else weiter(); }
  };

  // ---------- Aktualisierung ----------
  // Fragt nach der neuesten Fassungsnummer. Angeboten wird sie nur im Lager.
  function pruefen() {
    if (!/^http/.test(location.protocol) || !G.KENNUNG) return;
    fetch('fassung.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(f => {
      if (f && f.kennung && f.kennung !== G.KENNUNG && !A.fassungNeu) { A.fassungNeu = true; if (A.ansicht === 'lager' && !A.blatt && !A.fenster) zeigen(); }
    }).catch(() => { /* offline */ });
  }

  let messUhr = 0;
  function messen() { clearTimeout(messUhr); messUhr = setTimeout(() => { const r = $('spiel').getBoundingClientRect(); if (r.width) hudLage = '', L.groesse(Math.round(r.width), Math.round(r.height)).catch(e => console.error(e)); }, 30); }
  async function beginnen() {
    laden(); L.anlegen($('feld')); eingaben(); reglerZiehen(); zeigen();
    if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('700 16px Overlock'), document.fonts.load('400 30px Rakkas')]).catch(() => {});
    messen(); requestAnimationFrame(schleife); pruefen();
    if (A.stand.nacht && A.stand.nacht.phase === 'ende') { A.ansicht = 'nacht'; oeffnen('ende'); }
    if ('serviceWorker' in navigator && G.KENNUNG && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {});
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  G.App = { A, TATEN, speichern, zeigen, pausieren };
  beginnen();
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
