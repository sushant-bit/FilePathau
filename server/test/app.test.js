import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describeDevice } from '../src/device.js';
import { parseModels } from '../src/models.js';
import { createApp } from '../src/app.js';

test('requires a PIN, then uploads and downloads', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'filepathau-'));
  const server = createApp({ dir, pin: '12345678', isHost: () => true }).listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}/api`;

  assert.equal((await fetch(`${base}/files`)).status, 401);
  const login = await fetch(`${base}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin: '12345678' }),
  });
  const headers = { cookie: login.headers.get('set-cookie').split(';')[0] };

  const body = new FormData();
  body.append('files', new Blob(['hello']), 'résumé.txt');
  body.append('files', new Blob(['again']), 'résumé.txt');
  const up = await (await fetch(`${base}/files`, { method: 'POST', headers, body })).json();
  assert.deepEqual(up.saved, ['résumé.txt', 'résumé (1).txt']);

  const list = await (await fetch(`${base}/files`, { headers })).json();
  assert.match(list[0].from, /Unknown device|Linux/);

  const sent = await (await fetch(`${base}/transfers`, { headers })).json();
  assert.equal(sent[0].done, true);

  const down = await fetch(`${base}/files/${encodeURIComponent('résumé.txt')}`, { headers });
  assert.equal(await down.text(), 'hello');

  const url = `${base}/files/${encodeURIComponent('résumé.txt')}`;
  assert.equal((await fetch(url, { method: 'DELETE' })).status, 401);
  assert.equal((await fetch(url, { method: 'DELETE', headers })).status, 204);

  // A cancelled upload must leave no partial file behind.
  const abort = new AbortController();
  const stream = new ReadableStream({
    start(c) {
      c.enqueue(new TextEncoder().encode(
        '--x\r\nContent-Disposition: form-data; name="files"; filename="half.bin"\r\n\r\npartial'));
    },
  });
  const pending = fetch(`${base}/files`, {
    method: 'POST', body: stream, duplex: 'half', signal: abort.signal,
    headers: { ...headers, 'Content-Type': 'multipart/form-data; boundary=x' },
  }).catch(() => {});
  await new Promise((r) => setTimeout(r, 200));
  abort.abort();
  await pending;
  await new Promise((r) => setTimeout(r, 300));
  assert.deepEqual(fs.readdirSync(path.join(dir, '.tmp')), []);
  assert.equal(fs.existsSync(path.join(dir, 'half.bin')), false);
});

test('locks out guessing and blocks other origins', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'filepathau-'));
  const server = createApp({ dir, pin: '12345678' }).listen(0);
  t.after(() => server.close());
  const url = `http://localhost:${server.address().port}/api/login`;
  const send = (extra = {}) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...extra }, body: '{"pin":"0"}',
  });
  assert.equal((await send({ origin: 'https://evil.example' })).status, 403);
  for (let i = 0; i < 5; i++) assert.equal((await send()).status, 401);
  assert.equal((await send()).status, 429);
});

test('names the device from the browser', () => {
  assert.equal(describeDevice('Mozilla (iPhone)'), 'iPhone');
  const names = parseModels('Retail Branding,Marketing Name,Device,Model\nOnePlus,OnePlus 11,x,CPH2449\n');
  assert.equal(describeDevice('Android', 'CPH2449', names), 'OnePlus 11');
});

test('a phone sees nothing until the PC accepts it', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'filepathau-'));
  const isHost = (req) => req.headers['x-pc'] === '1';
  const server = createApp({ dir, pin: '12345678', isHost }).listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}/api`;
  const json = { 'Content-Type': 'application/json' };
  const login = async (extra) => {
    const res = await fetch(`${base}/login`, { method: 'POST', headers: { ...json, ...extra }, body: '{"pin":"12345678"}' });
    return { ...extra, cookie: res.headers.get('set-cookie').split(';')[0] };
  };
  const pc = await login({ 'x-pc': '1' });
  const phone = await login({});
  assert.equal((await fetch(`${base}/files`, { headers: phone })).status, 403);
  assert.equal((await fetch(`${base}/devices`, { headers: phone })).status, 403);

  const [request] = await (await fetch(`${base}/devices`, { headers: pc })).json();
  const answer = (accept) => fetch(`${base}/devices/${request.id}`, {
    method: 'POST', headers: { ...pc, ...json }, body: JSON.stringify({ accept }),
  });
  await answer(true);
  assert.equal((await fetch(`${base}/files`, { headers: phone })).status, 200);
  await answer(false);
  assert.equal((await fetch(`${base}/files`, { headers: phone })).status, 403);
});

test('cleans unsafe names and refuses paths outside the shared folder', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'filepathau-'));
  const server = createApp({ dir, pin: '12345678', isHost: () => true }).listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}/api`;
  const login = await fetch(`${base}/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"pin":"12345678"}',
  });
  const headers = { cookie: login.headers.get('set-cookie').split(';')[0] };
  const body = new FormData();
  body.append('files', new Blob(['x']), '..notes.txt. . .');
  const up = await (await fetch(`${base}/files`, { method: 'POST', headers, body })).json();
  assert.deepEqual(up.saved, ['notes.txt']);
  assert.equal((await fetch(`${base}/files/..%2F.meta.json`, { headers })).status, 404);
});
