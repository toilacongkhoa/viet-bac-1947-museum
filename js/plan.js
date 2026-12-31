// Mặt bằng bảo tàng: dữ liệu thuần, chạy được cả trên trình duyệt lẫn Node (để nướng ánh sáng).
// Đơn vị mét. x: tây → đông, z: bắc (âm) → nam (dương), y: lên.
const T = 0.2 // nửa bề dày tường

// h: cao độ chân vòm; vault: kiểu mái (z/x = trục vòm cuốn, bays = nhiều nhịp vòm, dome = mái tròn); r: bán kính bo góc [TB, ĐB, ĐN, TN]
export const HALL_R = 8.8, OCULUS = 2.1
export const ROOMS = [
  { id: 'lobby', n: 0, title: 'Sảnh đón', x0: -9, x1: 9, z0: 9, z1: 17, h: 4.2, rise: 2.6, vault: 'z', ribs: 6, r: [.7, .7, 2.2, 2.2], wall: '#d6c3a0', accent: '#a52f1d', floor: 'stone', start: [0, 14.6, 0] },
  { id: 'r1', n: 1, title: 'Bối cảnh lịch sử', x0: -21, x1: -9, z0: 4, z1: 17, h: 4.3, rise: 1.7, vault: 'z', ribs: 9, r: [.7, .7, .7, .7], wall: '#bf935e', accent: '#6b3b1c', floor: 'oak', start: [-11, 13, Math.PI / 2] },
  { id: 'r2', n: 2, title: 'Kế hoạch của Pháp', x0: -21, x1: -9, z0: -9, z1: 4, h: 4.5, rise: 1.3, vault: 'x', ribs: 5, r: [.7, .7, .7, .7], wall: '#5d7a96', accent: '#23394c', floor: 'oak', start: [-15, 2.4, 0] },
  { id: 'r3', n: 3, title: 'Chủ trương và chuẩn bị', x0: -21, x1: 0, z0: -19, z1: -9, h: 4.2, rise: 1.6, vault: 'x', ribs: 8, r: [2.4, .7, .7, 2.4], wall: '#7f8b62', accent: '#39432a', floor: 'oak', start: [-15, -10.4, 0] },
  { id: 'r4', n: 4, title: 'Diễn biến chiến dịch', x0: -9, x1: 9, z0: -9, z1: 9, h: 5.6, rise: 3.6, vault: 'dome', ribs: 16, wall: '#d9c8a8', accent: '#a52f1d', floor: 'stoneHall', start: [0, 7.4, 0] },
  { id: 'r5', n: 5, title: 'Nhân vật và hiện vật', x0: 0, x1: 21, z0: -19, z1: -9, h: 4.3, rise: 1.1, vault: 'bays', bays: 4, r: [.7, 2.4, 2.4, .7], wall: '#a67d68', accent: '#4c2f25', floor: 'oak', start: [5, -10.4, 0] },
  { id: 'r6', n: 6, title: 'Kết quả và ý nghĩa', x0: 9, x1: 21, z0: -9, z1: 17, h: 4.4, rise: 2.2, vault: 'z', ribs: 10, r: [.7, .7, 2.2, 2.2], wall: '#a9452f', accent: '#5e1a10', floor: 'oak', start: [15, -7.6, Math.PI] }
]
export const roomById = Object.fromEntries(ROOMS.map(r => [r.id, r]))

// Cửa thông phòng: a = phòng phía tây/bắc, b = phòng phía đông/nam
export const DOORS = [
  { a: 'r1', b: 'lobby', axis: 'x', at: -9, c: 13, w: 3, h: 3.4 },
  { a: 'lobby', b: 'r6', axis: 'x', at: 9, c: 13, w: 3, h: 3.4 },
  { a: 'r4', b: 'lobby', axis: 'z', at: 9, c: 0, w: 6.4, h: 4.1, rise: 2 },
  { a: 'r2', b: 'r1', axis: 'z', at: 4, c: -15, w: 3, h: 3.4 },
  { a: 'r3', b: 'r2', axis: 'z', at: -9, c: -15, w: 3, h: 3.4 },
  { a: 'r2', b: 'r4', axis: 'x', at: -9, c: 0, w: 3, h: 3.4 },
  { a: 'r3', b: 'r4', axis: 'z', at: -9, c: -5, w: 3, h: 3.4 },
  { a: 'r5', b: 'r4', axis: 'z', at: -9, c: 5, w: 3, h: 3.4 },
  { a: 'r5', b: 'r6', axis: 'z', at: -9, c: 15, w: 3, h: 3.4 },
  { a: 'r4', b: 'r6', axis: 'x', at: 9, c: 0, w: 3, h: 3.4 }
]

// Vị trí trưng bày. side: bức tường (N/S/E/W), a: toạ độ dọc tường
const W = (id, side, a) => ({ id, room: id.slice(0, 2), kind: 'wall', side, a })
const M = (id, x, z, size, view, o = {}) => ({ id, room: id.slice(0, 2), kind: 'model', x, z, size, view, ...o })
export const EXHIBITS = [
  W('r1-viet-bac', 'S', -12.8), W('r1-toan-quoc', 'S', -17.6),
  W('r1-atk', 'W', 14.1), W('r1-dia-hinh', 'W', 10.5), W('r1-truoc-gio', 'W', 6.9),
  M('r1-nha-san', -14.8, 10, [3.8, .55, 3], [-12, 7.2], { rail: true, y: 1 }),

  W('r2-ke-hoach', 'W', 1.2), W('r2-quan-du', 'W', -2.5), W('r2-phia-dong', 'W', -6.2),
  W('r2-phia-tay', 'N', -11.55), W('r2-tiep-te', 'E', -5.2),
  M('r2-du', -15, .4, [2, .35, 2], [-12.2, 2.3], { y: 1.9 }),
  M('r2-tau-do-bo', -15, -4.6, [2, .6, 4], [-12.4, -2.4], { y: .9 }),

  W('r3-bo-tong', 'N', -16.8), W('r3-tai-lieu', 'N', -12.4), W('r3-chi-thi', 'N', -8), W('r3-ba-mat-tran', 'N', -3.6),
  W('r3-phoi-hop', 'E', -14),
  M('r3-ban-lam-viec', -10.4, -13.6, [4, .16, 2.6], [-10.4, -10.6], { rail: true, y: .8 }),

  M('r4-sa-ban', 0, 0, [6.8, .72, 6.3], [0, 5.3], { y: .9 }),
  W('r4-hai-dot', 'C', -114), W('r4-bac-kan', 'C', -64), W('r4-song-lo', 'C', 0), W('r4-bong-lau', 'C', 64), W('r4-dot-hai', 'C', 114),

  W('r5-ho-chi-minh', 'N', 3.2), W('r5-vo-nguyen-giap', 'N', 7.8), W('r5-hoang-van-thai', 'N', 12.3), W('r5-phao-binh', 'N', 16.7),
  M('r5-bazooka', 2.6, -13.4, [1, .85, 2.1], [4.7, -13.4], { y: 1.15, glass: .7 }),
  M('r5-sung-truong', 6.9, -13.4, [1, .85, 2.1], [9, -13.4], { y: 1.15, glass: .7 }),
  M('r5-dien-dai', 11.2, -13.4, [1.2, .85, 1.2], [11.2, -11.4], { y: 1.2, glass: .85 }),
  M('r5-dep-lop', 14.7, -13.4, [1.2, .85, 1.2], [14.7, -11.4], { y: 1.05, glass: .7 }),
  M('r5-ao-tran-thu', 18.3, -13.4, [1.2, .5, 1.2], [18.3, -11], { y: 1.35, glass: 1.75 }),

  W('r6-ket-thuc', 'E', -6.2), W('r6-can-cu', 'E', -1.6), W('r6-ke-hoach-that-bai', 'E', 3), W('r6-bai-hoc', 'E', 7.6), W('r6-ky-uc', 'E', 12.2),
  M('r6-tuong-dai', 14.6, 3.6, [3, .5, 3], [14.6, 8.2], { y: 2 }),
  M('r6-con-so', 9.2, 6.4, null, [15, 6.6], { board: ['W', 6.4, 6.4, 2.6], y: 1.85 })
]
// Thứ tự tham quan có hướng dẫn, theo đúng thứ tự phòng
export const TOUR = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'].flatMap(r => EXHIBITS.filter(e => e.room === r).map(e => e.id))

// Bảng chữ lớn (tên phòng, dòng thời gian, nguồn…): key được vẽ ở js/panels.js
export const BOARDS = [
  { key: 'title:lobby', room: 'lobby', side: 'N', a: 0, y: 5.25, w: 8.4, h: 1.03, flat: true },
  { key: 'intro', room: 'lobby', side: 'N', a: -5.6, y: 1.85, w: 3.7, h: 2.2 },
  { key: 'map', room: 'lobby', side: 'N', a: 5.6, y: 1.85, w: 3.7, h: 2.2 },
  { key: 'title:r1', room: 'r1', side: 'N', a: -11.55, y: 1.9, w: 3.2, h: 2.2, flat: true },
  { key: 'title:r2', room: 'r2', side: 'N', a: -18.45, y: 1.9, w: 3.2, h: 2.2, flat: true },
  { key: 'title:r3', room: 'r3', side: 'W', a: -14, y: 1.9, w: 3.2, h: 2.2, flat: true },
  { key: 'timeline', room: 'r3', side: 'S', a: -10, y: 1.75, w: 5.8, h: 2.1 },
  { key: 'title:r4', room: 'r4', side: 'C', a: -142, y: 1.9, w: 3.2, h: 2.2, flat: true },
  { key: 'title:r5', room: 'r5', side: 'W', a: -14, y: 1.9, w: 3.2, h: 2.2, flat: true },
  { key: 'title:r6', room: 'r6', side: 'W', a: -5.2, y: 1.9, w: 3.2, h: 2.2, flat: true },
  { key: 'numbers', room: 'r6', side: 'W', a: 6.4, y: 1.85, w: 6.4, h: 2.6 },
  { key: 'sources', room: 'r6', side: 'S', a: 15, y: 1.85, w: 4.6, h: 2.5 }
]
export const BENCHES = [[-5.6, 13, 0], [5.6, 13, 0], [-15, 14.6, 1], [-3.2, -12.2, 1], [16.4, 11.6, 0], [10, -10.6, 1]]
export const TABLE_WIDTH = 6.4

const NORMAL = { W: [1, 0, 0], E: [-1, 0, 0], N: [0, 0, 1], S: [0, 0, -1] }, RAD = Math.PI / 180
// Tường 'C' là tường tròn của sảnh sa bàn, a tính bằng độ từ hướng bắc sang đông
export const wallNormal = (side, a) => side === 'C' ? [-Math.sin(a * RAD), 0, Math.cos(a * RAD)] : NORMAL[side]
export function onWall(room, side, a, y, off = 0) {
  const r = roomById[room], n = wallNormal(side, a)
  const p = side === 'C' ? [HALL_R * Math.sin(a * RAD), y, -HALL_R * Math.cos(a * RAD)] : side === 'W' ? [r.x0 + T, y, a] : side === 'E' ? [r.x1 - T, y, a] : side === 'N' ? [a, y, r.z0 + T] : [a, y, r.z1 - T]
  return [p[0] + n[0] * off, y, p[2] + n[2] * off]
}
// hướng "bên phải" khi đứng nhìn vào tường
export const wallRight = (side, a) => { const n = wallNormal(side, a); return [n[2], 0, -n[0]] }
export function ceilingAt(r, x, z) {
  const dome = u => Math.sqrt(Math.max(0, 1 - u * u))
  if (r.vault === 'dome') return r.h + r.rise * dome(Math.hypot(x, z) / HALL_R)
  if (r.vault === 'z') return r.h + r.rise * dome((x - (r.x0 + r.x1) / 2) / ((r.x1 - r.x0) / 2 - T))
  if (r.vault === 'x') return r.h + r.rise * dome((z - (r.z0 + r.z1) / 2) / ((r.z1 - r.z0) / 2 - T))
  const w = (r.x1 - r.x0 - 2 * T) / r.bays, u = ((x - r.x0 - T) / w % 1 + 1) % 1
  return r.h + r.rise * dome(u * 2 - 1)
}
// Đường bao trong của phòng, theo chiều kim đồng hồ: các đoạn thẳng và cung bo góc
export function outline(r) {
  const arc = (cx, cz, R, a0, a1, kind = 'arc') => ({ kind, len: R * (a1 - a0), n: Math.max(6, Math.ceil(R * (a1 - a0) / .22)), at: s => { const a = a0 + s / R; return [cx + R * Math.sin(a), cz - R * Math.cos(a), -Math.sin(a), Math.cos(a)] } })
  if (r.vault === 'dome') return [arc(0, 0, HALL_R, 0, 2 * Math.PI, 'hall')]
  const x0 = r.x0 + T, x1 = r.x1 - T, z0 = r.z0 + T, z1 = r.z1 - T, [a, b, c, d] = r.r
  const line = (side, ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = NORMAL[side]; return { kind: 'line', side, len, a: side === 'N' || side === 'S' ? ax : az, dir: side === 'N' || side === 'E' ? 1 : -1, at: s => [ax + (bx - ax) * s / len, az + (bz - az) * s / len, n[0], n[2]] } }
  const H = Math.PI / 2
  return [line('N', x0 + a, z0, x1 - b, z0), arc(x1 - b, z0 + b, b, 0, H), line('E', x1, z0 + b, x1, z1 - c), arc(x1 - c, z1 - c, c, H, 2 * H), line('S', x1 - c, z1, x0 + d, z1), arc(x0 + d, z1 - d, d, 2 * H, 3 * H), line('W', x0, z1 - d, x0, z0 + a), arc(x0 + a, z0 + a, a, 3 * H, 4 * H)]
}

export function viewOf(e) {
  if (e.kind === 'wall') {
    const [x, , z] = onWall(e.room, e.side, e.a, 0, 2.7), n = wallNormal(e.side, e.a)
    return { x, z, yaw: Math.atan2(n[0], n[2]), pitch: 0, look: onWall(e.room, e.side, e.a, 1.62) }
  }
  const [x, z] = e.view, y = e.y
  const dx = e.x - x, dz = e.z - z
  return { x, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(y - 1.65, Math.hypot(dx, dz)), look: [e.x, y, e.z] }
}

/* ---------- Dựng danh sách mảng bề mặt ----------
   Mỗi mảng là một lưới điểm (nu × nv) nên phẳng hay cong đều dùng chung một cách nướng sáng. */
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const archY = (d, q) => { const rise = d.rise || d.w / 2, u = (q - d.c) / (d.w / 2); return d.h - rise + rise * Math.sqrt(Math.max(0, 1 - u * u)) }
const cosStep = t => .5 - .5 * Math.cos(t * Math.PI)

export function buildPatches(photos = {}) {
  const patches = [], lights = []
  // f(s, t): toạ độ điểm, s và t chạy từ 0 đến 1; tile: mét cho mỗi lần lặp hoa văn (0 = phủ kín một lần)
  function patch(m, nu, nv, f, x = {}) {
    const P = [], uv = []
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv))
    const at = (i, j) => P[j * (nu + 1) + i]
    let lu = 0, lv = 0
    for (const j of [0, nv]) { let l = 0; for (let i = 0; i < nu; i++) l += dist3(at(i, j), at(i + 1, j)); lu = Math.max(lu, l) }
    for (const i of [0, nu]) { let l = 0; for (let j = 0; j < nv; j++) l += dist3(at(i, j), at(i, j + 1)); lv = Math.max(lv, l) }
    const tile = x.tile ?? 1
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.push(tile ? [i / nu * lu / tile, (x.vy ? at(i, j)[1] : j / nv * lv) / tile] : [i / nu, j / nv])
    patches.push({ d: .12, ...x, tile, m, nu, nv, P, uv, lu, lv })
  }
  const quad = (m, o, u, v, x) => patch(m, 1, 1, (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t], x)
  // hộp xoay theo hướng n (mặt trước); c là tâm đáy
  function box(m, c, s, x = {}, n = [0, 0, 1]) {
    const [w, h, l] = s, R = [n[2], 0, -n[0]], X = { d: .1, ...x }, skip = x.skip || ''
    const p = (a, y, b) => [c[0] + R[0] * a * w / 2 + n[0] * b * l / 2, c[1] + y * h, c[2] + R[2] * a * w / 2 + n[2] * b * l / 2]
    const face = (k, a, b, d, mm = m) => { if (!skip.includes(k)) patch(mm, 1, 1, (s, t) => add(add(a, add(b, a, -1), s), add(d, a, -1), t), X) }
    face('S', p(-1, 0, 1), p(1, 0, 1), p(-1, 1, 1)); face('N', p(1, 0, -1), p(-1, 0, -1), p(1, 1, -1))
    face('E', p(1, 0, 1), p(1, 0, -1), p(1, 1, 1)); face('W', p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, -1))
    face('T', p(-1, 1, 1), p(1, 1, 1), p(-1, 1, -1), x.top || m)
    if (x.bottom) face('B', p(-1, 0, -1), p(1, 0, -1), p(-1, 0, 1))
  }
  const plate = (m, room, side, a, y, w, h, off, depth, x = {}) => { const c = onWall(room, side, a, y - h / 2, off + depth / 2); box(m, c, [w, h, depth], { bottom: true, skip: 'N', ...x }, wallNormal(side, a)) }
  function onWallQuad(m, room, side, a, y, w, h, off, x = {}) {
    const r = wallRight(side, a), c = onWall(room, side, a, y - h / 2, off)
    quad(m, add(c, r, -w / 2), [r[0] * w, 0, r[2] * w], [0, h, 0], { tile: 0, d: .07, room, ...x })
  }
  const spot = (p, to, I, col = [1, .86, .68], cos = [.80, .93]) => {
    const d = add(to, p, -1), l = Math.hypot(...d), r = roomAt(p[0], p[2])
    lights.push({ p, d: d.map(v => v / l), I, col, cos, top: ceilingAt(r, p[0], p[2]) })
  }

  for (const r of ROOMS) {
    const x0 = r.x0 + T, x1 = r.x1 - T, z0 = r.z0 + T, z1 = r.z1 - T, w = x1 - x0, l = z1 - z0, C = { room: r.id, ceil: true, tile: 2 }
    quad(r.floor, [x0, 0, z1], [w, 0, 0], [0, 0, -l], { tile: r.floor === 'oak' ? 3 : r.floor === 'stone' ? 4 : 0, d: .075, room: r.id, floor: true })
    // --- mái vòm ---
    if (r.vault === 'dome') {
      const pt = (th, k, off = 0) => { const a = k * Math.PI / 2, A = HALL_R - off, B = r.rise - off; return [A * Math.cos(a) * Math.sin(th), r.h + B * Math.sin(a), -A * Math.cos(a) * Math.cos(th)] }
      const kTop = Math.acos(OCULUS / HALL_R) / (Math.PI / 2)
      for (let q = 0; q < 4; q++) patch('ceiling', 24, 16, (s, t) => pt((q + s) * Math.PI / 2, t * kTop), { ...C, d: .2 })
      const rib = (f, wd) => { // gân nổi: mặt dưới và hai mặt bên
        patch('rib', 1, 14, (s, t) => f((s - .5) * wd, t, .13), { ...C, d: .16 })
        patch('rib', 1, 14, (s, t) => f(-.5 * wd, t, .13 * s), { ...C, d: .13 }); patch('rib', 1, 14, (s, t) => f(.5 * wd, t, .13 * (1 - s)), { ...C, d: .13 })
      }
      for (let i = 0; i < r.ribs; i++) { const th = (i + .5) * 2 * Math.PI / r.ribs; rib((side, t, off) => { const p = pt(th, t * kTop, off); return [p[0] + Math.cos(th) * side, p[1], p[2] + Math.sin(th) * side] }, .2) }
      for (const k of [.24, .47, .68]) for (let q = 0; q < 4; q++) {
        patch('rib', 24, 1, (s, t) => pt((q + s) * Math.PI / 2, k + t * .022, .1), { ...C, d: .16 })
        patch('rib', 24, 1, (s, t) => pt((q + s) * Math.PI / 2, k, .1 * t), { ...C, d: .1 }); patch('rib', 24, 1, (s, t) => pt((q + s) * Math.PI / 2, k + .022, .1 * (1 - t)), { ...C, d: .1 })
      }
      const yo = pt(0, kTop)[1]
      patch('rib', 48, 1, (s, t) => { const a = s * 2 * Math.PI; return [OCULUS * Math.sin(a), yo - .14 + t * .75, -OCULUS * Math.cos(a)] }, { ...C, d: .15 })
      patch('sky', 24, 1, (s, t) => { const a = s * 2 * Math.PI, R = OCULUS * (1 - t * .999); return [R * Math.sin(a), yo + .6, -R * Math.cos(a)] }, { ...C, d: 1, tile: 0, emit: [7, 7.3, 7.8] })
    } else {
      const H = (x, z) => ceilingAt(r, x, z)
      const bay = (ax, bx, az, bz, along) => along === 'z' // vòm cuốn theo trục z hoặc x
        ? patch('ceiling', 30, 2, (s, t) => { const x = ax + (bx - ax) * cosStep(s); return [x, H(x === bx && r.vault === 'bays' ? x - 1e-6 : x, 0), az + (bz - az) * t] }, { ...C, d: .2 })
        : patch('ceiling', 2, 30, (s, t) => { const z = az + (bz - az) * cosStep(t); return [ax + (bx - ax) * s, H(0, z), z] }, { ...C, d: .2 })
      if (r.vault === 'bays') {
        const b = w / r.bays
        for (let i = 0; i < r.bays; i++) bay(x0 + i * b, x0 + (i + 1) * b, z0, z1, 'z')
        for (let i = 1; i < r.bays; i++) box('rib', [x0 + i * b, r.h - .16, (z0 + z1) / 2], [.3, .2, l], { ...C, bottom: true, skip: 'NST', d: .15 })
      } else {
        bay(x0, x1, z0, z1, r.vault)
        const L = r.vault === 'z' ? l : w, S = r.vault === 'z' ? w : l, mid = r.vault === 'z' ? (x0 + x1) / 2 : (z0 + z1) / 2, start = r.vault === 'z' ? z0 : x0
        for (let i = 1; i < r.ribs; i++) {
          const p = start + i * L / r.ribs, wd = .17
          const f = (k, side, off) => { const a = k * Math.PI, c = mid - (S / 2 - off) * Math.cos(a), y = r.h + (r.rise - off) * Math.sin(a); return r.vault === 'z' ? [c, y, p + side] : [p + side, y, c] }
          const sg = r.vault === 'z' ? 1 : -1
          patch('rib', 24, 1, (s, t) => f(s, sg * (t - .5) * wd, .15), { ...C, d: .15 })
          patch('rib', 24, 1, (s, t) => f(s, -sg * wd / 2, .15 * t), { ...C, d: .1 }); patch('rib', 24, 1, (s, t) => f(s, sg * wd / 2, .15 * (1 - t)), { ...C, d: .1 })
        }
      }
    }
    // --- tường theo đường bao, chừa cửa vòm ---
    const wallSeg = (piece, s0, s1, bottom) => {
      if (s1 - s0 < .02) return
      const bays = r.vault === 'bays', n = piece.kind === 'line' ? (bottom ? 28 : Math.max(2, Math.ceil((s1 - s0) / (bays ? .12 : .3)))) : Math.max(bottom ? 28 : 4, Math.ceil((s1 - s0) / .22))
      patch('wall:' + r.id, n, 1, (s, t) => {
        const k = s0 + (s1 - s0) * (bottom ? cosStep(s) : s), [x, z] = piece.at(k), lo = bottom ? bottom(x, z) : 0
        return [x, lo + (ceilingAt(r, x, z) - lo) * t, z]
      }, { tile: 3, vy: true, d: .1, room: r.id, wall: true })
      if (bottom) return
      patch('trim:' + r.id, n, 1, (s, t) => { const [x, z, a, b] = piece.at(s0 + (s1 - s0) * s); return [x + a * .025, .18 * t, z + b * .025] }, { d: .12 })
      patch('trim:' + r.id, n, 1, (s, t) => { const [x, z, a, b] = piece.at(s0 + (s1 - s0) * s); return [x + a * .025 * (1 - t), .18, z + b * .025 * (1 - t)] }, { d: .12 })
    }
    for (const piece of outline(r)) {
      let cuts = []
      if (piece.kind === 'hall') { // cắt theo hình chiếu của cửa lên tường tròn
        const A = v => Math.asin(v / HALL_R)
        for (const d of DOORS) {
          if (d.a !== 'r4' && d.b !== 'r4') continue
          const lo = A(d.c - d.w / 2), hi = A(d.c + d.w / 2), base = d.axis === 'z' ? (d.at < 0 ? [lo, hi] : [Math.PI - hi, Math.PI - lo]) : d.at > 0 ? [Math.PI / 2 + lo, Math.PI / 2 + hi] : [1.5 * Math.PI - hi, 1.5 * Math.PI - lo]
          const off = base[0] < 0 ? 2 * Math.PI : 0
          cuts.push([(base[0] + off) * HALL_R, (base[1] + off) * HALL_R, d])
        }
      } else if (piece.kind === 'line') for (const d of DOORS) {
        if ((d.a !== r.id && d.b !== r.id) || d.axis !== (piece.side === 'N' || piece.side === 'S' ? 'z' : 'x') || d.at !== { N: r.z0, S: r.z1, W: r.x0, E: r.x1 }[piece.side]) continue
        const s = (d.c - piece.a) * piece.dir; cuts.push([s - d.w / 2, s + d.w / 2, d])
      }
      cuts.sort((a, b) => a[0] - b[0]); let s = 0
      for (const [a, b, d] of cuts) { wallSeg(piece, s, a); wallSeg(piece, a, b, (x, z) => archY(d, d.axis === 'z' ? x : z)); s = b }
      wallSeg(piece, s, piece.len)
      // gờ chân vòm giấu đèn hắt
      const cove = r.vault === 'dome' || piece.kind === 'arc' || (r.vault === 'z' ? 'EW' : 'NS').includes(piece.side)
      if (cove && !(piece.kind === 'arc' && r.vault !== 'dome')) {
        const n = piece.kind === 'line' ? 1 : 96, y = r.h - .1, D = .2, e = { ...C, d: .15 }
        const f = (off, yy) => (s) => { const [x, z, a, b] = piece.at(piece.len * s); return [x + a * off, yy, z + b * off] }
        const strip = (m, A, B, x) => patch(m, n, 1, (s, t) => add(A(s), add(B(s), A(s), -1), t), x)
        strip('rib', f(D, y - .1), f(D, y + .04), e); strip('rib', f(0, y - .2), f(D, y - .1), e); strip('rib', f(D, y + .04), f(D - .03, y + .04), e)
        strip('glow', f(D - .03, y), f(.02, y), { ...C, d: 2, tile: 0, emit: r.vault === 'dome' ? [3, 2.3, 1.5] : r.id === 'lobby' ? [3.4, 2.6, 1.7] : [6.6, 5.1, 3.3] })
      }
    }
  }

  // --- vòm cửa: lòng cửa, gờ viền hai mặt, biển chỉ phòng ---
  for (const d of DOORS) {
    const lo = d.c - d.w / 2, hi = d.c + d.w / 2, rise = d.rise || d.w / 2, sp = d.h - rise
    const prof = (k, out = 0) => { // chạy từ chân cửa này, qua vòm, sang chân cửa kia
      const leg = sp, arc = Math.PI * (d.w / 2 + rise) / 2, tot = 2 * leg + arc, s = k * tot
      if (s <= leg) return [lo - out, s]; if (s >= leg + arc) return [hi + out, tot - s]
      const a = (s - leg) / arc * Math.PI; return [d.c - (d.w / 2 + out) * Math.cos(a), sp + (rise + out) * Math.sin(a)]
    }
    const face = (room, q, off) => { // toạ độ vuông góc với tường, trên mặt tường phía phòng đó
      const sg = (room === d.a ? -1 : 1)
      return room === 'r4' ? Math.sign(d.at) * (Math.sqrt(HALL_R ** 2 - q * q)) + sg * off : d.at + sg * (T + off)
    }
    const P = (q, y, dep) => d.axis === 'z' ? [q, y, dep] : [dep, y, q], n = 44
    patch('jamb', n, 1, (s, t) => { const [q, y] = prof(s); const A = face(d.a, q, 0), B = face(d.b, q, 0); return P(q, y, d.axis === 'z' ? A + (B - A) * t : B + (A - B) * t) }, { d: .1 })
    const qA = d.at - T, qB = d.at + T
    if (d.axis === 'x') quad('jambFloor', [qA, .001, hi], [2 * T, 0, 0], [0, 0, -d.w], { floor: true }); else quad('jambFloor', [lo, .001, qB], [d.w, 0, 0], [0, 0, -2 * T], { floor: true })
    for (const room of [d.a, d.b]) {
      const flip = (room === d.a) === (d.axis === 'z'), O = .17, th = .035
      const strip = (A, B) => patch('jamb', n, 1, (s, t) => { const k = flip ? 1 - s : s, a = A(k), b = B(k); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }, { d: .1 })
      const at = (out, off) => k => { const [q, y] = prof(k, out); return P(q, y, face(room, Math.max(-HALL_R + .01, Math.min(HALL_R - .01, q)), off)) }
      strip(at(O, 0), at(O, th)); strip(at(O, th), at(0, th)); strip(at(0, th), at(0, 0))
    }
    for (const [here, there, side] of [[d.a, d.b, d.axis === 'x' ? 'E' : 'S'], [d.b, d.a, d.axis === 'x' ? 'W' : 'N']]) {
      if (d.rise) continue
      const ang = here === 'r4' ? Math.atan2(d.axis === 'z' ? d.c : Math.sign(d.at) * 9, d.axis === 'z' ? -Math.sign(d.at) * Math.sqrt(HALL_R ** 2 - d.c ** 2) : 0) / RAD : 0
      onWallQuad('panel:sign:' + there + ':' + here, here, here === 'r4' ? 'C' : side, here === 'r4' ? ang : d.c, d.h + .4, 2.7, .42, here === 'r4' ? .13 : .02, { d: .1 })
    }
  }
  // cửa kính lối vào
  onWallQuad('entrance', 'lobby', 'S', 0, 1.6, 5.2, 3.2, .02, { d: .4, emit: [.9, 1, 1.15] })
  plate('dark', 'lobby', 'S', 0, 3.26, 5.5, .12, 0, .12); for (const x of [-2.66, 0, 2.66]) plate('dark', 'lobby', 'S', x, 1.6, .09, 3.2, 0, .1)

  function lightWall(room, side, a, y, w) {
    const n = Math.max(1, Math.round(w / 2.6)), R = side === 'C' ? 180 / Math.PI / HALL_R : 1
    for (let i = 0; i < n; i++) {
      const at = a + (i - (n - 1) / 2) * w / n * R, p = onWall(room, side, at, 0, 1.9)
      const high = y > 4; p[1] = Math.min(ceilingAt(roomById[room], p[0], p[2]) - .5, high ? 5.5 : 4.7)
      spot(p, onWall(room, side, at, high ? y : y - .35), high ? 6 : room === 'lobby' || room === 'r4' ? 18 : 26, [1, .86, .68], [.84, .97])
    }
  }
  for (const b of BOARDS) {
    const curved = b.side === 'C' ? .15 : 0
    if (!b.flat || curved) plate('dark', b.room, b.side, b.a, b.y, b.w + .1, b.h + .1, 0, .05 + curved)
    onWallQuad('panel:' + b.key, b.room, b.side, b.a, b.y, b.w, b.h, (b.flat && !curved ? .012 : .056) + curved, { board: b.key })
    lightWall(b.room, b.side, b.a, b.y, b.w)
  }
  // --- vị trí trưng bày ---
  for (const e of EXHIBITS) {
    const r = roomById[e.room]
    if (e.kind === 'wall') {
      const ph = photos[e.id], ar = ph ? ph.w / ph.h : 1.45, cv = e.side === 'C' ? .08 : 0
      let pw = 2.15, phh = pw / ar
      if (phh > 1.62) { phh = 1.62; pw = phh * ar }
      const lw = .78, lh = 1.04, gap = .22, total = pw + gap + lw, R = wallRight(e.side, e.a), k = e.side === 'C' ? 180 / Math.PI / HALL_R : R[0] + R[2]
      const pa = e.a + k * (-total / 2 + pw / 2), la = e.a + k * (total / 2 - lw / 2), y = 1.68, mat = .09
      plate('frame', e.room, e.side, pa, y, pw + mat * 2 + .08, phh + mat * 2 + .08, 0, .05 + cv)
      onWallQuad('mat', e.room, e.side, pa, y, pw + mat * 2, phh + mat * 2, .0515 + cv, { ex: e.id })
      onWallQuad(ph ? 'photo:' + ph.file : 'panel:art:' + e.id, e.room, e.side, pa, y, pw, phh, .055 + cv, { ex: e.id })
      plate('dark', e.room, e.side, la, 1.5, lw, lh, 0, .02 + cv / 2)
      onWallQuad('panel:label:' + e.id, e.room, e.side, la, 1.5, lw, lh, .0225 + cv / 2, { ex: e.id })
      lightWall(e.room, e.side, e.a, 1.6, 2)
      continue
    }
    if (!e.size) continue
    const [w, h, l] = e.size, big = e.id === 'r4-sa-ban'
    box('plinth', [e.x, 0, e.z], [w, h, l], { d: .06, ex: e.id, tile: 0, top: 'plinthTop' })
    box('dark', [e.x, 0, e.z], [w + .03, .05, l + .03], { d: .1, skip: 'T' })
    // nhãn trước bệ, phía người xem
    const vx = e.view[0] - e.x, vz = e.view[1] - e.z
    const face = Math.abs(vx) / w > Math.abs(vz) / l ? (vx > 0 ? 'E' : 'W') : (vz > 0 ? 'S' : 'N')
    const out = { E: [1, 0, 0], W: [-1, 0, 0], S: [0, 0, 1], N: [0, 0, -1] }[face], right = [out[2], 0, -out[0]]
    const half = (face === 'E' || face === 'W' ? w : l) / 2
    if (h > .45) {
      const lw = Math.min(.9, (face === 'E' || face === 'W' ? l : w) - .2), lh = Math.min(h - .14, lw * .3), c = [e.x + out[0] * (half + .012), h / 2 - lh / 2, e.z + out[2] * (half + .012)]
      quad('panel:plate:' + e.id, add(c, right, -lw / 2), right.map(v => v * lw), [0, lh, 0], { tile: 0, d: .06, ex: e.id })
    }
    for (const [sx, sz] of big ? [[-4, 3], [4, 3], [-4, -3], [4, -3]] : [[1.5, 1.1], [-1.5, -1.1]]) {
      const H = Math.min(ceilingAt(r, e.x + sx, e.z + sz) - .5, 5.2)
      spot([e.x + sx, H, e.z + sz], [e.x, e.y * .8, e.z], big ? 16 : 28, [1, .9, .75], [.82, .95])
    }
    if (e.rail) for (const [ax, az, bx, bz] of railLines(e)) {
      const cx = (ax + bx) / 2, cz = (az + bz) / 2, sx = Math.abs(bx - ax) + .035, sz = Math.abs(bz - az) + .035
      box('dark', [cx, .8, cz], [sx, .035, sz], { bottom: true, d: .2 })
      for (const [px, pz] of [[ax, az], [bx, bz]]) box('dark', [px, 0, pz], [.035, .8, .035], { d: .2, skip: 'T' })
    }
  }
  for (const [x, z, turn] of BENCHES) {
    box('oakDark', [x, .37, z], turn ? [1.9, .09, .5] : [.5, .09, 1.9], { bottom: true, d: .1, tile: 1.5 })
    for (const k of [-.7, .7]) box('dark', [x + (turn ? k : 0), 0, z + (turn ? 0 : k)], turn ? [.06, .37, .4] : [.4, .37, .06], { skip: 'T', d: .12 })
  }
  // quầy đón khách
  box('oakDark', [5.2, 0, 15.2], [2.4, 1.02, .7], { d: .08, tile: 1.5, top: 'dark' })
  return { patches, lights }
}
function railLines(e) {
  const hw = e.size[0] / 2 + .42, hl = e.size[2] / 2 + .42, { x, z } = e
  return [[x - hw, z - hl, x + hw, z - hl], [x - hw, z + hl, x + hw, z + hl], [x - hw, z - hl, x - hw, z + hl], [x + hw, z - hl, x + hw, z + hl]]
}

/* ---------- Xếp bản đồ sáng ---------- */
export const ATLAS = 1536, FINE = .8
export function packAtlas(patches, size = ATLAS) {
  const items = patches.map((q, i) => ({ i, w: Math.max(2, Math.ceil(q.lu / q.d / FINE)), h: Math.max(2, Math.ceil(q.lv / q.d / FINE)) }))
  const order = [...items].sort((a, b) => b.h - a.h || b.w - a.w || a.i - b.i)
  let x = 0, y = 0, row = 0
  for (const it of order) {
    if (x + it.w + 2 > size) { x = 0; y += row; row = 0 }
    if (y + it.h + 2 > size) throw new Error('Bản đồ sáng quá nhỏ')
    it.x = x + 1; it.y = y + 1; x += it.w + 2; row = Math.max(row, it.h + 2)
  }
  return items
}

/* ---------- Vật cản và tìm đường ---------- */
export const CELL = .25, GX0 = -21, GZ0 = -19, GW = 168, GH = 144
export function buildGrid() {
  const g = new Uint8Array(GW * GH), R = .34
  const inside = (x, z, r, m) => {
    if (r.vault === 'dome') return Math.hypot(x, z) < HALL_R - m
    if (!(x > r.x0 + T + m && x < r.x1 - T - m && z > r.z0 + T + m && z < r.z1 - T - m)) return false
    const west = x < (r.x0 + r.x1) / 2, north = z < (r.z0 + r.z1) / 2, k = r.r[north ? (west ? 0 : 1) : west ? 3 : 2]
    const dx = k - (west ? x - r.x0 - T : r.x1 - T - x), dz = k - (north ? z - r.z0 - T : r.z1 - T - z)
    return !(dx > 0 && dz > 0 && Math.hypot(dx, dz) > k - m)
  }
  const blocks = []
  for (const e of EXHIBITS) if (e.size) { const p = e.rail ? .45 : 0; blocks.push([e.x, e.z, e.size[0] / 2 + p, e.size[2] / 2 + p]) }
  for (const [x, z, t] of BENCHES) blocks.push([x, z, t ? .95 : .25, t ? .25 : .95])
  blocks.push([5.2, 15.2, 1.2, .35])
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = GX0 + (i + .5) * CELL, z = GZ0 + (j + .5) * CELL
    let ok = ROOMS.some(r => inside(x, z, r, R)) || DOORS.some(d => {
      const p = d.axis === 'x' ? x : z, q = d.axis === 'x' ? z : x
      const hall = d.a === 'r4' ? -1 : d.b === 'r4' ? 1 : 0, depth = (p - d.at) * hall // cửa thông vào nhà tròn sâu hơn
      const far = hall ? 9 - Math.sqrt(HALL_R ** 2 - (Math.abs(d.c) + d.w / 2) ** 2) + R + .1 : 0
      return (Math.abs(p - d.at) < T + R + .3 || depth > 0 && depth < far) && Math.abs(q - d.c) < d.w / 2 - R
    })
    if (ok && blocks.some(([cx, cz, hw, hl]) => Math.abs(x - cx) < hw + R && Math.abs(z - cz) < hl + R)) ok = false
    g[j * GW + i] = ok ? 1 : 0
  }
  return g
}
const cellOf = (x, z) => [Math.floor((x - GX0) / CELL), Math.floor((z - GZ0) / CELL)]
export function walkable(g, x, z) { const [i, j] = cellOf(x, z); return i >= 0 && j >= 0 && i < GW && j < GH && g[j * GW + i] === 1 }
export function nearestFree(g, x, z, max = 14) {
  if (walkable(g, x, z)) return [x, z]
  const [ci, cj] = cellOf(x, z); let best = null, bd = 1e9
  for (let j = cj - max; j <= cj + max; j++) for (let i = ci - max; i <= ci + max; i++) {
    if (i < 0 || j < 0 || i >= GW || j >= GH || !g[j * GW + i]) continue
    const d = (i - ci) ** 2 + (j - cj) ** 2
    if (d < bd) { bd = d; best = [GX0 + (i + .5) * CELL, GZ0 + (j + .5) * CELL] }
  }
  return best
}
function clear(g, a, b) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1)
  for (let i = 0; i <= n; i++) if (!walkable(g, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false
  return true
}
export function findPath(g, from, to) {
  const a = nearestFree(g, ...from), b = nearestFree(g, ...to)
  if (!a || !b) return null
  if (clear(g, a, b)) return [a, b]
  const [si, sj] = cellOf(...a), [ti, tj] = cellOf(...b), S = sj * GW + si, E = tj * GW + ti
  const dist = new Float32Array(GW * GH).fill(1e9), prev = new Int32Array(GW * GH).fill(-1), done = new Uint8Array(GW * GH)
  const heap = [[0, S]]; dist[S] = 0
  const push = e => { heap.push(e); let i = heap.length - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const p = (i - 1) >> 1;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break;[heap[c], heap[i]] = [heap[i], heap[c]]; i = c } } return t }
  while (heap.length) {
    const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === E) break
    const ci = k % GW, cj = (k / GW) | 0
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue
      const i = ci + di, j = cj + dj
      if (i < 0 || j < 0 || i >= GW || j >= GH) continue
      const n = j * GW + i
      if (!g[n] || done[n] || (di && dj && (!g[cj * GW + i] || !g[j * GW + ci]))) continue
      const nd = dist[k] + (di && dj ? 1.4142 : 1)
      if (nd < dist[n]) { dist[n] = nd; prev[n] = k; push([nd + Math.hypot(i - ti, j - tj), n]) }
    }
  }
  if (!done[E]) return null
  const pts = []; for (let k = E; k !== -1; k = prev[k]) pts.push([GX0 + (k % GW + .5) * CELL, GZ0 + (((k / GW) | 0) + .5) * CELL])
  pts.reverse(); pts[0] = a; pts[pts.length - 1] = b
  const out = [pts[0]]; let i = 0 // kéo thẳng đường đi
  while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clear(g, pts[i], pts[j])) j--; out.push(pts[j]); i = j }
  return out
}
export const roomAt = (x, z) => ROOMS.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)

// Màu nền của từng vật liệu, dùng cho cả hoa văn lúc chạy lẫn ánh sáng dội lúc nướng
export const SURFACE = { oak: '#855632', oakDark: '#5a3820', stone: '#ab9a7d', stoneHall: '#ab9a7d', ceiling: '#e3d7c0', rib: '#c0a476', jamb: '#cbb488', jambFloor: '#7b5535', dark: '#2a221d', frame: '#5b3a22', mat: '#f3ead6', plinth: '#ddd0b8', plinthTop: '#cbbb9d', sky: '#ffffff', glow: '#ffffff', entrance: '#ffffff', photo: '#77706a', panel: '#cdbf9f' }
export function surfaceColor(m) {
  const [k, id] = m.split(':')
  if (k === 'wall') return roomById[id].wall
  if (k === 'trim') return roomById[id].accent
  return SURFACE[k]
}
export function planHash(patches) { // để biết bản đồ sáng có còn khớp với mặt bằng không
  let h = 2166136261
  for (const q of patches) for (const v of [q.lu, q.lv, ...q.P[0], ...q.P[q.P.length - 1]]) { h ^= Math.round(v * 1000); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(16)
}
