// copycat's own mascot: an original ginger tabby typing on a keyboard, pure vector with SMIL.
// Moods: idle (calm typing, blinks), learned (peers through a magnifying glass: it found something to copy),
// used (types fast, wags, four twinkling sparkles), removed (tosses a crumpled paper into a trash bin),
// filed (files a sheet in a new case file, which gets a red NEW stamp).
// wave (hello: waves a paw, smiling), cross (crosses its paws into an X that then turns red: "not this one"),
// disguise (a detective coat's lapels rise over its muzzle, sunglasses and a fedora drop on: hiding),
// unmask (the reverse: hat and glasses lift off, the lapels go down, it smiles). cross, disguise and unmask play once
// and hold their last pose.
// On hover (an interactive Svg, CSS :hover) the left paw stops typing and waves, from the cat's own shoulder.

export type Mood = 'idle' | 'learned' | 'used' | 'removed' | 'filed' | 'wave' | 'cross' | 'disguise' | 'unmask'

const INK = '#5a3a1e'
const COAT = '#c9a46e'
const COAT_INK = '#7a5a32'
const HAT = '#7a4e2d'
const RED = '#e8140a'
const RED_INK = '#7a0a04'

// the left arm raised, waving from the shoulder (the hover wave, and the wave mood)
const waveArm =
  `<path d="M20 36 Q12 30 11 21" fill="none" stroke="${INK}" stroke-width="6.4" stroke-linecap="round"/>` +
  `<path d="M20 36 Q12 30 11 21" fill="none" stroke="#f0a04b" stroke-width="4.2" stroke-linecap="round"/>` +
  `<ellipse cx="11" cy="19" rx="3.6" ry="3.4" fill="#fff4e6" stroke="${INK}" stroke-width="1"/>` +
  '<animateTransform attributeName="transform" type="rotate" values="-12 20 36;18 20 36;-12 20 36" dur="0.55s" repeatCount="indefinite"/>'

// cross: both arms rise from the keyboard and cross in front of the chest; then the arms turn red. 1.2 s, held.
const once = (d: string, kt: string, vals: string, attr: string) =>
  `<animate attributeName="${attr}" values="${vals}" keyTimes="${kt}" dur="${d}" fill="freeze"/>`
const crossArms = () => {
  const arm = (down: string, up: string, paw0: [number, number], paw1: [number, number]) =>
    `<path d="${down}" fill="none" stroke="${INK}" stroke-width="6.4" stroke-linecap="round">${once('1.2s', '0;0.45;1', `${down};${up};${up}`, 'd')}` +
    `${once('1.2s', '0;0.55;0.8;1', `${INK};${INK};${RED_INK};${RED_INK}`, 'stroke')}${once('1.2s', '0;0.55;0.8;1', '6.4;6.4;7.6;7.6', 'stroke-width')}</path>` +
    `<path d="${down}" fill="none" stroke="#f0a04b" stroke-width="4.2" stroke-linecap="round">${once('1.2s', '0;0.45;1', `${down};${up};${up}`, 'd')}` +
    `${once('1.2s', '0;0.55;0.8;1', '4.2;4.2;5.4;5.4', 'stroke-width')}` +
    `${once('1.2s', '0;0.55;0.8;1', `#f0a04b;#f0a04b;${RED};${RED}`, 'stroke')}</path>` +
    `<ellipse cx="${paw0[0]}" cy="${paw0[1]}" rx="3.4" ry="3" fill="#fff4e6" stroke="${INK}" stroke-width="1">` +
    `${once('1.2s', '0;0.45;1', `${paw0[0]};${paw1[0]};${paw1[0]}`, 'cx')}${once('1.2s', '0;0.45;1', `${paw0[1]};${paw1[1]};${paw1[1]}`, 'cy')}</ellipse>`
  return (
    arm('M45 38 Q42.5 39.5 40 41', 'M45 38 Q34 32 22 25.5', [40, 41], [21.5, 25.5]) +
    arm('M19 38 Q21.5 39.5 24 41', 'M19 38 Q30 32 42 25.5', [24, 41], [42.5, 25.5])
  )
}

// the detective disguise; `on` true puts it on (disguise), false takes it off (unmask). 1.8 s, held.
const disguiseKit = (on: boolean) => {
  const kt = '0;0.33;0.6;1'
  const move = (from: string, to: string, at: string) =>
    `<animateTransform attributeName="transform" type="translate" values="${on ? `${from};${from};${to};${to}` : `${to};${to};${from};${from}`}" keyTimes="${at}" dur="1.8s" fill="freeze"/>`
  const show = (at: string) =>
    `<animate attributeName="opacity" values="${on ? '0;0;1;1' : '1;1;0;0'}" keyTimes="${at}" dur="1.8s" fill="freeze"/>`
  // on: lapels 0-0.33, glasses 0.33-0.6, hat 0.6-1; off: the reverse order
  const lapelsAt = on ? '0;0.001;0.33;1' : '0;0.6;0.95;1'
  const glassesAt = on ? '0;0.33;0.6;1' : '0;0.33;0.6;1'
  const hatAt = on ? '0;0.6;0.9;1' : '0;0.001;0.33;1'
  return {
    // the coat over the body, belt and buttons; and the popped lapels over the muzzle (the nose peeks above them)
    coat:
      `<g><ellipse cx="32" cy="37" rx="15" ry="9" fill="${COAT}" stroke="${COAT_INK}" stroke-width="1.2"/>` +
      `<path d="M18.5 39.5 H45.5" stroke="${HAT}" stroke-width="2"/><rect x="30" y="38" width="4" height="3" fill="none" stroke="#3a2a18" stroke-width="0.8"/>` +
      `<circle cx="27" cy="35" r="0.9" fill="#3a2a18"/><circle cx="37" cy="35" r="0.9" fill="#3a2a18"/>${show(on ? '0;0.001;0.2;1' : '0;0.9;0.99;1')}</g>`,
    lapels:
      `<g><path d="M17 44 L17 31 Q15.5 24.5 20.5 21.5 L26.5 25.5 L33 30 L33 44 Z" fill="${COAT}" stroke="${COAT_INK}" stroke-width="1" stroke-linejoin="round"/>` +
      `<path d="M47 44 L47 31 Q48.5 24.5 43.5 21.5 L37.5 25.5 L31 30 L31 44 Z" fill="${COAT}" stroke="${COAT_INK}" stroke-width="1" stroke-linejoin="round"/>` +
      `<path d="M20.5 22.5 L23 31 M43.5 22.5 L41 31 M31 30 L32 44" stroke="${COAT_INK}" stroke-width="0.7" stroke-linecap="round"/>` +
      `${move('0 16', '0 0', lapelsAt)}${show(lapelsAt)}</g>`,
    glasses:
      `<g><rect x="21" y="17.8" width="10" height="6.4" rx="2.6" fill="#1d1d1d"/><rect x="33" y="17.8" width="10" height="6.4" rx="2.6" fill="#1d1d1d"/>` +
      `<path d="M31 20 Q32 19 33 20 M21 19.5 L17.5 18.5 M43 19.5 L46.5 18.5" stroke="#1d1d1d" stroke-width="1.1" fill="none" stroke-linecap="round"/>` +
      `<path d="M23 19.4 L25.5 18.9 M35 19.4 L37.5 18.9" stroke="#ffffff" stroke-width="0.8" stroke-linecap="round" opacity="0.7"/>` +
      `${move('0 -24', '0 0', glassesAt)}${show(glassesAt)}</g>`,
    hat:
      `<g><path d="M18 11.5 Q17.5 -1.5 32 -1.5 Q46.5 -1.5 46 11.5 Z" fill="${HAT}" stroke="#4a2e18" stroke-width="1" stroke-linejoin="round"/>` +
      `<path d="M27 0 Q32 3 37 0" fill="none" stroke="#4a2e18" stroke-width="0.9"/>` +
      `<path d="M18.2 8.5 H45.8 V11.2 H18.2 Z" fill="#3a2414"/>` +
      `<ellipse cx="32" cy="11.8" rx="20" ry="3" fill="${HAT}" stroke="#4a2e18" stroke-width="1"/>` +
      `${move('0 -26', '0 0', hatAt)}${show(hatAt)}</g>`,
  }
}

const eyes = (blink: boolean) =>
  [26, 38]
    .map(
      x =>
        `<ellipse cx="${x}" cy="21" rx="2.6" ry="3" fill="#3f8f5a">${blink ? '<animate attributeName="ry" values="3;3;0.3;3" keyTimes="0;0.92;0.96;1" dur="4s" repeatCount="indefinite"/>' : ''}</ellipse>` +
        `<ellipse cx="${x + 0.3}" cy="22" rx="1.2" ry="1.8" fill="#1d1d1d">${blink ? '<animate attributeName="ry" values="1.8;1.8;0.2;1.8" keyTimes="0;0.92;0.96;1" dur="4s" repeatCount="indefinite"/>' : ''}</ellipse>` +
        `<circle cx="${x - 0.4}" cy="20.4" r="0.6" fill="#ffffff"/>`,
    )
    .join('')

const paw = (x: number, from: number, to: number, dur: string) =>
  `<ellipse cx="${x}" cy="41" rx="4" ry="2.6" fill="#fff4e6" stroke="${INK}" stroke-width="1"><animate attributeName="cy" values="${from};${to};${from}" dur="${dur}" repeatCount="indefinite"/></ellipse>`

export function catSvg(mood: Mood): string {
  const speed = mood === 'used' ? '0.2s' : mood === 'learned' ? '0.5s' : '0.9s'
  const wag =
    mood === 'used'
      ? '<animateTransform attributeName="transform" type="rotate" values="0 46 36;14 46 36;0 46 36" dur="0.6s" repeatCount="indefinite"/>'
      : ''
  const hop =
    mood === 'learned'
      ? '<animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="0.45s" repeatCount="4"/>'
      : ''
  // learned: the right paw lifts a magnifying glass to its eye, which looks huge through the lens,
  // and the glass sweeps a little as it inspects; a glint crosses the lens.
  const lens =
    mood === 'learned'
      ? '<g>' +
        `<path d="M44 37 Q49 35 50 31" fill="none" stroke="${INK}" stroke-width="6.4" stroke-linecap="round"/>` +
        '<path d="M44 37 Q49 35 50 31" fill="none" stroke="#f0a04b" stroke-width="4.2" stroke-linecap="round"/>' +
        `<path d="M43.6 24.6 L50 31" stroke="#6b4a2b" stroke-width="2.6" stroke-linecap="round"/>` +
        `<ellipse cx="50" cy="31.5" rx="3.4" ry="3" fill="#fff4e6" stroke="${INK}" stroke-width="1"/>` +
        '<circle cx="39" cy="20" r="6.6" fill="#dff3ff" fill-opacity="0.55"/>' +
        '<ellipse cx="39" cy="20.5" rx="4.4" ry="5" fill="#3f8f5a"/><ellipse cx="39.4" cy="21.6" rx="2" ry="3" fill="#1d1d1d"/><circle cx="38.2" cy="19" r="1" fill="#ffffff"/>' +
        `<circle cx="39" cy="20" r="6.6" fill="none" stroke="#8a6a3a" stroke-width="1.8"/>` +
        '<path d="M35.5 17 Q37 15 39.5 14.6" fill="none" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round"><animate attributeName="opacity" values="0;1;0" dur="1.4s" repeatCount="indefinite"/></path>' +
        '<animateTransform attributeName="transform" type="rotate" values="0 50 32;-7 50 32;3 50 32;0 50 32" dur="2.4s" repeatCount="indefinite"/></g>'
      : ''
  // used: four sparkles of several sizes twinkle in turn around the cat
  const star = (x: number, y: number, r: number, begin: number, color: string) =>
    `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z" fill="${color}" opacity="0">` +
    `<animate attributeName="opacity" values="0;1;0" dur="1.2s" begin="${begin}s" repeatCount="indefinite"/></path>`
  const sparkle =
    mood === 'used'
      ? [
          [54, 9, 5, 0, '#f5c542'],
          [8, 11, 3, 0.6, '#f5c542'],
          [14, -4, 3.4, 0.3, '#ffd166'],
          [60, 26, 2.6, 0.9, '#fff1a8'],
        ]
          .map(([x, y, r, t, c]) => star(x as number, y as number, r as number, t as number, c as string))
          .join('')
      : ''

  // removed: the right paw tosses a crumpled paper ball in an arc into a trash bin whose lid pops open; the eyes follow it.
  // One 2 s loop: hold (0-0.4), throw (0.4-0.72), lid closes, repeat.
  const loop = 'dur="2s" repeatCount="indefinite"'
  const toss =
    mood === 'removed'
      ? '<g>' +
        `<path d="M44 37 Q49 34 48 29" fill="none" stroke="${INK}" stroke-width="6.4" stroke-linecap="round"/>` +
        '<path d="M44 37 Q49 34 48 29" fill="none" stroke="#f0a04b" stroke-width="4.2" stroke-linecap="round"/>' +
        `<ellipse cx="48" cy="28.5" rx="3.4" ry="3" fill="#fff4e6" stroke="${INK}" stroke-width="1"/>` +
        `<animateTransform attributeName="transform" type="rotate" values="0 44 37;0 44 37;22 44 37;0 44 37" keyTimes="0;0.38;0.46;1" ${loop}/></g>` +
        `<g><circle r="2.8" fill="#ffffff" stroke="${INK}" stroke-width="0.8"/>` +
        '<path d="M-1.5 -0.7 L0.5 0.4 L-0.3 1.7 M0.7 -1.7 L1.2 0" fill="none" stroke="#9aa3ad" stroke-width="0.5" stroke-linecap="round"/>' +
        `<animateMotion path="M47 27 Q55 0 58 37" keyPoints="0;0;1;1" keyTimes="0;0.4;0.72;1" calcMode="linear" ${loop}/>` +
        `<animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.7;0.72;0.97;1" ${loop}/></g>` +
        '<path d="M53 35.5 L63 35.5 L61.6 47 L54.4 47 Z" fill="#aab4bf" stroke="#4a5562" stroke-width="1.1" stroke-linejoin="round"/>' +
        '<path d="M56 37.8 L56.4 45 M58 37.8 V45 M60 37.8 L59.6 45" stroke="#6f7b88" stroke-width="0.9" stroke-linecap="round"/>' +
        '<g><rect x="52" y="33" width="12" height="2.6" rx="1" fill="#c3ccd5" stroke="#4a5562" stroke-width="1.1"/>' +
        '<path d="M56.5 33 Q58 31 59.5 33" fill="none" stroke="#4a5562" stroke-width="1"/>' +
        `<animateTransform attributeName="transform" type="rotate" values="0 52.5 34;0 52.5 34;-40 52.5 34;-40 52.5 34;0 52.5 34;0 52.5 34" keyTimes="0;0.5;0.58;0.74;0.82;1" ${loop}/></g>`
      : ''
  // filed: a manila case file rises from behind the desk, its cover tips open, the paw slides a sheet in,
  // the cover closes, a red NEW stamp slams onto it, and the file sinks back. One 2.4 s loop.
  const fl = 'dur="2.4s" repeatCount="indefinite"'
  const CLOSED = 'M47 29 L62 29 L62 42 L47 42 Z'
  const OPEN = 'M45 38.5 L64 38.5 L62 42 L47 42 Z'
  const file =
    mood === 'filed'
      ? '<g>' +
        '<path d="M47 27 L47 25.5 Q47 25 47.5 25 L52.5 25 L53.5 27 L62 27 L62 42 L47 42 Z" fill="#c98f2e" stroke="#6b4a2b" stroke-width="1" stroke-linejoin="round"/>' +
        '<g><rect x="49" y="14" width="10" height="12" rx="0.6" fill="#ffffff" stroke="#8a96a3" stroke-width="0.8"/>' +
        '<path d="M51 17 H57 M51 19.4 H57 M51 21.8 H55" stroke="#9aa3ad" stroke-width="0.8" stroke-linecap="round"/>' +
        `<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 8;0 8;0 0" keyTimes="0;0.3;0.55;0.99;1" ${fl}/>` +
        `<animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.55;0.58;0.99;1" ${fl}/></g>` +
        `<path d="${CLOSED}" fill="#e8b452" stroke="#6b4a2b" stroke-width="1" stroke-linejoin="round">` +
        `<animate attributeName="d" values="${CLOSED};${CLOSED};${OPEN};${OPEN};${CLOSED};${CLOSED}" keyTimes="0;0.15;0.28;0.6;0.72;1" ${fl}/></path>` +
        '<g transform="translate(54.5 35.5)"><g opacity="0">' +
        '<rect x="-5" y="-2.6" width="10" height="5.2" rx="0.8" fill="none" stroke="#c0392b" stroke-width="1.1" transform="rotate(-8)"/>' +
        '<text x="0" y="1.6" font-family="Arial,Helvetica,sans-serif" font-size="4.4" font-weight="700" fill="#c0392b" text-anchor="middle" transform="rotate(-8)">NEW</text>' +
        `<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.74;0.78;0.95;1" ${fl}/>` +
        `<animateTransform attributeName="transform" type="scale" values="1.9;1.9;1;1" keyTimes="0;0.74;0.79;1" ${fl}/></g></g>` +
        `<animateTransform attributeName="transform" type="translate" values="0 15;0 0;0 0;0 15" keyTimes="0;0.13;0.9;1" ${fl}/></g>`
      : ''
  const fileArm =
    mood === 'filed'
      ? (['#INK', '#f0a04b'] as const)
          .map(
            (c, i) =>
              `<path d="M44 37 Q50 33 52 27" fill="none" stroke="${c === '#INK' ? INK : c}" stroke-width="${i ? 4.2 : 6.4}" stroke-linecap="round">` +
              `<animate attributeName="d" values="M44 37 Q50 33 52 27;M44 37 Q50 33 52 27;M44 37 Q50 36 52 35;M44 37 Q50 33 52 27;M44 37 Q50 33 52 27" keyTimes="0;0.3;0.55;0.7;1" ${fl}/></path>`,
          )
          .join('') +
        `<ellipse cx="52" cy="26.5" rx="3.4" ry="3" fill="#fff4e6" stroke="${INK}" stroke-width="1">` +
        `<animate attributeName="cy" values="26.5;26.5;34.5;26.5;26.5" keyTimes="0;0.3;0.55;0.7;1" ${fl}/></ellipse>`
      : ''
  const kit = mood === 'disguise' || mood === 'unmask' ? disguiseKit(mood === 'disguise') : null
  const typing = mood !== 'wave' && mood !== 'cross'
  const look =
    mood === 'filed'
      ? `<g transform="translate(0.8 1.2)">${eyes(false)}</g>`
      : mood === 'removed'
      ? `<g>${eyes(false)}<animateTransform attributeName="transform" type="translate" values="0 0;0 0;1.4 -1;1.8 1;1.8 1;0 0" keyTimes="0;0.4;0.55;0.72;0.85;1" ${loop}/></g>`
      : eyes(mood === 'idle')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -12 64 60" width="64" height="60">` +
    '<style>.wave{display:none}svg:hover .wave{display:inline}svg:hover .rest{display:none}</style>' +
    sparkle +
    `<g>${hop}` +
    (mood === 'removed' || mood === 'filed' ? '' : `<path d="M46 38 C58 36 60 26 54 22 C51 20 49 23 52 25 C55 27 53 33 45 34 Z" fill="#f0a04b" stroke="${INK}" stroke-width="1.2">${wag}</path>`) +
    `<ellipse cx="32" cy="37" rx="15" ry="9" fill="#f0a04b" stroke="${INK}" stroke-width="1.2"/>` +
    (kit ? kit.coat : '') +
    `<path d="M18 16 L19 3 L28 11 Z" fill="#f0a04b" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="M46 16 L45 3 L36 11 Z" fill="#f0a04b" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="M20.5 12 L21 7 L25 10.5 Z" fill="#f7b8b0"/><path d="M43.5 12 L43 7 L39 10.5 Z" fill="#f7b8b0"/>` +
    `<ellipse cx="32" cy="21" rx="15" ry="12.5" fill="#f0a04b" stroke="${INK}" stroke-width="1.2"/>` +
    `<path d="M28 10 L28.6 14 M32 9.5 L32 14 M36 10 L35.4 14" stroke="#c76b1f" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M18 21 L21.5 21.5 M18.5 25 L21.8 24 M46 21 L42.5 21.5 M45.5 25 L42.2 24" stroke="#c76b1f" stroke-width="1.4" stroke-linecap="round"/>` +
    `<ellipse cx="32" cy="27" rx="7" ry="4.6" fill="#fff4e6"/>` +
    look +
    `<path d="M30.6 25 L33.4 25 L32 26.6 Z" fill="#e2777a"/>` +
    (mood === 'idle' || mood === 'cross' || mood === 'disguise'
      ? `<path d="M32 26.6 Q30.6 28.4 29.2 27.4 M32 26.6 Q33.4 28.4 34.8 27.4" fill="none" stroke="${INK}" stroke-width="0.9" stroke-linecap="round"/>`
      : `<path d="M29.4 27 Q32 31 34.6 27 Z" fill="#c9545a" stroke="${INK}" stroke-width="0.8" stroke-linejoin="round"/>`) +
    `<path d="M24 26 L15 25 M24 27.5 L15.5 29 M40 26 L49 25 M40 27.5 L48.5 29" stroke="${INK}" stroke-width="0.6" stroke-linecap="round"/>` +
    (kit ? kit.lapels + kit.glasses + kit.hat : '') +
    file +
    `<path d="M6 42 L58 42 L54 47 L10 47 Z" fill="#cfd6de" stroke="#4a5562" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M14 44 H18 M21 44 H25 M28 44 H36 M39 44 H43 M46 44 H50" stroke="#7d8996" stroke-width="1.3" stroke-linecap="round"/>` +
    (mood === 'wave'
      ? `<g>${waveArm}</g>`
      : mood === 'cross'
      ? crossArms()
      : `<g class="rest">${paw(24, 41, 39, speed)}</g><g class="wave">${waveArm}</g>`) +
    (mood === 'learned' ? lens : mood === 'removed' ? toss : mood === 'filed' ? fileArm : typing ? paw(40, 39, 41, speed) : mood === 'wave' ? paw(40, 41, 41, speed) : '') +
    `</g></svg>`
  )
}

