/* 3D road scenes for the lessons. Replaces the flat ROADS drawings in player.js (kept as fallback without WebGL). */
'use strict';
(function () {
  if (!window.THREE) return;
  const T = THREE, W = 1280, H = 720;
  let R;
  try { R = new T.WebGLRenderer({ antialias: true }); } catch (e) { return; }
  R.setSize(W, H, false);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.outputColorSpace = T.SRGBColorSpace;

  const PAINT = { blue: 0x1c4fb5, red: 0xb3231b, green: 0x14764a, yellow: 0xe0a100, grey: 0x8a949c, black: 0x1a1a1a };
  const V = (x, z, y = 0) => new T.Vector3(x, y, z);

  /* ---------- textures ---------- */
  function canvas(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function noise(base, spread, n) {
    return canvas(512, 512, g => {
      g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < n; i++) {
        const d = (Math.random() - .5) * spread, [r, gr, b] = base;
        g.fillStyle = `rgb(${r + d},${gr + d},${b + d})`;
        g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
    });
  }
  const TEX = { asphalt: noise([66, 69, 73], 60, 26000), grass: noise([93, 128, 62], 55, 22000), pave: noise([158, 154, 146], 35, 9000) };
  const tiled = (t, x, y) => { const c = t.clone(); c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };

  /* reflections: a plain sky and ground around the cars */
  const envMap = (() => {
    const s = new T.Scene();
    const sky = canvas(16, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6f9fd8'); gr.addColorStop(.48, '#eef4fa'); gr.addColorStop(.52, '#8d877a'); gr.addColorStop(1, '#4a463f'); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); });
    s.add(new T.Mesh(new T.SphereGeometry(50, 32, 24), new T.MeshBasicMaterial({ map: sky, side: T.BackSide })));
    const p = new T.PMREMGenerator(R), t = p.fromScene(s).texture; p.dispose(); return t;
  })();

  /* ---------- basic pieces ---------- */
  const std = (color, o = {}) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .85, metalness: 0 }, o));
  function box(parent, w, h, d, mat, x, y, z) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  function flat(parent, w, d, mat, x, z, y) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
  }
  const PAINTED = std(0xf2f1ea, { roughness: .6 });
  const mark = (s, x, z, w, d) => flat(s, w, d, PAINTED, x, z, .025);
  const asphalt = (s, x, z, w, d, y = .01) => flat(s, w, d, std(0xffffff, { map: tiled(TEX.asphalt, w / 8, d / 8), roughness: .95 }), x, z, y);

  function tree(s, x, z, k = 1) {
    const g = new T.Group();
    const trunk = new T.Mesh(new T.CylinderGeometry(.18, .26, 2, 8), std(0x6b4b32)); trunk.position.y = 1; trunk.castShadow = true; g.add(trunk);
    [[0, 3, 0, 1.6], [.8, 2.6, .3, 1.1], [-.7, 2.7, -.4, 1.2], [.1, 4, .1, 1]].forEach(([a, b, c, r], i) => {
      const m = new T.Mesh(new T.IcosahedronGeometry(r, 1), std([0x3f7a35, 0x4b8a3c, 0x376b30, 0x579445][i], { flatShading: true })); m.position.set(a, b, c); m.castShadow = true; g.add(m);
    });
    g.position.set(x, 0, z); g.scale.setScalar(k); s.add(g);
  }
  const facade = color => canvas(256, 256, g => {
    g.fillStyle = color; g.fillRect(0, 0, 256, 256);
    for (let y = 26; y < 230; y += 62) for (let x = 22; x < 230; x += 58) { g.fillStyle = '#e9e4d8'; g.fillRect(x - 3, y - 3, 34, 44); g.fillStyle = '#3d5163'; g.fillRect(x, y, 28, 38); }
  });
  function house(s, x, z, w, h, d, color) {
    const side = std(0xffffff, { map: facade(color) }), roof = std(0x8d4a34);
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), [side, side, roof, roof, side, side]); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; s.add(m);
  }
  function lamp(s, x, z) {
    const m = std(0x555d63, { metalness: .6, roughness: .4 });
    box(s, .16, 6, .16, m, x, 3, z); box(s, 1.1, .12, .3, m, x - Math.sign(x) * .5, 6, z); box(s, .5, .08, .24, std(0xfff3c4, { emissive: 0x6b5a20 }), x - Math.sign(x) * .9, 5.9, z);
  }
  function sign(s, kind, x, z, face) {
    const tex = canvas(256, 256, g => {
      const poly = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
      if (kind === 'stop') {
        const oct = r => Array.from({ length: 8 }, (_, i) => [128 + r * Math.cos((i + .5) * Math.PI / 4), 128 + r * Math.sin((i + .5) * Math.PI / 4)]);
        poly(oct(128)); g.fillStyle = '#fff'; g.fill(); poly(oct(116)); g.fillStyle = '#c3202a'; g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 76px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 128, 132);
      } else if (kind === 'giveway') {
        poly([[4, 30], [252, 30], [128, 246]]); g.fillStyle = '#c3202a'; g.fill(); poly([[50, 56], [206, 56], [128, 192]]); g.fillStyle = '#fff'; g.fill();
      } else {
        poly([[128, 4], [252, 128], [128, 252], [4, 128]]); g.fillStyle = '#fff'; g.fill(); poly([[128, 30], [226, 128], [128, 226], [30, 128]]); g.fillStyle = '#111'; g.fill(); poly([[128, 40], [216, 128], [128, 216], [40, 128]]); g.fillStyle = '#f4c20d'; g.fill();
      }
    });
    const g = new T.Group();
    box(g, .12, 2.6, .12, std(0x9aa3a9, { metalness: .7, roughness: .35 }), 0, 1.3, -.06);
    const p = new T.Mesh(new T.PlaneGeometry(2.1, 2.1), new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .5, toneMapped: false })); p.position.y = 3.3; g.add(p);
    /* the back is bare metal in the same outline */
    const rearTex = canvas(256, 256, c => { c.drawImage(tex.image, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#8b9298'; c.fillRect(0, 0, 256, 256); });
    const back = new T.Mesh(new T.PlaneGeometry(2.1, 2.1), new T.MeshBasicMaterial({ map: rearTex, transparent: true, alphaTest: .5 })); back.position.set(0, 3.3, -.02); back.rotation.y = Math.PI; g.add(back);
    g.position.set(x, 0, z); g.rotation.y = face; s.add(g);
    const icon = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .5, toneMapped: false }));
    icon.rotation.set(-Math.PI / 2, 0, face); icon.position.set(x, .4, z); icon.name = 'flatSign'; icon.visible = false; s.add(icon);
  }

  /* ---------- vehicles: built pointing along +x ---------- */
  function profile(pts, width, mat, bevel = .12) {
    const sh = new T.Shape(); sh.moveTo(...pts[0]);
    pts.slice(1).forEach(p => p.length === 4 ? sh.quadraticCurveTo(...p) : sh.lineTo(...p));
    const g = new T.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 });
    g.translate(0, 0, -(width - bevel * 2) / 2);
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
  function label(text) {
    const t = canvas(512, 128, g => {
      g.font = 'bold 64px Arial'; const w = Math.max(96, g.measureText(text).width + 48);
      g.fillStyle = 'rgba(12,30,24,.88)'; g.beginPath(); g.roundRect(256 - w / 2, 18, w, 92, 30); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
    });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.scale.set(5.2, 1.3, 1); s.renderOrder = 5; return s;
  }
  function vehicle(name, color) {
    const g = new T.Group(), bus = name === 'BUS';
    const paint = new T.MeshPhysicalMaterial({ color: PAINT[color] ?? PAINT.blue, metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.1 });
    const glass = std(0x16232c, { metalness: .9, roughness: .06 }), rubber = std(0x151515, { roughness: .9 }), rim = std(0xc9ced3, { metalness: .9, roughness: .25 }), trim = std(0x202428, { roughness: .6 });
    const len = bus ? 8.6 : 4.4, wid = bus ? 2.3 : 1.9, half = len / 2;
    if (bus) {
      g.add(profile([[-half, .55], [half, .55], [half, 2.7], [half - .15, 3, half - .5, 3], [-half + .4, 3], [-half, 3, -half, 2.6]], wid, paint));
      box(g, len - 1.6, .9, wid + .02, glass, -.3, 2.05, 0); box(g, .06, 1.3, wid - .25, glass, half + .02, 1.95, 0);
    } else {
      g.add(profile([[-2.2, .42], [2.1, .42], [2.25, .45, 2.2, .72], [2.15, .93, 1.55, .98], [.85, 1.08], [-1.55, 1.1], [-2.2, 1.08, -2.22, .85]], wid, paint));
      g.add(profile([[-1.55, 1.05], [.95, 1.05], [.3, 1.56], [-.1, 1.66, -.75, 1.58], [-1.25, 1.45]], wid - .22, glass, .07));
      g.add(profile([[-.95, 1.55], [.25, 1.55], [-.05, 1.67, -.55, 1.66]], wid - .2, paint, .05));
      box(g, .1, .52, wid - .18, paint, -.35, 1.32, 0);
      [-1, 1].forEach(k => box(g, .22, .16, .3, paint, .8, 1.12, k * (wid / 2 + .12)));
      box(g, .06, .2, .9, trim, 2.23, .58, 0); box(g, .05, .14, .55, std(0xf5f5f5), -2.25, .72, 0);
    }
    (bus ? [-half + 1.5, half - 1.6] : [-1.38, 1.38]).forEach(x => [-1, 1].forEach(k => {
      const tyre = new T.Mesh(new T.CylinderGeometry(.42, .42, .3, 28), rubber); tyre.rotation.x = Math.PI / 2; tyre.position.set(x, .42, k * (wid / 2 - .1)); tyre.castShadow = true; g.add(tyre);
      const hub = new T.Mesh(new T.CylinderGeometry(.26, .26, .02, 20), rim); hub.rotation.x = Math.PI / 2; hub.position.set(x, .42, k * (wid / 2 + .06)); g.add(hub);
      const cap = new T.Mesh(new T.CylinderGeometry(.08, .08, .04, 12), trim); cap.rotation.x = Math.PI / 2; cap.position.copy(hub.position); cap.position.z += k * .02; g.add(cap);
    }));
    const lampAt = (x, y, z, c, w, h) => { const m = std(c, { emissive: c, emissiveIntensity: .12, roughness: .3 }); box(g, .08, h, w, m, x, y, z); return m; };
    const front = half + (bus ? .1 : .01), rear = -half - (bus ? .1 : .03);
    const brakes = [-1, 1].map(k => lampAt(rear, bus ? 1 : .88, k * (wid / 2 - .38), 0xc4120c, .42, .16));
    [-1, 1].forEach(k => lampAt(front, bus ? 1 : .76, k * (wid / 2 - .42), 0xfff4cf, .38, .15));
    /* indicators: +z is the right-hand side of a car pointing along +x */
    const blink = [-1, 1].map(k => [lampAt(front, bus ? 1.3 : .76, k * (wid / 2 - .12), 0xff9d00, .2, .16), lampAt(rear, bus ? 1.3 : .88, k * (wid / 2 - .08), 0xff9d00, .2, .18)]);
    const tag = label(name === 'You' ? 'আপনি' : name === 'BUS' ? 'বাস' : name || ''); tag.position.y = bus ? 4.2 : 2.7; if (name) g.add(tag);
    return { g, tag, brakes, blink, len, name };
  }

  /* ---------- scene ---------- */
  function world() {
    const s = new T.Scene();
    s.background = new T.Color(0xbcd6ee); s.fog = new T.Fog(0xbcd6ee, 70, 190); s.environment = envMap;
    s.add(new T.HemisphereLight(0xdfeeff, 0x52603f, .8));
    const sun = new T.DirectionalLight(0xfff1d6, 2.2); sun.position.set(18, 30, 14); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32 }); sun.shadow.bias = -.0004; s.add(sun);
    flat(s, 400, 400, std(0xffffff, { map: tiled(TEX.grass, 30, 30), roughness: 1 }), 0, 0, -.02);
    return s;
  }
  /* path helpers */
  const line = (a, b) => new T.LineCurve3(a, b);
  const path = list => { const p = new T.CurvePath(); list.forEach(c => p.add(c)); return p; };

  function crossScene(r) {
    const s = world(), road = 10, far = 90;
    asphalt(s, 0, 0, road, far * 2); asphalt(s, 0, 0, far * 2, road, .012);
    const pave = std(0xffffff, { map: tiled(TEX.pave, 20, 2), roughness: 1 }), kerb = std(0xd6d3cb);
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
      const L = far - 5;
      box(s, 2.6, .16, L, pave, sx * 6.3, .06, sz * (5 + L / 2)); box(s, L - 2.6, .16, 2.6, pave, sx * (7.6 + (L - 2.6) / 2), .06, sz * 6.3);
      box(s, .2, .22, L, kerb, sx * 5.1, .08, sz * (5 + L / 2)); box(s, L, .22, .2, kerb, sx * (5 + L / 2), .08, sz * 5.1);
    }));
    for (let d = 9; d < far; d += 4) [-1, 1].forEach(k => { mark(s, 0, k * d, .18, 2.2); mark(s, k * d, 0, 2.2, .18); });
    /* approach: unit vector pointing out of the junction, and the driver's right */
    const ARM = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
    for (const k in ARM) {
      const [ux, uz] = ARM[k], rx = uz, rz = -ux, v = (r.sign || {})[k];
      const at = (out, side) => [ux * out + rx * side, uz * out + rz * side];
      if (v === 'stop') mark(s, ...at(5.7, 2.5), ux ? .55 : 4.7, ux ? 4.7 : .55);
      if (v === 'giveway') for (let i = .55; i < 5; i += .85) {
        const tri = new T.Shape(); tri.moveTo(-.32, 0); tri.lineTo(.32, 0); tri.lineTo(0, .75); tri.closePath();
        const m = new T.Mesh(new T.ShapeGeometry(tri), PAINTED); m.rotation.set(-Math.PI / 2, 0, Math.atan2(ux, uz)); const [x, z] = at(5.4, i); m.position.set(x, .03, z); s.add(m);
      }
      if (v) sign(s, v, ...at(7.4, 6.1), Math.atan2(ux, uz));
    }
    house(s, -18, -18, 11, 8, 11, '#d9a066'); house(s, 19, -17, 12, 10, 10, '#c9bfae'); house(s, -34, -15, 10, 7, 9, '#b8735a'); house(s, 35, -16, 11, 8, 9, '#d8c48f');
    house(s, -16, -34, 9, 9, 11, '#a9b6bd'); house(s, 16, -35, 9, 7, 11, '#d9a066');
    [[-11, 12], [-16, 19], [-27, 11], [13, 18], [25, 12], [11, -29], [-11, -46], [-44, 10], [44, 11], [-11, 33], [12, 38]].forEach(([x, z], i) => tree(s, x, z, .9 + (i % 3) * .15));
    lamp(s, -6.8, -11); lamp(s, 6.8, -24); lamp(s, -6.8, 24);

    const IN = { S: [V(2.5, 19), V(2.5, 5)], N: [V(-2.5, -19), V(-2.5, -5)], E: [V(19, -2.5), V(5, -2.5)], W: [V(-19, 2.5), V(-5, 2.5)] };
    const OUT = { N: [V(2.5, -5), V(2.5, -22)], S: [V(-2.5, 5), V(-2.5, 22)], E: [V(5, 2.5), V(22, 2.5)], W: [V(-5, -2.5), V(-22, -2.5)] };
    const cars = (r.cars || []).map(c => {
      const a = IN[c.from] || IN.S, b = OUT[c.to] || OUT.N, v = c.from === 'S' || c.from === 'N', ev = c.to === 'N' || c.to === 'S';
      const ctrl = v === ev ? a[1].clone().add(b[0]).multiplyScalar(.5) : v ? V(a[1].x, b[0].z) : V(b[0].x, a[1].z);
      const p = path([line(a[0], a[1]), new T.QuadraticBezierCurve3(a[1], ctrl, b[0]), line(b[0], b[1])]);
      const d0 = a[1].clone().sub(a[0]).normalize(), d1 = b[1].clone().sub(b[0]).normalize(), turn = d0.x * d1.z - d0.z * d1.x;
      const veh = vehicle(c.name, c.color);
      return Object.assign(veh, { p, at: .8 + ((c.order || 1) - 1) * 2.2, dur: 2.8, end: c.stops ? (14 - 6.1 - veh.len / 2) / p.getLength() : .93, turn: Math.abs(turn) > .5 ? Math.sign(turn) : 0, exit: d1 });
    });
    return { s, cars, views: { bird: [V(11, 25, 23), V(0, -.5, 0)], top: [V(0, 44, .1), V(0, 0, 0)] } };
  }

  function lanesScene(r) {
    const s = world(), n = r.lanes || 2, LW = 4.2, road = n * LW, x = i => (i - .5) * LW - road / 2, Z = f => (f - .5) * 40, far = 100;
    const shoulder = r.emergency ? 3 : .6, left = -road / 2, right = road / 2;
    asphalt(s, (shoulder - .6) / 2, 0, road + shoulder + .6, far * 2);
    mark(s, left, 0, .2, far * 2); mark(s, right, 0, .2, far * 2);
    for (let i = 1; i < n; i++) {
      const xx = left + i * LW;
      if (r.solid && i === Math.floor(n / 2)) mark(s, xx, 0, .22, far * 2);
      else for (let z = -far; z < far; z += 7) mark(s, xx, z, .16, 3.5);
    }
    if (r.emergency) {
      const steel = std(0xb9c0c6, { metalness: .8, roughness: .35 });
      [left - 1.2, right + shoulder + .4].forEach(gx => { box(s, .12, .35, far * 2, steel, gx, .75, 0); for (let z = -far; z < far; z += 4) box(s, .14, .8, .14, steel, gx + Math.sign(gx) * .1, .4, z); });
    } else {
      [-1, 1].forEach(k => box(s, 2.4, .14, far * 2, std(0xffffff, { map: tiled(TEX.pave, 1, 60), roughness: 1 }), k * (road / 2 + 1.9), .05, 0));
      for (let z = -70; z < 70; z += 17) { lamp(s, right + 2.6, z + 4); }
    }
    for (let z = -90, i = 0; z < 90; z += 9, i++) { tree(s, left - 7 - (i % 3) * 2, z, .9 + (i % 4) * .12); tree(s, right + shoulder + 6 + (i % 2) * 3, z + 4, .9 + (i % 3) * .14); }

    const cars = (r.cars || []).map(c => {
      const y0 = c.y0 ?? .95, y1 = c.y1 ?? .1, a = x(c.lane || 1), b = x(c.toLane || c.lane || 1), v = c.viaLane ? x(c.viaLane) : null, m = (y0 + y1) / 2;
      let p;
      if (v !== null) p = path([new T.CubicBezierCurve3(V(a, Z(y0)), V(a, Z(y0 - .15)), V(v, Z(y0 - .1)), V(v, Z(m))), new T.CubicBezierCurve3(V(v, Z(m)), V(v, 2 * Z(m) - Z(y0 - .1)), V(b, Z(y1 + .15)), V(b, Z(y1)))]);
      else if (y0 === y1) p = path([line(V(a, Z(y0)), V(a, Z(y0) + ((c.lane || 1) <= Math.floor(n / 2) ? .05 : -.05)))]);
      else if (a === b) p = path([line(V(a, Z(y0)), V(b, Z(y1)))]);
      else p = path([new T.CubicBezierCurve3(V(a, Z(y0)), V(a, Z(m)), V(b, Z(m)), V(b, Z(y1)))]);
      return Object.assign(vehicle(c.name, c.color), { p, at: .8 + ((c.order || 1) - 1) * 2.2, dur: 4, end: 1, still: y0 === y1 });
    });
    const k = Math.max(1, road / 12);
    return { s, cars, views: { bird: [V(13 * k, 25 * k, 17 * k), V(0, -1, 0)], top: [V(0, 46, .1), V(0, 0, 0)] } };
  }

  function lightScene(r) {
    const s = world(), L = r.show || ['red', 'yellow', 'green'], lamps = [];
    asphalt(s, 0, 0, 12, 200); mark(s, 0, 0, .2, 200); mark(s, 2.8, 3, 5, .55);
    house(s, -17, -14, 10, 8, 10, '#d9a066'); house(s, 18, -16, 10, 9, 10, '#c9bfae'); [[-10, -30], [11, -32], [-11, 6], [12, 3]].forEach(([x, z]) => tree(s, x, z, 1.1));
    const COLS = { red: 0xff2a1f, yellow: 0xffb300, green: 0x17e06a };
    L.forEach((spec, i) => {
      const on = spec.replace('flashing-', ''), x = (i - (L.length - 1) / 2) * 4.2, metal = std(0x3a4045, { metalness: .6, roughness: .45 });
      box(s, .22, 3, .22, metal, x, 1.5, -.3); box(s, 1.25, 3.3, .7, std(0x111315, { roughness: .5 }), x, 4.6, -.3);
      ['red', 'yellow', 'green'].forEach((c, k) => {
        const lit = c === on, m = std(lit ? COLS[c] : 0x24282b, { emissive: lit ? COLS[c] : 0, emissiveIntensity: 1.3, roughness: .2 });
        const disc = new T.Mesh(new T.CircleGeometry(.4, 40), m); disc.position.set(x, 5.6 - k, .06); s.add(disc);
        box(s, .95, .1, .45, std(0x0c0d0e), x, 6.07 - k, .2);
        if (lit && spec !== on) lamps.push(m);
      });
      const tag = label(lightName(spec)); tag.scale.set(6.4, 1.6, 1); tag.position.set(x, 7.3, 0); s.add(tag);
    });
    const back = Math.max(13, L.length * 7);
    return { s, cars: [], lamps, views: { bird: [V(3, 6, back), V(0, 3.8, 0)], top: [V(0, 4.5, back), V(0, 4.5, 0)] } };
  }

  /* ---------- playback ---------- */
  const ease = f => f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
  const cam = new T.PerspectiveCamera(38, W / H, .1, 400);
  const live = new Map();

  function make(kind, r) {
    const sc = kind === 'cross' ? crossScene(r) : kind === 'lanes' ? lanesScene(r) : lightScene(r);
    sc.cars.forEach(c => sc.s.add(c.g));
    const el = document.createElement('div'); el.className = 'road road3d';
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'রাস্তার অ্যানিমেশন'); el.appendChild(cv);
    const ctx = cv.getContext('2d');
    const me = sc.cars.find(c => c.name === 'You') || sc.cars.find(c => c.name === 'A') || sc.cars[0];
    let view = 'bird', t0 = null, frame = 0, seen = false;

    function pose(c, t) {
      const f = Math.max(0, Math.min(1, (t - c.at) / c.dur)), u = Math.min(1, ease(f) * c.end);
      const p = c.p.getPointAt(u), d = c.p.getTangentAt(Math.min(.999, u));
      c.g.position.set(p.x, 0, p.z); c.g.rotation.y = Math.atan2(-d.z, d.x);
      const moving = !c.still && f > 0 && f < 1, braking = !c.still && (f === 0 || f > .75);
      c.brakes.forEach(m => m.emissiveIntensity = braking ? 1.6 : .12);
      let side = 0;
      if (c.turn !== undefined) { if (d.dot(c.exit) < .97) side = c.turn; }
      else if (!c.still && (moving || f === 0)) {
        const q = c.p.getPointAt(Math.min(1, u + .2)), lat = (q.x - p.x) * -d.z + (q.z - p.z) * d.x;
        if (Math.abs(lat) > .5) side = Math.sign(lat);
      }
      const on = (t * 2.6) % 1 < .55;
      c.blink.forEach((pair, i) => pair.forEach(m => m.emissiveIntensity = side === (i ? 1 : -1) && on ? 2.2 : .12));
      return { p, d };
    }
    function draw(t) {
      let mine = null;
      sc.s.children.forEach(o => { if (o.name === 'flatSign') o.visible = view === 'top'; });
      sc.cars.forEach(c => { const q = pose(c, t); if (c === me) mine = q; c.tag.visible = !(view === 'driver' && c === me); });
      (sc.lamps || []).forEach(m => m.emissiveIntensity = (t * 1.4) % 1 < .5 ? 1.5 : .03);
      if (view === 'driver' && mine) {
        const { p, d } = mine; cam.fov = 62;
        cam.position.set(p.x - d.x * 5.2, 3.1, p.z - d.z * 5.2); cam.up.set(0, 1, 0); cam.lookAt(p.x + d.x * 8, .9, p.z + d.z * 8);
      } else {
        const [pos, look] = sc.views[view] || sc.views.bird; cam.fov = 38;
        /* views are V(x, height, distance south) for the camera and for the point it looks at */
        cam.position.set(pos.x, pos.z, pos.y); cam.up.set(0, 1, 0); cam.lookAt(look.x, look.z, look.y);
      }
      cam.updateProjectionMatrix(); R.render(sc.s, cam); ctx.drawImage(R.domElement, 0, 0, W, H);
    }
    const busy = t => (sc.lamps || []).length || sc.cars.some(c => !c.still && t < c.at + c.dur + 1.2);
    function tick(ts) {
      frame = 0;
      if (!el.isConnected) { if (seen) return; frame = requestAnimationFrame(tick); return; }
      seen = true; if (t0 === null) t0 = ts;
      const t = (ts - t0) / 1000; draw(t);
      if (busy(t)) frame = requestAnimationFrame(tick);
    }
    const restart = () => { cancelAnimationFrame(frame); t0 = null; seen = false; frame = requestAnimationFrame(tick); };

    const bar = document.createElement('div'); bar.className = 'road-tools';
    const views = sc.cars.length ? [['bird', 'পাশ থেকে'], ['top', 'ওপর থেকে'], ['driver', 'গাড়ি থেকে']] : [];
    views.forEach(([k, text]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-pressed', k === view);
      b.onclick = () => { view = k; bar.querySelectorAll('[aria-pressed]').forEach(x => x.setAttribute('aria-pressed', x === b)); restart(); };
      bar.appendChild(b);
    });
    if (sc.cars.some(c => !c.still)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '↻ আবার'; b.onclick = restart; bar.appendChild(b); }
    if (bar.children.length) el.appendChild(bar);
    restart();
    return { el, restart, dispose() { cancelAnimationFrame(frame); sc.s.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); o.shadow?.map?.dispose(); }); } };
  }

  /* one scene per road description, so it keeps playing while the lesson redraws its stage */
  ['cross', 'lanes', 'light'].forEach(kind => {
    const flatDrawing = ROADS[kind];
    ROADS[kind] = r => {
      try {
        let it = live.get(r);
        if (!it) live.set(r, it = make(kind, r)); else if (r.fresh || !it.el.isConnected) it.restart();
        return it.el;
      } catch (e) { console.warn('3D road failed', e); return flatDrawing(r); }
    };
  });
  window.clearRoads = () => { live.forEach(it => it.dispose()); live.clear(); };
})();
