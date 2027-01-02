// =====================================================
// APIX GYM 2.0 · LÓGICA (estado, cálculos, rutinas, progresión, rangos, social)
// Aquí no se pinta nada en pantalla: solo datos y cálculos.
// Todo lo de este archivo se puede probar sin navegador (ver pruebas.js).
// =====================================================

const CLAVE = "apexgym-v1";
const CLAVE_COPIA = "apexgym-v1-copia";
const CLAVE_RESCATE = "apexgym-rescate";    // los datos de antes de una sustitución, para poder volver atrás
const CLAVE_DANADO = "apexgym-danado";      // si las dos copias se rompen, lo que quedaba (para no borrarlo)
let estado = null;
let ultimoGuardado = null;      // hora del último guardado correcto
let errorGuardado = false;      // el último intento de guardar falló
let recuperadoDeCopia = false;  // al abrir, el archivo principal estaba dañado y se usó la copia

// Versión de los factores de dificultad. Son estimaciones: se recalibrarán con datos reales.
const FACTORES_VERSION = "v2 (estimados, pendientes de calibrar con datos reales)";

// ---------- Utilidades de fechas ----------

function fechaTexto(dias) {
  const d = new Date();
  d.setDate(d.getDate() - (dias || 0));
  return aTexto(d);
}
function aTexto(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function hoy() { return fechaTexto(0); }
function diasEntre(a, b) { return Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000); }
function sumarDias(fecha, n) {
  const d = new Date(fecha + "T12:00:00");
  d.setDate(d.getDate() + n);
  return aTexto(d);
}
function lunesDe(fecha) {
  const d = new Date(fecha + "T12:00:00");
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return aTexto(d);
}
// Formato de fechas y números según el idioma (traductor.js). Sin traductor (pruebas en Node), español.
function localeApp() { return (typeof IDIOMA_ACTUAL !== "undefined" && typeof LOCALES_APP !== "undefined" && LOCALES_APP[IDIOMA_ACTUAL]) || "es-ES"; }
// La semana que resume Apix (su lunes): el domingo, la que acaba; el lunes, la pasada. Los demás días, ""
function semanaDelResumen(fecha) {
  const lunes = lunesDe(fecha), dia = diasEntre(lunes, fecha);      // 0 = lunes … 6 = domingo
  return dia === 6 ? lunes : (dia === 0 ? sumarDias(lunes, -7) : "");
}
function fechaBonita(fecha) {
  return new Date(fecha + "T12:00:00").toLocaleDateString(localeApp(), { day: "numeric", month: "short" });
}

// =====================================================
// GUARDADO FIABLE
// =====================================================
// - Se guarda en dos sitios (principal y copia). Si uno se daña, se usa el otro.
// - Si falla, se avisa, los cambios siguen en memoria y se puede reintentar.

// Versión del formato de datos. Si cambia, se añade un paso en migrarDatos().
const VERSION_DATOS = 6;

function datosValidos(d) {
  return d && typeof d === "object" && d.perfil && typeof d.perfil.nombre === "string" && Array.isArray(d.sesiones);
}

// Lo último que esta ventana ha leído o escrito. Si al guardar hay otra cosa, es que ha guardado otra ventana.
let ultimoTexto = null;

// Recupera los entrenos que haya apuntado otra ventana (los que aquí no están y antes tampoco existían)
function traerDeOtraVentana() {
  try {
    const texto = localStorage.getItem(CLAVE);
    if (!texto || !ultimoTexto || texto === ultimoTexto || !estado || estado.modo === "demo") return;
    const otra = JSON.parse(texto), antes = JSON.parse(ultimoTexto);
    if (!datosValidos(otra) || otra.modo === "demo") return;
    const conocidos = estado.sesiones.concat(antes.sesiones || []).map(function (s) { return s.id; });
    const nuevos = otra.sesiones.filter(function (s) { return conocidos.indexOf(s.id) < 0; });
    if (nuevos.length) { estado.sesiones = estado.sesiones.concat(nuevos); recalcularHistorial(); }
    if (!estado.activa && !antes.activa && otra.activa) estado.activa = otra.activa;      // entreno empezado en la otra
  } catch (e) { }
}

// ---------- Copia de rescate ----------
// Antes de sustituir tus datos (nube, restaurar una copia…) se guardan los que había. Se recuperan en Ajustes.
function leerRescate() {
  try { return JSON.parse(localStorage.getItem(CLAVE_RESCATE)); } catch (e) { return null; }
}
function borrarRescate() { try { localStorage.removeItem(CLAVE_RESCATE); } catch (e) { } }
// motivo: "sustituido" (se han cambiado los datos) o "semanal" (una foto automática cada semana)
function guardarRescate(datos, motivo) {
  if (!datos || !datos.perfil || datos.modo === "demo") return;
  const viejo = leerRescate();
  const reciente = viejo && viejo.motivo === "sustituido" && diasEntre(viejo.fecha, hoy()) < 30;
  if (reciente && (motivo === "semanal" || viejo.entrenos > datos.sesiones.length)) return;      // la que hay vale más
  const r = { fecha: hoy(), motivo: motivo, entrenos: datos.sesiones.length, version: VERSION_DATOS, datos: datos };
  try { localStorage.setItem(CLAVE_RESCATE, JSON.stringify(r)); } catch (e) { }
}
function rescateSemanal() {
  const r = leerRescate();
  if (estado && estado.sesiones.length && (!r || diasEntre(r.fecha, hoy()) >= 7)) guardarRescate(estado, "semanal");
}
// Vuelve a los datos del rescate. Los de ahora pasan a ser el rescate: también se puede deshacer.
function usarRescate() {
  const r = leerRescate();
  if (!r) return { ok: false, msg: "No hay copia de rescate." };
  const v = validarImport(JSON.stringify({ formato: "apex-gym", version: r.version, datos: r.datos }));
  if (!v.ok) return v;
  const ahora = estado, enCurso = estado && estado.activa;
  borrarRescate(); guardarRescate(ahora, "sustituido");
  estado = v.datos;
  if (enCurso) estado.activa = enCurso;
  recalcularHistorial(); guardar();
  return { ok: true };
}

// Cuántos entrenos de «a» no están en «b»
function entrenosQueFaltan(a, b) {
  const ids = b.sesiones.map(function (s) { return s.id; });
  return a.sesiones.filter(function (s) { return ids.indexOf(s.id) < 0; }).length;
}

// Junta los datos de dos sitios. El perfil y la rutina son los del que tiene más entrenos.
function juntarDatos(a, b) {
  const base = JSON.parse(JSON.stringify(a.sesiones.length >= b.sesiones.length ? a : b));
  const otro = JSON.parse(JSON.stringify(a.sesiones.length >= b.sesiones.length ? b : a));
  function sumar(lista, clave) {
    const hay = (base[lista] || []).map(function (x) { return x[clave]; });
    base[lista] = (base[lista] || []).concat((otro[lista] || []).filter(function (x) { return hay.indexOf(x[clave]) < 0; }));
    base[lista].sort(function (x, y) { return x.fecha < y.fecha ? -1 : (x.fecha > y.fecha ? 1 : 0); });
  }
  sumar("sesiones", "id"); sumar("pesoCorporal", "fecha"); sumar("medidas", "fecha");
  // Lo que tenías bloqueado u oculto en cualquiera de los dos móviles sigue igual
  const otroS = otro.social || {};
  if (otroS.bloqueadosNube) base.social.bloqueadosNube = Object.assign({}, otroS.bloqueadosNube, base.social.bloqueadosNube);
  if (otroS.ocultos) base.social.ocultos = (base.social.ocultos || []).concat(otroS.ocultos.filter(function (x) { return (base.social.ocultos || []).indexOf(x) < 0; })).slice(-200);
  const retos = base.social.retos, mios = retos.map(function (r) { return r.id; });
  base.social.retos = retos.concat(((otro.social && otro.social.retos) || []).filter(function (r) { return mios.indexOf(r.id) < 0; }));
  return base;
}

function escribirMovil(clave, texto) { try { localStorage.setItem(clave, texto); return true; } catch (e) { return false; } }
function guardar() {
  let texto;
  traerDeOtraVentana();
  try { texto = JSON.stringify(estado); } catch (e) { errorGuardado = true; avisar(); return false; }
  // Memoria llena: primero sobran las copias de más, nunca los datos buenos
  let bien = escribirMovil(CLAVE, texto);
  for (const k of [CLAVE_COPIA, CLAVE_RESCATE]) {
    if (bien) break;
    try { localStorage.removeItem(k); } catch (e) { }
    bien = escribirMovil(CLAVE, texto);
  }
  if (bien) { ultimoTexto = texto; ultimoGuardado = new Date(); escribirMovil(CLAVE_COPIA, texto); }
  errorGuardado = !bien;       // almacenamiento bloqueado o sin sitio: los cambios siguen en memoria
  if (typeof nubeCambio === "function") nubeCambio();       // si hay cuenta en la nube, sube la copia (nube.js), también si aquí no cabe
  avisar();
  return !errorGuardado;
}

function avisar() { if (typeof avisoGuardado === "function") avisoGuardado(); }

// Carga los datos. Prioridad: principal válido → copia válida → el que se pueda leer (con aviso).
// Nunca se descartan los datos de un usuario en silencio por no pasar la validación.
let erroresCarga = [];
function cargar() {
  estado = null;
  recuperadoDeCopia = false;
  erroresCarga = [];
  const claves = [CLAVE, CLAVE_COPIA];
  const legibles = [];
  let roto = "";
  try { ultimoTexto = localStorage.getItem(CLAVE); } catch (e) { }
  for (let i = 0; i < claves.length; i++) {
    try {
      const t = localStorage.getItem(claves[i]);
      if (!t) continue;
      if (t.length > roto.length) roto = t;
      let d = JSON.parse(t);
      if (!datosValidos(d)) continue;
      d = migrarDatos(d);
      cuadrarCalendario(d.rutina);          // repara rutinas guardadas con el fallo del calendario
      const errores = validarEsquema(d);
      if (errores.length === 0) { estado = d; recuperadoDeCopia = i === 1; return; }
      legibles.push({ datos: d, errores: errores, copia: i === 1 });
    } catch (e) { /* archivo dañado: probamos el siguiente */ }
  }
  if (legibles.length) {
    estado = legibles[0].datos;
    recuperadoDeCopia = legibles[0].copia;
    erroresCarga = legibles[0].errores;
  } else if (roto) {                         // nada se puede leer: se aparta para que el perfil nuevo no lo borre
    try { localStorage.setItem(CLAVE_DANADO, roto); } catch (e) { }
  }
}

function borrarAlmacenamiento() {
  ultimoTexto = null;
  try { [CLAVE, CLAVE_COPIA, CLAVE_RESCATE, CLAVE_DANADO].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { }
}

// Identificador permanente (no cambia aunque cambie el nombre de usuario)
function nuevoId(prefijo) {
  try { if (typeof crypto !== "undefined" && crypto.randomUUID) return prefijo + crypto.randomUUID(); } catch (e) { }
  return prefijo + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

const NOMBRES_DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

// Días de la semana propuestos según cuántos días entrenas (0 = lunes)
function calendarioPorDefecto(n) {
  return ({ 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] })[n] || [0, 2, 4];
}

// ---------- Unidades: todo se GUARDA en kg; si eliges libras, solo cambia lo que ves y escribes ----------
const KG_A_LB = 2.20462;
function usaLibras() { return !!(typeof estado !== "undefined" && estado && estado.ajustes && estado.ajustes.unidad === "lb"); }
// Une dos nombres: «Pecho y Espalda», pero «Glúteos e Isquiotibiales»
function unirConY(a, b) { return a + (/^h?[ií]/i.test(b) ? " e " : " y ") + b; }
function unidadPeso() { return usaLibras() ? "lb" : "kg"; }
// kg guardados → número que ves (en libras se redondea a media libra)
function pesoVista(kg) { if (!usaLibras() || typeof kg !== "number") return kg; return Math.round(kg * KG_A_LB * 2) / 2; }
// número que escribes → kg que se guardan
function pesoDesdeVista(v) { if (!usaLibras() || typeof v !== "number" || isNaN(v)) return v; return Math.round(v / KG_A_LB * 1000) / 1000; }

// Lo escrito en una casilla de peso → kg. Si no la has tocado, el valor exacto de antes: en libras lo que ves
// está redondeado, y leerlo otra vez cambiaba el peso solo (60 kg → 132,5 lb → 60,1 kg)
function pesoEscrito(texto, alPintar, kgAntes) {
  if (texto === alPintar && typeof kgAntes === "number") return kgAntes;
  return pesoDesdeVista(parseFloat(String(texto).replace(",", ".")));
}

// Lo mismo para la distancia (se guarda en km) y las medidas corporales (se guardan en cm)
const KM_A_MI = 0.621371, CM_A_IN = 0.393701;
function ajusteUnidad(clave) { return typeof estado !== "undefined" && estado && estado.ajustes ? estado.ajustes[clave] : ""; }
function usaMillas() { return ajusteUnidad("unidadDistancia") === "mi"; }
function usaPulgadas() { return ajusteUnidad("unidadMedidas") === "in"; }
function unidadDistancia() { return usaMillas() ? "mi" : "km"; }
function unidadMedida() { return usaPulgadas() ? "in" : "cm"; }
// km guardados → número que ves (millas con 2 decimales)
function distVista(km) { if (!usaMillas() || typeof km !== "number") return km; return Math.round(km * KM_A_MI * 100) / 100; }
function distDesdeVista(v) { if (!usaMillas() || typeof v !== "number" || isNaN(v)) return v; return Math.round(v / KM_A_MI * 1000) / 1000; }
// "3,1 km" o "1,93 mi"
function distTexto(km) { return String(distVista(km)).replace(".", ",") + " " + unidadDistancia(); }
// cm guardados → número que ves (pulgadas con 1 decimal)
function medVista(cm) { if (!usaPulgadas() || typeof cm !== "number") return cm; return Math.round(cm * CM_A_IN * 10) / 10; }
function medDesdeVista(v) { if (!usaPulgadas() || typeof v !== "number" || isNaN(v)) return v; return Math.round(v / CM_A_IN * 10) / 10; }

// Si cambia el número de días de la rutina (añadir, duplicar o borrar un día),
// el calendario semanal tiene que tener el mismo número de días.
function cuadrarCalendario(r) {
  if (!r || !Array.isArray(r.dias)) return;
  const n = r.dias.length;
  if (Array.isArray(r.calendario) && r.calendario.length === n) return;
  if (n <= 6) r.calendario = calendarioPorDefecto(n);
  else r.calendario = [0, 1, 2, 3, 4, 5, 6].slice(0, n);
}

function metricasVacias() {
  return { propuestas: 0, aceptadas: 0, correcciones: 0, avisos: 0, avisosConfirmados: 0, problemas: [] };
}

// Versión de la política de privacidad (privacidad.html). Si se cambia la política, se sube este número.
const VERSION_PRIVACIDAD = 10;

// Edad mínima para crear un perfil. Quien ya lo tenía con 14 o 15 años lo conserva: puede guardar
// su perfil con su edad o una mayor, pero no bajarla.
const EDAD_MINIMA = 16;
function edadMinimaPara(edadActual) { return edadActual < EDAD_MINIMA ? edadActual : EDAD_MINIMA; }
function edadPermitida(edad, edadActual) { return edad >= edadMinimaPara(edadActual) && edad <= 90; }

function estadoVacio(perfil) {
  perfil = perfil || {};
  if (!perfil.uid) perfil.uid = nuevoId("u-");
  if (!Array.isArray(perfil.diasSemana)) perfil.diasSemana = calendarioPorDefecto(perfil.dias || 3);
  return {
    version: VERSION_DATOS,
    modo: "local",
    perfil: perfil,
    ajustes: { ultimaCopia: "", privacidadAceptada: "", tema: "oscuro", descanso: 90, incremento: 2.5, incrementoMancuernas: 2, privacidad: "amigos", compartir: true,
      notif: { recordatorios: true, records: true, rangos: true, amigos: true, semanal: false } },
    rutina: null,
    sesiones: [],
    activa: null,
    pesoCorporal: perfil.peso ? [{ fecha: hoy(), kg: perfil.peso }] : [],
    favoritos: [],
    evitados: [],
    noDisponibles: [],      // máquinas que no hay en tu gimnasio
    ajustesMaquina: {},     // nota fija por ejercicio: "asiento 4, respaldo 2"
    ascensos: [],
    social: { amigos: [], bloqueados: [], posts: [], retos: [], amigosReales: [] },
    denuncias: [],
    medidas: [],
    metricas: metricasVacias()
  };
}

// ---------- Migraciones entre versiones del formato ----------
// Cada paso convierte los datos de una versión a la siguiente. Nunca se salta ninguno.
// Una serie SIN marcar puede tener un número imposible (escribir 800 en vez de 80 y dejarla sin hacer).
// Se pone a 0: no cuenta para nada, pero si se guardara así, la copia entera no se podría restaurar.
function arreglarSeriesPendientes(ejercicios) {
  for (const e of (Array.isArray(ejercicios) ? ejercicios : [])) for (const s of (e && Array.isArray(e.series) ? e.series : [])) {
    if (!s || s.hecha) continue;
    if (validarValores(s.peso, 0, false)) s.peso = 0;
    if (validarValores(0, s.reps, false)) s.reps = 0;
  }
}

function migrarDatos(d) {
  for (const s of (Array.isArray(d.sesiones) ? d.sesiones : [])) if (s) arreglarSeriesPendientes(s.ejercicios);
  if (d.activa) arreglarSeriesPendientes(d.activa.ejercicios);
  const v = d.version || 1;
  if (v < 2) {
    // v1 → v2: ajustes nuevos, lista de evitados
    const base = estadoVacio({ nombre: "", dias: 3 });
    for (const k of ["ajustes", "favoritos", "evitados", "ascensos", "social", "pesoCorporal", "ajustesMaquina"]) if (d[k] === undefined) d[k] = base[k];
    for (const k in base.ajustes) if (d.ajustes[k] === undefined) d.ajustes[k] = base.ajustes[k];
    for (const k in base.social) if (d.social[k] === undefined) d.social[k] = base.social[k];
    if (d.rutina === undefined) d.rutina = null;
    if (d.activa === undefined) d.activa = null;
    if (!d.modo) d.modo = "local";
  }
  if (v < 3) {
    // v2 → v3: identificador permanente, sexo, calendario, autores por id, denuncias y métricas
    if (!d.perfil.uid) d.perfil.uid = nuevoId("u-");
    if (!d.perfil.sexo) d.perfil.sexo = "nd";
    if (!Array.isArray(d.perfil.diasSemana)) d.perfil.diasSemana = calendarioPorDefecto(d.perfil.dias || 3);
    const idDe = function (nombre) {
      if (nombre === d.perfil.usuario || nombre === "yo") return d.perfil.uid;
      const demo = USUARIOS_DEMO.find(function (u) { return u.usuario === nombre; });
      return demo ? demo.uid : "antiguo-" + nombre;
    };
    for (const p of d.social.posts) {
      if (!p.autorId) { p.autorId = idDe(p.autor); p.autorNombre = p.autor; delete p.autor; }
      p.likes = (p.likes || []).map(function (x) { return (x.indexOf("u-") === 0 || x.indexOf("demo-") === 0) ? x : idDe(x); });
      for (const c of p.comentarios || []) if (!c.autorId) { c.autorId = idDe(c.autor); c.autorNombre = c.autor; delete c.autor; }
    }
    d.social.amigos = d.social.amigos.map(function (x) { return x.indexOf("demo-") === 0 ? x : idDe(x); });
    d.social.bloqueados = d.social.bloqueados.map(function (x) { return x.indexOf("demo-") === 0 ? x : idDe(x); });
    d.social.retos = d.social.retos.filter(function (r) { return r.meta; });   // los retos con puntuaciones inventadas se descartan
    if (d.rutina && !Array.isArray(d.rutina.calendario)) d.rutina.calendario = calendarioPorDefecto(d.rutina.dias.length);
    if (!Array.isArray(d.denuncias)) d.denuncias = [];
    if (!d.metricas) d.metricas = metricasVacias();
    if (d.ajustes.incrementoMancuernas === undefined) d.ajustes.incrementoMancuernas = 2;
  }
  if (v < 4) {
    // v3 → v4: lista de máquinas que no hay en tu gimnasio
    if (!Array.isArray(d.noDisponibles)) d.noDisponibles = [];
  }
  if (v < 5) {
    // v4 → v5: amigos reales (añadidos con su tarjeta de amigo)
    if (!Array.isArray(d.social.amigosReales)) d.social.amigosReales = [];
  }
  if (v < 6) {
    // v5 → v6: medidas corporales y fecha de la última copia de seguridad
    if (!Array.isArray(d.medidas)) d.medidas = [];
    if (d.ajustes.ultimaCopia === undefined) d.ajustes.ultimaCopia = "";
  }
  d.version = VERSION_DATOS;
  return d;
}

// ---------- Validación estricta del esquema ----------
// Devuelve una lista de errores (vacía si todo es correcto).
const RPE_VALIDOS = [6, 7, 8, 8.5, 9, 9.5, 10];

function validarEsquema(d) {
  const err = [];
  function comprobar(cond, msg) { if (!cond) err.push(msg); }
  function entero(n, min, max) { return typeof n === "number" && Number.isInteger(n) && n >= min && n <= max; }
  function numero(n, min, max) { return typeof n === "number" && !isNaN(n) && n >= min && n <= max; }
  function fecha(f) { return typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f); }

  if (!d || typeof d !== "object") return ["Formato no reconocido."];
  const p = d.perfil;
  comprobar(p && typeof p === "object", "Falta el perfil.");
  if (!p) return err;
  comprobar(typeof p.uid === "string" && p.uid.length > 3, "Perfil: falta el identificador.");
  comprobar(typeof p.nombre === "string" && p.nombre.trim().length > 0 && p.nombre.length <= 30, "Perfil: nombre no válido.");
  comprobar(typeof p.usuario === "string" && /^[a-z0-9._]{3,24}$/.test(p.usuario), "Perfil: usuario no válido.");
  comprobar(["hombre", "mujer", "nd"].includes(p.sexo), "Perfil: sexo no válido.");
  // Aquí sigue siendo 14: así quien ya tenía 14 o 15 años puede recuperar su copia
  comprobar(entero(p.edad, 14, 90), "Perfil: edad fuera de rango (14-90).");
  comprobar(numero(p.altura, 120, 230), "Perfil: altura fuera de rango (120-230 cm).");
  comprobar(numero(p.peso, 35, 250), "Perfil: peso fuera de rango (35-250 kg).");
  comprobar(["principiante", "intermedio", "avanzado"].includes(p.experiencia), "Perfil: experiencia no válida.");
  comprobar(["masa", "fuerza", "condicion", "activo"].includes(p.objetivo), "Perfil: objetivo no válido.");
  comprobar(entero(p.dias, 1, 7), "Perfil: días por semana fuera de rango (1-7).");
  comprobar([30, 45, 60, 90].includes(p.duracion), "Perfil: duración no válida.");
  comprobar(["gimnasio", "casa", "calistenia"].includes(p.lugar), "Perfil: lugar no válido.");
  comprobar(Array.isArray(p.equipo) && p.equipo.length > 0 && p.equipo.every(function (x) { return EQUIPOS[x]; }), "Perfil: equipamiento no válido o vacío.");
  comprobar(Array.isArray(p.diasSemana) && p.diasSemana.every(function (x) { return entero(x, 0, 6); }), "Perfil: calendario no válido.");
  comprobar(typeof p.evitar === "string" && typeof p.lesiones === "string", "Perfil: campos de texto no válidos.");

  const a = d.ajustes;
  comprobar(a && ["oscuro", "claro", "sistema"].includes(a.tema), "Ajustes: tema no válido.");
  if (a) {
    comprobar(entero(a.descanso, 15, 600), "Ajustes: descanso no válido.");
    comprobar([1, 1.25, 2.5, 5].includes(a.incremento) && [1, 2, 2.5].includes(a.incrementoMancuernas), "Ajustes: incrementos no válidos.");
    comprobar(["publico", "amigos", "privado"].includes(a.privacidad) && typeof a.compartir === "boolean", "Ajustes: privacidad no válida.");
    comprobar([a.motivo, a.noDecepcionar].every(function (x) { return x === undefined || (typeof x === "string" && x.length <= 80); }), "Ajustes: motivación no válida.");
    comprobar(a.cuerpo === undefined || ["hombre", "mujer"].includes(a.cuerpo), "Ajustes: cuerpo no válido.");
  }

  comprobar(Array.isArray(d.sesiones), "Falta el historial de sesiones.");
  for (const s of d.sesiones || []) {
    if (!fecha(s.fecha)) { err.push("Hay una sesión con fecha incorrecta."); break; }
    if (typeof s.id !== "string" || !Array.isArray(s.ejercicios)) { err.push("Hay una sesión mal formada."); break; }
    let mal = "";
    for (const e of s.ejercicios) {
      if (!buscarEj(e.id)) { mal = "Ejercicio desconocido: " + e.id; break; }
      if (!Array.isArray(e.series)) { mal = "Ejercicio sin series en " + s.fecha; break; }
      for (const x of e.series) {
        const m = validarValores(x.peso, x.reps, !!x.hecha);
        if (m) { mal = s.fecha + ": " + m; break; }
        if (x.rpe !== null && x.rpe !== undefined && !RPE_VALIDOS.includes(x.rpe)) { mal = s.fecha + ": RPE no válido."; break; }
      }
      if (mal) break;
    }
    if (!mal && s.cardio !== undefined) {
      if (!Array.isArray(s.cardio)) mal = "Cardio mal guardado en " + s.fecha;
      else for (const c of s.cardio) { if (!cardioValido(c)) { mal = s.fecha + ": " + (errorCardio(c) || "cardio no válido."); break; } }
    }
    if (mal) { err.push(mal); break; }
  }

  if (d.rutina !== null && d.rutina !== undefined) {
    const r = d.rutina;
    const okRutina = Array.isArray(r.dias) && r.dias.length >= 1 && r.dias.length <= 7 && r.dias.every(function (dia) {
      return typeof dia.nombre === "string" && Array.isArray(dia.ejercicios) && dia.ejercicios.every(function (o) {
        return buscarEj(o.id) && entero(o.series, 1, 10) && entero(o.repMin, 1, 50) && entero(o.repMax, o.repMin, 50) && entero(o.descanso, 15, 600);
      });
    });
    comprobar(okRutina, "La rutina tiene datos no válidos.");
    comprobar(Array.isArray(r.calendario) && r.calendario.length === (r.dias || []).length, "El calendario de la rutina no coincide con sus días.");
  }
  comprobar(Array.isArray(d.pesoCorporal) && d.pesoCorporal.every(function (x) { return fecha(x.fecha) && numero(x.kg, 35, 250); }), "Registro de peso corporal no válido.");
  comprobar(d.social && Array.isArray(d.social.posts) && Array.isArray(d.social.amigos) && Array.isArray(d.social.bloqueados) && Array.isArray(d.social.retos), "Datos sociales no válidos.");
  if (d.social && Array.isArray(d.social.posts)) comprobar(d.social.posts.every(function (x) { return typeof x.autorId === "string"; }), "Hay publicaciones sin autor.");
  comprobar(Array.isArray(d.favoritos) && Array.isArray(d.evitados) && Array.isArray(d.ascensos) && Array.isArray(d.denuncias), "Faltan listas internas.");
  comprobar(d.ajustesMaquina === undefined || (typeof d.ajustesMaquina === "object" && !Array.isArray(d.ajustesMaquina) &&
    Object.keys(d.ajustesMaquina).length <= 300 && Object.keys(d.ajustesMaquina).every(function (k) {
      return k.length <= 60 && typeof d.ajustesMaquina[k] === "string" && d.ajustesMaquina[k].length <= 80; })), "Los ajustes de las máquinas no son válidos.");
  comprobar(Array.isArray(d.noDisponibles) && d.noDisponibles.every(function (id) { return buscarEj(id); }), "La lista de máquinas de tu gimnasio no es válida.");
  comprobar(Array.isArray(d.medidas) && d.medidas.every(function (m) {
    return fecha(m.fecha) && CAMPOS_MEDIDAS.every(function (c) { return m[c[0]] === null || numero(m[c[0]], 10, 250); });
  }), "Las medidas corporales no son válidas.");
  return err;
}

// ---------- Exportar e importar (con versión) ----------
// fotos (opcional): las de progreso, [{ fecha, lado, jpg }] con la imagen escrita como texto (base64)
function exportarDatos(fotos) {
  const copia = { formato: "apex-gym", version: VERSION_DATOS, exportado: new Date().toISOString(), datos: estado };
  if (fotos && fotos.length) copia.fotos = fotos;
  return JSON.stringify(copia, null, 1);
}
// Las fotos de una copia que están bien. Las dañadas se quedan fuera, pero la copia sigue valiendo
function fotosSanas(lista) {
  if (!Array.isArray(lista)) return [];
  return lista.filter(function (f) {
    return f && /^\d{4}-\d{2}-\d{2}$/.test(f.fecha) && (f.lado === "frente" || f.lado === "espalda") &&
      typeof f.jpg === "string" && f.jpg.length < 4000000 && /^[A-Za-z0-9+/]+=*$/.test(f.jpg);
  });
}

// Si la copia está tan estropeada que no se puede ni revisar, se avisa en vez de quedarse parada
function validarImport(texto) {
  try { return revisarImport(texto); } catch (e) { return { ok: false, msg: "La copia está dañada y no se puede usar. Tus datos siguen como estaban." }; }
}
function revisarImport(texto) {
  let d, fotos = [];
  try { d = JSON.parse(texto); } catch (e) { return { ok: false, msg: "El texto no es un JSON válido." }; }
  if (d && d.formato === "apex-gym") {
    if (typeof d.version !== "number" || d.version > VERSION_DATOS) return { ok: false, msg: "La copia es de una versión más nueva de la app." };
    fotos = fotosSanas(d.fotos);
    d = d.datos;
  }
  if (!datosValidos(d)) return { ok: false, msg: "Faltan el perfil o el historial de sesiones." };
  d = migrarDatos(JSON.parse(JSON.stringify(d)));
  const errores = validarEsquema(d);
  if (errores.length) return { ok: false, msg: errores[0] + (errores.length > 1 ? " (y " + (errores.length - 1) + (errores.length === 2 ? " problema más)" : " problemas más)") : "") };
  d.activa = null;
  return { ok: true, datos: d, fotos: fotos };
}

// ---------- Gráficas ----------
// ¿Está la fecha en los últimos «dias»? Con desplazar, en los «dias» justo anteriores (0 = todo)
function enPeriodo(fecha, dias, desplazar) {
  if (dias === 0) return !desplazar;
  const desde = fechaTexto(dias * (desplazar ? 2 : 1) - 1);
  const hasta = desplazar ? fechaTexto(dias) : hoy();
  return fecha >= desde && fecha <= hasta;
}
// Días que enseña la gráfica de un ejercicio: los del periodo o, si hay menos de 2, todo su historial
function fechasGrafica(dias, periodo) {
  const dentro = dias.filter(function (f) { return enPeriodo(f, periodo); });
  return dentro.length > 1 ? dentro : dias;
}
// Días en los que superaste todo lo anterior. valores: { "2026-11-27": 10, … } de TODO el historial
// (igualar tu marca no cuenta). En los ejercicios asistidos, menos kilos de ayuda es mejor.
function diasDeRecord(valores, menosEsMejor) {
  const dias = Object.keys(valores).sort(), lista = [];
  let mejor = null;
  for (const f of dias) {
    const v = valores[f];
    if (mejor !== null && (menosEsMejor ? v < mejor : v > mejor)) lista.push(f);
    if (mejor === null || (menosEsMejor ? v < mejor : v > mejor)) mejor = v;
  }
  return lista;
}
// Las series válidas de un ejercicio en un día, ya escritas: "35 kg × 7", "6 reps" (sin peso) o "20 kg de ayuda × 8"
function seriesDelDia(id, fecha) {
  return seriesDe(id).filter(function (s) { return s.fecha === fecha; }).map(function (s) { return textoMarca(id, s.peso, s.reps); });
}
// La mejor serie hecha de un ejercicio en un entreno, por fuerza estimada (cuenta tu peso corporal y resta la ayuda)
function mejorSerieDe(e, fecha) {
  const ej = buscarEj(e.id);
  const fuerza = function (x) { return unaRM(cargaSerie(ej, x.peso, fecha), x.reps); };
  let mejor = null;
  for (const x of e.series) if (serieValida(x) && (!mejor || fuerza(x) > fuerza(mejor) || (fuerza(x) === fuerza(mejor) && x.reps > mejor.reps))) mejor = x;
  return mejor;
}
// Una marca escrita: "35 kg × 7", "6 reps" (sin peso) o "20 kg de ayuda × 8"
function textoMarca(id, peso, reps) {
  if (buscarEj(id).asistido) return kgTexto(peso) + " kg de ayuda × " + reps;
  return textoPesoReps(peso, reps);
}
function textoPesoReps(peso, reps) {
  return peso > 0 ? kgTexto(peso) + " kg × " + reps : reps + (reps === 1 ? " rep" : " reps");
}
// En la tarjeta del día elegido: tu 1RM estimado y qué significa (solo en la pestaña 1RM)
function lineaRm(metrica, valor) {
  if (metrica !== "rm") return "";
  const numero = (Math.round(valor * 10) / 10).toLocaleString(localeApp()) + " " + unidadPeso();
  return '<div class="detalle-rm"><div class="row between"><span>Tu 1RM estimado</span><b class="num">' + numero + '</b></div>' +
    '<p class="muted small">Lo que podrías levantar una sola vez.</p></div>';
}
// Líneas del eje en números redondos (6, 8, 10…), para que cada punto caiga donde toca
function ejeGrafica(min, max) {
  if (max === min) { max += 1; min = Math.max(0, min - 1); }
  const bruto = (max - min) / 3, base = Math.pow(10, Math.floor(Math.log10(bruto)));
  const paso = [1, 2, 5, 10].map(function (k) { return k * base; }).find(function (p) { return p >= bruto; });
  const primero = Math.floor(min / paso + 1e-9), ultimo = Math.ceil(max / paso - 1e-9), marcas = [];
  for (let k = primero; k <= ultimo; k++) marcas.push(Math.round(k * paso * 100) / 100);
  return { min: marcas[0], max: marcas[marcas.length - 1], marcas: marcas };
}

// ---------- Ejercicios y peso corporal ----------

// Elige la palabra en singular o en plural según el número: plural(1, "récord", "récords") → "récord"
// Un paso de los botones − y +, sin perder decimales (5,25 + 0,5 = 5,75) ni pasarse
function pasoNumero(n, paso, minimo, maximo) { return Math.round(Math.min(maximo, Math.max(minimo, n + paso)) * 100) / 100; }
function plural(n, singular, plural) { return n === 1 ? singular : plural; }
// Se guarda dónde está cada uno: crear una rutina los busca miles de veces
let indiceEj = null;
function buscarEj(id) {
  if (!indiceEj || (indiceEj[id] === undefined && indiceEj._n !== EJERCICIOS.length)) {
    indiceEj = Object.create(null);
    for (const e of EJERCICIOS) indiceEj[e.id] = e;
    indiceEj._n = EJERCICIOS.length;
  }
  return id === "_n" ? undefined : indiceEj[id];
}

// ---------- Buscador de ejercicios (Academia y Mi gimnasio) ----------
// Quita tildes y mayúsculas: "Pájaros" y "pajaros" se buscan igual
function normalizar(texto) {
  return String(texto).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
// Palabras que no importan al buscar
const PALABRAS_VACIAS = ["de", "del", "con", "en", "la", "el", "los", "las", "a", "al", "y"];

// ¿El ejercicio encaja con lo que se ha escrito? Tiene que contener todas las palabras importantes,
// en español o en el idioma de la app (por ejemplo "bench press").
function encajaBusqueda(e, texto) {
  const palabras = normalizar(texto).split(/\s+/).filter(function (p) { return p && PALABRAS_VACIAS.indexOf(p) < 0; });
  const nombre = normalizar(e.nombre + " " + tr(e.nombre) + " " + e.id.replace(/-/g, " "));
  return palabras.every(function (p) { return nombre.includes(p); });
}

// El @usuario a partir del nombre: "José María" → "jose.maria" (sin tildes, espacios ni símbolos, máximo 20)
function usuarioDesdeNombre(nombre) {
  return normalizar(nombre).trim().replace(/\s+/g, ".").replace(/[^a-z0-9._]/g, "").slice(0, 20);
}

// La versión de la app sale del nombre de la caché ("apix-gym-2.54.8" → "2.54.8"). Si hay varias, la más nueva
function versionDeCaches(nombres) {
  const versiones = nombres.filter(function (n) { return n.indexOf("apix-gym-") === 0; })
    .map(function (n) { return n.replace("apix-gym-", ""); });
  versiones.sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); });
  return versiones[versiones.length - 1] || "";
}

// Progreso: las 3 cifras del periodo (entrenos, récords y kilos levantados)
// Cuánto ha cambiado una cifra frente al periodo anterior: "+3", "−2" o "igual que antes"
function cambioDeCifra(ahora, antes, periodo) {
  if (periodo === 0) return "en total";
  return ahora === antes ? "igual que antes" : (ahora > antes ? "+" : "−") + Math.abs(ahora - antes);
}
function cifrasPeriodo(ses) {
  let records = 0, kilos = 0;
  for (const s of ses) { records += s.prs.length; kilos += s.volumen || 0; }
  return { entrenos: ses.length, records: records, kilos: kilos };
}

// Mi gimnasio: máquinas y poleas de cada grupo muscular que encajan con lo buscado (sin texto, todas)
function maquinasGimnasio(texto) {
  const grupos = [];
  for (const g in GRUPOS) {
    const lista = EJERCICIOS.filter(function (e) {
      return (e.equipo === "maquina" || e.equipo === "polea") && e.grupo === g && encajaBusqueda(e, texto || "");
    });
    if (lista.length) grupos.push({ grupo: g, ejercicios: lista });
  }
  return grupos;
}

function pesoCorporalActual() {
  const lista = estado.pesoCorporal;
  if (lista.length > 0) {
    let ultimo = lista[0];
    for (const r of lista) if (r.fecha >= ultimo.fecha) ultimo = r;
    return ultimo.kg;
  }
  return estado.perfil.peso || 70;
}

// Peso corporal que tenías en una fecha (el último registro de ese día o anterior)
// Lista de pesos ordenada por fecha. Antes se ordenaba en cada serie y, con años de entrenos,
// Inicio, Rangos y terminar un entreno tardaban varios segundos. Ahora se ordena una vez y se
// reutiliza mientras la lista no cambie (los pesos se añaden al final o se cambia la lista entera).
const pesosCache = { lista: null, largo: -1, ultimo: null, ordenada: [] };
function pesosOrdenados() {
  const lista = estado.pesoCorporal;
  const ultimo = lista[lista.length - 1];
  if (pesosCache.lista !== lista || pesosCache.largo !== lista.length || pesosCache.ultimo !== ultimo) {
    pesosCache.lista = lista;
    pesosCache.largo = lista.length;
    pesosCache.ultimo = ultimo;
    pesosCache.ordenada = lista.slice().sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
  }
  return pesosCache.ordenada;
}
function pesoEn(fecha) {
  if (!fecha) return pesoCorporalActual();
  const lista = pesosOrdenados();
  let peso = lista.length ? lista[0].kg : (estado.perfil.peso || 70);
  for (const r of lista) if (r.fecha <= fecha) peso = r.kg;
  return peso;
}

// =====================================================
// FÓRMULAS DE FUERZA
// =====================================================

const REPS_MAX_FORMULA = 12;

// 1RM estimada (Epley): peso × (1 + reps / 30). Cada rep extra = +3,3 %, máximo 12 reps.
function unaRM(peso, reps) {
  if (reps <= 0) return 0;
  return peso * (1 + Math.min(reps, REPS_MAX_FORMULA) / 30);
}

// Otras fórmulas de 1RM, para mostrar en Progreso (el usuario elige en Ajustes).
// Los rangos siempre usan Epley (unaRM) para que todos se midan igual.
const FORMULAS_1RM = {
  epley: { nombre: "Epley (por defecto)", f: function (p, r) { return p * (1 + r / 30); } },
  brzycki: { nombre: "Brzycki", f: function (p, r) { return p * 36 / (37 - r); } },
  lombardi: { nombre: "Lombardi", f: function (p, r) { return p * Math.pow(r, 0.10); } },
  oconner: { nombre: "O'Conner", f: function (p, r) { return p * (1 + r / 40); } },
  media: { nombre: "Media de las cuatro", f: null }
};
function rm1Mostrado(peso, reps) {
  if (reps <= 0) return 0;
  const r = Math.min(reps, REPS_MAX_FORMULA);
  const clave = (estado && estado.ajustes && FORMULAS_1RM[estado.ajustes.formula1RM]) ? estado.ajustes.formula1RM : "epley";
  if (clave === "media") {
    const ks = ["epley", "brzycki", "lombardi", "oconner"];
    return ks.reduce(function (t, k) { return t + FORMULAS_1RM[k].f(peso, r); }, 0) / ks.length;
  }
  return FORMULAS_1RM[clave].f(peso, r);
}

// Carga que mueves de verdad.
//  - Normal: los kg de la barra o la máquina + la parte de tu peso corporal (si el ejercicio la usa).
//  - Asistido: tu peso corporal MENOS la ayuda de la máquina (más ayuda = menos carga).
function cargaSerie(ejercicio, peso, fecha) {
  if (ejercicio.asistido) return Math.max(0, ejercicio.cuerpo * pesoEn(fecha) - peso);
  return peso + ejercicio.cuerpo * pesoEn(fecha);
}

// ---------- Ajuste por sexo ----------
// Con el mismo peso corporal, la fuerza media de las mujeres es menor, sobre todo en el tren superior.
// Por eso el factor de dificultad se multiplica por estos valores (estimados, versión v1):
//   mujer: tren superior × 0,65 · tren inferior × 0,75
//   prefiero no decirlo: punto intermedio entre ambos
// (v2, dic. 2026: el superior pasó de 0,6 a 0,65, porque con 0,6 las mujeres salían un rango por encima
//  de un hombre del mismo nivel según las tablas de fuerza habituales)
const AJUSTE_SEXO = {
  hombre: { superior: 1, inferior: 1 },
  mujer: { superior: 0.65, inferior: 0.75 },
  nd: { superior: 0.825, inferior: 0.875 }
};
const GRUPOS_INFERIORES = ["cuadriceps", "isquios", "gluteos", "gemelos", "aductores"];

function ajusteSexo(e) {
  const a = AJUSTE_SEXO[estado.perfil.sexo] || AJUSTE_SEXO.nd;
  // El peso muerto y los demás ejercicios de bisagra de cadera se hacen sobre todo con piernas y glúteos:
  // cuentan como tren inferior aunque estén en el grupo «espalda»
  if (e.patron === "Bisagra de cadera") return a.inferior;
  return GRUPOS_INFERIORES.includes(e.grupo) ? a.inferior : a.superior;
}

// Factor de dificultad personalizado: el del ejercicio ajustado a tu sexo
function factorEj(e) { return e.factor * ajusteSexo(e); }

// Referencia corporal alométrica: 75 × (peso / 75) ^ 0,67
function referenciaCorporal(bw) {
  return 75 * Math.pow(bw / 75, 0.67);
}

function serieValida(s) {
  return !!s.hecha && (!s.sospechosa || !!s.confirmada);
}

// Una sesión cuenta solo si tiene al menos una serie válida (un entreno vacío no cuenta para nada)
function sesionValida(s) {
  // Un entreno solo de cardio también cuenta (para la racha y Apix)
  return s.ejercicios.some(function (e) { return e.series.some(serieValida); }) || totalCardio(s).min > 0;
}

function sesionesValidas(hastaFecha) {
  return estado.sesiones.filter(function (s) { return sesionValida(s) && (!hastaFecha || s.fecha <= hastaFecha); });
}

// ---------- Historial ----------

function seriesDe(id) {
  const lista = [];
  for (const s of estado.sesiones) {
    for (const e of s.ejercicios) {
      if (e.id !== id) continue;
      for (const serie of e.series) {
        if (serieValida(serie)) lista.push({ fecha: s.fecha, peso: serie.peso, reps: serie.reps, rpe: serie.rpe });
      }
    }
  }
  return lista;
}

function mejor1RM(id, hastaFecha) {
  const ejercicio = buscarEj(id);
  let mejor = 0;
  for (const s of seriesDe(id)) {
    if (hastaFecha && s.fecha > hastaFecha) continue;
    const v = unaRM(cargaSerie(ejercicio, s.peso, s.fecha), s.reps);
    if (v > mejor) mejor = v;
  }
  return mejor;
}

function mejorSerie(id) {
  const ejercicio = buscarEj(id);
  let mejor = null, valor = 0;
  for (const s of seriesDe(id)) {
    const v = unaRM(cargaSerie(ejercicio, s.peso, s.fecha), s.reps);
    if (v > valor) { valor = v; mejor = s; }
  }
  return mejor;
}

function sesionesCon(id, hastaFecha) {
  let n = 0;
  for (const s of estado.sesiones) {
    if (hastaFecha && s.fecha > hastaFecha) continue;
    if (s.ejercicios.some(function (e) { return e.id === id && e.series.some(serieValida); })) n++;
  }
  return n;
}

// Lo que hiciste la última vez en esa misma serie (null si no hay). Las descendentes y las de descanso-pausa
// no tienen previa y no descolocan a las demás.
function seriePrevia(e, i) {
  if (e.series[i].tipo) return null;
  const ultima = ultimaVez(e.id);
  const puesto = e.series.slice(0, i).filter(function (x) { return !x.tipo; }).length;
  return (ultima && ultima.series[puesto]) || null;
}

// Peso de la serie descendente: un 20 % menos de carga, y siempre más fácil que la anterior.
// En los asistidos los kilos son ayuda, así que se pone más. Sin peso no se puede bajar (null).
function pesoDescendente(ej, peso) {
  if (ej.asistido) {
    const paso = incrementoDe(ej), mio = ej.cuerpo * pesoCorporalActual();
    const ayuda = Math.max(peso + paso, Math.round((mio - (mio - peso) * 0.8) / paso) * paso);
    return ayuda < pesoCorporalActual() ? ayuda : null;
  }
  if (!(peso > 0)) return null;
  const paso = pasoPeso(ej);
  let nuevo = Math.round(peso * 0.8 / paso) * paso;
  if (nuevo >= peso) nuevo = peso - paso;                       // con poco peso, el redondeo lo dejaba igual
  return nuevo > 0 ? nuevo : Math.round(peso) / 2;             // menos de un paso: la mitad
}

// Última sesión con ese ejercicio: series válidas e indicaciones (molestias, cambio de máquina)
function ultimaVez(id, saltar) {
  let encontradas = 0;
  for (let i = estado.sesiones.length - 1; i >= 0; i--) {
    const s = estado.sesiones[i];
    const iguales = s.ejercicios.filter(function (x) { return x.id === id; });      // puede estar dos veces en el entreno
    const e = iguales[0];
    const todas = iguales.reduce(function (t, x) { return t.concat(x.series.filter(serieValida)); }, []);
    if (todas.length) {
      const normales = todas.filter(function (x) { return !x.tipo; });   // sin descendentes ni descanso-pausa: son extra y tienen menos reps
      if (encontradas === (saltar || 0)) return { fecha: s.fecha, series: normales.length ? normales : todas, todas: todas, molestias: iguales.some(function (x) { return x.molestias; }), cambio: iguales.some(function (x) { return x.cambio; }) };
      encontradas++;
    }
  }
  return null;
}

function ejerciciosHechos() {
  const lista = [];
  for (const s of estado.sesiones) for (const e of s.ejercicios) {
    if (!lista.includes(e.id) && e.series.some(serieValida)) lista.push(e.id);
  }
  return lista;
}

// ---------- Racha (en semanas, solo sesiones válidas) ----------

function minimoSemanal() { return Math.min(2, estado.perfil.dias || 2); }

// Días distintos en los que entrenaste cada semana: { "2026-12-28": 3 }. Dos entrenos el mismo día cuentan como uno
function diasPorSemana(sesiones) {
  const mapa = {}, vistos = {};
  for (const s of sesiones || sesionesValidas()) {
    if (vistos[s.fecha]) continue;
    vistos[s.fecha] = true;
    const l = lunesDe(s.fecha);
    mapa[l] = (mapa[l] || 0) + 1;
  }
  return mapa;
}
// ¿Caben en lo que queda de semana los días que te faltan? (dia: 0 = lunes … 6 = domingo; hoy cuenta si no has entrenado)
function llegasAlMinimo(faltan, dia, entrenadoHoy) { return faltan <= 6 - dia + (entrenadoHoy ? 0 : 1); }
function rachaPosible() {
  const hoyF = hoy();
  const faltan = minimoSemanal() - (diasPorSemana()[lunesDe(hoyF)] || 0);
  return llegasAlMinimo(faltan, diasEntre(lunesDe(hoyF), hoyF), sesionesValidas().some(function (s) { return s.fecha === hoyF; }));
}

function rachaSemanas() {
  const mapa = diasPorSemana();
  let lunes = lunesDe(hoy());
  let racha = (mapa[lunes] || 0) >= minimoSemanal() ? 1 : 0;
  while (true) {
    lunes = sumarDias(lunes, -7);
    if ((mapa[lunes] || 0) >= minimoSemanal()) racha++;
    else break;
  }
  return racha;
}

// Días que llevas en racha: desde el primer entreno de la racha actual hasta hoy (contando los de descanso)
function diasDeRacha() {
  const semanas = rachaSemanas();
  if (!semanas) return 0;
  const mapa = diasPorSemana();
  const actual = lunesDe(hoy());
  const cuentaEsta = (mapa[actual] || 0) >= minimoSemanal();
  const inicio = sumarDias(actual, -7 * (cuentaEsta ? semanas - 1 : semanas));     // lunes de la primera semana de la racha
  const primera = sesionesValidas().find(function (s) { return s.fecha >= inicio; });
  return primera ? diasEntre(primera.fecha, hoy()) + 1 : 0;
}

// Color de la llama según los días de racha. Cada color empieza al llegar a sus días.
const LLAMAS = [
  { dias: 0, clase: "", nombre: "naranja", color: "#FF8A3D" },
  { dias: 30, clase: "llama-roja", nombre: "roja", color: "#F0443A" },
  { dias: 100, clase: "llama-azul", nombre: "azul", color: "#3D8BFF" },
  { dias: 300, clase: "llama-morada", nombre: "morada", color: "#A66BFF" },
  { dias: 500, clase: "llama-dorada", nombre: "dorada", color: "#E5B000" }
];
// La llama que te toca con esos días (la última cuyo mínimo ya has alcanzado)
function llamaDeRacha(dias) {
  let llama = LLAMAS[0];
  LLAMAS.forEach(function (l) { if (dias >= l.dias) llama = l; });
  return llama;
}
// La siguiente llama que puedes conseguir (o null si ya tienes la última)
function siguienteLlama(dias) {
  return LLAMAS.find(function (l) { return l.dias > dias; }) || null;
}

// =====================================================
// CONTROL DE CALIDAD DE LOS DATOS
// =====================================================

// Comprobación básica de los valores de una serie. La usan TODOS los caminos:
// registrar en el entreno, corregir un entreno guardado e importar una copia.
// Una serie hecha necesita al menos 1 repetición; una pendiente puede tener 0.
function validarValores(peso, reps, hecha) {
  if (typeof peso !== "number" || isNaN(peso) || peso < 0 || peso > 400) return "El peso debe estar entre 0 y 400 kg.";
  if (typeof reps !== "number" || isNaN(reps) || !Number.isInteger(reps)) return "Las repeticiones deben ser un número entero.";
  if (hecha && (reps < 1 || reps > 50)) return "Una serie hecha debe tener entre 1 y 50 repeticiones.";
  if (!hecha && (reps < 0 || reps > 50)) return "Las repeticiones deben estar entre 0 y 50.";
  return "";
}

// Comprobación completa de una serie que se va a marcar como hecha (valores + datos raros)
function validarSerie(id, peso, reps, objetivo) {
  const e = buscarEj(id);
  const basico = validarValores(peso, reps, true);
  if (basico) return { nivel: "error", msg: basico };
  if (e.asistido) {
    // La ayuda no puede ser igual o mayor que tu peso: el ejercicio no costaría nada
    if (peso >= pesoCorporalActual()) return { nivel: "error", msg: "La ayuda (" + kgTexto(peso) + " kg) no puede ser igual o mayor que tu peso corporal." };
    let ayudaMinima = null;
    for (const s of seriesDe(id)) ayudaMinima = ayudaMinima === null ? s.peso : Math.min(ayudaMinima, s.peso);
    if (ayudaMinima !== null && ayudaMinima - peso >= 15) return { nivel: "aviso", msg: "Es " + kgTexto(ayudaMinima - peso) + " kg menos de ayuda que tu mínimo (" + kgTexto(ayudaMinima) + " kg)." };
    return { nivel: "ok", msg: "" };
  }

  let maximo = 0;
  for (const s of seriesDe(id)) maximo = Math.max(maximo, s.peso);

  if (maximo > 0 && peso > 0) {
    const enLibras = maximo * 2.2;
    if (!usaLibras() && Math.abs(peso - enLibras) / enLibras < 0.06 && peso - maximo >= 10) {
      return { nivel: "aviso", msg: "¿Lo has escrito en libras? " + kgTexto(peso) + " lb son " + String(Math.round(peso / 2.2 * 2) / 2).replace(".", ",") + " kg." };
    }
    if (peso > maximo * 1.3 && peso - maximo >= 10) {
      return { nivel: "aviso", msg: "Es un " + Math.round((peso / maximo - 1) * 100) + " % más que tu máximo (" + kgTexto(maximo) + " kg)." };
    }
  }
  if (maximo === 0 && e.equipo !== "corporal") {
    if (peso > factorEj(e) * pesoCorporalActual() * 1.6) return { nivel: "aviso", msg: "Es un peso muy alto para tu peso corporal en este ejercicio." };
  }
  if (objetivo && reps > objetivo.repMax * 2 && reps > 20) {
    return { nivel: "aviso", msg: "Son muchas más repeticiones de las previstas (" + objetivo.repMax + ")." };
  }
  return { nivel: "ok", msg: "" };
}

// =====================================================
// RANGOS 2.0
// =====================================================
// 1. Puntos de una serie = 75 × 1RM ÷ (factor × referencia corporal del día), máximo 100.
// 2. Rendimiento representativo de un ejercicio = media de tus 3 mejores sesiones
//    dentro de las 12 semanas anteriores a tu último registro (no un único día).
// 3. Tope por fiabilidad: 1 sesión → Plata, 2-3 → Platino, 4-5 → Diamante, 6+ → sin tope.
// 4. Grupo = media ponderada (compuestos ×2). Con un solo ejercicio distinto, máximo Diamante.
// 5. Global = media de los 8 músculos principales; los que no tienen datos cuentan 0.
//    Tope por sesiones válidas: menos de 5 → Plata, menos de 15 → Esmeralda.

const GRUPOS_PRINCIPALES = ["pecho", "espalda", "hombros", "biceps", "triceps", "cuadriceps", "isquios", "gluteos"];
const VENTANA_DIAS = 84;          // 12 semanas
const MEJORES_SESIONES = 3;

function redondear1(n) { return Math.round(n * 10) / 10; }

function rangoDePuntos(p) {
  let i = 0;
  for (let k = 0; k < RANGOS.length; k++) if (p >= RANGOS[k].min) i = k;
  return i;
}

// Escala de los rangos (versión 3, más exigente). Con 54, un chico de 80 kg necesita en press de banca
// un máximo de unos 65 kg para Oro, 120 kg para Diamante y 160 kg para Apex, como en las tablas de fuerza habituales.
// (Hasta la versión 2 era 75 y los rangos altos se conseguían demasiado pronto.)
const ESCALA_RANGOS = 54;
function puntosSerie(e, peso, reps, fecha) {
  const rm = unaRM(cargaSerie(e, peso, fecha), reps);
  return Math.min(100, ESCALA_RANGOS * rm / (factorEj(e) * referenciaCorporal(pesoEn(fecha))));
}

function topePorSesiones(n) {
  if (n >= 6) return 100;
  if (n >= 4) return 77;
  if (n >= 2) return 57;
  return 35;
}

function sesionesParaDesbloquear(n) {
  if (n < 2) return 2 - n;
  if (n < 4) return 4 - n;
  if (n < 6) return 6 - n;
  return 0;
}

// Mejor puntuación de cada sesión para un ejercicio: [{ fecha, puntos }]
function puntosPorSesion(id, hastaFecha, desdeFecha) {
  const e = buscarEj(id);
  const lista = [];
  for (const s of estado.sesiones) {
    if ((hastaFecha && s.fecha > hastaFecha) || (desdeFecha && s.fecha < desdeFecha)) continue;
    let mejor = null;
    for (const x of s.ejercicios) {
      if (x.id !== id) continue;
      for (const serie of x.series) {
        if (!serieValida(serie)) continue;
        const p = puntosSerie(e, serie.peso, serie.reps, s.fecha);
        if (mejor === null || p > mejor) mejor = p;
      }
    }
    if (mejor !== null) lista.push({ fecha: s.fecha, puntos: mejor });
  }
  return lista;
}

// Rendimiento representativo (sin tope): media de las 3 mejores sesiones en la ventana
function rendimientoEjercicio(id, hastaFecha) {
  // Primero se busca el último día (rápido) y solo se calculan los puntos de las semanas que cuentan:
  // con años de entrenos, calcular todos hacía ir lenta la pantalla de Inicio
  let ultima = "";
  for (const s of estado.sesiones) {
    if (s.fecha <= ultima || (hastaFecha && s.fecha > hastaFecha)) continue;
    if (s.ejercicios.some(function (x) { return x.id === id && x.series.some(serieValida); })) ultima = s.fecha;
  }
  if (!ultima) return null;
  const enVentana = puntosPorSesion(id, hastaFecha, sumarDias(ultima, -VENTANA_DIAS)).map(function (x) { return x.puntos; });
  enVentana.sort(function (a, b) { return b - a; });
  const mejores = enVentana.slice(0, MEJORES_SESIONES);
  return mejores.reduce(function (a, b) { return a + b; }, 0) / mejores.length;
}

function puntosEjercicio(id, hastaFecha) {
  const p = rendimientoEjercicio(id, hastaFecha);
  if (p === null) return null;
  return redondear1(Math.min(p, topePorSesiones(sesionesCon(id, hastaFecha))));
}

function ejerciciosDeGrupo(grupo, hastaFecha) {
  return ejerciciosHechos().filter(function (id) { return buscarEj(id).grupo === grupo && puntosEjercicio(id, hastaFecha) !== null; });
}

function puntosGrupo(grupo, hastaFecha) {
  const ids = ejerciciosDeGrupo(grupo, hastaFecha);
  if (ids.length === 0) return null;
  let suma = 0, pesos = 0;
  for (const id of ids) {
    const w = buscarEj(id).compuesto ? 2 : 1;
    suma += puntosEjercicio(id, hastaFecha) * w; pesos += w;
  }
  let p = suma / pesos;
  if (ids.length < 2) p = Math.min(p, 77);    // con un solo ejercicio, el dato es menos fiable
  return redondear1(p);
}

// Fiabilidad de un grupo según las sesiones válidas que lo incluyen
function fiabilidadGrupo(grupo) {
  let n = 0;
  for (const s of sesionesValidas()) {
    if (s.ejercicios.some(function (e) { return buscarEj(e.id).grupo === grupo && e.series.some(serieValida); })) n++;
  }
  if (n >= 10) return { nivel: "alta", sesiones: n };
  if (n >= 4) return { nivel: "media", sesiones: n };
  return { nivel: "baja", sesiones: n };
}

function coberturaMuscular(hastaFecha) {
  return GRUPOS_PRINCIPALES.filter(function (g) { return puntosGrupo(g, hastaFecha) !== null; }).length;
}

function puntosGlobal(hastaFecha) {
  if (coberturaMuscular(hastaFecha) === 0) return null;
  let suma = 0;
  for (const g of GRUPOS_PRINCIPALES) {
    const p = puntosGrupo(g, hastaFecha);
    suma += p === null ? 0 : p;               // sin datos = 0: el global mide el cuerpo completo
  }
  let total = suma / GRUPOS_PRINCIPALES.length;
  const n = sesionesValidas(hastaFecha).length;  // mismo criterio de sesión en todo el sistema
  if (n < 5) total = Math.min(total, 35);
  else if (n < 15) total = Math.min(total, 67);
  return redondear1(total);
}

function progresoRango(p) {
  const i = rangoDePuntos(p);
  if (i === RANGOS.length - 1) return 100;
  return Math.round((p - RANGOS[i].min) / (RANGOS[i + 1].min - RANGOS[i].min) * 100);
}

function rmParaPuntos(id, puntos) {
  const e = buscarEj(id);
  return puntos / ESCALA_RANGOS * factorEj(e) * referenciaCorporal(pesoCorporalActual());
}

function pesoParaRM(id, rm, reps) {
  const e = buscarEj(id);
  const carga = rm / (1 + Math.min(reps, REPS_MAX_FORMULA) / 30);
  if (e.asistido) return Math.max(0, e.cuerpo * pesoCorporalActual() - carga);   // ayuda necesaria
  return Math.max(0, carga - e.cuerpo * pesoCorporalActual());
}

// El peso de verdad para esa fuerza: redondeado a lo que hay en el gimnasio y siempre hacia el lado que cuesta más,
// para que al hacerlo llegue seguro (en los asistidos, menos ayuda)
function pesoParaAscender(id, rm, reps) {
  const e = buscarEj(id), libras = usaLibras();
  const exacto = pesoVista(pesoParaRM(id, rm, reps)), paso = libras ? 5 : incrementoDe(e);
  const pasos = e.asistido ? Math.floor(exacto / paso + 1e-6) : Math.ceil(exacto / paso - 1e-6);
  return Math.round(pesoDesdeVista(pasos * paso) * 1000) / 1000;
}
// "25 kg de ayuda × 8", "5 kg de lastre × 8", "40 kg × 8", "8 reps"
function textoAscenso(id, peso, reps) {
  const e = buscarEj(id);
  return peso > 0 && !e.asistido && e.cuerpo ? kgTexto(peso) + " kg de lastre × " + reps : textoMarca(id, peso, reps);
}

// Ascenso más cercano. Como el rendimiento es la media de 3 sesiones,
// se indica el peso que tendrías que repetir en tus próximas sesiones.
function proximoAscenso() {
  let mejor = null;
  for (const id of ejerciciosHechos()) {
    const e = buscarEj(id);
    if (e.grupo === "abdominales" || !e.compuesto) continue;   // solo ejercicios básicos: en abdomen y accesorios los rangos no son fiables
    const p = puntosEjercicio(id);
    const i = rangoDePuntos(p);
    if (i >= RANGOS.length - 1) continue;
    const sig = RANGOS[i + 1];
    if (sig.min > topePorSesiones(sesionesCon(id))) continue;
    const falta = (sig.min - p) / Math.max(p, 1);
    if (mejor === null || falta < mejor.falta) {
      const reps = buscarEj(id).reps[0] + 2;
      mejor = { id: id, rango: i + 1, falta: falta, reps: reps, peso: pesoParaAscender(id, rmParaPuntos(id, sig.min), reps) };
    }
  }
  return mejor;
}

function fotoRangos() {
  const foto = { global: null, grupos: {}, ej: {} };
  const g = puntosGlobal();
  if (g !== null) foto.global = rangoDePuntos(g);
  for (const grupo in GRUPOS) {
    const p = puntosGrupo(grupo);
    if (p !== null) foto.grupos[grupo] = rangoDePuntos(p);
  }
  for (const id of ejerciciosHechos()) foto.ej[id] = rangoDePuntos(puntosEjercicio(id));
  return foto;
}

function compararRangos(antes, despues) {
  const lista = [];
  if (despues.global !== null && (antes.global === null || despues.global > antes.global)) {
    lista.push({ tipo: "global", nombre: "Rango global", rango: despues.global, antes: antes.global });
  }
  for (const g in despues.grupos) {
    if (antes.grupos[g] !== undefined && despues.grupos[g] > antes.grupos[g]) lista.push({ tipo: "grupo", nombre: GRUPOS[g], rango: despues.grupos[g], antes: antes.grupos[g], grupo: g });
  }
  for (const id in despues.ej) {
    if (antes.ej[id] !== undefined && despues.ej[id] > antes.ej[id]) lista.push({ tipo: "ejercicio", nombre: buscarEj(id).nombre, rango: despues.ej[id] });
  }
  return lista;
}

// =====================================================
// GENERADOR DE RUTINAS 2.0
// =====================================================
// Paso 1: elige ejercicios con una puntuación (no depende del orden de la biblioteca).
// Paso 2: comprueba la rutina COMPLETA (duración, volumen, recuperación).
// Paso 3: repara lo que no cumple y repite; lo que no se pueda arreglar se informa.

const PLANTILLAS = {
  completo: ["cuadriceps", "pecho", "espalda", "isquios", "hombros", "triceps", "biceps", "gluteos"],
  torso: ["pecho", "espalda", "hombros", "biceps", "triceps", "pecho", "espalda", "hombros"],
  pierna: ["cuadriceps", "isquios", "gluteos", "cuadriceps", "gemelos", "abdominales", "isquios"],
  empuje: ["pecho", "hombros", "triceps", "pecho", "hombros", "triceps", "pecho"],
  tiron: ["espalda", "espalda", "biceps", "hombros", "biceps", "espalda", "antebrazos"],
  superior: ["pecho", "espalda", "hombros", "biceps", "triceps", "espalda", "pecho"],
  inferior: ["cuadriceps", "isquios", "gluteos", "gemelos", "abdominales", "cuadriceps", "isquios"]
};

const NOMBRES_DIA = {
  completo: "Cuerpo completo", torso: "Torso", pierna: "Pierna", empuje: "Empuje", tiron: "Tirón",
  superior: "Tren superior", inferior: "Tren inferior"
};

const TIPOS_RUTINA = { auto: "Automático según días", completo: "Cuerpo completo", "torso-pierna": "Torso y pierna", ppl: "Empuje, tirón y pierna", grupos: "Por grupos musculares" };

function tipoReal(tipo, dias) {
  if (tipo !== "auto") return tipo;
  if (dias <= 3) return "completo";
  if (dias === 4) return "torso-pierna";
  return "ppl";
}

function repartoDias(tipo, dias) {
  tipo = tipoReal(tipo, dias);
  const lista = [];
  for (let i = 0; i < dias; i++) {
    if (tipo === "completo") lista.push("completo");
    if (tipo === "torso-pierna") lista.push(i % 2 === 0 ? "torso" : "pierna");
    // Con 5 días: empuje, tirón, pierna, tren superior y tren inferior (dos días de pierna)
    if (tipo === "ppl") lista.push(dias === 5 ? ["empuje", "tiron", "pierna", "superior", "inferior"][i] : ["empuje", "tiron", "pierna"][i % 3]);
    if (tipo === "grupos") lista.push(["empuje", "tiron", "pierna", "superior", "inferior", "completo"][i % 6]);
  }
  return lista;
}

function parametros(objetivo, nivel, compuesto) {
  let series = nivel === "avanzado" ? 4 : 3;
  let reps = [8, 12], descanso = 90;
  if (objetivo === "fuerza") {
    reps = compuesto ? [4, 6] : [6, 10];
    descanso = compuesto ? 180 : 120;
    if (compuesto && nivel !== "principiante") series = 4;
  }
  if (objetivo === "masa") { reps = compuesto ? [6, 10] : [10, 15]; descanso = compuesto ? 120 : 90; }
  if (objetivo === "condicion") { reps = [12, 15]; descanso = 60; }
  if (objetivo === "activo") { reps = [10, 15]; descanso = 75; series = Math.min(series, 3); }
  return { series: series, repMin: reps[0], repMax: reps[1], descanso: descanso };
}

function objetivoVolumen(objetivo, nivel) {
  const base = { principiante: 8, intermedio: 12, avanzado: 16 }[nivel] || 10;
  const factor = { masa: 1, fuerza: 0.8, condicion: 0.6, activo: 0.5 }[objetivo] || 1;
  return Math.round(base * factor);
}

// Con pocas series ya se progresa: por debajo de este mínimo es cuando se queda corto (meta-análisis de Pelland, 2025: 4 series a la semana es lo mínimo que se nota y 5-10 lo que más compensa)
function minimoVolumen(objetivo, nivel) { return Math.min(5, objetivoVolumen(objetivo, nivel) * 0.7); }
// De más: bastante por encima de lo recomendado, y nunca antes de 12
function maximoVolumen(objetivo, nivel) { return Math.max(12, objetivoVolumen(objetivo, nivel) * 1.4); }

// Duración estimada de un día (minutos):
// 45 s de trabajo por serie + descanso + 1,5 min de cambio entre ejercicios
// + 5 min de calentamiento + 3 min de aproximación por compuesto (máximo 2).
// "factor" corrige la estimación con lo que tardas de verdad (ver factorDuracion).
function duracionDia(dia, factor) {
  let seg = 0, compuestos = 0;
  for (const o of dia.ejercicios) {
    seg += o.series * (45 + o.descanso) + 90;
    if (buscarEj(o.id).compuesto) compuestos++;
  }
  return Math.round((Math.round(seg / 60) + 5 + Math.min(compuestos, 2) * 3) * (factor || 1));
}

// Cuánto tardas realmente comparado con la estimación (mediana de tus sesiones de rutina).
// Necesita 3 sesiones; se limita entre 0,7 y 1,5 para evitar valores absurdos.
function factorDuracion() {
  if (!estado || !estado.rutina) return 1;
  const ratios = [];
  for (const s of sesionesValidas()) {
    if (s.diaIndex === null || s.diaIndex === undefined) continue;
    const dia = estado.rutina.dias[s.diaIndex];
    if (!dia || dia.nombre !== s.diaNombre || dia.ejercicios.length === 0) continue;
    if (s.duracion >= 180) continue;              // entrenos que se quedaron abiertos
    ratios.push(s.duracion / duracionDia(dia, 1));
  }
  if (ratios.length < 3) return 1;
  ratios.sort(function (a, b) { return a - b; });
  const mediana = ratios[Math.floor(ratios.length / 2)];
  return Math.round(Math.min(1.5, Math.max(0.7, mediana)) * 100) / 100;
}

// Carga de un músculo en un día: series directas × 1 + series en las que trabaja como secundario × 0,5
function cargaDia(dia, grupo) {
  let carga = 0;
  for (const o of dia.ejercicios) {
    const e = buscarEj(o.id);
    if (e.grupo === grupo) carga += o.series;
    else if (e.sec.includes(grupo)) carga += o.series * 0.5;
  }
  return carga;
}

// Series semanales por músculo (misma métrica que cargaDia, sumada en la semana)
function volumenSemanal(rutina) {
  const v = {};
  for (const g in GRUPOS) v[g] = 0;
  for (const d of rutina.dias) for (const g in GRUPOS) v[g] += cargaDia(d, g);
  return v;
}

// Días de descanso entre un día de la rutina y el siguiente, según el calendario semanal
function diasHastaSiguiente(calendario, i) {
  const n = calendario.length;
  if (n === 1) return 7;
  const hueco = (calendario[(i + 1) % n] - calendario[i] + 7) % 7;
  return hueco === 0 ? 7 : hueco;
}

// Los de siempre: los que se encuentran y se aprenden fácil. Los raros solo salen si no hay otro
const CONOCIDOS = ("press-banca press-inclinado-mancuernas press-maquina press-plano-mancuernas aperturas-polea contractora flexiones fondos " +
  "jalon remo-barra dominadas remo-polea remo-mancuerna remo-maquina remo-pecho-apoyado dominadas-asistidas remo-invertido jalon-neutro-ancho " +
  "press-militar press-hombro-mancuernas press-hombro-maquina elevaciones-laterales elevaciones-polea face-pull pajaros-maquina pajaros-mancuernas " +
  "curl-barra curl-mancuernas curl-martillo curl-polea curl-inclinado curl-predicador extension-polea extension-cuerda press-frances extension-nuca flexiones-cerradas " +
  "sentadilla prensa extension-cuadriceps sentadilla-bulgara hack zancadas sentadilla-goblet sentadilla-multipower sentadilla-corporal zancada-corporal " +
  "peso-muerto-rumano peso-muerto-rumano-mancuernas curl-femoral-tumbado curl-femoral-sentado hip-thrust hip-thrust-maquina abductores patada-gluteo puente-gluteo-suelo " +
  "gemelos-maquina gemelo-sentado gemelos-mancuerna crunch-maquina crunch-polea crunch elevacion-piernas").split(" ");
// Puntuación de un candidato: es la que decide, no el orden de la lista
function puntuarCandidato(e, ctx) {
  let p = 0;
  if (estado) p += Math.min(sesionesCon(e.id), 6) * 2.5;      // ejercicios que ya haces (sin llegar a repetir el mismo toda la semana)
  const puesto = CONOCIDOS.indexOf(e.id);
  if (puesto >= 0) p += 14 - puesto / CONOCIDOS.length;       // a igualdad, el más conocido de la lista
  // Variar el movimiento: si ya hay un jalón en la semana, mejor un remo
  for (const id in ctx.usosSemana) { const x = buscarEj(id); if (ctx.usosSemana[id] && x.grupo === e.grupo && x.patron === e.patron) p -= 5 * ctx.usosSemana[id]; }
  // Empezar el grupo con un compuesto. En hombros e isquios, solo una vez por semana: los otros días, elevaciones o curl femoral
  const yaBasico = (e.grupo === "hombros" || e.grupo === "isquios") && Object.keys(ctx.usosSemana).some(function (id) { const x = buscarEj(id); return x.grupo === e.grupo && x.compuesto; });
  if (ctx.primeraVez && e.compuesto && !yaBasico) p += 25;
  if (e.compuesto && (e.grupo === "triceps" || e.grupo === "biceps")) p -= 30;   // en brazos, mejor aislamiento: los compuestos (press cerrado, fondos) suman volumen extra a pecho y hombro
  if (!ctx.primeraVez && !e.compuesto && e.grupo !== "espalda") p += 10;   // la segunda vez, mejor aislamiento (en espalda no: serían encogimientos)
  p -= (ctx.usosSemana[e.id] || 0) * 12;                      // variedad entre días
  if (e.nivel === ctx.nivelIdeal) p += 4;
  if (e.equipo !== "corporal") p += 3;                       // con carga externa se progresa en pasos más pequeños
  return p;
}

// Un día de tirón no lleva ejercicios de empuje y al revés (por ejemplo, el hombro del día de tirón es posterior)
function encajaEnDia(e, tipoDia) {
  if (tipoDia === "tiron" && e.patron.indexOf("Empuje") === 0) return false;
  if (tipoDia === "empuje" && e.patron.indexOf("Tirón") === 0) return false;
  // El peso muerto carga mucho pierna y espalda baja: en días de torso se evita para no restar recuperación a la pierna
  if ((tipoDia === "torso" || tipoDia === "superior" || tipoDia === "empuje") && e.patron === "Bisagra de cadera") return false;
  return true;
}

// "sentadilla, jalon y prensa" → ["sentadilla", "jalon", "prensa"] (sin tildes ni mayúsculas)
function palabrasEvitar(texto) {
  return normalizar(texto || "").split(/[,;\n/]| y | e | o /).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 2; });
}
function elegirEjercicio(grupo, op, ctx) {
  const evitar = palabrasEvitar(op.evitar);
  const nivelMax = op.nivel === "principiante" ? 2 : 3;
  // No se proponen ejercicios que no puedes hacer ni máquinas que no hay en tu gimnasio
  const noPuede = estado ? (estado.evitados || []).concat(estado.noDisponibles || []) : [];
  const candidatos = EJERCICIOS.filter(function (e) {
    return e.grupo === grupo && op.equipo.includes(e.equipo) && !ctx.usadosDia.includes(e.id) && !noPuede.includes(e.id) &&
      e.nivel <= nivelMax && !evitar.some(function (x) { return normalizar(e.nombre).includes(x); }) && encajaEnDia(e, ctx.tipoDia);
  });
  if (candidatos.length === 0) return null;
  candidatos.sort(function (a, b) {
    const d = puntuarCandidato(b, ctx) - puntuarCandidato(a, ctx);
    return d !== 0 ? d : (a.id < b.id ? -1 : 1);              // desempate fijo por identificador
  });
  return candidatos[0];
}

function ejercicioParaRutina(e, op) {
  const p = parametros(op.objetivo, op.nivel, e.compuesto);
  // Sin pesas no se puede subir el peso: si el ejercicio pide más repeticiones (sentadilla sin peso: 15-25), se usan las suyas
  if (e.equipo === "corporal" && e.reps[0] > p.repMax) { p.repMin = e.reps[0]; p.repMax = e.reps[1]; }
  return { id: e.id, series: p.series, repMin: p.repMin, repMax: p.repMax, descanso: p.descanso };
}
function generarRutina(op) {
  const reparto = repartoDias(op.tipo, op.dias);
  const porDia = { 30: 4, 45: 5, 60: 6, 90: 7 }[op.duracion] || 5;
  const usosSemana = {};
  const nivelIdeal = op.nivel === "principiante" ? 1 : 2;

  const dias = reparto.map(function (tipoDia, numDia) {
    let grupos = PLANTILLAS[tipoDia].slice();
    if (op.prioridad && (grupos.includes(op.prioridad) || tipoDia === "completo")) grupos.splice(1, 0, op.prioridad);
    grupos = grupos.slice(0, porDia);
    const usadosDia = [];
    const ejercicios = [];
    grupos.forEach(function (grupo, posicion) {
      const ctx = { primeraVez: !grupos.slice(0, posicion).includes(grupo), usosSemana: usosSemana, usadosDia: usadosDia, nivelIdeal: nivelIdeal, tipoDia: tipoDia };
      const e = elegirEjercicio(grupo, op, ctx);
      if (!e) return;
      usadosDia.push(e.id);
      usosSemana[e.id] = (usosSemana[e.id] || 0) + 1;
      ejercicios.push(ejercicioParaRutina(e, op));
    });
    return { nombre: "Día " + (numDia + 1) + " · " + NOMBRES_DIA[tipoDia], tipo: tipoDia, ejercicios: ejercicios };
  });

  const rutina = { nombre: "Rutina " + TIPOS_RUTINA[tipoReal(op.tipo, op.dias)], dias: dias, creada: hoy(),
    objetivo: op.objetivo, nivel: op.nivel, duracion: op.duracion, diasSemana: op.dias,
    calendario: Array.isArray(op.calendario) && op.calendario.length === op.dias ? op.calendario.slice().sort() : calendarioPorDefecto(op.dias),
    factorDuracion: factorDuracion() };
  repararRutina(rutina, op);
  equilibrarRutina(rutina, op, nivelIdeal);
  rutina.problemas = validarRutina(rutina);
  return rutina;
}

// Comprueba la rutina completa. Devuelve una lista de problemas { tipo, grupo, dia, msg }.
// La recuperación usa el calendario semanal real: solo hay conflicto si dos días de entreno
// van seguidos (menos de 48 h) y el mismo músculo tiene carga alta (4 o más, contando secundarios) en ambos.
const CARGA_FUERTE = 4;

// ideal: al crearla se intenta llegar a lo recomendado, no solo al mínimo
function validarRutina(r, ideal) {
  const problemas = [];
  const objetivo = objetivoVolumen(r.objetivo, r.nivel), maximo = maximoVolumen(r.objetivo, r.nivel);
  const minimo = ideal ? objetivo * 0.7 : minimoVolumen(r.objetivo, r.nivel);
  const factor = r.factorDuracion || 1;
  r.dias.forEach(function (d, i) {
    if (d.ejercicios.length === 0) problemas.push({ tipo: "vacio", dia: i, msg: d.nombre + " no tiene ejercicios." });
    else if (duracionDia(d, factor) > r.duracion) problemas.push({ tipo: "duracion", dia: i, msg: d.nombre + " dura unos " + duracionDia(d, factor) + " min (tienes " + r.duracion + ")." });
  });
  const v = volumenSemanal(r);
  // La rutina de postura trabaja a propósito solo espalda, hombro de atrás, glúteo y abdomen: no se avisa del reparto
  for (const g of (r.famosa === "postura" ? [] : GRUPOS_PRINCIPALES)) {
    if (v[g] < minimo) problemas.push({ tipo: "volumen-bajo", grupo: g, msg: GRUPOS[g] + ": " + v[g] + " series por semana. Son pocas: lo recomendado son unas " + objetivo + "." });
    if (v[g] > maximo) problemas.push({ tipo: "volumen-alto", grupo: g, msg: GRUPOS[g] + ": " + v[g] + " series por semana. Son demasiadas: lo recomendado son unas " + objetivo + "." });
  }
  const cal = Array.isArray(r.calendario) && r.calendario.length === r.dias.length ? r.calendario : calendarioPorDefecto(r.dias.length);
  for (let i = 0; i < r.dias.length; i++) {
    if (r.dias.length < 2 || diasHastaSiguiente(cal, i) > 1) continue;
    const sig = (i + 1) % r.dias.length;
    const a = r.dias[i], b = r.dias[sig];
    for (const g of GRUPOS_PRINCIPALES) {
      if (cargaDia(a, g) >= CARGA_FUERTE && cargaDia(b, g) >= CARGA_FUERTE) {
        problemas.push({ tipo: "recuperacion", grupo: g, dia: sig, msg: GRUPOS[g] + " tiene carga alta el " + NOMBRES_DIAS_SEMANA[cal[i]].toLowerCase() + " (" + a.nombre + ") y el " + NOMBRES_DIAS_SEMANA[cal[sig]].toLowerCase() + " (" + b.nombre + "), días seguidos." });
      }
    }
  }
  return problemas;
}

// Repara la rutina: en cada vuelta intenta arreglar el primer problema que tenga solución.
// Termina cuando no queda nada que se pueda arreglar (máximo 300 cambios).
function repararRutina(r, op) {
  for (let vuelta = 0; vuelta < 300; vuelta++) {
    const problemas = validarRutina(r, true);
    let arreglado = false;
    for (const p of problemas) {
      if (arreglarProblema(r, p)) { arreglado = true; break; }
    }
    if (!arreglado) return;
  }
}

// Intenta arreglar un problema. Devuelve true si cambió algo.
// Paso 4: reparte mejor el mismo tiempo. Quita series al músculo que va sobrado y se las da al que se queda corto,
// o cambia un accesorio por un ejercicio del músculo corto. Siempre hace el cambio que más equilibra y nunca crea un problema nuevo.
function equilibrarRutina(r, op, nivelIdeal) {
  const objetivo = objetivoVolumen(r.objetivo, r.nivel);
  function meta(g) { return g === op.prioridad ? objetivo * 1.25 : objetivo; }
  // Lo lejos que está cada músculo de su meta: cuanto más corto se queda, más pesa
  function desequilibrio() {
    const v = volumenSemanal(r);
    return GRUPOS_PRINCIPALES.reduce(function (t, g) { const falta = meta(g) - v[g]; return t + (falta > 0 ? falta * falta : falta * falta * 0.3); }, 0) +
      // y que los ejercicios básicos no se queden en 2 series si se puede evitar
      r.dias.reduce(function (t, d) { return t + d.ejercicios.filter(function (o) { return o.series < 3 && buscarEj(o.id).compuesto; }).length * 3; }, 0);
  }
  // Problemas que no pueden aparecer: pasarse de tiempo, demasiadas series o dos días seguidos sin recuperar
  function graves() {
    const n = { duracion: 0, "volumen-alto": 0, recuperacion: 0, vacio: 0 };
    for (const p of validarRutina(r)) if (p.tipo in n) n[p.tipo]++;
    return n;
  }
  const antes = graves();
  function sinEmpeorar() { const n = graves(); return Object.keys(n).every(function (k) { return n[k] <= antes[k]; }); }
  for (let vuelta = 0; vuelta < 60; vuelta++) {
    const base = desequilibrio();
    let mejor = null;
    function probar(hacer, deshacer) {
      hacer();
      const gana = base - desequilibrio();
      if (gana > 0.5 && (!mejor || gana > mejor.gana) && sinEmpeorar()) mejor = { gana: gana, hacer: hacer };
      deshacer();
    }
    const ahora = volumenSemanal(r);
    const todos = [], usosSemana = {}, candidatos = {};         // candidatos: el mejor ejercicio de cada músculo para cada día
    r.dias.forEach(function (d, di) { d.ejercicios.forEach(function (o, k) {
      const e = buscarEj(o.id);
      usosSemana[o.id] = (usosSemana[o.id] || 0) + 1;
      if (GRUPOS_PRINCIPALES.includes(e.grupo)) todos.push({ d: d, di: di, k: k, o: o, e: e });
    }); });
    for (const a of todos) {
      // Una serie más, si cabe en el tiempo
      if (a.o.series < 4) probar(function () { a.o.series++; }, function () { a.o.series--; });
      if (a.e.grupo === op.prioridad) continue;
      // Pasar una serie de un ejercicio a otro del mismo día
      if (a.o.series > 2) for (const b of todos) {
        if (b.d !== a.d || b === a || b.o.series >= 4) continue;
        probar(function () { a.o.series--; b.o.series++; }, function () { a.o.series++; b.o.series--; });
      }
      // Cambiar un ejercicio que se puede quitar (un accesorio, o el segundo del mismo músculo ese día)
      const otroBasico = a.d.ejercicios.some(function (x) { const y = buscarEj(x.id); return x !== a.o && y.grupo === a.e.grupo && y.compuesto; });
      // Un básico que está solo ese día solo se cambia si ese músculo ya tiene básico otro día y hay otro sin trabajar
      const basicoOtroDia = todos.some(function (x) { return x.d !== a.d && x.e.grupo === a.e.grupo && x.e.compuesto; });
      const fijo = a.e.compuesto && !otroBasico;
      if (fijo && !basicoOtroDia) continue;
      for (const g of PLANTILLAS[a.d.tipo] || []) {
        if (g === a.e.grupo || !GRUPOS_PRINCIPALES.includes(g) || (fijo && ahora[g] >= 2)) continue;
        const ya = a.d.ejercicios.filter(function (x) { return buscarEj(x.id).grupo === g; }).length;
        if (ya >= 2) continue;
        const clave = a.di + g;
        if (!(clave in candidatos)) candidatos[clave] = elegirEjercicio(g, op, { primeraVez: ya === 0, usosSemana: usosSemana, usadosDia: a.d.ejercicios.map(function (x) { return x.id; }), nivelIdeal: nivelIdeal, tipoDia: a.d.tipo });
        const e = candidatos[clave];
        if (!e) continue;
        const nuevo = ejercicioParaRutina(e, op);
        nuevo.series = a.o.series;
        if (!e.compuesto || a.e.compuesto) nuevo.descanso = Math.min(nuevo.descanso, a.o.descanso);      // el mismo hueco de tiempo
        probar(function () { a.d.ejercicios[a.k] = nuevo; }, function () { a.d.ejercicios[a.k] = a.o; });
      }
    }
    if (!mejor) break;
    mejor.hacer();
  }
  // Primero los ejercicios básicos y después los accesorios, sin mover lo demás
  for (const d of r.dias) {
    const basicos = d.ejercicios.filter(function (o) { return buscarEj(o.id).compuesto; });
    d.ejercicios = basicos.concat(d.ejercicios.filter(function (o) { return !buscarEj(o.id).compuesto; }));
  }
}

function arreglarProblema(r, p) {
  if (p.tipo === "duracion") {
    const d = r.dias[p.dia];
    const accesorio = d.ejercicios.slice().reverse().find(function (o) { return o.series > 2 && !buscarEj(o.id).compuesto; }) ||
                      d.ejercicios.slice().reverse().find(function (o) { return o.series > 2; });
    // Orden de recortes: series de accesorios → descansos largos → quitar el último ejercicio
    const descansoLargo = d.ejercicios.find(function (o) { return !buscarEj(o.id).compuesto && o.descanso > 60; }) ||
                          d.ejercicios.find(function (o) { return o.descanso > 90; });
    if (accesorio) { accesorio.series--; return true; }
    if (descansoLargo) { descansoLargo.descanso -= 15; return true; }
    if (d.ejercicios.length > 2) { d.ejercicios.pop(); return true; }
    return false;
  }
  if (p.tipo === "volumen-alto") {
    let mayor = null;
    for (const d of r.dias) for (const o of d.ejercicios) if (buscarEj(o.id).grupo === p.grupo && o.series > 2 && (!mayor || o.series > mayor.series)) mayor = o;
    if (mayor) { mayor.series--; return true; }
    // Si ya están al mínimo, se quita un ejercicio de aislamiento de ese músculo
    // (el volumen indirecto de los ejercicios compuestos ya lo cubre)
    for (const d of r.dias) {
      if (d.ejercicios.length <= 3) continue;
      const k = d.ejercicios.findIndex(function (o) { const e = buscarEj(o.id); return e.grupo === p.grupo && !e.compuesto; });
      if (k >= 0) { d.ejercicios.splice(k, 1); return true; }
    }
    // Último recurso: si un día repite ese músculo, se quita el segundo ejercicio
    for (const d of r.dias) {
      if (d.ejercicios.length <= 3) continue;
      const del = d.ejercicios.map(function (o, i) { return buscarEj(o.id).grupo === p.grupo ? i : -1; }).filter(function (i) { return i >= 0; });
      if (del.length >= 2) { d.ejercicios.splice(del[del.length - 1], 1); return true; }
    }
    return false;
  }
  if (p.tipo === "volumen-bajo") return anadirVolumen(r, p.grupo);
  if (p.tipo === "recuperacion") {
    const o = r.dias[p.dia].ejercicios.find(function (x) { return buscarEj(x.id).grupo === p.grupo && x.series > 2; });
    if (o) { o.series--; return true; }
    return false;
  }
  return false;
}

function anadirVolumen(r, grupo) {
  for (const d of r.dias) {
    const o = d.ejercicios.find(function (x) { return buscarEj(x.id).grupo === grupo; });
    if (!o || o.series >= 5) continue;
    o.series++;
    if (duracionDia(d, r.factorDuracion || 1) > r.duracion) { o.series--; continue; }
    return true;
  }
  return false;
}

function pesoInicial(id) {
  const e = buscarEj(id);
  if (e.equipo === "corporal") return 0;
  const nivel = estado.perfil.experiencia;
  if (e.asistido) {
    // Ayuda inicial: más para principiantes; siempre menor que tu peso corporal
    const ayuda = nivel === "principiante" ? 0.5 : (nivel === "avanzado" ? 0.2 : 0.35);
    return redondearA(pesoCorporalActual() * ayuda, 5);
  }
  const parte = nivel === "principiante" ? 0.3 : (nivel === "avanzado" ? 0.55 : 0.42);
  return redondearA(factorEj(e) * pesoCorporalActual() * parte, incrementoDe(e));
}

function redondearA(kg, paso) { return Math.max(0, Math.round(kg / paso) * paso); }

// Empezar con una rutina nueva: por su Día 1, y con sus días como meta de la semana
function ponerRutina(r) {
  guardarRutinaDeAntes();
  estado.rutina = r;
  r.desde = Date.now();                                // los entrenos de antes eran de otra rutina
  const cal = (r.calendario || []).slice();
  estado.perfil.diasSemana = cal;
  if (cal.length) estado.perfil.dias = Math.min(7, cal.length);
  delete estado.ajustes.diasEntreno;                   // mandan los días que acabas de elegir
  // Una famosa puede ir a otro ritmo que sus días (2 días en 3 a la semana): se van turnando
  if (r.famosa && r.diasSemana && r.diasSemana !== r.dias.length) {
    estado.ajustes.diasEntreno = calendarioPorDefecto(r.diasSemana);
    estado.perfil.diasSemana = estado.ajustes.diasEntreno.slice();
    estado.perfil.dias = r.diasSemana;
  }
}
// Una rutina con los días vacíos, para llenarla tú
function rutinaVacia(dias) {
  const n = Math.min(7, Math.max(1, dias || 3)), lista = [];
  for (let i = 1; i <= n; i++) lista.push({ nombre: "Día " + i, ejercicios: [] });
  return { nombre: "Mi rutina", objetivo: estado.perfil.objetivo, nivel: estado.perfil.experiencia, diasSemana: n, calendario: calendarioPorDefecto(n), dias: lista, creada: hoy() };
}
// La rutina que tenías se guarda 30 días, por si la nueva no te convence
function guardarRutinaDeAntes() {
  if (!estado.rutina) return;
  estado.ajustes.rutinaAnterior = JSON.parse(JSON.stringify({ rutina: estado.rutina, dias: estado.perfil.dias, diasSemana: estado.perfil.diasSemana,
    diasEntreno: estado.ajustes.diasEntreno || null, fecha: hoy() }));
}
function rutinaDeAntes() {
  const x = estado.ajustes.rutinaAnterior;
  return x && x.rutina && Array.isArray(x.rutina.dias) && diasEntre(x.fecha, hoy()) <= 30 ? x : null;
}
function volverARutinaDeAntes() {
  const x = rutinaDeAntes();
  if (!x) return false;
  guardarRutinaDeAntes();                              // y se puede volver otra vez a la que dejas
  estado.rutina = x.rutina; estado.perfil.dias = x.dias; estado.perfil.diasSemana = x.diasSemana;
  if (x.diasEntreno) estado.ajustes.diasEntreno = x.diasEntreno; else delete estado.ajustes.diasEntreno;
  return true;
}
// Los entrenos hechos con la rutina que tienes ahora: los libres, de cardio, importados o de otra rutina no cuentan
function entrenosDeRutina() {
  const desde = estado.rutina.desde;
  return sesionesValidas().filter(function (s) {
    if (s.diaIndex === undefined || s.diaIndex === null || s.diaIndex >= estado.rutina.dias.length) return false;
    if (!desde) return true;
    const hora = Number(String(s.id).slice(1));        // "s" + la hora a la que lo terminaste
    return hora ? hora >= desde : s.fecha > aTexto(new Date(desde));
  });
}
// Al quitar o duplicar un día, los de detrás cambian de número: los entrenos ya hechos tienen que seguirles
function quitarDiaRutina(i) {
  estado.rutina.dias.splice(i, 1);
  for (const s of estado.sesiones) if (typeof s.diaIndex === "number") { if (s.diaIndex === i) s.diaIndex = null; else if (s.diaIndex > i) s.diaIndex--; }
}
// La semana tiene 7 días: una rutina más larga no cabe en el calendario y la copia de seguridad no la aceptaría
const AVISO_7_DIAS = "Tu rutina ya tiene 7 días. Elimina uno para añadir otro.";
function cabeOtroDia() { return !estado.rutina || estado.rutina.dias.length < 7; }
function duplicarDiaRutina(i) {
  if (!cabeOtroDia()) return false;
  const copia = JSON.parse(JSON.stringify(estado.rutina.dias[i]));
  copia.nombre = copia.nombre.slice(0, 32) + " (copia)";
  estado.rutina.dias.splice(i + 1, 0, copia);
  for (const s of estado.sesiones) if (s.diaIndex > i) s.diaIndex++;
  return true;
}
function indiceSiguienteDia() {
  if (!estado.rutina || estado.rutina.dias.length === 0) return 0;
  const deRutina = entrenosDeRutina();
  const ultima = deRutina[deRutina.length - 1];
  if (!ultima) return 0;
  return (ultima.diaIndex + 1) % estado.rutina.dias.length;
}

// ---------- Estancamiento con sesiones comparables ----------
// Una sesión solo se compara con otras si se hizo en condiciones parecidas:
//  - desde el último cambio de máquina o técnica (esa sesión es la nueva referencia),
//  - sin molestias,
//  - sin una semana de fatiga alta (RPE medio ≥ 9,3),
//  - con un peso corporal a menos de un 3 % del actual.
function rpeMedioSemana(lunes) {
  const fin = sumarDias(lunes, 6);
  const rpes = [];
  for (const s of estado.sesiones) if (s.fecha >= lunes && s.fecha <= fin) for (const e of s.ejercicios) for (const x of e.series) if (x.hecha && x.rpe) rpes.push(x.rpe);
  if (rpes.length < 5) return null;
  return rpes.reduce(function (a, b) { return a + b; }, 0) / rpes.length;
}

function sesionesComparables(id) {
  const e = buscarEj(id);
  let lista = [];
  for (const s of estado.sesiones) {
    const x = s.ejercicios.find(function (z) { return z.id === id; });
    if (!x) continue;
    const validas = x.series.filter(serieValida);
    if (validas.length === 0) continue;
    if (x.cambio) lista = [];                    // nueva referencia: lo anterior ya no es comparable
    if (x.molestias) continue;
    const fatiga = rpeMedioSemana(lunesDe(s.fecha));
    if (fatiga !== null && fatiga >= 9.3) continue;
    let mejor = 0;
    for (const v of validas) mejor = Math.max(mejor, unaRM(cargaSerie(e, v.peso, s.fecha), v.reps));
    lista.push({ fecha: s.fecha, rm: mejor, bw: pesoEn(s.fecha) });
  }
  const bwActual = pesoCorporalActual();
  return lista.filter(function (z) { return Math.abs(z.bw - bwActual) / bwActual <= 0.03; });
}

// Hay estancamiento si, con al menos 5 sesiones comparables, las 3 últimas (repartidas en 14 días o más)
// no superan en más de un 1 % la mejor marca anterior.
function estancamiento(id) {
  const c = sesionesComparables(id);
  if (c.length < 5) return null;
  const ultimas = c.slice(-3);
  if (diasEntre(ultimas[0].fecha, ultimas[2].fecha) < 14) return null;
  const mejorAntes = Math.max.apply(null, c.slice(0, -3).map(function (z) { return z.rm; }));
  const mejorUltimas = Math.max.apply(null, ultimas.map(function (z) { return z.rm; }));
  if (mejorUltimas > mejorAntes * 1.01) return null;
  return { sesiones: c.length, dias: diasEntre(ultimas[0].fecha, ultimas[2].fecha), mejorAntes: mejorAntes };
}

// ---------- Ajustes recomendados según tu historial ----------

function sugerenciasRutina() {
  const lista = [];
  if (!estado.rutina) return lista;
  const r = estado.rutina;
  const objetivo = objetivoVolumen(r.objetivo || estado.perfil.objetivo, r.nivel || estado.perfil.experiencia);

  const revisados = [];
  r.dias.forEach(function (d, di) {
    d.ejercicios.forEach(function (o, k) {
      if (revisados.includes(o.id)) return;
      revisados.push(o.id);
      const est = estancamiento(o.id);
      if (!est) return;
      const ej = buscarEj(o.id);
      const alternativa = ej.variantes.map(buscarEj).find(function (v) {
        return v && disponible(v) && !r.dias.some(function (dd) { return dd.ejercicios.some(function (x) { return x.id === v.id; }); });      // ni uno que ya haces
      });
      if (!alternativa) return;
      // (Por dentro solo se comparan entrenos sin molestias, sin cambio de máquina, sin semana de fatiga y con un peso corporal parecido)
      lista.push({ texto: ej.nombre + ": llevas " + est.dias + " días sin mejorar.",
        motivo: "Las últimas 3 veces no has superado tu mejor marca. Cuando un ejercicio se atasca, cambiarlo unas semanas por uno parecido ayuda a volver a avanzar.",
        boton: "Cambiar por " + alternativa.nombre, aplicar: { tipo: "sustituir", dia: di, pos: k, id: alternativa.id } });
    });
  });

  const v = volumenSemanal(r), minimo = minimoVolumen(r.objetivo || estado.perfil.objetivo, r.nivel || estado.perfil.experiencia);
  for (const g of GRUPOS_PRINCIPALES) {
    if (v[g] >= minimo) continue;
    const destino = destinoSerieExtra(r, g);
    if (!destino) continue;
    const o = r.dias[destino.dia].ejercicios[destino.pos];
    lista.push({ texto: GRUPOS[g] + ": haces pocas series a la semana (" + String(v[g]).replace(".", ",") + " de unas " + objetivo + ").",
      motivo: "Con 1 serie más en " + buscarEj(o.id).nombre + " (" + r.dias[destino.dia].nombre + ") lo trabajarías mejor. Pasaría de " + o.series + " a " + (o.series + 1) + " series.",
      boton: "Añadir 1 serie a " + buscarEj(o.id).nombre, aplicar: { tipo: "volumen", dia: destino.dia, pos: destino.pos, grupo: g } });
  }

  const media = rpeMedio(7);
  if (media !== null && media >= 9.3) lista.push({ texto: "Esta semana estás entrenando muy al límite.",
    motivo: "Prueba una semana más suave: mismo peso, pero menos series. No hace falta llegar al fallo en cada serie.", boton: "", aplicar: null });
  return lista;
}

// ¿Puede el usuario hacer este ejercicio? (equipamiento, «No puedo hacerlo» y máquinas de su gimnasio)
function disponible(e) {
  return estado.perfil.equipo.includes(e.equipo) && !estado.evitados.includes(e.id) && !(estado.noDisponibles || []).includes(e.id);
}

// Un número de kilos, sin la unidad: "33,75"
function kgTexto(n) { return String(Math.round(n * 100) / 100).replace(".", ","); }

// Dónde poner una serie extra de un músculo: el ejercicio directo con menos series que quepa en el tiempo
function destinoSerieExtra(r, grupo) {
  let mejor = null;
  r.dias.forEach(function (d, di) {
    d.ejercicios.forEach(function (o, k) {
      if (buscarEj(o.id).grupo !== grupo || o.series >= 5) return;
      o.series++;
      const cabe = duracionDia(d, r.factorDuracion || 1) <= r.duracion;
      o.series--;
      if (cabe && (!mejor || o.series < r.dias[mejor.dia].ejercicios[mejor.pos].series)) mejor = { dia: di, pos: k };
    });
  });
  return mejor;
}

// Aplica una sugerencia. Cambia exactamente lo que anuncia y devuelve una frase con el cambio.
function aplicarSugerencia(a) {
  const r = estado.rutina;
  if (a.tipo === "sustituir") {
    const o = r.dias[a.dia].ejercicios[a.pos];
    const antes = buscarEj(o.id).nombre;
    o.id = a.id;
    return antes + " se ha cambiado por " + buscarEj(a.id).nombre + " en " + r.dias[a.dia].nombre + ".";
  }
  if (a.tipo === "volumen") {
    const o = r.dias[a.dia] && r.dias[a.dia].ejercicios[a.pos];
    if (!o || o.series >= 6) return "";
    o.series++;
    return "Se ha añadido 1 serie a " + buscarEj(o.id).nombre + " (" + r.dias[a.dia].nombre + "): ahora tiene " + o.series + ".";
  }
  return "";
}

// RPE medio de los últimos días (null si hay menos de 5 series con RPE)
function rpeMedio(dias) {
  const desde = fechaTexto(dias - 1);
  const rpes = [];
  for (const s of estado.sesiones) if (s.fecha >= desde) for (const e of s.ejercicios) for (const x of e.series) if (x.hecha && x.rpe) rpes.push(x.rpe);
  if (rpes.length < 5) return null;
  return rpes.reduce(function (a, b) { return a + b; }, 0) / rpes.length;
}

// =====================================================
// PROGRESIÓN 2.0 (doble progresión con controles)
// =====================================================
// Solo propone subir si:
//  - completaste todas las series en el máximo de repeticiones,
//  - y lo confirmaste en dos sesiones seguidas con el mismo peso (o con esfuerzo controlado, RPE ≤ 8),
//  - sin molestias, sin cambio de máquina o técnica, sin fatiga alta,
//  - y la subida no supera el 10 % del peso (si no, primero se suman repeticiones).

// Con la app en libras, los saltos son de discos de verdad: 2,5, 5 o 10 lb (en kg: 1,134, 2,268 y 4,536)
function saltoDiscos(kg) { return usaLibras() ? pesoDesdeVista(kg >= 5 ? 10 : (kg >= 2 ? 5 : 2.5)) : kg; }
function incrementoDe(e) { return saltoDiscos(incrementoKg(e)); }
function incrementoKg(e) {
  if (e.asistido) return 5;                     // las máquinas de asistencia suelen ir de 5 en 5 kg
  if (e.equipo === "mancuernas") return estado.ajustes.incrementoMancuernas || 2;
  if (e.equipo === "corporal") return 2.5;
  return estado.ajustes.incremento || 2.5;
}

function completaArriba(vez, objetivo) {
  return vez && vez.series.length >= objetivo.series && vez.series.every(function (s) { return s.reps >= objetivo.repMax; });
}

function recomendar(id, objetivo) {
  const e = buscarEj(id);
  const ultima = ultimaVez(id);
  if (!ultima) {
    return { accion: "empezar", peso: pesoInicial(id), motivo: e.equipo === "corporal"
      ? "Primera vez: empieza solo con tu peso corporal y busca buena técnica."
      : "Primera vez: peso orientativo y prudente. Ajústalo si te resulta muy fácil o muy difícil." };
  }
  const pesoUsado = ultima.series[0].peso;

  if (ultima.molestias) return { accion: "mantener", peso: pesoUsado, motivo: "La última vez marcaste molestias. No subas peso; si hoy duele, para y consulta con un profesional." };
  if (ultima.cambio) return { accion: "mantener", peso: pesoUsado, motivo: "Cambiaste de máquina o de técnica: esta sesión sirve de nueva referencia. Mantén el peso." };

  const rpeAlto = ultima.series.some(function (s) { return s.rpe && s.rpe >= 9.5; });
  const fatiga = rpeMedio(7);
  const anteriores = seriesDe(id).filter(function (s) { return s.fecha < ultima.fecha; });
  let caida = false;
  if (anteriores.length > 0) {
    const mejorAntes = Math.max.apply(null, anteriores.map(function (s) { return unaRM(cargaSerie(e, s.peso, s.fecha), s.reps); }));
    const mejorAhora = Math.max.apply(null, ultima.series.map(function (s) { return unaRM(cargaSerie(e, s.peso, ultima.fecha), s.reps); }));
    caida = mejorAhora < mejorAntes * 0.85;
  }
  if (caida) return { accion: "mantener", peso: pesoUsado, motivo: "Tu rendimiento bajó bastante la última vez. Mantén el peso y descansa bien antes de subir." };
  if (rpeAlto) return { accion: "mantener", peso: pesoUsado, motivo: "Marcaste un esfuerzo muy alto. Mejor repetir el peso con técnica limpia." };

  if (completaArriba(ultima, objetivo)) {
    if (fatiga !== null && fatiga >= 9.3) return { accion: "mantener", peso: pesoUsado, motivo: "Llegaste al máximo de reps, pero tu fatiga esta semana es alta. Mantén el peso." };
    const penultima = ultimaVez(id, 1);
    const confirmado = penultima && !penultima.cambio && penultima.series[0].peso === pesoUsado && completaArriba(penultima, objetivo);
    const controlado = ultima.series.every(function (s) { return s.rpe && s.rpe <= 8; });
    if (!confirmado && !controlado) return { accion: "mantener", peso: pesoUsado, motivo: "Llegaste a " + objetivo.repMax + " reps en todas las series. Repítelo una vez más para confirmar antes de subir." };
    const inc = incrementoDe(e);
    if (e.asistido) {
      if (pesoUsado <= 0) return { accion: "mantener", peso: 0, motivo: "Ya lo haces sin ayuda. Pásate a la versión libre o añade repeticiones." };
      const menos = Math.max(0, pesoUsado - inc);
      if (pesosDistintos(ultima)) return { accion: "subir", peso: menos, cambio: -inc, motivo: "Completaste todas las series en " + objetivo.repMax + " reps. Quita " + kgTexto(inc) + " kg de ayuda en cada serie." };
      return { accion: "subir", peso: menos, cambio: -inc, motivo: "Completaste todas las series en " + objetivo.repMax + " reps. Quita " + kgTexto(pesoUsado - menos) + " kg de ayuda (de " + kgTexto(pesoUsado) + " kg a " + kgTexto(menos) + " kg)." };
    }
    // Salto grande (más del 10 %): antes de subir se piden 3 reps más en todas las series
    const saltoGrande = pesoUsado > 0 && inc / pesoUsado > 0.10;
    if (saltoGrande && ultima.series.every(function (s) { return s.reps >= objetivo.repMax + 3; })) {
      return { accion: "subir", peso: pesoUsado + inc, cambio: inc, motivo: "Ya haces " + (objetivo.repMax + 3) + " reps en todas las series. Prueba +" + kgTexto(inc) + " kg. Es normal que al principio te salgan menos reps." };
    }
    if (saltoGrande) {
      return { accion: "mantener", peso: pesoUsado, motivo: "Subir " + kgTexto(inc) + " kg sería un +" + Math.round(inc / pesoUsado * 100) + " %. Primero suma repeticiones (hasta " + (objetivo.repMax + 3) + ") o usa un incremento menor si tu gimnasio lo tiene." };
    }
    return { accion: "subir", peso: pesoUsado + inc, cambio: inc, motivo: "Completaste todas las series en " + objetivo.repMax + " reps " + (confirmado ? "dos sesiones seguidas" : "con esfuerzo controlado") + ". Puedes probar +" + kgTexto(inc) + " kg y volver a " + objetivo.repMin + " reps." };
  }

  const pocas = ultima.series.filter(function (s) { return s.reps < objetivo.repMin; }).length;
  if (pocas >= 2) {
    const previa = anteriores.filter(function (s) { return s.peso === pesoUsado; });
    if (previa.length > 0 && previa.every(function (s) { return s.reps < objetivo.repMin; })) {
      if (e.asistido) return { accion: "bajar", peso: pesoUsado + incrementoDe(e), cambio: incrementoDe(e), motivo: "Dos sesiones seguidas por debajo de " + objetivo.repMin + " reps. Añade " + kgTexto(incrementoDe(e)) + " kg de ayuda y vuelve a progresar." };
      return { accion: "bajar", peso: redondearA(pesoUsado * 0.9, incrementoDe(e)), motivo: "Dos sesiones seguidas por debajo de " + objetivo.repMin + " reps. Baja un 10 % y vuelve a progresar." };
    }
    return { accion: "mantener", peso: pesoUsado, motivo: "No llegaste a " + objetivo.repMin + " reps en varias series. Mantén el peso hasta conseguirlo." };
  }
  if (!(pesoUsado > 0)) return { accion: "mantener", peso: pesoUsado, motivo: "Intenta sumar una repetición con buena técnica." };
  if (pesosDistintos(ultima)) return { accion: "mantener", peso: pesoUsado, motivo: "Repite los pesos de la última vez e intenta sumar una repetición con buena técnica." };
  return { accion: "mantener", peso: pesoUsado, motivo: "Mantén " + kgTexto(pesoUsado) + " kg e intenta sumar una repetición con buena técnica." };
}

// =====================================================
// SESIÓN ACTIVA
// =====================================================

function crearSesion(diaIndex) {
  const dia = estado.rutina.dias[diaIndex];
  estado.activa = { inicio: Date.now(), diaIndex: diaIndex, diaNombre: dia.nombre,
    ejercicios: dia.ejercicios.map(function (o) { return ejercicioParaSesion(o.id, o); }) };
  for (const o of dia.ejercicios) {
    const a = recomendar(o.id, o).accion;
    if (a === "subir" || a === "bajar") estado.metricas.propuestas++;
  }
}

function crearSesionLibre() {
  estado.activa = { inicio: Date.now(), diaIndex: null, diaNombre: "Entreno libre", ejercicios: [] };
}

// Descanso para ejercicios añadidos a mano: más largo en los compuestos (mueven más músculo)
function descansoPorDefecto(e) {
  const a = estado.ajustes;
  return e.compuesto ? (a.descansoCompuesto || 120) : (a.descansoAislamiento || 75);
}

// ¿La última vez usaste pesos distintos en las series? (40, 50 y 60 kg)
function pesosDistintos(ultima) { return !!ultima && ultima.series.some(function (s) { return s.peso !== ultima.series[0].peso; }); }
// El peso de cada serie para hoy: el que usaste en esa misma serie, con el cambio que toque (subir, bajar o mantener).
// Si hoy hay más series que la última vez, las de más llevan el peso de la última
function pesosDeHoy(id, rec, cuantas) {
  const ultima = ultimaVez(id), e = buscarEj(id), pesos = [];
  for (let i = 0; i < cuantas; i++) {
    if (!pesosDistintos(ultima)) { pesos.push(rec.peso); continue; }
    const antes = ultima.series[Math.min(i, ultima.series.length - 1)].peso;
    const cambio = rec.accion === "bajar" && !e.asistido ? redondearA(antes * 0.9, incrementoDe(e)) - antes : rec.cambio || 0;
    pesos.push(Math.round(Math.min(400, Math.max(0, antes + cambio)) * 1000) / 1000);
  }
  return pesos;
}
function ejercicioParaSesion(id, objetivo) {
  const e = buscarEj(id);
  const obj = objetivo || { series: 3, repMin: e.reps[0], repMax: e.reps[1], descanso: descansoPorDefecto(e) };
  const rec = recomendar(id, obj);
  const series = [];
  const pesos = pesosDeHoy(id, rec, obj.series);
  for (let i = 0; i < obj.series; i++) series.push({ peso: pesos[i], reps: obj.repMax, rpe: null, hecha: false });
  return { id: id, objetivo: { series: obj.series, repMin: obj.repMin, repMax: obj.repMax, descanso: obj.descanso }, series: series, nota: "", molestias: false, cambio: false };
}

// Cambia un ejercicio del entreno por otro. Si ya tenía series hechas, se quedan en el suyo y el nuevo va detrás con las que faltaban
function sustituirEnSesion(ei, id) {
  const a = estado.activa, viejo = a.ejercicios[ei];
  const hechas = viejo.series.filter(function (s) { return s.hecha; });
  if (!hechas.length) { a.ejercicios[ei] = ejercicioParaSesion(id, viejo.objetivo); a.actual = ei; return; }
  const faltan = viejo.series.length - hechas.length;
  const nuevo = ejercicioParaSesion(id, Object.assign({}, viejo.objetivo, faltan ? { series: faltan } : {}));
  viejo.series = hechas; viejo.superserie = false; viejo.foco = null;
  a.ejercicios.splice(ei + 1, 0, nuevo);
  a.actual = ei + 1;
}

// ---------- Cómo apuntar el peso ----------
// Regla corta (para la tabla) y explicación (para la guía) según el material del ejercicio.
function comoApuntar(e) {
  if (e.asistido) return { corto: "Kg = la ayuda de la máquina. Menos ayuda = más difícil.", largo: "Apunta los kilos de AYUDA que marques en la máquina. Cuanta menos ayuda pongas, más fuerte eres: el objetivo es ir bajándola." };
  if (e.equipo === "corporal") return { corto: "Kg = solo el peso extra (0 si no usas).", largo: "Tu peso corporal ya lo cuenta la app. Apunta solo el lastre que añadas (cinturón, disco, mochila). Sin lastre, escribe 0." };
  if (e.equipo === "mancuernas") return { corto: "Kg = el peso de UNA mancuerna.", largo: "Apunta el peso de una sola mancuerna. Si coges dos de 12 kg, escribe 12, no 24." };
  if (e.equipo === "barra") return { corto: "Kg = barra + discos (la barra olímpica pesa 20 kg).", largo: "Apunta el total: la barra más todos los discos. Ejemplo: barra de 20 kg + un disco de 10 a cada lado = 40 kg." };
  if (/multipower/.test(e.id)) return { corto: "Kg = los discos de los dos lados (la barra guiada no se cuenta).", largo: "En el multipower suma solo los discos de los dos lados: con 10 kg en cada lado, escribe 20. La barra guiada no la cuentes, que pesa poco y cambia según la máquina." };
  if (e.equipo === "polea") return { corto: "Kg = el número de la placa en la columna de peso.", largo: "Apunta el número que marca la placa donde metes el pasador. Cada máquina es distinta: compárate siempre en la misma." };
  return { corto: "Kg = lo que marca la máquina. Si lleva discos, suma los dos lados.", largo: "Apunta el número de la placa. Si la máquina lleva discos, súmalos todos: con 25 kg en cada lado, escribe 50. Cada máquina es distinta: compárate siempre en la misma." };
}
// ¿Sale el aviso encima de las series? En tus 3 primeros entrenos, y las 3 primeras veces que usas cada máquina.
function ayudaPesoVisible(e) {
  if (sesionesValidas().length < 3) return true;
  return e.equipo === "maquina" && !e.asistido && sesionesCon(e.id) < 3;
}

// ---------- Calculadora de discos ----------
// Para ejercicios con barra olímpica (20 kg): qué discos poner EN CADA LADO para llegar al peso total.
// Devuelve la lista de discos de un lado (de mayor a menor) o null si no hace falta o no sale exacto.
const DISCOS_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
const BARRA_KG = 20;
function discosPorLado(total) {
  if (typeof total !== "number" || !(total > BARRA_KG)) return null;
  let resto = Math.round((total - BARRA_KG) / 2 * 1000) / 1000;      // lo que va en cada lado
  const lista = [];
  for (const d of DISCOS_KG) {
    while (resto >= d - 0.0001) { lista.push(d); resto = Math.round((resto - d) * 1000) / 1000; }
  }
  if (resto > 0.0001 || lista.length > 8) return null;                // no sale con discos normales
  return lista;
}
// ¿Tiene sentido enseñar los discos en este ejercicio? Solo barra olímpica recta y en kg.
function usaBarraOlimpica(e) {
  return !!e && e.equipo === "barra" && !/barra-z|pecho-apoyado/.test(e.id) && !usaLibras();
}
function textoDiscos(total) {
  const l = discosPorLado(total);
  if (!l) return "";
  const titulo = typeof tr === "function" ? tr("Discos por lado:") : "Discos por lado:";
  return "🏋️ " + titulo + " " + l.map(function (d) { return String(d).replace(".", ","); }).join(" + ");
}

// ---------- Series de calentamiento ----------
// Solo en ejercicios compuestos con carga (no en peso corporal ni asistidos). No cuentan para nada.
// Barra: barra sola × 10, 50 % × 5, 70 % × 3 (y 85 % × 1 si el peso es alto). Máquina y mancuernas: 2 series.
function seriesCalentamiento(id, pesoTrabajo) {
  const e = buscarEj(id);
  if (!e || !e.compuesto || e.equipo === "corporal" || e.asistido || !(pesoTrabajo > 0)) return [];
  const paso = pasoPeso(e);
  const red = function (kg) { return Math.round(kg / paso) * paso; };
  let lista;
  if (e.equipo === "barra") {
    if (pesoTrabajo < 30) return [];
    lista = [{ peso: 20, reps: 10 }, { peso: red(pesoTrabajo * 0.5), reps: 5 }, { peso: red(pesoTrabajo * 0.7), reps: 3 }];
    if (pesoTrabajo >= 100) lista.push({ peso: red(pesoTrabajo * 0.85), reps: 1 });
  } else {
    lista = [{ peso: red(pesoTrabajo * 0.5), reps: 8 }, { peso: red(pesoTrabajo * 0.75), reps: 4 }];
  }
  // Quita las que pesan lo mismo que la anterior o igual que la serie de trabajo
  return lista.filter(function (x, i) { return x.peso > 0 && x.peso < pesoTrabajo && (i === 0 || x.peso > lista[i - 1].peso); });
}

// ---------- Medidas corporales ----------
const CAMPOS_MEDIDAS = [["brazo", "Brazo"], ["pecho", "Pecho"], ["cintura", "Cintura"], ["muslo", "Muslo"]];
// Guarda las medidas de hoy (sustituye las de hoy si ya había). Valores en cm; los vacíos se guardan como null.
function guardarMedidas(valores) {
  const m = { fecha: hoy() };
  const deHoy = (estado.medidas || []).find(function (x) { return x.fecha === m.fecha; }) || {};      // lo que ya apuntaste hoy no se pierde
  let alguna = false;
  for (const c of CAMPOS_MEDIDAS) {
    const v = valores[c[0]];
    if (v === null || v === undefined || v === "" || isNaN(v)) { m[c[0]] = typeof deHoy[c[0]] === "number" ? deHoy[c[0]] : null; continue; }
    if (v < 10 || v > 250) return { ok: false, msg: c[1] + (usaPulgadas() ? ": escribe un valor entre 4 y 98 in." : ": escribe un valor entre 10 y 250 cm.") };
    m[c[0]] = Math.round(v * 10) / 10; alguna = true;
  }
  if (!alguna) return { ok: false, msg: "Escribe al menos una medida." };
  if (!Array.isArray(estado.medidas)) estado.medidas = [];
  estado.medidas = estado.medidas.filter(function (x) { return x.fecha !== m.fecha; });
  estado.medidas.push(m);
  estado.medidas.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
  return { ok: true };
}
// Cambio de una medida desde la primera vez que la apuntaste
function cambioMedida(campo) {
  const con = (estado.medidas || []).filter(function (m) { return typeof m[campo] === "number"; });
  if (con.length < 2) return null;
  return Math.round((con[con.length - 1][campo] - con[0][campo]) * 10) / 10;
}

// ---------- Copia de seguridad ----------
// Pide hacer copia si hay entrenos y han pasado los días elegidos (14 por defecto) desde la última o desde que lo pospusiste
// Botón Atrás de Android: qué cosas hay abiertas, de la de más arriba a la de más abajo.
// Cada pulsación cierra la primera. Si la lista está vacía, Atrás sale de la app.
function capasAtras(v) {
  const capas = [];
  if (v.celebra) capas.push("celebra");
  if (v.tutorial) capas.push("tutorial");
  if (v.guia) capas.push("guia");
  if (v.hoja) capas.push("hoja");
  if (v.registro) capas.push("registro");
  if (v.tab !== "inicio") capas.push("tab");
  return capas;
}
// ¿Se ofrece crear la cuenta? Solo al acabar el PRIMER entreno, sin cuenta y sin ser invitado
function tocaOfrecerCuenta() {
  if (estado.modo === "demo") return false;
  if (typeof conectado === "function" && conectado()) return false;
  return sesionesValidas().length === 1;
}
function necesitaCopia() {
  if (estado.modo === "demo" || sesionesValidas().length === 0) return false;
  if (typeof conectado === "function" && conectado()) return false;      // con cuenta en la nube ya se guarda solo
  const ref = [estado.ajustes.ultimaCopia, estado.ajustes.copiaPospuesta].filter(Boolean).sort().pop();
  const cada = estado.ajustes.copiaDias === undefined ? 14 : estado.ajustes.copiaDias;
  if (cada === 0) return false;                       // el usuario eligió «Nunca»
  if (!ref) return sesionesValidas().length >= 3;
  return diasEntre(ref, hoy()) >= cada;
}

// ---------- Rutinas famosas ----------
// Rutinas clásicas listas para usar. Si una máquina no está en tu gimnasio, se cambia por una variante.
function diaPlantilla(nombre, lista) { return { nombre: nombre, ejercicios: lista.map(function (x) { return { id: x[0], series: x[1], repMin: x[2], repMax: x[3], descanso: x[4] }; }) }; }
const RUTINAS_FAMOSAS = {
  "fuerza-5x5": { nombre: "Fuerza 5×5", nivel: "principiante", objetivo: "fuerza", dias: 2, veces: [3, 2], duracion: 60,
    desc: "Pocos ejercicios básicos con mucho peso. Ideal para ganar fuerza desde cero.",
    plantilla: [
      diaPlantilla("Día A", [["sentadilla", 5, 5, 5, 180], ["press-banca", 5, 5, 5, 180], ["remo-barra", 5, 5, 5, 150]]),
      diaPlantilla("Día B", [["sentadilla", 5, 5, 5, 180], ["press-militar", 5, 5, 5, 150], ["peso-muerto", 1, 5, 5, 180]])
    ] },
  "ppl": { nombre: "Empuje, tirón y pierna (PPL)", nivel: "intermedio", objetivo: "masa", dias: 3, veces: [3, 6], duracion: 60,
    desc: "Cada día un tipo de movimiento: empujar, tirar y pierna.",
    plantilla: [
      diaPlantilla("Empuje", [["press-banca", 4, 6, 10, 150], ["press-inclinado-mancuernas", 3, 8, 12, 120], ["press-militar", 3, 6, 10, 120], ["elevaciones-laterales", 3, 12, 15, 60], ["extension-cuerda", 3, 10, 15, 60]]),
      diaPlantilla("Tirón", [["dominadas", 4, 5, 10, 150], ["remo-barra", 3, 6, 10, 120], ["jalon", 3, 8, 12, 90], ["face-pull", 3, 12, 15, 60], ["curl-barra", 3, 8, 12, 60]]),
      diaPlantilla("Pierna", [["sentadilla", 4, 5, 8, 180], ["peso-muerto-rumano", 3, 8, 10, 150], ["prensa", 3, 10, 12, 120], ["curl-femoral-tumbado", 3, 10, 12, 90], ["gemelos-maquina", 4, 10, 15, 60]])
    ] },
  "torso-pierna": { nombre: "Torso y pierna", nivel: "intermedio", objetivo: "masa", dias: 4, duracion: 60,
    desc: "Dos días de torso y dos de pierna. Cada músculo, dos veces por semana.",
    plantilla: [
      diaPlantilla("Torso A", [["press-banca", 4, 6, 8, 150], ["remo-barra", 4, 6, 10, 120], ["press-militar", 3, 8, 10, 120], ["jalon", 3, 10, 12, 90], ["curl-barra", 2, 10, 12, 60], ["extension-polea", 2, 10, 12, 60]]),
      diaPlantilla("Pierna A", [["sentadilla", 4, 5, 8, 180], ["peso-muerto-rumano", 3, 8, 10, 150], ["extension-cuadriceps", 3, 12, 15, 75], ["curl-femoral-sentado", 3, 10, 12, 75], ["gemelos-maquina", 4, 10, 15, 60]]),
      diaPlantilla("Torso B", [["press-inclinado-mancuernas", 4, 8, 12, 120], ["dominadas", 4, 6, 10, 150], ["press-hombro-mancuernas", 3, 8, 12, 90], ["remo-polea", 3, 10, 12, 90], ["curl-martillo", 2, 10, 12, 60], ["press-frances", 2, 10, 12, 60]]),
      diaPlantilla("Pierna B", [["peso-muerto", 3, 3, 5, 180], ["prensa", 4, 10, 12, 120], ["zancadas", 3, 10, 12, 90], ["hip-thrust", 3, 8, 12, 90], ["gemelo-sentado", 3, 12, 20, 60]])
    ] },
  "split-clasico": { nombre: "Split clásico de culturismo", nivel: "avanzado", objetivo: "masa", dias: 6, duracion: 90,
    desc: "Pecho y espalda, hombros y brazos, pierna. Mucho volumen: solo si ya tienes experiencia.",
    plantilla: [
      diaPlantilla("Pecho y espalda", [["press-banca", 4, 6, 10, 150], ["dominadas", 4, 6, 10, 150], ["press-inclinado-mancuernas", 3, 8, 12, 120], ["remo-barra", 3, 8, 10, 120], ["aperturas-polea", 3, 12, 15, 60], ["pullover-polea", 3, 12, 15, 60]]),
      diaPlantilla("Hombros y brazos", [["press-militar", 4, 6, 10, 150], ["elevaciones-laterales", 4, 12, 15, 60], ["pajaros-maquina", 3, 12, 15, 60], ["curl-barra", 3, 8, 12, 75], ["press-frances", 3, 8, 12, 75], ["curl-martillo", 3, 10, 12, 60], ["extension-cuerda", 3, 10, 15, 60]]),
      diaPlantilla("Pierna", [["sentadilla", 4, 6, 10, 180], ["peso-muerto-rumano", 4, 8, 10, 150], ["prensa", 3, 10, 12, 120], ["curl-femoral-tumbado", 3, 10, 12, 75], ["gemelos-maquina", 4, 10, 15, 60]]),
      diaPlantilla("Pecho y espalda (2)", [["press-inclinado-barra", 4, 6, 10, 150], ["remo-pecho-apoyado", 4, 8, 12, 120], ["press-maquina", 3, 8, 12, 90], ["jalon", 3, 10, 12, 90], ["contractora", 3, 12, 15, 60]]),
      diaPlantilla("Hombros y brazos (2)", [["press-arnold", 4, 8, 12, 120], ["elevaciones-polea", 3, 12, 15, 60], ["face-pull", 3, 12, 15, 60], ["curl-predicador", 3, 8, 12, 75], ["extension-cuerda-nuca", 3, 10, 15, 60]]),
      diaPlantilla("Pierna (2)", [["hack", 4, 8, 12, 150], ["hip-thrust", 4, 8, 12, 120], ["extension-cuadriceps", 3, 12, 15, 75], ["curl-femoral-sentado", 3, 10, 12, 75], ["gemelo-sentado", 4, 12, 20, 60]])
    ] },
  // Espalda alta, hombro posterior, glúteo y abdomen profundo: lo que suele estar flojo si pasas muchas horas sentado
  "postura": { nombre: "Mejorar la postura", especial: true, nivel: "principiante", objetivo: "activo", dias: 3, duracion: 55,
    desc: "Fortalece espalda alta, hombro de atrás, glúteo y abdomen. Ideal si pasas muchas horas sentado.",
    plantilla: [
      diaPlantilla("Postura A", [["remo-pecho-apoyado", 3, 10, 12, 90], ["face-pull", 3, 12, 15, 60], ["jalon", 3, 10, 12, 90], ["hiperextensiones", 3, 12, 15, 60], ["pallof-press", 3, 10, 12, 45]]),
      diaPlantilla("Postura B", [["remo-polea", 3, 10, 12, 90], ["pajaros-maquina", 3, 12, 15, 60], ["remo-invertido", 3, 8, 12, 90], ["puente-gluteo", 3, 12, 15, 60], ["lenador-polea", 3, 10, 12, 45]]),
      diaPlantilla("Postura C", [["remo-mancuerna", 3, 10, 12, 90], ["face-pull", 3, 12, 15, 60], ["pajaros-banco-inclinado", 3, 12, 15, 60], ["hip-thrust", 3, 10, 12, 90], ["pallof-press", 3, 10, 12, 45]])
    ] },
  "cuerpo-completo": { nombre: "Cuerpo completo para empezar", nivel: "principiante", objetivo: "masa", dias: 3, duracion: 45,
    desc: "Todo el cuerpo cada día, con máquinas fáciles. Perfecta para tus primeros meses.",
    plantilla: [
      diaPlantilla("Día 1", [["prensa", 3, 10, 12, 120], ["press-maquina", 3, 8, 12, 90], ["jalon", 3, 8, 12, 90], ["curl-femoral-sentado", 2, 10, 12, 75], ["elevaciones-laterales", 2, 12, 15, 60]]),
      diaPlantilla("Día 2", [["sentadilla-goblet", 3, 10, 12, 90], ["press-hombro-maquina", 3, 8, 12, 90], ["remo-maquina", 3, 8, 12, 90], ["hip-thrust-maquina", 2, 10, 12, 75], ["crunch-maquina", 2, 12, 15, 60]]),
      diaPlantilla("Día 3", [["prensa", 3, 10, 12, 120], ["press-inclinado-mancuernas", 3, 8, 12, 90], ["remo-polea", 3, 8, 12, 90], ["extension-cuadriceps", 2, 12, 15, 60], ["curl-polea", 2, 10, 12, 60]])
    ] },
  "dos-dias": { nombre: "Solo 2 días", nivel: "principiante", objetivo: "masa", dias: 2, duracion: 60,
    desc: "Todo el cuerpo en dos entrenos. Para cuando tienes poco tiempo pero no quieres dejarlo.",
    plantilla: [
      diaPlantilla("Día 1", [["sentadilla", 3, 6, 10, 150], ["press-banca", 3, 6, 10, 150], ["remo-polea", 3, 8, 12, 90], ["curl-femoral-sentado", 3, 10, 12, 75], ["elevaciones-laterales", 3, 12, 15, 60], ["curl-barra", 2, 8, 12, 60]]),
      diaPlantilla("Día 2", [["peso-muerto-rumano", 3, 8, 10, 150], ["prensa", 3, 10, 12, 120], ["jalon", 3, 8, 12, 90], ["press-inclinado-mancuernas", 3, 8, 12, 90], ["extension-cuerda", 2, 10, 15, 60], ["gemelos-maquina", 3, 10, 15, 60]])
    ] },
  // Sin banco: todo se puede hacer con un par de mancuernas y el suelo
  "casa-mancuernas": { nombre: "En casa con mancuernas", lugar: "casa", nivel: "principiante", objetivo: "masa", dias: 3, duracion: 50,
    desc: "Solo necesitas un par de mancuernas y un poco de sitio. No hace falta banco.",
    plantilla: [
      diaPlantilla("Casa A", [["sentadilla-goblet", 3, 10, 15, 90], ["flexiones", 3, 8, 15, 90], ["remo-mancuerna", 3, 8, 12, 90], ["elevaciones-laterales", 2, 12, 15, 60], ["crunch", 3, 12, 20, 45]]),
      diaPlantilla("Casa B", [["peso-muerto-rumano-mancuernas", 3, 10, 12, 90], ["press-hombro-mancuernas", 3, 8, 12, 90], ["flexiones-cerradas", 3, 6, 12, 90], ["curl-mancuernas", 3, 10, 12, 60], ["puente-gluteo-una-pierna", 3, 10, 15, 60]]),
      diaPlantilla("Casa C", [["zancadas", 3, 10, 12, 90], ["flexiones", 3, 8, 15, 90], ["remo-mancuerna", 3, 8, 12, 90], ["extension-nuca", 2, 10, 15, 60], ["gemelos-mancuerna", 3, 12, 20, 45]])
    ] },
  "gluteo-pierna": { nombre: "Glúteo y pierna", especial: true, nivel: "intermedio", objetivo: "masa", dias: 4, duracion: 60,
    desc: "Tres días de pierna con prioridad al glúteo y uno de torso para no dejar nada fuera.",
    plantilla: [
      diaPlantilla("Glúteo", [["hip-thrust", 4, 8, 12, 120], ["peso-muerto-rumano", 3, 8, 10, 120], ["sentadilla-bulgara", 3, 8, 12, 90], ["abductores", 3, 12, 20, 60], ["patada-gluteo", 2, 12, 15, 60]]),
      diaPlantilla("Torso", [["jalon", 4, 8, 12, 90], ["press-inclinado-mancuernas", 3, 8, 12, 90], ["remo-polea", 3, 8, 12, 90], ["press-hombro-mancuernas", 3, 8, 12, 90], ["elevaciones-laterales", 3, 12, 15, 60], ["curl-mancuernas", 2, 10, 12, 60], ["extension-cuerda", 2, 10, 15, 60]]),
      diaPlantilla("Cuádriceps y glúteo", [["sentadilla", 4, 6, 10, 150], ["prensa", 3, 10, 12, 120], ["extension-cuadriceps", 3, 12, 15, 60], ["aductores", 3, 12, 15, 60], ["gemelos-maquina", 3, 10, 15, 60]]),
      diaPlantilla("Glúteo e isquios", [["hip-thrust-maquina", 3, 10, 15, 90], ["curl-femoral-sentado", 3, 10, 12, 75], ["hiperextensiones", 3, 10, 15, 75], ["abductores", 3, 15, 20, 60], ["crunch-maquina", 3, 12, 15, 60]])
    ] },
  // Dos días con mucho peso y dos con más repeticiones
  "phul": { nombre: "Fuerza y músculo (PHUL)", nivel: "intermedio", objetivo: "masa", dias: 4, duracion: 75,
    desc: "Dos días con mucho peso y dos con más repeticiones. Ganas fuerza y músculo a la vez.",
    plantilla: [
      diaPlantilla("Torso fuerza", [["press-banca", 3, 3, 5, 180], ["press-inclinado-mancuernas", 3, 6, 10, 120], ["remo-barra", 3, 3, 5, 180], ["jalon", 3, 6, 10, 120], ["press-militar", 2, 5, 8, 120], ["curl-barra", 2, 6, 10, 75], ["press-frances", 2, 6, 10, 75]]),
      diaPlantilla("Pierna fuerza", [["sentadilla", 3, 3, 5, 180], ["peso-muerto", 3, 3, 5, 180], ["prensa", 3, 10, 15, 120], ["curl-femoral-sentado", 3, 6, 10, 90], ["gemelos-maquina", 4, 6, 10, 60]]),
      diaPlantilla("Torso músculo", [["press-inclinado-barra", 3, 8, 12, 120], ["aperturas-polea", 3, 8, 12, 75], ["remo-polea", 3, 8, 12, 90], ["remo-mancuerna", 3, 8, 12, 90], ["elevaciones-laterales", 3, 8, 12, 60], ["curl-inclinado", 3, 8, 12, 60], ["extension-polea", 3, 8, 12, 60]]),
      diaPlantilla("Pierna músculo", [["sentadilla-frontal", 3, 8, 12, 150], ["zancadas", 3, 8, 12, 90], ["extension-cuadriceps", 3, 10, 15, 75], ["curl-femoral-tumbado", 3, 10, 15, 75], ["gemelo-sentado", 3, 8, 12, 60]])
    ] },
  "un-musculo-al-dia": { nombre: "Un músculo al día", nivel: "intermedio", objetivo: "masa", dias: 5, duracion: 60,
    desc: "La clásica de gimnasio: cada día un grupo. Fácil de seguir, pero cada músculo solo se entrena una vez por semana.",
    plantilla: [
      diaPlantilla("Pecho", [["press-banca", 4, 6, 10, 150], ["press-inclinado-mancuernas", 4, 8, 12, 120], ["press-maquina", 3, 8, 12, 90], ["aperturas-polea", 3, 12, 15, 60], ["crunch-polea", 3, 12, 15, 60]]),
      diaPlantilla("Espalda", [["dominadas", 4, 6, 10, 150], ["remo-barra", 4, 6, 10, 120], ["jalon-neutro-ancho", 3, 8, 12, 90], ["remo-polea", 3, 10, 12, 90], ["pullover-polea", 3, 12, 15, 60]]),
      diaPlantilla("Pierna", [["sentadilla", 4, 6, 10, 180], ["peso-muerto-rumano", 3, 8, 10, 150], ["prensa", 3, 10, 12, 120], ["curl-femoral-tumbado", 3, 10, 12, 75], ["gemelos-maquina", 4, 10, 15, 60]]),
      diaPlantilla("Hombros", [["press-hombro-mancuernas", 4, 6, 10, 120], ["press-hombro-maquina", 3, 8, 12, 90], ["elevaciones-laterales", 4, 12, 15, 60], ["pajaros-maquina", 4, 12, 15, 60], ["encogimientos-mancuernas", 3, 10, 15, 60]]),
      diaPlantilla("Brazos", [["curl-barra", 4, 8, 12, 75], ["press-frances", 4, 8, 12, 75], ["curl-martillo", 3, 10, 12, 60], ["extension-cuerda", 3, 10, 15, 60], ["curl-predicador", 3, 10, 12, 60], ["extension-nuca", 3, 10, 12, 60]])
    ] },
  // Solo tu cuerpo: hace falta una barra de dominadas y unas paralelas (las de un parque valen)
  "calistenia": { nombre: "Calistenia", lugar: "casa", nivel: "intermedio", objetivo: "masa", dias: 3, duracion: 50,
    desc: "Solo con tu cuerpo. Necesitas una barra y unas paralelas: las de un parque valen.",
    plantilla: [
      diaPlantilla("Calistenia A", [["dominadas", 4, 3, 8, 150], ["flexiones", 4, 8, 15, 90], ["sentadilla-corporal", 3, 15, 25, 75], ["remo-invertido", 3, 8, 12, 90], ["elevacion-rodillas-paralelas", 3, 8, 15, 60]]),
      diaPlantilla("Calistenia B", [["fondos", 4, 4, 10, 150], ["dominadas-supinas", 3, 3, 8, 150], ["zancada-corporal", 3, 10, 15, 75], ["flexiones-cerradas", 3, 6, 12, 90], ["puente-gluteo-una-pierna", 3, 10, 15, 60]]),
      diaPlantilla("Calistenia C", [["dominadas-neutras", 4, 3, 8, 150], ["flexiones", 4, 8, 15, 90], ["zancada-corporal", 3, 10, 15, 75], ["remo-invertido", 3, 8, 12, 90], ["crunch", 3, 12, 20, 45]])
    ] }
};
// Los días por semana a los que se puede hacer: la 5×5 tiene 2 días que se turnan en 3; el PPL, 3 días a los que se dan 2 vueltas en 6
function vecesFamosa(k) { return RUTINAS_FAMOSAS[k].veces || [RUTINAS_FAMOSAS[k].dias]; }

// Ordena las famosas por lo bien que te van: tus días, tu nivel, tu objetivo, tu tiempo y tu gimnasio. «razones»: lo que coincide
function famosasParaTi() {
  const p = estado.perfil, niveles = ["principiante", "intermedio", "avanzado"], dias = diasDeEntreno().length || p.dias;
  const conGimnasio = (p.equipo || []).some(function (x) { return x === "maquina" || x === "barra" || x === "polea"; });
  return Object.keys(RUTINAS_FAMOSAS).map(function (k) {
    const r = RUTINAS_FAMOSAS[k], veces = vecesFamosa(k), razones = [];
    let n = 0;
    if (veces.includes(dias)) { n += 5; razones.push(dias + plural(dias, " día", " días") + " por semana, como tú"); }
    else n -= 2 * Math.min.apply(null, veces.map(function (v) { return Math.abs(v - dias); }));
    const salto = niveles.indexOf(r.nivel) - niveles.indexOf(p.experiencia);
    if (salto === 0) { n += 3; razones.push("Es de tu nivel"); } else n -= salto > 0 ? 4 * salto : 1;
    if (r.objetivo === p.objetivo) { n += 2; razones.push("Va con tu objetivo"); }
    if (r.duracion <= (p.duracion || 60) + 15) n += 1; else n -= 3;
    const todos = r.plantilla.reduce(function (t, d) { return t.concat(d.ejercicios); }, []);
    const cambian = rutinaDesdePlantilla(k).cambios.length;
    if (!cambian) razones.push("Tienes todo lo que necesita");
    n -= cambian / todos.length * 6;
    if (r.lugar === "casa" && conGimnasio) n -= 6;
    if (r.especial) n -= 5;                           // para algo muy concreto: se elige, no se recomienda
    return { k: k, puntos: n, razones: razones };
  }).sort(function (a, b) { return b.puntos - a.puntos; });
}

// Crea la rutina a partir de una plantilla, cambiando lo que no puedes hacer por una variante disponible
function rutinaDesdePlantilla(clave, veces) {
  const p = RUTINAS_FAMOSAS[clave];
  veces = vecesFamosa(clave).includes(veces) ? veces : vecesFamosa(clave)[0];
  const noPuede = (estado.evitados || []).concat(estado.noDisponibles || []);
  const equipo = estado.perfil.equipo || [];
  const sirve = function (id) { const e = buscarEj(id); return e && !noPuede.includes(id) && equipo.includes(e.equipo); };
  const cambios = [];
  const dias = p.plantilla.map(function (dia) {
    const ejercicios = [];
    for (const o of dia.ejercicios) {
      let id = o.id;
      if (!sirve(id)) {
        const e = buscarEj(id);
        const alt = (e.variantes || []).find(sirve) || EJERCICIOS.find(function (x) { return x.grupo === e.grupo && x.compuesto === e.compuesto && sirve(x.id); });
        if (!alt) continue;
        cambios.push(e.nombre + " → " + buscarEj(alt.id || alt).nombre);
        id = alt.id || alt;
      }
      if (ejercicios.some(function (x) { return x.id === id; })) continue;
      ejercicios.push({ id: id, series: o.series, repMin: o.repMin, repMax: o.repMax, descanso: o.descanso });
    }
    return { nombre: dia.nombre, tipo: "completo", ejercicios: ejercicios };
  });
  const r = { nombre: p.nombre, dias: dias, creada: hoy(), objetivo: p.objetivo, nivel: p.nivel, duracion: p.duracion, diasSemana: veces,
    calendario: calendarioPorDefecto(p.dias), factorDuracion: factorDuracion(), famosa: clave };
  r.problemas = validarRutina(r);
  return { rutina: r, cambios: cambios };
}

// Avisos que se enseñan antes de usar una rutina. Las famosas están hechas así a propósito
// (por ejemplo, «Glúteo y pierna» lleva mucho glúteo): solo se avisa si un día se queda sin ejercicios.
function avisosRutina(r) {
  return validarRutina(r).filter(function (p) { return !r.famosa || p.tipo === "vacio"; });
}

// ---------- Resumen del mes ----------
// Los primeros 7 días de un mes se comparte el mes anterior (el que acaba de terminar)
function mesParaCompartir(fecha) {
  const dia = fecha || hoy();                        // "2027-01-02"
  const mes = dia.slice(0, 7);                       // "2027-01"
  return Number(dia.slice(8)) <= 7 ? mesAnterior(mes) : mes;
}
function mesAnterior(mes) {
  const d = new Date(mes + "-15T12:00:00");
  d.setMonth(d.getMonth() - 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
// Mes del que habla Apix en Progreso, o "" si hoy no toca (solo del día 1 al 7, y hasta que lo cierras)
function mesDelResumen(fecha) {
  const dia = fecha || hoy();
  if (Number(dia.slice(8)) > 7) return "";
  const mes = mesParaCompartir(dia);
  return estado.ajustes.resumenMesVisto === mes ? "" : mes;
}
// Cuántas veces entrenaste ese mes, comparado con el anterior (si el anterior entrenaste)
function frasesDelMes(entrenos, antes) {
  const frases = ["Entrenaste " + (entrenos === 1 ? "1 vez" : entrenos + " veces") + "."];
  const cambio = Math.abs(entrenos - antes);
  const son = cambio === 1 ? "Es 1" : "Son " + cambio;
  if (antes && entrenos > antes) frases.push(son + " más que el mes anterior.");
  if (antes && entrenos < antes) frases.push(son + " menos que el mes anterior.");
  if (antes && entrenos === antes) frases.push("Igual que el mes anterior.");
  return frases;
}

// Un día de postura para añadir a tu rutina (con lo que haya en tu gimnasio)
function diaPostura() {
  const d = rutinaDesdePlantilla("postura").rutina.dias[0];
  d.nombre = "Postura";
  return d;
}

// ---------- Compartir tu rutina ----------
// La rutina viaja dentro del enlace (…#rutina=código): no pasa por la nube.
// Código = texto JSON corto pasado a base64 (letras y números que caben en un enlace).
function codigoRutina(r) {
  const autor = estado && estado.perfil && estado.perfil.nombre ? String(estado.perfil.nombre).slice(0, 30) : "";
  const corto = { v: 1, n: r.nombre, a: autor, o: r.objetivo, l: r.nivel, c: r.calendario,
    d: r.dias.map(function (d) { return [d.nombre, d.ejercicios.map(function (o) { return [o.id, o.series, o.repMin, o.repMax, o.descanso]; })]; }) };
  return btoa(unescape(encodeURIComponent(JSON.stringify(corto)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Del código a una rutina lista para enseñar. Si el código está roto, devuelve null.
// Los ejercicios que tú no puedes hacer se cambian por otros parecidos (como en las rutinas famosas).
function rutinaDesdeCodigo(codigo) {
  let c;
  try { c = JSON.parse(decodeURIComponent(escape(atob(String(codigo).replace(/-/g, "+").replace(/_/g, "/"))))); } catch (e) { return null; }
  return rutinaDesdeDatos(c);
}

// ---------- Enlace corto: el mismo código, pero comprimido ----------
// Sin comprimir, una rutina de 4 días ocupa unas 1.100 letras e Instagram no deja enviar
// mensajes de más de 1.000. Comprimido ("deflate", como un .zip) se queda en unas 400-600.
// Los códigos comprimidos empiezan por "z"; los antiguos (sin "z") se siguen pudiendo abrir.
function bytesABase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function base64ABytes(texto) {
  const bin = atob(String(texto).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
async function pasarPorStream(bytes, stream) {
  const salida = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(salida).arrayBuffer());
}
async function codigoRutinaCorto(r) {
  if (typeof CompressionStream === "undefined") return codigoRutina(r);    // móvil muy antiguo: enlace largo
  const json = decodeURIComponent(escape(atob(codigoRutina(r).replace(/-/g, "+").replace(/_/g, "/"))));
  return "z" + bytesABase64(await pasarPorStream(new TextEncoder().encode(json), new CompressionStream("deflate-raw")));
}
// Los datos tal cual vienen en el enlace (sin comprobar ni adaptar): null si el enlace está roto
async function datosCodigoRutina(codigo) {
  codigo = String(codigo || "");
  try {
    if (codigo[0] !== "z") return JSON.parse(decodeURIComponent(escape(atob(codigo.replace(/-/g, "+").replace(/_/g, "/")))));
    if (typeof DecompressionStream === "undefined") return null;
    return JSON.parse(new TextDecoder().decode(await pasarPorStream(base64ABytes(codigo.slice(1)), new DecompressionStream("deflate-raw"))));
  } catch (e) { return null; }
}
async function rutinaDesdeEnlace(codigo) {
  const c = await datosCodigoRutina(codigo);
  return c ? rutinaDesdeDatos(c) : null;
}
// Lo justo para la pantalla de bienvenida: nombre, quién la manda y cuántos días (sin necesitar perfil)
async function resumenRutinaEnlace(codigo) {
  const c = await datosCodigoRutina(codigo);
  if (!c || c.v !== 1 || !Array.isArray(c.d) || !c.d.length || c.d.length > 7) return null;
  return { nombre: String(c.n || "Rutina compartida").slice(0, 40), autor: String(c.a || "").slice(0, 30), dias: c.d.length };
}

// Comprueba los datos de la rutina (vienen de fuera de la app) y la adapta a tu gimnasio
function rutinaDesdeDatos(c) {
  if (!c || c.v !== 1 || !Array.isArray(c.d) || !c.d.length || c.d.length > 7) return null;
  const noPuede = (estado.evitados || []).concat(estado.noDisponibles || []);
  const equipo = estado.perfil.equipo || [];
  const sirve = function (id) { const e = buscarEj(id); return e && !noPuede.includes(id) && equipo.includes(e.equipo); };
  const cambios = [];
  const dias = c.d.map(function (dia) {
    const ejercicios = [];
    for (const o of (Array.isArray(dia[1]) ? dia[1] : [])) {
      const e = buscarEj(o[0]);
      if (!e) continue;                                         // un ejercicio que esta versión de la app no conoce
      let id = e.id;
      if (!sirve(id)) {
        const alt = (e.variantes || []).find(sirve) || EJERCICIOS.find(function (x) { return x.grupo === e.grupo && x.compuesto === e.compuesto && sirve(x.id); });
        if (!alt) continue;
        id = alt.id || alt;
        cambios.push(e.nombre + " → " + buscarEj(id).nombre);
      }
      if (ejercicios.some(function (x) { return x.id === id; })) continue;
      const n = function (x, def, min, max) { x = parseInt(x); return x >= min && x <= max ? x : def; };
      const minimo = n(o[2], 8, 1, 50);
      ejercicios.push({ id: id, series: n(o[1], 3, 1, 10), repMin: minimo, repMax: n(o[3], Math.max(minimo, 12), minimo, 50), descanso: n(o[4], 90, 15, 600) });
    }
    return { nombre: String(dia[0] || "Día").slice(0, 40), tipo: "completo", ejercicios: ejercicios };
  });
  if (!dias.some(function (d) { return d.ejercicios.length; })) return null;
  const cal = Array.isArray(c.c) && c.c.length === dias.length && c.c.every(function (x) { return x >= 0 && x <= 6; }) ? c.c.slice() : calendarioPorDefecto(dias.length);
  const r = { nombre: String(c.n || "Rutina compartida").slice(0, 40), dias: dias, creada: hoy(),
    objetivo: c.o || estado.perfil.objetivo, nivel: c.l || estado.perfil.experiencia, diasSemana: dias.length,
    duracion: estado.perfil.duracion, calendario: cal, factorDuracion: factorDuracion(), compartida: true, autor: String(c.a || "").slice(0, 30) };
  r.problemas = validarRutina(r);
  return { rutina: r, cambios: cambios };
}

// ---------- Flujo del entreno (un ejercicio a la vez) ----------
// Ejercicio en pantalla: el elegido o el primero con series pendientes
function ejercicioActual() {
  const a = estado.activa;
  if (!a.ejercicios.length) return -1;
  if (typeof a.actual === "number" && a.actual >= 0 && a.actual < a.ejercicios.length) return a.actual;
  const i = a.ejercicios.findIndex(function (e) { return e.series.some(function (s) { return !s.hecha; }); });
  return i >= 0 ? i : 0;
}
// Serie en foco dentro del ejercicio: la elegida o la primera pendiente
function serieEnFoco(e) {
  if (typeof e.foco === "number" && e.series[e.foco] && !e.series[e.foco].hecha) return e.foco;
  const i = e.series.findIndex(function (s) { return !s.hecha; });
  return i;
}
// Paso de los botones − / + según el material
function pasoPeso(ej) {
  if (ej.equipo === "mancuernas") return saltoDiscos(estado.ajustes.incrementoMancuernas || 2);
  return saltoDiscos(estado.ajustes.incremento || 2.5);
}
// ¿Esta serie supera tu mejor marca? (1RM estimada mayor que la de tu historial y que las de hoy)
function esRecordEnVivo(ei, si) {
  const e = estado.activa.ejercicios[ei];
  const ej = buscarEj(e.id);
  const s = e.series[si];
  const valor = unaRM(cargaSerie(ej, s.peso, hoy()), s.reps);
  const historico = mejor1RM(e.id);
  if (historico <= 0 || valor <= historico) return false;
  for (let j = 0; j < e.series.length; j++) {
    const x = e.series[j];
    if (j !== si && x.hecha && x.prVivo && unaRM(cargaSerie(ej, x.peso, hoy()), x.reps) >= valor) return false;
  }
  return true;
}

// Después de completar una serie: a dónde ir y cuánto descansar
function siguientePaso(ei) {
  const a = estado.activa;
  const e = a.ejercicios[ei];
  const pendiente = function (i) { return i >= 0 && i < a.ejercicios.length && a.ejercicios[i].series.some(function (s) { return !s.hecha; }); };
  // Superserie: del primero se pasa al segundo sin descanso; del segundo se vuelve al primero tras descansar
  if (e.superserie && pendiente(ei + 1)) return { ir: ei + 1, descanso: false };
  if (ei > 0 && a.ejercicios[ei - 1].superserie && pendiente(ei - 1)) return { ir: ei - 1, descanso: true };
  if (pendiente(ei)) return { ir: ei, descanso: true };
  for (let i = 1; i <= a.ejercicios.length; i++) {
    const j = (ei + i) % a.ejercicios.length;
    if (pendiente(j)) return { ir: j, descanso: true };
  }
  return { ir: ei, descanso: false, fin: true };
}

// ---------- Descanso ----------
// Segundos que tocan después de una serie
function segundosDescanso(e) { return e.objetivo.descanso || estado.ajustes.descanso; }
// Cuánto dura en total el descanso al alargarlo o acortarlo: lo que ya llevas más lo que queda
function descansoEntero(total, quedabanAntes, quedanAhora) { return Math.max(0, total - quedabanAntes) + quedanAhora; }
function limitarDescanso(seg) { return Math.max(15, Math.min(600, seg)); }      // los mismos límites que al editar la rutina
// El ejercicio del que estás descansando: el de la última serie hecha (la pantalla ya puede ir por el siguiente)
function ejercicioDelDescanso() {
  const a = estado.activa;
  if (!a || !a.ejercicios.length) return null;
  const e = a.ultimaSerie && a.ejercicios.find(function (x) { return x.id === a.ultimaSerie.id; });
  return e || a.ejercicios[ejercicioActual()];
}
// ¿Son los 15 s de un descanso-pausa? Ese descanso no es el normal del ejercicio
function enDescansoPausa(e) { return e.series.some(function (s) { return s.tipo === "rp" && !s.hecha; }); }

function duracionSesion(a) {
  return Math.min(Math.max(1, Math.round((Date.now() - a.inicio) / 60000)), 180);
}

function sesionAntigua() {
  return estado.activa && Date.now() - estado.activa.inicio > 12 * 3600 * 1000;
}

function hayAlgoValido(a) {
  return a.ejercicios.some(function (e) { return e.series.some(serieValida); }) || totalCardio(a).min > 0;
}

// Termina la sesión. Devuelve el resumen, { duplicado } o { vacio }.
function terminarSesion() {
  const a = estado.activa;
  if (!hayAlgoValido(a) && !a.ejercicios.some(function (e) { return e.series.some(function (s) { return s.hecha; }); })) return { vacio: true };
  const fecha = aTexto(new Date(a.inicio));
  const ejercicios = a.ejercicios.map(function (e) {
    return { id: e.id, series: e.series.map(function (s) { const x = { peso: s.peso, reps: s.reps, rpe: s.rpe, hecha: s.hecha, sospechosa: !!s.sospechosa, confirmada: !!s.confirmada, aviso: s.aviso || "" }; if (s.tipo) x.tipo = s.tipo; return x; }),
      nota: e.nota, molestias: !!e.molestias, cambio: !!e.cambio };
  });
  arreglarSeriesPendientes(ejercicios);

  const ultima = estado.sesiones[estado.sesiones.length - 1];
  const cardio = (a.cardio || []).filter(cardioValido);
  if (ultima && ultima.fecha === fecha && ultima.diaNombre === a.diaNombre && JSON.stringify(ultima.ejercicios) === JSON.stringify(ejercicios) &&
      JSON.stringify(ultima.cardio || []) === JSON.stringify(cardio)) {
    estado.activa = null; guardar();
    return { duplicado: true, sesion: ultima };
  }

  const antes = fotoRangos();
  const sesion = { id: "s" + Date.now(), fecha: fecha, diaIndex: a.diaIndex, diaNombre: a.diaNombre,
    duracion: duracionSesion(a), ejercicios: ejercicios, prs: [] };
  if (cardio.length) sesion.cardio = cardio;

  let anterior = null;
  for (let i = estado.sesiones.length - 1; i >= 0; i--) {
    if (estado.sesiones[i].diaNombre === sesion.diaNombre && sesionValida(estado.sesiones[i])) { anterior = estado.sesiones[i]; break; }
  }

  estado.sesiones.push(sesion);
  estado.activa = null;
  recalcularHistorial();
  const guardada = estado.sesiones.find(function (s) { return s.id === sesion.id; });

  const ascensos = compararRangos(antes, fotoRangos());
  for (const asc of ascensos) estado.ascensos.push({ fecha: fecha, nombre: asc.nombre, tipo: asc.tipo, rango: asc.rango });
  guardar();
  return { sesion: guardada, anterior: anterior, ascensos: ascensos };
}

// Recalcula volumen, series y récords en orden de fecha (al terminar, editar o borrar)
function recalcularHistorial() {
  estado.sesiones.sort(function (a, b) { return a.fecha < b.fecha ? -1 : (a.fecha > b.fecha ? 1 : 0); });
  const mejores = {};
  for (const s of estado.sesiones) {
    let volumen = 0, hechas = 0, revision = 0;
    s.prs = [];
    const deHoy = {};                           // la mejor de hoy de cada ejercicio (puede salir dos veces en el entreno)
    for (const e of s.ejercicios) {
      const ej = buscarEj(e.id);
      let mejorHoy = 0;
      for (const x of e.series) {
        if (!x.hecha) continue;
        if (!ej.asistido) volumen += x.peso * x.reps;   // en asistidos los kg son ayuda, no carga
        hechas++;
        if (serieValida(x)) mejorHoy = Math.max(mejorHoy, unaRM(cargaSerie(ej, x.peso, s.fecha), x.reps));
        else revision++;
      }
      if (mejorHoy > 0) deHoy[e.id] = Math.max(deHoy[e.id] || 0, mejorHoy);
    }
    for (const id in deHoy) {
      if (mejores[id] && deHoy[id] > mejores[id]) s.prs.push(id);
      mejores[id] = Math.max(mejores[id] || 0, deHoy[id]);
    }
    s.volumen = Math.round(volumen);            // tonelaje externo (kg × reps del peso cargado)
    s.seriesHechas = hechas; s.enRevision = revision;
    s.seriesEfectivas = hechas - revision;
  }
}

// =====================================================
// SOCIAL: PRIVACIDAD, DENUNCIAS Y RETOS (local)
// =====================================================
// - Todo se identifica por un id permanente (uid), nunca por el nombre de usuario.
// - Fuera del modo demo, Social es tu diario: solo tus publicaciones.
// - Los usuarios ficticios solo existen en el modo demo y siempre van marcados.
// - Los retos son personales y se calculan solo con tus entrenos registrados.

function miId() { return estado.perfil.uid; }
function miUsuario() { return estado.perfil.usuario || "yo"; }

// Nombre visible de un autor: el tuyo actual, el de un usuario demo o el guardado en la publicación
function nombreDe(uid, guardado) {
  if (uid === miId()) return miUsuario();
  const demo = USUARIOS_DEMO.find(function (u) { return u.uid === uid; });
  return demo ? demo.usuario : (guardado || "usuario");
}

// Política de publicación: la misma que aplicarán las reglas del servidor
function puedePublicar() {
  if (estado.perfil.edad < 16) return { ok: false, msg: "La parte social está desactivada para menores de 16 años." };
  if (estado.ajustes.privacidad === "privado") return { ok: false, msg: "Tu perfil es privado. Cámbialo en Ajustes para compartir." };
  if (!estado.ajustes.compartir) return { ok: false, msg: "Tienes desactivado «Mostrar mis entrenos». Actívalo en Ajustes." };
  const hoyN = estado.social.posts.filter(function (x) { return x.autorId === miId() && x.fecha === hoy(); }).length;
  if (hoyN >= 10) return { ok: false, msg: "Has llegado al límite de 10 publicaciones al día." };
  return { ok: true, msg: "" };
}

function publicar(tipo, texto) {
  const p = puedePublicar();
  if (!p.ok) return p;
  estado.social.posts.unshift({ id: nuevoId("p-"), autorId: miId(), autorNombre: miUsuario(), tipo: tipo, texto: String(texto).slice(0, 300), fecha: hoy(), likes: [], comentarios: [] });
  return p;
}

function comentar(postId, texto) {
  const t = String(texto || "").trim();
  if (!t) return { ok: false, msg: "Escribe un comentario." };
  if (t.length > 200) return { ok: false, msg: "Máximo 200 caracteres." };
  let hoyN = 0;
  for (const x of estado.social.posts) for (const c of x.comentarios) if (c.autorId === miId() && c.fecha === hoy()) hoyN++;
  if (hoyN >= 30) return { ok: false, msg: "Límite de 30 comentarios al día." };
  const post = estado.social.posts.find(function (x) { return x.id === postId; });
  if (!post || !feedVisible().includes(post)) return { ok: false, msg: "No puedes comentar esta publicación." };
  post.comentarios.push({ autorId: miId(), autorNombre: miUsuario(), texto: t, fecha: hoy() });
  return { ok: true, msg: "" };
}

function feedVisible() {
  const yo = miId();
  return estado.social.posts.filter(function (x) {
    if (x.oculto) return false;
    if (x.autorId === yo) return true;
    if (estado.modo !== "demo" || !x.demo) return false;
    return estado.social.amigos.includes(x.autorId) && !estado.social.bloqueados.includes(x.autorId);
  });
}

// =====================================================
// AMIGOS CON TARJETA (funciona sin servidor)
// Cada persona comparte un enlace con un resumen de sus datos (rango, racha y mejores marcas).
// Quien lo abre o pega el código lo añade como amigo. Para actualizarlo, se vuelve a enviar.
// =====================================================
// Dirección nueva de la app (diciembre de 2026). En la vieja solo queda el aviso de la mudanza.
const URL_NUEVA = "https://apixgym.pages.dev/";
function enDireccionVieja() { return typeof location !== "undefined" && (location.hostname === "abdelah844.github.io" || (location.hostname === "localhost" && location.search === "?mudanza")); }
// En la dirección vieja, quien no tiene nada guardado pasa directamente a la nueva. Devuelve adónde ir ("" = quedarse)
function destinoMudanza(vieja, hayDatos, hash) { return vieja && !hayDatos ? URL_NUEVA + (hash || "") : ""; }
// La dirección de la app sale de donde está abierta. Desde la vieja ya se comparte la nueva
const URL_APP = (typeof location !== "undefined" && /^https:/.test(location.protocol) && !enDireccionVieja()) ? location.origin + location.pathname.replace(/[^/]*$/, "") : URL_NUEVA;
const TABLA_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

// Texto → base64 "seguro para enlaces" (sin + / =). Primero se pasa a bytes UTF-8 para que funcionen las tildes.
function aBase64(texto) {
  const utf8 = unescape(encodeURIComponent(texto));
  let r = "";
  for (let i = 0; i < utf8.length; i += 3) {
    const a = utf8.charCodeAt(i), b = utf8.charCodeAt(i + 1), c = utf8.charCodeAt(i + 2);
    const n = (a << 16) | ((b || 0) << 8) | (c || 0);
    r += TABLA_B64[(n >> 18) & 63] + TABLA_B64[(n >> 12) & 63];
    if (i + 1 < utf8.length) r += TABLA_B64[(n >> 6) & 63];
    if (i + 2 < utf8.length) r += TABLA_B64[n & 63];
  }
  return r;
}
function deBase64(codigo) {
  let bytes = "", bits = 0, valor = 0;
  for (const ch of codigo) {
    const n = TABLA_B64.indexOf(ch);
    if (n < 0) throw new Error("Carácter no válido");
    valor = (valor << 6) | n; bits += 6;
    if (bits >= 8) { bits -= 8; bytes += String.fromCharCode((valor >> bits) & 255); }
  }
  return decodeURIComponent(escape(bytes));
}

// Tu tarjeta: solo datos que tú decides compartir
function miTarjeta() {
  const pg = puntosGlobal();
  const records = [];
  for (const e of EJERCICIOS) {
    const m = mejorSerie(e.id);
    if (m && !e.asistido && e.equipo !== "corporal") records.push({ n: e.nombre, p: m.peso, r: m.reps, rm: unaRM(m.peso, m.reps) });
  }
  records.sort(function (a, b) { return b.rm - a.rm; });
  return { v: 1, uid: miId(), usuario: miUsuario(), rango: pg === null ? null : rangoDePuntos(pg), racha: rachaSemanas(),
    entrenos: sesionesValidas().length, records: records.slice(0, 3).map(function (x) { return { n: x.n, p: x.p, r: x.r }; }), fecha: hoy() };
}
function enlaceTarjeta() {
  return URL_APP + "#amigo=" + aBase64(JSON.stringify(miTarjeta()));
}
function puedeCompartirTarjeta() {
  if (estado.perfil.edad < 16) return { ok: false, msg: "La parte social está desactivada para menores de 16 años." };
  if (estado.ajustes.privacidad === "privado") return { ok: false, msg: "Tu perfil es privado. Cámbialo en Ajustes para compartir tu tarjeta." };
  return { ok: true, msg: "" };
}

// Lee un enlace o código pegado. Comprueba cada dato porque viene de fuera de la app.
function leerTarjeta(texto) {
  let codigo = String(texto || "").trim();
  const i = codigo.indexOf("amigo=");
  if (i >= 0) codigo = codigo.slice(i + 6);
  codigo = codigo.split(/[\s&#]/)[0];
  if (!codigo) return { ok: false, msg: "Pega el enlace o el código que te ha enviado tu amigo." };
  if (codigo.length > 3000) return { ok: false, msg: "El código es demasiado largo." };
  let t;
  try { t = JSON.parse(deBase64(codigo)); } catch (e) { return { ok: false, msg: "El código no es válido. Pide a tu amigo que te lo vuelva a enviar." }; }
  const texto60 = function (x) { return typeof x === "string" && x.length > 0 && x.length <= 60; };
  if (!t || t.v !== 1 || !texto60(t.uid) || !texto60(t.usuario)) return { ok: false, msg: "El código no es una tarjeta de Apix Gym." };
  if (t.rango !== null && !(Number.isInteger(t.rango) && t.rango >= 0 && t.rango < RANGOS.length)) return { ok: false, msg: "La tarjeta tiene un rango no válido." };
  if (!(Number.isInteger(t.racha) && t.racha >= 0 && t.racha < 1000) || !(Number.isInteger(t.entrenos) && t.entrenos >= 0 && t.entrenos < 100000)) return { ok: false, msg: "La tarjeta tiene datos no válidos." };
  if (!Array.isArray(t.records) || t.records.length > 3 || !t.records.every(function (r) { return r && texto60(r.n) && typeof r.p === "number" && r.p >= 0 && r.p <= 400 && Number.isInteger(r.r) && r.r >= 1 && r.r <= 50; })) return { ok: false, msg: "La tarjeta tiene marcas no válidas." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.fecha)) return { ok: false, msg: "La tarjeta no tiene fecha válida." };
  return { ok: true, tarjeta: { uid: t.uid, usuario: t.usuario, rango: t.rango, racha: t.racha, entrenos: t.entrenos, records: t.records, fecha: t.fecha } };
}

function anadirAmigoReal(texto) {
  const r = leerTarjeta(texto);
  if (!r.ok) return r;
  const t = r.tarjeta;
  if (t.uid === miId()) return { ok: false, msg: "Esa es tu propia tarjeta. Envíasela a tus amigos para que te añadan." };
  if (!Array.isArray(estado.social.amigosReales)) estado.social.amigosReales = [];
  const lista = estado.social.amigosReales;
  const ya = lista.findIndex(function (a) { return a.uid === t.uid; });
  if (ya >= 0) { lista[ya] = t; return { ok: true, nuevo: false, amigo: t, msg: "Datos de @" + t.usuario + " actualizados." }; }
  if (lista.length >= 100) return { ok: false, msg: "Has llegado al máximo de 100 amigos." };
  lista.push(t);
  return { ok: true, nuevo: true, amigo: t, msg: "@" + t.usuario + " añadido a tus amigos." };
}
function quitarAmigoReal(uid) {
  estado.social.amigosReales = (estado.social.amigosReales || []).filter(function (a) { return a.uid !== uid; });
}

function buscarUsuarios(texto) {
  if (estado.modo !== "demo") return [];
  const t = texto.trim().toLowerCase();
  if (!t) return [];
  return USUARIOS_DEMO.filter(function (u) {
    return u.usuario.includes(t) && !u.privado && !estado.social.bloqueados.includes(u.uid);
  });
}

// Denuncia: se guarda con todos sus datos en una cola para enviarla al servidor de moderación.
// Hasta que haya servidor, la publicación se oculta para ti y la denuncia queda "pendiente de envío".
const MOTIVOS_DENUNCIA = { spam: "Spam o publicidad", ofensivo: "Contenido ofensivo o acoso", falso: "Resultados falsos", otro: "Otro motivo" };

function denunciar(postId, motivo, detalle) {
  if (!MOTIVOS_DENUNCIA[motivo]) return { ok: false, msg: "Elige un motivo." };
  const post = estado.social.posts.find(function (x) { return x.id === postId; });
  if (!post) return { ok: false, msg: "La publicación no existe." };
  if (post.autorId === miId()) return { ok: false, msg: "No puedes denunciar tu propia publicación." };
  estado.denuncias.push({ id: nuevoId("d-"), postId: postId, autorId: post.autorId, denuncianteId: miId(), motivo: motivo,
    detalle: String(detalle || "").slice(0, 300), fecha: new Date().toISOString(), estado: "pendiente-envio" });
  post.oculto = true;
  return { ok: true, msg: "" };
}

const TIPOS_RETO = {
  entrenos: { nombre: "Entrenos en el periodo", unidad: "entrenos" },
  constancia: { nombre: "Semanas constantes", unidad: "semanas" },
  mejora: { nombre: "Mejora en un ejercicio", unidad: "%" },
  record: { nombre: "Récords personales", unidad: "récords" },
  rutina: { nombre: "Días de rutina completados", unidad: "días" },
  // Enero de 2027. «mejora» y «rutina» ya no se crean, pero los que haya siguen contando
  marca: { nombre: "Marca en un ejercicio", unidad: "kg" },      // meta en kg + reps + desde (lo que hacías al empezar)
  cardio: { nombre: "Minutos de cardio", unidad: "min" },
  peso: { nombre: "Mi peso", unidad: "kg" }                      // meta en kg + desde. Si meta < desde, es bajar
};

const UNIDAD_SUELTA = { entrenos: "entreno", semanas: "semana", "récords": "récord", "días": "día" };
function unidadReto(tipo, n) { const u = TIPOS_RETO[tipo].unidad; return n === 1 ? UNIDAD_SUELTA[u] || u : u; }

// ¿Está bien guardado? Un reto dañado no se enseña ni cuenta
function retoSano(r) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/;
  return !!r && !!TIPOS_RETO[r.tipo] && typeof r.meta === "number" && r.meta > 0 && fecha.test(r.inicio) && fecha.test(r.fin);
}

// El peso más alto que has movido con esas repeticiones o más, entre dos fechas (0 si nunca)
function mejorPesoCon(id, reps, desde, hasta) {
  let mejor = 0;
  for (const s of seriesDe(id)) if (s.reps >= reps && s.fecha >= desde && s.fecha <= hasta) mejor = Math.max(mejor, s.peso);
  return mejor;
}

// Las veces que te has pesado durante el reto, de la más antigua a la última
function pesadasDelReto(r) {
  return estado.pesoCorporal.filter(function (x) { return x.fecha >= r.inicio && x.fecha <= r.fin; })
    .sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
}
// Tu peso para un reto: la media de los 7 días que acaban en la última vez que te pesaste.
// Si en esos días solo te has pesado una vez, se junta con la anterior: un día suelto engaña
function pesoDelReto(r) {
  const lista = pesadasDelReto(r);
  if (!lista.length) return r.desde;
  const ultima = lista[lista.length - 1];
  let semana = lista.filter(function (x) { return x.fecha > sumarDias(ultima.fecha, -7); });
  if (semana.length === 1) semana = [lista.length > 1 ? lista[lista.length - 2] : { kg: r.desde }, ultima];
  const suma = semana.reduce(function (t, x) { return t + x.kg; }, 0);
  return Math.round(suma / semana.length * 10) / 10;
}

function progresoReto(r) {
  const ses = sesionesValidas().filter(function (s) { return s.fecha >= r.inicio && s.fecha <= r.fin; });
  // Cuentan días distintos, como en la racha: dos entrenos el mismo día son uno
  if (r.tipo === "entrenos") return new Set(ses.map(function (s) { return s.fecha; })).size;
  if (r.tipo === "marca") return Math.max(r.desde || 0, mejorPesoCon(r.ejercicio, r.reps, r.inicio, r.fin));
  if (r.tipo === "cardio") return ses.reduce(function (t, s) { return t + totalCardio(s).min; }, 0);
  if (r.tipo === "peso") return pesoDelReto(r);
  if (r.tipo === "record") return ses.reduce(function (t, s) { return t + s.prs.length; }, 0);
  if (r.tipo === "rutina") return ses.filter(function (s) { return s.diaIndex !== undefined && s.diaIndex !== null; }).length;
  if (r.tipo === "constancia") {
    const semanas = diasPorSemana(ses);
    return Object.keys(semanas).filter(function (l) { return semanas[l] >= minimoSemanal(); }).length;
  }
  if (r.tipo === "mejora") {
    const antes = mejor1RM(r.ejercicio, sumarDias(r.inicio, -1));
    let ahora = 0;
    const e = buscarEj(r.ejercicio);
    for (const s of ses) for (const x of s.ejercicios) if (x.id === r.ejercicio) for (const serie of x.series) if (serieValida(serie)) ahora = Math.max(ahora, unaRM(cargaSerie(e, serie.peso, s.fecha), serie.reps));
    if (antes === 0 || ahora === 0) return 0;
    return Math.max(0, Math.round((ahora - antes) / antes * 1000) / 10);
  }
  return 0;
}

// ¿Aún se puede conseguir? (para que Apix no insista con uno imposible)
function retoPosible(r) {
  const hoyF = hoy();
  if (r.tipo === "entrenos") {
    const entrenadoHoy = sesionesValidas().some(function (s) { return s.fecha === hoyF; });
    return faltaReto(r) <= diasEntre(hoyF, r.fin) + (entrenadoHoy ? 0 : 1);
  }
  if (r.tipo === "constancia") {
    const quedan = Math.ceil((diasEntre(hoyF, r.fin) + 1) / 7);      // semanas, con la de ahora
    const estaHecha = (diasPorSemana()[lunesDe(hoyF)] || 0) >= minimoSemanal();
    return faltaReto(r) <= quedan - (estaHecha || !rachaPosible() ? 1 : 0);
  }
  return true;
}

function esBajarPeso(r) { return r.tipo === "peso" && r.meta < r.desde; }
function retoConseguido(r) {
  const v = progresoReto(r);
  if (r.tipo === "peso" && pesadasDelReto(r).length < 2) return false;
  return esBajarPeso(r) ? v <= r.meta : v >= r.meta;
}
function faltaReto(r) {
  if (retoConseguido(r)) return 0;
  return Math.round(Math.abs(r.meta - progresoReto(r)) * 10) / 10;
}
// Lo fuerte que has estado en el reto de marca: tu mejor serie (por 1RM estimado) desde que empezó
function mejorSerieDelReto(r) {
  let mejor = null;
  for (const s of seriesDe(r.ejercicio)) {
    if (s.peso > 0 && s.fecha >= r.inicio && s.fecha <= r.fin && (!mejor || unaRM(s.peso, s.reps) > unaRM(mejor.peso, mejor.reps))) mejor = s;
  }
  return mejor;
}
// La barra, de 0 a 100. En las marcas y en el peso se cuenta desde donde empezaste
function pctReto(r) {
  if (retoConseguido(r)) return 100;
  // En una marca cuenta la fuerza, no solo los kilos: hacer 40 × 6 te acerca a 42,5 × 5
  if (r.tipo === "marca") {
    const s = mejorSerieDelReto(r), desde = unaRM(r.desde || 0, r.reps), hasta = unaRM(r.meta, r.reps);
    return s ? Math.max(0, Math.min(99, Math.round((unaRM(s.peso, s.reps) - desde) / (hasta - desde) * 100))) : 0;
  }
  const inicio = r.tipo === "peso" ? r.desde || 0 : 0;
  const parte = (progresoReto(r) - inicio) / (r.meta - inicio);
  return Math.max(0, Math.min(99, Math.round(parte * 100)));
}

// "Press de banca: 45 kg × 5", "16 entrenos en 4 semanas", "Subir a 62 kg"
function nombreReto(r) {
  const plazo = r.semanas ? " en " + r.semanas + " semanas" : "";      // los antiguos llevan fechas sueltas
  if (r.tipo === "marca") return buscarEj(r.ejercicio).nombre + ": " + textoPesoReps(r.meta, r.reps);
  if (r.tipo === "entrenos") return r.meta + " " + plural(r.meta, "entreno", "entrenos") + plazo;
  if (r.tipo === "cardio") return r.meta + " min de cardio" + plazo;
  if (r.tipo === "record") return r.meta + " " + plural(r.meta, "récord", "récords") + plazo;
  if (r.tipo === "constancia") return r.meta + " semanas sin fallar";
  if (r.tipo === "peso") return (esBajarPeso(r) ? "Bajar a " : "Subir a ") + kgTexto(r.meta) + " kg";
  if (r.tipo === "mejora") return "Mejorar un " + r.meta + " % en " + buscarEj(r.ejercicio).nombre;
  return TIPOS_RETO[r.tipo].nombre;
}

// ¿Vas a tiempo? { texto, nivel }: "bien", "justo" o "" (solo informa)
function ritmoReto(r) {
  const hoyF = hoy();
  if (r.inicio > hoyF) return { texto: "Empieza el " + fechaBonita(r.inicio), nivel: "" };
  const dias = diasEntre(hoyF, r.fin) + 1;                     // contando hoy
  const quedan = dias === 1 ? "Hoy es el último día." : "Quedan " + dias + " días.";
  const parte = diasEntre(r.inicio, hoyF) / (diasEntre(r.inicio, r.fin) + 1);      // cuánto tiempo ha pasado, de 0 a 1
  const falta = faltaReto(r);

  if (r.tipo === "marca" && mejorSerieDelReto(r) && pctReto(r) >= 99) return { texto: "Ya tienes la fuerza: prueba " + textoPesoReps(r.meta, r.reps) + ". " + quedan, nivel: "bien" };
  if (r.tipo === "marca") return { texto: (r.desde ? "Empezaste en " + kgTexto(r.desde) + " kg. " : "") + quedan, nivel: "" };
  if (r.tipo === "peso") {
    const pesadas = estado.pesoCorporal.filter(function (x) { return x.fecha > r.inicio && x.fecha > sumarDias(hoyF, -8); });
    if (!pesadas.length) return { texto: "Pésate por la mañana y te diré cómo vas. " + quedan, nivel: "" };
    const hecho = (progresoReto(r) - r.desde) / (r.meta - r.desde);
    if (hecho >= parte - 0.2) return { texto: "Vas bien. " + quedan, nivel: "bien" };
    return { texto: "Vas más despacio de lo previsto. No pasa nada: mejor poco a poco.", nivel: "" };
  }
  if (r.tipo === "constancia") {
    const mapa = diasPorSemana();
    for (let l = lunesDe(r.inicio); l < lunesDe(hoyF); l = sumarDias(l, 7)) {
      if ((mapa[l] || 0) < minimoSemanal()) return { texto: "Una semana no llegaste al mínimo. Puedes empezar otro cuando quieras.", nivel: "justo" };
    }
    const faltan = minimoSemanal() - (mapa[lunesDe(hoyF)] || 0);
    if (faltan <= 0) return { texto: "Esta semana ya está hecha.", nivel: "bien" };
    if (!rachaPosible()) return { texto: "Esta semana ya no llegas al mínimo.", nivel: "justo" };
    return { texto: faltan === 1 ? "Esta semana te falta 1 entreno." : "Esta semana te faltan " + faltan + " entrenos.", nivel: "" };
  }
  if (r.tipo === "entrenos") {
    if (!retoPosible(r)) return { texto: "Ya no da tiempo, pero cada entreno suma. " + quedan, nivel: "justo" };
    const porSemana = Math.ceil(falta / dias * 7);
    const plan = Math.max(diasDelPlan(), Math.ceil(r.meta / (diasEntre(r.inicio, r.fin) + 1) * 7));
    if (dias < 7) return { texto: (falta === 1 ? "Te falta 1. " : "Te faltan " + falta + ". ") + quedan, nivel: porSemana <= plan ? "bien" : "justo" };
    if (porSemana <= plan) return { texto: "Vas bien: con " + porSemana + " por semana llegas.", nivel: "bien" };
    return { texto: "Vas justo: te hacen falta " + porSemana + " por semana.", nivel: "justo" };
  }
  // Cardio, récords y los antiguos: se compara lo hecho con el tiempo que ha pasado
  const bien = progresoReto(r) / r.meta >= parte - 0.15;
  return { texto: (bien ? "Vas bien: " : "Vas justo: ") + "te falta" + (falta === 1 ? " " : "n ") + String(falta).replace(".", ",") + " " + unidadReto(r.tipo, falta) + ". " + quedan, nivel: bien ? "bien" : "justo" };
}

// Retos que han avanzado con este entreno: [{ reto, conseguido }]. Se compara lo que llevas con y sin él
function retosDelEntreno(s) {
  const enCurso = estado.social.retos.filter(function (r) { return retoSano(r) && !r.archivado && r.tipo !== "peso" && r.inicio <= s.fecha && r.fin >= s.fecha; });
  const todas = estado.sesiones;
  const ahora = enCurso.map(function (r) { return { pct: pctReto(r), v: progresoReto(r), si: retoConseguido(r) }; });
  estado.sesiones = todas.filter(function (x) { return x.id !== s.id; });
  const antes = enCurso.map(function (r) { return { pct: pctReto(r), v: progresoReto(r), si: retoConseguido(r) }; });
  estado.sesiones = todas;
  const lista = [];
  enCurso.forEach(function (r, i) {
    if (antes[i].si || (ahora[i].v === antes[i].v && ahora[i].pct <= antes[i].pct)) return;
    lista.push({ reto: r, conseguido: ahora[i].si });
  });
  return lista.sort(function (a, b) { return (b.conseguido ? 1 : 0) - (a.conseguido ? 1 : 0); });
}
// El siguiente reto después de conseguir uno, o null (con el peso corporal no se empuja a seguir)
function retoSiguiente(r) {
  if (r.tipo === "marca") return Object.assign(retoDeMarca(r.ejercicio), { semanas: r.semanas || 4 });
  if (r.tipo === "peso" || !r.semanas) return null;
  return { tipo: r.tipo, meta: r.meta, semanas: r.semanas };
}

// ---------- Crear un reto ----------
const PESO_RAPIDO = 0.6;      // % de tu peso por semana: a partir de aquí, avisa de que es rápido
const PESO_TOPE = 1;          // % por semana: más que esto no se deja
// Por debajo de 18,5 de IMC (peso ÷ altura²) se considera bajo peso (OMS)
function pesoDemasiadoBajo(kg) { return kg / Math.pow(estado.perfil.altura / 100, 2) < 18.5; }
function puedeBajarPeso() { return estado.perfil.edad >= 18; }

// ¿Tiene sentido la meta? { error } no deja crearlo; { aviso, nivel } solo informa
function revisarReto(r) {
  const ok = function (aviso, nivel) { return { error: "", aviso: aviso || "", nivel: nivel || "" }; };
  const mal = function (texto) { return { error: texto, aviso: "", nivel: "" }; };
  if (!(r.meta > 0) || !(r.semanas > 0)) return mal("Pon una meta mayor que 0.");
  // Uno de cada tipo a la vez (las marcas, una por ejercicio). r.id solo lo lleva el que se está cambiando
  const repetido = estado.social.retos.some(function (x) {
    return retoSano(x) && x.id !== r.id && x.tipo === r.tipo && x.fin >= hoy() && !retoConseguido(x) && (r.tipo !== "marca" || x.ejercicio === r.ejercicio);
  });
  if (repetido) return mal(r.tipo === "marca" ? "Ya tienes un reto en marcha con este ejercicio." : "Ya tienes un reto de este tipo en marcha.");
  if (r.id && r.inicio && finDelReto(r) < hoy()) return mal("Elige más semanas: esas ya han pasado.");
  if (r.id && r.inicio && r.tipo !== "peso" && retoConseguido(Object.assign({}, r, { fin: finDelReto(r) }))) return mal("Eso ya lo has hecho. Pon una meta mayor.");
  if (!r.id && ["entrenos", "cardio", "record"].includes(r.tipo) && retoConseguido(prepararReto(r))) return mal("Eso ya lo has hecho hoy. Pon una meta mayor.");
  if (r.tipo === "marca") {
    const desde = r.desde || 0;
    if (!r.ejercicio) return mal("Elige un ejercicio.");
    if (!(r.reps >= 1 && r.reps <= 30)) return mal("Pon entre 1 y 30 repeticiones.");
    if (r.meta <= desde) return mal("Eso ya lo haces. Pon un poco más de peso.");
    // Si nunca has hecho tantas repeticiones, se calcula lo que levantarías con tu mejor serie
    const mejor = mejorSerieHecha(r.ejercicio), fuerza = mejor ? unaRM(mejor.peso, mejor.reps) / unaRM(1, r.reps) : 0;
    const base = desde || fuerza;
    if (r.meta > 500 || (base && r.meta > base * 1.5 + 10)) return mal("Es demasiado de golpe. Ponte una meta más cercana.");
    if (!r.id && r.meta < fuerza * 0.9) return ok("Con tu fuerza ya deberías poder. Pon más peso.", "justo");
    const pasos = (r.meta - desde) / incrementoDe(buscarEj(r.ejercicio));
    if (desde && pasos > 1 && r.meta / desde - 1 > 0.025 * r.semanas) return ok("Es difícil en " + r.semanas + " semanas. Prueba con menos peso o con más tiempo.", "justo");
    return ok();
  }
  if (r.tipo === "entrenos") {
    if (r.meta > r.semanas * 7) return mal("Como máximo, un entreno al día: " + r.semanas * 7 + ".");
    if (r.meta > r.semanas * 6) return ok("Deja al menos un día de descanso a la semana.", "justo");
    return ok("Sale a unos " + Math.ceil(r.meta / r.semanas) + " por semana.");
  }
  if (r.tipo === "cardio") {
    if (r.meta > r.semanas * 420) return mal("Como máximo, " + r.semanas * 420 + " minutos.");
    return ok("Sale a unos " + Math.ceil(r.meta / r.semanas) + " min por semana.");
  }
  if (r.tipo === "record") return r.meta > 60 ? mal("Como máximo, 60 récords.") : ok();
  if (r.tipo === "peso") {
    const actual = pesoCorporalActual(), cambio = r.meta - actual;
    if (!(r.meta >= 35 && r.meta <= 250)) return mal("Escribe un peso entre 35 y 250 kg.");
    if (Math.abs(cambio) < 0.3) return mal("Ese ya es tu peso. Cambia la meta.");
    if (cambio < 0 && !puedeBajarPeso()) return mal("Los retos de bajar de peso son para mayores de 18 años.");
    if (cambio < 0 && pesoDemasiadoBajo(r.meta)) return mal("Para tu altura, ese peso es demasiado bajo. Si te preocupa tu peso, habla con un médico.");
    const porSemana = Math.abs(cambio) / r.semanas, ritmo = porSemana / actual * 100;
    if (ritmo > PESO_TOPE) return mal("Es demasiado rápido. Pon menos kilos o más semanas.");
    const cuanto = "Son unos " + kgTexto(porSemana) + " kg por semana. ";
    if (ritmo > PESO_RAPIDO) return ok(cuanto + (cambio > 0 ? "Es rápido: parte puede ser grasa." : "Es rápido: más despacio se mantiene mejor."), "justo");
    return ok(cuanto + "Es un buen ritmo.", "bien");
  }
  return ok();
}

// Al cambiar las semanas, la meta va en proporción: 16 entrenos en 4 semanas son 32 en 8
function metaParaSemanas(r, semanas) {
  if (r.tipo === "constancia") return semanas;
  if (r.tipo === "marca" || r.tipo === "peso" || !(r.meta > 0)) return r.meta;
  return Math.max(1, Math.round(r.meta * semanas / r.semanas));
}

function finDelReto(r) { return sumarDias(r.inicio, r.semanas * 7 - 1); }
// El reto listo para guardar, con sus fechas. «Semanas sin fallar» va de lunes a domingo
function prepararReto(r) {
  let inicio = hoy();
  if (r.tipo === "constancia") inicio = rachaPosible() ? lunesDe(hoy()) : sumarDias(lunesDe(hoy()), 7);
  return Object.assign({}, r, { id: "r" + Date.now(), inicio: inicio, fin: sumarDias(inicio, r.semanas * 7 - 1), ejercicio: r.ejercicio || null });
}

// Tu mejor serie con peso de un ejercicio: { peso, reps } o null
function mejorSerieHecha(id) {
  let mejor = null;
  for (const s of seriesDe(id)) if (s.peso > 0 && (!mejor || unaRM(s.peso, s.reps) > unaRM(mejor.peso, mejor.reps))) mejor = s;
  return mejor;
}
// Ejercicios en los que se puede poner una marca en kilos (los asistidos van al revés: menos ayuda es mejor)
function ejerciciosParaReto() {
  return ejerciciosHechos().filter(function (id) { return !buscarEj(id).asistido && mejorSerieHecha(id); });
}
// La marca siguiente: tu mejor serie con un poco más de peso
function retoDeMarca(id, semanas) {
  const reps = Math.min(30, mejorSerieHecha(id).reps);
  const desde = mejorPesoCon(id, reps, "", hoy());
  // En libras, de 5 en 5 (los discos de verdad)
  const meta = usaLibras() ? pesoDesdeVista(Math.floor(pesoVista(desde) / 5) * 5 + 5) : Math.round((desde + incrementoDe(buscarEj(id))) * 100) / 100;
  return { tipo: "marca", ejercicio: id, reps: reps, desde: desde, meta: meta, semanas: semanas || 4 };
}
// Hacia dónde llevar tu peso por defecto: 1 subir, -1 bajar, 0 no se sabe
function sentidoPeso() {
  const o = estado.ajustes.pesoObjetivo, actual = pesoCorporalActual();
  if (o && o.kg && Math.abs(o.kg - actual) >= 0.5) return o.kg > actual ? 1 : (puedeBajarPeso() ? -1 : 0);
  return estado.perfil.objetivo === "masa" ? 1 : 0;
}
// Una meta de peso prudente: un 0,4 % de tu peso por semana, redondeado a medio kilo
function retoDePeso(sentido) {
  const actual = pesoCorporalActual(), semanas = 8;
  const cambio = Math.max(0.5, Math.round(actual * 0.004 * semanas * 2) / 2);
  const meta = actual + sentido * cambio;
  return { tipo: "peso", meta: usaLibras() ? pesoDesdeVista(Math.round(pesoVista(meta))) : Math.round(meta * 10) / 10, desde: actual, semanas: semanas };
}
function diasDelPlan() { return (estado.rutina && estado.rutina.diasSemana) || estado.perfil.dias || 3; }
function retoDeEntrenos() { return { tipo: "entrenos", meta: diasDelPlan() * 4, semanas: 4 }; }
function cardioDelMes() {
  return cardioDeSesiones(sesionesValidas().filter(function (s) { return s.fecha > fechaTexto(28); })).min;
}
function retoDeCardio() { return { tipo: "cardio", meta: Math.max(60, Math.min(1200, Math.ceil(cardioDelMes() * 1.2 / 10) * 10)), semanas: 4 }; }

// Los retos que propone la app, hechos con tus entrenos. No repite los que ya tienes en marcha
function sugerenciasRetos() {
  const enMarcha = estado.social.retos.filter(function (r) { return r.fin >= hoy(); });
  const yaEsta = function (tipo, ejercicio) { return enMarcha.some(function (r) { return r.tipo === tipo && (!ejercicio || r.ejercicio === ejercicio); }); };
  const lista = [];
  // La marca: el ejercicio que más días has hecho en las últimas 8 semanas. Los completos (press, remo…) tienen ventaja
  const dias = function (id) { return new Set(seriesDe(id).filter(function (s) { return s.fecha > fechaTexto(56); }).map(function (s) { return s.fecha; })).size; };
  const candidatos = ejerciciosParaReto().filter(function (id) { return dias(id) >= 2 && !yaEsta("marca", id); });
  const puntos = function (id) { return dias(id) + (buscarEj(id).compuesto ? 3 : 0); };
  candidatos.sort(function (a, b) { return puntos(b) - puntos(a); });
  if (candidatos.length) lista.push(retoDeMarca(candidatos[0]));
  if (sentidoPeso() && !yaEsta("peso")) lista.push(retoDePeso(sentidoPeso()));
  if (!yaEsta("entrenos")) lista.push(retoDeEntrenos());
  if (!yaEsta("cardio")) lista.push(retoDeCardio());
  return lista.filter(function (r) { return !revisarReto(r).error; });
}

// =====================================================
// MÉTRICAS DE VOLUMEN (separadas, nunca una cifra única)
// =====================================================
// - Series efectivas: series hechas y válidas. Es la medida principal del trabajo.
// - Series efectivas por músculo: directas × 1 + secundarias × 0,5.
// - Tonelaje externo: kg × reps solo del peso que cargas (no incluye tu peso corporal).
//   Sirve para comparar el mismo ejercicio consigo mismo, no ejercicios distintos.

// ---------- Carga de entrenamiento y fatiga ----------
// Tonelaje (kg × reps) y series efectivas de las sesiones entre dos fechas (incluidas)
function cargaEntre(desde, hasta) {
  let kg = 0, series = 0, n = 0;
  for (const s of sesionesValidas()) {
    if (s.fecha < desde || s.fecha > hasta) continue;
    kg += s.volumen || 0; series += s.seriesEfectivas || 0; n++;
  }
  return { kg: kg, series: series, sesiones: n };
}
// Últimas N semanas (de lunes a domingo), de la más antigua a la actual
function cargaPorSemanas(n) {
  const lista = [];
  let lunes = lunesDe(hoy());
  for (let i = 0; i < n; i++) { lista.unshift({ desde: lunes, carga: cargaEntre(lunes, sumarDias(lunes, 6)) }); lunes = sumarDias(lunes, -7); }
  return lista;
}
// Últimos N meses naturales
function cargaPorMeses(n) {
  const lista = [];
  const d = new Date(hoy() + "T12:00:00");
  for (let i = 0; i < n; i++) {
    const y = d.getFullYear(), m = d.getMonth() - i;
    const ini = new Date(y, m, 1, 12), fin = new Date(y, m + 1, 0, 12);
    lista.unshift({ desde: aTexto(ini), carga: cargaEntre(aTexto(ini), aTexto(fin)) });
  }
  return lista;
}
// Índice de fatiga: carga de los últimos 7 días comparada con la media semanal de las 4 semanas anteriores.
// Entre 0,8 y 1,3 es la zona normal; por encima, has subido la carga muy deprisa.
function indiceFatiga() {
  const aguda = cargaEntre(fechaTexto(6), hoy()).series;
  const cronica = cargaEntre(fechaTexto(34), fechaTexto(7)).series / 4;
  // Hacen falta 4 semanas de verdad: con menos, la media sale muy baja y parecería que has subido de golpe
  const primera = sesionesValidas()[0];
  if (cronica < 3 || !primera || primera.fecha > fechaTexto(28)) return { ratio: null, nivel: "pocos", texto: "Necesitas al menos 4-5 semanas de entrenos para calcularla." };
  const ratio = aguda / cronica;
  if (ratio > 1.5) return { ratio: ratio, nivel: "muy-alta", texto: "Has subido mucho la carga de golpe. Plantéate una semana más suave." };
  if (ratio > 1.3) return { ratio: ratio, nivel: "alta", texto: "Carga más alta de lo normal. Duerme bien y sube poco a poco." };
  if (ratio < 0.8) return { ratio: ratio, nivel: "baja", texto: "Esta semana vas por debajo de lo habitual. Si estás descansado, puedes apretar." };
  return { ratio: ratio, nivel: "normal", texto: "Carga estable. Buen equilibrio entre esfuerzo y recuperación." };
}

// ---------- Mi semana: días y horas de entreno ----------
// Los días están en rutina.calendario (0 = lunes … 6 = domingo).
// Las horas son opcionales y se guardan en ajustes.horasEntreno, por día de la semana: { "0": "18:30" }.
// Los días de la semana que entrenas. Pueden ser más o menos que los días de la rutina:
// en ese caso los días de la rutina se van turnando en orden.
// ¿Todavía no ha hecho ningún entreno? Entonces puede empezar cualquier día, aunque hoy «toque descanso»
function faltaPrimerEntreno() { return sesionesValidas().length === 0; }

function diasDeEntreno() {
  const d = estado.ajustes.diasEntreno;                 // lo elegido en «Mi semana»
  if (Array.isArray(d) && d.length && d.every(function (x) { return Number.isInteger(x) && x >= 0 && x <= 6; })) return d;
  if (estado.rutina && Array.isArray(estado.rutina.calendario)) return estado.rutina.calendario;
  return estado.perfil.diasSemana || [];
}
// ¿Coinciden los días de la semana con los de la rutina? (lunes = Día 1, miércoles = Día 2…)
function semanaCuadraConRutina() {
  return !!estado.rutina && diasDeEntreno().length === estado.rutina.dias.length;
}
// Si el siguiente día de la rutina tocaba un día anterior y no se hizo, devuelve ese día
// de la semana en minúsculas («jueves»). Si no hay nada pendiente, devuelve "".
function diaPendienteRutina() {
  if (!estado.rutina || estado.rutina.dias.length === 0) return "";
  const cal = diasDeEntreno();
  if (cal.length === 0) return "";
  const deRutina = entrenosDeRutina();
  const ultima = deRutina[deRutina.length - 1];
  if (!ultima) return "";
  // Si la semana cuadra con la rutina, el día siguiente tiene su día de la semana fijo
  const idx = indiceSiguienteDia();
  const fijo = semanaCuadraConRutina() ? cal[idx] : null;
  // Primer día de entreno después del último entreno de la rutina
  for (let k = 1; k <= 7; k++) {
    const fecha = sumarDias(ultima.fecha, k);
    const d = (new Date(fecha + "T12:00:00").getDay() + 6) % 7;      // lunes = 0
    const vale = fijo === null || fijo === undefined ? cal.includes(d) : d === fijo;
    if (vale) return fecha < hoy() ? NOMBRES_DIAS_SEMANA[d].toLowerCase() : "";
  }
  return "";
}
function horaDeEntreno(diaSemana) {
  const h = (estado.ajustes.horasEntreno || {})[diaSemana];
  return typeof h === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(h) ? h : "";
}
// A qué hora toca avisar ese día: la hora de entreno si la has puesto; si no, la general de Ajustes
function momentoAviso(diaSemana) {
  const h = horaDeEntreno(diaSemana);
  if (h) return { h: parseInt(h.slice(0, 2)), m: parseInt(h.slice(3, 5)) };
  return { h: (estado.ajustes.notif || {}).hora || 18, m: 0 };
}
// Qué día de la rutina toca ese día de la semana (según el calendario), o null
function diaRutinaDe(diaSemana) {
  if (!semanaCuadraConRutina()) return null;            // si no cuadran, los días se turnan: no se sabe cuál toca
  const i = diasDeEntreno().indexOf(diaSemana);
  return i >= 0 && estado.rutina.dias[i] ? estado.rutina.dias[i] : null;
}
// Guarda los días (ordenados) y las horas elegidas en «Mi semana»
function guardarSemana(dias, horas) {
  const cal = dias.slice().sort(function (a, b) { return a - b; });
  estado.ajustes.diasEntreno = cal.slice();
  estado.perfil.diasSemana = cal.slice();
  estado.perfil.dias = cal.length;                      // tu meta semanal pasa a ser esos días
  if (estado.rutina && cal.length === estado.rutina.dias.length) estado.rutina.calendario = cal.slice();
  const limpias = {};
  for (const d of cal) if (/^([01]\d|2[0-3]):[0-5]\d$/.test(horas[d] || "")) limpias[d] = horas[d];
  estado.ajustes.horasEntreno = limpias;
}

// ---------- Recordatorios ----------
// Decide si toca avisar ahora (máximo 1 aviso al día). Prioridad: racha en peligro → reto → día de entreno.
// paraPlan = true: se usa para calcular los avisos de los próximos días (avisos push)
function recordatorioPendiente(ahora, paraPlan) {
  const n = estado.ajustes.notif || {};
  const hoyF = aTexto(ahora);
  if (!paraPlan && n.ultimoAviso === hoyF) return null;
  const diaSemana = (ahora.getDay() + 6) % 7;                                      // 0 = lunes … 6 = domingo
  const mo = momentoAviso(diaSemana);
  if (!paraPlan && ahora.getHours() * 60 + ahora.getMinutes() < mo.h * 60 + mo.m) return null;
  const validas = sesionesValidas();
  if (validas.some(function (s) { return s.fecha === hoyF; })) return null;          // hoy ya entrenaste
  if (validas.length && estado.sesiones.length && molestiasRecientes()) return null; // con molestias no se presiona
  // Racha en peligro: fin de semana y aún no llegas al mínimo semanal
  if (n.racha !== false && diaSemana >= 5) {
    const estaSemana = (diasPorSemana()[lunesDe(hoyF)] || 0);
    const racha = rachaSemanas();
    const faltan = minimoSemanal() - estaSemana;
    const pasada = (diasPorSemana()[sumarDias(lunesDe(hoyF), -7)] || 0) >= minimoSemanal();
    if (faltan > 0 && pasada && faltan <= 7 - diaSemana) {
      return { tipo: "racha", titulo: "🔥 Tu racha está en peligro", texto: "Te falta" + (faltan > 1 ? "n " + faltan + " entrenos" : " 1 entreno") + " esta semana para no perder tu racha." };
    }
  }
  // Último día de un reto
  if (n.retos !== false && typeof retoUrgente === "function") {
    const r = retoUrgente();
    if (r && r.fin === hoyF) return { tipo: "reto", titulo: "⏳ Último día de tu reto", texto: "Hoy acaba tu reto «" + nombreReto(r) + "». ¡A por él!" };
  }
  // Día de entreno según tu calendario
  if (n.recordatorios !== false) {
    const cal = diasDeEntreno();
    if (cal.includes(diaSemana)) {
      // Con hora puesta, Apix te dice qué día de la rutina te toca
      const dr = horaDeEntreno(diaSemana) ? diaRutinaDe(diaSemana) : null;
      return { tipo: "entreno", titulo: "💪 Hoy toca entrenar", texto: dr ? "Es la hora de entrenar. Hoy: " + dr.nombre + ". ¡Vamos!" : "Hay que tener disciplina para conseguir el cuerpo que deseas." };
    }
  }
  return null;
}
// Avisos de los próximos días, a la hora elegida en Ajustes. Se suben al servidor para que
// lleguen aunque la app esté cerrada. Se vuelven a calcular cada vez que abres la app o entrenas.
function planAvisos(ahora, dias) {
  const lista = [];
  for (let i = 0; i < dias; i++) {
    const base = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i, 12, 0, 0);
    const mo = momentoAviso((base.getDay() + 6) % 7);          // cada día, a su hora
    const dia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i, mo.h, mo.m, 0);
    if (dia <= ahora) continue;                       // hoy, si la hora ya ha pasado
    const aviso = recordatorioPendiente(dia, true);
    if (aviso) lista.push({ cuando: dia.toISOString(), titulo: aviso.titulo, texto: aviso.texto });
  }
  return lista;
}
function molestiasRecientes() {
  const v = sesionesValidas();
  const u = v[v.length - 1];
  return !!u && diasEntre(u.fecha, hoy()) <= 3 && u.ejercicios.some(function (e) { return e.molestias; });
}

// Series a la semana recomendadas: los músculos pequeños necesitan menos trabajo directo
const MINIMO_SEMANAL = { antebrazos: 3, abdominales: 3, aductores: 3, gemelos: 3 };
function nivelMusculo(g, porSemana) {
  const minimo = MINIMO_SEMANAL[g] || 6;
  if (porSemana < minimo) return "poco";
  if (porSemana > 20) return "mucho";
  return "bien";
}

// ---------- Corregir un entreno ya guardado ----------
// Se trabaja sobre una copia (el «borrador»). El entreno de verdad solo cambia al pulsar «Guardar cambios».
function borradorCorreccion(s) {
  const copia = JSON.parse(JSON.stringify({ id: s.id, duracion: s.duracion, ejercicios: s.ejercicios }));
  copia.inicial = JSON.stringify([copia.duracion, copia.ejercicios]);      // para saber si has cambiado algo
  return copia;
}
function hayCorrecciones(b) { return JSON.stringify([b.duracion, b.ejercicios]) !== b.inicial; }

// Añade una serie igual que la última de ese ejercicio
function anadirSerieBorrador(b, ei) {
  const series = b.ejercicios[ei].series;
  const ultima = series[series.length - 1] || { peso: 0, reps: 10 };
  series.push({ peso: ultima.peso, reps: ultima.reps || 10, rpe: null, hecha: true, sospechosa: false, confirmada: false });
}

// Pasa el borrador al entreno. Devuelve "" si va bien, o el fallo (y entonces no cambia nada).
function aplicarCorreccion(s, b) {
  if (!Number.isInteger(b.duracion) || b.duracion < 1 || b.duracion > 600) return "La duración debe estar entre 1 y 600 minutos.";
  const quedan = b.ejercicios.filter(function (e) { return !e.quitado; });
  if (!quedan.some(function (e) { return e.series.some(function (x) { return x.hecha; }); })) return "Tiene que quedar al menos una serie hecha. Si quieres borrar el entreno, usa «Eliminar esta sesión».";
  for (const e of quedan) for (let i = 0; i < e.series.length; i++) {
    const x = e.series[i], fallo = validarValores(x.peso, x.reps, x.hecha);
    if (fallo) return buscarEj(e.id).nombre + ", serie " + (i + 1) + ": " + fallo;
  }
  for (const e of quedan) {
    const original = s.ejercicios[b.ejercicios.indexOf(e)];      // por su puesto: el mismo ejercicio puede salir dos veces
    // Una serie añadida ahora y sin marcar no se guarda
    e.series = e.series.filter(function (x, i) { return x.hecha || (original && i < original.series.length); });
    e.series.forEach(function (x, i) {
      const antes = original && original.series[i];
      if (antes && antes.peso === x.peso && antes.reps === x.reps && antes.hecha === x.hecha) return;
      const v = x.hecha ? validarSerie(e.id, x.peso, x.reps) : { nivel: "ok", msg: "" };
      x.sospechosa = v.nivel === "aviso"; x.aviso = v.msg; x.confirmada = false;
      estado.metricas.correcciones++;
    });
    delete e.quitado;
  }
  s.duracion = b.duracion;
  s.ejercicios = quedan;
  recalcularHistorial();
  return "";
}

// Lado del cuerpo que se enseña en la ficha de un entreno: el del músculo con más series.
// Solo cuenta el músculo principal de cada ejercicio. Si hay empate, gana el lado con más series en total.
const MUSCULOS_DETRAS = ["espalda", "triceps", "gluteos", "isquios", "gemelos"];
function ladoDeSesion(s) {
  const series = {};
  let maximo = 0, delante = 0, detras = 0;
  for (const e of s.ejercicios) {
    const g = buscarEj(e.id).grupo;
    const n = e.series.filter(serieValida).length;
    series[g] = (series[g] || 0) + n;
    maximo = Math.max(maximo, series[g]);
    if (MUSCULOS_DETRAS.includes(g)) detras += n; else delante += n;
  }
  const masTrabajados = Object.keys(series).filter(function (g) { return series[g] === maximo; });
  const deDetras = masTrabajados.filter(function (g) { return MUSCULOS_DETRAS.includes(g); }).length;
  if (deDetras === 0) return "frente";
  if (deDetras === masTrabajados.length) return "espalda";
  return detras > delante ? "espalda" : "frente";
}

function seriesEfectivasPorGrupo(sesiones) {
  const v = {};
  for (const g in GRUPOS) v[g] = 0;
  for (const s of sesiones) for (const e of s.ejercicios) {
    const ej = buscarEj(e.id);
    const n = e.series.filter(serieValida).length;
    v[ej.grupo] += n;
    for (const g of ej.sec) v[g] += n * 0.5;
  }
  return v;
}

// Semanas (lunes) entre dos fechas, incluidas las que no tienen entrenos
function semanasEntre(desde, hasta) {
  const lista = [];
  let l = lunesDe(desde);
  const fin = lunesDe(hasta);
  while (l <= fin && lista.length < 520) { lista.push(l); l = sumarDias(l, 7); }
  return lista;
}

// Segundos que quedan de descanso (el fin se guarda con la sesión, así sobrevive a una recarga)
// ---------- Modo bolsillo: lo que Apix dice en voz alta ----------
// Frase de la serie que toca: «Serie dos de tres. Press de banca. 60 kilos, 8 repeticiones. ¡Vamos!»
function fraseBolsillo(a) {
  const ei = ejercicioActual();
  if (ei < 0) return "";
  const e = a.ejercicios[ei];
  const si = serieEnFoco(e);
  if (si < 0) return "¡Todas las series hechas! Mantén pulsado para salir y pulsa Terminar.";
  const s = e.series[si];
  const reps = s.reps === 1 ? "1 repetición" : s.reps + " repeticiones";
  const peso = s.peso > 0 ? String(s.peso).replace(".", ",") + " kilos, " : "";
  return "Serie " + (si + 1) + " de " + e.series.length + ". " + buscarEj(e.id).nombre + ". " + peso + reps + ". ¡Vamos!";
}
// Frase al apuntar una serie: cuánto toca descansar
function fraseDescansoBolsillo(seg) {
  if (!seg) return "Apuntado.";
  const m = Math.floor(seg / 60), s = seg % 60;
  const t = (m ? m + (m === 1 ? " minuto" : " minutos") : "") + (m && s ? " y " : "") + (s ? s + " segundos" : "");
  return "Apuntado. Descansa " + t + ". Te aviso a los diez segundos.";
}

function descansoRestante(activa, ahora) {
  if (!activa || !activa.descanso || !activa.descanso.fin) return 0;
  return Math.max(0, Math.ceil((activa.descanso.fin - (ahora || Date.now())) / 1000));
}

// =====================================================
// DATOS DE DEMOSTRACIÓN (ficticios y marcados)
// =====================================================

// Primer día (de las últimas 6 semanas) en que los puntos ya llegaban a ese rango. Lo usa la demo.
function primerDiaConRango(calcularPuntos, rango) {
  for (let i = 42; i >= 0; i--) {
    const p = calcularPuntos(fechaTexto(i));
    if (p !== null && rangoDePuntos(p) >= rango) return fechaTexto(i);
  }
  return hoy();
}

// Al crear el perfil desde el modo invitado se conservan sus entrenos y su progreso.
// Lo de ejemplo (amigos y publicaciones ficticios de Social) se queda fuera.
// "estado" ya es el perfil nuevo; "antes" es lo que tenía como invitado.
function pasarDatosDeInvitado(antes) {
  const NO_COPIAR = ["perfil", "modo", "social", "version", "pesoCorporal", "rutina", "ajustes", "bienvenidaApix"];
  for (const k in antes) if (NO_COPIAR.indexOf(k) < 0) estado[k] = antes[k];
  // Peso: el historial del invitado + el que acaba de escribir hoy en el formulario
  const pesoHoy = estado.pesoCorporal;
  estado.pesoCorporal = (antes.pesoCorporal || []).filter(function (x) { return x.fecha !== hoy(); }).concat(pesoHoy);
  // Retos que creó él (los de ejemplo llevan demo: true)
  estado.social.retos = ((antes.social && antes.social.retos) || []).filter(function (r) { return !r.demo; });
  // Ajustes de la app (tema, descanso, unidades…), menos la privacidad que acaba de aceptar
  estado.ajustes = Object.assign({}, estado.ajustes, antes.ajustes, { privacidadAceptada: estado.ajustes.privacidadAceptada });
  // Si ya ha entrenado, sigue con su rutina de siempre
  if (antes.rutina && estado.sesiones.length) {
    estado.rutina = antes.rutina;
    if (antes.perfil && Array.isArray(antes.perfil.diasSemana)) estado.perfil.diasSemana = antes.perfil.diasSemana;
  }
  recalcularHistorial();
}

// ---------- Peso objetivo ----------
// Se guarda en estado.ajustes.pesoObjetivo = { kg: meta, desde: peso al ponerlo, fecha }
// ritmo: kg al mes (positivo si subes). Devuelve null si no hay objetivo.
// ¿Vale esa meta? Devuelve por qué no, o "" si vale. Mismos límites que los retos de peso
function revisarPesoObjetivo(kg) {
  const actual = pesoCorporalActual();
  if (!(kg >= 35 && kg <= 250)) return "Escribe un peso entre 35 y 250 kg.";
  if (Math.abs(kg - actual) < 0.3) return "Ese ya es tu peso. Cambia la meta.";
  if (kg < actual && !puedeBajarPeso()) return "Los objetivos de bajar de peso son para mayores de 18 años.";
  if (kg < actual && pesoDemasiadoBajo(kg)) return "Para tu altura, ese peso es demasiado bajo. Si te preocupa tu peso, habla con un médico.";
  return "";
}
// Hacia dónde quieres llevar tu peso ahora mismo: 1 subir, -1 bajar, 0 sin meta (mira el peso objetivo y el reto de peso)
function metaDePeso() {
  const d = datosPesoObjetivo(null);
  if (d && !d.conseguido) return d.subir ? 1 : -1;
  const r = estado.social.retos.find(function (x) { return retoSano(x) && x.tipo === "peso" && !x.archivado && x.inicio <= hoy() && x.fin >= hoy() && !retoConseguido(x); });
  return r ? (esBajarPeso(r) ? -1 : 1) : 0;
}
function ponerPesoObjetivo(kg) {
  const o = estado.ajustes.pesoObjetivo, d = datosPesoObjetivo(null), actual = pesoCorporalActual();
  // Si solo corriges la meta y vas en el mismo sentido, se conserva desde dónde empezaste
  const sigue = o && d && !d.conseguido && (kg > actual) === d.subir;
  estado.ajustes.pesoObjetivo = { kg: kg, desde: sigue ? o.desde : actual, fecha: sigue && o.fecha ? o.fecha : hoy() };
}
function datosPesoObjetivo(ritmo) {
  const o = estado.ajustes.pesoObjetivo;
  if (!o || !o.kg) return null;
  const actual = pesoCorporalActual();
  const subir = o.kg > o.desde;
  const falta = Math.round(Math.abs(o.kg - actual) * 10) / 10;
  const conseguido = subir ? actual >= o.kg : actual <= o.kg;
  const total = Math.abs(o.kg - o.desde) || 1;
  const pct = Math.max(0, Math.min(100, Math.round(Math.abs(actual - o.desde) / total * 100 * (subir === (actual >= o.desde) ? 1 : 0))));
  // ¿Cuándo llegarías? Solo si tu peso va hacia la meta
  let fecha = null, sentido = "nada";
  if (!conseguido && typeof ritmo === "number") {
    if ((subir && ritmo > 0.05) || (!subir && ritmo < -0.05)) {
      sentido = "bien";
      const dias = Math.round(falta / Math.abs(ritmo) * 30);
      if (dias <= 730) fecha = sumarDias(hoy(), dias);
    } else sentido = "contrario";
  }
  return { meta: o.kg, actual: actual, subir: subir, falta: falta, pct: conseguido ? 100 : pct, conseguido: conseguido, fecha: fecha, sentido: sentido };
}

function crearDemo() {
  estado = estadoVacio({
    nombre: "Alex", usuario: "alex.demo", sexo: "hombre", edad: 22, altura: 178, peso: 74, experiencia: "intermedio",
    objetivo: "masa", dias: 4, duracion: 60, lugar: "gimnasio",
    equipo: ["barra", "mancuernas", "maquina", "polea", "corporal"], evitar: "", lesiones: ""
  });
  estado.modo = "demo";
  estado.rutina = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 4, duracion: 60, tipo: "auto",
    equipo: estado.perfil.equipo, prioridad: "", evitar: "" });
  // Bíceps con 3 series: con 2 la demo decía "casi no entrenas Bíceps" aunque tenía buen rango
  for (const d of estado.rutina.dias) for (const o of d.ejercicios) if (buscarEj(o.id).grupo === "biceps") o.series = 3;

  estado.pesoCorporal = [];
  for (let i = 6; i >= 0; i--) estado.pesoCorporal.push({ fecha: fechaTexto(i * 7), kg: Math.round((72.6 + (6 - i) * 0.23) * 10) / 10 });

  const diasSemana = [0, 1, 3, 4];
  const lunesActual = lunesDe(hoy());
  let numSesion = 0, semilla = 7;
  function azar() { semilla = (semilla * 9301 + 49297) % 233280; return semilla / 233280; }

  for (let semana = 6; semana >= 1; semana--) {
    for (const dia of diasSemana) {
      const fecha = sumarDias(lunesActual, -semana * 7 + dia);
      const diaIndex = numSesion % estado.rutina.dias.length;
      const diaRutina = estado.rutina.dias[diaIndex];
      const progreso = 1 + (6 - semana) * 0.03;
      const ejercicios = diaRutina.ejercicios.map(function (o) {
        const e = buscarEj(o.id);
        let base;
        if (e.equipo === "corporal") base = 0;
        // En las asistidas el número es AYUDA: empieza en 30 kg y baja 5 kg cada dos semanas
        else if (e.asistido) base = Math.max(0, 30 - Math.floor((6 - semana) / 2) * 5);
        else base = redondearA(factorEj(e) * 74 * 0.5 * progreso, incrementoDe(e));
        const series = [];
        for (let k = 0; k < o.series; k++) {
          // Progreso realista de ejemplo: cada semana se suma alguna repetición (doble progresión)
          const reps = Math.max(o.repMin, Math.min(o.repMax, o.repMin + Math.floor((6 - semana) * 0.8)) - (k > 1 ? 1 : 0) - (azar() < 0.15 ? 1 : 0));
          series.push({ peso: base, reps: reps, rpe: k === o.series - 1 ? 8.5 : null, hecha: true });
        }
        return { id: o.id, series: series, nota: "", molestias: false, cambio: false };
      });
      estado.sesiones.push({ id: "demo" + numSesion, fecha: fecha, diaIndex: diaIndex, diaNombre: diaRutina.nombre, duracion: 52 + Math.round(azar() * 20), ejercicios: ejercicios, prs: [] });
      numSesion++;
    }
  }
  recalcularHistorial();

  // Historial de ascensos sacado de los propios datos de la demo,
  // para que coincida con los rangos que se ven en Rangos.
  const rangoGlobal = rangoDePuntos(puntosGlobal());
  const rangoPecho = rangoDePuntos(puntosGrupo("pecho"));
  estado.ascensos = [
    { fecha: primerDiaConRango(puntosGlobal, rangoGlobal), nombre: "Rango global", tipo: "global", rango: rangoGlobal },
    { fecha: primerDiaConRango(function (f) { return puntosGrupo("pecho", f); }, rangoPecho), nombre: "Pecho", tipo: "grupo", rango: rangoPecho }
  ];
  estado.ascensos.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });

  // Contenido social ficticio: todo lleva demo: true y solo se muestra en modo demo
  estado.social.amigos = ["demo-laura", "demo-marcos", "demo-sara"];
  estado.social.posts = [
    { id: "p-demo1", demo: true, autorId: "demo-marcos", autorNombre: "marcos_lift", tipo: "record", texto: "Nuevo récord en Sentadilla con barra: 120 kg × 5", fecha: fechaTexto(0), likes: ["demo-laura"], comentarios: [{ autorId: "demo-laura", autorNombre: "laura.fit", texto: "¡Bestia!", fecha: fechaTexto(0) }] },
    { id: "p-demo2", demo: true, autorId: "demo-laura", autorNombre: "laura.fit", tipo: "rango", texto: "Ha subido a Oro en Espalda", fecha: fechaTexto(1), likes: [], comentarios: [] },
    { id: "p-demo3", demo: true, autorId: "demo-sara", autorNombre: "sara.trains", tipo: "entreno", texto: "Completó Día 3 · Torso · 18 series efectivas", fecha: fechaTexto(2), likes: [estado.perfil.uid], comentarios: [] }
  ];
  estado.social.retos = [
    { id: "r1", tipo: "entrenos", meta: 16, inicio: sumarDias(lunesActual, -42), fin: sumarDias(lunesActual, 6) }
  ];
}

// =====================================================
// DUELO DE ENTRENO (de momento contra un bot y solo con el modo de prueba)
// =====================================================
// Gana quien saque más nota en su próximo entreno. La nota usa la fórmula de los rangos.
const DUELOS_ACTIVOS = false;     // desactivado hasta después del lanzamiento (el código se queda para retomarlo)
const DIAS_DUELO = 3;              // si en 3 días no entrenas, el duelo caduca

// Puntos de la mejor serie de un ejercicio del entreno (null si no tiene series válidas)
function mejorPuntos(x, fecha) {
  const e = buscarEj(x.id);
  let mejor = null;
  for (const serie of x.series) {
    if (!serieValida(serie)) continue;
    const p = puntosSerie(e, serie.peso, serie.reps, fecha);
    if (mejor === null || p > mejor) mejor = p;
  }
  return mejor;
}

// Nota de un entreno de 0 a 100: media de la mejor serie de cada ejercicio.
// Los ejercicios grandes (compuestos) cuentan el doble, como en los rangos.
function notaEntreno(s) {
  let suma = 0, pesos = 0;
  for (const x of s.ejercicios) {
    const p = mejorPuntos(x, s.fecha);
    if (p === null) continue;
    const w = buscarEj(x.id).compuesto ? 2 : 1;
    suma += p * w;
    pesos += w;
  }
  if (pesos === 0) return null;    // entreno solo de cardio: no tiene nota
  return Math.round(suma / pesos);
}

// ---------- Escalera de bots ----------
// Hay un bot por cada rango (de Bot Hierro a Bot Apex). Si le ganas, subes al siguiente, que es más fuerte.
function nivelEscalera() { return estado.escalera || 0; }
function notaObjetivoBot(nivel) { return RANGOS[nivel].min + 6; }     // Hierro 6, Bronce 18… Apex 94
function nombreBot(nivel) { return "Bot " + RANGOS[nivel].nombre; }

// Entrenos del bot cuando no tienes rutina (nombre del día y 4 ejercicios)
const ENTRENOS_BOT = [
  ["Pecho y hombro", ["press-banca", "press-inclinado-mancuernas", "aperturas-mancuernas", "elevaciones-laterales"]],
  ["Pierna", ["sentadilla", "prensa", "zancadas", "hip-thrust"]],
  ["Espalda y bíceps", ["peso-muerto", "remo-barra", "jalon", "curl-barra"]],
  ["Torso", ["press-militar", "press-banca", "remo-barra", "curl-barra"]]
];

// Cara a cara: el bot hace el día de tu rutina que te toca (los mismos ejercicios que tú)
function ejerciciosParaBot() {
  const r = estado.rutina;
  if (r && r.dias && r.dias.length) {
    const d = r.dias[indiceSiguienteDia()];
    const ids = d ? d.ejercicios.map(function (x) { return x.id; }).filter(function (id) { const e = buscarEj(id); return e && e.reps; }) : [];
    if (ids.length) {
      const partes = d.nombre.split("·");
      return [partes[partes.length - 1].trim() || d.nombre, ids.slice(0, 6)];
    }
  }
  return ENTRENOS_BOT[Math.floor(Math.random() * ENTRENOS_BOT.length)];
}

// Kilos que tiene que levantar el bot para sacar esos puntos con esas repeticiones
// (la fórmula de los rangos al revés). Se redondea a 2,5 kg, como los discos del gimnasio.
function kilosParaPuntos(e, puntos, reps) {
  const bw = pesoEn(hoy());
  const rm = puntos * factorEj(e) * referenciaCorporal(bw) / ESCALA_RANGOS;
  const carga = rm / (1 + Math.min(reps, REPS_MAX_FORMULA) / 30);
  let kilos = carga - e.cuerpo * bw;                 // con peso corporal se resta el cuerpo
  if (e.asistido) kilos = e.cuerpo * bw - carga;     // en asistidos los kilos son ayuda
  return Math.max(2.5, Math.round(kilos / 2.5) * 2.5);
}

// El bot hace un entreno de verdad: 3 series por ejercicio, cerca de la nota de su escalón (más o menos 8)
function entrenoBot(nivel) {
  const base = notaObjetivoBot(nivel);
  const elegido = ejerciciosParaBot();
  const ejercicios = [];
  for (const id of elegido[1]) {
    const e = buscarEj(id);
    const puntos = Math.max(3, Math.min(100, base + Math.random() * 16 - 8));
    const reps = Math.min(e.reps[0] + 2, e.reps[1]);
    const kilos = kilosParaPuntos(e, puntos, reps);
    ejercicios.push({ id: id, series: [
      { peso: kilos, reps: reps, hecha: true },
      { peso: kilos, reps: reps, hecha: true },
      { peso: kilos, reps: reps - 1, hecha: true }      // la última cuesta más
    ] });
  }
  return { nombre: elegido[0], fecha: hoy(), duracion: 40 + Math.floor(Math.random() * 31), ejercicios: ejercicios };
}

function empezarDuelo() {
  const nivel = nivelEscalera();
  const sesionBot = entrenoBot(nivel);
  estado.duelo = { rival: nombreBot(nivel), nivel: nivel, inicio: hoy(), botSesion: sesionBot,
    bot: notaEntreno(sesionBot), tu: null, sesion: null, subes: false };
}

// Puntos del rival en cada ejercicio: [{ id, p }]
function puntosRival(d) {
  if (!d.botSesion) return d.botEj || [];        // duelos de versiones anteriores
  const lista = [];
  for (const x of d.botSesion.ejercicios) lista.push({ id: x.id, p: Math.round(mejorPuntos(x, d.botSesion.fecha)) });
  return lista;
}

// Cara a cara: junta cada ejercicio tuyo con el mismo del bot (o, si no lo hizo, con uno del mismo músculo)
function emparejarDuelo(d, s) {
  const suyos = puntosRival(d).slice();
  const pares = [];
  for (const x of s.ejercicios) {
    const p = mejorPuntos(x, s.fecha);
    if (p === null) continue;
    let k = suyos.findIndex(function (y) { return y.id === x.id; });
    if (k < 0) k = suyos.findIndex(function (y) { return buscarEj(y.id).grupo === buscarEj(x.id).grupo; });
    const rival = k >= 0 ? suyos.splice(k, 1)[0] : null;
    pares.push({ id: x.id, tu: Math.round(p), rivalId: rival ? rival.id : null, rival: rival ? rival.p : null });
  }
  return { pares: pares, sobran: suyos };          // sobran: ejercicios del bot sin pareja
}

// Por qué has ganado o perdido: compara vuestros ejercicios grandes y tu ejercicio más flojo o más fuerte
function motivosDuelo(d, s) {
  const motivos = [];
  const mios = [];
  for (const x of s.ejercicios) {
    const p = mejorPuntos(x, s.fecha);
    if (p !== null) mios.push({ id: x.id, p: Math.round(p) });
  }
  const media = function (lista) {
    const grandes = lista.filter(function (x) { return buscarEj(x.id).compuesto; });
    if (!grandes.length) return null;
    return Math.round(grandes.reduce(function (a, x) { return a + x.p; }, 0) / grandes.length);
  };
  const tuGrandes = media(mios), suGrandes = media(puntosRival(d));
  if (tuGrandes === null) motivos.push("No hiciste ningún ejercicio grande, y esos cuentan el doble.");
  else if (suGrandes !== null && tuGrandes !== suGrandes) {
    motivos.push("En los ejercicios grandes (×2) sacaste " + tuGrandes + " de media y " + d.rival + " " + suGrandes + ".");
  }
  if (mios.length) {
    const orden = mios.slice().sort(function (a, b) { return a.p - b.p; });
    if (d.tu < d.bot) motivos.push("Tu ejercicio más flojo fue " + buscarEj(orden[0].id).nombre + " (" + orden[0].p + "): te bajó la nota.");
    else motivos.push("Tu mejor ejercicio fue " + buscarEj(orden[orden.length - 1].id).nombre + " (" + orden[orden.length - 1].p + ").");
  }
  if (d.tu < d.bot) motivos.push("Te faltaron " + (d.bot - d.tu) + " puntos para ganar.");
  return motivos;
}

// Al terminar un entreno: si el duelo espera tu nota, este entreno cuenta
function apuntarDuelo(s) {
  const d = estado.duelo;
  if (!d || d.tu !== null || dueloCaducado()) return false;
  const nota = notaEntreno(s);
  if (nota === null) return false;
  d.tu = nota;
  d.sesion = s.id;
  if (!estado.duelos) estado.duelos = { ganados: 0, perdidos: 0, empates: 0 };
  if (nota > d.bot) {
    estado.duelos.ganados++;
    // Escalera: si le ganas al bot de tu escalón, subes al siguiente
    if (d.nivel === nivelEscalera() && d.nivel < RANGOS.length - 1) { estado.escalera = d.nivel + 1; d.subes = true; }
    if (d.nivel === RANGOS.length - 1) estado.escaleraCompleta = true;
  } else if (nota < d.bot) estado.duelos.perdidos++;
  else estado.duelos.empates++;
  return true;
}

function dueloCaducado() {
  const d = estado.duelo;
  return !!d && d.tu === null && diasEntre(d.inicio, hoy()) > DIAS_DUELO;
}
