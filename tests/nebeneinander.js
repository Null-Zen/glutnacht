// Rechnet Aufgaben auf allen Kernen nebeneinander. Die Datei lädt sich dafür selbst als Helfer:
//   if (isMainThread) test(…, async () => { const aus = await verteilt(__filename, [aufgabe, …]); … }); else antworten(aufgabe => ergebnis);
const { Worker, parentPort, workerData } = require('worker_threads'), os = require('os');
const verteilt = (datei, aufgaben) => {
  const offen = aufgaben.map((a, i) => [a, i]), aus = [];
  const helfer = async () => { for (let n; (n = offen.shift());) aus[n[1]] = await new Promise((gut, schlecht) => new Worker(datei, { workerData: n[0] }).on('message', gut).on('error', schlecht)); };
  return Promise.all(Array.from({ length: Math.max(1, os.cpus().length) }, helfer)).then(() => aus);
};
const antworten = fn => parentPort.postMessage(fn(workerData));
module.exports = { verteilt, antworten };
