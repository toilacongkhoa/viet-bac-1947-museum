// Vẽ bảng chữ, nhãn và minh hoạ lên canvas để dán vào không gian 3D
import { canvas } from './textures.js'
import { ROOMS, roomById, DOORS, outline } from './plan.js'
const F = '"Be Vietnam Pro","Segoe UI",sans-serif'
const INK = '#2b1b12', PAPER = '#fbf1dc', RED = '#a52f1d', GOLD = '#ffd48b', CREAM = '#fff1d9'

function wrap(c, text, x, y, width, line, max = 99) { // trả về y của dòng kế tiếp
  let cur = '', n = 0
  const words = text.split(' ')
  for (let i = 0; i < words.length; i++) {
    const t = cur ? cur + ' ' + words[i] : words[i]
    if (c.measureText(t).width > width && cur) { if (++n >= max) { c.fillText(cur + '…', x, y); return y + line } c.fillText(cur, x, y); y += line; cur = words[i] } else cur = t
  }
  if (cur) c.fillText(cur, x, y)
  return y + line
}
const font = (c, w, s) => { c.font = `${w} ${s}px ${F}` }
const star = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? r * .382 : r, a = i * Math.PI / 5; c.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k) } c.closePath(); c.fill() }

export function floorPlan(c, w, h, accent = true) {
  const s = Math.min(w / 44, h / 38), ox = w / 2, oz = h / 2 + s * 1
  const X = x => ox + x * s, Z = z => oz + z * s
  for (const r of ROOMS) {
    c.beginPath(); for (const p of outline(r)) for (let i = 0; i <= (p.n || 1); i++) { const [x, z] = p.at(p.len * i / (p.n || 1)); c.lineTo(X(x), Z(z)) } c.closePath()
    c.fillStyle = r.wall; c.fill(); c.strokeStyle = INK; c.lineWidth = s * .28; c.stroke()
  }
  for (const d of DOORS) { c.fillStyle = PAPER; const t = d.a === 'r4' || d.b === 'r4' ? 1.4 : .9; if (d.axis === 'x') c.fillRect(X(d.at) - t * s / 2, Z(d.c - d.w / 2), t * s, d.w * s); else c.fillRect(X(d.c - d.w / 2), Z(d.at) - t * s / 2, d.w * s, t * s) }
  c.textAlign = 'center'
  for (const r of ROOMS) { const x = X((r.x0 + r.x1) / 2), z = Z((r.z0 + r.z1) / 2), dark = ['lobby', 'r4'].includes(r.id); c.fillStyle = dark ? INK : '#fff8ea'; font(c, 800, s * (r.n ? 2.7 : 1.2)); c.fillText(r.n || 'SẢNH', x, z + s * .4); if (r.n) { font(c, 600, s * .82); wrap(c, r.title, x, z + s * 1.7, s * 9, s * 1.05) } }
}

export function drawPanel(key, w, h, data) {
  const [kind, id, extra] = key.split(':'), { content, sources, relief, map, credits } = data
  const ppm = kind === 'label' ? 620 : kind === 'sign' ? 260 : kind === 'art' ? 420 : kind === 'plate' ? 420 : kind === 'title' ? 260 : 300
  return canvas(Math.round(w * ppm), Math.round(h * ppm), (c, W, H) => {
    c.textBaseline = 'alphabetic'
    const paper = () => { c.fillStyle = PAPER; c.fillRect(0, 0, W, H) }
    const item = data.items[id]
    if (kind === 'label') {
      paper(); const room = roomById[id.slice(0, 2)], p = W * .085; c.fillStyle = room.accent; c.fillRect(0, 0, W, H * .018)
      font(c, 600, W * .046); c.fillStyle = RED; c.fillText(item.date, p, H * .1)
      font(c, 800, W * .083); c.fillStyle = INK; const y = wrap(c, item.title, p, H * .178, W - 2 * p, W * .1)
      font(c, 400, W * .057); c.fillStyle = '#4a3627'; wrap(c, item.short, p, y + W * .02, W - 2 * p, W * .083)
      font(c, 600, W * .042); c.fillStyle = '#8a7358'; c.fillText('Bấm để đọc thêm', p, H * .955)
    } else if (kind === 'plate') {
      c.fillStyle = '#2a221d'; c.fillRect(0, 0, W, H); c.fillStyle = GOLD; c.textAlign = 'center'; let s = H * .3; font(c, 800, s); while (c.measureText(item.title).width > W * .9) font(c, 800, --s); c.fillText(item.title, W / 2, H * .48)
      font(c, 400, H * .17); c.fillStyle = '#dcc6a2'; c.fillText(item.kind === 'sa' ? '' : id === 'r4-sa-ban' ? 'Bấm để xem diễn biến' : 'Mô hình minh họa', W / 2, H * .78)
    } else if (kind === 'sign') {
      const to = roomById[id]; c.fillStyle = '#2a221d'; c.fillRect(0, 0, W, H); c.fillStyle = to.n ? to.wall : RED; c.fillRect(0, 0, H, H); c.textAlign = 'center'; c.fillStyle = to.id === 'r4' ? INK : '#fff8ea'
      if (to.n) { font(c, 800, H * .66); c.fillText(to.n, H / 2, H * .74) } else star(c, H / 2, H / 2, H * .3)
      c.textAlign = 'left'; c.fillStyle = CREAM; let s = H * .36; font(c, 600, s); while (c.measureText(to.title).width > W - H * 1.6) font(c, 600, --s); c.fillText(to.title, H * 1.3, H * .63)
    } else if (kind === 'title' && id === 'lobby') {
      c.textAlign = 'center'; c.fillStyle = RED; star(c, W / 2, H * .15, H * .13); font(c, 800, H * .5); c.letterSpacing = H * .05 + 'px'; c.fillText('VIỆT BẮC 1947', W / 2, H * .72); c.letterSpacing = '0px'; font(c, 600, H * .15); c.fillStyle = '#5e4632'; c.fillText('Bảo tàng số chiến dịch Việt Bắc thu – đông', W / 2, H * .94)
    } else if (kind === 'title') {
      const r = roomById[id], light = id === 'r4', room = content.rooms.find(q => q.id === id); const p = W * .04
      if (light) { c.fillStyle = PAPER; c.fillRect(0, 0, W, H) }
      c.fillStyle = light ? RED : '#fff8ea'; font(c, 800, H * .34); c.fillText(r.n, p, H * .31); font(c, 800, H * .098); const y = wrap(c, r.title, p + H * (r.n === 1 ? .2 : .28), H * .145, W - 2 * p - H * .28, H * .12)
      c.fillStyle = light ? '#4a3627' : '#fff3dd'; font(c, 400, H * .051); wrap(c, room.intro, p, Math.max(y, H * .44), W - 2 * p, H * .078)
    } else if (kind === 'intro') {
      paper(); const p = W * .07; c.fillStyle = RED; font(c, 800, H * .1); c.fillText('Chào bạn', p, H * .17); c.fillStyle = INK; font(c, 400, H * .054); wrap(c, content.museum.intro, p, H * .29, W - 2 * p, H * .083)
    } else if (kind === 'map') {
      paper(); c.fillStyle = INK; font(c, 800, H * .07); c.fillText('Sơ đồ phòng', W * .05, H * .115); c.save(); c.translate(W * .04, H * .13); floorPlan(c, W * .92, H * .85); c.restore()
    } else if (kind === 'timeline') {
      paper(); c.fillStyle = INK; font(c, 800, H * .085); c.fillText('Dòng thời gian', W * .03, H * .14); const n = 6, cw = W * .94 / n
      content.timeline.slice(0, 12).forEach((t, i) => { const x = W * .03 + (i % n) * cw, y = H * (.27 + (i / n | 0) * .37); c.fillStyle = '#c9a97a'; c.fillRect(x, y, cw, 3); c.fillStyle = RED; c.beginPath(); c.arc(x + 8, y + 1.5, 9, 0, 7); c.fill(); font(c, 800, H * .046); c.fillText(t.date, x, y + H * .085); c.fillStyle = INK; font(c, 400, H * .037); wrap(c, t.text, x, y + H * .14, cw * .88, H * .05) })
    } else if (kind === 'numbers') {
      c.fillStyle = '#5e1a10'; c.fillRect(0, 0, W, H); c.fillStyle = GOLD; font(c, 800, H * .075); c.fillText('Chiến dịch qua những con số', W * .04, H * .13); const ns = data.items['r6-con-so'].numbers
      ns.forEach((n, i) => { const x = W * (.04 + (i % 3) * .32), y = H * (.36 + (i / 3 | 0) * .31); c.fillStyle = CREAM; let s = H * .16; font(c, 800, s); while (c.measureText(n.value).width > W * .29) font(c, 800, --s); c.fillText(n.value, x, y); c.fillStyle = '#f0cfae'; font(c, 400, H * .042); wrap(c, n.label, x, y + H * .062, W * .28, H * .056) })
      c.fillStyle = '#e0b896'; font(c, 400, H * .034); c.fillText('Theo Báo Quân đội nhân dân và Báo Nhân Dân. ' + data.items['r6-con-so'].facts[0], W * .04, H * .955)
    } else if (kind === 'sources') {
      paper(); const p = W * .05; c.fillStyle = INK; font(c, 800, H * .075); c.fillText('Nguồn tư liệu', p, H * .13); c.fillStyle = '#4a3627'; font(c, 400, H * .036); let y = H * .22
      const hosts = {}; for (const s of content.sources) { const k = new URL(s.url).hostname.replace(/^www\./, ''); hosts[k] = (hosts[k] || 0) + 1 }
      y = wrap(c, 'Nội dung tổng hợp từ ' + content.sources.length + ' bài viết: ' + Object.keys(hosts).join(', ') + '.', p, y, W - 2 * p, H * .055, 8) + H * .02
      y = wrap(c, 'Ảnh: xem tác giả và giấy phép ở từng bức. ' + credits, p, y, W - 2 * p, H * .055) + H * .02
      wrap(c, 'Địa hình sa bàn: AWS Terrain Tiles. Đường và sông: © OpenStreetMap contributors. Hiện vật 3D là mô hình minh họa.', p, y, W - 2 * p, H * .055)
    } else if (kind === 'art') {
      // minh hoạ: trích bản đồ địa hình quanh địa điểm liên quan
      const at = { 'r2-ke-hoach': [.5, .5, 1], 'r3-ba-mat-tran': [.5, .5, 1], 'r4-hai-dot': [.45, .5, .9], 'r1-dia-hinh': [.3, .4, .5], 'r4-bac-kan': [...map.places.bacKan, .38], 'r4-bong-lau': [...(map.places.bongLau || [.75, .4]), .36], 'r2-phia-dong': [.72, .42, .6], 'r2-phia-tay': [.25, .6, .6], 'r4-song-lo': [...map.places.doanHung, .4], 'r4-dot-hai': [.4, .5, .6] }[id] || [...map.places.dinhHoa, .42]
      const k = at[2], sw = relief.width * k, sh = sw * H / W, sx = Math.max(0, Math.min(relief.width - sw, at[0] * relief.width - sw / 2)), sy = Math.max(0, Math.min(relief.height - Math.min(sh, relief.height), at[1] * relief.height - sh / 2))
      c.fillStyle = '#c9b78f'; c.fillRect(0, 0, W, H); c.drawImage(relief, sx, sy, sw, Math.min(sh, relief.height), 0, 0, W, H)
      const P = ([u, v]) => [(u * relief.width - sx) / sw * W, (v * relief.height - sy) / Math.min(sh, relief.height) * H]
      const path = (r, col, wd) => { if (!r) return; c.strokeStyle = col; c.lineWidth = wd; c.lineJoin = c.lineCap = 'round'; c.beginPath(); r.forEach(q => c.lineTo(...P(q))); c.stroke() }
      for (const [n, r] of Object.entries(map.routes)) if (Array.isArray(r) && Array.isArray(r[0]) && /^(east|west)/.test(n)) { path(r, '#fff6', W * .014); path(r, '#28527a', W * .008) }
      const names = { haNoi: 'Hà Nội', tuyenQuang: 'Tuyên Quang', doanHung: 'Đoan Hùng', bacKan: 'Bắc Kạn', choMoi: 'Chợ Mới', choDon: 'Chợ Đồn', caoBang: 'Cao Bằng', langSon: 'Lạng Sơn', thaiNguyen: 'Thái Nguyên', dinhHoa: 'ATK Định Hóa', chiemHoa: 'Chiêm Hóa', bongLau: 'Bông Lau', kheLau: 'Khe Lau', khoanBo: 'Khoan Bộ' }
      font(c, 600, W * .026); for (const [n, l] of Object.entries(names)) if (map.places[n]) { const [x, y] = P(map.places[n]); if (x < 20 || y < 30 || x > W - 120 || y > H - 80) continue; c.fillStyle = n === 'dinhHoa' ? RED : INK; c.beginPath(); c.arc(x, y, W * .007, 0, 7); c.fill(); c.strokeStyle = '#fff3d9'; c.lineWidth = W * .007; const lx = n === 'dinhHoa' ? x - c.measureText(l).width - W * .014 : x + W * .014; c.strokeText(l, lx, y + W * .008); c.fillText(l, lx, y + W * .008) }
      c.fillStyle = '#2a221dd9'; c.fillRect(0, H - H * .09, W, H * .09); c.fillStyle = CREAM; font(c, 400, W * .022); c.fillText('Bản đồ minh họa. Nét xanh: hướng tiến quân của Pháp. © OpenStreetMap contributors', W * .02, H * .967)
    }
  })
}
