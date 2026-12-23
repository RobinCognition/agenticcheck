import { lookup } from 'node:dns';
import { Agent } from 'undici';
import ipaddr from 'ipaddr.js';

const ua = 'AgenticCheck/1.0 (DACH Shop-Readiness; public shop metadata)';
const maxBytes = 5 * 1024 * 1024;

export class ScanInputError extends Error {}

export function publicAddress(address) {
  try {
    return ipaddr.process(address).range() === 'unicast';
  } catch {
    return false;
  }
}

export function normalizeUrl(value, base) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048) {
    throw new ScanInputError('Bitte eine gültige Shop-URL eingeben.');
  }
  let url;
  const clean = value.trim();
  try {
    url = new URL(base || /^[a-z][a-z\d+.-]*:\/\//i.test(clean) ? clean : `https://${clean}`, base);
  } catch {
    throw new ScanInputError('Bitte eine gültige Shop-URL eingeben.');
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port
      || !hostname.includes('.') && !ipaddr.isValid(hostname)
      || /(?:^|\.)(localhost|local|internal|test|invalid|example|onion)$/.test(hostname)
      || ipaddr.isValid(hostname) && !publicAddress(hostname)) {
    throw new ScanInputError('Erlaubt sind nur öffentliche HTTP(S)-Adressen ohne Zugangsdaten oder Sonderport.');
  }
  url.hash = '';
  return url;
}

export function shopDomain(url) {
  return url.hostname.replace(/\.$/, '').replace(/^www\./, '');
}

const dispatcher = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      lookup(hostname, { all: true }, (error, records) => {
        if (error) return callback(error);
        const usable = records.filter(({ address, family }) => publicAddress(address) && (!options.family || family === options.family));
        if (!usable.length) return callback(Object.assign(new Error('Keine öffentliche IP-Adresse.'), { code: 'ENOTFOUND' }));
        if (options.all) return callback(null, usable);
        return callback(null, usable[0].address, usable[0].family);
      });
    },
  },
});

export async function readPublic(initial, { domain, signal } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 8500);
  let url = initial;
  try {
    for (let i = 0; i <= 4; i++) {
      url = normalizeUrl(String(url));
      if (domain && shopDomain(url) !== domain) return { status: 0, url: String(url), issue: 'Weiterleitung auf eine andere Shop-Domain' };

      const response = await fetch(url, {
        dispatcher, redirect: 'manual', signal: controller.signal,
        headers: { 'User-Agent': ua, Accept: '*/*', 'Accept-Language': 'de-DE,de;q=0.9,en;q=0.5' },
      });
      const status = response.status;
      const headers = Object.fromEntries(response.headers);
      if ([301, 302, 303, 307, 308].includes(status) && headers.location) {
        await response.body?.cancel();
        url = normalizeUrl(headers.location, url);
        continue;
      }
      if (!response.ok || !response.body) {
        await response.body?.cancel();
        return { status, headers, url: String(url), body: '' };
      }
      const stream = response.body.getReader();
      const decoder = new TextDecoder();
      let size = 0;
      let body = '';
      for (;;) {
        const { done, value } = await stream.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) {
          await stream.cancel();
          return { status, headers, url: String(url), issue: 'Antwort überschreitet 5 MB' };
        }
        body += decoder.decode(value, { stream: true });
      }
      return { status, headers, url: String(url), body: body + decoder.decode() };
    }
    return { status: 0, url: String(url), issue: 'Zu viele Weiterleitungen' };
  } catch (error) {
    return { status: 0, url: String(url), issue: controller.signal.aborted ? 'Zeitlimit erreicht' :
      error instanceof ScanInputError ? 'Unzulässige Zieladresse' : 'Verbindung fehlgeschlagen (DNS, TLS oder Netzwerk)' };
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

export function available(result) {
  return result?.status === 200 && !result.issue;
}

export function isHtml(result) {
  return /(?:text\/html|application\/xhtml\+xml)/i.test(result.headers?.['content-type'] || '') ||
    /^\s*(?:<!--[^]*?-->\s*)*(?:<!doctype\s+html|<(?:html|head|body|div|title|meta|main|h1|p|script)\b)/i.test(result.body || '');
}

export function resultLabel(result) {
  if (!result) return 'Nicht geprüft';
  return result.issue || `HTTP ${result.status}`;
}
