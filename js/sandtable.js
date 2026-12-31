// Sa bàn diễn biến Chiến dịch Việt Bắc thu - đông 1947.
// Mọi thứ nhìn thấy đều là hàm của thời gian t, nên tua tới đâu hình đúng tới đó.
// Địa hình và tuyến đường: dữ liệu thật (assets/sandtable/ATTRIBUTION.md). Mũi tên đỏ và cánh dù mang tính tượng trưng.

const RIM = 0.06;          // bề rộng viền gỗ quanh sa bàn
const FLOOR = 0.05;        // đồng bằng cao hơn mặt bàn chừng này
const EXAGGERATE = 6.8;     // phóng đại chiều cao so với chiều ngang
const DURATION = 90;

const COLORS = {
  french: 0x0f55d8, retreat: 0x9fd4f5, viet: 0xc9201a,
  trimFrench: 0xf3ead6, trimRetreat: 0x24557f, trimViet: 0xffe3a3,
};

const STEPS = [
  { t: 0, phase: 'Hoàn cảnh', date: 'Thu 1947', title: 'Pháp nhằm vào Việt Bắc', at: 'dinhHoa',
    text: 'Pháp muốn kết thúc nhanh cuộc chiến. Khoảng 12.000 quân được dồn cho một cuộc tiến công lên Việt Bắc, nơi đặt cơ quan đầu não kháng chiến, trong đó có An toàn khu Định Hoá.' },
  { t: 10, phase: 'Diễn biến', date: '7/10/1947', title: 'Quân dù nhảy xuống Bắc Kạn', at: 'bacKan',
    text: 'Sáng 7/10, quân dù do Sauvagnac chỉ huy nhảy xuống thị xã Bắc Kạn. Trong hai ngày 7 và 8/10, Pháp chiếm thêm Chợ Mới và Chợ Đồn. Khi đó vùng này chưa có đơn vị chủ lực nào của ta.' },
  { t: 19, phase: 'Diễn biến', date: 'Từ 7/10/1947', title: 'Gọng kìm phía đông: Đường số 4', at: 'dongKhe',
    text: 'Binh đoàn Beaufre đi từ Lạng Sơn theo Đường số 4 lên Cao Bằng, rồi vòng xuống Bắc Kạn. Ngày 9/10, ta bắn rơi ở Cao Bằng chiếc máy bay chở sĩ quan tham mưu Pháp và thu được bản kế hoạch tiến công.' },
  { t: 30, phase: 'Diễn biến', date: 'Tháng 10/1947', title: 'Gọng kìm phía tây: sông Lô, sông Gâm', at: 'doanHung',
    text: 'Binh đoàn Communal đi tàu từ Hà Nội, ngược sông Hồng và sông Lô lên Tuyên Quang, Chiêm Hoá. Pháp định khép hai gọng kìm ở Đài Thị ngày 13/10, nhưng cánh đông tới ngày 23 còn cánh tây tới ngày 26, không gặp được nhau.' },
  { t: 41, phase: 'Diễn biến', date: 'Tháng 10 – 11/1947', title: 'Bao vây quân dù', at: 'choMoi',
    text: 'Ngày 15/10, Thường vụ Trung ương Đảng ra chỉ thị phá tan cuộc tiến công mùa đông của Pháp. Ta đánh ở Chợ Mới, Chợ Đồn, Bắc Kạn và cắt tiếp tế trên Đường số 3. Ngày 13/11, Pháp phải rút khỏi Chợ Đồn.' },
  { t: 51, phase: 'Diễn biến', date: '23 – 24/10/1947', title: 'Sông Lô: Khoan Bộ, Đoan Hùng', at: 'doanHung',
    text: 'Pháo binh ta đặt trận địa sát bờ sông. Tàu Pháp bị chặn đánh ở Khoan Bộ. Ngày 24/10, đoàn tàu từ Tuyên Quang xuống ứng cứu lọt vào trận địa Đoan Hùng, hai chiếc bị bắn chìm.' },
  { t: 61, phase: 'Diễn biến', date: '30/10 và 10/11/1947', title: 'Đèo Bông Lau và Khe Lau', at: 'bongLau',
    text: 'Ngày 30/10, ta phục kích một đoàn gần 30 xe ở đèo Bông Lau trên Đường số 4, diệt và bắt hàng trăm quân Pháp. Ngày 10/11, ở Khe Lau, nơi sông Gâm đổ vào sông Lô, hai tàu và một ca nô Pháp từ Chiêm Hoá về bị bắn chìm.' },
  { t: 71, phase: 'Kết quả', date: 'Cuối tháng 11 – 19/12/1947', title: 'Pháp rút khỏi Việt Bắc', at: 'thaiNguyen',
    text: 'Từ 21/11, quân Pháp rút dần và bị đánh trên đường về. Ngày 19/12, phần lớn đã rời Việt Bắc. Theo sách giáo khoa, hơn 6.000 địch bị loại khỏi vòng chiến đấu, 16 máy bay bị bắn rơi, 11 tàu chiến và ca nô bị bắn chìm.' },
  { t: 81, phase: 'Ý nghĩa', date: 'Sau chiến dịch', title: 'Giữ vững căn cứ địa', at: 'dinhHoa',
    text: 'Cơ quan đầu não kháng chiến được bảo vệ an toàn, bộ đội chủ lực trưởng thành hơn. Kế hoạch đánh nhanh thắng nhanh thất bại, Pháp phải chuyển sang đánh lâu dài.' },
];

// Mũi tên: path là các tuyến nối tiếp trong map.json, hoặc [kinh độ, vĩ độ] nối cong tới một địa danh.
const BLUE_END = 71;
const ARROWS = [
  { path: ['east1', 'east2'], kind: 'french', t: 19.6, dur: 9.6, out: BLUE_END },
  { path: ['west1', 'west2'], kind: 'french', t: 30.6, dur: 9.4, out: BLUE_END },
  { from: [105.36, 22.06], to: 'choDon', bend: .2, t: 42, dur: 1.8 },
  { from: [106.06, 21.80], to: 'choMoi', bend: -.2, t: 44.2, dur: 1.8 },
  { from: [106.10, 22.06], to: 'bacKan', bend: .2, t: 46.4, dur: 1.8 },
  { from: [105.53, 21.42], to: 'khoanBo', bend: .2, t: 52, dur: 1.6 },
  { from: [105.10, 21.41], to: 'khoanBo', bend: -.2, t: 52.4, dur: 1.6 },
  { from: [105.44, 21.60], to: 'doanHung', bend: -.2, t: 55.4, dur: 1.6 },
  { from: [104.93, 21.68], to: 'doanHung', bend: .2, t: 55.8, dur: 1.6 },
  { from: [106.20, 22.40], to: 'bongLau', bend: .2, t: 62, dur: 1.6 },
  { from: [106.22, 22.22], to: 'bongLau', bend: -.2, t: 62.4, dur: 1.6 },
  { from: [105.45, 21.98], to: 'kheLau', bend: .2, t: 66, dur: 1.6 },
  { from: [104.94, 21.97], to: 'kheLau', bend: -.2, t: 66.4, dur: 1.6 },
  { path: ['outNorth'], kind: 'retreat', t: 71.8, dur: 7.4 },
  { path: ['outWest'], kind: 'retreat', t: 71.8, dur: 5.6 },
  { from: [105.66, 22.36], to: 'phuThong', bend: .2, t: 74.5, dur: 1.5 },
  { from: [105.50, 21.86], to: 'binhCa', bend: .2, t: 73, dur: 1.5 },
];
const DROPS = [ // cánh dù tượng trưng
  { at: 'bacKan', t: 11 }, { at: 'choMoi', t: 12.6 }, { at: 'choDon', t: 14.2 }, { at: 'caoBang', t: 22 },
];
const PLANES = [
  { from: 'thaiNguyen', to: 'phuThong', t: 10.2, dur: 5.2, dx: 0, dz: 0 },
  { from: 'thaiNguyen', to: 'phuThong', t: 10.2, dur: 5.2, dx: -.26, dz: .3 },
  { from: 'langSon', to: 'caoBang', t: 19.8, dur: 3.6, dx: -.2, dz: 0 },
];
// Nhãn: style giấy (địa danh), đỏ (trận đánh), xanh (cánh quân Pháp). p = ưu tiên khi chật chỗ.
const LABELS = [
  { at: 'haNoi', text: 'Hà Nội', p: 6 }, { at: 'vietTri', text: 'Việt Trì', p: 3 }, { at: 'thaiNguyen', text: 'Thái Nguyên', p: 4 },
  { at: 'tuyenQuang', text: 'Tuyên Quang', p: 5 }, { at: 'chiemHoa', text: 'Chiêm Hoá', p: 5 }, { at: 'langSon', text: 'Lạng Sơn', p: 6 },
  { at: 'thatKhe', text: 'Thất Khê', p: 4 }, { at: 'dongKhe', text: 'Đông Khê', p: 3 }, { at: 'caoBang', text: 'Cao Bằng', p: 6 },
  { at: 'doanHung', text: 'Đoan Hùng', p: 4, to: 55.6 }, { at: 'choDon', text: 'Chợ Đồn', p: 5, to: 42.6 },
  { at: 'choMoi', text: 'Chợ Mới', p: 5, to: 44.8 }, { at: 'bacKan', text: 'Bắc Kạn', p: 6, to: 47 },
  { at: 'dinhHoa', text: 'ATK Định Hoá', p: 11, style: 'base', h: .3, dx: -.32 },
  { at: 'daiThi', text: 'Đài Thị', p: 8, h: .36, from: 38.5, to: 51 },
  { route: 'east1', f: .42, text: 'Binh đoàn Beaufre', p: 7, style: 'french', from: 21.4, to: 41, h: .3 },
  { route: 'west1', f: .42, text: 'Binh đoàn Communal', p: 7, style: 'french', from: 32.4, to: 51, h: .3 },
  { at: 'choDon', text: 'Chợ Đồn', p: 9, style: 'battle', dx: -.07, from: 42.6 }, { at: 'choMoi', text: 'Chợ Mới', p: 9, style: 'battle', from: 44.8 },
  { at: 'bacKan', text: 'Bắc Kạn', p: 9, style: 'battle', from: 47 }, { at: 'khoanBo', text: 'Khoan Bộ 23/10', p: 9, style: 'battle', from: 52.6 },
  { at: 'doanHung', text: 'Đoan Hùng 24/10', p: 10, style: 'battle', from: 55.6 }, { at: 'bongLau', text: 'Bông Lau 30/10', p: 10, style: 'battle', from: 62.6 },
  { at: 'kheLau', text: 'Khe Lau 10/11', p: 10, style: 'battle', from: 66.6 }, { at: 'phuThong', text: 'Phủ Thông 30/11', p: 10, style: 'battle', h: .4, from: 75 },
  { at: 'binhCa', text: 'Bình Ca', p: 8, style: 'battle', from: 73.5 },
];
const CHIP = {
  place: { bg: '#fbf1dc', ink: '#2b1b12', line: '#2b1b12' }, base: { bg: '#a52f1d', ink: '#fff1d9', line: '#ffd48b' },
  battle: { bg: '#a52f1d', ink: '#fff1d9', line: '#fff1d9' }, french: { bg: '#1f4f94', ink: '#ffffff', line: '#dbe9ff' },
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

export async function createSandTable({ THREE, base = 'assets/sandtable/', width = 6.4 }) {
  const need = async (name, kind) => { const r = await fetch(base + name); if (!r.ok) throw new Error(`Không tải được ${name} (${r.status})`); return r[kind](); };
  const [map, bin, relief] = await Promise.all([need('map.json', 'json'), need('height.bin', 'arrayBuffer'), new THREE.TextureLoader().loadAsync(base + 'relief.webp')]);
  try { await Promise.race([document.fonts?.load('600 40px "Be Vietnam Pro"', 'Việt Bắc'), new Promise((r) => setTimeout(r, 1500))]); } catch { /* dùng phông hệ thống */ }

  const [GW, GH] = map.grid, W = width - RIM * 2, D = W * map.aspect, depth = D + RIM * 2;
  const Q = W / 6.28; // mọi kích thước chi tiết co theo bề rộng bàn
  const raw = new DataView(bin), rise = map.maxHeight / 1000 / map.widthKm * W * EXAGGERATE / 65535;
  const H = Float32Array.from({ length: GW * GH }, (_, i) => FLOOR * Q + raw.getUint16(i * 2, true) * rise);
  const heightAt = (x, z) => {
    const u = clamp(x / W + .5, 0, .99999) * (GW - 1), v = clamp(z / D + .5, 0, .99999) * (GH - 1), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * GW + i;
    return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + GW] * (1 - f) + H[k + GW + 1] * f) * g;
  };
  const fromUV = ([u, v]) => ({ x: (u - .5) * W, z: (v - .5) * D });
  const mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const fromGeo = ([lon, lat]) => { const b = map.bounds; return fromUV([(lon - b.w) / (b.e - b.w), (mercator(b.n) - mercator(lat)) / (mercator(b.n) - mercator(b.s))]); };
  const place = Object.fromEntries(Object.entries(map.places).map(([k, p]) => [k, fromUV(p)]));

  const group = new THREE.Group(); group.name = 'sa-ban';
  const trash = [relief];
  const keep = (o) => { trash.push(o); return o; };

  // ---- Địa hình ----
  relief.colorSpace = THREE.SRGBColorSpace; relief.anisotropy = 8;
  {
    const geo = keep(new THREE.BufferGeometry()), pos = new Float32Array(GW * GH * 3), uvs = new Float32Array(GW * GH * 2), idx = new Uint32Array((GW - 1) * (GH - 1) * 6);
    for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) {
      const u = i / (GW - 1), v = j / (GH - 1);
      pos.set([(u - .5) * W, H[k], (v - .5) * D], k * 3); uvs.set([u, 1 - v], k * 2);
    }
    for (let j = 0, q = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++, q += 6) { const a = j * GW + i, b = a + 1, c = a + GW, d = c + 1; idx.set([a, c, b, b, c, d], q); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, keep(new THREE.MeshStandardMaterial({ map: relief, roughness: 1, metalness: 0 })));
    mesh.name = 'dia-hinh'; group.add(mesh);
  }
  { // vách cắt đất và viền gỗ, gộp một lưới
    const p = [], c = [], soil = new THREE.Color(0x4a3524), wood = new THREE.Color(0x2a1c13), woodTop = new THREE.Color(0x4b3120);
    const quad = (a, b, d, e, col) => { p.push(...a, ...b, ...d, ...a, ...d, ...e); for (let i = 0; i < 6; i++) c.push(col.r, col.g, col.b); };
    const wall = (list) => { for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i]; quad([a[0], 0, a[2]], [b[0], 0, b[2]], b, a, soil); } };
    const at = (i, j) => [(i / (GW - 1) - .5) * W, H[j * GW + i], (j / (GH - 1) - .5) * D];
    const I = [...Array(GW).keys()], J = [...Array(GH).keys()];
    wall(I.map((i) => at(i, GH - 1))); wall(I.map((i) => at(GW - 1 - i, 0))); wall(J.map((j) => at(GW - 1, GH - 1 - j))); wall(J.map((j) => at(0, j)));
    const x0 = W / 2, z0 = D / 2, x1 = width / 2, z1 = depth / 2, y = .035 * Q;
    const ring = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    ring.forEach((s, i) => { const n = ring[(i + 1) % 4], o = (r, X, Z, Y) => [r[0] * X, Y, r[1] * Z];
      quad(o(s, x1, z1, 0), o(n, x1, z1, 0), o(n, x1, z1, y), o(s, x1, z1, y), wood); quad(o(s, x1, z1, y), o(n, x1, z1, y), o(n, x0, z0, y), o(s, x0, z0, y), woodTop); });
    const geo = keep(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })));
    mesh.name = 'vien'; group.add(mesh);
  }

  // ---- Mũi tên: dải nổi có viền sáng, ôm theo địa hình ----
  const STEP = .036 * Q, COLS = 8, HEAD = 6;
  function makeArrow(points, { kind = 'viet', w = .085, head = true, dash = 0, lift = .014 }) {
    w *= Q; lift *= Q;
    const cum = [0]; for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
    const L = cum.at(-1), headLen = head ? Math.min(w * 2.3, L * .45) : 0;
    const pointAt = (s) => { s = clamp(s, 0, L); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = points[i - 1], b = points[i]; return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f]; };
    const dirAt = (s) => { const a = pointAt(s - w * .7), b = pointAt(s + w * .7), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    // cao độ: lấy điểm cao nhất theo bề ngang rồi làm mượt, để địa hình không đâm xuyên
    const n = Math.max(3, Math.ceil(L / STEP)) + 1, ds = L / (n - 1);
    const peak = Array.from({ length: n }, (_, i) => { const s = i * ds, [x, z] = pointAt(s), [dx, dz] = dirAt(s); let m = 0; for (let k = -4; k <= 4; k++) { const o = k / 4 * w * (head ? .85 : .6); m = Math.max(m, heightAt(x - dz * o, z + dx * o)); } return m; });
    const wide = peak.map((_, i) => Math.max(...peak.slice(Math.max(0, i - 2), i + 3)));
    const line = wide.map((_, i) => { const s = wide.slice(Math.max(0, i - 2), i + 3); return s.reduce((a, b) => a + b) / s.length + lift; });
    const yAt = (s) => { const u = clamp(s / ds, 0, n - 1.0001), i = u | 0; return line[i] + (line[i + 1] - line[i]) * (u - i); };

    const rows = n + HEAD, pos = new Float32Array(rows * COLS * 3), nor = new Float32Array(rows * COLS * 3), col = new Float32Array(rows * COLS * 3), idx = [];
    const main = new THREE.Color(COLORS[kind]), trim = new THREE.Color(COLORS['trim' + kind[0].toUpperCase() + kind.slice(1)]);
    for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) { const k = (r * COLS + c) * 3, C = c === 3 || c === 4 ? main : trim; col.set([C.r, C.g, C.b], k); nor.set(c === 0 ? [-.6, .8, 0] : c === 7 ? [.6, .8, 0] : [0, 1, 0], k); }
    for (let r = 0; r < rows - 1; r++) {
      if (dash && r < n - 1 && r % dash >= dash * .62) continue;
      for (const c of [0, 1, 3, 5, 6]) { const a = r * COLS + c, b = a + COLS; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const geo = keep(new THREE.BufferGeometry()), pa = new THREE.BufferAttribute(pos, 3); pa.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', pa); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const mat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide, emissive: main, emissiveIntensity: .22 }));
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 1; group.add(mesh);
    const row = (r, s, half, drop = 0) => {
      const [x, z] = pointAt(s), [dx, dz] = dirAt(s), y = yAt(s) - drop, e = Math.min(w * .16, half * .5);
      const off = [-half, -half, -half + e, -half + e, half - e, half - e, half, half];
      for (let c = 0; c < COLS; c++) { const k = (r * COLS + c) * 3; pos[k] = x - dz * off[c]; pos[k + 1] = c === 0 || c === 7 ? y - lift - w * .12 : y; pos[k + 2] = z + dx * off[c]; }
    };
    let last = -1;
    return { mesh, mat, grow(p) {
      if (p === last) return; last = p;
      const tip = Math.max(p * L, headLen * .6), neck = Math.max(0, tip - headLen);
      for (let i = 0; i < n; i++) { const s = Math.min(i * ds, neck); row(i, s, w / 2 * (head ? .62 + .38 * clamp(s / (L * .5)) : 1)); }
      for (let i = 0; i < HEAD; i++) { const f = i / (HEAD - 1); row(n + i, neck + (tip - neck) * f, head ? Math.max(w * 1.12 * (1 - f), .0005) : w / 2); }
      pa.needsUpdate = true;
    } };
  }
  const curve = (a, b, bend, stop) => {
    const dx = b.x - a.x, dz = b.z - a.z, cx = (a.x + b.x) / 2 - dz * bend, cz = (a.z + b.z) / 2 + dx * bend, out = [];
    for (let i = 0; i <= 24; i++) { const f = i / 24, g = 1 - f; out.push({ x: g * g * a.x + 2 * g * f * cx + f * f * b.x, z: g * g * a.z + 2 * g * f * cz + f * f * b.z }); }
    while (out.length > 4 && Math.hypot(out.at(-1).x - b.x, out.at(-1).z - b.z) < stop) out.pop();
    return out;
  };
  const arrows = ARROWS.map((a) => {
    const kind = a.kind || 'viet', pts = a.path ? a.path.flatMap((p) => map.routes[p]).map(fromUV) : curve(fromGeo(a.from), place[a.to], a.bend, .07 * Q);
    return { ...a, kind, ...makeArrow(pts, { kind, w: kind === 'viet' ? .075 : .085, dash: kind === 'retreat' ? 6 : 0, lift: kind === 'viet' ? .026 : .014 }) };
  });
  const atk = (() => {
    const c = place.dinhHoa, r = .27 * Q, pts = Array.from({ length: 49 }, (_, i) => { const a = i / 48 * Math.PI * 2; return { x: c.x + Math.sin(a) * r, z: c.z - Math.cos(a) * r }; });
    return makeArrow(pts, { kind: 'viet', w: .04, head: false, lift: .016 });
  })();

  // ---- Dù và máy bay: hai lưới nhân bản ----
  const merge = (parts) => { // [geometry, màu]
    const p = [], n = [], c = [];
    for (const [g, hex] of parts) { const f = g.index ? g.toNonIndexed() : g, C = new THREE.Color(hex); p.push(...f.attributes.position.array); n.push(...f.attributes.normal.array); for (let i = 0; i < f.attributes.position.count; i++) c.push(C.r, C.g, C.b); f.dispose(); g.dispose(); }
    const o = keep(new THREE.BufferGeometry());
    o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return o;
  };
  const box = (x, y, z, w, h, d, turn = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z);
  const flying = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, emissive: 0x3a362e }));
  const PER = 7;
  const chuteGeo = merge([
    [new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI * .42).scale(1, .8, 1).translate(0, 1.5, 0), 0xfff6e2],
    ...[[-1, 0], [1, 0], [0, 1], [0, -1]].map(([x, z]) => [new THREE.BoxGeometry(.05, 2, .05).rotateZ(-x * .45).rotateX(z * .45).translate(x * .47, .8, z * .47), 0x6b5a44]),
    [box(0, -.3, 0, .26, .6, .26), 0x3d4a36],
  ]);
  const chutes = new THREE.InstancedMesh(chuteGeo, flying, DROPS.length * PER); chutes.frustumCulled = false; group.add(chutes);
  const planeGeo = merge([
    [box(0, 0, 0, .18, .2, 1.5), 0x7d8790], [box(0, 0, -.18, 2, .05, .36), 0x8d979f], [box(0, .05, .66, .7, .04, .22), 0x8d979f], [box(0, .22, .68, .04, .36, .24), 0x7d8790],
    [box(-.4, -.03, -.36, .14, .14, .4), 0x59636b], [box(.4, -.03, -.36, .14, .14, .4), 0x59636b],
  ]);
  const planes = new THREE.InstancedMesh(planeGeo, flying, PLANES.length); planes.frustumCulled = false; group.add(planes);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), R = new THREE.Quaternion(), E = new THREE.Euler(), SC = new THREE.Vector3();
  const put = (mesh, i, x, y, z, s, rx, ry, rz) => { E.set(rx, ry, rz); mesh.setMatrixAt(i, M.compose(V.set(x, y, z), R.setFromEuler(E), SC.setScalar(s))); };

  // ---- Nhãn: một atlas canvas, một lần vẽ ----
  const labels = makeLabels();
  function makeLabels() {
    const items = LABELS.map((l) => { const c = l.at ? place[l.at] : fromUV(map.routes[l.route][Math.round(map.routes[l.route].length * l.f)]); return { style: 'place', h: .2, from: -1, to: 1e9, ...l, x: c.x + (l.dx || 0) * Q, z: c.z }; });
    const bursts = items.filter((l) => l.style === 'battle').map((l) => ({ ...l, x: l.x - (l.dx || 0) * Q, burst: true }));
    const all = [...items, ...bursts], FONT = 46, HP = 72, SIZE = 1024;
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d'); canvas.width = canvas.height = SIZE;
    const font = `600 ${FONT}px "Be Vietnam Pro", "Segoe UI", Arial, sans-serif`;
    const star = (x, y, r, inner, n) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
    // ô (0,0): ký hiệu trận đánh; ô cạnh nó: màu đặc cho chân nhãn
    star(64, 64, 58, .62, 12); g.fillStyle = '#c9201a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff1d9'; g.stroke(); star(64, 64, 32, .42, 5); g.fillStyle = '#ffd84a'; g.fill();
    g.fillStyle = '#2b1b12'; g.fillRect(136, 8, 32, 32);
    let x = 190, y = 4;
    g.font = font; g.textBaseline = 'middle';
    for (const l of items) {
      const C = CHIP[l.style], icon = l.style === 'base' || l.style === 'battle' ? 42 : 0, w = Math.ceil(g.measureText(l.text).width) + icon + 36;
      if (x + w > SIZE - 4) { x = 4; y += HP + 8; if (y < 136) x = 190; }
      g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, HP - 4, 14); g.fillStyle = C.bg; g.fill(); g.lineWidth = 3; g.strokeStyle = C.line; g.stroke();
      if (icon) { star(x + 34, y + HP / 2 + 1, 17, .42, 5); g.fillStyle = '#ffd84a'; g.fill(); }
      g.fillStyle = C.ink; g.fillText(l.text, x + 18 + icon, y + HP / 2 + 3);
      l.rect = [x, y, w, HP]; x += w + 8;
    }
    const tex = keep(new THREE.CanvasTexture(canvas)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const a = { pos: [], corner: [], uv: [], id: [], stem: [] }, idx = [];
    const quad = (i, l, c, r, stem) => {
      const b = a.id.length, y = heightAt(l.x, l.z);
      for (const [cx, cy] of [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]]) {
        a.pos.push(l.x, y + (stem ? (cy ? l.h * Q : 0) : l.burst ? .06 * Q : l.h * Q), l.z); a.corner.push(cx, stem ? 0 : cy); a.id.push(i); a.stem.push(stem ? 1 : 0);
        a.uv.push((cx === c[0] ? r[0] : r[0] + r[2]) / SIZE, 1 - (cy === c[1] ? r[1] + r[3] : r[1]) / SIZE);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    all.forEach((l, i) => { if (l.burst) quad(i, l, [-.75, -.75, .75, .75], [0, 0, 128, 128]); else quad(i, l, [-.02, 0, .02, 1], [144, 16, 8, 8], true); });
    all.forEach((l, i) => { if (!l.burst) { const r = l.rect[2] / HP / 2; quad(i, l, [-r, 0, r, 1], l.rect); } });
    const geo = keep(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3)); geo.setAttribute('aCorner', new THREE.Float32BufferAttribute(a.corner, 2)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2)); geo.setAttribute('aId', new THREE.Float32BufferAttribute(a.id, 1)); geo.setAttribute('aStem', new THREE.Float32BufferAttribute(a.stem, 1)); geo.setIndex(idx);
    const state = all.map(() => new THREE.Vector2()); // x = độ hiện, y = cỡ chữ tính theo mét
    const mat = keep(new THREE.ShaderMaterial({
      uniforms: { uMap: { value: tex }, uState: { value: state } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: `attribute vec2 aCorner; attribute float aId, aStem; uniform vec2 uState[${all.length}]; varying vec2 vUv; varying float vA;
        void main(){ vec2 s = uState[int(aId + .5)]; vUv = uv; vA = s.x; vec4 p = modelViewMatrix * vec4(position, 1.); p.xy += aCorner * s.y; gl_Position = s.x < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * p; }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying float vA;
        void main(){ vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(c.rgb, c.a * vA); if (gl_FragColor.a < .01) discard;
        #include <colorspace_fragment>
        }`,
    }));
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.name = 'nhan'; group.add(mesh);

    const want = new Float32Array(all.length), pop = new Float32Array(all.length).fill(1), order = all.map((_, i) => i), rank = all.map((l) => l.p);
    const size = new THREE.Vector2(), mid = new THREE.Vector3(), q = new THREE.Vector3(), up = new THREE.Vector3();
    let namesOn = true;
    // Mỗi lần vẽ: chọn cỡ chữ theo khoảng cách và ẩn bớt nhãn ít quan trọng khi chồng nhau
    mesh.onBeforeRender = (renderer, _s, camera) => {
      renderer.getSize(size); const target = renderer.getRenderTarget(); const vh = target ? target.height : size.y, vw = target ? target.width : size.x;
      const scale = mesh.getWorldScale(up).x, k = camera.projectionMatrix.elements[5] * vh / 2, taken = [];
      const centre = q.setFromMatrixPosition(mesh.matrixWorld).distanceTo(mid.setFromMatrixPosition(camera.matrixWorld)), far = clamp((W * scale * k / centre - 170) / 70); // sa bàn quá nhỏ trên màn hình thì không ghi chữ
      for (const i of order) {
        const l = all[i], s = state[i]; s.set(0, 0);
        if (want[i] < .01 || far < .01) continue;
        q.set(l.x, heightAt(l.x, l.z) + (l.burst ? .06 : l.h) * Q, l.z).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        const dist = -q.z; if (dist < .15) continue;
        const main = l.p >= 7 ? 1.1 : 1, wish = (l.burst ? .15 : .15 * main) * Q * scale, px = wish * k / dist;
        const h = Math.min(clamp(px, 19 * main, 32) / k * dist, .34 * Q * scale) * pop[i], hp = h * k / dist;
        {
          q.applyMatrix4(camera.projectionMatrix); const cx = (q.x + 1) / 2 * vw, cy = (1 - q.y) / 2 * vh, hw = l.burst ? hp * .7 : l.rect[2] / HP / 2 * hp, box = l.burst ? [cx - hw, cy - hw, cx + hw, cy + hw, 1] : [cx - hw - 2, cy - hp - 1, cx + hw + 2, cy + 1, 0];
          // nhãn địa danh nhường cả ký hiệu trận đánh; nhãn trận đánh chỉ nhường nhãn khác
          if (!l.burst && taken.some((b) => (l.style === 'place' || !b[4]) && box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
          taken.push(box);
        }
        s.set(want[i] * far, h);
      }
      mat.uniformsNeedUpdate = true;
    };
    return { set names(on) { namesOn = on; }, get names() { return namesOn; }, apply(t) {
      all.forEach((l, i) => {
        want[i] = Math.min(clamp((t - l.from) / .4), clamp((l.to - t) / .4)) * (namesOn || l.style === 'battle' || l.burst ? 1 : 0);
        const age = t - l.from;
        pop[i] = l.burst ? (age < 0 ? 0 : 1 + .55 * Math.exp(-age * 1.1) * Math.abs(Math.sin(age * 5))) : 1;
      });
      // trận của mốc đang xem được ưu tiên chỗ hơn các trận trước
      const now = STEPS.findLast((s) => s.t <= t) || STEPS[0];
      all.forEach((l, i) => { rank[i] = l.p + (l.from >= now.t && l.from <= t ? 10 : 0); });
      order.sort((i, j) => rank[j] - rank[i] || i - j);
    } };
  }

  // ---- Dựng hình tại thời điểm t ----
  const flash = (hex) => new THREE.Color(hex);
  arrows.forEach((a) => { a.bright = flash(0xffffff); a.dim = a.kind === 'retreat' ? flash(0xdddddd) : flash(0xb4b4b4); });
  const fade = (mat, o) => { const see = o < .999; if (mat.transparent !== see) { mat.transparent = see; mat.needsUpdate = true; } mat.opacity = o; };
  function apply(t) {
    for (const a of arrows) {
      const p = ease((t - a.t) / a.dur), o = a.out ? 1 - clamp((t - a.out) / .9) : a.kind === 'retreat' ? 1 - .45 * clamp((t - 81) / 1.5) : 1;
      a.mesh.visible = t > a.t && o > .01;
      if (!a.mesh.visible) continue;
      a.grow(p); fade(a.mat, o);
      const k = clamp((t - a.t - a.dur - 3) / 3);
      a.mat.color.copy(a.bright).lerp(a.dim, k); a.mat.emissiveIntensity = .3 - .2 * k;
    }
    atk.grow(ease((t - 1) / 3)); atk.mesh.visible = t > 1; atk.mat.emissiveIntensity = t > 81 ? .35 + .45 * Math.abs(Math.sin((t - 81) * 1.4)) : .25;
    let any = false;
    DROPS.forEach((d, i) => { for (let j = 0; j < PER; j++) {
      const p = clamp((t - d.t - j * .22) / 3.4), a = j * 2.4 + i, r = (.07 + .045 * j) * Q, c = place[d.at], live = p > 0 && t < d.t + 9;
      any ||= live;
      const x = c.x + Math.cos(a) * r + (1 - p) * .16 * Q, z = c.z + Math.sin(a) * r * .8 + (1 - p) * .1 * Q, y = heightAt(x, z), sway = Math.sin(t * 2.6 + j) * .22 * (1 - p);
      const s = live ? .058 * Q * clamp(p * 14) * (p >= 1 ? 1 - ease((t - d.t - 6.5) / 2.2) : 1) : 0;
      put(chutes, i * PER + j, x, y + .03 * Q + (1 - p) * .85 * Q, z, s || 1e-5, 0, a, sway);
    } });
    chutes.visible = any; if (any) chutes.instanceMatrix.needsUpdate = true;
    any = false;
    PLANES.forEach((b, i) => {
      const p = (t - b.t) / b.dur, a = place[b.from], c = place[b.to], live = p > 0 && p < 1; any ||= live;
      put(planes, i, a.x + (c.x - a.x) * p * 1.15 + b.dx * Q, 1.02 * Q, a.z + (c.z - a.z) * p * 1.15 + b.dz * Q, live ? .13 * Q * Math.min(1, p * 8, (1 - p) * 8) : 1e-5, 0, Math.atan2(-(c.x - a.x), -(c.z - a.z)), 0);
    });
    planes.visible = any; if (any) planes.instanceMatrix.needsUpdate = true;
    labels.apply(t);
  }

  // ---- Điều khiển ----
  let time = 0, playing = false, dirty = true;
  const changed = () => { dirty = true; apply(time); api.onchange?.(api); };
  const api = {
    group, depth, duration: DURATION, onchange: null,
    steps: STEPS.map(({ at, ...s }) => ({ ...s, focus: { x: place[at].x, z: place[at].z } })),
    update(dt) {
      if (playing) { time = Math.min(DURATION, time + Math.min(dt, .25)); if (time >= DURATION) playing = false; changed(); }
      const d = dirty; dirty = false; return d;
    },
    play() { if (time >= DURATION) time = 0; if (!playing) { playing = true; changed(); } },
    pause() { if (playing) { playing = false; changed(); } },
    seek(t) { time = clamp(Number(t) || 0, 0, DURATION); changed(); },
    get time() { return time; }, get playing() { return playing; },
    get labels() { return labels.names; }, setLabels(on) { labels.names = !!on; changed(); },
    dispose() { playing = false; group.removeFromParent(); chutes.dispose(); planes.dispose(); trash.forEach((o) => o.dispose()); },
  };
  apply(0);
  return api;
}
