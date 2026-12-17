import express from 'express';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describeDevice, findPicture } from './device.js';

const HOUR = 60 * 60 * 1000;
const GB = 1024 ** 3;

function safeName(original) {
  const base = path.basename(original).replace(/[<>:"/\\|?*\p{Cc}]/gu, '_');
  // Trim with loops: a regex for trailing dots and spaces can be made very slow by a crafted name.
  let start = 0;
  let end = base.length;
  while (base[start] === '.') start++;
  while (end > start && (base[end - 1] === '.' || base[end - 1] === ' ')) end--;
  let clean = base.slice(start, end);
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(clean)) clean = `_${clean}`;
  const { name, ext } = path.parse(clean || 'file');
  return { name: name.slice(0, 60), ext: ext.slice(0, 16) };
}

export function createApp({ dir, pin, webRoot, maxBytes = 4 * GB, quota = 20 * GB, pictures, pcName = '', pcAddresses = [],
  names = new Map(),
  // Only the PC itself may approve people.
  isHost = (req) => pcAddresses.includes(req.ip.replace('::ffff:', '')),
}) {
  const tmp = path.join(dir, '.tmp');
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });

  const metaFile = path.join(dir, '.meta.json');
  let meta = new Map();
  try {
    meta = new Map(Object.entries(JSON.parse(fs.readFileSync(metaFile, 'utf8'))));
  } catch {
    // first run
  }
  const saveMeta = () => fs.writeFileSync(metaFile, JSON.stringify(Object.fromEntries(meta)));

  const sessions = new Map(); // token -> { id, device, approved, host, rejected, expiry }
  const attempts = new Map(); // IP address -> { count, until }
  const hash = (value) => crypto.createHash('sha256').update(String(value)).digest();
  const tokenOf = (req) => /(?:^|; )session=([a-f0-9]{64})/.exec(req.headers.cookie ?? '')?.[1];

  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
    });
    // Refuse changes requested by a page from any other origin.
    const { origin, host } = req.headers;
    const foreign = origin && origin.replace(/^https?:\/\//, '') !== host;
    if (foreign && req.method !== 'GET') return res.status(403).json({ error: 'Blocked' });
    next();
  });
  app.use(express.json({ limit: '1kb' }));

  // Caps requests that read or delete files. Generous enough for a page full of previews.
  const fileLimit = rateLimit({ windowMs: 60_000, limit: 1000, standardHeaders: 'draft-8', legacyHeaders: false });

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.post('/api/login', (req, res) => {
    let entry = attempts.get(req.ip);
    if (!entry || entry.until < Date.now()) entry = { count: 0, until: Date.now() + HOUR / 4 };
    if (entry.count >= 5) return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' });
    if (!crypto.timingSafeEqual(hash(req.body?.pin), hash(pin))) {
      attempts.set(req.ip, { ...entry, count: entry.count + 1 });
      return res.status(401).json({ error: 'Wrong PIN' });
    }
    attempts.delete(req.ip);
    const token = crypto.randomBytes(32).toString('hex');
    for (const [key, s] of sessions) if (s.expiry < Date.now()) sessions.delete(key);
    if (sessions.size >= 100) return res.status(429).json({ error: 'Too many devices' });
    const host = isHost(req);
    const device = nameOf(req, req.headers['x-device-model']);
    sessions.set(token, { id: crypto.randomUUID(), device, host, approved: host, expiry: Date.now() + 12 * HOUR });
    if (!host) console.log(`${device} is asking to connect. Accept or reject it in the app on this PC.`);
    res.cookie('session', token, {
      httpOnly: true, sameSite: 'strict', secure: req.secure, maxAge: 12 * HOUR,
    }).json({ ok: true });
  });

  const sessionOf = (req) => {
    const s = sessions.get(tokenOf(req));
    return s?.expiry > Date.now() ? s : undefined;
  };

  app.get('/api/status', (req, res) => {
    const s = sessionOf(req);
    const state = !s ? 'out' : s.rejected ? 'rejected' : s.approved ? 'in' : 'pending';
    res.json({ state, host: Boolean(s?.host) });
  });

  app.use(['/api/files', '/api/me', '/api/picture', '/api/devices', '/api/transfers'], (req, res, next) => {
    const s = sessionOf(req);
    if (!s) return res.status(401).json({ error: 'Enter the PIN' });
    if (!s.approved) return res.status(403).json({ error: 'Waiting for the PC to accept you' });
    if (req.baseUrl === '/api/devices' && !(s.host && isHost(req))) return res.sendStatus(403);
    next();
  });

  app.get('/api/devices', (req, res) => {
    res.json([...sessions.values()]
      .filter((s) => !s.host && !s.rejected && s.expiry > Date.now())
      .map(({ id, device, approved }) => ({ id, device, approved })));
  });

  app.post('/api/devices/:id', (req, res) => {
    const s = [...sessions.values()].find((x) => x.id === req.params.id);
    if (!s) return res.sendStatus(404);
    s.approved = req.body?.accept === true;
    s.rejected = !s.approved;
    res.sendStatus(204);
  });

  app.post('/api/logout', (req, res) => {
    sessions.delete(tokenOf(req));
    res.clearCookie('session').sendStatus(204);
  });

  // The PC's maker is known to the server; phones report what their browser allows.
  const nameOf = (req, model) => {
    const own = isHost(req) && pcName;
    return describeDevice(req.headers['user-agent'], own || model, names);
  };

  app.get('/api/me', (req, res) => {
    res.json({ you: nameOf(req, req.headers['x-device-model']), pc: pcName || 'Windows PC' });
  });

  app.get('/api/picture', fileLimit, (req, res) => {
    const file = pictures && findPicture(pictures, String(req.query.name ?? ''));
    if (!file) return res.sendStatus(404);
    res.sendFile(path.resolve(file), { dotfiles: 'allow' });
  });

  const listFiles = () => fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => {
      const s = fs.statSync(path.join(dir, e.name));
      return { name: e.name, size: s.size, modified: s.mtimeMs, from: meta.get(e.name) ?? 'Unknown device' };
    });

  app.get('/api/files', (req, res) => res.json(listFiles().sort((a, b) => b.modified - a.modified)));

  let reserved = 0; // bytes promised to uploads still in progress
  function checkSpace(req, res, next) {
    const size = Number(req.headers['content-length']) || maxBytes;
    const files = listFiles();
    const used = files.reduce((sum, f) => sum + f.size, 0);
    if (files.length >= 5000 || used + reserved + size > quota) {
      return res.status(507).json({ error: 'Shared folder is full' });
    }
    reserved += size;
    res.once('close', () => (reserved -= size));
    next();
  }

  // Who is sending right now, so every connected screen can show it.
  const transfers = new Map();
  app.get('/api/transfers', (req, res) => res.json([...transfers.values()]));

  function track(req, res, next) {
    const id = crypto.randomUUID();
    const total = Number(req.headers['content-length']) || 0;
    const allowed = ['photo', 'video', 'music', 'PDF', 'document', 'app', 'archive', 'file'];
    const kinds = String(req.headers['x-file-kinds'] ?? '').split(',').filter((k) => allowed.includes(k)).slice(0, 50);
    const item = { id, kinds, from: nameOf(req, req.headers['x-device-model']), percent: 0, done: false };
    let received = 0;
    transfers.set(id, item);
    req.on('data', (chunk) => {
      received += chunk.length;
      if (total) item.percent = Math.min(99, Math.floor((received / total) * 100));
    });
    res.once('close', () => {
      if (!res.writableFinished || res.statusCode !== 201) return transfers.delete(id);
      // Stay visible briefly so that quick transfers are seen too.
      Object.assign(item, { percent: 100, done: true });
      setTimeout(() => transfers.delete(id), 4000).unref();
    });
    next();
  }

  const upload = multer({
    dest: tmp,
    defParamCharset: 'utf8',
    limits: { fileSize: maxBytes, files: 50, fields: 0 },
  });
  app.post('/api/files', checkSpace, track, upload.array('files'), (req, res) => {
    const from = nameOf(req, req.headers['x-device-model']);
    const saved = (req.files ?? []).map((f) => {
      const { name, ext } = safeName(f.originalname);
      let target = `${name}${ext}`;
      for (let i = 1; fs.existsSync(path.join(dir, target)); i++) target = `${name} (${i})${ext}`;
      fs.renameSync(f.path, path.join(dir, target));
      meta.set(target, from);
      return target;
    });
    saveMeta();
    res.status(201).json({ saved });
  });

  // Paths are built from the name found on disk, never from the text in the request.
  app.param('name', (req, res, next, name) => {
    const found = listFiles().find((f) => f.name === name);
    if (!found) return res.sendStatus(404);
    res.locals.file = found.name;
    next();
  });

  app.get('/api/files/:name', fileLimit, (req, res) => {
    res.download(path.resolve(dir, res.locals.file), res.locals.file, { dotfiles: 'allow' });
  });

  app.delete('/api/files/:name', fileLimit, (req, res) => {
    fs.unlinkSync(path.join(dir, res.locals.file));
    meta.delete(res.locals.file);
    saveMeta();
    res.sendStatus(204);
  });

  if (webRoot) app.use(express.static(webRoot));

  // eslint-disable-next-line no-unused-vars -- Express needs all four arguments
  app.use((err, req, res, _next) => {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    res.status(tooBig ? 413 : 400).json({ error: tooBig ? 'File is too large' : 'Request failed' });
  });
  return app;
}
