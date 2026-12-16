import fs from 'node:fs';
import path from 'node:path';

const KINDS = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android phone'],
  [/Windows/, 'Windows PC'],
  [/Macintosh/, 'Mac'],
  [/Linux/, 'Linux PC'],
];

export function describeDevice(userAgent = '', model = '', names = new Map()) {
  const kind = KINDS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? 'Unknown device';
  const clean = model.replace(/[^\w +()-]/g, '').slice(0, 40);
  return names.get(clean.toLowerCase()) ?? (clean || kind);
}

// Model codes that give away the brand. Unlisted models can use a picture named after the code.
const BRANDS = [
  [/oneplus|^(in|le|ne|kb|hd|gm)\d{4}/, 'oneplus'],
  [/^sm-/, 'samsung'],
  [/pixel/, 'pixel'],
];

// "LENOVO 82H8 (.5)" tries lenovo-82h8, then lenovo.
export function findPicture(folder, label) {
  const name = label.replace(/\(\.\d+\)$/, '').trim().toLowerCase();
  const slug = name.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const brand = BRANDS.find(([pattern]) => pattern.test(name))?.[1];
  const keys = [slug, brand, slug.split('-')[0]].filter(Boolean);
  for (const key of keys) {
    for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
      const file = path.join(folder, `${key}.${ext}`);
      if (fs.existsSync(file)) return file;
    }
  }
  return null;
}
