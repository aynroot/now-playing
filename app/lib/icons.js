// Static SVG glyphs (Spotify-style: solid, rounded). Safe to use with innerHTML: no user data inside.
const svg = (inner, flip = false) =>
  `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"${flip ? ' style="transform:scaleX(-1)"' : ""}>${inner}</svg>`;

const SKIP = '<path d="M6 6.2v11.6a1 1 0 0 0 1.55.83l8.4-5.8a1 1 0 0 0 0-1.66l-8.4-5.8A1 1 0 0 0 6 6.2z"/><rect x="17" y="5" width="2.4" height="14" rx="1.1"/>';

export const ICON = {
  play: svg('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>'),
  pause: svg('<rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/>'),
  next: svg(SKIP),
  prev: svg(SKIP, true),
  add: svg('<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.8v8.4M7.8 12h8.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  added: svg('<circle cx="12" cy="12" r="10.1"/><path d="M7.6 12.4l3 3 5.8-6.2" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
};
