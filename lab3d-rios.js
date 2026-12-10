/* Escenas de ríos y cauces */
(function () {
  const L = window.L3; if (!L || !L.K) return;
  const T = L.T, K = L.K, M = K.mat, F = L.F, v3 = K.v;
  const RIVER = L.R([[0, '#0f3340'], [.25, '#1c4d4a'], [.55, '#3f6b55'], [1, '#8fae8a']]);
  const camR = { pos: [11, 9, 12], target: [0, 0, 0] };

  // mundo de río: valle con cauce que fluye hacia +z
  function riverWorld(ctx, o = {}) {
    const A = o.meander ?? 1.2, k = o.k ?? .45, size = 12, N = o.N || 100;
    const cx = z => A * Math.sin(z * k);
    const fn = (x, z) => { const dx = x - cx(z); return 1.6 * (1 - Math.exp(-dx * dx / 7)) - .5 * Math.exp(-dx * dx / .4) - .05 * z + .05 * Math.sin(x * 2.1 + z * 1.3) + .03 * Math.cos(x * 4 + z * 3); };
    const g = L.makeGrid(N, size, fn), geo = L.terrainGeo(g, 1), span = g.mx - g.mn;
    L.paint(geo, q => L.ramp(RIVER, (g.H[q] - g.mn) / span));
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 }));
    ctx.add(mesh); ctx.add(L.skirt(g, 1, -1.3, 0x0a1c2a));
    const tan = z => Math.atan(A * k * Math.cos(z * k)); // ángulo del cauce respecto a z
    return { g, fn, cx, geo, mesh, size, tan, bed: z => fn(cx(z), z) };
  }
  // superficie de agua inclinada con la pendiente del río
  function water(ctx, W, level, on, o = {}) {
    const n = 64, z0 = -W.size / 2, z1 = o.clipZ ?? W.size / 2, geo = new T.PlaneGeometry(W.size, z1 - z0, n, n); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, (z0 + z1) / 2);
    const mat = o.mat || M.water(.62), mesh = new T.Mesh(geo, mat);
    const st = { level, wave: 0, t: 0, amp: 0 };
    const apply = () => {
      const p = geo.attributes.position;
      for (let q = 0; q < p.count; q++) {
        const z = p.getZ(q), x = p.getX(q); let y = st.level - .05 * z;
        if (st.amp) { const c = -6 + ((st.t * 2.4) % 15); y += st.amp * Math.exp(-((z - c) ** 2) / 2.2) * (1 - (z + 6) / 24); }
        p.setY(q, y);
      }
      p.needsUpdate = true; geo.computeVertexNormals();
    };
    apply(); ctx.add(mesh, on, 'fade');
    return { mesh, st, apply };
  }
  const center = (W, y = .02, z0 = -6, z1 = 6, dx = 0) => { const p = []; for (let z = z0; z <= z1 + 1e-6; z += .4) p.push(v3(W.cx(z) + dx, W.bed(z) + y, z)); return p; };
  const levelTween = (wa, targets) => { let cur = targets[0], tg = targets[0]; return { set: s => { tg = targets[Math.min(s, targets.length - 1)]; }, update: dt => { const n = L.ap(cur, tg, dt, 2.2); if (Math.abs(n - cur) > 1e-4) { cur = n; wa.st.level = cur; wa.apply(); } } }; };

  /* ---------- Caudales máximos, medios y mínimos ---------- */
  F.niveles = () => K.make(camR, [
    ['Caudal mínimo', 'Época seca: el río fluye por el fondo del cauce. Define la disponibilidad confiable de agua.'],
    ['Caudal medio', 'Condición habitual a lo largo del año: referencia para oferta y generación.'],
    ['Caudal máximo', 'Creciente que llena el cauce: base para diseñar obras de paso y protecciones.'],
    ['Creciente extrema', 'El río sale de su cauce: periodos de retorno altos para obras críticas.']
  ], ctx => {
    const W = riverWorld(ctx), wa = water(ctx, W, -.32, 0), lv = levelTween(wa, [-.32, -.12, .12, .45]);
    const fl = ctx.add(K.flow(center(W, .15), { n: 260, spread: .9, sy: .2, speed: 1 }), 0, 'fade');
    const sp = [.8, 1.6, 2.8, 3.6], qs = ['2.1 m³/s', '9.8 m³/s', '86 m³/s', '240 m³/s'];
    let st = 0;
    return {
      set: s => { lv.set(s); fl.userData.speed = sp[s]; st = s; },
      update: (t, dt) => lv.update(dt),
      stats: s => [['Caudal', qs[s]], ['Condición', ['Q mínimo', 'Q medio', 'Q máximo', 'Tr 100 años'][s]]]
    };
  });

  /* ---------- Inundación ---------- */
  F.inundacion = (v = {}) => K.make(camR, v.levels ? [
    ['Cauce', 'El río en condición normal dentro de su cauce.'],
    ['Tr 10 años', 'Nivel de agua para la creciente de 10 años.'],
    ['Tr 50 años', 'Con 50 años de periodo de retorno el agua ocupa la llanura.'],
    ['Tr 100 años', 'La creciente de 100 años define la zona inundable de referencia.']
  ] : [
    ['Cauce', 'El río en condición normal dentro de su cauce.'],
    ['Creciente', 'El caudal aumenta y el nivel sube hasta llenar el cauce.'],
    ['Desborde', 'El agua supera las orillas y ocupa la llanura de inundación.'],
    ['Mancha de inundación', 'Profundidades y extensión: insumo para mapas de amenaza y ordenamiento.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: 1.5 }), wa = water(ctx, W, -.15, 0);
    const levels = v.levels ? [-.15, .2, .4, .55] : [-.15, .12, .45, .5];
    const lv = levelTween(wa, levels);
    const fl = ctx.add(K.flow(center(W, .2), { n: 240, spread: 1, sy: .2, speed: 1.2 }), 0, 'fade');
    const { geo, g } = W, base = new Float32Array(geo.attributes.color.array), alt = new Float32Array(base.length);
    const L0 = v.levels ? .55 : .5;
    for (let i = 0; i < g.N; i++) for (let j = 0; j < g.N; j++) {
      const q = i * g.N + j, d = L0 - .05 * g.z(i) - g.H[q];
      const c = new T.Color(base[q * 3], base[q * 3 + 1], base[q * 3 + 2]);
      if (d > 0) c.lerp(new T.Color(d > .45 ? 0xe5484d : d > .2 ? 0xf5a524 : 0xf7e36b), .85);
      alt.set([c.r, c.g, c.b], q * 3);
    }
    if (v.levels) [[.2, 'Tr 10', '#c9fbf6'], [.4, 'Tr 50', '#ffb454'], [.55, 'Tr 100', '#e5484d']].forEach(([l, n], k) =>
      ctx.add(K.tag(n, { pos: [5.2, l + .3, 0], color: ['#c9fbf6', '#ffb454', '#e5484d'][k] }), k + 1, 'fade'));
    let f = 0, tg = 0, last = -1;
    return {
      set: s => { lv.set(s); fl.userData.speed = 1.2 + s * .8; tg = !v.levels && s >= 3 ? 1 : 0; wa.mesh.material.userData.bo = s >= 3 && !v.levels ? .25 : .62; },
      update: (t, dt) => {
        lv.update(dt); f = L.ap(f, tg, dt, 2.5);
        if (Math.abs(f - last) > .002) { last = f; const c = geo.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = base[q] + (alt[q] - base[q]) * f; geo.attributes.color.needsUpdate = true; }
        wa.mesh.material.opacity = L.ap(wa.mesh.material.opacity, wa.mesh.material.userData.bo, dt, 3);
      },
      legend: s => !v.levels && s >= 3 ? [['#e5484d', 'Profundidad alta'], ['#f5a524', 'Media'], ['#f7e36b', 'Baja']] : null
    };
  });

  /* ---------- Flujo permanente y no permanente ---------- */
  F.flujo = () => K.make(camR, [
    ['Flujo permanente', 'El caudal no cambia en el tiempo: el perfil del agua es estable.'],
    ['Flujo no permanente', 'Una onda de creciente viaja aguas abajo: niveles y caudales cambian en cada instante.'],
    ['Atenuación', 'La onda se aplana al avanzar por el almacenamiento del cauce y la llanura.']
  ], ctx => {
    const W = riverWorld(ctx), wa = water(ctx, W, -.1, 0);
    const fl = ctx.add(K.flow(center(W, .2), { n: 240, spread: .9, sy: .2, speed: 1.4 }), 0, 'fade');
    let amp = 0, tg = 0;
    return {
      set: s => { tg = s >= 1 ? .55 : 0; fl.userData.speed = s >= 1 ? 2.6 : 1.4; },
      update: (t, dt) => { amp = L.ap(amp, tg, dt, 2); wa.st.amp = amp; wa.st.t = t; if (amp > .002) wa.apply(); else if (wa.st.amp !== 0) { wa.st.amp = 0; wa.apply(); } }
    };
  });

  /* ---------- Modelación 1D: secciones y perfil ---------- */
  F.rio1d = () => K.make(camR, [
    ['Geometría del cauce', 'Topografía del río y su llanura.'],
    ['Secciones transversales', 'El modelo 1D representa el cauce con secciones a lo largo del eje.'],
    ['Perfil de flujo', 'Se calcula el nivel del agua en cada sección para el caudal de diseño.'],
    ['Resultados', 'Niveles, velocidades y número de Froude por sección.']
  ], ctx => {
    const W = riverWorld(ctx);
    const zs = [-4.5, -3, -1.5, 0, 1.5, 3, 4.5];
    zs.forEach((z, k) => {
      const p = []; for (let x = -6; x <= 6.0001; x += .15) p.push(v3(x, W.fn(x, z) + .03, z));
      ctx.add(K.line(p, 0xffb454), 1, 'fade');
      ctx.add(K.cbox(12, 2.2, .01, M.glow(0xffb454, .08), 0, .1, z), 1, 'fade');
      const wl = .08 - .05 * z, c = W.cx(z);
      ctx.add(K.cbox(2.6, .02, .04, M.basic(0x2fd4d0), c, wl, z), 2, 'grow', { axis: 'x' });
      ctx.add(K.tag(`XS-${k + 1}  V=${(1.6 + .3 * Math.sin(k)).toFixed(1)} m/s`, { pos: [c, wl + .55, z], h: .28 }), 3, 'fade');
    });
    ctx.add(K.curve(zs.map(z => v3(W.cx(z), .08 - .05 * z + .02, z)), .04, 0x2fd4d0), 2, 'fade');
    ctx.add(K.line(zs.map(z => v3(W.cx(z), .35 - .05 * z, z)), 0xc9fbf6, .8, true), 3, 'fade');
    ctx.add(K.flow(center(W, .2), { n: 200, spread: .8, sy: .1, speed: 1.6 }), 2, 'fade');
    return { legend: s => s >= 2 ? [['#2fd4d0', 'Lámina de agua'], ...(s >= 3 ? [['#c9fbf6', 'Línea de energía']] : [])] : [['#ffb454', 'Sección transversal']] };
  });

  /* ---------- Modelación 2D ---------- */
  F.malla2d = () => K.make(camR, [
    ['Terreno', 'Modelo digital del terreno de alta resolución del cauce y la llanura.'],
    ['Malla de cálculo', 'El dominio se discretiza en una malla; cada celda resuelve las ecuaciones del flujo.'],
    ['Profundidades', 'Resultado: profundidad del agua en cada punto del área inundada.'],
    ['Velocidades', 'Dirección y magnitud de la velocidad: dónde el flujo es más peligroso.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: 1.6 });
    const mg = L.makeGrid(34, 12, W.fn), mgeo = L.terrainGeo(mg, 1);
    const wire = new T.LineSegments(new T.WireframeGeometry(mgeo), new T.LineBasicMaterial({ color: 0x2fd4d0, transparent: true, opacity: .35 }));
    wire.position.y = .03; ctx.add(wire, 1, 'fade');
    const n = 70, geo = new T.PlaneGeometry(12, 12, n, n); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3), Lw = .35;
    for (let q = 0; q < p.count; q++) {
      const x = p.getX(q), z = p.getZ(q), wl = Lw - .05 * z, d = wl - W.fn(x, z);
      p.setY(q, d > 0 ? wl : wl - .6);
      const c = L.ramp(L.R([[0, '#c9fbf6'], [.3, '#2fd4d0'], [.7, '#1f6fff'], [1, '#0b2a7a']]), Math.max(0, d) / .9); cols.set([c.r, c.g, c.b], q * 3);
    }
    geo.setAttribute('color', new T.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    ctx.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false, roughness: .2 })), 2, 'fade');
    const arrows = new T.Group();
    for (let z = -5; z <= 5; z += 1.25) for (let dx = -1.6; dx <= 1.6; dx += .8) {
      const x = W.cx(z) + dx, wl = Lw - .05 * z; if (wl - W.fn(x, z) < .05) continue;
      const dir = v3(Math.sin(W.tan(z)), 0, Math.cos(W.tan(z))), spd = 1 - Math.abs(dx) / 2.2;
      const a = K.arrow(v3(x, wl + .05, z), dir, .3 + spd * .6, spd > .6 ? 0xffb454 : 0xc9fbf6, .16); arrows.add(a);
    }
    ctx.add(arrows, 3, 'fade');
    return { legend: s => s >= 2 ? [['#c9fbf6', 'Poco profundo'], ['#2fd4d0', ''], ['#1f6fff', 'Profundo']].filter(x => x[1]) : null };
  });

  /* ---------- Captaciones y vertimientos ---------- */
  F.captacion = () => K.make(camR, [
    ['Río', 'Caudal disponible en el tramo de interés.'],
    ['Captación', 'Se evalúa cuánto se puede captar sin afectar el caudal ambiental ni otros usuarios.'],
    ['Vertimiento', 'Se analiza la capacidad del río para recibir y diluir el vertimiento aguas abajo.'],
    ['Balance', 'Caudal captado, caudal remanente y condiciones de mezcla para el permiso.']
  ], ctx => {
    const W = riverWorld(ctx); ctx.add(water(ctx, W, -.12, 0).mesh);
    ctx.add(K.flow(center(W, .15), { n: 240, spread: .9, sy: .15, speed: 1.5 }), 0, 'fade');
    const zc = -2.5, xc = W.cx(zc) + 1.1;
    ctx.add(K.box(.8, .6, .8, M.concrete(), xc, W.fn(xc, zc) - .2, zc), 1, 'pop');
    const pipe = [v3(xc, W.fn(xc, zc) + .3, zc), v3(xc + 2, W.fn(xc + 2, zc) + .25, zc - .6), v3(4.6, W.fn(4.6, zc - 1) + .25, zc - 1)];
    ctx.add(K.tube(pipe, .09, M.steel()), 1, 'grow');
    ctx.add(K.cyl(.6, .6, .7, M.concrete(0xb9c7cd), 4.8, W.fn(4.8, zc - 1), zc - 1), 1, 'pop');
    ctx.add(K.flow([v3(W.cx(zc), -.1, zc), ...pipe], { n: 40, spread: .04, size: .14, speed: 1.2 }), 1, 'fade');
    ctx.add(K.tag('Captación', { pos: [xc, .8, zc] }), 1, 'fade');
    const zv = 2, xv = W.cx(zv) - 1.3;
    ctx.add(K.tube([v3(-4.5, W.fn(-4.5, zv) + .3, zv), v3(xv, W.fn(xv, zv) + .1, zv)], .08, M.steel(0x8a7a6a)), 2, 'grow');
    const plume = []; for (let z = zv; z <= 6; z += .4) plume.push(v3(W.cx(z) - .4 + (z - zv) * .06, W.bed(z) + .42, z));
    ctx.add(K.flow([v3(xv, W.fn(xv, zv) + .1, zv), ...plume], { n: 120, spread: .25, sy: .1, speed: 1.4, color: L.SUN, widen: 3 }), 2, 'fade');
    ctx.add(K.tag('Vertimiento', { pos: [xv, .9, zv], color: '#ffb454' }), 2, 'fade');
    return { stats: s => s === 3 ? [['Caudal del río', '9.8 m³/s'], ['Caudal captado', '0.35 m³/s'], ['Caudal ambiental', '2.4 m³/s'], ['Dilución del vertimiento', '1 : 280']] : null };
  });

  /* ---------- Caudal ecológico ---------- */
  F.ecologico = () => K.make(camR, [
    ['Río natural', 'Régimen de caudales sin intervención.'],
    ['Captación', 'Una parte del caudal se deriva hacia la conducción.'],
    ['Caudal ambiental', 'Siempre debe pasar un caudal mínimo que sostenga el ecosistema aguas abajo.']
  ], ctx => {
    const W = riverWorld(ctx); ctx.add(water(ctx, W, -.12, 0).mesh);
    const zw = -1.5, cw = W.cx(zw);
    const weir = K.box(3.4, .8, .35, M.concrete(), cw, W.bed(zw) - .1, zw); weir.rotation.y = W.tan(zw); ctx.add(weir, 1, 'grow');
    ctx.add(K.flow(center(W, .15, -6, zw), { n: 160, spread: .9, sy: .15, speed: 1.6 }), 0, 'fade');
    const down = ctx.add(K.flow(center(W, .1, zw, 6), { n: 160, spread: .8, sy: .1, speed: 1.6 }), 0, 'fade');
    const canal = [[cw + 1.3, zw], [3.2, zw + .4], [4.4, zw + 1.4], [5.5, zw + 2.6]].map(([x, z]) => v3(x, W.fn(x, z) + .2, z));
    ctx.add(K.tube(canal, .12, M.concrete(0xb9c7cd)), 1, 'grow');
    ctx.add(K.flow(canal, { n: 50, spread: .05, size: .14, speed: 1.6 }), 1, 'fade');
    ctx.add(K.tag('Caudal captado', { pos: [4.2, .6, zw + 1] }), 1, 'fade');
    ctx.add(K.tag('Caudal ambiental', { pos: [W.cx(3), .6, 3], color: '#ffb454' }), 2, 'fade');
    return { set: s => { down.userData.speed = s >= 1 ? .9 : 1.6; } };
  });

  /* ---------- Puentes y socavación ---------- */
  F.puente = (v = {}) => K.make({ pos: [9, 7, 10], target: [0, 0, 0] }, [
    [v.azud ? 'Estructura' : 'Puente', v.azud ? 'Un azud atraviesa el cauce: el flujo se acelera al pasar sobre él.' : 'Pilas y estribos dentro del cauce.'],
    ['Creciente', 'Con la creciente aumentan la velocidad y la profundidad del flujo.'],
    [v.general ? 'Socavación general y local' : 'Socavación', v.general ? 'El lecho desciende en todo el tramo (general) y se forman fosas alrededor de los apoyos (local).' : 'Los vórtices alrededor de los apoyos excavan fosas que pueden dejar sin soporte la cimentación.'],
    ['Protección', 'Profundidad de cimentación y enrocado de protección dimensionados con el estudio.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: .3, N: 110 }), wa = water(ctx, W, -.15, 0), lv = levelTween(wa, [-.15, .2, .2, .2]);
    const fl = ctx.add(K.flow(center(W, .2), { n: 260, spread: 1, sy: .2, speed: 1.2 }), 0, 'fade');
    const c0 = W.cx(0), piers = v.azud ? [] : [c0 - .7, c0 + .7];
    if (v.azud) ctx.add(K.box(3.2, .6, .5, M.concrete(), c0, W.bed(0) - .1, 0), 0, 'pop');
    else {
      ctx.add(K.box(9, .25, 1.4, M.concrete(), 0, 1.4, 0), 0, 'pop');
      piers.forEach(x => ctx.add(K.cyl(.22, .22, 2.2, M.concrete(0xbfcbd1), x, -.8, 0), 0, 'grow'));
      [-3.4, 3.4].forEach(x => ctx.add(K.box(.6, 1.6, 1.6, M.concrete(0xbfcbd1), x, -.2, 0), 0, 'grow'));
    }
    const holes = v.azud ? [[c0, 1.1, 1.1]] : piers.map(x => [x, 0, .9]);
    const p = W.geo.attributes.position, y0 = new Float32Array(p.count); for (let q = 0; q < p.count; q++) y0[q] = p.getY(q);
    const rocks = new T.Group();
    holes.forEach(([hx, hz]) => { for (let a = 0; a < 26; a++) { const ang = a / 26 * Math.PI * 2, r = .45 + Math.random() * .35; const s = new T.Mesh(new T.DodecahedronGeometry(.09 + Math.random() * .07), M.rock(.5 + Math.random() * .2)); s.position.set(hx + Math.cos(ang) * r, W.fn(hx, hz) + .02, hz + Math.sin(ang) * r); rocks.add(s); } });
    ctx.add(rocks, 3, 'drop', { h: 1.5 });
    holes.forEach(([hx, hz]) => ctx.add(K.tag('Fosa de socavación', { pos: [hx, .9, hz + .6], color: '#ffb454', h: .3 }), [2], 'fade'));
    let sc = 0, tg = 0, last = -1;
    return {
      set: s => { lv.set(s); fl.userData.speed = s >= 1 ? 2.6 : 1.2; tg = s === 2 ? 1 : s === 3 ? .4 : 0; },
      update: (t, dt) => {
        lv.update(dt); sc = L.ap(sc, tg, dt, 2); if (Math.abs(sc - last) < .002) return; last = sc;
        for (let q = 0; q < p.count; q++) {
          const x = p.getX(q), z = p.getZ(q); let d = 0;
          holes.forEach(([hx, hz, r]) => { const dd = Math.hypot(x - hx, z - hz); if (dd < r) d += .55 * (1 - dd / r) ** 1.5; });
          if (v.general) { const dx = x - W.cx(z); d += .18 * Math.exp(-dx * dx / .5); }
          p.setY(q, y0[q] - d * sc);
        }
        p.needsUpdate = true; W.geo.computeVertexNormals();
      }
    };
  });

  /* ---------- Erosión en cauces (meandros) ---------- */
  F.meandro = () => K.make(camR, [
    ['Cauce sinuoso', 'Los ríos de llanura forman curvas que cambian con el tiempo.'],
    ['Velocidades', 'En la parte externa de cada curva el agua corre más rápido.'],
    ['Erosión y depósito', 'La orilla externa se erosiona (rojo) y en la interna se deposita sedimento (amarillo).'],
    ['Tendencia', 'Se proyecta hacia dónde migrará el cauce para proteger la infraestructura cercana.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: 2.2, k: .5 }); ctx.add(water(ctx, W, -.12, 0).mesh);
    ctx.add(K.flow(center(W, .15), { n: 200, spread: .8, sy: .1, speed: 1.2 }), 0, 'fade');
    const outer = []; for (let z = -6; z <= 6; z += .3) { const s = -Math.sign(Math.sin(z * .5)) || 1; outer.push(v3(W.cx(z) + s * .55, W.bed(z) + .5, z)); }
    ctx.add(K.flow(outer, { n: 140, spread: .15, sy: .05, speed: 3, color: L.SUN }), 1, 'fade');
    const { geo, g } = W, base = new Float32Array(geo.attributes.color.array), alt = new Float32Array(base.length);
    for (let i = 0; i < g.N; i++) for (let j = 0; j < g.N; j++) {
      const q = i * g.N + j, x = g.x(j), z = g.z(i), dx = x - W.cx(z), curv = -Math.sin(z * .5), c = new T.Color(base[q * 3], base[q * 3 + 1], base[q * 3 + 2]);
      const band = Math.abs(dx) > .6 && Math.abs(dx) < 1.5;
      if (band && Math.abs(curv) > .35) c.lerp(new T.Color(dx * curv > 0 ? 0xe5484d : 0xf7e36b), .7);
      alt.set([c.r, c.g, c.b], q * 3);
    }
    const fut = []; for (let z = -6; z <= 6; z += .3) fut.push(v3(W.cx(z) * 1.35, .35, z));
    ctx.add(K.line(fut, 0xffb454, 1, true), 3, 'fade');
    ctx.add(K.tag('Trazado futuro probable', { pos: [W.cx(3) * 1.35, .7, 3], color: '#ffb454' }), 3, 'fade');
    let f = 0, tg = 0, last = -1;
    return {
      set: s => { tg = s >= 2 ? 1 : 0; },
      update: (t, dt) => { f = L.ap(f, tg, dt, 2.5); if (Math.abs(f - last) < .002) return; last = f; const c = geo.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = base[q] + (alt[q] - base[q]) * f; geo.attributes.color.needsUpdate = true; },
      legend: s => s >= 2 ? [['#e5484d', 'Erosión'], ['#f7e36b', 'Depósito']] : s === 1 ? [['#ffb454', 'Flujo más rápido']] : null
    };
  });

  /* ---------- Protección de márgenes / enrocados / infraestructura ---------- */
  F.margen = (v = {}) => K.make({ pos: [-2, 6.5, 11], target: [1.5, 0, 0] }, [
    ['Orilla erosionada', 'La corriente socava la orilla externa y amenaza lo que está detrás.'],
    ['Diseño', v.rock ? 'Se dimensiona el tamaño de roca, el espesor y el filtro según la velocidad del flujo.' : 'Se define el tipo de protección, su altura y su cimentación por debajo de la socavación.'],
    [v.rock ? 'Filtro y enrocado' : 'Gaviones', v.rock ? 'Geotextil o filtro granular y luego roca bien gradada, desde el pie hasta la corona.' : 'Muros de gaviones escalonados protegen la orilla.'],
    ['En servicio', 'Con la creciente, la orilla protegida resiste sin erosionarse.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: .6, k: .35 }), wa = water(ctx, W, -.15, 0), lv = levelTween(wa, [-.15, -.15, -.15, .15]);
    const fl = ctx.add(K.flow(center(W, .2), { n: 220, spread: .9, sy: .15, speed: 1.4 }), 0, 'fade');
    const zA = -3, zB = 3, side = 1;
    const { geo, g } = W, base = new Float32Array(geo.attributes.color.array), alt = new Float32Array(base.length);
    for (let i = 0; i < g.N; i++) for (let j = 0; j < g.N; j++) { const q = i * g.N + j, z = g.z(i), dx = g.x(j) - W.cx(z), c = new T.Color(base[q * 3], base[q * 3 + 1], base[q * 3 + 2]); if (z > zA && z < zB && dx > .5 && dx < 1.4) c.lerp(new T.Color(0xc9853a), .65); alt.set([c.r, c.g, c.b], q * 3); }
    geo.attributes.color.array.set(alt); geo.attributes.color.needsUpdate = true;
    const outline = []; for (let z = zA; z <= zB; z += .3) outline.push(v3(W.cx(z) + 1.0, W.fn(W.cx(z) + 1, z) + .1, z));
    ctx.add(K.line(outline, 0xffb454, 1, true), [1], 'fade');
    const prot = new T.Group();
    for (let z = zA; z < zB; z += .5) {
      const ang = W.tan(z);
      if (v.rock) {
        for (let k = 0; k < 9; k++) { const dx = .45 + Math.random() * .9, x = W.cx(z) + dx, zz = z + Math.random() * .5; const r = new T.Mesh(new T.DodecahedronGeometry(.1 + Math.random() * .09), M.rock(.45 + Math.random() * .25)); r.position.set(x, W.fn(x, zz) + .06, zz); r.rotation.set(Math.random() * 3, Math.random() * 3, 0); prot.add(r); }
      } else for (let row = 0; row < 3; row++) {
        const dx = .55 + row * .32, x = W.cx(z) + dx, b = K.box(.34, .3, .48, M.std(0x8a949a, { roughness: 1 }), x, W.bed(z) + .05 + row * .28, z + .25);
        b.rotation.y = ang; prot.add(b);
        const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(.34, .3, .48)), new T.LineBasicMaterial({ color: 0xc9fbf6, transparent: true, opacity: .6 }));
        e.position.set(x, W.bed(z) + .2 + row * .28, z + .25); e.rotation.y = ang; prot.add(e);
      }
    }
    if (v.rock) { const fpts = []; for (let z = zA; z <= zB; z += .3) fpts.push(v3(W.cx(z) + .9, W.fn(W.cx(z) + .9, z) + .02, z)); ctx.add(K.tube(fpts, .05, M.std(0xe8f0f2)), 2, 'grow'); }
    ctx.add(prot, 2, 'drop', { h: 2 });
    if (v.road) { const r = []; for (let z = -6; z <= 6; z += .5) r.push(v3(W.cx(z) + 2.3, W.fn(W.cx(z) + 2.3, z) + .06, z)); ctx.add(K.tube(r, .28, M.std(0x2b3a44)), 0, 'fade'); ctx.add(K.tag('Vía expuesta', { pos: [W.cx(0) + 2.3, .9, 0] }), 0, 'fade'); }
    let f = 1, tg = 1, last = -1;
    return {
      set: s => { lv.set(s); fl.userData.speed = s >= 3 ? 2.6 : 1.4; tg = s >= 2 ? 0 : 1; },
      update: (t, dt) => { lv.update(dt); f = L.ap(f, tg, dt, 2.5); if (Math.abs(f - last) < .002) return; last = f; const c = geo.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = base[q] + (alt[q] - base[q]) * f; geo.attributes.color.needsUpdate = true; },
      legend: s => s === 0 ? [['#c9853a', 'Orilla en erosión']] : null
    };
  });

  /* ---------- Cruce de corrientes (tubería bajo el cauce) ---------- */
  F.cruce = () => K.make({ pos: [9, 4.5, 9], target: [0, -.5, 0] }, [
    ['Cruce', 'Una tubería o vía debe atravesar el río.'],
    ['Socavación esperada', 'Se estima cuánto puede descender el lecho durante una creciente (línea roja).'],
    ['Profundidad de instalación', 'La tubería se instala por debajo de la socavación con un margen de seguridad.'],
    ['Protección', 'Colchón de concreto o enrocado sobre el cruce y en las orillas.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: .2 }), wa = water(ctx, W, -.15, 0);
    ctx.add(K.flow(center(W, .15), { n: 200, spread: .8, sy: .1, speed: 1.6 }), 0, 'fade');
    const z0 = 1, prof = []; for (let x = -6; x <= 6.0001; x += .2) prof.push([x, W.fn(x, z0)]);
    const sect = K.extrude([[-6, -1.3], ...prof, [6, -1.3]], .04, M.std(0x5b4636, { transparent: true, opacity: .85 })); sect.position.z = z0; ctx.add(sect, 0, 'fade');
    const sc = []; for (let x = -2.2; x <= 2.2001; x += .2) sc.push(v3(x + W.cx(z0), W.fn(x + W.cx(z0), z0) - .45 * Math.exp(-(x * x) / 1.2), z0 + .03));
    ctx.add(K.line(sc, 0xe5484d, 1, true), 1, 'fade');
    ctx.add(K.tag('Socavación máxima', { pos: [W.cx(z0), -.9, z0 + .1], color: '#e5484d', h: .3 }), 1, 'fade');
    const pipe = [v3(-6, W.fn(-6, z0) - .3, z0 + .08), v3(-2.5, -.9, z0 + .08), v3(2.5, -.9, z0 + .08), v3(6, W.fn(6, z0) - .3, z0 + .08)];
    ctx.add(K.tube(pipe, .1, M.steel(0xffb454)), 2, 'drop', { h: 2 });
    ctx.add(K.box(3.6, .12, 1.2, M.concrete(0xa8b5bb), W.cx(z0), W.bed(z0) - .05, z0), 3, 'drop', { h: 1.5 });
    // el terreno se vuelve translúcido para ver el corte bajo el cauce
    const tm = W.mesh.material; tm.transparent = true; let op = 1, tg = 1;
    return { set: s => { tg = s >= 1 ? .35 : 1; }, update: (t, dt) => { op = L.ap(op, tg, dt, 3); tm.opacity = op; tm.depthWrite = op > .95; } };
  });

  /* ---------- Embalse y régimen aguas abajo ---------- */
  F.embalse = () => K.make({ pos: [12, 9, 11], target: [0, .5, 0] }, [
    ['Embalse', 'La presa almacena agua y cambia el régimen natural del río.'],
    ['Hidrograma de entrada', 'Una creciente llega al embalse con un pico alto.'],
    ['Hidrograma de salida', 'El embalse amortigua el pico: sale menos caudal y durante más tiempo.'],
    ['Aguas abajo', 'Se estudian caudales regulados, caudal ambiental y cambios en el cauce aguas abajo.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: .6 }), zd = .5;
    water(ctx, W, .95, 0, { clipZ: zd });
    water(ctx, W, -.25, 0, { mat: M.water(.55) });
    ctx.add(K.box(12, 1.6, .8, M.concrete(), 0, -.6, zd), 0, 'grow');
    ctx.add(K.flow(center(W, .12, zd + .5, 6), { n: 120, spread: .6, sy: .1, speed: 1.2 }), 3, 'fade');
    const hyd = (qp, tp, x0, z) => { const pts = []; for (let x = 0; x <= 5.0001; x += .1) { const t = x / 5 * 5; pts.push([x0 + x, 2.4 + qp * Math.pow((t / tp) * Math.exp(1 - t / tp), 2.2)]); } const a = K.area(pts, .25, M.std(0xffb454, { transparent: true, opacity: .8 }), 2.4); a.position.z = z; return a; };
    ctx.add(hyd(2.2, .8, -5.5, -3), 1, 'grow'); ctx.add(K.tag('Entrada', { pos: [-4.5, 4.9, -3], color: '#ffb454' }), 1, 'fade');
    const out = hyd(1.0, 1.8, -.5, 3); out.material.color.set(0x2fd4d0); ctx.add(out, 2, 'grow');
    ctx.add(K.tag('Salida amortiguada', { pos: [1.5, 3.8, 3] }), 2, 'fade');
  });

  /* ---------- Bocatoma ---------- */
  F.bocatoma = () => K.make({ pos: [8, 6.5, 9], target: [0, 0, 0] }, [
    ['Río', 'Sitio de captación seleccionado por estabilidad del cauce y caudal disponible.'],
    ['Azud', 'Una presa baja eleva el nivel para garantizar la captación en época seca.'],
    ['Captación lateral', 'La rejilla deja pasar el caudal de diseño y retiene material grueso.'],
    ['Excesos', 'El caudal sobrante y las crecientes pasan sobre el azud de forma controlada.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: .3 }); water(ctx, W, -.12, 0);
    const z0 = 0, c = W.cx(z0);
    ctx.add(K.box(3.6, .85, .45, M.concrete(), c, W.bed(z0) - .1, z0), 1, 'grow');
    ctx.add(K.flow(center(W, .15, -6, z0), { n: 140, spread: .8, sy: .1, speed: 1.4 }), 0, 'fade');
    const over = ctx.add(K.flow(center(W, .2, z0, 6), { n: 120, spread: .8, sy: .1, speed: 1.8 }), 0, 'fade');
    const gx = c + 1.25;
    const gy = W.fn(gx, z0 - .4), cy = W.fn(gx + .8, z0 + 1.2);
    const grate = new T.Group(); for (let k = 0; k < 7; k++) grate.add(K.box(.04, .6, .04, M.steel(), gx, gy - .1, z0 - .75 + k * .12));
    grate.add(K.box(.12, .1, .9, M.concrete(), gx, gy + .48, z0 - .4));
    ctx.add(grate, 2, 'grow');
    ctx.add(K.box(.7, .3, 4, M.concrete(0x9fb0b7), gx + .8, cy - .05, z0 + 1.2), 2, 'grow');
    ctx.add(K.box(.5, .1, 4, M.water(.8), gx + .8, cy + .18, z0 + 1.2), 2, 'grow');
    ctx.add(K.flow([v3(c, W.bed(z0) + .4, z0 - .7), v3(gx, gy + .2, z0 - .4), v3(gx + .8, cy + .3, z0), v3(gx + .8, cy + .3, z0 + 3.2)], { n: 60, spread: .1, size: .14, speed: 1.5 }), 2, 'fade');
    ctx.add(K.tag('Rejilla de captación', { pos: [gx, gy + .9, z0 - .4] }), 2, 'fade');
    ctx.add(K.tag('Azud', { pos: [c, W.bed(z0) + 1.1, z0] }), 1, 'fade');
    return { set: s => { over.userData.speed = s >= 3 ? 2.8 : 1.2; } };
  });

  /* ---------- Obras de descarga ---------- */
  F.descarga = () => K.make({ pos: [9, 6.5, 10], target: [0, 0, 0] }, [
    ['Casa de máquinas', 'El agua turbinada sale con energía residual que hay que controlar.'],
    ['Canal de descarga', 'Conduce el caudal de regreso al río con la pendiente y sección adecuadas.'],
    ['Protección', 'Enrocado en la entrega para evitar socavación de la orilla y del lecho.'],
    ['Retorno al cauce', 'El caudal se reintegra al río sin afectar la estabilidad del cauce.']
  ], ctx => {
    const W = riverWorld(ctx, { meander: .4 }); water(ctx, W, -.12, 0);
    ctx.add(K.flow(center(W, .15), { n: 180, spread: .8, sy: .1, speed: 1.4 }), 0, 'fade');
    const hx = W.cx(-2) + 3.2;
    ctx.add(K.box(1.6, 1.1, 1.4, M.concrete(0xe6eef1), hx, W.fn(hx, -2), -2), 0, 'pop');
    ctx.add(K.box(1.62, .15, 1.42, M.std(0x2fd4d0), hx, W.fn(hx, -2) + 1.1, -2), 0, 'pop');
    const ch = [v3(hx - .6, .1, -1.4), v3(hx - 1.6, -.05, -.4), v3(W.cx(.5) + .6, -.15, .5)];
    ctx.add(K.tube(ch, .22, M.concrete(0xb9c7cd)), 1, 'grow');
    ctx.add(K.flow([v3(hx, .3, -2), ...ch, v3(W.cx(1.5), -.1, 1.5)], { n: 70, spread: .12, size: .15, speed: 1.8 }), 1, 'fade');
    const rocks = new T.Group(); for (let k = 0; k < 40; k++) { const x = W.cx(.6) + .5 + Math.random() * 1.2, z = -.2 + Math.random() * 1.6, r = new T.Mesh(new T.DodecahedronGeometry(.1 + Math.random() * .08), M.rock(.5 + Math.random() * .2)); r.position.set(x, W.fn(x, z) + .05, z); rocks.add(r); }
    ctx.add(rocks, 2, 'drop', { h: 2 });
    ctx.add(K.tag('Casa de máquinas', { pos: [hx, 1.8, -2] }), 0, 'fade');
  });
})();
