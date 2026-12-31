// Hoa văn vẽ bằng canvas (gỗ, đá, vữa…) và vật liệu cho hiện vật
import { roomById, SURFACE } from './plan.js'
let seed = 1947
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c }
export function texture(T, cv, { repeat = false, srgb = true, aniso = 8 } = {}) {
  const t = new T.CanvasTexture(cv); if (srgb) t.colorSpace = T.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = aniso; return t
}
const grain = (c, w, h, n) => { const im = c.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const k = (rnd() - .5) * n; d[i] += k; d[i + 1] += k; d[i + 2] += k } c.putImageData(im, 0, 0) }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, v * k | 0))).join()})` }

const oak = base => canvas(1024, 1024, (c, w, h) => { // sàn gỗ xương cá
  c.fillStyle = shade(base, .55); c.fillRect(0, 0, w, h)
  const L = 256, W = 64
  c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); const k = Math.SQRT2; c.scale(1 / k * 1.0, 1 / k * 1.0); c.scale(k * .7071 * 2 ** .5, k * .7071 * 2 ** .5)
  c.restore()
  // thanh thẳng so le, lặp khít hai chiều
  for (let x = 0; x < w; x += W) { const off = (x / W * 5 % 8) * 64; for (let y = 0; y < h; y += L * 2) for (const dy of [off - h, off]) {
    const Y = y + dy, t = .86 + rnd() * .26; c.fillStyle = shade(base, t); c.fillRect(x + 1, Y + 1, W - 2, L * 2 - 2)
    c.save(); c.beginPath(); c.rect(x + 1, Y + 1, W - 2, L * 2 - 2); c.clip()
    for (let i = 0; i < 46; i++) { c.fillStyle = rnd() < .55 ? '#2a140518' : '#ffe0a812'; const gx = x + rnd() * W; c.fillRect(gx, Y + rnd() * L, 1 + rnd() * 1.4, 60 + rnd() * 400) }
    if (rnd() < .2) { c.strokeStyle = '#3a1c0a30'; for (let r = 3; r < 14; r += 3) { c.beginPath(); c.ellipse(x + W / 2, Y + 200, r * .6, r * 1.8, 0, 0, 7); c.stroke() } }
    c.restore()
  } }
  grain(c, w, h, 9)
})
const stone = base => canvas(1024, 1024, (c, w, h) => {
  const n = 4, s = w / n
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = shade(base, .95 + rnd() * .09); c.fillRect(i * s, j * s, s, s) }
  for (let i = 0; i < 2600; i++) { c.fillStyle = ['#7d6b5218', '#ffffff20', '#9c866418'][rnd() * 3 | 0]; const r = 1 + rnd() * 5; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, r, r * .6, rnd() * 3, 0, 7); c.fill() }
  c.fillStyle = '#6b58403c'; for (let i = 0; i < n; i++) { c.fillRect(i * s, 0, 2, h); c.fillRect(0, i * s, w, 2) }
  grain(c, w, h, 7)
})
const hallFloor = base => canvas(2048, 2048, (c, w) => { // nền đá sảnh tròn: các vòng đồng tâm và ngôi sao chìm
  const m = w / 17.6, o = w / 2; c.fillStyle = shade(base, 1); c.fillRect(0, 0, w, w)
  const ring = (r0, r1, n, a, b) => { for (let i = 0; i < n; i++) { c.fillStyle = shade(i % 2 ? a : b, .97 + rnd() * .06); c.beginPath(); c.arc(o, o, r1 * m, i * 2 * Math.PI / n, (i + 1) * 2 * Math.PI / n + .002); c.arc(o, o, r0 * m, (i + 1) * 2 * Math.PI / n, i * 2 * Math.PI / n, true); c.fill() } }
  ring(7.6, 13, 48, '#ac9b7e', '#a59475'); ring(7.25, 7.6, 96, '#7a3a2a', '#8a4431'); ring(6.2, 7.25, 32, '#b3a285', '#a99878'); ring(4.9, 6.2, 32, '#a2906f', '#ac9b7e'); ring(4.72, 4.9, 64, '#7a3a2a', '#8a4431'); ring(0, 4.72, 16, '#b3a285', '#a99878')
  c.strokeStyle = '#6b584050'; c.lineWidth = 1.5; for (const r of [4.72, 4.9, 6.2, 7.25, 7.6]) { c.beginPath(); c.arc(o, o, r * m, 0, 7); c.stroke() }
  for (let i = 0; i < 6000; i++) { c.fillStyle = ['#7d6b5216', '#ffffff1c', '#9c866416'][rnd() * 3 | 0]; const r = 1 + rnd() * 5; c.beginPath(); c.ellipse(rnd() * w, rnd() * w, r, r * .6, rnd() * 3, 0, 7); c.fill() }
  grain(c, w, w, 6)
})
const plaster = (base, amt = 1) => canvas(512, 512, (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 700; i++) { c.fillStyle = rnd() < .5 ? `rgba(255,250,235,${.010 * amt})` : `rgba(40,25,10,${.010 * amt})`; const x = rnd() * w, y = rnd() * h, r = 10 + rnd() * 46; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { c.beginPath(); c.ellipse(x + dx, y + dy, r, r * .75, rnd() * 3, 0, 7); c.fill() } }
  grain(c, w, h, 7 * amt)
})
const plain = (hex, n = 6) => canvas(128, 128, (c, w, h) => { c.fillStyle = hex; c.fillRect(0, 0, w, h); grain(c, w, h, n) })

export function surfaceTexture(T, m) {
  const [k, id] = m.split(':'), rep = { repeat: true }
  if (k === 'wall') return texture(T, plaster(roomById[id].wall), rep)
  if (k === 'trim') return texture(T, plain(roomById[id].accent), rep)
  if (k === 'oak' || k === 'oakDark') return texture(T, oak(SURFACE[k]), rep)
  if (k === 'stone') return texture(T, stone(SURFACE[k]), rep)
  if (k === 'stoneHall') return texture(T, hallFloor(SURFACE[k]))
  if (k === 'jambFloor') return texture(T, oak(SURFACE[k]), rep)
  if (k === 'ceiling' || k === 'rib' || k === 'jamb') return texture(T, plaster(SURFACE[k], .6), rep)
  return texture(T, plain(SURFACE[k] || '#888888'), rep)
}

export function exhibitMaterials(T) {
  const std = (color, roughness = .8, metalness = 0, x = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...x })
  const D = { side: T.DoubleSide }
  const mapTex = texture(T, canvas(676, 460, (c, w, h) => {
    c.fillStyle = '#e8d9b2'; c.fillRect(0, 0, w, h); c.lineWidth = 1
    for (let k = 0; k < 7; k++) for (let r = 12; r < 120; r += 13) { const cx = [90, 230, 380, 520, 620, 300, 130][k], cy = [100, 60, 130, 80, 240, 370, 330][k]; c.strokeStyle = '#a9743c70'; c.beginPath(); for (let a = 0; a <= 6.3; a += .15) { const q = r * (1 + .18 * Math.sin(a * 3 + k) + .1 * Math.sin(a * 7 + k * 2)); c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * .8) } c.stroke() }
    c.strokeStyle = '#4f86a0'; c.lineWidth = 4; for (const y of [150, 300]) { c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(200, y - 90, 300, y + 130, w, y + 20); c.stroke() }
    c.strokeStyle = '#a52f1d'; c.lineWidth = 6; for (const [a, b, d, e] of [[120, 380, 250, 250], [330, 330, 300, 210], [560, 330, 450, 190]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a, e, d, e); c.stroke() }
    c.strokeStyle = '#5b4a3066'; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * w / 6, 0); c.lineTo(i * w / 6, h); c.stroke() } grain(c, w, h, 12)
  }))
  return {
    bark: std('#5a4431', .95), leaf: std('#3f6a35', .85, 0, D), leaf2: std('#5b8040', .85, 0, D), grass: std('#69804a', 1), earth: std('#a57f55', 1), wood: std('#8a5a34', .7), woodDark: std('#553521', .7), stone: std('#8d877c', .95),
    bamboo: std('#c79c5a', .65), bamboo2: std('#a97f43', .7), dark: std('#241c17', .75), thatch: std('#b48d54', 1), thatch2: std('#957142', 1), clay: std('#8e4e30', .75),
    silk: std('#efe8d8', .7, 0, D), silk2: std('#dfd4bd', .7, 0, D), silkGreen: std('#8a9468', .7, 0, D), rope: std('#cbb48a', .95), crate: std('#9a7446', .85), strap: std('#4a4a30', .9), olive: std('#5b6140', .75),
    steelDark: std('#3c3d3e', .45, .7), steel: std('#a9abad', .32, .9), gun: std('#2f3338', .38, .8), copper: std('#b06a3e', .35, .9), brass: std('#c79b4a', .32, .9), oliveMetal: std('#59603d', .5, .25), tubeIn: std('#1c1c1a', .8, 0, D),
    navy: std('#66747d', .6, .25), navy2: std('#55626b', .65, .2), deck: std('#7d6246', .85), rubber: std('#25241f', .85), rubber2: std('#33312b', .9), glassDark: std('#26343c', .12, .2), cloth: std('#cfc7b0', .9, 0, D),
    map: std('#ffffff', .95, 0, { map: mapTex }), leather: std('#7b4f2c', .6), leatherDark: std('#4d301c', .6), bakelite: std('#1b1a19', .3), paper: std('#f0e4c6', .95), pencil: std('#b33a24', .6), enamel: std('#f2efe4', .35), panelDark: std('#2d3128', .55, .2), redPaint: std('#b02a1a', .5), linen: std('#d8c9a8', 1),
    lampGlass: std('#ffffff', .05, 0, { transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false }), flame: new T.MeshBasicMaterial({ color: '#ffcf6a' }),
    stock: std('#7d4a27', .5), quilt: std('#77764c', .95, 0, D), quiltEdge: std('#5b5a38', .95), weave: std('#b9935a', .85, 0, D), granite: std('#b9b1a3', .8), graniteDark: std('#77706a', .7), gold: std('#e0ae45', .28, .9), bronze: std('#7a4c2b', .42, .75), bronzeLight: std('#9a6638', .42, .75)
  }
}
