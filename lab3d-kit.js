/* Kit de construcción 3D compartido por todas las escenas */
(function () {
  const L = window.L3; if (!L) return;
  const T = L.T, K = L.K = {};

  K.mat = {
    concrete: (c = 0xb4c2c8) => new T.MeshStandardMaterial({ color: c, roughness: .75 }),
    ground: (c = 0x173a4a) => new T.MeshStandardMaterial({ color: c, roughness: .95 }),
    soil: (c = 0x5b4636) => new T.MeshStandardMaterial({ color: c, roughness: 1 }),
    water: (op = .6) => new T.MeshStandardMaterial({ color: L.AQUA, transparent: true, opacity: op, roughness: .15, metalness: .1, emissive: 0x0b3a5c, depthWrite: false, side: T.DoubleSide }),
    dirty: (op = .75) => new T.MeshStandardMaterial({ color: 0xc9853a, transparent: true, opacity: op, roughness: .3, emissive: 0x2a1400, depthWrite: false, side: T.DoubleSide }),
    rock: (g = .55) => new T.MeshStandardMaterial({ color: new T.Color(g, g * 1.02, g * 1.06), roughness: 1, flatShading: true }),
    steel: (c = 0x9fb3bf) => new T.MeshStandardMaterial({ color: c, roughness: .35, metalness: .6 }),
    std: (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o)),
    basic: (c, op = 1) => new T.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op }),
    glow: (c, op = .5) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
    ghost: (c, op = .18) => new T.MeshStandardMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })
  };
  const M = K.mat;
  K.v = (x, y, z) => new T.Vector3(x, y, z);

  // primitivas con base en y=0 (crecen desde abajo)
  K.box = (w, h, d, m, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  K.cbox = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  K.cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 24, open = false) => { const g = new T.CylinderGeometry(rt, rb, h, seg, 1, open); g.translate(0, h / 2, 0); const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  K.shape = pts => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  // extruye un perfil (x,y) a lo largo de z, centrado
  K.extrude = (pts, depth, m, center = true) => { const g = new T.ExtrudeGeometry(K.shape(pts), { depth, bevelEnabled: false }); if (center) g.translate(0, 0, -depth / 2); return new T.Mesh(g, m); };
  K.tube = (pts, r, m, seg, radial = 10) => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg || Math.max(8, pts.length * 6), r, radial, false), m);
  K.line = (pts, color, op = 1, dashed = false) => {
    const g = new T.BufferGeometry().setFromPoints(pts);
    const mat = dashed ? new T.LineDashedMaterial({ color, dashSize: .18, gapSize: .12, transparent: true, opacity: op }) : new T.LineBasicMaterial({ color, transparent: true, opacity: op });
    const l = new T.Line(g, mat); if (dashed) l.computeLineDistances(); return l;
  };
  K.base = (w, d, h = .6, c = 0x0f2b3a) => {
    const grp = new T.Group();
    const b = K.box(w, h, d, M.std(c, { roughness: .95 }), 0, -h, 0);
    const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, h, d)), new T.LineBasicMaterial({ color: L.AQUA, transparent: true, opacity: .25 }));
    e.position.y = -h / 2; grp.add(b, e); return grp;
  };
  K.floorGrid = (w, d, step = 1, y = 0, c = 0x1b4a63, op = .5) => {
    const a = [];
    for (let x = -w / 2; x <= w / 2 + 1e-6; x += step) a.push(x, y, -d / 2, x, y, d / 2);
    for (let z = -d / 2; z <= d / 2 + 1e-6; z += step) a.push(-w / 2, y, z, w / 2, y, z);
    return L.lineSeg(new Float32Array(a), c, op);
  };

  // etiqueta tipo "píldora" siempre visible
  K.tag = (text, o = {}) => {
    const fs = 44, pad = 26, c = document.createElement('canvas'), x = c.getContext('2d');
    x.font = `600 ${fs}px Manrope, sans-serif`;
    const w = Math.ceil(x.measureText(text).width) + pad * 2, h = fs + pad * 1.2;
    c.width = w; c.height = h;
    const y = c.getContext('2d');
    y.fillStyle = o.bg || 'rgba(3,16,28,.82)'; y.strokeStyle = o.border || 'rgba(47,212,208,.8)'; y.lineWidth = 3;
    const r = h / 2; y.beginPath(); y.moveTo(r, 1.5); y.lineTo(w - r, 1.5); y.arc(w - r, r, r - 1.5, -Math.PI / 2, Math.PI / 2); y.lineTo(r, h - 1.5); y.arc(r, r, r - 1.5, Math.PI / 2, -Math.PI / 2); y.fill(); y.stroke();
    y.font = `600 ${fs}px Manrope, sans-serif`; y.fillStyle = o.color || '#c9fbf6'; y.textBaseline = 'middle'; y.fillText(text, pad, h / 2 + 2);
    const t = new T.CanvasTexture(c); t.anisotropy = 4;
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
    const H = o.h || .42; s.scale.set(H * w / h, H, 1); s.center.set(.5, 0); s.renderOrder = 20;
    if (o.pos) s.position.set(...o.pos);
    return s;
  };

  // partículas que recorren una polilínea
  K.flow = (path, o = {}) => {
    const n = o.n || 150, cum = [0];
    for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + path[i].distanceTo(path[i - 1]));
    const tot = cum[cum.length - 1] || 1, u = new Float32Array(n), off = new Float32Array(n * 3), pos = new Float32Array(n * 3);
    const sp = o.spread ?? .12;
    for (let i = 0; i < n; i++) {
      u[i] = Math.random();
      off[i * 3] = (Math.random() - .5) * sp * (o.sx ?? 1); off[i * 3 + 1] = (Math.random() - .5) * sp * (o.sy ?? .4); off[i * 3 + 2] = (Math.random() - .5) * sp * (o.sz ?? 1);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const p = new T.Points(g, new T.PointsMaterial({ color: o.color ?? L.FOAM, size: o.size || .12, map: L.DOT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: o.opacity ?? 1 }));
    const tmp = [0, 0, 0];
    const at = d => {
      let k = 1; while (k < cum.length - 1 && cum[k] < d) k++;
      const a = path[k - 1], b = path[k], f = (d - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1);
      tmp[0] = a.x + (b.x - a.x) * f; tmp[1] = a.y + (b.y - a.y) * f; tmp[2] = a.z + (b.z - a.z) * f;
    };
    p.userData.speed = o.speed || 1.5;
    p.userData.tick = dt => {
      const s = p.userData.speed;
      for (let i = 0; i < n; i++) {
        u[i] += dt * s / tot; if (u[i] > 1) u[i] -= 1;
        at(u[i] * tot); const grow = o.widen ? u[i] * o.widen + 1 : 1;
        pos[i * 3] = tmp[0] + off[i * 3] * grow; pos[i * 3 + 1] = tmp[1] + off[i * 3 + 1]; pos[i * 3 + 2] = tmp[2] + off[i * 3 + 2] * grow;
      }
      g.attributes.position.needsUpdate = true;
    };
    p.userData.tick(0);
    return p;
  };

  // lluvia en trazos
  K.rain = (o = {}) => {
    const n = o.n || 350, w = o.w || 10, d = o.d || 10, top = o.top || 6, floor = o.floor || (() => 0), cx = o.x || 0, cz = o.z || 0;
    const pos = new Float32Array(n * 6), v = new Float32Array(n);
    const spawn = (i, init) => {
      const x = cx + (Math.random() - .5) * w, z = cz + (Math.random() - .5) * d, y = init ? floor(x, z) + Math.random() * (top - floor(x, z)) : top;
      pos.set([x, y, z, x + .03, y + .28, z], i * 6); v[i] = 6 + Math.random() * 4;
    };
    for (let i = 0; i < n; i++) spawn(i, true);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const r = new T.LineSegments(g, new T.LineBasicMaterial({ color: L.FOAM, transparent: true, opacity: o.opacity ?? .55 }));
    r.userData.tick = dt => {
      for (let i = 0; i < n; i++) {
        const dy = v[i] * dt; pos[i * 6 + 1] -= dy; pos[i * 6 + 4] -= dy;
        if (pos[i * 6 + 1] < floor(pos[i * 6], pos[i * 6 + 2])) spawn(i, false);
      }
      g.attributes.position.needsUpdate = true;
    };
    return r;
  };

  // curva como tubo y área extruida (gráficos 3D)
  K.curve = (pts, r, color, op = 1) => K.tube(pts, r, new T.MeshBasicMaterial({ color, transparent: op < 1, opacity: op }), pts.length * 3, 8);
  K.area = (pts2, depth, m, base = 0) => {
    const p = [[pts2[0][0], base], ...pts2, [pts2[pts2.length - 1][0], base]];
    return K.extrude(p, depth, m);
  };
  K.arrow = (from, dir, len, color, head = .25) => {
    const a = new T.ArrowHelper(dir.clone().normalize(), from, len, color, head, head * .6);
    a.traverse(n => { if (n.material) n.material = n.material.clone(); });
    return a;
  };

  // animación por pasos: cada parte aparece/desaparece según el paso
  const easeBack = t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  K.stager = () => {
    const parts = [];
    const mats = o => { const out = []; o.traverse(n => { const m = n.material; if (m) (Array.isArray(m) ? m : [m]).forEach(mm => out.push(mm)); }); return out; };
    const S = {
      add(obj, on, mode = 'fade', opt = {}) {
        mats(obj).forEach(mm => { if (mm.userData.bo === undefined) { mm.userData.bo = mm.opacity; mm.transparent = true; } });
        const p = { obj, on, mode, opt, f: 0, tg: 0, y0: obj.position.y, s0: obj.scale.clone(), mats: mats(obj), dirty: true };
        parts.push(p); S.apply(p); return obj;
      },
      set(s) {
        parts.forEach(p => {
          const on = p.on;
          p.tg = (typeof on === 'function' ? on(s) : Array.isArray(on) ? on.includes(s) : s >= on) ? 1 : 0;
          p.dirty = true;
        });
      },
      apply(p) {
        const f = p.f, o = p.obj;
        o.visible = f > .004;
        if (p.mode === 'grow') { const ax = p.opt.axis || 'y'; o.scale[ax] = p.s0[ax] * Math.max(.001, L.ease(f)); }
        if (p.mode === 'pop') { const k = Math.max(.001, f < 1 ? easeBack(f) : 1); o.scale.set(p.s0.x * k, p.s0.y * k, p.s0.z * k); }
        if (p.mode === 'drop') o.position.y = p.y0 + (1 - L.ease(f)) * (p.opt.h || 3);
        const op = p.mode === 'fade' || p.mode === 'drop' || p.opt.fade ? f : 1;
        p.mats.forEach(mm => mm.opacity = mm.userData.bo * op);
      },
      update(dt) {
        parts.forEach(p => {
          if (!p.dirty) return;
          p.f = L.ap(p.f, p.tg, dt, p.opt.k || 3.2);
          if (Math.abs(p.f - p.tg) < .002) { p.f = p.tg; p.dirty = false; }
          S.apply(p);
        });
      }
    };
    return S;
  };

  // fábrica de escenas: menos código repetido en cada familia
  K.make = (cam, stages, build, o = {}) => {
    const group = new T.Group(), S = K.stager();
    const ctx = {
      group, S,
      add(obj, on, mode, opt, parent) { (parent || group).add(obj); if (on !== undefined && on !== null) S.add(obj, on, mode, opt); return obj; }
    };
    const r = build(ctx) || {};
    return {
      group, cam, stages, can: o.can, autoRotate: o.autoRotate,
      set(s) { S.set(s); r.set && r.set(s); },
      update(t, dt) { S.update(dt); r.update && r.update(t, dt); },
      legend: r.legend, stats: r.stats
    };
  };

  // rampa de colores simple para barras
  K.barColor = t => L.ramp(L.R([[0, '#1f6f8b'], [.5, '#2fd4d0'], [1, '#c9fbf6']]), t);
  L.F = L.F || {};
})();
