// Hand-made zine artwork: crayon filters, doodle sprite and the illustrations.
// Everything is generated at build time from a fixed seed, so output is stable.

const INK = "#141413";
const PAPER = "#fbf9f4";
const NOSE = "#d96457";
const BEAN = "#f3c6be";

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r1 = (n) => Math.round(n * 10) / 10;

// Crayon scribble: overlapping, slightly slanted strokes between top(x) and bottom(x).
function scribble({ seed, x0, x1, top, bottom, step = 2.8, slant = 3, pieces = 3 }) {
  const rand = rng(seed);
  let d = "";
  for (let x = x0; x <= x1; x += step * (0.7 + rand() * 0.6)) {
    const t = top(x) + (rand() - 0.5) * 10;
    const b = bottom(x) + (rand() - 0.5) * 6;
    const span = b - t;
    for (let i = 0; i < pieces; i++) {
      const s = t + span * (i / pieces) - rand() * 12;
      const e = t + span * ((i + 1) / pieces) + rand() * 12;
      const dx = (rand() - 0.5) * slant * 2;
      d += `M${r1(x + dx)} ${r1(Math.max(s, t))}L${r1(x - dx + (rand() - 0.5) * 2)} ${r1(Math.min(e, b))}`;
    }
  }
  return d;
}

// Shared filters and doodles, referenced with url(#…) and <use href="#…">.
export const sprite = `<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    <filter id="crayon" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="4" xChannelSelector="R" yChannelSelector="G" result="wobbled"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.7 0.09" numOctaves="2" seed="2" result="grain"/>
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4.2 0 0 0 -1.2" result="mask"/>
      <feComposite in="wobbled" in2="mask" operator="in"/>
    </filter>
    <filter id="wobble" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="2.6" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="xerox" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="11" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="14" xChannelSelector="R" yChannelSelector="G" result="bent"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="5" result="grain"/>
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.4 0 0 0 -1.15" result="mask"/>
      <feComposite in="bent" in2="mask" operator="in"/>
    </filter>
  </defs>
  <symbol id="d-star" viewBox="0 0 40 40"><path d="M20 3.5 L24.8 15.2 L36.6 15.6 L27.3 23.4 L30.9 35.6 L20.2 28.4 L9.3 35.9 L13.1 23.2 L3.8 15.9 L15.6 14.8 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></symbol>
  <symbol id="d-sparkle" viewBox="0 0 40 40"><path d="M20 3 C21 15 25 19 37 20 C25 21.5 21 25 20 37 C19 25 15 21.5 3 20 C15 19 19 15 20 3 Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></symbol>
  <symbol id="d-heart" viewBox="0 0 40 40"><path d="M20 34 C8 25.5 2.8 18 6 11 C9.2 4.6 17.4 5.8 20 13.2 C22.8 5.6 31.2 4.8 34.2 11.2 C37.2 18.4 31.6 25.6 20 34 Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></symbol>
  <symbol id="d-spiral" viewBox="0 0 40 40"><path d="M20 20.5 C19.6 18 23.2 17.6 23.4 20.4 C23.6 23.6 18.2 24.4 17 20.6 C15.6 15.6 22.6 13 26.2 17.8 C29.8 23.2 24 29.4 17.2 27.6 C9.6 25.4 10.6 13.4 18.2 10.2 C26.6 7 33.8 13.6 32.8 22.2 C31.8 31.2 21.4 35.6 12.6 31.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></symbol>
  <symbol id="d-squiggle" viewBox="0 0 40 40"><path d="M3 22 C7.6 11.6 12.8 12 15.8 20 C18.8 28 24 28.4 27 20.4 C30 12.4 35.2 12 38 18.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></symbol>
  <symbol id="d-arrow" viewBox="0 0 40 40"><path d="M4 31 C10 15 22 9.6 34.4 12 M27 5.6 L35 12 L28.4 18.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="d-asterisk" viewBox="0 0 40 40"><path d="M20 5 L20.6 35 M7 12 L33 28.4 M33.4 11.6 L6.6 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></symbol>
</svg>`;

export const doodle = (name, cls = "") =>
  `<svg class="doodle ${cls}" aria-hidden="true" focusable="false"><use href="#d-${name}"/></svg>`;

export const brandCat = `<svg class="brand-mark" viewBox="0 0 46 46" aria-hidden="true">
  <g filter="url(#wobble)">
    <path d="M9 18 L6 5 L18 11 C21 10 25 10 28 11 L40 5 L37 18 C40 22 40 28 37 33 C34 39 29 41 23 41 C16 41 11 38 8 33 C6 28 6 22 9 18 Z" fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M11 15 L10 9 L16 12.5 Z" fill="${BEAN}"/>
    <path d="M35 15 L36 9 L30 12.5 Z" fill="${BEAN}"/>
    <path d="M14 28 C14 23.5 18.5 22 23 20.5 C27.5 22 32 23.5 32 28 C32 34.5 28 39.5 23 39.5 C18 39.5 14 34.5 14 28 Z" fill="${PAPER}"/>
    <circle cx="16" cy="22" r="3.6" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>
    <circle cx="30" cy="21.5" r="3.9" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>
    <circle cx="16.5" cy="22.2" r="1.9" fill="${INK}"/>
    <circle cx="29.4" cy="21.3" r="2.1" fill="${INK}"/>
    <path d="M20.5 27 L25.5 27 L23 29.6 Z" fill="${NOSE}"/>
    <path d="M12 28 L3 26.5 M12 31 L4 32.5 M34 28 L43 26.5 M34 31 L42 32.5" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
  </g>
</svg>`;

// The cover drawing: Panda in wax crayon, after the pigeon zine's scribbled cover.
const catOutline = "M108 112 L112 48 L140 78 C152 74 170 74 182 78 L212 44 L214 110 C222 126 220 146 208 160 C226 180 236 220 236 262 C236 290 230 304 224 312 L96 312 C90 304 84 288 84 262 C84 220 94 182 112 160 C100 146 98 126 108 112 Z";
const bib = "M160 96 C172 106 194 114 194 136 C194 150 186 158 180 166 C196 190 202 240 196 312 L124 312 C118 240 124 190 140 166 C134 158 126 150 126 136 C126 114 148 106 160 96 Z";
const fur = scribble({ seed: 21, x0: 82, x1: 240, top: () => 40, bottom: () => 316, step: 2.4, slant: 2.5, pieces: 4 });
const bush = scribble({
  seed: 5, x0: 58, x1: 304, step: 2.6, slant: 6, pieces: 3,
  top: (x) => 214 - 168 * Math.sin(((x - 58) / 246) * Math.PI) ** 0.55 + 18 * Math.sin(x / 6) + 12 * Math.cos(x / 2.7),
  bottom: () => 314,
});
const tail = scribble({ seed: 9, x0: 222, x1: 284, step: 2.2, slant: 3, pieces: 2, top: (x) => 248 + Math.abs(x - 262) * 0.9, bottom: (x) => 312 - Math.max(0, x - 270) * 1.5 });

export const crayonPanda = `<svg class="crayon-panda" viewBox="0 0 320 372" role="img" aria-labelledby="panda-art-title">
  <title id="panda-art-title">Crayon drawing of Panda, a tuxedo cat, sitting on a pavement next to a knocked-over mug</title>
  <defs><clipPath id="cat-clip"><path d="${catOutline}"/></clipPath></defs>
  <g filter="url(#crayon)" stroke="${INK}" stroke-linecap="round" fill="none">
    <path d="${bush}" stroke-width="3"/>
    <path d="${catOutline}" fill="${PAPER}" stroke="${PAPER}" stroke-width="14"/>
    <path d="${tail}" stroke-width="3"/>
    <g clip-path="url(#cat-clip)"><path d="${fur}" stroke-width="3.3"/></g>
    <path d="${bib}" fill="${PAPER}" stroke="none"/>
    <path d="${catOutline}" stroke-width="2.6"/>
    <path d="${bib}" stroke-width="2.2"/>
    <path d="M118 96 L116 62 L134 82" stroke="${PAPER}" stroke-width="2.4"/>
    <path d="M203 94 L206 58 L188 80" stroke="${PAPER}" stroke-width="2.4"/>
    <path d="M146 198 L144 212 M154 206 L153 214 M172 196 L174 210 M164 222 L165 232 M150 246 L149 256" stroke-width="2.2"/>
    <path d="M120 312 C120 294 152 294 152 312 M168 312 C168 294 200 294 200 312 M131 300 L131 310 M141 300 L141 310 M179 300 L179 310 M189 300 L189 310" stroke-width="2.2"/>
    <path d="M128 142 L62 130 M128 148 L58 152 M130 154 L66 170 M192 142 L262 128 M192 148 L266 150 M190 154 L258 168" stroke-width="1.8"/>
    <path d="M160 146 C158 152 150 154 146 150 M160 146 C162 152 170 154 174 150" stroke-width="2.2"/>
    <path d="M14 316 C80 312 180 318 306 314" stroke-width="2.8"/>
    <path d="M70 316 L52 368 M164 316 L160 368 M250 316 L272 368 M8 348 C90 346 220 350 312 346" stroke-width="2.2"/>
    <g stroke-width="1.8">
      <ellipse cx="24" cy="330" rx="5" ry="4"/><ellipse cx="44" cy="338" rx="4" ry="4.6"/><ellipse cx="90" cy="328" rx="4.6" ry="4"/><ellipse cx="118" cy="338" rx="5" ry="4.2"/><ellipse cx="140" cy="326" rx="4" ry="3.6"/><ellipse cx="192" cy="332" rx="4.6" ry="4.4"/><ellipse cx="216" cy="326" rx="4" ry="3.8"/><ellipse cx="296" cy="330" rx="4.4" ry="4"/>
      <ellipse cx="22" cy="360" rx="4.4" ry="4"/><ellipse cx="78" cy="360" rx="4" ry="4.4"/><ellipse cx="108" cy="358" rx="4.6" ry="4"/><ellipse cx="196" cy="362" rx="4.2" ry="3.8"/><ellipse cx="232" cy="358" rx="4.4" ry="4.2"/><ellipse cx="290" cy="360" rx="4" ry="4"/>
    </g>
    <path d="M250 312 L252 290 L290 288 L292 310 Z" fill="${PAPER}" stroke-width="3.2"/>
    <path d="M290 294 C302 292 304 306 291 306" stroke-width="3"/>
    <path d="M246 312 C238 318 226 316 220 324 C232 330 250 326 256 318" stroke-width="1.8"/>
  </g>
  <g filter="url(#wobble)">
    <circle cx="137" cy="118" r="12" fill="${PAPER}" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="185" cy="116" r="13" fill="${PAPER}" stroke="${INK}" stroke-width="2.4"/>
    <g class="panda-pupil">
      <circle cx="139" cy="119" r="5.6" fill="none" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="139" cy="119" r="1.8" fill="${INK}"/>
      <circle cx="183" cy="117" r="6" fill="none" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="183" cy="117" r="2" fill="${INK}"/>
    </g>
    <path d="M152 134 Q160 131 168 134 L160 144 Z" fill="${NOSE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  </g>
</svg>`;

// Xerox "photo" behind the cover strips: tangled harness cables.
export const xeroxCables = `<svg class="xerox-photo" viewBox="0 0 600 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <g filter="url(#xerox)" fill="none" stroke-linecap="round">
    <g stroke="#e9e6dd">
      <path d="M-40 90 C120 20 220 220 360 140 S560 60 660 160" stroke-width="34"/>
      <path d="M-30 300 C90 200 200 380 320 300 S520 200 640 320" stroke-width="26"/>
      <path d="M80 -20 C140 140 40 300 160 420 S300 560 260 620" stroke-width="22"/>
      <path d="M420 -30 C380 120 520 220 460 360 S360 520 430 600" stroke-width="30"/>
      <path d="M-20 450 C140 400 260 520 420 440 S600 380 660 460" stroke-width="18"/>
    </g>
    <g stroke="#141413">
      <path d="M-40 90 C120 20 220 220 360 140 S560 60 660 160" stroke-width="10"/>
      <path d="M-30 300 C90 200 200 380 320 300 S520 200 640 320" stroke-width="8"/>
      <path d="M80 -20 C140 140 40 300 160 420 S300 560 260 620" stroke-width="6"/>
      <path d="M420 -30 C380 120 520 220 460 360 S360 520 430 600" stroke-width="9"/>
    </g>
  </g>
</svg>`;

// "Table of contents" pun from the collage zine: a little table labelled contents.
export const contentsTable = `<svg class="contents-table" viewBox="0 0 96 64" aria-hidden="true" focusable="false">
  <g filter="url(#wobble)" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 22 L70 10 L90 20 L30 34 Z" fill="${PAPER}"/>
    <path d="M10 22 L10 30 L30 42 L90 28 L90 20 M30 34 L30 42"/>
    <path d="M16 30 L16 56 M30 42 L30 62 M84 30 L84 54 M70 18 L70 40"/>
  </g>
  <text x="50" y="24" text-anchor="middle" transform="rotate(-12 50 24)" font-family="Caveat, cursive" font-size="13" font-weight="700" fill="${INK}">contents</text>
</svg>`;

export const mug = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <g filter="url(#wobble)" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M44 25 H51 C55 25 57.5 28.5 57.5 33.5 C57.5 38.5 55 42 50.5 42 H44" fill="none" stroke-width="2.8"/>
    <path d="M14 21 L45 19 L44 56 L15 56 Z" fill="${PAPER}" stroke-width="2.6"/>
    <path d="M15 32 L44.5 31 L44.3 41 L15 41.5 Z" fill="${BEAN}" stroke-width="2"/>
    <path d="M22 14 C21 9 26 9 25 5 M32 14 C31 9 36 9 35 6" fill="none" stroke-width="2"/>
  </g>
</svg>`;

export const plant = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <g filter="url(#wobble)" stroke="${INK}" stroke-width="2" stroke-linejoin="round">
    <path d="M32 34 C23 31 17 22 20 14 C27 16 32 23 32 34 Z" fill="${INK}"/>
    <path d="M32 34 C41 31 47 22 44 14 C37 16 32 23 32 34 Z" fill="#2b2a28"/>
    <path d="M32 34 C28 21 31 10 33 7 C36 12 37 22 32 34 Z" fill="${INK}"/>
    <path d="M17 34 L47 33 L42 56 L21 56 Z" fill="${NOSE}" stroke-width="2.6"/>
    <path d="M14 31 L50 30 L49 36 L15 37 Z" fill="${NOSE}" stroke-width="2.4"/>
  </g>
</svg>`;

export const pencilCup = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <g filter="url(#wobble)" stroke="${INK}" stroke-linejoin="round">
    <path d="M23 30 L17 10 L23 8 L28 30" fill="${BEAN}" stroke-width="2.1"/>
    <path d="M34 30 L40 7 L45 10 L39 30" fill="${NOSE}" stroke-width="2.1"/>
    <path d="M29 12 L34 12 L34 30 L29 30 Z" fill="${INK}" stroke-width="1.8"/>
    <path d="M18 29 L46 28 L45 56 L19 56 Z" fill="${PAPER}" stroke-width="2.6"/>
    <path d="M18 39 L45.5 38" stroke-width="2.2"/>
  </g>
</svg>`;

export const pandaPaw = `<svg class="panda-paw" data-panda-paw viewBox="0 0 56 76" aria-hidden="true">
  <g filter="url(#wobble)">
    <rect x="14" y="0" width="28" height="44" fill="${INK}"/>
    <path d="M12 38 C12 28 44 28 44 38 L44 56 C44 66 36 72 28 72 C20 72 12 66 12 56 Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/>
    <ellipse cx="28" cy="58" rx="7" ry="5.5" fill="${NOSE}"/>
    <circle cx="19" cy="48" r="3.4" fill="${NOSE}"/>
    <circle cx="28" cy="44.5" r="3.4" fill="${NOSE}"/>
    <circle cx="37" cy="48" r="3.4" fill="${NOSE}"/>
  </g>
</svg>`;

export const pawPrint = `<svg class="colophon-paw" viewBox="0 0 28 28" aria-hidden="true">
  <g filter="url(#wobble)" fill="currentColor">
    <ellipse cx="14" cy="18.5" rx="5.5" ry="4.5"/>
    <circle cx="7.5" cy="12" r="2.6"/><circle cx="12" cy="8.5" r="2.6"/><circle cx="16.8" cy="8.5" r="2.6"/><circle cx="21" cy="12" r="2.6"/>
  </g>
</svg>`;

export const notFoundCat = `<svg class="not-found-cat" viewBox="0 0 120 90" aria-hidden="true">
  <g filter="url(#wobble)">
    <rect x="74" y="48" width="34" height="24" transform="rotate(14 91 60)" fill="#eae4d7" stroke="${INK}" stroke-width="2.2"/>
    <line x1="82" y1="56" x2="100" y2="60" stroke="#55514a" stroke-width="1.8"/>
    <line x1="80" y1="62" x2="96" y2="66" stroke="#55514a" stroke-width="1.8"/>
    <path d="M20 42 L15 12 L42 26 C50 23 66 23 74 26 L100 12 L94 42 C100 54 98 74 88 82 L26 82 C16 74 14 54 20 42 Z" fill="${INK}"/>
    <path d="M23 36 L20 20 L36 28 Z" fill="${BEAN}"/>
    <path d="M90 36 L93 20 L78 28 Z" fill="${BEAN}"/>
    <path d="M36 62 C36 52 48 48 57 44 C66 48 78 52 78 62 L80 82 L34 82 Z" fill="${PAPER}"/>
    <circle cx="42" cy="48" r="8" fill="${PAPER}"/>
    <circle cx="72" cy="48" r="8" fill="${PAPER}"/>
    <circle cx="44" cy="49" r="4" fill="${INK}"/>
    <circle cx="74" cy="49" r="4" fill="${INK}"/>
    <path d="M52 57 L62 57 L57 62 Z" fill="${NOSE}"/>
  </g>
</svg>`;
