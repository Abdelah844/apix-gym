// =====================================================
// CARDIO
// Se guarda dentro de la sesión, en "cardio": [{ id, min, km, nivel, inc }].
// Puede ir al final de un entreno de pesas o en un entreno solo de cardio.
// Cuenta para la racha y para Apix, pero no para los rangos de fuerza.
// =====================================================

// Qué se puede apuntar en cada actividad: km (distancia), nivel (resistencia) e inc (inclinación).
// ritmo: además de los km/h, se enseñan los minutos por kilómetro (corriendo y andando se mide así)
const CARDIO = [
  { id: "cinta-correr", nombre: "Correr en cinta", icono: "🏃", km: true, ritmo: true, inc: true },
  { id: "cinta-andar", nombre: "Andar en cinta", icono: "🚶", km: true, ritmo: true, inc: true },
  { id: "bici", nombre: "Bici estática", icono: "🚴", km: true, nivel: true },
  { id: "eliptica", nombre: "Elíptica", icono: "🌀", km: true, nivel: true },
  { id: "remo", nombre: "Remo (máquina)", icono: "🚣", km: true, nivel: true },
  { id: "escaladora", nombre: "Escaladora", icono: "🪜", nivel: true },
  { id: "comba", nombre: "Comba", icono: "🪢" },
  { id: "correr", nombre: "Correr fuera", icono: "🌳", km: true, ritmo: true },
  { id: "caminar", nombre: "Caminar", icono: "👟", km: true, ritmo: true },
  { id: "nadar", nombre: "Nadar", icono: "🏊", km: true },
  { id: "hiit", nombre: "HIIT / circuito", icono: "🔥" }
];

function buscarCardio(id) {
  return CARDIO.find(function (c) { return c.id === id; }) || null;
}

// Devuelve un texto con el error, o "" si está bien
function errorCardio(c) {
  const tipo = buscarCardio(c.id);
  if (!tipo) return "Elige una actividad.";
  if (!(c.min >= 1 && c.min <= 300)) return "Pon los minutos (de 1 a 300).";
  if (c.km !== null && !(c.km > 0 && c.km <= 100)) return usaMillas() ? "Las millas tienen que estar entre 0 y 62." : "Los km tienen que estar entre 0 y 100.";
  if (c.nivel !== null && !(c.nivel >= 1 && c.nivel <= 30)) return "El nivel tiene que estar entre 1 y 30.";
  if (c.inc !== null && !(c.inc >= 0 && c.inc <= 30)) return "La inclinación tiene que estar entre 0 y 30 %.";
  return "";
}

function cardioValido(c) {
  return !!c && errorCardio(c) === "";
}

// Lo que el usuario escribe → un cardio limpio. Los campos vacíos o que no usa esa actividad quedan en null
function crearCardio(id, min, km, nivel, inc) {
  const tipo = buscarCardio(id) || {};
  const num = function (t) { const n = parseFloat(String(t === undefined || t === null ? "" : t).replace(",", ".")); return isNaN(n) ? null : n; };
  return {
    id: id,
    min: Math.round(num(min) || 0),
    km: tipo.km ? distDesdeVista(num(km)) : null,      // se guarda siempre en km
    nivel: tipo.nivel ? num(nivel) : null,
    inc: tipo.inc ? num(inc) : null
  };
}

// "Correr en cinta · 20 min · 3,1 km · 8 %"
function textoCardio(c) {
  const tipo = buscarCardio(c.id);
  const partes = [tipo ? tipo.nombre : c.id, c.min + " min"];
  if (c.km) partes.push(distTexto(c.km));
  if (c.nivel) partes.push("nivel " + c.nivel);
  if (c.inc) partes.push(String(c.inc).replace(".", ",") + " %");
  return partes.join(" · ");
}

// Lo mismo, pero cada trozo en su <span> para que el traductor lo entienda.
// conVelocidad: añade al final "14,8 km/h" (solo al abrir un entreno)
function cardioHtml(c, conVelocidad) {
  const tipo = buscarCardio(c.id);
  const partes = ['<span>' + (tipo ? tipo.nombre : c.id) + '</span>', '<span>' + c.min + ' min</span>'];
  if (c.km) partes.push('<span>' + distTexto(c.km) + '</span>');
  if (c.nivel) partes.push('<span>nivel ' + c.nivel + '</span>');
  if (c.inc) partes.push('<span>' + String(c.inc).replace(".", ",") + ' %</span>');
  if (conVelocidad && velocidadTexto(c)) partes.push('<span>' + velocidadTexto(c) + '</span>');
  return partes.join(" · ");
}

// Velocidad que se enseña (km/h o mi/h) con 1 decimal. Sin distancia no hay velocidad: null
function velocidadVista(c) {
  if (!c.km || !c.min) return null;
  const distancia = usaMillas() ? c.km * KM_A_MI : c.km;
  return Math.round(distancia / (c.min / 60) * 10) / 10;
}

// "14,8 km/h", o "" si no hay distancia
function velocidadTexto(c) {
  const v = velocidadVista(c);
  return v ? String(v).replace(".", ",") + " " + unidadDistancia() + "/h" : "";
}

// Minutos que tardas en hacer 1 km (o 1 milla): "5:21". Solo corriendo o andando
function ritmoVista(c) {
  const tipo = buscarCardio(c.id);
  if (!tipo || !tipo.ritmo || !c.km || !c.min) return "";
  const distancia = usaMillas() ? c.km * KM_A_MI : c.km;
  const segundos = Math.round(c.min * 60 / distancia);
  return Math.floor(segundos / 60) + ":" + String(segundos % 60).padStart(2, "0");
}

// ¿Se pueden comparar las velocidades? Solo con distancia en los dos y la misma inclinación y nivel
function mismaDificultad(a, b) {
  return !!a.km && !!b.km && (a.inc || 0) === (b.inc || 0) && (a.nivel || 0) === (b.nivel || 0);
}

// Frase que compara un cardio con el anterior del mismo tipo: { texto, mejor }. Sin nada que comparar: null
function compararCardio(c, antes) {
  if (!antes || !c.min) return null;
  if (mismaDificultad(c, antes)) {
    const cambio = Math.round((velocidadVista(c) - velocidadVista(antes)) * 10) / 10;
    if (cambio === 0) return { texto: "Igual de rápido que la última vez", mejor: false };
    return { texto: String(Math.abs(cambio)).replace(".", ",") + " " + unidadDistancia() + "/h más " + (cambio > 0 ? "rápido" : "lento") + " que la última vez", mejor: cambio > 0 };
  }
  const minutos = c.min - antes.min;
  if (minutos === 0) return { texto: "El mismo tiempo que la última vez", mejor: false };
  return { texto: Math.abs(minutos) + " min " + (minutos > 0 ? "más" : "menos") + " que la última vez", mejor: minutos > 0 };
}

// Todos los cardios válidos de una lista de sesiones, del más antiguo al más nuevo
function cardiosDe(lista) {
  const todos = [];
  for (const s of lista) for (const c of (s.cardio || [])) if (cardioValido(c)) todos.push(c);
  return todos;
}

// Las actividades que más haces (de tus últimos 30 cardios), con lo que hiciste la última vez en cada una
function cardioHabitual(cuantas) {
  const nuevos = cardiosDe(estado.sesiones).reverse().slice(0, 30);
  const veces = {}, ultimos = [];
  for (const c of nuevos) {
    if (!veces[c.id]) { veces[c.id] = 0; ultimos.push(c); }
    veces[c.id]++;
  }
  // Si empatan, va antes la más reciente (sort respeta el orden que ya tenían)
  return ultimos.sort(function (a, b) { return veces[b.id] - veces[a.id]; }).slice(0, cuantas);
}

// Minutos de cardio de cada una de las últimas semanas: [{ lunes, min }], la última es la actual
function cardioPorSemana(cuantas) {
  const semanas = [];
  for (let i = cuantas - 1; i >= 0; i--) semanas.push({ lunes: sumarDias(lunesDe(hoy()), -7 * i), min: 0 });
  for (const s of estado.sesiones) {
    const semana = semanas.find(function (x) { return x.lunes === lunesDe(s.fecha); });
    if (semana) semana.min += totalCardio(s).min;
  }
  return semanas;
}

// La actividad con distancia que más has hecho: la primera vez y la última (para ver si vas más rápido)
function mejoraCardio(lista) {
  const conDistancia = cardiosDe(lista).filter(function (c) { return c.km; });
  const porTipo = {};
  for (const c of conDistancia) porTipo[c.id] = (porTipo[c.id] || []).concat([c]);
  let elegidos = [];
  for (const id in porTipo) {
    const ultimo = porTipo[id][porTipo[id].length - 1];
    const iguales = porTipo[id].filter(function (c) { return mismaDificultad(c, ultimo); });
    if (iguales.length > elegidos.length) elegidos = iguales;
  }
  if (elegidos.length < 2) return null;
  return { id: elegidos[0].id, antes: elegidos[0], ahora: elegidos[elegidos.length - 1] };
}

// Total de minutos y km de cardio de una sesión
function totalCardio(s) {
  let min = 0, km = 0;
  for (const c of (s.cardio || [])) {
    if (!cardioValido(c)) continue;
    min += c.min;
    km += c.km || 0;
  }
  return { min: min, km: Math.round(km * 100) / 100 };
}

// Si el entreno es un único cardio, ese cardio (su velocidad va en una casilla). Si no, null:
// la velocidad de bici y correr juntos no diría nada
function cardioUnico(s) {
  return s.ejercicios.length === 0 && s.cardio && s.cardio.length === 1 ? s.cardio[0] : null;
}

// ¿Es un entreno solo de cardio (sin pesas)?
function soloCardio(s) {
  return s.ejercicios.length === 0 && totalCardio(s).min > 0;
}

// Cardio de varias sesiones juntas (para Progreso)
function cardioDeSesiones(lista) {
  let min = 0, km = 0;
  const dias = new Set();                    // dos cardios el mismo día son un día
  for (const s of lista) {
    const t = totalCardio(s);
    if (!t.min) continue;
    min += t.min; km += t.km; dias.add(s.fecha);
  }
  return { min: min, km: Math.round(km * 10) / 10, veces: dias.size };
}

// Guarda un entreno solo de cardio hecho hoy.
// Si hoy ya hay uno, el nuevo cardio se añade a ese (para no tener tres entrenos de cardio en un día).
function guardarCardioSuelto(c) {
  const fecha = hoy();
  let s = estado.sesiones.find(function (x) { return x.fecha === fecha && soloCardio(x); });
  if (s) {
    s.cardio.push(c);
    s.duracion = Math.min(300, totalCardio(s).min);
  } else {
    s = { id: "c" + Date.now(), fecha: fecha, diaIndex: null, diaNombre: "Cardio", duracion: c.min, ejercicios: [], cardio: [c], prs: [] };
    estado.sesiones.push(s);
  }
  const id = s.id;
  recalcularHistorial();
  guardar();
  return estado.sesiones.find(function (x) { return x.id === id; });
}
