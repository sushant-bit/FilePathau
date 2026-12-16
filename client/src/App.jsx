import { useCallback, useEffect, useRef, useState } from 'react';
import { formatSize } from './format.js';
import { iconOf, kindOf, summarize } from './kinds.js';
import { Hub, Icon } from './art.jsx';

// Android Chrome can report the phone model. iPads pretend to be Macs, so check for touch.
async function deviceModel() {
  if (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) return 'iPad';
  try {
    const hints = await navigator.userAgentData?.getHighEntropyValues(['model']);
    return hints?.model ?? '';
  } catch {
    return '';
  }
}

function DevicePicture({ name }) {
  const [missing, setMissing] = useState(false);
  const icon = /iphone|android|pixel|oneplus|sm-|^(in|le|ne|kb|hd|gm|cph)\d/i.test(name) ? '📱' : '💻';
  if (missing) return <span className="picture" title={name}>{icon}</span>;
  return <img className="picture" src={`/api/picture?name=${encodeURIComponent(name)}`} alt={name} onError={() => setMissing(true)} />;
}

export default function App() {
  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState({ state: 'out', host: false });
  const [devices, setDevices] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [section, setSection] = useState('overview');
  const [pin, setPin] = useState('');
  const [progress, setProgress] = useState(null);
  const [message, setMessage] = useState('');

  const request = useRef(null);
  const [me, setMe] = useState(null);
  const signedIn = status.state === 'in';

  useEffect(() => {
    if (!signedIn) return;
    deviceModel()
      .then((model) => fetch('/api/me', { headers: model ? { 'X-Device-Model': model } : {} }))
      .then((res) => res.ok && res.json())
      .then((data) => data && setMe(data))
      .catch(() => {});
  }, [signedIn]);
  const refresh = useCallback(async () => {
    try {
      const now = await (await fetch('/api/status')).json();
      setStatus(now);
      if (now.state !== 'in') return;
      const res = await fetch('/api/files');
      if (res.ok) setFiles(await res.json());
      if (now.host) {
        const list = await fetch('/api/devices');
        if (list.ok) setDevices(await list.json());
      }
    } catch {
      setMessage("Can't reach the PC. Check that the server is running.");
    }
  }, []);

  const waiting = devices.filter((d) => !d.approved).map((d) => d.device).join(', ');
  useEffect(() => {
    document.title = waiting ? `Request from ${waiting}` : 'FilePathau';
    if (waiting && window.Notification?.permission === 'granted') {
      new Notification('FilePathau', { body: `${waiting} wants to connect` });
    }
  }, [waiting]);

  async function answer(id, accept) {
    await fetch(`/api/devices/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accept }),
    });
    refresh();
  }

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 2000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  useEffect(() => {
    if (!signedIn) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/transfers');
        setTransfers(res.ok ? await res.json() : []);
      } catch {
        setTransfers([]);
      }
    }, 600);
    return () => clearInterval(timer);
  }, [signedIn]);

  async function login() {
    // On the PC, ask once to show pop-up notifications.
    if (location.hostname === 'localhost') window.Notification?.requestPermission();
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device-Model': await deviceModel() },
      body: JSON.stringify({ pin }),
    });
    setMessage(res.ok ? '' : (await res.json()).error);
    refresh();
  }

  // XMLHttpRequest rather than fetch, because it reports upload progress.
  async function upload(list) {
    if (!list.length || request.current) return;
    const body = new FormData();
    for (const file of list) body.append('files', file);
    const xhr = new XMLHttpRequest();
    request.current = xhr;
    let cancelled = false;
    xhr.onabort = () => (cancelled = true);
    xhr.open('POST', '/api/files');
    xhr.setRequestHeader('X-File-Kinds', [...list].map((f) => kindOf(f.name)).join(','));
    const model = await deviceModel();
    if (model) xhr.setRequestHeader('X-Device-Model', model);
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(e.loaded / e.total);
    xhr.onloadend = () => {
      setProgress(null);
      request.current = null;
      if (cancelled) setMessage('Cancelled');
      else if (xhr.status === 201) setMessage('Sent');
      else setMessage(xhr.status === 413 ? 'File is too large' : xhr.status === 507 ? 'Shared folder is full' : 'Upload failed. Try again.');
      refresh();
    };
    setProgress(0);
    xhr.send(body);
  }

  async function remove(name) {
    if (!window.confirm(`Delete ${name} from the PC?`)) return;
    const res = await fetch(`/api/files/${encodeURIComponent(name)}`, { method: 'DELETE' });
    setMessage(res.ok ? 'Deleted' : 'Could not delete the file');
    refresh();
  }

  const kinds = [...new Set(files.map((f) => kindOf(f.name)))];
  const active = kinds.includes(filter) ? filter : 'all';
  const shown = files.filter((f) => active === 'all' || kindOf(f.name) === active);

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    setFiles([]);
    setDevices([]);
    setTransfers([]);
    refresh();
  }

  const total = formatSize(files.reduce((sum, f) => sum + f.size, 0));
  const joined = devices.filter((d) => d.approved).length;
  const sending = transfers.filter((t) => !t.done).length;
  const step = signedIn ? 3 : status.state === 'pending' ? 2 : 1;
  const sections = [['overview', 'Overview'], ['send', 'Send'], ['files', 'Files'], ...(status.host ? [['devices', 'Devices']] : [])];

  return (
    <div className="app">
      <header className="topbar">
        <span className="brand"><i><Icon name="logo" /></i>File<mark>Pathau</mark></span>
        {signedIn && (
          <div className="actions">
            <span className="badge">{status.host ? 'This PC' : 'Connected'}</span>
            <button onClick={logout}><Icon name="exit" />Log out</button>
          </div>
        )}
      </header>

      {!signedIn ? (
        <main className="gate">
          <ol className="steps">
            {['Enter PIN', 'PC approval', 'Share'].map((label, n) => (
              <li key={label} aria-current={step === n + 1 ? 'step' : undefined}><b>{n + 1}</b>{label}</li>
            ))}
          </ol>
          {status.state === 'pending' ? (
            <section className="card center" role="status">
              <Icon name="clock" />
              <h1>Waiting for the PC</h1>
              <p>Ask the owner to tap Accept.</p>
            </section>
          ) : (
            <section className="card">
              <Hub />
              <h1>Connect to your PC</h1>
              <p>Your files, delivered across the room.</p>
              {status.state === 'rejected' && <p role="alert">The PC rejected this device.</p>}
              <label htmlFor="pin">PIN shown on your PC</label>
              <input id="pin" inputMode="numeric" autoComplete="off" value={pin}
                onChange={(e) => setPin(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && login()} />
              <button className="primary" onClick={login}>Connect</button>
            </section>
          )}
        </main>
      ) : (
        <div className={status.host && section === 'devices' ? 'shell view-devices' : 'shell'}>
          <nav className="side" aria-label="Sections">
            {sections.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={section === id ? 'true' : undefined} onClick={() => setSection(id)}>
                <Icon name={id} />{label}
                {id === 'devices' && devices.length > joined && <em className="count">{devices.length - joined}</em>}
              </a>
            ))}
          </nav>

          <main className="stage">
            <div id="overview" className="title">
              <small>Local network / File transfer</small>
              <h1>Your transfer desk</h1>
              <p>Your files, delivered across the room.</p>
            </div>

            <dl className="stats">
              <div><dt>Files</dt><dd>{files.length}</dd></div>
              <div><dt>Storage used</dt><dd>{total}</dd></div>
              <div><dt>Sending now</dt><dd>{sending}</dd></div>
              {status.host && <div><dt>Phones connected</dt><dd>{joined}</dd></div>}
            </dl>

            <section className={sending ? 'scene moving' : 'scene'} aria-label="Connection">
              {me && (
                <>
                  <figure><DevicePicture key={me.you} name={me.you} /><figcaption>{me.you}</figcaption></figure>
                  <div className="lane" aria-hidden="true"><i /><i /><i /></div>
                  <figure><Hub /><DevicePicture key={me.pc} name={me.pc} /><figcaption>{me.pc}</figcaption></figure>
                </>
              )}
            </section>

            <div className="live" aria-live="polite">
              {progress !== null && (
                <div className="card row">
                  <strong>Your upload: {Math.round(progress * 100)}%</strong>
                  <button onClick={() => request.current?.abort()}>Cancel</button>
                  <progress value={progress} />
                </div>
              )}
              {transfers.map((t) => (
                <div key={t.id} className={t.done ? 'card flight done' : 'card flight'}>
                  <DevicePicture name={t.from} />
                  <div className="lane" aria-hidden="true">
                    {[0, 1, 2].map((n) => <b key={n}>{iconOf(t.kinds[n % t.kinds.length])}</b>)}
                  </div>
                  <span className="target" aria-hidden="true">{t.done ? '✅' : '📥'}</span>
                  <p>{t.from} {t.done ? 'sent' : 'is sending'} {summarize(t.kinds)}{t.done ? '' : `, ${t.percent}%`}</p>
                  <progress value={t.percent} max="100" />
                </div>
              ))}
            </div>

            <label id="send" className="drop" onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                upload([...e.dataTransfer.files]);
              }}>
              <Icon name="send" />
              <strong>Send files</strong>
              <span>Tap to choose, or drop them here</span>
              <input type="file" multiple disabled={progress !== null}
                onChange={(e) => {
                  upload([...e.target.files]);
                  e.target.value = '';
                }} />
            </label>

            <section id="files">
              <h2>Shared files</h2>
              <div className="chips">
                {['all', ...kinds].map((k) => (
                  <button key={k} aria-pressed={active === k} onClick={() => setFilter(k)}>{k}</button>
                ))}
              </div>
              {files.length === 0 && <p>No files yet. Send one from any device.</p>}
              <ul className="files">
                {shown.map((f) => {
                  const url = `/api/files/${encodeURIComponent(f.name)}`;
                  return (
                    <li key={f.name} className="card">
                      <div className="thumb">
                        {/\.(jpe?g|png|gif|webp)$/i.test(f.name) ? <img src={url} alt="" loading="lazy" /> : iconOf(kindOf(f.name))}
                      </div>
                      <strong>{f.name}</strong>
                      <small>From {f.from}</small>
                      <small>{formatSize(f.size)}, {new Date(f.modified).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</small>
                      <div className="row">
                        <a className="button primary" href={url} download><Icon name="get" />Download</a>
                        <button onClick={() => remove(f.name)}><Icon name="bin" />Delete</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </main>

          {status.host && (
            <aside id="devices" className={waiting ? 'card people alert' : 'card people'}>
              <h2>Devices</h2>
              <p className="summary">{devices.length - joined} waiting, {joined} connected</p>
              {devices.length === 0 && <p className="empty">No phones yet. Open the address from your PC terminal on a phone and enter the PIN.</p>}
              {devices.map((d) => (
                <div key={d.id} className={d.approved ? 'row device' : 'row device asking'}>
                  <DevicePicture name={d.device} />
                  <strong>{d.device}<small>{d.approved ? 'Connected' : 'Wants to connect'}</small></strong>
                  {!d.approved && <button className="primary" onClick={() => answer(d.id, true)}>Accept</button>}
                  <button onClick={() => answer(d.id, false)}>{d.approved ? 'Remove' : 'Reject'}</button>
                </div>
              ))}
            </aside>
          )}
        </div>
      )}
      <p role="status" className="note">{message}</p>
    </div>
  );
}
