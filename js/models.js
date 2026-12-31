// Hiện vật dựng bằng hình khối (mô hình minh hoạ). Gốc toạ độ: tâm mặt bệ, y = 0 là mặt bệ.
// THREE và vật liệu được truyền vào để công cụ nướng ánh sáng trong Node dùng lại đúng hình khối này.
export function createModels(T, mat) {
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o }
  const box = (g, m, w, h, d, x, y, z, rx, ry, rz) => put(g, new T.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz)
  const cyl = (g, m, r1, r2, h, x, y, z, rx, ry, rz, s = 20) => put(g, new T.CylinderGeometry(r1, r2, h, s), m, x, y, z, rx, ry, rz)
  const ball = (g, m, r, x, y, z, s = 16) => put(g, new T.SphereGeometry(r, s, s * .75 | 0), m, x, y, z)
  const rod = (g, m, a, b, r, s = 8) => { const v = b.clone().sub(a); const o = put(g, new T.CylinderGeometry(r, r, v.length(), s), m); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); return o }
  const tube = (g, m, pts, r, n = 40, s = 8) => put(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, s), m)
  const lathe = (g, m, pts, x, y, z, s = 28) => put(g, new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), s), m, x, y, z)
  const extr = (g, m, pts, depth, x, y, z, rx, ry, rz, bevel = .004) => {
    const sh = new T.Shape(); pts.forEach((p, i) => p.length === 2 ? sh[i ? 'lineTo' : 'moveTo'](...p) : sh.quadraticCurveTo(...p))
    const geo = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 }); geo.translate(0, 0, -depth / 2)
    return put(g, geo, m, x, y, z, rx, ry, rz)
  }
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const group = () => new T.Group()

  function tree(g, x, z, s) { // cọ và cây lá
    rod(g, mat.bark, V(x, 0, z), V(x + .02 * s, .8 * s, z), .022 * s)
    if (rnd() < .5) for (let i = 0; i < 9; i++) { const a = i * 2.4, l = .32 * s; const o = put(g, new T.ConeGeometry(.05 * s, l, 4), mat.leaf, x + Math.cos(a) * l * .42, .8 * s - .03, z + Math.sin(a) * l * .42); o.rotation.set(Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9); o.scale.z = .35 }
    else for (let i = 0; i < 6; i++) { const o = put(g, new T.IcosahedronGeometry(.17 * s * (1 - i * .06), 1), i % 2 ? mat.leaf : mat.leaf2, x + (rnd() - .5) * .22 * s, (.62 + i * .07) * s, z + (rnd() - .5) * .22 * s); o.scale.y = .8 }
  }

  const M = {
    'r1-nha-san'() {
      const g = group(), H = .62
      const ground = new T.PlaneGeometry(3.6, 2.8, 48, 36); const p = ground.attributes.position
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), e = Math.min(1, (1.8 - Math.abs(x)) * 5, (1.4 - Math.abs(y)) * 5); p.setZ(i, Math.max(0, e) * (.03 + .035 * Math.sin(x * 3 + y) * Math.cos(y * 4) + Math.max(0, Math.hypot(x / 1.5, y / 1.15) - .75) * .28)) }
      ground.computeVertexNormals(); put(g, ground, mat.grass, 0, .005, 0, -Math.PI / 2)
      box(g, mat.earth, 2.3, .03, .5, .1, .035, 1.0, 0, .08)
      const hw = 1.05, hd = .62
      for (let i = 0; i < 5; i++) for (const z of [-hd, 0, hd]) { const x = -hw + i * hw / 2; cyl(g, mat.wood, .032, .036, z ? H + .62 : H + 1.1, x, (z ? H + .62 : H + 1.1) / 2, z); cyl(g, mat.stone, .06, .075, .05, x, .03, z) }
      for (const z of [-hd, 0, hd]) rod(g, mat.wood, V(-hw - .16, H - .05, z), V(hw + .16, H - .05, z), .026)
      for (let i = 0; i < 34; i++) box(g, i % 3 ? mat.bamboo : mat.bamboo2, .068, .022, 1.62, -hw - .1 + i * (2 * hw + .2) / 33, H - .012, .1)
      // vách nan, chừa cửa và cửa sổ
      const wall = (x0, x1, z, y0 = 0, y1 = .56) => { const n = Math.round((x1 - x0) / .046); for (let i = 0; i < n; i++) box(g, (i + (z > 0 ? 1 : 0)) % 2 ? mat.bamboo : mat.bamboo2, .042, y1 - y0, .018, x0 + (i + .5) * (x1 - x0) / n, H + (y0 + y1) / 2, z) }
      wall(-hw, -.72, hd); wall(-.72, -.4, hd, 0, .2); wall(-.4, -.16, hd); wall(.2, .45, hd); wall(.45, .8, hd, 0, .2); wall(.8, hw, hd); wall(-hw, hw, -hd)
      for (const s of [-1, 1]) for (let i = 0; i < 27; i++) box(g, i % 2 ? mat.bamboo : mat.bamboo2, .018, .56, .042, s * hw, H + .28, -hd + (i + .5) * 2 * hd / 27)
      for (const y of [.2, .54]) for (const z of [-hd - .012, hd + .012]) box(g, mat.wood, 2 * hw, .024, .018, 0, H + y, z)
      for (const [x, s] of [[-.56, 1], [.62, 1]]) { const o = box(g, mat.bamboo2, .34, .3, .014, x, H + .5, hd + .13, -.95 * s); o.renderOrder = 0; rod(g, mat.wood, V(x, H + .22, hd + .01), V(x, H + .42, hd + .22), .007) }
      box(g, mat.dark, 2 * hw - .06, .5, 2 * hd - .1, 0, H + .27, -.02)
      // mái cọ nhiều lớp
      const rx = 1.36, rz = .98, top = H + 1.22, eave = H + .5
      for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
        const t = k / 9, L = Math.hypot(rz, top - eave), a = Math.atan2(top - eave, rz), hx = rx - .34 * (1 - t) * 0
        for (let i = 0; i < 30; i++) { const w = 2 * hx / 30; box(g, (i * 7 + k * 3) % 5 < 2 ? mat.thatch2 : mat.thatch, w * 1.05, .035 + rnd() * .012, L / 9 * 1.75, -hx + (i + .5) * w, eave + (top - eave) * (t + .07) + .03 + rnd() * .008, s * (rz * (1 - t) - .06), s * a, 0, 0) }
      }
      for (const s of [-1, 1]) extr(g, mat.thatch2, [[-rz * .86, 0], [rz * .86, 0], [0, .68]], .05, s * (rx - .12), eave + .04, 0, 0, Math.PI / 2, 0, 0)
      box(g, mat.thatch2, 2 * rx + .04, .07, .14, 0, top + .035, 0)
      for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) rod(g, mat.bamboo2, V(i * .24, top + .1, -s * .05), V(i * .24, top - .1, s * .17), .01, 5)
      // cầu thang, sàn phơi, lan can
      for (const s of [-.19, .19]) rod(g, mat.wood, V(.02 + s, .03, 1.34), V(.02 + s, H, .9), .02)
      for (let i = 1; i < 7; i++) rod(g, mat.bamboo, V(-.21, .03 + (H - .03) * i / 7, 1.34 - .44 * i / 7), V(.25, .03 + (H - .03) * i / 7, 1.34 - .44 * i / 7), .016)
      for (const [a, b] of [[-hw, -.26], [.3, hw]]) { rod(g, mat.bamboo, V(a, H + .2, .87), V(b, H + .2, .87), .013); for (let x = a; x <= b + .001; x += (b - a) / 6) rod(g, mat.bamboo, V(x, H, .87), V(x, H + .2, .87), .009, 5) }
      // sinh hoạt dưới sàn: củi, chum, cối
      for (let i = 0; i < 18; i++) cyl(g, i % 3 ? mat.bark : mat.wood, .022, .022, .4, -.7 + (i % 6) * .046, .07 + (i / 6 | 0) * .042, -.3, Math.PI / 2)
      lathe(g, mat.clay, [[0, 0], [.07, 0], [.11, .08], [.1, .17], [.06, .21], [.065, .23]], .65, .02, -.25); lathe(g, mat.clay, [[0, 0], [.055, 0], [.085, .06], [.075, .13], [.045, .16]], .85, .02, -.1)
      for (const [x, z, s] of [[-1.6, -1.1, 1.5], [-1.45, .75, .9], [-1.2, -1.2, 1.2], [1.55, -1.1, 1.6], [1.6, -.4, 1.15], [1.5, .9, .85], [.6, -1.22, 1.25], [-.3, -1.25, 1.4], [-1.66, -.2, 1.1]]) tree(g, x, z, s)
      return g
    },

    'r2-du'() {
      const g = group()
      const chute = (x, y, z, r, tilt, m2, load) => {
        const c = group(); c.position.set(x, y, z); c.rotation.set(tilt, x * 2, tilt * .6); g.add(c)
        const n = 20
        for (let i = 0; i < n; i++) { // từng múi dù phồng
          const geo = new T.SphereGeometry(r, 4, 14, i * 2 * Math.PI / n, 2 * Math.PI / n, .05, 1.32), p = geo.attributes.position
          for (let k = 0; k < p.count; k++) { const u = (k % 5) / 4; const b = 1 + .055 * Math.sin(u * Math.PI); p.setXYZ(k, p.getX(k) * b, p.getY(k) * .78 * (1 + .02 * Math.sin(u * Math.PI)), p.getZ(k) * b) }
          geo.computeVertexNormals(); put(c, geo, i % 2 ? mat.silk : m2)
        }
        const yb = -r * 1.75, e = Math.sin(1.37) * r, ye = Math.cos(1.37) * r * .78
        for (let i = 0; i < n; i += 1) { const a = i * 2 * Math.PI / n; rod(c, mat.rope, V(-Math.cos(a) * e, ye, Math.sin(a) * e), V((i % 4 < 2 ? -1 : 1) * .09, yb, 0), .0035, 3) }
        load(c, yb)
      }
      const crate = (c, y) => { box(c, mat.crate, .46, .34, .34, 0, y - .24, 0); for (const s of [-.15, .15]) { box(c, mat.strap, .035, .35, .35, s, y - .24, 0) } rod(c, mat.rope, V(0, y, 0), V(-.15, y - .06, 0), .006); rod(c, mat.rope, V(0, y, 0), V(.15, y - .06, 0), .006) }
      const canister = (c, y) => { cyl(c, mat.olive, .13, .13, .72, 0, y - .42, 0); cyl(c, mat.steelDark, .135, .1, .08, 0, y - .82, 0); for (const k of [-.2, .1]) cyl(c, mat.strap, .134, .134, .03, 0, y - .42 + k, 0) }
      chute(-.35, 4.1, -.3, .95, .1, mat.silk2, crate); chute(.75, 3.55, .55, .72, -.09, mat.silkGreen, canister)
      for (const [x, y, z] of [[-.35, 4.8, -.3], [.75, 4.1, .55]]) rod(g, mat.steelDark, V(x, y, z), V(x, 5.25, z), .004, 4)
      box(g, mat.crate, .7, .42, .48, -.4, .21, .35, 0, .3); box(g, mat.crate, .5, .34, .4, .35, .17, -.35, 0, -.4); box(g, mat.crate, .46, .3, .38, -.38, .57, .33, 0, -.12)
      for (const [x, y, z, r, w] of [[-.4, .21, .35, .3, .7], [.35, .17, -.35, -.4, .5]]) for (const s of [-.3, .3]) { const o = box(g, mat.strap, .04, y * 2 + .012, w * .69 + .012, 0, 0, 0); o.position.set(x + Math.cos(r) * s * w, y, z - Math.sin(r) * s * w); o.rotation.y = r }
      cyl(g, mat.olive, .14, .14, .8, .3, .15, .45, 0, .5, Math.PI / 2)
      const drape = new T.PlaneGeometry(1.1, .9, 30, 24), q = drape.attributes.position
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), r = Math.hypot(x / .55, y / .45); q.setZ(i, Math.max(0, .07 * (1.05 - r)) + .035 * Math.abs(Math.sin(x * 13 + y * 5)) * (r < 1 ? 1 : .3)) }
      drape.computeVertexNormals(); put(g, drape, mat.silk, -.35, .012, -.45, -Math.PI / 2, 0, .3)
      return g
    },

    'r2-tau-do-bo'() { // tàu đổ bộ cỡ nhỏ, mũi quay về phía nam
      const g = group(), L = 3.3, W = .98, H = .6
      const side = [[-L / 2, .16], [-L / 2, H], [.55, H], [L / 2 - .34, H + .16], [L / 2 - .02, H + .16], [L / 2 - .34, .1], [L / 2 - .62, 0], [-L / 2 + .3, 0]]
      const s = group(); s.rotation.y = -Math.PI / 2; s.position.y = .1; g.add(s)
      for (const k of [-1, 1]) extr(s, mat.navy, side, .045, 0, 0, k * W / 2)
      box(s, mat.navy, L - .9, .05, W, -.15, .03, 0); box(s, mat.navy, .05, H - .16, W, -L / 2 + .03, .16 + (H - .16) / 2, 0)
      const ramp = box(s, mat.navy, .05, .82, W - .05, L / 2 - .15, .42, 0, 0, 0, -.42); for (let i = 0; i < 7; i++) box(ramp, mat.steelDark, .02, .03, W - .16, -.034, -.34 + i * .11, 0)
      box(s, mat.deck, L - 1.0, .02, W - .08, -.1, .12, 0); for (let i = 0; i < 15; i++) box(s, mat.woodDark, .012, .008, W - .1, -1.1 + i * .15, .133, 0)
      for (const k of [-1, 1]) for (let i = 0; i < 9; i++) box(s, mat.navy2, .035, .4, .035, -1.35 + i * .3, .34, k * (W / 2 - .045))
      for (const k of [-1, 1]) { rod(s, mat.rope, V(-L / 2, H - .03, k * (W / 2 + .035)), V(.55, H - .03, k * (W / 2 + .035)), .022); for (let i = 0; i < 5; i++) put(s, new T.TorusGeometry(.085, .032, 8, 20), mat.rubber, -1.3 + i * .45, H - .2, k * (W / 2 + .05)) }
      box(s, mat.navy2, .72, .36, W - .12, -1.2, .33, 0); box(s, mat.navy, .1, .3, W - .2, -.88, .62, 0)
      box(s, mat.navy2, .34, .5, .34, -1.18, .72, .2); box(s, mat.glassDark, .02, .1, .26, -1.0, .86, .2); put(s, new T.TorusGeometry(.085, .012, 6, 20), mat.steelDark, -.95, .8, -.18, 0, Math.PI / 2 - .3)
      for (const z of [-.33]) { cyl(s, mat.steelDark, .12, .14, .16, -1.3, .59, z); cyl(s, mat.steelDark, .02, .02, .7, -1.05, .73, z, 0, 0, Math.PI / 2 - .1); box(s, mat.navy, .02, .24, .34, -1.17, .74, z); box(s, mat.steelDark, .26, .07, .06, -1.32, .7, z) }
      rod(s, mat.steelDark, V(-1.5, .5, .1), V(-1.5, 1.25, .1), .012); box(s, mat.cloth, .22, .13, .006, -1.62, 1.16, .1)
      cyl(s, mat.brass, .1, .1, .02, -L / 2 - .02, .1, 0, 0, 0, Math.PI / 2)
      for (const z of [-1.1, .1, .95]) box(g, mat.woodDark, .9, .1, .12, 0, .05, z)
      return g
    },

    'r3-ban-lam-viec'() {
      const g = group(), h = .76
      for (let i = 0; i < 6; i++) box(g, i % 2 ? mat.wood : mat.woodDark, 2.6, .045, .2, 0, h, -.5 + i * .2)
      for (const x of [-1.15, 1.15]) { for (const z of [-.45, .45]) rod(g, mat.wood, V(x, h, z), V(x * 1.02, 0, -z), .035); rod(g, mat.wood, V(x, h - .08, -.5), V(x, h - .08, .5), .03) }
      rod(g, mat.wood, V(-1.15, h * .5, 0), V(1.15, h * .5, 0), .028)
      const y = h + .024
      box(g, mat.map, 1.35, .004, .92, -.1, y + .002, .0, 0, .04)
      for (const [x, z] of [[-.72, -.4], [.52, .42]]) box(g, mat.brass, .1, .03, .05, x, y + .018, z, 0, .4)
      // đèn dầu
      const lx = -.98, lz = -.28
      lathe(g, mat.brass, [[0, 0], [.095, 0], [.09, .02], [.04, .04], [.075, .08], [.085, .12], [.05, .16], [.035, .18], [.045, .2]], lx, y, lz); lathe(g, mat.lampGlass, [[.036, .2], [.058, .27], [.05, .33], [.03, .4], [.027, .47]], lx, y, lz); const f = ball(g, mat.flame, .016, lx, y + .27, lz); f.scale.y = 2
      // điện thoại dã chiến
      const px = .92, pz = -.2
      box(g, mat.leather, .3, .2, .16, px, y + .1, pz, 0, -.2); box(g, mat.leatherDark, .31, .05, .17, px, y + .2, pz, 0, -.2); cyl(g, mat.steelDark, .012, .012, .1, px + .2, y + .13, pz + .04, 0, 0, Math.PI / 2); rod(g, mat.steelDark, V(px + .24, y + .13, pz + .04), V(px + .24, y + .07, pz + .04), .01)
      rod(g, mat.bakelite, V(px - .1, y + .27, pz + .03), V(px + .1, y + .27, pz - .01), .018); for (const s of [-1, 1]) cyl(g, mat.bakelite, .036, .03, .045, px + s * .11, y + .25, pz + .01 - s * .02)
      tube(g, mat.bakelite, [[px - .12, y + .24, pz + .03], [px - .2, y + .03, pz + .16], [px - .08, y + .01, pz + .24], [px + .1, y + .05, pz + .1]], .007)
      // giấy tờ, bút, ống nhòm, cốc
      for (const [x, z, r] of [[.72, .28, .2], [.76, .24, -.1], [.98, .2, .5]]) box(g, mat.paper, .21, .004, .29, x, y + .004 + r * .004 + .004, z, 0, r)
      rod(g, mat.pencil, V(.12, y + .012, .2), V(.28, y + .012, .1), .005, 6)
      for (const s of [-1, 1]) { cyl(g, mat.bakelite, .038, .028, .13, -.72 + s * .045, y + .04, .33, Math.PI / 2 - .05); cyl(g, mat.leatherDark, .026, .024, .06, -.72 + s * .04, y + .042, .24, Math.PI / 2) } box(g, mat.bakelite, .06, .02, .05, -.72, y + .045, .3)
      lathe(g, mat.enamel, [[0, 0], [.035, 0], [.04, .08], [.043, .085], [.037, .083], [.033, .006], [0, .006]], -1.05, y, .22)
      // ghế mộc
      for (const [x, z, r] of [[-.55, .98, .1], [.6, .95, -.2], [0, -.98, 0]]) { const c = group(); c.position.set(x, 0, z); c.rotation.y = r; g.add(c); box(c, mat.wood, .42, .035, .32, 0, .44, 0); for (const a of [-.17, .17]) for (const b of [-.12, .12]) rod(c, mat.wood, V(a, .43, b), V(a * 1.15, 0, b * 1.2), .017); rod(c, mat.wood, V(-.18, .16, .13), V(.18, .16, .13), .011) }
      // hòm tài liệu, ba lô
      box(g, mat.crate, .56, .36, .38, 1.55, .18, -.6, 0, .25); for (const s of [-.2, .2]) box(g, mat.steelDark, .03, .37, .39, 1.55 + s, .18, -.6 - s * .25, 0, .25)
      const b = ball(g, mat.olive, .22, 1.5, .24, .55, 20); b.scale.set(1, 1.1, .62); box(g, mat.strap, .05, .42, .02, 1.42, .25, .7); box(g, mat.strap, .05, .42, .02, 1.58, .25, .7); const fl = ball(g, mat.olive, .2, 1.5, .4, .57, 18); fl.scale.set(1.04, .5, .72)
      return g
    },

    'r5-bazooka'() {
      const g = group(), a = group(); a.rotation.y = Math.PI / 2; a.position.y = .27; g.add(a)
      const L = 1.42
      put(a, new T.CylinderGeometry(.034, .034, L, 28, 1, true), mat.oliveMetal, 0, 0, 0, 0, 0, Math.PI / 2); put(a, new T.CylinderGeometry(.03, .03, L, 24, 1, true), mat.tubeIn, 0, 0, 0, 0, 0, Math.PI / 2)
      for (const x of [-.71, -.2, .2, .71]) put(a, new T.TorusGeometry(.034, .0045, 8, 28), mat.oliveMetal, x, 0, 0, 0, Math.PI / 2)
      put(a, new T.TorusGeometry(.05, .004, 6, 24), mat.steelDark, -.7, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2; rod(a, mat.steelDark, V(-.71, Math.cos(t) * .034, Math.sin(t) * .034), V(-.7, Math.cos(t) * .05, Math.sin(t) * .05), .003, 5) }
      extr(a, mat.wood, [[0, 0], [.045, 0], [.03, -.12], [-.01, -.12]], .032, .04, -.035, 0); extr(a, mat.wood, [[0, 0], [.17, 0], [.23, -.15], [.09, -.15]], .034, -.32, -.03, 0)
      put(a, new T.TorusGeometry(.028, .003, 6, 20), mat.steelDark, .115, -.06, 0); rod(a, mat.steelDark, V(.11, -.045, 0), V(.115, -.08, 0), .003, 5)
      box(a, mat.steelDark, .012, .05, .006, .62, .055, .02); box(a, mat.steelDark, .02, .07, .006, .1, .06, .02); box(a, mat.oliveMetal, .1, .035, .03, -.45, .045, 0)
      tube(a, mat.strap, [[.5, -.034, 0], [.25, -.19, .05], [0, -.22, .07], [-.25, -.19, .05], [-.5, -.034, 0]], .009)
      for (const x of [-.5, .5]) { box(g, mat.dark, .12, .02, .05, 0, .01, x); box(g, mat.dark, .02, .22, .03, 0, .12, x); put(g, new T.TorusGeometry(.038, .007, 6, 20, Math.PI), mat.dark, 0, .268, x, 0, 0, Math.PI) }
      const r = group(); r.position.set(.25, .035, -.1); r.rotation.y = Math.PI / 2 + .12; g.add(r) // đạn
      cyl(r, mat.oliveMetal, .029, .029, .16, 0, 0, 0, 0, 0, Math.PI / 2); put(r, new T.SphereGeometry(.029, 16, 10), mat.oliveMetal, .08, 0, 0).scale.x = 1.6; cyl(r, mat.steelDark, .016, .02, .2, -.17, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; box(r, mat.steelDark, .1, .002, .026, -.27, Math.cos(t) * .022, Math.sin(t) * .022, t + Math.PI / 2) }
      return g
    },

    'r5-sung-truong'() {
      const g = group(), a = group(); a.rotation.y = Math.PI / 2; a.position.y = .3; g.add(a)
      extr(a, mat.stock, [[-.62, .012], [-.62, -.118], [-.6, -.125], [-.36, -.066], [-.31, -.08], [-.27, -.07], [-.25, -.04], [-.22, -.034], [.3, -.026], [.34, -.018], [.34, .016], [-.2, .016], [-.27, .014], [-.33, -.006], [-.38, .004]], .034, 0, 0, 0, 0, 0, 0, .006)
      extr(a, mat.stock, [[-.02, .016], [.34, .016], [.34, .032], [-.02, .034]], .028, 0, 0, 0); box(a, mat.steelDark, .012, .134, .042, -.628, -.055, 0)
      cyl(a, mat.gun, .0085, .013, .74, .3, .024, 0, 0, 0, Math.PI / 2); box(a, mat.gun, .2, .032, .034, -.13, .026, 0); cyl(a, mat.steel, .009, .009, .13, -.2, .034, 0, 0, 0, Math.PI / 2)
      rod(a, mat.steel, V(-.22, .034, 0), V(-.235, -.002, .05), .005); ball(a, mat.steel, .011, -.236, -.005, .054)
      for (const x of [.12, .33]) box(a, mat.gun, .016, .062, .042, x, .004, 0); box(a, mat.gun, .008, .03, .004, .62, .05, 0); box(a, mat.gun, .03, .014, .018, -.05, .05, 0)
      put(a, new T.TorusGeometry(.03, .003, 6, 20, Math.PI), mat.gun, -.2, -.036, 0, 0, 0, Math.PI); rod(a, mat.gun, V(-.2, -.034, 0), V(-.206, -.056, 0), .003, 5)
      tube(a, mat.leather, [[.2, -.03, .018], [.05, -.14, .05], [-.2, -.17, .06], [-.42, -.13, .04], [-.52, -.09, .018]], .009)
      const b = group(); b.position.set(.24, .02, .1); b.rotation.y = Math.PI / 2 - .1; g.add(b); extr(b, mat.steel, [[-.2, 0], [.18, .004], [.22, .012], [.18, .02], [-.2, .024]], .006, 0, 0, 0, Math.PI / 2, 0, 0, .001); box(b, mat.wood, .1, .022, .03, -.25, 0, -.012); box(b, mat.gun, .01, .02, .07, -.2, 0, -.018)
      for (const x of [-.42, .3]) { box(g, mat.dark, .12, .02, .05, 0, .01, x); box(g, mat.dark, .02, x < 0 ? .27 : .24, .03, 0, .13, x) }
      for (let i = 0; i < 5; i++) { const x = -.24, z = .1 + i * .028; cyl(g, mat.brass, .006, .0065, .055, x, .012, z, 0, 0, Math.PI / 2, 12); put(g, new T.ConeGeometry(.0042, .026, 10), mat.copper, x - .04, .012, z, 0, 0, Math.PI / 2) }
      return g
    },

    'r5-dien-dai'() {
      const g = group()
      box(g, mat.oliveMetal, .62, .44, .3, 0, .24, 0); box(g, mat.panelDark, .56, .38, .012, 0, .24, .152)
      for (const [x, y] of [[-.27, .06], [.27, .06], [-.27, .42], [.27, .42]]) cyl(g, mat.steel, .008, .008, .012, x, y, .16, Math.PI / 2)
      const dial = (x, y, r) => { cyl(g, mat.brass, r, r, .01, x, y, .16, Math.PI / 2, 0, 0, 32); cyl(g, mat.enamel, r * .88, r * .88, .012, x, y, .161, Math.PI / 2, 0, 0, 32); for (let i = 0; i < 13; i++) { const a = -2.2 + i * 4.4 / 12; box(g, mat.dark, .002, r * .16, .001, x + Math.sin(a) * r * .74, y + Math.cos(a) * r * .74, .1675, 0, 0, -a) } }
      const knob = (x, y, r) => { cyl(g, mat.bakelite, r, r * 1.1, .035, x, y, .175, Math.PI / 2, 0, 0, 24); box(g, mat.enamel, .003, r * .8, .002, x, y + r * .5, .194) }
      dial(-.15, .32, .075); box(g, mat.dark, .003, .06, .002, -.14, .335, .169, 0, 0, -.5); box(g, mat.brass, .24, .1, .01, .13, .34, .158); box(g, mat.enamel, .22, .08, .012, .13, .34, .159); for (let i = 0; i < 19; i++) box(g, mat.dark, .0015, i % 3 ? .016 : .03, .001, .035 + i * .0106, .335, .1656); box(g, mat.redPaint, .003, .07, .002, .16, .34, .167)
      knob(-.21, .16, .03); knob(-.1, .16, .022); knob(.05, .19, .042); knob(.19, .19, .042); for (let i = 0; i < 4; i++) { cyl(g, mat.steel, .009, .009, .012, -.23 + i * .055, .085, .162, Math.PI / 2); cyl(g, mat.steel, .004, .004, .03, -.23 + i * .055, .088, .175, Math.PI / 2 - .3) }
      for (const s of [-1, 1]) { box(g, mat.leather, .02, .03, .14, s * .33, .4, 0); box(g, mat.steelDark, .012, .05, .02, s * .32, .39, .07); box(g, mat.steelDark, .012, .05, .02, s * .32, .39, -.07) }
      rod(g, mat.steel, V(.24, .46, -.08), V(.27, .78, -.1), .004, 6); rod(g, mat.brass, V(.24, .45, -.08), V(.24, .5, -.082), .01)
      // tai nghe và ma-níp
      tube(g, mat.steelDark, [[-.2, .47, .02], [-.21, .56, .03], [-.12, .6, .04], [-.03, .56, .05], [-.04, .47, .06]], .006); for (const x of [-.2, -.04]) cyl(g, mat.bakelite, .04, .04, .028, x, .478, x < -.1 ? .02 : .06, .1)
      box(g, mat.woodDark, .13, .016, .2, .43, .008, .28, 0, -.3); rod(g, mat.brass, V(.45, .04, .2), V(.41, .042, .35), .006); cyl(g, mat.bakelite, .02, .024, .018, .41, .055, .35); cyl(g, mat.brass, .01, .01, .03, .435, .028, .26); tube(g, mat.bakelite, [[.45, .012, .19], [.42, .01, .08], [.36, .02, .1], [.31, .08, .12]], .005)
      box(g, mat.paper, .2, .006, .27, -.4, .005, .28, 0, .35); rod(g, mat.pencil, V(-.44, .014, .3), V(-.34, .014, .22), .004, 6)
      return g
    },

    'r5-dep-lop'() {
      const g = group()
      const sole = s => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * 2 * Math.PI, c = Math.cos(t), k = Math.sin(t); p.push([s * .01 * c + k * (.044 + .009 * c - .012 * Math.exp(-((c + .15) ** 2) * 9) * 1.0), c * .135]) } return p }
      const sandal = (x, z, r, s) => {
        const a = group(); a.position.set(x, 0, z); a.rotation.y = r; g.add(a)
        extr(a, mat.rubber, sole(s), .012, 0, .009, 0, -Math.PI / 2, 0, 0, .003)
        for (let i = 0; i < 13; i++) box(a, mat.rubber2, .062, .003, .006, 0, .0195, -.108 + i * .018, 0, i % 2 ? .35 : -.35)
        const strap = (z1, z2, h) => { const c = new T.CatmullRomCurve3([V(-.052, .008, z1), V(-.036, h * .7, (z1 * 3 + z2) / 4), V(0, h, (z1 + z2) / 2), V(.036, h * .7, (z1 + z2 * 3) / 4), V(.052, .008, z2)]); const geo = new T.TubeGeometry(c, 30, .0085, 8), p = geo.attributes.position; for (let i = 0; i <= 30; i++) { const o = c.getPointAt(i / 30); for (let j = 0; j <= 8; j++) { const k = i * 9 + j; p.setY(k, o.y + (p.getY(k) - o.y) * .3); p.setZ(k, o.z + (p.getZ(k) - o.z) * 1.1) } } geo.computeVertexNormals(); put(a, geo, mat.rubber) }
        strap(-.06, -.015, .052); strap(-.015, -.06, .056)
        tube(a, mat.rubber, [[-.044, .01, .035], [-.048, .045, .08], [0, .06, .135], [.048, .045, .08], [.044, .01, .035]], .005); tube(a, mat.rubber, [[-.044, .01, .03], [-.03, .06, .02], [0, .072, .01], [.03, .06, .02], [.044, .01, .03]], .005)
      }
      const st = group(); g.add(st); box(st, mat.linen, .8, .05, .62, 0, .025, 0)
      const lift = group(); lift.position.set(.1, .055, .08); lift.scale.setScalar(1.55); g.add(lift); const keep = g; { const G = lift; const save = keep.children.length; sandal(-.075, 0, .12, 1); sandal(.085, .01, -.16, -1); keep.children.slice(save).forEach(o => G.add(o)) }
      // mảnh lốp
      const tyre = new T.TorusGeometry(.42, .085, 14, 40, 1.35); put(g, tyre, mat.rubber, -.12, -.26, -.2, 0, .1, .9); for (let i = 0; i < 13; i++) { const a = .95 + i * 1.22 / 12; for (const s of [-1, 1]) box(g, mat.rubber2, .028, .035, .06, -.12 + Math.cos(a) * .497, -.26 + Math.sin(a) * .497, -.2 + s * .034, 0, s * .4, a - Math.PI / 2 + Math.PI / 2) }
      return g
    },

    'r5-ao-tran-thu'() {
      const g = group()
      cyl(g, mat.dark, .2, .22, .03, 0, .015, 0); cyl(g, mat.steelDark, .016, .016, .72, 0, .37, 0)
      // thân áo chần bông: mặt cắt bầu dục, các đường chần nổi
      const N = 96, K = 60, pos = [], idx = [], y0 = .62, y1 = 1.22
      for (let k = 0; k <= K; k++) for (let i = 0; i <= N; i++) {
        const t = k / K, a = i / N * 2 * Math.PI, sh = t > .8 ? Math.cos((t - .8) / .2 * 1.2) : 1
        let rx = (.235 + .02 * Math.sin(t * 3) - .015 * t) * (.45 + .55 * sh), rz = (.15 + .012 * Math.sin(t * 4)) * (.6 + .4 * sh)
        const u = a / (2 * Math.PI) * 26, v = t * 15; const q = Math.abs(Math.sin((u + v) * Math.PI / 2)) * Math.abs(Math.sin((u - v) * Math.PI / 2)); rx += q * .011; rz += q * .011
        pos.push(Math.sin(a) * rx, y0 + (y1 - y0) * t, Math.cos(a) * rz)
      }
      for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1) }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); put(g, geo, mat.quilt)
      for (const s of [-1, 1]) { const o = put(g, new T.TorusGeometry(.085, .014, 8, 28), mat.quiltEdge, s * .212, 1.03, 0, 0, Math.PI / 2 - s * .12); o.scale.y = 1.25; const b = ball(g, mat.dark, .08, s * .206, 1.03, 0); b.scale.set(.12, 1.2, .95) }
      put(g, new T.TorusGeometry(.115, .015, 8, 32), mat.quiltEdge, 0, 1.2, .0, Math.PI / 2).scale.y = .85
      tube(g, mat.quiltEdge, [[.0, 1.19, .1], [.02, 1.1, .15], [.02, .9, .172], [.02, .63, .162]], .008); for (let i = 0; i < 5; i++) ball(g, mat.woodDark, .011, .045, .7 + i * .105, .176 - i * .003, 10)
      put(g, new T.TorusGeometry(1, .06, 6, 60), mat.quiltEdge, 0, .625, 0, Math.PI / 2).scale.set(.238, .155, .2)
      // mũ nan bọc vải, lưới ngụy trang
      cyl(g, mat.steelDark, .016, .016, .3, 0, 1.36, 0)
      const hat = group(); hat.position.set(0, 1.46, 0); g.add(hat); lathe(hat, mat.weave, [[.215, -.005], [.21, .0], [.15, .022], [.135, .06], [.11, .105], [.06, .135], [0, .145]], 0, 0, 0, 40)
      for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; tube(hat, mat.rope, [[Math.cos(a) * .213, 0, Math.sin(a) * .213], [Math.cos(a + .12) * .152, .026, Math.sin(a + .12) * .152], [Math.cos(a + .25) * .112, .108, Math.sin(a + .25) * .112], [Math.cos(a + .4) * .03, .143, Math.sin(a + .4) * .03]], .0022, 14, 4) }
      for (const [r, y] of [[.182, .014], [.138, .062], [.09, .123]]) put(hat, new T.TorusGeometry(r, .0024, 4, 40), mat.rope, 0, y, 0, Math.PI / 2)
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .06 + rnd() * .1; const o = put(hat, new T.ConeGeometry(.018, .09, 4), i % 2 ? mat.leaf : mat.leaf2, Math.cos(a) * r, .15 - r * .5, Math.sin(a) * r, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); o.scale.z = .25 }
      put(hat, new T.CylinderGeometry(.018, .018, .004, 5), mat.redPaint, 0, .055, .142, Math.PI / 2 - .25)
      return g
    },

    'r6-tuong-dai'() { // biểu tượng: ba bậc đá, sóng sông Lô, trụ bia và sao
      const g = group()
      ;[[2.7, .14], [2.3, .14], [1.9, .14]].forEach(([s, h], i) => box(g, mat.granite, s, h, s, 0, .07 + i * .14, 0))
      box(g, mat.graniteDark, 1.25, .42, 1.25, 0, .63, 0)
      const st = (w0, w1, h, y, m) => { const geo = new T.CylinderGeometry(w1 * .7071, w0 * .7071, h, 4, 1); geo.rotateY(Math.PI / 4); const o = put(g, geo.toNonIndexed(), m, 0, y + h / 2, 0); o.geometry.computeVertexNormals(); return o }
      st(.86, .52, 2.35, .84, mat.granite); st(.6, .6, .07, 3.19, mat.graniteDark); st(.5, .3, .16, 3.26, mat.granite)
      const star = r => { const p = []; for (let i = 0; i < 10; i++) { const k = i % 2 ? r * .382 : r, a = i * Math.PI / 5; p.push([Math.sin(a) * k, Math.cos(a) * k]) } return p }
      extr(g, mat.gold, star(.34), .07, 0, 3.78, 0, 0, 0, 0, .02); extr(g, mat.gold, star(.17), .02, 0, 2.62, .315, -.072, 0, 0, .006)
      for (let k = 0; k < 3; k++) for (const [s, r] of [[1, 0], [-1, Math.PI]]) { const p = []; for (let i = 0; i <= 24; i++) { const x = -1 + i / 12; p.push([x * (.92 - k * .06), .1 + .07 * Math.sin(x * 7 + k * 1.7) + (2 - k) * .12]) } p.push([.92 - k * .06, 0], [-.92 + k * .06, 0]); extr(g, k % 2 ? mat.bronzeLight : mat.bronze, p, .05, 0, .42, s * (.72 + k * .075), 0, r, 0, .008) }
      // súng, cuốc, chèo dựng chụm: quân và dân
      const v = [[-.5, .5], [0, .62], [.5, .5]]; v.forEach(([x, z], i) => { rod(g, mat.bronze, V(x, .55, z), V(x * .42, 2.05 + (i === 1 ? .2 : 0), .36), .026); if (i === 0) { const o = extr(g, mat.bronze, [[-.05, 0], [.05, 0], [.075, .34], [0, .42], [-.075, .34]], .02, x * .42, 2.02, .37, -.09, 0, -.14) } if (i === 1) extr(g, mat.bronze, [[-.018, 0], [.018, 0], [0, .32]], .012, 0, 2.24, .37, -.1) ; if (i === 2) { box(g, mat.bronze, .2, .1, .025, x * .42 - .05, 2.07, .38, -.1, 0, .18) } })
      box(g, mat.bronze, .66, .3, .02, 0, .63, .636)
      return g
    }
  }
  return M
}
