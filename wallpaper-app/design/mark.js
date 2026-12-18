// Shared SVG pieces for the Vivid Walls brand mark: a phone-shaped card holding a vivid wallpaper.
// cx, cy: centre of the card; w, h: card size (1024-unit canvas).
exports.defs = `
  <linearGradient id="sky" x1="0" y1="0" x2="0.35" y2="1">
    <stop offset="0" stop-color="#7C5CFF"/>
    <stop offset="0.55" stop-color="#FF4F9A"/>
    <stop offset="1" stop-color="#FFB347"/>
  </linearGradient>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#241056"/>
    <stop offset="1" stop-color="#07070A"/>
  </linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#8F6BFF" stop-opacity="0.55"/>
    <stop offset="1" stop-color="#8F6BFF" stop-opacity="0"/>
  </radialGradient>`;

exports.card = ({ cx = 512, cy = 512, w = 420, h = 700, id = 'c' } = {}) => {
  const x = cx - w / 2, y = cy - h / 2, r = w * 0.17;
  const s = w / 420; // scale for inner details
  return `
  <clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
  <g clip-path="url(#${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#sky)"/>
    <circle cx="${cx + 40 * s}" cy="${y + h * 0.43}" r="${92 * s}" fill="#FFF3D6" fill-opacity="0.92"/>
    <path d="M${x} ${y + h * 0.78} L${x + w * 0.3} ${y + h * 0.56} L${x + w * 0.52} ${y + h * 0.7} L${x + w * 0.76} ${y + h * 0.5} L${x + w} ${y + h * 0.68} V${y + h} H${x} Z" fill="#3B145F" fill-opacity="0.85"/>
    <path d="M${x} ${y + h * 0.88} L${x + w * 0.38} ${y + h * 0.72} L${x + w * 0.66} ${y + h * 0.84} L${x + w} ${y + h * 0.74} V${y + h} H${x} Z" fill="#1A0A33"/>
    <rect x="${cx - 44 * s}" y="${y + 26 * s}" width="${88 * s}" height="${22 * s}" rx="${11 * s}" fill="#07070A" fill-opacity="0.75"/>
  </g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="${6 * s}"/>`;
};

// Solid silhouette (for Android themed/monochrome icons): card with the mountains cut out.
exports.silhouette = ({ cx = 512, cy = 512, w = 420, h = 700 } = {}) => {
  const x = cx - w / 2, y = cy - h / 2, r = w * 0.17;
  return `
  <mask id="m"><rect width="1024" height="1024" fill="#fff"/>
    <path d="M${x - 20} ${y + h * 0.78} L${x + w * 0.3} ${y + h * 0.56} L${x + w * 0.52} ${y + h * 0.7} L${x + w * 0.76} ${y + h * 0.5} L${x + w + 20} ${y + h * 0.68} V${y + h + 20} H${x - 20} Z" fill="#000"/>
    <circle cx="${cx + 40 * (w / 420)}" cy="${y + h * 0.43}" r="${92 * (w / 420)}" fill="#000"/>
  </mask>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" mask="url(#m)"/>`;
};
