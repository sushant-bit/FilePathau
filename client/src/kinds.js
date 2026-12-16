const KINDS = {
  photo: ['🖼️', 'jpg jpeg png gif webp heic heif'],
  video: ['🎬', 'mp4 mov mkv webm avi 3gp'],
  music: ['🎵', 'mp3 wav m4a aac flac ogg'],
  PDF: ['📕', 'pdf'],
  document: ['📝', 'doc docx xls xlsx ppt pptx txt csv md'],
  app: ['📦', 'apk exe msi dmg'],
  archive: ['🗜️', 'zip rar 7z tar gz'],
};

export function kindOf(name) {
  const ext = name.split('.').pop().toLowerCase();
  return Object.keys(KINDS).find((kind) => KINDS[kind][1].split(' ').includes(ext)) ?? 'file';
}

export const iconOf = (kind) => KINDS[kind]?.[0] ?? '📄';

// "photo", "3 photos" or "2 photos and 1 video"
export function summarize(kinds) {
  const counts = new Map();
  for (const kind of kinds) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  if (!counts.size) return 'a file';
  return [...counts].map(([kind, n]) => (n === 1 ? `a ${kind}` : `${n} ${kind}s`)).join(' and ');
}
