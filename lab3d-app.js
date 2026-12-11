/* =========================================================
   Laboratorio 3D — motor y catálogo de los 101 servicios
   ========================================================= */
(function () {
  const host = document.getElementById('lab3dCanvas');
  const L = window.L3;
  if (!host || !L || !L.K || !window.LINES_DATA) return;
  const T = L.T, LINES = window.LINES_DATA;

  /* ---------- Qué se puede hacer, por familia de escena ---------- */
  const CAN = {
    serie: ['Control de calidad de series', 'Relleno de datos faltantes', 'Análisis de homogeneidad', 'Régimen mensual y anual'],
    freq: ['Máximos anuales y parciales', 'Ajuste Gumbel, Log-Pearson III, GEV', 'Pruebas de bondad de ajuste', 'Valores para 2 a 500 años'],
    duracion: ['Curvas de duración diarias y mensuales', 'Caudales característicos Q95, Q50, Q10', 'Caudal aprovechable', 'Regionalización en sitios sin datos'],
    idf: ['Curvas IDF a partir de pluviógrafos', 'Ecuaciones de intensidad', 'Tormentas de diseño', 'Ajuste regional cuando no hay registros'],
    clima: ['Análisis de tendencias', 'Escenarios de cambio climático', 'Ajuste de caudales de diseño', 'Recomendaciones de resiliencia'],
    enso: ['Correlación ONI–lluvia–caudal', 'Años Niño y Niña en las series', 'Efecto en caudales extremos', 'Planeación ante la variabilidad'],
    hidrograma: ['Hietogramas de diseño', 'Pérdidas por número de curva', 'Hidrogramas unitarios sintéticos', 'Caudal pico y volumen'],
    oferta: ['Oferta hídrica mensual', 'Caudal ambiental', 'Balance oferta–demanda', 'Índices de escasez y regulación'],
    escenarios: ['Crecientes para varios periodos de retorno', 'Escenarios de cambio climático', 'Comparación de caudales y volúmenes', 'Insumo para mapas de amenaza'],
    riesgos: ['Identificación de riesgos hidráulicos', 'Matriz de probabilidad y consecuencia', 'Medidas de mitigación', 'Restricciones para el diseño'],
    alternativas: ['Matrices multicriterio', 'Comparación técnica y económica', 'Análisis de riesgos por alternativa', 'Recomendación justificada'],
    optimiza: ['Ajuste de secciones y pendientes', 'Reducción de cantidades de obra', 'Verificación de desempeño', 'Comparación de costos'],
    hipso: ['Curva hipsométrica', 'Índice de compacidad y factor de forma', 'Pendiente media y del cauce', 'Tiempos de concentración'],
    estaciones: ['Inventario de estaciones', 'Análisis de calidad de datos', 'Thiessen e isoyetas', 'Lluvia media de la cuenca'],
    subcuencas: ['División en subcuencas', 'Parámetros por subcuenca', 'Tránsito de crecientes', 'Calibración con registros'],
    niveles: ['Caudales máximos por periodo de retorno', 'Caudales medios mensuales y anuales', 'Caudales mínimos y de estiaje', 'Regionalización de caudales'],
    inundacion: ['Manchas de inundación', 'Profundidades y velocidades', 'Zonificación de amenaza', 'Niveles para varios periodos de retorno'],
    flujo: ['Flujo permanente gradualmente variado', 'Tránsito de ondas de creciente', 'Hidrogramas en varios puntos', 'Atenuación en llanuras'],
    rio1d: ['Secciones transversales', 'Perfiles de flujo', 'Velocidades y número de Froude', 'Capacidad de estructuras'],
    malla2d: ['Mallas de cálculo', 'Profundidades y velocidades 2D', 'Zonas de flujo peligroso', 'Mapas de resultados'],
    captacion: ['Disponibilidad para captaciones', 'Caudal ambiental remanente', 'Capacidad de dilución', 'Soporte para permisos'],
    ecologico: ['Métodos hidrológicos de caudal ambiental', 'Régimen de caudales remanentes', 'Disponibilidad para el proyecto', 'Soporte para concesiones'],
    puente: ['Socavación general y local', 'Profundidad de cimentación', 'Protección de pilas y estribos', 'Verificación de gálibo'],
    meandro: ['Análisis multitemporal del cauce', 'Zonas de erosión y depósito', 'Tendencias de migración', 'Riesgo para infraestructura'],
    margen: ['Enrocados y gaviones', 'Tamaño de roca y filtros', 'Profundidad de cimentación', 'Alternativas de protección'],
    cruce: ['Socavación en cruces', 'Profundidad de instalación', 'Protección de tuberías y vías', 'Ocupación de cauces'],
    embalse: ['Tránsito en embalses', 'Régimen aguas abajo', 'Caudal ambiental regulado', 'Cambios en el cauce'],
    bocatoma: ['Bocatomas de fondo y laterales', 'Azudes y rejillas', 'Control de excesos', 'Caudal ambiental remanente'],
    descarga: ['Canales de descarga', 'Protección contra socavación', 'Entrega al cauce', 'Niveles de restitución'],
    canal: ['Dimensionamiento con Manning', 'Velocidades admisibles', 'Borde libre y revestimientos', 'Transiciones y curvas'],
    talud: ['Zanjas de coronación', 'Cunetas y bajantes', 'Control de erosión en taludes', 'Entregas seguras'],
    plataforma: ['Pendientes y escorrentía', 'Canales perimetrales', 'Sedimentadores', 'Estructuras de entrega'],
    via: ['Cunetas', 'Alcantarillas y box culverts', 'Bajantes y disipadores', 'Subdrenes'],
    alcantarilla: ['Tuberías y box culverts', 'Control de entrada y salida', 'Cabezales y aletas', 'Protección a la salida'],
    tuberia: ['Diámetros y materiales', 'Línea piezométrica', 'Ventosas y purgas', 'Golpe de ariete'],
    hidrosan: ['Redes de agua potable', 'Desagües sanitarios y ventilación', 'Aguas lluvias de cubiertas', 'Cálculo y planos hidrosanitarios'],
    pluvial: ['Redes de alcantarillado pluvial', 'Sumideros y pozos', 'Modelación de la red', 'Estructuras de descarga'],
    subdren: ['Abatimiento del nivel freático', 'Espaciamiento de drenes', 'Materiales filtrantes', 'Descargas'],
    dren: ['Zanjas filtrantes', 'Geotextiles', 'Gradación de materiales', 'Tuberías perforadas'],
    disipador: ['Rápidas escalonadas', 'Pozos de disipación', 'Resalto hidráulico', 'Protección aguas abajo'],
    erosion: ['Trinchos y diques', 'Revegetación', 'Control de cárcavas', 'Manejo de escorrentía'],
    contacto: ['Separación de aguas limpias y de contacto', 'Canales de desvío', 'Piscinas de sedimentación', 'Balance de aguas'],
    botadero: ['Subdrenes de fondo', 'Canales en bermas', 'Rápidas y entregas', 'Piscinas de sedimentación'],
    relaves: ['Sistemas de decantación', 'Drenes de cimentación', 'Manejo de filtraciones', 'Control de la línea de saturación'],
    sedimentador: ['Tamaño de partícula de diseño', 'Tiempo de retención', 'Eficiencia de remoción', 'Lavado de sedimentos'],
    camara: ['Volumen y sumergencia', 'Aliviaderos', 'Transición a la tubería', 'Control de vórtices'],
    pch: ['Esquema de aprovechamiento', 'Caudal y caída de diseño', 'Obras de captación a descarga', 'Potencia y energía'],
    tunel: ['Estimación de infiltraciones', 'Cunetas y subdrenes', 'Evacuación por gravedad', 'Tratamiento a la salida'],
    bombeo: ['Caudales de bombeo', 'Altura dinámica total', 'Selección de equipos', 'Líneas de impulsión'],
    infiltracion: ['Redes de flujo', 'Caudales de infiltración', 'Drenes de pie', 'Zanjas colectoras'],
    estabilidad: ['Empujes hidrostáticos', 'Subpresiones', 'Volcamiento y deslizamiento', 'Presiones de contacto'],
    inspeccion: ['Inspección y levantamiento', 'Diagnóstico de daños', 'Capacidad actual', 'Recomendaciones priorizadas'],
    planos: ['Plantas, perfiles y secciones', 'Detalles constructivos', 'Control de versiones', 'Revisión de planos de terceros'],
    revision: ['Revisión de supuestos y datos', 'Verificación de métodos', 'Observaciones trazables', 'Concepto de aprobación'],
    auditoria: ['Recálculo independiente', 'Verificación de modelos', 'Comparación de resultados', 'Informe de auditoría'],
    criterios: ['Bases de diseño hidrológico', 'Criterios hidráulicos', 'Normas aplicables', 'Formatos de entrega'],
    equipo: ['Asesoría a disciplinas', 'Coordinación de interfaces', 'Control de entregables', 'Revisión cruzada'],
    interventoria: ['Revisión de entregables', 'Verificación de cálculos', 'Control de alcance y calidad', 'Aprobación por fases']
  };

  /* ---------- Catálogo: un servicio → [familia, variante, descripción, paso inicial] ---------- */
  const IF = (kind, cover) => ({ kind, cover });
  const CAT = [
    [ // 1 Estudios hidrológicos
      ['cuenca', 0, 'De la lluvia al caudal: la cuenca se delimita, se caracteriza y se analiza para entender cómo responde.'],
      ['hipso', 0, 'Forma, relieve y red de drenaje: los números que explican qué tan rápido responde una cuenca.'],
      ['estaciones', 0, 'La información de lluvia y caudal se recopila, se valida y se convierte en datos útiles para el estudio.'],
      ['serie', 0, 'Las series históricas se limpian, se completan y se analizan para conocer el régimen real de la zona.'],
      ['freq', 0, 'La estadística de los eventos extremos define cuánta lluvia o caudal hay que esperar para cada periodo de retorno.'],
      ['niveles', 0, 'Del mínimo de época seca a la creciente extrema: los caudales que definen el diseño y la disponibilidad.'],
      ['duracion', 0, 'Qué porcentaje del tiempo hay al menos cierto caudal: la herramienta clave para aprovechamientos.'],
      ['idf', 0, 'Intensidad, duración y frecuencia de la lluvia en una sola superficie de diseño.'],
      ['clima', 0, 'Tendencias y escenarios futuros para que las obras sigan funcionando durante toda su vida útil.'],
      ['enso', 0, 'El Niño y La Niña cambian la lluvia y los caudales: se cuantifica su efecto en el proyecto.'],
      ['hidrograma', 0, 'Un aguacero se convierte en caudal: pérdidas, transformación y caudal pico.'],
      ['oferta', 0, 'Cuánta agua hay, cuánta debe quedar en el río y cuánta se puede usar, mes a mes.'],
      ['captacion', 0, 'Se evalúa si el río puede abastecer una captación o recibir un vertimiento sin afectarse.'],
      ['informe', IF('ESTUDIO HIDROLÓGICO', ['Estudio', 'hidrológico para', 'licenciamiento']), 'Estudios con el alcance y el formato que exigen las autoridades ambientales.']
    ],
    [ // 2 Diseños hidráulicos y drenaje
      ['plataforma', 0, 'Sistemas que recogen la lluvia sobre una superficie y la entregan sin encharcamientos ni erosión.'],
      ['canal', 0, 'Canales que conducen o desvían el agua con la sección, la pendiente y el revestimiento adecuados.'],
      ['talud', 0, 'Obras que protegen los taludes interceptando la escorrentía arriba y abajo.'],
      ['plataforma', { perim: 1 }, 'Canales que rodean un área para recoger su escorrentía y entregarla en un punto seguro.', 2],
      ['contacto', 0, 'Separar el agua limpia del agua que toca la operación reduce el volumen a tratar.'],
      ['plataforma', { ind: 1 }, 'Drenaje para patios, edificios y vías internas de plantas industriales.'],
      ['via', 0, 'Cunetas y obras de paso que mantienen la vía seca y el drenaje natural funcionando.'],
      ['contacto', { hidro: 1 }, 'Caudales y obras de drenaje dimensionados para cada componente de la mina.'],
      ['tuberia', 0, 'Conducciones a presión o a gravedad con presiones y velocidades bajo control.'],
      ['alcantarilla', 0, 'Obras de paso que dejan pasar la creciente sin afectar la vía ni el terraplén.'],
      ['pluvial', 0, 'Redes que recogen y evacúan la lluvia de zonas urbanas e industriales.'],
      ['subdren', 0, 'Drenes bajo la superficie que bajan el nivel freático y dan estabilidad al terreno.'],
      ['dren', 0, 'Zanjas filtrantes con geotextil, grava y tubería que captan el agua del suelo.'],
      ['disipador', 0, 'Estructuras que bajan el agua de forma segura disipando su energía.'],
      ['erosion', 0, 'Obras y vegetación que detienen la erosión y estabilizan las laderas.']
    ],
    [ // 3 Proyectos hidroeléctricos
      ['pch', 0, 'Hidrología a la medida de una pequeña central: caudal disponible, crecientes y caída.'],
      ['duracion', { design: 1 }, 'Sobre la curva de duración se define cuánto caudal se puede turbinar de forma confiable.', 3],
      ['ecologico', 0, 'El caudal que debe permanecer en el río y el que queda disponible para el proyecto.'],
      ['bocatoma', 0, 'Bocatomas que captan el caudal de diseño en época seca y resisten las crecientes.'],
      ['sedimentador', { des: 1 }, 'Desarenadores que protegen las turbinas atrapando la arena antes de la conducción.'],
      ['canal', { rect: 1 }, 'Canales de aducción que llevan el agua con pendiente mínima y sin pérdidas.'],
      ['tuberia', 0, 'Conducciones y tuberías de presión dimensionadas para caudal, presión y transitorios.'],
      ['camara', 0, 'La transición entre la conducción a flujo libre y la tubería de presión.'],
      ['descarga', 0, 'El agua turbinada regresa al río de forma controlada y sin socavar.'],
      ['inspeccion', 0, 'Diagnóstico de obras en operación: cuánto conducen hoy y qué necesitan.'],
      ['puente', { azud: 1 }, 'La socavación alrededor de azudes y estructuras se estima y se controla.'],
      ['optimiza', 0, 'Una revisión con ojos frescos encuentra ahorros sin sacrificar seguridad.'],
      ['embalse', 0, 'Cómo cambia el río aguas abajo cuando una presa o una central regula su caudal.']
    ],
    [ // 4 Modelación
      ['subcuencas', 0, 'Un modelo hidrológico que transforma la lluvia en caudal en cada parte de la cuenca.'],
      ['hidrograma', 0, 'La lluvia se transforma en hidrogramas de creciente con modelos calibrados.'],
      ['rio1d', 0, 'Perfiles de flujo, velocidades y niveles a lo largo de canales y ríos.'],
      ['inundacion', 0, 'Qué zonas se inundan, con qué profundidad y para qué creciente.'],
      ['flujo', 0, 'Del caudal constante al paso de una onda de creciente que cambia en el tiempo.'],
      ['malla2d', 0, 'Modelos 1D para cauces definidos y 2D cuando el agua se expande por la llanura.'],
      ['alcantarilla', { cap: 1 }, 'Hasta dónde puede llegar una estructura antes de que el agua la supere.', 3],
      ['inundacion', { levels: 1 }, 'Niveles de agua para distintos periodos de retorno sobre el mismo terreno.'],
      ['escenarios', 0, 'Varios escenarios de lluvia y caudal comparados para decidir con criterio.'],
      ['clima', 0, 'Los escenarios futuros de clima se llevan hasta los caudales y niveles de diseño.', 2],
      ['pluvial', { model: 1 }, 'La red de drenaje completa se modela para verificar cada tramo.', 2],
      ['mapas', 0, 'Mapas de amenaza alta, media y baja como parte de estudios técnicos y de ordenamiento.', 4]
    ],
    [ // 5 Socavación, erosión y protección
      ['puente', { general: 1 }, 'Cuánto puede descender el lecho en todo el tramo y alrededor de cada estructura.'],
      ['puente', 0, 'Las pilas y estribos de los puentes, frente a la creciente de diseño.'],
      ['meandro', 0, 'Dónde se erosiona el cauce, dónde deposita y hacia dónde se moverá.'],
      ['margen', 0, 'Obras que protegen las orillas de la acción de la corriente.'],
      ['margen', { rock: 1 }, 'Roca, filtros y revestimientos dimensionados según la fuerza del flujo.'],
      ['estabilidad', 0, 'Empujes del agua y subpresiones: la estructura debe resistir sin volcarse ni deslizarse.'],
      ['disipador', 0, 'Estructuras que transforman la energía del agua antes de entregarla al terreno.'],
      ['cruce', 0, 'Tuberías y vías que cruzan ríos, instaladas a salvo de la socavación.'],
      ['margen', { road: 1 }, 'Recomendaciones para proteger vías, tuberías y estructuras expuestas a la erosión.']
    ],
    [ // 6 Minería
      ['contacto', { hidro: 1 }, 'Hidrología a la medida de tajos, depósitos y plantas.'],
      ['contacto', 0, 'El agua limpia se desvía y el agua de contacto se recoge y se trata por separado.'],
      ['canal', 0, 'Canales que desvían la escorrentía limpia alrededor de la operación.'],
      ['botadero', 0, 'Drenaje interno y externo para depósitos de material sobrante estables.'],
      ['relaves', 0, 'Manejo del agua en presas de relaves: decantación, drenes y filtraciones.'],
      ['plataforma', { ind: 1 }, 'Drenaje de plantas de proceso: patios, edificios y vías internas.'],
      ['sedimentador', 0, 'Piscinas que retienen los sólidos antes de que el agua salga del proyecto.'],
      ['infiltracion', 0, 'Filtraciones a través de diques y depósitos recogidas de forma controlada.'],
      ['tunel', 0, 'Las infiltraciones en túneles y obras subterráneas se captan y se evacúan.'],
      ['bombeo', 0, 'Sistemas que sacan el agua del fondo del tajo hasta el tratamiento.'],
      ['tuberia', { retorno: 1 }, 'Conducciones de agua de retorno y de vertimientos tratados.'],
      ['alcantarilla', { cap: 1 }, 'Se verifica que cada obra proyectada pueda con el caudal que recibirá.', 3],
      ['optimiza', 0, 'Menos obra para el mismo desempeño en el sistema de manejo de aguas.'],
      ['criterios', 0, 'Criterios hidráulicos claros que soportan los estudios ambientales.']
    ],
    [ // 7 Consultoría
      ['revision', { kind: 'ESTUDIO HIDROLÓGICO', cover: ['Estudio', 'hidrológico', 'en revisión'], page: 1 }, 'Una segunda mirada experta a los datos, métodos y resultados hidrológicos.'],
      ['revision', { kind: 'DISEÑO HIDRÁULICO', cover: ['Diseño', 'hidráulico', 'en revisión'], page: 2 }, 'Revisión independiente de diseños antes de construir.'],
      ['auditoria', 0, 'Los cálculos se reproducen de forma independiente y se verifican uno a uno.'],
      ['revision', { kind: 'MEMORIA DE CÁLCULO', cover: ['Memoria', 'de cálculo', 'en revisión'], page: 1 }, 'Memorias revisadas en supuestos, ecuaciones y resultados.'],
      ['planos', 0, 'Planos revisados en geometría, cotas, detalles y coherencia con los cálculos.', 3],
      ['criterios', 0, 'Se evalúa si los criterios de diseño son adecuados para el proyecto.'],
      ['optimiza', 0, 'La misma función con menos obra y menor costo.'],
      ['informe', IF('CONCEPTO TÉCNICO', ['Concepto', 'técnico', 'especializado']), 'Respuestas técnicas claras y sustentadas a preguntas concretas.', 4],
      ['equipo', 0, 'Acompañamiento especializado a equipos de diseño durante el proyecto.'],
      ['equipo', { coord: 1 }, 'Coordinación entre disciplinas para entregar un proyecto integrado.'],
      ['interventoria', 0, 'Supervisión técnica que garantiza la calidad de los diseños contratados.'],
      ['alternativas', 0, 'Comparación objetiva para elegir la mejor solución.'],
      ['riesgos', 0, 'Los riesgos hidráulicos se identifican temprano para diseñar con ellos en mente.'],
      ['informe', IF('ESPECIFICACIONES TÉCNICAS', ['Especificaciones', 'técnicas de', 'construcción']), 'Materiales, procedimientos, tolerancias y forma de pago de cada actividad.', 1]
    ],
    [ // 8 Complementarios
      ['topo', 0, 'La topografía se transforma en un modelo útil para la hidráulica.'],
      ['cuenca', 0, 'Delimitación y caracterización de cuencas con herramientas SIG.', 0, 1],
      ['mapas', 0, 'Mapas temáticos que explican cómo y por dónde se mueve el agua.'],
      ['informe', IF('MEMORIA DE CÁLCULO', ['Memoria', 'de cálculo', 'hidráulico']), 'Cálculos trazables que cualquier revisor puede seguir.', 1],
      ['informe', 0, 'Todo el análisis organizado en un documento claro que se puede revisar, aprobar y construir.'],
      ['criterios', { bases: 1 }, 'Las reglas de diseño definidas antes de empezar, para todo el equipo.'],
      ['presupuesto', 0, 'Del diseño al costo: cada metro cúbico se mide directamente sobre el modelo de la obra.'],
      ['presupuesto', 0, 'Volúmenes de excavación, concreto, acero y enrocado medidos sobre la obra.', 1],
      ['planos', 0, 'Planos hidráulicos completos, con planta, perfil, secciones y detalles.'],
      ['informe', IF('DOCUMENTO AMBIENTAL', ['Componente', 'hidrológico', 'ambiental']), 'Componentes hidrológicos e hidráulicos para estudios y trámites ambientales.']
    ],
    [ // 9 Redes hidrosanitarias
      ['hidrosan', 0, 'Agua potable, desagües sanitarios y aguas lluvias de casas, oficinas y edificaciones, diseñados como un sistema.']
    ]
  ];

  // índice plano de servicios
  const SV = [];
  LINES.forEach((ln, li) => ln.i.forEach((name, k) => {
    const c = (CAT[li] || [])[k] || ['informe', 0, ''];
    SV.push({ li, k, name, fam: c[0], v: c[1] || {}, desc: c[2], s0: c[3] || 0, star: c[4] });
  }));
  const find = name => SV.findIndex(s => s.name === name);

  /* ---------- Motor ---------- */
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  const scene = new T.Scene();
  scene.fog = new T.Fog(0x03101c, 22, 44);
  const camera = new T.PerspectiveCamera(38, 1, .1, 120);
  camera.position.set(12, 9, 12);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: .08, enablePan: false, minDistance: 4, maxDistance: 32, maxPolarAngle: Math.PI * .49, autoRotateSpeed: .55 });
  scene.add(new T.HemisphereLight(0xc9fbf6, 0x03101c, .6));
  const sun = new T.DirectionalLight(0xffffff, .85); sun.position.set(6, 10, 5); scene.add(sun);
  const rim = new T.PointLight(L.AQUA, .8, 30); rim.position.set(-8, 4, -6); scene.add(rim);
  const root = new T.Group(); scene.add(root);

  const $ = id => document.getElementById(id);
  const listEl = $('labList'), svcEl = $('labSvc'), stepsEl = $('labSteps');
  let cur = null, curS = null, idx = -1, line = -1, stage = 0, auto = true, autoT = 0, tween = null, stages = [];
  const STAGE_TIME = 6.5;

  function renderSvc(li) {
    if (!svcEl) return;
    svcEl.innerHTML = '';
    SV.forEach((s, j) => {
      if (s.li !== li) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lab-svc' + (j === idx ? ' active' : '');
      b.innerHTML = `<span>${String(s.k + 1).padStart(2, '0')}</span>${s.name}${s.star ? '<i>Destacado</i>' : ''}`;
      b.onclick = () => open(j);
      svcEl.appendChild(b);
    });
    const a = svcEl.querySelector('.active'); if (a) svcEl.scrollTo({ left: a.offsetLeft - svcEl.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' });
  }

  function dispose(o) {
    o.traverse(n => {
      if (n.geometry) n.geometry.dispose();
      const m = n.material; if (!m) return;
      (Array.isArray(m) ? m : [m]).forEach(mm => { if (mm.map && !mm.map.__keep) mm.map.dispose(); mm.dispose(); });
    });
  }

  // en pantallas angostas la cámara se aleja para que quepa todo el modelo
  function camFor(c) {
    const t = new T.Vector3(...c.target), p = new T.Vector3(...c.pos), w = host.clientWidth, h = host.clientHeight || 1;
    const k = w / h < .8 ? 1.45 : w / h < 1.15 ? 1.2 : 1;
    return t.clone().add(p.sub(t).multiplyScalar(k));
  }
  function build(s) {
    const f = L.F[s.fam];
    if (!f) throw new Error('Escena no encontrada: ' + s.fam);
    return f(s.v);
  }

  function open(i) {
    if (i === idx || i < 0 || i >= SV.length) return;
    const s = SV[i];
    let next;
    try { next = build(s); } catch (e) { console.error(e); return; }
    idx = i;
    if (cur) { root.remove(cur.group); dispose(cur.group); }
    cur = next; curS = s; root.add(cur.group);
    const meta = L.META[s.fam];
    stages = cur.stages || (meta && meta.stages) || [['Vista', s.desc]];
    const can = cur.can || CAN[s.fam] || (meta && meta.can) || [];
    controls.autoRotate = cur.autoRotate !== false;
    tween = { t: 0, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: camFor(cur.cam), toT: new T.Vector3(...cur.cam.target) };
    if (s.li !== line) { line = s.li; if (listEl) [...listEl.children].forEach((b, k) => b.classList.toggle('active', k === line)); }
    renderSvc(s.li);
    const n = SV.filter(x => x.li === s.li).length;
    $('labNum').textContent = `Línea ${String(s.li + 1).padStart(2, '0')} · servicio ${s.k + 1} de ${n}`;
    $('labTitle').textContent = s.name;
    $('labDesc').textContent = s.desc;
    $('labCan').innerHTML = can.map(c => `<li>${c}</li>`).join('');
    stepsEl.innerHTML = '';
    stages.forEach(([name], k) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lab-step';
      b.innerHTML = `<span>${k + 1}</span>${name}<i></i>`;
      b.onclick = () => { setAuto(false); setStage(k); };
      stepsEl.appendChild(b);
    });
    autoT = 0; setStage(Math.min(s.s0, stages.length - 1));
  }

  function setStage(s) {
    stage = s; autoT = 0;
    cur.set(s);
    [...stepsEl.children].forEach((b, k) => { b.classList.toggle('active', k === s); b.classList.toggle('done', k < s); b.querySelector('i').style.width = '0'; });
    const act = stepsEl.children[s]; if (act) stepsEl.scrollTo({ left: act.offsetLeft - 20, behavior: 'smooth' });
    const cap = $('labCaption'); cap.classList.remove('show'); void cap.offsetWidth;
    cap.innerHTML = `<b>${stages[s][0]}</b>${stages[s][1]}`; cap.classList.add('show');
    const lg = cur.legend ? cur.legend(s) : null;
    $('labLegend').innerHTML = lg ? lg.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('') : '';
    const st = cur.stats ? cur.stats(s) : null, box = $('labStats');
    if (!st) box.innerHTML = '';
    else if (st.table) {
      box.innerHTML = `<table><thead><tr><th>Ítem</th><th>Und.</th><th>Cantidad</th></tr></thead><tbody>${st.table.map((r, k) =>
        `<tr class="${st.hi === 9 || st.hi === k ? 'hi' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>
        <p class="lab-note">${st.hi === 9 ? 'Cantidades × APU de la región y fecha = presupuesto de obra.' : 'Cantidades ilustrativas para un tramo de 100 m.'}</p>`;
    } else box.innerHTML = `<div class="lab-kpis">${st.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div><p class="lab-note">Valores ilustrativos.</p>`;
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

  /* ---------- ventana emergente ---------- */
  const modal = $('lab3d');
  let lastFocus = null;
  function show(i) {
    lastFocus = document.activeElement;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('modal-open');
    visible = true; resize(); open(i); setAuto(true); autoT = 0;
    const ld = $('labLoader');
    if (ld && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clearTimeout(show._t); ld.classList.remove('on'); void ld.offsetWidth; ld.classList.add('on');
      show._t = setTimeout(() => ld.classList.remove('on'), 1250);
    }
    const box = modal.querySelector('.lab-box'); if (box) box.scrollTop = 0;
    setTimeout(() => modal.querySelector('.lab-close').focus({ preventScroll: true }), 50);
  }
  function hide() {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('modal-open');
    visible = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) hide(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-lab-name]'); if (b) { e.preventDefault(); show(find(b.dataset.labName)); } });

  function frame(dt) {
    time += dt;
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / 1.4); const k = L.ease(tween.t);
      camera.position.lerpVectors(tween.fromP, tween.toP, k); controls.target.lerpVectors(tween.fromT, tween.toT, k);
      if (tween.t >= 1) tween = null;
    }
    if (auto) {
      autoT += dt;
      const active = stepsEl.children[stage]; if (active) active.querySelector('i').style.width = Math.min(100, autoT / STAGE_TIME * 100) + '%';
      if (autoT > STAGE_TIME) setStage((stage + 1) % stages.length);
    }
    cur.update(time, dt);
    cur.group.traverse(o => o.userData.tick && o.userData.tick(dt, time));
    controls.update();
    renderer.render(scene, camera);
  }
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!visible || !cur) return;
    frame(dt);
  })(last);

  window.LAB3D = {
    open: i => show(i), close: hide,
    openService: (name, li) => { let i = li != null ? SV.findIndex(s => s.name === name && s.li === li) : -1; if (i < 0) i = find(name); show(i); },
    // pruebas: recorre servicios y pasos sin esperar
    _count: SV.length, _cam: (p, t) => { tween = null; camera.position.set(...p); controls.target.set(...t); frame(.016); }, _test: (i, s, steps = 20) => { open(i); setStage(Math.min(s, stages.length - 1)); for (let k = 0; k < steps; k++) frame(.05); return { fam: SV[i].fam, stages: stages.length }; }
  };
})();
