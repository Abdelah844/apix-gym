// =====================================================
// APIX GYM 2.0 · PRUEBAS AUTOMÁTICAS
// Se ejecutan igual en el navegador (Ajustes → Pruebas) y en Node (node test/correr.js).
// Cada prueba crea sus propios datos; al terminar se restauran los datos del usuario.
// =====================================================

const TODO_EQUIPO = ["barra", "mancuernas", "maquina", "polea", "corporal"];
const OBJ = { series: 3, repMin: 8, repMax: 12, descanso: 90 };

// ---------- Ayudas para crear datos de prueba ----------

function estadoPrueba(cambios) {
  const perfil = { nombre: "Prueba", usuario: "prueba", sexo: "hombre", edad: 25, altura: 175, peso: 75, experiencia: "intermedio",
    objetivo: "masa", dias: 4, duracion: 60, lugar: "gimnasio", equipo: TODO_EQUIPO.slice(), evitar: "", lesiones: "" };
  for (const k in (cambios || {})) perfil[k] = cambios[k];
  estado = estadoVacio(perfil);
  estado.pesoCorporal = [{ fecha: "2025-01-01", kg: perfil.peso }];
}

// sesionPrueba("2026-03-02", [["press-banca", [[60, 10], [60, 9, 8]]]], { molestias: { "press-banca": true } })
function sesionPrueba(fecha, lista, extra) {
  extra = extra || {};
  const ejercicios = lista.map(function (par) {
    return { id: par[0], nota: "", molestias: !!(extra.molestias && extra.molestias[par[0]]), cambio: !!(extra.cambio && extra.cambio[par[0]]),
      series: par[1].map(function (x) { return { peso: x[0], reps: x[1], rpe: x[2] || null, hecha: x[3] === undefined ? true : x[3], sospechosa: !!x[4], confirmada: false }; }) };
  });
  estado.sesiones.push({ id: "t" + estado.sesiones.length + "-" + fecha, fecha: fecha, diaIndex: 0, diaNombre: "Prueba", duracion: 60, ejercicios: ejercicios, prs: [] });
  recalcularHistorial();
}

// Un entreno suelto (sin añadirlo al estado), con el id que se quiera
function entrenoSuelto(id, fecha) {
  const antes = estado.sesiones; estado.sesiones = [];
  sesionPrueba(fecha, [["press-banca", [[60, 10]]]]);
  const s = estado.sesiones[0]; estado.sesiones = antes; s.id = id;
  return s;
}

// Varias sesiones de cuerpo completo, una por semana
function historialCompleto(semanas, kgBase) {
  const ejercicios = ["press-banca", "jalon", "press-militar", "curl-barra", "extension-polea", "sentadilla", "curl-femoral-tumbado", "hip-thrust",
    "press-maquina", "remo-maquina", "elevaciones-laterales", "curl-martillo", "triceps-maquina", "prensa", "peso-muerto-rumano", "abductores"];
  for (let i = 0; i < semanas; i++) {
    const fecha = sumarDias("2026-01-05", i * 7);
    sesionPrueba(fecha, ejercicios.map(function (id) {
      const e = buscarEj(id);
      const kg = redondearA(e.factor * 75 * (kgBase || 0.6), 2.5);
      return [id, [[kg, 8], [kg, 8], [kg, 7]]];
    }));
  }
}

function casi(a, b, margen) { return Math.abs(a - b) <= (margen || 0.01); }

// Simula que el almacenamiento falla (memoria llena)
function simularFallo(activo) {
  const proto = Object.getPrototypeOf(localStorage);
  if (activo) { proto._setOriginal = proto.setItem; proto.setItem = function () { throw new Error("QuotaExceededError"); }; }
  else if (proto._setOriginal) { proto.setItem = proto._setOriginal; delete proto._setOriginal; }
}

// ---------- Lista de pruebas ----------

const PRUEBAS = [
  // ===== Fórmula de fuerza =====
  ["Fórmula", "1RM: 100 kg × 1 = 103,3 y × 10 = 133,3", function () {
    return (casi(unaRM(100, 1), 103.333) && casi(unaRM(100, 10), 133.333)) || "Valores: " + unaRM(100, 1) + ", " + unaRM(100, 10);
  }],
  ["Fórmula", "Cada repetición vale +3,3 % y por encima de 12 no suma", function () {
    if (!casi(unaRM(100, 6) - unaRM(100, 5), 3.333)) return "Una rep no vale 3,3 kg sobre 100 kg";
    return (unaRM(100, 20) === unaRM(100, 12) && unaRM(100, 0) === 0) || "No se limita a 12 reps";
  }],
  ["Fórmula", "Peso corporal: 90 kg necesita un 31 % más que 60 kg", function () {
    const r = referenciaCorporal(90) / referenciaCorporal(60);
    return casi(r, 1.312, 0.005) || "Proporción " + r.toFixed(3);
  }],

  // ===== Rangos =====
  ["Rangos", "Mismos registros dan siempre el mismo rango", function () {
    estadoPrueba(); historialCompleto(8);
    const a = JSON.stringify(fotoRangos()) + puntosGlobal();
    estado = JSON.parse(JSON.stringify(estado));
    return a === JSON.stringify(fotoRangos()) + puntosGlobal() || "Resultados distintos";
  }],
  ["Rangos", "El orden de las sesiones no cambia el rango", function () {
    estadoPrueba(); historialCompleto(8);
    const a = puntosGlobal();
    estado.sesiones.reverse();
    return a === puntosGlobal() || "Cambió al invertir el orden";
  }],
  ["Rangos", "Cambiar el peso corporal hoy no cambia marcas antiguas", function () {
    estadoPrueba(); historialCompleto(8);
    const a = puntosEjercicio("press-banca");
    estado.pesoCorporal.push({ fecha: "2027-01-01", kg: 95 });
    return a === puntosEjercicio("press-banca") || "Antes " + a + ", después " + puntosEjercicio("press-banca");
  }],
  ["Rangos", "Con más peso corporal, la misma marca vale menos", function () {
    estadoPrueba({ peso: 60 }); sesionPrueba("2026-01-01", [["press-banca", [[70, 8]]]]);
    const ligero = puntosSerie(buscarEj("press-banca"), 70, 8, "2026-01-01");
    estadoPrueba({ peso: 90 }); sesionPrueba("2026-01-01", [["press-banca", [[70, 8]]]]);
    const pesado = puntosSerie(buscarEj("press-banca"), 70, 8, "2026-01-01");
    return pesado < ligero || "No se ajusta al peso corporal";
  }],
  ["Rangos", "Con la misma marca, una mujer obtiene más puntos que un hombre", function () {
    estadoPrueba({ sexo: "hombre" }); sesionPrueba("2026-01-01", [["press-banca", [[50, 8]]], ["sentadilla", [[80, 8]]]]);
    const h = [puntosSerie(buscarEj("press-banca"), 50, 8, "2026-01-01"), puntosSerie(buscarEj("sentadilla"), 80, 8, "2026-01-01")];
    estado.perfil.sexo = "mujer";
    const m = [puntosSerie(buscarEj("press-banca"), 50, 8, "2026-01-01"), puntosSerie(buscarEj("sentadilla"), 80, 8, "2026-01-01")];
    return (m[0] > h[0] && m[1] > h[1]) || "Hombre " + h.map(Math.round) + ", mujer " + m.map(Math.round);
  }],
  ["Rangos", "El ajuste por sexo es mayor en tren superior que en inferior", function () {
    estadoPrueba({ sexo: "mujer" });
    const sup = factorEj(buscarEj("press-banca")) / buscarEj("press-banca").factor;
    const inf = factorEj(buscarEj("sentadilla")) / buscarEj("sentadilla").factor;
    return (casi(sup, 0.65) && casi(inf, 0.75)) || "Superior " + sup + ", inferior " + inf;
  }],
  ["Rangos", "El peso muerto usa el ajuste del tren inferior aunque sea de espalda", function () {
    estadoPrueba({ sexo: "mujer" });
    const pm = factorEj(buscarEj("peso-muerto")) / buscarEj("peso-muerto").factor;
    return casi(pm, 0.75) || "Peso muerto: " + pm;
  }],
  ["Rangos", "«Prefiero no decirlo» usa un punto intermedio y es el valor por defecto", function () {
    estadoPrueba({ sexo: "nd" });
    const nd = factorEj(buscarEj("press-banca"));
    estado.perfil.sexo = "hombre"; const h = factorEj(buscarEj("press-banca"));
    estado.perfil.sexo = "mujer"; const m = factorEj(buscarEj("press-banca"));
    if (!(nd < h && nd > m)) return "No es intermedio";
    const antiguo = JSON.parse(JSON.stringify(estado)); antiguo.version = 2; delete antiguo.perfil.sexo;
    const r = validarImport(JSON.stringify(antiguo));
    return (r.ok && r.datos.perfil.sexo === "nd") || "Un perfil antiguo no recibe el valor por defecto";
  }],
  ["Rangos", "Un día excepcional no sube el rango por sí solo", function () {
    estadoPrueba();
    for (let i = 0; i < 6; i++) sesionPrueba(sumarDias("2026-01-05", i * 7), [["press-banca", [[60, 8]]]]);
    const habitual = puntosEjercicio("press-banca");
    sesionPrueba("2026-02-20", [["press-banca", [[85, 8]]]]);
    const mejorDia = puntosSerie(buscarEj("press-banca"), 85, 8, "2026-02-20");
    const ahora = puntosEjercicio("press-banca");
    return (ahora > habitual && ahora < mejorDia - 10) || "Habitual " + habitual + ", ahora " + ahora + ", día bueno " + mejorDia.toFixed(1);
  }],
  ["Rangos", "Entrenar solo un músculo no da rango global alto", function () {
    estadoPrueba();
    for (let i = 0; i < 20; i++) sesionPrueba(sumarDias("2026-01-05", i * 3), [["curl-barra", [[60, 10]]]]);
    const p = puntosGlobal();
    return p <= 12.5 || "Global " + p + " (" + RANGOS[rangoDePuntos(p)].nombre + ")";
  }],
  ["Rangos", "Los entrenos vacíos no desbloquean topes", function () {
    estadoPrueba(); historialCompleto(2, 1.2);
    for (let i = 0; i < 20; i++) sesionPrueba(sumarDias("2026-03-01", i), [["press-banca", [[60, 8, null, false]]]]);
    return (sesionesValidas().length === 2 && puntosGlobal() <= 35) || "Sesiones válidas " + sesionesValidas().length + ", global " + puntosGlobal();
  }],
  ["Rangos", "Una serie en revisión no cuenta hasta confirmarla", function () {
    estadoPrueba(); historialCompleto(6);
    const antes = puntosEjercicio("press-banca");
    sesionPrueba("2026-03-01", [["press-banca", [[200, 8, null, true, true]]]]);
    if (puntosEjercicio("press-banca") !== antes) return "Contó un dato sin confirmar";
    estado.sesiones[estado.sesiones.length - 1].ejercicios[0].series[0].confirmada = true;
    return puntosEjercicio("press-banca") > antes || "Confirmada y aun así no cuenta";
  }],
  ["Rangos", "Con una sola sesión del ejercicio, máximo el tercer rango (Plata)", function () {
    estadoPrueba(); sesionPrueba("2026-01-01", [["press-banca", [[150, 8]]]]);
    return puntosEjercicio("press-banca") <= 35 || "Puntos " + puntosEjercicio("press-banca");
  }],
  ["Rangos", "Un grupo con un solo ejercicio tiene tope del séptimo rango (Diamante)", function () {
    estadoPrueba();
    for (let i = 0; i < 8; i++) sesionPrueba(sumarDias("2026-01-05", i * 7), [["press-banca", [[140, 8]]]]);
    return puntosGrupo("pecho") <= 77 || "Pecho " + puntosGrupo("pecho");
  }],

  // ===== Calidad de datos =====
  ["Datos", "500 kg y 80 repeticiones se bloquean", function () {
    estadoPrueba(); historialCompleto(3);
    return (validarSerie("press-banca", 500, 8).nivel === "error" && validarSerie("press-banca", 60, 80).nivel === "error") || "No se bloquearon";
  }],
  ["Datos", "Un posible peso en libras queda en revisión", function () {
    estadoPrueba(); sesionPrueba("2026-01-01", [["press-banca", [[60, 8]]]]);
    return validarSerie("press-banca", 132, 8).nivel === "aviso" || "No avisó";
  }],
  ["Datos", "Importar rechaza datos inválidos y acepta copias buenas", function () {
    estadoPrueba(); historialCompleto(2);
    if (validarImport("hola").ok) return "Aceptó texto que no es JSON";
    if (validarImport('{"perfil":{"nombre":"x"},"sesiones":[{"fecha":"2026-01-01","ejercicios":[{"id":"inventado","series":[]}]}]}').ok) return "Aceptó un ejercicio inventado";
    if (validarImport('{"perfil":{"nombre":"x"},"sesiones":[{"fecha":"2026-01-01","ejercicios":[{"id":"press-banca","series":[{"peso":900,"reps":5}]}]}]}').ok) return "Aceptó 900 kg";
    return validarImport(JSON.stringify(estado)).ok || "Rechazó una copia válida";
  }],

  // ===== Guardado =====
  ["Guardado", "Cerrar y abrir conserva los datos", function () {
    estadoPrueba(); historialCompleto(3);
    const antes = JSON.stringify(estado);
    guardar(); estado = null; cargar();
    return JSON.stringify(estado) === antes || "Los datos cambiaron";
  }],
  ["Guardado", "Si el archivo principal se daña, se recupera de la copia", function () {
    estadoPrueba(); historialCompleto(3);
    const antes = estado.sesiones.length;
    guardar();
    localStorage.setItem(CLAVE, "{roto");
    estado = null; cargar();
    return (estado && estado.sesiones.length === antes && recuperadoDeCopia) || "No se recuperó";
  }],
  ["Guardado", "Si guardar falla, se avisa, no se pierde nada y se puede reintentar", function () {
    estadoPrueba(); historialCompleto(2);
    simularFallo(true);
    const ok = guardar();
    const avisado = errorGuardado;
    simularFallo(false);
    if (ok || !avisado) return "El fallo no se detectó";
    if (estado.sesiones.length !== 2) return "Se perdieron datos en memoria";
    return (guardar() && !errorGuardado) || "El reintento no funcionó";
  }],

  // ===== Sesiones =====
  ["Sesiones", "Registrar 100 series sin pérdidas", function () {
    estadoPrueba();
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    crearSesion(0);
    const e = estado.activa.ejercicios[0];
    e.series = [];
    for (let i = 0; i < 100; i++) e.series.push({ peso: 40, reps: 10, rpe: null, hecha: true });
    const r = terminarSesion();
    return r.sesion.seriesHechas === 100 || "Se guardaron " + r.sesion.seriesHechas;
  }],
  ["Sesiones", "Terminar dos veces no duplica la sesión", function () {
    estadoPrueba();
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    crearSesion(0);
    estado.activa.ejercicios[0].series[0].hecha = true;
    const copia = JSON.stringify(estado.activa);
    terminarSesion();
    estado.activa = JSON.parse(copia);
    const r = terminarSesion();
    return (r.duplicado && estado.sesiones.length === 1) || "Hay " + estado.sesiones.length + " sesiones";
  }],
  ["Sesiones", "Un entreno sin series hechas no se guarda", function () {
    estadoPrueba();
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    crearSesion(0);
    const r = terminarSesion();
    return (r.vacio && estado.sesiones.length === 0) || "Se guardó un entreno vacío";
  }],
  ["Sesiones", "Un entreno empezado ayer se guarda con su fecha y máximo 3 h", function () {
    estadoPrueba();
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    crearSesion(0);
    const ayer = new Date(); ayer.setDate(ayer.getDate() - 1); ayer.setHours(12, 0, 0, 0);   // ayer a mediodía (con 26 h fallaba justo después de medianoche)
    estado.activa.inicio = ayer.getTime();
    estado.activa.ejercicios[0].series[0].hecha = true;
    const r = terminarSesion();
    return (r.sesion.fecha === fechaTexto(1) && r.sesion.duracion <= 180) || r.sesion.fecha + ", " + r.sesion.duracion + " min";
  }],
  ["Sesiones", "Corregir un entreno recalcula los récords", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-banca", [[60, 8]]]]);
    sesionPrueba("2026-01-08", [["press-banca", [[60, 8]]]]);
    if (estado.sesiones[1].prs.length !== 0) return "Récord falso antes de editar";
    estado.sesiones[1].ejercicios[0].series[0].peso = 65;
    recalcularHistorial();
    return estado.sesiones[1].prs.includes("press-banca") || "No se detectó el récord";
  }],
  ["Sesiones", "Borrar un entreno mantiene los récords coherentes", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-banca", [[60, 8]]]]);
    sesionPrueba("2026-01-08", [["press-banca", [[70, 8]]]]);
    sesionPrueba("2026-01-15", [["press-banca", [[65, 8]]]]);
    estado.sesiones.splice(1, 1);
    recalcularHistorial();
    return estado.sesiones[1].prs.includes("press-banca") || "El récord no pasó a la siguiente sesión";
  }],

  // ===== Rutinas =====
  ["Rutinas", "Ninguna rutina supera el tiempo disponible (480 combinaciones)", function () {
    estadoPrueba();
    const fallos = [];
    for (const objetivo of ["masa", "fuerza", "condicion", "activo"]) for (const nivel of ["principiante", "intermedio", "avanzado"])
      for (let dias = 2; dias <= 6; dias++) for (const duracion of [30, 45, 60, 90]) for (const equipo of [TODO_EQUIPO, ["mancuernas", "corporal"]]) {
        const r = generarRutina({ objetivo: objetivo, nivel: nivel, dias: dias, duracion: duracion, tipo: "auto", equipo: equipo, prioridad: "", evitar: "" });
        for (const d of r.dias) if (duracionDia(d) > duracion) fallos.push(objetivo + "/" + nivel + "/" + dias + "d/" + duracion + "min: " + duracionDia(d));
      }
    return fallos.length === 0 || fallos.length + " fallos, p. ej. " + fallos[0];
  }],
  ["Rutinas", "La selección no depende del orden de la biblioteca", function () {
    estadoPrueba();
    const op = { objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" };
    const a = JSON.stringify(generarRutina(op).dias);
    const original = EJERCICIOS.slice();
    EJERCICIOS.reverse();
    const b = JSON.stringify(generarRutina(op).dias);
    EJERCICIOS.length = 0; for (const e of original) EJERCICIOS.push(e);
    return a === b || "La rutina cambió al reordenar la biblioteca";
  }],
  ["Rutinas", "Los ejercicios que no puedes hacer no aparecen", function () {
    estadoPrueba();
    estado.evitados = ["press-banca", "sentadilla", "jalon"];
    const r = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    return !r.dias.some(function (d) { return d.ejercicios.some(function (o) { return estado.evitados.includes(o.id); }); }) || "Apareció un ejercicio evitado";
  }],
  ["Rutinas", "Las rutinas de gimnasio cumplen volumen y recuperación", function () {
    estadoPrueba();
    const fallos = [];
    for (const nivel of ["principiante", "intermedio", "avanzado"]) for (let dias = 3; dias <= 6; dias++) {
      const r = generarRutina({ objetivo: "masa", nivel: nivel, dias: dias, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
      for (const p of r.problemas) if (p.tipo === "recuperacion" || p.tipo === "volumen-alto") fallos.push(nivel + " " + dias + "d: " + p.msg);
    }
    return fallos.length === 0 || fallos.length + " fallos, p. ej. " + fallos[0];
  }],
  ["Rutinas", "Reparte bien las series: con 3 días de 60 min o más, ningún músculo se queda corto ni sobrado", function () {
    for (const objetivo of ["masa", "fuerza", "condicion", "activo"]) for (const nivel of ["principiante", "intermedio", "avanzado"]) for (const d of [[3, 60], [4, 45], [4, 60], [5, 60], [6, 60]]) {
      estadoPrueba();
      const r = generarRutina({ objetivo: objetivo, nivel: nivel, dias: d[0], duracion: d[1], tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
      if (r.problemas.length && !(objetivo === "fuerza" && d[0] === 3)) return [objetivo, nivel, d[0] + "d", d[1]].join(" ") + ": " + r.problemas[0].msg;
      if (objetivo === "masa") {
        const v = volumenSemanal(r), todos = GRUPOS_PRINCIPALES.map(function (g) { return v[g]; });
        if (Math.min.apply(null, todos) < (d[1] < 60 ? 5 : 7)) return nivel + " " + d[0] + "d " + d[1] + ": " + JSON.stringify(v);
      }
    }
    return true;
  }],
  ["Rutinas", "Salen ejercicios conocidos y cada semana hay jalón y remo", function () {
    for (const nivel of ["principiante", "intermedio", "avanzado"]) for (const n of [3, 4, 5, 6]) {
      estadoPrueba();
      const r = generarRutina({ objetivo: "masa", nivel: nivel, dias: n, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
      const ids = r.dias.reduce(function (t, d) { return t.concat(d.ejercicios.map(function (o) { return o.id; })); }, []);
      const raros = ids.filter(function (id) { return GRUPOS_PRINCIPALES.includes(buscarEj(id).grupo) && !CONOCIDOS.includes(id); });
      if (raros.length) return nivel + " " + n + "d: " + raros.join();
      for (const patron of ["vertical", "horizontal"]) if (!ids.some(function (id) { return buscarEj(id).patron === "Tirón " + patron; })) return nivel + " " + n + "d sin tirón " + patron;
    }
    return CONOCIDOS.every(function (id) { return buscarEj(id); }) || "hay un ejercicio de la lista que no existe";
  }],
  ["Rutinas", "Con entrenos guardados también varía (jalón y remo) y con 2 días de 30 min no deja ningún músculo a cero", function () {
    estadoPrueba();
    for (let i = 1; i <= 8; i++) sesionPrueba(fechaTexto(i * 3), [["jalon", [[40, 8]]], ["press-banca", [[40, 8]]], ["sentadilla", [[50, 8]]]]);
    const op = { objetivo: "masa", nivel: "principiante", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" };
    const ids = generarRutina(op).dias.reduce(function (t, d) { return t.concat(d.ejercicios.map(function (o) { return o.id; })); }, []);
    if (!ids.includes("jalon") || !ids.some(function (id) { return buscarEj(id).patron === "Tirón horizontal"; })) return ids.join();
    for (const nivel of ["principiante", "intermedio"]) {
      const v = volumenSemanal(generarRutina(Object.assign({}, op, { nivel: nivel, dias: 2, duracion: 30 })));
      if (GRUPOS_PRINCIPALES.some(function (g) { return v[g] === 0; })) return nivel + ": " + JSON.stringify(v);
    }
    return true;
  }],
  ["Rutinas", "El músculo prioritario se lleva más series que sin prioridad", function () {
    estadoPrueba();
    const g = function (p) { return volumenSemanal(generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: p, evitar: "" }))[p || "pecho"]; };
    return g("pecho") > g("") || "Con prioridad " + g("pecho") + ", sin ella " + g("");
  }],
  ["Rutinas", "El validador detecta un músculo sin recuperación", function () {
    estadoPrueba();
    const r = { objetivo: "masa", nivel: "intermedio", duracion: 90, dias: [0, 1, 2, 3].map(function (i) {
      return { nombre: "Día " + (i + 1), ejercicios: [{ id: "press-banca", series: 4, repMin: 6, repMax: 10, descanso: 120 }] };
    }) };
    return validarRutina(r).some(function (p) { return p.tipo === "recuperacion"; }) || "No lo detectó";
  }],

  // ===== Progresión =====
  ["Progresión", "Una sola sesión buena no sube el peso: pide confirmarla", function () {
    estadoPrueba(); sesionPrueba("2026-01-01", [["press-maquina", [[60, 12], [60, 12], [60, 12]]]]);
    return recomendar("press-maquina", OBJ).accion === "mantener" || "Subió con una sola sesión";
  }],
  ["Progresión", "Dos sesiones seguidas en el máximo de reps sí suben", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-maquina", [[60, 12], [60, 12], [60, 12]]]]);
    sesionPrueba("2026-01-04", [["press-maquina", [[60, 12], [60, 12], [60, 12]]]]);
    const r = recomendar("press-maquina", OBJ);
    return (r.accion === "subir" && r.peso === 62.5) || r.accion + " " + r.peso;
  }],
  ["Progresión", "Con molestias no se sube peso", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-maquina", [[60, 12], [60, 12], [60, 12]]]]);
    sesionPrueba("2026-01-04", [["press-maquina", [[60, 12], [60, 12], [60, 12]]]], { molestias: { "press-maquina": true } });
    return recomendar("press-maquina", OBJ).accion !== "subir" || "Subió con molestias";
  }],
  ["Progresión", "Tras cambiar de máquina o técnica no se sube peso", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-maquina", [[60, 12], [60, 12], [60, 12]]]]);
    sesionPrueba("2026-01-04", [["press-maquina", [[60, 12], [60, 12], [60, 12]]]], { cambio: { "press-maquina": true } });
    return recomendar("press-maquina", OBJ).accion !== "subir" || "Subió tras cambiar de máquina";
  }],
  ["Progresión", "Con esfuerzo máximo (RPE 10) no se sube peso", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-maquina", [[60, 12, 10], [60, 12, 10], [60, 12, 10]]]]);
    sesionPrueba("2026-01-04", [["press-maquina", [[60, 12, 10], [60, 12, 10], [60, 12, 10]]]]);
    return recomendar("press-maquina", OBJ).accion !== "subir" || "Subió con RPE 10";
  }],
  ["Progresión", "No propone subidas mayores del 10 %", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["elevaciones-laterales", [[8, 12], [8, 12], [8, 12]]]]);
    sesionPrueba("2026-01-04", [["elevaciones-laterales", [[8, 12], [8, 12], [8, 12]]]]);
    const r = recomendar("elevaciones-laterales", OBJ);
    return r.accion !== "subir" || "Propuso pasar de 8 a " + r.peso + " kg";
  }],
  ["Progresión", "Con fatiga alta esta semana no se sube peso", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(3), [["press-maquina", [[60, 12, 9], [60, 12, 9], [60, 12, 9]]], ["jalon", [[50, 10, 10], [50, 10, 10], [50, 10, 10]]]]);
    sesionPrueba(fechaTexto(1), [["press-maquina", [[60, 12, 9], [60, 12, 9], [60, 12, 9]]], ["jalon", [[50, 10, 10], [50, 10, 10], [50, 10, 10]]]]);
    return recomendar("press-maquina", OBJ).accion !== "subir" || "Subió con fatiga alta";
  }],

  // ===== Retos y privacidad =====
  ["Retos", "Un reto solo cuenta tus sesiones válidas dentro de sus fechas", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-banca", [[60, 8]]]]);
    sesionPrueba("2026-01-10", [["press-banca", [[60, 8]]]]);
    sesionPrueba("2026-01-12", [["press-banca", [[60, 8, null, false]]]]);
    sesionPrueba("2026-02-01", [["press-banca", [[60, 8]]]]);
    return progresoReto({ tipo: "entrenos", meta: 5, inicio: "2026-01-05", fin: "2026-01-31" }) === 1 || "Contó " + progresoReto({ tipo: "entrenos", meta: 5, inicio: "2026-01-05", fin: "2026-01-31" });
  }],
  ["Retos", "Dos entrenos el mismo día cuentan como uno, igual que en la racha", function () {
    estadoPrueba();
    estado.sesiones = [];
    guardarCardioSuelto(crearCardio("bici", "10", "", "", ""));
    const copia = JSON.parse(JSON.stringify(estado.sesiones[0]));
    copia.id = "otra";
    estado.sesiones.push(copia);
    const reto = { tipo: "entrenos", meta: 5, inicio: hoy(), fin: sumarDias(hoy(), 7) };
    if (sesionesValidas().length !== 2) return "La prueba necesita dos entrenos: " + sesionesValidas().length;
    if (progresoReto(reto) !== 1) return "El mismo día cuenta " + progresoReto(reto);
    copia.fecha = sumarDias(hoy(), 1);
    return progresoReto(reto) === 2 || "Dos días distintos cuentan " + progresoReto(reto);
  }],
  ["Retos", "Marca en kilos: cuenta la serie con esas repeticiones o más, desde donde empezaste", function () {
    estadoPrueba(); estado.sesiones = [];
    sesionPrueba(fechaTexto(12), [["press-banca", [[40, 5], [35, 8]]]]);
    const r = { tipo: "marca", ejercicio: "press-banca", meta: 45, reps: 5, desde: 40, inicio: fechaTexto(10), fin: sumarDias(hoy(), 17), semanas: 4 };
    if (progresoReto(r) !== 40 || pctReto(r) !== 0) return "Debería empezar en 40: " + progresoReto(r) + " " + pctReto(r);
    sesionPrueba(fechaTexto(5), [["press-banca", [[42.5, 6], [45, 4]]]]);
    if (progresoReto(r) !== 42.5) return "45 × 4 no vale para 45 × 5: " + progresoReto(r);
    if (!(pctReto(r) > 50 && pctReto(r) < 100)) return "La barra debería ir por encima de la mitad: " + pctReto(r);
    if (retoConseguido(r)) return "Aún no está conseguido";
    sesionPrueba(fechaTexto(1), [["press-banca", [[45, 6]]]]);
    return (retoConseguido(r) && pctReto(r) === 100 && nombreReto(r) === "Press de banca con barra: 45 kg × 5") || "Con 45 × 6 está conseguido: " + nombreReto(r);
  }],
  ["Retos", "Cardio suma los minutos de esas fechas", function () {
    estadoPrueba(); estado.sesiones = [];
    guardarCardioSuelto(crearCardio("bici", "10", "", "", ""));
    guardarCardioSuelto(crearCardio("correr", "15", "", "", ""));
    const r = { tipo: "cardio", meta: 60, inicio: hoy(), fin: sumarDias(hoy(), 27), semanas: 4 };
    return (progresoReto(r) === 25 && !retoConseguido(r) && nombreReto(r) === "60 min de cardio en 4 semanas") || progresoReto(r) + " " + nombreReto(r);
  }],
  ["Retos", "Peso corporal: subir y bajar, con la media de la última semana", function () {
    estadoPrueba();
    estado.pesoCorporal = [{ fecha: fechaTexto(20), kg: 60 }, { fecha: fechaTexto(4), kg: 60.6 }, { fecha: fechaTexto(1), kg: 61.4 }];
    const subir = { tipo: "peso", meta: 62, desde: 60, inicio: fechaTexto(20), fin: sumarDias(hoy(), 35), semanas: 8 };
    if (progresoReto(subir) !== 61 || pctReto(subir) !== 50 || retoConseguido(subir)) return "Subir: " + progresoReto(subir) + " " + pctReto(subir);
    if (nombreReto(subir) !== "Subir a 62 kg") return nombreReto(subir);
    const bajar = { tipo: "peso", meta: 60, desde: 63, inicio: fechaTexto(20), fin: sumarDias(hoy(), 35), semanas: 8 };
    if (retoConseguido(bajar) || nombreReto(bajar) !== "Bajar a 60 kg") return "Bajar no está conseguido con 61";
    estado.pesoCorporal.push({ fecha: hoy(), kg: 57.9 });
    return retoConseguido(bajar) || "Con 60 de media ya está: " + progresoReto(bajar);
  }],
  ["Retos", "No deja bajar de peso demasiado, demasiado rápido ni a menores", function () {
    estadoPrueba();
    estado.pesoCorporal = [{ fecha: hoy(), kg: 70 }]; estado.perfil.altura = 175; estado.perfil.edad = 25;
    const f = function (meta, semanas) { return revisarReto({ tipo: "peso", meta: meta, semanas: semanas }); };
    if (f(67, 8).error) return "3 kg en 8 semanas es razonable: " + f(67, 8).error;
    if (!f(60, 4).error) return "10 kg en 4 semanas no debería valer";
    estado.pesoCorporal = [{ fecha: hoy(), kg: 58 }];
    if (!/demasiado bajo/.test(f(56, 8).error)) return "Con 1,75 m, 56 kg es demasiado bajo: " + f(56, 8).error;
    estado.pesoCorporal = [{ fecha: hoy(), kg: 70 }]; estado.perfil.edad = 17;
    if (!f(68, 8).error || f(71, 8).error) return "Con 17 años: subir sí, bajar no";
    if (puedeBajarPeso()) return "Con 17 años no se ofrece bajar de peso";
    // Apix no mete prisa con el peso corporal
    estado.social.retos = [{ id: "p", tipo: "peso", meta: 72, desde: 70, inicio: hoy(), fin: sumarDias(hoy(), 1), semanas: 8 }];
    return retoUrgente() === null || "Apix no debería meter prisa con el peso";
  }],
  ["Retos", "Las metas tienen un tope con sentido", function () {
    estadoPrueba();
    if (!revisarReto({ tipo: "entrenos", meta: 1000, semanas: 4 }).error) return "1.000 entrenos en 4 semanas";
    if (revisarReto({ tipo: "entrenos", meta: 16, semanas: 4 }).error) return "16 entrenos en 4 semanas debería valer";
    if (!revisarReto({ tipo: "marca", ejercicio: "press-banca", meta: 40, reps: 5, desde: 40, semanas: 4 }).error) return "Una meta que ya haces no es un reto";
    if (!revisarReto({ tipo: "marca", ejercicio: "press-banca", meta: 200, reps: 5, desde: 40, semanas: 4 }).error) return "De 40 a 200 kg no";
    return !revisarReto({ tipo: "marca", ejercicio: "press-banca", meta: 42.5, reps: 5, desde: 40, semanas: 4 }).error || "42,5 debería valer";
  }],
  ["Retos", "Las sugerencias salen de tus entrenos y no repiten un reto en marcha", function () {
    estadoPrueba(); estado.sesiones = []; estado.social.retos = []; estado.perfil.objetivo = "masa"; estado.perfil.edad = 20;
    estado.pesoCorporal = [{ fecha: hoy(), kg: 60 }];
    if (sugerenciasRetos().some(function (r) { return r.tipo === "marca"; })) return "Sin entrenos no hay marcas que proponer";
    sesionPrueba(fechaTexto(9), [["press-banca", [[40, 4]]]]);
    sesionPrueba(fechaTexto(2), [["press-banca", [[40, 5], [20, 8]]]]);
    const s = sugerenciasRetos();
    const m = s.find(function (r) { return r.tipo === "marca"; }), p = s.find(function (r) { return r.tipo === "peso"; });
    if (!m || m.meta !== 42.5 || m.reps !== 5 || m.desde !== 40) return "Marca: " + JSON.stringify(m);
    if (!p || p.meta !== 62) return "Peso: " + JSON.stringify(p);
    for (const r of s) if (revisarReto(r).error) return "Propone algo que no vale: " + JSON.stringify(r) + revisarReto(r).error;
    estado.social.retos = [Object.assign({ id: "x", inicio: hoy(), fin: sumarDias(hoy(), 27) }, m)];
    return !sugerenciasRetos().some(function (r) { return r.tipo === "marca" && r.ejercicio === "press-banca"; }) || "Repite un reto en marcha";
  }],
  ["Retos", "Dice si vas a tiempo, y los retos antiguos siguen funcionando", function () {
    estadoPrueba(); estado.sesiones = []; estado.perfil.dias = 4;
    const r = { tipo: "entrenos", meta: 16, inicio: hoy(), fin: sumarDias(hoy(), 27), semanas: 4 };
    if (ritmoReto(r).nivel !== "bien") return "Al empezar vas bien: " + ritmoReto(r).texto;
    const tarde = { tipo: "entrenos", meta: 16, inicio: fechaTexto(25), fin: sumarDias(hoy(), 2), semanas: 4 };
    if (ritmoReto(tarde).nivel !== "justo") return "Faltan 16 y quedan 3 días: " + ritmoReto(tarde).texto;
    const viejo = { tipo: "mejora", ejercicio: "press-banca", meta: 10, inicio: fechaTexto(5), fin: sumarDias(hoy(), 5) };
    if (retoConseguido(viejo) || !nombreReto(viejo) || !ritmoReto(viejo).texto) return "Reto antiguo mal";
    return nombreReto({ tipo: "entrenos", meta: 8, inicio: "2026-01-01", fin: "2026-01-10" }) === "8 entrenos" || "Fechas sueltas";
  }],
  ["Retos", "Apix felicita un reto conseguido una vez, no todos los días", function () {
    estadoPrueba(); estado.sesiones = [];
    guardarCardioSuelto(crearCardio("bici", "30", "", "", ""));
    const r = { id: "c", tipo: "cardio", meta: 20, inicio: hoy(), fin: sumarDias(hoy(), 27), semanas: 4 };
    estado.social.retos = [r];
    if (retoRecienConseguido() !== r) return "Hoy lo tiene que felicitar";
    r.hecho = fechaTexto(4);
    return retoRecienConseguido() === null || "Cuatro días después ya no toca";
  }],
  ["Retos", "Apix no insiste con un reto al que ya no se llega, ni lo repite todos los días", function () {
    estadoPrueba(); estado.sesiones = []; estado.ajustes.diasEntreno = [0, 1, 2, 3, 4, 5, 6];
    const poner = function (r) { estado.social.retos = [Object.assign({ id: "a", semanas: 4 }, r)]; return retoUrgente(); };
    if (poner({ tipo: "entrenos", meta: 16, inicio: fechaTexto(26), fin: sumarDias(hoy(), 1) })) return "16 entrenos en 2 días no se puede";
    if (!poner({ tipo: "entrenos", meta: 2, inicio: fechaTexto(26), fin: sumarDias(hoy(), 1) })) return "2 entrenos en 2 días sí";
    if (poner({ tipo: "constancia", meta: 4, inicio: sumarDias(lunesDe(hoy()), -14), fin: sumarDias(lunesDe(hoy()), 13) })) return "Ya falló una semana";
    const lejos = { tipo: "cardio", meta: 60, inicio: hoy(), fin: sumarDias(hoy(), 27) };
    poner(lejos);
    if (!tocaHablarDelReto(estado.social.retos[0])) return "El primer día sí habla del reto";
    poner(Object.assign({}, lejos, { inicio: fechaTexto(1) }));
    if (tocaHablarDelReto(estado.social.retos[0])) return "Al día siguiente no lo repite";
    poner(Object.assign({}, lejos, { inicio: fechaTexto(1), fin: sumarDias(hoy(), 1) }));
    return tocaHablarDelReto(estado.social.retos[0]) || "Los últimos días sí lo recuerda";
  }],
  ["Retos", "En libras propone discos de verdad, y una serie de 35 repeticiones no rompe nada", function () {
    estadoPrueba(); estado.sesiones = []; estado.ajustes.unidad = "lb";
    sesionPrueba(fechaTexto(2), [["press-banca", [[pesoDesdeVista(85), 5]]]]);
    const lb = pesoVista(retoDeMarca("press-banca").meta), lbPeso = pesoVista(retoDePeso(1).meta);
    estado.ajustes.unidad = "kg";
    if (lb !== 90) return "85 lb + 5 = 90, sale " + lb;
    if (lbPeso % 1) return "Peso corporal en libras enteras: " + lbPeso;
    estado.sesiones = [];
    sesionPrueba(fechaTexto(2), [["press-banca", [[20, 35]]]]);
    return !revisarReto(retoDeMarca("press-banca")).error || revisarReto(retoDeMarca("press-banca")).error;
  }],
  ["Retos", "Al juntar dos móviles no se pierden los retos, y los dañados se descartan", function () {
    estadoPrueba();
    const a = JSON.parse(JSON.stringify(estado)), b = JSON.parse(JSON.stringify(estado));
    a.social.retos = [{ id: "r1", tipo: "cardio", meta: 60, inicio: hoy(), fin: hoy() }];
    b.social.retos = [{ id: "r1", tipo: "cardio", meta: 60, inicio: hoy(), fin: hoy() }, { id: "r2", tipo: "entrenos", meta: 8, inicio: hoy(), fin: hoy() }];
    const ids = juntarDatos(a, b).social.retos.map(function (r) { return r.id; }).sort().join();
    if (ids !== "r1,r2") return "Retos juntos: " + ids;
    return (retoSano(a.social.retos[0]) && !retoSano({ id: "x", tipo: "entrenos", meta: "<img src=x>", inicio: hoy(), fin: hoy() }) && !retoSano({ id: "x", tipo: "nada", meta: 3, inicio: hoy(), fin: hoy() })) || "No separa los retos dañados";
  }],
  ["Copia", "La copia en archivo lleva las fotos de progreso y las dañadas se descartan", function () {
    estadoPrueba();
    const buena = { fecha: "2026-11-14", lado: "espalda", jpg: btoa("foto de prueba") };
    const r = validarImport(exportarDatos([buena]));
    if (!r.ok || r.fotos.length !== 1 || r.fotos[0].lado !== "espalda" || atob(r.fotos[0].jpg) !== "foto de prueba") return "No vuelve igual: " + JSON.stringify(r.fotos || r.msg);
    const mal = validarImport(exportarDatos([buena, null, { fecha: "ayer", lado: "frente", jpg: "AAAA" }, { fecha: "2026-11-14", lado: "frente", jpg: "<img onerror=x>" }, { fecha: "2026-11-14", lado: "arriba", jpg: "AAAA" }]));
    if (!mal.ok || mal.fotos.length !== 1) return "Deja pasar fotos dañadas: " + (mal.fotos || []).length;
    const sin = validarImport(exportarDatos());
    return (sin.ok && sin.fotos.length === 0 && exportarDatos().indexOf('"fotos"') < 0) || "Una copia sin fotos debe seguir valiendo";
  }],
  ["Retos", "Hacer más repeticiones también acerca a la marca, y avisa cuando ya tienes la fuerza", function () {
    estadoPrueba(); estado.sesiones = [];
    sesionPrueba(fechaTexto(12), [["press-banca", [[40, 5]]]]);
    const r = { tipo: "marca", ejercicio: "press-banca", meta: 42.5, reps: 5, desde: 40, inicio: fechaTexto(10), fin: sumarDias(hoy(), 17), semanas: 4 };
    sesionPrueba(fechaTexto(5), [["press-banca", [[40, 6]]]]);
    const seis = pctReto(r);
    if (!(seis > 0 && seis < 99)) return "40 × 6 acerca a 42,5 × 5: " + seis;
    sesionPrueba(fechaTexto(2), [["press-banca", [[40, 8]]]]);
    if (retoConseguido(r) || pctReto(r) !== 99) return "40 × 8 no es 42,5 × 5, pero ya hay fuerza: " + pctReto(r);
    return /prueba 42,5 kg × 5/.test(ritmoReto(r).texto) || ritmoReto(r).texto;
  }],
  ["Retos", "Al acabar un entreno salen los retos que avanzan, y el conseguido el primero", function () {
    estadoPrueba(); estado.sesiones = [];
    sesionPrueba(fechaTexto(12), [["press-banca", [[40, 5]]]]);
    estado.social.retos = [
      { id: "e", tipo: "entrenos", meta: 16, semanas: 4, inicio: fechaTexto(5), fin: sumarDias(hoy(), 22) },
      { id: "c", tipo: "cardio", meta: 60, semanas: 4, inicio: fechaTexto(5), fin: sumarDias(hoy(), 22) },
      { id: "m", tipo: "marca", ejercicio: "press-banca", meta: 42.5, reps: 5, desde: 40, semanas: 4, inicio: fechaTexto(5), fin: sumarDias(hoy(), 22) }];
    sesionPrueba(hoy(), [["press-banca", [[42.5, 5]]]]);
    const s = estado.sesiones[estado.sesiones.length - 1], n = estado.sesiones.length;
    const l = retosDelEntreno(s).map(function (x) { return x.reto.id + (x.conseguido ? "!" : ""); }).join();
    if (estado.sesiones.length !== n) return "Ha tocado los entrenos";
    return l === "m!,e" || "Sale " + l;
  }],
  ["Retos", "Cambiar la meta conserva lo que llevas y no deja poner algo ya hecho ni ya pasado", function () {
    estadoPrueba(); estado.sesiones = [];
    sesionPrueba(fechaTexto(20), [["press-banca", [[40, 5]]]]);
    const r = { id: "m", tipo: "marca", ejercicio: "press-banca", meta: 45, reps: 5, desde: 40, semanas: 4, inicio: fechaTexto(18), fin: sumarDias(hoy(), 9) };
    estado.social.retos = [r];
    sesionPrueba(fechaTexto(3), [["press-banca", [[42.5, 5]]]]);
    const con = function (x) { return revisarReto(Object.assign({}, r, x)).error; };
    if (con({ meta: 47.5 })) return "Subir la meta debería valer: " + con({ meta: 47.5 });
    if (!con({ meta: 42.5 })) return "42,5 × 5 ya está hecho";
    return !!con({ semanas: 2 }) || "Con 2 semanas el reto ya habría acabado";
  }],
  ["Retos", "El peso no se da por conseguido con un solo día", function () {
    estadoPrueba();
    const r = { tipo: "peso", meta: 62, desde: 60, inicio: fechaTexto(10), fin: sumarDias(hoy(), 45), semanas: 8 };
    estado.pesoCorporal = [{ fecha: hoy(), kg: 62.5 }];
    if (retoConseguido(r)) return "Un día suelto no vale";
    estado.pesoCorporal = [{ fecha: fechaTexto(9), kg: 61 }, { fecha: hoy(), kg: 62.5 }];
    if (retoConseguido(r)) return "La media de 61 y 62,5 no llega a 62: " + progresoReto(r);
    estado.pesoCorporal = [{ fecha: fechaTexto(3), kg: 62 }, { fecha: hoy(), kg: 62.5 }];
    return retoConseguido(r) || "Con dos días por encima sí: " + progresoReto(r);
  }],
  ["Retos", "No deja tener dos retos iguales ni crear uno que ya has hecho hoy", function () {
    estadoPrueba(); estado.sesiones = []; estado.perfil.edad = 20; estado.pesoCorporal = [{ fecha: hoy(), kg: 70 }];
    estado.social.retos = [{ id: "p", tipo: "peso", meta: 72, desde: 70, inicio: hoy(), fin: sumarDias(hoy(), 50), semanas: 8 }];
    if (!revisarReto({ tipo: "peso", meta: 68, semanas: 8 }).error) return "Subir y bajar de peso a la vez";
    if (revisarReto({ tipo: "peso", meta: 73, semanas: 8, id: "p" }).error) return "Cambiar el que ya tienes sí se puede";
    guardarCardioSuelto(crearCardio("bici", "20", "", "", ""));
    return !!revisarReto({ tipo: "cardio", meta: 15, semanas: 2 }).error || "15 min de cardio ya están hechos hoy";
  }],
  ["Retos", "Al cambiar las semanas, la meta va en proporción; y el singular está bien", function () {
    if (metaParaSemanas({ tipo: "entrenos", meta: 16, semanas: 4 }, 8) !== 32) return "16 en 4 semanas son 32 en 8";
    if (metaParaSemanas({ tipo: "cardio", meta: 60, semanas: 4 }, 2) !== 30) return "60 min en 4 son 30 en 2";
    if (metaParaSemanas({ tipo: "peso", meta: 62, semanas: 8 }, 4) !== 62) return "El peso no cambia";
    if (metaParaSemanas({ tipo: "entrenos", meta: 1, semanas: 8 }, 2) !== 1) return "Nunca menos de 1";
    return (nombreReto({ tipo: "entrenos", meta: 1, semanas: 2 }) === "1 entreno en 2 semanas" && nombreReto({ tipo: "record", meta: 1, semanas: 2 }) === "1 récord en 2 semanas") || nombreReto({ tipo: "entrenos", meta: 1, semanas: 2 });
  }],
  ["Retos", "La mejora de un reto se calcula con datos reales", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-banca", [[60, 8]]]]);
    sesionPrueba("2026-01-20", [["press-banca", [[66, 8]]]]);
    const v = progresoReto({ tipo: "mejora", meta: 5, inicio: "2026-01-10", fin: "2026-01-31", ejercicio: "press-banca" });
    return v === 10 || "Mejora " + v + " %";
  }],
  ["Privacidad", "Con perfil privado no se puede publicar", function () {
    estadoPrueba(); estado.ajustes.privacidad = "privado";
    return (!publicar("entreno", "x").ok && estado.social.posts.length === 0) || "Se publicó";
  }],
  ["Privacidad", "Sin «Mostrar mis entrenos» no se publica", function () {
    estadoPrueba(); estado.ajustes.compartir = false;
    return (!publicar("entreno", "x").ok && estado.social.posts.length === 0) || "Se publicó";
  }],
  ["Privacidad", "Menores de 16 no pueden publicar", function () {
    estadoPrueba({ edad: 15 });
    return !publicar("entreno", "x").ok || "Se publicó";
  }],
  ["Privacidad", "Un perfil nuevo necesita 16 años o más", function () {
    if (edadPermitida(15)) return "Deja crear un perfil con 15 años";
    if (edadPermitida(NaN) || edadPermitida(91)) return "Acepta una edad que no vale";
    return (edadPermitida(16) && edadPermitida(90)) || "No deja con 16 o con 90";
  }],
  ["Privacidad", "Quien ya tenía 14 o 15 años puede guardar su perfil, sin bajar la edad", function () {
    if (!edadPermitida(15, 15) || !edadPermitida(15, 14)) return "No le deja guardar su perfil";
    if (edadPermitida(14, 15)) return "Le deja quitarse años";
    return !edadPermitida(15, 18) || "Deja bajar de 18 a 15";
  }],
  ["Privacidad", "La copia de alguien que ya tenía 15 años se puede recuperar", function () {
    estadoPrueba({ edad: 15 });
    const edadMal = validarEsquema(JSON.parse(JSON.stringify(estado))).filter(function (e) { return e.includes("edad"); });
    return edadMal.length === 0 || edadMal.join(" ");
  }],
  ["Privacidad", "Límite de 10 publicaciones al día", function () {
    estadoPrueba();
    for (let i = 0; i < 12; i++) publicar("entreno", "x" + i);
    return estado.social.posts.length === 10 || "Hay " + estado.social.posts.length;
  }],
  ["Privacidad", "Un usuario bloqueado desaparece del feed y de la búsqueda", function () {
    crearDemo();
    estado.social.bloqueados.push("demo-laura");
    const enFeed = feedVisible().some(function (x) { return x.autorId === "demo-laura"; });
    const enBusqueda = buscarUsuarios("laura").length > 0;
    return (!enFeed && !enBusqueda) || "Sigue apareciendo";
  }],
  ["Privacidad", "Un perfil privado no aparece en la búsqueda", function () {
    crearDemo();
    return buscarUsuarios("hugo").length === 0 || "Apareció un perfil privado";
  }],
  // ===== Auditoría 2.1: un caso por cada defecto encontrado =====
  ["Auditoría 2.1", "«Añadir 1 serie» añade exactamente una serie y dice a qué ejercicio", function () {
    crearDemo();
    estado.rutina.duracion = 90;      // con tiempo de sobra, para que la serie quepa
    const g = "pecho";
    const destino = destinoSerieExtra(estado.rutina, g);
    if (!destino) return "No encontró dónde añadir";
    let antes = 0; for (const d of estado.rutina.dias) for (const o of d.ejercicios) antes += o.series;
    const texto = aplicarSugerencia({ tipo: "volumen", dia: destino.dia, pos: destino.pos, grupo: g });
    let despues = 0; for (const d of estado.rutina.dias) for (const o of d.ejercicios) despues += o.series;
    const nombre = buscarEj(estado.rutina.dias[destino.dia].ejercicios[destino.pos].id).nombre;
    return (despues - antes === 1 && texto.indexOf(nombre) >= 0) || "Añadió " + (despues - antes) + " series";
  }],
  ["Auditoría 2.1", "La recuperación cuenta la carga indirecta (press banca + tríceps al día siguiente)", function () {
    estadoPrueba();
    const r = { objetivo: "masa", nivel: "intermedio", duracion: 90, calendario: [0, 1], dias: [
      { nombre: "Día 1", ejercicios: [{ id: "press-banca", series: 4, repMin: 6, repMax: 10, descanso: 120 }, { id: "press-militar", series: 4, repMin: 6, repMax: 10, descanso: 120 }] },
      { nombre: "Día 2", ejercicios: [{ id: "extension-polea", series: 4, repMin: 10, repMax: 15, descanso: 60 }] }] };
    const triceps = validarRutina(r).some(function (p) { return p.tipo === "recuperacion" && p.grupo === "triceps"; });
    return triceps || "No detectó la carga indirecta del tríceps";
  }],
  ["Auditoría 2.1", "Con calendario real: lunes-miércoles-viernes no da conflictos, lunes-martes-miércoles sí", function () {
    estadoPrueba();
    const dia = function (n) { return { nombre: "Día " + n, ejercicios: [{ id: "press-banca", series: 4, repMin: 6, repMax: 10, descanso: 120 }, { id: "jalon", series: 4, repMin: 6, repMax: 10, descanso: 120 }] }; };
    const cuenta = function (calendario) {
      return validarRutina({ objetivo: "masa", nivel: "intermedio", duracion: 60, dias: [dia(1), dia(2), dia(3)], calendario: calendario }).filter(function (p) { return p.tipo === "recuperacion"; }).length;
    };
    const op = { objetivo: "masa", nivel: "intermedio", dias: 3, duracion: 60, tipo: "completo", equipo: TODO_EQUIPO, prioridad: "", evitar: "" };
    const seguidos = generarRutina(Object.assign({}, op, { calendario: [0, 1, 2] }));
    if (seguidos.calendario.join() !== "0,1,2") return "No respeta los días elegidos";
    if (seguidos.problemas.some(function (p) { return p.tipo === "recuperacion"; })) return "La rutina creada para días seguidos no deja recuperar";
    return (cuenta([0, 2, 4]) === 0 && cuenta([0, 1, 2]) > 0) || "Separados " + cuenta([0, 2, 4]) + ", seguidos " + cuenta([0, 1, 2]);
  }],
  ["Auditoría 2.1", "El domingo y el lunes cuentan como días seguidos", function () {
    return (diasHastaSiguiente([0, 6], 1) === 1 && diasHastaSiguiente([0, 3], 0) === 3 && diasHastaSiguiente([2], 0) === 7) || "Cálculo de días incorrecto";
  }],
  ["Auditoría 2.1", "Estancamiento real: 6 semanas sin mejorar sí se detecta", function () {
    estadoPrueba();
    for (let i = 0; i < 6; i++) sesionPrueba(sumarDias("2026-01-05", i * 7), [["press-maquina", [[60, 10]]]]);
    return estancamiento("press-maquina") !== null || "No lo detectó";
  }],
  ["Auditoría 2.1", "Un cambio de máquina reinicia la comparación (no hay estancamiento)", function () {
    estadoPrueba();
    for (let i = 0; i < 6; i++) sesionPrueba(sumarDias("2026-01-05", i * 7), [["press-maquina", [[60, 10]]]], i === 3 ? { cambio: { "press-maquina": true } } : {});
    return estancamiento("press-maquina") === null || "Comparó sesiones de máquinas distintas";
  }],
  ["Auditoría 2.1", "Las sesiones con molestias o en semana de fatiga no cuentan como estancamiento", function () {
    estadoPrueba();
    for (let i = 0; i < 3; i++) sesionPrueba(sumarDias("2026-01-05", i * 7), [["press-maquina", [[60, 10]]]]);
    for (let i = 3; i < 6; i++) sesionPrueba(sumarDias("2026-01-05", i * 7), [["press-maquina", [[60, 10, 10], [60, 10, 10], [60, 10, 10], [60, 10, 10], [60, 10, 10]]]], { molestias: { "press-maquina": i === 3 } });
    return estancamiento("press-maquina") === null || "Usó sesiones no comparables";
  }],
  ["Auditoría 2.1", "Tres sesiones en pocos días no bastan para hablar de estancamiento", function () {
    estadoPrueba();
    for (let i = 0; i < 3; i++) sesionPrueba(sumarDias("2026-01-05", i * 7), [["press-maquina", [[60, 10]]]]);
    for (let i = 0; i < 3; i++) sesionPrueba(sumarDias("2026-02-01", i * 2), [["press-maquina", [[60, 10]]]]);
    return estancamiento("press-maquina") === null || "Lo detectó con 3 sesiones en 4 días";
  }],
  ["Auditoría 2.1", "Un cambio de peso corporal grande excluye sesiones antiguas", function () {
    estadoPrueba();
    for (let i = 0; i < 6; i++) sesionPrueba(sumarDias("2026-01-05", i * 7), [["press-maquina", [[60, 10]]]]);
    estado.pesoCorporal.push({ fecha: "2026-03-01", kg: 82 });
    return estancamiento("press-maquina") === null || "Comparó con un peso corporal muy distinto";
  }],
  ["Auditoría 2.1", "Tonelaje externo y series efectivas van por separado", function () {
    estadoPrueba();
    sesionPrueba("2026-01-05", [["dominadas", [[0, 8], [0, 8]]], ["press-banca", [[60, 10]]]]);
    const s = estado.sesiones[0];
    const g = seriesEfectivasPorGrupo(estado.sesiones);
    return (s.volumen === 600 && s.seriesEfectivas === 3 && g.espalda === 2 && g.biceps === 1) || "Tonelaje " + s.volumen + ", efectivas " + s.seriesEfectivas;
  }],
  ["Auditoría 2.1", "Las semanas sin entrenos aparecen (con 0) en la gráfica", function () {
    const s = semanasEntre("2026-01-05", "2026-02-02");
    return (s.length === 5 && s[1] === "2026-01-12") || "Semanas: " + s.join(", ");
  }],
  ["Auditoría 2.1", "Importar rechaza series hechas con 0 repeticiones", function () {
    estadoPrueba(); historialCompleto(1);
    const d = JSON.parse(JSON.stringify(estado));
    d.sesiones[0].ejercicios[0].series[0].reps = 0;
    if (validarImport(JSON.stringify(d)).ok) return "Aceptó 0 repeticiones en una serie hecha";
    d.sesiones[0].ejercicios[0].series[0].hecha = false;
    return validarImport(JSON.stringify(d)).ok || "Rechazó una serie pendiente con 0 repeticiones";
  }],
  ["Auditoría 2.1", "Un perfil creado desde el formulario pasa la validación estricta", function () {
    estado = estadoVacio({ nombre: "Abde", usuario: "abde", sexo: "hombre", edad: 19, altura: 175, peso: 68, experiencia: "principiante",
      objetivo: "masa", dias: 3, duracion: 60, lugar: "gimnasio", equipo: ["barra", "mancuernas"], evitar: "", lesiones: "" });
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "principiante", dias: 3, duracion: 60, tipo: "auto", equipo: ["barra", "mancuernas"], prioridad: "", evitar: "" });
    const e = validarEsquema(estado);
    return e.length === 0 || e[0];
  }],
  ["Auditoría 2.1", "Si los datos guardados tienen un error, se cargan con aviso y no se pierden", function () {
    estadoPrueba(); historialCompleto(3);
    estado.perfil.altura = 300;              // valor fuera de rango
    guardar();
    estado = null; cargar();
    return (estado && estado.sesiones.length === 3 && erroresCarga.length > 0) || "Se perdieron los datos";
  }],
  ["Auditoría 2.1", "Importar rechaza perfiles incompletos o con valores no permitidos", function () {
    estadoPrueba();
    const casos = [["equipo", undefined], ["equipo", []], ["equipo", ["laser"]], ["sexo", "otro"], ["edad", 8], ["dias", 9], ["duracion", 37], ["objetivo", "volar"]];
    for (const c of casos) {
      const d = JSON.parse(JSON.stringify(estado));
      if (c[1] === undefined) delete d.perfil[c[0]]; else d.perfil[c[0]] = c[1];
      if (validarImport(JSON.stringify(d)).ok) return "Aceptó " + c[0] + " = " + JSON.stringify(c[1]);
    }
    return true;
  }],
  ["Auditoría 2.1", "La exportación lleva versión y no se aceptan copias de versiones futuras", function () {
    estadoPrueba(); historialCompleto(2);
    const exp = JSON.parse(exportarDatos());
    if (exp.formato !== "apex-gym" || exp.version !== VERSION_DATOS) return "Falta formato o versión";
    const r = validarImport(exportarDatos());
    if (!r.ok || JSON.stringify(r.datos.sesiones) !== JSON.stringify(estado.sesiones)) return "Exportar e importar no da los mismos datos";
    exp.version = VERSION_DATOS + 1;
    return !validarImport(JSON.stringify(exp)).ok || "Aceptó una versión futura";
  }],
  ["Auditoría 2.1", "Una copia antigua (v1) se migra paso a paso", function () {
    estadoPrueba(); historialCompleto(1);
    const v1 = JSON.parse(JSON.stringify(estado));
    delete v1.version; delete v1.perfil.uid; delete v1.perfil.sexo; delete v1.perfil.diasSemana; delete v1.denuncias; delete v1.metricas; delete v1.evitados;
    v1.social.posts = [{ id: "p1", autor: "prueba", tipo: "entreno", texto: "x", fecha: "2026-01-05", likes: ["prueba"], comentarios: [] }];
    const r = validarImport(JSON.stringify(v1));
    if (!r.ok) return "No se pudo migrar: " + r.msg;
    const d = r.datos;
    return (d.version === VERSION_DATOS && d.perfil.uid && d.perfil.sexo === "nd" && d.social.posts[0].autorId === d.perfil.uid && d.social.posts[0].likes[0] === d.perfil.uid) || "Migración incompleta";
  }],
  ["Auditoría 2.1", "Cambiar el nombre de usuario no rompe tus publicaciones (id permanente)", function () {
    estadoPrueba();
    publicar("entreno", "hola");
    const uid = miId();
    estado.perfil.usuario = "nombre.nuevo";
    const mio = feedVisible().find(function (x) { return x.texto === "hola"; });
    return (mio && mio.autorId === uid && nombreDe(mio.autorId, mio.autorNombre) === "nombre.nuevo") || "La publicación se perdió o cambió de autor";
  }],
  ["Auditoría 2.1", "Una denuncia guarda motivo, fecha y estado, y oculta la publicación", function () {
    crearDemo();
    const r = denunciar("p-demo2", "ofensivo", "insulta");
    const d = estado.denuncias[0];
    const oculta = !feedVisible().some(function (x) { return x.id === "p-demo2"; });
    if (!r.ok || !d || d.motivo !== "ofensivo" || d.estado !== "pendiente-envio" || !d.fecha || !d.id || !oculta) return "Denuncia incompleta";
    return !denunciar("p-demo1", "inventado").ok || "Aceptó un motivo inexistente";
  }],
  ["Auditoría 2.1", "No se puede comentar una publicación que no puedes ver", function () {
    crearDemo();
    estado.social.bloqueados.push("demo-marcos");
    return !comentar("p-demo1", "hola").ok || "Comentó en una publicación oculta";
  }],
  ["Auditoría 2.1", "El temporizador sobrevive a una recarga", function () {
    const a = { descanso: { fin: 1000000 + 75000, total: 90 } };
    const copia = JSON.parse(JSON.stringify(a));
    return (descansoRestante(copia, 1000000) === 75 && descansoRestante(copia, 1000000 + 80000) === 0) || "Cálculo incorrecto";
  }],
  ["Auditoría 2.1", "La duración se calibra con lo que tardas de verdad", function () {
    estadoPrueba();
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 90, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    const dia = estado.rutina.dias[0];
    const estimada = duracionDia(dia, 1);
    for (let i = 0; i < 4; i++) {
      estado.sesiones.push({ id: "c" + i, fecha: sumarDias("2026-01-05", i * 7), diaIndex: 0, diaNombre: dia.nombre, duracion: Math.round(estimada * 1.3),
        ejercicios: [{ id: dia.ejercicios[0].id, series: [{ peso: 40, reps: 8, hecha: true }], nota: "" }], prs: [] });
    }
    const f = factorDuracion();
    return casi(f, 1.3, 0.05) || "Factor " + f;
  }],
  // ===== Versión 2.2: biblioteca, máquinas asistidas, Academia y Mi gimnasio =====
  ["2.2 Academia", "Todos los ejercicios tienen ficha completa y animación válida", function () {
    const p = revisarAcademia();
    return p.length === 0 || p.length + " problemas, p. ej. " + p[0];
  }],
  ["2.2 Academia", "Cada ficha tiene las cuatro partes: preparación, ejecución, errores y seguridad", function () {
    estadoPrueba();
    for (const e of EJERCICIOS) {
      const f = fichaEjercicio(e.id);
      if (f.preparacion.length < 1 || f.ejecucion.length < 2 || f.errores.length < 2 || f.seguridad.length < 3) return e.id + ": ficha incompleta";
      if (animacionSVG(e.id, e.nombre).indexOf("<animate") < 0) return e.id + ": sin animación";
    }
    return true;
  }],
  ["2.2 Academia", "Los ejercicios avanzados proponen una alternativa para principiantes", function () {
    estadoPrueba();
    const f = fichaEjercicio("dominadas");
    return (f.alternativa && f.alternativa.nivel === 1) || "Las dominadas no ofrecen alternativa";
  }],
  ["2.2 Biblioteca", "Los 9 ejercicios nuevos existen, con variantes válidas y su grupo", function () {
    const nuevos = ["aductores", "gemelo-sentado", "remo-pecho-apoyado", "dominadas-asistidas", "fondos-asistidos", "hip-thrust-maquina", "sentadilla-multipower", "press-inclinado-multipower", "hiperextensiones"];
    for (const id of nuevos) {
      const e = buscarEj(id);
      if (!e) return "Falta " + id;
      if (!GRUPOS[e.grupo]) return id + ": grupo desconocido";
      if (e.variantes.some(function (v) { return !buscarEj(v); })) return id + ": variante inexistente";
    }
    return EJERCICIOS.length >= 59 || "Hay " + EJERCICIOS.length + " ejercicios";
  }],
  ["2.2 Asistidos", "Con menos ayuda, la carga real y los puntos son mayores", function () {
    estadoPrueba({ peso: 80 });
    const e = buscarEj("dominadas-asistidas");
    const mucha = cargaSerie(e, 40, "2026-01-01"), poca = cargaSerie(e, 10, "2026-01-01");
    return (mucha === 40 && poca === 70 && puntosSerie(e, 10, 8, "2026-01-01") > puntosSerie(e, 40, 8, "2026-01-01")) || "Carga " + mucha + " / " + poca;
  }],
  ["2.2 Asistidos", "Progresar en una máquina asistida es QUITAR ayuda", function () {
    estadoPrueba({ peso: 80 });
    sesionPrueba("2026-01-01", [["dominadas-asistidas", [[30, 12], [30, 12], [30, 12]]]]);
    sesionPrueba("2026-01-04", [["dominadas-asistidas", [[30, 12], [30, 12], [30, 12]]]]);
    const r = recomendar("dominadas-asistidas", OBJ);
    return (r.accion === "subir" && r.peso === 25) || r.accion + " " + r.peso;
  }],
  ["2.2 Asistidos", "Si no llegas a las repeticiones, se propone MÁS ayuda", function () {
    estadoPrueba({ peso: 80 });
    sesionPrueba("2026-01-01", [["dominadas-asistidas", [[20, 5], [20, 4], [20, 4]]]]);
    sesionPrueba("2026-01-04", [["dominadas-asistidas", [[20, 5], [20, 4], [20, 4]]]]);
    const r = recomendar("dominadas-asistidas", OBJ);
    return (r.accion === "bajar" && r.peso === 25) || r.accion + " " + r.peso;
  }],
  ["2.2 Asistidos", "La ayuda no puede igualar tu peso y una bajada brusca de ayuda se revisa", function () {
    estadoPrueba({ peso: 70 });
    if (validarSerie("fondos-asistidos", 70, 8).nivel !== "error") return "Aceptó una ayuda igual al peso corporal";
    sesionPrueba("2026-01-01", [["fondos-asistidos", [[40, 8]]]]);
    if (validarSerie("fondos-asistidos", 20, 8).nivel !== "aviso") return "No avisó de 20 kg menos de ayuda";
    return validarSerie("fondos-asistidos", 50, 8).nivel === "ok" || "Avisó por usar más ayuda";
  }],
  ["2.2 Asistidos", "Los kg de ayuda no cuentan como tonelaje", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["dominadas-asistidas", [[30, 10]]], ["jalon", [[50, 10]]]]);
    return estado.sesiones[0].volumen === 500 || "Tonelaje " + estado.sesiones[0].volumen;
  }],
  ["2.2 Asistidos", "La ayuda inicial es menor que tu peso y mayor para principiantes", function () {
    estadoPrueba({ peso: 80, experiencia: "principiante" });
    const novato = pesoInicial("dominadas-asistidas");
    estado.perfil.experiencia = "avanzado";
    const avanzado = pesoInicial("dominadas-asistidas");
    return (novato < 80 && novato > avanzado) || "Principiante " + novato + ", avanzado " + avanzado;
  }],
  ["2.2 Asistidos", "Los datos de ejemplo usan la ayuda correctamente (menor que el peso y bajando)", function () {
    crearDemo();
    for (const id of ["dominadas-asistidas", "fondos-asistidos"]) {
      const series = seriesDe(id);
      if (!series.length) continue;
      if (series.some(function (s) { return s.peso >= pesoCorporalActual(); })) return id + ": ayuda igual o mayor que el peso corporal";
      if (series[series.length - 1].peso > series[0].peso) return id + ": la ayuda aumenta con el tiempo";
    }
    return true;
  }],
  ["2.2 Mi gimnasio", "Las máquinas que no hay en tu gimnasio no aparecen en las rutinas", function () {
    estadoPrueba();
    estado.noDisponibles = ["prensa", "hack", "press-maquina", "jalon", "remo-maquina", "sentadilla-multipower"];
    for (let dias = 2; dias <= 6; dias++) {
      const r = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: dias, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
      const hay = r.dias.some(function (d) { return d.ejercicios.some(function (o) { return estado.noDisponibles.includes(o.id); }); });
      if (hay) return "Apareció una máquina no disponible con " + dias + " días";
    }
    return true;
  }],
  ["2.2 Mi gimnasio", "Sin ninguna máquina, la rutina se hace con pesos libres", function () {
    estadoPrueba();
    estado.noDisponibles = EJERCICIOS.filter(function (e) { return e.equipo === "maquina" || e.equipo === "polea"; }).map(function (e) { return e.id; });
    const r = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    const total = r.dias.reduce(function (t, d) { return t + d.ejercicios.length; }, 0);
    const soloLibres = r.dias.every(function (d) { return d.ejercicios.every(function (o) { const e = buscarEj(o.id); return e.equipo !== "maquina" && e.equipo !== "polea"; }); });
    return (total >= 12 && soloLibres) || "Ejercicios: " + total;
  }],
  ["2.2 Mi gimnasio", "Las sugerencias de cambio solo proponen máquinas disponibles", function () {
    estadoPrueba();
    estado.noDisponibles = ["remo-pecho-apoyado", "remo-maquina"];
    return !disponible(buscarEj("remo-maquina")) && disponible(buscarEj("remo-mancuerna")) || "La comprobación de disponibilidad falla";
  }],
  ["2.2 Mi gimnasio", "Las copias v3 se migran y una máquina inventada se rechaza", function () {
    estadoPrueba(); historialCompleto(1);
    const v3 = JSON.parse(JSON.stringify(estado)); v3.version = 3; delete v3.noDisponibles;
    const r = validarImport(JSON.stringify(v3));
    if (!r.ok || !Array.isArray(r.datos.noDisponibles)) return "No se migró: " + r.msg;
    const mal = JSON.parse(JSON.stringify(estado)); mal.noDisponibles = ["maquina-inventada"];
    return !validarImport(JSON.stringify(mal)).ok || "Aceptó una máquina inventada";
  }],
  // ===== Apix, la mascota =====
  ["Unidades", "En libras se guarda en kg y se ve en lb sin perder precisión", function () {
    estadoPrueba();
    estado.ajustes.unidad = "lb";
    const kg = pesoDesdeVista(135);                         // escribes 135 lb
    if (Math.abs(kg - 61.235) > 0.01) return "135 lb deberían ser 61,23 kg y son " + kg;
    if (pesoVista(kg) !== 135) return "al volver a verlo sale " + pesoVista(kg);
    if (pesoVista(100) !== 220.5) return "100 kg deberían verse como 220,5 lb";
    if (convertirUnidades("Récord: 100 kg × 5").indexOf("lb") < 0) return "el texto no se convierte";
    estado.ajustes.unidad = "kg";
    return pesoVista(80) === 80 && pesoDesdeVista(80) === 80 || "en kg no debe cambiar nada";
  }],
  ["Unidades", "En millas y pulgadas se guarda en km y cm, y se ve en mi e in", function () {
    estadoPrueba();
    estado.ajustes.unidadDistancia = "mi"; estado.ajustes.unidadMedidas = "in";
    const km = distDesdeVista(3);                            // escribes 3 millas
    if (Math.abs(km - 4.828) > 0.01) return "3 mi deberían ser 4,83 km y son " + km;
    if (distVista(km) !== 3) return "al volver a verlo sale " + distVista(km);
    if (distTexto(5) !== "3,11 mi") return "5 km deberían verse como 3,11 mi y salen " + distTexto(5);
    const c = crearCardio("correr", "30", "3", "", "");
    if (Math.abs(c.km - 4.828) > 0.01) return "el cardio no se guarda en km: " + c.km;
    const cm = medDesdeVista(15);                            // escribes 15 pulgadas
    if (Math.abs(cm - 38.1) > 0.1) return "15 in deberían ser 38,1 cm y son " + cm;
    if (medVista(cm) !== 15) return "al volver a verlo sale " + medVista(cm);
    estado.ajustes.unidadDistancia = "km"; estado.ajustes.unidadMedidas = "cm";
    return distVista(5) === 5 && medVista(40) === 40 && distTexto(5) === "5 km" || "en km y cm no debe cambiar nada";
  }],
  ["Rutinas", "Añadir, duplicar o borrar un día mantiene el calendario cuadrado", function () {
    estadoPrueba();
    estado.rutina = { nombre: "Prueba", dias: [{ nombre: "A", ejercicios: [] }, { nombre: "B", ejercicios: [] }, { nombre: "C", ejercicios: [] }], calendario: [0, 2, 4] };
    const r = estado.rutina;
    r.dias.push({ nombre: "Extra", ejercicios: [] }); cuadrarCalendario(r);
    if (r.calendario.length !== r.dias.length) return "al añadir: " + r.calendario.length + " vs " + r.dias.length;
    r.dias.splice(0, 2); cuadrarCalendario(r);
    if (r.calendario.length !== r.dias.length) return "al borrar: " + r.calendario.length + " vs " + r.dias.length;
    r.calendario = [0]; cuadrarCalendario(r);
    return validarEsquema(estado).length === 0 || validarEsquema(estado).join("; ");
  }],
  ["Mascota", "Felicita al superar un peso que antes no podías, nombrando el ejercicio y el peso", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(8), [["press-banca", [[60, 8]]]]);
    sesionPrueba(fechaTexto(0), [["press-banca", [[65, 8]]]]);
    estado.ajustes.diasEntreno = [(new Date().getDay() + 6) % 7];        // hoy toca entrenar
    const k = estadoMascota();
    // (si hizo todas las series, celebra como «campeón»; si no, con el récord)
    estado.sesiones[estado.sesiones.length - 1].ejercicios[0].series.push({ peso: 70, reps: 8, hecha: false });
    if (!(k.humor === "campeon" || (k.humor === "celebra" && k.mensaje.indexOf("65 kg") >= 0 && k.mensaje.indexOf("press de banca") >= 0))) return k.humor + ": " + k.mensaje;
    const k2 = estadoMascota();
    if (!(k2.humor === "celebra" && k2.mensaje.indexOf("65 kg") >= 0)) return "Sin todas las series: " + k2.humor + ": " + k2.mensaje;
    // Al día siguiente, si toca entrenar, ya no celebra: te anima a ir
    estado.sesiones[estado.sesiones.length - 1].fecha = fechaTexto(1);
    const m = estadoMascota();
    return m.humor === "anima" || "Al día siguiente sigue celebrando: " + m.humor;
  }],
  ["Mascota", "Se enfada cuando pierdes la racha y dice cuántas semanas tenías", function () {
    estadoPrueba();
    const esta = lunesDe(hoy());
    for (let s = 5; s >= 2; s--) for (const d of [0, 2]) sesionPrueba(sumarDias(esta, -s * 7 + d), [["press-banca", [[60, 8]]]]);
    const k = estadoMascota();
    return (k.humor === "enfadado" && k.mensaje.indexOf("4 semanas") >= 0) || k.humor + ": " + k.mensaje;
  }],
  ["Mascota", "Con la racha viva no se enfada", function () {
    estadoPrueba();
    const esta = lunesDe(hoy());
    for (let s = 4; s >= 1; s--) for (const d of [0, 2]) sesionPrueba(sumarDias(esta, -s * 7 + d), [["press-banca", [[60, 8]]]]);
    return estadoMascota().humor !== "enfadado" || "Se enfadó con la racha viva";
  }],
  ["Avisos", "El plan de avisos push solo incluye días de entreno y quita el de hoy si ya entrenaste", function () {
    estadoPrueba();
    estado.ajustes.notif = { recordatorios: true, racha: false, retos: false, hora: 18 };
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "principiante", dias: 3, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    estado.rutina.calendario = [0, 2, 4];                       // lunes, miércoles y viernes
    const lunes = new Date(2026, 10, 9, 10, 0, 0);              // lunes 9 de noviembre de 2026, 10:00
    const plan = planAvisos(lunes, 7);
    if (plan.length !== 3) return "Esperaba 3 avisos en una semana y salen " + plan.length;
    if (new Date(plan[0].cuando).getHours() !== 18) return "El aviso no sale a la hora elegida";
    if (plan[0].titulo.indexOf("entrenar") < 0) return "Texto del aviso incorrecto";
    const tarde = new Date(2026, 10, 9, 19, 0, 0);              // a las 19:00 el aviso de hoy ya pasó
    if (planAvisos(tarde, 7).length !== 2) return "Incluye un aviso de hoy que ya ha pasado";
    sesionPrueba(aTexto(lunes), [["press-banca", [[60, 10]]]]);
    if (planAvisos(lunes, 7).length !== 2) return "No quita el aviso de hoy después de entrenar";
    return true;
  }],
  ["Mascota", "Un día de entreno sin entrenar te anima (las frases rotan)", function () {
    estadoPrueba();
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 6, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "",
      calendario: [0, 1, 2, 3, 4, 5, 6].filter(function (x) { return x !== ((new Date().getDay() + 6) % 7 + 1) % 7; }).slice(0, 6) });
    sesionPrueba(fechaTexto(4), [["press-banca", [[60, 8]]]]);
    const k = estadoMascota();
    // Las frases de "llevas días sin entrenar" rotan según el día: vale cualquiera de ellas
    const posibles = MENSAJES_APIX.animaFuerte.map(function (m) { return m.replace("{dias}", "4"); });
    return (k.humor === "anima" && posibles.indexOf(k.mensaje) >= 0) || k.humor + ": " + k.mensaje;
  }],
  ["Mascota", "En días de descanso no presiona y con molestias pide calma", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(20), [["press-banca", [[60, 8]]]]);        // ya ha entrenado alguna vez: el descanso es de verdad
    const hoyN = (new Date().getDay() + 6) % 7;
    estado.perfil.diasSemana = [(hoyN + 1) % 7, (hoyN + 3) % 7];
    if (estadoMascota().humor !== "descanso") return "No respetó el día de descanso";
    sesionPrueba(fechaTexto(1), [["press-banca", [[60, 8]]]], { molestias: { "press-banca": true } });
    return estadoMascota().humor === "cuida" || "Presionó con molestias";
  }],
  ["Mascota", "El Entrenador es de Apix Pro: oculto sin Pro y con objetivos de peso reales con Pro", function () {
    estadoPrueba();
    estado.ajustes.apixCaracter = "entrenador";
    estado.ajustes.proPrueba = false;
    if (caracteresApix().some(function (c) { return c[0] === "entrenador"; })) return "Sin Pro no debería salir la opción";
    if (apixEntrenador()) return "Sin Pro no debería funcionar aunque esté guardado";
    estado.ajustes.proPrueba = true;
    if (!caracteresApix().some(function (c) { return c[0] === "entrenador"; })) return "Con Pro debería salir la opción";
    if (!apixEntrenador()) return "Con Pro debería estar activo";
    // Rutina de un día con press de banca y una sesión anterior completa en 8 reps: toca subir
    estado.rutina = { nombre: "Prueba", dias: [{ nombre: "Pecho", ejercicios: [{ id: "press-banca", series: 3, repMin: 6, repMax: 8, descanso: 120 }] }] };
    estado.sesiones = [{ id: "s1", fecha: "2026-01-05", dia: "Pecho", duracion: 50, prs: [], ejercicios: [{ id: "press-banca", series: [{ peso: 30, reps: 8, hecha: true, rpe: 7 }, { peso: 30, reps: 8, hecha: true, rpe: 7 }, { peso: 30, reps: 8, hecha: true, rpe: 7 }] }] }];
    recalcularHistorial();
    const m = planEntrenador();
    if (!m || m.indexOf("32,5 kg × 6") < 0) return "El objetivo no es 32,5 kg × 6: " + m;
    estado.ajustes.proPrueba = false;
    estado.ajustes.apixCaracter = "amable";
    return true;
  }],
  ["Mascota", "Apix cambia de frase por la mañana, la tarde y la noche", function () {
    if (tramoDelDia(6) !== 0 || tramoDelDia(13) !== 0 || tramoDelDia(14) !== 1 || tramoDelDia(19) !== 1 || tramoDelDia(20) !== 2 || tramoDelDia(3) !== 2) return "Tramos mal calculados";
    estadoPrueba();
    sesionPrueba(fechaTexto(20), [["press-banca", [[60, 8]]]]);        // ya ha entrenado alguna vez: el descanso es de verdad
    const hoyN = (new Date().getDay() + 6) % 7;
    estado.perfil.diasSemana = [(hoyN + 1) % 7, (hoyN + 3) % 7];      // hoy es día de descanso
    const m = estadoMascota();
    const lista = (new Date().getHours() < 6 ? MENSAJES_APIX.descanso : MENSAJES_APIX[["descansoManana", "descansoTarde", "descansoNoche"][tramoDelDia()]]).map(function (x) { return rellenar(x, { nombre: nombreApix() }); });
    if (m.humor !== "descanso" || lista.indexOf(m.mensaje) < 0) return "La frase de descanso no es la de este momento del día: " + m.mensaje;
    // Las tres listas de descanso no comparten frases
    const todas = MENSAJES_APIX.descansoManana.concat(MENSAJES_APIX.descansoTarde, MENSAJES_APIX.descansoNoche);
    return new Set(todas).size === todas.length || "Hay frases repetidas entre tramos";
  }],
  ["Mascota", "Si ya entrenaste hoy, te felicita; y se puede desactivar", function () {
    estadoPrueba();
    sesionPrueba(hoy(), [["press-banca", [[60, 8]]]]);
    if (estadoMascota().humor !== "campeon") return "No reconoció el entreno completo de hoy";
    if (apixSVG("campeon").indexOf("#FFD23F") < 0 || apixSVG("celebra").indexOf("#FFD23F") < 0 || apixSVG("orgulloso").indexOf("#FFD23F") >= 0) return "Amarillo solo con entreno completo, récord o reto";
    const ult = estado.sesiones[estado.sesiones.length - 1];
    ult.ejercicios[0].series.push({ peso: 60, reps: 8, hecha: false });
    if (estadoMascota().humor !== "orgulloso") return "Con series sin hacer no debería ponerse amarillo";
    ult.ejercicios[0].series.pop();
    estado.ajustes.mascota = false;
    return estadoMascota() === null || "Sigue apareciendo desactivada";
  }],
  ["Mascota", "Apix se dibuja en todos sus humores", function () {
    for (const h of ["contento", "anima", "enfadado", "celebra", "orgulloso", "campeon", "descanso", "cuida"]) if (apixSVG(h).indexOf("<svg") !== 0) return "Falla " + h;
    return true;
  }],
  ["Privacidad", "Fuera de la demo no hay datos ficticios", function () {
    crearDemo();
    estado.modo = "local";
    const ficticios = feedVisible().filter(function (x) { return x.demo; }).length;
    return (ficticios === 0 && buscarUsuarios("a").length === 0) || "Se mostraron datos ficticios";
  }]
  ,
  // ---------- 2.5: más máquinas, fotos, Apix y sonidos ----------
  ["Progreso", "El mapa del cuerpo colorea bien cada músculo según sus series", function () {
    if (nivelMusculo("pecho", 3) !== "poco") return "3 series de pecho a la semana deberían ser poco";
    if (nivelMusculo("pecho", 12) !== "bien") return "12 series de pecho a la semana deberían estar bien";
    if (nivelMusculo("pecho", 25) !== "mucho") return "25 series de pecho a la semana deberían ser mucho";
    if (nivelMusculo("gemelos", 4) !== "bien") return "En gemelos, 4 series a la semana ya están bien";
    return true;
  }],
  ["No perder datos", "Si otra ventana ha guardado un entreno, no se pisa al guardar aquí", function () {
    estadoPrueba(); estado.sesiones = [entrenoSuelto("a", "2026-03-02")]; guardar();
    const otra = JSON.parse(localStorage.getItem(CLAVE));                       // la otra ventana apunta un entreno…
    otra.sesiones.push(entrenoSuelto("b", "2026-03-04"));
    localStorage.setItem(CLAVE, JSON.stringify(otra));
    estado.ajustes.sonido = false; guardar();                                   // …y aquí solo se cambia un ajuste
    const d = JSON.parse(localStorage.getItem(CLAVE));
    return d.sesiones.map(function (s) { return s.id; }).join() === "a,b" && d.ajustes.sonido === false || "Quedan: " + d.sesiones.map(function (s) { return s.id; }).join();
  }],
  ["No perder datos", "Un entreno borrado aquí no vuelve a aparecer por culpa de la otra ventana", function () {
    estadoPrueba(); estado.sesiones = ["a", "b"].map(function (id, i) { return entrenoSuelto(id, "2026-03-0" + (i + 2)); }); guardar();
    const otra = JSON.parse(localStorage.getItem(CLAVE)); otra.ajustes.sonido = false; localStorage.setItem(CLAVE, JSON.stringify(otra));
    estado.sesiones.pop(); guardar();
    return estado.sesiones.length === 1 || "Ha vuelto el borrado";
  }],
  ["No perder datos", "Si la nube trae menos entrenos: pregunta, y al sustituir guarda los de antes", function () {
    estadoPrueba(); borrarRescate();
    estado.sesiones = ["a", "b", "c"].map(function (id, i) { return entrenoSuelto(id, "2026-03-0" + (i + 2)); }); guardar();
    const vacia = JSON.parse(JSON.stringify(estado)); vacia.sesiones = [];
    const copia = { version: VERSION_DATOS, actualizado: "2026-11-03T10:00:00Z", datos: vacia };
    if (revisarBajada("bajar", copia) !== "elegir") return "Baja la copia vacía sin preguntar";
    const n = nube; nube = { ultimaSync: "", pendiente: false }; const r = usarCopiaNube(copia); nube = n;
    if (!r.ok || estado.sesiones.length !== 0) return "No ha usado la copia";
    if (!leerRescate() || leerRescate().entrenos !== 3) return "No ha guardado los de antes";
    if (!usarRescate().ok || estado.sesiones.length !== 3) return "No se recuperan";
    return true;
  }],
  ["No perder datos", "Juntar los dos: salen los entrenos de los dos sitios, sin repetir y por fecha", function () {
    estadoPrueba(); const ses = function (id, dia) { return entrenoSuelto(id, "2026-03-0" + dia); };
    const aqui = JSON.parse(JSON.stringify(estado)), alli = JSON.parse(JSON.stringify(estado));
    aqui.sesiones = [ses("a", 2), ses("c", 6)]; alli.sesiones = [ses("a", 2), ses("b", 4), ses("d", 8)];
    alli.pesoCorporal = [{ fecha: "2025-02-01", kg: 77 }];
    const j = juntarDatos(aqui, alli);
    if (j.sesiones.map(function (s) { return s.id; }).join() !== "a,b,c,d") return j.sesiones.map(function (s) { return s.id; }).join();
    return j.pesoCorporal.length === 2 || "Se pierde el peso corporal de un sitio";
  }],
  ["No perder datos", "Si las dos copias del móvil están rotas, no se borra lo que queda", function () {
    estadoPrueba(); guardar(); borrarRescate();
    localStorage.setItem(CLAVE, '{"perfil":{"nombre":"Ro'); localStorage.setItem(CLAVE_COPIA, "{roto"); cargar();
    if (estado) return "Ha cargado algo roto";
    estadoPrueba(); guardar();
    return (localStorage.getItem(CLAVE_DANADO) || "").indexOf("Ro") > 0 || "Se ha perdido el archivo dañado";
  }],
  ["No perder datos", "Una copia de rescate buena no se cambia por otra con menos entrenos", function () {
    estadoPrueba(); borrarRescate();
    estado.sesiones = [entrenoSuelto("a", "2026-03-02")];
    guardarRescate(estado, "sustituido"); estado.sesiones = []; guardarRescate(estado, "sustituido");
    return leerRescate().entrenos === 1 || "La ha pisado";
  }],
  ["Mapa del cuerpo", "Sale el cuerpo de hombre o de mujer según tu perfil", function () {
    estadoPrueba({ sexo: "mujer" });
    if (cuerpoElegido() !== "mujer") return "A una mujer le sale " + cuerpoElegido();
    estadoPrueba({ sexo: "hombre" }); estado.ajustes.cuerpo = "mujer";
    if (cuerpoElegido() !== "hombre") return "A un hombre le sale " + cuerpoElegido();
    return true;
  }],
  ["Mapa del cuerpo", "Quien prefiere no decir su sexo elige el dibujo en Ajustes", function () {
    estadoPrueba({ sexo: "nd" });
    if (["hombre", "mujer"].indexOf(cuerpoElegido()) < 0) return "Sin elegir, no sale ningún cuerpo";
    estado.ajustes.cuerpo = "mujer";
    if (cuerpoElegido() !== "mujer") return "No hace caso a lo elegido";
    estado.ajustes.cuerpo = "robot";
    return validarEsquema(estado).some(function (e) { return e.includes("cuerpo"); }) || "Acepta un cuerpo que no existe";
  }],
  ["Mapa del cuerpo", "Los 12 músculos se pueden tocar en los dos cuerpos, con su color", function () {
    for (const sexo of ["hombre", "mujer"]) {
      estadoPrueba({ sexo: sexo });
      const h = mapaCorporal(function (g) { return "color-" + g; }, "tocar");
      for (const g in GRUPOS) {
        if (h.indexOf('data-act="tocar" data-a="' + g + '"') < 0) return "En el cuerpo de " + sexo + " no se puede tocar " + GRUPOS[g];
        if (h.indexOf('fill="color-' + g + '"') < 0) return "En el cuerpo de " + sexo + " no se pinta " + GRUPOS[g];
      }
      if (h.indexOf('data-a="aductores"') < h.indexOf('data-a="cuadriceps"')) return "Los cuádriceps tapan los aductores";
      if (h.indexOf("cuerpo-" + sexo + "-frente") < 0 || h.indexOf("cuerpo-" + sexo + "-espalda") < 0) return "Faltan las sombras del cuerpo de " + sexo;
      if (h.indexOf("FRENTE") < 0 || h.indexOf("ESPALDA") < 0) return "Faltan los rótulos";
    }
    return true;
  }],
  ["Mapa del cuerpo", "Cada músculo se anuncia una sola vez a los lectores de pantalla", function () {
    estadoPrueba();
    const h = mapaCorporal(function () { return "red"; }, "tocar");
    for (const g in GRUPOS) {
      const veces = h.split('aria-label="' + GRUPOS[g] + '"').length - 1;
      if (veces !== 1) return GRUPOS[g] + " se anuncia " + veces + " veces";
    }
    return true;
  }],
  ["Mapa del cuerpo", "La silueta pequeña enseña un solo lado y no tiene botones", function () {
    estadoPrueba();
    const h = mapaCorporal(function () { return "red"; }, "", "espalda");
    if (h.indexOf("data-act") >= 0) return "Tiene botones";
    if (h.indexOf('class="silueta"') < 0) return "No lleva la clase silueta";
    return (h.indexOf("-espalda") >= 0 && h.indexOf("-frente") < 0) || "No enseña solo la espalda";
  }],
  ["Mapa del cuerpo", "Sin internet se guarda solo tu cuerpo, además de las fotos de tu rutina", function () {
    estadoPrueba({ sexo: "mujer" });
    let l = fotosSinInternet();
    if (imagenesCuerpo("mujer").some(function (f) { return l.indexOf(f) < 0; })) return "Sin rutina, no se guarda el cuerpo de mujer";
    if (imagenesCuerpo("hombre").some(function (f) { return l.indexOf(f) >= 0; })) return "También descarga el cuerpo de hombre";
    estado.rutina = { dias: [{ ejercicios: [{ id: "press-banca" }, { id: "jalon" }, { id: "press-banca" }] }] };
    l = fotosSinInternet();
    for (const f of fotosDe("press-banca").concat(["fotos/jalon-agarre.jpg"])) {
      if (l.filter(function (x) { return x === f; }).length !== 1) return "Esta foto debería estar una vez: " + f;
    }
    return true;
  }],
  ["2.5 Máquinas", "Hay más de 100 ejercicios y todos tienen ficha, animación y fotos", function () {
    if (EJERCICIOS.length < 100) return "Solo hay " + EJERCICIOS.length;
    const sinFoto = EJERCICIOS.filter(function (e) { return !fotosDe(e.id); }).map(function (e) { return e.id; });
    if (sinFoto.length) return "Sin foto: " + sinFoto.join(", ");
    const p = revisarAcademia();
    return p.length === 0 || p.join(" | ");
  }],
  ["2.5 Máquinas", "Cada grupo muscular tiene al menos 3 opciones de máquina o polea", function () {
    for (const g in GRUPOS) {
      if (g === "antebrazos") continue;                    // los antebrazos se trabajan sobre todo con pesos libres
      const n = EJERCICIOS.filter(function (e) { return e.grupo === g && (e.equipo === "maquina" || e.equipo === "polea"); }).length;
      const minimo = g === "aductores" ? 2 : 3;               // en casi todos los gimnasios solo hay 1 o 2 máquinas de aductor
      if (n < minimo) return GRUPOS[g] + " solo tiene " + n;
    }
    return true;
  }],
  ["2.5 Máquinas", "Ningún identificador está repetido y todas las variantes existen", function () {
    const ids = EJERCICIOS.map(function (e) { return e.id; });
    const rep = ids.filter(function (x, i) { return ids.indexOf(x) !== i; });
    if (rep.length) return "Repetidos: " + rep.join(", ");
    const malas = EJERCICIOS.filter(function (e) { return e.variantes.some(function (v) { return !buscarEj(v); }); }).map(function (e) { return e.id; });
    return malas.length === 0 || "Variantes rotas en: " + malas.join(", ");
  }],
  ["2.5 Máquinas", "Las fotos de referencia (otro material) llevan su aviso", function () {
    for (const id in FOTO_REFERENCIA) {
      if (!buscarEj(id)) return id + " no existe";
      if (!FOTOS[id]) return id + " no tiene foto";
    }
    return Object.keys(FOTO_REFERENCIA).length === 0 || "Ya no debería quedar ninguna foto de otro ejercicio";
  }],
  ["2.5 Máquinas", "El generador sigue creando rutinas válidas con los ejercicios nuevos", function () {
    estadoPrueba();
    for (const nivel of ["principiante", "intermedio", "avanzado"]) for (let dias = 2; dias <= 6; dias++) {
      const r = generarRutina({ objetivo: "masa", nivel: nivel, dias: dias, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
      const graves = r.problemas.filter(function (p) { return p.tipo === "vacio" || p.tipo === "duracion" || p.tipo === "recuperacion"; });
      if (graves.length) return nivel + "/" + dias + " días: " + graves[0].msg;
      for (const d of r.dias) for (const x of d.ejercicios) if (!encajaEnDia(buscarEj(x.id), d.tipo)) return x.id + " no encaja en " + d.nombre;
    }
    return true;
  }],
  ["Apix", "La mascota se llama Apix", function () {
    estadoPrueba({});
    const svg = apixSVG("contento");
    return (svg.indexOf("Apix") > 0 && MENSAJES_APIX.contento.some(function (m) { return m.indexOf("Apix") >= 0; })) || "El nombre no es Apix";
  }],
  ["Sonido", "Existen todos los efectos y son cortos (menos de 2 segundos), también los del estilo Metal", function () {
    const nombres = ["serie", "descanso", "tic", "record", "rango", "fin", "enfadado", "racha", "aviso10"];
    for (const n of nombres) {
      if (!SONIDOS[n] || SONIDOS[n].length === 0) return "Falta " + n;
      if (duracionSonido(n) > 2) return n + " dura " + duracionSonido(n) + " s";
      for (const nota of SONIDOS[n]) if (!(nota.f > 20 && nota.f < 20000 && nota.v > 0 && nota.v <= 0.3)) return n + ": nota fuera de rango";
    }
    for (const n in SONIDOS_METAL) {
      if (duracionSonido2(SONIDOS_METAL[n]) > 2) return "metal " + n + " dura demasiado";
      for (const nota of SONIDOS_METAL[n]) if (!(nota.f > 20 && nota.f < 20000 && nota.v > 0 && nota.v <= 0.3)) return "metal " + n + ": nota fuera de rango";
    }
    return true;
  }],
  ["Sonido", "Si desactivas el sonido en Ajustes, no suena", function () {
    estadoPrueba({});
    estado.ajustes.sonido = false;
    if (sonar("record") !== false) return "Sonó con el sonido desactivado";
    estado.ajustes.sonido = true;
    return sonar("record") === true || "No suena con el sonido activado";
  }],
  ["Sonido", "Un nombre de sonido desconocido no rompe la app", function () {
    return sonar("no-existe") === false || "Debería devolver false";
  }]
  ,
  // ---------- 2.6: amigos, entreno guiado, progreso y recordatorios ----------
  ["2.6 Amigos", "Una tarjeta de amigo se codifica y se lee igual (con tildes)", function () {
    estadoPrueba({ usuario: "josé.ñú" });
    sesionPrueba(fechaTexto(3), [["press-banca", [[80, 5]]], ["sentadilla", [[100, 5]]]]);
    const enlace = enlaceTarjeta();
    if (enlace.indexOf(URL_APP + "#amigo=") !== 0) return "Enlace mal formado";
    const r = leerTarjeta(enlace);
    if (!r.ok) return r.msg;
    return (r.tarjeta.usuario === "josé.ñú" && r.tarjeta.records.length === 2 && r.tarjeta.records[0].n === "Sentadilla con barra") || JSON.stringify(r.tarjeta);
  }],
  ["2.6 Amigos", "Añadir un amigo con su enlace, actualizarlo y no poder añadirte a ti mismo", function () {
    estadoPrueba({ usuario: "laura" });
    estado.perfil.uid = "u-laura";
    sesionPrueba(fechaTexto(2), [["press-banca", [[50, 8]]]]);
    const enlaceLaura = enlaceTarjeta();
    if (anadirAmigoReal(enlaceLaura).ok) return "Se pudo añadir a sí misma";
    estadoPrueba({ usuario: "pablo" });
    estado.perfil.uid = "u-pablo";
    const r1 = anadirAmigoReal(enlaceLaura);
    if (!r1.ok || !r1.nuevo) return "No se añadió: " + r1.msg;
    const r2 = anadirAmigoReal(enlaceLaura.split("#")[1]);           // también vale solo el código
    if (!r2.ok || r2.nuevo) return "Debería actualizar, no duplicar";
    return estado.social.amigosReales.length === 1 || "Hay " + estado.social.amigosReales.length;
  }],
  ["2.6 Amigos", "Un código manipulado o inventado se rechaza", function () {
    estadoPrueba();
    if (leerTarjeta("hola").ok) return "Aceptó texto basura";
    const falsa = aBase64(JSON.stringify({ v: 1, uid: "x", usuario: "x", rango: 99, racha: 1, entrenos: 1, records: [], fecha: "2026-01-01" }));
    if (leerTarjeta(falsa).ok) return "Aceptó un rango imposible";
    const pesada = aBase64(JSON.stringify({ v: 1, uid: "x", usuario: "x", rango: 1, racha: 1, entrenos: 1, records: [{ n: "x", p: 9999, r: 5 }], fecha: "2026-01-01" }));
    return !leerTarjeta(pesada).ok || "Aceptó 9999 kg";
  }],
  ["2.6 Amigos", "Los datos antiguos se migran con la lista de amigos vacía", function () {
    const viejo = estadoVacio({ nombre: "A", dias: 3 });
    viejo.version = 4; delete viejo.social.amigosReales;
    const d = migrarDatos(viejo);
    return (d.version === VERSION_DATOS && Array.isArray(d.social.amigosReales)) || "Migración incompleta";
  }],
  ["2.6 Entreno", "Superserie: del primero pasa al segundo sin descanso y vuelve al primero tras descansar", function () {
    estadoPrueba();
    estado.activa = { inicio: Date.now(), diaIndex: null, diaNombre: "Libre", ejercicios: [ejercicioParaSesion("curl-barra"), ejercicioParaSesion("extension-polea")] };
    estado.activa.ejercicios[0].superserie = true;
    estado.activa.ejercicios[0].series[0].hecha = true;
    const p1 = siguientePaso(0);
    if (p1.ir !== 1 || p1.descanso) return "Paso 1: " + JSON.stringify(p1);
    estado.activa.ejercicios[1].series[0].hecha = true;
    const p2 = siguientePaso(1);
    return (p2.ir === 0 && p2.descanso) || "Paso 2: " + JSON.stringify(p2);
  }],
  ["2.6 Entreno", "Al acabar un ejercicio salta al siguiente con series pendientes", function () {
    estadoPrueba();
    estado.activa = { inicio: Date.now(), diaIndex: null, diaNombre: "Libre", ejercicios: [ejercicioParaSesion("press-banca"), ejercicioParaSesion("jalon")] };
    for (const s of estado.activa.ejercicios[0].series) s.hecha = true;
    const p = siguientePaso(0);
    if (p.ir !== 1) return "Fue a " + p.ir;
    for (const s of estado.activa.ejercicios[1].series) s.hecha = true;
    return siguientePaso(1).fin === true || "No detectó el final";
  }],
  ["2.6 Entreno", "Detecta un récord en directo solo si supera tu historial", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(7), [["press-banca", [[80, 5]]]]);
    estado.activa = { inicio: Date.now(), diaIndex: null, diaNombre: "Libre", ejercicios: [ejercicioParaSesion("press-banca")] };
    const e = estado.activa.ejercicios[0];
    e.series[0].peso = 80; e.series[0].reps = 5; e.series[0].hecha = true;
    if (esRecordEnVivo(0, 0)) return "Igualar no es récord";
    e.series[1].peso = 85; e.series[1].reps = 5; e.series[1].hecha = true;
    return esRecordEnVivo(0, 1) || "85×5 debería ser récord";
  }],
  ["2.6 Entreno", "Modo bolsillo: Apix dice la serie que toca y el descanso", function () {
    estadoPrueba();
    estado.activa = { ejercicios: [{ id: "press-banca", objetivo: {}, series: [{ peso: 60, reps: 8, hecha: true }, { peso: 62.5, reps: 8, hecha: false }, { peso: 60, reps: 8, hecha: false }] }] };
    const f = fraseBolsillo(estado.activa);
    if (f.indexOf("Serie 2 de 3") !== 0 || f.indexOf("62,5 kilos") < 0 || f.indexOf("8 repeticiones") < 0) return "Frase: " + f;
    if (fraseDescansoBolsillo(90) !== "Apuntado. Descansa 1 minuto y 30 segundos. Te aviso a los diez segundos.") return "Descanso: " + fraseDescansoBolsillo(90);
    estado.activa.ejercicios[0].series.forEach(function (s) { s.hecha = true; });
    estado.activa.actual = null;
    return fraseBolsillo(estado.activa).indexOf("Todas las series") >= 0 || "Al acabar: " + fraseBolsillo(estado.activa);
  }],
  ["2.1 Rutina", "Compartir rutina conserva los descansos largos y no deja pasar números imposibles", function () {
    estadoPrueba();
    const r = { nombre: "Fuerza", objetivo: "fuerza", nivel: "intermedio", calendario: [0], dias: [{ nombre: "A", ejercicios: [
      { id: "sentadilla", series: 5, repMin: 5, repMax: 5, descanso: 180 }, { id: "press-banca", series: 4, repMin: 6, repMax: 8, descanso: 120 },
      { id: "curl-barra", series: 60, repMin: 20, repMax: 5, descanso: 5000 }] }] };
    const e = rutinaDesdeCodigo(codigoRutina(r)).rutina.dias[0].ejercicios;
    if (e[0].descanso !== 180 || e[1].descanso !== 120) return "Descansos: " + e[0].descanso + " y " + e[1].descanso;
    return e[2].series <= 10 && e[2].repMax >= e[2].repMin && e[2].descanso <= 600 || JSON.stringify(e[2]);
  }],
  ["Progreso", "Ningún día se queda fuera al comparar un periodo con el anterior", function () {
    const cuenta = { ahora: 0, antes: 0 };
    for (let i = 0; i < 70; i++) {
      const a = enPeriodo(fechaTexto(i), 28), b = enPeriodo(fechaTexto(i), 28, true);
      if (a && b) return "El día −" + i + " cuenta dos veces";
      if (a) cuenta.ahora++;
      if (b) cuenta.antes++;
    }
    return cuenta.ahora === 28 && cuenta.antes === 28 || cuenta.ahora + " días contra " + cuenta.antes;
  }],
  ["Gráficas", "Un ejercicio que hace tiempo que no haces enseña todo su historial, no una gráfica vacía", function () {
    const viejos = [fechaTexto(60), fechaTexto(53), fechaTexto(39)], mezcla = [fechaTexto(60), fechaTexto(10), fechaTexto(3)];
    if (fechasGrafica(viejos, 28).length !== 3) return "Viejos: " + fechasGrafica(viejos, 28).length;
    if (fechasGrafica(mezcla, 28).length !== 2) return "Con dos recientes, solo el periodo: " + fechasGrafica(mezcla, 28).length;
    return fechasGrafica(mezcla, 0).length === 3 || "Con «Todo», todos";
  }],
  ["Entreno", "Si no tocas el número, el peso no cambia aunque uses libras", function () {
    estadoPrueba();
    estado.ajustes.unidad = "lb";
    const igual = pesoEscrito("132,5", "132,5", 60), nuevo = pesoEscrito("135", "132,5", 60);
    estado.ajustes.unidad = "kg";
    if (igual !== 60) return "Sin tocar: " + igual;
    if (Math.abs(nuevo - 61.235) > 0.01) return "135 lb: " + nuevo;
    return pesoEscrito("62,5", "60", 60) === 62.5 || "En kilos: " + pesoEscrito("62,5", "60", 60);
  }],
  ["2.1 Rutina", "Compartir rutina: el código se abre igual en otro móvil", function () {
    estadoPrueba();
    const r = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", prioridad: "", equipo: TODO_EQUIPO.slice(), evitar: "" });
    r.nombre = "Mi rutina ñ «volumen»";
    const vuelta = rutinaDesdeCodigo(codigoRutina(r));
    if (!vuelta) return "No se pudo leer el código";
    const b = vuelta.rutina;
    if (b.nombre !== r.nombre) return "Nombre distinto: " + b.nombre;
    if (b.dias.length !== r.dias.length) return "Días distintos";
    const ids = function (x) { return x.dias.map(function (d) { return d.ejercicios.map(function (o) { return o.id + o.series + o.repMin + o.repMax; }).join(","); }).join("|"); };
    if (vuelta.cambios.length === 0 && ids(b) !== ids(r)) return "Ejercicios distintos";
    if (rutinaDesdeCodigo("basura!!") !== null) return "Un código roto debería dar null";
    return true;
  }],
  ["2.6 Entreno", "Apix solo dice «campeón» con el entreno completo y algún récord", function () {
    const completa = { prs: [], ejercicios: [{ id: "press-banca", series: [{ peso: 60, reps: 8, hecha: true }] }] };
    if (humorResumen(completa) === "campeon") return "Sin récord no debería ser campeón";
    completa.prs = ["press-banca"];
    return humorResumen(completa) === "campeon" || "Completo y con récord debería ser campeón";
  }],
  ["2.6 Entreno", "Duelo: la nota cuenta el doble los ejercicios grandes", function () {
    estadoPrueba();
    sesionPrueba("2026-01-01", [["press-banca", [[60, 8]]], ["curl-barra", [[30, 10]]]]);
    const s = estado.sesiones[0];
    const pb = mejorPuntos(s.ejercicios[0], s.fecha), cb = mejorPuntos(s.ejercicios[1], s.fecha);
    const esperada = Math.round((pb * 2 + cb) / 3);
    return notaEntreno(s) === esperada || "Nota " + notaEntreno(s) + ", esperada " + esperada;
  }],
  ["2.6 Entreno", "Duelo: cuenta tu próximo entreno, una sola vez, y caduca a los 3 días", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(1), [["press-banca", [[60, 8]]]]);
    empezarDuelo();
    const bot = estado.duelo.bot;
    if (bot < 1 || bot > 100) return "Nota del bot fuera de rango: " + bot;
    sesionPrueba(hoy(), [["press-banca", [[62.5, 8]]]]);
    if (!apuntarDuelo(estado.sesiones[1])) return "No contó el entreno";
    if (apuntarDuelo(estado.sesiones[1])) return "Contó dos veces";
    const r = estado.duelos;
    if (r.ganados + r.perdidos + r.empates !== 1) return "Resultado mal apuntado";
    estado.duelo = { rival: "Bot Apix", inicio: fechaTexto(4), bot: 50, tu: null, sesion: null };
    return dueloCaducado() || "Debería haber caducado";
  }],
  ["2.6 Entreno", "Duelo: el bot hace un entreno de verdad y se explica por qué pierdes", function () {
    estadoPrueba();
    sesionPrueba(hoy(), [["press-banca", [[40, 8]]], ["curl-barra", [[20, 10]]]]);
    empezarDuelo();
    const d = estado.duelo;
    const b = d.botSesion;
    if (!b || b.ejercicios.length !== 4) return "El bot no tiene entreno";
    for (const x of b.ejercicios) {
      if (x.series.length !== 3 || x.series.some(function (s) { return !(s.peso > 0) || !(s.reps > 0); })) return "Series del bot mal: " + x.id;
    }
    if (d.bot !== notaEntreno(b)) return "La nota del bot no sale de sus series";
    d.bot = 99; d.tu = 10;
    const m = motivosDuelo(d, estado.sesiones[0]);
    if (!m.some(function (x) { return x.indexOf("más flojo") >= 0; })) return "No dice el ejercicio más flojo";
    return m.some(function (x) { return x.indexOf("Te faltaron 89 puntos") >= 0; }) || "No dice cuántos puntos faltaron";
  }],
  ["2.6 Entreno", "Duelo: ganar al bot de tu escalón te sube al siguiente (perder no)", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(1), [["press-banca", [[60, 8]]]]);
    empezarDuelo();
    if (estado.duelo.rival !== "Bot Hierro") return "Debería empezar por Bot Hierro: " + estado.duelo.rival;
    estado.duelo.bot = 1;                                   // seguro que le ganas
    sesionPrueba(hoy(), [["press-banca", [[60, 8]]]]);
    apuntarDuelo(estado.sesiones[1]);
    if (nivelEscalera() !== 1 || !estado.duelo.subes) return "No subió de escalón";
    empezarDuelo(); estado.duelo.bot = 100;                 // seguro que pierdes
    sesionPrueba(hoy(), [["press-banca", [[40, 5]]]]);
    apuntarDuelo(estado.sesiones[2]);
    return (nivelEscalera() === 1 && estado.duelo.rival === "Bot Bronce") || "Al perder no debería cambiar de escalón";
  }],
  ["2.6 Entreno", "Duelo cara a cara: se compara cada ejercicio con el mismo del bot", function () {
    estadoPrueba();
    sesionPrueba(hoy(), [["press-banca", [[60, 8]]], ["sentadilla", [[80, 6]]]]);
    const d = { rival: "Bot Hierro", botSesion: { fecha: hoy(), ejercicios: [
      { id: "sentadilla", series: [{ peso: 60, reps: 6, hecha: true }] },
      { id: "press-banca", series: [{ peso: 70, reps: 8, hecha: true }] } ] } };
    const cc = emparejarDuelo(d, estado.sesiones[0]);
    if (cc.pares.length !== 2 || cc.sobran.length) return "Pares mal hechos";
    if (cc.pares[0].rivalId !== "press-banca" || cc.pares[1].rivalId !== "sentadilla") return "No juntó cada ejercicio con el mismo";
    return (cc.pares[0].tu < cc.pares[0].rival && cc.pares[1].tu > cc.pares[1].rival) || "Comparación al revés";
  }],
  ["2.6 Entreno", "Duelo: los kilos del bot dan los puntos que buscaba", function () {
    estadoPrueba();
    const e = buscarEj("press-banca");
    const kilos = kilosParaPuntos(e, 50, 8);
    const p = puntosSerie(e, kilos, 8, hoy());
    return Math.abs(p - 50) < 3 || "Con " + kilos + " kg salen " + p + " puntos en vez de 50";
  }],
  ["Progresión", "Una serie de descanso-pausa o descendente no frena la subida de peso", function () {
    estadoPrueba();
    const o = { series: 3, repMin: 8, repMax: 10, descanso: 90 };
    for (const f of ["2026-10-01", "2026-10-04"]) {
      const s = sesionPrueba(f, [["press-banca", [[60, 10], [60, 10], [60, 10], [60, 3], [47.5, 5]]]]);
      const series = estado.sesiones[estado.sesiones.length - 1].ejercicios[0].series;
      series[3].tipo = "rp"; series[4].tipo = "drop";
    }
    const r = recomendar("press-banca", o);
    if (r.accion !== "subir" || r.peso !== 62.5) return r.accion + " " + r.peso + ": " + r.motivo;
    const u = ultimaVez("press-banca");
    if (u.series.length !== 3 || u.todas.length !== 5) return "Series: " + u.series.length + " y " + u.todas.length;
    // La columna «Previa» compara cada serie normal con la suya, aunque haya una descendente en medio
    const e = { id: "press-banca", series: [{}, { tipo: "drop" }, {}, {}, {}] };
    const p = [0, 1, 2, 3, 4].map(function (i) { const x = seriePrevia(e, i); return x ? x.peso + "x" + x.reps : "-"; }).join(" ");
    return p === "60x10 - 60x10 60x10 -" || "Previas: " + p;
  }],
  ["Progresión", "Si el salto de peso es grande, al llegar a las reps que pide Apix sí propone subir", function () {
    estadoPrueba();
    const o = { series: 3, repMin: 8, repMax: 10, descanso: 90 };
    const con = function (reps) { estado.sesiones = []; for (const f of ["2026-10-01", "2026-10-04"]) sesionPrueba(f, [["curl-martillo", [[10, reps], [10, reps], [10, reps]]]]); return recomendar("curl-martillo", o); };
    if (con(11).accion !== "mantener") return "Con 11 reps aún no toca";
    const r = con(13);
    return r.accion === "subir" && r.peso === 12 || "Con 13 reps: " + r.accion + " " + r.peso + ": " + r.motivo;
  }],
  ["Entreno", "La serie descendente siempre es más fácil: menos peso, o más ayuda en los asistidos", function () {
    estadoPrueba();
    const lat = buscarEj("elevaciones-laterales"), asis = buscarEj("dominadas-asistidas"), press = buscarEj("press-banca");
    if (pesoDescendente(press, 100) !== 80) return "Press 100: " + pesoDescendente(press, 100);
    if (pesoDescendente(lat, 4) !== 2) return "Laterales 4 kg: " + pesoDescendente(lat, 4);
    if (pesoDescendente(lat, 2) !== 1) return "Laterales 2 kg: " + pesoDescendente(lat, 2);
    const ayuda = pesoDescendente(asis, 20);
    if (!(ayuda > 20 && ayuda < pesoCorporalActual() && ayuda % 5 === 0)) return "Ayuda desde 20 kg: " + ayuda;
    return pesoDescendente(buscarEj("fondos"), 0) === null || "Sin peso no se puede bajar";
  }],
  ["Progresión", "Sin peso no dice «Mantén 0 kg»", function () {
    estadoPrueba();
    sesionPrueba("2026-10-01", [["fondos", [[0, 8], [0, 8], [0, 8]]]]);
    const m = recomendar("fondos", { series: 3, repMin: 6, repMax: 12, descanso: 90 }).motivo;
    return m === "Intenta sumar una repetición con buena técnica." || m;
  }],
  ["Entreno", "La mejor serie de un entreno se elige bien sin peso y con ayuda", function () {
    estadoPrueba();
    const s = function (l) { return l.map(function (x) { return { peso: x[0], reps: x[1], hecha: true }; }); };
    const sin = mejorSerieDe({ id: "fondos", series: s([[0, 6], [0, 12], [0, 9]]) }, hoy());
    const asis = mejorSerieDe({ id: "dominadas-asistidas", series: s([[40, 8], [20, 8], [30, 8]]) }, hoy());
    if (sin.reps !== 12) return "Sin peso: " + sin.reps + " reps";
    return asis.peso === 20 || "Con ayuda, la mejor es la de menos ayuda: " + asis.peso;
  }],
  ["Apix", "Un récord sin peso no se celebra con «0 kg»", function () {
    estadoPrueba();
    sesionPrueba(sumarDias(hoy(), -7), [["fondos", [[0, 8]]]]);
    sesionPrueba(hoy(), [["fondos", [[0, 12], [0, 10, null, false]]]]);
    const m = estadoMascota().mensaje;
    return m.indexOf("12 reps") >= 0 && !/(^|[^\d,])0 kg/.test(m) || m;
  }],
  ["Apix", "No presume de que ahora necesitas más ayuda", function () {
    estadoPrueba();
    let miercoles = hoy();
    while (new Date(miercoles + "T12:00:00").getDay() !== 3) miercoles = sumarDias(miercoles, -1);
    for (const d of [40, 35, 30]) sesionPrueba(sumarDias(miercoles, -d), [["dominadas-asistidas", [[20, 8]]]]);
    for (const d of [5, 2]) sesionPrueba(sumarDias(miercoles, -d), [["dominadas-asistidas", [[40, 8]]]]);
    const m = recuerdoApix(miercoles);
    return m === null || m;
  }],
  ["Social", "La fecha de una publicación es la de tu reloj, no la de Londres", function () {
    estadoPrueba();
    const antes = nube; nube = { id: "yo" };
    const local = new Date(2026, 11, 31, 0, 30);                    // las 00:30 en tu móvil
    const p = postDeNube({ id: "1", autor: "yo", tipo: "entreno", texto: "", creado: local.toISOString(), me_gusta: [] }, function () { return null; });
    nube = antes;
    return p.fecha === "2026-12-31" || p.fecha;
  }],
  ["Racha", "Dos entrenos el mismo día cuentan como un solo día", function () {
    estadoPrueba();
    const lunes = sumarDias(lunesDe(hoy()), -7);
    sesionPrueba(lunes, [["press-banca", [[60, 8]]]]);
    sesionPrueba(lunes, [["jalon", [[50, 8]]]]);
    if (diasPorSemana()[lunes] !== 1) return "Cuenta " + diasPorSemana()[lunes] + " días";
    if (rachaSemanas() !== 0) return "Con un solo día no hay racha: " + rachaSemanas();
    sesionPrueba(sumarDias(lunes, 2), [["press-banca", [[60, 8]]]]);
    return diasPorSemana()[lunes] === 2 && rachaSemanas() === 1 || "Con dos días sí: " + rachaSemanas();
  }],
  ["Racha", "Sabe si esta semana aún da tiempo a salvar la racha", function () {
    // llegasAlMinimo(días que faltan, día de la semana (0 = lunes), si hoy ya has entrenado)
    if (!llegasAlMinimo(1, 6, false)) return "El domingo sin entrenar, 1 día aún cabe";
    if (llegasAlMinimo(1, 6, true)) return "El domingo ya entrenado no quedan más días";
    if (llegasAlMinimo(2, 6, false)) return "El domingo no caben 2 días";
    return llegasAlMinimo(2, 5, false) && !llegasAlMinimo(2, 5, true) && llegasAlMinimo(0, 6, true) || "Falla el sábado o cuando no falta nada";
  }],
  ["Entreno", "Una marca se escribe bien: con kilos, sin peso o con ayuda", function () {
    const t = [textoMarca("press-banca", 62.5, 8), textoMarca("fondos", 0, 12), textoMarca("fondos", 10, 1), textoMarca("dominadas-asistidas", 20, 10), textoMarca("fondos", 0, 1)].join(" | ");
    return t === "62,5 kg × 8 | 12 reps | 10 kg × 1 | 20 kg de ayuda × 10 | 1 rep" || t;
  }],
  ["Entreno", "Los avisos de peso usan coma y no preguntan por las libras si ya usas libras", function () {
    estadoPrueba();
    sesionPrueba("2026-10-01", [["dominadas-asistidas", [[40.5, 8]]], ["press-banca", [[40, 8]]]]);
    const a = validarSerie("dominadas-asistidas", 17.3, 8).msg;
    if (a !== "Es 23,2 kg menos de ayuda que tu mínimo (40,5 kg).") return a;
    if (validarSerie("press-banca", 88, 8).msg.indexOf("libras") < 0) return "En kilos sí debe preguntar";
    estado.ajustes.unidad = "lb";
    const b = validarSerie("press-banca", 88, 8);
    return b.nivel === "aviso" && b.msg.indexOf("libras") < 0 || b.msg;
  }],
  ["2.6 Entreno", "El tipo de serie (drop set, rest-pause) se guarda al terminar", function () {
    estadoPrueba();
    estado.activa = { inicio: Date.now(), diaIndex: null, diaNombre: "Libre", ejercicios: [ejercicioParaSesion("curl-barra")] };
    const e = estado.activa.ejercicios[0];
    e.series[0].hecha = true; e.series[0].peso = 30; e.series[0].reps = 10;
    e.series.splice(1, 0, { peso: 24, reps: 8, rpe: null, hecha: true, tipo: "drop" });
    const r = terminarSesion();
    return r.sesion.ejercicios[0].series[1].tipo === "drop" || "Se perdió el tipo";
  }],
  ["2.6 Entreno", "Los ejercicios añadidos a mano descansan más si son compuestos", function () {
    estadoPrueba();
    return (ejercicioParaSesion("sentadilla").objetivo.descanso > ejercicioParaSesion("curl-barra").objetivo.descanso) || "Mismo descanso";
  }],
  ["2.6 Progreso", "Las fórmulas de 1RM dan valores lógicos y Epley sigue en los rangos", function () {
    estadoPrueba();
    for (const k in FORMULAS_1RM) {
      estado.ajustes.formula1RM = k;
      const v = rm1Mostrado(100, 5);
      if (!(v > 105 && v < 125)) return k + " da " + v;
      if (rm1Mostrado(100, 1) < 100 || rm1Mostrado(100, 1) > 104) return k + " con 1 rep da " + rm1Mostrado(100, 1);
    }
    estado.ajustes.formula1RM = "brzycki";
    return Math.abs(unaRM(100, 5) - 100 * (1 + 5 / 30)) < 0.001 || "Los rangos cambiaron de fórmula";
  }],
  ["2.6 Progreso", "La fatiga sube si la última semana triplica la carga habitual", function () {
    estadoPrueba();
    if (indiceFatiga().ratio !== null) return "Sin datos debería ser null";
    for (let i = 1; i <= 4; i++) sesionPrueba(fechaTexto(7 * i + 2), [["press-banca", [[60, 8], [60, 8], [60, 8]]]]);
    for (let i = 0; i < 3; i++) sesionPrueba(fechaTexto(i), [["press-banca", [[60, 8], [60, 8], [60, 8]]]]);
    const f = indiceFatiga();
    return (f.nivel === "muy-alta" || f.nivel === "alta") || "Nivel: " + f.nivel + " " + f.ratio;
  }],
  ["2.6 Progreso", "La carga semanal muestra todas las semanas, también las vacías", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(0), [["press-banca", [[50, 10]]]]);
    const c = cargaPorSemanas(8);
    return (c.length === 8 && c[7].carga.kg === 500 && c[0].carga.kg === 0) || JSON.stringify(c.map(function (x) { return x.carga.kg; }));
  }],
  ["2.6 Recordatorios", "Avisa el día de entreno a partir de la hora elegida y solo una vez", function () {
    estadoPrueba();
    const ahora = new Date(hoy() + "T19:30:00");
    estado.perfil.diasSemana = [(ahora.getDay() + 6) % 7];
    estado.ajustes.notif.hora = 18;
    const a = recordatorioPendiente(ahora);
    if (!a || a.tipo !== "entreno") return "No avisó: " + JSON.stringify(a);
    if (a.texto.indexOf("disciplina") < 0) return "Falta la frase de la disciplina";
    if (recordatorioPendiente(new Date(hoy() + "T10:00:00"))) return "Avisó antes de la hora";
    estado.ajustes.notif.ultimoAviso = hoy();
    return recordatorioPendiente(ahora) === null || "Avisó dos veces";
  }],
  ["2.6 Recordatorios", "No avisa si ya entrenaste hoy ni con molestias recientes", function () {
    estadoPrueba();
    const ahora = new Date(hoy() + "T20:00:00");
    estado.perfil.diasSemana = [0, 1, 2, 3, 4, 5, 6];
    sesionPrueba(hoy(), [["press-banca", [[50, 10]]]]);
    if (recordatorioPendiente(ahora)) return "Avisó habiendo entrenado";
    estadoPrueba();
    estado.perfil.diasSemana = [0, 1, 2, 3, 4, 5, 6];
    sesionPrueba(fechaTexto(1), [["press-banca", [[50, 10]]]], { molestias: { "press-banca": true } });
    return recordatorioPendiente(ahora) === null || "Avisó con molestias";
  }],
  ["2.6 Apix", "Apix recuerda un reto personal en marcha", function () {
    estadoPrueba();
    estado.social.retos.push({ id: "r1", tipo: "entrenos", meta: 5, inicio: fechaTexto(3), fin: sumarDias(hoy(), 4) });
    sesionPrueba(fechaTexto(2), [["press-banca", [[50, 10]]]]);
    estado.ajustes.diasEntreno = [(new Date().getDay() + 6) % 7];
    const m = estadoMascota();
    return (m.accion === "ver-retos" && m.mensaje.indexOf("4 entrenos") >= 0) || JSON.stringify(m);
  }]
  ,
  ["2.6.2 Sonido", "El timbre del descanso es un audio WAV válido de más de 1 segundo", function () {
    const w = new DataView(wavDe(muestrasDe(SONIDOS.descanso)));
    const cab = String.fromCharCode(w.getUint8(0), w.getUint8(1), w.getUint8(2), w.getUint8(3));
    if (cab !== "RIFF") return "Cabecera: " + cab;
    if (w.getUint32(24, true) !== FRECUENCIA_MUESTREO) return "Frecuencia mal escrita";
    const d = duracionSonido("descanso");
    return (d > 1 && d < 2) || "Dura " + d + " s";
  }],
  ["2.6.2 Sonido", "El audio nunca se satura (sin distorsión)", function () {
    for (const n in SONIDOS) {
      const m = muestrasDe(SONIDOS[n]);
      let pico = 0;
      for (let i = 0; i < m.length; i++) pico = Math.max(pico, Math.abs(m[i]));
      if (pico > 0.95) return n + " llega a " + pico;
    }
    return true;
  }]
  ,
  // ---------- 2.7: calentamiento, copia, medidas y rutinas famosas ----------
  ["2.7 Calentamiento", "Press banca a 80 kg: barra sola, 40 y 55 kg, siempre subiendo y por debajo del peso de trabajo", function () {
    estadoPrueba();
    const c = seriesCalentamiento("press-banca", 80);
    const txt = c.map(function (x) { return x.peso + "x" + x.reps; }).join(" ");
    return txt === "20x10 40x5 55x3" || txt;
  }],
  ["2.7 Calentamiento", "Con pesos altos añade una serie más; en aislamiento y peso corporal no hay calentamiento", function () {
    estadoPrueba();
    if (seriesCalentamiento("sentadilla", 140).length !== 4) return "Sentadilla 140: " + seriesCalentamiento("sentadilla", 140).length;
    if (seriesCalentamiento("curl-barra", 40).length) return "El curl no debería tener";
    if (seriesCalentamiento("dominadas", 10).length) return "Las dominadas no deberían tener";
    if (seriesCalentamiento("press-banca", 25).length) return "Con 25 kg en barra no hace falta";
    return seriesCalentamiento("press-maquina", 60).length === 2 || "La máquina debería tener 2";
  }],
  ["2.7 Medidas", "Se guardan, se validan y se calcula el cambio", function () {
    estadoPrueba();
    if (guardarMedidas({ brazo: 5 }).ok) return "Aceptó 5 cm";
    if (guardarMedidas({}).ok) return "Aceptó vacío";
    estado.medidas.push({ fecha: "2026-01-01", brazo: 33, pecho: 95, cintura: 80, muslo: null });
    const r = guardarMedidas({ brazo: 34.5, pecho: null, cintura: 79, muslo: null });
    if (!r.ok) return r.msg;
    return (cambioMedida("brazo") === 1.5 && cambioMedida("cintura") === -1 && cambioMedida("muslo") === null && validarEsquema(estado).length === 0) || [cambioMedida("brazo"), cambioMedida("cintura"), validarEsquema(estado)].join(" | ");
  }],
  ["Cuenta", "La cuenta se ofrece solo al acabar el primer entreno (ni a invitados ni con más entrenos)", function () {
    const antes = estado.sesiones, modo = estado.modo;
    const una = antes.length ? antes[0] : { id: "x1", fecha: hoy(), diaNombre: "Día", ejercicios: [{ id: "press-banca", series: [{ peso: 40, reps: 8, hecha: true }] }], seriesEfectivas: 1, volumen: 320, prs: [], duracion: 30 };
    const otra = Object.assign({}, una, { id: "x2" });
    let mal = "";
    estado.modo = "real";
    estado.sesiones = []; if (tocaOfrecerCuenta()) mal = "Sin entrenos no se ofrece";
    estado.sesiones = [una]; if (!tocaOfrecerCuenta()) mal = "Con el primer entreno sí se ofrece";
    estado.sesiones = [una, otra]; if (tocaOfrecerCuenta()) mal = "Con dos entrenos ya no se ofrece";
    estado.sesiones = [una]; estado.modo = "demo"; if (tocaOfrecerCuenta()) mal = "A un invitado no se le ofrece";
    estado.sesiones = antes; estado.modo = modo;
    return mal || true;
  }],
  ["2.7 Copia", "Pide copia cada 14 días, y nunca en la demo ni sin entrenos", function () {
    estadoPrueba();
    if (necesitaCopia()) return "Sin entrenos no debería pedir";
    for (let i = 0; i < 3; i++) sesionPrueba(fechaTexto(i * 2), [["press-banca", [[50, 10]]]]);
    if (!necesitaCopia()) return "Con 3 entrenos y sin copia debería pedir";
    estado.ajustes.ultimaCopia = fechaTexto(3);
    if (necesitaCopia()) return "Copia de hace 3 días: no debería pedir";
    estado.ajustes.ultimaCopia = fechaTexto(15);
    if (!necesitaCopia()) return "Copia de hace 15 días: debería pedir";
    estado.ajustes.copiaPospuesta = hoy();
    return !necesitaCopia() || "Pospuesta hoy: no debería pedir";
  }],
  ["2.7 Copia", "Un número imposible en una serie sin marcar no estropea la copia (ni la de la nube)", function () {
    estadoPrueba(); sesionPrueba("2026-10-01", [["press-banca", [[60, 10]]]]);
    const e = { id: "press-banca", nota: "", series: [{ peso: 60, reps: 10, rpe: null, hecha: true }, { peso: 800, reps: 10, rpe: null, hecha: false }, { peso: 60, reps: 99, rpe: null, hecha: false }, { peso: NaN, reps: NaN, rpe: null, hecha: false }] };
    estado.activa = { inicio: Date.now() - 3600000, diaIndex: 0, diaNombre: "Prueba", ejercicios: [e] };
    const r = terminarSesion();
    if (!r.sesion) return "No termina: " + JSON.stringify(r).slice(0, 80);
    if (validarEsquema(estado).length) return "Guarda datos no válidos: " + validarEsquema(estado)[0];
    if (!validarImport(exportarDatos()).ok) return "La copia recién hecha no se puede restaurar";
    // Copias antiguas que ya lo tienen dentro
    const vieja = JSON.parse(exportarDatos()); const s = vieja.datos.sesiones[1].ejercicios[0].series;
    s[1].peso = 800; s[2].reps = 99; s[3].peso = null;
    const v = validarImport(JSON.stringify(vieja));
    if (!v.ok) return "No restaura una copia antigua: " + v.msg;
    const x = v.datos.sesiones[1].ejercicios[0].series;
    return (x[0].peso === 60 && x[0].reps === 10 && x[0].hecha && x[1].peso === 0) || "Cambia la serie buena: " + JSON.stringify(x);
  }],
  ["2.7 Copia", "Una copia estropeada nunca revienta al importarla: avisa", function () {
    estadoPrueba(); sesionPrueba("2026-10-01", [["press-banca", [[60, 10]]]]);
    const copia = function (cambia) { const d = JSON.parse(exportarDatos()); cambia(d.datos); return JSON.stringify(d); };
    const rotas = [copia(function (d) { d.sesiones[0] = null; }), copia(function (d) { d.sesiones.push(null); }), copia(function (d) { d.sesiones[0].ejercicios = null; }),
      copia(function (d) { d.sesiones[0].ejercicios[0] = null; }), copia(function (d) { d.pesoCorporal = [null]; }), copia(function (d) { d.rutina = { dias: [null] }; })];
    for (let i = 0; i < rotas.length; i++) {
      try { const r = validarImport(rotas[i]); if (r.ok || !r.msg) return "Acepta la copia rota " + i; } catch (e) { return "Revienta con la copia " + i + ": " + e.message; }
    }
    return validarImport(exportarDatos()).ok || "No acepta una buena";
  }],
  ["2.7 Colores", "La letra del avatar se lee sobre cualquier color de perfil", function () {
    const luz = function (h) { const v = [1, 3, 5].map(function (i) { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    for (const color of COLORES_PERFIL) {
      const a = luz(color), b = luz(letraSobre(color)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (k < 3) return color + ": " + k.toFixed(1);
    }
    return true;
  }],
  ["2.7 Copia", "Una copia exportada se puede restaurar (y el descanso de 75 s ya no la rompe)", function () {
    estadoPrueba();
    estado.ajustes.descanso = 75;
    estado.medidas.push({ fecha: "2026-01-01", brazo: 33, pecho: null, cintura: null, muslo: null });
    sesionPrueba(fechaTexto(1), [["press-banca", [[50, 10]]]]);
    const r = validarImport(exportarDatos());
    return (r.ok && r.datos.medidas.length === 1) || r.msg;
  }],
  ["3.1 Social", "La ficha enseña el lado del músculo que más has entrenado", function () {
    estadoPrueba();
    const tres = [[20, 10], [20, 10], [20, 10]];
    function lado(ids) { return ladoDeSesion({ ejercicios: ids.map(function (id) { return { id: id, series: tres.map(function (x) { return { peso: x[0], reps: x[1], hecha: true, tipo: "normal" }; }) }; }) }); }
    if (lado(["jalon", "remo-polea", "remo-barra", "curl-barra", "curl-mancuernas"]) !== "espalda") return "Espalda y bíceps sale de frente";
    if (lado(["press-banca", "press-inclinado-mancuernas", "press-hombro-mancuernas", "extension-cuerda"]) !== "frente") return "Pecho, hombro y tríceps sale de espaldas";
    if (lado(["curl-femoral-sentado", "extension-cuadriceps", "prensa"]) !== "frente") return "Pierna con más cuádriceps sale de espaldas";
    return lado(["gemelos-maquina"]) === "espalda" || "Gemelos sale de frente";
  }],
  ["Corregir entreno", "Cambia la duración, añade una serie, quita un ejercicio y recalcula los récords", function () {
    estadoPrueba();
    sesionPrueba("2026-12-01", [["press-banca", [[60, 10], [60, 10]]], ["curl-barra", [[20, 10]]]]);
    const s = estado.sesiones[0], b = borradorCorreccion(s);
    b.duracion = 65; b.ejercicios[1].quitado = true;
    b.ejercicios[0].series[1].peso = 62.5; anadirSerieBorrador(b, 0);
    anadirSerieBorrador(b, 0); b.ejercicios[0].series[3].hecha = false;       // añadida por error y desmarcada: no se guarda
    if (s.duracion !== 60 || s.ejercicios[0].series[1].peso !== 60) return "Cambia el entreno antes de guardar";
    const fallo = aplicarCorreccion(s, b);
    if (fallo) return fallo;
    if (s.duracion !== 65 || s.ejercicios.length !== 1 || s.ejercicios[0].series.length !== 3) return "No guarda los cambios: " + JSON.stringify(s);
    if (s.ejercicios[0].series[2].peso !== 62.5 || s.ejercicios[0].series[2].reps !== 10) return "La serie nueva no copia la anterior";
    return "quitado" in s.ejercicios[0] ? "Guarda datos de más" : validarEsquema(estado).length === 0 || validarEsquema(estado).join();
  }],
  ["Apix", "Al tocarlo hay frases de sobra, sin repetir, y pide no decepcionarlo", function () {
    for (const k of ["toque", "toqueChulo"]) {
      const lista = MENSAJES_APIX[k];
      if (new Set(lista).size !== lista.length) return "Hay frases repetidas en " + k;
      if (!lista.some(function (m) { return m.indexOf("No decepciones a Apix") === 0; })) return "Falta «No decepciones a Apix» en " + k;
    }
    return MENSAJES_APIX.toque.length >= 22 || "Pocas frases: " + MENSAJES_APIX.toque.length;
  }],
  ["Corregir entreno", "Con un dato imposible o sin nada dentro, no cambia nada", function () {
    estadoPrueba();
    sesionPrueba("2026-12-01", [["press-banca", [[60, 10]]]]);
    const s = estado.sesiones[0], antes = JSON.stringify(s);
    let b = borradorCorreccion(s); b.ejercicios[0].series[0].reps = 0;
    if (!aplicarCorreccion(s, b)) return "Acepta 0 repeticiones";
    b = borradorCorreccion(s); b.duracion = 0;
    if (!aplicarCorreccion(s, b)) return "Acepta 0 minutos";
    b = borradorCorreccion(s); b.ejercicios[0].quitado = true;
    if (!aplicarCorreccion(s, b)) return "Deja el entreno vacío";
    return JSON.stringify(s) === antes || "Ha cambiado el entreno";
  }],
  ["2.7 Apix", "Nochebuena, Navidad, Nochevieja y Año Nuevo tienen cada uno su frase", function () {
    const frases = ["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"].map(fraseDeFiesta);
    if (frases.some(function (f) { return !f; })) return "Falta alguna: " + frases.join(" | ");
    if (new Set(frases).size !== 4) return "Hay frases repetidas";
    return fraseDeFiesta("2026-12-26") === "" || "Sale en un día normal";
  }],
  ["2.54 Resumen del mes", "Sale del 1 al 7, habla del mes que acaba y no vuelve al cerrarlo", function () {
    estadoPrueba();
    if (mesDelResumen("2027-01-01") !== "2026-12" || mesDelResumen("2027-01-07") !== "2026-12") return "No sale la primera semana";
    if (mesDelResumen("2027-01-08") || mesDelResumen("2026-12-31")) return "Sale en días que no toca";
    if (mesParaCompartir("2027-01-08") !== "2027-01") return "Mes para compartir mal";
    estado.ajustes.resumenMesVisto = "2026-12";
    return (mesDelResumen("2027-01-03") === "" && mesDelResumen("2027-02-01") === "2027-01") || "Mal al cerrarlo";
  }],
  ["2.54 Resumen del mes", "Compara los entrenos con el mes anterior", function () {
    const casos = [[2, 1, "Entrenaste 2 veces. Es 1 más que el mes anterior."], [1, 5, "Entrenaste 1 vez. Son 4 menos que el mes anterior."], [3, 3, "Entrenaste 3 veces. Igual que el mes anterior."], [3, 0, "Entrenaste 3 veces."]];
    for (const c of casos) if (frasesDelMes(c[0], c[1]).join(" ") !== c[2]) return frasesDelMes(c[0], c[1]).join(" ");
    return true;
  }],
  ["2.7 Rutinas famosas", "Todas las rutinas usan ejercicios que existen y pasan la validación", function () {
    estadoPrueba();
    for (const k in RUTINAS_FAMOSAS) {
      const r = rutinaDesdePlantilla(k).rutina;
      estado.rutina = r;
      const err = validarEsquema(estado).filter(function (x) { return x.indexOf("rutina") >= 0; });
      if (err.length) return k + ": " + err[0];
      if (r.dias.length !== RUTINAS_FAMOSAS[k].dias) return k + ": días " + r.dias.length;
      if (r.dias.some(function (dd) { return dd.ejercicios.length < 3; })) return k + ": un día con menos de 3 ejercicios";
    }
    return true;
  }],
  ["2.7 Rutinas famosas", "Las famosas salen listas para usar; las tuyas y un día vacío sí avisan", function () {
    estadoPrueba();
    for (const k in RUTINAS_FAMOSAS) {
      const a = avisosRutina(rutinaDesdePlantilla(k).rutina);
      if (a.length) return k + ": " + a[0].msg;
    }
    const r = rutinaDesdePlantilla("gluteo-pierna").rutina;
    delete r.famosa;
    if (!avisosRutina(r).some(function (p) { return p.tipo === "volumen-alto"; })) return "una rutina propia ya no avisa";
    r.famosa = "gluteo-pierna"; r.dias[0].ejercicios = [];
    return avisosRutina(r).some(function (p) { return p.tipo === "vacio"; }) || "no avisa de un día vacío";
  }],
  ["2.7 Rutinas famosas", "La 5×5 se turna: una semana A-B-A y la siguiente B-A-B", function () {
    estadoPrueba();
    ponerRutina(rutinaDesdePlantilla("fuerza-5x5", 3).rutina);
    if (estado.perfil.dias !== 3 || diasDeEntreno().length !== 3) return "no va a 3 días: " + estado.perfil.dias;
    const orden = [];
    for (let i = 0; i < 6; i++) {
      const k = indiceSiguienteDia();
      orden.push("AB"[k]);
      sesionPrueba(sumarDias(hoy(), i), [["sentadilla", [[60, 5]]]]);
      const s = estado.sesiones[estado.sesiones.length - 1];
      s.id = "s" + (Date.now() + 1000 + i); s.diaIndex = k; s.diaNombre = estado.rutina.dias[k].nombre;
    }
    return orden.join("") === "ABABAB" || orden.join("");
  }],
  ["2.7 Rutinas famosas", "El PPL se puede hacer 3 o 6 días; un número raro se queda en 3", function () {
    estadoPrueba();
    const seis = rutinaDesdePlantilla("ppl", 6).rutina;
    if (seis.dias.length !== 3 || seis.diasSemana !== 6) return "6 días: " + seis.diasSemana;
    ponerRutina(seis);
    if (diasDeEntreno().length !== 6 || estado.perfil.dias !== 6) return "el calendario no tiene 6 días";
    ponerRutina(rutinaDesdePlantilla("ppl", 3).rutina);
    if (diasDeEntreno().length !== 3 || estado.perfil.dias !== 3) return "no vuelve a 3 días";
    return rutinaDesdePlantilla("ppl", 5).rutina.diasSemana === 3 || "acepta 5 días";
  }],
  ["2.7 Rutinas famosas", "«Para ti» mira tus días, tu experiencia, tu objetivo y tu material", function () {
    const casos = [[3, "principiante", "masa", 45, null, "cuerpo-completo"], [3, "principiante", "fuerza", 60, null, "fuerza-5x5"], [4, "intermedio", "masa", 60, null, "torso-pierna"],
      [5, "intermedio", "masa", 60, null, "un-musculo-al-dia"], [6, "intermedio", "masa", 60, null, "ppl"], [6, "avanzado", "masa", 90, null, "split-clasico"],
      [3, "principiante", "masa", 50, ["mancuernas", "corporal"], "casa-mancuernas"], [3, "intermedio", "masa", 50, ["corporal"], "calistenia"]];
    for (const c of casos) {
      estadoPrueba();
      estado.perfil.experiencia = c[1]; estado.perfil.objetivo = c[2]; estado.perfil.duracion = c[3];
      if (c[4]) estado.perfil.equipo = c[4];
      estado.ajustes.diasEntreno = calendarioPorDefecto(c[0]);
      const x = famosasParaTi()[0];
      if (x.k !== c[5]) return c.join() + " → " + x.k;
      if (x.razones.length !== 4) return c.join() + " razones: " + x.razones.join("; ");
    }
    return true;
  }],
  ["2.7 Rutinas famosas", "Al cambiar de rutina se puede volver a la de antes, con sus días", function () {
    estadoPrueba();
    ponerRutina(rutinaDesdePlantilla("torso-pierna").rutina);
    estado.rutina.dias[0].ejercicios[0].series = 7;            // un cambio suyo
    const dias = diasDeEntreno().join();
    ponerRutina(rutinaDesdePlantilla("ppl", 6).rutina);
    if (!volverARutinaDeAntes()) return "no hay rutina de antes";
    if (estado.rutina.famosa !== "torso-pierna" || estado.rutina.dias[0].ejercicios[0].series !== 7) return "no vuelve igual";
    if (diasDeEntreno().join() !== dias || estado.perfil.dias !== 4) return "días: " + diasDeEntreno().join();
    if (validarEsquema(estado).length) return validarEsquema(estado)[0];
    volverARutinaDeAntes();
    if (estado.rutina.famosa !== "ppl" || diasDeEntreno().length !== 6) return "no se puede ir y volver";
    estado.ajustes.rutinaAnterior.fecha = sumarDias(hoy(), -31);
    return rutinaDeAntes() === null || "sigue saliendo al mes";
  }],
  ["2.7 Rutinas famosas", "Crear mi rutina: sale con tus días, vacíos y listos para llenar", function () {
    for (const n of [1, 3, 7]) {
      estadoPrueba(); estado.perfil.dias = n;
      estado.rutina = null; ponerRutina(rutinaVacia(n));
      if (estado.rutina.dias.length !== n || diasDeEntreno().length !== n || estado.perfil.dias !== n) return n + " días: " + estado.rutina.dias.length;
      if (validarEsquema(estado).length) return validarEsquema(estado)[0];
      if (rutinaDeAntes()) return "guarda una rutina de antes que no existe";
    }
    return true;
  }],
  ["2.7 Rutinas famosas", "Calistenia solo usa el cuerpo", function () {
    estadoPrueba();
    estado.perfil.equipo = ["corporal"];
    return rutinaDesdePlantilla("calistenia").cambios.join("; ") === "" || rutinaDesdePlantilla("calistenia").cambios.join("; ");
  }],
  ["2.7 Rutinas famosas", "En casa solo con mancuernas no hay que cambiar ningún ejercicio", function () {
    estadoPrueba();
    estado.perfil.equipo = ["mancuernas", "corporal"];
    const x = rutinaDesdePlantilla("casa-mancuernas");
    return (x.cambios.length === 0 && x.rutina.dias.every(function (d) { return d.ejercicios.length === 5; })) || JSON.stringify(x.cambios);
  }],
  ["2.7 Rutinas famosas", "Si no hay una máquina en tu gimnasio, la cambia por una parecida", function () {
    estadoPrueba();
    estado.noDisponibles = ["prensa"];
    const r = rutinaDesdePlantilla("ppl");
    const usa = r.rutina.dias.some(function (dd) { return dd.ejercicios.some(function (o) { return o.id === "prensa"; }); });
    return (!usa && r.cambios.length === 1 && r.cambios[0].indexOf("Prensa") === 0) || JSON.stringify(r.cambios);
  }],
  ["2.7 Datos", "Los datos antiguos se migran con medidas y copia", function () {
    const viejo = estadoVacio({ nombre: "A", dias: 3 });
    viejo.version = 5; delete viejo.medidas; delete viejo.ajustes.ultimaCopia;
    const d = migrarDatos(viejo);
    return (d.version === VERSION_DATOS && Array.isArray(d.medidas) && d.ajustes.ultimaCopia === "") || "Migración incompleta";
  }]
  ,
  ["3.3 Importar de otras apps", "Lee el CSV de Hevy: agrupa entrenos, salta calentamientos y reconoce ejercicios", function () {
    estadoPrueba();
    const csv = '"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"\n' +
      '"Push","15 Jan 2025, 18:00","15 Jan 2025, 19:10","","Bench Press (Barbell)","","","0","warmup","40","10","","",""\n' +
      '"Push","15 Jan 2025, 18:00","15 Jan 2025, 19:10","","Bench Press (Barbell)","","","1","normal","70","8","","","8"\n' +
      '"Push","15 Jan 2025, 18:00","15 Jan 2025, 19:10","","Lateral Raise (Dumbbell)","","","0","dropset","10","12","","",""\n' +
      '"Push","15 Jan 2025, 18:00","15 Jan 2025, 19:10","","Ejercicio Raro","","","0","normal","20","10","","",""\n' +
      '"Pull","17 Jan 2025, 18:00","17 Jan 2025, 18:50","","Lat Pulldown (Cable)","","","0","normal","55","10","","",""';
    const l = leerOtraApp(csv);
    if (!l.ok || l.app !== "Hevy" || l.unidad !== "kg") return "No reconoce Hevy: " + l.msg;
    if (l.entrenos.length !== 2) return "Deberían ser 2 entrenos, son " + l.entrenos.length;
    const e = l.entrenos[0];
    if (e.fecha !== "2025-01-15" || e.duracion !== 70) return "Fecha o duración mal: " + e.fecha + " " + e.duracion;
    if (e.ejercicios[0].series.length !== 1) return "No ha saltado el calentamiento";
    const mapa = {};
    for (const n of l.nombres) mapa[n] = ejercicioDeOtraApp(n);
    if (mapa["Bench Press (Barbell)"] !== "press-banca" || mapa["Lat Pulldown (Cable)"] !== "jalon" || mapa["Ejercicio Raro"] !== "") return "Mapeo mal: " + JSON.stringify(mapa);
    const r = sesionesDeOtraApp(l, mapa, false);
    if (r.sesiones.length !== 2 || r.sesiones[0].ejercicios.length !== 2) return "Sesiones mal";
    if (r.sesiones[0].ejercicios[1].series[0].tipo !== "drop" || r.sesiones[0].ejercicios[0].series[0].rpe !== 8) return "Drop o RPE mal";
    // Importar dos veces no duplica
    estado.sesiones = estado.sesiones.concat(r.sesiones); recalcularHistorial();
    const otra = sesionesDeOtraApp(l, mapa, false);
    if (otra.sesiones.length !== 0 || otra.saltados !== 2) return "Duplica al importar dos veces";
    return validarEsquema(estado).length === 0 || "Datos no válidos: " + validarEsquema(estado)[0];
  }],
  ["3.3 Importar de otras apps", "Lee el CSV de Strong (con punto y coma, comillas y libras)", function () {
    estadoPrueba();
    const viejo = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n' +
      '2024-03-02 10:00:00,"Pierna, día duro",1h 5m,Squat (Barbell),1,100,5,0,0,,,\n' +
      '2024-03-02 10:00:00,"Pierna, día duro",1h 5m,Squat (Barbell),Rest Timer,0,0,0,90,,,\n' +
      '2024-03-02 10:00:00,"Pierna, día duro",1h 5m,Leg Press,2,200,10,0,0,,,';
    const a = leerOtraApp(viejo);
    if (!a.ok || a.app !== "Strong" || a.unidad !== "?") return "No reconoce Strong antiguo: " + a.msg;
    if (a.entrenos[0].nombre !== "Pierna, día duro" || a.entrenos[0].duracion !== 65) return "Comillas o duración mal";
    if (a.entrenos[0].ejercicios[0].series.length !== 1) return "No ha saltado el temporizador";
    const nuevo = '"Workout #";"Date";"Workout Name";"Duration (sec)";"Exercise Name";"Set Order";"Weight (lbs)";"Reps";"RPE";"Distance (meters)";"Seconds";"Notes";"Workout Notes"\n' +
      '"1";"2024-05-10 09:00:00";"Upper";"3600";"Bench Press (Barbell)";"1";"225";"5";"";"";"";"";""';
    const b = leerOtraApp(nuevo);
    if (!b.ok || b.unidad !== "lb" || b.entrenos[0].duracion !== 60) return "No lee Strong nuevo";
    const r = sesionesDeOtraApp(b, { "Bench Press (Barbell)": "press-banca" }, true);
    const kg = r.sesiones[0].ejercicios[0].series[0].peso;
    if (Math.abs(kg - 102) > 0.5) return "225 lb deberían ser ~102 kg, salen " + kg;
    const raro = leerOtraApp("Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps\n2099-12-01 10:00:00,Push,1h,Bench Press (Barbell),1,60,8\n2025-02-30 10:00:00,Push,1h,Bench Press (Barbell),1,60,8\n2025-02-20 10:00:00,Push,1h,Bench Press (Barbell),1,60,8");
    if (!raro.ok || raro.entrenos.length !== 1) return "Importa entrenos con fechas imposibles o del futuro";
    return leerOtraApp("hola,adios\n1,2").ok === false || "Acepta un CSV que no es de Hevy ni Strong";
  }],
  ["3.4 Cardio", "Un cardio se valida y solo guarda los datos que usa esa actividad", function () {
    estadoPrueba();
    const c = crearCardio("bici", "25", "8,5", "6", "4");
    if (c.min !== 25 || c.km !== 8.5 || c.nivel !== 6 || c.inc !== null) return "Campos mal: " + JSON.stringify(c);
    if (errorCardio(c)) return "Debería ser válido: " + errorCardio(c);
    if (!errorCardio(crearCardio("bici", "", "", "", ""))) return "Sin minutos no debería valer";
    if (!errorCardio(crearCardio("cinta-correr", "20", "500", "", ""))) return "500 km no debería valer";
    if (!errorCardio(crearCardio("nada", "20"))) return "Actividad inventada no debería valer";
    return textoCardio(crearCardio("cinta-correr", "20", "3.1", "", "8")) === "Correr en cinta · 20 min · 3,1 km · 8 %" || "Texto mal: " + textoCardio(crearCardio("cinta-correr", "20", "3.1", "", "8"));
  }],
  ["3.4 Cardio", "Un día solo de cardio cuenta como entreno, se junta en uno por día y no cambia el día de la rutina", function () {
    estadoPrueba();
    const antes = sesionesValidas().length, siguiente = indiceSiguienteDia();
    const s1 = guardarCardioSuelto(crearCardio("cinta-andar", "30", "2", "", "10"));
    if (sesionesValidas().length !== antes + 1) return "El cardio no cuenta como entreno";
    guardarCardioSuelto(crearCardio("bici", "15", "", "", ""));
    const hoyCardio = estado.sesiones.filter(function (x) { return x.fecha === hoy() && soloCardio(x); });
    if (hoyCardio.length !== 1 || hoyCardio[0].cardio.length !== 2 || hoyCardio[0].duracion !== 45) return "No junta el cardio del mismo día";
    if (indiceSiguienteDia() !== siguiente) return "El cardio ha cambiado el siguiente día de la rutina";
    return (validarEsquema(estado).length === 0 && s1.diaNombre === "Cardio") || "Datos no válidos: " + validarEsquema(estado)[0];
  }],
  ["3.4 Cardio", "Calcula la velocidad y el ritmo, también en millas, y solo si hay distancia", function () {
    estadoPrueba();
    const c = crearCardio("cinta-correr", "30", "5,6", "", "");
    if (velocidadVista(c) !== 11.2) return "Velocidad mal: " + velocidadVista(c);
    if (ritmoVista(c) !== "5:21") return "Ritmo mal: " + ritmoVista(c);
    if (ritmoVista(crearCardio("bici", "30", "12", "", "")) !== "") return "En la bici no va el ritmo por km";
    if (velocidadVista(crearCardio("comba", "10", "", "", "")) !== null) return "La comba no tiene velocidad";
    if (ritmoVista(crearCardio("correr", "60", "10,003", "", "")) !== "6:00") return "Redondea mal los segundos";
    estado.ajustes.unidadDistancia = "mi";
    const m = crearCardio("correr", "30", "3", "", "");
    const bien = velocidadVista(m) === 6 && ritmoVista(m) === "10:00";
    estado.ajustes.unidadDistancia = "km";
    return bien || "Millas mal: " + velocidadVista(m) + " " + ritmoVista(m);
  }],
  ["3.4 Cardio", "Al abrir un entreno sale la velocidad y la distancia sin redondear de más", function () {
    estadoPrueba();
    const bici = crearCardio("bici", "10", "2,47", "", ""), correr = crearCardio("correr", "20", "3,1", "", "");
    if (velocidadTexto(bici) !== "14,8 km/h") return "Velocidad mal: " + velocidadTexto(bici);
    if (velocidadTexto(crearCardio("bici", "10", "", "", "")) !== "") return "Sin distancia no hay velocidad";
    if (totalCardio({ cardio: [bici] }).km !== 2.47) return "Redondea la distancia: " + totalCardio({ cardio: [bici] }).km;
    if (totalCardio({ cardio: [bici, correr] }).km !== 5.57) return "Suma mal: " + totalCardio({ cardio: [bici, correr] }).km;
    // La casilla de velocidad solo sale con un cardio y sin pesas; si no, va en la línea de cada cardio
    if (cardioUnico({ ejercicios: [], cardio: [bici] }) !== bici) return "Con un solo cardio debería salir la casilla";
    if (cardioUnico({ ejercicios: [], cardio: [bici, correr] }) !== null) return "Con dos cardios no se mezclan velocidades";
    if (cardioUnico({ ejercicios: [{}], cardio: [bici] }) !== null) return "Con pesas no hay casillas de cardio";
    if (!cardioHtml(correr, true).includes("<span>9,3 km/h</span>")) return "Falta en la línea: " + cardioHtml(correr, true);
    if (cardioHtml(correr).includes("km/h")) return "En los demás sitios la línea no cambia";
    estado.ajustes.unidadDistancia = "mi";
    const m = velocidadTexto(crearCardio("correr", "30", "3", "", ""));
    estado.ajustes.unidadDistancia = "km";
    return m === "6 mi/h" || "Millas mal: " + m;
  }],
  ["3.4 Cardio", "Compara con la última vez: velocidad si es comparable y, si no, minutos", function () {
    estadoPrueba();
    const antes = crearCardio("cinta-correr", "30", "5,3", "", "");
    const t = function (min, km, inc) { const r = compararCardio(crearCardio("cinta-correr", min, km, "", inc), antes); return r.texto + "|" + r.mejor; };
    if (t("30", "5,6", "") !== "0,6 km/h más rápido que la última vez|true") return "Más rápido: " + t("30", "5,6", "");
    if (t("30", "5", "") !== "0,6 km/h más lento que la última vez|false") return "Más lento: " + t("30", "5", "");
    if (t("30", "5,3", "") !== "Igual de rápido que la última vez|false") return "Igual: " + t("30", "5,3", "");
    if (t("40", "5", "8") !== "10 min más que la última vez|true") return "Con otra inclinación no se compara la velocidad: " + t("40", "5", "8");
    if (t("20", "", "") !== "10 min menos que la última vez|false") return "Sin distancia: " + t("20", "", "");
    if (t("30", "", "") !== "El mismo tiempo que la última vez|false") return "Mismo tiempo: " + t("30", "", "");
    if (compararCardio(crearCardio("comba", "0"), antes) !== null) return "Compara sin minutos";
    return compararCardio(crearCardio("comba", "10"), null) === null || "Compara sin una vez anterior";
  }],
  ["3.4 Cardio", "Enseña primero lo que más haces y los minutos de cada semana", function () {
    estadoPrueba();
    const pon = function (dias, id, min, km) { estado.sesiones.push({ id: "k" + dias + id, fecha: sumarDias(hoy(), -dias), diaIndex: null, diaNombre: "Cardio", duracion: min, ejercicios: [], cardio: [crearCardio(id, String(min), km, "", "")], prs: [] }); };
    if (cardioHabitual(3).length !== 0) return "Sin cardio no debería haber nada habitual";
    pon(21, "bici", 30, "12"); pon(15, "cinta-correr", 20, "3,2"); pon(14, "comba", 10, ""); pon(7, "cinta-correr", 25, "4,2"); pon(0, "cinta-correr", 30, "5,3");
    const h = cardioHabitual(2).map(function (c) { return c.id + c.min; }).join();
    if (h !== "cinta-correr30,comba10") return "Lo habitual sale mal: " + h;
    const s = cardioPorSemana(4);
    if (s.length !== 4 || s[3].min !== 30 || s[2].min !== 25 || s[3].lunes !== lunesDe(hoy())) return "Semanas mal: " + JSON.stringify(s);
    const m = mejoraCardio(estado.sesiones);
    if (!m || m.id !== "cinta-correr" || m.antes.min !== 20 || m.ahora.min !== 30) return "Mejora mal: " + JSON.stringify(m);
    return mejoraCardio(estado.sesiones.slice(0, 1)) === null || "Con una sola vez no se puede hablar de mejora";
  }],
  ["3.4 Cardio", "Un entreno con solo cardio se puede terminar y lo guarda", function () {
    estadoPrueba();
    estado.activa = { inicio: Date.now() - 20 * 60000, diaIndex: null, diaNombre: "Entreno libre", ejercicios: [], cardio: [crearCardio("eliptica", "20", "", "5", "")] };
    const r = terminarSesion();
    if (r.vacio) return "Lo da por vacío";
    if (!r.sesion.cardio || r.sesion.cardio[0].id !== "eliptica") return "No guarda el cardio";
    estado.sesiones[estado.sesiones.length - 1].cardio = [{ id: "bici", min: 999, km: null, nivel: null, inc: null }];
    return validarEsquema(estado).length > 0 || "Acepta un cardio de 999 min";
  }],
  ["3.5 Apix chulo", "Las burlas solo salen con el carácter «Chulo»", function () {
    estadoPrueba();
    const h = hoy();
    // 7 días entre uno y otro: nunca caen en la misma semana, así no hay racha que salvar (si no, Apix habla de eso)
    sesionPrueba(sumarDias(h, -11), [["press-banca", [[60, 10], [60, 10]]]]);
    sesionPrueba(sumarDias(h, -4), [["press-banca", [[60, 10], [60, 10]]]]);
    estado.ajustes.diasEntreno = [0, 1, 2, 3, 4, 5, 6];         // hoy toca entrenar
    estado.ajustes.apixCaracter = "amable";
    const amable = estadoMascota().mensaje;
    const todas = [].concat.apply([], Object.keys(BURLAS_APIX).map(function (k) { return BURLAS_APIX[k]; }));
    if (todas.includes(amable)) return "En modo amable ha salido una burla: " + amable;
    estado.ajustes.apixCaracter = "chulo";
    const chulo = estadoMascota().mensaje;
    return BURLAS_APIX.sinEntrenar.includes(chulo) || "En modo chulo con 4 días sin entrenar debería vacilar, dice: " + chulo;
  }],
  ["Inicio", "Un entreno de un día anterior sin hacer sale como pendiente de ese día", function () {
    estadoPrueba();
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 3, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    estado.ajustes.diasEntreno = [0, 2, 4];                       // lunes, miércoles y viernes
    // Último entreno: día 1 de la rutina, hace 9 días. El siguiente tocaba antes de hoy
    sesionPrueba(sumarDias(hoy(), -9), [["press-banca", [[60, 10]]]]);
    const s = estado.sesiones[estado.sesiones.length - 1];
    const p = diaPendienteRutina();
    if (!NOMBRES_DIAS_SEMANA.map(function (n) { return n.toLowerCase(); }).includes(p)) return "No sale pendiente: «" + p + "»";
    // Si el último entreno fue hoy, no hay nada pendiente
    s.fecha = hoy();
    return diaPendienteRutina() === "" || "Sale pendiente aunque has entrenado hoy";
  }],
  ["Apix mensajes", "Después de pierna habla de las agujetas y sabe la hora a la que acabaste", function () {
    estadoPrueba({ nombre: "Abde" });
    estado.ajustes.diasEntreno = [0, 1, 2, 3, 4, 5, 6];
    for (let i = 5; i >= 1; i--) sesionPrueba(sumarDias(hoy(), -i * 2), [["press-banca", [[60, 10]]]]);
    sesionPrueba(hoy(), [["sentadilla", [[80, 10], [80, 10]]]]);
    const m = estadoMascota();
    // Las frases de pierna cambian cada hora: vale cualquiera de ellas
    if (!frasesApix("piernaHecha").some(function (f) { return rellenar(f, { nombre: nombreApix() }) === m.mensaje || f === m.mensaje; })) return "No habla de pierna: " + m.mensaje;
    if (horaFinSesion({ id: "t0-2026-01-01" }) !== -1) return "Con un id sin hora debería dar -1";
    return horaFinSesion({ id: "s" + new Date("2026-01-01T23:30:00").getTime() }) === 23 || "No saca la hora del id";
  }],
  ["Datos", "Al crear el perfil desde invitado se conservan los entrenos (y no los amigos de ejemplo)", function () {
    crearDemo();
    estado.sesiones = []; estado.social.retos = []; recalcularHistorial();
    sesionPrueba(sumarDias(hoy(), -2), [["press-banca", [[50, 8]]]]);
    sesionPrueba(hoy(), [["sentadilla", [[60, 8]]]]);
    const rutina = estado.rutina;
    const antes = estado;
    estado = estadoVacio({ nombre: "Abde", usuario: "abde", sexo: "hombre", edad: 18, altura: 175, peso: 68, experiencia: "principiante",
      objetivo: "masa", dias: 3, duracion: 60, lugar: "gimnasio", equipo: ["barra"], evitar: "", lesiones: "" });
    pasarDatosDeInvitado(antes);
    if (estado.sesiones.length !== 2) return "Se han perdido entrenos: " + estado.sesiones.length;
    if (estado.modo === "demo") return "Sigue en modo invitado";
    if (estado.social.amigos.length) return "Se han copiado los amigos de ejemplo";
    if (estado.rutina !== rutina) return "No sigue con su rutina";
    return pesoCorporalActual() === 68 || "No usa el peso que acaba de escribir: " + pesoCorporalActual();
  }],
  ["Apix mensajes", "«Tu motivación» solo sale en el modo de prueba hasta la primera actualización", function () {
    estadoPrueba();
    estado.ajustes.motivo = "Verme fuerte";
    if (MOTIVACION_PARA_TODOS || motivacionActiva()) return "La ve todo el mundo";
    if (fraseMotivacion("antes", hoy())) return "Apix la dice sin el modo de prueba";
    estado.ajustes.proPrueba = true;
    return fraseMotivacion("antes", hoy()).includes("Verme fuerte") || "No sale en el modo de prueba";
  }],
  ["Apix mensajes", "«Tu motivación» sale una vez antes y otra después cada semana, solo en días de entreno", function () {
    for (const cal of [[0, 2, 4], [0, 1, 3, 4], [1, 5], [0, 1, 2, 3, 4, 5, 6], [2]]) {
      estadoPrueba();
      estado.ajustes.diasEntreno = cal;
      for (let s = 0; s < 8; s++) {
        let antes = 0, despues = 0;
        for (let d = 0; d < 7; d++) {
          const m = momentoMotivacion(sumarDias("2026-12-28", s * 7 + d));
          if (m && !cal.includes(d)) return "Sale en un día de descanso: " + cal.join() + " día " + d;
          if (m === "antes") antes++;
          if (m === "despues") despues++;
        }
        if (cal.length === 1 ? antes + despues !== 1 : (antes !== 1 || despues !== 1)) return cal.join() + ": " + antes + " antes y " + despues + " después";
      }
    }
    estadoPrueba();
    return momentoMotivacion("2026-12-28") !== undefined;
  }],
  ["Apix mensajes", "«Tu motivación»: Apix habla de «tu madre», entiende «a mí» y no rompe símbolos raros", function () {
    estadoPrueba(); estado.ajustes.proPrueba = true;
    const casos = [["A mi madre", "tu madre"], ["mis abuelos", "tus abuelos"], ["Ana", "Ana"], ["my mum", "your mum"], ["ma mère", "ta mère"]];
    for (const c of casos) if (personaDicha(c[0]) !== c[1]) return c[0] + " → " + personaDicha(c[0]);
    for (const x of ["A mí", "mí mismo", "a mi misma", "moi-même", "myself", "Yo"]) if (!esUnoMismo(x)) return "No entiende que eres tú: " + x;
    if (esUnoMismo("Miguel") || esUnoMismo("mi madre")) return "Confunde a otra persona contigo";
    estado.ajustes.noDecepcionar = "A mí";
    if (/ mí|\{x\}/.test(fraseMotivacion("despues", hoy()))) return fraseMotivacion("despues", hoy());
    estado.ajustes.noDecepcionar = ""; estado.ajustes.motivo = "$& {nombre} <b>.";
    if (!fraseMotivacion("antes", hoy()).includes("«$& {nombre} <b>»")) return fraseMotivacion("antes", hoy());
    if (validarEsquema(estado).length) return validarEsquema(estado)[0];
    estado.ajustes.motivo = "x".repeat(81);
    return validarEsquema(estado).length === 1 || "Acepta un texto demasiado largo";
  }],
  ["Apix mensajes", "«Tu motivación» en Inicio: antes de entrenar y después, y nunca con molestias", function () {
    const hoyReal = hoy;
    try {
      let vistos = 0;
      for (let i = 0; i < 28; i++) {
        const f = sumarDias("2026-11-02", i);
        hoy = function () { return f; };
        estadoPrueba(); estado.ajustes.proPrueba = true; estado.ajustes.diasEntreno = [0, 2, 4]; estado.ajustes.motivo = "Verme fuerte";
        for (let k = 2; k < 30; k += 2) sesionPrueba(sumarDias(f, -k), [["press-banca", [[50, 8]]]]);
        estado.sesiones.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
        const m = momentoMotivacion(f);
        if (m === "despues") sesionPrueba(f, [["press-banca", [[50, 8]]]]);
        const sale = estadoMascota().mensaje.includes("«Verme fuerte»");
        if (sale !== !!m) return f + " (" + m + "): " + estadoMascota().mensaje;
        if (sale) vistos++;
        if (m === "despues") { estado.sesiones[estado.sesiones.length - 1].ejercicios[0].molestias = true; if (estadoMascota().humor !== "cuida") return "Con molestias no cuida"; }
      }
      return vistos === 8 || "En 4 semanas sale " + vistos + " veces";
    } finally { hoy = hoyReal; }
  }],
  ["Apix mensajes", "Apix pregunta por qué entrenas una sola vez, y nunca a quien acaba de llegar o está entrenando", function () {
    estadoPrueba();
    sesionPrueba(hoy(), [["press-banca", [[50, 8]]]]);
    if (tocaPresentarMotivacion()) return "Sale a todo el mundo";
    estado.ajustes.proPrueba = true;
    if (!tocaPresentarMotivacion()) return "No sale en el modo de prueba";
    estado.activa = { ejercicios: [] };
    if (tocaPresentarMotivacion()) return "Sale en mitad de un entreno";
    estado.activa = null; estado.ajustes.motivacionVista = true;
    if (tocaPresentarMotivacion()) return "Sale dos veces";
    estadoPrueba(); estado.ajustes.proPrueba = true;
    return !tocaPresentarMotivacion() || "Sale a quien aún no ha entrenado";
  }],
  ["Apix mensajes", "El día que se lo cuentas, Apix habla de ello en Inicio (también en Año Nuevo); al día siguiente, ya no", function () {
    const hoyReal = hoy;
    try {
      hoy = function () { return "2027-01-01"; };
      estadoPrueba(); estado.ajustes.proPrueba = true;
      for (const f of ["2026-12-22", "2026-12-28", "2026-12-29"]) sesionPrueba(f, [["press-banca", [[50, 8]]]]);
      if (!estadoMascota().mensaje.toLowerCase().includes("año")) return "Sin contarle nada debería felicitar el año";
      estado.ajustes.motivo = "Verme fuerte"; apuntarMotivacion();
      if (!estadoMascota().mensaje.includes("«Verme fuerte»")) return "Con motivo: " + estadoMascota().mensaje;
      estado.ajustes.noDecepcionar = "Mi madre";
      if (!estadoMascota().mensaje.includes("tu madre")) return "Con persona: " + estadoMascota().mensaje;
      estado.ajustes.motivo = estado.ajustes.noDecepcionar = "";
      if (!estadoMascota().mensaje.toLowerCase().includes("año")) return "Sigue hablando de algo borrado";
      estado.ajustes.motivo = "Verme fuerte"; estado.ajustes.proPrueba = false;
      if (estadoMascota().mensaje.includes("Verme")) return "Sale fuera del modo de prueba";
      estado.ajustes.proPrueba = true;
      hoy = function () { return "2027-01-02"; };
      return !estadoMascota().mensaje.includes("Verme fuerte") || "Al día siguiente lo repite";
    } finally { hoy = hoyReal; }
  }],
  ["Apix mensajes", "«Trato hecho»: Apix contesta con lo que le acabas de contar", function () {
    estadoPrueba();
    estado.ajustes.motivo = "Verme fuerte."; estado.ajustes.noDecepcionar = "Mi madre";
    if (tratoApix("motivo")[0] !== "«Verme fuerte»") return tratoApix("motivo")[0];
    if (tratoApix("persona")[0] !== "No vamos a decepcionar a tu madre.") return tratoApix("persona")[0];
    if (!tratoApix("los dos").join(" ").includes("tu madre. Y lo hacemos por esto: «Verme fuerte»")) return tratoApix("los dos").join(" ");
    estado.ajustes.noDecepcionar = "";
    if (tratoApix("los dos")[0] !== "«Verme fuerte»") return "Solo con motivo: " + tratoApix("los dos")[0];
    estado.ajustes.motivo = ""; estado.ajustes.noDecepcionar = "A mí";
    return tratoApix("los dos")[0] === "No te vamos a fallar: ni yo, ni tú." || tratoApix("los dos")[0];
  }],
  ["Apix mensajes", "El viernes no dice «último entreno de la semana» si esta semana aún no has entrenado", function () {
    const hoyReal = hoy;
    hoy = function () { return "2026-12-11"; };          // un viernes
    try {
      estadoPrueba({ nombre: "Abde" });
      estado.ajustes.diasEntreno = [0, 2, 4];
      estado.perfil.diasSemana = [0, 2, 4];
      sesionPrueba("2026-11-27", [["press-banca", [[50, 8]]]]);   // entrenó hace dos semanas, esta no
      // Las frases del viernes (cambian cada hora, así que se comprueba si es cualquiera de ellas)
      const delViernes = function (m) { return MENSAJES_APIX.viernes.some(function (f) { return rellenar(f, { nombre: nombreApix() }) === m || f === m; }); };
      const sin = estadoMascota().mensaje;
      if (delViernes(sin)) return "Sale la frase del viernes sin haber entrenado esta semana";
      sesionPrueba("2026-12-09", [["press-banca", [[50, 8]]]]);   // ahora sí ha entrenado el miércoles
      sesionPrueba("2026-12-07", [["press-banca", [[50, 8]]]]);
      const con = estadoMascota().mensaje;
      return delViernes(con) || "Con entrenos esta semana debería salir una frase del viernes: " + con;
    } finally { hoy = hoyReal; }
  }],
  ["Peso", "Peso objetivo: cuánto falta, la barra y cuándo llegarías", function () {
    estadoPrueba({ nombre: "Abde" });
    estado.pesoCorporal = [{ fecha: hoy(), kg: 68 }];
    estado.ajustes.pesoObjetivo = { kg: 72, desde: 66, fecha: hoy() };
    const d = datosPesoObjetivo(1.5);
    if (d.falta !== 4) return "Falta mal: " + d.falta;
    if (d.pct !== 33) return "Barra mal: " + d.pct;
    if (d.sentido !== "bien" || d.fecha !== sumarDias(hoy(), 80)) return "Fecha mal: " + d.fecha;
    if (datosPesoObjetivo(-1).sentido !== "contrario") return "No avisa de que va al revés";
    estado.pesoCorporal = [{ fecha: hoy(), kg: 72.5 }];
    if (!datosPesoObjetivo(1).conseguido) return "No ve que lo ha conseguido";
    estado.ajustes.pesoObjetivo = { kg: 60, desde: 70, fecha: hoy() };   // bajar de peso
    estado.pesoCorporal = [{ fecha: hoy(), kg: 65 }];
    const b = datosPesoObjetivo(-1);
    return (b.pct === 50 && b.falta === 5 && b.sentido === "bien") || "Bajar de peso mal: " + JSON.stringify(b);
  }],
  ["Apix mensajes", "De madrugada no da los buenos días ni dice que se acaba el día", function () {
    estadoPrueba();
    if (fraseSegunHora(0) || fraseSegunHora(5)) return "De madrugada habla como si fuera por la mañana";
    if (fraseSegunHora(8) !== "animaManana" || fraseSegunHora(22) !== "animaNoche" || fraseSegunHora(12)) return "Falla el resto del día";
    if (frasesSegunTramo("descanso", 1).some(function (m) { return /Se acaba el día|Buenas noches/.test(m); })) return "A la 1:00 dice que se acaba el día";
    return frasesSegunTramo("descanso", 22) === MENSAJES_APIX.descansoNoche || "Por la noche no usa las de noche";
  }],
  ["Apix mensajes", "Los consejos para salvar la racha caben en los días que quedan", function () {
    estadoPrueba();
    if (frasesRachaDescanso(1, 6).some(function (m) { return /pasado/.test(m); })) return "El sábado dice «mañana o pasado», y pasado ya es otra semana";
    if (!frasesRachaDescanso(1, 3).some(function (m) { return /pasado/.test(m); })) return "Entre semana sí puede decirlo";
    if (!frasesRachaDescanso(2, 6).every(function (m) { return /hoy/.test(m) && /mañana/.test(m); })) return "El sábado con 2 pendientes no avisa de que hoy también cuenta";
    if (frasesRachaDescanso(2, 0) !== MENSAJES_APIX.descansoDomingo || frasesRachaDescanso(1, 0) !== MENSAJES_APIX.descansoDomingo1) return "Falla el domingo";
    return !frasesAnimaRacha(0).some(function (m) { return /mañana/.test(m); }) || "El domingo habla de mañana";
  }],
  ["Gráficas", "El punto de récord mira todo el historial: igualar no es superar", function () {
    const press = { "2026-11-07": 8, "2026-11-27": 10, "2026-12-04": 9, "2026-12-18": 10, "2026-12-21": 9 };
    if (diasDeRecord(press).join() !== "2026-11-27") return "Marca " + diasDeRecord(press).join();
    if (diasDeRecord({ "2026-01-01": 5, "2026-01-02": 6, "2026-01-03": 7 }).length !== 2) return "No marca los que sí superan";
    // En los asistidos, menos ayuda es mejor
    return diasDeRecord({ "2026-01-01": 35, "2026-01-02": 40, "2026-01-03": 30 }, true).join() === "2026-01-03" || "Falla en los asistidos";
  }],
  ["Gráficas", "Al tocar un día salen sus series, con el peso y las repeticiones", function () {
    estadoPrueba();
    sesionPrueba("2026-10-01", [["press-banca", [[60, 10], [60, 8], [60, 5, null, false]]], ["dominadas", [[0, 6]]]]);
    sesionPrueba("2026-10-03", [["press-banca", [[62.5, 7]]]]);
    if (seriesDelDia("press-banca", "2026-10-01").join(" | ") !== "60 kg × 10 | 60 kg × 8") return "Press: " + seriesDelDia("press-banca", "2026-10-01").join(" | ");
    if (seriesDelDia("press-banca", "2026-10-03").join() !== "62,5 kg × 7") return "Otro día: " + seriesDelDia("press-banca", "2026-10-03").join();
    return seriesDelDia("dominadas", "2026-10-01").join() === "6 reps" || "Sin peso: " + seriesDelDia("dominadas", "2026-10-01").join();
  }],
  ["Gráficas", "La tarjeta del día dice tu 1RM estimado y qué es, solo en la pestaña 1RM", function () {
    estadoPrueba();
    const h = lineaRm("rm", 26.67);
    if (!h.includes("Tu 1RM estimado") || !h.includes("26,7 kg")) return "Falta el número: " + h;
    if (!h.includes("Lo que podrías levantar una sola vez.")) return "Falta la explicación: " + h;
    return ["peso", "reps", "tonelaje"].every(function (m) { return lineaRm(m, 20) === ""; }) || "Sale en otra pestaña";
  }],
  ["Gráficas", "Los números del eje son exactos y todos los puntos caben", function () {
    for (const v of [[6, 10], [7, 7], [0, 0], [40, 42.5], [59.2, 60.1], [900, 4100], [0.5, 1], [99, 101], [12.3, 12.4]]) {
      const e = ejeGrafica(v[0], v[1]);
      if (e.min > v[0] || e.max < v[1]) return v + " no cabe en " + e.min + "–" + e.max;
      if (e.marcas.length < 3 || e.marcas.length > 6) return v + ": " + e.marcas.length + " líneas";
      for (const m of e.marcas) if (Math.abs(m * 100 - Math.round(m * 100)) > 1e-6) return v + ": marca rara " + m;
      if (e.marcas[0] !== e.min || e.marcas[e.marcas.length - 1] !== e.max) return "Las marcas no llegan a los bordes";
    }
    return ejeGrafica(6, 10).marcas.every(Number.isInteger) || "Con repeticiones salen decimales";
  }],
  ["Apix mensajes", "Solo insiste con la racha cuando corre peligro, no toda la semana", function () {
    const cal = [0, 1, 3, 4];     // lunes, martes, jueves y viernes
    if (rachaUrge(1, 1, cal) || rachaUrge(2, 0, cal) || rachaUrge(1, 2, cal)) return "Insiste a principio de semana";
    if (!rachaUrge(1, 4, cal) || !rachaUrge(1, 6, cal)) return "El viernes o el domingo tiene que avisar";
    if (!rachaUrge(2, 3, cal)) return "El jueves con 2 pendientes y 2 días de entreno tiene que avisar";
    if (!rachaUrge(2, 2, [0, 2])) return "Si no quedan días de entreno suficientes, tiene que avisar";
    return !rachaUrge(0, 6, cal) || "Avisa sin que falte nada";
  }],
  ["Apix mensajes", "Cuando falta para la racha dice «racha», y no que la semana está terminada", function () {
    // La racha pide 2 entrenos a la semana y tu plan puede pedir 4: con 1 de 4 hechos no se puede decir «último entreno de la semana»
    for (const k of ["animaRacha", "animaRacha1", "descansoPeligro", "descansoPeligro1", "descansoSabado", "descansoDomingo", "descansoDomingo1"])
      for (const m of MENSAJES_APIX[k]) if (!/racha/.test(m)) return k + ": " + m;
    return true;
  }],
  ["Apix mensajes", "Al tocarlo no te mete prisa si descansas, tienes molestias o ya has entrenado", function () {
    estadoPrueba();
    for (const caracter of ["amable", "chulo"]) {
      estado.ajustes.apixCaracter = caracter;
      for (const humor of ["cuida", "descanso", "campeon", "orgulloso", "celebra"]) for (let i = 0; i < 60; i++) {
        const f = fraseAlTocar(humor);
        if (!f || FRASES_DE_EMPUJE.includes(f)) return caracter + " con humor " + humor + ": " + f;
      }
    }
    const todas = MENSAJES_APIX.toque.concat(MENSAJES_APIX.toqueChulo);
    return FRASES_DE_EMPUJE.every(function (f) { return todas.includes(f); }) || "Hay una frase de empuje que ya no existe";
  }],
  ["Apix mensajes", "Con cardio no pide series; con 1 semana o 1 entreno habla en singular", function () {
    estadoPrueba(); estado.ajustes.diasEntreno = [0, 1, 2, 3, 4, 5, 6];
    estado.sesiones.push({ id: "c", fecha: hoy(), diaIndex: null, diaNombre: "Cardio", duracion: 30, ejercicios: [], prs: [], cardio: [crearCardio("eliptica", "30", "", "5", "")] });
    if (sesionesValidas().length === 1) { const m = estadoMascota(); if (/series/.test(m.mensaje)) return "Cardio: " + m.mensaje; }
    else return "El entreno de cardio no cuenta";
    if (/semanas/.test(textoRachaPerdida(1)) || !/3 semanas/.test(textoRachaPerdida(3))) return "Racha: " + textoRachaPerdida(1);
    const d = { reto: "entrenos en el periodo", falta: "1", unidad: "entrenos", dias: 5 };
    if (/altan 1/.test(textoReto(d)) || !/2 entrenos/.test(textoReto(Object.assign({}, d, { falta: "2" })))) return "Reto: " + textoReto(d);
    return fraseDeFiesta("2027-01-01") !== FRASES_FIESTA["01-01"] || "En Año Nuevo habla de una racha que no tienes";
  }],
  ["Apix mensajes", "Usa tu nombre, dice el día que toca y celebra el entreno número 10", function () {
    estadoPrueba({ nombre: "Abde Prueba" });
    if (nombreApix() !== "Abde") return "No coge el primer nombre: " + nombreApix();
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 3, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO, prioridad: "", evitar: "" });
    estado.rutina.dias[0].nombre = "Martes · Pecho y tríceps";
    const t = diaQueToca();
    if (!t || t.dia !== "Pecho y tríceps") return "No quita el día de la semana del nombre: " + JSON.stringify(t);
    for (const lista of [MENSAJES_APIX, MENSAJES_APIX_CHULO]) for (const k in lista) for (const m of lista[k])
      if (/\{(?!nombre|dia|ejercicio|peso|racha|n|dias|falta|unidad|reto)\w+\}/.test(m)) return "Hueco desconocido en: " + m;
    // Ningún mensaje se queda con huecos sin rellenar
    estado.ajustes.diasEntreno = [0, 1, 2, 3, 4, 5, 6];
    for (let i = 9; i >= 1; i--) sesionPrueba(sumarDias(hoy(), -i * 2), [["press-banca", [[60, 10]]]]);
    sesionPrueba(hoy(), [["press-banca", [[60, 10]]]]);
    const m = estadoMascota();
    if (m.mensaje.indexOf("10") < 0) return "No celebra el entreno 10: " + m.humor + ": " + m.mensaje;
    return !/\{\w+\}/.test(m.mensaje) || "Mensaje con huecos: " + m.mensaje;
  }],
  ["Apix mensajes", "El carácter chulo cambia también las frases de entreno completo", function () {
    estadoPrueba();
    sesionPrueba(hoy(), [["press-banca", [[60, 8]]]]);
    estado.ajustes.apixCaracter = "chulo";
    const m = estadoMascota();
    return (m.humor === "campeon" && MENSAJES_APIX_CHULO.campeon.indexOf(m.mensaje) >= 0) || m.humor + ": " + m.mensaje;
  }],
  ["3.5 Apix chulo", "Detecta: sin pierna, mismo peso varias semanas, medio entreno, vuelta y pecho otra vez", function () {
    estadoPrueba();
    const h = hoy();
    sesionPrueba(sumarDias(h, -35), [["press-banca", [[60, 10]]]]);
    sesionPrueba(sumarDias(h, -9), [["press-banca", [[60, 10]]]]);
    sesionPrueba(sumarDias(h, -2), [["press-banca", [[60, 8]]]]);
    if (!sinPiernaUltimamente()) return "No ve que no has hecho pierna";
    const m = semanasMismoPeso("press-banca");
    if (m.peso !== 60 || m.semanas !== 5) return "Mismo peso mal: " + JSON.stringify(m);
    sesionPrueba(h, [["sentadilla", [[80, 5], [80, 5, null, false], [80, 5, null, false]]]]);
    if (sinPiernaUltimamente()) return "Ya has hecho pierna";
    const hoySes = estado.sesiones.find(function (x) { return x.fecha === h; });
    if (burlaResumen(hoySes) !== BURLAS_APIX.medio[0] && burlaResumen(hoySes) !== BURLAS_APIX.incompleto[0]) return "No ve el entreno a medias: " + burlaResumen(hoySes);
    estadoPrueba();
    sesionPrueba(sumarDias(h, -10), [["sentadilla", [[80, 5]]]]);
    sesionPrueba(h, [["sentadilla", [[80, 5]]]]);
    if (burlaResumen(estado.sesiones[1]) !== BURLAS_APIX.vuelta[0]) return "No ve la vuelta tras 10 días";
    estadoPrueba();
    sesionPrueba(sumarDias(h, -2), [["press-banca", [[60, 10]]]]);
    sesionPrueba(h, [["press-inclinado-mancuernas", [[20, 10]]]]);
    return burlaResumen(estado.sesiones[1]) === BURLAS_APIX.pechoOtraVez[0] || "No ve pecho otra vez: " + burlaResumen(estado.sesiones[1]);
  }],
  ["3.2 Días de racha", "Los días de racha se cuentan desde el primer entreno de la racha actual", function () {
    estadoPrueba();
    if (diasDeRacha() !== 0) return "Sin entrenos debería ser 0";
    const esta = lunesDe(hoy());
    // Dos semanas completas antes de esta (lunes y miércoles): la racha empezó el lunes de hace 2 semanas
    for (const s of [2, 1]) for (const d of [0, 2]) sesionPrueba(sumarDias(esta, -s * 7 + d), [["press-banca", [[60, 8]]]]);
    if (rachaSemanas() !== 2) return "La racha debería ser de 2 semanas, es " + rachaSemanas();
    const esperado = diasEntre(sumarDias(esta, -14), hoy()) + 1;
    if (diasDeRacha() !== esperado) return "Deberían ser " + esperado + " días y salen " + diasDeRacha();
    // Un entreno suelto de hace 2 meses no cuenta: no pertenece a la racha actual
    sesionPrueba(sumarDias(esta, -60), [["press-banca", [[60, 8]]]]);
    estado.sesiones.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
    return diasDeRacha() === esperado || "Cuenta entrenos de antes de la racha";
  }],
  ["3.1 Apix en día de descanso", "En día de descanso Apix descansa aunque ayer batieras un récord", function () {
    crearDemo(); estado.modo = "normal"; estado.bienvenidaApix = null;
    const hoyN = (new Date(hoy() + "T12:00:00").getDay() + 6) % 7;
    estado.ajustes.diasEntreno = [0, 1, 2, 3, 4, 5, 6].filter(function (d) { return d !== hoyN; }).slice(0, 4);
    const ult = estado.sesiones[estado.sesiones.length - 1];
    ult.fecha = sumarDias(hoy(), -1);                          // ayer, con récord
    if (!ult.prs.length) ult.prs = [ult.ejercicios[0].id];
    for (const e of ult.ejercicios) e.molestias = false;
    estado.social.retos = [];
    const m = estadoMascota();
    if (m.humor !== "descanso") return "En día de descanso sale «" + m.humor + "»";
    // Si el récord es de hoy (has entrenado en tu día libre), sí lo celebra
    ult.fecha = hoy();
    const m2 = estadoMascota();
    return m2.humor === "celebra" || m2.humor === "campeon" || "Un récord de hoy no se celebra: " + m2.humor;
  }],
  ["Cuenta", "El código del correo se limpia (espacios al pegar) y se rechaza si le faltan números", function () {
    if (limpiarCodigo(" 314 159 ") !== "314159") return "Debe quitar los espacios";
    if (limpiarCodigo("31415") !== "") return "Con 5 números no vale";
    if (limpiarCodigo("12345678") !== "12345678") return "También valen códigos de 8 números";
    if (limpiarCodigo("") !== "") return "Vacío no vale";
    const mal = mensajeErrorNube({ error_code: "otp_expired", msg: "Token has expired or is invalid" }, 403);
    return mal.indexOf("código") >= 0 || "Un código mal escrito no debe decir: " + mal;
  }],
  ["Android", "El botón Atrás cierra lo de encima, luego vuelve a Inicio y solo al final sale de la app", function () {
    const nada = { celebra: false, tutorial: false, guia: false, hoja: false, registro: false, tab: "inicio" };
    const con = function (x) { return capasAtras(Object.assign({}, nada, x)).join(","); };
    if (con({}) !== "") return "En Inicio sin nada abierto debe salir de la app";
    if (con({ tab: "rangos" }) !== "tab") return "Desde otra pestaña debe volver a Inicio";
    if (con({ tab: "entrenar", hoja: true }) !== "hoja,tab") return "Primero la ventana y luego la pestaña";
    if (con({ hoja: true, celebra: true }) !== "celebra,hoja") return "La celebración va por encima de la ventana";
    return con({ registro: true }) === "registro" || "Desde el formulario vuelve a la bienvenida";
  }],
  ["Apix", "Los mensajes de Apix al entrenar dan tiempo a leerlos (entre 4 y 8 segundos, más si son largos)", function () {
    const corto = tiempoMensaje("¡Buena serie!"), largo = tiempoMensaje("¡RÉCORD PERSONAL!|80 kg × 8. Eso antes no lo levantabas.");
    if (corto < 4000) return "El corto dura solo " + corto;
    if (largo <= corto) return "El largo debería durar más";
    if (tiempoMensaje("a".repeat(500)) !== 8000) return "Ninguno debería pasar de 8 segundos";
    if (tiempoMensaje("¡RÉCORD PERSONAL!|80 kg × 8. Eso antes no lo levantabas.", 0, 4500) !== 4500) return "La frase de récord dura 4,5 segundos";
    return tiempoMensaje("Hola", 6000) === 6000 || "Si se pide más tiempo, se respeta";
  }],
  ["Apix", "Dos Apix iguales a la vez no comparten el color del cuerpo (si se esconde uno, el otro se sigue viendo)", function () {
    const uno = apixSVG("celebra"), dos = apixSVG("celebra");
    const idUno = uno.split('Gradient id="')[1].split('"')[0], idDos = dos.split('Gradient id="')[1].split('"')[0];
    if (idUno === idDos) return "Los dos usan " + idUno;
    if (uno.indexOf("url(#" + idUno + ")") < 0 || dos.indexOf("url(#" + idDos + ")") < 0) return "El cuerpo no usa su propio color";
    return true;
  }],
  ["3.0 Etapas de Apix", "Apix solo evoluciona si cumples entrenos, racha y rango, y nunca baja", function () {
    crearDemo(); estado.modo = "normal"; estado.apixEtapa = 0;
    const d = datosEtapa();
    if (cumpleEtapa(1, { entrenos: 29, racha: 9, rango: 7 })) return "Aprendiz con 29 entrenos";
    if (!cumpleEtapa(1, { entrenos: 30, racha: 4, rango: -1 })) return "Aprendiz no necesita rango";
    if (cumpleEtapa(2, { entrenos: 200, racha: 30, rango: 2 })) return "Fuerte sin rango Oro";
    if (cumpleEtapa(4, { entrenos: 300, racha: 25, rango: 8 })) return "Leyenda sin 26 semanas de racha";
    if (etapaApix() !== 0 && d.entrenos < 30) return "La demo no debería pasar de Novato con " + d.entrenos + " entrenos";
    if (cumpleEtapa(2, { entrenos: 100, racha: 20, rachaActual: 3, rango: 5 })) return "Fuerte con la racha actual por debajo de 8";
    // Bestia conseguida hace 5 semanas y sin entrenar desde entonces: la racha se ha roto, vuelve a Aprendiz
    estado.apixEtapa = 3; estado.apixEtapaFecha = sumarDias(hoy(), -35); estado.apixBajada = null;
    estado.sesiones = estado.sesiones.filter(function (x) { return x.fecha < estado.apixEtapaFecha; });
    cacheEtapa = { clave: "", e: 0 };
    if (etapaApix() !== 1 || estado.apixEtapa !== 1 || estado.apixBajada !== hoy()) return "Al perder la racha no vuelve a Aprendiz";
    if (estadoMascota().humor !== "enfadado") return "Apix no avisa de que ha bajado";
    // Aprendiz no se pierde nunca
    estado.apixEtapa = 1; estado.apixEtapaFecha = sumarDias(hoy(), -60); cacheEtapa = { clave: "", e: 0 };
    if (etapaApix() !== 1) return "Aprendiz se ha perdido";
    const novato = apixSVG("contento", "", 0), fuerte = apixSVG("contento", "", 2), leyenda = apixSVG("contento", "", 4);
    if (novato.indexOf("#3A2A1C") >= 0 || fuerte.indexOf("#3A2A1C") >= 0) return "El cinturón sale antes de Bestia";
    if (leyenda.indexOf("#D7263D") < 0 || leyenda.indexOf("#3A2A1C") < 0) return "A Leyenda le falta la capa o el cinturón";
    // La mancuerna no se corta: con su giro ocupa 19 a cada lado y el dibujo empieza en -14
    const m = leyenda.match(/translate\((-?\d+),(-?\d+)\) rotate\(-18\)/);
    if (!m || Number(m[1]) - 19 < -14) return "La mancuerna se corta por la izquierda";
    return mejorRacha() >= rachaSemanas() || "La mejor racha es menor que la actual";
  }],
  ["2.9 Mi semana", "Cada día de entreno avisa a su hora; sin hora, a la general de Ajustes", function () {
    crearDemo();
    estado.sesiones = [];                                   // sin entrenos: no hay «hoy ya entrenaste»
    estado.ajustes.notif = { recordatorios: true, racha: false, retos: false, hora: 18 };
    guardarSemana([4, 0, 2, 3], { 0: "07:15", 2: "25:00", 5: "10:00" });
    if (estado.rutina.calendario.join() !== "0,2,3,4") return "Los días no se guardan ordenados";
    if (horaDeEntreno(0) !== "07:15") return "No guarda la hora del lunes";
    if (horaDeEntreno(2) !== "" || horaDeEntreno(5) !== "") return "Guarda horas no válidas o de días sin entreno";
    if (momentoAviso(0).h !== 7 || momentoAviso(0).m !== 15) return "El lunes debería avisar a las 7:15";
    if (momentoAviso(2).h !== 18 || momentoAviso(2).m !== 0) return "Sin hora debería usar la de Ajustes";
    const lunes = new Date(2026, 10, 16, 0, 0, 0);          // lunes 16 de noviembre de 2026
    const plan = planAvisos(lunes, 7);
    if (plan.length !== 4) return "Deberían salir 4 avisos, salen " + plan.length;
    const primero = new Date(plan[0].cuando);
    if (primero.getHours() !== 7 || primero.getMinutes() !== 15) return "El aviso del lunes no sale a las 7:15";
    if (plan[0].texto.indexOf(estado.rutina.dias[0].nombre) < 0) return "El aviso con hora no dice qué día toca";
    const segundo = new Date(plan[1].cuando);
    if (segundo.getHours() !== 18 || segundo.getDay() !== 3) return "El aviso del miércoles debería salir a las 18:00";
    // Menos días que la rutina: se guardan igual y la rutina no se rompe
    guardarSemana([0, 2, 4], { 0: "07:15" });
    if (diasDeEntreno().join() !== "0,2,4" || estado.perfil.dias !== 3) return "No deja entrenar menos días que la rutina";
    if (estado.rutina.calendario.length !== estado.rutina.dias.length) return "El calendario de la rutina se ha descuadrado";
    if (semanaCuadraConRutina() || diaRutinaDe(0) !== null) return "Con días que no cuadran no debería decir qué día toca";
    if (planAvisos(lunes, 7).length !== 3) return "Con 3 días deberían salir 3 avisos";
    if (validarEsquema(JSON.parse(JSON.stringify(estado))).length) return "El estado no es válido: " + validarEsquema(JSON.parse(JSON.stringify(estado)))[0];
    // Los 7 días también valen
    guardarSemana([0, 1, 2, 3, 4, 5, 6], {});
    if (estado.perfil.dias !== 7 || validarEsquema(JSON.parse(JSON.stringify(estado))).length) return "No deja entrenar los 7 días";
    if (planAvisos(lunes, 7).length !== 7) return "Con 7 días deberían salir 7 avisos";
    guardarSemana([0, 2, 4], { 0: "07:15" });
    // En la app (sin push): antes de la hora no avisa, después sí
    if (recordatorioPendiente(new Date(2026, 10, 16, 7, 0, 0)) !== null) return "Avisa antes de la hora";
    return recordatorioPendiente(new Date(2026, 10, 16, 7, 20, 0)) !== null || "No avisa después de la hora";
  }],
  ["2.8 Logros", "Ya no hay logros, pero los que tenías guardados no se borran", function () {
    if (typeof LOGROS !== "undefined" || typeof revisarLogros !== "undefined") return "Quedan restos de los logros";
    crearDemo();
    estado.logros = { "entrenos-10": "2026-12-01" };
    guardar();
    return JSON.parse(JSON.stringify(estado)).logros["entrenos-10"] === "2026-12-01" || "Se han perdido los logros guardados";
  }],
  ["2.7 Guía", "En las máquinas con discos se avisa de sumar los dos lados, también en los otros idiomas", function () {
    crearDemo();
    for (const id of ["remo-maquina", "hack", "press-banca-multipower"]) {
      const c = comoApuntar(buscarEj(id));
      if (!/dos lados/.test(c.corto) || !/cada lado, escribe/.test(c.largo)) return "No avisa en " + id;
    }
    // El aviso sale las 3 primeras veces que haces una máquina, aunque lleves muchos entrenos
    while (estado.sesiones.length < 5) estado.sesiones.push(JSON.parse(JSON.stringify(estado.sesiones[0])));
    const base = JSON.parse(JSON.stringify(estado.sesiones));
    const con = function (id, n) {
      estado.sesiones = base.map(function (s) { s = JSON.parse(JSON.stringify(s)); s.ejercicios = s.ejercicios.filter(function (e) { return e.id !== id; });
        if (!s.ejercicios.length) s.ejercicios = [{ id: "curl-martillo", series: [{ peso: 10, reps: 10, hecha: true }] }]; return s; });
      for (let i = 0; i < n; i++) estado.sesiones[i].ejercicios.push({ id: id, series: [{ peso: 20, reps: 10, hecha: true }] });
      return ayudaPesoVisible(buscarEj(id));
    };
    if (!con("hack", 0) || !con("hack", 2)) return "No sale en una máquina nueva";
    if (con("hack", 3)) return "Sigue saliendo a la cuarta";
    if (con("curl-mancuernas", 0)) return "Sale en mancuernas con muchos entrenos";
    estado.sesiones = base.slice(0, 1);
    if (!ayudaPesoVisible(buscarEj("curl-mancuernas"))) return "No sale en los primeros entrenos";
    for (const [nombre, dic] of [["en", TRADUCCIONES.en], ["fr", TRADUCCIONES.fr]])
      for (const e of EJERCICIOS) { const c = comoApuntar(e);
        for (const f of ["ⓘ " + c.corto, c.largo]) if (!dic[f.replace(/\d+/g, "{n}")]) return nombre + ": sin traducir «" + f + "»"; }
    return true;
  }],
  ["2.8 Frases de Apix", "En descanso solo habla de mañana si mañana se entrena, y siempre queda alguna frase", function () {
    const listas = { amable: ["descanso", "descansoManana", "descansoTarde", "descansoNoche"].map(function (k) { return MENSAJES_APIX[k]; }),
      chulo: [MENSAJES_APIX_CHULO.descanso], entrenador: [MENSAJES_APIX_ENTRENADOR.descanso] };
    for (const c in listas) for (const l of listas[c]) {
      const f = frasesDescansoSinManana(l, false);
      if (f.length < 2) return c + ": quedan pocas frases";
      if (f.some(function (x) { return /mañana/i.test(x); })) return c + ": habla de mañana y mañana se descansa";
      if (frasesDescansoSinManana(l, true).length !== l.length) return c + ": quita frases aunque mañana se entrena";
    }
    return true;
  }],
  ["2.7 Guía", "Cada ejercicio explica cómo apuntar su peso según el material", function () {
    estadoPrueba();
    if (comoApuntar(buscarEj("curl-mancuernas")).corto.indexOf("UNA mancuerna") < 0) return "Mancuernas";
    if (comoApuntar(buscarEj("press-banca")).corto.indexOf("barra + discos") < 0) return "Barra";
    // Calculadora de discos: 60 kg = barra de 20 + 20 por lado; 62,5 = 20 + 1,25 por lado
    if (JSON.stringify(discosPorLado(60)) !== "[20]") return "Discos 60";
    if (JSON.stringify(discosPorLado(62.5)) !== "[20,1.25]") return "Discos 62,5";
    if (JSON.stringify(discosPorLado(102.5)) !== "[25,15,1.25]") return "Discos 102,5";
    if (discosPorLado(20) !== null || discosPorLado(61) !== null) return "Discos imposibles";
    if (usaBarraOlimpica(buscarEj("curl-mancuernas")) || !usaBarraOlimpica(buscarEj("press-banca"))) return "Barra olímpica";
    if (comoApuntar(buscarEj("dominadas-asistidas")).corto.indexOf("ayuda") < 0) return "Asistido";
    if (comoApuntar(buscarEj("fondos")).corto.indexOf("0 si no usas") < 0) return "Peso corporal";
    if (comoApuntar(buscarEj("press-banca-multipower")).corto.indexOf("multipower") < 0 && comoApuntar(buscarEj("press-banca-multipower")).corto.indexOf("guiada") < 0) return "Multipower";
    return EJERCICIOS.every(function (e) { const c = comoApuntar(e); return c.corto && c.largo; }) || "Algún ejercicio sin explicación";
  }]
  ,
  ["2.7 Copia", "Se puede elegir cada cuánto avisa (o nunca)", function () {
    estadoPrueba();
    for (let i = 0; i < 3; i++) sesionPrueba(fechaTexto(i * 2), [["press-banca", [[50, 10]]]]);
    estado.ajustes.ultimaCopia = fechaTexto(8);
    estado.ajustes.copiaDias = 7;
    if (!necesitaCopia()) return "Semanal: a los 8 días debería avisar";
    estado.ajustes.copiaDias = 30;
    if (necesitaCopia()) return "Mensual: a los 8 días no debería avisar";
    estado.ajustes.copiaDias = 0;
    return !necesitaCopia() || "Nunca: no debería avisar";
  }]
  ,
  // ---------- 2.7.3: privacidad ----------
  ["2.7.3 Privacidad", "Un perfil nuevo empieza sin aceptar la política y la versión es un número", function () {
    const e = estadoVacio({ nombre: "P", usuario: "ppp" });
    if (e.ajustes.privacidadAceptada !== "") return "Debería empezar vacío";
    return (typeof VERSION_PRIVACIDAD === "number" && VERSION_PRIVACIDAD >= 1) || "Versión no válida";
  }]
  ,
  // ---------- 2.8: cuenta en la nube ----------
  ["2.8 Nube", "Decide bien si subir, bajar o preguntar", function () {
    const t = "2026-11-03T10:00:00Z";
    const casos = [
      [false, null, {}, "nada"], [true, null, {}, "subir"], [false, { actualizado: t }, {}, "bajar"],
      [true, { actualizado: t }, { ultimaSync: t, pendiente: true }, "subir"],
      [true, { actualizado: t }, { ultimaSync: t, pendiente: false }, "nada"],
      [true, { actualizado: t }, { ultimaSync: "2026-11-01T10:00:00Z", pendiente: false }, "bajar"],
      [true, { actualizado: t }, { ultimaSync: "", pendiente: true }, "elegir"],
      // Subimos y se perdió la respuesta (saliste de la app): no debe preguntar
      [true, { actualizado: "2026-11-03T10:00:00+00:00" }, { ultimaSync: "2026-11-01T10:00:00Z", subiendo: t, pendiente: true }, "subir"]
    ];
    for (const c of casos) { const r = decidirSync(c[0], c[1], c[2]); if (r !== c[3]) return "Esperaba " + c[3] + " y salió " + r; }
    return true;
  }],
  ["2.8 Nube", "El límite de peticiones de la base de datos da un aviso claro", function () {
    // Así responde Supabase cuando usuario_libre se pasa del límite (comprobar_limite, código P0429)
    const m = mensajeErrorNube({ code: "P0429", message: "Demasiadas peticiones. Espera un poco." }, 400);
    return m.indexOf("Espera unos minutos") >= 0 || "Mensaje: " + m;
  }],
  ["2.8 Nube", "Usar los datos de la nube no borra el entreno que llevas", function () {
    estadoPrueba();
    crearSesionLibre();
    const enCurso = estado.activa;
    const copia = { version: VERSION_DATOS, actualizado: "2026-11-03T10:00:00Z", datos: JSON.parse(JSON.stringify(estado)) };
    copia.datos.activa = null;
    const antes = nube;
    nube = {};                                  // como si hubiera sesión iniciada (sin internet)
    const r = usarCopiaNube(copia);
    nube = antes; guardarNube();
    if (!r.ok) return "No se usó la copia: " + r.msg;
    return estado.activa === enCurso || "Se perdió el entreno en curso";
  }],
  ["2.8 Nube", "Lee el enlace del correo (cambiar contraseña) y no confunde el de amigos", function () {
    const v = leerVueltaCorreo("#access_token=abc&expires_in=3600&refresh_token=xyz&token_type=bearer&type=recovery");
    if (!v || v.tipo !== "recovery" || v.access_token !== "abc" || v.refresh_token !== "xyz") return "No lee el enlace de recuperación";
    if (leerVueltaCorreo("#amigo=eyJ2IjoxfQ") !== null) return "Confunde el enlace de amigo";
    const e = leerVueltaCorreo("#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired");
    return (e && e.error === "Email link is invalid or has expired") || "No lee el error";
  }],
  ["2.8 Nube", "Los errores de Supabase se explican en español", function () {
    if (mensajeErrorNube({ error_code: "invalid_credentials", msg: "Invalid login credentials" }, 400).indexOf("incorrectos") < 0) return "Credenciales";
    if (mensajeErrorNube({ code: "user_already_exists" }, 422).indexOf("Ya existe") < 0) return "Ya existe";
    if (mensajeErrorNube(null, 0).indexOf("Sin conexión") < 0) return "Sin internet";
    return mensajeErrorNube({ msg: "email rate limit exceeded" }, 429).indexOf("Espera") >= 0 || "Límite";
  }],
  ["2.8 Nube", "Al cerrar sesión no se borra nada si queda algo sin guardar", function () {
    const e = { activa: null }, n = { token: "t", pendiente: false };
    if (falloCerrarSesion({ ok: true, hecho: "nada" }, e, n) !== "") return "No deja cerrar con todo guardado";
    if (!falloCerrarSesion({ ok: false }, e, n)) return "Cierra sin internet";
    if (!falloCerrarSesion({ ok: true, hecho: "subir" }, e, { token: "t", pendiente: true })) return "Cierra con cambios pendientes";
    if (!falloCerrarSesion({ ok: true, hecho: "elegir" }, e, n)) return "Cierra sin elegir copia";
    if (!falloCerrarSesion({ ok: true }, e, { token: "", pendiente: false })) return "Cierra con la sesión caducada";
    return !!falloCerrarSesion({ ok: true }, { activa: {} }, n) || "Cierra con un entreno a medias";
  }],
  ["2.8 Nube", "La dirección vieja solo manda a la nueva si no hay nada guardado", function () {
    if (destinoMudanza(false, false, "") !== "") return "Redirige desde la nueva";
    if (destinoMudanza(true, true, "") !== "") return "Se lleva a quien tiene datos";
    if (destinoMudanza(true, false, "#rutina=abc") !== "https://apixgym.pages.dev/#rutina=abc") return "Pierde el enlace";
    return URL_NUEVA === "https://apixgym.pages.dev/" || "Dirección";
  }],
  ["2.8 Nube", "Una copia de la nube con datos rotos no sustituye los del móvil", function () {
    estadoPrueba();
    const antes = estado.perfil.nombre, guardada = nube;
    nube = { id: "x", token: "t", ultimaSync: "", pendiente: true };
    const r = usarCopiaNube({ version: 6, actualizado: "2026-11-03T10:00:00Z", datos: { perfil: null } });
    nube = guardada;
    if (r.ok) return "Aceptó datos rotos";
    return estado.perfil.nombre === antes || "Ha cambiado los datos";
  }],
  ["2.8 Nube", "La sesión de la nube no va dentro de las copias de seguridad", function () {
    estadoPrueba();
    return JSON.stringify(estado).indexOf("refresco") < 0 || "La copia incluye el token";
  }]
  ,
  // ---------- 2.9: idiomas ----------
  ["Rangos", "El peso corporal de una fecha se actualiza al apuntar un peso nuevo", function () {
    estado.pesoCorporal = [{ fecha: "2026-01-10", kg: 70 }];
    if (pesoEn("2026-02-01") !== 70) return "Debía dar 70";
    estado.pesoCorporal.push({ fecha: "2026-01-20", kg: 72 });
    if (pesoEn("2026-02-01") !== 72) return "No ha cogido el peso nuevo (72)";
    if (pesoEn("2026-01-15") !== 70) return "En una fecha anterior debía seguir siendo 70";
    estado.pesoCorporal = [{ fecha: "2026-01-10", kg: 65 }];
    if (pesoEn("2026-02-01") !== 65) return "No ha cogido la lista nueva (65)";
    return true;
  }],
  ["2.9 Idiomas", "Une dos nombres con «y», o con «e» si el segundo empieza por i", function () {
    if (unirConY("Glúteos", "Isquiotibiales") !== "Glúteos e Isquiotibiales") return unirConY("Glúteos", "Isquiotibiales");
    return unirConY("Pecho", "Espalda") === "Pecho y Espalda" || unirConY("Pecho", "Espalda");
  }],
  ["Idiomas", "La darija está en beta: solo sale si se elige, nunca por el idioma del móvil", function () {
    if (idiomaDelMovil("ar-MA") !== "en" || idiomaDelMovil("ar-EG") !== "en" || idiomaDelMovil("ary") !== "en") return "Un móvil en árabe no debe abrirse en darija";
    if (idiomaDelMovil("fr-MA") !== "fr" || idiomaDelMovil("ca-ES") !== "es" || idiomaDelMovil("es") !== "es" || idiomaDelMovil("de") !== "en") return "Los demás idiomas han cambiado";
    return /beta/.test(IDIOMAS.ary) || "Falta la palabra beta en la lista de idiomas";
  }],
  ["Mascota", "Chulo y Entrenador tienen al menos 4 frases para que cambien cada hora, todas traducidas", function () {
    const listas = { lunes: MENSAJES_APIX_CHULO.lunes, pierna: MENSAJES_APIX_CHULO.piernaHecha, dia: MENSAJES_APIX_CHULO.animaDia, series: MENSAJES_APIX_CHULO.orgulloso,
      libre: MENSAJES_APIX_CHULO.contento, parado: BURLAS_APIX.sinEntrenar, consejos: CONSEJOS_ENTRENADOR, seriesE: MENSAJES_APIX_ENTRENADOR.orgulloso, libreE: MENSAJES_APIX_ENTRENADOR.contento };
    const idiomaAntes = IDIOMA_ACTUAL;
    const datos = { nombre: "Abde", dia: "Pecho", ejercicio: buscarEj("press-banca").nombre.toLowerCase() };
    try {
      for (const k in listas) if (listas[k].length < 4 || new Set(listas[k]).size !== listas[k].length) return "Pocas frases o repetidas: " + k;
      for (const idioma of ["en", "fr", "ary"]) {
        IDIOMA_ACTUAL = idioma; traductorDicc = null; traductorCache.clear();
        for (const k in listas) for (const m of listas[k]) {
          const f = rellenar(m, datos);
          if (f.indexOf("{") >= 0) return "Hueco sin rellenar: " + f;
          const t = tr(f);
          if (t === f || t.toLowerCase().indexOf(datos.ejercicio) >= 0) return "Sin traducir en " + idioma + ": " + f + " → " + t;
        }
      }
      return true;
    } finally { IDIOMA_ACTUAL = idiomaAntes; traductorDicc = null; traductorCache.clear(); }
  }],
  ["Mascota", "Todas las frases de Apix salen enteras en inglés y francés, sin trozos en español", function () {
    const idiomaAntes = IDIOMA_ACTUAL, malas = [];
    const enEspanol = /[¡¿]|(^|[\s«“])(entrenos?|semanas?|hoy|racha|pero|para|con|los|una|del|tus?|que|esta)(?=[\s.,:;!?…»”]|$)/i;
    try {
      for (const idioma of ["en", "fr"]) {
        IDIOMA_ACTUAL = idioma; traductorDicc = null; traductorCache.clear();
        for (const grupo of [MENSAJES_APIX, MENSAJES_APIX_CHULO, MENSAJES_APIX_ENTRENADOR, MENSAJES_APIX_ENTRENADOR_DATOS, FRASES_ENTRENADOR, BURLAS_APIX, FRASES_CHULO_ENTRENO, FRASES_FIESTA])
          for (const k in grupo) for (const m of [].concat(grupo[k])) {
            const conPeso = grupo === MENSAJES_APIX_ENTRENADOR_DATOS || grupo === FRASES_ENTRENADOR;
            const f = rellenar(m, { nombre: "Abde", n: 3, dias: 4, racha: 5, semanas: 4, dia: "Pecho y tríceps", ejercicio: buscarEj("press-banca").nombre[k === "celebra" ? "toLowerCase" : "toString"](),
              peso: conPeso ? "40" : "40 kg × 5", falta: "2", unidad: "entrenos", reto: "entrenos en el periodo", min: 8, max: 12, reps: 10, kg: 900, series: 12, rm: "52" });
            for (const trozo of f.split("|")) { const t = tr(trozo); const sinTu = idioma === "fr" ? t.replace(/\btu\b/gi, "").replace(/\bque\b/gi, "") : t; if (t === trozo || enEspanol.test(sinTu)) malas.push(idioma + ": " + t); }
          }
      }
      return !malas.length || malas.length + " mal: " + malas.slice(0, 6).join(" | ");
    } finally { IDIOMA_ACTUAL = idiomaAntes; traductorDicc = null; traductorCache.clear(); }
  }],
  ["Mascota", "El Entrenador alterna tu objetivo y un consejo cada hora", function () {
    const DateReal = Date, vistos = [];
    try {
      for (let h = 0; h < 24; h++) {
        Date = class extends DateReal { getHours() { return h; } };
        vistos.push(tocaConsejo() ? consejoEntrenador("2026-12-28") : "objetivo");
      }
    } finally { Date = DateReal; }
    for (let h = 1; h < 24; h++) if (vistos[h] === vistos[h - 1]) return "Repite a las " + h;
    return new Set(vistos).size === CONSEJOS_ENTRENADOR.length + 1 || "No salen todos los consejos";
  }],
  ["2.9 Idiomas", "Traduce textos con números, con nombres y deja igual lo desconocido", function () {
    if (typeof tr !== "function") return true;          // sin traductor (no debería pasar)
    const antes = IDIOMA_ACTUAL;
    function probar(idioma) { IDIOMA_ACTUAL = idioma; traductorDicc = null; traductorCache.clear(); }
    try {
      probar("en");
      if (tr("Serie 3") !== "Set 3") return "Inglés con número: " + tr("Serie 3");
      if (tr("Hola, Abde") !== "Hi, Abde") return "Inglés con nombre: " + tr("Hola, Abde");
      if (tr("  Guardar  ") !== "  Save  ") return "No respeta los espacios";
      if (tr("Texto que no existe 123") !== "Texto que no existe 123") return "Cambia lo desconocido";
      if (tr("Pecho · Mancuernas · Básico") !== "Chest · Dumbbells · Basic") return "Partes con ·";
      if (decimales("42,5 kg y 1,250") !== "42.5 kg y 1,250") return "Decimales en inglés: " + decimales("42,5 kg y 1,250");
      if (tr("Desmarcar serie 2") !== "Untick set 2") return "Desmarcar serie";
      if (tr("Solo 2 días") !== "Just 2 days") return "Texto guardado con su número: " + tr("Solo 2 días");
      if (tr("Glúteos e Isquiotibiales") !== "Glutes and Hamstrings") return "Lista con «e»: " + tr("Glúteos e Isquiotibiales");
      probar("fr");
      if (tr("Serie 3") !== "Série 3") return "Francés: " + tr("Serie 3");
      probar("es");
      return tr("Serie 3") === "Serie 3" || "En español no debe cambiar nada";
    } finally { probar(antes); }
  }],
  ["2.9 Idiomas", "Cada traducción conserva los mismos números que el español", function () {
    if (typeof TRADUCCIONES === "undefined") return true;
    for (const idioma in TRADUCCIONES) {           // solo los idiomas que estén cargados
      const lista = TRADUCCIONES[idioma];
      for (const k in lista) {
        const n = (k.match(/\{n\}/g) || []).length;
        if ((lista[k].match(/\{n\}/g) || []).length !== n) return "Números distintos en " + idioma + ": " + k;
      }
    }
    return true;
  }],

  // ===== Mi gimnasio: buscador de máquinas =====
  ["Mi gimnasio · buscador", "Sin texto salen todas las máquinas y poleas, por grupos", function () {
    const total = EJERCICIOS.filter(function (e) { return e.equipo === "maquina" || e.equipo === "polea"; }).length;
    const grupos = maquinasGimnasio("");
    const n = grupos.reduce(function (t, g) { return t + g.ejercicios.length; }, 0);
    return (n === total && grupos.every(function (g) { return g.ejercicios.every(function (e) { return e.grupo === g.grupo; }); })) || "Salen " + n + " de " + total;
  }],
  ["Mi gimnasio · buscador", "Busca sin tildes ni mayúsculas: «JALON» encuentra el jalón al pecho", function () {
    const ids = maquinasGimnasio("JALON").flatMap(function (g) { return g.ejercicios.map(function (e) { return e.id; }); });
    return ids.includes("jalon") || "No encontró el jalón: " + ids.join(", ");
  }],
  ["Mi gimnasio · buscador", "Solo salen máquinas: «press banca» no trae la de barra", function () {
    const ids = maquinasGimnasio("press banca").flatMap(function (g) { return g.ejercicios.map(function (e) { return e.id; }); });
    return (ids.includes("press-banca-multipower") && !ids.includes("press-banca")) || "Resultado: " + ids.join(", ");
  }],
  ["Mi gimnasio · buscador", "Si nada encaja, no sale ningún grupo", function () {
    return maquinasGimnasio("zzzz").length === 0 || "Salieron grupos";
  }],

  // ===== Progreso: cifras del periodo =====
  ["Progreso · cifras", "Cuenta entrenos, récords y kilos levantados del periodo", function () {
    estadoPrueba();
    sesionPrueba("2026-03-02", [["press-banca", [[60, 10], [60, 9]]]]);
    sesionPrueba("2026-03-05", [["press-banca", [[65, 10]]], ["sentadilla", [[80, 8]]]]);
    const c = cifrasPeriodo(estado.sesiones);
    const kg = estado.sesiones.reduce(function (t, s) { return t + (s.volumen || 0); }, 0);
    const prs = estado.sesiones.reduce(function (t, s) { return t + s.prs.length; }, 0);
    return (c.entrenos === 2 && c.records === prs && c.kilos === kg && kg > 0) || JSON.stringify(c);
  }],
  ["Progreso · cifras", "Sin entrenos todo vale 0", function () {
    const c = cifrasPeriodo([]);
    return (c.entrenos === 0 && c.records === 0 && c.kilos === 0) || JSON.stringify(c);
  }],

  // ===== Registro: usuario a partir del nombre =====
  ["Registro · usuario", "El usuario sale del nombre: sin tildes, espacios ni símbolos", function () {
    const r = [usuarioDesdeNombre(" José María "), usuarioDesdeNombre("Íñigo!"), usuarioDesdeNombre("محمد"), usuarioDesdeNombre("Maximiliano Fernando Alejandro")];
    return (r[0] === "jose.maria" && r[1] === "inigo" && r[2] === "" && r[3].length === 20) || r.join(" | ");
  }],
  ["Ajustes · versión", "Muestra la versión más nueva guardada en el móvil", function () {
    const v = versionDeCaches(["fotos", "apix-gym-2.54.9", "apix-gym-2.54.120"]);
    return (v === "2.54.120" && versionDeCaches(["fotos"]) === "") || v;
  }],

  // ===== Usuario nuevo: el primer entreno se puede hacer cualquier día =====
  ["Primer entreno", "Sin entrenos, Apix no manda descansar aunque hoy no toque", function () {
    estadoPrueba();
    estado.ajustes.diasEntreno = [new Date().getDay() % 7];        // toca mañana, hoy no
    if (!faltaPrimerEntreno()) return "No detecta que falta el primer entreno";
    return estadoMascota().humor !== "descanso" || estadoMascota().mensaje;
  }],
  ["Primer entreno", "Con un entreno hecho, el día de descanso vuelve a ser de descanso", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(1), [["press-banca", [[60, 8]]]]);
    return !faltaPrimerEntreno() || "Sigue diciendo que falta el primero";
  }],

  // ===== Revisión del 1 de enero de 2027: diez fallos =====
  ["Medidas", "Apuntar otra medida el mismo día no borra la de antes", function () {
    estadoPrueba();
    guardarMedidas({ brazo: 35 }); guardarMedidas({ pecho: 95 });
    const m = estado.medidas;
    return (m.length === 1 && m[0].brazo === 35 && m[0].pecho === 95) || JSON.stringify(m);
  }],
  ["Peso objetivo", "No deja ponerse un peso demasiado bajo, ni el que ya tienes, ni bajar si eres menor", function () {
    estadoPrueba({ altura: 175, peso: 68 });
    if (!revisarPesoObjetivo(45)) return "Deja poner 45 kg midiendo 1,75";
    if (!revisarPesoObjetivo(68)) return "Deja poner tu propio peso";
    if (revisarPesoObjetivo(62) || revisarPesoObjetivo(72)) return "No deja poner un peso normal";
    estadoPrueba({ altura: 175, peso: 68, edad: 16 });
    return (!!revisarPesoObjetivo(64) && !revisarPesoObjetivo(72)) || "Con 16 años deja bajar o no deja subir";
  }],
  ["Peso objetivo", "Guardar la misma meta no pone la barra a cero", function () {
    estadoPrueba({ altura: 175, peso: 68 });
    estado.ajustes.pesoObjetivo = { kg: 70, desde: 62, fecha: "2026-11-01" };
    ponerPesoObjetivo(70);
    if (estado.ajustes.pesoObjetivo.desde !== 62) return "Ha perdido desde dónde empezaste";
    ponerPesoObjetivo(72);
    return (estado.ajustes.pesoObjetivo.kg === 72 && estado.ajustes.pesoObjetivo.desde === 62) || "Subir un poco la meta borra lo que llevas";
  }],
  ["Descanso", "«Usar siempre» guarda el descanso en el ejercicio que acabas de hacer, no en el siguiente", function () {
    estadoPrueba();
    const s = [{ peso: 60, reps: 8, hecha: true }];
    estado.activa = { inicio: Date.now(), actual: 1, ejercicios: [{ id: "press-banca", series: s, objetivo: {} }, { id: "sentadilla", series: [{ peso: 60, reps: 8, hecha: false }], objetivo: {} }],
      ultimaSerie: { hora: Date.now(), seg: 120, id: "press-banca" } };
    if (ejercicioDelDescanso().id !== "press-banca") return "Elige " + ejercicioDelDescanso().id;
    estado.activa.ejercicios.shift(); estado.activa.actual = 0;
    if (ejercicioDelDescanso().id !== "sentadilla") return "Si lo has quitado, no usa el actual";
    estado.activa.ejercicios = [];
    return ejercicioDelDescanso() === null || "Sin ejercicios tiene que devolver null";
  }],
  ["Descanso", "Los 15 s del descanso-pausa no se guardan como tu descanso de siempre", function () {
    estadoPrueba();
    const e = { id: "press-banca", objetivo: {}, series: [{ peso: 60, reps: 8, hecha: true }, { peso: 60, reps: 3, hecha: false, tipo: "rp" }] };
    estado.activa = { inicio: Date.now(), actual: 0, ejercicios: [e], ultimaSerie: { hora: Date.now(), seg: 120, id: "press-banca" } };
    if (!enDescansoPausa(e)) return "No se da cuenta de que es un descanso-pausa";
    e.series[1].hecha = true;
    return !enDescansoPausa(e) || "Ya se hizo y sigue diciendo que sí";
  }],
  ["Descanso", "Después de una serie descendente o de descanso-pausa toca el descanso normal", function () {
    estadoPrueba(); estado.ajustes.descanso = 90;
    const e = { id: "press-banca", objetivo: { descanso: 120 }, series: [] };
    const r = [segundosDescanso(e), segundosDescanso({ id: "press-banca", objetivo: {}, series: [] })];
    return (r[0] === 120 && r[1] === 90) || r.join(" ");
  }],
  ["Retos · marca", "Con unas repeticiones que nunca has hecho, la barra avanza y no deja pedir una locura", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(5), [["press-banca", [[40, 5]]]]);
    sesionPrueba(hoy(), [["press-banca", [[36, 10]]]]);
    const r = { tipo: "marca", ejercicio: "press-banca", meta: 40, reps: 12, desde: 0, semanas: 4 };
    if (revisarReto(r).error) return "No deja una meta normal: " + revisarReto(r).error;
    if (!revisarReto(Object.assign({}, r, { meta: 200 })).error) return "Deja pedir 200 kg × 12 haciendo 40 × 5";
    const p = pctReto(Object.assign({ inicio: fechaTexto(2), fin: sumarDias(hoy(), 20) }, r));
    return (p > 50 && p < 100) || "La barra está al " + p + " %";
  }],
  ["Retos · marca", "Si con tu fuerza ya te sale, lo dice", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(5), [["press-banca", [[60, 5]]]]);
    const v = revisarReto({ tipo: "marca", ejercicio: "press-banca", meta: 30, reps: 12, desde: 0, semanas: 4 });
    return (!v.error && v.nivel === "justo" && /más peso/.test(v.aviso)) || JSON.stringify(v);
  }],
  ["Retos · textos", "Con 1 se escribe en singular", function () {
    estadoPrueba();
    const t = ritmoReto({ tipo: "record", meta: 1, semanas: 2, inicio: hoy(), fin: sumarDias(hoy(), 5) }).texto;
    return (!/1 récords/.test(t) && /1 récord\b/.test(t) && unidadReto("record", 2) === "récords" && unidadReto("cardio", 1) === "min") || t;
  }],
  ["Botones − y +", "No cambian los decimales que has escrito ni pasan del límite", function () {
    const r = [pasoNumero(5.25, 0.5, 0, 100), pasoNumero(400, 2.5, 0, 400), pasoNumero(1, -2.5, 0, 400), pasoNumero(0.1, 0.2, 0, 10)];
    return (r[0] === 5.75 && r[1] === 400 && r[2] === 0 && r[3] === 0.3) || r.join(" ");
  }],

  // ===== Segunda revisión del 1 de enero de 2027 =====
  ["Reemplazar ejercicio", "Las series que ya has hecho no se pierden al cambiar de ejercicio", function () {
    estadoPrueba();
    const s = function (h) { return { peso: 60, reps: 8, rpe: null, hecha: h }; };
    const obj = { series: 3, repMin: 6, repMax: 10, descanso: 90 };
    estado.activa = { inicio: Date.now(), actual: 0, ejercicios: [{ id: "press-banca", nota: "", objetivo: obj, series: [s(true), s(true), s(false)] }, { id: "sentadilla", nota: "", objetivo: obj, series: [s(false)] }] };
    sustituirEnSesion(0, "press-maquina");
    let l = estado.activa.ejercicios;
    if (l.map(function (e) { return e.id; }).join() !== "press-banca,press-maquina,sentadilla") return "Orden: " + l.map(function (e) { return e.id; });
    if (l[0].series.length !== 2 || l[1].series.length !== 1 || estado.activa.actual !== 1) return "Series: " + l[0].series.length + " y " + l[1].series.length;
    sustituirEnSesion(2, "prensa");                                  // sin nada hecho, se cambia y ya está
    l = estado.activa.ejercicios;
    return (l.length === 3 && l[2].id === "prensa" && l[2].series.length === 3) || "Sin series hechas: " + l.length;
  }],
  ["Próximo ascenso", "El peso que pide existe en el gimnasio y, haciéndolo 3 días, subes de rango", function () {
    for (const id of ["press-banca", "remo-barra", "dominadas-asistidas", "sentadilla"]) {
      estadoPrueba({ peso: 68 });
      for (let d = 20; d >= 8; d -= 2) sesionPrueba(fechaTexto(d), [[id, [[30, 8]]]]);
      const a = proximoAscenso(), paso = incrementoDe(buscarEj(id));
      if (!a) return id + ": sin ascenso";
      if (Math.abs(a.peso / paso - Math.round(a.peso / paso)) > 0.001) return id + ": pide " + a.peso + " kg";
      for (let d = 5; d >= 3; d--) sesionPrueba(fechaTexto(d), [[id, [[a.peso, a.reps, null, true, false]]]]);
      if (rangoDePuntos(puntosEjercicio(id)) < a.rango) return id + ": con " + a.peso + " × " + a.reps + " tres días no sube";
    }
    return true;
  }],
  ["Próximo ascenso", "En los asistidos dice que son kilos de ayuda", function () {
    const r = [textoAscenso("dominadas-asistidas", 25, 8), textoAscenso("dominadas", 5, 8), textoAscenso("press-banca", 40, 8), textoAscenso("dominadas", 0, 8)];
    return r.join() === "25 kg de ayuda × 8,5 kg de lastre × 8,40 kg × 8,8 reps" || r.join();
  }],
  ["Progreso", "Sin nada en el periodo anterior no dice «igual que antes»", function () {
    const r = [cambioDeCifra(3, 0, 28), cambioDeCifra(0, 0, 28), cambioDeCifra(2, 5, 28), cambioDeCifra(3, 0, 0)];
    return r.join() === "+3,igual que antes,−3,en total" || r.join();
  }],
  ["Cardio", "Dos cardios el mismo día son un día", function () {
    const c = function (f) { return { fecha: f, cardio: [crearCardio("bici", "10", "3", "", "")] }; };
    const r = cardioDeSesiones([c("2026-12-23"), c("2026-12-23"), c("2026-12-26")]);
    return (r.veces === 2 && r.min === 30) || JSON.stringify(r);
  }],
  ["Peso corporal", "El consejo mira tu meta: si quieres bajar, no dice que comas más", function () {
    estadoPrueba({ peso: 75 });                                       // objetivo del perfil: ganar músculo
    if (metaDePeso() !== 0) return "Sin meta tiene que ser 0";
    ponerPesoObjetivo(70);
    if (metaDePeso() !== -1) return "No ve que quieres bajar";
    estado.pesoCorporal = [{ fecha: hoy(), kg: 69.9 }];
    if (metaDePeso() !== 0) return "Ya has llegado y sigue";
    delete estado.ajustes.pesoObjetivo;
    estado.social.retos = [{ id: "r", tipo: "peso", meta: 72, desde: 69.9, inicio: hoy(), fin: sumarDias(hoy(), 20) }];
    return metaDePeso() === 1 || "No mira el reto de peso";
  }],

  // ===== Tercera revisión del 1 de enero de 2027 =====
  ["Fatiga", "Con 2 semanas de entrenos no dice «Fatiga muy alta»: aún no hay con qué comparar", function () {
    estadoPrueba();
    for (const d of [12, 11, 9, 8, 5, 4, 2, 1]) sesionPrueba(fechaTexto(d), [["press-banca", [[40, 8], [40, 8], [40, 8]]], ["sentadilla", [[40, 8], [40, 8], [40, 8]]]]);
    if (indiceFatiga().nivel !== "pocos") return "Dice " + indiceFatiga().nivel;
    for (const d of [33, 30, 27, 24, 20, 17]) sesionPrueba(fechaTexto(d), [["press-banca", [[40, 8], [40, 8], [40, 8]]]]);
    return indiceFatiga().ratio !== null || "Con 5 semanas ya tiene que calcularla";
  }],
  ["Rutina nueva", "Empieza por el Día 1 y tu meta de la semana pasa a ser sus días", function () {
    estadoPrueba({ dias: 4 });
    const g = function (n) { return generarRutina({ objetivo: "masa", nivel: "intermedio", dias: n, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO.slice(), prioridad: "", evitar: "" }); };
    estado.rutina = g(4);
    sesionPrueba(fechaTexto(2), [["press-banca", [[40, 8]]]]); estado.sesiones[0].diaIndex = 0;
    if (indiceSiguienteDia() !== 1) return "Antes de cambiar tenía que tocar el 2";
    ponerRutina(g(3));
    if (indiceSiguienteDia() !== 0) return "Empieza por el Día " + (indiceSiguienteDia() + 1);
    if (estado.perfil.dias !== 3 || estado.perfil.diasSemana.length !== 3) return "Meta de " + estado.perfil.dias + " días";
    estado.sesiones.push(Object.assign({}, estado.sesiones[0], { id: "s" + (Date.now() + 5), fecha: hoy(), diaIndex: 0 }));
    return indiceSiguienteDia() === 1 || "Tras el primer entreno no pasa al 2";
  }],
  ["Editar rutina", "Al eliminar o duplicar un día, el siguiente entreno sigue siendo el que tocaba", function () {
    const monta = function () {
      estadoPrueba(); estado.rutina = { nombre: "R", calendario: [0, 1, 3, 4], dias: ["A", "B", "C", "D"].map(function (n) { return { nombre: n, ejercicios: [] }; }) };
      [0, 1, 2].forEach(function (k) { sesionPrueba(fechaTexto(6 - k), [["press-banca", [[40, 8]]]]); estado.sesiones[k].diaIndex = k; });
    };
    const sig = function () { return estado.rutina.dias[indiceSiguienteDia()].nombre; };
    monta(); quitarDiaRutina(0); if (sig() !== "D") return "Al quitar A toca " + sig();
    monta(); quitarDiaRutina(2); if (sig() !== "D") return "Al quitar C toca " + sig();
    monta(); quitarDiaRutina(3); if (sig() !== "A") return "Al quitar D toca " + sig();
    monta(); duplicarDiaRutina(0); return sig() === "D" || "Al duplicar A toca " + sig();
  }],
  ["Editar rutina", "Una rutina no puede pasar de 7 días (la copia de seguridad no se podría restaurar)", function () {
    estadoPrueba(); estado.rutina = { nombre: "R", calendario: [0, 1, 2, 3, 4, 5, 6], dias: ["A", "B", "C", "D", "E", "F", "G"].map(function (n) { return { nombre: n, ejercicios: [] }; }) };
    if (duplicarDiaRutina(0) !== false || estado.rutina.dias.length !== 7) return "Deja duplicar y quedan " + estado.rutina.dias.length;
    if (cabeOtroDia()) return "Dice que cabe otro día";
    estado.rutina.dias.pop(); return (cabeOtroDia() && duplicarDiaRutina(0) === true && estado.rutina.dias.length === 7) || "Con 6 días debería dejar";
  }],
  ["Generador", "Se pueden evitar varios ejercicios a la vez, con o sin tildes", function () {
    estadoPrueba();
    const r = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto", equipo: TODO_EQUIPO.slice(), prioridad: "", evitar: "sentadilla, jalon y prensa" });
    const mal = []; r.dias.forEach(function (d) { d.ejercicios.forEach(function (o) { if (/sentadilla|jal[oó]n|prensa/i.test(buscarEj(o.id).nombre)) mal.push(o.id); }); });
    return !mal.length || mal.join();
  }],
  ["Récords", "El mismo ejercicio dos veces en un entreno cuenta un solo récord y se recuerdan todas sus series", function () {
    estadoPrueba();
    sesionPrueba(fechaTexto(9), [["press-banca", [[40, 8]]]]);
    sesionPrueba(fechaTexto(1), [["press-banca", [[42.5, 8]]], ["press-banca", [[45, 8]]]]);
    if (estado.sesiones[1].prs.length !== 1) return "Cuenta " + estado.sesiones[1].prs.length + " récords";
    if (ultimaVez("press-banca").series.length !== 2) return "Solo recuerda las del primero";
    estadoPrueba(); sesionPrueba(fechaTexto(1), [["press-banca", [[40, 8]]], ["press-banca", [[45, 8]]]]);
    return estado.sesiones[0].prs.length === 0 || "El primer día no hay nada que superar";
  }],
  ["Libras", "Propone subir de 5 en 5 libras, no 5,5", function () {
    estadoPrueba(); estado.ajustes.unidad = "lb";
    const kg = pesoDesdeVista(100);
    for (const d of [9, 2]) sesionPrueba(fechaTexto(d), [["press-banca", [[kg, 10], [kg, 10], [kg, 10]]]]);
    const r = recomendar("press-banca", { series: 3, repMin: 6, repMax: 10 }), v = pesoVista(r.peso);
    const ini = pesoVista(pesoInicial("sentadilla"));
    estado.ajustes.unidad = "kg";
    return (v === 105 && ini % 5 === 0) || v + " lb; inicial " + ini;
  }],
  ["Resumen de la semana", "Si lo cierras el domingo, el lunes no vuelve a salir", function () {
    return (semanaDelResumen("2027-01-03") === "2026-12-28" && semanaDelResumen("2027-01-04") === "2026-12-28" && semanaDelResumen("2027-01-05") === "") || semanaDelResumen("2027-01-03") + " " + semanaDelResumen("2027-01-04");
  }],
  ["Rutina compartida", "Lleva tu tiempo por entreno, para poder darte consejos", function () {
    estadoPrueba({ duracion: 90 });
    const r = rutinaDesdeDatos({ v: 1, n: "X", d: [["A", [["press-banca", 3, 6, 10, 90]]]] });
    return r.rutina.duracion === 90 || "duracion: " + r.rutina.duracion;
  }],
  ["Traer de Strong", "Las series «D» entran como descendentes", function () {
    const l = leerOtraApp("Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps\n2026-12-01 10:00:00,Push,1h,Bench Press (Barbell),1,60,8\n2026-12-01 10:00:00,Push,1h,Bench Press (Barbell),D,40,10");
    const s = l.entrenos[0].ejercicios[0].series;
    return (s[0].drop === false && s[1].drop === true) || JSON.stringify(s);
  }],
  ["Descanso", "Al alargarlo, «Usar siempre» guarda todo el descanso de verdad (lo que llevas más lo que queda)", function () {
    const r = [descansoEntero(120, 60, 90), descansoEntero(120, 120, 105), descansoEntero(60, 30, 1), descansoEntero(590, 590, 700)];
    return r.join() === "150,105,31,700" && limitarDescanso(5) === 15 && limitarDescanso(700) === 600 || r.join();
  }],
  ["Traductor", "Ninguna plantilla corta tapa a otra más concreta (salían frases a medias en español)", function () {
    const lista = patronesOrdenados(), mal = [];
    const reg = lista.map(function (p) { return new RegExp("^" + p[0].split("{x}").map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("(.+?)") + "$"); });
    const letras = function (p) { return p[0].replace(/\{x\}/g, "").length; };
    lista.forEach(function (p, i) {
      const g = reg.findIndex(function (r) { return r.test(p[0].replace(/\{x\}/g, "7")); });
      if (g >= 0 && letras(lista[g]) < letras(p)) mal.push(p[0]);
    });
    return !mal.length || mal.join(" | ");
  }],
  ["Libras", "Los textos con peso no llevan 3 decimales (el traductor leía 45,359 kg como 45.359)", function () {
    estadoPrueba(); estado.ajustes.unidad = "lb";
    const kg = pesoDesdeVista(100), mal = [];
    for (const c of [["press-banca", 7], ["press-banca", 10], ["press-banca", 4], ["dominadas-asistidas", 10], ["dominadas-asistidas", 4]]) {
      estado.sesiones = [];
      for (const d of [9, 2]) sesionPrueba(fechaTexto(d), [[c[0], [[kg, c[1]], [kg, c[1]], [kg, c[1]]]]]);
      const m = recomendar(c[0], { series: 3, repMin: 6, repMax: 10 }).motivo;
      if (/\d,\d{3}/.test(m)) mal.push(m);
    }
    estado.ajustes.unidad = "kg";
    return !mal.length || mal.join(" | ");
  }],
  ["Consejos de rutina", "No propone cambiar a un ejercicio que ya está en tu rutina", function () {
    estadoPrueba();
    const v = buscarEj("press-banca").variantes;
    for (const d of [60, 53, 46, 32, 20, 12, 2]) sesionPrueba(fechaTexto(d), [["press-banca", [[60, 8]]]]);
    const o = function (id) { return { id: id, series: 3, repMin: 6, repMax: 10, descanso: 90 }; };
    estado.rutina = { nombre: "R", objetivo: "masa", nivel: "intermedio", duracion: 60, calendario: [0], dias: [{ nombre: "A", ejercicios: [o("press-banca"), o(v[0])] }] };
    const s = sugerenciasRutina().filter(function (x) { return x.aplicar && x.aplicar.tipo === "sustituir" && x.aplicar.pos === 0; });
    return (s.length === 1 && s[0].aplicar.id !== v[0]) || JSON.stringify(s.map(function (x) { return x.aplicar; }));
  }],
  ["Peso de cada serie", "Cada serie recuerda su peso, y al subir o bajar se mueven todas igual", function () {
    const obj = { series: 3, repMin: 6, repMax: 10, descanso: 90 }, mal = [];
    const mira = function (que, id, entrenos, o, esperado) {
      estadoPrueba();
      entrenos.forEach(function (s, i) { sesionPrueba(fechaTexto(7 * (entrenos.length - i)), [[id, s]]); });
      const p = ejercicioParaSesion(id, Object.assign({}, obj, o)).series.map(function (s) { return s.peso; }).join();
      if (p !== esperado) mal.push(que + ": " + p);
    };
    mira("distintos", "press-banca", [[[40, 10], [50, 8], [60, 6]]], {}, "40,50,60");
    mira("iguales", "press-banca", [[[40, 8], [40, 8], [40, 7]]], {}, "40,40,40");
    mira("más series que la última vez", "press-banca", [[[40, 10], [50, 8]]], { series: 4 }, "40,50,50,50");
    mira("menos series", "press-banca", [[[40, 10], [50, 8], [60, 6]]], { series: 2 }, "40,50");
    const diez = [[40, 10], [50, 10], [60, 10]];
    mira("subir", "press-banca", [diez, diez], {}, "42.5,52.5,62.5");
    mira("quitar ayuda", "dominadas-asistidas", [[[3, 10], [30, 10], [40, 10]], [[3, 10], [30, 10], [40, 10]]], {}, "0,25,35");
    mira("bajar", "press-banca", [[[60, 4], [50, 4], [50, 4]], [[60, 4], [50, 4], [50, 4]]], {}, "55,45,45");
    mira("primera vez", "press-banca", [], {}, [0, 0, 0].map(function () { return pesoInicial("press-banca"); }).join());
    return !mal.length || mal.join(" | ");
  }],
  ["Peso de cada serie", "Con pesos distintos, el consejo no habla de un solo peso", function () {
    estadoPrueba(); sesionPrueba(fechaTexto(3), [["press-banca", [[40, 9], [50, 8], [60, 6]]]]);
    const m = recomendar("press-banca", { series: 3, repMin: 6, repMax: 10 }).motivo;
    return /^Repite los pesos/.test(m) || m;
  }]
];

// Ejecuta todas las pruebas y restaura los datos del usuario
function ejecutarPruebas() {
  const copiaEstado = JSON.stringify(estado);
  const extras = {};
  try { [CLAVE_RESCATE, CLAVE_DANADO].forEach(function (k) { extras[k] = localStorage.getItem(k); }); } catch (e) { }
  let copiaPrincipal = null, copiaSecundaria = null;
  try { copiaPrincipal = localStorage.getItem(CLAVE); copiaSecundaria = localStorage.getItem(CLAVE_COPIA); } catch (e) { }
  const copiaFlags = { errorGuardado: errorGuardado, recuperadoDeCopia: recuperadoDeCopia, erroresCarga: erroresCarga.slice() };

  // Mientras se ejecutan las pruebas, NADA se sube a la nube (son datos de ejemplo)
  const silencioAntes = typeof nubeSilencio !== "undefined" ? nubeSilencio : false;
  if (typeof nubeSilencio !== "undefined") nubeSilencio = true;
  const resultados = [];
  for (const p of PRUEBAS) {
    let r;
    try { r = p[2](); } catch (e) { r = "Error: " + e.message; }
    simularFallo(false);
    resultados.push({ grupo: p[0], nombre: p[1], ok: r === true, detalle: r === true ? "" : String(r) });
  }

  estado = JSON.parse(copiaEstado);
  if (typeof nubeSilencio !== "undefined") nubeSilencio = silencioAntes;
  try {
    if (copiaPrincipal === null) localStorage.removeItem(CLAVE); else localStorage.setItem(CLAVE, copiaPrincipal);
    if (copiaSecundaria === null) localStorage.removeItem(CLAVE_COPIA); else localStorage.setItem(CLAVE_COPIA, copiaSecundaria);
    for (const k in extras) if (extras[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, extras[k]);
    ultimoTexto = copiaPrincipal;
  } catch (e) { }
  errorGuardado = copiaFlags.errorGuardado;
  recuperadoDeCopia = copiaFlags.recuperadoDeCopia;
  erroresCarga = copiaFlags.erroresCarga;
  return resultados;
}
