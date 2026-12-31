// Nướng ánh sáng: dò tia trên toàn bộ kiến trúc (đèn rọi, đèn hắt chân vòm, giếng trời, ánh sáng dội) → assets/lightmap.webp
// Chạy lại (npm run bake) mỗi khi đổi mặt bằng, vị trí trưng bày hoặc ảnh.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import os from 'node:os'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { buildPatches, packAtlas, ATLAS, EXHIBITS, roomAt, surfaceColor, planHash } from '../js/plan.js'
import { createModels } from '../js/models.js'
import { wallPhotos } from '../js/photos.js'

const root = new URL('../', import.meta.url)
const quality = Number(process.env.QUALITY || 1)
const photos = existsSync(new URL('data/photos.json', root)) ? wallPhotos(JSON.parse(await readFile(new URL('data/photos.json', root)))) : {}
const { patches, lights } = buildPatches(photos), items = packAtlas(patches), S = ATLAS
const V = THREE.Vector3

const probe = (x, y, it) => (x % 2 === 0 || x === it.w - 1) && (y % 2 === 0 || y === it.h - 1)
function sampler(q) { // nội suy song tuyến trên lưới mảng
  const { nu, nv, P } = q, at = (i, j) => P[j * (nu + 1) + i]
  return (s, t, out) => {
    const x = Math.min(nu - 1e-6, Math.max(0, s * nu)), y = Math.min(nv - 1e-6, Math.max(0, t * nv)), i = x | 0, j = y | 0, a = x - i, b = y - j
    const p = at(i, j), r = at(i + 1, j), u = at(i, j + 1), w = at(i + 1, j + 1)
    const k = c => (p[c] * (1 - a) + r[c] * a) * (1 - b) + (u[c] * (1 - a) + w[c] * a) * b
    out.set(k(0), k(1), k(2)); return out
  }
}

function buildScene() { // dựng một lần ở luồng chính, các luồng dò tia dùng chung bộ nhớ
  const pos = [], owner = [], uv = []
  patches.forEach((q, id) => { if (q.m.startsWith('panel:title')) return // chữ dán tường, nền trong suốt nên không đổ bóng
    for (let j = 0; j < q.nv; j++) for (let i = 0; i < q.nu; i++) { const g = (a, b) => { pos.push(...q.P[b * (q.nu + 1) + a]); uv.push(a / q.nu, b / q.nv) }; g(i, j); g(i + 1, j); g(i, j + 1); g(i + 1, j); g(i + 1, j + 1); g(i, j + 1); owner.push(id, id) } })
  const fake = new Proxy({}, { get: () => new THREE.MeshBasicMaterial() }), models = createModels(THREE, fake)
  for (const e of EXHIBITS) if (models[e.id]) { const g = models[e.id](); g.position.set(e.x, e.size[1], e.z); g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 9) { for (let k = 0; k < 9; k++) pos.push(a[i + k]); uv.push(0, 0, 0, 0, 0, 0); owner.push(-1) } }) }
  const plain = [] // vật cản cho đèn hắt: bỏ gân vòm (bóng gân in vệt lên tường) và hiện vật
  for (let i = 0; i < owner.length; i++) if (owner[i] >= 0 && patches[owner[i]].m !== 'rib') for (let k = 0; k < 9; k++) plain.push(pos[i * 9 + k])
  const share = (Type, a) => { const t = new Type(new SharedArrayBuffer(a.length * Type.BYTES_PER_ELEMENT)); t.set(a); return t }
  const tree = a => { const p = share(Float32Array, a), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const b = new MeshBVH(g, { maxLeafSize: 6, useSharedArrayBuffer: true }); const d = MeshBVH.serialize(b, { cloneBuffers: false }); return { p, d: { ...d, index: share(Uint32Array, d.index) } } }
  return { main: tree(pos), plain: tree(plain), uv: share(Float32Array, uv), owner: share(Int32Array, owner) }
}
const loadTree = ({ p, d }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return MeshBVH.deserialize(d, g, { setIndex: true }) }

if (isMainThread) {
  const n = Math.max(1, Math.floor(os.cpus().length * .6)), t0 = Date.now(), shared = buildScene()
  console.log('dựng cảnh', (Date.now() - t0) / 1000, 's')
  const mk = () => new Float32Array(new SharedArrayBuffer(S * S * 3 * 4))
  const direct = mk(), soft = mk(), light = mk(), indirect = mk(), valid = new Uint8Array(new SharedArrayBuffer(S * S)), taken = new Uint8Array(new SharedArrayBuffer(S * S)), next = new Int32Array(new SharedArrayBuffer(4))
  const workers = Array.from({ length: n }, () => new Worker(new URL(import.meta.url), { workerData: { shared, direct, soft, light, indirect, valid, taken, next } }))
  const run = pass => { next[0] = 0; return Promise.all(workers.map(w => new Promise((ok, no) => { w.once('message', ok); w.once('error', no); w.postMessage(pass) }))) }
  const spread = (arr, ok = valid) => { // lấp điểm khuất và viền quanh từng mảng
    for (const it of items) {
      const has = new Uint8Array((it.w + 2) * (it.h + 2)), W = it.w + 2, H = it.h + 2, id = (x, y) => (it.y - 1 + y) * S + it.x - 1 + x
      let todo = []
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x && y && x < W - 1 && y < H - 1 && ok[id(x, y)]) has[y * W + x] = 1; else todo.push([x, y])
      if (todo.length === W * H) continue
      while (todo.length) {
        const got = [], rest = []
        for (const [x, y] of todo) {
          let c = 0, r = [0, 0, 0]
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < W && b < H && has[b * W + a]) { c++; const k = id(a, b) * 3; r[0] += arr[k]; r[1] += arr[k + 1]; r[2] += arr[k + 2] } }
          if (c) got.push([x, y, r.map(v => v / c)]); else rest.push([x, y])
        }
        if (!got.length) break
        for (const [x, y, r] of got) { has[y * W + x] = 1; const k = id(x, y) * 3; arr[k] = r[0]; arr[k + 1] = r[1]; arr[k + 2] = r[2] }
        todo = rest
      }
    }
  }
  // ánh sáng dội biến thiên chậm nên chỉ dò 1/4 số điểm; điểm bỏ qua mượn trạng thái khuất của điểm đã dò gần nhất
  const hidden = () => { for (const it of items) if (!patches[it.i].emit) for (let y = 0; y < it.h; y++) for (let x = 0; x < it.w; x++) if (!probe(x, y, it)) valid[(it.y + y) * S + it.x + x] = taken[(it.y + (y & ~1)) * S + it.x + (x & ~1)] }
  const blur = (arr, times) => {
    const tmp = new Float32Array(arr.length)
    for (let r = 0; r < times; r++) { tmp.set(arr); for (const it of items) for (let y = 0; y < it.h; y++) for (let x = 0; x < it.w; x++) {
      const s = [0, 0, 0]; let c = 0
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= it.w || b >= it.h) continue; const w = 3 - Math.max(Math.abs(i), Math.abs(j)), k = ((it.y + b) * S + it.x + a) * 3; s[0] += tmp[k] * w; s[1] += tmp[k + 1] * w; s[2] += tmp[k + 2] * w; c += w }
      const k = ((it.y + y) * S + it.x + x) * 3; for (let e = 0; e < 3; e++) arr[k + e] = s[e] / c
    } }
  }
  await run('direct'); console.log('dò tia', (Date.now() - t0) / 1000 | 0, 's'); spread(direct); spread(soft); blur(soft, 3); for (let i = 0; i < direct.length; i++) direct[i] += soft[i]; light.set(direct); console.log('trực tiếp', (Date.now() - t0) / 1000 | 0, 's')
  for (let b = 0; b < 2; b++) { await run('gather'); hidden(); spread(indirect, taken); blur(indirect, 2); for (let i = 0; i < light.length; i++) light[i] = direct[i] + indirect[i]; console.log('dội lần', b + 1, (Date.now() - t0) / 1000 | 0, 's') }
  spread(light)
  workers.forEach(w => w.terminate())
  const lum = []; for (const it of items) if (!patches[it.i].emit) for (let y = 0; y < it.h; y += 3) for (let x = 0; x < it.w; x += 3) { const k = ((it.y + y) * S + it.x + x) * 3; lum.push(Math.max(light[k], light[k + 1], light[k + 2])) }
  lum.sort((a, b) => a - b); const pc = p => lum[lum.length * p | 0]; console.log('phân vị 5/50/90/99/99.8:', [.05, .5, .9, .99, .998].map(p => pc(p).toFixed(3)).join(' '))
  const scale = pc(.997), out = Buffer.alloc(S * S * 3); let seed = 1
  for (let i = 0; i < out.length; i++) { const v = Math.min(1, Math.max(0, light[i] / scale)), e = v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055; seed = Math.imul(seed, 48271) >>> 0; out[i] = Math.min(255, Math.max(0, Math.round(e * 255 + (seed / 4294967296 - .5) * .9))) }
  const sharp = (await import('sharp')).default
  await sharp(out, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 93, smartSubsample: true }).toFile(new URL('assets/lightmap.webp', root).pathname.replace(/^\/([A-Z]:)/i, '$1'))
  await writeFile(new URL('data/lightmap.json', root), JSON.stringify({ scale: +scale.toFixed(4), median: +pc(.5).toFixed(4), size: S, hash: planHash(patches) }) + '\n')
  console.log('xong', (Date.now() - t0) / 1000 | 0, 's, scale', scale)
} else {
  const { direct, soft, light, indirect, valid, taken, next } = workerData
  const F = patches.map(sampler), lin = patches.map(q => new THREE.Color(surfaceColor(q.m)))
  const { main, plain, uv, owner } = workerData.shared, pos = main.p, bvh = loadTree(main), bvh2 = loadTree(plain), index = bvh.geometry.index.array, ray = new THREE.Ray()
  const emitters = patches.map((q, i) => [q, i]).filter(([q]) => q.emit).map(([q, i]) => {
    const c = q.P.reduce((s, p) => [s[0] + p[0], 0, s[2] + p[2]], [0, 0, 0]).map(v => v / q.P.length); let room = q.room || roomAt(c[0], c[2])?.id
    const a = q.m === 'sky' ? Math.PI * 2.1 ** 2 : q.lu * q.lv; return { q, i, room, a, n: q.m === 'glow' ? new V(0, 1, 0) : q.m === 'sky' ? new V(0, -1, 0) : new V(0, 0, -1), F: F[i] }
  })
  const o = new V(), n = new V(), a = new V(), b = new V(), d = new V(), t1 = new V(), t2 = new V(), p = new V()
  const occluded = max => { const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, max); return !!h }
  const L = lights.map(l => ({ p: new V(...l.p), d: new V(...l.d), I: l.I, col: l.col, cos: l.cos }))
  parentPort.on('message', pass => {
    for (;;) {
      const c = Atomics.add(next, 0, 1); if (c >= items.length) break
      const it = items[c], q = patches[it.i], f = F[it.i]; if (q.emit) { for (let y = 0; y < it.h; y++) for (let x = 0; x < it.w; x++) valid[(it.y + y) * S + it.x + x] = 1; continue }
      for (let y = 0; y < it.h; y++) for (let x = 0; x < it.w; x++) {
        const id = (it.y + y) * S + it.x + x; if (pass === 'gather') { taken[id] = 0; if (!probe(x, y, it)) continue }
        const s = (x + .5) / it.w, t = (y + .5) / it.h, e = 1e-3
        f(s, t, o); a.subVectors(f(Math.min(1, s + e), t, a), f(Math.max(0, s - e), t, b)); b.subVectors(f(s, Math.min(1, t + e), b), f(s, Math.max(0, t - e), p)); n.crossVectors(a, b).normalize(); if (!isFinite(n.x) || n.lengthSq() < .5) { valid[id] = 0; continue }
        o.addScaledVector(n, .004)
        let r = 0, g = 0, bl = 0
        if (pass === 'direct') {
          for (const l of L) {
            d.subVectors(l.p, o); const dist = d.length(); if (dist > 12) continue; d.divideScalar(dist); const cn = d.dot(n); if (cn <= 0) continue
            const ca = -d.dot(l.d); if (ca < l.cos[0]) continue; let k = Math.min(1, (ca - l.cos[0]) / (l.cos[1] - l.cos[0])); k = k * k * (3 - 2 * k)
            let vis = 0; const N = 6
            for (let i = 0; i < N; i++) { p.copy(l.p); const an = i * 2.4 + x * .7 + y * 1.3, rr = .07 * Math.sqrt((i + .5) / N); p.x += Math.cos(an) * rr; p.z += Math.sin(an) * rr; ray.origin.copy(o); ray.direction.subVectors(p, o); const m = ray.direction.length(); ray.direction.divideScalar(m); if (!occluded(m)) vis++ }
            const E = l.I * k * cn / (dist * dist) * vis / N / Math.PI; r += E * l.col[0]; g += E * l.col[1]; bl += E * l.col[2]
          }
          const r0 = r, g0 = g, b0 = bl; r = g = bl = 0
          const room = roomAt(Math.min(20.99, Math.max(-20.99, o.x)), Math.min(16.99, Math.max(-18.99, o.z)))?.id
          for (const em of emitters) {
            if (em.room !== room) continue
            const N = Math.ceil((em.q.m === 'glow' ? 14 : 16) * quality)
            for (let i = 0; i < N; i++) {
              em.F((i + Math.random()) / N, em.q.m === 'sky' ? 1 - Math.sqrt(Math.random()) : Math.random(), p); d.subVectors(p, o); const m = d.length(); d.divideScalar(m); const c1 = d.dot(n), c2 = -d.dot(em.n); if (c1 <= 0 || c2 <= 0) continue
              ray.origin.copy(o); ray.direction.copy(d); if (bvh2.raycastFirst(ray, THREE.DoubleSide, 0, m - .01)) continue
              const w = c1 * c2 / Math.max(.12, m * m) * em.a / N / Math.PI; r += w * em.q.emit[0]; g += w * em.q.emit[1]; bl += w * em.q.emit[2]
            }
          }
          direct[id * 3] = r0; direct[id * 3 + 1] = g0; direct[id * 3 + 2] = b0; soft[id * 3] = r; soft[id * 3 + 1] = g; soft[id * 3 + 2] = bl
          valid[id] = 1
        } else {
          t1.set(Math.abs(n.y) > .9 ? 1 : 0, Math.abs(n.y) > .9 ? 0 : 1, 0).cross(n).normalize(); t2.crossVectors(n, t1)
          const A = Math.ceil(8 * Math.sqrt(quality)), B = A; let back = 0
          for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
            const u1 = (i + Math.random()) / A, ph = 2 * Math.PI * (j + Math.random()) / B, rr = Math.sqrt(u1)
            ray.origin.copy(o); ray.direction.set(0, 0, 0).addScaledVector(t1, rr * Math.cos(ph)).addScaledVector(t2, rr * Math.sin(ph)).addScaledVector(n, Math.sqrt(1 - u1))
            const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) continue
            const own = owner[index[h.faceIndex * 3] / 3 | 0]
            if (own < 0) { r += .02; g += .017; bl += .013; continue }
            const I0 = index[h.faceIndex * 3], I1 = index[h.faceIndex * 3 + 1], I2 = index[h.faceIndex * 3 + 2]
            a.fromArray(pos, I0 * 3); b.fromArray(pos, I1 * 3).sub(a); d.fromArray(pos, I2 * 3).sub(a)
            const nx = b.y * d.z - b.z * d.y, ny = b.z * d.x - b.x * d.z, nz = b.x * d.y - b.y * d.x
            if (nx * ray.direction.x + ny * ray.direction.y + nz * ray.direction.z > 0) { back++; continue }
            if (patches[own].emit) { const em = patches[own]; if (em.m !== 'glow' && (em.room || 'lobby') !== roomAt(o.x, o.z)?.id) { r += em.emit[0]; g += em.emit[1]; bl += em.emit[2] } continue }
            p.copy(h.point).sub(a); const bb = b.dot(b), bd = b.dot(d), dd = d.dot(d), pb = p.dot(b), pd = p.dot(d), den = bb * dd - bd * bd, v = (dd * pb - bd * pd) / den, w = (bb * pd - bd * pb) / den, z = 1 - v - w
            const us = uv[I0 * 2] * z + uv[I1 * 2] * v + uv[I2 * 2] * w, vt = uv[I0 * 2 + 1] * z + uv[I1 * 2 + 1] * v + uv[I2 * 2 + 1] * w, T = items[own]
            const k = ((T.y + Math.min(T.h - 1, Math.max(0, vt * T.h | 0))) * S + T.x + Math.min(T.w - 1, Math.max(0, us * T.w | 0))) * 3, col = lin[own]
            r += light[k] * col.r; g += light[k + 1] * col.g; bl += light[k + 2] * col.b
          }
          const N = A * B; valid[id] = taken[id] = back > N * .3 ? 0 : 1; indirect[id * 3] = r / N; indirect[id * 3 + 1] = g / N; indirect[id * 3 + 2] = bl / N
        }
      }
    }
    parentPort.postMessage('ok')
  })
}
