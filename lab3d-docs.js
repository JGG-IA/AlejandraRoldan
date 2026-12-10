/* Escenas de consultoría, revisión y documentación */
(function () {
  const L = window.L3; if (!L || !L.K) return;
  const T = L.T, K = L.K, M = K.mat, F = L.F, v3 = K.v;
  const INK = '#06213a', TEAL = '#1aa7a3', RED = '#d63a3a';

  // hoja dibujada en un canvas
  const sheet = (w, h, draw, px = 512) => {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
    const x = c.getContext('2d'); x.fillStyle = '#f6f9fb'; x.fillRect(0, 0, c.width, c.height); draw(x, c.width, c.height);
    const t = new T.CanvasTexture(c); t.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .8, side: T.DoubleSide, transparent: true }));
    return m;
  };
  const transparentSheet = (w, h, draw, px = 512) => {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
    const x = c.getContext('2d'); draw(x, c.width, c.height);
    const t = new T.CanvasTexture(c); t.anisotropy = 8;
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false }));
  };
  const card = (title, lines, color = TEAL) => sheet(2.2, 1.3, (x, W, H) => {
    x.fillStyle = color; x.fillRect(0, 0, W, 10);
    x.fillStyle = INK; x.font = '700 34px Manrope, sans-serif'; x.fillText(title, 26, 62);
    x.font = '24px Manrope, sans-serif'; x.fillStyle = '#3d5868';
    lines.forEach((l, i) => x.fillText(l, 26, 110 + i * 36));
  }, 512);

  /* ---------- Planos hidráulicos ---------- */
  F.planos = () => K.make({ pos: [6, 8, 9], target: [0, 1.2, 0] }, [
    ['Planta', 'Trazado de la obra sobre la topografía, con coordenadas y abscisado.'],
    ['Perfil', 'Perfil longitudinal: terreno, rasante, pendientes y cotas de diseño.'],
    ['Secciones y detalles', 'Secciones típicas, refuerzo y detalles constructivos a escala.'],
    ['Revisión y rótulo', 'Cada plano se revisa, se firma y se controla su versión antes de emitirse.']
  ], ctx => {
    ctx.add(K.base(10, 7, .3));
    const W = 6, H = 4;
    const plan = sheet(W, H, (x, w, h) => {
      x.strokeStyle = '#b9cbd4'; x.lineWidth = 1;
      for (let k = 0; k < 14; k++) { x.beginPath(); for (let i = 0; i <= 60; i++) { const px = i / 60 * w, py = 40 + k * 26 + Math.sin(i * .12 + k * .4) * 18; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
      x.strokeStyle = TEAL; x.lineWidth = 7; x.beginPath(); for (let i = 0; i <= 60; i++) { const px = 30 + i / 60 * (w - 60), py = h / 2 + Math.sin(i * .1) * 40; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
      x.fillStyle = INK; x.font = '600 16px Manrope'; for (let k = 0; k <= 5; k++) x.fillText('K0+' + String(k * 20).padStart(3, '0'), 30 + k * (w - 90) / 5, h / 2 - 50);
      x.strokeStyle = INK; x.lineWidth = 2; x.strokeRect(6, 6, w - 12, h - 12);
      x.beginPath(); x.moveTo(w - 50, 70); x.lineTo(w - 40, 30); x.lineTo(w - 30, 70); x.stroke(); x.fillText('N', w - 46, 90);
    });
    plan.rotation.x = -Math.PI / 2; plan.position.y = .02; ctx.add(plan, 0, 'fade');
    const layer = (y, draw, on) => { const s = transparentSheet(W, H, draw); s.rotation.x = -Math.PI / 2; s.position.y = y; ctx.add(s, on, 'drop', { h: 1.5 }); const e = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(W, H)), new T.LineBasicMaterial({ color: L.AQUA, transparent: true, opacity: .5 })); e.rotation.x = -Math.PI / 2; e.position.y = y; ctx.add(e, on, 'drop', { h: 1.5 }); };
    layer(1.1, (x, w, h) => {
      x.fillStyle = 'rgba(6,33,58,.55)'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#c9b97a'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 60; i++) { const px = 20 + i / 60 * (w - 40), py = 120 + i * 2.2 + Math.sin(i * .3) * 16; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
      x.strokeStyle = '#2fd4d0'; x.lineWidth = 5; x.beginPath(); x.moveTo(20, 150); x.lineTo(w - 20, 260); x.stroke();
      x.fillStyle = '#c9fbf6'; x.font = '600 18px Manrope'; x.fillText('PERFIL LONGITUDINAL  ·  S = 0.5 %', 24, 40);
    }, 1);
    layer(2.2, (x, w, h) => {
      x.fillStyle = 'rgba(6,33,58,.55)'; x.fillRect(0, 0, w, h);
      const sec = (cx, cy, s) => { x.strokeStyle = '#c9fbf6'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 70 * s, cy - 50 * s); x.lineTo(cx - 30 * s, cy + 30 * s); x.lineTo(cx + 30 * s, cy + 30 * s); x.lineTo(cx + 70 * s, cy - 50 * s); x.stroke();
        x.strokeStyle = '#ffb454'; x.lineWidth = 2; for (let k = -3; k <= 3; k++) { x.beginPath(); x.arc(cx + k * 9 * s, cy + 24 * s, 3, 0, 7); x.stroke(); } };
      sec(w * .27, h * .5, 1.3); sec(w * .72, h * .5, 1);
      x.fillStyle = '#c9fbf6'; x.font = '600 18px Manrope'; x.fillText('SECCIÓN TÍPICA  ·  DETALLE DE REFUERZO', 24, 40);
    }, 2);
    const block = sheet(1.6, .8, (x, w, h) => { x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = INK; x.font = '700 30px Manrope'; x.fillText('PLANO H-03', 24, 60); x.font = '22px Manrope'; x.fillText('Revisó: A. Roldán', 24, 110); x.fillText('Versión 2  ·  Esc. 1:500', 24, 150); x.fillStyle = TEAL; x.font = '700 26px Manrope'; x.fillText('APROBADO', 24, 210); });
    block.rotation.x = -Math.PI / 2; block.position.set(2.2, .04, 1.6); ctx.add(block, 3, 'pop');
    ctx.add(K.tag('Rótulo', { pos: [2.2, .6, 1.6], color: '#ffb454' }), 3, 'fade');
  }, { autoRotate: true });

  /* ---------- Revisión de documentos ---------- */
  F.revision = (v = {}) => K.make({ pos: [0, .8, 8.5], target: [0, 0, 0] }, [
    ['Documento recibido', v.doc === 'plano' ? 'Llega el plano para revisión independiente.' : 'Llega el estudio o memoria para revisión independiente.'],
    ['Lectura crítica', 'Se verifican supuestos, datos de entrada, métodos y resultados.'],
    ['Observaciones', 'Cada hallazgo queda señalado con su justificación y la acción requerida.'],
    ['Versión aprobada', 'Atendidas las observaciones, el documento queda aprobado y trazable.']
  ], ctx => {
    const tex = new T.CanvasTexture(L.drawPage(v.page ?? 1, v)); tex.anisotropy = 8;
    const edge = M.std(0xdfe8ee);
    const page = new T.Mesh(new T.BoxGeometry(3, 4.24, .03), [edge, edge, edge, edge, new T.MeshStandardMaterial({ map: tex, roughness: .8 }), M.std(0xcfdbe2)]);
    ctx.add(page);
    const scan = new T.Mesh(new T.PlaneGeometry(3.2, .06), M.glow(0x2fd4d0, .9)); scan.position.z = .05; ctx.add(scan, [1], 'fade');
    const marks = [[-.6, 1.1, 'Obs. 1: verificar Tr'], [.5, .1, 'Obs. 2: coeficiente de Manning'], [-.3, -1.1, 'Obs. 3: ajustar borde libre']];
    marks.forEach(([x, y, t]) => {
      const r = new T.Mesh(new T.TorusGeometry(.42, .025, 8, 48), M.basic(0xd63a3a)); r.scale.y = .55; r.position.set(x, y, .06); ctx.add(r, [2], 'pop');
      ctx.add(K.tag(t, { pos: [x + 1.9, y - .1, .3], color: '#ffb8b8', border: 'rgba(214,58,58,.9)', h: .3 }), [2], 'fade');
      const c = new T.Mesh(new T.TorusGeometry(.42, .025, 8, 48), M.basic(0x2fd4d0)); c.scale.y = .55; c.position.set(x, y, .06); ctx.add(c, 3, 'pop');
    });
    const stamp = transparentSheet(1.6, .8, (x, w, h) => { x.strokeStyle = TEAL; x.lineWidth = 10; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = TEAL; x.font = '800 64px Manrope'; x.textAlign = 'center'; x.fillText('APROBADO', w / 2, h / 2 + 22); });
    stamp.position.set(.6, -1.5, .08); stamp.rotation.z = .2; ctx.add(stamp, 3, 'pop');
    return { update: t => { scan.position.y = Math.sin(t * 1.4) * 2; } };
  }, { autoRotate: false });

  /* ---------- Auditoría de cálculos ---------- */
  F.auditoria = () => K.make({ pos: [0, 4, 11], target: [0, 1, 0] }, [
    ['Datos de entrada', 'Se revisan las fuentes: caudales, topografía, rugosidades y condiciones de borde.'],
    ['Recálculo independiente', 'Se reproducen los cálculos con un método o herramienta distinta.'],
    ['Comparación', 'Los resultados se contrastan: las diferencias se explican o se corrigen.'],
    ['Verificado', 'Se emite el concepto con los cálculos verificados.']
  ], ctx => {
    ctx.add(K.base(12, 6, .3));
    const node = (x, t, sub, c) => { const g = new T.Group(); g.add(K.box(2.4, 1.6, 1.2, M.std(0x0b3a5c, { emissive: c, emissiveIntensity: .15 }))); const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.4, 1.6, 1.2)), new T.LineBasicMaterial({ color: c })); e.position.y = .8; g.add(e); const tg = K.tag(t, { h: .36 }); tg.position.y = 1.8; g.add(tg); const s2 = K.tag(sub, { h: .28, color: '#9fc3cc' }); s2.position.y = 2.3; g.add(s2); g.position.x = x; return g; };
    ctx.add(node(-4, 'Datos', 'Q, n, S, geometría', 0x2fd4d0), 0, 'pop');
    ctx.add(node(0, 'Cálculo original', 'Q = 86.0 m³/s', 0xffb454), 0, 'pop');
    ctx.add(node(4, 'Recálculo', 'Q = 86.4 m³/s', 0x8fe8e0), 1, 'pop');
    ctx.add(K.flow([v3(-2.8, .8, 0), v3(-1.2, .8, 0)], { n: 30, spread: .3, speed: 1.4 }), 0, 'fade');
    ctx.add(K.flow([v3(-2.8, .5, .7), v3(0, .3, 1.3), v3(2.8, .5, .7)], { n: 50, spread: .2, speed: 1.6, color: L.SUN }), 1, 'fade');
    ctx.add(K.curve([v3(0, 2.9, 0), v3(2, 3.5, 0), v3(4, 2.9, 0)], .03, 0xc9fbf6), 2, 'fade');
    ctx.add(K.tag('Diferencia 0.5 %  ✓', { pos: [2, 3.6, 0], color: '#2fd4d0' }), 2, 'fade');
    const ok = transparentSheet(1.2, 1.2, (x, w, h) => { x.strokeStyle = '#2fd4d0'; x.lineWidth = 26; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * .22, h * .52); x.lineTo(w * .42, h * .72); x.lineTo(w * .78, h * .3); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, w * .44, 0, 7); x.lineWidth = 12; x.stroke(); });
    ok.position.set(0, 4.6, 0); ctx.add(ok, 3, 'pop');
    return { stats: s => s >= 2 ? [['Cálculos revisados', '42'], ['Diferencias > 5 %', s >= 3 ? '0' : '2'], ['Observaciones', s >= 3 ? 'Cerradas' : '5 abiertas']] : null };
  }, { autoRotate: false });

  /* ---------- Criterios y bases de diseño ---------- */
  F.criterios = (v = {}) => K.make({ pos: [0, 3.5, 11], target: [0, 1.2, 0] }, [
    ['Proyecto', 'Antes de diseñar se fijan las reglas comunes para todo el equipo.'],
    ['Hidrología', 'Periodos de retorno, métodos de cálculo y fuentes de información.'],
    ['Hidráulica', 'Velocidades admisibles, rugosidades, bordes libres y materiales.'],
    [v.bases ? 'Normas y entregables' : 'Ambiental y normativo', 'Normas aplicables, requisitos de la autoridad y formatos de entrega.']
  ], ctx => {
    ctx.add(K.base(12, 7, .3));
    const core = K.extrude([[-1.5, 0], [-.6, -.9], [.6, -.9], [1.5, 0], [1.29, 0], [.54, -.75], [-.54, -.75], [-1.29, 0]], 4, M.concrete()); core.position.y = 1.2; core.rotation.y = .6; ctx.add(core, 0, 'pop');
    ctx.add(K.flow([v3(-1.2, .6, -1.6), v3(1.2, .6, 1.6)], { n: 60, spread: .7, speed: 1.4 }), 0, 'fade');
    const cards = [
      [1, -3.6, 'Hidrología', ['Tr diseño: 100 años', 'Método: hidrograma', 'unitario sintético']],
      [2, 3.6, 'Hidráulica', ['V máx: 4.5 m/s', 'Borde libre ≥ 0.30 m', 'n Manning: 0.015']],
      [3, 0, v.bases ? 'Normas' : 'Ambiental', v.bases ? ['RAS · INVÍAS', 'Formatos y escalas', 'Entregables por fase'] : ['Caudal ambiental', 'Requisitos ANLA', 'Permisos de ocupación']]
    ];
    cards.forEach(([s, x, t, l]) => { const c = card(t, l, s === 3 ? '#ffb454' : TEAL); c.position.set(x, 3.3, x ? .6 : -1); c.rotation.y = -x * .08; ctx.add(c, s, 'drop', { h: 2 }); });
    const ref = []; cards.forEach(([, x]) => ref.push(K.line([v3(x, 2.6, x ? .6 : -1), v3(0, 1.4, 0)], 0x2fd4d0, .5, true)));
    ref.forEach((r, k) => ctx.add(r, k + 1, 'fade'));
    return { update: t => cards.forEach(() => {}) };
  }, { autoRotate: false });

  /* ---------- Equipo de diseño / coordinación ---------- */
  F.equipo = (v = {}) => K.make({ pos: [0, 8, 10], target: [0, .8, 0] }, v.coord ? [
    ['Disciplinas', 'Un proyecto reúne muchas especialidades que deben trabajar sincronizadas.'],
    ['Interfaces', 'La coordinación define qué información pasa entre disciplinas y cuándo.'],
    ['Cronograma', 'Entregas por fase, revisiones cruzadas y control de cambios.'],
    ['Entrega integrada', 'Un solo producto coherente, sin contradicciones entre especialidades.']
  ] : [
    ['Equipo de diseño', 'Especialistas trabajando en un mismo proyecto.'],
    ['Acompañamiento', 'La asesoría hidráulica llega a cada disciplina que la necesita.'],
    ['Decisiones', 'Criterios claros y respuestas oportunas destraban el diseño.'],
    ['Resultado', 'Un diseño más sólido, entregado a tiempo.']
  ], ctx => {
    ctx.add(K.base(12, 10, .3));
    const names = ['Hidrología', 'Hidráulica', 'Geotecnia', 'Estructuras', 'Ambiental', 'Topografía'];
    const cols = [0x2fd4d0, 0x8fe8e0, 0xc9853a, 0xbfcbd1, 0x5fae5f, 0xffb454];
    const hub = new T.Mesh(new T.IcosahedronGeometry(.8, 1), M.std(0x2fd4d0, { emissive: 0x2fd4d0, emissiveIntensity: .35, flatShading: true }));
    hub.position.y = 1.2; ctx.add(hub, 0, 'pop');
    ctx.add(K.tag(v.coord ? 'Coordinación técnica' : 'Asesoría hidráulica', { pos: [0, 2.3, 0], color: '#ffb454' }), v.coord ? 1 : 1, 'fade');
    const pos = names.map((_, k) => { const a = k / names.length * Math.PI * 2; return v3(Math.cos(a) * 4, .6, Math.sin(a) * 3.4); });
    names.forEach((n, k) => {
      const s = new T.Mesh(new T.SphereGeometry(.45, 24, 16), M.std(cols[k], { emissive: cols[k], emissiveIntensity: .2 })); s.position.copy(pos[k]); ctx.add(s, 0, 'pop');
      ctx.add(K.tag(n, { pos: [pos[k].x, pos[k].y + .6, pos[k].z], h: .32 }), 0, 'fade');
      ctx.add(K.line([pos[k], v3(0, 1.2, 0)], 0x2fd4d0, .5), 1, 'fade');
      ctx.add(K.flow([v3(0, 1.2, 0), pos[k]], { n: 14, spread: .05, size: .16, speed: 1.6, color: L.SUN }), 1, 'fade');
      ctx.add(K.flow([pos[k], v3(0, 1.2, 0)], { n: 10, spread: .05, size: .14, speed: 1.4 }), 2, 'fade');
      if (v.coord) ctx.add(K.line([pos[k], pos[(k + 1) % names.length]], 0xc9fbf6, .35, true), 1, 'fade');
    });
    if (v.coord) {
      const bars = new T.Group(); [[0, 2.2], [1.2, 2.6], [2.8, 1.8], [3.4, 2.4], [5, 1.6]].forEach(([x0, w], k) => bars.add(K.box(w, .25, .4, M.std(cols[k], { emissive: cols[k], emissiveIntensity: .3 }), -3.5 + x0 + w / 2, 0, -4.2 + k * .5 * 0 + (k % 2) * .5)));
      ctx.add(bars, 2, 'grow', { axis: 'x' });
      ctx.add(K.tag('Cronograma de entregas', { pos: [0, .8, -4.2] }), 2, 'fade');
    }
    const ring = new T.Mesh(new T.TorusGeometry(1.3, .04, 8, 64), M.glow(0x2fd4d0, .8)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.2; ctx.add(ring, 3, 'pop');
    return { update: t => { hub.rotation.y = t * .5; ring.scale.setScalar(1 + .15 * Math.sin(t * 2)); } };
  });

  /* ---------- Interventoría ---------- */
  F.interventoria = () => K.make({ pos: [8, 6, 9], target: [0, -.2, 0] }, [
    ['Diseño contratado', 'El consultor entrega los diseños por fases.'],
    ['Revisión de entregables', 'Cada producto se compara con el alcance, los criterios y las normas.'],
    ['Verificación', 'Se comprueba que lo diseñado funciona: cálculos, planos y cantidades coinciden.'],
    ['Aprobación', 'Con las observaciones cerradas, el producto se aprueba para la siguiente fase.']
  ], ctx => {
    const Lz = 10;
    ctx.add(K.extrude([[-4.5, -1.6], [4.5, -1.6], [4.5, 0], [1.5, 0], [.6, -.9], [-.6, -.9], [-1.5, 0], [-4.5, 0]], Lz, M.ground()));
    const designed = new T.LineSegments(new T.EdgesGeometry(K.extrude([[-1.5, 0], [-.6, -.9], [.6, -.9], [1.5, 0], [1.29, 0], [.54, -.75], [-.54, -.75], [-1.29, 0]], Lz, M.concrete()).geometry), new T.LineBasicMaterial({ color: 0x2fd4d0, transparent: true, opacity: .9 }));
    ctx.add(designed, 0, 'fade');
    ctx.add(K.extrude([[-1.5, 0], [-.6, -.9], [.6, -.9], [1.5, 0], [1.29, 0], [.54, -.75], [-.54, -.75], [-1.29, 0]], Lz, M.concrete()), 2, 'grow', { axis: 'z' });
    const list = sheet(2.4, 2.6, (x, w, h) => {
      x.fillStyle = INK; x.font = '700 34px Manrope'; x.fillText('Lista de verificación', 28, 60);
      ['Alcance', 'Hidrología', 'Hidráulica', 'Planos', 'Cantidades'].forEach((t, i) => { x.strokeStyle = TEAL; x.lineWidth = 4; x.strokeRect(30, 100 + i * 80, 40, 40); x.fillStyle = '#3d5868'; x.font = '28px Manrope'; x.fillText(t, 90, 132 + i * 80); });
    });
    list.position.set(-3.2, 2.2, -1); list.rotation.y = .5; ctx.add(list, 1, 'drop', { h: 2 });
    const checks = new T.Group(); [0, 1, 2, 3, 4].forEach(i => { const c = K.tag('✓', { h: .26, color: '#2fd4d0' }); c.position.set(-.72, .78 - i * .39, .02); checks.add(c); });
    list.add(checks); ctx.S.add(checks, 3, 'pop');
    ctx.add(K.tag('Diseño de referencia', { pos: [1.6, .6, 3] }), [0, 1], 'fade');
    ctx.add(K.tag('Producto aprobado', { pos: [1.6, .6, 3], color: '#2fd4d0' }), 3, 'fade');
  });
})();
