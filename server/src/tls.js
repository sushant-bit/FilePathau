import fs from 'node:fs';
import path from 'node:path';
import selfsigned from 'selfsigned';

// Uses your own certificate if given, otherwise creates one and reuses it.
export async function loadCertificate(folder, addresses) {
  const { CERT_FILE, KEY_FILE } = process.env;
  if (CERT_FILE && KEY_FILE) return { cert: fs.readFileSync(CERT_FILE), key: fs.readFileSync(KEY_FILE) };

  const file = path.join(folder, `${addresses.join('_') || 'local'}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));

  const altNames = [{ type: 2, value: 'localhost' }, ...['127.0.0.1', ...addresses].map((ip) => ({ type: 7, ip }))];
  const made = await selfsigned.generate([{ name: 'commonName', value: 'FilePathau' }], {
    keySize: 2048,
    algorithm: 'sha256',
    notAfterDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    extensions: [{ name: 'subjectAltName', altNames }],
  });
  const result = { key: made.private, cert: made.cert };
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(result), { mode: 0o600 });
  return result;
}
