/* Escenas de obras hidráulicas */
(function () {
  const L = window.L3; if (!L || !L.K) return;
  const T = L.T, K = L.K, M = K.mat, F = L.F, v3 = K.v;
  const R = (a, b) => a + Math.random() * (b - a);
  const camO = { pos: [9, 7, 10], target: [0, 0, 0] };

  // partículas con lógica propia (más flexible que K.flow)
  const swarm = (n, o, step) => {
    const pos = new Float32Array(n * 3), st = Array.from({ length: n }, () => ({}));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const p = new T.Points(g, new T.PointsMaterial({ color: o.color ?? L.FOAM, size: o.size || .12, map: L.DOT, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    st.forEach((s, i) => step(s, 0, true, i));
    p.userData.tick = dt => { st.forEach((s, i) => { step(s, dt, false, i); pos[i * 3] = s.x; pos[i * 3 + 1] = s.y; pos[i * 3 + 2] = s.z; }); g.attributes.position.needsUpdate = true; };
    p.userData.tick(0); return p;
  };

  /* ---------- Canales ---------- */
  F.canal = (v = {}) => K.make({ pos: [7, 7.5, 9], target: [0, -.4, 0] }, [
    ['Trazado', 'El canal sigue el terreno con pendiente constante hacia el punto de entrega.'],
    ['Sección hidráulica', v.rect ? 'Sección rectangular en concreto: compacta, ideal en laderas y aducciones.' : 'Sección trapezoidal revestida: hidráulicamente eficiente y estable.'],
    ['Flujo de diseño', 'Velocidades entre el límite de sedimentación y el de erosión, verificadas con Manning.'],
    v.cap ? ['Capacidad máxima', 'Se aumenta el caudal hasta el borde: así se conoce la capacidad real de la obra.'] : ['Borde libre', 'Altura adicional sobre el agua para absorber oleaje y crecientes.']
  ], ctx => {
    const Lz = 11;
    const ground = v.rect ? [[-4.5, -1.6], [4.5, -1.6], [4.5, 0], [.65, 0], [.65, -.95], [-.65, -.95], [-.65, 0], [-4.5, 0]]
      : [[-4.5, -1.6], [4.5, -1.6], [4.5, 0], [1.5, 0], [.6, -.9], [-.6, -.9], [-1.5, 0], [-4.5, 0]];
    ctx.add(K.extrude(ground, Lz, M.ground()), 0, 'fade');
    const lining = v.rect ? [[-.65, 0], [-.65, -.95], [.65, -.95], [.65, 0], [.5, 0], [.5, -.8], [-.5, -.8], [-.5, 0]]
      : [[-1.5, 0], [-.6, -.9], [.6, -.9], [1.5, 0], [1.29, 0], [.54, -.75], [-.54, -.75], [-1.29, 0]];
    ctx.add(K.extrude(lining, Lz, M.concrete()), 1, 'grow', { axis: 'z' });
    const wTop = v.rect ? .5 : 1.29, wb = v.rect ? .5 : .54, bot = v.rect ? -.8 : -.75;
    const wat = K.extrude([[-wb, 0], [wb, 0], [wTop, .75], [-wTop, .75]], Lz, M.water(.65)); wat.position.y = bot;
    ctx.add(wat, 2, 'fade');
    ctx.add(K.flow([v3(0, bot + .3, -Lz / 2), v3(0, bot + .3, Lz / 2)], { n: 220, spread: v.rect ? .8 : 1.2, sy: .4, speed: 2 }), 2, 'fade');
    [-1, 1].forEach(sd => ctx.add(K.line([v3(sd * (v.rect ? .5 : 1.2), -.02, -Lz / 2), v3(sd * (v.rect ? .5 : 1.2), -.02, Lz / 2)], 0xffb454, 1, true), 3, 'fade'));
    ctx.add(K.tag(v.cap ? 'Nivel máximo' : 'Borde libre', { pos: [0, .3, 2], color: '#ffb454' }), 3, 'fade');
    let lv = .6, tg = .6;
    return {
      set: s => { tg = s >= 3 ? (v.cap ? 1 : .68) : .6; },
      update: (t, dt) => { lv = L.ap(lv, tg, dt, 2); wat.scale.y = lv; },
      stats: s => s >= 2 ? [['Caudal', v.cap ? (s >= 3 ? '3.8 m³/s' : '2.1 m³/s') : '2.1 m³/s'], ['Velocidad', '1.9 m/s'], ['Número de Froude', '0.68'], ['Borde libre', v.cap && s >= 3 ? '0.05 m' : '0.25 m']] : null
    };
  });

  /* ---------- Cunetas y zanjas de coronación ---------- */
  F.talud = () => K.make({ pos: [8, 6.5, 10], target: [-1.5, 1, 0] }, [
    ['Talud expuesto', 'Sin drenaje, el agua lava la cara del talud: erosión, saturación y riesgo de deslizamiento.'],
    ['Zanja de coronación', 'En la parte alta intercepta la escorrentía antes de que llegue al talud.'],
    ['Cuneta', 'Al pie del talud recoge el agua que cae sobre la cara y la de la vía.'],
    ['Sistema completo', 'Ambas obras entregan a un punto seguro y el talud permanece estable.']
  ], ctx => {
    const Lz = 10;
    const prof = [[-7, -1], [4, -1], [4, 0], [-.7, 0], [-1.05, -.3], [-1.4, 0], [-4.4, 3], [-4.95, 3], [-5.1, 2.65], [-5.5, 2.65], [-5.65, 3], [-7, 3]];
    ctx.add(K.extrude(prof, Lz, M.std(0x2f5a4a, { roughness: 1 })));
    ctx.add(K.box(4.7, .04, Lz, M.std(0x2b3a44), 1.65, 0, 0));
    ctx.add(K.extrude([[-5.1, 2.65], [-5.5, 2.65], [-5.65, 3], [-5.58, 3], [-5.46, 2.72], [-5.14, 2.72], [-5.02, 3], [-4.95, 3]], Lz, M.concrete()), 1, 'grow', { axis: 'z' });
    ctx.add(K.extrude([[-.7, 0], [-1.05, -.3], [-1.4, 0], [-1.33, 0], [-1.05, -.22], [-.77, 0]], Lz, M.concrete()), 2, 'grow', { axis: 'z' });
    ctx.add(K.rain({ w: 11, d: Lz, top: 6.5, n: 300, x: -1.5, floor: x => x < -4.4 ? 3 : x < -1.4 ? (x + 1.4) / -1 : 0 }), 0, 'fade');
    ctx.add(K.flow([v3(-4.4, 3.05, 0), v3(-1.4, .05, 0)], { n: 160, spread: 1, sx: .1, sz: 9, color: 0xc9853a, speed: 1.3 }), [0], 'fade');
    ctx.add(K.flow([v3(-6.8, 3.05, 0), v3(-5.3, 2.8, 0)], { n: 90, sz: 9, sx: .1, spread: 1, speed: 1 }), 1, 'fade');
    ctx.add(K.flow([v3(-5.3, 2.8, -5), v3(-5.3, 2.8, 5)], { n: 70, spread: .2, speed: 2.2 }), 1, 'fade');
    ctx.add(K.flow([v3(-1.05, -.15, -5), v3(-1.05, -.15, 5)], { n: 70, spread: .2, speed: 2.2 }), 2, 'fade');
    ctx.add(K.tag('Zanja de coronación', { pos: [-5.3, 3.4, -3] }), 1, 'fade');
    ctx.add(K.tag('Cuneta', { pos: [-1.05, .5, -3] }), 2, 'fade');
    ctx.add(K.tag('Erosión', { pos: [-2.9, 1.9, 0], color: '#e0b07a' }), [0], 'fade');
  });

  /* ---------- Plataformas: drenaje superficial / perimetral / industrial ---------- */
  F.plataforma = (v = {}) => K.make({ pos: [9, 9, 11], target: [0, 0, 0] }, [
    ['Plataforma', v.ind ? 'Área industrial con edificaciones, patios y vías internas.' : 'Superficie que recibe lluvia y debe drenar sin encharcarse.'],
    ['Pendientes y escorrentía', 'Pendientes transversales dirigen el agua hacia los bordes.'],
    [v.perim ? 'Canales perimetrales' : 'Canales colectores', 'Canales en el perímetro recogen la escorrentía y la conducen al punto bajo.'],
    ['Descarga controlada', 'El agua llega a un sedimentador o a una estructura de entrega antes de salir del sitio.']
  ], ctx => {
    ctx.add(K.base(13, 10, .4));
    const W = 8, D = 6;
    ctx.add(K.box(W, .2, D, M.std(0x5f7480, { roughness: .9 }), 0, 0, 0));
    if (v.ind) [[-2.2, -1.2, 2, 1.4, 1.6], [1.6, -1.5, 2.4, 1.2, 1.2], [1.8, 1.4, 1.6, .9, 1.4], [-2.4, 1.5, 1.4, 1, .8]].forEach(([x, z, w, h, d]) => ctx.add(K.box(w, h, d, M.concrete(0xdfe8ec), x, .2, z), 0, 'grow'));
    const arrows = new T.Group();
    for (let x = -3; x <= 3.01; x += 1.5) for (let z = -2; z <= 2.01; z += 2) { const dir = Math.abs(x / W) > Math.abs(z / D) ? v3(Math.sign(x) || 1, 0, 0) : v3(0, 0, Math.sign(z) || 1); arrows.add(K.arrow(v3(x, .3, z), dir, .7, 0xffb454, .18)); }
    ctx.add(arrows, [1], 'fade');
    const ch = new T.Group(), c = .3;
    [[0, -D / 2 - c / 2, W + 2 * c, c], [0, D / 2 + c / 2, W + 2 * c, c]].forEach(([x, z, w, d]) => { ch.add(K.box(w, .25, d, M.concrete(), x, -.05, z), K.box(w * .98, .06, d * .5, M.water(.8), x, .14, z)); });
    [[-W / 2 - c / 2, 0, c, D], [W / 2 + c / 2, 0, c, D]].forEach(([x, z, w, d]) => { ch.add(K.box(w, .25, d, M.concrete(), x, -.05, z), K.box(w * .5, .06, d, M.water(.8), x, .14, z)); });
    ctx.add(ch, 2, 'grow');
    ctx.add(K.rain({ w: W, d: D, top: 5, n: 220, floor: () => .22 }), 0, 'fade');
    ctx.add(swarm(160, { size: .1 }, (s, dt, init) => {
      if (init || s.t > 1) { s.x0 = R(-W / 2, W / 2); s.z0 = R(-D / 2, D / 2); s.t = init ? Math.random() : 0;
        const ex = Math.abs(s.x0) / (W / 2) > Math.abs(s.z0) / (D / 2); s.x1 = ex ? Math.sign(s.x0) * W / 2 : s.x0; s.z1 = ex ? s.z0 : Math.sign(s.z0) * D / 2; }
      s.t += dt * .5; s.x = s.x0 + (s.x1 - s.x0) * s.t; s.z = s.z0 + (s.z1 - s.z0) * s.t; s.y = .26;
    }), [1, 2, 3], 'fade');
    const out = v3(W / 2 + c / 2, .18, D / 2 + c / 2);
    [[v3(-W / 2 - c / 2, .18, -D / 2 - c / 2), v3(W / 2 + c / 2, .18, -D / 2 - c / 2), out], [v3(-W / 2 - c / 2, .18, -D / 2), v3(-W / 2 - c / 2, .18, D / 2 + c / 2), out]].forEach(p => ctx.add(K.flow(p, { n: 60, spread: .1, speed: 1.8 }), 2, 'fade'));
    ctx.add(K.box(1.8, .5, 1.6, M.concrete(0x9fb0b7), 5.6, -.3, 3.6), 3, 'pop');
    const pond = K.box(1.5, .35, 1.3, M.water(.8), 5.6, -.15, 3.6); ctx.add(pond, 3, 'grow');
    ctx.add(K.flow([out, v3(5.6, .2, 3.6)], { n: 30, spread: .1, speed: 1.2 }), 3, 'fade');
    ctx.add(K.tag('Sedimentador', { pos: [5.6, .8, 3.6] }), 3, 'fade');
    if (v.perim) ctx.add(K.tag('Canal perimetral', { pos: [0, .7, -D / 2 - .3], color: '#ffb454' }), 2, 'fade');
  });

  /* ---------- Drenaje de vías ---------- */
  F.via = () => K.make({ pos: [9, 6.5, 9], target: [0, 0, 0] }, [
    ['Vía', 'La vía cruza el terreno y corta el drenaje natural.'],
    ['Cunetas', 'A ambos lados recogen el agua de la calzada y de los taludes.'],
    ['Alcantarilla', 'Una obra de paso devuelve el agua al cauce natural bajo la vía.'],
    ['En operación', 'Con lluvia, el sistema entrega todo el caudal sin afectar la vía.']
  ], ctx => {
    ctx.add(K.base(12, 11, .4, 0x173a4a));
    const emb = K.extrude([[-2.2, 0], [2.2, 0], [1.3, .55], [-1.3, .55]], 11, M.std(0x3f5f52)); ctx.add(emb);
    ctx.add(K.box(2.6, .03, 11, M.std(0x2b3a44), 0, .55, 0));
    for (let z = -5; z < 5.5; z += 1) ctx.add(K.box(.08, .01, .5, M.basic(0xffd27a), 0, .59, z));
    const cun = sd => { const g = new T.Group(); g.add(K.box(.35, .08, 11, M.concrete(), sd * 2.45, 0, 0), K.box(.18, .04, 11, M.water(.85), sd * 2.45, .07, 0)); return g; };
    ctx.add(cun(-1), 1, 'grow'); ctx.add(cun(1), 1, 'grow');
    const pipe = K.cyl(.3, .3, 5.6, M.steel(0xb0bec5), 0, 0, 0, 24, true); pipe.rotation.z = Math.PI / 2; pipe.position.set(2.8, .3, 1); ctx.add(pipe, 2, 'pop');
    [-2.85, 2.85].forEach(x => ctx.add(K.box(.2, .8, 1.4, M.concrete(), x, 0, 1), 2, 'pop'));
    ctx.add(K.box(3, .05, .7, M.water(.8), -4.4, 0, 1), 2, 'fade'); ctx.add(K.box(3, .05, .7, M.water(.8), 4.4, 0, 1), 2, 'fade');
    ctx.add(K.rain({ w: 9, d: 11, top: 5, n: 200, floor: () => .3 }), 3, 'fade');
    [-1, 1].forEach(sd => { ctx.add(K.flow([v3(sd * 2.45, .12, -5.5), v3(sd * 2.45, .12, 1)], { n: 50, spread: .08, speed: 1.8 }), 1, 'fade'); ctx.add(K.flow([v3(sd * 2.45, .12, 5.5), v3(sd * 2.45, .12, 1)], { n: 50, spread: .08, speed: 1.8 }), 1, 'fade'); });
    ctx.add(K.flow([v3(-5.8, .08, 1), v3(-2.5, .2, 1), v3(2.5, .2, 1), v3(5.8, .08, 1)], { n: 90, spread: .25, sy: .1, speed: 2 }), 2, 'fade');
    ctx.add(K.tag('Alcantarilla', { pos: [-2.85, 1.1, 1] }), 2, 'fade'); ctx.add(K.tag('Cuneta', { pos: [2.45, .5, -3.5] }), 1, 'fade');
  });

  /* ---------- Alcantarillas ---------- */
  F.alcantarilla = (v = {}) => K.make({ pos: [7, 5, 8], target: [0, .5, 0] }, [
    ['Terraplén', 'La vía atraviesa una corriente sobre un terraplén.'],
    ['Tubería', 'Diámetro, pendiente y material se eligen para el caudal de diseño.'],
    ['Cabezales y aletas', 'Protegen el terraplén y guían el flujo a la entrada y la salida.'],
    v.cap ? ['Capacidad', 'Se eleva el caudal hasta el nivel máximo admisible aguas arriba (HW/D).'] : ['Creciente', 'Con la creciente de diseño el agua sube a la entrada sin sobrepasar la vía.']
  ], ctx => {
    ctx.add(K.base(11, 10, .4));
    const emb = K.extrude([[-3, 0], [3, 0], [1.1, 1.6], [-1.1, 1.6]], 9, M.std(0x3f5f52)); emb.rotation.y = Math.PI / 2; ctx.add(emb);
    const road = K.box(9, .05, 2.3, M.std(0x2b3a44), 0, 1.6, 0); ctx.add(road);
    ctx.add(K.box(1.2, .04, 10, M.water(.75), 0, 0, 0), 0, 'fade');
    const pipe = K.cyl(.45, .45, 6.4, M.steel(0xb0bec5), 0, 0, 0, 32, true); pipe.rotation.x = Math.PI / 2; pipe.position.set(0, .45, -3.2); ctx.add(pipe, 1, "grow");
    [-3.25, 3.25].forEach(z => { const hw = K.box(2.4, 1.3, .2, M.concrete(), 0, 0, z); ctx.add(hw, 2, 'grow');
      [-1, 1].forEach(sd => { const w = K.box(.15, 1, 1.4, M.concrete(), sd * 1.25, 0, z + Math.sign(z) * .7); w.rotation.y = sd * Math.sign(z) * .45; ctx.add(w, 2, 'grow'); }); });
    const hw = K.box(4, 1, 3, M.water(.6), 0, 0, -5); ctx.add(hw, 3, 'grow');
    ctx.add(K.flow([v3(0, .3, -5), v3(0, .45, -3.2), v3(0, .45, 3.2), v3(0, .15, 5)], { n: 140, spread: .45, sy: .4, speed: 2.2 }), 1, 'fade');
    ctx.add(K.tag(v.cap ? 'HW/D = 1.2' : 'Nivel aguas arriba', { pos: [0, 1.4, -4.5], color: '#ffb454' }), 3, 'fade');
    let lv = 0, tg = 0;
    return { set: s => { tg = s >= 3 ? (v.cap ? 1.15 : .85) : .3; }, update: (t, dt) => { lv = L.ap(lv, tg, dt, 2); hw.scale.y = Math.max(.01, lv); },
      stats: s => s >= 3 ? [['Diámetro', '0.90 m'], ['Caudal', v.cap ? '2.4 m³/s' : '1.6 m³/s'], ['HW/D', v.cap ? '1.20' : '0.85'], ['Control', 'Entrada']] : null };
  });

  /* ---------- Conducciones por tubería ---------- */
  F.tuberia = (v = {}) => K.make({ pos: [0, 6, 13], target: [0, 1, 0] }, [
    ['Perfil del terreno', 'El trazado se ajusta a la topografía entre la fuente y la entrega.'],
    ['Tubería', 'Diámetro y material según caudal, presión y velocidad.'],
    ['Línea piezométrica', 'Indica la energía disponible a lo largo de la conducción.'],
    ['Presiones y válvulas', 'Ventosas en puntos altos, purgas en puntos bajos y presiones dentro del rango admisible.']
  ], ctx => {
    const prof = x => 1.5 - .25 * x + .55 * Math.sin(x * .9) + .2 * Math.sin(x * 2.1);
    const pts = []; for (let x = -6; x <= 6.0001; x += .25) pts.push([x, prof(x)]);
    ctx.add(K.extrude([[-6, -.6], ...pts, [6, -.6]], 2.5, M.std(0x2f5a4a, { roughness: 1 })));
    const pp = pts.map(([x, y]) => v3(x, y + .3, 0));
    ctx.add(K.tube(pp, .12, M.steel(v.retorno ? 0x8a7a6a : 0xb0bec5)), 1, 'grow', { axis: 'x' });
    for (let x = -5.5; x <= 5.5; x += 1) ctx.add(K.box(.18, .3, .35, M.concrete(), x, prof(x), 0), 1, 'fade');
    ctx.add(K.flow(pp, { n: 120, spread: .05, size: .13, speed: 2.2, color: v.retorno ? L.SUN : L.FOAM }), 1, 'fade');
    const hgl = [v3(-6, prof(-6) + 2.4, 0), v3(6, prof(6) + .9, 0)];
    ctx.add(K.line(hgl, 0x2fd4d0, 1, true), 2, 'fade');
    ctx.add(K.tag('Línea piezométrica', { pos: [-3.5, prof(-6) + 2.3, 0] }), 2, 'fade');
    for (let x = -5; x <= 5; x += 1) { const yp = prof(x) + .3, yh = hgl[0].y + (hgl[1].y - hgl[0].y) * (x + 6) / 12; ctx.add(K.cyl(.025, .025, Math.max(.05, yh - yp), M.basic(0xffb454), x, yp, 0), 3, 'grow'); }
    [[-3.5, 'Purga'], [-1.6, 'Ventosa'], [1.9, 'Purga']].forEach(([x, n]) => { const s = new T.Mesh(new T.SphereGeometry(.16, 16, 12), M.std(n === 'Purga' ? 0x3b82f6 : 0xffb454, { emissive: 0x222222 })); s.position.set(x, prof(x) + .45, 0); ctx.add(s, 3, 'pop'); });
    if (v.retorno) ctx.add(K.tag('Agua de retorno', { pos: [-5, prof(-5) + .9, 0], color: '#ffb454' }), 1, 'fade');
  });

  /* ---------- Drenaje pluvial urbano ---------- */
  F.pluvial = (v = {}) => K.make({ pos: [10, 9, 10], target: [0, -.3, 0] }, [
    ['Lluvia', 'La lluvia cae sobre techos, vías y zonas duras que no infiltran.'],
    ['Sumideros', 'El agua corre por las cunetas de las calles hasta los sumideros.'],
    [v.model ? 'Modelo de la red' : 'Red de colectores', v.model ? 'Pozos y tramos forman el modelo: se verifica cada tubería para el aguacero de diseño.' : 'Tuberías subterráneas conectan pozos de inspección y conducen el agua.'],
    ['Descarga', 'La red entrega a un cauce o estructura de descarga con protección.']
  ], ctx => {
    const top = K.box(11, .2, 11, M.std(0x2f4752), 0, -.2, 0); ctx.add(top, [0, 1], 'fade');
    const glass = K.box(11, .2, 11, M.ghost(0x2f4752, .25), 0, -.2, 0); ctx.add(glass, 2, 'fade');
    ctx.add(K.box(11, .02, 1.6, M.std(0x1f2b33), 0, 0, 0)); ctx.add(K.box(1.6, .02, 11, M.std(0x1f2b33), 0, 0, 0));
    [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(([x, z]) => { for (let k = 0; k < 3; k++) ctx.add(K.box(1.1, R(.6, 1.8), 1.1, M.concrete(0xdfe8ec), x + (k - 1) * 1.3, 0, z + (k % 2 ? .8 : -.8)), 0, 'grow'); });
    const mh = [[-4.5, 0], [-1.5, 0], [1.5, 0], [4.5, 0], [0, -4.5], [0, -1.5], [0, 1.5], [0, 4.5]];
    mh.forEach(([x, z]) => ctx.add(K.cyl(.22, .22, 1.2, M.concrete(0x9fb0b7), x * 1 + (z ? .9 : 0), -1.2, z + (x ? .9 : 0)), 2, 'grow'));
    mh.forEach(([x, z]) => ctx.add(K.box(.3, .03, .3, M.std(0x111111), x + (z ? .9 : 0), .02, z + (x ? .9 : 0)), 1, 'pop'));
    const pipeL = [v3(-5.5, -1, .9), v3(5.5, -1.1, .9)], pipeV = [v3(.9, -1, -5.5), v3(.9, -1.05, .9)];
    ctx.add(K.tube(pipeL, .14, M.steel(0xb0bec5)), 2, 'grow', { axis: 'x' }); ctx.add(K.tube(pipeV, .12, M.steel(0xb0bec5)), 2, 'grow', { axis: 'z' });
    ctx.add(K.rain({ w: 10, d: 10, top: 5, n: 280, floor: () => 0 }), 0, 'fade');
    ctx.add(K.flow([v3(-5, .05, .75), v3(-1.5, .05, .75)], { n: 40, spread: .06, speed: 1.4 }), 1, 'fade');
    ctx.add(K.flow([v3(.75, .05, -5), v3(.75, .05, -1.5)], { n: 40, spread: .06, speed: 1.4 }), 1, 'fade');
    ctx.add(K.flow([...pipeV, v3(5.5, -1.1, .9)], { n: 60, spread: .06, speed: 2 }), 2, 'fade');
    ctx.add(K.flow(pipeL, { n: 70, spread: .06, speed: 2 }), 2, 'fade');
    ctx.add(K.box(1.2, .6, 2, M.concrete(), 6, -1.3, .9), 3, 'pop');
    ctx.add(K.flow([v3(5.5, -1.1, .9), v3(6.6, -1.2, .9), v3(7.4, -1.25, .9)], { n: 40, spread: .3, speed: 1.5 }), 3, 'fade');
    if (v.model) mh.forEach(([x, z], i) => ctx.add(K.tag(`P-${i + 1}`, { pos: [x + (z ? .9 : 0), .1, z + (x ? .9 : 0)], h: .26 }), 2, 'fade'));
    ctx.add(K.tag('Descarga', { pos: [6, -.5, .9], color: '#ffb454' }), 3, 'fade');
  });

  /* ---------- Drenaje subsuperficial ---------- */
  F.subdren = () => K.make({ pos: [7, 5, 9], target: [0, -.6, 0] }, [
    ['Nivel freático alto', 'El agua subterránea satura el suelo y afecta la estabilidad y la capacidad de soporte.'],
    ['Subdrenes', 'Tuberías perforadas en zanjas filtrantes bajo la superficie.'],
    ['Abatimiento', 'El nivel freático baja entre los drenes: el suelo queda más seco y firme.'],
    ['Flujo hacia los drenes', 'El agua captada se conduce por los drenes hasta su descarga.']
  ], ctx => {
    [[0x6b5540, 0], [0x57452f, -.8], [0x463826, -1.6]].forEach(([c, y]) => ctx.add(K.box(10, .8, 6, M.std(c, { roughness: 1, transparent: true, opacity: .55, depthWrite: false }), 0, y - .8, 0)));
    ctx.add(K.box(10, .06, 6, M.std(0x2f5a4a), 0, 0, 0));
    const n = 60, geo = new T.PlaneGeometry(10, 6, n, 4); geo.rotateX(-Math.PI / 2);
    const tbl = new T.Mesh(geo, M.water(.55)); ctx.add(tbl, 0, 'fade');
    const drains = [-2.5, 2.5];
    drains.forEach(x => { const d = K.cyl(.13, .13, 6, M.std(0xffb454, { emissive: 0x3a2000 }), x, 0, 0, 16); d.rotation.x = Math.PI / 2; d.position.set(x, -1.6, -3); ctx.add(d, 1, 'pop');
      ctx.add(K.box(.6, 1.3, 6, M.ghost(0xc9fbf6, .15), x, -2.1, 0), 1, 'fade'); });
    drains.forEach(x => { ctx.add(K.flow([v3(x - 1.6, -.8, 0), v3(x, -1.55, 0)], { n: 40, sz: 5.6, spread: 1, speed: .7 }), 3, 'fade'); ctx.add(K.flow([v3(x + 1.6, -.8, 0), v3(x, -1.55, 0)], { n: 40, sz: 5.6, spread: 1, speed: .7 }), 3, 'fade'); ctx.add(K.flow([v3(x, -1.6, -3), v3(x, -1.6, 3)], { n: 30, spread: .05, speed: 1.6 }), 3, 'fade'); });
    let f = 0, tg = 0, last = -1;
    const apply = () => { const p = geo.attributes.position; for (let q = 0; q < p.count; q++) { const x = p.getX(q); let y = -.25; const dep = drains.reduce((a, dx) => a + Math.exp(-((x - dx) ** 2) / 1.6), 0); y = -.25 - f * (.6 + .7 * Math.min(1, dep)); p.setY(q, y); } p.needsUpdate = true; geo.computeVertexNormals(); };
    apply();
    return { set: s => { tg = s >= 2 ? 1 : 0; }, update: (t, dt) => { f = L.ap(f, tg, dt, 2); if (Math.abs(f - last) > .002) { last = f; apply(); } },
      legend: () => [['#2fd4d0', 'Nivel freático']] };
  });

  /* ---------- Filtros y drenes franceses ---------- */
  F.dren = () => K.make({ pos: [6, 4.5, 7], target: [0, -1, 0] }, [
    ['Excavación', 'Zanja con el ancho y la profundidad que define el diseño.'],
    ['Geotextil', 'Separa el suelo del material filtrante para que no se colmate.'],
    ['Material filtrante', 'Grava limpia y bien gradada que deja pasar el agua.'],
    ['Tubería y flujo', 'La tubería perforada recoge el agua y la conduce a la descarga.']
  ], ctx => {
    const Lz = 6;
    ctx.add(K.extrude([[-4, -3], [4, -3], [4, 0], [.6, 0], [.6, -2.2], [-.6, -2.2], [-.6, 0], [-4, 0]], Lz, M.std(0x6b5540, { roughness: 1 })));
    ctx.add(K.box(8, .05, Lz, M.std(0x2f5a4a), 0, 0, 0));
    ctx.add(K.extrude([[-.6, 0], [-.6, -2.2], [.6, -2.2], [.6, 0], [.56, 0], [.56, -2.16], [-.56, -2.16], [-.56, 0]], Lz, M.std(0xe8f0f2, { transparent: true, opacity: .85 })), 1, 'grow', { axis: 'y' });
    const gn = 520, geo = new T.IcosahedronGeometry(.08, 0), gr = new T.InstancedMesh(geo, M.rock(.62), gn), m4 = new T.Matrix4();
    for (let k = 0; k < gn; k++) { m4.makeRotationFromEuler(new T.Euler(R(0, 3), R(0, 3), 0)); m4.setPosition(R(-.5, .5), R(-2.1, -.15), R(-Lz / 2, Lz / 2)); gr.setMatrixAt(k, m4); }
    ctx.add(gr, 2, 'drop', { h: 2.5 });
    const pipe = K.cyl(.18, .18, Lz, M.std(0xffb454, { emissive: 0x3a2000 }), 0, 0, 0, 20); pipe.rotation.x = Math.PI / 2; pipe.position.set(0, -1.9, -Lz / 2); ctx.add(pipe, 3, 'pop');
    [-1, 1].forEach(sd => ctx.add(K.flow([v3(sd * 3, -1, 0), v3(sd * .6, -1.4, 0), v3(0, -1.9, 0)], { n: 60, sz: 5.6, spread: 1, sx: .05, speed: .8 }), 3, 'fade'));
    ctx.add(K.flow([v3(0, -1.9, -Lz / 2), v3(0, -1.9, Lz / 2)], { n: 40, spread: .08, speed: 1.6 }), 3, 'fade');
  });

  /* ---------- Disipadores de energía ---------- */
  F.disipador = () => K.make({ pos: [7, 6, 9], target: [0, 1, 0] }, [
    ['Rápida', 'El agua debe bajar un desnivel importante sin destruir la estructura ni el terreno.'],
    ['Escalones', 'Cada escalón rompe el flujo y disipa parte de la energía.'],
    ['Pozo de disipación', 'Un tanque con dados y umbral fuerza un resalto hidráulico controlado.'],
    ['Flujo controlado', 'El agua sale tranquila y sin capacidad de socavar aguas abajo.']
  ], ctx => {
    ctx.add(K.base(12, 7, .4));
    const steps = 8, x0 = -5, x1 = 0, y0 = 3.2;
    ctx.add(K.extrude([[-6, 0], [x0, y0], [-6, y0]], 6, M.std(0x2f5a4a)));
    const path = [v3(-6, y0 + .1, 0)];
    for (let k = 0; k < steps; k++) {
      const x = x0 + k * (x1 - x0) / steps, y = y0 - (k + 1) * y0 / steps, w = (x1 - x0) / steps;
      ctx.add(K.box(w, y + .05, 1.6, M.concrete(), x + w / 2, 0, 0), 1, 'grow');
      path.push(v3(x + .05, y + y0 / steps + .1, 0), v3(x + w, y + .12, 0));
    }
    ctx.add(K.box(Math.abs(x0) + .2, y0, .12, M.ghost(0xc9fbf6, .18), (x0 + x1) / 2, 0, -.86)); ctx.add(K.box(Math.abs(x0) + .2, y0, .12, M.ghost(0xc9fbf6, .18), (x0 + x1) / 2, 0, .86));
    ctx.add(K.box(4, .1, 2.2, M.concrete(), 2, -.1, 0), 2, 'grow');
    [-1.15, 1.15].forEach(z => ctx.add(K.box(4, .9, .12, M.concrete(), 2, -.1, z), 2, 'grow'));
    [[1.1, -.5], [1.1, .1], [1.1, .7], [1.7, -.2], [1.7, .4]].forEach(([x, z]) => ctx.add(K.box(.25, .3, .25, M.concrete(0xbfcbd1), x, 0, z - .1), 2, 'pop'));
    ctx.add(K.box(.25, .35, 2.2, M.concrete(0xbfcbd1), 3.8, 0, 0), 2, 'pop');
    ctx.add(K.flow(path, { n: 120, spread: .9, sx: .1, speed: 3 }), 0, 'fade');
    ctx.add(swarm(140, { size: .13 }, (s, dt, init) => { if (init || s.l <= 0) { s.x = R(.2, 3.6); s.y = R(.05, .55); s.z = R(-.9, .9); s.l = R(.3, 1); } s.l -= dt; s.x += R(-1, 1) * dt * 2; s.y += R(-1, 1.4) * dt * 2; s.z += R(-1, 1) * dt * 2; }), 3, 'fade');
    ctx.add(K.flow([v3(3.9, .3, 0), v3(6, .1, 0)], { n: 50, spread: .9, sy: .1, speed: 1 }), 3, 'fade');
    ctx.add(K.tag('Resalto hidráulico', { pos: [2, 1.3, 0], color: '#ffb454' }), 3, 'fade');
  });

  /* ---------- Control de erosión ---------- */
  F.erosion = () => K.make({ pos: [9, 7, 10], target: [0, .8, 0] }, [
    ['Erosión activa', 'La escorrentía concentrada abre cárcavas y arrastra sedimento.'],
    ['Trinchos y diques', 'Barreras escalonadas reducen la velocidad del agua y retienen sedimento.'],
    ['Revegetación', 'La cobertura vegetal protege el suelo de forma permanente.'],
    ['Ladera estable', 'El agua baja limpia y lenta: la cárcava deja de crecer.']
  ], ctx => {
    const fn = (x, z) => .32 * (5 - z) * .6 - .9 * Math.exp(-(x * x) / .5) * (1 - (z + 5) / 14) + .08 * Math.sin(x * 2 + z) + .04 * Math.cos(x * 5);
    const g = L.makeGrid(70, 10, fn), geo = L.terrainGeo(g, 1);
    L.paint(geo, k => { const j = k % g.N, x = g.x(j); return Math.abs(x) < .7 ? new T.Color(0x8a5a32) : L.ramp(L.R([[0, '#2b4a3c'], [1, '#5c7a5a']]), (g.H[k] - g.mn) / (g.mx - g.mn)); });
    ctx.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))); ctx.add(L.skirt(g, 1, -.8, 0x0a1c2a));
    const gully = []; for (let z = -5; z <= 5; z += .3) gully.push(v3(0, fn(0, z) + .08, z));
    const sed = ctx.add(K.flow(gully, { n: 160, spread: .4, sy: .05, speed: 2.2, color: 0xc9853a }), 0, 'fade');
    for (let z = -3.5; z <= 3.6; z += 1.4) ctx.add(K.box(1.4, .28, .1, M.std(0x8b6b4a), 0, fn(0, z) - .05, z), 1, 'drop', { h: 2 });
    const veg = new T.Group();
    for (let k = 0; k < 90; k++) { const x = R(-4.6, 4.6), z = R(-4.6, 4.6); if (Math.abs(x) < .5) continue; const c = new T.Mesh(new T.ConeGeometry(R(.1, .2), R(.3, .6), 6), M.std(k % 3 ? 0x3f8f4f : 0x5fae5f)); c.position.set(x, fn(x, z) + .2, z); veg.add(c); }
    ctx.add(veg, 2, 'pop');
    return { set: s => { sed.material.color.set(s >= 3 ? 0x2fd4d0 : 0xc9853a); sed.userData.speed = s >= 1 ? 1 : 2.2; } };
  });

  /* ---------- Minería: aguas de contacto y no contacto ---------- */
  const pit = (r0 = .6, r1 = 2.6, h = 1.2, steps = 5) => {
    const pts = [v3(0, .05, 0), v3(r0, .05, 0)];
    for (let k = 1; k <= steps; k++) { const r = r0 + (r1 - r0) * k / steps, y = h * k / steps; pts.push(v3(r - .12, y, 0), v3(r, y, 0)); }
    pts.push(v3(r1 + .7, 0, 0));
    return new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p.x, p.y)), 48), M.std(0x8a6a4a, { side: T.DoubleSide, roughness: 1, flatShading: true }));
  };
  F.contacto = (v = {}) => K.make({ pos: [9, 9, 11], target: [0, .3, 0] }, v.hidro ? [
    ['Área minera', 'Tajo, depósitos y plantas ocupan varias microcuencas.'],
    ['Cuencas aportantes', 'Se delimitan las áreas que drenan hacia cada componente de la mina.'],
    ['Caudales de diseño', 'Para cada cuenca se estiman caudales máximos y volúmenes de lluvia.'],
    ['Manejo de aguas', 'Con esos caudales se dimensionan desvíos, canales y piscinas.']
  ] : [
    ['Operación minera', 'Tajo y depósito de estériles en medio de la escorrentía natural.'],
    ['Agua de no contacto', 'El agua limpia de las laderas se desvía alrededor de la operación.'],
    ['Agua de contacto', 'El agua que toca el tajo o los depósitos se recoge por separado.'],
    ['Tratamiento y descarga', 'Solo el agua de contacto pasa por sedimentación y tratamiento antes de salir.']
  ], ctx => {
    ctx.add(K.base(13, 11, .4, 0x173a4a));
    const p = pit(); p.position.set(-1.5, 0, -.5); ctx.add(p);
    const dump = K.cyl(.6, 2, 1.3, M.std(0x9a7b5a, { flatShading: true }), 3, 0, -2.2, 8); ctx.add(dump);
    const ring = []; for (let a = -.2; a <= 3.5; a += .15) ring.push(v3(-1.5 + Math.cos(a + 1.3) * 4.6, .1, -.5 - Math.sin(a + 1.3) * 4.2));
    ctx.add(K.tube(ring, .14, M.concrete()), v.hidro ? 3 : 1, 'grow');
    ctx.add(K.flow(ring, { n: 90, spread: .06, size: .14, speed: 1.8 }), v.hidro ? 3 : 1, 'fade');
    const pond = K.box(2, .3, 1.5, M.dirty(.85), 3.8, 0, 3.3); ctx.add(K.box(2.3, .4, 1.8, M.concrete(0x9fb0b7), 3.8, -.05, 3.3), v.hidro ? 3 : 2, 'pop'); ctx.add(pond, v.hidro ? 3 : 2, 'grow');
    ctx.add(K.flow([v3(-1.5, .1, -.5), v3(.5, .3, 1.5), v3(3.8, .3, 3.3)], { n: 60, spread: .2, color: 0xc9853a, speed: 1.4 }), v.hidro ? 3 : 2, 'fade');
    ctx.add(K.flow([v3(3, 1.2, -2.2), v3(3.4, .2, .5), v3(3.8, .3, 3.3)], { n: 50, spread: .25, color: 0xc9853a, speed: 1.4 }), v.hidro ? 3 : 2, 'fade');
    ctx.add(K.flow([v3(3.8, .3, 3.3), v3(5.6, .1, 4.6), v3(6.5, .05, 5.2)], { n: 40, spread: .15, speed: 1.3 }), 3, 'fade');
    ctx.add(K.rain({ w: 12, d: 10, top: 6, n: 260, floor: () => .1 }), 0, 'fade');
    if (v.hidro) {
      [[-1.5, -.5, 3.4, 0x2fd4d0, 'Cuenca tajo'], [3, -2.2, 2.6, 0xffb454, 'Cuenca depósito'], [1.5, 3, 2.2, 0x8fe8e0, 'Cuenca planta']].forEach(([x, z, r, c, n]) => {
        ctx.add(K.cyl(r, r, .03, M.glow(c, .3), x, .02, z, 48), 1, 'pop'); ctx.add(K.tag(n, { pos: [x, 1.6, z] }), 1, 'fade');
      });
      ctx.add(K.tag('Q100 = 6.4 m³/s', { pos: [-1.5, 2.3, -.5], color: '#ffb454' }), 2, 'fade');
      ctx.add(K.tag('Q100 = 3.1 m³/s', { pos: [3, 2.3, -2.2], color: '#ffb454' }), 2, 'fade');
    } else {
      ctx.add(K.tag('Desvío de agua limpia', { pos: [-5, .8, -2] }), 1, 'fade');
      ctx.add(K.tag('Agua de contacto', { pos: [1.2, 1, 1.5], color: '#e0b07a' }), 2, 'fade');
    }
    return { set: s => pond.material.color.set(s >= 3 && !v.hidro ? 0x2fd4d0 : 0xc9853a), legend: s => !v.hidro && s >= 1 ? [['#c9fbf6', 'No contacto'], ...(s >= 2 ? [['#c9853a', 'Contacto']] : [])] : null };
  });

  /* ---------- Botaderos y ZODMES ---------- */
  F.botadero = () => K.make({ pos: [10, 8, 10], target: [0, 1, 0] }, [
    ['Depósito', 'Material sobrante dispuesto en terrazas sobre la ladera.'],
    ['Subdrenes de fondo', 'Antes de llenar se construyen drenes que evacúan el agua del interior.'],
    ['Canales en bermas', 'Cada terraza tiene un canal que recoge la escorrentía de su talud.'],
    ['Entrega', 'Una rápida conduce el agua hasta una piscina de sedimentación al pie.']
  ], ctx => {
    ctx.add(K.base(12, 11, .4));
    const tiers = [[7, 6, 0], [5.6, 4.8, .9], [4.2, 3.6, 1.8], [2.8, 2.4, 2.7]];
    tiers.forEach(([w, d, y], k) => ctx.add(K.box(w, .9, d, M.std(k % 2 ? 0x8a6a4a : 0x7a5d41, { roughness: 1, flatShading: true, transparent: true, opacity: 1 }), 0, y, -.6 - k * .2), 0, 'grow'));
    const fingers = new T.Group();
    [-2, 0, 2].forEach(x => fingers.add(K.tube([v3(x, .12, -3.4), v3(x * .5, .12, 3)], .12, M.rock(.6))));
    fingers.add(K.tube([v3(0, .12, -3.4), v3(0, .12, 3.6)], .16, M.rock(.65)));
    ctx.add(fingers, 1, 'fade');
    ctx.add(K.flow([v3(0, .15, -3.3), v3(0, .15, 3.8)], { n: 50, spread: .1, speed: 1.2 }), 1, 'fade');
    tiers.forEach(([w, d, y], k) => { if (k === 0) return; const zf = -.6 - k * .2 + d / 2 + .3; ctx.add(K.box(w, .08, .25, M.water(.9), 0, y, zf), 2, 'grow', { axis: 'x' }); ctx.add(K.flow([v3(-w / 2, y + .1, zf), v3(w / 2 + .2, y + .1, zf)], { n: 30, spread: .06, speed: 1.6 }), 2, 'fade'); });
    const chute = [v3(3.1, 2.8, .5), v3(3.6, 1.8, 1.2), v3(4, .9, 2), v3(4.2, .15, 3.2), v3(3.5, .15, 4.3)];
    ctx.add(K.tube(chute, .16, M.concrete()), 3, 'grow');
    ctx.add(K.flow(chute, { n: 60, spread: .06, speed: 2.4 }), 3, 'fade');
    ctx.add(K.box(2, .3, 1.4, M.water(.8), 2.6, 0, 4.6), 3, 'grow');
    ctx.add(K.rain({ w: 8, d: 7, top: 6, n: 220, floor: () => 1 }), 2, 'fade');
  });

  /* ---------- Relaves ---------- */
  F.relaves = () => K.make({ pos: [10, 8, 11], target: [0, .6, 0] }, [
    ['Presa de relaves', 'Un dique contiene los residuos finos del proceso minero.'],
    ['Playa y laguna', 'Los relaves forman una playa; el agua clarificada se acumula lejos de la presa.'],
    ['Sistema de decantación', 'Una torre recoge el agua de la laguna y la devuelve a la planta.'],
    ['Drenes e infiltraciones', 'Drenes bajo la presa controlan la línea de saturación y recogen las filtraciones.']
  ], ctx => {
    ctx.add(K.base(12, 12, .4));
    const dam = K.extrude([[-2, 0], [2, 0], [.5, 1.6], [-.5, 1.6]], 11, M.std(0x8a7a62, { flatShading: true })); dam.rotation.y = Math.PI / 2; dam.position.z = 2.2; ctx.add(dam, 0, 'grow');
    const beach = new T.Mesh(new T.PlaneGeometry(11, 6.5), M.std(0xbfae8a, { roughness: 1 })); beach.rotation.x = -Math.PI / 2 + .1; beach.position.set(0, 1.1, -1.4); ctx.add(beach, 1, 'fade');
    const lake = new T.Mesh(new T.PlaneGeometry(10, 3), M.water(.8)); lake.rotation.x = -Math.PI / 2; lake.position.set(0, 1.15, -3.5); ctx.add(lake, 1, 'fade');
    ctx.add(K.cyl(.25, .25, 1.8, M.concrete(), -1, 0, -3.5), 2, 'grow');
    const dp = [v3(-1, .1, -3.5), v3(-1, .1, 2.2), v3(-1, .1, 5.2)]; ctx.add(K.tube(dp, .1, M.steel()), 2, 'grow');
    ctx.add(K.flow([v3(-1, 1.2, -3.5), ...dp], { n: 50, spread: .05, speed: 1.6 }), 2, 'fade');
    [-3, 0, 3].forEach(x => ctx.add(K.tube([v3(x, .08, 0), v3(x, .08, 4.2)], .09, M.rock(.65)), 3, 'grow'));
    ctx.add(K.box(3, .3, 1.2, M.water(.8), 2.2, 0, 5), 3, 'grow');
    [-3, 0, 3].forEach(x => ctx.add(K.flow([v3(x, .4, .5), v3(x, .12, 3), v3(2.2, .2, 5)], { n: 25, spread: .1, speed: .9, color: 0xc9853a }), 3, 'fade'));
    ctx.add(K.line([v3(-5.5, 1.1, -.2), v3(-5.5, .5, 2), v3(-5.5, .1, 3.3)], 0x2fd4d0, 1, true), 3, 'fade');
    ctx.add(K.tag('Torre de decantación', { pos: [-1, 2.2, -3.5] }), 2, 'fade'); ctx.add(K.tag('Línea de saturación', { pos: [-5.5, 1.5, 1] }), 3, 'fade');
  });

  /* ---------- Sedimentadores y desarenadores ---------- */
  F.sedimentador = (v = {}) => K.make({ pos: [8, 7, 9], target: [0, 0, 0] }, [
    ['Estructura', v.des ? 'Tanque en concreto con transición, cámara de sedimentación y tolva.' : 'Piscina dimensionada para el caudal y el tamaño de partícula a retener.'],
    ['Ingreso', 'Una transición reduce la velocidad para que el flujo entre en calma.'],
    ['Sedimentación', 'Las partículas caen al fondo mientras el agua avanza lentamente.'],
    [v.des ? 'Lavado' : 'Salida clarificada', v.des ? 'La compuerta de fondo evacúa periódicamente los sedimentos acumulados.' : 'El agua sale clarificada por el vertedero de salida.']
  ], ctx => {
    ctx.add(K.base(12, 8, .4));
    const Lx = 7, Wz = 3, H = 1.4;
    ctx.add(K.box(Lx + .3, .15, Wz + .3, M.concrete(0xb9c7cd), 0, -.15, 0), 0, 'pop');
    [[0, -Wz / 2 - .07, Lx + .3, .14], [0, Wz / 2 + .07, Lx + .3, .14]].forEach(([x, z, w, d]) => ctx.add(K.box(w, H, d, M.concrete(), x, 0, z), 0, 'grow'));
    [[-Lx / 2 - .07, 0], [Lx / 2 + .07, 0]].forEach(([x, z]) => ctx.add(K.box(.14, H, Wz + .3, M.ghost(0xc9fbf6, .25), x, 0, z), 0, 'grow'));
    if (v.des) { const hop = K.extrude([[-1.5, 0], [1.5, 0], [0, -.8]], Lx - 1, M.concrete(0x9fb0b7)); hop.rotation.y = Math.PI / 2; hop.position.y = -.15; ctx.add(hop, 0, 'fade'); }
    ctx.add(K.box(Lx, H * .85, Wz, M.water(.35), 0, 0, 0), 1, 'grow');
    ctx.add(K.box(1.6, .5, 1, M.concrete(), -Lx / 2 - .9, .5, 0), 1, 'pop');
    const sludge = K.box(Lx * .9, .3, Wz * .95, M.std(0x8a6a4a), 0, 0, 0); ctx.add(sludge, 2, 'grow');
    ctx.add(swarm(220, { size: .1, color: 0xc9853a }, (s, dt, init) => { if (init || s.x > Lx / 2 || s.y < .25) { s.x = -Lx / 2 + R(0, init ? Lx : .3); s.y = R(.4, H * .8); s.z = R(-Wz / 2 + .1, Wz / 2 - .1); s.vy = R(.12, .3); } s.x += dt * .9; s.y -= dt * s.vy; }), 2, 'fade');
    ctx.add(K.flow([v3(-Lx / 2 - 1.6, .9, 0), v3(-Lx / 2, .9, 0)], { n: 40, spread: .5, speed: 1.4, color: 0xc9853a }), 1, 'fade');
    ctx.add(K.flow([v3(Lx / 2, 1.15, 0), v3(Lx / 2 + 2.5, .9, 0)], { n: 50, spread: .6, speed: 1.4 }), 3, 'fade');
    if (v.des) { ctx.add(K.flow([v3(0, -.5, 0), v3(0, -.6, Wz / 2 + 1.5)], { n: 40, spread: .2, speed: 1.6, color: 0xc9853a }), 3, 'fade'); ctx.add(K.tag('Compuerta de lavado', { pos: [0, .4, Wz / 2 + 1.2], color: '#ffb454' }), 3, 'fade'); }
    let sf = .2, tg = .2;
    return { set: s => { tg = v.des && s >= 3 ? .05 : s >= 2 ? .9 : .2; }, update: (t, dt) => { sf = L.ap(sf, tg, dt, .6); sludge.scale.y = Math.max(.05, sf); },
      stats: s => s >= 2 ? [['Partícula de diseño', v.des ? '0.2 mm' : '0.05 mm'], ['Velocidad de sedimentación', v.des ? '2.2 cm/s' : '0.2 cm/s'], ['Tiempo de retención', v.des ? '3 min' : '2.5 h'], ['Eficiencia', '80 %']] : null };
  });

  /* ---------- Cámara de carga ---------- */
  F.camara = () => K.make({ pos: [8, 6, 10], target: [0, 1.2, 0] }, [
    ['Canal de llegada', 'La conducción entrega el caudal a la cámara.'],
    ['Cámara de carga', 'Un tanque con volumen y sumergencia suficientes para alimentar la tubería sin vórtices.'],
    ['Aliviadero', 'Si la turbina reduce el caudal, el exceso sale por un vertedero lateral seguro.'],
    ['Tubería de presión', 'Desde la cámara el agua baja a presión hasta la casa de máquinas.']
  ], ctx => {
    ctx.add(K.base(13, 8, .4));
    ctx.add(K.box(4, 2, 3, M.std(0x2f5a4a), -3.5, 0, 0)); ctx.add(K.box(3, 2, 3, M.std(0x2f5a4a), -.5, 0, 0));
    ctx.add(K.box(4, .25, .8, M.concrete(), -3.8, 2, 0), 0, 'grow', { axis: 'x' }); ctx.add(K.box(3.8, .1, .6, M.water(.85), -3.8, 2.1, 0), 0, 'grow', { axis: 'x' });
    ctx.add(K.flow([v3(-5.6, 2.25, 0), v3(-1.9, 2.25, 0)], { n: 60, spread: .4, sy: .05, speed: 1.6 }), 0, 'fade');
    const tank = new T.Group(); tank.add(K.box(2.4, .15, 2.4, M.concrete(), -.6, 1.4, 0));
    [[-.6, -1.2, 2.4, .12], [-.6, 1.2, 2.4, .12]].forEach(([x, z, w, d]) => tank.add(K.box(w, 1.6, d, M.ghost(0xc9fbf6, .3), x, 1.4, z)));
    tank.add(K.box(.12, 1.6, 2.4, M.ghost(0xc9fbf6, .3), .6, 1.4, 0)); tank.add(K.box(2.2, 1.2, 2.2, M.water(.6), -.6, 1.55, 0));
    ctx.add(tank, 1, 'pop');
    ctx.add(K.box(.8, .12, .5, M.concrete(), -.6, 2.6, -1.5), 2, 'pop');
    ctx.add(K.flow([v3(-.6, 2.8, -1.2), v3(-.6, 2.7, -1.8), v3(-.6, .2, -3)], { n: 50, spread: .3, speed: 2 }), 2, 'fade');
    const pen = [v3(.6, 1.8, 0), v3(2, 1.2, 0), v3(4, .5, 0), v3(5.2, .35, 0)];
    ctx.add(K.tube(pen, .2, M.steel(0x5f7a88)), 3, 'grow');
    ctx.add(K.flow(pen, { n: 50, spread: .05, speed: 3 }), 3, 'fade');
    ctx.add(K.box(1.6, 1.2, 1.6, M.concrete(0xe6eef1), 5.6, 0, 0), 3, 'pop');
    ctx.add(K.tag('Aliviadero', { pos: [-.6, 3.1, -1.8] }), 2, 'fade'); ctx.add(K.tag('Casa de máquinas', { pos: [5.6, 1.6, 0] }), 3, 'fade');
  });

  /* ---------- Esquema completo de una PCH ---------- */
  F.pch = () => {
    const comps = [['Bocatoma', 'Capta el caudal de diseño del río mediante un azud y una rejilla.'],
      ['Desarenador', 'Retira la arena que desgastaría las turbinas.'],
      ['Conducción', 'Canal o tubería de baja pendiente que lleva el agua siguiendo la ladera.'],
      ['Cámara de carga', 'Tanque que alimenta la tubería de presión sin aire ni vórtices.'],
      ['Tubería de presión', 'Baja el agua por la máxima caída posible: ahí se gana la energía.'],
      ['Casa de máquinas', 'Turbina y generador convierten caudal y caída en electricidad.'],
      ['Descarga', 'El agua turbinada regresa al río aguas abajo.']];
    return K.make({ pos: [2, 12, 15], target: [0, .5, 0] }, comps, ctx => {
      const rz = x => 2.2 + .5 * Math.sin(x * .4);
      const fn = (x, z) => { const dz = z - rz(x); return -.42 * x + 1.4 * (1 - Math.exp(-dz * dz / 5)) - .4 * Math.exp(-dz * dz / .3) + .06 * Math.sin(x * 1.7 + z); };
      const g = L.makeGrid(90, 14, fn), geo = L.terrainGeo(g, 1);
      L.paint(geo, k => L.ramp(L.R([[0, '#0f3340'], [.4, '#2a5a4a'], [1, '#9fbf8f']]), (g.H[k] - g.mn) / (g.mx - g.mn)));
      ctx.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 }))); ctx.add(L.skirt(g, 1, -4, 0x0a1c2a));
      const wgeo = new T.PlaneGeometry(14, 1.2, 60, 2); wgeo.rotateX(-Math.PI / 2); const wp = wgeo.attributes.position;
      for (let q = 0; q < wp.count; q++) { const x = wp.getX(q); wp.setZ(q, wp.getZ(q) + rz(x)); wp.setY(q, fn(x, rz(x)) + .25); }
      ctx.add(new T.Mesh(wgeo, M.water(.7)));
      const riverP = []; for (let x = -7; x <= 7; x += .4) riverP.push(v3(x, fn(x, rz(x)) + .3, rz(x)));
      ctx.add(K.flow(riverP, { n: 160, spread: .5, sy: .05, speed: 2 }));
      const P = (x, z, dy = 0) => v3(x, fn(x, z) + dy, z);
      const bx = -5, b = P(bx, rz(bx));
      ctx.add(K.box(1.3, .5, .3, M.concrete(), b.x, b.y - .1, b.z), 0, 'pop');
      const d = P(-4, .6); ctx.add(K.box(1.2, .5, .7, M.concrete(), d.x, d.y, d.z), 1, 'pop');
      const canal = []; for (let x = -4; x <= 2; x += .5) { const z = .6 - (x + 4) * .12; canal.push(v3(x, fn(-4, .6) + .35 - (x + 4) * .05, z)); }
      ctx.add(K.tube(canal, .12, M.concrete()), 2, 'grow');
      const c = canal[canal.length - 1]; ctx.add(K.box(.9, .7, .9, M.concrete(), c.x + .4, c.y - .4, c.z), 3, 'pop');
      const ph = P(5, 1.3);
      const pen = [v3(c.x + .8, c.y - .1, c.z), v3((c.x + ph.x) / 2, (c.y + ph.y) / 2 + .2, (c.z + ph.z) / 2), v3(ph.x - .4, ph.y + .4, ph.z)];
      ctx.add(K.tube(pen, .1, M.steel(0x5f7a88)), 4, 'grow');
      ctx.add(K.box(1, .7, .9, M.concrete(0xe6eef1), ph.x, ph.y - .05, ph.z), 5, 'pop');
      const dz = [v3(ph.x + .3, ph.y, ph.z + .4), P(5.6, rz(5.6), .3)]; ctx.add(K.tube(dz, .1, M.concrete(0xb9c7cd)), 6, 'grow');
      const segs = [[b, d], [d, ...canal], [...canal], [...canal.slice(-1), pen[0]], pen, [pen[2], v3(ph.x, ph.y + .2, ph.z)], [v3(ph.x, ph.y + .2, ph.z), ...dz]];
      segs.forEach((s, k) => { if (s.length > 1) ctx.add(K.flow(s, { n: 30, spread: .05, size: .14, speed: k === 4 ? 3 : 1.4 }), k, 'fade'); });
      const tagPos = [b, d, canal[6], c, pen[1], ph, dz[1]];
      comps.forEach(([n], k) => ctx.add(K.tag(n, { pos: [tagPos[k].x, tagPos[k].y + 1, tagPos[k].z], color: '#ffb454' }), [k], 'fade'));
      return { stats: s => s >= 6 ? [['Caudal de diseño', '1.8 m³/s'], ['Caída bruta', '120 m'], ['Potencia', '≈ 1.8 MW']] : null };
    }, { autoRotate: false });
  };

  /* ---------- Túneles ---------- */
  F.tunel = () => K.make({ pos: [6, 3.5, 9], target: [0, .5, 0] }, [
    ['Túnel', 'Excavación subterránea a través del macizo rocoso.'],
    ['Infiltraciones', 'El agua subterránea entra por fracturas en la clave y los hastiales.'],
    ['Cuneta y subdrenes', 'Una cuneta lateral y drenes bajo la losa recogen las infiltraciones.'],
    ['Evacuación', 'El agua se conduce por gravedad hasta el portal y se entrega tratada.']
  ], ctx => {
    const Lz = 10;
    ctx.add(K.box(7, 4, Lz, M.std(0x4a5560, { transparent: true, opacity: .35, depthWrite: false }), 0, -.5, 0));
    const shell = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, Lz, 40, 1, true, -Math.PI / 2, Math.PI), M.concrete(0xaab7bd)); shell.material.side = T.DoubleSide;
    shell.rotation.x = -Math.PI / 2; shell.position.y = .5; ctx.add(shell, 0, 'fade');
    ctx.add(K.box(3, .1, Lz, M.concrete(0x8d999f), 0, .45, 0), 0, 'fade');
    ctx.add(K.box(.3, .12, Lz, M.water(.9), 1.15, .5, 0), 2, 'grow', { axis: 'z' });
    ctx.add(K.tube([v3(-.9, .2, -Lz / 2), v3(-.9, .2, Lz / 2)], .07, M.std(0xffb454)), 2, 'grow');
    ctx.add(swarm(120, { size: .12 }, (s, dt, init) => { if (init || s.y < .55) { const a = R(.2, Math.PI - .2); s.x = Math.cos(a) * 1.45; s.y = .5 + Math.sin(a) * 1.45; s.z = R(-Lz / 2, Lz / 2); s.vx = (1.15 - s.x) * .5; if (!init) s.y = .5 + Math.sin(a) * 1.45; } s.y -= dt * 2.2; s.x += s.vx * dt * 2; }), 1, 'fade');
    ctx.add(K.flow([v3(1.15, .6, -Lz / 2), v3(1.15, .6, Lz / 2), v3(1.15, .5, Lz / 2 + 1.5)], { n: 70, spread: .1, speed: 1.6 }), 3, 'fade');
    ctx.add(K.tag('Infiltraciones', { pos: [0, 2.4, 0] }), [1], 'fade'); ctx.add(K.tag('Cuneta', { pos: [1.15, 1, 3] }), 2, 'fade');
  });

  /* ---------- Bombeo de aguas de mina ---------- */
  F.bombeo = () => K.make({ pos: [8, 7, 9], target: [0, .4, 0] }, [
    ['Sumidero', 'El agua de lluvia y subterránea se acumula en el fondo del tajo.'],
    ['Bomba', 'Equipos de bombeo dimensionados por caudal y altura dinámica total.'],
    ['Línea de impulsión', 'La tubería sube por las bermas hasta el borde del tajo.'],
    ['Descarga', 'El agua llega a un tanque y luego al sistema de tratamiento.']
  ], ctx => {
    ctx.add(K.base(12, 11, .4, 0x173a4a));
    const p = pit(1, 3.6, 2.2, 6); ctx.add(p);
    ctx.add(K.cyl(.95, .95, .12, M.water(.85), 0, .05, 0, 32), 0, 'pop');
    ctx.add(K.rain({ w: 8, d: 8, top: 6, n: 200, floor: () => .2 }), 0, 'fade');
    ctx.add(K.box(.4, .3, .3, M.std(0xffb454), .4, .1, 0), 1, 'pop'); ctx.add(K.cyl(.12, .12, .4, M.steel(), .6, .1, 0), 1, 'pop');
    const line = [v3(.6, .4, 0)]; for (let k = 1; k <= 6; k++) { const r = 1 + 2.6 * k / 6; line.push(v3(r - .06, 2.2 * k / 6 + .12, .2 * k)); }
    line.push(v3(4.6, .4, 1.2));
    ctx.add(K.tube(line, .08, M.steel(0x5f7a88)), 2, 'grow');
    ctx.add(K.flow(line, { n: 60, spread: .04, speed: 2 }), 2, 'fade');
    ctx.add(K.cyl(.5, .5, .8, M.concrete(), 4.8, 0, 1.2), 3, 'pop');
    ctx.add(K.flow([v3(4.8, .6, 1.2), v3(5.5, .2, 3), v3(5.6, .1, 4.5)], { n: 30, spread: .1, speed: 1.4, color: 0xc9853a }), 3, 'fade');
    return { stats: s => s >= 2 ? [['Caudal', '120 L/s'], ['Altura dinámica', '68 m'], ['Potencia', '≈ 115 kW']] : null };
  });

  /* ---------- Recolección de infiltraciones ---------- */
  F.infiltracion = () => K.make({ pos: [0, 3.5, 11], target: [0, .5, 0] }, [
    ['Estructura', 'Un dique o depósito almacena agua o material saturado.'],
    ['Línea de saturación', 'El agua se infiltra a través del cuerpo y la cimentación.'],
    ['Red de flujo', 'Se analizan las trayectorias del agua y los caudales de infiltración.'],
    ['Recolección', 'Un dren al pie y una zanja colectora capturan las filtraciones de forma controlada.']
  ], ctx => {
    ctx.add(K.extrude([[-6, -1.5], [6, -1.5], [6, 0], [-6, 0]], 3, M.std(0x6b5540, { roughness: 1 })));
    ctx.add(K.extrude([[-3, 0], [3, 0], [.6, 2.4], [-.6, 2.4]], 3, M.std(0x8a7a62, { flatShading: true })), 0, 'grow');
    ctx.add(K.extrude([[-6, 0], [-2.5, 0], [-.9, 1.9], [-6, 1.9]], 2.9, M.water(.6)), 0, 'fade');
    ctx.add(K.line([v3(-.8, 1.9, 1.52), v3(.4, 1.2, 1.52), v3(1.6, .6, 1.52), v3(2.6, .15, 1.52)], 0x2fd4d0, 1, true), 1, 'fade');
    ctx.add(K.tag('Línea de saturación', { pos: [.8, 1.6, 1.5] }), 1, 'fade');
    [[.3, 1.8], [.8, 1.2], [1.4, .6]].forEach(([d, y]) => { const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(v3(-2.8 + t * 5.8, Math.min(y, -d * Math.sin(Math.PI * t) + y * (1 - t) + .1), 1.52)); }
      ctx.add(K.line(pts, 0xc9fbf6, .7), 2, 'fade'); ctx.add(K.flow(pts, { n: 25, spread: .02, speed: .8, size: .12 }), 2, 'fade'); });
    ctx.add(K.box(1.2, .35, 3, M.rock(.65), 2.8, 0, 0), 3, 'pop');
    ctx.add(K.box(1, .3, 3, M.water(.85), 4.6, -.3, 0), 3, 'grow');
    ctx.add(K.flow([v3(2.8, .15, 0), v3(4.6, -.1, 0)], { n: 30, spread: .3, speed: 1 }), 3, 'fade');
    ctx.add(K.tag('Dren de pie y zanja colectora', { pos: [3.6, .8, 1.5], color: '#ffb454' }), 3, 'fade');
  });

  /* ---------- Estabilidad hidráulica de estructuras ---------- */
  F.estabilidad = () => K.make({ pos: [2, 4.5, 12], target: [-.5, 1, 0] }, [
    ['Estructura', 'Muro o estructura hidráulica que retiene agua.'],
    ['Empuje hidrostático', 'La presión del agua crece con la profundidad: empuje triangular.'],
    ['Subpresión', 'El agua bajo la cimentación empuja hacia arriba y reduce el peso efectivo.'],
    ['Verificación', 'Se comprueban volcamiento, deslizamiento y presiones sobre el terreno.']
  ], ctx => {
    ctx.add(K.box(12, .4, 4, M.std(0x5b4636), 0, -.4, 0));
    ctx.add(K.extrude([[-.6, 0], [1.6, 0], [.3, 3], [-.6, 3]], 3, M.concrete()), 0, 'grow');
    ctx.add(K.box(5, 2.6, 3, M.water(.5), -3.1, 0, 0), 0, 'fade');
    const hyd = new T.Group(); for (let y = .2; y <= 2.5; y += .35) { const d = 2.6 - y; hyd.add(K.arrow(v3(-.6 - d * .8 - .3, y, 1.55), v3(1, 0, 0), d * .8 + .3, 0x2fd4d0, .15)); }
    ctx.add(hyd, 1, 'fade');
    const up = new T.Group(); for (let x = -.5; x <= 1.5; x += .4) { const l = .9 - (x + .5) * .35; up.add(K.arrow(v3(x, -l - .05, 1.55), v3(0, 1, 0), l, 0xffb454, .14)); }
    ctx.add(up, 2, 'fade');
    ctx.add(K.arrow(v3(.35, 2.2, 1.55), v3(0, -1, 0), 1.6, 0xc9fbf6, .2), 3, 'fade');
    ctx.add(K.tag('Peso propio', { pos: [.4, 2.4, 1.6], h: .3 }), 3, 'fade');
    return { stats: s => s === 3 ? [['FS volcamiento', '2.1 ≥ 1.5'], ['FS deslizamiento', '1.6 ≥ 1.5'], ['Presión máxima', '180 kPa'], ['Resultante', 'Dentro del tercio medio']] : null,
      legend: s => [...(s >= 1 ? [['#2fd4d0', 'Empuje del agua']] : []), ...(s >= 2 ? [['#ffb454', 'Subpresión']] : [])] };
  });

  /* ---------- Evaluación de obras existentes ---------- */
  F.inspeccion = () => K.make({ pos: [8, 6, 9], target: [0, -.3, 0] }, [
    ['Levantamiento', 'Inspección y topografía de la obra tal como está construida.'],
    ['Diagnóstico', 'Se identifican fisuras, desgaste, sedimentos y obstrucciones.'],
    ['Capacidad actual', 'Se verifica si la obra aún conduce el caudal requerido.'],
    ['Recomendaciones', 'Reparaciones y ajustes priorizados para recuperar su desempeño.']
  ], ctx => {
    const Lz = 11;
    ctx.add(K.extrude([[-4.5, -1.6], [4.5, -1.6], [4.5, 0], [1.5, 0], [.6, -.9], [-.6, -.9], [-1.5, 0], [-4.5, 0]], Lz, M.ground()));
    ctx.add(K.extrude([[-1.5, 0], [-.6, -.9], [.6, -.9], [1.5, 0], [1.29, 0], [.54, -.75], [-.54, -.75], [-1.29, 0]], Lz, M.concrete(0xa9b4b8)));
    const ring = new T.Mesh(new T.TorusGeometry(1.9, .03, 8, 64), M.glow(0x2fd4d0, .9)); ctx.add(ring, [0], 'fade');
    const dmg = new T.Group(), fix = new T.Group();
    [[-.9, -.4, -3], [.2, -.74, -.5], [1, -.3, 2], [-.3, -.74, 3.5]].forEach(([x, y, z]) => {
      dmg.add(K.cbox(.5, .03, .06, M.basic(0xe5484d), x, y + .02, z)); dmg.add(K.tag('Fisura', { pos: [x, y + .4, z], color: '#e5484d', h: .28 }));
      fix.add(K.cbox(.55, .04, .5, M.std(0x2fd4d0, { emissive: 0x2fd4d0, emissiveIntensity: .4 }), x, y + .03, z));
    });
    ctx.add(dmg, [1, 2], 'pop'); ctx.add(fix, 3, 'pop');
    ctx.add(K.box(1, .12, 3, M.std(0x8a6a4a), 0, -.75, 0), [1, 2], 'fade');
    const wat = K.extrude([[-.54, 0], [.54, 0], [1.29, .75], [-1.29, .75]], Lz, M.water(.6)); wat.position.y = -.75; ctx.add(wat, 2, 'fade');
    ctx.add(K.flow([v3(0, -.4, -Lz / 2), v3(0, -.4, Lz / 2)], { n: 180, spread: 1.2, sy: .3, speed: 1.8 }), [2, 3], 'fade');
    let z = -5;
    return { update: (t, dt) => { z += dt * 2.2; if (z > 5.5) z = -5.5; ring.position.set(0, -.3, z); },
      stats: s => s >= 2 ? [['Capacidad de diseño', '2.1 m³/s'], ['Capacidad actual', s >= 3 ? '2.1 m³/s' : '1.4 m³/s'], ['Pérdida por sedimentos', s >= 3 ? '0 %' : '33 %']] : null };
  });

  /* ---------- Redes hidrosanitarias de una edificación ---------- */
  F.hidrosan = () => K.make({ pos: [12.5, 7.5, 13.5], target: [.6, 1, 1.3] }, [
    ['Acometida', 'El agua potable llega desde la red pública y entra a la edificación por el medidor.'],
    ['Red de suministro', 'Tuberías de agua fría suben por el edificio y alimentan cada piso y cada aparato.'],
    ['Desagües sanitarios', 'Las aguas residuales bajan por la columna sanitaria, ventilada, hasta el alcantarillado.'],
    ['Aguas lluvias', 'Canales y bajantes recogen la lluvia del techo y la entregan a la red pluvial, separada de la sanitaria.']
  ], ctx => {
    const FH = 1.4, NF = 3, W = 4.2, D = 3.2;
    ctx.add(K.box(14, .1, 12, M.ghost(0x3d5a66, .32), 0, -.1, 0));
    ctx.add(K.box(14, .02, 2.2, M.ghost(0x5a7480, .4), 0, 0, 3.6));
    ctx.add(K.line([v3(-7, 0, 2.5), v3(7, 0, 2.5)], 0x2fd4d0, .35, true));
    for (let f = 0; f <= NF; f++) ctx.add(K.box(W, .12, D, M.concrete(0xc5d0d5), 0, f * FH, 0), 0, 'grow');
    ctx.add(K.box(W, FH * NF, D, M.ghost(0x9fd8e0, .1), 0, 0, 0));
    [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]].forEach(([x, z]) => ctx.add(K.box(.16, FH * NF, .16, M.concrete(0xb8c4c9), x, 0, z), 0, 'grow'));
    // redes públicas
    const main = [v3(-7, -.5, 3.3), v3(7, -.5, 3.3)], sewer = [v3(-7, -1.1, 4), v3(7, -1.25, 4)];
    ctx.add(K.tube(main, .1, M.std(0x2f8fd4)), 0, 'grow', { axis: 'x' });
    ctx.add(K.flow(main, { n: 60, spread: .05, speed: 1.6, color: 0x7fd6ff }), 0, 'fade');
    ctx.add(K.tube(sewer, .16, M.std(0x8a6a4a)), 2, 'grow', { axis: 'x' });
    // acometida y medidor
    const aco = [v3(1.2, -.5, 3.3), v3(1.2, -.5, 2.2), v3(1.2, .2, 2.2), v3(1.2, .2, D / 2 - .2)];
    ctx.add(K.box(.5, .4, .35, M.std(0x37474f), 1.2, 0, 2.2), 0, 'pop');
    ctx.add(K.tag('Medidor', { pos: [1.2, .6, 2.2], h: .3 }), 0, 'fade');
    ctx.add(K.tube(aco, .06, M.std(0x2f8fd4)), 0, 'grow');
    ctx.add(K.flow(aco, { n: 30, spread: .03, speed: 1.2, color: 0x7fd6ff, size: .1 }), 0, 'fade');
    // montante de suministro y ramales por piso
    const riser = [v3(1.2, .2, D / 2 - .2), v3(1.2, NF * FH - .3, D / 2 - .2)];
    ctx.add(K.tube(riser, .06, M.std(0x2f8fd4)), 1, 'grow', { axis: 'y' });
    ctx.add(K.flow(riser, { n: 40, spread: .03, speed: 1.3, color: 0x7fd6ff, size: .1 }), 1, 'fade');
    for (let f = 0; f < NF; f++) {
      const y = f * FH + .9, br = [v3(1.2, y, D / 2 - .2), v3(1.2, y, -.6), v3(-.8, y, -.6)];
      ctx.add(K.tube(br, .04, M.std(0x2f8fd4)), 1, 'grow');
      ctx.add(K.flow(br, { n: 22, spread: .02, speed: 1, color: 0x7fd6ff, size: .08 }), 1, 'fade');
      ctx.add(K.box(.5, .25, .35, M.std(0xe8eef0), -.8, f * FH + .55, -.6), 1, 'pop');
      // desagüe del aparato a la columna sanitaria
      const dr = [v3(-.8, f * FH + .5, -.6), v3(-.8, f * FH + .25, -1.1), v3(-1.5, f * FH + .2, -1.1)];
      ctx.add(K.tube(dr, .05, M.std(0x8a6a4a)), 2, 'grow');
      ctx.add(K.flow(dr, { n: 14, spread: .02, speed: .8, color: 0xc9853a, size: .09 }), 2, 'fade');
    }
    ctx.add(K.tag('Agua potable', { pos: [1.2, NF * FH + .1, D / 2 - .2], h: .3 }), 1, 'fade');
    // columna sanitaria con ventilación
    const stack = [v3(-1.5, NF * FH + .6, -1.1), v3(-1.5, -.9, -1.1), v3(-1.5, -1, 4)];
    ctx.add(K.tube(stack, .09, M.std(0x8a6a4a)), 2, 'grow');
    ctx.add(K.flow([v3(-1.5, NF * FH - .4, -1.1), v3(-1.5, -.9, -1.1), v3(-1.5, -1, 4), v3(5, -1.2, 4)], { n: 70, spread: .05, speed: 1.4, color: 0xc9853a }), 2, 'fade');
    ctx.add(K.tag('Ventilación', { pos: [-1.5, NF * FH + .7, -1.1], h: .28 }), 2, 'fade');
    ctx.add(K.tag('Alcantarillado sanitario', { pos: [4.5, -.7, 4], h: .3, color: '#ffb454' }), 2, 'fade');
    // aguas lluvias
    const roofY = NF * FH + .12, gut = [v3(-W / 2, roofY, D / 2 + .1), v3(W / 2, roofY, D / 2 + .1)];
    ctx.add(K.tube(gut, .07, M.steel(0xb0bec5)), 3, 'grow', { axis: 'x' });
    const down = [v3(W / 2 + .1, roofY, D / 2 + .1), v3(W / 2 + .1, .1, D / 2 + .1), v3(W / 2 + .1, -.4, 2.9), v3(W / 2 + .1, -.6, 2.9)];
    ctx.add(K.tube(down, .07, M.steel(0xb0bec5)), 3, 'grow');
    ctx.add(K.rain({ w: 6, d: 5, top: NF * FH + 4, n: 220, floor: () => roofY }), 3, 'fade');
    ctx.add(K.flow([...gut, ...down.slice(1)], { n: 60, spread: .04, speed: 1.6 }), 3, 'fade');
    ctx.add(K.tag('Red pluvial', { pos: [W / 2 + .4, -.2, 2.9], h: .3 }), 3, 'fade');
    return { legend: () => [['#7fd6ff', 'Agua potable'], ['#c9853a', 'Aguas residuales'], ['#c9fbf6', 'Aguas lluvias']],
      stats: s => [['Pisos', '3'], ['Aparatos', '3 por piso'], ['Redes separadas', s >= 3 ? 'Sanitaria y pluvial' : 'Sanitaria']] };
  });
})();
