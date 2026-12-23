import { parentPort, workerData } from 'node:worker_threads';
import { ScanInputError } from './http.js';
import { scanShop, ShopUnavailable } from './scanner.js';

try {
  parentPort.postMessage({ scan: await scanShop(workerData) });
} catch (error) {
  if (error instanceof ScanInputError || error instanceof ShopUnavailable) {
    parentPort.postMessage({ status: error instanceof ScanInputError ? 400 : 422, message: error.message });
  } else {
    parentPort.postMessage({ status: 500, message: 'Die Shop-Antwort konnte nicht ausgewertet werden.' });
  }
}
