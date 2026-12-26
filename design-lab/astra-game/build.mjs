// Legio Chess · self-contained phone studies. Run with node from anywhere.
import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
let seed = 8,
  defs = ''
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const R = (a, b) => a + rnd() * (b - a),
  pick = (a) => a[Math.floor(rnd() * a.length)]
const n = (x) => +x.toFixed(2),
  rep = (l, f) => Array.from({ length: l }, (_, i) => f(i)).join('')
const c = (f) => (f?.startsWith('@') ? 'url(#' + f.slice(1) + ')' : f || 'none')
const paint = (f, s, w = 1, o = 1) =>
  `fill="${c(f)}"${s ? ' stroke="' + c(s) + '" stroke-width="' + w + '"' : ''}${o === 1 ? '' : ' opacity="' + o + '"'}`
const p = (d, ...a) => `<path d="${d}" ${paint(...a)}/>`
const l = (d, s, w = 1, o = 1) => p(d, null, s, w, o)
const e = (x, y, rx, ry, ...a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${paint(...a)}/>`
const b = (x, y, w, h, ...a) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${paint(...a)}/>`
const G = (s, a = '') => '<g ' + a + '>' + s + '</g>',
  tr = (t, s, a = '') => G(s, 'transform="' + t + '" ' + a)
const g = (x, y, k, s, a = '') => tr(`translate(${x} ${y}) scale(${k})`, s, a)
const op = (a, s) => G(s, 'opacity="' + a + '"'),
  blur = (r, s) => G(s, 'filter="url(#blur' + r + ')"')
const def = (id, s) => {
  defs += '<g id="' + id + '">' + s + '</g>\n'
}
const use = (id, x = 0, y = 0, k = 1, a = '') =>
  `<use xlink:href="#${id}" transform="translate(${x} ${y}) scale(${k})" ${a}/>`
const clip = (id, d, s) => {
  defs += '<clipPath id="' + id + '">' + p(d, 'white') + '</clipPath>'
  return G(s, 'clip-path="url(#' + id + ')"')
}
const stops = (colors) =>
  colors
    .split(' ')
    .map((it, i, ar) => {
      let [color, o = 1, pos = n((i / (ar.length - 1)) * 100)] = it.split('/')
      return `<stop offset="${pos}%" stop-color="#${color}" stop-opacity="${o}"/>`
    })
    .join('')
const lin = (id, colors, x = 0, y = 1) => {
  defs += `<linearGradient id="${id}" x2="${x}" y2="${y}">${stops(colors)}</linearGradient>\n`
}
const rad = (id, colors, x = 0.5, y = 0.5, r = 0.5) => {
  defs += `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${stops(colors)}</radialGradient>\n`
}
const H = (id, s) => lin(id, s, 1, 0),
  glow = (x, y, rx, ry, id = 'fire', o = 1) => e(x, y, rx, ry, '@' + id, null, 1, o)
const ivory = '#fff1d2',
  gold = '#f1cd83',
  muted = '#c9b8a3',
  ink = '#100e10',
  S = 'Georgia,serif',
  A = 'Avenir Next,Arial,sans-serif',
  roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
function text(
  x,
  y,
  str,
  size = 14,
  color = ivory,
  weight = 500,
  anchor = 'middle',
  font = A,
  space = 0,
  attrs = '',
) {
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${space}" fill="${c(color)}" ${attrs}>${str}</text>`
}
const serif = (x, y, str, size, color = ivory, weight = 700, anchor = 'middle', space = 0) =>
  text(x, y, str, size, color, weight, anchor, S, space)
const cap = (x, y, str, size = 11, col = gold, sp = 2, anchor = 'middle') =>
  text(x, y, str, size, col, 700, anchor, A, sp)
const cut = (x, y, w, h, k) =>
  `M${x + k} ${y}h${w - 2 * k}l${k} ${k}v${h - 2 * k}l-${k} ${k}h-${w - 2 * k}l-${k} -${k}v-${h - 2 * k}Z`
const both = (s) => s + tr('scale(-1 1)', s)
const diamond = (x, y, r, f = '@gold') => p(`M${x - r} ${y}l${r} -${r} ${r} ${r} -${r} ${r}Z`, f)
const jewels = (x, y, r, num, f = 'pin') =>
  rep(num, (i) =>
    use(f, n(x + Math.cos((i * 2 * Math.PI) / num) * r), n(y + Math.sin((i * 2 * Math.PI) / num) * r)),
  )
function common() {
  defs += rep(
    3,
    (i) =>
      `<filter id="blur${[1, 3, 6][i]}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${[1, 3, 6][i]}"/></filter>`,
  )
  lin('gold', 'fff8bf f3c66f a95e20 ffe391 fffacb d29940 814315 fbd47a', 0.91, 0.44)
  lin('foil', 'fffce2 fff0bd e9ba65 ffe19a')
  lin('lip', 'fff7c6 f3b94d 8b4c18 512004 f5ae46')
  lin('wine', 'bb3940 8f1c2e 7b1323 530c19')
  H('silk', '390511 871327 c53342 811029 460716 a8162b 8f1c2e 450611')
  H('bar', '501f09 b77429 fdd576 fff6bd e7a549 9f4d13 582405 c68a38 ffee9f')
  lin('steel', 'fffcf0 9c9995 56575f f7f3db 959492 31343e c5c1b6', 0.75, 0.7)
  H('bronze', '3f221b a26039 f3ad74 88503a 45271d c98555 4a2d22')
  H('rule', 'da9542/0 e0ac57/.65 ffe8a3 e0ac57/.65 da9542/0')
  rad('button', 'd03943 8f1c2e 580c1b', 0.47, -0.16, 1.2)
  rad('red', 'e74a51 9a1a2f 5b0816 240910', 0.34, 0.14, 0.85)
  rad('boss', 'fffbd2 f9d27b d1943b 9f5318 4d1e08 b67229', 0.34, 0.26, 0.77)
  rad('shade', '080409 0c0707/.63 090504/0')
  rad('fire', 'fff8ab fcb639/.64 f57a10/.24 f04b0c/0')
  rad('sun', 'ffffef ffe092/.62 ffc044/.18 ff9b36/0')
  rad('halo', 'fdbb54/.47 e99638/.17 b86523/0')
  rad('night', '55322a 231516 120f11', 0.45, 0.26, 0.72)
  rad('vign', '040204/0 0e080a/0 070306/.78', 0.5, 0.46, 0.7)
  def(
    'pin',
    e(0, 0.5, 1.45, 1.45, '#331406') + e(0, 0, 1.18, 1.18, '@boss') + e(-0.4, -0.47, 0.48, 0.38, '#fffdda'),
  )
  def(
    'star',
    glow(0, 0, 10, 10, 'sun') + p('M-10 0Q-.6 -.55 0 -12Q.6 -.55 10 0Q.6 .55 0 12Q-.6 .55 -10', '#fffee8'),
  )
  // Stippled SVG tiles, fine enough to catch the light at 2x
  defs +=
    '<pattern id="grain" patternUnits="userSpaceOnUse" width="62" height="62">' +
    rep(6, (i) =>
      l(
        rep(770, () => `M${n(R(0, 62))} ${n(R(0, 62))}h.37`),
        i % 2 ? '#ffecd0' : '#070205',
        0.46 + i * 0.069,
        0.085 + 0.038 * i,
      ),
    ) +
    '</pattern>'
}
const grain = (x, y, w, h, o = 0.5) => b(x, y, w, h, '@grain', null, 1, o * 0.29)
function branch() {
  let s = l('M-5 0Q-58 -17 -42 -70', '#a56620', 2) + l('M-5 -1Q-57 -18 -42 -70', '#ffde86', 0.8)
  for (let i = 0; i < 9; i++) {
    let t = i / 9,
      x = -5 * (1 - t) ** 2 - 116 * (1 - t) * t - 42 * t * t,
      y = -34 * (1 - t) * t - 70 * t * t,
      a = (Math.atan2(-34 - 72 * t, -106 + 138 * t) * 180) / Math.PI
    s += rep(2, (j) =>
      tr(
        `translate(${x} ${y}) rotate(${a + (j ? 36 : -36)}) scale(${1.1 - t * 0.35})`,
        p('M0 0Q5 -7 18 0Q7 6 0 0Z', '@gold', '#5a2c0b', 0.45) +
          p('M1 0Q8 -1 18 0Q6 5 1 0', '#7c370b', null, 1, 0.55) +
          l('M1 0L15 0', '#fff5a5', 0.55),
      ),
    )
  }
  def('wreath', both(s))
}
function horse() {
  const body =
    'M-22 20C-18 12 -6 10 -2 -3L-13 0L-19 6L-27 4L-29 -3L-19 -19Q-15 -25 -11 -25L-14 -36Q-6 -33 -3 -27Q25 -27 25 20Z'
  def(
    'horse',
    p(body, '@boss', '#341609', 2) +
      p('M-9 -25Q5 -38 19 -18Q28 -5 28 20H16Q21 -7 1 -22Z', '@gold', '#74350e', 1) +
      p(
        'M-10 -25Q7 -33 20 -14Q11 -23 -2 -23Q22 -17 24 12Q17 -9 4 -12L13 0L11 18H-14Q6 4 0 -10L-13 -1L-20 6L-25 3L-20 2Q-16 -4 -12 -5L0 -15L-11 -14L-22 -4L-28 -2L-17 -20Z',
        '@gold',
      ) +
      p('M-12 -18Q-7 -22 -3 -20Q-6 -15 -12 -15ZM-26 -1L-23 -4L-24 0Z M-11 -32L-5 -26H-10Z', '#371205') +
      l('M-19 -17Q-12 -29 -1 -26Q22 -19 18 17M-27 3L-20 4L-14 -2L-5 -6M-17 18Q0 7 1 -6', '#ffefac', 1.25) +
      p('M-2 16Q8 5 4 -7Q14 9 10 17', '#763608') +
      b(-23, 18, 49, 6, '@lip', '#3a1906') +
      p('M-23 24H26L31 31H-28Z', '@bar', '#381605') +
      l('M-28 31H31', '#fcd877', 1.7) +
      use('star', -11, -25, 0.43),
  )
}
function shield() {
  const d = 'M-15 -17Q0 -22 15 -17Q18 0 15 17Q0 22 -15 17Q-18 0 -15 -17Z'
  def(
    'shield',
    p(d, '@silk', '@gold', 2) +
      tr('scale(.87 .88)', p(d, null, '#f2b757', 0.55)) +
      use('horse', 0, -0.4, 0.392) +
      use('pin', 0, -17, 0.79) +
      use('pin', 0, 17, 0.79),
  )
}

function helmet() {
  rad('cap', 'fffad6 f7de93 da9a42 8c4513 441905 b7752d', 0.26, 0.25, 0.77)
  rad('iron', 'fffff4 dad6c4 9a9ba0 595758 242434 89817a', 0.26, 0.25, 0.77)
  lin('guard', '6c3210 d99537 fff7b9 d39236 833a0c 39180b f3bb54', 0.89, 0.31)
  lin('cheek', '73300d fff1a1 c9802d 74320f 431e0b d8943a', 0.9, 0.26)
  rad('hair', '420211 b51726 ef4341 9d091f 400411', 0.32, 0.85, 0.68)
  const crest = 'M-48 -45L-63 -67C-20 -108 53 -81 61 -28Q70 13 80 28L69 23L72 34Q53 26 46 -4Q24 -69 -37 -42Z'
  let plume = p(crest, '@hair', '#3b070a', 1.3)
  plume += rep(125, (i) => {
    let t = i / 125
    const cv = (a, b, c, d) =>
      n(a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3)
    let x = cv(-63, -20, 53, 61),
      y = cv(-67, -108, -81, -28),
      u = cv(-42, -13, 26, 41),
      v = cv(-43, -67, -52, -19)
    return l(
      `M${u} ${v}Q${n((u + x) / 2 + 2)} ${n((v + y) / 2 - 3)} ${x} ${n(y + R(-3, 3))}`,
      pick(['#f36546', '#490011', '#7b0216', '#fa5146', '#ffbc71']),
      R(0.35, 1.1),
      R(0.23, 0.75),
    )
  })
  plume =
    p(crest, '@hair') +
    clip('tuft', crest, plume) +
    l('M-61 -66C-21 -103 42 -83 58 -38', '#fb8653', 1.4) +
    rep(10, (i) =>
      l(`M${45 + i} -31Q${55 + i} 10 ${70 + i} ${R(15, 30)}`, i % 2 ? '#5c0212' : '#bc1627', 1, 0.8),
    )
  plume +=
    p('M-47 -44Q4 -80 44 -24L37 -16Q1 -59 -40 -34Z', '@bar', '#441609', 1.4) +
    l('M-44 -43Q4 -75 41 -22', '#fff2c0', 2) +
    p('M-17 -49L-15 -31H4L10 -46Z', '@bar', '#512808') +
    b(-19, -41, 28, 7, '@lip', '#301405')
  plume +=
    p('M45 -42Q61 -30 63 -3L77 25L62 14L71 31Q53 24 45 -7Z', '@red', null, 1, 0.68) +
    rep(12, (i) =>
      l(
        `M${43 + i * 1.3} ${-37 + i * 0.73}Q${48 + i * 1.3} 3 ${62 + i * 1.37} ${22 + Math.sin(i * 1.5) * 5}`,
        i % 3 ? '#570c13' : '#ef4740',
        0.7,
        0.69,
      ),
    )
  def('plume', plume)
  for (const [id, metal] of [
    ['helm', '@cap'],
    ['silver', '@iron'],
  ]) {
    const hi = metal === '@cap' ? '@guard' : '@steel',
      plate = metal === '@cap' ? '@cheek' : '@steel'
    let s =
      use('plume') +
      p('M-48 8L-44 48L-35 63L-26 55L-23 39L4 29L0 11L8 63L59 45L43 -4Z', '#130e0f', '#301509', 2) +
      p('M-46 10L-44 43L-37 57L-31 51L-34 35L-39 28L-36 13Z', hi) +
      p('M12 8L44 1Q45 26 65 39L26 59L0 51Z', metal, '#301409', 2)
    s += rep(3, (i) =>
      g(
        2 * i,
        i * 5,
        1,
        p('M27 30L49 22L55 26L24 39Z', hi, '#4d240d', 1.1) + l('M28 32L51 24', '#ffda83', 1.2),
      ),
    )
    s +=
      p('M-52 4C-52 -52 41 -56 46 1L44 12L28 15L4 18L-47 9Z', metal, '#351805', 1.6) +
      l('M-51 2C-49 -49 37 -54 45 0', '#fff0a5', 1.7) +
      p('M-49 -6Q-28 -23 5 -12L33 -17L40 -11L3 -6Q-20 -16 -49 -6', '#71320c', null, 1, 0.66)
    s +=
      p('M-49 -3Q-34 -18 -29 -9Q-18 -21 6 -6L40 -12L42 -7L8 1L-28 -4Z', '@gold', '#703609') +
      l('M-49 -3Q-37 -18 -29 -9Q-18 -21 5 -6L38 -12', '#fff3ae', 1.65)
    s +=
      p('M-57 2Q-40 -8 1 -2L46 -6L47 2L7 11L-43 10L-58 7Z', '@lip', '#432006', 1.5) +
      p('M-62 8Q-48 -2 -4 4L18 6L9 14L-55 13Z', '@bar', '#511f05', 1.4) +
      l('M-62 8Q-50 -2 -4 4L17 6', '#fffac3', 1.6) +
      p('M-56 12L-44 17L0 18L10 13Z', '#582705')
    s += rep(6, (i) => use('pin', -49 + i * 10, 6 + Math.abs(3 - i), 1.15))
    s +=
      p('M-4 13L30 5L27 33L15 44L9 66L-13 79L-22 56L-17 43L-29 34L-20 26L-5 23Z', plate, '#351706', 2) +
      l('M-3 15L26 8L24 31L12 43L6 64L-12 74L-19 56L-14 41L-24 34L-17 29L-3 26Z', '#ffdc7c', 1.6)
    s +=
      p('M-12 32L8 23L11 34L0 60L-11 67L-14 54L-8 42Z', metal, '#682907', 1.2) +
      l('M-12 33L8 23L4 32L-8 41M-10 65L-5 48', '#ffeaae', 1.65) +
      p('M-6 45L6 33L-2 54L-9 61Z', '#5c2509', null, 1, 0.68)
    s +=
      e(22, 17, 13, 16, '@lip', '#381909', 1.8) +
      e(22, 17, 10, 13, '#61300f', '@gold', 1.5) +
      e(22, 17, 7.5, 10, '@boss') +
      use('pin', 22, 17, 2) +
      use('pin', -11, 71, 1.4) +
      use('pin', 5, 60, 1.4) +
      use('star', -31, -29, 0.94) +
      use('star', -51, 4, 0.58)
    s += clip(
      id + 'Surface',
      'M-51 3C-52 -52 41 -56 46 1L39 19L26 30L9 66L-13 79L-22 56L-17 43L-29 34L-20 26L-5 23L-3 14L-50 10Z',
      grain(-55, -40, 108, 120, 0.93) +
        rep(98, (i) =>
          l(
            `M${R(-51, 41)} ${R(-38, 75)}l${R(0.1, 2)} ${R(-2, -0.1)}`,
            i % 2 ? '#391405' : '#fff8cb',
            0.34,
            0.35,
          ),
        ),
    )
    def(id, s)
  }
  def(
    'vitis',
    tr(
      'rotate(38)',
      p(
        'M-2 91L-5 21L-3 -50Q-15 -73 1 -85Q14 -90 11 -73L4 -66L3 -54L6 -47L4 -39L3 30L2 90Z',
        '@bar',
        '#371605',
        1.8,
      ) +
        l('M-1 86L-2 18L1 -50Q-10 -79 6 -80', '#ffda87', 1.4) +
        b(-5, 78, 10, 11, '@lip') +
        rep(4, (i) => g(0, i * 29 - 37, 1, p('M-5 -2L4 1L6 -5L5 5L-6 2Z', '@gold', '#753919'))),
    ),
  )
  def(
    'cloak',
    p('M-18 -58L-63 -35Q-47 7 -79 74Q-25 58 0 87Q33 59 79 74Q50 24 63 -35L18 -58Z', '@silk', '@gold', 2) +
      both(
        p('M-60 -33Q-49 3 -71 68L-40 56L-23 -43L-34 53L-10 72L-5 -48Z', '@red') +
          l('M-57 -30Q-43 5 -68 66L-38 58L0 78', '#f4b059', 1.5),
      ),
  )
}
function disc(id, mat, face, mark) {
  def(
    id,
    e(0, 3, 44, 44, '#050507') +
      e(0, 1, 43, 43, mat, '#351c0e', 1.8) +
      e(0, 0, 37, 37, face, '#361709', 2.8) +
      e(0, 0, 33, 33, null, mat, 1.8) +
      jewels(0, 0, 39.5, 20) +
      mark +
      use('star', -29, -29, 0.9),
  )
}
function ranksArt() {
  rad('copper', 'f3b276 be7440 713e2b 2c1816 905438', 0.35, 0.24, 0.8)
  const chev = (y) =>
    g(
      0,
      y,
      1,
      p('M-24 8V-3L0 -17L24 -3V8L0 -5Z', '@gold', '#4a230e', 2.2) + l('M-24 -3L0 -17L24 -3', ivory, 1.6),
    )
  disc('rank0', '@bronze', '@copper', e(0, 0, 24, 24, '@copper', '@bronze', 4))
  disc('rank1', '@bronze', '@copper', chev(6))
  disc('rank2', '@bronze', '@copper', chev(-3) + chev(14))
  disc(
    'rank3',
    '@steel',
    '@iron',
    p(cut(-21, -21, 42, 42, 3), '@bar', '#382013', 3) +
      p(cut(-16, -16, 32, 32, 2), '#3e2720', '@gold', 2) +
      rep(3, (i) => b(-11, -10 + 8 * i, 22, 4, '@steel')),
  )
  disc(
    'rank4',
    '@gold',
    '@copper',
    tr(
      'rotate(-35)',
      b(-4, -40, 8, 78, '@bar', '#361908', 2) +
        e(0, -28, 12, 12, '@boss', '#422006', 2) +
        b(-8, -16, 16, 5, '@gold'),
    ) + both(g(0, 24, 0.5, use('wreath', 0, 0))),
  )
  def(
    'banner',
    b(-3, -39, 6, 87, '@bar', '#331707') +
      p('M-26 -24H26V26L0 38L-26 26Z', '@silk', '@gold', 3) +
      b(-33, -32, 66, 7, '@lip', '#49200c') +
      diamond(0, -38, 9) +
      use('horse', 0, 2, 0.61),
  )
  disc('rank5', '@gold', '@boss', use('banner'))
  def('centurio', use('vitis', 13, 0, 1.1) + use('helm', -5, 0, 0.94))
  def('primus', use('wreath', 0, 80, 1.78) + use('helm', -4, -6, 0.9))
  def(
    'tribunus',
    use('cloak') +
      b(-40, -38, 27, 102, '@red', '@gold', 3) +
      use('silver', 4, -2, 0.9) +
      use('pin', -48, -26, 6),
  )
  def(
    'legatus',
    use('cloak') + use('wreath', 0, 81, 1.92) + use('helm', -2, -8, 0.92) + use('shield', 0, 56, 1.38),
  )
  ;['centurio', 'primus', 'tribunus', 'legatus'].forEach((id, i) =>
    def('rank' + (6 + i), use(id, 0, 0, 0.545)),
  )
}

function nav(active, up = false) {
  lin('chrome', '2c1a1b 181114 100e10')
  lin('active', '9b1f32/.72 700b1d/.25 380e19/0')
  const menu = l('M21 22H41M21 29H41M21 36H34', gold, 1.9)
  const top =
    b(0, 0, 390, 58, '@chrome') +
    grain(0, 0, 390, 58, 0.27) +
    menu +
    use('shield', 112, 29, 0.85) +
    serif(137, 35, 'LEGIO CHESS', 17, '@foil', 700, 'start', 1.5) +
    e(356, 29, 19, 19, '@red', '@gold', 1) +
    use(up ? 'rank7' : 'rank6', 356, 29, 0.39) +
    b(0, 57.5, 390, 1, '@rule')
  const icons = [
    p('M-12 10L-8 4H8L12 10ZM-9 2V-5H-11L0 -12L11 -5H9V2H5V-4H2V2H-2V-4H-5V2ZM-12 3H12V5H-12Z', '@foil'),
    both(p('M-10 -11L-5 -9L6 4L9 1L11 3L8 6L12 10L10 12L6 8L3 11L1 9L4 6L-9 -5Z', '@foil', '#432717', 0.6)),
    use('horse', 0, 1, 0.36),
    p('M0 -7Q-6 -12 -13 -9V8Q-7 5 0 10Q7 5 13 8V-9Q6 -12 0 -7Z', '@foil') +
      l('M0 -7V9M-10 -5L-4 -3M-10 -1L-4 1M10 -5L4 -3M10 -1L4 1', '#713817', 1.2),
    p(
      'M-12 -9H-4C-7 -16 6 -16 3 -9H10V-3C17 -5 17 6 10 4V11H3C5 4 -6 4 -4 11H-12V4C-5 6 -5 -5 -12 -3Z',
      '@foil',
    ),
  ]
  let bar = b(0, 770, 390, 74, '@chrome') + b(0, 770, 390, 1, '@rule') + grain(0, 770, 390, 74, 0.3)
  bar += ['Home', 'Battle', 'Play', 'Learn', 'Puzzles']
    .map((label, i) => {
      const on = i === active
      return g(
        39 + i * 78,
        799,
        1,
        (on ? b(-39, -28, 78, 71, '@active') + b(-38, -29, 76, 2, '@rule') + diamond(0, -28, 3) : '') +
          op(on ? 1 : 0.72, icons[i]) +
          text(0, 27, label, 11.7, on ? '#ffe19a' : '#d9cbbd', on ? 700 : 500),
      )
    })
    .join('')
  return G(top + bar, 'id="navigation"')
}
function button(label, y = 702, x = 19, w = 352) {
  const body = cut(x, y, w, 51, 7)
  return (
    p(cut(x - 1, y + 2, w + 2, 53, 8), '#070406') +
    p(body, '@button', '@gold', 1.7) +
    p(cut(x + 3, y + 3, w - 6, 45, 5), null, '#efbb6e', 0.68, 0.72) +
    b(x + 9, y + 1, w - 18, 1, '@rule') +
    grain(x + 6, y + 4, w - 12, 42, 0.24) +
    use('pin', x + 13, y + 25, 1.55) +
    use('pin', x + w - 13, y + 25, 1.55) +
    serif(x + w / 2, y + 33, label, 18, '#35030b') +
    serif(x + w / 2, y + 31.8, label, 18, '#fff4d4')
  )
}
const ornament = (x, y, w) =>
  g(
    x,
    y,
    1,
    b(-w / 2, -0.42, w, 0.84, '@rule') + diamond(0, 0, 4) + diamond(-10, 0, 1.8) + diamond(10, 0, 1.8),
  )
const heading = (name, w, size = 30, y = 103) =>
  serif(195, y + 2, name, size, '#1c0b0c') +
  serif(195, y, name, size, '@foil') +
  g(195, y - 10, 1, both(b(-183, 0, 178 - w, 1, '@rule') + diamond(-w, 0, 3)))
function dust(x, y, w, h, count) {
  return rep(count, () => {
    let X = R(x, x + w),
      Y = R(y, y + h),
      r = R(0.2, 1.4)
    return op(R(0.28, 0.95), glow(X, Y, r * 4, r * 4, 'fire', 0.6) + e(X, Y, r * 0.67, r, ivory))
  })
}
function rays(x, y, size) {
  return g(
    x,
    y,
    size,
    rep(69, () =>
      tr(
        'rotate(' + R(0, 360) + ')',
        p(`M0 0L${R(-19, -2)} -${R(63, 115)}L${R(2, 18)} -${R(68, 110)}Z`, '@shaft', null, 1, R(0.12, 0.48)),
      ),
    ),
  )
}
function drapes() {
  lin('shaft', 'f9bf53/0 ffc757/.28 ffd888/.74')
  lin('veil', '0c090d/0 100d10/.75 100d10')
  H('curtain', '190e13 470815 821526 420813 8f1c2e 440916 650e21 260d13')
  return (
    b(0, 0, 390, 844, '#110f11') +
    b(0, 0, 390, 405, '@night') +
    g(
      195,
      60,
      1,
      both(
        p('M-195 -4H-75Q-137 110 -119 247L-195 303Z', '@curtain', '@gold', 1.6) +
          p('M-191 0L-148 0Q-181 139 -170 258L-193 290Z', '@silk', null, 1, 0.57) +
          l('M-83 0Q-148 107 -127 242L-195 290', '#df9242', 1) +
          l('M-88 0Q-153 106 -132 239L-195 283', '#e2ac58', 1.8, 0.7),
      ),
    ) +
    b(0, 191, 390, 216, '@veil')
  )
}
function xpBar(y, amount, lo, hi, next) {
  let fill = (304 * (amount - lo)) / (hi - lo)
  const fmt = (x) => x.toLocaleString('en-US')
  return (
    text(42, y, fmt(amount) + ' XP', 13.5, ivory, 700, 'start') +
    text(348, y, fmt(hi - amount) + ' XP to ' + next, 13, muted, 500, 'end') +
    p(cut(41, y + 11, 308, 11, 4), '#090709', '#856337', 1) +
    p(cut(43, y + 13, 304, 7, 2), '#352426') +
    (fill > 0 ? p(cut(43, y + 13, fill, 7, 2), '@lip') : '') +
    b(45, y + 14, Math.max(0, fill - 4), 2, '@foil') +
    G(use('star', 42 + fill, y + 16, 0.88), 'id="xpTip"')
  )
}
function ranks(up = false) {
  let s =
    drapes() +
    glow(195, 192, 161, 157, 'fire', 0.69) +
    rays(195, 196, 1.49) +
    dust(55, 99, 280, 176, 72) +
    grain(0, 58, 390, 710, 0.47)
  s +=
    heading('Ranks', 60, 29, 100) +
    glow(195, 267, 139, 21, 'shade') +
    use(up ? 'primus' : 'centurio', 193, 193, 0.94)
  s +=
    cap(195, 290, 'RANK ' + (up ? 'VIII' : 'VII'), 10.5, gold, 2.7) +
    serif(195, 319, up ? 'Primus Pilus' : 'Centurio', 28, '@foil') +
    (up ? xpBar(345, 5500, 5500, 8500, 'Tribunus') : xpBar(345, 4720, 3500, 5500, 'Primus Pilus'))
  s += ornament(195, 393, 364) + cap(195, 416, 'RANK LADDER', 11.5, muted, 2.6)
  const ladder = [
      'Tiro',
      'Miles',
      'Immunis',
      'Tesserarius',
      'Optio',
      'Signifer',
      'Centurio',
      'Primus Pilus',
      'Tribunus',
      'Legatus',
    ],
    xp = ['0', '100', '300', '700', '1,300', '2,200', '3,500', '5,500', '8,500', '13,000']
  s += b(195, 435, 1, 308, '#473329')
  ladder.forEach((name, i) => {
    let x = i < 5 ? 12 : 200,
      y = 459 + (i % 5) * 64,
      cur = up ? 7 : 6,
      on = i === cur
    s += g(
      x,
      y,
      1,
      (on ? p(cut(0, -30, 179, 60, 6), '@wine', '@gold', 1.2) + grain(4, -28, 171, 56, 0.4) : '') +
        (i % 5 < 4 ? b(5, 31.7, 169, 0.6, '@rule', null, 1, 0.36) : '') +
        glow(30, 8, 34, 27, 'shade') +
        use('rank' + i, 29, 0, i < 6 ? 0.505 : i === 7 || i === 9 ? 0.46 : 0.54) +
        serif(60, -2, name, 14.7, on ? '#fff0c2' : ivory, 700, 'start') +
        text(60, 16, xp[i] + ' XP', 11.8, on ? '#ffe6ad' : muted, 500, 'start') +
        serif(165, 16, roman[i], 11.5, on ? gold : '#bc9761', 500, 'end'),
    )
  })
  return s + nav(-1, up)
}
function rankup() {
  let s = blur(3, ranks(true)) + b(0, 0, 390, 844, '#070509', null, 1, 0.73)
  let frame = cut(22, 128, 346, 563, 17)
  s +=
    glow(195, 368, 250, 400, 'halo') +
    p(frame, '@night', '@gold', 2.4) +
    p(cut(27, 133, 336, 553, 15), null, '#b48342', 0.9)
  s += clip(
    'light',
    cut(28, 134, 334, 551, 15),
    b(28, 134, 334, 551, '@red', null, 1, 0.28) +
      b(28, 334, 334, 334, '@veil') +
      glow(195, 346, 218, 215, 'fire') +
      G(rays(195, 353, 2.54), 'id="burst"') +
      G(dust(27, 172, 337, 334, 143), 'id="embers"') +
      grain(28, 134, 334, 548, 0.49),
  )
  s +=
    g(
      195,
      128,
      1,
      both(p('M-169 58V23L-149 4H-114L-122 11H-145L-161 27V49Z', '@gold') + use('pin', -150, 21, 2.2)),
    ) +
    g(
      195,
      691,
      '1 -1',
      both(p('M-169 58V23L-149 4H-114L-122 11H-145L-161 27V49Z', '@gold') + use('pin', -150, 21, 2.2)),
    )
  s +=
    use('shield', 195, 129, 1.21) +
    cap(195, 192, 'RANK UP', 15, '#ffdb89', 5) +
    ornament(195, 210, 180) +
    glow(195, 483, 161, 24, 'shade') +
    use('primus', 195, 350, 1.46) +
    use('star', 296, 307, 1.6) +
    use('star', 85, 389, 1.17)
  s +=
    cap(195, 507, 'RANK VIII', 11.5, gold, 3) +
    serif(195, 548, 'Primus Pilus', 33, '@foil') +
    text(195, 579, '5,500 XP earned', 15, ivory, 500) +
    button('Continue', 607, 54, 282)
  return s
}

function lucerna() {
  rad('flame', 'ffffff fff9bc ffdf53 f9810d e74806', 0.48, 0.64, 0.65)
  lin('flameBody', 'ff7717 ffac18 fff443 fff9ae ff9526')
  rad('light', 'ffffde ffff9f/.95 ffaf18/.65 ff730d/.17 fc3911/0')
  rad('reflect', 'ffd461/.85 ff9b1b/.44 f86108/0')
  for (let [id, hue] of [
    ['lit', 'ffdc79'],
    ['hint', 'ff9b58'],
    ['off', 'a98c6b'],
  ]) {
    const off = id === 'off',
      bronze = id === 'hint'
    rad(
      id + 'metal',
      off
        ? 'ab9278 73553b 392b25 161313 403932'
        : bronze
          ? 'ffda93 ed8743 9c4828 492114 271314 954724'
          : 'fff7ae f5b632 b35d0d 592807 29150e b56618',
      0.22,
      0.18,
      0.83,
    )
    lin(
      id + 'edge',
      off
        ? 'b9a187 635446 362c26 837265 271f22 645440'
        : bronze
          ? 'ffecba f69454 893d1e 532110 ffbc77 b3522e 3e2314'
          : 'fffec2 ffce48 99621a 5a2b07 ffe36b c47b1a 512209',
      0.81,
      0.55,
    )
    H(
      id + 'band',
      off
        ? '443226 99816a 625240 221b18 5b5145 2f2723'
        : bronze
          ? '722910 ff9f55 ffe5a4 b55527 542111 d57341 4c1f18'
          : '914010 ffc44c fff7ac b96a14 622606 e99d25 532a11',
    )
    const m = '@' + id + 'metal',
      r = '@' + id + 'edge',
      band = '@' + id + 'band',
      dark = '#301509',
      hi = '#' + hue
    let s = glow(1, 0, 43, 7, 'shade') + e(4, -1, 18, 3.2, band, dark, 1) + e(4, -3, 16, 3, r)
    s +=
      l('M22 -24C43 -48 53 -15 22 -11', dark, 7) +
      l('M22 -24C43 -48 53 -15 22 -11', r, 5) +
      l('M22 -25C42 -47 51 -17 22 -12', hi, 0.9)
    s +=
      p('M21 -20Q20 -39 36 -43Q37 -32 31 -28L35 -29Q34 -21 21 -20Z', m, r, 1.3) +
      l('M23 -22Q30 -30 34 -40M26 -26L26 -32M29 -30L33 -32', hi, 1)
    s += p('M-39 -24L-18 -23Q6 -36 29 -22Q34 -9 15 -4Q1 1 -16 -6Q-22 -9 -26 -14L-38 -17Z', m, dark, 1.2)
    s +=
      p('M-18 -15Q4 -4 30 -17Q26 -6 12 -4Q-8 -1 -18 -15', band, null, 1, 0.53) +
      l('M-17 -10Q8 2 27 -12', '#160f0c', 1.1, 0.78) +
      l('M-14 -8Q7 2 24 -9', hi, 0.9, 0.75)
    s +=
      e(4, -21, 26, 9.2, r, dark, 1.3) +
      e(4, -21.8, 24.7, 8.3, m, r, 1) +
      e(4, -22, 17.5, 6.2, band, '#442008', 1.2) +
      e(4, -22.2, 15.5, 5.1, m, hi, 0.85)
    s += rep(27, (i) => {
      let a = (i * 2 * Math.PI) / 27,
        x = 4 + 21.1 * Math.cos(a),
        y = -21.7 + 7 * Math.sin(a)
      return l(`M${x} ${y}l${2 * Math.cos(a)} ${1.1 * Math.sin(a)}`, r, 1.24)
    })
    s += e(6, -22, 7, 3.3, r) + e(6, -22, 5.4, 2.17, '#1d0c07') + l('M2 -21Q6 -19 10 -21', hi, 0.65)
    s +=
      p('M-39 -23Q-31 -23 -22 -24L-11 -19L-15 -13Q-23 -16 -36 -17Z', band, dark, 0.9) +
      p('M-39 -23Q-30 -26 -21 -23L-13 -20L-17 -17L-38 -20Z', m, r, 1) +
      e(-33, -23, 7.4, 3.5, r, dark, 0.7) +
      e(-33, -23.4, 5.6, 2.4, '#1c0d0a') +
      l('M-33 -23L-34 -28', '#171010', 2.6) +
      l('M-33 -23L-34 -28', off ? '#6d5440' : '#ff9831', 1.2)
    s +=
      l('M-19 -19Q-18 -9 -8 -11Q-4 -12 -7 -15Q-10 -17 -11 -14Q-11 -12 -9 -13', dark, 2.1) +
      l('M-19 -20Q-18 -10 -8 -12Q-4 -13 -7 -16Q-10 -18 -11 -15Q-11 -13 -9 -14', r, 1.65)
    s += rep(9, (i) => {
      let a = 0.38 + i * 0.22
      return e(3 + 26 * Math.cos(a), -20 + 10 * Math.sin(a), 0.81, 0.86, r)
    })
    s += l('M-38 -24Q-34 -27 -27 -24M-15 -26Q-4 -32 14 -29M-10 -17Q-1 -14 8 -16', hi, 0.85)
    if (!off) s += glow(-29, -26, 38, 19, 'halo', 0.85) + use('star', -17, -26, 0.47)
    def(id + 'Lamp', s)
  }
}
function flame(i) {
  const d = [
    'M0 0C-13 -5 -3 -20 -4 -27Q2 -24 3 -15C8 -6 6 -2 0 0',
    'M0 0C-9 -3 -8 -11 -4 -16Q-6 -10 -3 -13Q3 -22 1 -28C13 -11 2 -14 6 -9Q8 -3 0 0',
    'M0 0Q-11 -3 -5 -18Q-3 -12 -2 -15Q0 -23 -4 -30C3 -25 3 -15 5 -13Q10 -4 0 0',
    'M0 0Q-9 -5 -4 -17L4 -29Q1 -20 5 -14Q11 -4 0 0',
  ][i]
  return G(
    glow(0, -9, 45, 49, 'fire', 0.69) +
      glow(0, -8, 19, 27, 'light') +
      p(d, '@flameBody') +
      p('M0 0Q-7 -4 0 -19Q8 -4 0 0', '#fffeda') +
      e(0, -6, 2.5, 5, '#fff') +
      dust(-7, -41, 15, 18, 3),
    'id="flame' + i + '"',
  )
}
function ledge(y) {
  lin('rock' + y, '64503c 392d25 231d1d 161315')
  let s =
    b(0, y - 23, 390, 32, '@rock' + y) +
    b(0, y + 9, 390, 36, '@rock' + y) +
    b(0, y + 8, 390, 2, '#b08c5a') +
    b(0, y + 12, 390, 1, '#211617') +
    b(0, y + 40, 390, 4, '#100d0d')
  s += rep(8, (i) => {
    let x = i * 64 - R(2, 38)
    return l(`M${x} ${y - 21}l${(x - 195) / 7} 29v3l-2 2v24`, '#0e0c0e', 1.1, 0.55)
  })
  s += rep(320, (i) => {
    let x = R(0, 390),
      v = R(-21, 38)
    return l(
      `M${x} ${y + v}l${R(-8, 6)} ${R(-1, 1)}`,
      pick(['#ffdaa6', '#0a0608']),
      R(0.25, 1.2),
      R(0.03, 0.23),
    )
  })
  return s + grain(0, y - 23, 390, 63, 1.42)
}
function board() {
  let s =
    b(-5, -5, 154, 154, '#211210', '@gold', 1.35) +
    b(-2, -2, 148, 148, '#875536', '#381911', 1.5) +
    rep(64, (i) =>
      b(
        (i % 8) * 18,
        Math.floor(i / 8) * 18,
        18.1,
        18.1,
        (i + Math.floor(i / 8)) % 2 ? '#96514a' : '#ebd4aa',
      ),
    ) +
    grain(0, 0, 144, 144, 0.45)
  const pieces = {
    k: 'M-1 -8H1V-6H3V-4H1V-2Q7 -7 6 -1L3 4L5 6V7H-5V6L-3 4L-6 -1Q-7 -7 -1 -2V-4H-3V-6H-1Z',
    q: 'M-6 -4L-3 -1L-3 -6L0 -2L2 -6L3 -1L6 -4L3 4L5 6V7H-5V6L-3 4Z',
    r: 'M-6 -7H-3V-5H-1V-7H1V-5H3V-7H6V-2L3 0V4L5 5V7H-5V5L-3 4V0L-6 -2Z',
    b: 'M0 -7Q7 -1 3 2L2 4L6 6V7H-6V6L-2 4L-3 2Q-7 -1 0 -7Z',
  }
  for (let [t, x, y, white] of [
    ['k', 4, 0],
    ['q', 1, 5],
    ['b', 4, 4, 1],
    ['r', 4, 7, 1],
    ['k', 6, 7, 1],
  ]) {
    let f = white ? '#fff9e6' : '#191416',
      st = white ? '#2b1815' : '#ffe9c5'
    s += g(
      9 + x * 18,
      9 + y * 18,
      0.96,
      p(pieces[t], f, st, white ? 1.1 : 0.68) +
        l('M-3 4H3' + (t === 'r' ? 'M-5 -2H5' : t === 'b' ? 'M3 -5L0 -1M-3 2H3' : ''), st, 0.98) +
        (t === 'q' ? rep(5, (i) => e(-6 + i * 3, [-5, -6, -7, -6, -5][i], 1, 1, f)) : '') +
        (t === 'b' ? e(0, -6.5, 1.5, 1.5, f, st, 1) : ''),
    )
  }
  return s
}
function lamps() {
  lucerna()
  lin('dusk', '110f11 1c1a23 49343a 99604b 312025')
  H('column', '120f11 433230 1a1112 302328 170f10 49322a 1c1113')
  let s = b(0, 0, 390, 844, '#110e10') + b(0, 58, 390, 265, '@dusk')
  s += rep(60, (i) => e(R(0, 390), R(100, 260), 0.49, 0.49, '#ffd896', null, 1, rnd()))
  s +=
    p('M0 194L50 216L89 205L153 240L205 250L250 234L307 205L346 212L390 186V287H0Z', '#382932') +
    rep(33, (i) => {
      let h = R(15, 42)
      return g(
        i * 13,
        269,
        1,
        b(0, -h, 18, h, '#241c23') + p(`M-4 -${h}l13 -6 13 6Z`, '#241c23') + b(4, -h + 4, 2, 3, '#c27c46'),
      )
    })
  s += g(
    195,
    53,
    1,
    both(
      p('M-200 214V0H-8Q-140 53 -146 171V214Z', '@column') +
        l('M-157 189Q-157 53 -24 -2', '#826047', 4, 0.55) +
        b(-193, 154, 55, 16, '@column', '#51352b') +
        b(-186, 171, 44, 89, '@column') +
        b(-194, 170, 59, 4, '#684732') +
        b(-195, 246, 60, 19, '@column'),
    ),
  )
  s +=
    b(0, 58, 390, 215, '@vign') +
    grain(0, 58, 390, 230, 0.63) +
    heading('Seven Lamps', 110, 29) +
    use('wreath', 195, 185, '1.28 .86') +
    serif(195, 144, '18', 40, '@foil') +
    cap(195, 161, 'DAY STREAK', 10.2, ivory, 1.1) +
    text(195, 202, 'Span 3   ·   4 of 7 lit', 13.3, ivory, 600)
  s += b(0, 322, 390, 137, '@night') + grain(0, 322, 390, 120, 1)
  s += rep(5, (i) =>
    g(
      i * 89 - 7,
      321,
      1,
      l('M0 0V73M1 3L5 6V68H89', '#100d0f', 1, 0.55) + l('M3 4V63H86', '#f1bf74', 0.74, 0.17),
    ),
  )
  for (let j = 0; j < 2; j++) {
    const y = j ? 415 : 283
    s += ledge(y)
    for (let i = 0; i < (j ? 3 : 4); i++) {
      let x = j ? 83 + 112 * i : 55 + 94 * i,
        today = j && i === 0,
        k = j ? 1.14 : 0.98
      if (!j || today)
        s +=
          glow(x - 23, y - 2, 68, 11, 'reflect', j ? 0.31 : 0.92) +
          glow(x - 33, y - 40, 72, 78, 'fire', j ? 0.15 : 0.36)
      s += g(
        x,
        y,
        k,
        use(j ? 'offLamp' : i === 2 ? 'hintLamp' : 'litLamp') +
          (j ? '' : g(-34, -27, [1.12, 0.97, 1.16, 1.04][i], flame(i))),
      )
      if (today)
        s +=
          p(cut(x - 39, y + 10, 78, 29, 5), '@wine', '@gold', 1.2) +
          diamond(x - 30, y + 24, 2.4) +
          diamond(x + 30, y + 24, 2.4)
      s += cap(
        x,
        y + 29,
        ['MON', 'TUE', 'WED', 'THU', 'TODAY', 'SAT', 'SUN'][i + j * 4],
        11.6,
        today || !j ? ivory : muted,
        1.5,
      )
    }
  }
  s +=
    e(59, 478, 5.6, 5.6, '@boss', '@gold', 0.8) +
    text(71, 482, 'Gold · No hint', 12.5, ivory, 500, 'start') +
    e(210, 478, 5.6, 5.6, '@copper', '@bronze', 0.8) +
    text(222, 482, 'Bronze · Hint used', 12.5, ivory, 500, 'start')
  s +=
    p(cut(18, 502, 354, 182, 10), '@night', '#937044', 1.1) +
    grain(21, 505, 348, 174, 0.4) +
    g(38, 521, 1, board()) +
    cap(206, 538, 'DAILY PUZZLE', 10.6, gold, 1.66, 'start') +
    serif(205, 571, 'Discovered', 22, ivory, 700, 'start') +
    serif(205, 596, 'check', 22, ivory, 700, 'start')
  s +=
    rep(3, (i) =>
      g(214 + i * 21, 619, 0.89, p('M0 -9L2.5 -3L9 -3L4 1L6 8L0 4L-6 8L-4 1L-9 -3L-2.5 -3Z', '@foil')),
    ) +
    e(212, 651, 5, 5, ivory) +
    text(224, 656, 'White to move', 13.3, ivory, 500, 'start')
  return s + button('Solve today’s puzzle') + nav(4)
}

// The valley is painted from the horizon toward the viewer.
function landscape() {
  lin('sky', '130f15 312737 835248 fcb867 ffe5a0 b99161')
  lin('land', '78674d 78805f 606336 9d873d 596029 897137 474726 232920')
  lin('water', '3c7270 254c54 62a5a3 388187 285965 577c74')
  lin('paving', 'ffdb88 c69456 8e6844')
  lin('fog', 'e9e1d6/0 babfbe/.38 bad2d3/.31 dfe3dd/0')
  rad('mist', 'ffeabe/.77 eedabd/.4 dfebeb/0')
  rad('cloud', '454354/.74 554855/.49 352332/0')
  rad('coin', 'ffffce fde19e e4ac58 c78334 914612', 0.33, 0.27, 0.78)
  rad('field', 'e7bd5a/.7 c5a748/.3 a79a3d/0')
  rad('shrub', 'afac4f 606523 20301c 102320', 0.22, 0.08, 0.8)
  H('stone', '806249 e0ba7d 99734e 684b34 35251f')
  H('rock', '8d785b 4f4838 2d302a')
  for (let i = 0; i < 6; i++) {
    let s = glow(5, 0, 15, 3.5, 'shade', 0.63) + p('M1 0H-1L0 -26Z', '#302016')
    for (let j = 0; j < 10; j++) {
      let w = R(6.6, 9) * (1 - 0.089 * j),
        y = -3 - 2.5 * j
      s += g(
        0,
        y,
        1,
        p(
          `M0 -8L${w * 0.6} -4L${w * 0.42} -4L${w} 0L${w * 0.45} -.7L${w * 0.63} 1L1 0L0 2L-2 1L-${w} 0L-${w * 0.53} -3L-${w * 0.76} -2Z`,
          pick(['#152c20', '#152a24', '#1c3227', '#203d2d']),
        ) +
          p(
            `M0 -8L-${w} 0L-${w * 0.57} -.8L-${w * 0.81} .5L-1 -2L0 -1Z`,
            pick(['#40552b', '#334932', '#657034', '#28432b']),
          ) +
          l(`M-${w} 0l${w * 0.67} -4`, '#c7b252', 0.64, R(0.2, 0.83)),
      )
    }
    def('fir' + i, s)
    s = glow(4, 0, 14, 4, 'shade', 0.7) + p('M-1 0L-1 -14H1V0Z', '#251912') + e(0, -15, 9, 10, '@shrub')
    for (let j = 0; j < 49; j++) {
      let a = R(0, Math.PI * 2),
        r = R(1, 9),
        x = r * Math.cos(a),
        y = r * Math.sin(a)
      s += e(
        x,
        y - 15,
        R(1, 3.7),
        R(1.3, 3.1),
        x + y > 1
          ? pick(['#17291e', '#222d17', '#2e3a1c'])
          : x + y < -6
            ? pick(['#959037', '#73752e', '#afb047', '#5f782e'])
            : pick(['#465125', '#324e25', '#475f27']),
      )
    }
    def('oak' + i, s)
    s =
      glow(2, 0, 12, 2, 'shade', 0.66) +
      p('M-9 -1L-5 -6L1 -8L6 -6L11 -1L4 1Z', '@rock') +
      p('M-9 -1L-5 -6L1 -8L6 -6L-1 -5L-4 -1Z', '#ad8d5c') +
      p('M-2 -5L6 -6L4 -4L-4 -1Z', '#7d6951') +
      l('M-8 -3L-5 -6L1 -8', '#e5b976', 0.66)
    def('boulder' + i, s)
  }
  def(
    'cypress',
    glow(6, 0, 11, 2, 'shade') +
      p('M-1 0V-6Q-8 -10 0 -40Q7 -15 1 -6V0Z', '#182b1f') +
      p('M-3 -8Q-5 -20 0 -41L-1 -19L-2 -21Z', '#53612c') +
      l('M-4 -15L0 -39', '#ab9548', 0.65),
  )
}
function ridge(y, h, f, lit) {
  let v = 0,
    pts = []
  for (let i = -2; i < 105; i++) {
    v = v * 0.85 + R(-0.19, 0.19)
    let a = i * 0.151
    pts.push([
      i * 4,
      n(y + h * (v + 0.48 * Math.sin(a) + 0.25 * Math.cos(a * 2.3) + 0.26 * Math.sin(a * 0.54))),
    ])
  }
  let s = p('M-8 302L' + pts.map((a) => a.join(' ')).join('L') + 'V311Z', f)
  if (lit)
    s += rep(102, (i) => {
      let [x, y] = pts[i],
        yy = pts[i + 1][1]
      return p(
        `M${x} ${y}L${x + 4} ${yy}l${R(-34, 4)} ${R(9, 46)}Z`,
        yy < y ? lit : '#332831',
        null,
        1,
        R(0.08, 0.51),
      )
    })
  return s
}
function sky() {
  let s = b(0, 58, 390, 162, '@sky') + glow(123, 171, 132, 70, 'sun') + e(123, 170, 16, 16, '#fff3c2')
  s += rep(50, (i) =>
    glow(R(-2, 405), R(110, 181), R(14, 88), R(1, 9), i % 3 ? 'cloud' : 'mist', R(0.05, 0.55)),
  )
  s +=
    ridge(180, 33, '#ae7656', '#ffd294') +
    ridge(196, 40, '#665356', '#eea563') +
    ridge(206, 23, '#3c4145', '#a17e67') +
    glow(129, 185, 163, 51, 'mist', 0.72) +
    glow(119, 159, 64, 47, 'sun', 0.9) +
    glow(119, 159, 123, 11, 'sun', 0.62)
  s += rep(8, (i) =>
    g(R(60, 169), R(127, 153), R(0.4, 1), p('M-7 -2Q-4 -3 0 0Q4 -4 7 -3Q2 -2 0 2Q-2 -1 -7 -2', '#382833')),
  )
  return s
}
function grove(x, y, rx, ry, num, min, max, kind = 'fir') {
  let arr = Array.from({ length: num }, () => {
    let a = R(0, Math.PI * 2),
      r = Math.sqrt(rnd())
    return [n(x + Math.cos(a) * rx * r), n(y + Math.sin(a) * ry * r), n(R(min, max))]
  })
  return arr
    .sort((a, b) => a[1] - b[1])
    .map(([x, y, k]) =>
      use(
        kind === 'mixed'
          ? pick(['oak', 'fir', 'fir']) + ~~R(0, 6)
          : kind === 'cypress'
            ? kind
            : kind + ~~R(0, 6),
        x,
        y,
        k,
      ),
    )
    .join('')
}
function flag(x, y, k) {
  return g(
    x,
    y,
    k,
    l('M0 1V-24', '#382110', 1.35) +
      l('M-.65 -2V-25', '#ffde86', 0.53) +
      p('M0 -23C8 -25 9 -20 22 -24L17 -20L23 -18C13 -14 9 -20 0 -15Z', '@silk', '#702017', 0.55) +
      l('M0 -22Q6 -24 13 -21', '#f77b4d', 0.7) +
      use('pin', 0, -25),
  )
}
function tower(x, y, k, roof = true) {
  let s =
    p('M-14 1L-11 -39L3 -44L13 -39L15 -1L1 5Z', '@stone', '#33251d', 0.9) +
    p('M3 -40L1 5L15 -1L13 -39Z', '#362520', null, 1, 0.75) +
    rep(10, (i) => l(`M-12 ${-3.9 * i}l14 3 12 -4`, '#3f2d21', 0.53, 0.74)) +
    rep(23, (i) => l(`M${R(-10, 0)} -${R(0, 32)}v2`, '#573a23', 0.62, 0.53))
  s +=
    p('M-15 -43L2 -39L16 -44V-35L2 -29L-15 -34Z', '@stone', '#452d20') +
    l('M-15 -43L2 -39L16 -44', '#ffcf85', 1.4)
  s +=
    rep(3, (i) => b(-10 + i * 5, -37 + i * 1.3, 2, 3, '#211b1a')) +
    b(-6, -23, 2.6, 7, '#301e15') +
    b(6, -24, 2.6, 7, '#0b1112') +
    b(-5, -22, 1.2, 4, '#ffbb4f')
  if (roof)
    s +=
      b(-12, -52, 25, 11, '#281a13') +
      rep(4, (i) => b(-12 + 7.35 * i, -52, 2, 11, '@stone')) +
      p('M-18 -51L-1 -65L18 -51L2 -47Z', '#762f1e', '#301b11') +
      p('M-18 -51L-1 -65L2 -47Z', '#cc6635') +
      l('M-18 -51L2 -47L18 -51M-18 -51L-1 -65', '#ffb261', 1.4) +
      flag(-1, -63, 0.93)
  else s += rep(5, (i) => b(i * 6.6 - 15, -49 + Math.min(i, 4 - i) * 2, 4.8, 7, '@stone', '#35241a', 0.7))
  return g(x, y, k, s)
}
function keep() {
  let s =
    grove(226, 207, 72, 16, 37, 0.7, 1.25, 'boulder') +
    tower(208, 186, 0.61) +
    tower(251, 180, 0.7) +
    tower(176, 194, 0.54, false) +
    tower(233, 185, 0.65, false) +
    flag(233, 156, 0.81)
  s +=
    p('M179 176L226 185L275 177V204L224 212L179 204Z', '@stone', '#402d1d') +
    p('M226 185L275 177V204L224 212Z', '#4b3430') +
    rep(17, (i) => b(179 + i * 5.5, 171 + Math.min(i, 16 - i), 3.7, 7, '@stone', '#493020', 0.65)) +
    rep(5, (i) => l(`M179 ${182 + 4 * i}l46 8 51 -9`, '#32231c', 0.65, 0.66))
  s +=
    tower(184, 206, 0.69, false) +
    tower(272, 205, 0.72, false) +
    flag(272, 173, 0.78) +
    tower(208, 205, 0.5, false) +
    tower(240, 205, 0.5, false) +
    p('M216 212V199A8 8 0 0 1 232 199V212Z', '#170e0b', '#e3a665', 1.8)
  return s + grove(283, 214, 32, 8, 17, 0.45, 1, 'boulder') + grove(176, 214, 27, 6, 16, 0.36, 0.8, 'boulder')
}
function terrain() {
  let s = b(0, 218, 390, 480, '@land')
  s += rep(95, (i) =>
    glow(R(0, 390), R(220, 668), R(19, 88), R(4, 27), pick(['field', 'shade', 'field']), R(0.1, 0.68)),
  )
  s += rep(190, (i) => {
    let x = R(0, 390),
      y = R(218, 662),
      k = R(3, 23)
    return g(
      x,
      y,
      1,
      p(
        `M0 0q${k} -${k * 0.45} ${k * 2.3} -${k * 0.46}l-${k * 0.76} ${k * 0.23}h${k}Z`,
        pick(['#c59546', '#ffdb65', '#504629', '#132b1c']),
        null,
        1,
        R(0.04, 0.24),
      ),
    )
  })
  for (let j = 0; j < 16; j++) {
    let d = rep(420, (i) => {
      let x = R(0, 390),
        y = R(217, 668)
      return `M${n(x)} ${n(y)}l${n(R(0.38, 6))} ${n(R(-1.4, 0.8))}`
    })
    s += l(d, pick(['#ffee91', '#211910', '#a8a052', '#2d3318']), R(0.36, 1.6), R(0.12, 0.39))
  }
  return s
}
function river() {
  let d = 'M-8 338C65 367 120 358 189 387S322 422 400 381L402 450C324 472 246 453 175 423S53 407 -11 385Z'
  let s = p(d, '@water', '#393221', 10) + p(d, '@water', '#b2955e', 4) + p(d, '@water', '#d0c790', 1.5)
  s += clip(
    'current',
    d,
    rep(360, (i) => {
      let x = R(-5, 391),
        y = 359 + (65 * x) / 390 + R(-38, 38),
        a = R(2, 24)
      return l(
        `M${x} ${y}q${a / 2} ${R(-1, 3)} ${a} ${R(-1, 4)}`,
        pick(['#f8ffe9', '#acd3b9', '#123e52', '#0c3743']),
        R(0.4, 1.9),
        R(0.15, 0.62),
      )
    }) + glow(194, 410, 55, 24, 'shade', 0.88),
  )
  s += rep(7, (i) =>
    grove(
      ...[
        [51, 393, 56, 5],
        [82, 361, 59, 6],
        [307, 450, 48, 10],
        [366, 400, 40, 6],
        [249, 437, 33, 7],
        [112, 406, 27, 4],
        [251, 407, 28, 4],
      ][i],
      13,
      0.26,
      0.99,
      'boulder',
    ),
  )
  return s
}
function bridge() {
  let d =
    'M-57 3H57V24H47V20A13 13 0 0 0 21 20V25H14V20A14 14 0 0 0 -14 20V24H-21V20A13 13 0 0 0 -47 20V23H-57Z'
  let s = p(d, '#251b18', '#312117', 2) + tr('translate(4 1)', p(d, '@stone', '#3b281d', 1))
  s += rep(3, (i) =>
    g(
      i * 34 - 30,
      20,
      1,
      l('M-14 0A14 14 0 0 1 14 0', '#d09c61', 2) +
        rep(9, (j) => tr('rotate(' + (-83 + j * 20) + ')', l('M0 -12V-16', '#593b27', 0.8))),
    ),
  )
  s +=
    b(-58, -10, 116, 16, '#d7a565', '#543221', 1.4) +
    rep(15, (i) => l(`M${-56 + i * 8} -10v16`, '#664734', 0.8, 0.54))
  s += rep(2, (j) =>
    g(
      0,
      -10 + j * 16,
      1,
      b(-59, -3, 118, 5, '#886344', '#36241c', 0.8) +
        l('M-59 -3H59', '#ffe2a0', 1.5) +
        rep(12, (i) => b(-58 + i * 10, -2, 1, 4, '#493221')) +
        both(b(-61, -7, 6, 9, '@stone', '#34261f', 0.7) + b(-62, -8, 8, 2, '#efbd73')),
    ),
  )
  return tr('translate(175 400) rotate(-34) scale(.87 .94)', s)
}

function road() {
  const curves = [
    [
      [224, 215],
      [228, 247],
      [104, 221],
      [96, 269],
    ],
    [
      [96, 269],
      [84, 318],
      [284, 294],
      [247, 346],
    ],
    [
      [247, 346],
      [212, 381],
      [151, 412],
      [112, 445],
    ],
    [
      [112, 445],
      [62, 488],
      [346, 468],
      [284, 528],
    ],
    [
      [284, 528],
      [242, 576],
      [124, 546],
      [86, 606],
    ],
    [
      [86, 606],
      [60, 644],
      [165, 657],
      [151, 689],
    ],
  ]
  let s = '',
    border = '',
    slabs = ''
  for (let j = 0; j < curves.length; j++) {
    let ar = curves[j]
    let w = 5 + j * 1.7
    let d = 'M' + ar[0] + 'C' + ar.slice(1).join(' ')
    border += l(d, '#2a2016', w * 2 + 5, 0.57) + l(d, '#b69357', w * 2 + 2, 0.82)
    s += l(d, '#805832', w * 2)
    function point(t) {
      const [a, b, c, d] = ar
      let x = 0,
        y = 0
      for (let i = 0; i < 2; i++) {
        let k =
          (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t ** 2 * c[i] + t ** 3 * d[i]
        if (i) y = k
        else x = k
      }
      return [x, y]
    }
    let steps = [23, 30, 19, 30, 24, 13][j]
    function pos(i, side) {
      let t = i / steps,
        [x, y] = point(t),
        [u, v] = point(t + 0.001),
        angle = Math.atan2(v - y, u - x)
      return n(x - Math.sin(angle) * side * w) + ',' + n(y + Math.cos(angle) * side * w)
    }
    let last = [0, 0, 0, 0, 0],
      mid = [-1, -0.74, -0.1, 0.72, 1]
    for (let i = 1; i <= steps; i++) {
      let dx = i === steps ? 0 : 1
      let end = [i, i + R(-0.22, 0.28) * dx, i + R(-0.33, 0.33) * dx, i + R(-0.27, 0.24) * dx, i]
      let next = [R(-1.05, -0.96), R(-0.83, -0.66), R(-0.35, 0.39), R(0.61, 0.81), R(0.95, 1.06)]
      for (let f = 0; f < 4; f++) {
        let edge = f === 0 || f === 3,
          pt = [
            pos(last[f], mid[f]),
            pos(last[f + 1], mid[f + 1]),
            pos(end[f + 1], next[f + 1]),
            pos(end[f], next[f]),
          ]
        slabs +=
          p(
            'M' + pt.join('L') + 'Z',
            edge
              ? pick(['#e9bc73', '#e2b67c', '#c39558'])
              : pick(['#ab804b', '#c4975b', '#d6ac6e', '#b49561', '#b08551', '#cd9e64']),
            '#6a4b2e',
            0.64,
          ) + l('M' + pt[0] + 'L' + pt[1], '#ffdc94', 0.43, 0.82)
      }
      last = end
      mid = next
    }
  }
  return border + s + slabs
}
function camp() {
  function tent(x, y, k) {
    return g(
      x,
      y,
      k,
      glow(5, 0, 38, 7, 'shade') +
        p('M-29 -7L-12 -31L13 -26L32 -1L9 5L-28 1Z', '#c5a571', '#332415', 1.1) +
        p('M-29 -7L-12 -31L13 -26L-6 -1Z', '#f6d08e') +
        p('M-6 -1L13 -26L32 -1L10 5Z', '#885132') +
        p('M-3 1Q10 -9 13 -26L22 1L10 6Z', '#26170f') +
        p('M-6 -1L13 -26Q7 -3 1 3Z', '#f8c981') +
        p('M11 -26L-2 -29L-19 -4L-16 -3L-1 -26Z', '#b0854e') +
        l('M-29 -7L-12 -31L13 -26L32 -1M-5 0L13 -26', '#ffe7ac', 1.1) +
        l('M10 5L13 -29M-15 -30L-34 -1M-6 -1L-11 7M29 -2L34 5', '#633a21', 0.94) +
        l('M-29 -7L-6 -1', '#982619', 2),
    )
  }
  return (
    tent(36, 503, 0.76) +
    tent(81, 516, 0.62) +
    tent(38, 543, 1.09) +
    flag(22, 509, 1.13) +
    grove(90, 550, 18, 4, 7, 0.25, 0.52, 'boulder') +
    glow(90, 541, 30, 26, 'fire') +
    p('M85 547Q82 543 88 536L89 539L92 530Q98 541 94 547Z', '#ffa124') +
    e(90, 544, 2.8, 5, '#fff4a3') +
    dust(81, 522, 20, 21, 10)
  )
}
function scene() {
  landscape()
  let s = sky() + terrain()
  s += grove(36, 228, 112, 16, 70, 0.42, 1.4) + grove(349, 231, 70, 19, 72, 0.45, 1.52) + keep()
  s +=
    grove(45, 277, 35, 35, 35, 0.6, 1.32, 'mixed') +
    grove(312, 256, 80, 24, 67, 0.38, 1.22, 'mixed') +
    grove(154, 286, 38, 10, 13, 0.35, 0.84, 'cypress') +
    grove(48, 332, 62, 15, 55, 0.71, 1.45, 'fir') +
    grove(379, 339, 39, 50, 46, 0.78, 1.82, 'mixed')
  s +=
    grove(322, 321, 33, 8, 17, 0.61, 1.15, 'boulder') +
    tower(316, 317, 1) +
    grove(344, 331, 17, 7, 7, 0.36, 0.9, 'boulder') +
    grove(286, 327, 15, 8, 5, 0.6, 1.17, 'cypress')
  s += river() + road() + glow(188, 416, 58, 28, 'shade', 0.53) + bridge()
  s += grove(232, 392, 12, 5, 9, 0.28, 0.93, 'boulder') + grove(145, 436, 10, 4, 8, 0.34, 0.86, 'boulder')
  s += l('M161 431q7 2 14 -2m-10 4h9m11 -14q6 1 13 -3m-3 5h6m-104 -30q11 2 17 1m78 27h3', '#fbeabd', 1, 0.7)
  s += grove(44, 382, 24, 4, 7, 0.2, 0.66, 'boulder') + grove(305, 427, 16, 3, 5, 0.35, 0.85, 'boulder')
  s += rep(75, (i) => {
    let [x, y] = pick([
      [181, 523],
      [254, 466],
      [287, 380],
      [92, 323],
      [88, 564],
      [217, 595],
      [136, 490],
      [40, 445],
      [340, 596],
    ])
    return g(
      x + R(-29, 29),
      y + R(-10, 11),
      R(0.45, 1.2),
      l('M-3 -3L0 0L2 -5M0 0L5 -3', '#34391e', 1.1, 0.72) +
        l('M-3 -4L0 0L1 -6', '#e2bd5b', 0.68, 0.64) +
        e(1, -5, 0.98, 1.1, pick(['#ffe289', '#af3c21', '#dc932d'])),
    )
  })
  s +=
    grove(338, 383, 56, 12, 41, 0.6, 1.27, 'mixed') +
    grove(66, 425, 38, 8, 13, 0.58, 0.97, 'mixed') +
    grove(15, 461, 32, 23, 40, 0.63, 1.6, 'fir')
  s +=
    grove(351, 492, 39, 28, 46, 0.7, 1.65, 'mixed') +
    grove(341, 546, 27, 18, 12, 0.8, 1.55, 'cypress') +
    grove(353, 567, 59, 18, 28, 0.8, 1.5, 'boulder')
  s +=
    camp() +
    grove(10, 589, 42, 22, 24, 1, 2, 'mixed') +
    grove(306, 610, 93, 23, 62, 0.84, 2, 'fir') +
    grove(389, 656, 62, 32, 35, 0.9, 2.7, 'mixed') +
    grove(-9, 650, 42, 24, 24, 1, 2.5, 'fir')
  s +=
    b(0, 169, 390, 148, '@fog') +
    G(
      rep(19, (i) => glow(R(0, 390), R(213, 303), R(48, 129), R(5, 23), 'mist', R(0.15, 0.55))),
      'id="fogBank"',
    )
  s += b(0, 56, 390, 650, '@vign') + grain(0, 58, 390, 620, 0.9)
  return s
}
function lock(x, y) {
  return g(
    x,
    y,
    1,
    l('M-3 -1V-4A3 3 0 0 1 3 -4V0', '#f5e4bb', 1.7) +
      p(cut(-5, -1, 10, 8, 1), '@foil') +
      l('M0 2V4', '#331e16', 1.7),
  )
}
function stop(x, y, index, name, k, dx, dy) {
  let on = index === 3,
    done = index < 3,
    metal = index < 4 ? '@gold' : '@steel'
  let s =
    glow(2, 16, 36, 16, 'shade') +
    e(0, 4, 22, 22, '@bar', '#362111', 1.6) +
    e(0, 1, 22, 22, metal, '#3a1c08', 1) +
    e(0, 0, 19, 19, '#421a0e', metal, 0.62) +
    e(0, 0, 16.8, 16.8, done ? '@coin' : on ? '@red' : '#35343a', metal, 1.8)
  s += serif(0, 6.7, roman[index], index === 2 ? 15.5 : 17, done ? '#491b0e' : ivory)
  s += rep(4, (i) => use('pin', 21 * Math.cos((i * Math.PI) / 2), 21 * Math.sin((i * Math.PI) / 2), 1))
  if (!on)
    s +=
      e(14, 16, 9.5, 9.5, done ? '@red' : '#2b2423', metal, 1.45) +
      (done ? l('M9 16L12 19L19 12', '#fff4c3', 2.2) : lock(14, 15.5))
  else
    s =
      G(glow(0, 0, 55, 54, 'fire', 0.96), 'id="beacon"') +
      e(0, 0, 25.8, 25.8, null, '#ffea91', 1) +
      s +
      use('star', -14, -16, 0.68)
  let size = on ? 17 : 15
  return g(
    x,
    y,
    1,
    glow(dx, dy - 4, 74, 20, 'shade', 0.68) +
      glow(dx, dy - 4, 67, 18, 'shade', 0.75) +
      text(dx, dy, name, size, '#1e130f', 700, 'middle', S, 0, 'stroke="#20140c" stroke-width="2.8"') +
      serif(dx, dy, name, size, on ? '#fff1a7' : ivory) +
      g(0, 0, k, s),
    'id="stop' + roman[index] + '"',
  )
}
// The illustrative position has 5 + 3 + 2 + 1 stitches.
function path() {
  let s = b(0, 0, 390, 844, ink) + scene() + heading('Signifer’s March', 137, 28, 101)
  s += stop(224, 218, 5, 'The Battle', 0.83, 78, 6) + stop(96, 269, 4, 'The Augur', 0.88, 79, 5)
  s +=
    stop(112, 445, 2, 'The Signal', 1, 82, 5) +
    stop(284, 528, 1, 'The Camp', 1, -83, 5) +
    stop(86, 606, 0, 'The March', 1.04, 87, 6)
  s +=
    glow(247, 302, 53, 64, 'fire', 0.86) +
    dust(213, 269, 66, 68, 29) +
    g(
      247,
      346,
      1,
      l('M13 -31V-98', '#2e1409', 4) +
        l('M13 -31V-98', '#eac879', 2.2) +
        use('pin', 13, -98, 2) +
        p('M13 -93C27 -99 34 -86 50 -93L43 -82L51 -71C36 -65 27 -78 13 -71Z', '@silk', '@gold', 1.5) +
        diamond(26, -82, 5) +
        use('horse', -3, -54, 0.85),
    ) +
    stop(247, 346, 3, 'The Pay', 1.26, -86, 6)
  lin('bottom', '100e10/0 100e10/.91 100e10')
  s +=
    b(0, 613, 390, 95, '@bottom') +
    g(
      195,
      665,
      1,
      p('M-181 -18H181L170 0L181 18H-181L-170 0Z', '@silk', '#37121a', 1.4) +
        b(-168, -16, 336, 1, '@rule') +
        b(-168, 15, 336, 1, '@rule') +
        grain(-167, -17, 334, 34, 0.8) +
        text(-151, 5, '11 / 22 stitches', 13.6, ivory, 700, 'start') +
        rep(22, (i) =>
          g(
            -29 + 8.4 * i,
            0,
            1,
            l('M-3 -5L1 0L-3 5', '#3a0811', 3.6) +
              l('M-3 -6L1 -1L-3 5', i < 11 ? '@foil' : '#c78274', 2.25, i < 11 ? 1 : 0.44) +
              l('M-3 -6L1 -1', i < 11 ? '#fff4c0' : '#5c1820', 0.58),
          ),
        ),
    )
  return s + button('Continue  ·  The Pay') + nav(3)
}

function svg(w, h, body, title, scale = 2) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round" role="img"><title>${title}</title>\n<defs>${defs}</defs>\n${body}</svg>`.replace(
    /(-?\d+\.\d{4,})/g,
    (x) => n(+x),
  )
}
const screens = [
  ['path', 'Signifer’s March', 'Learn', path, 'Stop IV, The Pay, with 11 of 22 stitches earned.'],
  [
    'lamps',
    'Seven Lamps',
    'Daily puzzle',
    lamps,
    'An 18-day streak. Four lamps lit. White to move in Friday’s discovered check puzzle.',
  ],
  ['ranks', 'Ranks', 'Progression', ranks, 'Centurio, 4,720 XP. The ten ranks run from Tiro to Legatus.'],
  ['rankup', 'Rank up', 'Promotion', rankup, 'Promoted to Primus Pilus at 5,500 XP.'],
]
const motion = `<style>
@media (prefers-reduced-motion:no-preference) {
 #flame0,#flame1,#flame2,#flame3 { transform-origin:0 0; animation:flicker 1.27s ease-in-out infinite alternate }
 #flame1 { animation-duration:1.06s;animation-delay:-.8s }
 #flame2 { animation-duration:1.62s;animation-delay:-.45s }
 #flame3 { animation-duration:1.14s;animation-delay:-.26s }
 #beacon,#xpTip,#burst { animation:shine 2.25s ease-in-out infinite alternate }
 #fogBank {animation:drift 13s ease-in-out infinite alternate}
 #embers {animation:float 4.2s ease-in-out infinite alternate}
 @keyframes flicker {0%,100%{transform:skewX(-4deg) scaleY(.94)} 28%{transform:skewX(3deg) scaleY(1.04)} 63%{transform:skewX(-1deg) scaleY(.97)} 79%{transform:skewX(3deg) scaleY(1.08)}}
 @keyframes shine {from{opacity:.62} to{opacity:1}}
 @keyframes drift {from{transform:translateX(-7px)}to{transform:translateX(9px)}}
 @keyframes float {from{transform:translateY(4px);opacity:.65}to{transform:translateY(-8px);opacity:1}}
}
</style>`
async function render([id, name, label, fn, desc]) {
  seed = 475
  defs = ''
  common()
  branch()
  horse()
  shield()
  helmet()
  ranksArt()
  const master = svg(390, 844, fn(), 'Legio Chess · ' + name).replace(
    '</title>',
    '</title><desc>' + desc + '</desc>\n',
  )
  const ids = [...master.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  const refs = [...master.matchAll(/(?:url\(#|href="#)([\w-]+)/g)].map((m) => m[1])
  if (
    new Set(ids).size !== ids.length ||
    refs.some((ref) => !ids.includes(ref)) ||
    /NaN|undefined|<image|Infinity/.test(master)
  )
    throw Error('Invalid SVG: ' + id)
  writeFileSync(id + '.svg', master.replace('</defs>', motion + '</defs>'))
  const result = await sharp(Buffer.from(master))
    .png()
    .toFile(id + '.png')
  if (result.width !== 780 || result.height !== 1688) throw Error('Invalid dimensions')
  console.log(name, result.width, result.height)
}
async function sheet() {
  defs = ''
  seed = 211
  common()
  horse()
  shield()
  const w = 1716,
    h = 998
  const pos = (i) => 39 + i * 416
  let base =
    b(0, 0, w, h, '#100e11') +
    b(0, 0, w, 99, '@chrome') +
    grain(0, 0, w, 99, 0.31) +
    use('shield', 59, 46, 1.22) +
    serif(96, 54, 'LEGIO CHESS', 24, '@foil', 700, 'start', 2.5) +
    b(329, 46, 1027, 1, '@rule') +
    cap(1677, 51, '390 × 844     /     2×', 14, gold, 2.4, 'end')
  base += screens
    .map(([id, name, label], i) =>
      g(
        pos(i),
        93,
        1,
        b(-2, -2, 394, 848, '#0c0809', '#986633', 1) +
          b(-1, -1, 392, 846, '#160e0e') +
          serif(0, 880, roman[i], 15, gold, 500, 'start') +
          diamond(32, 875, 3) +
          cap(47, 880, label.toUpperCase(), 12.4, '#f0dbb1', 2, 'start'),
      ),
    )
    .join('')
  const art = svg(w, h, base, 'Legio Chess')
  const info = await sharp(Buffer.from(art))
    .composite(screens.map(([id], i) => ({ input: id + '.png', left: pos(i) * 2, top: 186 })))
    .png()
    .toFile('game_sheet.png')
  console.log('Sheet', info.width, info.height)
}
function gallery() {
  const page = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Legio Chess · Game screens</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#100e11;color:#ffeac1;font:15px "Avenir Next",Arial,sans-serif}
header{background:linear-gradient(#2c1a1b,#151012);padding:24px;text-align:center;border-bottom:1px solid #604329}
h1{margin:0;font:700 20px Georgia,serif;letter-spacing:3px}main{display:flex;justify-content:center;flex-wrap:wrap;gap:32px 24px;padding:28px 0}
figure{margin:0;width:min(390px,100vw)}img{width:100%;height:auto;display:block;outline:1px solid #835a32}
figcaption{padding:14px 8px 0;display:flex;gap:16px;align-items:baseline}strong{flex:1;font:700 17px Georgia,serif}a{color:#ecc477;text-underline-offset:4px;font-size:13px}
</style></head><body>
<header><h1>LEGIO CHESS</h1></header><main>
${screens.map(([id, name, label, fn, desc]) => `<figure><img src="${id}.svg" width="390" height="844" alt="${desc}"><figcaption><strong>${name}</strong><a href="${id}.svg" aria-label="${name} SVG">SVG</a><a href="${id}.png" aria-label="${name} PNG">PNG</a></figcaption></figure>`).join('\n')}
</main></body></html>`
  writeFileSync('index.html', page)
}
for (const screen of screens) await render(screen)
await sheet()
gallery()
