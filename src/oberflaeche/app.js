// Ablauf: laden, speichern, Eingaben, Spielschleife, Fenster, Aktualisierung.
(function (G) {
  'use strict';
  const { Heldin: H, Nacht: N, Beute: Be, Leinwand: L, Ton: T, Masken: M, Stand } = G;
  const SCHLUESSEL = 'glutnacht.stand', ALT = 'glutnacht.alt';
  const $ = id => document.getElementById(id);
  // ansicht: lager | nacht. fenster: null | anfang | beginn | pause | karten | ende
  const A = { stand: null, ansicht: 'lager', reiter: 'nacht', fenster: null, unter: '', blatt: null, zauber: 'funken', fassungNeu: false, tempo: 1 };
  const same = () => (crypto.getRandomValues(new Int32Array(1))[0]);

  // ---------- Speichern ----------
  let geloescht = false;
  function speichern() {
    if (!A.stand || geloescht) return;
    try { localStorage.setItem(SCHLUESSEL, Stand.schreiben(A.stand)); } catch (e) { /* kein Speicher verfügbar */ }
  }
  function laden() {
    let text = null;
    try { text = localStorage.getItem(SCHLUESSEL); } catch (e) { /* kein Speicher verfügbar */ }
    const { stand, meldung, von } = Stand.lesen(text, same());
    A.stand = stand;
    if (von < 4 && stand.profil.stufe > 1) A.blatt = { art: 'frage', was: 'neues', schlaf: von < 3 };
    if (meldung === 'defekt' || meldung === 'zukunft') {
      // Den unlesbaren Stand aufheben, statt ihn zu überschreiben
      try { localStorage.setItem(ALT, text); } catch (e) { /* egal */ }
      melden('Der alte Spielstand war nicht lesbar. Du beginnst neu.');
    } else if (meldung === 'nacht') melden('Die angefangene Nacht passt nicht zur neuen Fassung. Deine Beute ist noch da.');
    T.schalten(stand.optionen.ton);
  }

  // ---------- Anzeige ----------
  function zeigen() {
    const rollen = {}; document.querySelectorAll('.rollen').forEach((e, i) => { rollen[(e.dataset.rolle || '') + A.reiter + A.unter + i] = e.scrollTop; });
    const lager = A.ansicht === 'lager';
    $('lager').hidden = !lager; $('anzeige').hidden = lager; $('feld').style.visibility = lager ? 'hidden' : 'visible';
    if (lager) $('funde').innerHTML = '';
    $('lager').innerHTML = lager ? M.lager(A.stand, A) : '';
    $('fenster').innerHTML = A.fenster ? M[A.fenster](A.stand, A) : '';
    $('fenster').hidden = !A.fenster;
    $('blatt').innerHTML = M.blatt(A.stand, A); $('blatt').hidden = !$('blatt').innerHTML;
    document.querySelectorAll('.rollen').forEach((e, i) => { e.scrollTop = rollen[(e.dataset.rolle || '') + A.reiter + A.unter + i] || 0; });
    if (!lager) anzeige(true);
  }
  let meldNr = 0;
  // fund: Nummer des Stücks. Ein Tipp auf so eine Meldung öffnet die Ausrüstung.
  function melden(text, kl, bild, fund) {
    const e = document.createElement('div'); e.className = 'meldung ' + (kl || '') + (fund ? ' fund' : ''); if (fund) e.dataset.fund = fund; e.innerHTML = (bild || '') + '<span>' + M.sicher(text) + '</span>';
    const m = $(fund ? 'funde' : 'meldungen'); m.appendChild(e); while (m.children.length > 3) m.firstChild.remove();
    meldNr++; if (fund) e.addEventListener('animationend', () => e.remove()); else setTimeout(() => e.remove(), 2600);
  }
  let ansageUhr = 0;
  function ansagen(text, kl) { const e = $('ansage'); e.textContent = text; e.className = 'an ' + (kl || ''); clearTimeout(ansageUhr); if (kl !== 'lang') ansageUhr = setTimeout(() => { e.className = ''; }, 2400); }

  const alt = {};
  function setzen(id, wert, art) { if (alt[id] === wert) return; alt[id] = wert; const e = $(id); if (art === 'breite') e.style.transform = 'scaleX(' + wert + ')'; else if (art === 'html') e.innerHTML = wert; else if (art === 'weg') e.hidden = wert; else e.textContent = wert; }
  function anzeige() {
    const S = A.stand.nacht; if (!S) return;
    setzen('h-erf', Math.min(1, S.erf / N.bedarf(S.stufe)).toFixed(3), 'breite');
    setzen('h-stufe', 'Stufe ' + S.stufe); setzen('h-besiegt', M.zahl(S.besiegt) + ' besiegt'); setzen('h-zeit', M.zeit(S.zeit / N.SCHRITTE)); setzen('h-gold', M.zahl(S.gold));
    const b = M.anzahlBesser(A.stand.profil); setzen('h-besser', b ? String(b) : '');
    const k = S.endgegner && S.gegner.find(e => e.nr === S.endgegner);
    setzen('h-gegner', !k, 'weg'); if (k) setzen('h-gegnerleben', Math.max(0, k.leben / k.voll).toFixed(3), 'breite');
    setzen('h-segen', Object.keys(S.segen).map(s => `<span>${N.SEGEN[s].text} <b>${Math.ceil(S.segen[s])}</b></span>`).join(''), 'html');
  }

  // ---------- Nacht ----------
  function nachtBeginnen(beginn) {
    const P = A.stand.profil;
    const frei = N.anfaenge(P);
    if (!frei.length) {
      if (P.stufe === 1) { A.fenster = 'anfang'; zeigen(); } else { A.reiter = 'zauber'; zeigen(); melden('Lerne zuerst einen Zauber.'); }
      return;
    }
    if (frei.length > 1 && !frei.includes(beginn)) { A.fenster = 'beginn'; zeigen(); return; }
    N.neu(A.stand, same(), beginn); betreten();
    if (!P.bilanz.naechte) ansagen('Ziehe den Finger, um zu laufen', 'lang');
  }
  function betreten() {
    A.ansicht = 'nacht'; A.unter = ''; A.blatt = null; L.leeren(); stickAus(); abgang = 0; $('anzeige').classList.remove('fort');
    if (!A.stand.nacht.ergebnis) N.werteNeu(A.stand);   // im Lager kann sich etwas geändert haben
    const f = A.stand.nacht.phase; A.fenster = f === 'karten' ? 'karten' : f === 'ende' ? 'ende' : null; oeffnung = performance.now();
    rest = 0; zeigen(); messen(); speichern();
  }
  function pausieren() { if (A.ansicht === 'nacht' && !A.fenster && !abgang && A.stand.nacht) { A.fenster = 'pause'; A.unter = ''; A.direkt = false; A.frisch = 0; stickAus(); zeigen(); speichern(); } }

  let abgang = 0;   // Sekunden, bis nach dem Ende der Nacht das Ergebnis erscheint
  function abgehen(sieg) {
    abgang = L.ABGANG[sieg ? 'sieg' : 'tot']; stickAus(); $('anzeige').classList.add('fort'); $('funde').innerHTML = ''; $('ansage').className = '';
    speichern();   // Beute und Erfahrung sind schon sicher
  }
  let zaehler = 0, dauer = 0, rest = 0, letzte = 0, seitSpeichern = 0, oeffnung = 0, hudUhr = 0;
  const eingabe = { x: 0, y: 0 }, tasten = {};
  const quer = window.matchMedia('(orientation: landscape) and (max-height: 500px) and (pointer: coarse)');
  function schleife(t) {
    requestAnimationFrame(schleife);
    const dt = Math.min(0.1, (t - letzte) / 1000 || 0); letzte = t;
    if (A.ansicht !== 'nacht' || !A.stand.nacht || !L.bereit()) return;
    try {
      const S = A.stand.nacht;
      if (abgang) { L.malen(A.stand, 1, dt); abgang -= dt; if (abgang <= 0) { abgang = 0; oeffnen('ende'); } return; }
      if (!A.fenster && quer.matches) pausieren();
      if (!A.fenster) {
        rest += dt * A.tempo; let n = Math.floor(rest / N.DT); rest -= n * N.DT;
        tastatur();
        while (n-- > 0 && S.phase === 'lauf') for (const e of N.schritt(A.stand, eingabe)) ereignis(e, S);
        if (S.phase === 'karten') oeffnen('karten'); else if (S.phase === 'ende') { abgehen(S.ergebnis.sieg); return; }
        seitSpeichern += dt; if (seitSpeichern > 4) { seitSpeichern = 0; speichern(); }
        // Im Schnitt unter 40 Bildern je Sekunde: gröber zeichnen
        dauer += dt; if (++zaehler >= 120) { if (dauer / zaehler > 1 / 40) L.sparen(); zaehler = 0; dauer = 0; }
        hudUhr += dt; if (hudUhr > 0.1) { hudUhr = 0; anzeige(); }
      }
      if (!A.fenster || A.fenster === 'karten') L.malen(A.stand, A.fenster ? 1 : rest / N.DT, dt);
    } catch (e) {
      // Ein Fehler in der Nacht darf nie das Spiel kosten: nur die Nacht wird beendet
      console.error(e); A.fehler = String(e && e.stack || e);
      A.stand.nacht = null; A.ansicht = 'lager'; A.fenster = null; abgang = 0; zeigen(); speichern(); melden('Die Nacht ist wegen eines Fehlers zu Ende. Deine Beute ist sicher.');
    }
  }
  function oeffnen(f) { A.fenster = f; A.unter = ''; oeffnung = performance.now(); stickAus(); zeigen(); }
  function ereignis(e, S) {
    L.ereignis(e, S, A.stand.optionen); T.ereignis(e);
    if (e.a === 'ansage') ansagen(e.text);
    else if (e.a === 'anfuehrer') ansagen('Ein Anführer naht');
    else if (e.a === 'endgegner') ansagen('Der Himmel reißt auf', 'gross');
    else if (e.a === 'schrein') ansagen(N.SEGEN[e.segen].name + ': ' + N.SEGEN[e.segen].text);
    else if (e.a === 'splitterfund' && e.gabe) ansagen((e.offen ? 'Splitter: Leben und ' : 'Noch kein Weg offen: Leben und ') + N.SPLITTERGOLD + ' Gold');
    else if (e.a === 'zweites') ansagen('Das Stundenglas dreht sich');
    else if (e.a === 'ding') melden(e.gold ? `${e.ding.name}: ${e.gold} Gold${e.voll ? ', Rucksack voll' : ''}` : e.ding.name, 'g' + e.ding.guete, M.fenster(e.ding, 34), e.ding.nr);
  }

  // ---------- Eingabe: ein Finger irgendwo aufs Feld ----------
  // Nur die Richtung zählt, gelaufen wird immer mit vollem Tempo. ANLAUF: so weit muss sich der Finger mindestens bewegen.
  // WEITE: so dicht folgt der Kreis dem Finger. Je kleiner, desto schneller wirkt eine Kehrtwende.
  const st = L.stick, WEITE = 24, ANLAUF = 4; let finger = null;
  function stickAus() { st.an = false; finger = null; eingabe.x = eingabe.y = 0; }
  function stelle(e) { const r = $('feld').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function fuehren(e) {
    const [x, y] = stelle(e); let dx = x - st.x, dy = y - st.y; const d = Math.hypot(dx, dy);
    if (d > WEITE) { st.x = x - dx / d * WEITE; st.y = y - dy / d * WEITE; dx = x - st.x; dy = y - st.y; }   // der Kreis folgt dem Finger
    st.kx = x; st.ky = y; const l = Math.hypot(dx, dy);
    if (l >= ANLAUF) { eingabe.x = dx / l; eingabe.y = dy / l; }   // genau in der Mitte gilt die Richtung von eben weiter
  }
  // Meldungen fangen den Finger nicht ab, damit man über ihnen weiter steuern kann. Nur ein kurzer Tipp ohne Ziehen zählt.
  const tipps = {}; let sperre = 0;
  function fundBei(x, y) {
    for (const e of document.querySelectorAll('.meldung.fund')) { const r = e.getBoundingClientRect(); if (x > r.left - 8 && x < r.right + 8 && y > r.top - 4 && y < r.bottom + 4) return +e.dataset.fund; }
    return 0;
  }
  function zurAusruestung(nr) {
    if (A.fenster || !A.stand.nacht || A.stand.nacht.phase !== 'lauf') return;
    pausieren(); T.spielen('tippen'); A.unter = 'ausruestung'; A.direkt = true; A.frisch = nr; sperre = performance.now() + 350; $('funde').innerHTML = ''; zeigen();
    const z = document.querySelector('.zelle.frisch'); if (z) z.scrollIntoView({ block: 'center' });
  }
  function eingaben() {
    const f = $('feld');
    f.addEventListener('pointerdown', e => { const nr = A.fenster ? 0 : fundBei(e.clientX, e.clientY); if (nr) tipps[e.pointerId] = { nr, x: e.clientX, y: e.clientY, t: performance.now() }; });
    f.addEventListener('pointerup', e => { const t = tipps[e.pointerId]; delete tipps[e.pointerId]; if (t && performance.now() - t.t < 300 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12) zurAusruestung(t.nr); });
    f.addEventListener('pointercancel', e => { delete tipps[e.pointerId]; });
    f.addEventListener('pointerdown', e => { T.wecken(); if (A.fenster || abgang || finger != null) return; finger = e.pointerId; try { f.setPointerCapture(finger); } catch (x) { /* egal */ } const [x, y] = stelle(e); st.an = true; st.x = st.kx = x; st.y = st.ky = y; eingabe.x = eingabe.y = 0; if ($('ansage').className === 'an lang') setTimeout(() => { if ($('ansage').className === 'an lang') $('ansage').className = ''; }, 900); });
    f.addEventListener('pointermove', e => { if (e.pointerId === finger) fuehren(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) f.addEventListener(n, e => { if (e.pointerId === finger) stickAus(); });
    document.addEventListener('click', e => {
      T.wecken(); if (performance.now() < sperre || (A.fenster === 'ende' && performance.now() - oeffnung < 350)) return; const b = e.target.closest('[data-tat]'); if (!b || b.disabled) return;
      const [tat, ...w] = b.dataset.tat.split(':');
      if (TATEN[tat]) { TATEN[tat](...w); }
    });
    document.addEventListener('touchend', () => T.wecken(), { passive: true });
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('gesturestart', e => e.preventDefault());
    // Nur Listen dürfen rollen, sonst zieht iOS die ganze Seite
    document.addEventListener('touchmove', e => { if (!e.target.closest('.rollen')) e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', e => { tasten[e.key.toLowerCase()] = true; if (e.key === 'Escape') { if (A.blatt) TATEN.zu(); else if (A.fenster === 'pause') TATEN.weiter(); else pausieren(); } });
    window.addEventListener('keyup', e => { delete tasten[e.key.toLowerCase()]; });
    window.addEventListener('blur', () => { for (const k in tasten) delete tasten[k]; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pausieren(); speichern(); } else pruefen(); });
    window.addEventListener('pagehide', speichern);
    window.addEventListener('resize', messen);
  }
  let getippt = false;
  function tastatur() {
    if (finger != null) return;
    const x = (tasten.d || tasten.arrowright ? 1 : 0) - (tasten.a || tasten.arrowleft ? 1 : 0), y = (tasten.s || tasten.arrowdown ? 1 : 0) - (tasten.w || tasten.arrowup ? 1 : 0);
    if (x || y || getippt) { eingabe.x = x; eingabe.y = y; getippt = !!(x || y); }
  }

  // ---------- Was die Knöpfe tun ----------
  const nachAusruestung = () => { if (A.stand.nacht && !A.stand.nacht.ergebnis) N.werteNeu(A.stand); speichern(); zeigen(); };
  const TATEN = {
    reiter(r) { T.spielen('tippen'); A.reiter = r; A.unter = ''; A.blatt = null; if (r === 'zauber') A.zauber = G.Zauber.WEGE[A.zauber] ? G.Zauber.WEGE[A.zauber].von : A.zauber; zeigen(); },
    unter(u) { T.spielen('tippen'); A.unter = u || ''; A.blatt = null; zeigen(); },
    grad(g) { T.spielen('tippen'); A.stand.profil.grad = Math.min(+g, A.stand.profil.freierGrad); speichern(); zeigen(); },
    los() { T.spielen('tippen'); nachtBeginnen(); },
    beginn(id) { T.spielen('karte'); A.fenster = null; nachtBeginnen(id); },
    anfang(id) { if (!H.lernen(A.stand.profil, id)) return; T.spielen('karte'); A.fenster = null; A.zauber = id; nachtBeginnen(); },
    fortsetzen() { T.spielen('tippen'); betreten(); },
    weiter() { T.spielen('tippen'); A.fenster = null; A.unter = ''; A.blatt = null; letzte = performance.now(); zeigen(); },
    pause() { T.spielen('tippen'); pausieren(); },
    insLager() { A.ansicht = 'lager'; A.reiter = 'nacht'; A.fenster = null; A.unter = ''; speichern(); zeigen(); pruefen(); },
    abschluss() { T.spielen('tippen'); A.stand.nacht = null; TATEN.insLager(); },
    aufgeben() { N.aufgeben(A.stand); A.blatt = null; A.ansicht = 'nacht'; oeffnen('ende'); speichern(); },
    karte(i) { if (performance.now() - oeffnung < 350) return; const S = A.stand.nacht, weg = S.wahl && G.Zauber.WEGE[S.wahl[+i]]; if (!N.waehlen(A.stand, +i)) return; T.spielen(weg ? 'schrein' : 'karte'); if (weg) { ansagen(weg.name, 'gross'); L.ereignis({ a: 'entwickelt', ast: weg.ast }, S, A.stand.optionen); } if (A.stand.nacht.phase === 'karten') oeffnen('karten'); else { A.fenster = null; letzte = performance.now(); zeigen(); } speichern(); },
    zurueck() { if (N.zurueck(A.stand)) { T.spielen('tippen'); oeffnen('karten'); speichern(); } },
    mischen() { if (N.mischen(A.stand)) { T.spielen('schrein'); oeffnen('karten'); speichern(); } },
    ding(nr) { T.spielen('tippen'); A.blatt = { art: 'ding', nr: +nr }; zeigen(); },
    platz(p) { T.spielen('tippen'); A.blatt = { art: 'platz', platz: p }; zeigen(); },
    leer(p) { melden('Dafür hast du noch nichts angelegt: ' + Be.PLAETZE[p].name); },
    seite(p) { T.spielen('tippen'); if (A.blatt) A.blatt.seite = p; zeigen(); },
    zu() { A.blatt = null; zeigen(); },
    anlegen(nr, platz) { if (H.anlegen(A.stand.profil, +nr, platz)) T.spielen('ding1'); A.blatt = null; nachAusruestung(); },
    ablegen(p) { H.ablegen(A.stand.profil, p); A.blatt = null; nachAusruestung(); },
    verkaufen(nr) { if (H.verkaufen(A.stand.profil, +nr)) T.spielen('gold'); A.blatt = null; speichern(); zeigen(); },
    frage(was) { T.spielen('tippen'); A.blatt = { art: 'frage', was }; zeigen(); },
    aufraeumen() { let g = 0; for (const d of H.entbehrlich(A.stand.profil)) g += H.verkaufen(A.stand.profil, d.nr); T.spielen('gold'); A.blatt = null; speichern(); zeigen(); melden(M.zahl(g) + ' Gold erhalten'); },
    zauber(id) { T.spielen('tippen'); A.zauber = id; zeigen(); },
    lernen(id) { if (H.lernen(A.stand.profil, id)) T.spielen('karte'); speichern(); zeigen(); },
    umlernen() { if (H.umlernen(A.stand.profil)) T.spielen('splitter'); A.blatt = null; A.zauber = 'funken'; speichern(); zeigen(); },
    wagen(art) { const d = H.wagen(A.stand.profil, art); if (!d) return T.spielen('nein'); T.spielen('ding' + d.guete); A.blatt = { art: 'wagnis', nr: d.nr }; speichern(); zeigen(); },
    talent(id) { T.spielen(H.talentKaufen(A.stand.profil, id) ? 'karte' : 'nein'); speichern(); zeigen(); },
    weg(id) { const da = H.wegKaufen(A.stand.profil, id); T.spielen(da ? 'schrein' : 'nein'); if (da) melden(G.Zauber.WEGE[id].name + ' ist jetzt offen'); speichern(); zeigen(); },
    zeigeweg(id) { TATEN.reiter('zauber'); TATEN.zauber(id); },
    option(k) { const o = A.stand.optionen; o[k] = !o[k]; if (k === 'ton') T.schalten(o.ton); T.spielen('tippen'); speichern(); zeigen(); },
    verwerten(n) { A.stand.optionen.verwerten = +n; T.spielen('tippen'); speichern(); zeigen(); },
    loeschen() { try { localStorage.removeItem(SCHLUESSEL); } catch (e) { /* egal */ } A.stand = Stand.neu(same()); A.blatt = null; A.reiter = 'nacht'; speichern(); zeigen(); },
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
  function messen() { clearTimeout(messUhr); messUhr = setTimeout(() => { const r = $('spiel').getBoundingClientRect(); if (r.width) L.groesse(Math.round(r.width), Math.round(r.height)).catch(e => console.error(e)); }, 30); }
  async function beginnen() {
    laden(); L.anlegen($('feld')); eingaben(); zeigen();
    if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('700 16px Overlock'), document.fonts.load('400 30px Rakkas')]).catch(() => {});
    messen(); requestAnimationFrame(schleife); pruefen();
    if (A.stand.nacht && A.stand.nacht.phase === 'ende') { A.ansicht = 'nacht'; oeffnen('ende'); }
    if ('serviceWorker' in navigator && G.KENNUNG && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {});
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  G.App = { A, TATEN, speichern, zeigen, pausieren };
  beginnen();
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
