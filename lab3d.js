/* =========================================================
   Laboratorio 3D — Alejandra Roldán · Ingeniería hídrica
   Escenas interactivas (Three.js r128) que explican servicios
   ========================================================= */
(function () {
  const host = document.getElementById('lab3dCanvas');
  if (!host) return;
  if (!window.THREE) {
    host.innerHTML = '<p class="lab-fallback">No se pudo cargar el visor 3D. Revisa la conexión a internet y recarga la página.</p>';
    return;
  }
  const T = THREE;
  const AQUA = 0x2fd4d0, FOAM = 0xc9fbf6, SUN = 0xffb454;
  const col = h => new T.Color(h);
  const ap = (a, b, dt, k = 4) => a + (b - a) * (1 - Math.exp(-k * dt));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  /* ---------------- helpers ---------------- */
  function ramp(stops, t) {
    t = clamp(t, 0, 1);
    for (let i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
        return c0.clone().lerp(c1, (t - t0) / (t1 - t0 || 1));
      }
    }
    return stops[stops.length - 1][1].clone();
  }
  const R = arr => arr.map(([t, h]) => [t, col(h)]);
  const HYPSO = R([[0, '#08283a'], [0.45, '#123f4f'], [0.75, '#2a5f66'], [1, '#8fb8b0']]);
  const HYPSO_DARK = R([[0, '#08283a'], [0.5, '#123f4f'], [1, '#2c6a72']]);
  const LIDAR = R([[0, '#1f6fff'], [0.35, '#2fd4d0'], [0.65, '#c9fbf6'], [1, '#ffb454']]);
  const ELEV = R([[0, '#0b3a5c'], [0.35, '#1f7a74'], [0.65, '#c9b97a'], [1, '#f3efe6']]);
  const SLOPE = R([[0, '#2e8b57'], [0.4, '#e8d44d'], [0.7, '#f08a3c'], [1, '#d63a3a']]);

  const DOT = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.__keep = true; return t;
  })();

  function makeGrid(N, size, fn) {
    const H = new Float32Array(N * N), d = size / (N - 1);
    let mn = 1e9, mx = -1e9;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const h = fn(-size / 2 + j * d, -size / 2 + i * d);
      H[i * N + j] = h; if (h < mn) mn = h; if (h > mx) mx = h;
    }
    return { N, size, d, H, mn, mx, x: j => -size / 2 + j * d, z: i => -size / 2 + i * d };
  }
  function sampleH(g, x, z) {
    const fj = clamp((x + g.size / 2) / g.d, 0, g.N - 1.001), fi = clamp((z + g.size / 2) / g.d, 0, g.N - 1.001);
    const j = Math.floor(fj), i = Math.floor(fi), u = fj - j, v = fi - i, N = g.N, H = g.H;
    const a = H[i * N + j], b = H[i * N + j + 1], c = H[(i + 1) * N + j], e = H[(i + 1) * N + j + 1];
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v;
  }
  function terrainGeo(g, vs) {
    const geo = new T.PlaneGeometry(g.size, g.size, g.N - 1, g.N - 1);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, g.H[k] * vs);
    geo.computeVertexNormals();
    geo.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3), 3));
    return geo;
  }
  function paint(geo, fn) {
    const c = geo.attributes.color;
    for (let k = 0; k < c.count; k++) { const q = fn(k); c.setXYZ(k, q.r, q.g, q.b); }
    c.needsUpdate = true;
  }
  function skirt(g, vs, base, color) {
    const { N, H } = g, pos = [];
    const v = k => { const i = (k / N) | 0, j = k % N; return [g.x(j), H[k] * vs, g.z(i)]; };
    const side = ks => {
      for (let t = 0; t < ks.length - 1; t++) {
        const p1 = v(ks[t]), p2 = v(ks[t + 1]);
        pos.push(p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p1[0], base, p1[2],
                 p2[0], p2[1], p2[2], p2[0], base, p2[2], p1[0], base, p1[2]);
      }
    };
    const a = [], b = [], l = [], r = [];
    for (let j = 0; j < N; j++) { a.push(j); b.push((N - 1) * N + j); }
    for (let i = 0; i < N; i++) { l.push(i * N); r.push(i * N + N - 1); }
    [a, b, l, r].forEach(side);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    return new T.Mesh(geo, new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: .9, transparent: true }));
  }
  function contours(g, levels, vs, lift) {
    const { N, H } = g, out = [];
    for (const L of levels) {
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) {
        const a = H[i * N + j], b = H[i * N + j + 1], c = H[(i + 1) * N + j + 1], e = H[(i + 1) * N + j];
        const pts = [];
        const ed = (h1, h2, x1, z1, x2, z2) => {
          if ((h1 < L) !== (h2 < L)) { const t = (L - h1) / (h2 - h1); pts.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]); }
        };
        const X0 = g.x(j), X1 = g.x(j + 1), Z0 = g.z(i), Z1 = g.z(i + 1);
        ed(a, b, X0, Z0, X1, Z0); ed(b, c, X1, Z0, X1, Z1); ed(c, e, X1, Z1, X0, Z1); ed(e, a, X0, Z1, X0, Z0);
        const y = L * vs + lift;
        if (pts.length >= 2) out.push(pts[0][0], y, pts[0][1], pts[1][0], y, pts[1][1]);
        if (pts.length === 4) out.push(pts[2][0], y, pts[2][1], pts[3][0], y, pts[3][1]);
      }
    }
    return new Float32Array(out);
  }
  function lineSeg(arr, color, opacity = 1) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(arr, 3));
    return new T.LineSegments(geo, new T.LineBasicMaterial({ color, transparent: true, opacity }));
  }
  function label(text, color = '#c9fbf6') {
    const c = document.createElement('canvas'); c.width = 640; c.height = 96;
    const x = c.getContext('2d');
    x.font = '600 42px Manrope, sans-serif'; x.fillStyle = color; x.textBaseline = 'middle';
    x.fillText(text, 8, 48);
    const t = new T.CanvasTexture(c);
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    s.center.set(0, .5); s.scale.set(4, .6, 1);
    return s;
  }

  /* Hidrología en malla: relleno de depresiones (priority-flood), D8 y acumulación */
  function hydro(g) {
    const { N } = g, n = N * N, F = Float32Array.from(g.H), done = new Uint8Array(n);
    const hv = [], hi = [];
    const swap = (a, b) => { [hv[a], hv[b]] = [hv[b], hv[a]]; [hi[a], hi[b]] = [hi[b], hi[a]]; };
    const push = (v, i) => { hv.push(v); hi.push(i); let c = hv.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (hv[p] <= hv[c]) break; swap(p, c); c = p; } };
    const pop = () => {
      const i = hi[0], lv = hv.pop(), li = hi.pop();
      if (hv.length) { hv[0] = lv; hi[0] = li; let c = 0;
        for (;;) { const l = 2 * c + 1, r = l + 1; let m = c;
          if (l < hv.length && hv[l] < hv[m]) m = l; if (r < hv.length && hv[r] < hv[m]) m = r;
          if (m === c) break; swap(m, c); c = m; } }
      return i;
    };
    const isEdge = (i, j) => i === 0 || j === 0 || i === N - 1 || j === N - 1;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (isEdge(i, j)) { const k = i * N + j; done[k] = 1; push(F[k], k); }
    const nb = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    while (hv.length) {
      const k = pop(), i = (k / N) | 0, j = k % N;
      for (const [a, b] of nb) {
        const ii = i + a, jj = j + b;
        if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        const q = ii * N + jj; if (done[q]) continue;
        done[q] = 1; F[q] = Math.max(F[q], F[k] + 1e-5); push(F[q], q);
      }
    }
    const down = new Int32Array(n).fill(-1);
    for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) {
      const k = i * N + j; let best = -1, bs = 0;
      for (const [a, b] of nb) { const q = (i + a) * N + j + b, s = (F[k] - F[q]) / Math.hypot(a, b); if (s > bs) { bs = s; best = q; } }
      down[k] = best;
    }
    const ord = Array.from({ length: n }, (_, k) => k).sort((a, b) => F[a] - F[b]);
    const dest = new Int32Array(n), acc = new Float32Array(n).fill(1);
    for (const k of ord) dest[k] = down[k] < 0 ? k : dest[down[k]];
    for (let t = n - 1; t >= 0; t--) { const k = ord[t]; if (down[k] >= 0) acc[down[k]] += acc[k]; }
    return { F, down, acc, dest, nb };
  }

  const riv = z => 1.3 * Math.sin(z * 0.55 + 0.5);
  const valleyFn = (x, z) => {
    const dx = x - riv(z);
    return 1.5 * (1 - Math.exp(-dx * dx / 4.5)) + 0.05 * (z + 5) + 0.22 * Math.sin(x * 1.4 + z * 0.9) * Math.cos(z * 1.3)
      + 0.1 * Math.sin(x * 3.3 - z * 2.1) + 0.04 * Math.sin(x * 7 + z * 6);
  };

  /* =========================================================
     ESCENA 1 · Topografía
     ========================================================= */
  function sceneTopo() {
    const group = new T.Group();
    const g = makeGrid(90, 10, valleyFn), vs = .9, span = g.mx - g.mn;
    const geo = terrainGeo(g, vs);
    paint(geo, k => ramp(HYPSO_DARK, (g.H[k] - g.mn) / span));
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, transparent: true, opacity: 0 });
    const mesh = new T.Mesh(geo, mat); group.add(mesh);
    const sk = skirt(g, vs, -0.8, 0x081b29); sk.material.opacity = 0; group.add(sk);

    // Nube de puntos (ordenada por z para el barrido del escáner)
    const NP = 14000, P = [];
    for (let n = 0; n < NP; n++) {
      const x = Math.random() * 10 - 5, z = Math.random() * 10 - 5, h = sampleH(g, x, z);
      P.push([x, h * vs + (Math.random() - .5) * .04, z, (h - g.mn) / span]);
    }
    P.sort((a, b) => a[2] - b[2]);
    const pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3);
    P.forEach((p, n) => { pp.set([p[0], p[1], p[2]], n * 3); const c = ramp(LIDAR, p[3]); pc.set([c.r, c.g, c.b], n * 3); });
    const pgeo = new T.BufferGeometry();
    pgeo.setAttribute('position', new T.BufferAttribute(pp, 3));
    pgeo.setAttribute('color', new T.BufferAttribute(pc, 3));
    const pts = new T.Points(pgeo, new T.PointsMaterial({ size: .07, vertexColors: true, map: DOT, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    group.add(pts);

    // Dron con lámina láser
    const drone = new T.Group();
    const body = new T.Mesh(new T.BoxGeometry(.5, .12, .5), new T.MeshStandardMaterial({ color: FOAM, roughness: .4 }));
    drone.add(body);
    const rotors = [];
    [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]].forEach(([x, z]) => {
      const arm = new T.Mesh(new T.BoxGeometry(.05, .04, .55), new T.MeshStandardMaterial({ color: 0x8fb3c4 }));
      arm.position.set(x / 2, 0, z / 2); arm.lookAt(0, 0, 0); drone.add(arm);
      const r = new T.Mesh(new T.CylinderGeometry(.2, .2, .015, 20), new T.MeshBasicMaterial({ color: AQUA, transparent: true, opacity: .55 }));
      r.position.set(x, .06, z); drone.add(r); rotors.push(r);
    });
    const sheet = new T.Mesh(new T.PlaneGeometry(10.4, 3.4), new T.MeshBasicMaterial({ color: AQUA, transparent: true, opacity: .12, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    sheet.position.y = -1.75; drone.add(sheet);
    drone.position.y = 3.6; group.add(drone);

    // Curvas de nivel
    const lv = [], lvMaj = [], step = span / 24;
    for (let k = 1; k < 24; k++) (k % 5 === 0 ? lvMaj : lv).push(g.mn + k * step);
    const cMin = lineSeg(contours(g, lv, vs, .02), AQUA, 0), cMaj = lineSeg(contours(g, lvMaj, vs, .025), FOAM, 0);
    group.add(cMin, cMaj);

    // Secciones transversales
    const secs = new T.Group();
    [-3, 0, 3].forEach(z0 => {
      const prof = [], curtain = [];
      for (let x = -5; x <= 5.0001; x += .1) prof.push(new T.Vector3(x, sampleH(g, x, z0) * vs + .04, z0));
      const ln = new T.Line(new T.BufferGeometry().setFromPoints(prof), new T.LineBasicMaterial({ color: SUN, transparent: true, opacity: 0 }));
      for (let t = 0; t < prof.length - 1; t++) {
        const a = prof[t], b = prof[t + 1];
        curtain.push(a.x, a.y, z0, b.x, b.y, z0, a.x, -.8, z0, b.x, b.y, z0, b.x, -.8, z0, a.x, -.8, z0);
      }
      const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(curtain, 3));
      const cm = new T.Mesh(cg, new T.MeshBasicMaterial({ color: SUN, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
      secs.add(ln, cm);
    });
    group.add(secs);

    const tgt = { mesh: 0, pts: 1, cont: 0, sec: 0, drone: 1 }, cur = { ...tgt };
    let scan = 0, hold = 0, stage = 0;
    return {
      group, cam: { pos: [12, 10, 12.5], target: [0, .6, 0] },
      set(s) {
        stage = s;
        tgt.mesh = s >= 1 ? 1 : 0; tgt.pts = s === 0 ? 1 : s === 1 ? .25 : 0;
        tgt.cont = s >= 2 ? 1 : 0; tgt.sec = s >= 3 ? 1 : 0; tgt.drone = s === 0 ? 1 : 0;
        if (s === 0) { scan = 0; hold = 0; } else pgeo.setDrawRange(0, NP);
      },
      update(t, dt) {
        for (const k in tgt) cur[k] = ap(cur[k], tgt[k], dt, 3);
        mat.opacity = cur.mesh; sk.material.opacity = cur.mesh; mesh.visible = sk.visible = cur.mesh > .01;
        pts.material.opacity = cur.pts; pts.visible = cur.pts > .01;
        cMin.material.opacity = cur.cont * .45; cMaj.material.opacity = cur.cont * .95;
        secs.children.forEach((o, i) => { o.material.opacity = cur.sec * (i % 2 ? .13 : 1); });
        secs.visible = cur.sec > .01;
        drone.visible = cur.drone > .02; drone.scale.setScalar(Math.max(.001, cur.drone));
        rotors.forEach(r => r.rotation.y += dt * 30);
        if (stage === 0) {
          if (scan < 1) scan = Math.min(1, scan + dt / 6); else if ((hold += dt) > 1.6) { scan = 0; hold = 0; }
          pgeo.setDrawRange(0, Math.floor(ease(scan) * NP));
          drone.position.z = -5 + 10 * ease(scan); drone.position.y = 3.6 + Math.sin(t * 3) * .05;
          sheet.material.opacity = scan < 1 ? .12 : 0;
        }
      },
      legend: s => s === 0 ? [['#1f6fff', 'Cotas bajas'], ['#2fd4d0', ''], ['#c9fbf6', ''], ['#ffb454', 'Cotas altas']].filter(x => x[1]) :
        s === 2 ? [['#2fd4d0', 'Curva intermedia'], ['#c9fbf6', 'Curva índice (cada 5)']] :
        s === 3 ? [['#ffb454', 'Perfil de sección transversal']] : null
    };
  }

  /* =========================================================
     ESCENA 2 · Cuencas con SIG
     ========================================================= */
  function sceneCuenca() {
    const group = new T.Group();
    const g = makeGrid(96, 10, (x, z) => {
      let h = .075 * x * x + .17 * (5 - z) + .32 * Math.sin(x * .9 + 1) * Math.cos(z * .8) + .16 * Math.sin(x * 2.3 + z * 1.7)
        + .08 * Math.cos(x * 3.7 - z * 2.9) + .05 * Math.sin(x * 6.1 + z * 5.3);
      const e = Math.max(Math.abs(x), Math.abs(z)) / 5, out = Math.exp(-(x * x) / 1.2) * Math.max(0, (z - 3.5) / 1.5);
      return h + Math.pow(e, 8) * 1.4 * (1 - out * .95);
    });
    const vs = .75, N = g.N, H = g.H, span = g.mx - g.mn, hy = hydro(g);
    // salida = borde con mayor acumulación
    let outlet = 0, best = -1;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      if (i && j && i < N - 1 && j < N - 1) continue;
      const k = i * N + j; if (hy.acc[k] > best) { best = hy.acc[k]; outlet = k; }
    }
    // cauce principal: desde la salida aguas arriba siguiendo la mayor acumulación
    const path = [outlet], cum = [0]; let curK = outlet;
    for (let guard = 0; guard < N * 3; guard++) {
      const i = (curK / N) | 0, j = curK % N; let up = -1, ua = 0, ud = 1;
      for (const [a, b] of hy.nb) {
        const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        const q = ii * N + jj; if (hy.down[q] === curK && hy.acc[q] > ua) { ua = hy.acc[q]; up = q; ud = Math.hypot(a, b); }
      }
      if (up < 0) break; cum.push(cum[cum.length - 1] + ud); path.push(up); curK = up;
    }
    // punto de cierre sobre el cauce: la cuenca es todo lo que drena hacia él
    const pIdx = Math.floor(path.length * .38), pour = path[pIdx], lenCells = cum[cum.length - 1] - cum[pIdx];
    const mask = new Uint8Array(N * N), ordA = Array.from({ length: N * N }, (_, k) => k).sort((a, b) => hy.F[a] - hy.F[b]);
    for (const k of ordA) mask[k] = k === pour ? 1 : hy.down[k] < 0 ? 0 : mask[hy.down[k]];
    const VP = new Float32Array(N * N * 3);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = i * N + j; VP.set([g.x(j), H[k] * vs + .05, g.z(i)], k * 3); }

    // terreno con colores base y "dentro de cuenca"
    const geo = terrainGeo(g, vs);
    const B = new Float32Array(N * N * 3), M = new Float32Array(N * N * 3), tint = col(AQUA), dark = col(0x041420);
    for (let k = 0; k < N * N; k++) {
      const c = ramp(HYPSO, (H[k] - g.mn) / span); B.set([c.r, c.g, c.b], k * 3);
      const m = mask[k] ? c.clone().lerp(tint, .3) : c.clone().lerp(dark, .7); M.set([m.r, m.g, m.b], k * 3);
    }
    geo.attributes.color.array.set(B); geo.attributes.color.needsUpdate = true;
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }));
    group.add(mesh, skirt(g, vs, -1, 0x0a1c2a));

    // partículas de escorrentía
    const NPp = 900, pk = new Int32Array(NPp), pt = new Float32Array(NPp), ppos = new Float32Array(NPp * 3);
    const spawn = n => { pk[n] = ((1 + Math.random() * (N - 2)) | 0) * N + ((1 + Math.random() * (N - 2)) | 0); pt[n] = Math.random(); };
    for (let n = 0; n < NPp; n++) spawn(n);
    const pgeo = new T.BufferGeometry(); pgeo.setAttribute('position', new T.BufferAttribute(ppos, 3));
    const parts = new T.Points(pgeo, new T.PointsMaterial({ color: FOAM, size: .18, map: DOT, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    group.add(parts);

    // red de drenaje (umbral de acumulación)
    const thr = N * N * .0035, segs = [];
    for (let k = 0; k < N * N; k++) if (hy.acc[k] >= thr && hy.down[k] >= 0) segs.push(k);
    segs.sort((a, b) => hy.acc[a] - hy.acc[b]);
    const sp = new Float32Array(segs.length * 6), sc = new Float32Array(segs.length * 6), lmax = Math.log(best);
    segs.forEach((k, n) => {
      const q = hy.down[k];
      sp.set([VP[k * 3], VP[k * 3 + 1] + .01, VP[k * 3 + 2], VP[q * 3], VP[q * 3 + 1] + .01, VP[q * 3 + 2]], n * 6);
      const c = col(AQUA).lerp(col(FOAM), Math.log(hy.acc[k]) / lmax);
      sc.set([c.r, c.g, c.b, c.r, c.g, c.b], n * 6);
    });
    const ngeo = new T.BufferGeometry();
    ngeo.setAttribute('position', new T.BufferAttribute(sp, 3)); ngeo.setAttribute('color', new T.BufferAttribute(sc, 3));
    ngeo.setDrawRange(0, 0);
    const net = new T.LineSegments(ngeo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false }));
    group.add(net);

    const cpts = path.slice().reverse().filter((_, n, a) => n % 2 === 0 || n === a.length - 1)
      .map(k => new T.Vector3(VP[k * 3], VP[k * 3 + 1] + .03, VP[k * 3 + 2]));
    const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cpts), cpts.length * 3, .05, 6, false),
      new T.MeshBasicMaterial({ color: FOAM }));
    const tubeCount = tube.geometry.index.count; tube.geometry.setDrawRange(0, 0);
    group.add(tube);

    // divisoria (bordes de la máscara)
    const bp = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const k = i * N + j; if (!mask[k]) continue;
      const edge = i === 0 || j === 0 || i === N - 1 || j === N - 1 || !mask[k - 1] || !mask[k + 1] || !mask[k - N] || !mask[k + N];
      if (edge && (i + j) % 1 === 0) bp.push(VP[k * 3], VP[k * 3 + 1] + .04, VP[k * 3 + 2]);
    }
    const bgeo = new T.BufferGeometry(); bgeo.setAttribute('position', new T.Float32BufferAttribute(bp, 3));
    const divide = new T.Points(bgeo, new T.PointsMaterial({ color: SUN, size: .13, map: DOT, transparent: true, opacity: 0, depthWrite: false }));
    group.add(divide);

    // punto de cierre (salida)
    const om = new T.Group();
    const ring = new T.Mesh(new T.TorusGeometry(.35, .04, 8, 48), new T.MeshBasicMaterial({ color: SUN, transparent: true }));
    ring.rotation.x = Math.PI / 2;
    const beam = new T.Mesh(new T.CylinderGeometry(.04, .04, 3, 8), new T.MeshBasicMaterial({ color: SUN, transparent: true, opacity: .45 }));
    beam.position.y = 1.5; om.add(ring, beam);
    om.position.set(VP[pour * 3], VP[pour * 3 + 1], VP[pour * 3 + 2]); om.visible = false; group.add(om);

    // parámetros morfométricos (escala ilustrativa: 10 u = 12 km; 1 u de altura = 250 m)
    const dkm = 12 / (N - 1), zs = 250;
    let A = 0, per = 0, sl = 0, hmin = 1e9, hmax = -1e9;
    for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) {
      const k = i * N + j; if (!mask[k]) continue; A++;
      hmin = Math.min(hmin, H[k]); hmax = Math.max(hmax, H[k]);
      const sx = (H[k + 1] - H[k - 1]) * zs / (2 * dkm * 1000), sz = (H[k + N] - H[k - N]) * zs / (2 * dkm * 1000);
      sl += Math.hypot(sx, sz);
      [k - 1, k + 1, k - N, k + N].forEach(q => { if (!mask[q]) per++; });
    }
    const area = A * dkm * dkm, P = per * dkm * .9, Lc = lenCells * dkm;
    const stats = [
      ['Área de drenaje', area.toFixed(1) + ' km²'], ['Perímetro', P.toFixed(1) + ' km'],
      ['Cauce principal', Lc.toFixed(1) + ' km'], ['Pendiente media', (sl / A * 100).toFixed(1) + ' %'],
      ['Desnivel', Math.round((hmax - hmin) * zs) + ' m'], ['Coef. de compacidad Kc', (.282 * P / Math.sqrt(area)).toFixed(2)]
    ];

    const tgt = { part: 0, net: 0, mask: 0 }, cur = { ...tgt };
    let lastMask = -1;
    return {
      group, cam: { pos: [12, 11, 14.5], target: [0, .8, 0] },
      set(s) { tgt.part = s === 1 ? 1 : s === 2 ? .35 : s === 3 ? .2 : 0; tgt.net = s >= 2 ? 1 : 0; tgt.mask = s >= 3 ? 1 : 0; },
      update(t, dt) {
        cur.part = ap(cur.part, tgt.part, dt, 3);
        cur.net = tgt.net ? Math.min(1, cur.net + dt / 3) : ap(cur.net, 0, dt, 5);
        cur.mask = ap(cur.mask, tgt.mask, dt, 2.5);
        parts.material.opacity = cur.part; parts.visible = cur.part > .01;
        if (parts.visible) {
          for (let n = 0; n < NPp; n++) {
            pt[n] += dt * 7;
            while (pt[n] >= 1) { pt[n] -= 1; const nx = hy.down[pk[n]]; if (nx < 0 || Math.random() < .004) spawn(n); else pk[n] = nx; }
            const a = pk[n], b = hy.down[a] < 0 ? a : hy.down[a], f = pt[n];
            ppos[n * 3] = VP[a * 3] + (VP[b * 3] - VP[a * 3]) * f;
            ppos[n * 3 + 1] = VP[a * 3 + 1] + (VP[b * 3 + 1] - VP[a * 3 + 1]) * f + .03;
            ppos[n * 3 + 2] = VP[a * 3 + 2] + (VP[b * 3 + 2] - VP[a * 3 + 2]) * f;
          }
          pgeo.attributes.position.needsUpdate = true;
        }
        ngeo.setDrawRange(0, Math.floor(ease(cur.net) * segs.length) * 2);
        tube.geometry.setDrawRange(0, Math.floor(clamp((cur.net - .35) / .65, 0, 1) * tubeCount / 3) * 3);
        if (Math.abs(cur.mask - lastMask) > .002) {
          const c = geo.attributes.color.array, m = cur.mask;
          for (let q = 0; q < c.length; q++) c[q] = B[q] + (M[q] - B[q]) * m;
          geo.attributes.color.needsUpdate = true; lastMask = cur.mask;
        }
        divide.material.opacity = cur.mask; divide.visible = cur.mask > .01;
        om.visible = cur.mask > .05; const pulse = 1 + Math.sin(t * 4) * .15;
        ring.scale.setScalar(pulse * cur.mask); beam.material.opacity = .45 * cur.mask; ring.material.opacity = cur.mask;
      },
      legend: s => s === 1 ? [['#c9fbf6', 'Gota siguiendo la pendiente (D8)']] :
        s === 2 ? [['#2fd4d0', 'Drenaje menor'], ['#c9fbf6', 'Cauce principal']] :
        s === 3 ? [['#ffb454', 'Divisoria de aguas y punto de cierre'], ['#2fd4d0', 'Área de la cuenca']] : null,
      stats: s => s === 3 ? stats : null
    };
  }

  /* =========================================================
     ESCENA 3 · Mapas temáticos
     ========================================================= */
  function sceneMapas() {
    const group = new T.Group();
    const g = makeGrid(70, 10, valleyFn), vs = .45, N = g.N, H = g.H, span = g.mx - g.mn;
    const S = new Float32Array(N * N); let smax = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const k = i * N + j, l = j ? k - 1 : k, r = j < N - 1 ? k + 1 : k, u = i ? k - N : k, d = i < N - 1 ? k + N : k;
      S[k] = Math.hypot(H[r] - H[l], H[d] - H[u]) / g.d; smax = Math.max(smax, S[k]);
    }
    const land = k => {
      const i = (k / N) | 0, j = k % N, x = g.x(j), z = g.z(i);
      if (Math.abs(x - riv(z)) < .32) return col('#2fa8d8');
      const n2 = Math.sin(x * 1.1 + z * .7) * Math.cos(z * 1.3 - x * .5) + .4 * Math.sin(x * 2.7 + 1) * Math.sin(z * 2.2);
      if (n2 > .8 && S[k] / smax < .45) return col('#aab4bd');
      if (n2 > .05) return col('#1f5e3a');
      if (n2 < -.55) return col('#d6c26a');
      return col('#8fbf5a');
    };
    const hazard = k => {
      const i = (k / N) | 0, j = k % N, z = g.z(i), rel = H[k] - valleyFn(riv(z), z);
      return rel < .12 ? col('#e5484d') : rel < .3 ? col('#f5a524') : rel < .55 ? col('#f7e36b') : col('#16384c');
    };
    const defs = [
      ['ELEVACIÓN', k => ramp(ELEV, (H[k] - g.mn) / span)],
      ['PENDIENTES', k => ramp(SLOPE, Math.pow(S[k] / smax, .8))],
      ['USO DEL SUELO', land],
      ['AMENAZA POR INUNDACIÓN', hazard]
    ];
    const base = g.mn * vs - .06, gap = 1.55, stackY = i => i * gap - 2.3;
    const layers = defs.map(([name, fn], i) => {
      const lg = new T.Group();
      const geo = terrainGeo(g, vs); paint(geo, fn);
      const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, transparent: true }));
      const plate = new T.Mesh(new T.PlaneGeometry(10.3, 10.3), new T.MeshBasicMaterial({ color: 0x0a2235, transparent: true, opacity: .7, side: T.DoubleSide }));
      plate.rotation.x = -Math.PI / 2; plate.position.y = base;
      const edges = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(10.3, 10.3)), new T.LineBasicMaterial({ color: AQUA, transparent: true }));
      edges.rotation.x = -Math.PI / 2; edges.position.y = base;
      const lab = label(String(i + 1).padStart(2, '0') + '  ' + name); lab.position.set(5.5, base + .1, -5);
      lg.add(mesh, plate, edges, lab);
      lg.position.y = stackY(i);
      group.add(lg);
      return { lg, mesh, plate, edges, lab, y: stackY(i), op: 1 };
    });
    let focus = -1;
    return {
      group, cam: { pos: [15, 9.5, 15.5], target: [0, .1, 0] },
      set(s) { focus = s - 1; },
      update(t, dt) {
        layers.forEach((L, i) => {
          const ty = focus < 0 ? stackY(i) : i === focus ? .2 : stackY(i) + (i < focus ? -2.6 : 2.6);
          const to = focus < 0 || i === focus ? 1 : .07;
          L.y = ap(L.y, ty, dt, 3.5); L.op = ap(L.op, to, dt, 4);
          L.lg.position.y = L.y + (focus < 0 ? Math.sin(t * 1.2 + i) * .06 : 0);
          L.mesh.material.opacity = L.op; L.plate.material.opacity = .7 * L.op;
          L.edges.material.opacity = .8 * L.op; L.lab.material.opacity = L.op;
          L.lg.visible = L.op > .02;
        });
      },
      legend: s => [null,
        [['#0b3a5c', 'Zonas bajas'], ['#c9b97a', 'Ladera'], ['#f3efe6', 'Divisoria / cimas']],
        [['#2e8b57', '0–7 % plana'], ['#e8d44d', '7–25 % moderada'], ['#f08a3c', '25–50 % fuerte'], ['#d63a3a', '> 50 % escarpada']],
        [['#1f5e3a', 'Bosque'], ['#8fbf5a', 'Pastos'], ['#d6c26a', 'Cultivos'], ['#aab4bd', 'Zona urbana'], ['#2fa8d8', 'Cuerpo de agua']],
        [['#e5484d', 'Amenaza alta'], ['#f5a524', 'Amenaza media'], ['#f7e36b', 'Amenaza baja']]][s] || null
    };
  }

  /* =========================================================
     ESCENA 4 · Informes técnicos
     ========================================================= */
  function drawPage(idx) {
    const W = 600, Hh = 848, c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const x = c.getContext('2d');
    const ink = '#06213a', teal = '#1aa7a3', grey = '#c9d5dc';
    x.fillStyle = '#f6f9fb'; x.fillRect(0, 0, W, Hh);
    const bar = (y, w, h = 9, color = grey) => { x.fillStyle = color; x.beginPath(); x.roundRect ? x.roundRect(50, y, w, h, 4) : x.rect(50, y, w, h); x.fill(); };
    const text = (s, px, y, w = 600, color = ink, font = 'Manrope') => { x.fillStyle = color; x.font = `${w} ${px}px ${font}, sans-serif`; x.fillText(s, 50, y); };
    const header = title => {
      x.fillStyle = ink; x.fillRect(0, 0, W, 64);
      x.fillStyle = '#2fd4d0'; x.font = '600 15px Manrope, sans-serif'; x.fillText('ESTUDIO HIDROLÓGICO E HIDRÁULICO', 50, 39);
      x.fillStyle = '#8fb3c4'; x.textAlign = 'right'; x.fillText('A. ROLDÁN', W - 50, 39); x.textAlign = 'left';
      text(title, 28, 122, 600, ink, 'Fraunces');
      x.fillStyle = teal; x.fillRect(50, 138, 60, 4);
      x.fillStyle = '#8fb3c4'; x.font = '500 14px Manrope'; x.textAlign = 'center'; x.fillText(String(idx + 1), W / 2, Hh - 30); x.textAlign = 'left';
    };
    if (idx === 0) {
      x.fillStyle = ink; x.fillRect(0, 0, W, Hh);
      const gr = x.createLinearGradient(0, 500, 0, Hh); gr.addColorStop(0, 'rgba(47,212,208,0)'); gr.addColorStop(1, 'rgba(47,212,208,.35)');
      for (let w = 0; w < 4; w++) {
        x.beginPath(); x.moveTo(0, 620 + w * 50);
        for (let px = 0; px <= W; px += 10) x.lineTo(px, 620 + w * 50 + Math.sin(px / 60 + w) * 14);
        x.lineTo(W, Hh); x.lineTo(0, Hh); x.closePath(); x.fillStyle = `rgba(47,212,208,${.08 + w * .05})`; x.fill();
      }
      x.fillStyle = '#2fd4d0'; x.beginPath(); x.moveTo(80, 120); x.bezierCurveTo(80, 120, 50, 160, 50, 178); x.arc(80, 178, 30, Math.PI, 0, true); x.bezierCurveTo(110, 160, 80, 120, 80, 120); x.fill();
      x.fillStyle = '#2fd4d0'; x.font = '600 16px Manrope'; x.fillText('INFORME TÉCNICO', 50, 290);
      x.fillStyle = '#e8f4f8'; x.font = '400 46px Fraunces, serif';
      ['Estudio hidrológico', 'e hidráulico', 'de la cuenca'].forEach((s, i) => x.fillText(s, 50, 350 + i * 56));
      x.fillStyle = '#8fb3c4'; x.font = '500 18px Manrope'; x.fillText('Ingeniería hídrica · Alejandra Roldán', 50, 540);
      x.fillText('Versión 1.0', 50, 568);
      return c;
    }
    if (idx === 1) {
      header('2. Análisis de frecuencias');
      [180, 200, 220].forEach((y, i) => bar(y, [480, 440, 300][i]));
      text('Q = C · i · A / 3.6', 22, 285, 400, teal, 'Fraunces');
      x.fillStyle = ink; x.fillRect(50, 320, 500, 42);
      x.fillStyle = '#e8f4f8'; x.font = '600 16px Manrope'; x.fillText('Tr (años)', 70, 347); x.fillText('Q máx (m³/s)', 300, 347);
      [[2.33, 18.4], [5, 27.9], [10, 35.6], [25, 45.2], [50, 52.8], [100, 60.1]].forEach(([tr, q], i) => {
        x.fillStyle = i % 2 ? '#eaf1f4' : '#f6f9fb'; x.fillRect(50, 362 + i * 40, 500, 40);
        x.fillStyle = ink; x.font = '500 16px Manrope'; x.fillText(String(tr), 70, 388 + i * 40); x.fillText(q.toFixed(1), 300, 388 + i * 40);
      });
      [640, 660, 680, 700].forEach((y, i) => bar(y, [500, 470, 490, 260][i]));
      return c;
    }
    if (idx === 2) {
      header('3. Hidrogramas de creciente');
      const ox = 80, oy = 470, w = 460, h = 280;
      x.strokeStyle = '#9fb3bf'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ox, oy - h); x.lineTo(ox, oy); x.lineTo(ox + w, oy); x.stroke();
      for (let k = 1; k < 5; k++) { x.strokeStyle = '#e1e9ee'; x.beginPath(); x.moveTo(ox, oy - k * h / 5); x.lineTo(ox + w, oy - k * h / 5); x.stroke(); }
      [['#1aa7a3', .55], ['#f5a524', .78], ['#e5484d', 1]].forEach(([color, qp]) => {
        x.strokeStyle = color; x.lineWidth = 3; x.beginPath();
        for (let t = 0; t <= 1.0001; t += .01) { const tt = t * 5, q = qp * Math.pow(tt * Math.exp(1 - tt), 3.7); const px = ox + t * w, py = oy - q * h * .92; t ? x.lineTo(px, py) : x.moveTo(px, py); }
        x.stroke();
      });
      x.fillStyle = '#5b7685'; x.font = 'italic 15px Manrope'; x.fillText('Figura 3.1 · Hidrogramas para Tr 10, 50 y 100 años', 50, 510);
      // sección transversal
      const sy = 640; x.fillStyle = '#d9e4ea'; x.beginPath(); x.moveTo(60, sy - 60); x.lineTo(200, sy - 50); x.lineTo(260, sy + 50); x.lineTo(340, sy + 55); x.lineTo(400, sy - 40); x.lineTo(540, sy - 70); x.lineTo(540, sy + 110); x.lineTo(60, sy + 110); x.fill();
      x.fillStyle = 'rgba(47,212,208,.55)'; x.beginPath(); x.moveTo(222, sy); x.lineTo(260, sy + 50); x.lineTo(340, sy + 55); x.lineTo(378, sy); x.fill();
      x.strokeStyle = '#1aa7a3'; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(200, sy); x.lineTo(400, sy); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#5b7685'; x.fillText('Figura 3.2 · Sección hidráulica y lámina de agua', 50, sy + 150);
      return c;
    }
    if (idx === 3) {
      header('Plano 1 · Cuenca y drenaje');
      x.strokeStyle = ink; x.lineWidth = 2; x.strokeRect(50, 170, 500, 470);
      x.fillStyle = 'rgba(47,212,208,.12)'; x.beginPath();
      x.moveTo(300, 600); x.bezierCurveTo(130, 560, 90, 300, 210, 220); x.bezierCurveTo(300, 170, 470, 230, 480, 360); x.bezierCurveTo(490, 480, 400, 560, 300, 600); x.fill();
      x.strokeStyle = '#ffb454'; x.setLineDash([8, 6]); x.stroke(); x.setLineDash([]);
      x.strokeStyle = '#1aa7a3';
      const branch = (px, py, ang, len, wd) => {
        if (len < 14) return; const nx = px + Math.cos(ang) * len, ny = py + Math.sin(ang) * len;
        x.lineWidth = wd; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
        branch(nx, ny, ang - .45 + Math.sin(len) * .1, len * .72, wd * .7); branch(nx, ny, ang + .42, len * .66, wd * .65);
      };
      branch(300, 600, -Math.PI / 2, 95, 4);
      x.fillStyle = ink; x.beginPath(); x.moveTo(510, 190); x.lineTo(500, 225); x.lineTo(520, 225); x.fill(); x.font = '700 14px Manrope'; x.fillText('N', 504, 245);
      x.fillRect(70, 610, 60, 6); x.fillStyle = '#fff'; x.fillRect(100, 610, 30, 6); x.fillStyle = ink; x.font = '12px Manrope'; x.fillText('0      2 km', 70, 632);
      x.strokeRect(50, 660, 500, 120); x.beginPath(); x.moveTo(330, 660); x.lineTo(330, 780); x.stroke();
      x.font = '600 15px Manrope'; x.fillText('PLANO HIDROLÓGICO GENERAL', 66, 695);
      x.font = '13px Manrope'; x.fillStyle = '#5b7685'; x.fillText('Escala gráfica · Coordenadas planas', 66, 720); x.fillText('Elaboró: Ing. Alejandra Roldán', 66, 745);
      x.fillStyle = ink; x.font = '600 32px Fraunces'; x.fillText('H-01', 380, 735);
      return c;
    }
    header('5. Conclusiones');
    [210, 300, 390, 480].forEach((y, i) => {
      x.fillStyle = '#1aa7a3'; x.beginPath(); x.arc(64, y, 13, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(57, y); x.lineTo(62, y + 6); x.lineTo(71, y - 6); x.stroke();
      x.fillStyle = grey; x.fillRect(92, y - 14, [420, 380, 440, 360][i], 9); x.fillRect(92, y + 4, [300, 340, 250, 310][i], 9);
    });
    x.fillStyle = '#eaf6f6'; x.fillRect(50, 560, 500, 110); x.fillStyle = '#1aa7a3'; x.fillRect(50, 560, 5, 110);
    text('Recomendación', 18, 598, 700, ink); bar(615, 440, 9, '#b9dcdc'); bar(633, 380, 9, '#b9dcdc');
    x.strokeStyle = ink; x.lineWidth = 1.5; x.beginPath(); x.moveTo(330, 760); x.lineTo(550, 760); x.stroke();
    x.fillStyle = ink; x.font = 'italic 26px Fraunces'; x.fillText('A. Roldán', 360, 748);
    x.font = '13px Manrope'; x.fillStyle = '#5b7685'; x.fillText('Alejandra Roldán · Ingeniería Civil', 330, 782);
    return c;
  }
  function sceneInformes() {
    const group = new T.Group();
    const edge = new T.MeshStandardMaterial({ color: 0xdfe8ee });
    const pages = [0, 1, 2, 3, 4].map(i => {
      const tex = new T.CanvasTexture(drawPage(i)); tex.anisotropy = 8;
      const front = new T.MeshStandardMaterial({ map: tex, roughness: .75 });
      const back = new T.MeshStandardMaterial({ color: 0xcfdbe2, roughness: .9 });
      const m = new T.Mesh(new T.BoxGeometry(2.4, 3.39, .025), [edge, edge, edge, edge, front, back]);
      m.userData.s = { x: 0, y: 0, z: -i * .05, r: 0 }; group.add(m); return m;
    });
    const grid = new T.GridHelper(24, 24, AQUA, 0x0b3a5c);
    grid.position.y = -2.3; grid.material.transparent = true; grid.material.opacity = .25; group.add(grid);
    let focus = 0;
    return {
      group, cam: { pos: [0, .6, 9.6], target: [0, 0, 0] }, autoRotate: false,
      set(s) { focus = s; },
      update(t, dt) {
        pages.forEach((m, j) => {
          const o = j - focus, a = Math.abs(o), s = m.userData.s;
          s.x = ap(s.x, o * 1.55, dt, 4); s.z = ap(s.z, o === 0 ? .9 : -a * .9, dt, 4);
          s.r = ap(s.r, -o * .38, dt, 4); s.y = ap(s.y, o === 0 ? .15 : -a * .12, dt, 4);
          m.position.set(s.x, s.y + Math.sin(t * 1.3 + j) * .04, s.z);
          m.rotation.set(Math.sin(t * .9 + j) * .02, s.r, 0);
          const sc = ap(m.scale.x, o === 0 ? 1.12 : 1, dt, 4); m.scale.setScalar(sc);
        });
      }
    };
  }

  /* =========================================================
     ESCENA 5 · Presupuestos
     ========================================================= */
  function scenePresupuesto() {
    const group = new T.Group(), L = 11;
    const shapeOf = pts => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
    const extr = (pts, depth = L) => new T.ExtrudeGeometry(shapeOf(pts), { depth, bevelEnabled: false });
    const rig = new T.Group(); rig.position.z = -L / 2; group.add(rig);

    // terreno con zanja
    const ground = new T.Mesh(extr([[-4.5, -1.6], [4.5, -1.6], [4.5, 0], [1.5, 0], [.6, -.9], [-.6, -.9], [-1.5, 0], [-4.5, 0]]),
      new T.MeshStandardMaterial({ color: 0x173a4a, roughness: .95 }));
    const gEdges = new T.LineSegments(new T.EdgesGeometry(ground.geometry), new T.LineBasicMaterial({ color: AQUA, transparent: true, opacity: .25 }));
    rig.add(ground, gEdges);
    // estacas de replanteo
    const stakes = new T.Group();
    for (let z = .5; z < L; z += 1.5) [-1.7, 1.7].forEach(x => {
      const st = new T.Mesh(new T.CylinderGeometry(.03, .03, .45, 6), new T.MeshBasicMaterial({ color: SUN }));
      st.position.set(x, .22, z); stakes.add(st);
    });
    rig.add(stakes);
    // volumen de excavación
    const excG = new T.Group();
    const exc = new T.Mesh(extr([[-1.5, 0], [-.6, -.9], [.6, -.9], [1.5, 0]]), new T.MeshStandardMaterial({ color: SUN, transparent: true, opacity: .2, roughness: .6 }));
    const excE = new T.LineSegments(new T.EdgesGeometry(exc.geometry), new T.LineBasicMaterial({ color: SUN, transparent: true }));
    excG.add(exc, excE); rig.add(excG);
    // revestimiento en concreto
    const lining = new T.Mesh(extr([[-1.5, 0], [-.6, -.9], [.6, -.9], [1.5, 0], [1.29, 0], [.54, -.75], [-.54, -.75], [-1.29, 0]]),
      new T.MeshStandardMaterial({ color: 0xd3dde2, roughness: .7, transparent: true }));
    lining.scale.z = .001; rig.add(lining);
    // acero de refuerzo
    const mid = [[-1.395, 0], [-.57, -.825], [.57, -.825], [1.395, 0]];
    const polyAt = (poly, s) => {
      const lens = []; let tot = 0;
      for (let i = 0; i < poly.length - 1; i++) { const l = Math.hypot(poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]); lens.push(l); tot += l; }
      let d = s * tot;
      for (let i = 0; i < lens.length; i++) { if (d <= lens[i] || i === lens.length - 1) { const f = d / lens[i]; return [poly[i][0] + (poly[i + 1][0] - poly[i][0]) * f, poly[i][1] + (poly[i + 1][1] - poly[i][1]) * f]; } d -= lens[i]; }
    };
    const rb = [];
    for (let k = 0; k <= 10; k++) { const [x, y] = polyAt(mid, k / 10); rb.push(x, y, .05, x, y, L - .05); }
    for (let z = .2; z < L; z += .35) for (let i = 0; i < 3; i++) rb.push(mid[i][0], mid[i][1], z, mid[i + 1][0], mid[i + 1][1], z);
    const rebar = lineSeg(new Float32Array(rb), FOAM, 0); rebar.material.depthTest = false; rebar.renderOrder = 5; rig.add(rebar);
    // enrocado en la descarga
    const inner = [[-1.29, 0], [-.54, -.75], [.54, -.75], [1.29, 0]];
    const rocks = [];
    for (let n = 0; n < 90; n++) {
      const r = .1 + Math.random() * .12, [x, y] = polyAt(inner, Math.random()), z = L - .2 - Math.random() * 2.2;
      const g2 = Math.random() * .25 + .45;
      const rock = new T.Mesh(new T.DodecahedronGeometry(r, 0), new T.MeshStandardMaterial({ color: new T.Color(g2, g2 * 1.02, g2 * 1.05), roughness: 1, flatShading: true }));
      rock.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      rock.userData = { rest: y + r * .5, delay: Math.random() * .9 }; rock.position.set(x, y + 4, z); rock.visible = false;
      rig.add(rock); rocks.push(rock);
    }
    // agua
    const water = new T.Mesh(extr([[-.54, -.75], [.54, -.75], [.99, -.3], [-.99, -.3]]),
      new T.MeshStandardMaterial({ color: AQUA, transparent: true, opacity: 0, roughness: .1, metalness: .2, emissive: 0x0b3a5c }));
    rig.add(water);

    // cantidades (tramo ilustrativo de 100 m)
    const Lr = 100, aExc = (1.2 + 3.0) / 2 * .9, aIn = (1.08 + 2.58) / 2 * .75, vCon = (aExc - aIn) * Lr;
    const qty = [
      ['Excavación', 'm³', (aExc * Lr).toFixed(1)],
      ['Concreto 21 MPa', 'm³', vCon.toFixed(1)],
      ['Acero de refuerzo', 'kg', Math.round(vCon * 90).toLocaleString('es-CO')],
      ['Enrocado de protección', 'm³', (6 * 4 * .6).toFixed(1)]
    ];
    const tgt = { exc: 1, excHi: 0, lin: 0, linOp: 1, reb: 0, water: 0, stakes: 1 }, cur = { ...tgt };
    let stage = 0, rockT = 0;
    return {
      group, cam: { pos: [9.5, 7, 11], target: [0, -.4, 0] },
      set(s) {
        stage = s;
        tgt.exc = s <= 1 ? 1 : 0; tgt.excHi = s === 1 ? 1 : 0; tgt.lin = s >= 2 ? 1 : 0;
        tgt.linOp = s === 3 ? .3 : 1; tgt.reb = s === 3 ? 1 : 0; tgt.water = s >= 5 ? 1 : 0; tgt.stakes = s <= 1 ? 1 : 0;
        if (s < 4) rockT = 0;
      },
      update(t, dt) {
        for (const k in tgt) cur[k] = ap(cur[k], tgt[k], dt, 3);
        excG.position.y = (1 - cur.exc) * 2.8;
        exc.material.opacity = cur.exc * (.18 + cur.excHi * (.3 + Math.sin(t * 4) * .1));
        excE.material.opacity = cur.exc; excG.visible = cur.exc > .01;
        lining.scale.z = Math.max(.001, cur.lin); lining.visible = cur.lin > .002; lining.material.opacity = cur.linOp;
        rebar.material.opacity = cur.reb; rebar.visible = cur.reb > .01;
        stakes.visible = cur.stakes > .05; stakes.scale.y = Math.max(.01, cur.stakes);
        water.material.opacity = cur.water * .6; water.visible = cur.water > .01;
        water.position.y = Math.sin(t * 2) * .01;
        if (stage >= 4) rockT += dt;
        rocks.forEach(r => {
          const p = ease((rockT - r.userData.delay) / .7);
          r.visible = stage >= 4 && rockT > r.userData.delay;
          r.position.y = r.userData.rest + (1 - p) * 4;
        });
      },
      stats: s => ({ table: qty, hi: [-1, 0, 1, 2, 3, 9][s] })
    };
  }

  /* =========================================================
     Catálogo de escenas
     ========================================================= */
  const SCENES = [
    {
      title: 'Procesamiento de información topográfica', make: sceneTopo,
      desc: 'Convierto levantamientos con dron, LiDAR o estación total en un terreno digital listo para modelar y diseñar.',
      can: ['Depurar y clasificar nubes de puntos', 'Generar modelos digitales de terreno (MDT)', 'Trazar curvas de nivel a la escala del proyecto', 'Extraer perfiles y secciones transversales para la modelación hidráulica'],
      stages: [
        ['Levantamiento', 'El dron barre el terreno y registra miles de puntos con coordenadas y cota: la nube de puntos.'],
        ['Modelo de terreno', 'Los puntos se depuran y se triangulan para formar un modelo digital de terreno continuo.'],
        ['Curvas de nivel', 'Del modelo salen las curvas de nivel: intermedias y curvas índice cada cinco intervalos.'],
        ['Secciones', 'Cortes transversales del cauce que alimentan los modelos hidráulicos 1D y 2D.']]
    },
    {
      title: 'Delimitación y caracterización de cuencas con SIG', make: sceneCuenca, star: true,
      desc: 'A partir del modelo de elevación, el SIG sigue el camino que tomaría cada gota de lluvia y dibuja la cuenca completa con sus parámetros.',
      can: ['Delimitar la cuenca y su divisoria de aguas', 'Calcular dirección y acumulación de flujo', 'Extraer la red de drenaje y el cauce principal', 'Obtener parámetros morfométricos: área, perímetro, pendiente, forma'],
      stages: [
        ['Modelo de elevación', 'Todo empieza con un modelo digital de elevación: cada celda conoce su altura.'],
        ['Dirección de flujo', 'Cada gota se mueve a la celda vecina más baja (método D8). Así se descubre por dónde escurre el agua.'],
        ['Red de drenaje', 'Donde se acumula el flujo de muchas celdas nace un cauce. Aparece la red de drenaje y el cauce principal.'],
        ['Cuenca y parámetros', 'Todas las celdas que drenan al mismo punto de cierre forman la cuenca. De ella se calculan sus parámetros.']]
    },
    {
      title: 'Mapas temáticos hidrológicos e hidráulicos', make: sceneMapas,
      desc: 'Cada capa cuenta una parte de la historia del territorio. Superpuestas, explican cómo y por dónde se mueve el agua.',
      can: ['Mapas de elevación y pendientes', 'Cobertura y uso del suelo', 'Zonificación de amenaza por inundación', 'Cartografía lista para estudios y licenciamiento'],
      stages: [
        ['Capas superpuestas', 'Un SIG organiza la información en capas que comparten el mismo terreno y las mismas coordenadas.'],
        ['Elevación', 'El mapa hipsométrico muestra dónde están las partes altas y bajas de la zona de estudio.'],
        ['Pendientes', 'La pendiente controla la velocidad del agua, la erosión y la estabilidad de las laderas.'],
        ['Uso del suelo', 'La cobertura define cuánta lluvia se infiltra y cuánta escurre (coeficientes y números de curva).'],
        ['Amenaza por inundación', 'Cruzando hidrología e hidráulica se zonifica la amenaza alta, media y baja cerca del cauce.']]
    },
    {
      title: 'Elaboración de informes técnicos', make: sceneInformes,
      desc: 'Todo el análisis, organizado en un documento claro que se puede revisar, aprobar y construir.',
      can: ['Memorias de cálculo trazables', 'Figuras, tablas y planos integrados', 'Conclusiones y recomendaciones accionables', 'Documentos para entidades y autoridades ambientales'],
      stages: [
        ['Portada', 'Identificación del proyecto, alcance y versión del documento.'],
        ['Memoria de cálculo', 'Metodología, ecuaciones y resultados en tablas, por ejemplo caudales máximos por periodo de retorno.'],
        ['Figuras', 'Hidrogramas, curvas y secciones que hacen legibles los resultados.'],
        ['Planos', 'Planos con rótulo, escala y norte, listos para revisión y obra.'],
        ['Conclusiones', 'Hallazgos claros y recomendaciones concretas, con firma responsable.']]
    },
    {
      title: 'Presupuestos de obras hidráulicas', make: scenePresupuesto,
      desc: 'Del diseño al costo: cada metro cúbico se mide directamente sobre el modelo de la obra.',
      can: ['Cuantificación de cantidades de obra por actividad', 'Análisis de precios unitarios (APU)', 'Presupuesto por capítulos y cronograma', 'Comparación económica de alternativas'],
      stages: [
        ['Trazado', 'Tramo de 100 m de canal trapezoidal: base 1.2 m, profundidad 0.9 m y taludes 1:1.'],
        ['Excavación', 'Se mide el volumen de suelo a retirar con la sección y la longitud del tramo.'],
        ['Concreto', 'El revestimiento de 15 cm se cuantifica como la diferencia entre las secciones exterior e interior.'],
        ['Acero', 'El refuerzo se estima por cuantía (kg de acero por m³ de concreto) o por despiece.'],
        ['Enrocado', 'Protección en la descarga para disipar energía y evitar socavación.'],
        ['Presupuesto', 'Cantidades × precios unitarios (APU) = presupuesto por capítulos, listo para contratar.']]
    }
  ];

  /* =========================================================
     Motor
     ========================================================= */
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  const scene = new T.Scene();
  scene.fog = new T.Fog(0x03101c, 22, 44);
  const camera = new T.PerspectiveCamera(38, 1, .1, 120);
  camera.position.set(12, 9, 12);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: .08, enablePan: false, minDistance: 5, maxDistance: 32, maxPolarAngle: Math.PI * .49, autoRotateSpeed: .55 });
  scene.add(new T.HemisphereLight(0xc9fbf6, 0x03101c, .6));
  const sun = new T.DirectionalLight(0xffffff, .85); sun.position.set(6, 10, 5); scene.add(sun);
  const rim = new T.PointLight(AQUA, .8, 30); rim.position.set(-8, 4, -6); scene.add(rim);
  const root = new T.Group(); scene.add(root);

  const $ = id => document.getElementById(id);
  const listEl = $('labList'), stepsEl = $('labSteps');
  let cur = null, idx = -1, stage = 0, auto = true, autoT = 0, tween = null;
  const STAGE_TIME = 6.5;

  SCENES.forEach((S, i) => {
    const b = document.createElement('button');
    b.className = 'lab-tab'; b.type = 'button';
    b.innerHTML = `<span class="k">${String(i + 1).padStart(2, '0')}</span><span>${S.title}</span>${S.star ? '<i>Destacado</i>' : ''}`;
    b.onclick = () => open(i);
    listEl.appendChild(b);
  });

  function dispose(o) {
    o.traverse(n => {
      if (n.geometry) n.geometry.dispose();
      const m = n.material; if (!m) return;
      (Array.isArray(m) ? m : [m]).forEach(mm => { if (mm.map && !mm.map.__keep) mm.map.dispose(); mm.dispose(); });
    });
  }

  function open(i) {
    if (i === idx) return;
    idx = i;
    if (cur) { root.remove(cur.group); dispose(cur.group); }
    const S = SCENES[i];
    cur = S.make(); root.add(cur.group);
    controls.autoRotate = cur.autoRotate !== false;
    tween = { t: 0, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: new T.Vector3(...cur.cam.pos), toT: new T.Vector3(...cur.cam.target) };
    [...listEl.children].forEach((b, k) => b.classList.toggle('active', k === i));
    $('labNum').textContent = 'Servicio ' + String(i + 1).padStart(2, '0') + ' de ' + SCENES.length;
    $('labTitle').textContent = S.title;
    $('labDesc').textContent = S.desc;
    $('labCan').innerHTML = S.can.map(c => `<li>${c}</li>`).join('');
    stepsEl.innerHTML = '';
    S.stages.forEach(([name], k) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lab-step';
      b.innerHTML = `<span>${k + 1}</span>${name}<i></i>`;
      b.onclick = () => { setAuto(false); setStage(k); };
      stepsEl.appendChild(b);
    });
    autoT = 0; setStage(0);
  }

  function setStage(s) {
    stage = s; autoT = 0;
    cur.set(s);
    const S = SCENES[idx];
    [...stepsEl.children].forEach((b, k) => { b.classList.toggle('active', k === s); b.classList.toggle('done', k < s); b.querySelector('i').style.width = '0'; });
    const cap = $('labCaption'); cap.classList.remove('show'); void cap.offsetWidth;
    cap.innerHTML = `<b>${S.stages[s][0]}</b>${S.stages[s][1]}`; cap.classList.add('show');
    const lg = cur.legend ? cur.legend(s) : null;
    $('labLegend').innerHTML = lg ? lg.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('') : '';
    const st = cur.stats ? cur.stats(s) : null, box = $('labStats');
    if (!st) box.innerHTML = '';
    else if (st.table) {
      box.innerHTML = `<table><thead><tr><th>Ítem</th><th>Und.</th><th>Cantidad</th></tr></thead><tbody>${st.table.map((r, k) =>
        `<tr class="${st.hi === 9 || st.hi === k ? 'hi' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>
        <p class="lab-note">${st.hi === 9 ? 'Cantidades × APU de la región y fecha = presupuesto de obra.' : 'Cantidades ilustrativas para un tramo de 100 m.'}</p>`;
    } else box.innerHTML = `<div class="lab-kpis">${st.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div><p class="lab-note">Valores calculados sobre un terreno ilustrativo.</p>`;
  }

  function setAuto(v) { auto = v; $('labPlay').classList.toggle('paused', !v); $('labPlay').setAttribute('aria-label', v ? 'Pausar recorrido' : 'Reproducir recorrido'); }
  $('labPlay').onclick = () => { setAuto(!auto); autoT = 0; };
  renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w < 600 ? 50 : 38; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  let visible = false, last = performance.now(), time = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && idx < 0) open(1); }, { threshold: .05 }).observe(host);

  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!visible || !cur) return;
    time += dt;
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / 1.4); const k = ease(tween.t);
      camera.position.lerpVectors(tween.fromP, tween.toP, k); controls.target.lerpVectors(tween.fromT, tween.toT, k);
      if (tween.t >= 1) tween = null;
    }
    if (auto) {
      autoT += dt;
      const active = stepsEl.children[stage]; if (active) active.querySelector('i').style.width = Math.min(100, autoT / STAGE_TIME * 100) + '%';
      if (autoT > STAGE_TIME) setStage((stage + 1) % SCENES[idx].stages.length);
    }
    cur.update(time, dt);
    controls.update();
    renderer.render(scene, camera);
  })(last);

  window.LAB3D = { open: i => { if (idx < 0) visible = true; open(i); } };
})();
