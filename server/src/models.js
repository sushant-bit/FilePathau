import fs from 'node:fs';

// Google's public list that turns model codes (CPH2449) into names people know.
const URL_LIST = 'https://storage.googleapis.com/play_public/supported_devices.csv';

export function parseModels(text) {
  const names = new Map();
  for (const line of text.split(/\r?\n/).slice(1)) {
    // columns: brand, marketing name, device, model
    const cells = line.match(/("[^"]*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, '').replace(/^"|"$/g, ''));
    const [brand, name, , model] = cells ?? [];
    if (!name || !model) continue;
    names.set(model.toLowerCase(), name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`);
  }
  return names;
}

// Downloads the list once; without internet the app still works and shows model codes.
export async function loadModels(file) {
  try {
    if (!fs.existsSync(file)) {
      const res = await fetch(URL_LIST, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new Error(`status ${res.status}`);
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    }
    return parseModels(new TextDecoder('utf-16le').decode(fs.readFileSync(file)));
  } catch {
    console.log('Phone name list not available, so model codes will be shown.');
    return new Map();
  }
}
