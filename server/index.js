import express from 'express';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { ScanInputError } from './http.js';
import { findStyle } from './styleFinder.js';
import { historyCsv } from './historyCsv.js';

const data = new URL('../data/', import.meta.url);
const archive = new URL('scans.json', data);
const temp = new URL('scans.json.tmp', data);
const frontend = fileURLToPath(new URL('../dist/', import.meta.url));
const saveHistory = process.env.SAVE_SCAN_HISTORY !== 'false';
let history = [];
try {
  if (saveHistory) history = JSON.parse(await readFile(archive, 'utf8'));
  if (!Array.isArray(history)) history = [];
} catch (error) {
  if (error.code !== 'ENOENT') console.warn('Verlauf konnte nicht geladen werden.');
}

let writing = Promise.resolve();
function save(scan) {
  const operation = writing.then(async () => {
    const updated = [scan, ...history].slice(0, 30);
    await mkdir(data, { recursive: true });
    await writeFile(temp, JSON.stringify(updated, null, 2), { mode: 0o600 });
    await rename(temp, archive);
    history = updated;
  });
  writing = operation.catch(() => {});
  return operation;
}

const server = express();
server.disable('x-powered-by');
server.use(express.json({ limit: '8kb' }));
server.use('/api', (_, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

let active = 0;
function runScan(input) {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./scanWorker.js', import.meta.url), {
      workerData: input,
      resourceLimits: { maxOldGenerationSizeMb: 128 },
    });
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
      void worker.terminate();
    };
    const failed = () => finish({ status: 500, message: 'Die Shop-Antwort konnte nicht ausgewertet werden.' });
    const timer = setTimeout(() => finish({ status: 422, message: 'Die Prüfung hat das Zeitlimit überschritten. Bitte versuchen Sie es erneut.' }), 32000);
    worker.once('message', finish);
    worker.once('error', failed);
    worker.once('exit', failed);
  });
}

server.post('/api/scan', async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Bitte eine Shop-URL im JSON-Feld „url“ übergeben.' });
  }
  if (active >= 2) {
    return res.status(429).json({ error: 'Es laufen bereits zwei Prüfungen. Bitte versuchen Sie es gleich erneut.' });
  }
  active++;
  try {
    const { scan, status, message } = await runScan({ url: req.body.url, productUrl: req.body.productUrl });
    if (!scan) return res.status(status).json({ error: message });
    if (saveHistory) await save(scan);
    res.json(scan);
  } catch (error) {
    console.error('Scan oder Speicherung fehlgeschlagen.');
    res.status(500).json({ error: 'Die Prüfung konnte nicht gespeichert werden. Bitte versuchen Sie es später erneut.' });
  } finally {
    active--;
  }
});

server.get('/api/scans', (_, res) => res.json(history.map(({ id, scannedAt, domain, shopName, platform, score, grade, url, nextSteps }) =>
  ({ id, scannedAt, domain, shopName, platform, score, grade, url, topFinding: nextSteps?.[0]?.title ?? '' }))));
server.get('/api/scans.csv', (_, res) => res.attachment('agenticcheck-verlauf.csv').type('text/csv').send(historyCsv(history)));
server.get('/api/scans/:id', (req, res) => {
  const scan = history.find(({ id }) => id === req.params.id);
  return scan ? res.json(scan) : res.status(404).json({ error: 'Dieser Bericht wurde nicht gefunden.' });
});
server.post('/api/style-finder', (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Bitte den Wunschlook im JSON-Feld „prompt“ übergeben.' });
  }
  try {
    return res.json(findStyle(req.body));
  } catch (error) {
    if (error instanceof ScanInputError) return res.status(400).json({ error: error.message });
    throw error;
  }
});
server.use('/api', (_, res) => res.status(404).json({ error: 'API-Pfad nicht gefunden.' }));
server.use(express.static(frontend));
server.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    return res.status(400).json({ error: 'Der Anfrageinhalt ist ungültig oder zu groß.' });
  }
  return res.status(500).json({ error: 'Ein unerwarteter Fehler ist aufgetreten.' });
});

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
server.listen(port, host, () => console.log('AgenticCheck läuft auf http://' + host + ':' + port));
