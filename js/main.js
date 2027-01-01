import * as T from '../vendor/three.module.min.js'
import { ROOMS, roomById, EXHIBITS, TOUR, DOORS, ATLAS, FINE, buildPatches, packAtlas, buildGrid, findPath, walkable, viewOf, roomAt, onWall, outline, planHash, surfaceColor } from './plan.js'
import { surfaceTexture, exhibitMaterials } from './textures.js'
import { drawPanel } from './panels.js'
import { createModels } from './models.js'
import { wallPhotos, photosOf } from './photos.js'
import { createSandTable } from './sandtable.js'
import { createSandTableUI } from './sandtable-ui.js'

const $ = id => document.getElementById(id), json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json() })
const image = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u })
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, EYE = 1.65, LOOK = .002 /* độ nhạy khi kéo chuột */, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a))

const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .78
const cv = renderer.domElement; cv.tabIndex = 0; cv.setAttribute('aria-label', 'Không gian bảo tàng 3D'); $('stage').append(cv)
const scene = new T.Scene(); scene.background = new T.Color('#1e1814')
const camera = new T.PerspectiveCamera(62, 1, .05, 120); camera.rotation.order = 'YXZ'

const [content, light, photos, map] = await Promise.all([json('data/content.json'), json('data/lightmap.json'), json('data/photos.json').catch(() => []), json('assets/sandtable/map.json')])
const [lm, relief] = await Promise.all([new T.TextureLoader().loadAsync('assets/lightmap.webp'), image('assets/sandtable/relief.webp'), ...[400, 600, 800].map(w => document.fonts.load(`${w} 20px "Be Vietnam Pro"`, 'Việt Bắc'))])
const items = Object.fromEntries(content.rooms.flatMap(r => r.items).map(i => [i.id, i])), exById = Object.fromEntries(EXHIBITS.map(e => [e.id, e]))

/* ---------- kiến trúc ---------- */
const { patches, lights } = buildPatches(wallPhotos(photos)), atlas = packAtlas(patches)
if (planHash(patches) !== light.hash) console.warn('Bản đồ sáng không khớp mặt bằng, cần chạy: npm run bake')
lm.flipY = false; lm.colorSpace = T.SRGBColorSpace; lm.channel = 1; lm.generateMipmaps = false; lm.minFilter = T.LinearFilter
{ // phòng ảo làm ánh phản chiếu
  const s = new T.Scene(), b = (c, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); s.add(m) }
  b('#6b5a48', 20, 10, 20, 0, 0, 0); b(new T.Color(9, 8.4, 7.4), 5, .1, 5, 0, 4.8, 0); for (let i = 0; i < 6; i++) b(new T.Color(16, 12, 8), .7, .2, .7, Math.cos(i) * 7, 4, Math.sin(i) * 7); b('#3a2a1e', 20, .1, 20, 0, -4.9, 0)
  const p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(s, .03).texture; p.dispose()
}
const bakedOnly = m => { // kiến trúc chỉ nhận ánh sáng đã nướng, cộng ánh phản chiếu nhẹ
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin + '\nreflectedLight.directDiffuse = vec3(0.); reflectedLight.directSpecular = vec3(0.); irradiance = vec3(0.);').replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\([^;]*;/, '')) }
  m.customProgramCacheKey = () => 'baked'; return m
}
const LMI = light.scale * Math.PI * clamp(.36 / light.median, .8, 2.2), groups = new Map(), arch = new T.Group(), ceil = new T.Group(); scene.add(arch, ceil)
patches.forEach((q, i) => { const k = q.m + (q.ceil ? '|c' : ''); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i) })
const pickables = [], texJobs = []
for (const [key, ids] of groups) {
  const q0 = patches[ids[0]], pos = [], uv = [], uv1 = [], idx = [], own = []
  for (const id of ids) {
    const q = patches[id], it = atlas[id], base = pos.length / 3
    for (let j = 0; j <= q.nv; j++) for (let i = 0; i <= q.nu; i++) { const k = j * (q.nu + 1) + i; pos.push(...q.P[k]); uv.push(...q.uv[k]); uv1.push((it.x + i / q.nu * it.w) / ATLAS, (it.y + j / q.nv * it.h) / ATLAS) }
    for (let j = 0; j < q.nv; j++) for (let i = 0; i < q.nu; i++) { const a = base + j * (q.nu + 1) + i, b = a + 1, c = a + q.nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); own.push(id, id) }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new T.Float32BufferAttribute(uv1, 2)); g.setIndex(idx); g.computeVertexNormals()
  const [kind, ...rest] = q0.m.split(':'), arg = rest.join(':'); let m
  if (q0.emit) m = new T.MeshBasicMaterial({ color: kind === 'sky' ? new T.Color(2.2, 2.35, 2.6) : kind === 'glow' ? new T.Color(2.6, 2.1, 1.45) : new T.Color(1.7, 1.85, 2.05) })
  else {
    m = bakedOnly(new T.MeshStandardMaterial({ lightMap: lm, lightMapIntensity: LMI, roughness: { oak: .42, stone: .3, stoneHall: .28, jambFloor: .42, photo: .6, dark: .5, frame: .5 }[kind] ?? .9, envMapIntensity: { oak: .45, stone: .45, stoneHall: .5, photo: .15 }[kind] ?? .22 }))
    if (kind === 'photo') { m.color.set('#777'); texJobs.push(async () => { const t = await new T.TextureLoader().loadAsync(arg); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.color.set('#fff'); m.needsUpdate = true }) }
    else if (kind === 'panel') { m.color.set(surfaceColor('panel')); const q = q0; texJobs.unshift(async () => { const t = new T.CanvasTexture(drawPanel(arg, q.lu, q.lv, { content, items, relief, map, credits: photos.length ? `Bảo tàng dùng ${photos.length} ảnh có giấy phép tự do.` : '' })); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.color.set('#fff'); if (kind === 'panel' && arg.startsWith('title:')) { m.transparent = true; m.depthWrite = false } m.needsUpdate = true }) }
    else m.map = surfaceTexture(T, q0.m)
  }
  const mesh = new T.Mesh(g, m); mesh.userData.own = own; (q0.ceil ? ceil : arch).add(mesh); if (!q0.ceil) pickables.push(mesh)
}
{ // đèn rọi treo dưới vòm
  const body = new T.InstancedMesh(new T.CylinderGeometry(.055, .065, .2, 14), new T.MeshStandardMaterial({ color: '#231d19', roughness: .5 }), lights.length), stem = new T.InstancedMesh(new T.CylinderGeometry(.009, .009, 1, 6), body.material, lights.length), face = new T.InstancedMesh(new T.CircleGeometry(.05, 16), new T.MeshBasicMaterial({ color: new T.Color(4, 3.3, 2.4) }), lights.length), o = new T.Object3D()
  lights.forEach((l, i) => { const p = new T.Vector3(...l.p), d = new T.Vector3(...l.d); o.scale.set(1, 1, 1); o.position.copy(p).addScaledVector(d, -.1); o.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d); o.updateMatrix(); body.setMatrixAt(i, o.matrix); o.position.copy(p).addScaledVector(d, .003); o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); o.updateMatrix(); face.setMatrixAt(i, o.matrix); const h = l.top - l.p[1]; o.position.set(p.x, p.y + h / 2, p.z); o.quaternion.identity(); o.scale.set(1, h, 1); o.updateMatrix(); stem.setMatrixAt(i, o.matrix) })
  ceil.add(body, stem, face)
}

/* ---------- hiện vật ---------- */
scene.add(new T.HemisphereLight('#fff3dc', '#6b4f38', .85)); const key = new T.DirectionalLight('#ffeccb', 1.55); key.position.set(-3, 7, 5); scene.add(key)
function mergeGroup(g) { // gộp theo vật liệu để ít lượt vẽ
  g.updateMatrixWorld(true); const by = new Map(), out = new T.Group()
  g.traverse(o => { if (o.isMesh) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o) } })
  for (const [m, list] of by) {
    const P = [], N = [], U = []; for (const o of list) { const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); const a = q.attributes; for (const v of a.position.array) P.push(v); for (const v of a.normal.array) N.push(v); if (m.map) for (const v of a.uv.array) U.push(v); q.dispose() }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (m.map) q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); out.add(new T.Mesh(q, m))
  }
  return out
}
const models = createModels(T, exhibitMaterials(T)), glass = new T.MeshStandardMaterial({ color: '#dfeef0', transparent: true, opacity: .1, roughness: .04, envMapIntensity: 1.6, depthWrite: false }), edge = new T.MeshStandardMaterial({ color: '#2a221d', roughness: .4, metalness: .5 })
const shapes = {} // hình của từng hiện vật, dùng để vẽ viền sáng khi rê chuột
const proxyMat = new T.MeshBasicMaterial({ visible: false })
for (const e of EXHIBITS) {
  if (!e.size) continue
  const [w, h, l] = e.size
  if (models[e.id]) { const g = shapes[e.id] = mergeGroup(models[e.id]()); g.position.set(e.x, h, e.z); scene.add(g) }
  if (e.glass) {
    const G = e.glass, c = new T.Mesh(new T.BoxGeometry(w - .04, G, l - .04), glass); c.position.set(e.x, h + G / 2 + .002, e.z); scene.add(c)
    const fr = new T.Group(), t = .014; for (const a of [-1, 1]) for (const b of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(t, G, t), edge); m.position.set(a * (w / 2 - .02), G / 2, b * (l / 2 - .02)); fr.add(m) } for (const a of [-1, 1]) for (const y of [0, G]) { const m = new T.Mesh(new T.BoxGeometry(w - .03, t, t), edge); m.position.set(0, y, a * (l / 2 - .02)); fr.add(m); const n = new T.Mesh(new T.BoxGeometry(t, t, l - .03), edge); n.position.set(a * (w / 2 - .02), y, 0); fr.add(n) }
    const f = mergeGroup(fr); f.position.set(e.x, h, e.z); scene.add(f)
  }
  const H = e.glass || (e.y - h) * 2 || 1, p = new T.Mesh(new T.BoxGeometry(w, Math.max(.4, H), l), proxyMat); p.position.set(e.x, h + Math.max(.4, H) / 2, e.z); p.userData.ex = e.id; p.updateMatrixWorld(); scene.add(p); pickables.push(p)
}
const table = await createSandTable({ THREE: T, base: 'assets/sandtable/', width: 6.4 }); table.group.position.y = roomH('r4-sa-ban') + .002; scene.add(table.group); table.seek(70); table.pause()
function roomH(id) { return exById[id].size[1] }

/* ---------- viền sáng khi rê chuột ---------- */
for (const e of EXHIBITS) {
  let g
  if (e.id === 'r4-sa-ban') { g = new T.BoxGeometry(6.4, .24, table.depth); g.translate(e.x, e.size[1] + .12, e.z) }
  else if (!shapes[e.id]) {
    const P = []; for (const q of patches) if (e.id === 'r6-con-so' ? q.board === 'numbers' : q.ex === e.id && !q.m.startsWith('plinth')) { const [a, b, c, d] = q.P; P.push(...a, ...b, ...c, ...b, ...d, ...c) }
    g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  }
  if (g) { const m = new T.Mesh(g); m.layers.set(1); m.visible = false; scene.add(m); shapes[e.id] = m; m.userData.maskOnly = true }
}
const mask = new T.WebGLRenderTarget(1, 1), white = new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide }), glowScene = new T.Scene(), glowCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
const glow = new T.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { shape: { value: mask.texture }, px: { value: new T.Vector2() } },
  vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D shape; uniform vec2 px; varying vec2 p;
  void main(){
    float c = texture2D(shape, p).r, rim = 0., halo = 0.;
    for (int i = 0; i < 16; i++) { float a = float(i) * .3926991; vec2 d = vec2(cos(a), sin(a)) * px; rim = max(rim, abs(c - texture2D(shape, p + d * 2.2).r)); halo += texture2D(shape, p + d * 6.).r + texture2D(shape, p + d * 12.).r * .6; }
    float edge = clamp(rim + halo * .032 * (1. - c), 0., 1.);
    gl_FragColor = vec4(mix(vec3(1., .7, .2), vec3(1., .95, .7), rim), max(edge, c * .16));
  }` })
glowScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), glow))
let lit = null
function light1(id) { if (lit !== id) { lit = id; dirty = true } }
function drawGlow() {
  const g = lit && shapes[lit]; if (!g) return
  const seen = g.visible; g.visible = true; g.traverse(o => o.layers.enable(1))
  const size = renderer.getDrawingBufferSize(new T.Vector2()); if (mask.width !== size.x || mask.height !== size.y) mask.setSize(size.x, size.y); glow.uniforms.px.value.set(1 / innerWidth, 1 / innerHeight)
  const bg = scene.background; scene.background = null; scene.overrideMaterial = white; camera.layers.set(1)
  renderer.setRenderTarget(mask); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null)
  camera.layers.set(0); scene.background = bg; scene.overrideMaterial = null; g.visible = seen; if (!g.userData.maskOnly) g.traverse(o => o.layers.disable(1))
  renderer.autoClear = false; renderer.render(glowScene, glowCam); renderer.autoClear = true
}

/* ---------- điểm đánh dấu ---------- */
const stops = new T.Group(); scene.add(stops)
function addStop(room, x, z, go) { // vòng tròn trên sàn: bấm để đi tới, như bản demo
  const m = new T.MeshBasicMaterial({ color: '#fff8dc', transparent: true, opacity: .55, depthWrite: false }), g = new T.Group(), a = new T.Mesh(ringA, m), b = new T.Mesh(ringB, m)
  g.add(a, b); g.rotation.x = -Math.PI / 2; g.position.set(x, .014, z); g.userData = { room, go, m }; stops.add(g)
}
const ringA = new T.RingGeometry(.23, .34, 56), ringB = new T.RingGeometry(.365, .378, 56)
for (const e of EXHIBITS) { const v = viewOf(e); addStop(e.room, v.x, v.z, () => { closePanel(); active = e.id; goTo(v.x, v.z, v.yaw, v.pitch) }) }
for (const d of DOORS) for (const [here, there] of [[d.a, d.b], [d.b, d.a]]) { const k = (here === d.a ? -1 : 1) * (here === 'r4' && d.axis === 'z' && d.at < 0 ? 2.5 : 1.1); addStop(here, d.axis === 'x' ? d.at + k : d.c, d.axis === 'x' ? d.c : d.at + k, () => visitRoom(there)) }
let hot = null
function heat(s) { if (hot === s) return; if (hot) hot.userData.m.opacity = .55; hot = s; if (s) s.userData.m.opacity = 1; dirty = true }
function stopNear(p) { let best = null, bd = 1.1; for (const s of stops.children) { if (s.userData.room !== room?.id) continue; const d = Math.hypot(s.position.x - p.x, s.position.z - p.z); if (d < bd) { bd = d; best = s } } return best }

/* ---------- di chuyển ---------- */
const grid = buildGrid(), me = { x: 0, z: 14.6, yaw: 0, pitch: .06, fov: 62 }
let mode = 'walk', walk = null, active = null, dirty = true, shift = 0, room = null, touring = false, tourTimer = 0, vel = [0, 0]
const keys = new Set()
const orbit = { cx: 0, cy: 0, cz: 0, az: 0, el: .9, r: 8, min: 3, max: 12, goal: null }
function goTo(x, z, yaw, pitch = 0, done) {
  if (mode !== 'walk') leaveOrbit()
  const path = findPath(grid, [me.x, me.z], [x, z]); if (!path) return
  let len = 0; const seg = [0]; for (let i = 1; i < path.length; i++) seg.push(len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  walk = { path, seg, len, t: 0, dur: calm ? .01 : clamp(len / 3.4, .7, 7), y0: me.yaw, p0: me.pitch, yaw, pitch, done }; dirty = true
}
function pointAt(w, s) { let i = 1; while (i < w.seg.length - 1 && w.seg[i] < s) i++; const a = w.path[i - 1], b = w.path[i], k = w.seg[i] > w.seg[i - 1] ? (s - w.seg[i - 1]) / (w.seg[i] - w.seg[i - 1]) : 1; return [a[0] + (b[0] - a[0]) * clamp(k, 0, 1), a[1] + (b[1] - a[1]) * clamp(k, 0, 1)] }
function stepWalk(dt) {
  const w = walk; w.t = Math.min(1, w.t + dt / w.dur); const k = w.t < .5 ? 2 * w.t * w.t : 1 - 2 * (1 - w.t) ** 2, s = k * w.len
  ;[me.x, me.z] = pointAt(w, s)
  const ahead = pointAt(w, Math.min(w.len, s + 1.1)), left = w.len - s, dx = ahead[0] - me.x, dz = ahead[1] - me.z
  let want = me.yaw; if (w.free); else if (left > 1.6 && Math.hypot(dx, dz) > .2) want = Math.atan2(-dx, -dz); else if (w.yaw != null) want = w.yaw
  const rate = 1 - Math.exp(-dt * (left < 1.6 ? 5.5 : 3.4)); me.yaw += wrapA(want - me.yaw) * rate; if (!w.free) me.pitch += ((left < 1.6 ? w.pitch : 0) - me.pitch) * rate
  if (w.t >= 1 && (w.yaw == null || Math.abs(wrapA(w.yaw - me.yaw)) < .004 || calm)) { if (w.yaw != null) { me.yaw = w.yaw; me.pitch = w.pitch } walk = null; w.done?.() }
}
function visitRoom(id) { closePanel(); const [x, z, yaw] = roomById[id].start; goTo(x, z, yaw) }
function visit(id) {
  const e = exById[id], v = viewOf(e); closePanel(); active = id
  goTo(v.x, v.z, v.yaw, v.pitch, () => { if (id === 'r4-sa-ban') openTable(); else openPanel(id) })
}

/* ---------- bảng thuyết minh ---------- */
function openPanel(id) {
  const it = items[id], ph = photosOf(photos, id)[0]; active = id; const n = TOUR.indexOf(id)
  $('p-date').textContent = it.date; $('p-title').textContent = it.title; $('p-body').textContent = it.body; $('p-note').textContent = it.note || ''
  $('p-facts').replaceChildren(...(it.facts || []).map(f => { const li = document.createElement('li'); li.textContent = f; return li }))
  $('p-src').replaceChildren('Nguồn: ', ...it.sources.map(s => { const a = document.createElement('a'); a.href = s.url; a.textContent = s.label + ' ↗'; a.target = '_blank'; a.rel = 'noopener'; return a }))
  $('p-fig').hidden = !ph; if (ph) { $('p-img').src = ph.file; $('p-img').alt = ph.caption; credit($('p-cap'), ph) }
  $('p-count').textContent = (n + 1) + ' / ' + TOUR.length; $('p-prev').disabled = n === 0; $('p-next').textContent = n === TOUR.length - 1 ? 'Về sảnh' : 'Tiếp ›'
  $('panel').hidden = false; $('p-scroll').scrollTop = 0; history.replaceState(null, '', '#' + id); dirty = true
  if (touring) tourTimer = clamp(it.body.length / 17, 10, 40)
}
function credit(el, p) { const a = document.createElement('a'); a.href = p.source; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${p.author}, ${p.license}`; el.replaceChildren(p.caption + ' ', a) }
function closePanel() { $('panel').hidden = true; active = null; dirty = true }
const next = d => { const n = TOUR.indexOf(active) + d; if (n >= TOUR.length) { stopTour(); visitRoom('lobby') } else if (n >= 0) visit(TOUR[n]) }
function stopTour() { touring = false; tourTimer = 0; $('btn-tour').setAttribute('aria-pressed', false); $('btn-tour').textContent = 'Tham quan tự động' }

/* ---------- sa bàn và góc nhìn từ trên ---------- */
let was = null
const ui = createSandTableUI({ table, root: $('stage'), onClose: () => { if (mode === 'table') leaveOrbit() } }); ui.hide()
function openTable() { active = 'r4-sa-ban'; mode = 'table'; was = { ...me }; Object.assign(orbit, { cx: 0, cy: .9, cz: .2, az: 0, el: .3, r: 5.8, min: 2.6, max: 8.4, goal: { el: .92, r: 6.6 } }); table.seek(0); ui.show(); history.replaceState(null, '', '#r4-sa-ban'); dirty = true }
function openAbove() { closePanel(); if (mode === 'table') leaveOrbit(); stopTour(); walk = null; mode = 'above'; was = { ...me }; ceil.visible = false; Object.assign(orbit, { cx: 0, cy: 0, cz: -.5, az: .25, el: .5, r: 30, min: 14, max: 64, goal: { el: .95, r: 44 } }); $('btn-above').setAttribute('aria-pressed', true); $('btn-above').textContent = 'Xuống lại sàn'; dirty = true }
function leaveOrbit() { if (mode === 'walk') return; if (mode === 'table') { mode = 'walk'; ui.hide(); table.pause(); table.seek(70); if (touring) tourTimer = .1 } mode = 'walk'; ceil.visible = true; Object.assign(me, was); $('btn-above').setAttribute('aria-pressed', false); $('btn-above').textContent = 'Nhìn từ trên'; dirty = true }

/* ---------- vòng lặp ---------- */
let last = performance.now()
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; tick(dt)
}
function tick(dt) {
  if (table.update(dt)) dirty = true
  if (walk) { stepWalk(dt); dirty = true }
  else if (mode === 'walk' && !document.body.classList.contains('intro')) { // W A S D và phím mũi tên
    const on = (...k) => k.some(c => keys.has(c)) ? 1 : 0, f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD') - on('KeyA'), turn = on('ArrowLeft') - on('ArrowRight')
    const sp = 3 / Math.max(1, Math.hypot(f, s)), k = 1 - Math.exp(-dt * 9), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw)
    vel[0] += ((-sn * f + cs * s) * sp - vel[0]) * k; vel[1] += ((-cs * f - sn * s) * sp - vel[1]) * k
    if (Math.hypot(...vel) > .03) { const nx = me.x + vel[0] * dt, nz = me.z + vel[1] * dt; if (walkable(grid, nx, me.z)) me.x = nx; if (walkable(grid, me.x, nz)) me.z = nz; if ((f || s) && active) closePanel(); dirty = true }
    if (turn) { me.yaw += turn * dt * 1.7; dirty = true }
  } else if (document.body.classList.contains('intro') && !calm) { me.yaw = .16 * Math.sin(performance.now() / 5200); dirty = true }
  if (orbit.goal && mode !== 'walk') { const k = calm ? 1 : 1 - Math.exp(-dt * 2.6); orbit.el += (orbit.goal.el - orbit.el) * k; orbit.r += (orbit.goal.r - orbit.r) * k; if (Math.abs(orbit.goal.r - orbit.r) < .01) orbit.goal = null; dirty = true }
  const aim = !$('panel').hidden && innerWidth > 760 ? 1 : 0; if (Math.abs(aim - shift) > .002) { shift += (aim - shift) * (calm ? 1 : 1 - Math.exp(-dt * 6)); dirty = true }
  if (touring && !walk && tourTimer > 0 && (tourTimer -= dt) <= 0) next(1)
  if (touring && mode === 'table' && table.time >= table.duration - .05) leaveOrbit(), active = 'r4-sa-ban'
  if (dirty) { dirty = false; draw() }
}
function draw() {
  const W = innerWidth, H = innerHeight, narrow = Math.max(1, 1.15 / camera.aspect)
  if (mode === 'walk') { camera.position.set(me.x, EYE, me.z); camera.rotation.set(me.pitch, me.yaw, 0); camera.fov = clamp(me.fov * (camera.aspect < 1 ? 1.25 : 1), 30, 90) }
  else { const r = orbit.r * narrow; camera.position.set(orbit.cx + Math.sin(orbit.az) * Math.cos(orbit.el) * r, orbit.cy + Math.sin(orbit.el) * r, orbit.cz + Math.cos(orbit.az) * Math.cos(orbit.el) * r); camera.lookAt(orbit.cx, orbit.cy, orbit.cz); camera.fov = 48 }
  const oy = mode === 'table' ? ui.element.offsetHeight / 2 : 0
  if (shift > .002 || oy) camera.setViewOffset(W, H, shift * 208, oy, W, H); else camera.clearViewOffset()
  camera.updateProjectionMatrix()
  const r = mode === 'above' ? null : roomAt(me.x, me.z); if (r !== room) { room = r; $('where').textContent = r ? (r.n ? 'Phòng ' + r.n + ': ' : '') + r.title : 'Toàn cảnh bảo tàng' }
  stops.visible = mode === 'walk'; stops.children.forEach(s => { s.visible = !!r && s.userData.room === r.id })
  renderer.render(scene, camera); if (mode === 'walk' && !walk) drawGlow()
}
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; dirty = true }; addEventListener('resize', resize); resize()

/* ---------- chuột, chạm, phím ---------- */
const ray = new T.Raycaster(), ptr = new T.Vector2(); let drag = null
function pick(ev) {
  ptr.set(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2); ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(pickables, false)[0]; if (!h) return null
  if (h.object.userData.ex) return { ex: h.object.userData.ex, p: h.point }
  const q = patches[h.object.userData.own[h.faceIndex]]; if (q.ex) return { ex: q.ex, p: h.point }
  if (q.board === 'numbers') return { ex: 'r6-con-so', p: h.point }
  if (q.board === 'map') return { map: true, p: h.point }
  if (q.m.startsWith('panel:sign:')) return { room: q.m.split(':')[2], p: h.point }
  return q.floor ? { floor: true, p: h.point } : { p: h.point }
}
cv.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) return; drag = { x: e.clientX, y: e.clientY, moved: false }; cv.setPointerCapture(e.pointerId); cv.focus({ preventScroll: true }) })
cv.addEventListener('pointermove', e => {
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 5) return
    drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; cv.classList.add('drag'); heat(null); light1(null); $('tip').hidden = true; if (touring) stopTour(); if (walk) { walk.yaw = null; walk.free = true } // người xem đã tự xoay thì không tự xoay nữa
    if (mode === 'walk') { const k = camera.fov / 62 * LOOK * 900 / innerHeight; me.yaw += dx * k; me.pitch = clamp(me.pitch + dy * k, -1.2, 1.2) } else { orbit.goal = null; orbit.az -= dx * LOOK * 1.5; orbit.el = clamp(orbit.el + dy * LOOK * 1.2, mode === 'above' ? .35 : .15, 1.5) }
    dirty = true; return
  }
  if (e.pointerType === 'touch' || walk || document.body.classList.contains('intro')) return
  const h = pick(e), tip = h?.ex ? items[h.ex].title : h?.room ? 'Sang ' + roomById[h.room].title : h?.map ? 'Mở sơ đồ' : ''
  const st = h?.floor && mode === 'walk' ? stopNear(h.p) : null; heat(st); light1(h?.ex && mode === 'walk' ? h.ex : null)
  cv.classList.toggle('hot', !!(tip || st)); $('tip').hidden = !tip || mode === 'table'; if (tip) { $('tip').textContent = tip; $('tip').style.transform = `translate(${Math.min(innerWidth - 220, e.clientX + 16)}px,${e.clientY + 18}px)` }
})
cv.addEventListener('pointerup', e => {
  const d = drag; drag = null; cv.classList.remove('drag'); if (!d || d.moved || document.body.classList.contains('intro')) return
  const h = pick(e); if (!h || mode === 'table') return; light1(null); stopTour(); $('tip').hidden = true
  if (mode === 'above') { const r = roomAt(h.p.x, h.p.z); if (r) { leaveOrbit(); const [x, z, y] = r.start; Object.assign(me, { x, z, yaw: y, pitch: 0 }) } return }
  if (h.ex) visit(h.ex); else if (h.room) visitRoom(h.room); else if (h.map) openMap()
  else if (h.floor) stopNear(h.p)?.userData.go()
})
cv.addEventListener('pointercancel', () => { drag = null; cv.classList.remove('drag') }); cv.addEventListener('pointerleave', () => { heat(null); light1(null); $('tip').hidden = true; dirty = true })
cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'walk') me.fov = clamp(me.fov + e.deltaY * .02, 30, 72); else { orbit.goal = null; orbit.r = clamp(orbit.r * (1 + e.deltaY * .0007), orbit.min, orbit.max) } dirty = true }, { passive: false })
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT)$/.test(e.target.tagName)) return
  if (e.code === 'Escape') { if (mode !== 'walk') leaveOrbit(); else closePanel(); stopTour() }
  if (mode === 'walk' && !document.body.classList.contains('intro') && /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) { e.preventDefault(); keys.add(e.code); walk = null; if (touring) stopTour() }
}); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear())

/* ---------- nút bấm ---------- */
function openMap() { $('map').showModal() }
$('btn-map').onclick = openMap; $('home').onclick = () => { stopTour(); visitRoom('lobby') }; $('p-close').onclick = () => { stopTour(); closePanel() }
$('p-next').onclick = () => next(1); $('p-prev').onclick = () => next(-1); $('btn-above').onclick = () => mode === 'above' ? leaveOrbit() : openAbove()
$('btn-tour').onclick = () => { if (touring) return stopTour(); if (mode === 'above') leaveOrbit(); touring = true; $('btn-tour').setAttribute('aria-pressed', true); $('btn-tour').textContent = 'Dừng tham quan'; visit(active || TOUR[0]) }
$('p-zoom').onclick = () => { const p = photosOf(photos, active)[0]; $('photo-img').src = p.file; $('photo-img').alt = p.caption; credit($('photo-cap'), p); $('photo').showModal() }
for (const d of document.querySelectorAll('dialog')) { d.querySelector('[data-close]').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close() } }
{
  const ns = 'http://www.w3.org/2000/svg', el = (t, a, p) => { const o = document.createElementNS(ns, t); for (const k in a) o.setAttribute(k, a[k]); p?.append(o); return o }
  for (const r of ROOMS) {
    const g = el('g', {}, $('plan')); let d = ''; for (const p of outline(r)) for (let i = 0; i <= (p.n || 1); i++) { const [x, z] = p.at(p.len * i / (p.n || 1)); d += (d ? 'L' : 'M') + x.toFixed(2) + ' ' + z.toFixed(2) }
    el('path', { d: d + 'Z', fill: r.wall, stroke: '#2b1b12', 'stroke-width': .28 }, g); const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, ink = ['lobby', 'r4'].includes(r.id) ? '#2b1b12' : '#fff8ea'
    if (r.n) el('text', { x, y: z, 'font-size': 2.8, 'font-weight': 800, fill: ink }, g).textContent = r.n
    const ws = r.title.split(' '), half = r.title.length > 14 ? Math.ceil(ws.length / 2) : ws.length; [ws.slice(0, half), ws.slice(half)].forEach((w, i) => { if (w.length) el('text', { x, y: z + 1.4 + i * 1.15, 'font-size': .95, 'font-weight': 600, fill: ink }, g).textContent = w.join(' ') })
    g.onclick = () => { $('map').close(); stopTour(); visitRoom(r.id) }
    const h = document.createElement('h3'); h.textContent = (r.n ? r.n + '. ' : '') + r.title; if (r.n) $('list').append(h, ...EXHIBITS.filter(e => e.room === r.id).map(e => { const b = document.createElement('button'); b.type = 'button'; b.textContent = items[e.id].title; b.onclick = () => { $('map').close(); stopTour(); visit(e.id) }; return b }))
  }
  for (const d of DOORS) { const t = d.a === 'r4' || d.b === 'r4' ? 1.4 : .9; el('rect', { ...(d.axis === 'x' ? { x: d.at - t / 2, y: d.c - d.w / 2, width: t, height: d.w } : { x: d.c - d.w / 2, y: d.at - t / 2, width: d.w, height: t }), fill: '#fbf1dc', 'pointer-events': 'none' }, $('plan')) }
}
for (const job of texJobs) await job().catch(e => console.warn('Thiếu hình:', e.message))
dirty = true; requestAnimationFrame(frame)
function enter() { document.body.classList.remove('intro'); cv.focus({ preventScroll: true }); const id = location.hash.slice(1); if (exById[id]) visit(id); else goTo(0, 13.2, 0) }
$('enter').textContent = 'Vào tham quan'; $('enter').disabled = false; $('enter').onclick = enter
window.museum = { TOUR, light1, next, table, get active() { return active }, me, orbit, tick, draw, renderer, scene, visit, openPanel, openTable, openAbove, leaveOrbit, enter, get mode() { return mode }, get walking() { return !!walk } } // để kiểm thử
