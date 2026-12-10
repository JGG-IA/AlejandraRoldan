/* Escenas de gráficos hidrológicos en 3D y análisis sobre terreno */
(function () {
  const L = window.L3; if (!L || !L.K) return;
  const T = L.T, K = L.K, M = K.mat, F = L.F, v3 = K.v;
  const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
  // generador pseudoaleatorio con semilla: las escenas se ven igual cada vez
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  const camChart = { pos: [9, 7.5, 12.5], target: [0, 1.4, 0] };
  const frame = (ctx, w = 11, d = 7) => { ctx.add(K.floorGrid(w, d, 1, 0)); ctx.add(K.base(w + .6, d + .6, .25, 0x0b2232)); };
  const bar = (w, h, d, c, x, z, emiss = 0) => K.box(w, Math.max(.02, h), d, M.std(c, { roughness: .5, emissive: emiss ? c : 0x000000, emissiveIntensity: emiss }), x, 0, z);

  /* ---------- Series históricas ---------- */
  F.serie = () => K.make(camChart, [
    ['Datos crudos', 'Doce años de registros mensuales. Los cubos rojos son meses sin dato y los naranjas, valores dudosos.'],
    ['Control de calidad', 'Pruebas estadísticas y comparación con estaciones vecinas para detectar valores atípicos.'],
    ['Series completas', 'Los vacíos se rellenan por correlación y los atípicos se corrigen: la serie queda homogénea.'],
    ['Régimen', 'El promedio mensual revela el régimen bimodal: dos temporadas de lluvia al año.']
  ], ctx => {
    frame(ctx); const r = seeded(7), Y = 12, Mo = 12, sx = .82, sz = .5;
    const reg = m => .7 + 1.5 * (Math.exp(-((m - 3.5) ** 2) / 2.2) + .9 * Math.exp(-((m - 9.5) ** 2) / 2.2));
    const mean = new Array(Mo).fill(0);
    for (let y = 0; y < Y; y++) for (let m = 0; m < Mo; m++) {
      const h = reg(m) * (.65 + r() * .7), x = (m - 5.5) * sx, z = (y - 5.5) * sz, q = r(); mean[m] += h / Y;
      const c = K.barColor(h / 3.4);
      if (q < .07) {
        ctx.add(K.box(.5, .6, .36, M.glow(0xe5484d, .35), x, 0, z), [0, 1], 'fade');
        ctx.add(bar(.5, h, .36, 0x2fd4d0, x, z, .25), 2, 'grow');
      } else if (q < .11) {
        ctx.add(bar(.5, h * 2.1, .36, 0xffb454, x, z, .3), [0, 1], 'fade');
        ctx.add(bar(.5, h, .36, c, x, z), 2, 'grow');
      } else ctx.add(bar(.5, h, .36, c, x, z), 0, 'grow');
    }
    const pts = mean.map((h, m) => v3((m - 5.5) * sx, h + .25, -3.6));
    ctx.add(K.curve(pts, .06, 0xffb454), 3, 'fade');
    ctx.add(K.tag('Temporada de lluvias 1', { pos: [(3.5 - 5.5) * sx, 3.1, -3.6], color: '#ffb454' }), 3, 'fade');
    ctx.add(K.tag('Temporada de lluvias 2', { pos: [(9.5 - 5.5) * sx, 3, -3.6], color: '#ffb454' }), 3, 'fade');
    ctx.add(K.tag('Ene', { pos: [-5.5 * sx, .05, 3.6], h: .32 }), 0, 'fade'); ctx.add(K.tag('Dic', { pos: [5.5 * sx, .05, 3.6], h: .32 }), 0, 'fade');
    return { legend: s => s < 2 ? [['#e5484d', 'Dato faltante'], ['#ffb454', 'Valor dudoso']] : [['#2fd4d0', 'Dato completado']] };
  });

  /* ---------- Análisis de frecuencias ---------- */
  F.freq = () => K.make(camChart, [
    ['Máximos anuales', 'De cada año se toma el evento máximo: 40 años, 40 valores.'],
    ['Histograma', 'Los máximos se agrupan por rangos para ver su distribución.'],
    ['Ajuste de distribución', 'Se ajusta una distribución de probabilidad (aquí Gumbel) y se verifica su bondad de ajuste.'],
    ['Periodos de retorno', 'Con la distribución se leen los valores de diseño para 10, 50 y 100 años.']
  ], ctx => {
    frame(ctx); const r = seeded(3), mu = 3.2, be = 1.0, n = 40, xs = q => q * 1.05 - 5;
    const vals = Array.from({ length: n }, () => mu - be * Math.log(-Math.log(Math.min(.999, Math.max(.001, r())))));
    vals.forEach((q, i) => ctx.add(K.cyl(.09, .09, q * .5, M.std(0x2fd4d0, { emissive: 0x0b3a5c }), -5 + i * .25, 0, -3), 0, 'grow'));
    ctx.add(K.tag('Serie de máximos anuales', { pos: [0, 3.5, -3] }), [0], 'fade');
    const bw = .8, bins = new Array(12).fill(0); vals.forEach(q => { const b = Math.floor(q / bw); if (b >= 0 && b < 12) bins[b]++; });
    bins.forEach((c, b) => ctx.add(bar(bw * 1.0, c * .35, 1.4, 0x1f6f8b, xs((b + .5) * bw), 0), 1, 'grow'));
    const pdf = q => { const z = (q - mu) / be; return Math.exp(-(z + Math.exp(-z))) / be; };
    const pts = []; for (let q = 0; q <= 9.6; q += .1) pts.push(v3(xs(q), pdf(q) * n * bw * .35 + .02, 0));
    ctx.add(K.curve(pts, .06, 0xffb454), 2, 'fade');
    [[10, '#c9fbf6'], [50, '#ffb454'], [100, '#e5484d']].forEach(([tr, c]) => {
      const q = mu - be * Math.log(-Math.log(1 - 1 / tr)), x = xs(q);
      ctx.add(K.cyl(.03, .03, 3, M.basic(new T.Color(c)), x, 0, 0), 3, 'grow');
      ctx.add(K.tag(`Tr ${tr} años`, { pos: [x, 3.05, 0], color: c }), 3, 'fade');
    });
  });

  /* ---------- Curva de duración ---------- */
  F.duracion = (v = {}) => K.make(camChart, [
    ['Caudales diarios', 'Años de caudales diarios, en el orden en que ocurrieron.'],
    ['Ordenamiento', 'Se ordenan de mayor a menor: cada caudal recibe su porcentaje de excedencia.'],
    ['Curva de duración', 'La curva dice qué porcentaje del tiempo se iguala o supera cada caudal.'],
    v.design ? ['Caudal aprovechable', 'Sobre la curva se elige el caudal de diseño y se garantiza el caudal ambiental remanente.']
      : ['Caudales característicos', 'Q95 (caudal mínimo confiable), Q50 (caudal medio) y Q10 (caudales altos).']
  ], ctx => {
    frame(ctx); const r = seeded(11), n = 60, w = 10 / n;
    const q = Array.from({ length: n }, () => Math.exp(rnd(-.2, 1.4) * (.6 + r() * .6)) * .7);
    const order = q.map((_, i) => i).sort((a, b) => q[b] - q[a]), rank = new Array(n);
    order.forEach((i, k) => rank[i] = k);
    const bars = q.map((h, i) => { const b = bar(w * .8, h, .8, K.barColor(h / 4).getHex(), -5 + (i + .5) * w, 0); ctx.add(b, 0, 'grow'); return b; });
    const sorted = order.map(i => q[i]);
    const pts = sorted.map((h, k) => [-5 + (k + .5) * w, h]);
    ctx.add(K.area(pts, .8, M.std(0x2fd4d0, { transparent: true, opacity: .35, emissive: 0x0b3a5c })), 2, 'fade');
    ctx.add(K.curve(pts.map(([x, y]) => v3(x, y + .03, .42)), .05, 0xc9fbf6), 2, 'fade');
    const mark = (p, txt, c) => { const k = Math.min(n - 1, Math.round(p * n)); const x = -5 + (k + .5) * w, y = sorted[k];
      ctx.add(K.cyl(.03, .03, y + .5, M.basic(new T.Color(c)), x, 0, .45), 3, 'grow'); ctx.add(K.tag(txt, { pos: [x, y + .55, .45], color: c }), 3, 'fade'); };
    if (v.design) { mark(.4, 'Caudal de diseño Q40', '#ffb454'); mark(.95, 'Caudal ambiental', '#2fd4d0'); }
    else { mark(.1, 'Q10', '#e5484d'); mark(.5, 'Q50', '#ffb454'); mark(.95, 'Q95', '#2fd4d0'); }
    ctx.add(K.tag('0 %', { pos: [-5, .05, 1.2], h: .3 }), 2, 'fade'); ctx.add(K.tag('100 % del tiempo', { pos: [4.4, .05, 1.2], h: .3 }), 2, 'fade');
    let sortF = 0, tgt = 0;
    return {
      set: s => { tgt = s >= 1 ? 1 : 0; },
      update: (t, dt) => { sortF = L.ap(sortF, tgt, dt, 2); bars.forEach((b, i) => { b.position.x = -5 + ((i + (rank[i] - i) * L.ease(sortF)) + .5) * w; }); }
    };
  });

  /* ---------- Curvas IDF (superficie) ---------- */
  F.idf = () => K.make({ pos: [10, 8, 11], target: [0, 1.2, 0] }, [
    ['Lluvias máximas', 'Intensidades máximas registradas para distintas duraciones de aguacero.'],
    ['Superficie IDF', 'Se ajusta una ecuación intensidad–duración–frecuencia a todos los datos.'],
    ['Curvas por periodo de retorno', 'Cada corte de la superficie es una curva IDF: 2, 5, 10, 25, 50 y 100 años.'],
    ['Lectura de diseño', 'Para una duración igual al tiempo de concentración se lee la intensidad de diseño.']
  ], ctx => {
    frame(ctx, 11, 8);
    const i = (d, tr) => 1350 * Math.pow(tr, .18) / Math.pow(d + 12, .72);
    const dX = d => -5 + (d - 5) / 115 * 10, trZ = tr => -3 + Math.log(tr / 2) / Math.log(50) * 6, iY = v => v / 95;
    const r = seeded(5);
    [2, 5, 10, 25, 50, 100].forEach(tr => [5, 10, 15, 20, 30, 45, 60, 90, 120].forEach(d => {
      const s = new T.Mesh(new T.SphereGeometry(.07, 10, 8), M.std(0xc9fbf6, { emissive: 0x2fd4d0, emissiveIntensity: .5 }));
      s.position.set(dX(d), iY(i(d, tr)) * (.9 + r() * .2), trZ(tr)); ctx.add(s, [0, 1], 'fade');
    }));
    const geo = new T.PlaneGeometry(10, 6, 46, 24); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k), d = 5 + (x + 5) / 10 * 115, tr = 2 * Math.pow(50, (z + 3) / 6), y = iY(i(d, tr));
      p.setY(k, y); const c = L.ramp(L.R([[0, '#123f4f'], [.4, '#1f8a8a'], [.75, '#2fd4d0'], [1, '#ffb454']]), y / 4.2); cols.set([c.r, c.g, c.b], k * 3);
    }
    geo.computeVertexNormals(); geo.setAttribute('color', new T.BufferAttribute(cols, 3));
    ctx.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .6, transparent: true, opacity: .9 })), 1, 'grow');
    [2, 5, 10, 25, 50, 100].forEach((tr, k) => {
      const pts = []; for (let d = 5; d <= 120; d += 2.5) pts.push(v3(dX(d), iY(i(d, tr)) + .03, trZ(tr)));
      ctx.add(K.curve(pts, .035, k > 3 ? 0xffb454 : 0xc9fbf6), 2, 'fade');
      ctx.add(K.tag(`Tr ${tr}`, { pos: [-5.6, iY(i(5, tr)) + .1, trZ(tr)], h: .3 }), 2, 'fade');
    });
    const d0 = 30, t0 = 25, x0 = dX(d0), y0 = iY(i(d0, t0)), z0 = trZ(t0);
    ctx.add(K.cyl(.035, .035, y0, M.basic(0xffb454), x0, 0, z0), 3, 'grow');
    ctx.add(K.tag(`i = ${Math.round(i(d0, t0))} mm/h  (30 min · Tr 25)`, { pos: [x0, y0 + .2, z0], color: '#ffb454' }), 3, 'fade');
    ctx.add(K.tag('Duración →', { pos: [3.5, .05, 3.6], h: .3 }), 1, 'fade');
    ctx.add(K.tag('Periodo de retorno →', { pos: [5.6, .05, 1], h: .3 }), 1, 'fade');
  });

  /* ---------- Variabilidad y cambio climático ---------- */
  F.clima = () => K.make(camChart, [
    ['Serie histórica', 'Registros de temperatura y precipitación de las últimas décadas.'],
    ['Tendencia', 'Pruebas estadísticas (por ejemplo Mann-Kendall) confirman si hay una tendencia significativa.'],
    ['Escenarios futuros', 'Los escenarios de emisiones proyectan cómo podrían cambiar lluvias y caudales.'],
    ['Diseño resiliente', 'Los caudales de diseño se ajustan para que las obras funcionen durante toda su vida útil.']
  ], ctx => {
    frame(ctx); const r = seeded(21);
    const hist = []; for (let k = 0; k <= 45; k++) { const x = -5 + k * (4 / 45); hist.push(v3(x, 1.2 + .25 * (x + 5) + Math.sin(k * .9) * .18 + (r() - .5) * .3, 0)); }
    ctx.add(K.curve(hist, .045, 0xc9fbf6), 0, 'fade');
    ctx.add(K.tag('1980', { pos: [-5, .05, 1.2], h: .3 }), 0, 'fade'); ctx.add(K.tag('Hoy', { pos: [-1, .05, 1.2], h: .3 }), 0, 'fade'); ctx.add(K.tag('2100', { pos: [5, .05, 1.2], h: .3 }), 2, 'fade');
    ctx.add(K.curve([v3(-5, 1.2, 0), v3(-1, 2.2, 0)], .05, 0xffb454), 1, 'fade');
    ctx.add(K.tag('Tendencia significativa', { pos: [-3, 2.5, 0], color: '#ffb454' }), [1], 'fade');
    [['Escenario bajo', 0x2fd4d0, .18, -1.3], ['Escenario medio', 0xffb454, .32, 0], ['Escenario alto', 0xe5484d, .52, 1.3]].forEach(([n, c, s, z]) => {
      const pts = []; for (let x = -1; x <= 5.0001; x += .2) pts.push([x, 2.2 + s * (x + 1) + Math.sin(x * 3) * .08]);
      const ar = K.area(pts, .5, M.std(c, { transparent: true, opacity: .55, emissive: c, emissiveIntensity: .25 })); ar.position.z = z;
      ctx.add(ar, 2, 'grow', { axis: 'y' });
      ctx.add(K.tag(n, { pos: [5.2, 2.2 + s * 6 + .2, z], color: '#' + new T.Color(c).getHexString(), h: .32 }), 2, 'fade');
    });
    ctx.add(K.cyl(.04, .04, 5.5, M.basic(0x2fd4d0), 2, 0, 0), 3, 'grow');
    ctx.add(K.tag('Vida útil de la obra', { pos: [2, 5.6, 0] }), 3, 'fade');
    return { legend: s => s >= 2 ? [['#2fd4d0', 'Escenario bajo'], ['#ffb454', 'Escenario medio'], ['#e5484d', 'Escenario alto']] : null };
  });

  /* ---------- ENSO ---------- */
  F.enso = () => K.make(camChart, [
    ['Índice ONI', 'Anomalía de temperatura del Pacífico tropical, mes a mes durante 40 años.'],
    ['Eventos', 'Sobre +0.5 °C hay El Niño (rojo); bajo −0.5 °C, La Niña (azul).'],
    ['Efecto en la lluvia', 'En gran parte de Colombia, El Niño reduce las lluvias y La Niña las aumenta.'],
    ['Implicaciones', 'Se cuantifica el efecto sobre caudales mínimos y máximos para planear captaciones y obras.']
  ], ctx => {
    frame(ctx); const n = 96, w = 10 / n, r = seeded(9);
    const oni = k => 1.1 * Math.sin(k * .29) + .6 * Math.sin(k * .11 + 1) + (r() - .5) * .5;
    const vals = Array.from({ length: n }, (_, k) => oni(k)), base = 2;
    ctx.add(K.cbox(10.4, .02, .02, M.basic(0x8fb3c4), 0, base, -1));
    vals.forEach((o, k) => {
      const ev = o > .5 ? 0xe5484d : o < -.5 ? 0x3b82f6 : 0x5b7685, h = Math.abs(o), x = -5 + (k + .5) * w;
      const b = K.box(w * .8, h, .5, M.std(ev, { emissive: ev, emissiveIntensity: ev === 0x5b7685 ? 0 : .35 }), x, base, -1);
      if (o < 0) { b.rotation.x = Math.PI; b.position.y = base; }
      ctx.add(b, ev === 0x5b7685 ? [0] : 0, 'grow');
      const a = -o * .7 + (r() - .5) * .3, c = a > 0 ? 0x2fd4d0 : 0xffb454;
      const b2 = K.box(w * .8, Math.abs(a), .5, M.std(c), x, .9, 1.4); if (a < 0) { b2.rotation.x = Math.PI; }
      ctx.add(b2, 2, 'grow');
    });
    ctx.add(K.cbox(10.4, .02, .02, M.basic(0x8fb3c4), 0, .9, 1.4), 2, 'fade');
    ctx.add(K.tag('Índice ONI', { pos: [-5.4, 3.4, -1] }), 0, 'fade');
    ctx.add(K.tag('Anomalía de lluvia', { pos: [-5.4, 2.2, 1.4] }), 2, 'fade');
    return { legend: s => s >= 1 ? [['#e5484d', 'El Niño'], ['#3b82f6', 'La Niña'], ...(s >= 2 ? [['#2fd4d0', 'Más lluvia'], ['#ffb454', 'Menos lluvia']] : [])] : null };
  });

  /* ---------- Lluvia–escorrentía ---------- */
  F.hidrograma = () => K.make(camChart, [
    ['Tormenta de diseño', 'Un aguacero distribuido en el tiempo: el hietograma.'],
    ['Pérdidas', 'Una parte se infiltra o queda retenida; el resto (lluvia efectiva) escurre.'],
    ['Transformación', 'Un hidrograma unitario o un modelo convierte la lluvia efectiva en caudal.'],
    ['Caudal pico', 'Del hidrograma se obtienen el caudal pico, el volumen y el tiempo al pico.']
  ], ctx => {
    frame(ctx); const n = 12, w = 4.2 / n, top = 5.2;
    for (let k = 0; k < n; k++) {
      const h = .4 + 1.5 * Math.exp(-((k - 4) ** 2) / 6), x = -5 + (k + .5) * w, loss = Math.min(h, .35 + .02 * k);
      const b = K.box(w * .85, h, 1.2, M.std(0x2fd4d0, { emissive: 0x0b3a5c }), x, top, 0); b.rotation.x = Math.PI; ctx.add(b, 0, 'drop', { h: 2 });
      const l = K.box(w * .87, loss, 1.25, M.std(0xb07a3e), x, top - h + loss, 0); l.rotation.x = Math.PI; ctx.add(l, 1, 'fade');
    }
    ctx.add(K.tag('Lluvia', { pos: [-3.5, top + .1, 0] }), 0, 'fade');
    ctx.add(K.tag('Infiltración', { pos: [-1, 3.4, 0], color: '#e0b07a' }), [1], 'fade');
    const tp = 1.2, pts = [];
    for (let x = -4.5; x <= 5.0001; x += .1) { const t = (x + 4.5) / 9.5 * 5; pts.push([x, 3 * Math.pow((t / tp) * Math.exp(1 - t / tp), 2.6)]); }
    const a = K.area(pts, 1.2, M.std(0xc9fbf6, { transparent: true, opacity: .75, emissive: 0x2fd4d0, emissiveIntensity: .3 }));
    ctx.add(a, 2, 'grow', { axis: 'y' });
    const xp = -4.5 + tp / 5 * 9.5;
    ctx.add(K.cyl(.03, .03, 3.2, M.basic(0xffb454), xp, 0, .65), 3, 'grow');
    ctx.add(K.tag('Caudal pico', { pos: [xp, 3.3, .65], color: '#ffb454' }), 3, 'fade');
  });

  /* ---------- Oferta hídrica ---------- */
  F.oferta = () => K.make(camChart, [
    ['Oferta mensual', 'Caudal disponible en el río mes a mes, con su variación estacional.'],
    ['Caudal ambiental', 'Una parte debe permanecer en el río para sostener el ecosistema.'],
    ['Demanda', 'Usos del agua: acueductos, riego, industria, generación.'],
    ['Balance', 'Meses en rojo: la demanda supera la oferta disponible. Ahí hay que regular o almacenar.']
  ], ctx => {
    frame(ctx); const sx = .8;
    const of = m => 1.4 + 1.3 * (Math.exp(-((m - 4) ** 2) / 2.5) + Math.exp(-((m - 10) ** 2) / 2.5)) - (m === 0 || m === 1 || m === 6 || m === 7 ? .5 : 0);
    const eco = .8, dem = m => 1.3 + .25 * Math.sin(m * .7);
    for (let m = 0; m < 12; m++) {
      const x = (m - 5.5) * sx, o = of(m), d = dem(m), deficit = d > o - eco;
      ctx.add(K.cyl(.26, .26, o, M.std(0x2fd4d0, { emissive: 0x0b3a5c }), x, 0, -.5), 0, 'grow');
      ctx.add(K.box(.42, d, .42, M.std(0xffb454, { emissive: 0x3a2000 }), x, 0, .6), 2, 'grow');
      if (deficit) ctx.add(K.cyl(.45, .45, .05, M.glow(0xe5484d, .8), x, 0, .05, 32), 3, 'pop');
      if (deficit) ctx.add(K.tag('Déficit', { pos: [x, Math.max(o, d) + .2, .1], color: '#e5484d', h: .3 }), 3, 'fade');
    }
    ctx.add(K.cbox(10.2, .02, 2.8, M.glow(0xc9fbf6, .35), 0, eco, 0), 1, 'fade');
    ctx.add(K.tag('Caudal ambiental', { pos: [-5.6, eco + .1, 0] }), 1, 'fade');
    return { legend: s => [['#2fd4d0', 'Oferta'], ...(s >= 2 ? [['#ffb454', 'Demanda']] : []), ...(s >= 3 ? [['#e5484d', 'Mes con déficit']] : [])] };
  });

  /* ---------- Escenarios hidrológicos ---------- */
  F.escenarios = () => K.make({ pos: [10, 7.5, 12], target: [0, 1.2, 0] }, [
    ['Eventos frecuentes', 'Crecientes de 2 y 5 años de periodo de retorno.'],
    ['Eventos de diseño', 'Crecientes de 10 y 25 años, típicas para obras menores.'],
    ['Eventos extremos', 'Crecientes de 50 y 100 años para obras críticas y mapas de amenaza.'],
    ['Comparación', 'Todos los escenarios juntos muestran cómo crecen el caudal pico y el volumen.']
  ], ctx => {
    frame(ctx, 11, 8);
    const trs = [2, 5, 10, 25, 50, 100], cols = [0x1f6f8b, 0x2296a0, 0x2fd4d0, 0x8fe8e0, 0xffb454, 0xe5484d];
    const peaks = [];
    trs.forEach((tr, k) => {
      const qp = .8 + Math.log(tr) * .7, z = -3 + k * 1.15, pts = [];
      for (let x = -5; x <= 5.0001; x += .1) { const t = (x + 5) / 10 * 5; pts.push([x, qp * Math.pow((t / 1.1) * Math.exp(1 - t / 1.1), 2.4)]); }
      const a = K.area(pts, .5, M.std(cols[k], { transparent: true, opacity: .8, emissive: cols[k], emissiveIntensity: .2 })); a.position.z = z;
      ctx.add(a, Math.floor(k / 2), 'grow');
      ctx.add(K.tag(`Tr ${tr}`, { pos: [5.4, .2, z], h: .3 }), Math.floor(k / 2), 'fade');
      peaks.push(v3(-5 + 1.1 / 5 * 10, qp + .05, z));
    });
    ctx.add(K.curve(peaks, .04, 0xffb454), 3, 'fade');
    ctx.add(K.tag('Caudal pico vs. periodo de retorno', { pos: [-3.9, 4.6, 0], color: '#ffb454' }), 3, 'fade');
  });

  /* ---------- Matriz de riesgos ---------- */
  F.riesgos = () => K.make({ pos: [8, 9, 10], target: [0, .5, 0] }, [
    ['Matriz de riesgos', 'Probabilidad × consecuencia: cada celda tiene un nivel de riesgo.'],
    ['Identificación', 'Se ubican los riesgos hidráulicos del proyecto: desbordes, socavación, obstrucción, erosión…'],
    ['Evaluación', 'Los riesgos en zona roja requieren medidas antes de construir.'],
    ['Mitigación', 'Con las medidas propuestas, cada riesgo baja a un nivel aceptable.']
  ], ctx => {
    ctx.add(K.base(7.2, 7.2, .3));
    const cell = 1.3, pos = (i, j) => [(i - 2) * cell, (j - 2) * cell];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const v = (i + 1) * (j + 1) / 25, c = L.ramp(L.R([[0, '#2e8b57'], [.35, '#e8d44d'], [.6, '#f08a3c'], [1, '#d63a3a']]), v);
      const [x, z] = pos(i, j); ctx.add(K.box(cell * .92, .1 + v * .9, cell * .92, M.std(c, { roughness: .6 }), x, 0, -z), 0, 'grow');
    }
    ctx.add(K.tag('Probabilidad →', { pos: [3.9, .1, 0], h: .3 }), 0, 'fade'); ctx.add(K.tag('Consecuencia →', { pos: [0, .1, 3.9], h: .3 }), 0, 'fade');
    const risks = [['Desborde', 4, 3, 1, 1], ['Socavación', 3, 4, 1, 2], ['Obstrucción', 2, 2, 0, 1], ['Erosión', 4, 1, 1, 0]];
    const balls = risks.map(([n, i, j]) => {
      const [x, z] = pos(i, j), g = new T.Group();
      const s = new T.Mesh(new T.SphereGeometry(.28, 20, 16), M.std(0xc9fbf6, { emissive: 0x2fd4d0, emissiveIntensity: .4 }));
      const t = K.tag(n, { pos: [0, .35, 0], h: .32 }); g.add(s, t); g.position.set(x, 1.4, -z); ctx.add(g, 1, 'drop', { h: 3 });
      return g;
    });
    let mit = 0, tg = 0;
    return {
      set: s => { tg = s >= 3 ? 1 : 0; },
      update: (t, dt) => {
        mit = L.ap(mit, tg, dt, 2);
        balls.forEach((b, k) => { const [, i, j, i2, j2] = risks[k], [x1, z1] = pos(i, j), [x2, z2] = pos(i2, j2);
          b.position.x = x1 + (x2 - x1) * mit; b.position.z = -(z1 + (z2 - z1) * mit);
          if (b.visible && b.children[0].material) b.children[0].scale.setScalar(1 + Math.sin(t * 4 + k) * .08); });
      }
    };
  });

  /* ---------- Evaluación de alternativas ---------- */
  F.alternativas = () => K.make({ pos: [0, 6, 12], target: [0, 1, 0] }, [
    ['Alternativas', 'Tres soluciones técnicamente viables para el mismo problema.'],
    ['Criterios', 'Cada una se califica en costo, riesgo, constructibilidad y mantenimiento.'],
    ['Ponderación', 'Los puntajes ponderados permiten una comparación objetiva.'],
    ['Recomendación', 'Se recomienda la alternativa con mejor balance técnico y económico.']
  ], ctx => {
    ctx.add(K.base(12, 6, .3));
    const xs = [-4, 0, 4], names = ['A · Canal trapezoidal', 'B · Canal rectangular', 'C · Tubería'];
    const scores = [[.6, .7, .8, .5], [.85, .8, .7, .8], [.5, .9, .5, .7]], cols = [0x2fd4d0, 0x8fe8e0, 0xffb454, 0xc9fbf6];
    xs.forEach((x, a) => {
      const p = K.cyl(1.4, 1.5, .25, M.std(0x123f4f), x, 0, .8, 40); ctx.add(p, 0, 'pop');
      const m = a === 0 ? K.extrude([[-.9, .5], [-.3, .05], [.3, .05], [.9, .5], [1, .5], [.35, 0], [-.35, 0], [-1, .5]], 1.6, M.concrete())
        : a === 1 ? K.extrude([[-.6, .7], [-.6, .05], [.6, .05], [.6, .7], [.7, .7], [.7, 0], [-.7, 0], [-.7, .7]], 1.6, M.concrete())
          : K.tube([v3(0, .45, -.8), v3(0, .45, .8)], .4, M.steel());
      m.position.set(x, .25, .8); ctx.add(m, 0, 'pop');
      ctx.add(K.tag(names[a], { pos: [x, 1.6, .8], h: .34 }), 0, 'fade');
      scores[a].forEach((s, k) => ctx.add(K.box(.35, s * 2.2, .35, M.std(cols[k], { emissive: cols[k], emissiveIntensity: .15 }), x - .6 + k * .4, 0, -1.4), 1, 'grow'));
      const tot = scores[a].reduce((p, c) => p + c, 0) / 4;
      ctx.add(K.box(1.6, .12, .5, M.glow(a === 1 ? 0xffb454 : 0x2fd4d0, .8), x, tot * 3.2, -1.4), 2, 'drop', { h: 1.5 });
      ctx.add(K.tag(`${Math.round(tot * 100)} pts`, { pos: [x, tot * 3.2 + .2, -1.4], color: a === 1 ? '#ffb454' : '#c9fbf6', h: .32 }), 2, 'fade');
    });
    ctx.add(K.cyl(1.7, 1.7, .04, M.glow(0xffb454, .9), 0, .27, .8, 48), 3, 'pop');
    ctx.add(K.tag('Recomendada', { pos: [0, 2.15, .8], color: '#ffb454' }), 3, 'fade');
    return { legend: s => s >= 1 ? [['#2fd4d0', 'Costo'], ['#8fe8e0', 'Riesgo'], ['#ffb454', 'Constructibilidad'], ['#c9fbf6', 'Mantenimiento']] : null };
  });

  /* ---------- Optimización ---------- */
  F.optimiza = () => K.make({ pos: [8, 6, 10], target: [0, .4, 0] }, [
    ['Diseño original', 'Una sección sobredimensionada para el caudal que realmente debe conducir.'],
    ['Análisis hidráulico', 'El agua ocupa una fracción pequeña: hay capacidad y material de sobra.'],
    ['Sección optimizada', 'Se ajustan base, altura y pendiente manteniendo velocidad y borde libre adecuados.'],
    ['Ahorro', 'Menos excavación y concreto con el mismo desempeño hidráulico.']
  ], ctx => {
    ctx.add(K.base(11, 8, .3));
    const big = K.extrude([[-2, 1.6], [-1, 0], [1, 0], [2, 1.6], [2.2, 1.6], [1.12, -.18], [-1.12, -.18], [-2.2, 1.6]], 6, M.concrete());
    big.position.set(-2.6, .2, 0); ctx.add(big, 0, 'pop');
    const w1 = K.extrude([[-1, 0], [1, 0], [1.3, .5], [-1.3, .5]], 6, M.water(.6)); w1.position.set(-2.6, .2, 0); ctx.add(w1, 1, 'grow');
    ctx.add(K.flow([v3(-2.6, .5, -3), v3(-2.6, .5, 3)], { n: 120, spread: 1.6, sy: .2, speed: 2 }), 1, 'fade');
    const opt = K.extrude([[-1, .8], [-.45, 0], [.45, 0], [1, .8], [1.15, .8], [.52, -.12], [-.52, -.12], [-1.15, .8]], 6, M.concrete(0xe6f2f4));
    opt.position.set(2.6, .2, 0); ctx.add(opt, 2, 'pop');
    const w2 = K.extrude([[-.45, 0], [.45, 0], [.83, .6], [-.83, .6]], 6, M.water(.6)); w2.position.set(2.6, .2, 0); ctx.add(w2, 2, 'grow');
    ctx.add(K.flow([v3(2.6, .5, -3), v3(2.6, .5, 3)], { n: 120, spread: 1.1, sy: .2, speed: 2 }), 2, 'fade');
    ctx.add(K.tag('Original', { pos: [-2.6, 2.3, 0] }), 0, 'fade'); ctx.add(K.tag('Optimizado', { pos: [2.6, 1.5, 0], color: '#ffb454' }), 2, 'fade');
    ctx.add(K.box(.8, 2.6, .8, M.std(0x8fb3c4), -1, 0, -3.4), 3, 'grow'); ctx.add(K.box(.8, 1.7, .8, M.std(0xffb454), 1, 0, -3.4), 3, 'grow');
    ctx.add(K.tag('Concreto −35 %', { pos: [0, 3, -3.4], color: '#ffb454' }), 3, 'fade');
  });

  /* =========================================================
     Escenas sobre terreno de cuenca
     ========================================================= */
  const basinWorld = (ctx, colorFn) => {
    const g = L.makeGrid(80, 10, L.basinFn), vs = .75, geo = L.terrainGeo(g, vs), span = g.mx - g.mn;
    L.paint(geo, colorFn ? k => colorFn(k, g) : k => L.ramp(L.HYPSO, (g.H[k] - g.mn) / span));
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }));
    ctx.add(mesh); ctx.add(L.skirt(g, vs, -1, 0x0a1c2a));
    return { g, vs, geo, mesh, span };
  };

  /* ---------- Morfometría / hipsometría ---------- */
  F.hipso = () => K.make({ pos: [13, 10, 13], target: [1, .8, 0] }, [
    ['Relieve', 'El modelo de elevación de la cuenca es la base de toda la caracterización.'],
    ['Bandas de elevación', 'La cuenca se divide en franjas de altura para conocer cómo se reparte su área.'],
    ['Curva hipsométrica', 'Cada disco representa el área por encima de una cota: la forma indica la madurez de la cuenca.'],
    ['Parámetros', 'Área, perímetro, pendiente, índice de compacidad y factor de forma resumen su respuesta.']
  ], ctx => {
    const W = basinWorld(ctx), { g, vs, geo, span } = W, nb = 8;
    const band = k => Math.min(nb - 1, Math.floor((g.H[k] - g.mn) / span * nb));
    const base = new Float32Array(geo.attributes.color.array), alt = new Float32Array(base.length);
    const pal = L.R([[0, '#0b3a5c'], [.5, '#2fd4d0'], [1, '#ffb454']]);
    for (let k = 0; k < g.N * g.N; k++) { const c = L.ramp(pal, band(k) / (nb - 1)); alt.set([c.r, c.g, c.b], k * 3); }
    const counts = new Array(nb).fill(0); for (let k = 0; k < g.N * g.N; k++) counts[band(k)]++;
    let acc = g.N * g.N;
    counts.forEach((c, b) => {
      const rr = Math.sqrt(acc / (g.N * g.N)) * 2.2, col = L.ramp(pal, b / (nb - 1));
      ctx.add(K.cyl(rr, rr, .32, M.std(col, { emissive: col, emissiveIntensity: .15 }), 8.5, b * .36, 0, 40), 2, 'pop');
      acc -= c;
    });
    ctx.add(K.tag('Curva hipsométrica', { pos: [8.5, 3.3, 0] }), 2, 'fade');
    let f = 0, tg = 0, last = -1;
    return {
      set: s => { tg = s >= 1 ? 1 : 0; },
      update: (t, dt) => {
        f = L.ap(f, tg, dt, 3); if (Math.abs(f - last) < .002) return; last = f;
        const c = geo.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = base[q] + (alt[q] - base[q]) * f;
        geo.attributes.color.needsUpdate = true;
      },
      stats: s => s === 3 ? [['Área', '32.4 km²'], ['Perímetro', '30.9 km'], ['Pendiente media', '18.1 %'], ['Índice de compacidad Kc', '1.53'], ['Factor de forma Kf', '0.29'], ['Elevación media', '2 140 m']] : null,
      legend: s => s >= 1 ? [['#0b3a5c', 'Cotas bajas'], ['#2fd4d0', 'Cotas medias'], ['#ffb454', 'Cotas altas']] : null
    };
  });

  /* ---------- Estaciones y polígonos de Thiessen ---------- */
  F.estaciones = () => K.make({ pos: [12, 10.5, 13], target: [0, .8, 0] }, [
    ['Red de estaciones', 'Estaciones pluviométricas y climatológicas dentro y alrededor de la cuenca.'],
    ['Registros', 'Cada estación aporta su serie de lluvia: se revisa su calidad y periodo común.'],
    ['Polígonos de Thiessen', 'Cada estación representa el área más cercana a ella.'],
    ['Lluvia media', 'La precipitación media de la cuenca es el promedio ponderado por esas áreas.']
  ], ctx => {
    const st = [[-3, -2.5], [2.5, -3], [-1, 1], [3, 1.5], [-3.5, 3], [.5, 3.8]];
    const pal = [0x2fd4d0, 0xffb454, 0x8fe8e0, 0xe5484d, 0x3b82f6, 0xc9fbf6].map(c => new T.Color(c));
    let W = null;
    const near = (x, z) => { let b = 0, bd = 1e9; st.forEach(([sx, sz], i) => { const d = (x - sx) ** 2 + (z - sz) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
    W = basinWorld(ctx);
    const { g, vs, geo } = W, base = new Float32Array(geo.attributes.color.array), alt = new Float32Array(base.length);
    for (let i = 0; i < g.N; i++) for (let j = 0; j < g.N; j++) { const k = i * g.N + j, c = new T.Color(base[k * 3], base[k * 3 + 1], base[k * 3 + 2]).lerp(pal[near(g.x(j), g.z(i))], .55); alt.set([c.r, c.g, c.b], k * 3); }
    const bars = [];
    st.forEach(([x, z], i) => {
      const y = L.sampleH(g, x, z) * vs, pin = new T.Group();
      pin.add(K.cyl(.05, .05, 1.2, M.steel()), K.cyl(.16, .12, .25, M.std(pal[i].getHex(), { emissive: pal[i].getHex(), emissiveIntensity: .4 }), 0, 1.2, 0));
      pin.position.set(x, y, z); ctx.add(pin, 0, 'pop');
      const bg = new T.Group(), b = K.box(.25, 1, .25, M.std(0x2fd4d0, { emissive: 0x2fd4d0, emissiveIntensity: .3 })); bg.add(b); bg.position.set(x + .3, y, z); ctx.add(bg, 1, 'grow'); bars.push(b);
      ctx.add(K.tag(`E-${i + 1}`, { pos: [x, y + 1.55, z], h: .3 }), 0, 'fade');
    });
    let f = 0, tg = 0, last = -1;
    return {
      set: s => { tg = s >= 2 ? 1 : 0; },
      update: (t, dt) => {
        bars.forEach((b, i) => { b.scale.y = .6 + .5 * Math.abs(Math.sin(t * 1.3 + i)); });
        f = L.ap(f, tg, dt, 3); if (Math.abs(f - last) < .002) return; last = f;
        const c = geo.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = base[q] + (alt[q] - base[q]) * f; geo.attributes.color.needsUpdate = true;
      },
      stats: s => s === 3 ? [['E-1', '18 %'], ['E-2', '14 %'], ['E-3', '22 %'], ['E-4', '17 %'], ['E-5', '12 %'], ['Lluvia media anual', '2 310 mm']] : null
    };
  });

  /* ---------- Modelación hidrológica: subcuencas ---------- */
  F.subcuencas = () => K.make({ pos: [12, 11, 14], target: [0, 1, 0] }, [
    ['Cuenca', 'El área de drenaje completa hasta el punto de interés.'],
    ['Subcuencas', 'Se divide en subcuencas con características hidrológicas homogéneas.'],
    ['Esquema del modelo', 'Subcuencas, tramos de tránsito y uniones forman el esquema del modelo hidrológico.'],
    ['Simulación', 'El modelo transita los hidrogramas de cada subcuenca hasta la salida.']
  ], ctx => {
    const W = basinWorld(ctx), { g, vs, geo } = W, N = g.N, hy = L.hydro(g);
    let outlet = 0, best = -1;
    for (let k = 0; k < N * N; k++) { const i = (k / N) | 0, j = k % N; if (i && j && i < N - 1 && j < N - 1) continue; if (hy.acc[k] > best) { best = hy.acc[k]; outlet = k; } }
    // puntos de control: celdas de alta acumulación
    const cand = []; for (let k = 0; k < N * N; k++) { const d = hy.down[k]; if (d >= 0 && hy.acc[k] > best * .05 && hy.acc[d] > hy.acc[k] * 1.4) cand.push(k); } // desembocaduras de afluentes
    cand.sort((a, b) => hy.acc[b] - hy.acc[a]);
    const pts = [outlet];
    for (const k of cand) { if (pts.length >= 6) break; const i = (k / N) | 0, j = k % N; if (pts.every(p => { const pi = (p / N) | 0, pj = p % N; return Math.hypot(pi - i, pj - j) > 9; })) pts.push(k); }
    const ord = Array.from({ length: N * N }, (_, k) => k).sort((a, b) => hy.F[a] - hy.F[b]), lab = new Int16Array(N * N).fill(-1);
    for (const k of ord) { const pi = pts.indexOf(k); lab[k] = pi >= 0 ? pi : hy.down[k] < 0 ? -1 : lab[hy.down[k]]; }
    const pal = [0x2fd4d0, 0xffb454, 0x8fe8e0, 0xe5484d, 0x3b82f6, 0xc9fbf6].map(c => new T.Color(c));
    const base = new Float32Array(geo.attributes.color.array), alt = new Float32Array(base.length);
    for (let k = 0; k < N * N; k++) { const c = new T.Color(base[k * 3], base[k * 3 + 1], base[k * 3 + 2]); if (lab[k] >= 0) c.lerp(pal[lab[k] % 6], .5); else c.multiplyScalar(.4); alt.set([c.r, c.g, c.b], k * 3); }
    const P = k => { const i = (k / N) | 0, j = k % N; return v3(g.x(j), g.H[k] * vs, g.z(i)); };
    const nodes = pts.map((k, i) => {
      const p = P(k), s = new T.Mesh(new T.SphereGeometry(.22, 20, 16), M.std(pal[i].getHex(), { emissive: pal[i].getHex(), emissiveIntensity: .5 }));
      s.position.set(p.x, 3.6 - i * .05, p.z); ctx.add(s, 2, 'drop', { h: 2 });
      ctx.add(K.line([p, v3(p.x, 3.6, p.z)], 0x8fb3c4, .6, true), 2, 'fade');
      return s.position;
    });
    nodes.slice(1).forEach(n => ctx.add(K.curve([n.clone(), nodes[0].clone()], .03, 0xc9fbf6, .8), 2, 'fade'));
    nodes.slice(1).forEach((n, i) => ctx.add(K.flow([n.clone(), nodes[0].clone()], { n: 18, spread: .05, size: .18, speed: 1.2, color: L.SUN }), 3, 'fade'));
    ctx.add(K.tag('Salida', { pos: [nodes[0].x, nodes[0].y + .3, nodes[0].z], color: '#ffb454' }), 2, 'fade');
    let f = 0, tg = 0, last = -1;
    return {
      set: s => { tg = s >= 1 ? 1 : 0; },
      update: (t, dt) => { f = L.ap(f, tg, dt, 3); if (Math.abs(f - last) < .002) return; last = f;
        const c = geo.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = base[q] + (alt[q] - base[q]) * f; geo.attributes.color.needsUpdate = true; }
    };
  });
})();
