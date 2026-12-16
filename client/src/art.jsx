const PATHS = {
  logo: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  overview: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  send: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  files: 'M3 6h6l2 2h10v11H3z',
  devices: 'M3 5h13v10H3zM7 19h5M17 9h4v10h-4z',
  get: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  bin: 'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13',
  exit: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l4 2',
};

export function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

// Isometric block that the PC sits on.
export function Hub() {
  return (
    <svg className="hub" viewBox="0 0 120 80" aria-hidden="true">
      <path className="top" d="M60 6 112 30 60 54 8 30z" />
      <path className="left" d="M8 30 60 54v20L8 50z" />
      <path className="right" d="M112 30 60 54v20l52-24z" />
    </svg>
  );
}
