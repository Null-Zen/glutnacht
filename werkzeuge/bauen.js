// Baut das Spiel nach dist/: Glutnacht.html (eine Datei, läuft überall) und seite/ für den Home-Bildschirm.
// Aufruf: node werkzeuge/bauen.js     Fassungsname über die Umgebungsvariable FASSUNG
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const wurzel = path.join(__dirname, '..'), src = path.join(wurzel, 'src');
const ART = { woff2: 'font/woff2', png: 'image/png', svg: 'image/svg+xml' };
const datenUri = f => 'data:' + ART[path.extname(f).slice(1)] + ';base64,' + fs.readFileSync(f).toString('base64');

function bauen(ziel, fassung) {
  const css = f => fs.readFileSync(f, 'utf8').replace(/url\((?!data:|#)['"]?([^'")]+)['"]?\)/g, (m, u) => 'url(' + datenUri(path.join(path.dirname(f), u)) + ')');
  // „</script“ im Code würde den Block vorzeitig beenden
  const schuetzen = (t, marke) => t.replace(new RegExp('</' + marke, 'gi'), '<\\/' + marke);
  let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, f) => '<style>\n' + schuetzen(css(path.join(src, f)), 'style') + '</style>');
  let erst = true;
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => { const v = erst ? '<script>/*FASSUNG*/</script>\n' : ''; erst = false; return v + '<script>\n' + schuetzen(fs.readFileSync(path.join(src, f), 'utf8'), 'script') + '</script>'; });
  const rest = html.match(/<(?:script|link|img)[^>]+(?:src|href)="(?!data:|\$)[^"]+"/g);
  if (rest) throw new Error('Nicht eingebettet: ' + rest.join(', '));
  const symbole = ['symbol-180.png', 'symbol-192.png', 'symbol-512.png'].map(n => path.join(wurzel, 'symbole', n));
  const sw = fs.readFileSync(path.join(__dirname, 'sw-vorlage.js'), 'utf8');
  const kennung = crypto.createHash('sha256').update(html).update(fassung).update(sw).update(Buffer.concat(symbole.map(f => fs.readFileSync(f)))).digest('hex').slice(0, 12);
  const einsetzen = (t, k) => t.replace('/*FASSUNG*/', () => `globalThis.Glutnacht={FASSUNG:${JSON.stringify(fassung)},KENNUNG:${JSON.stringify(k)}};`);

  fs.rmSync(ziel, { recursive: true, force: true });
  const seite = path.join(ziel, 'seite'); fs.mkdirSync(seite, { recursive: true });
  // Einzeldatei: Symbol eingebettet, ohne Netzfunktionen
  fs.writeFileSync(path.join(ziel, 'Glutnacht.html'), einsetzen(html, '').replace('</title>', () => '</title>\n<link rel="apple-touch-icon" href="' + datenUri(symbole[0]) + '">\n<link rel="icon" href="' + datenUri(symbole[1]) + '">'));
  fs.writeFileSync(path.join(seite, 'index.html'), einsetzen(html, kennung).replace('</title>', '</title>\n<meta name="robots" content="noindex">\n<link rel="apple-touch-icon" href="symbol-180.png">\n<link rel="icon" href="symbol-192.png">\n<link rel="manifest" href="manifest.webmanifest">'));
  for (const f of symbole) fs.copyFileSync(f, path.join(seite, path.basename(f)));
  fs.writeFileSync(path.join(seite, 'manifest.webmanifest'), JSON.stringify({
    name: 'Glutnacht', short_name: 'Glutnacht', lang: 'de', start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
    background_color: '#0b0d14', theme_color: '#0b0d14',
    icons: [{ src: 'symbol-192.png', sizes: '192x192', type: 'image/png' }, { src: 'symbol-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }]
  }, null, 2) + '\n');
  fs.writeFileSync(path.join(seite, 'fassung.json'), JSON.stringify({ fassung, kennung }) + '\n');
  fs.writeFileSync(path.join(seite, 'sw.js'), sw.replace('%KENNUNG%', kennung).replace('%DATEIEN%', JSON.stringify(['./', 'manifest.webmanifest', ...symbole.map(f => path.basename(f))])));
  fs.writeFileSync(path.join(seite, '.nojekyll'), '');
  return { kennung, kb: Math.round(html.length / 1024) };
}
module.exports = { bauen };
if (require.main === module) { const r = bauen(path.join(wurzel, 'dist'), process.env.FASSUNG || 'Entwicklung'); console.log(`dist/ fertig: Fassung ${process.env.FASSUNG || 'Entwicklung'}, Kennung ${r.kennung}, ${r.kb} KB`); }
