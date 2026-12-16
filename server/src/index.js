import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import qrcode from 'qrcode-terminal';
import { createApp } from './app.js';
import { loadModels } from './models.js';
import { loadCertificate } from './tls.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const port = Number(process.env.PORT ?? 3000);
const pin = process.env.PIN ?? String(crypto.randomInt(10_000_000, 100_000_000));
if (pin.length < 8) throw new Error('PIN must be at least 8 characters');
const dir = path.resolve(process.env.SHARE_DIR ?? path.join(root, 'shared'));
const addresses = Object.values(os.networkInterfaces()).flat()
  .filter((n) => n.family === 'IPv4' && !n.internal)
  .map((n) => n.address);

// Ask Windows who made this PC, for example "LENOVO 82H8".
function computerName() {
  if (process.platform !== 'win32') return '';
  try {
    const command = '$c = Get-CimInstance Win32_ComputerSystem; $m = if ($c.SystemFamily) { $c.SystemFamily } else { $c.Model }; "$($c.Manufacturer) $m"';
    return execFileSync('powershell', ['-NoProfile', '-Command', command], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

const tls = await loadCertificate(path.join(root, '.certs'), addresses);
// Loaded in the background so that a slow connection never delays startup.
const names = new Map();
loadModels(path.join(root, '.device-names.csv')).then((list) => list.forEach((name, code) => names.set(code, name)));
const app = createApp({ dir, pin, webRoot: path.join(root, 'client/dist'),
  pictures: path.join(root, 'device-pictures'),
  pcName: computerName(),
  names,
  pcAddresses: ['127.0.0.1', '::1', ...addresses],
});
const server = https.createServer(tls, app);
server.requestTimeout = 0; // allow large uploads
server.timeout = 120_000; // but drop connections that go silent

// One port for both: TLS connections start with byte 22, anything else is plain http and gets redirected.
const redirect = http.createServer((req, res) => {
  res.writeHead(308, { Location: `https://${req.headers.host}${req.url}` }).end();
});
const front = net.createServer((socket) => {
  socket.on('error', () => socket.destroy());
  socket.setTimeout(10_000, () => socket.destroy());
  socket.once('data', (first) => {
    socket.setTimeout(0);
    socket.pause();
    socket.unshift(first);
    (first[0] === 22 ? server : redirect).emit('connection', socket);
    process.nextTick(() => socket.resume());
  });
});

front.listen(port, '0.0.0.0', () => {
  console.log(`FilePathau sharing ${dir}\nPIN: ${pin}`);
  console.log(`Certificate fingerprint: ${new crypto.X509Certificate(tls.cert).fingerprint256}`);
  console.log(`\nOn this PC: https://localhost:${port}`);
  for (const address of addresses) {
    const url = `https://${address}:${port}`;
    console.log(`\n${url}`);
    qrcode.generate(url, { small: true });
  }
});
