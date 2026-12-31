// Dựng dữ liệu cho sa bàn: node tools/build-terrain.mjs [thư-mục-cache]
// Đầu vào: AWS Terrain Tiles (độ cao) + OpenStreetMap qua Overpass (sông, đường, biên giới).
// Đầu ra trong assets/sandtable/: height.bin (Uint16 LE), relief.webp (màu + bóng địa hình), map.json (khung, địa danh, tuyến).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const OUT = fileURLToPath(new URL('../assets/sandtable/', import.meta.url));
const CACHE = process.argv[2] || join(tmpdir(), 'sandtable-geo-cache');
const BOX = { w: 104.75, e: 107.15, s: 20.92, n: 22.95 };
const Z = 10, TILE = 256, TEX_W = 2048, GRID_W = 265;
const UA = { 'User-Agent': 'terrain-build/1.0' };
await mkdir(CACHE, { recursive: true });
await mkdir(OUT, { recursive: true });

const cached = async (name, get) => {
  const f = join(CACHE, name);
  try { return await readFile(f); } catch { /* chưa có */ }
  const b = await get();
  await writeFile(f, b);
  return b;
};

// ---- Phép chiếu Mercator, tính theo điểm ảnh của mức zoom Z ----
const world = TILE * 2 ** Z;
const mx = (lon) => (lon + 180) / 360 * world;
const my = (lat) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * world; };
const X0 = mx(BOX.w), X1 = mx(BOX.e), Y0 = my(BOX.n), Y1 = my(BOX.s);
const aspect = (Y1 - Y0) / (X1 - X0);
const uv = ([lon, lat]) => [(mx(lon) - X0) / (X1 - X0), (my(lat) - Y0) / (Y1 - Y0)];
const TEX_H = Math.round(TEX_W * aspect), GRID_H = Math.round((GRID_W - 1) * aspect) + 1;

// ---- Độ cao ----
const PAD = 24;
const px0 = Math.floor(X0) - PAD, py0 = Math.floor(Y0) - PAD;
const W = Math.ceil(X1) + PAD - px0, H = Math.ceil(Y1) + PAD - py0;
const dem = new Float32Array(W * H);
const jobs = [];
for (let ty = Math.floor(py0 / TILE); ty <= (py0 + H - 1) / TILE; ty++)
  for (let tx = Math.floor(px0 / TILE); tx <= (px0 + W - 1) / TILE; tx++) jobs.push([tx, ty]);
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let j; (j = jobs.pop());) {
    const [tx, ty] = j;
    const png = await cached(`${Z}_${tx}_${ty}.png`, async () => {
      const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`, { headers: UA });
      if (!r.ok) throw new Error(`Tile ${tx}/${ty}: HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    });
    const d = await sharp(png).removeAlpha().raw().toBuffer();
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const X = tx * TILE + x - px0, Y = ty * TILE + y - py0;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const i = (y * TILE + x) * 3;
      dem[Y * W + X] = d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
    }
  }
}));

const blur = (src, sigma) => { // hộp 3 lượt ~ Gauss
  const r = Math.max(1, Math.round(sigma)); let a = src;
  for (let pass = 0; pass < 3; pass++) for (const [n, m, sn, sm] of [[H, W, W, 1], [W, H, 1, W]]) {
    const b = new Float32Array(W * H);
    for (let j = 0; j < n; j++) {
      let s = 0; const at = (k) => a[j * sn + Math.min(m - 1, Math.max(0, k)) * sm];
      for (let k = -r; k <= r; k++) s += at(k);
      for (let k = 0; k < m; k++) { b[j * sn + k * sm] = s / (2 * r + 1); s += at(k + r + 1) - at(k - r); }
    }
    a = b;
  }
  return a;
};
const sampler = (a) => (x, y) => { // toạ độ điểm ảnh toàn cầu -> nội suy song tuyến
  x = Math.min(W - 1.001, Math.max(0, x - px0 - .5)); y = Math.min(H - 1.001, Math.max(0, y - py0 - .5));
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, k = j * W + i;
  return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + W] * (1 - f) + a[k + W + 1] * f) * g;
};

const cell = (X1 - X0) / (GRID_W - 1);
const smooth = sampler(blur(dem, cell / 2.2));
const grid = new Float32Array(GRID_W * GRID_H); let maxH = 0;
for (let j = 0; j < GRID_H; j++) for (let i = 0; i < GRID_W; i++) {
  const h = Math.max(0, smooth(X0 + i * cell, Y0 + (Y1 - Y0) * j / (GRID_H - 1)));
  grid[j * GRID_W + i] = h; maxH = Math.max(maxH, h);
}
maxH = Math.ceil(maxH);
const bin = Buffer.alloc(grid.length * 2);
grid.forEach((h, i) => bin.writeUInt16LE(Math.round(h / maxH * 65535), i * 2));
await writeFile(join(OUT, 'height.bin'), bin);

// ---- OpenStreetMap ----
const overpass = async (q) => {
  for (const host of ['overpass-api.de', 'overpass.private.coffee', 'overpass.kumi.systems']) {
    try {
      const r = await fetch(`https://${host}/api/interpreter`, { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ data: q }) });
      const t = await r.text();
      if (r.ok && t.includes('"elements"')) return Buffer.from(t);
    } catch { /* thử máy chủ khác */ }
  }
  throw new Error('Không lấy được dữ liệu từ Overpass');
};
const osm = JSON.parse(await cached('osm-song-duong.json', () => overpass(`[out:json][timeout:170][bbox:20.9,104.6,23.2,107.3];(
way[waterway=river][name~"Sông (Lô|Hồng|Gâm|Cầu|Bằng|Kỳ Cùng|Chảy|Đà|Phó Đáy|Năng|Thương|Bắc Giang|Công|Đuống|Lục Nam)",i];
way[highway~"^(trunk|primary|secondary|motorway)$"][ref~"QL ?\\\\.?(2|3|4A|4|1|37|34B)(;|$)"];);out geom;`)));
const border = JSON.parse(await cached('osm-bien-gioi.json', () => overpass(`[out:json][timeout:170][bbox:20.7,104.4,23.4,107.6];
relation[boundary=administrative][admin_level=2]["ISO3166-1"=VN];way(r);out geom;`)));
const geom = (e) => e.geometry.filter(Boolean).map((p) => [p.lon, p.lat]);
const ways = osm.elements.filter((e) => e.type === 'way');
const hasRef = (e, ...r) => (e.tags.ref || '').split(';').some((x) => r.includes(x.trim()));
const rivers = ways.filter((e) => e.tags.waterway && !/Cầu (Bây|Đá)/.test(e.tags.name));
const roads = ways.filter((e) => e.tags.highway && e.tags.highway !== 'motorway');

// ---- Tuyến hành quân: đường đi ngắn nhất trên mạng sông/đường thật ----
const KM = 111.32, COS = Math.cos(22 * Math.PI / 180);
const dist = (a, b) => Math.hypot((a[0] - b[0]) * COS, a[1] - b[1]) * KM;
function network(list) {
  const id = new Map(), pts = [], adj = [];
  const node = (p) => { const k = p[0].toFixed(5) + ',' + p[1].toFixed(5); let i = id.get(k); if (i === undefined) { i = pts.length; id.set(k, i); pts.push(p); adj.push([]); } return i; };
  const link = (a, b, w) => { if (a !== b) { adj[a].push([b, w]); adj[b].push([a, w]); } };
  const ends = [];
  for (const e of list) {
    const g = geom(e).map(node);
    for (let i = 1; i < g.length; i++) link(g[i - 1], g[i], dist(pts[g[i - 1]], pts[g[i]]));
    ends.push(g[0], g.at(-1));
  }
  const n0 = pts.length; // nối các khe hở nhỏ giữa các đoạn
  for (const a of ends) for (let b = 0; b < n0; b++) { const d = dist(pts[a], pts[b]); if (d > 0 && d < 1.6) link(a, b, d * 4 + .2); }
  const near = (p) => { let m = 1e9, k = 0; pts.forEach((q, i) => { const d = dist(p, q); if (d < m) { m = d; k = i; } }); if (m > 6) console.warn('  điểm xa mạng', p, m.toFixed(1), 'km'); return k; };
  const leg = (a, b) => {
    const D = new Float64Array(pts.length).fill(1e9), prev = new Int32Array(pts.length).fill(-1), done = new Uint8Array(pts.length);
    const heap = [[0, a]]; D[a] = 0;
    const push = (x) => { heap.push(x); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    while (heap.length) { const [d, u] = pop(); if (done[u]) continue; done[u] = 1; if (u === b) break; for (const [v, w] of adj[u]) if (d + w < D[v]) { D[v] = d + w; prev[v] = u; push([d + w, v]); } }
    if (D[b] > 1e8) throw new Error('Mạng bị đứt giữa ' + pts[a] + ' và ' + pts[b]);
    const out = []; for (let v = b; v !== -1; v = prev[v]) out.push(pts[v]);
    return out.reverse();
  };
  return (...stops) => { const s = stops.map(near); let out = []; for (let i = 1; i < s.length; i++) out = out.concat(leg(s[i - 1], s[i])); return out; };
}
function resample(p, step) { // chia đều theo km
  const out = [p[0]]; let left = step;
  for (let i = 1; i < p.length; i++) { let a = p[i - 1], d = dist(a, p[i]); while (d >= left && d > 0) { const f = left / d; a = [a[0] + (p[i][0] - a[0]) * f, a[1] + (p[i][1] - a[1]) * f]; out.push(a); d -= left; left = step; } left -= d; }
  if (dist(out.at(-1), p.at(-1)) > step * .3) out.push(p.at(-1));
  return out;
}
function soften(p, km) { // làm mượt để mũi tên không răng cưa, giữ hai đầu
  const step = .5, q = resample(p, step), r = Math.round(km / step);
  let a = q;
  for (let pass = 0; pass < 3; pass++) a = a.map((_, i) => { const k = Math.min(r, i, a.length - 1 - i); let x = 0, y = 0; for (let j = i - k; j <= i + k; j++) { x += a[j][0]; y += a[j][1]; } return [x / (2 * k + 1), y / (2 * k + 1)]; });
  return resample(a, 1.5);
}
const P = { // [kinh độ, vĩ độ]; toạ độ OpenStreetMap, riêng Khoan Bộ, Khe Lau, Đài Thị đặt theo mô tả vị trí
  haNoi: [105.853, 21.035], vietTri: [105.42, 21.30], khoanBo: [105.345, 21.455], doanHung: [105.18, 21.63], binhCa: [105.283, 21.737],
  tuyenQuang: [105.213, 21.82], kheLau: [105.199, 21.908], chiemHoa: [105.271, 22.144], daiThi: [105.375, 22.215],
  thaiNguyen: [105.842, 21.594], choMoi: [105.794, 21.90], dinhHoa: [105.641, 21.907], choDon: [105.596, 22.157], bacKan: [105.835, 22.147],
  phuThong: [105.879, 22.273], caoBang: [106.258, 22.666], dongKhe: [106.432, 22.43], bongLau: [106.4506, 22.3406], thatKhe: [106.475, 22.254], langSon: [106.76, 21.853],
};
const road = network(roads.filter((e) => hasRef(e, 'QL.3', 'QL.4A', 'QL.34B', 'QL.2', 'QL.37', 'QL.1')));
const water = network(rivers);
const routes = {
  east1: soften(road(P.langSon, P.thatKhe, P.bongLau, P.dongKhe, [106.33, 22.55], P.caoBang), 1.6),
  east2: soften(road(P.caoBang, P.phuThong, P.bacKan), 1.6),
  west1: soften(water(P.haNoi, P.vietTri, P.khoanBo, P.doanHung, P.tuyenQuang), 1.6),
  west2: soften(water(P.tuyenQuang, P.chiemHoa), 1.3),
  outNorth: soften([...road(P.bacKan, P.choMoi, P.thaiNguyen, [105.86, 21.12]), P.haNoi], 1.8),
  outWest: soften(road(P.tuyenQuang, P.binhCa, [105.392, 21.70], [105.62, 21.66], P.thaiNguyen), 1.8),
};
const snap = water(P.vietTri, P.khoanBo, P.doanHung, P.tuyenQuang, P.kheLau); // đặt mốc trận sông Lô đúng lên dòng sông
for (const k of ['khoanBo', 'kheLau']) P[k] = snap.reduce((a, b) => (dist(b, P[k]) < dist(a, P[k]) ? b : a));
const r4 = (n) => Math.round(n * 1e4) / 1e4, enc = (list) => list.map((p) => uv(p).map(r4));
const map = {
  bounds: BOX, projection: 'Web Mercator', grid: [GRID_W, GRID_H], aspect: r4(aspect), maxHeight: maxH,
  widthKm: Math.round((BOX.e - BOX.w) * COS * KM),
  places: Object.fromEntries(Object.entries(P).map(([k, p]) => [k, uv(p).map(r4)])),
  routes: Object.fromEntries(Object.entries(routes).map(([k, p]) => [k, enc(p)])),
};
await writeFile(join(OUT, 'map.json'), JSON.stringify(map));

// ---- Tranh nền: phân tầng độ cao + bóng địa hình ----
const RAMP = [[0, 172, 188, 142], [25, 160, 181, 130], [90, 142, 166, 110], [220, 158, 166, 104], [400, 193, 176, 108], [650, 197, 160, 98], [950, 178, 133, 82], [1300, 150, 105, 68], [1700, 126, 86, 62], [2600, 208, 190, 168]];
const tint = (h) => { let i = 1; while (i < RAMP.length - 1 && h > RAMP[i][0]) i++; const a = RAMP[i - 1], b = RAMP[i], f = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f); };
const fine = sampler(blur(dem, 1)), broad = sampler(blur(dem, 3)), base = sampler(blur(dem, 14));
const buf = Buffer.alloc(TEX_W * TEX_H * 3);
const metre = 156543 * COS / 2 ** Z; // mét trên một điểm ảnh
const light = (az, alt) => { const a = az * Math.PI / 180, e = alt * Math.PI / 180; return [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)]; };
const L1 = light(315, 40), L2 = light(270, 55), L3 = light(10, 55);
const shade = (f, x, y, k) => {
  const gx = (f(x + 1, y) - f(x - 1, y)) / (2 * metre) * k, gy = (f(x, y + 1) - f(x, y - 1)) / (2 * metre) * k, n = 1 / Math.hypot(gx, gy, 1);
  const d = (l) => Math.max(0, (-gx * l[0] - gy * l[1] + l[2]) * n) / l[2];
  return d(L1) * .62 + d(L2) * .2 + d(L3) * .18;
};
for (let j = 0; j < TEX_H; j++) for (let i = 0; i < TEX_W; i++) {
  const x = X0 + (i + .5) / TEX_W * (X1 - X0), y = Y0 + (j + .5) / TEX_H * (Y1 - Y0);
  const sea = broad(x, y), h = fine(x, y);
  let c = tint(h);
  const s = shade(fine, x, y, 2.1) * .55 + shade(broad, x, y, 3.2) * .45;
  const hollow = Math.max(-1, Math.min(1, (h - base(x, y)) / 260)); // thung lũng tối, sống núi sáng
  let k = .32 + .68 * Math.pow(s, 1.05) + hollow * .13;
  const warm = Math.max(-.5, Math.min(.5, s - 1)); // phía nắng ấm, phía khuất lạnh
  c = [c[0] * k * (1 + warm * .10), c[1] * k, c[2] * k * (1 - warm * .16)];
  if (sea < -1.2 && i > TEX_W * .82 && j > TEX_H * .9) c = [128, 160, 166];
  for (let q = 0; q < 3; q++) buf[(j * TEX_W + i) * 3 + q] = Math.max(0, Math.min(255, c[q] + (((i * 7919 + j * 104729) % 97) / 97 - .5) * 3));
}
const path = (p) => 'M' + p.map((q) => { const [u, v] = uv(q); return (u * TEX_W).toFixed(1) + ' ' + (v * TEX_H).toFixed(1); }).join('L');
const lines = (list, tol = .12) => list.map((e) => path(resample(Array.isArray(e) ? e : geom(e), tol))).join('');
const S = (d, c, w, extra = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
const river = (re) => lines(rivers.filter((e) => re.test(e.tags.name)));
const big = river(/Hồng/), mid = river(/Lô|Đà$|Gâm|Thương|Đuống/), small = river(/Sông Cầu|Bằng|Kỳ Cùng|Chảy|Phó Đáy|Năng|Bắc Giang|Công|Lục Nam/);
const roadA = lines(roads.filter((e) => /QL\.(2|3|34B)(;|$)/.test(e.tags.ref) || (hasRef(e, 'QL.4A') && geom(e)[0][1] < 22.44))), roadB = lines(roads.filter((e) => /QL\.(1|37)(;|$)/.test(e.tags.ref) && !/QL\.(2|3)(;|$)/.test(e.tags.ref)));
const frontier = lines(border.elements.filter((e) => e.type === 'way' && !e.tags?.maritime).map(geom).filter((g) => g.length > 1), .3);
const towns = Object.entries(P).filter(([k]) => !['khoanBo', 'kheLau', 'daiThi', 'bongLau', 'dinhHoa'].includes(k)).map(([, p]) => { const [u, v] = uv(p); return `<circle cx="${u * TEX_W}" cy="${v * TEX_H}" r="8" fill="#fbf1dc" stroke="#3a2416" stroke-width="3.5"/>`; }).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TEX_W}" height="${TEX_H}"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
${S(small, '#dfe3cd', 5, 'opacity=".35"')}${S(mid, '#dfe3cd', 10, 'opacity=".4"')}${S(big, '#dfe3cd', 15, 'opacity=".4"')}
${S(small, '#4f8296', 2.8)}${S(mid, '#47809a', 6)}${S(big, '#47809a', 10)}
${S(roadB, '#5b3b22', 3.6, 'opacity=".55"')}${S(roadB, '#ecd9ae', 1.8)}${S(roadA, '#4a2a16', 6.4, 'opacity=".8"')}${S(roadA, '#f7e2a8', 3.4)}
${S(frontier, '#fbeed2', 7, 'opacity=".5"')}${S(frontier, '#7a2c1d', 3, 'stroke-dasharray="16 7 3 7"')}</g>${towns}</svg>`;
const info = await sharp(buf, { raw: { width: TEX_W, height: TEX_H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).webp({ quality: 82, effort: 6 }).toFile(join(OUT, 'relief.webp'));
console.log(`Lưới ${GRID_W}x${GRID_H}, cao nhất ${maxH} m, relief.webp ${TEX_W}x${TEX_H} ${(info.size / 1024).toFixed(0)} KB, height.bin ${(bin.length / 1024).toFixed(0)} KB`);
for (const [k, p] of Object.entries(routes)) console.log(' ', k, p.length, 'điểm', p.reduce((s, q, i) => s + (i ? dist(q, p[i - 1]) : 0), 0).toFixed(0), 'km');
