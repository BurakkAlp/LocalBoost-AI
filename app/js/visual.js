// Builds a branded square post image (SVG) from the brand colours and the generated headline.
// It can be downloaded as a 1080×1080 PNG.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICONS = {
  cup: `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-120 -40 L-100 210 Q-98 240 -68 240 L68 240 Q98 240 100 210 L120 -40 Z" fill="CREAM" stroke="ACCENT" stroke-width="10"/>
      <path d="M-112 40 L112 40 L104 150 L-104 150 Z" fill="ACCENT" opacity=".85"/>
      <rect x="-70" y="-10" width="48" height="40" rx="8" fill="#fff" opacity=".55" transform="rotate(-12 -46 10)"/>
      <rect x="10" y="0" width="44" height="38" rx="8" fill="#fff" opacity=".45" transform="rotate(14 32 19)"/>
      <path d="M20 -40 L60 -160" stroke="CREAM" stroke-width="14"/></g>`,
  fork: `<g fill="none" stroke="CREAM" stroke-width="16" stroke-linecap="round"><path d="M-60 -140 V0 M-90 -140 V-60 Q-90 -20 -60 -20 Q-30 -20 -30 -60 V-140 M-60 -20 V230"/><path d="M70 230 V-140 Q130 -100 120 10 L70 20"/></g>`,
  scissors: `<g fill="none" stroke="CREAM" stroke-width="16" stroke-linecap="round"><circle cx="-60" cy="170" r="50"/><circle cx="60" cy="170" r="50"/><path d="M-30 130 L80 -150 M30 130 L-80 -150"/></g>`,
  dumbbell: `<g fill="CREAM"><rect x="-150" y="20" width="40" height="160" rx="12"/><rect x="110" y="20" width="40" height="160" rx="12"/><rect x="-190" y="50" width="34" height="100" rx="10"/><rect x="156" y="50" width="34" height="100" rx="10"/><rect x="-110" y="88" width="220" height="24" rx="8"/></g>`,
  bag: `<g fill="none" stroke="CREAM" stroke-width="14" stroke-linejoin="round"><path d="M-130 -20 H130 L110 230 H-110 Z" fill="CREAM" fill-opacity=".15"/><path d="M-60 -20 V-70 Q-60 -130 0 -130 Q60 -130 60 -70 V-20"/></g>`,
  spark: `<g fill="CREAM"><path d="M0 -150 L30 -30 L150 0 L30 30 L0 150 L-30 30 L-150 0 L-30 -30 Z"/></g>`
};

export function postSVG({ businessName, headline, subline, colors, icon }, size = 1080) {
  const [c1, c2, c3] = (colors && colors.length >= 3) ? colors : ['#1B5E3A', '#F7F3E8', '#8B5E3C'];
  const head = String(headline || '').slice(0, 26);
  const sub = String(subline || '').slice(0, 34);
  const headSize = head.length > 16 ? 96 : 124;
  const subSize = sub.length > 24 ? 40 : 50;
  const iconSvg = (ICONS[icon] || ICONS.spark).replace(/CREAM/g, c2).replace(/ACCENT/g, c3);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="${size}" height="${size}">
  <defs>
    <radialGradient id="g" cx="30%" cy="20%" r="90%"><stop offset="0" stop-color="${c1}" stop-opacity=".78"/><stop offset="1" stop-color="${c1}"/></radialGradient>
  </defs>
  <rect width="1080" height="1080" fill="url(#g)"/>
  <circle cx="930" cy="160" r="220" fill="${c2}" opacity=".07"/>
  <circle cx="120" cy="980" r="260" fill="${c3}" opacity=".25"/>
  <path d="M0 900 Q300 820 560 900 T1080 860 V1080 H0 Z" fill="${c3}" opacity=".55"/>
  <text x="540" y="138" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="40" fill="${c2}" letter-spacing="2">${esc(businessName)}</text>
  <text x="540" y="282" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="700" font-size="${headSize}" fill="${c2}">${esc(head)}</text>
  <rect x="${540 - Math.min(460, sub.length * subSize * 0.29 + 70)}" y="336" width="${2 * Math.min(460, sub.length * subSize * 0.29 + 70)}" height="${subSize + 46}" rx="${(subSize + 46) / 2}" fill="${c2}"/>
  <text x="540" y="${336 + (subSize + 46) / 2 + subSize * 0.35}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${subSize}" fill="${c1}" font-weight="700">${esc(sub)}</text>
  <g transform="translate(540 600) scale(1.05)">${iconSvg}</g>
</svg>`;
}

export function downloadPNG(svgString, filename = 'localboost-post.png') {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svgString], { type: 'image/svg+xml' }));
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
    c.getContext('2d').drawImage(img, 0, 0, 1080, 1080);
    URL.revokeObjectURL(url);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = filename; a.click();
  };
  img.src = url;
}
