// Inboks' own illustrated pictures, used when a story has no photo of its own.
// Three designs per topic; each story always gets the same one (picked from its id).
import { CATEGORY } from './config.js';

export const ART_VARIANTS = 3;
export const artPath = (s) => `/art/${CATEGORY[s.category] ? s.category : 'governance'}-${(Number(s.id) || 0) % ART_VARIANTS}.svg`;

const W = '#FFFFFF';
const T = 'rgba(255,255,255,.24)';
const D = 'rgba(0,0,0,.18)';
const A = '#2BB3A8';   // brand teal
const Y = '#FDBA2C';   // amber
const R = '#E5484D';   // red

// Skyline along the bottom, different for each design
function skyline(seed) {
  let x = -10, out = '', n = seed * 7 + 3;
  const rnd = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
  while (x < 1210) {
    const w = 60 + Math.round(rnd() * 90), h = 70 + Math.round(rnd() * 190);
    out += `<rect x="${x}" y="${675 - h}" width="${w}" height="${h}" fill="${D}"/>`;
    for (let wy = 675 - h + 18; wy < 660; wy += 30) for (let wx = x + 12; wx < x + w - 14; wx += 22) {
      if (rnd() > 0.55) out += `<rect x="${wx}" y="${wy}" width="9" height="12" fill="rgba(255,255,255,.10)"/>`;
    }
    x += w + 4 + Math.round(rnd() * 18);
  }
  return out;
}

const check = (x, y, s = 1, c = A) => `<path d="M${x} ${y}l${14 * s} ${14 * s} ${28 * s}-${30 * s}" fill="none" stroke="${c}" stroke-width="${10 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
const tower = (x, y, w, h, fill = W, win = '#D7DEE8') => {
  let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}"/>`;
  for (let r = y + 22; r < y + h - 30; r += 34) for (let c = x + 18; c < x + w - 24; c += 34) o += `<rect x="${c}" y="${r}" width="18" height="20" rx="3" fill="${win}"/>`;
  return o;
};

const MOTIFS = {
  governance: [
    // gavel and sound block
    `<rect x="690" y="470" width="320" height="56" rx="16" fill="${W}"/><rect x="720" y="446" width="260" height="30" rx="12" fill="${T}"/>
     <g transform="translate(850 300) rotate(-35)"><rect x="-10" y="-22" width="300" height="44" rx="22" fill="${W}"/>
     <rect x="-170" y="-90" width="170" height="180" rx="30" fill="${W}"/><rect x="-196" y="-104" width="38" height="208" rx="16" fill="${A}"/><rect x="-12" y="-104" width="38" height="208" rx="16" fill="${A}"/></g>`,
    // board meeting around a table
    `<ellipse cx="840" cy="360" rx="250" ry="110" fill="${W}"/><ellipse cx="840" cy="350" rx="210" ry="80" fill="${T}"/>
     ${[[600, 300], [700, 220], [840, 200], [980, 220], [1080, 300], [840, 500]].map(([x, y]) => `<circle cx="${x}" cy="${y - 40}" r="34" fill="${W}"/><rect x="${x - 46}" y="${y - 4}" width="92" height="56" rx="28" fill="${W}"/>`).join('')}
     <rect x="790" y="320" width="100" height="70" rx="8" fill="${A}"/><rect x="805" y="336" width="70" height="8" rx="4" fill="${W}"/><rect x="805" y="354" width="50" height="8" rx="4" fill="${W}"/>`,
    // declaration document with seal
    `<rect x="680" y="110" width="320" height="420" rx="18" fill="${W}"/>
     ${[170, 210, 250, 290, 330].map((y, i) => `<rect x="720" y="${y}" width="${i % 2 ? 200 : 240}" height="14" rx="7" fill="#D7DEE8"/>`).join('')}
     <path d="M920 420l-26 120 46-30 46 30-26-120z" fill="${A}"/><circle cx="940" cy="430" r="62" fill="${A}"/><circle cx="940" cy="430" r="40" fill="none" stroke="${W}" stroke-width="8"/>
     <rect x="720" y="460" width="140" height="10" rx="5" fill="#9AA6B8"/>`,
  ],
  regulation: [
    // clipboard checklist
    `<rect x="680" y="100" width="330" height="440" rx="26" fill="${W}"/><rect x="780" y="80" width="130" height="56" rx="16" fill="${A}"/>
     ${[190, 300, 410].map((y) => `<rect x="720" y="${y}" width="58" height="58" rx="12" fill="none" stroke="#C9D2DE" stroke-width="6"/>${check(728, y + 26, 1)}<rect x="800" y="${y + 14}" width="170" height="14" rx="7" fill="#D7DEE8"/><rect x="800" y="${y + 38}" width="110" height="12" rx="6" fill="#E6EBF2"/>`).join('')}`,
    // licence card with photo and ribbon
    `<rect x="620" y="170" width="460" height="290" rx="26" fill="${W}"/><rect x="620" y="170" width="460" height="64" rx="26" fill="${A}"/><rect x="620" y="206" width="460" height="28" fill="${A}"/>
     <rect x="660" y="270" width="130" height="150" rx="14" fill="#E6EBF2"/><circle cx="725" cy="325" r="30" fill="#9AA6B8"/><rect x="685" y="365" width="80" height="40" rx="20" fill="#9AA6B8"/>
     ${[285, 325, 365].map((y, i) => `<rect x="820" y="${y}" width="${[200, 150, 180][i]}" height="16" rx="8" fill="#D7DEE8"/>`).join('')}
     <circle cx="1010" cy="420" r="44" fill="${Y}"/><path d="M990 450l-12 70 32-18 32 18-12-70z" fill="${Y}"/>${check(992, 420, 0.8, W)}`,
    // shield over a building
    `<path d="M840 90l210 80v150c0 140-96 220-210 260-114-40-210-120-210-260V170z" fill="${W}"/>
     <path d="M840 140l160 60v120c0 110-74 172-160 204-86-32-160-94-160-204V200z" fill="${A}"/>
     ${tower(785, 230, 110, 230, W, A)}`,
  ],
  building: [
    // wrench and gear
    `<g transform="translate(860 320)"><circle r="150" fill="${W}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-28" y="-196" width="56" height="70" rx="10" fill="${W}" transform="rotate(${i * 45})"/>`).join('')}<circle r="64" fill="${A}"/></g>
     <g transform="translate(700 470) rotate(-45)"><rect x="-20" y="-200" width="40" height="230" rx="20" fill="${Y}"/><path d="M-60-250a60 60 0 1 0 120 0l-30 0 0 40-60 0 0-40z" fill="${Y}"/></g>`,
    // facade under inspection with magnifier
    `${tower(640, 120, 300, 440)}
     <circle cx="960" cy="330" r="110" fill="none" stroke="${W}" stroke-width="26"/><circle cx="960" cy="330" r="96" fill="rgba(43,179,168,.35)"/>
     <rect x="1030" y="410" width="40" height="150" rx="20" fill="${W}" transform="rotate(-40 1050 420)"/>`,
    // heat pump outdoor unit
    `<rect x="620" y="170" width="460" height="330" rx="28" fill="${W}"/><circle cx="780" cy="335" r="120" fill="#E6EBF2"/>
     ${[0, 120, 240].map((r) => `<path d="M780 335c10-60 70-90 100-70-20 30-60 60-100 70z" fill="${A}" transform="rotate(${r} 780 335)"/>`).join('')}<circle cx="780" cy="335" r="20" fill="#9AA6B8"/>
     ${[230, 270, 310, 350, 390, 430].map((y) => `<rect x="940" y="${y}" width="100" height="14" rx="7" fill="#D7DEE8"/>`).join('')}
     <rect x="660" y="500" width="60" height="40" rx="8" fill="${T}"/><rect x="980" y="500" width="60" height="40" rx="8" fill="${T}"/>`,
  ],
  fire: [
    // extinguisher
    `<rect x="760" y="210" width="170" height="350" rx="70" fill="${W}"/><rect x="760" y="320" width="170" height="90" fill="${R}"/>
     <rect x="810" y="150" width="70" height="70" rx="12" fill="${W}"/><path d="M880 170h80l40 30" fill="none" stroke="${W}" stroke-width="22" stroke-linecap="round"/>
     <path d="M800 220c-80 0-110 60-110 140v120" fill="none" stroke="${W}" stroke-width="22" stroke-linecap="round"/><rect x="826" y="350" width="38" height="30" rx="6" fill="${W}"/>`,
    // smoke alarm with sound waves
    `<circle cx="840" cy="320" r="170" fill="${W}"/><circle cx="840" cy="320" r="120" fill="#EEF1F5"/>
     ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${790 + (i % 3) * 40}" y="${290 + Math.floor(i / 3) * 40}" width="20" height="20" rx="10" fill="#C9D2DE"/>`).join('')}<circle cx="910" cy="250" r="14" fill="${R}"/>
     <path d="M1060 210a200 200 0 0 1 0 220M1110 170a260 260 0 0 1 0 300" fill="none" stroke="${W}" stroke-width="18" stroke-linecap="round"/>
     <path d="M620 210a200 200 0 0 0 0 220M570 170a260 260 0 0 0 0 300" fill="none" stroke="${W}" stroke-width="18" stroke-linecap="round"/>`,
    // sprinkler head with water
    `<rect x="620" y="90" width="440" height="40" rx="12" fill="${W}"/><rect x="810" y="130" width="60" height="70" fill="${W}"/>
     <path d="M780 200h120l-20 60h-80z" fill="${W}"/><rect x="800" y="270" width="80" height="18" rx="9" fill="${R}"/><path d="M760 300h160" stroke="${W}" stroke-width="16" stroke-linecap="round"/>
     ${[[700, 380], [780, 420], [840, 450], [900, 420], [980, 380], [650, 470], [740, 510], [840, 540], [940, 510], [1030, 470]].map(([x, y]) => `<path d="M${x} ${y - 34}c16 22 22 32 22 42a22 22 0 0 1-44 0c0-10 6-20 22-42z" fill="${W}" opacity=".9"/>`).join('')}`,
  ],
  ev: [
    // charging pedestal with cable
    `<rect x="700" y="130" width="200" height="400" rx="30" fill="${W}"/><rect x="730" y="170" width="140" height="110" rx="14" fill="#E6EBF2"/>
     <path d="M808 190l-36 52h30l-12 40 40-56h-30z" fill="${A}"/><rect x="760" y="530" width="80" height="30" rx="8" fill="${T}"/>
     <path d="M900 380c120 0 150 60 150 120v40" fill="none" stroke="${W}" stroke-width="24" stroke-linecap="round"/><rect x="1020" y="530" width="60" height="80" rx="14" fill="${W}"/>`,
    // car with plug
    `<path d="M600 430l40-110c10-26 30-40 60-40h240c30 0 52 14 66 40l54 110z" fill="${W}"/><rect x="580" y="420" width="500" height="100" rx="30" fill="${W}"/>
     <path d="M680 330h120v80H650zM830 330h110l40 80H830z" fill="#E6EBF2"/><circle cx="680" cy="530" r="48" fill="#0F1A2A"/><circle cx="680" cy="530" r="20" fill="#9AA6B8"/><circle cx="980" cy="530" r="48" fill="#0F1A2A"/><circle cx="980" cy="530" r="20" fill="#9AA6B8"/>
     <path d="M1080 450c60 0 60-140 0-180" fill="none" stroke="${Y}" stroke-width="16" stroke-linecap="round"/><rect x="1050" y="210" width="60" height="70" rx="12" fill="${Y}"/>`,
    // big plug with lightning
    `<rect x="750" y="90" width="26" height="90" rx="10" fill="${W}"/><rect x="904" y="90" width="26" height="90" rx="10" fill="${W}"/>
     <path d="M690 170h300v120c0 90-60 150-150 150s-150-60-150-150z" fill="${W}"/><rect x="810" y="430" width="60" height="140" rx="20" fill="${W}"/>
     <path d="M855 210l-70 110h55l-25 90 80-120h-55z" fill="${A}"/>`,
  ],
  development: [
    // tower crane over a rising building
    `<rect x="700" y="90" width="26" height="480" fill="${W}"/><rect x="560" y="90" width="520" height="24" fill="${W}"/><path d="M713 40l-150 60h300z" fill="${T}"/>
     <path d="M1000 114v120" stroke="${W}" stroke-width="6"/><rect x="970" y="234" width="60" height="44" rx="6" fill="${Y}"/>
     ${tower(800, 330, 230, 250)}<rect x="800" y="300" width="230" height="30" fill="${Y}"/>`,
    // blueprint and pencil
    `<rect x="610" y="120" width="480" height="380" rx="16" fill="${W}"/><rect x="640" y="150" width="420" height="320" rx="6" fill="#1D4F91"/>
     <path d="M680 190h200v120h140v120H680z" fill="none" stroke="${W}" stroke-width="6"/><path d="M680 310h200M780 190v240M880 370h140" stroke="rgba(255,255,255,.6)" stroke-width="4" stroke-dasharray="12 10"/>
     <g transform="translate(1000 520) rotate(-45)"><rect x="-18" y="-220" width="36" height="200" fill="${Y}"/><path d="M-18-20h36l-18 40z" fill="#F3D3A0"/></g>`,
    // hard hat
    `<path d="M640 420c0-150 90-240 200-240s200 90 200 240z" fill="${Y}"/><rect x="600" y="410" width="480" height="50" rx="25" fill="${Y}"/>
     <rect x="810" y="170" width="60" height="250" rx="20" fill="#F7C95A"/><rect x="600" y="440" width="480" height="20" rx="10" fill="rgba(0,0,0,.12)"/>`,
  ],
  'real-estate': [
    // rising bar chart with trend line
    `<rect x="620" y="530" width="480" height="10" rx="5" fill="${W}"/>
     ${[[650, 380], [750, 300], [850, 340], [950, 230], [1050, 160]].map(([x, y]) => `<rect x="${x - 6}" y="${y}" width="72" height="${530 - y}" rx="10" fill="${W}"/>`).join('')}
     <path d="M640 340l110-90 100 40 110-120 110-80" fill="none" stroke="${Y}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M1090 70l20 70-70-10z" fill="${Y}"/>`,
    // key with tag
    `<circle cx="760" cy="300" r="120" fill="${W}"/><circle cx="760" cy="300" r="50" fill="#4C1D95"/><rect x="860" y="280" width="250" height="40" rx="12" fill="${W}"/>
     <rect x="1040" y="310" width="30" height="60" rx="6" fill="${W}"/><rect x="990" y="310" width="30" height="44" rx="6" fill="${W}"/>
     <path d="M700 400l-40 120 140 40 40-120z" fill="${Y}"/><circle cx="760" cy="440" r="12" fill="#4C1D95"/><path d="M760 420l0-40" stroke="${W}" stroke-width="6"/>`,
    // condo tower with price tag
    `${tower(660, 110, 230, 460)}
     <path d="M930 260h150a20 20 0 0 1 20 20v140a20 20 0 0 1-20 20H930l-70-90z" fill="${Y}"/><circle cx="915" cy="350" r="14" fill="#4C1D95"/>
     <rect x="960" y="320" width="100" height="16" rx="8" fill="${W}"/><rect x="960" y="352" width="70" height="16" rx="8" fill="${W}"/>`,
  ],
  insurance: [
    // umbrella over a building in the rain
    `<path d="M620 300a220 200 0 0 1 440 0c-36-24-72-24-110 0-36-24-74-24-110 0-36-24-74-24-110 0-36-24-74-24-110 0z" fill="${W}"/>
     <rect x="836" y="100" width="8" height="40" fill="${W}"/>${tower(770, 340, 140, 230)}
     ${[[600, 140], [1080, 160], [560, 380], [1110, 400], [640, 520], [1050, 540]].map(([x, y]) => `<rect x="${x}" y="${y}" width="8" height="40" rx="4" fill="${T}" transform="rotate(15 ${x} ${y})"/>`).join('')}`,
    // shield with check
    `<path d="M840 100l220 80v140c0 150-100 230-220 270-120-40-220-120-220-270V180z" fill="${W}"/>${check(760, 340, 2.4)}`,
    // water drop over a building
    `${tower(640, 260, 200, 310)}${tower(860, 330, 150, 240, T, 'rgba(255,255,255,.18)')}
     <path d="M960 80c70 100 110 160 110 210a110 110 0 0 1-220 0c0-50 40-110 110-210z" fill="${W}"/><path d="M915 300a50 50 0 0 0 50 50" fill="none" stroke="${A}" stroke-width="12" stroke-linecap="round"/>`,
  ],
  video: [
    `<rect x="620" y="140" width="440" height="300" rx="28" fill="${W}"/><path d="M800 220v140l120-70z" fill="${A}"/><rect x="760" y="470" width="160" height="20" rx="10" fill="${W}"/>`,
    `<circle cx="840" cy="300" r="170" fill="${W}"/><path d="M800 220v160l130-80z" fill="${A}"/>`,
    `<rect x="760" y="120" width="160" height="260" rx="80" fill="${W}"/><path d="M700 300a140 140 0 0 0 280 0" fill="none" stroke="${W}" stroke-width="22"/><rect x="826" y="440" width="28" height="90" fill="${W}"/><rect x="760" y="520" width="160" height="22" rx="11" fill="${W}"/>`,
  ],
};

export function artSvg(slug, n) {
  const c = CATEGORY[slug];
  const list = MOTIFS[slug];
  if (!c || !list) return null;
  const v = ((Number(n) || 0) % ART_VARIANTS + ART_VARIANTS) % ART_VARIANTS;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
<defs><radialGradient id="g" cx="70%" cy="40%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="675" fill="${c.color}"/><rect width="1200" height="675" fill="url(#g)"/>
${skyline(v + slug.length)}
${list[v]}
</svg>`;
}
