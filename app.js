// =====================================================
// APIX GYM · PANTALLAS (todo lo que se pinta y los botones)
// =====================================================

// ---------- Variables de la interfaz ----------
let tab = "inicio";
let pilaDeshacer = [];          // copias de la sesión para poder deshacer
let filtroBib = { texto: "", grupo: "", equipo: "", favoritos: false };
let modoBib = "ver";            // "ver" o a dónde va el ejercicio elegido
let periodo = 28;               // días del periodo en Progreso (0 = todo)
let ejGrafica = "";
let metrica = "rm";
let grupoVolumen = "";
let vistaCarga = "semana";
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
let vistaSocial = "feed";
let postNuevo = "";            // publicación recién creada (se resalta un momento)
let confirmar = "";             // botón que espera un segundo toque
let propuesta = null;           // rutina generada que aún no se ha aceptado
let sesionRecuperada = false;
let cambioEditor = "";
let cambiosFamosa = [];        // ejercicios cambiados al adaptar una rutina famosa
let subProgreso = "resumen";       // pestaña de Progreso: resumen, cuerpo o historial
let medidaGrafica = "brazo";          // ejercicio recién cambiado en el editor de día (se resalta)
let mensajeSugerencia = "";       // frase con el último cambio aplicado a la rutina    // se abrió la app con un entreno a medias

// ---------- Ayudas ----------
function $(id) { return document.getElementById(id); }

// Delante de cada «@usuario» va \u200E, una marca invisible de «izquierda a derecha»:
// sin ella, en darija (que se lee de derecha a izquierda) se vería «usuario@».

// Evita que un texto escrito por el usuario se convierta en HTML
function esc(t) {
  return String(t === undefined || t === null ? "" : t).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

// Texto de los botones −/+ del peso (en libras: 5 lb o 2,5 lb)
function textoPaso(paso) { return usaLibras() ? numero(pesoVista(Math.abs(paso))) + " lb" : numero(paso) + " kg"; }
function kg(n) { return (Math.round(n * 10) / 10).toLocaleString(localeApp()) + " kg"; }
function miles(n) { return Math.round(n).toLocaleString(localeApp()); }

const I = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5 9-10"/></svg>',
  cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  arriba: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 15l6-6 6 6"/></svg>',
  abajo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 9l6 6 6-6"/></svg>',
  cambiar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
  borrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  buscar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  estrella: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  estrellaLlena: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  deshacer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  rayo: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>'
};

// ---------- Insignia de rango (diseño propio de Apix Gym) ----------
// Gema hexagonal con relieve. Cuanto más alto el rango, más adornos:
//   Hierro, Bronce, Plata → 1, 2 o 3 galones
//   Oro, Platino, Esmeralda → estrella y 1, 2 o 3 puntos
//   Diamante, Titán → gema central y alas · Apex → gema, alas, corona y brillo
let contadorInsignia = 0;
function insignia(i, tam) {
  const vacio = i === null || i === undefined;
  let etiqueta = vacio ? "Sin rango" : "Rango " + RANGOS[i].nombre;
  if (tam === "logo") etiqueta = "Apix Gym";          // como logo de la app no es un rango
  let s = '<svg class="badge ' + (tam || "") + '" viewBox="-22 -16 144 140" role="img" aria-label="' + etiqueta + '">';
  const hex = "50,4 94,29 94,83 50,108 6,83 6,29";
  if (vacio) return s + '<polygon points="' + hex + '" fill="var(--surface2)" stroke="var(--surface3)" stroke-width="4" stroke-dasharray="8 6"/>' +
    '<text x="50" y="66" text-anchor="middle" font-size="30" font-weight="700" fill="var(--muted)">–</text></svg>';

  const r = RANGOS[i];
  const id = "ins" + (++contadorInsignia);
  s += '<defs><linearGradient id="' + id + 'c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + r.claro + '"/><stop offset=".55" stop-color="' + r.color + '"/><stop offset="1" stop-color="' + r.oscuro + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + r.color + '"/><stop offset="1" stop-color="' + r.oscuro + '"/></linearGradient></defs>';

  // Brillo de fondo (Apex)
  if (i === 8) s += '<circle cx="50" cy="58" r="60" fill="' + r.color + '" opacity=".18"/>';
  // Alas (Diamante, Titán y Apex)
  if (i >= 6) {
    const ala = function (lado) {
      let t = "";
      for (let k = 0; k < 3; k++) {
        const y = 40 + k * 16, largo = 30 - k * 6;
        const x0 = lado < 0 ? 12 : 88, x1 = x0 + lado * largo;
        t += '<path d="M' + x0 + ',' + y + ' Q' + (x0 + lado * largo * 0.6) + ',' + (y - 10) + ' ' + x1 + ',' + (y - 6) + ' Q' + (x0 + lado * largo * 0.5) + ',' + (y + 6) + ' ' + x0 + ',' + (y + 10) + 'Z" fill="url(#' + id + 'a)" stroke="' + r.oscuro + '" stroke-width="1.5"/>';
      }
      return t;
    };
    s += ala(-1) + ala(1);
  }
  // Pinchos laterales (Titán y Apex)
  if (i >= 7) s += '<polygon points="50,-8 58,6 42,6" fill="url(#' + id + 'a)"/><polygon points="50,120 58,106 42,106" fill="url(#' + id + 'a)"/>';

  // Cuerpo de la gema con facetas
  s += '<polygon points="' + hex + '" fill="url(#' + id + 'c)" stroke="' + r.oscuro + '" stroke-width="3.5"/>' +
    '<polygon points="50,18 82,36 82,76 50,94 18,76 18,36" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>' +
    '<path d="M50,4 L50,18 M94,29 L82,36 M94,83 L82,76 M50,108 L50,94 M6,83 L18,76 M6,29 L18,36" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>' +
    '<polygon points="50,4 94,29 50,40 6,29" fill="#fff" opacity=".18"/>';

  // Emblema central
  const blanco = 'fill="#fff" stroke="' + r.oscuro + '" stroke-width="2.5" stroke-linejoin="round"';
  if (i <= 2) {
    const n = i + 1, alto = n * 14;
    for (let k = 0; k < n; k++) {
      const y = 56 + alto / 2 - k * 14 - 7;
      s += '<polyline points="30,' + (y + 11) + ' 50,' + y + ' 70,' + (y + 11) + '" fill="none" stroke="' + r.oscuro + '" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="30,' + (y + 11) + ' 50,' + y + ' 70,' + (y + 11) + '" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>';
    }
  } else if (i <= 5) {
    // Estrella de 5 puntas
    let p = "";
    for (let k = 0; k < 10; k++) {
      const ang = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 === 0 ? 24 : 10;
      p += (50 + Math.cos(ang) * rad).toFixed(1) + "," + (52 + Math.sin(ang) * rad).toFixed(1) + " ";
    }
    s += '<polygon points="' + p + '" ' + blanco + '/>';
    const n = i - 2;
    for (let k = 0; k < n; k++) s += '<circle cx="' + (50 + (k - (n - 1) / 2) * 12) + '" cy="86" r="4" ' + blanco + '/>';
  } else {
    // Gema central facetada
    s += '<polygon points="50,30 70,48 50,82 30,48" ' + blanco + '/>' +
      '<path d="M30,48 L70,48 M50,30 L42,48 L50,82 L58,48 Z" fill="none" stroke="' + r.oscuro + '" stroke-opacity=".55" stroke-width="1.5"/>';
  }
  // Corona (Apex)
  if (i === 8) s += '<path d="M30,2 L36,-8 L43,0 L50,-12 L57,0 L64,-8 L70,2 Z" fill="#FFD25A" stroke="#9A6A00" stroke-width="2" stroke-linejoin="round"/>';
  return s + '</svg>';
}

// Color para escribir el nombre de un rango. El gris de Hierro del mapa es oscuro y como texto se leía mal.
// ¿Se ve la app en tema claro? (elegido en Ajustes, o el del móvil si está en «Automático»)
function temaClaroActivo() {
  const t = document.documentElement.dataset.theme;
  if (t) return t === "light";
  return !(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
}
// Color para escribir el nombre de un rango. En tema claro, colores como Plata u Oro casi no se leen
// sobre fondo blanco: se usa su tono oscuro.
function colorTextoRango(i) {
  if (i === 0) return "var(--hierro-texto)";
  return temaClaroActivo() ? RANGOS[i].oscuro : RANGOS[i].color;
}
function nombreRango(i) { return i === null || i === undefined ? "Sin rango" : RANGOS[i].nombre; }

// marcarRecords: true (récords de lo que se dibuja) o una lista de sí/no por punto
// tendencia (opcional): otra lista de valores que se dibuja como línea discontinua
let contadorGrafica = 0;
// marcarRecords: pinta en dorado cada punto que supera a todos los anteriores
// elegido y dias (opcional): punto señalado y la fecha de cada punto, para poder tocarlos (acción «punto-graf»)
function graficaLinea(etiquetas, valores, unidad, tendencia, marcarRecords, elegido, dias) {
  if (valores.length < 2) return '<p class="muted">Necesitas al menos 2 registros para ver la gráfica.</p>';
  const W = 340, H = 170, mx = 36, mt = 14, mb = 26;
  const todos = tendencia ? valores.concat(tendencia) : valores;
  const eje = ejeGrafica(Math.min.apply(null, todos), Math.max.apply(null, todos));
  const min = eje.min, max = eje.max;
  function x(i) { return mx + i * (W - mx - 10) / (valores.length - 1); }
  function y(v) { return mt + (max - v) * (H - mt - mb) / (max - min); }
  let pts = "";
  valores.forEach(function (v, i) { pts += x(i).toFixed(1) + "," + y(v).toFixed(1) + " "; });
  let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Gráfica de ' + valores.length + ' registros, de ' + (Math.round(valores[0] * 10) / 10) + ' a ' + (Math.round(valores[valores.length - 1] * 10) / 10) + ' ' + unidad + '">';
  for (const v of eje.marcas) {
    s += '<line x1="' + mx + '" x2="' + (W - 10) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)"/>' +
      '<text x="' + (mx - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="10" fill="var(--muted)">' + v.toLocaleString(localeApp()) + '</text>';
  }
  const idG = "graf" + (++contadorGrafica);
  s += '<defs><linearGradient id="' + idG + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".42"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>' +
    '<polygon class="graf-area" points="' + x(0) + ',' + (H - mb) + ' ' + pts + x(valores.length - 1) + ',' + (H - mb) + '" fill="url(#' + idG + ')"/>' +
    '<polyline class="graf-linea" pathLength="1" points="' + pts + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
  if (tendencia) {
    let ptsT = "";
    tendencia.forEach(function (v, i) { ptsT += x(i).toFixed(1) + "," + y(v).toFixed(1) + " "; });
    s += '<polyline points="' + ptsT + '" fill="none" stroke="var(--good)" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>';
  }
  if (elegido !== undefined) s += '<line x1="' + x(elegido) + '" x2="' + x(elegido) + '" y1="' + mt + '" y2="' + (H - mb) + '" stroke="var(--fg)" stroke-opacity=".45" stroke-dasharray="3 3"/>';
  let maximo = -Infinity;
  valores.forEach(function (v, i) {
    const ult = i === (elegido === undefined ? valores.length - 1 : elegido);
    const record = Array.isArray(marcarRecords) ? marcarRecords[i] : (!!marcarRecords && i > 0 && v > maximo);
    if (v > maximo) maximo = v;
    if (record) s += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="8" fill="var(--oro)" fill-opacity=".25"/>';
    s += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="' + (ult || record ? 5 : 3) + '" fill="' + (record ? "var(--oro)" : (ult ? "var(--pr)" : "var(--accent)")) + '"><title>' + etiquetas[i] + ': ' + (Math.round(v * 10) / 10) + ' ' + unidad + '</title></circle>';
  });
  // El último valor va encima de su punto; si la línea viene de más arriba, debajo (si cabe) para que no lo tape
  const yUlt = y(valores[valores.length - 1]), baja = y(valores[valores.length - 2]) < yUlt - 4;
  const yTexto = baja && yUlt + 18 < H - mb ? yUlt + 18 : yUlt - 10;
  s += '<text x="' + mx + '" y="' + (H - 6) + '" font-size="10" fill="var(--muted)">' + etiquetas[0] + '</text>' +
    '<text x="' + (W - 10) + '" y="' + (H - 6) + '" font-size="10" text-anchor="end" fill="var(--muted)">' + etiquetas[etiquetas.length - 1] + '</text>' +
(elegido !== undefined ? "" :
    '<text x="' + (W - 10) + '" y="' + yTexto + '" paint-order="stroke" stroke="var(--surface)" stroke-width="4" stroke-linejoin="round" font-size="11" font-weight="700" text-anchor="end" fill="var(--fg)">' + (Math.round(valores[valores.length - 1] * 10) / 10).toLocaleString(localeApp()) + ' ' + unidad + '</text>');
  // Zonas para tocar: una franja de arriba abajo por punto, así no hay que acertar en el circulito
  if (dias) {
    const medio = (W - mx - 10) / (valores.length - 1) / 2;
    dias.forEach(function (d, i) {
      const desde = Math.max(0, x(i) - medio), hasta = Math.min(W, x(i) + medio);
      s += '<rect class="toca-punto" data-act="punto-graf" data-a="' + d + '" x="' + desde + '" y="0" width="' + (hasta - desde) + '" height="' + H + '" fill="transparent" role="button" aria-label="' + etiquetas[i] + '"/>';
    });
  }
  return s + '</svg>';
}

// =====================================================
// BIENVENIDA Y CONFIGURACIÓN INICIAL
// =====================================================

// Solo si los datos del móvil se han roto: qué puedes hacer para recuperarlos
function avisoDatosRotos() {
  let roto = null;
  try { roto = localStorage.getItem(CLAVE_DANADO); } catch (e) { }
  if (!roto) return "";
  return '<div class="card stack tight" style="text-align:left;border-color:var(--warn)"><p class="small"><b>No se han podido leer tus datos.</b> No los hemos borrado.</p>' +
    (leerRescate() ? '<button class="btn full" data-act="usar-rescate">Recuperar la última copia</button>' : "") +
    '<p class="muted small">Si tienes cuenta, inicia sesión y vuelven solos. Si no, guarda este archivo y escríbenos.</p>' +
    '<button class="btn-sec full" data-act="guardar-danado">Guardar el archivo</button></div>';
}

function pintarBienvenida() {
  $("tabs").hidden = true;
  const VENTAJAS = [
    ["📋", "Rutina hecha para ti", "Según tus días, tu tiempo y lo que hay en tu gimnasio. La cambias cuando quieras."],
    ["📈", "Sabes cuándo subir peso", "Te dice cuándo toca subir, mantener o bajar, con tus series reales."],
    ["🏆", "Rangos por músculo", "De Hierro a Apex: ves qué músculos van bien y cuáles flojean."],
    ["🎓", "Aprende la técnica", "Cada ejercicio con fotos, animación y los errores típicos."]
  ];
  let v = "";
  for (const x of VENTAJAS) v += '<div class="ventaja"><span class="ventaja-ico" aria-hidden="true">' + x[0] + '</span><div><h3>' + x[1] + '</h3><p class="muted small">' + x[2] + '</p></div></div>';
  const inv = avisoEnlacePendiente();
  $("app").innerHTML =
    '<div class="welcome">' +
      insignia(8, "logo") +
      '<div><h1>Apix Gym</h1><p class="muted" style="font-size:1rem;margin-top:6px">Registra tus entrenos, sigue tu progreso y sube de rango con datos reales.</p></div>' +
      avisoDatosRotos() + inv.html +
      '<div class="ventajas">' + v + '</div>' +
      '<button class="btn" data-act="ir-registro">' + inv.boton + '</button>' +
      '<p class="muted small nota-perfil">Se guarda en este móvil. Luego puedes crear una cuenta gratis para no perder tus entrenos.</p>' +
      '<button class="btn-sec full" data-act="abrir-cuenta" data-a="entrar">☁️ Ya tengo cuenta: iniciar sesión</button>' +
      '<button class="btn-txt" data-act="usar-demo">Entrar como invitado</button>' +
      '<a class="muted small" href="privacidad.html">Privacidad y condiciones de uso</a>' +
      selectorIdioma() +
    '</div>';
}

// Compartir la rutina: imagen + enlace (o solo el enlace). La imagen y el enlace se preparan
// al abrir la hoja, para que al pulsar el botón el menú de compartir salga al momento.
let rutinaParaCompartir = null;
async function hojaCompartirRutina() {
  rutinaParaCompartir = null;
  abrirHoja(cabeceraHoja("Compartir rutina", esc(estado.rutina.nombre)) + '<div class="stack"><p class="muted">Preparando la imagen…</p></div>');
  const url = URL_APP + "#rutina=" + await codigoRutinaCorto(estado.rutina);
  let blob = null;
  try { blob = await crearImagenRutina(estado.rutina); } catch (e) { blob = null; }
  if ($("hoja").hidden) return;                       // la cerró mientras se preparaba
  rutinaParaCompartir = { url: url, blob: blob };
  abrirHoja(cabeceraHoja("Compartir rutina", esc(estado.rutina.nombre)) + '<div class="stack">' +
    (blob ? '<img class="img-compartir" src="' + URL.createObjectURL(blob) + '" alt="Imagen de tu rutina">' : "") +
    '<button class="btn" data-act="rutina-compartir-imagen">📤 Compartir imagen y enlace</button>' +
    '<button class="btn-sec full" data-act="rutina-compartir-enlace">🔗 Solo el enlace</button>' +
    '<p class="muted small">Con el enlace, quien lo abra puede usar tu rutina en su app. La imagen sirve para enseñarla en historias, Reddit o TikTok.</p></div>');
}

// Aviso de la bienvenida cuando llegas con un enlace de un amigo
function avisoEnlacePendiente() {
  const d = typeof leerEnlacePendiente === "function" ? leerEnlacePendiente() : null;
  if (!d) return { html: "", boton: "Crear mi perfil" };
  let titulo, texto, boton = "Crear mi perfil";
  if (d.tipo === "rutina") {
    titulo = d.autor ? esc(d.autor) + " te ha pasado su rutina" : "Te han pasado una rutina";
    texto = "«" + esc(d.nombre) + "» · " + d.dias + (d.dias === 1 ? " día" : " días") + ". Crea tu perfil (1 minuto) y la verás enseguida.";
    boton = "Crear mi perfil y ver la rutina";
  } else {
    titulo = "@" + esc(d.usuario) + " te invita a Apix Gym";
    texto = d.tipo === "u" ? "Crea tu perfil y una cuenta gratis, y le enviamos tu solicitud de amistad." : "Crea tu perfil y os añadimos como amigos.";
  }
  return { boton: boton, html: '<div class="aviso-enlace">' + apixSVG("contento", "sm") + '<div><p class="label" style="color:var(--accent)">Invitación</p><h3>' + titulo + '</h3><p class="muted small">' + texto + '</p></div></div>' };
}

// Botones para elegir idioma (los nombres van en su propio idioma, sin traducir)
function selectorIdioma() {
  let h = '<div class="chips idiomas" data-no-traducir role="group" aria-label="Idioma / Language">';
  for (const k in IDIOMAS) h += '<button class="chip' + (k === IDIOMA_ACTUAL ? " on" : "") + '" data-act="idioma" data-a="' + k + '" lang="' + k + '">' + IDIOMAS[k] + '</button>';
  return h + '</div>';
}

function opciones(lista, actual) {
  let h = "";
  for (const par of lista) h += '<option value="' + par[0] + '"' + (String(par[0]) === String(actual) ? " selected" : "") + '>' + par[1] + '</option>';
  return h;
}

const OP_EXPERIENCIA = [["principiante", "Principiante (menos de 1 año)"], ["intermedio", "Intermedio (1-3 años)"], ["avanzado", "Avanzado (más de 3 años)"]];
const OP_OBJETIVO = [["masa", "Ganar músculo"], ["fuerza", "Más fuerza"], ["condicion", "Más resistencia"], ["activo", "Mantenerme activo"]];
const OP_SEXO = [["", "Elige una opción"], ["hombre", "Hombre"], ["mujer", "Mujer"], ["nd", "Prefiero no decirlo"]];
const OP_LUGAR = [["gimnasio", "Gimnasio"], ["casa", "Casa"], ["calistenia", "Calistenia"]];
const OP_DIAS = [[1, "1 día"], [2, "2 días"], [3, "3 días"], [4, "4 días"], [5, "5 días"], [6, "6 días"], [7, "7 días"]];
const OP_DURACION = [[30, "30 min"], [45, "45 min"], [60, "60 min"], [90, "90 min"]];

// Formulario de perfil (sirve para el registro y para Ajustes)
function formPerfil(p, registro) {
  let eq = "";
  for (const k in EQUIPOS) eq += '<label class="check"><input type="checkbox" name="equipo" value="' + k + '"' + (p.equipo.includes(k) ? " checked" : "") + '>' + EQUIPOS[k] + '</label>';
  return '' +
    '<div class="grid2">' +
      '<label class="f">Nombre<input id="fNombre" value="' + esc(p.nombre) + '" maxlength="30" autocomplete="given-name"></label>' +
      '<label class="f">Usuario<input id="fUsuario" value="' + esc(p.usuario) + '" maxlength="24" placeholder="tu.usuario"' + (p.usuario ? ' data-mano="1"' : "") + '></label>' +
    '</div>' +
    (registro ? '<p class="muted small" style="margin-top:-6px">El usuario se rellena solo con tu nombre. Puedes cambiarlo.</p>' : "") +
    '<label class="f">Sexo<select id="fSexo">' + opciones(OP_SEXO, p.sexo || "") + '</select></label>' +
    '<p class="muted small" style="margin-top:-6px">Solo se usa para ajustar los rangos de fuerza. Nunca se muestra a otros usuarios.</p>' +
    '<div class="grid3">' +
      '<label class="f">Edad<input id="fEdad" type="number" inputmode="numeric" value="' + esc(p.edad) + '"></label>' +
      '<label class="f">Altura (cm)<input id="fAltura" type="number" inputmode="numeric" placeholder="Ej.: 175" value="' + esc(p.altura) + '"></label>' +
      '<label class="f">Peso (' + unidadPeso() + ')<input id="fPeso" type="number" inputmode="decimal" step="0.1" value="' + esc(pesoVista(p.peso)) + '"></label>' +
    '</div>' +
    // Al crear el perfil se eligen arriba, con botones grandes (pintarRegistro)
    (registro ? "" : '<label class="f">Experiencia<select id="fExperiencia">' + opciones(OP_EXPERIENCIA, p.experiencia) + '</select></label>' +
      '<label class="f">Objetivo principal<select id="fObjetivo">' + opciones(OP_OBJETIVO, p.objetivo) + '</select></label>') +
    '<div class="grid2">' +
      '<label class="f">Días por semana<select id="fDias">' + opciones(OP_DIAS, p.dias) + '</select></label>' +
      '<label class="f">Duración<select id="fDuracion">' + opciones(OP_DURACION, p.duracion) + '</select></label>' +
    '</div>' +
    '<label class="f">Dónde entrenas<select id="fLugar" data-cambio="lugar">' + opciones(OP_LUGAR, p.lugar) + '</select></label>' +
    '<div class="stack tight"><span class="label">Equipamiento disponible</span><div class="grid2" id="fEquipo">' + eq + '</div></div>' +
    '<label class="f">Ejercicios que prefieres evitar (opcional)<input id="fEvitar" value="' + esc(p.evitar) + '" placeholder="Ej.: sentadilla, prensa"></label>' +
    '<label class="f">Lesiones o limitaciones (opcional)<textarea id="fLesiones" placeholder="Solo como recordatorio para ti">' + esc(p.lesiones) + '</textarea></label>' +
    '<p class="muted small">La app no hace diagnósticos. Si tienes dolor o una lesión, consulta con un profesional sanitario.</p>' +
    '<p class="err" id="fError"></p>';
}

// Lee y valida el formulario. Devuelve el perfil o null si hay errores.
// edadActual: solo al editar un perfil que ya existe.
function leerPerfil(edadActual) {
  const equipo = [];
  for (const c of document.querySelectorAll('input[name="equipo"]:checked')) equipo.push(c.value);
  const p = {
    nombre: $("fNombre").value.trim(),
    usuario: $("fUsuario").value.trim().toLowerCase().replace(/[^a-z0-9._]/g, ""),
    sexo: $("fSexo").value,
    edad: parseInt($("fEdad").value), altura: parseInt($("fAltura").value), peso: pesoEscrito($("fPeso").value, $("fPeso").defaultValue, edadActual === undefined ? null : estado.perfil.peso),
    experiencia: $("fExperiencia").value || $("fExperiencia").dataset.valor, objetivo: $("fObjetivo").value || $("fObjetivo").dataset.valor,
    dias: parseInt($("fDias").value), duracion: parseInt($("fDuracion").value), lugar: $("fLugar").value,
    equipo: equipo, evitar: $("fEvitar").value.trim(), lesiones: $("fLesiones").value.trim()
  };
  // Cada comprobación dice qué casilla está mal, para llevar a la persona hasta ella
  let error = "", campo = "";
  if (!p.objetivo) { error = "Elige qué quieres conseguir."; campo = "fObjetivo"; }
  else if (!p.experiencia) { error = "Elige cuánta experiencia tienes."; campo = "fExperiencia"; }
  else if (!p.nombre) { error = "Escribe tu nombre."; campo = "fNombre"; }
  else if (!p.usuario || p.usuario.length < 3) { error = "El usuario necesita al menos 3 letras o números."; campo = "fUsuario"; }
  else if (p.usuario.length > 20) { error = "El usuario puede tener como máximo 20 caracteres."; campo = "fUsuario"; }
  else if (!p.sexo) { error = "Elige una opción en Sexo (puedes elegir «Prefiero no decirlo»)."; campo = "fSexo"; }
  else if (!edadPermitida(p.edad, edadActual)) { error = "La edad debe estar entre " + edadMinimaPara(edadActual) + " y 90 años."; campo = "fEdad"; }
  else if (!(p.altura >= 120 && p.altura <= 230)) { error = "Escribe la altura en centímetros y sin comas (por ejemplo, 175)."; campo = "fAltura"; }
  else if (!(p.peso >= 35 && p.peso <= 250)) { error = "El peso debe estar entre 35 y 250 kg."; campo = "fPeso"; }
  else if (p.equipo.length === 0) { error = "Marca al menos un tipo de equipamiento."; campo = "fEquipo"; }
  for (const mal of document.querySelectorAll(".campo-mal")) mal.classList.remove("campo-mal");
  if (campo && $(campo)) {
    $(campo).classList.add("campo-mal");
    $(campo).scrollIntoView({ block: "center", behavior: "smooth" });
    if ($(campo).focus && campo !== "fEquipo") $(campo).focus({ preventScroll: true });
  }
  $("fError").textContent = error;
  return error ? null : p;
}

function pintarRegistro() {
  $("tabs").hidden = true;
  const vacio = { nombre: "", usuario: "", sexo: "", edad: "", altura: "", peso: "", experiencia: "", objetivo: "",
    dias: 3, duracion: 60, lugar: "gimnasio", equipo: ["barra", "mancuernas", "maquina", "polea", "corporal"], evitar: "", lesiones: "" };
  // Desde el modo invitado: se rellenan los datos que ya escribió (la edad y la altura, no: eran de ejemplo)
  const invitado = estado && estado.modo === "demo";
  if (invitado) {
    const g = estado.perfil;
    vacio.nombre = g.nombre === tr("Invitado") ? "" : g.nombre;
    vacio.usuario = g.usuario === "invitado" ? "" : g.usuario;
    vacio.sexo = g.sexo || ""; vacio.peso = pesoCorporalActual() || "";
  }
  $("app").innerHTML = '<div class="stack" style="padding-top:8px">' +
    '<div><h1>Tu perfil</h1><p class="muted" style="margin-top:6px">Con estos datos creamos tu primera rutina. Puedes cambiarlos cuando quieras.</p></div>' +
    (invitado && estado.sesiones.length ? '<div class="card" style="border-color:var(--good)"><p class="small"><b>Tus entrenos se quedan.</b> Todo lo que has hecho como invitado pasa a tu perfil, y sigues con tu rutina.</p></div>' : "") +
    '<div class="card stack tight"><label class="f">🌐 Idioma · Language · Langue<select id="fIdioma" data-no-traducir>' +
      Object.keys(IDIOMAS).map(function (k) { return '<option value="' + k + '"' + (k === IDIOMA_ACTUAL ? " selected" : "") + '>' + IDIOMAS[k] + '</option>'; }).join("") +
      '</select></label><p class="muted small">Puedes cambiarlo cuando quieras en Ajustes.</p></div>' +
    '<div class="card stack"><h3>¿Qué quieres conseguir?</h3><div id="fObjetivo" data-valor="">' + botonesObjetivo("", 'data-act="perfil-elegir" data-a="fObjetivo"') + '</div>' +
      '<h3>¿Cuánta experiencia tienes?</h3><div id="fExperiencia" data-valor="">' + botonesNivel("", 'data-act="perfil-elegir" data-a="fExperiencia"') + '</div></div>' +
    '<div class="card stack">' + formPerfil(vacio, true) + '</div>' +
    '<label class="check priv-ok"><input type="checkbox" id="fPrivacidad"><span>He leído y acepto la <a href="privacidad.html" target="_blank" rel="noopener">política de privacidad y las condiciones</a>. Tengo 16 años o más.</span></label>' +
    '<p class="err" id="fPrivError"></p>' +
    '<button class="btn" data-act="crear-perfil">Crear perfil y rutina</button>' +
    '<button class="btn-txt" data-act="' + (invitado ? "volver-a-entrar" : "volver-bienvenida") + '">Volver</button></div>';
}

// =====================================================
// PANTALLA: INICIO
// =====================================================

function pintarInicio() {
  const p = estado.perfil;
  const semana = diasPorSemana()[lunesDe(hoy())] || 0;
  const pg = puntosGlobal();
  const rg = pg === null ? null : rangoDePuntos(pg);
  const ultima = estado.sesiones[estado.sesiones.length - 1];

  let h = '<div class="head"><div class="grow"><p class="label">' + new Date().toLocaleDateString(localeApp(), { weekday: "long", day: "numeric", month: "long" }) + '</p>' +
    '<h1>Hola, ' + esc(p.nombre) + '</h1></div>' + rachaArribaHtml() +
    '<button class="avatar" data-act="abrir-ajustes" aria-label="Perfil y ajustes">' + esc(p.nombre[0] || "?").toUpperCase() + '<span class="engranaje" aria-hidden="true">⚙</span></button></div>';
  h += rachaAvisoHtml();   // «Te falta 1 entreno esta semana…» (solo si la racha está en peligro)

  if (erroresCarga.length) h += '<div class="card" style="margin-bottom:14px;border-color:var(--warn)"><p class="small"><b>Tus datos tienen algún valor incorrecto</b> (' + esc(erroresCarga[0]) + '). Se han cargado igualmente. Revisa tu perfil en Ajustes y exporta una copia.</p></div>';
  if (recuperadoDeCopia) h += '<div class="card" style="margin-bottom:14px;border-color:var(--warn)"><p class="small"><b>Se recuperaron tus datos de la copia de seguridad</b> porque el archivo principal estaba dañado.</p></div>';
  if (estado.modo === "demo") h += '<div class="row between" style="margin-bottom:14px"><span class="demo-tag">Invitado</span><button class="btn-txt small" data-act="salir-demo">Crear mi perfil</button></div>';

  h += '<div class="stack">';

  // Apix, la mascota
  const apix = estadoMascota();
  if (apix) {
    h += '<div class="apix-card apix-tono-' + apix.humor + '"><button class="apix-boton" data-act="tocar-apix" data-a="' + apix.humor + '" aria-label="Tocar a Apix">' + apixSVG(apix.humor) + '</button>' +
      '<div class="bocadillo"><p class="label">Apix</p><p>' + esc(apix.mensaje) + '</p>' +
      (apix.accion === "ver-retos" ? '<button class="btn-txt small" data-act="ir-retos">Ver mi reto →</button>' : (apix.accion === "nuevo-reto" ? '<button class="btn-txt small" data-act="nuevo-reto">Crear un reto →</button>' : "")) +
      ((apix.humor === "anima" || apix.humor === "enfadado") && estado.rutina && !estado.activa ? '<button class="btn-txt small" data-act="empezar-dia" data-a="' + indiceSiguienteDia() + '">Vamos a entrenar →</button>' : "") +
      '</div></div>' + etapaApixHtml();
  }
  h += avisoMudanzaHtml() + resumenSemanaApixHtml();
  // (El aviso de «los rangos ahora son más exigentes» solo sale en la pestaña Rangos)

  // Entreno en curso o entreno de hoy
  if (estado.activa) {
    h += '<div class="card hero stack tight"><p class="label" style="color:var(--accent)">Entreno en curso</p><h2>' + esc(estado.activa.diaNombre) + '</h2>' +
      '<button class="btn" data-tab="entrenar">Continuar entreno</button></div>';
  } else if (!estado.rutina) {
    h += '<div class="card hero stack tight"><p class="label" style="color:var(--accent)">Sin rutina</p><h2>Crea tu rutina</h2><p class="muted">Te proponemos una según tu objetivo, días y equipamiento.</p>' +
      '<button class="btn" data-act="abrir-generador">Crear rutina</button></div>';
  } else {
    const idx = indiceSiguienteDia();
    const dia = estado.rutina.dias[idx];
    const cal = diasDeEntreno();
    const hoyN = (new Date().getDay() + 6) % 7;
    const primero = faltaPrimerEntreno();          // usuario nuevo: su primer entreno puede ser hoy mismo
    const descanso = !primero && cal.length > 0 && !cal.includes(hoyN);
    // ¿Ya has entrenado hoy? Entonces lo que se enseña es el próximo entreno, no «el de hoy»
    const hechoHoy = estado.sesiones.some(function (x) { return x.fecha === hoy(); });
    // Si el entreno tocaba un día anterior y no se hizo: «Pendiente del jueves»
    const pendiente = diaPendienteRutina();
    let proximo = "";
    if (descanso || hechoHoy) { for (let k = 1; k <= 7; k++) { const d = (hoyN + k) % 7; if (cal.includes(d)) { proximo = NOMBRES_DIAS_SEMANA[d].toLowerCase(); break; } } }
    const titulo = primero && !hechoHoy ? "Tu primer entreno" : hechoHoy ? "✓ Hoy ya has entrenado" + (proximo ? " · próximo: " + proximo : "") : (descanso ? "Hoy toca descanso · próximo: " + proximo : (pendiente ? "Pendiente del " + pendiente : "Entreno de hoy"));
    h += '<div class="card hero stack tight"><div class="row between"><p class="label" style="color:' + (hechoHoy ? "var(--good)" : "var(--accent)") + '">' + titulo + '</p><span class="muted small" style="white-space:nowrap;flex:none">' + dia.ejercicios.length + ' ' + plural(dia.ejercicios.length, "ejercicio", "ejercicios") + '</span></div>' +
      '<h2>' + esc(tituloSinDiaSemana(dia.nombre)) + '</h2>' + fotosDelDia(dia) +
      (!dia.ejercicios.length ? '<button class="btn" data-act="editar-dia" data-a="' + idx + '">+ Añadir ejercicio</button></div>' :      // día vacío: no hay nada que entrenar
      '<button class="' + (descanso || hechoHoy ? "btn-sec full" : "btn") + '" data-act="empezar-dia" data-a="' + idx + '">' + (hechoHoy ? "Entrenar otra vez hoy" : (descanso ? "Entrenar igualmente" : (primero ? "Empezar mi primer entreno" : "Empezar entrenamiento"))) + '</button></div>');

    // Siguiente paso recomendado (primer ejercicio del día)
    if (dia.ejercicios.length > 0) {
      const o = dia.ejercicios[0];
      const rec = recomendar(o.id, o);
      h += '<div class="card row" style="align-items:flex-start"><span style="color:var(--accent);width:22px;flex:none;margin-top:2px">' + I.rayo + '</span>' +
        '<div class="grow stack tight"><p class="label">Siguiente paso · ' + esc(buscarEj(o.id).nombre) + '</p><p>' + esc(rec.motivo) + '</p></div></div>';
    }
  }

  // Aviso: sin cuenta, los entrenos solo están en este móvil (cada 14 días).
  // Va DESPUÉS del entreno de hoy para que el botón «Empezar entrenamiento» se vea sin bajar la pantalla.
  if (necesitaCopia()) {
    const n = sesionesValidas().length;
    // Corto y sin botón morado, para no competir con «Empezar entrenamiento» (la copia manual está en Ajustes)
    h += '<div class="card copia-aviso stack tight"><div class="row" style="gap:10px"><span style="font-size:1.3rem" aria-hidden="true">☁️</span><div class="grow">' +
      '<p class="small"><b>' + (n === 1 ? "Tu entreno solo está en este móvil" : "Tus " + n + " entrenos solo están en este móvil") + '</b></p>' +
      '<p class="muted small">Crea una cuenta gratis para no perder nada.</p></div></div>' +
      '<div class="grid2"><button class="btn-sec small" data-act="posponer-copia">Ahora no</button><button class="btn-sec small" style="color:var(--accent)" data-act="abrir-cuenta" data-a="crear">Crear cuenta</button></div></div>';
  }


  // Racha y rango
  let semanaHtml = "";
  const hoyNum = (new Date().getDay() + 6) % 7;
  const fechas = estado.sesiones.map(function (s) { return s.fecha; });
  // Iniciales de los días según el idioma (lunes primero)
  const iniciales = { es: "LMXJVSD", en: "MTWTFSS", fr: "LMMJVSD", ary: "ثثرخجسح" }[typeof IDIOMA_ACTUAL !== "undefined" ? IDIOMA_ACTUAL : "es"] || "LMXJVSD";
  iniciales.split("").forEach(function (l, i) {
    const f = fechaTexto(hoyNum - i);
    const on = fechas.includes(f);
    semanaHtml += '<div>' + l + '<i class="' + (on ? "on" : "") + (i === hoyNum ? " today" : "") + '">' + (on ? '<span style="color:var(--on-accent)">' + I.check + '</span>' : "") + '</i></div>';
  });
  // Una sola tarjeta: racha, anillo de la semana, días y rango global
  if (DUELOS_ACTIVOS && esPro()) h += tarjetaDuelo();      // duelo de entreno (de momento solo en el modo de prueba)
  h += '<div class="card stack tight"><div class="row between"><div><p class="label">Racha de constancia</p>' +
    '<div class="row" style="gap:6px;align-items:baseline"><span class="big-num num" style="color:var(--fire)">' + rachaSemanas() + '</span><span class="muted">' + plural(rachaSemanas(), "semana", "semanas") + '</span>' +
      (diasDeRacha() ? '<span class="racha-dias ' + llamaDeRacha(diasDeRacha()).clase + '"><span class="llama-emoji">🔥</span> <b class="num">' + diasDeRacha() + '</b> ' + (diasDeRacha() === 1 ? "día" : "días") + '</span>' : "") + '</div>' +
    '<p class="muted small">' + textoRachaSemana(semana, p.dias, minimoSemanal(), rachaSemanas(), rachaPosible()) + '</p></div>' +
    anilloSemana(semana, p.dias, minimoSemanal()) + '</div>' +
    '<div class="week">' + semanaHtml + '</div>' +
    '<button class="row rango-fila" data-tab="rangos" style="text-align:left">' + insignia(rg, "") +
    '<div class="grow stack tight"><div class="row between"><p class="label">Rango global</p><span class="muted small">' +
      (pg === null ? "" : (rg < RANGOS.length - 1 ? progresoRango(pg) + "% hacia " + RANGOS[rg + 1].nombre : "Rango máximo")) + '</span></div><h3>' + nombreRango(rg) + '</h3>' +
    (pg === null ? '<p class="muted small">Completa un entreno para conseguir rango.</p>' : '<div class="bar"><i style="width:' + progresoRango(pg) + '%"></i></div>') + '</div></button></div>';

  // Próximo ascenso: el objetivo más cercano para subir de rango
  const prox = proximoAscenso();
  if (prox) {
    h += '<button class="card row" data-act="ver-rango-ej" data-a="' + prox.id + '" style="text-align:left">' + insignia(prox.rango, "sm") +
      '<div class="grow stack tight"><p class="label" style="color:' + colorTextoRango(prox.rango) + '">Próximo ascenso · ' + RANGOS[prox.rango].nombre + '</p>' +
      '<p><b>' + esc(buscarEj(prox.id).nombre) + '</b>: <span>' + textoAscenso(prox.id, prox.peso, prox.reps) + '</span></p>' +
      '<p class="muted small">Te falta un ' + Math.max(1, Math.round(prox.falta * 100)) + ' % de fuerza en este ejercicio.</p></div></button>';
  }

  // Datos rápidos
  const pesoC = estado.pesoCorporal.length ? estado.pesoCorporal[estado.pesoCorporal.length - 1].kg : null;
  const hace4 = puntosGlobal(fechaTexto(28));
  let fuerza = "—";
  if (pg !== null && hace4 !== null) { const d = pg - hace4; fuerza = (d >= 0 ? "+" : "") + numero(d.toFixed(1)); }   // con coma, como los kilos
  h += '<div class="grid3">' +
    '<div class="card"><p class="label">Peso</p><div class="big-num num">' + (pesoC ? numero(pesoVista(pesoC)) : "—") + '</div><p class="muted small">' + unidadPeso() + '</p></div>' +
    '<div class="card"><p class="label">Fuerza</p><div class="big-num num">' + fuerza + '</div><p class="muted small">pts · 4 sem</p></div>' +
    '<div class="card"><p class="label">Entrenos</p><div class="big-num num">' + sesionesValidas().length + '</div><p class="muted small">en total</p></div>' +
  '</div>';

  // Último entreno (los récords recientes están en Progreso)
  if (ultima) {
    h += '<div class="card stack tight"><button class="stack tight" data-act="ver-sesion" data-a="' + ultima.id + '" style="text-align:left;width:100%;padding:0"><div class="row between"><p class="label">Último entreno</p><span class="muted small">' + fechaBonita(ultima.fecha) + '</span></div>' +
      '<h3>' + esc(ultima.diaNombre) + '</h3><p class="muted num">' + lineaSesion(ultima) +
      (ultima.prs.length ? ' · <span style="color:var(--pr);font-weight:700">' + ultima.prs.length + ' ' + plural(ultima.prs.length, "récord", "récords") + '</span>' : "") + '</p></button></div>';
  }

  // Amigos: los tuyos (con su tarjeta) y, en la demo, su actividad
  const reales = (estado.social.amigosReales || []).slice().sort(function (x, y) { return y.racha - x.racha; }).slice(0, 3);
  const posts = feedVisible().filter(function (x) { return x.autorId !== miId(); }).slice(0, 2);
  h += '<div class="card"><div class="row between"><h3>Amigos</h3><button class="btn-txt small" data-act="ir-amigos">' + (reales.length ? "Ver todos" : "Invitar") + '</button></div>';
  if (reales.length) {
    h += '<div class="list">' + reales.map(function (a) {
      return '<div class="item">' + insignia(a.rango, "sm") + '<div class="grow"><span class="name small">\u200E@' + esc(a.usuario) + '</span><span class="muted small">' + nombreRango(a.rango) + ' · racha ' + a.racha + ' sem</span></div></div>';
    }).join("") + '</div>';
  }
  if (posts.length === 0 && !reales.length) h += '<p class="muted small" style="padding-top:6px">Invita a tus amigos y compara rango y racha.</p>';
  else if (posts.length) {
    h += '<div class="list">';
    for (const x of posts) h += '<div class="item"><div class="avatar" style="width:32px;height:32px;font-size:.85rem">' + esc(nombreDe(x.autorId, x.autorNombre)[0]).toUpperCase() + '</div><div class="grow"><span class="name small">\u200E@' + esc(nombreDe(x.autorId, x.autorNombre)) + '</span><span class="muted small">' + esc(x.texto) + '</span></div></div>';
    h += '</div>';
  }
  h += '</div></div>';
  $("app").innerHTML = h;
}

// =====================================================
// PANTALLA: ENTRENAR
// =====================================================

function pintarEntrenar() {
  if (estado.activa) { pintarSesion(); return; }
  let h = '<div class="head"><div><p class="label">Tu plan</p><h1>Entrenar</h1></div>' +
    '<button class="avatar" data-act="abrir-ajustes" aria-label="Perfil y ajustes">' + esc(estado.perfil.nombre[0] || "?").toUpperCase() + '<span class="engranaje" aria-hidden="true">⚙</span></button></div><div class="stack">';

  // Sin rutina: arriba las tarjetas grandes para crear una.
  // Con rutina: primero tu rutina (lo que usas cada día) y las herramientas debajo, más pequeñas.
  if (!estado.rutina) {
    h += '<div class="grid2 acciones-entreno"><button class="accion-grande" data-act="abrir-generador"><span class="ico">✨</span><b>' + (estado.rutina ? "Nueva rutina" : "Generar rutina") + '</b><span class="muted small">En 3 pasos, a tu medida</span></button>' +
      '<button class="accion-grande" data-act="empezar-libre"><span class="ico">⚡</span><b>Entreno libre</b><span class="muted small">Eliges sobre la marcha</span></button></div>' +
      '<button class="accion-grande fila" data-act="abrir-famosas"><span class="ico">🏆</span><span><b>Rutinas famosas</b><span class="muted small" style="display:block">5×5, PPL, torso y pierna… te digo cuál te va mejor</span></span></button>' +
      '<button class="accion-grande fila" data-act="abrir-cardio" data-a="suelto"><span class="ico">🏃</span><span><b>Cardio</b><span class="muted small" style="display:block">Cinta, bici, elíptica, correr… cuenta para tu racha</span></span></button>' + tarjetaEstiramientos() +
      '<div class="grid2"><button class="btn-sec small" data-act="abrir-biblioteca">Ejercicios</button><button class="btn-sec small" data-act="abrir-gimnasio">Mi gimnasio</button></div>';
  }

  if (!estado.rutina) {
    h += '<div class="card stack tight" style="text-align:center;padding:24px 16px"><h2>Aún no tienes rutina</h2><p class="muted">Créala en 3 pasos o entrena libre.</p><button class="btn" data-act="abrir-generador">Crear mi rutina</button></div>';
  } else {
    const sig = indiceSiguienteDia();
    // Los ajustes recomendados se pueden desactivar en Ajustes (o con «No mostrar más»)
    const sug = estado.ajustes.sugerencias === false ? [] : sugerenciasRutina();
    if (sug.length) {
      // Plegados: se abren al tocarlos, para que tu rutina se vea antes
      h += '<details class="card dia-plegado consejos"><summary><div class="grow"><p class="label" style="color:var(--accent)">💡 Consejos para tu rutina</p><h3>' + sug.length + ' ' + plural(sug.length, "consejo", "consejos") + '</h3></div><span class="flecha" aria-hidden="true">▾</span></summary>' +
        '<div class="stack tight" style="margin-top:6px"><p class="muted small">Salen de tus entrenos. Tú decides si los usas.</p>';
      sug.forEach(function (x, i) {
        h += '<div class="stack tight" style="padding:10px 0;border-top:1px solid var(--line)"><p><b>' + esc(x.texto) + '</b></p><p class="muted small">' + esc(x.motivo) + '</p>' +
          (x.aplicar ? '<button class="btn-sec" data-act="aplicar-sugerencia" data-a="' + i + '">' + esc(x.boton) + '</button>' : "") + '</div>';
      });
      h += '<button class="btn-txt small" data-act="ocultar-sugerencias">No mostrar más consejos</button></div></details>';
    }
    if (mensajeSugerencia) { h += '<div class="card" style="border-color:var(--good)"><p class="small"><b>Cambio aplicado:</b> ' + esc(mensajeSugerencia) + '</p></div>'; mensajeSugerencia = ""; }
    const fd = factorDuracion();
    h += '<div class="row between"><h2>' + esc(estado.rutina.nombre) + ' <button class="btn-txt small" data-act="renombrar-rutina" aria-label="Cambiar nombre">✏️</button></h2><span class="muted small">' + estado.rutina.dias.length + plural(estado.rutina.dias.length, ' día', ' días') + '</span></div>';
    h += miSemanaHtml();
    estado.rutina.dias.forEach(function (d, i) {
      const reales = entrenosDeRutina().filter(function (s) { return s.diaIndex === i && s.diaNombre === d.nombre; });
      const media = reales.length ? Math.round(reales.reduce(function (t, s) { return t + s.duracion; }, 0) / reales.length) : 0;
      // El día de la semana solo se pone si tus días cuadran con los de la rutina; si no, se van turnando
      const diaSemana = semanaCuadraConRutina() && diasDeEntreno()[i] !== undefined ? NOMBRES_DIAS_SEMANA[diasDeEntreno()[i]] + " · " : "";
      const etiqueta = diaSemana + '~' + duracionDia(d, fd) + ' min' + (media ? ' (real: ' + media + ')' : "");
      const titulo = tituloSinDiaSemana(d.nombre);
      // Una fila de fotos pequeñas (como en Inicio) encima de la lista; tocar una abre «Cómo se hace»
      let lista = '<div class="fotos-dia fotos-entrenar">';
      d.ejercicios.forEach(function (o, i) {
        const f = miniaturaDe(o.id);
        lista += '<button class="foto-dia" data-act="info-ej" data-a="' + o.id + '" aria-label="' + esc(buscarEj(o.id).nombre) + '">' +
          (f ? '<img src="' + f + '" alt="" loading="lazy" decoding="async">' : '<span class="num">' + (i + 1) + '</span>') + '</button>';
      });
      lista += '</div><div class="list">';
      for (const o of d.ejercicios) {
        lista += '<div class="item" style="padding:7px 0"><span class="grow small">' + esc(buscarEj(o.id).nombre) + '</span><span class="muted small num">' + o.series + ' × ' + o.repMin + '-' + o.repMax + '</span></div>';
      }
      if (d.ejercicios.length === 0) lista += '<p class="muted small">Sin ejercicios. Pulsa Editar para añadir.</p>';
      lista += '</div>';
      const botones = '<div class="grid2"><button class="btn-sec" data-act="editar-dia" data-a="' + i + '">Editar</button><button class="btn' + (i === sig ? "" : "-sec") + '" data-act="empezar-dia" data-a="' + i + '"' + (d.ejercicios.length ? "" : " disabled") + '>Empezar</button></div>';
      if (i === sig) {
        // El día que toca: abierto y destacado
        h += '<div class="card stack tight hero"><div class="row between"><div><p class="label">' + etiqueta + '</p><h3>' + esc(titulo) + '</h3></div><span class="pill up">Siguiente</span></div>' + lista + botones + '</div>';
      } else {
        // Los demás días: plegados (se abren al tocarlos) para llegar antes al que toca
        h += '<details class="card dia-plegado"><summary><div class="grow"><p class="label">' + etiqueta + '</p><h3>' + esc(titulo) + '</h3></div><span class="muted small">' + d.ejercicios.length + plural(d.ejercicios.length, ' ejercicio', ' ejercicios') + '</span><span class="flecha" aria-hidden="true">▾</span></summary><div class="stack tight" style="margin-top:10px">' + lista + botones + '</div></details>';
      }
    });
    h += '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn-txt" data-act="anadir-dia">+ Añadir día</button><button class="btn-txt" data-act="anadir-dia-postura">🧍 + Día de postura</button><button class="btn-txt" data-act="compartir-rutina">📤 Compartir rutina</button></div>';
    h += '<button class="accion-grande fila" data-act="abrir-cardio" data-a="suelto"><span class="ico">🏃</span><span><b>Cardio</b><span class="muted small" style="display:block">Cinta, bici, elíptica, correr… cuenta para tu racha</span></span></button>' + tarjetaEstiramientos();
    // Herramientas: debajo de la rutina
    h += '<p class="label" style="margin-top:6px">Más opciones</p>' +
      '<div class="grid2"><button class="btn-sec small" data-act="empezar-libre">⚡ Entreno libre</button><button class="btn-sec small" data-act="abrir-generador">✨ Nueva rutina</button></div>' +
      '<div class="grid2"><button class="btn-sec small" data-act="abrir-famosas">🏆 Rutinas famosas</button><button class="btn-sec small" data-act="abrir-biblioteca">Ejercicios</button></div>' +
      '<button class="btn-sec small full" data-act="abrir-gimnasio">Mi gimnasio</button>';
    const antes = rutinaDeAntes();
    if (antes) h += '<button class="btn-sec small full volver-rutina" data-act="rutina-de-antes"><b>' + (confirmar === "rutina-de-antes" ? "¿Seguro? Pulsa otra vez" : "↩ Volver a mi rutina de antes") + '</b><span class="muted">' + esc(antes.rutina.nombre) + '</span></button>';
  }
  $("app").innerHTML = h + '</div>';
}

// ---------- Estiramientos guiados ----------
let est = null;   // { pasos, i, fase: "prep" | "estira", quedan, pausa }
let tEst = null;

function tarjetaEstiramientos() {
  const ult = estado.ajustes.ultimoEstiramiento;
  return '<button class="accion-grande fila" data-act="abrir-estiramientos"><span class="ico">🧘</span><span><b>Estiramientos de postura</b>' +
    '<span class="muted small" style="display:block">' + '<span>' + Math.round(duracionEstiramientos() / 60) + ' min guiados</span>' + (ult === hoy() ? ' · <span>✓ Hechos hoy</span>' : '') + '</span></span></button>';
}

function hojaEstiramientos() {
  pararEstiramientos();
  let h = cabeceraHoja("Estiramientos de postura", "Unos " + Math.round(duracionEstiramientos() / 60) + " min") + '<div class="stack">' +
    '<p class="muted small">Para abrir el pecho y soltar la espalda y la cadera. Hazlos después de entrenar o cuando lleves mucho rato sentado. Estira sin dolor: debe tirar, no doler.</p>' +
    '<div class="lista-orden">' + ESTIRAMIENTOS.map(function (e, k) {
      return '<div class="fila-orden"><span class="orden num">' + (k + 1) + '</span><img class="foto-mini" src="fotos/est-' + e.id + '-2.jpg" alt="">' +
        '<span class="grow"><b class="small">' + e.nombre + '</b><span class="muted small" style="display:block">' + e.zona + '</span></span>' +
        '<span class="muted small num">' + (e.lados ? '2 × ' : '') + e.seg + ' s</span></div>';
    }).join("") + '</div>' +
    '<button class="btn" data-act="empezar-estiramientos">▶ Empezar</button></div>';
  abrirHoja(h);
}

function empezarEstiramientos() {
  est = { pasos: pasosEstiramientos(), i: 0, fase: "prep", quedan: PREPARA_EST, pausa: false };
  pintarEstiramiento();
  clearInterval(tEst);
  tEst = setInterval(tickEstiramientos, 1000);
}

function pararEstiramientos() {
  clearInterval(tEst); tEst = null; est = null;
}

function tickEstiramientos() {
  // Si se ha cerrado la ventana, se para
  if (!est || !$("estReloj")) { pararEstiramientos(); return; }
  if (est.pausa) return;
  est.quedan--;
  if (est.quedan <= 0) {
    if (est.fase === "prep") { est.fase = "estira"; est.quedan = est.pasos[est.i].est.seg; sonar("serie"); }
    else { siguienteEstiramiento(); return; }
    pintarEstiramiento();
    return;
  }
  $("estReloj").textContent = est.quedan;
  // Gato y camello: la foto va cambiando cada 4 segundos
  const p = est.pasos[est.i];
  if (p.est.alterna && est.fase === "estira" && $("estFoto")) $("estFoto").src = "fotos/est-" + p.est.id + "-" + (Math.floor(est.quedan / 4) % 2 ? 1 : 2) + ".jpg";
}

function siguienteEstiramiento() {
  est.i++;
  if (est.i >= est.pasos.length) { terminarEstiramientos(); return; }
  est.fase = "prep"; est.quedan = PREPARA_EST; est.pausa = false;
  if (navigator.vibrate && estado.ajustes.vibracion !== false) navigator.vibrate(80);
  pintarEstiramiento();
}

function pintarEstiramiento() {
  const p = est.pasos[est.i], e = p.est;
  const prep = est.fase === "prep";
  abrirHoja(cabeceraHoja(e.nombre, '<span>' + (est.i + 1) + ' de ' + est.pasos.length + '</span> · <span>' + e.zona + '</span>') + '<div class="stack">' +
    '<div class="barra-progreso"><i style="width:' + Math.round(est.i / est.pasos.length * 100) + '%"></i></div>' +
    '<img id="estFoto" class="est-foto" src="fotos/est-' + e.id + '-2.jpg" alt="">' +
    '<div class="est-reloj' + (prep ? ' prep' : '') + '"><span class="muted small">' + (prep ? "Colócate…" : (p.lado || "Mantén")) + '</span>' +
      '<b id="estReloj" class="num">' + est.quedan + '</b>' + (prep && p.lado ? '<span class="small">' + p.lado + '</span>' : '') + '</div>' +
    '<ol class="small est-pasos">' + e.pasos.map(function (x) { return '<li>' + x + '</li>'; }).join("") + '</ol>' +
    '<div class="grid2"><button class="btn-sec" data-act="pausa-estiramientos">' + (est.pausa ? "▶ Seguir" : "⏸ Pausa") + '</button>' +
    '<button class="btn" data-act="siguiente-estiramiento">Siguiente →</button></div></div>');
}

function terminarEstiramientos() {
  pararEstiramientos();
  estado.ajustes.ultimoEstiramiento = hoy();
  guardar();
  sonar("fin");
  abrirHoja(cabeceraHoja("¡Estiramientos hechos!", "Postura") + '<div class="stack">' +
    (estado.ajustes.mascota !== false ? '<div class="apix-resumen">' + apixSVG("campeon") + '<p><b>¡Muy bien!</b> Tu espalda te lo agradece. Repítelos varias veces por semana para notar el cambio.</p></div>' : "") +
    '<button class="btn" data-act="cerrar-hoja">Cerrar</button></div>');
  if (tab === "entrenar") pintar();
}

// ---------- Cardio ----------
// En el entreno: lo que llevas de cardio y el botón para añadir más
function cardioSesionHtml(a) {
  const lista = a.cardio || [];
  let h = '<div class="card stack tight cardio-sesion"><div class="row between"><p class="label">🏃 Cardio</p>' +
    (lista.length ? '<span class="muted small num">' + totalCardio(a).min + ' min</span>' : "") + '</div>';
  lista.forEach(function (c, i) {
    h += '<div class="row between"><button class="cardio-fila small" data-act="editar-cardio" data-a="' + i + '">' + cardioHtml(c) + '<span class="lapiz">Editar</span></button><button class="icon-btn sm" data-act="quitar-cardio" data-a="' + i + '" aria-label="Quitar">' + I.cerrar + '</button></div>';
  });
  // La duración va por el reloj hasta que terminas: los minutos de cardio no se suman solos
  if (lista.length) h += '<p class="muted small">Termina el entreno cuando acabes el cardio, así cuenta en la duración.</p>';
  return h + '<button class="btn-reemplazar" data-act="abrir-cardio" data-a="sesion" style="margin-top:2px">＋<span>Añadir cardio</span></button></div>';
}

// Hoja para apuntar un cardio. destino: "sesion" (al entreno en curso) o "suelto" (entreno solo de cardio)
// Tiene dos pasos: primero eliges la actividad (id vacío) y después pones los datos
let formCardio = { destino: "suelto", id: "" };
function hojaCardio(destino) {
  if (destino) formCardio = { destino: destino, id: "" };
  const titulo = cabeceraHoja(formCardio.editar >= 0 ? "Editar cardio" : "Apuntar cardio", formCardio.destino === "sesion" ? "Al final del entreno" : "Entreno de cardio");
  abrirHoja(titulo + '<div class="stack">' + (buscarCardio(formCardio.id) ? cardioDatosHtml() : cardioElegirHtml()) + '</div>');
  actualizarRitmo();
}

// Paso 1: lo que sueles hacer y, debajo, el resto de actividades
function cardioElegirHtml() {
  const habitual = cardioHabitual(3);
  let h = "";
  if (habitual.length) {
    h += '<p class="label">Lo que sueles hacer</p>' + habitual.map(function (c) {
      const tipo = buscarCardio(c.id);
      return '<button class="cardio-rep" data-act="cardio-tipo" data-a="' + c.id + '"><span class="ico" aria-hidden="true">' + tipo.icono + '</span>' +
        '<span class="grow"><b>' + tipo.nombre + '</b><span class="muted small num">' + cardioCifrasHtml(c) + '</span></span><span class="fl">Repetir</span></button>';
    }).join("") + '<p class="label" style="margin-top:6px">Otra actividad</p>';
  } else h += '<p class="muted small">Elige qué has hecho.</p>';
  const resto = CARDIO.filter(function (c) { return !habitual.some(function (x) { return x.id === c.id; }); });
  return h + '<div class="cardio-tipos">' + resto.map(function (c) {
    return '<button class="cardio-tipo" data-act="cardio-tipo" data-a="' + c.id + '"><span class="ico" aria-hidden="true">' + c.icono + '</span><span>' + c.nombre + '</span></button>';
  }).join("") + '</div>';
}

// "30 min · 5,3 km": lo mismo que cardioHtml, pero sin el nombre de la actividad
function cardioCifrasHtml(c) { return cardioHtml(c).split(" · ").slice(1).join(" · "); }

// Paso 2: los datos, ya rellenos con los de la última vez, y tu velocidad
function cardioDatosHtml() {
  const tipo = buscarCardio(formCardio.id), anterior = ultimoCardio(tipo.id);
  const editado = formCardio.editar >= 0 ? estado.activa.cardio[formCardio.editar] : null;
  const datos = editado && editado.id === tipo.id ? editado : (anterior || { min: 20 });
  // Una fila con − y +. El número también se puede tocar para escribirlo
  function fila(id, texto, valor, unidad, paso) {
    const v = valor || valor === 0 ? String(valor).replace(".", ",") : "";
    return '<div><label class="label" for="' + id + '">' + texto + '</label><div class="cardio-paso">' +
      '<button data-act="cardio-paso" data-a="' + id + '" data-b="-' + paso + '" aria-label="Menos">−</button>' +
      '<div><input id="' + id + '" class="num" type="text" inputmode="' + (paso < 1 ? "decimal" : "numeric") + '" maxlength="5" placeholder="—" autocomplete="off" value="' + v + '"><span class="muted small">' + unidad + '</span></div>' +
      '<button data-act="cardio-paso" data-a="' + id + '" data-b="' + paso + '" aria-label="Más">+</button></div></div>';
  }
  let h = '<div class="card cardio-act"><span class="ico" aria-hidden="true">' + tipo.icono + '</span><div class="grow"><b>' + tipo.nombre + '</b>' +
    (anterior ? '<p class="muted small"><span>La última vez:</span> <span class="num">' + cardioCifrasHtml(anterior) + '</span></p>' : "") +
    '</div><button class="btn-txt small" data-act="cardio-otra">Cambiar</button></div>' +
    fila("cMin", "Tiempo", formCardio.min || datos.min, "min", 1);
  if (tipo.km) h += fila("cKm", "Distancia (opcional)", distVista(datos.km), unidadDistancia(), 0.1);
  if (tipo.nivel) h += fila("cNivel", "Nivel (opcional)", datos.nivel, "", 1);
  if (tipo.inc) h += fila("cInc", "Inclinación (opcional)", datos.inc, "%", 0.5);
  h += '<div class="card stack tight" id="cardioRitmo" hidden></div><p class="err" id="cardioError"></p>' +
    '<button class="btn full" data-act="guardar-cardio">' + (editado ? "Guardar cambios" : formCardio.destino === "sesion" ? "Añadir al entreno" : "Guardar cardio") + '</button>';
  if (formCardio.destino === "suelto") h += '<p class="muted small">Cuenta como entreno para tu racha y para Apix. No cambia tus rangos de fuerza.</p>';
  return h;
}

// Lo que hay escrito ahora mismo en el formulario
function leerCardio() {
  const leer = function (id) { return $(id) ? $(id).value : ""; };
  return crearCardio(formCardio.id, leer("cMin"), leer("cKm"), leer("cNivel"), leer("cInc"));
}

// Velocidad, ritmo y comparación con la última vez: cambian mientras escribes
function actualizarRitmo() {
  const caja = $("cardioRitmo");
  if (!caja) return;
  $("cardioError").textContent = "";       // al corregir el dato, se quita el aviso
  const c = leerCardio();
  const valido = cardioValido(c), v = velocidadVista(c), ritmo = ritmoVista(c), r = compararCardio(c, ultimoCardio(c.id));
  let h = "";
  if (v) {
    h += '<div class="cardio-cifras"><div><b class="num">' + numero(v) + '</b><span class="muted small">' + unidadDistancia() + '/h</span></div>' +
      (ritmo ? '<div><b class="num">' + ritmo + '</b><span class="muted small">' + (usaMillas() ? "min por milla" : "min por km") + '</span></div>' : "") + '</div>';
  }
  if (r) h += '<p class="small" style="text-align:center;color:' + (r.mejor ? "var(--good)" : "var(--muted)") + '">' + r.texto + '</p>';
  caja.hidden = !valido || !h;
  caja.innerHTML = h;
}

// El último cardio de ese tipo (para poner de ejemplo lo que hiciste)
function ultimoCardio(id) {
  for (let i = estado.sesiones.length - 1; i >= 0; i--) {
    const lista = estado.sesiones[i].cardio || [];
    for (let k = lista.length - 1; k >= 0; k--) if (lista[k].id === id) return lista[k];
  }
  return null;
}

// "52 min · 15 series efectivas · 🏃 20 min" → cada trozo en su <span> para que se traduzca bien
function lineaSesion(s) {
  const partes = ['<span>' + s.duracion + ' min</span>'];
  if (s.ejercicios.length) partes.push('<span>' + s.seriesEfectivas + ' ' + plural(s.seriesEfectivas, "serie efectiva", "series efectivas") + '</span>');
  const c = totalCardio(s);
  if (c.min && s.ejercicios.length) partes.push('<span>🏃 ' + c.min + ' min</span>');
  if (c.min && !s.ejercicios.length) partes.push('<span>' + (s.cardio || []).map(function (x) { return tr(buscarCardio(x.id).nombre); }).join(", ") + '</span>');
  if (c.km) partes.push('<span>' + distTexto(c.km) + '</span>');
  return partes.join(" · ");
}

// ---------- Sesión en curso ----------
// Un ejercicio a la vez: arriba el progreso y los ejercicios para saltar, en el centro la serie actual en grande.
let serieMarcada = "";          // "ei-si" de la última serie completada (para su animación)
let mensajeEntreno = "";        // frase corta de Apix durante el entreno

function numero(n) { return String(n).replace(".", ","); }
const ETIQUETA_TIPO = { drop: "↓", rp: "⏸" };

// Tiempo desde que empezó el entreno: 12:34 (o 1:05:20 si pasa de una hora)
// ---------- Guía: cómo registrar tus series ----------
// Se muestra la primera vez que entrenas (y siempre que pulses «¿Cómo se apunta?»).
// Cada paso resalta una parte de la pantalla y explica para qué sirve.
let pasoGuia = -1;
function pasosGuia() {
  const a = estado.activa;
  // Sin entreno abierto o sin ejercicios no hay guía que enseñar (por ejemplo, si se cancela justo al empezar o se quitan todos)
  if (!a || !a.ejercicios.length) return [];
  const ej = buscarEj(a.ejercicios[ejercicioActual()].id);
  // 4 pasos (antes eran 7): la tabla, qué apuntar, la ayuda para apuntar rápido y completar la serie
  return [
    { sel: ".tabla-series", titulo: "Tu tabla de series", texto: "Cada fila es una serie. Apuntas lo que haces de verdad, serie a serie." },
    { sel: ".ts-fila.foco", titulo: "Kg y reps", texto: comoApuntar(ej).largo, texto2: "En reps, las que te salgan con buena técnica. Si te salen menos de las planeadas, apunta las reales." },
    { sel: ".ts-fila.foco .previa", titulo: "Previa y ajuste rápido", texto: "Previa es lo que hiciste el último día: tócalo para copiarlo. Debajo tienes botones para subir o bajar el peso y las reps sin escribir." },
    { sel: ".ts-fila.foco .tick", titulo: "✓ Completar la serie", texto: "Púlsalo al acabar cada serie: empieza el descanso y pasa sola a la siguiente. Cuando acabes todo, pulsa «Terminar» arriba." }
  ];
}
// Quita la guía de la pantalla (sin marcarla como vista)
function ocultarGuia() {
  document.querySelectorAll(".guia-resalta").forEach(function (x) { x.classList.remove("guia-resalta"); });
  $("guia").hidden = true;
  pasoGuia = -1;
}
function mostrarGuia(paso) {
  document.querySelectorAll(".guia-resalta").forEach(function (x) { x.classList.remove("guia-resalta"); });
  const pasos = pasosGuia();
  if (paso < 0 || paso >= pasos.length) { $("guia").hidden = true; pasoGuia = -1; return; }
  pasoGuia = paso;
  const p = pasos[paso];
  const el = document.querySelector(p.sel);
  if (el) { el.classList.add("guia-resalta"); el.scrollIntoView({ behavior: "smooth", block: "center" }); }
  $("guia").innerHTML = '<div class="guia-caja"><p class="label">Cómo registrar · ' + (paso + 1) + ' de ' + pasos.length + '</p><h3>' + p.titulo + '</h3><p class="small">' + esc(p.texto) + '</p>' + (p.texto2 ? '<p class="small" style="margin-top:4px">' + esc(p.texto2) + '</p>' : "") +
    '<div class="row between" style="margin-top:10px"><button class="btn-txt small" data-act="guia-saltar">Saltar guía</button>' +
    '<button class="btn auto" data-act="guia-siguiente">' + (paso === pasos.length - 1 ? "¡Entendido!" : "Siguiente →") + '</button></div></div>';
  $("guia").hidden = false;
}

// Fotos pequeñas de los ejercicios del día (si alguno no tiene foto, sale su número)
function fotosDelDia(dia) {
  if (!dia.ejercicios.length) return '<p class="muted small">Sin ejercicios. Añádelos en Entrenar.</p>';
  let h = '<div class="fotos-dia">';
  dia.ejercicios.forEach(function (o, i) {
    const f = miniaturaDe(o.id);
    const nombre = esc(buscarEj(o.id).nombre);
    h += '<button class="foto-dia" data-act="info-ej" data-a="' + o.id + '" aria-label="' + nombre + '">' +
      (f ? '<img src="' + f + '" alt="" loading="lazy" decoding="async">' : '<span class="num">' + (i + 1) + '</span>') + '</button>';
  });
  const primero = buscarEj(dia.ejercicios[0].id).nombre;
  return h + '</div><p class="muted small">' + esc(primero) + (dia.ejercicios.length > 1 ? ' <span data-no-traducir>+ ' + (dia.ejercicios.length - 1) + '</span>' : "") + '</p>';
}

// ---------- Mi semana (Entrenar) ----------
// Tarjeta con los 7 días: los de entreno resaltados, con su hora si la tiene
// «Lunes · Pecho y tríceps» → «Pecho y tríceps» (el día de la semana ya sale encima, en la etiqueta)
// Solo quita la primera parte si es un día de la semana; «Día 1 · Torso» se queda igual.
function tituloSinDiaSemana(nombre) {
  const partes = nombre.split("·");
  if (partes.length < 2) return nombre;
  const primera = partes[0].trim().toLowerCase();
  const esDia = NOMBRES_DIAS_SEMANA.some(function (n) { return n.toLowerCase() === primera; });
  if (!esDia) return nombre;
  return partes.slice(1).join("·").trim();
}

function miSemanaHtml() {
  const cal = diasDeEntreno();
  const hoyN = (new Date().getDay() + 6) % 7;
  const avisa = (estado.ajustes.notif || {}).recordatorios !== false && permisoAvisos() === "granted";
  let h = '<button class="card mi-semana" data-act="abrir-semana" style="text-align:left"><div class="row between"><p class="label">📅 Mi semana' + (avisa ? ' · 🔔' : '') + '</p><span class="btn-txt small">Cambiar</span></div><div class="semana-dias">';
  const iniciales = { es: "LMXJVSD", en: "MTWTFSS", fr: "LMMJVSD", ary: "ثثرخجسح" }[typeof IDIOMA_ACTUAL !== "undefined" ? IDIOMA_ACTUAL : "es"] || "LMXJVSD";
  NOMBRES_DIAS_SEMANA.forEach(function (n, i) {
    const toca = cal.includes(i);
    h += '<div class="semana-dia' + (toca ? " toca" : "") + (i === hoyN ? " hoy" : "") + '"><span class="letra" data-no-traducir>' + iniciales[i] + '</span>' +
      '<span class="hora num" data-no-traducir>' + (toca ? (horaDeEntreno(i) || "") : "") + '</span></div>';
  });
  return h + '</div></button>';
}

// Ventana para elegir días, hora (opcional) y aviso de Apix (opcional)
let semOp = null;
function hojaSemana(nueva) {
  if (nueva || !semOp) {
    semOp = { dias: diasDeEntreno().slice(), horas: Object.assign({}, estado.ajustes.horasEntreno || {}),
      avisar: (estado.ajustes.notif || {}).recordatorios !== false && permisoAvisos() === "granted" };
  }
  const n = estado.rutina.dias.length;
  const orden = semOp.dias.slice().sort(function (a, b) { return a - b; });
  let h = cabeceraHoja("Mis días de entreno", "Mi semana") + '<div class="stack">' +
    '<div class="card stack tight"><h3>¿Qué días entrenas?</h3><div class="chips">' +
    NOMBRES_DIAS_SEMANA.map(function (nom, i) {
      return '<button class="chip' + (semOp.dias.includes(i) ? " on" : "") + '" data-act="semana-dia" data-a="' + i + '">' + nom.slice(0, 2) + '</button>';
    }).join("") + '</div><p class="muted small">' + (semOp.dias.length === 1 ? "1 día elegido." : semOp.dias.length + " días elegidos.") +
      (semOp.dias.length && semOp.dias.length !== n ? ' Tu rutina tiene ' + n + plural(n, ' día: lo repetirás cada vez.', ' días: se irán turnando en orden.') : '') + '</p>' +
      (semOp.dias.length === 7 ? '<p class="small" style="color:var(--warn)">Entrenar los 7 días es mucho: el músculo crece cuando descansa. Si notas cansancio o dolores, deja un día libre.</p>' : '') + '</div>';
  if (orden.length) {
    h += '<div class="card stack tight"><h3>¿A qué hora? <span class="muted small">(opcional)</span></h3>';
    orden.forEach(function (d, k) {
      const dr = estado.rutina.dias[k];
      h += '<label class="semana-fila"><span class="grow"><b>' + NOMBRES_DIAS_SEMANA[d] + '</b>' + (dr && semOp.dias.length === n ? '<span class="muted small" style="display:block">' + esc(dr.nombre) + '</span>' : "") + '</span>' +
        '<span class="hora-caja' + (semOp.horas[d] ? "" : " vacia") + '"><span class="hora-pista" aria-hidden="true">+ Hora</span>' +
        '<input type="time" data-hora-dia="' + d + '" value="' + (semOp.horas[d] || "") + '" aria-label="Hora"></span></label>';
    });
    h += '<p class="muted small">Déjala vacía si no tienes hora fija.</p></div>';
  }
  h += '<div class="card stack tight"><label class="check"><input type="checkbox" id="semAvisar"' + (semOp.avisar ? " checked" : "") + '>🔔 Que Apix me avise a esa hora</label>' +
    '<p class="muted small">' + (permisoAvisos() === "no" ? "Este navegador no permite avisos. En iPhone, primero añade la app a la pantalla de inicio."
      : permisoAvisos() === "denied" ? "Has bloqueado los avisos. Actívalos en los ajustes del navegador."
      : "Te llega un aviso los días de entreno, aunque la app esté cerrada. Sin hora puesta, se usa la de Ajustes. Si ese día ya has entrenado, no te avisa.") + '</p></div>' +
    '<p class="err" id="semError"></p><button class="btn" data-act="guardar-semana">Guardar</button></div>';
  abrirHoja(h);
}
// Antes de volver a pintar la ventana, se recogen las horas ya escritas
function leerHorasSemana() {
  for (const inp of document.querySelectorAll("input[data-hora-dia]")) semOp.horas[inp.dataset.horaDia] = inp.value;
  if ($("semAvisar")) semOp.avisar = $("semAvisar").checked;
}

// Anillo de la semana: un círculo que se rellena con cada entreno (verde al cumplir la meta)
// Anillo de la semana: cuenta los entrenos planeados (meta), con una raya blanca en el mínimo para la racha.
// Al llegar al mínimo se vuelve verde y pone «✓ A salvo», y sigue llenándose hasta la meta.
function anilloSemana(hechos, meta, minimo) {
  const r = 30, largo = 2 * Math.PI * r;
  const parte = meta > 0 ? Math.min(1, hechos / meta) : 0;
  const aSalvo = hechos >= minimo;
  // La raya del mínimo: solo mientras no has llegado (cuando el anillo se pone verde ya no hace falta)
  // y solo si el mínimo es menor que la meta (si no, el anillo lleno ya es el mínimo)
  let raya = "";
  if (!aSalvo && minimo > 0 && minimo < meta) {
    const angulo = 2 * Math.PI * (minimo / meta) - Math.PI / 2;      // empieza arriba (las 12 en un reloj)
    const x1 = 36 + 24 * Math.cos(angulo), y1 = 36 + 24 * Math.sin(angulo);
    const x2 = 36 + 36 * Math.cos(angulo), y2 = 36 + 36 * Math.sin(angulo);
    raya = '<line class="raya-minimo" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
  }
  return '<div class="anillo-semana' + (aSalvo ? " cumplida" : "") + '" role="img" aria-label="Esta semana: ' + hechos + ' de ' + meta + '">' +
    '<svg viewBox="0 0 72 72" aria-hidden="true"><circle class="fondo" cx="36" cy="36" r="' + r + '"/>' +
    (parte <= 0 ? "" : '<circle class="avance" cx="36" cy="36" r="' + r + '" stroke-dasharray="' + (largo * parte).toFixed(1) + ' ' + largo.toFixed(1) + '" transform="rotate(-90 36 36)"/>') + raya + '</svg>' +
    '<div class="anillo-num"><span class="num"><b>' + hechos + '</b><span class="muted">/' + meta + '</span></span><span class="label">' + (aSalvo ? "✓ A salvo" : "Semana") + '</span></div></div>';
}

const SEMANA_SIN_TIEMPO = "Esta semana ya no llegas al mínimo. El lunes empiezas de nuevo.";
// Frase bajo la racha: cuánto falta para salvarla (o para empezarla, si aún no hay racha), o que ya está a salvo
function textoRachaSemana(hechos, meta, minimo, racha, posible) {
  const faltan = minimo - hechos;
  const extra = meta - hechos;
  if (faltan > 0 && !posible) return SEMANA_SIN_TIEMPO;
  if (faltan > 0) return "Te falta entrenar " + faltan + plural(faltan, " día", " días") + (racha > 0 ? " para salvar la racha." : " para empezar tu racha.");
  if (extra === 1) return "Racha a salvo. El otro entreno es extra.";
  if (extra > 1) return "Racha a salvo. Los otros " + extra + " son extra.";
  return "Racha a salvo. ¡Semana completa!";
}

// ---------- Etapas de Apix ----------
// Línea bajo la tarjeta de Apix: en qué etapa está y cuánto falta para la siguiente
function etapaApixHtml() {
  const e = etapaApix(), d = datosEtapa(), sig = ETAPAS_APIX[e + 1];
  if (!sig) return '<button class="etapa-apix" data-act="ver-etapas"><span class="label">Apix ' + ETAPAS_APIX[e].nombre + '</span><span class="barra-avance grow"><i style="width:100%"></i></span><span class="muted small">¡Etapa máxima!</span></button>';
  const partes = requisitosEtapa(e + 1, d);
  const media = partes.reduce(function (t, x) { return t + x.parte; }, 0) / partes.length;
  return '<button class="etapa-apix" data-act="ver-etapas"><span class="label">Apix ' + ETAPAS_APIX[e].nombre + '</span>' +
    '<span class="barra-avance grow"><i style="width:' + Math.round(media * 100) + '%"></i></span>' +
    '<span class="muted small">Siguiente: ' + sig.nombre + ' →</span></button>';
}
// Los requisitos de una etapa, con lo que llevas y si ya lo cumples
function requisitosEtapa(e, d) {
  const x = ETAPAS_APIX[e], lista = [];
  lista.push({ texto: x.entrenos + " entrenos", llevas: d.entrenos + " / " + x.entrenos, parte: Math.min(1, d.entrenos / x.entrenos), ok: d.entrenos >= x.entrenos });
  if (e >= 2) lista.push({ texto: "Racha de " + x.racha + " semanas seguidas", llevas: "Tu racha: " + d.rachaActual, parte: Math.min(1, d.rachaActual / x.racha), ok: d.rachaActual >= x.racha });
  else lista.push({ texto: "Racha de " + x.racha + " semanas", llevas: "Tu mejor racha: " + d.racha, parte: Math.min(1, d.racha / x.racha), ok: d.racha >= x.racha });
  if (x.rango) lista.push({ texto: "Rango global " + RANGOS[x.rango].nombre, llevas: "Ahora: " + (d.rango < 0 ? "sin rango" : RANGOS[d.rango].nombre), parte: d.rango < 0 ? 0 : Math.min(1, (d.rango + 1) / (x.rango + 1)), ok: d.rango >= x.rango });
  return lista;
}
// Ventana con las 5 etapas: las conseguidas a color y las siguientes en sombra
function hojaEtapas() {
  const e = etapaApix(), d = datosEtapa();
  let h = cabeceraHoja("Apix crece contigo", "Etapas") + '<p class="muted small" style="margin-bottom:12px">Para que Apix evolucione hay que cumplirlo todo: entrenos, constancia y fuerza. No es fácil: muy poca gente llega a Leyenda.</p><p class="small" style="color:var(--warn);margin:-4px 0 12px">⚠️ Desde Fuerte, si pierdes la racha, Apix vuelve a Aprendiz.</p><div class="etapas-lista">';
  ETAPAS_APIX.forEach(function (x, i) {
    const tiene = i <= e;
    h += '<div class="etapa' + (tiene ? " hecha" : "") + (i === e ? " actual" : "") + '">' + apixSVG(i === e ? "orgulloso" : "contento", "", i) +
      '<div class="grow stack tight"><h3>' + x.nombre + (i === e ? ' <span class="pill up">Tu Apix</span>' : '') + '</h3>';
    if (i === 0) h += '<p class="muted small">Al empezar</p>';
    else h += '<div class="requisitos">' + requisitosEtapa(i, d).map(function (r) {
      return '<p class="small' + (r.ok || tiene ? " ok" : "") + '"><span aria-hidden="true">' + (r.ok || tiene ? "✓ " : "🔒 ") + '</span>' + r.texto + (r.ok || tiene ? "" : ' <span class="muted"><span aria-hidden="true">· </span>' + r.llevas + '</span>') + '</p>';
    }).join("") + '</div>';
    h += '</div></div>';
  });
  abrirHoja(h + '</div>');
}

// ---------- Resumen del domingo ----------
// Domingo y lunes, Apix te cuenta tu semana (la que acaba o la que acabó ayer) en 3 frases
function resumenSemanaApixHtml() {
  const hoyF = hoy(), dS = new Date(hoyF + "T12:00:00").getDay();       // 0 = domingo, 1 = lunes
  const lunes = semanaDelResumen(hoyF);
  if (!lunes) return "";
  if (estado.ajustes.resumenSemanaVisto === lunes || estado.ajustes.mascota === false) return "";
  const semana = sesionesValidas().filter(function (s) { return s.fecha >= lunes && s.fecha <= sumarDias(lunes, 6); });
  const anterior = sesionesValidas().filter(function (s) { return s.fecha >= sumarDias(lunes, -7) && s.fecha < lunes; });
  if (!semana.length && !anterior.length) return "";
  const meta = estado.perfil.dias || 3;
  const records = semana.reduce(function (t, s) { return t + (s.prs || []).length; }, 0);
  const kilos = function (l) { return l.reduce(function (t, s) { return t + (s.volumen || 0); }, 0); };
  // Músculos principales que no has trabajado esta semana
  const tocados = {};
  for (const s of semana) for (const e of s.ejercicios) if (e.series.some(function (x) { return x.hecha; })) tocados[buscarEj(e.id).grupo] = true;
  const hechos = diasPorSemana(semana)[lunes] || 0;             // días distintos
  const olvidados = GRUPOS_PRINCIPALES.filter(function (g) { return !tocados[g]; }).map(function (g) { return GRUPOS[g].toLowerCase(); });
  const frases = [];
  // 1. Cómo ha ido
  if (!semana.length) frases.push(dS === 1 ? "La semana pasada no entrenaste. No pasa nada: lo importante es volver." : "Esta semana no has entrenado. No pasa nada: lo importante es volver.");
  else if (hechos >= meta) frases.push("¡Semana cumplida! " + hechos + " de " + meta + " días" + (records ? " y " + records + (records === 1 ? " récord." : " récords.") : "."));
  else frases.push("Has entrenado " + hechos + " de " + meta + " días" + (records ? " y has batido " + records + (records === 1 ? " récord." : " récords.") : "."));
  // 2. Qué ha mejorado o qué ha faltado
  if (semana.length && anterior.length && kilos(semana) > kilos(anterior) * 1.05) frases.push("Has movido un " + Math.round((kilos(semana) / kilos(anterior) - 1) * 100) + " % más de peso que la semana anterior.");
  else if (semana.length && olvidados.length && olvidados.length <= 4) frases.push("Te ha faltado trabajar: " + olvidados.join(", ") + ".");
  // 3. El plan
  if (dS === 1) frases.push(hechos >= meta ? "Esta semana, a por lo mismo: " + meta + " días." : "Esta semana: " + meta + " días. ¡Tú puedes!");
  else frases.push(hechos >= meta ? "La que viene, a por lo mismo: " + meta + " días." : "Para la que viene: " + meta + " días. ¡Tú puedes!");
  return '<div class="card resumen-semana">' + apixSVG(hechos >= meta ? "orgulloso" : "anima", "s") +
    '<div class="grow stack tight"><div class="row between"><p class="label">Tu semana con Apix</p><button class="btn-txt small cerrar-x" data-act="cerrar-semana-apix" aria-label="Cerrar">✕</button></div>' +
    frases.map(function (f) { return '<p class="small">' + esc(f) + '</p>'; }).join("") + '</div></div>';
}

// Ventana de confirmación antes de terminar (para no terminar sin querer)
function hojaTerminar() {
  const a = estado.activa;
  let hechas = 0, total = 0;
  for (const e of a.ejercicios) for (const x of e.series) { total++; if (x.hecha) hechas++; }
  const faltan = total - hechas;
  abrirHoja(cabeceraHoja("¿Terminar el entreno?", esc(a.diaNombre)) + '<div class="stack">' +
    '<p>Llevas <b>' + hechas + ' de ' + total + plural(total, ' serie', ' series') + '</b> en <b>' + tiempoEntreno() + '</b>.</p>' +
    (faltan ? '<p class="small" style="color:var(--warn)">Te quedan ' + faltan + ' serie' + (faltan > 1 ? "s" : "") + ' sin hacer. No contarán.</p>' : '<p class="small" style="color:var(--good)">✓ Has completado todas las series.</p>') +
    '<button class="btn" data-act="terminar-si">Sí, terminar</button>' +
    '<button class="btn-sec full" data-act="cerrar-hoja">Seguir entrenando</button></div>');
}

function tiempoEntreno() {
  const seg = Math.max(0, Math.floor((Date.now() - estado.activa.inicio) / 1000));
  const h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = seg % 60;
  const dos = function (n) { return String(n).padStart(2, "0"); };
  return h ? h + ":" + dos(m) + ":" + dos(s) : m + ":" + dos(s);
}

function pintarSesion() {
  const a = estado.activa;
  const minutos = Math.round((Date.now() - a.inicio) / 60000);
  let hechas = 0, total = 0;
  for (const e of a.ejercicios) for (const s of e.series) { total++; if (s.hecha) hechas++; }
  const ei = ejercicioActual();
  const hora = ultimoGuardado ? ultimoGuardado.toLocaleTimeString(localeApp(), { hour: "2-digit", minute: "2-digit" }) : "";

  let h = (sesionAntigua() ? '<div class="card stack tight" style="margin-bottom:12px;border-color:var(--warn)"><p class="small"><b>Empezó hace más de 12 horas.</b> Termínalo o descártalo.</p></div>' : "") +
    (sesionRecuperada && !sesionAntigua() ? '<div class="card" style="margin-bottom:12px;border-color:var(--good)"><p class="small"><b>Entreno recuperado.</b> Seguía guardado.</p></div>' : "") +
    '<div class="head"><div class="grow"><p class="label">Entreno en curso' + (hora ? ' · <span style="color:var(--good)">guardado ' + hora + '</span>' : "") + '</p><h1 style="font-size:1.4rem">' + esc(a.diaNombre) + '</h1></div>' +
    '<button class="icon-btn" data-act="deshacer" aria-label="Deshacer"' + (pilaDeshacer.length ? "" : " disabled") + '>' + I.deshacer + '</button>' +
    '<button class="btn auto btn-terminar" data-act="terminar"' + (hechas || totalCardio(a).min ? "" : " disabled") + '>Terminar</button></div>';

  // Progreso del entreno y salto rápido entre ejercicios
  const pct = total ? Math.round(hechas / total * 100) : 0;
  h += '<div class="progreso-entreno"><div class="row between"><span class="cronometro" aria-label="Tiempo de entreno">⏱ <b id="cronometro" class="num">' + tiempoEntreno() + '</b></span>' +
    '<span class="small"><b>' + hechas + ' de ' + total + plural(total, ' serie', ' series') + '</b> <span class="muted">· ' + pct + ' %</span></span></div>' +
    '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
    // El primer botón de la fila cambia el orden (a la vista, no escondido en «Más opciones»)
    '<div class="chips saltos">' + (a.ejercicios.length > 1 ? '<button class="chip chip-ej chip-orden" data-act="ordenar-sesion" aria-label="Cambiar el orden">↕ Orden</button>' : "") + a.ejercicios.map(function (e, i) {
      const n = e.series.filter(function (s) { return s.hecha; }).length;
      const lleno = n === e.series.length && n > 0;
      return '<button class="chip chip-ej' + (i === ei ? " on" : "") + (lleno ? " hecho" : "") + '" data-act="ir-ej" data-a="' + i + '">' + (lleno ? "✓ " : (i + 1) + ". ") + esc(tr(buscarEj(e.id).nombre)) + (e.superserie ? " ⇄" : "") + '</button>';
    }).join("") + '</div></div>';

  if (BOLSILLO_ACTIVO && esPro()) h += '<button class="btn-sec full" data-act="bolsillo-entrar" style="margin:0 0 10px">🔊 Modo bolsillo <span class="muted small">· prueba</span></button>';
  if (estado.perfil.lesiones) h += '<p class="muted small" style="margin:0 0 10px">Recuerda: ' + esc(estado.perfil.lesiones) + '. Para si notas dolor.</p>';

  if (ei < 0) {
    h += '<div class="card stack tight" style="text-align:center;padding:26px 16px"><h3>Entreno vacío</h3><p class="muted">Añade el primer ejercicio.</p></div>';
  } else {
    h += tarjetaEjercicio(ei);
  }

  h += '<button class="btn-sec full" data-act="anadir-a-sesion" style="padding:14px;margin-top:12px">+ Añadir ejercicio</button>' + cardioSesionHtml(a) +
    '<button class="btn-txt btn-danger" data-act="cancelar-sesion" style="margin-top:6px">' + (confirmar === "cancelar-sesion" ? "Pulsa otra vez para descartar" : "Descartar entreno") + '</button>';
  $("app").innerHTML = h;
  serieMarcada = "";
  centrarChipActual();
}

// Mueve la fila de ejercicios de arriba para que se vea el ejercicio en el que estás
function centrarChipActual() {
  const fila = document.querySelector(".chips.saltos");
  const actual = fila ? fila.querySelector(".chip-ej.on") : null;
  if (!actual) return;
  const desde = actual.getBoundingClientRect().left - fila.getBoundingClientRect().left;
  fila.scrollLeft += desde - (fila.clientWidth - actual.offsetWidth) / 2;
}

function tarjetaEjercicio(ei) {
  const a = estado.activa;
  const e = a.ejercicios[ei];
  const ej = buscarEj(e.id);
  const rec = recomendar(e.id, e.objetivo);
  const pr = puntosEjercicio(e.id);
  const record = mejorSerie(e.id);
  const etiqueta = { subir: ["up", "Subir"], mantener: ["keep", "Mantener"], bajar: ["down", "Bajar"], empezar: ["keep", "Empezar"] }[rec.accion];
  const fotosEj = fotosDe(e.id);
  const si = serieEnFoco(e);
  const hechasEj = e.series.filter(function (s) { return s.hecha; }).length;

  let h = '<div class="card ejercicio-foco" id="tarjetaEj">' +
    '<div class="ex-head">' + (fotosEj ? '<button class="foto-mini" data-act="info-ej" data-a="' + e.id + '" aria-label="Ver técnica"><img src="' + miniaturaDe(e.id) + '" alt="" decoding="async"></button>' : insignia(pr === null ? null : rangoDePuntos(pr), "sm")) +
    '<div class="grow"><p class="label">Ejercicio ' + (ei + 1) + ' de ' + a.ejercicios.length + (e.superserie ? ' · superserie con el siguiente' : (ei > 0 && a.ejercicios[ei - 1].superserie ? ' · superserie con el anterior' : "")) + '</p><h3>' + esc(ej.nombre) + '</h3>' +
    '<p class="muted small num">' + e.objetivo.series + ' × ' + e.objetivo.repMin + '-' + e.objetivo.repMax + ' · descanso ' + e.objetivo.descanso + ' s</p>' +
    lineaAjusteMaquina(e.id) +
    (BANCO[e.id] ? '<p class="small banco-linea">🪑 <span>' + BANCO[e.id][0] + '</span></p>' : "") +
    (AGARRE[e.id] ? '<p class="small banco-linea">✋ <span>' + TIPOS_AGARRE[AGARRE[e.id]].nombre + '</span></p>' : "") +
    (record ? '<p class="small" style="color:var(--pr);font-weight:700">Récord: ' + textoMarca(e.id, record.peso, record.reps) + '</p>' : "") + '</div>' +
    '<div class="stack tight" style="gap:6px"><button class="icon-btn sm fav' + (estado.favoritos.includes(e.id) ? " on" : "") + '" data-act="fav-sesion" data-a="' + e.id + '" aria-label="' + (estado.favoritos.includes(e.id) ? "Quitar de favoritos" : "Añadir a favoritos") + '">' + (estado.favoritos.includes(e.id) ? "★" : "☆") + '</button>' +
    '<button class="icon-btn sm" data-act="info-ej" data-a="' + e.id + '" aria-label="Cómo se hace">' + I.info + '</button></div></div>' +
    // Reemplazar a la vista: por si la máquina está ocupada o no la hay en tu gimnasio
    '<button class="btn-reemplazar" data-act="sustituir-sesion" data-a="' + ei + '">' + I.cambiar + '<span>Reemplazar ejercicio</span></button>';

  // Sugerencia de progresión (corta)
  h += '<div class="rec"><span class="pill ' + etiqueta[0] + '">' + etiqueta[1] + '</span><div class="grow"><p>' + esc(rec.motivo) + '</p>' +
    (rec.accion !== "mantener" && ej.equipo !== "corporal" ? '<button class="btn-txt small" data-act="aplicar-peso" data-a="' + ei + '" data-b="' + rec.peso + '">' + (pesosDistintos(ultimaVez(e.id)) ? 'Usar los pesos recomendados' : 'Usar ' + kgTexto(rec.peso) + ' kg') + '</button>' : "") + '</div></div>';

  // Apix con una frase corta, solo en momentos clave
  const frase = mensajeEntreno || fraseApixEntreno(ei, si);
  if (frase && estado.ajustes.mascota !== false) h += '<div class="apix-entreno">' + apixSVG(mensajeEntreno.indexOf("récord") >= 0 ? "celebra" : "anima", "xs") + '<p class="small"><b>Apix:</b> ' + esc(frase) + '</p></div>';
  mensajeEntreno = "";

  // Series de calentamiento (no cuentan). Solo antes de empezar las series de trabajo.
  if (estado.ajustes.calentamiento !== false && !e.sinCalentamiento && hechasEj === 0) {
    const pesoTrabajo = (e.series.find(function (x) { return !x.tipo; }) || e.series[0]).peso;
    const cal = seriesCalentamiento(e.id, pesoTrabajo);
    if (cal.length) {
      const hechos = e.calHecho || [];
      const textoCal = function (c, k) { return (ej.equipo === "barra" && c.peso === 20 && k === 0 ? "Barra sola" : kgTexto(c.peso) + " kg") + ' × ' + c.reps; };
      // Las primeras veces sale abierto; después, plegado en una línea para llegar antes a las series
      const abierto = e.calAbierto === undefined ? sesionesValidas().length < 3 : e.calAbierto;
      if (abierto) {
        h += '<div class="calentamiento"><div class="row between"><button class="label cal-titulo" data-act="cal-plegar" data-a="' + ei + '">🔥 Calentamiento · no cuenta</button><button class="btn-txt small" data-act="cal-ocultar" data-a="' + ei + '">Ocultar</button></div><div class="cal-filas">' +
          cal.map(function (c, k) {
            return '<button class="cal-fila' + (hechos[k] ? " hecha" : "") + '" data-act="cal-marcar" data-a="' + ei + '" data-b="' + k + '"><span class="cal-check">' + (hechos[k] ? "✓" : "") + '</span><span class="num">' + textoCal(c, k) + '</span></button>';
          }).join("") + '</div><p class="muted small">Prepara músculos y articulaciones. Peso ligero y sin llegar al fallo.</p></div>';
      } else {
        h += '<button class="calentamiento plegado" data-act="cal-plegar" data-a="' + ei + '"><span>🔥</span><span class="grow small num">' +
          cal.map(function (c, k) { return '<span>' + textoCal(c, k) + '</span>'; }).join(" · ") + '</span><span aria-hidden="true">▾</span></button>';
      }
    }
  }

  // Tabla de series: cada fila se edita directamente y se completa con ✓
  const paso = pasoPeso(ej);
  h += (ej.asistido ? '<p class="small" style="color:var(--warn);margin-top:10px">Los kg son ayuda: cuantos menos, más difícil.</p>' : "") +
    (ayudaPesoVisible(ej) ? '<div class="ayuda-registro"><span>ⓘ ' + comoApuntar(ej).corto + '</span><button class="btn-txt small" data-act="guia-series">¿Cómo se apunta?</button></div>' : "") +
    '<div class="tabla-series series-lista" role="table" aria-label="Series de ' + esc(ej.nombre) + '">' +
    '<div class="ts-cab" role="row"><span>Serie</span><span>Previa</span><span>' + (ej.asistido ? "Ayuda" : "Kg") + '</span><span>Reps</span><span></span></div>';
  e.series.forEach(function (x, j) {
    const antes = seriePrevia(e, j), previa = antes ? numero(pesoVista(antes.peso)) + "×" + antes.reps : "—";
    const clase = (x.hecha ? " done" : "") + (j === si ? " foco" : "") + (serieMarcada === ei + "-" + j ? " recien" : "");
    h += '<div class="serie-fila ts-fila' + clase + '" role="row">' +
      '<button class="n" data-act="foco-serie" data-a="' + ei + '" data-b="' + j + '" aria-label="Serie ' + (j + 1) + '">' + (ETIQUETA_TIPO[x.tipo] || (j + 1)) + '</button>' +
      (previa === "—" ? '<span class="previa num">—</span>' : '<button class="previa num" data-act="copiar-anterior" data-a="' + ei + '" data-b="' + j + '" title="Copiar la marca anterior">' + previa + '</button>') +
      '<input type="text" inputmode="decimal" autocomplete="off" value="' + numero(pesoVista(x.peso)) + '" data-in="peso" data-e="' + ei + '" data-s="' + j + '" aria-label="Kilos serie ' + (j + 1) + '"' + (x.hecha ? " readonly" : "") + '>' +
      '<input type="number" inputmode="numeric" min="0" value="' + x.reps + '" data-in="reps" data-e="' + ei + '" data-s="' + j + '" aria-label="Repeticiones serie ' + (j + 1) + '"' + (x.hecha ? " readonly" : "") + '>' +
      '<button class="tick" data-act="marcar" data-a="' + ei + '" data-b="' + j + '" aria-label="' + (x.hecha ? "Desmarcar" : "Completar") + ' serie ' + (j + 1) + '">' + I.check + '</button></div>';
    // Debajo de la serie actual: ajuste rápido con botones grandes
    if (j === si) {
      h += '<div class="ajuste-rapido">' +
        '<button data-act="paso" data-a="' + ei + '" data-b="' + j + '" data-c="peso:-' + paso + '">−' + textoPaso(paso) + '</button>' +
        '<button data-act="paso" data-a="' + ei + '" data-b="' + j + '" data-c="peso:' + paso + '">+' + textoPaso(paso) + '</button>' +
        '<button data-act="paso" data-a="' + ei + '" data-b="' + j + '" data-c="reps:-1">−1 rep</button>' +
        '<button data-act="paso" data-a="' + ei + '" data-b="' + j + '" data-c="reps:1">+1 rep</button></div>' +
        (usaBarraOlimpica(ej) ? '<p class="muted small ts-nota discos-linea" data-no-traducir>' + esc(textoDiscos(x.peso)) + '</p>' : '') +
        (e.series.length > 1 ? '<button class="btn-txt small btn-danger borrar-serie" data-act="borrar-serie" data-a="' + ei + '" data-b="' + j + '">🗑 Borrar serie ' + (j + 1) + '</button>' : '');
      if (x.tipo) h += '<p class="muted small ts-nota">' + (x.tipo === "drop" ? (ej.asistido ? "Serie descendente: más ayuda y sin descanso." : "Serie descendente: menos peso y sin descanso.") : "Descanso-pausa: 15 s y las reps que puedas.") + '</p>';
    }
    if (x.error) h += '<p class="err small ts-nota">' + esc(x.error) + '</p>';
    else if (x.sospechosa && !x.confirmada) h += '<div class="row small ts-nota" style="color:var(--warn)"><span class="grow">⚠ ' + esc(x.aviso) + '</span><button class="btn-txt small" data-act="confirmar-serie" data-a="' + ei + '" data-b="' + j + '">Es correcto</button></div>';
  });
  h += '</div>';
  h += '<button class="btn-sec full anadir-serie" data-act="serie-mas" data-a="' + ei + '">+ Añadir serie</button>';
  if (si < 0) h += '<div class="panel-serie hecho"><p><b>✓ Ejercicio completado</b></p>' +
      (ei < a.ejercicios.length - 1 ? '<button class="btn" data-act="ir-ej" data-a="' + (ei + 1) + '">Siguiente ejercicio →</button>' : '<button class="btn" data-act="terminar">Terminar entreno</button>') + '</div>';
  const especialPendiente = e.series.some(function (x) { return x.tipo && !x.hecha; });
  if (hechasEj > 0 && !especialPendiente) {
    // Sin peso no hay nada que bajar: ahí solo sale descanso-pausa
    const ultimaHecha = e.series.filter(function (x) { return x.hecha; }).pop();
    const sePuedeBajar = pesoDescendente(ej, ultimaHecha.peso) !== null;
    h += '<div class="tools series-botones">' + (sePuedeBajar ? '<button class="btn-sec small" data-act="drop-set" data-a="' + ei + '">+ Serie descendente</button>' : "") +
      '<button class="btn-sec small" data-act="rest-pause" data-a="' + ei + '">+ Descanso-pausa</button></div>' +
      '<p class="muted small ayuda-tipos">' + (sePuedeBajar ? (ej.asistido ? '<b>Descendente:</b> pones más ayuda y sigues sin descansar. ' : '<b>Descendente:</b> bajas el peso y sigues sin descansar. ') : "") + '<b>Descanso-pausa:</b> 15 s de pausa y más reps con el mismo peso.</p>';
  }

  // Historial rápido del ejercicio
  const historial = [];
  for (let k = 0; k < 3; k++) { const u = ultimaVez(e.id, k); if (u) historial.push(u); }
  if (historial.length) {
    h += '<div class="historial-rapido"><p class="label">Últimas veces</p>' + historial.map(function (u) {
      return '<p class="small num"><span class="muted">' + fechaBonita(u.fecha) + '</span> ' + u.todas.map(function (x) { return numero(pesoVista(x.peso)) + '×' + x.reps; }).join(" · ") + '</p>';
    }).join("") + '</div>';
  }

  // Anterior / Siguiente
  h += '<div class="grid2 nav-ej"><button class="btn-sec" data-act="ir-ej" data-a="' + (ei - 1) + '"' + (ei > 0 ? "" : " disabled") + '>← Anterior</button>' +
    '<button class="btn-sec" data-act="ir-ej" data-a="' + (ei + 1) + '"' + (ei < a.ejercicios.length - 1 ? "" : " disabled") + '>Siguiente →</button></div>';

  // Más opciones
  h += '<details class="mas-opciones"><summary>Más opciones</summary><div class="tools">' +
    '<button class="btn-sec small" data-act="guia-series">¿Cómo se apunta?</button>' +
    '<button class="btn-sec small" data-act="serie-menos" data-a="' + ei + '"' + (e.series.length > 1 ? "" : " disabled") + '>− Quitar última serie</button>' +
    (ei < a.ejercicios.length - 1 ? '<button class="btn-sec small" data-act="superserie" data-a="' + ei + '">' + (e.superserie ? "Quitar superserie" : "Superserie con el siguiente") + '</button>' : "") +
    (a.ejercicios.length > 1 ? '<button class="btn-sec small" data-act="ordenar-sesion">↕ Cambiar el orden</button>' : "") +
    '<button class="icon-btn sm btn-danger" data-act="quitar-ej" data-a="' + ei + '" aria-label="Quitar">' + I.borrar + '</button></div>' +
    '<div class="tools"><label class="check small" style="padding:7px 10px"><input type="checkbox" data-in="molestias" data-e="' + ei + '"' + (e.molestias ? " checked" : "") + '>Molestias</label>' +
    '<label class="check small" style="padding:7px 10px"><input type="checkbox" data-in="cambio" data-e="' + ei + '"' + (e.cambio ? " checked" : "") + '>Otra máquina o técnica</label></div>' +
    '<textarea aria-label="Notas del ejercicio" data-in="nota" data-e="' + ei + '" placeholder="Notas (opcional)" style="margin-top:10px;min-height:42px">' + esc(e.nota) + '</textarea></details>';
  return h + '</div>';
}

// Frases cortas de Apix en momentos clave del entreno (no en cada serie)
function fraseApixEntreno(ei, si) {
  const a = estado.activa;
  const e = a.ejercicios[ei];
  if (si < 0) return "";
  const pendientesEj = e.series.filter(function (s) { return !s.hecha; }).length;
  const quedanOtros = a.ejercicios.some(function (x, i) { return i !== ei && x.series.some(function (s) { return !s.hecha; }); });
  if (pendientesEj === 1 && !quedanOtros) return "¡Última serie del entreno! Dalo todo.";
  if (pendientesEj === 1 && e.series.length > 1) return "¡Vamos con esa última serie!";
  if (!quedanOtros && si === 0 && a.ejercicios.length > 1 && !apixEntrenador()) return apixChulo() ? FRASES_CHULO_ENTRENO.ultimo : "Último ejercicio. ¡Termina fuerte!";
  // (Entrenador) Al empezar un ejercicio: el objetivo de peso y reps de hoy
  if (apixEntrenador() && si === 0 && !e.series[0].hecha) return entrenadorInicio(e);
  // (Chulo) Al empezar un ejercicio en el que llevas semanas con el mismo peso
  if (apixChulo() && si === 0 && !e.series[0].hecha) {
    const m = semanasMismoPeso(e.id);
    if (m.semanas >= 4 && e.series[0].peso === m.peso) return rellenar(mensajeDelDia(BURLAS_APIX.mismoPeso, hoy()), { semanas: m.semanas });
  }
  return "";
}

// Texto "Siguiente: …" que se muestra durante el descanso
function textoSiguiente() {
  const a = estado.activa;
  if (!a) return "";
  const ei = ejercicioActual();
  if (ei < 0) return "";
  const e = a.ejercicios[ei];
  const si = serieEnFoco(e);
  if (si < 0) return "¡Entreno completado! Pulsa Terminar.";
  const s = e.series[si];
  return buscarEj(e.id).nombre + " · " + (s.tipo === "drop" ? "serie descendente" : (s.tipo === "rp" ? "descanso-pausa" : "serie " + (si + 1))) + " · " + textoMarca(e.id, s.peso, s.reps);
}

// Guarda una copia de la sesión antes de cambiarla (para Deshacer)
function copiaSesion() {
  pilaDeshacer.push(JSON.stringify(estado.activa));
  if (pilaDeshacer.length > 20) pilaDeshacer.shift();
}

// =====================================================
// PANTALLA: RANGOS
// =====================================================

function pintarRangos() {
  const pg = puntosGlobal();
  const rg = pg === null ? null : rangoDePuntos(pg);
  let h = '<div class="head"><div><p class="label">Clasificación</p><h1>Rangos</h1></div><button class="btn-txt small" data-act="como-rangos">¿Cómo funciona?</button></div><div class="stack">';

  h += avisoRangosNuevosHtml();

  // Global: insignia, cuánto falta para el siguiente y qué hacer para subir
  h += '<div class="card hero stack" style="align-items:center;text-align:center">' +
    '<div class="insignia-brillo"' + (rg === null ? "" : ' style="--c:' + RANGOS[rg].color + '"') + '>' + insignia(rg, "lg") + '</div>' +
    '<div><p class="label">Rango global</p><h1>' + nombreRango(rg) + '</h1></div>';
  if (pg !== null) {
    h += '<div style="width:100%" class="stack tight"><div class="bar"><i style="width:' + (rg < 8 ? progresoRango(pg) : 100) + '%"></i></div>' +
      '<p class="muted small">' + (rg < 8 ? "Llevas el " + progresoRango(pg) + " % del camino a " + RANGOS[rg + 1].nombre : "Has llegado al rango máximo") + '</p></div>';
    h += '<p style="text-align:left;width:100%"><b>' + esc(consejoGlobal(pg)) + '</b></p>';
    const hace4 = puntosGlobal(fechaTexto(28));
    if (hace4 !== null && Math.abs(pg - hace4) >= 0.5) {
      const sube = pg > hace4;
      h += '<p class="small" style="width:100%;text-align:left;color:' + (sube ? "var(--good)" : "var(--warn)") + ';font-weight:700">' + (sube ? "↑ Has mejorado en las últimas 4 semanas" : "↓ Has bajado un poco en las últimas 4 semanas") + '</p>';
    }
  } else h += '<p class="muted">Completa tu primer entreno para obtener rango.</p>';
  h += '</div>';

  // Ranking por grupo muscular: ordenado de mejor a peor y bien visible
  const datosG = [];
  for (const g in GRUPOS) datosG.push({ g: g, p: puntosGrupo(g) });
  const ordenados = datosG.slice().sort(function (a, b) { return (b.p === null ? -1 : b.p) - (a.p === null ? -1 : a.p); });
  // Plegado (cerrado) para que Rangos no sea tan larga: el mapa corporal ya enseña lo mismo con colores
  h += '<details class="card dia-plegado"><summary><div class="grow"><h3>Tus músculos</h3><span class="muted small">De más fuerte a más flojo</span></div><span class="flecha" aria-hidden="true">▾</span></summary><div class="list" style="margin-top:8px">';
  ordenados.forEach(function (d, pos) {
    const ri = d.p === null ? null : rangoDePuntos(d.p);
    h += '<button class="item ranking-fila" data-act="ver-grupo" data-a="' + d.g + '"><span class="pos num">' + (d.p === null ? "–" : pos + 1) + '</span>' + insignia(ri, "sm") +
      '<div class="grow stack tight" style="gap:4px"><div class="row between"><span class="name">' + GRUPOS[d.g] + '</span><span class="small" style="color:' + (ri === null ? "var(--muted)" : colorTextoRango(ri)) + ';font-weight:800">' + nombreRango(ri) + '</span></div>' +
      (d.p === null ? '<span class="muted small">Sin datos todavía</span>'
        : '<div class="bar"><i style="width:' + (ri < RANGOS.length - 1 ? progresoRango(d.p) : 100) + '%;background:' + RANGOS[ri].color + '"></i></div>' +
          '<span class="muted small">' + (ri < RANGOS.length - 1 ? progresoRango(d.p) + '% hacia ' + RANGOS[ri + 1].nombre : "Rango máximo") + '</span>') + '</div></button>';
  });
  h += '</div></details>';

  // Escala de los 9 rangos: el tuyo resaltado, los que aún no tienes atenuados
  h += '<div class="card stack"><div class="row between"><h3>Los 9 rangos</h3><span class="muted small">De principiante a élite</span></div><div class="escala">';
  RANGOS.forEach(function (r, i) {
    const clase = rg === i ? "actual" : (rg !== null && i < rg ? "logrado" : "bloqueado");
    h += '<div class="escalon ' + clase + '">' + insignia(i, "md") + '<b style="color:' + colorTextoRango(i) + '">' + r.nombre + '</b>' + (rg === i ? '<span class="pill up">Tú</span>' : "") + '</div>';
  });
  h += '</div></div>';

  // Mapa corporal
  h += '<div class="card stack"><div class="row between"><h3>Mapa corporal</h3><span class="muted small">Toca un músculo</span></div>' + mapaCorporal() +
    '<div class="row wrap" style="gap:6px;justify-content:center">';
  RANGOS.forEach(function (r, i) { h += '<span class="row small" style="gap:4px"><i style="width:10px;height:10px;border-radius:3px;background:' + r.color + ';display:inline-block"></i>' + r.nombre + '</span>'; });
  h += '</div></div>';

  // Mejores y a mejorar
  const conDatos = ejerciciosHechos().map(function (id) { return { id: id, p: puntosEjercicio(id) }; }).sort(function (a, b) { return b.p - a.p; });
  if (conDatos.length) {
    // Tus mejores y A mejorar: solo ejercicios básicos (en abdomen y accesorios los rangos no son fiables).
    // Si aún no has hecho ningún básico, se usan todos.
    const basicos = conDatos.filter(function (d) { const e = buscarEj(d.id); return e.compuesto && e.grupo !== "abdominales"; });
    const paraComparar = basicos.length ? basicos : conDatos;
    h += '<div class="grid2"><div class="card stack tight"><p class="label" style="color:var(--good)">Tus mejores</p>';
    for (const d of paraComparar.slice(0, 3)) h += '<p class="small"><b>' + esc(buscarEj(d.id).nombre) + '</b><br><span class="muted">' + nombreRango(rangoDePuntos(d.p)) + '</span></p>';
    h += '</div><div class="card stack tight"><p class="label" style="color:var(--warn)">A mejorar</p>';
    const sinDatos = datosG.filter(function (d) { return d.p === null; }).map(function (d) { return GRUPOS[d.g]; });
    for (const d of paraComparar.slice(-2).reverse()) h += '<p class="small"><b>' + esc(buscarEj(d.id).nombre) + '</b><br><span class="muted">' + nombreRango(rangoDePuntos(d.p)) + '</span></p>';
    if (sinDatos.length) h += '<p class="small"><b>Sin datos</b><br><span class="muted">' + sinDatos.slice(0, 4).join(", ") + '</span></p>';
    h += '</div></div>';

    // Por ejercicio
    h += '<details class="card dia-plegado"><summary><h3 class="grow">Rango de cada ejercicio</h3><span class="muted small">' + conDatos.length + '</span><span class="flecha" aria-hidden="true">▾</span></summary><div class="list" style="margin-top:8px">';
    for (const d of conDatos) {
      const ri = rangoDePuntos(d.p);
      h += '<button class="item" data-act="ver-rango-ej" data-a="' + d.id + '">' + insignia(ri, "sm") + '<div class="grow stack tight" style="gap:4px"><div class="row between"><span class="name">' + esc(buscarEj(d.id).nombre) + '</span><span class="muted small">' + RANGOS[ri].nombre + '</span></div><div class="bar"><i style="width:' + progresoRango(d.p) + '%"></i></div></div></button>';
    }
    h += '</div></details>';
  }

  // El historial de ascensos ya no se enseña aquí (ocupaba mucho). Los ascensos se siguen guardando.
  $("app").innerHTML = h + '</div>';
}

// Una frase que dice qué hacer para subir (lo más importante primero)
function consejoGlobal(pg) {
  const n = sesionesValidas().length;
  if (n < 5 && pg >= 35) return "Completa " + (5 - n) + (5 - n === 1 ? " entreno más" : " entrenos más") + " para poder pasar de " + RANGOS[rangoDePuntos(35)].nombre + ".";
  if (n < 15 && pg >= 67) return "Completa " + (15 - n) + (15 - n === 1 ? " entreno más" : " entrenos más") + " para poder pasar de " + RANGOS[rangoDePuntos(67)].nombre + ".";
  const sinDatos = GRUPOS_PRINCIPALES.filter(function (g) { return puntosGrupo(g) === null; });
  if (sinDatos.length) return "Para subir, entrena también: " + sinDatos.map(function (g) { return GRUPOS[g]; }).join(", ");
  const grupos = GRUPOS_PRINCIPALES.map(function (g) { return { g: g, p: puntosGrupo(g) }; }).sort(function (a, b) { return a.p - b.p; });
  return "Para subir, mejora tus músculos más flojos: " + unirConY(GRUPOS[grupos[0].g], GRUPOS[grupos[1].g]) + ".";
}

// Aviso (una sola vez) a quien ya tenía entrenos: los rangos ahora son más exigentes
const FECHA_RANGOS_V3 = "2026-11-15";
function avisoRangosNuevosHtml() {
  if (estado.ajustes.rangosV3Visto || estado.modo === "demo") return "";
  if (!estado.sesiones.some(function (x) { return x.fecha < FECHA_RANGOS_V3; })) return "";
  return '<div class="card stack tight" style="border-color:var(--accent)"><h3>Los rangos ahora son más exigentes</h3>' +
    '<p class="small">Antes se llegaba arriba demasiado pronto. Ahora cada rango vale más: Apex es nivel de élite. Si has bajado de rango, tu fuerza es la misma; lo que ha cambiado es la vara de medir, y es igual para todos.</p>' +
    '<button class="btn-sec small" data-act="cerrar-aviso-rangos">Entendido</button></div>';
}

function colorGrupo(g) {
  const p = puntosGrupo(g);
  return p === null ? SIN_COLOR : RANGOS[rangoDePuntos(p)].color;
}

// =====================================================
// PANTALLA: PROGRESO
// =====================================================


// ---------- Progreso: ayudas para el resumen, los ejercicios clave y el mapa ----------

// Mejor 1RM estimada de cada día en el periodo (en la unidad que ve el usuario), de más antiguo a más nuevo
function mejoresPorDia(id) {
  const ej = buscarEj(id);
  const porDia = {};
  for (const s of seriesDe(id)) {
    if (!enPeriodo(s.fecha, periodo)) continue;
    const v = pesoVista(rm1Mostrado(cargaSerie(ej, s.peso, s.fecha), s.reps));
    if (porDia[s.fecha] === undefined || v > porDia[s.fecha]) porDia[s.fecha] = v;
  }
  return Object.keys(porDia).sort().map(function (f) { return porDia[f]; });
}

// Los ejercicios que más has hecho en el periodo (como mucho 4), con su marca y cuánto ha cambiado
function ejerciciosClave() {
  const lista = [];
  for (const id of ejerciciosHechos()) {
    const valores = mejoresPorDia(id);
    if (valores.length === 0) continue;
    const ultimo = valores[valores.length - 1];
    lista.push({ id: id, veces: valores.length, valores: valores, ultimo: ultimo, cambio: ultimo - valores[0] });
  }
  lista.sort(function (a, b) { return b.veces - a.veces; });
  return lista.slice(0, 4);
}

// Mini gráfica de una línea (para las tarjetas de ejercicios clave)
function miniGrafica(valores) {
  if (valores.length < 2) return '<svg class="mini-graf" viewBox="0 0 80 28"></svg>';
  const min = Math.min.apply(null, valores), max = Math.max.apply(null, valores);
  const rango = max - min || 1;
  let puntos = "";
  valores.forEach(function (v, i) {
    const x = 2 + i * 76 / (valores.length - 1);
    const y = 25 - (v - min) * 22 / rango;
    puntos += x.toFixed(1) + "," + y.toFixed(1) + " ";
  });
  return '<svg class="mini-graf" viewBox="0 0 80 28" aria-hidden="true"><polyline points="' + puntos + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}

// Cuántas semanas abarca el periodo (para sacar la media semanal)
function semanasDelPeriodo(ses) {
  const todas = sesionesValidas();
  if (!todas.length) return 1;
  let desde = todas[0].fecha;                                  // tu primer entreno
  if (periodo && fechaTexto(periodo - 1) > desde) desde = fechaTexto(periodo - 1);
  return Math.max(1, (diasEntre(desde, hoy()) + 1) / 7);
}

const COLOR_NIVEL = { poco: "var(--danger)", bien: "var(--good)", mucho: "var(--accent)" };

// Una vez al mes, Apix te cuenta cómo te fue el mes que acaba de terminar.
// Sale la primera semana del mes (días 1 a 7) y se puede cerrar con la ✕.
function resumenMesApixHtml() {
  const mes = mesDelResumen();
  if (!mes) return "";
  const d = datosDelMes(mes);
  if (!d.entrenos) return "";
  const antes = datosDelMes(mesAnterior(mes)).entrenos;
  const frases = frasesDelMes(d.entrenos, antes);
  if (d.mejor) frases.push("Tu mejor avance: +" + (Math.round(pesoVista(d.mejor.sube) * 10) / 10).toLocaleString(localeApp()) + " " + unidadPeso() + " en " + buscarEj(d.mejor.id).nombre + ".");
  const humor = antes && d.entrenos < antes ? "anima" : "contento";
  return '<div class="card resumen-apix">' + apixSVG(humor, "s") + '<div class="stack" style="gap:6px">' +
    '<div class="row between"><p class="label">Tu mes de ' + nombreMes(mes) + '</p><button class="btn-txt small cerrar-x" data-act="cerrar-mes-apix" aria-label="Cerrar">✕</button></div>' +
    '<p class="resumen-texto">' + frases.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join(" ") + '</p>' +
    '<button class="btn-sec compartir-mes" data-act="compartir-mes">📸 Compartir mi mes de ' + nombreMes(mes) + '</button></div></div>';
}

// Tarjeta "Tus ejercicios clave": los que más haces, con su marca y cuánto has subido
function ejerciciosClaveHtml(clave) {
  if (!clave.length) return "";
  let h = '<div class="card stack"><h3>Tus ejercicios clave</h3><p class="muted small">Tu 1RM estimado. Toca uno para ver su gráfica.</p>';
  for (const c of clave) {
    let cambio;
    if (c.veces < 2) cambio = '<span class="muted">1 entreno</span>';
    else if (Math.abs(c.cambio) < 0.05) cambio = '<span class="muted">Sin cambios</span>';
    else cambio = '<span class="' + (c.cambio > 0 ? "sube" : "baja") + '">' + (c.cambio > 0 ? "+" : "−") + (Math.round(Math.abs(c.cambio) * 10) / 10).toLocaleString(localeApp()) + ' ' + unidadPeso() + '</span>';
    h += '<button class="clave" data-act="ver-clave" data-a="' + c.id + '">' +
      '<span class="clave-nombre"><b>' + esc(buscarEj(c.id).nombre) + '</b></span>' +
      miniGrafica(c.valores) +
      '<span class="clave-num num"><b>' + (Math.round(c.ultimo * 10) / 10).toLocaleString(localeApp()) + ' ' + unidadPeso() + '</b>' + cambio + '</span></button>';
  }
  return h + '<button class="btn-txt small" data-act="ver-evolucion" style="align-self:center">📈 Ver otro ejercicio</button></div>';
}

// Mapa del cuerpo: cada músculo coloreado según las series que le das a la semana
function mapaProgresoHtml(cuenta, semanas, olvidados) {
  let hayDatos = false;
  for (const g in cuenta) if (cuenta[g] > 0) hayDatos = true;
  // Sin entrenos en el periodo, el muñeco sale gris (no en rojo, que desanima)
  if (!hayDatos) {
    return '<div class="card stack"><h3>Músculos trabajados</h3>' + mapaCorporal(function () { return SIN_COLOR; }, "grupo-progreso") +
      '<p class="muted small">Cuando entrenes, cada músculo se pintará de un color según lo que lo trabajas.</p></div>';
  }
  function colorDe(g) { return COLOR_NIVEL[nivelMusculo(g, cuenta[g] / semanas)]; }
  // Las explicaciones van plegadas en «¿Qué significa?» para que la tarjeta ocupe menos
  let h = '<div class="card stack"><h3>Músculos trabajados</h3>' +
    mapaCorporal(colorDe, "grupo-progreso") +
    '<div class="row wrap leyenda"><span><i style="background:var(--danger)"></i>Poco</span><span><i style="background:var(--good)"></i>Bien</span><span><i style="background:var(--accent)"></i>Mucho</span></div>' +
    '<details><summary class="small">¿Qué significa?</summary>' +
      '<p class="muted small">Series efectivas a la semana de cada músculo (media del periodo). Toca un músculo para ver sus semanas.</p>' +
      '<p class="muted small">Para ganar músculo, lo normal es dar a cada músculo entre 6 y 20 series a la semana (menos en abdomen, antebrazos, gemelos y aductores).</p></details>' +
    '<details><summary class="small">Ver los números</summary>';
  let max = 1;
  for (const g in cuenta) max = Math.max(max, cuenta[g] / semanas);
  for (const g in GRUPOS) {
    const v = Math.round(cuenta[g] / semanas * 10) / 10;
    h += '<div class="musculo"><span>' + GRUPOS[g] + '</span><div class="bar"><i style="width:' + (v / max * 100) + '%;background:' + colorDe(g) + '"></i></div><span class="num muted" style="text-align:right">' + v.toLocaleString(localeApp()) + '</span></div>';
  }
  return h + '<p class="muted small">Una serie cuenta 1 para el músculo principal y 0,5 para los que ayudan.</p></details></div>';
}

// ---------- 6) Calendario de constancia: las últimas 12 semanas, un cuadrado por día ----------
function calendarioConstanciaHtml() {
  const entrenados = {};
  for (const s of sesionesValidas()) entrenados[s.fecha] = true;
  const inicio = sumarDias(lunesDe(hoy()), -77);           // lunes de hace 11 semanas
  let h = '<div class="card stack"><h3>Tu constancia</h3><div class="calendario">';
  // Inicial de cada día de la semana en el idioma de la app (L, M, X... o M, T, W...)
  const letras = [];
  for (let i = 0; i < 7; i++) letras.push(new Date(sumarDias(inicio, i) + "T12:00:00").toLocaleDateString(localeApp(), { weekday: "narrow" }));
  let dias = 0;
  for (let fila = 0; fila < 7; fila++) {
    h += '<span class="cal-letra">' + letras[fila] + '</span>';
    for (let semana = 0; semana < 12; semana++) {
      const f = sumarDias(inicio, semana * 7 + fila);
      let clase = "cal-dia";
      if (f > hoy()) clase += " futuro";
      else if (entrenados[f]) { clase += " hecho"; dias++; }
      if (f === hoy()) clase += " hoy";
      h += '<span class="' + clase + '" title="' + fechaBonita(f) + '"></span>';
    }
  }
  const texto = dias === 0 ? "Cada día que entrenes se pintará aquí." : dias + " " + plural(dias, "día entrenado", "días entrenados") + " en las últimas 12 semanas. ¡No rompas la cadena!";
  return h + '</div><p class="muted small">' + texto + '</p></div>';
}

// ---------- 7) Peso total levantado, comparado con cosas reales ----------
const EQUIVALENCIAS = [
  [150000, "ballena azul", "ballenas azules", "🐋"],
  [5000, "elefante", "elefantes", "🐘"],
  [1200, "coche", "coches", "🚗"],
  [450, "oso polar", "osos polares", "🐻‍❄️"],
  [40, "perro grande", "perros grandes", "🐕"]
];
function equivalenciaPeso(kgTotal) {
  for (const e of EQUIVALENCIAS) {
    const n = Math.floor(kgTotal / e[0]);
    if (n >= 1) return "Lo mismo que levantar " + (n === 1 ? "1 " + e[1] : n + " " + e[2]) + " " + e[3];
  }
  return "";
}
function pesoTotalHtml(ses) {
  let total = 0;
  for (const s of ses) total += s.volumen || 0;
  if (total <= 0) return "";
  const eq = equivalenciaPeso(total);
  return '<div class="card peso-total"><p class="label">Peso total levantado</p><div class="big-num num">' + miles(pesoVista(total)) + ' ' + unidadPeso() + '</div>' +
    (eq ? '<p>' + eq + '</p>' : "") + '</div>';
}

// ---------- 8) Peso corporal: tendencia y consejo según tu objetivo ----------
// Media de cada valor con los anteriores (hasta "n"), para suavizar los altibajos del día a día
function mediaMovil(valores, n) {
  return valores.map(function (v, i) {
    const trozo = valores.slice(Math.max(0, i - n + 1), i + 1);
    let suma = 0;
    for (const x of trozo) suma += x;
    return suma / trozo.length;
  });
}

// Cuántos kg al mes cambia tu peso (recta que mejor se ajusta a los pesos de los últimos 60 días)
function cambioPesoMensual() {
  const lista = estado.pesoCorporal.filter(function (x) { return x.fecha >= fechaTexto(60); });
  if (lista.length < 3) return null;
  if (diasEntre(lista[0].fecha, lista[lista.length - 1].fecha) < 14) return null;
  const xs = lista.map(function (x) { return diasEntre(lista[0].fecha, x.fecha); });
  const ys = lista.map(function (x) { return x.kg; });
  let mx = 0, my = 0;
  for (let i = 0; i < xs.length; i++) { mx += xs[i]; my += ys[i]; }
  mx /= xs.length; my /= ys.length;
  let arriba = 0, abajo = 0;
  for (let i = 0; i < xs.length; i++) { arriba += (xs[i] - mx) * (ys[i] - my); abajo += (xs[i] - mx) * (xs[i] - mx); }
  return abajo === 0 ? 0 : arriba / abajo * 30;          // kg por día × 30 días
}

function consejoPesoHtml() {
  const c = cambioPesoMensual();
  if (c === null) return '<p class="muted small">Pésate al menos 3 veces en 2 semanas (mejor por la mañana) para ver hacia dónde va tu peso.</p>';
  const obj = estado.perfil.objetivo;
  const cifra = (c > 0 ? "+" : "") + (Math.round(pesoVista(c) * 10) / 10).toLocaleString(localeApp()) + " " + unidadPeso();
  let texto, color = "var(--good)";
  const meta = metaDePeso(), rapido = pesoCorporalActual() * PESO_RAPIDO / 100 * 30 / 7;      // kg al mes a partir de los que es rápido
  if (meta < 0) {
    if (c < -rapido) { texto = "Bajas muy rápido. Más despacio se mantiene mejor: come un poco más."; color = "var(--warn)"; }
    else if (c < -0.1) texto = "Vas bien: bajas poco a poco, hacia tu meta.";
    else { texto = "Tu peso aún no baja. Ten paciencia y mira la tendencia de varias semanas."; color = "var(--warn)"; }
  } else if (obj === "masa" || meta > 0) {
    if (c < 0.25) { texto = meta > 0 ? "Tu peso aún no sube hacia tu meta. Come algo más cada día." : "Para ganar masa te conviene subir un poco. Come algo más cada día."; color = "var(--warn)"; }
    // El límite depende de tu peso: es el mismo ritmo que usan los retos (0,6 % por semana)
    else if (c > rapido) { texto = "Subes muy rápido: parte puede ser grasa. Come un poco menos."; color = "var(--warn)"; }
    else texto = "Vas bien: subes poco a poco, que es lo mejor para ganar músculo.";
  } else if (obj === "fuerza") {
    if (c < -0.75) { texto = "Estás bajando de peso y eso puede frenar tu fuerza. Come un poco más."; color = "var(--warn)"; }
    else texto = "Vas bien: para ganar fuerza basta con mantener tu peso o subir poco a poco.";
  } else {
    if (Math.abs(c) > 1.5) { texto = "Tu peso cambia bastante rápido. Si no lo buscas, revisa cuánto comes."; color = "var(--warn)"; }
    else texto = "Tu peso está estable. ¡Sigue así!";
  }
  return '<div class="fatiga" style="border-color:' + color + '"><p class="label" style="color:' + color + '">Ritmo: ' + cifra + ' al mes</p><p class="small">' + texto + '</p></div>';
}

// ---------- 9) Resumen del mes para compartir ----------
function nombreMes(mes) {
  return new Date(mes + "-15T12:00:00").toLocaleDateString(localeApp(), { month: "long" });
}
// Datos del mes: entrenos, series, peso total, récords y el ejercicio que más ha mejorado
function datosDelMes(mes) {
  const ses = sesionesValidas().filter(function (s) { return s.fecha.slice(0, 7) === mes; });
  const d = { mes: mes, entrenos: ses.length, series: 0, volumen: 0, prs: 0, mejor: null };
  for (const s of ses) { d.series += s.seriesEfectivas; d.volumen += s.volumen || 0; d.prs += s.prs.length; }
  for (const id of ejerciciosHechos()) {
    const ej = buscarEj(id);
    const porDia = {};
    for (const x of seriesDe(id)) {
      if (x.fecha.slice(0, 7) !== mes) continue;
      const v = rm1Mostrado(cargaSerie(ej, x.peso, x.fecha), x.reps);
      if (porDia[x.fecha] === undefined || v > porDia[x.fecha]) porDia[x.fecha] = v;
    }
    const fechas = Object.keys(porDia).sort();
    if (fechas.length < 2) continue;
    const sube = porDia[fechas[fechas.length - 1]] - porDia[fechas[0]];
    if (sube > 0 && (!d.mejor || sube > d.mejor.sube)) d.mejor = { id: id, sube: sube };
  }
  return d;
}

function pintarProgreso() {
  const ses = sesionesValidas().filter(function (s) { return enPeriodo(s.fecha, periodo); });
  const prev = sesionesValidas().filter(function (s) { return enPeriodo(s.fecha, periodo, true); });
  let efectivas = 0, efectivasPrev = 0, dur = 0, prs = 0;
  for (const s of ses) { efectivas += s.seriesEfectivas; dur += s.duracion; prs += s.prs.length; }
  for (const s of prev) efectivasPrev += s.seriesEfectivas;
  let prsPrev = 0;
  for (const s of prev) prsPrev += s.prs.length;
  function delta(a, b) {
    if (periodo === 0 || b === 0) return "";
    const d = Math.round((a - b) / b * 100);
    return '<span class="small" style="color:' + (d >= 0 ? "var(--good)" : "var(--danger)") + ';font-weight:700"> ' + (d >= 0 ? "+" : "") + d + '%</span>';
  }

  let h = '<div class="head"><div><p class="label">Estadísticas</p><h1>Progreso</h1></div></div><div class="stack">' +
    '<div class="seg pestanas">' + [["resumen", "Resumen"], ["cuerpo", "Cuerpo"], ["historial", "Historial"]].map(function (o) { return '<button data-act="sub-progreso" data-a="' + o[0] + '" class="' + (subProgreso === o[0] ? "on" : "") + '">' + o[1] + '</button>'; }).join("") + '</div>';

  // ----- Pestaña Historial: solo la lista de entrenos -----
  if (subProgreso === "historial") {
    // El enlace de Hevy y Strong solo sale al principio (menos de 5 entrenos); después está en Ajustes → Cuenta y copia
    let enlaceOtraApp = "";
    if (sesionesValidas().length < 5) enlaceOtraApp = '<button class="btn-txt small" data-act="abrir-otra-app" style="align-self:center">📥 ¿Vienes de Hevy o Strong? Trae tus entrenos</button>';
    $("app").innerHTML = h + historialSemanasHtml() + enlaceOtraApp + '</div>';
    return;
  }

  h += '<div class="seg mini">' + [[28, "4 semanas"], [84, "12 semanas"], [0, "Todo"]].map(function (o) { return '<button data-act="periodo" data-a="' + o[0] + '" class="' + (periodo === o[0] ? "on" : "") + '">' + o[1] + '</button>'; }).join("") + '</div>';

  // ----- Pestaña Cuerpo: peso y medidas -----
  if (subProgreso === "cuerpo") {
    $("app").innerHTML = h + htmlPesoObjetivo() + htmlPesoCorporal() + htmlFotosProgreso() + htmlMedidas() + '</div>';
    pintarFotos();
    return;
  }

  // ----- Pestaña Resumen -----
  const clave = ejerciciosClave();
  const cuenta = seriesEfectivasPorGrupo(ses);
  const semanas = semanasDelPeriodo(ses);
  const olvidados = Object.keys(GRUPOS)
    .filter(function (g) { return nivelMusculo(g, cuenta[g] / semanas) === "poco"; })
    .sort(function (a, b) { return cuenta[a] / (MINIMO_SEMANAL[a] || 6) - cuenta[b] / (MINIMO_SEMANAL[b] || 6); });
  // Orden: lo que te dice Apix → ¿estoy más fuerte? → ¿qué me dejo? → ¿estoy yendo? → curiosidad
  // Sin ningún entreno: una sola tarjeta en vez de bloques vacíos
  if (!sesionesValidas().length) {
    $("app").innerHTML = h.replace(/<div class="seg mini">[\s\S]*?<\/div>/, "") +
      '<div class="card stack"><p class="label">Tu progreso</p><h3>Aquí verás cómo mejoras</h3>' +
      '<p class="muted">Tras tu primer entreno aparecerán tus cifras, tus ejercicios clave, los músculos que trabajas y tu constancia.</p>' +
      '<button class="btn full" data-tab="entrenar">Ir a entrenar</button></div>' + retosHtml() + '</div>';
    return;
  }
  h += cifrasPeriodoHtml(ses, prev);
  // Con retos en marcha van arriba; si no hay ninguno, al final
  const conRetos = estado.social.retos.some(function (r) { return retoSano(r) && r.fin >= hoy() && !r.archivado; });
  if (conRetos) h += retosHtml();
  h += resumenMesApixHtml();
  // La fatiga solo se enseña cuando hay que hacer algo con ella
  const fat = indiceFatiga();
  if (fat.nivel === "alta" || fat.nivel === "muy-alta") {
    const colorFat = fat.nivel === "muy-alta" ? "var(--danger)" : "var(--warn)";
    h += '<div class="fatiga" style="border-color:' + colorFat + '"><p class="label" style="color:' + colorFat + '">Fatiga ' + (fat.nivel === "muy-alta" ? "muy alta" : "alta") + '</p><p class="small">' + fat.texto + '</p></div>';
  }
  h += ejerciciosClaveHtml(clave);
  h += mapaProgresoHtml(cuenta, semanas, olvidados);
  h += calendarioConstanciaHtml();
  h += cardioProgresoHtml(ses);
  if (!conRetos) h += retosHtml();

  $("app").innerHTML = h + '</div>';
}

// Las 3 cifras del periodo, en una fila: entrenos, récords y kilos levantados (en toneladas)
function cifrasPeriodoHtml(ses, prev) {
  const c = cifrasPeriodo(ses), a = cifrasPeriodo(prev);
  function cambio(x, y) {
    if (periodo === 0 || x === y) return '<p class="muted small">' + cambioDeCifra(x, y, periodo) + '</p>';
    return '<p class="small" style="color:' + (x > y ? "var(--good)" : "var(--muted)") + ';font-weight:700">' + cambioDeCifra(x, y, periodo) + '</p>';
  }
  const t = (Math.round(pesoVista(c.kilos) / 100) / 10).toLocaleString(localeApp());
  return '<div class="grid3 cifras">' +
    '<div class="card"><p class="label">Entrenos</p><div class="big-num num">' + c.entrenos + '</div>' + cambio(c.entrenos, a.entrenos) + '</div>' +
    '<div class="card"><p class="label">Récords</p><div class="big-num num">' + c.records + '</div>' + cambio(c.records, a.records) + '</div>' +
    '<div class="card"><p class="label">Levantado</p><div class="big-num num">' + t + '</div><p class="muted small">' + (unidadPeso() === "kg" ? "toneladas" : "mil lb") + '</p></div>' +
  '</div>';
}

// Tus 3 récords más recientes (en Progreso)
function recordsRecientesHtml() {
  const prs = [];
  for (let i = estado.sesiones.length - 1; i >= 0 && prs.length < 3; i--) {
    for (const id of estado.sesiones[i].prs) if (prs.length < 3) prs.push({ id: id, fecha: estado.sesiones[i].fecha, s: estado.sesiones[i] });
  }
  if (!prs.length) return "";
  let h = '<div class="card stack tight"><p class="label">Récords recientes</p><div class="list">';
  for (const r of prs) {
    const e = r.s.ejercicios.find(function (x) { return x.id === r.id; });
    const mejor = e.series.filter(function (x) { return x.hecha; }).sort(function (a, b) { return unaRM(b.peso, b.reps) - unaRM(a.peso, a.reps); })[0];
    h += '<div class="item" style="padding:7px 0"><div class="grow"><span class="name small">' + esc(buscarEj(r.id).nombre) + '</span><span class="muted small num">' + numero(pesoVista(mejor.peso)) + ' ' + unidadPeso() + ' × ' + mejor.reps + ' · ' + fechaBonita(r.fecha) + '</span></div><span class="pill pr">Récord</span></div>';
  }
  return h + '</div></div>';
}

// Cardio del periodo elegido (solo si has hecho alguno)
function cardioProgresoHtml(ses) {
  const semanas = cardioPorSemana(periodo === 28 ? 4 : 12);
  // Las cifras de arriba son las mismas semanas que las barras, para que cuadren. En «Todo», las de siempre
  const c = cardioDeSesiones(periodo ? sesionesValidas().filter(function (s) { return s.fecha >= semanas[0].lunes; }) : ses);
  if (!c.min) return "";
  const mas = Math.max.apply(null, semanas.map(function (x) { return x.min; }).concat([1]));
  const esta = semanas[semanas.length - 1].min, pasada = semanas[semanas.length - 2].min;
  let h = '<div class="card stack"><div class="row between"><h3>Cardio</h3><span class="muted small num"><span>' + c.min + ' min</span>' +
    (c.km ? ' · <span>' + distTexto(c.km) + '</span>' : "") + ' · <span>' + c.veces + (c.veces === 1 ? " día" : " días") + '</span></span></div>';
  // Una barra por semana. Con 12 semanas solo caben las fechas de la primera y la de ahora
  h += '<div class="cardio-barras' + (semanas.length > 4 ? " muchas" : "") + '">' + semanas.map(function (x, i) {
    const ultima = i === semanas.length - 1;
    const pie = ultima ? "Ahora" : (semanas.length === 4 || i === 0 ? fechaBonita(x.lunes) : "\u00A0");
    return '<div class="' + (ultima ? "on" : "") + '"><b class="num">' + (x.min || "") + '</b><i style="height:' + Math.round(x.min / mas * 70) + 'px"></i><span class="muted">' + pie + '</span></div>';
  }).join("") + '</div><p class="muted small">' + (periodo ? "Minutos por semana" : "Minutos por semana (las últimas 12)") + '</p>';
  if (pasada && esta > pasada) h += '<p class="small">' + (esta - pasada) + ' min más que la semana pasada.</p>';
  else if (pasada && esta < pasada) h += '<p class="small">Te faltan ' + (pasada - esta) + ' min para igualar la semana pasada.</p>';
  // ¿Vas más rápido? De la primera a la última vez del periodo
  const m = mejoraCardio(ses);
  if (m) {
    const conRitmo = ritmoVista(m.ahora) !== "";
    const ver = function (x) { return conRitmo ? ritmoVista(x) : numero(velocidadVista(x)); };
    const mejor = velocidadVista(m.ahora) > velocidadVista(m.antes);
    const unidad = conRitmo ? (usaMillas() ? "min por milla" : "min por km") : unidadDistancia() + "/h";
    h += '<div class="cardio-mejora"><div><b>' + buscarCardio(m.id).nombre + '</b><p class="muted small">De la primera a la última vez</p></div>' +
      '<div style="text-align:right"><b class="num" dir="ltr">' + ver(m.antes) + ' → <span' + (mejor ? ' style="color:var(--good)"' : "") + '>' + ver(m.ahora) + '</span></b><p class="muted small">' + unidad + '</p></div></div>';
  }
  return h + '</div>';
}

// Ventana: evolución de un ejercicio (se abre al tocar un ejercicio clave)
// Lo primero que se ve: cuánto has cambiado desde el primer día de la gráfica y cuál es tu récord
// (record: { fecha, valor } de todo el tiempo, no solo del periodo elegido)
function resumenEvolucion(fechas, valores, unidad, record) {
  if (valores.length < 2) return "";
  function numero(v) { return (Math.round(v * 10) / 10).toLocaleString(localeApp()) + " " + unidad; }
  const cambio = Math.round((valores[valores.length - 1] - valores[0]) * 10) / 10;
  return '<div class="grid2"><div class="stat"><p class="label">Desde el ' + fechaBonita(fechas[0]) + '</p>' +
    '<b class="num" style="font-size:1.35rem;color:' + (cambio > 0 ? "var(--good)" : "var(--fg)") + '">' + (cambio === 0 ? "Igual" : (cambio > 0 ? "+" : "−") + numero(Math.abs(cambio))) + '</b></div>' +
    '<div class="stat"><p class="label">Tu récord</p><b class="num" style="font-size:1.35rem">' + numero(record.valor) + '</b><p class="muted small">' + fechaBonita(record.fecha) + '</p></div></div>';
}

let diaTocado = "";          // día elegido en la gráfica de un ejercicio ("" = el último)
// Debajo de la gráfica: qué hiciste el día elegido (al abrir, el último)
function detalleGrafica(fechas, records, valores) {
  const f = diaTocado && fechas.includes(diaTocado) ? diaTocado : fechas[fechas.length - 1];
  if (!f) return "";
  return '<div class="detalle-graf"><div class="row between"><b>' + fechaBonita(f) + '</b>' + (records.includes(f) ? '<span class="small" style="color:var(--warn);font-weight:700">★ Récord</span>' : "") + '</div>' +
    '<div class="detalle-series">' + seriesDelDia(ejGrafica, f).map(function (s) { return '<span class="num">' + s + '</span>'; }).join("") + '</div>' + lineaRm(metrica, valores[fechas.indexOf(f)]) + '</div>' +
    '<p class="muted small" style="text-align:center">Toca otro punto para ver ese día.</p>';
}
function hojaEvolucion() {
  const hechos = ejerciciosHechos();
  if (!hechos.length) return;
  let h = "";
    if (!hechos.includes(ejGrafica)) ejGrafica = hechos[0];
    const ej = buscarEj(ejGrafica);
    if (ej.asistido && metrica === "tonelaje") metrica = "rm";      // los kilos son ayuda: sumarlos no dice nada
    const todos = {};                                            // el mejor valor de cada día, de siempre
    for (const s of seriesDe(ejGrafica)) {
      let v;
      if (metrica === "rm") v = rm1Mostrado(cargaSerie(ej, s.peso, s.fecha), s.reps);
      else if (metrica === "peso") v = s.peso;
      else if (metrica === "reps") v = s.reps;
      else v = s.peso * s.reps;
      if (metrica === "tonelaje") todos[s.fecha] = (todos[s.fecha] || 0) + v;
      else if (todos[s.fecha] === undefined || v > todos[s.fecha]) todos[s.fecha] = v;
    }
    function vista(f) { return metrica === "reps" ? todos[f] : pesoVista(todos[f]); }
    const dias = Object.keys(todos).sort();
    let mejor = dias[0];
    for (const f of dias) if (todos[f] > todos[mejor]) mejor = f;
    const fechas = fechasGrafica(dias, periodo);                                      // solo lo que se dibuja
    const valores = fechas.map(vista);
    const records = diasDeRecord(todos, ej.asistido && metrica === "peso");
    const unidades = { rm: unidadPeso(), peso: unidadPeso(), reps: "reps", tonelaje: unidadPeso() };
    h += '<div class="stack">' +
      '<select data-cambio="ej-grafica" aria-label="Ejercicio">' + hechos.map(function (id) { return '<option value="' + id + '"' + (id === ejGrafica ? " selected" : "") + '>' + esc(buscarEj(id).nombre) + '</option>'; }).join("") + '</select>' +
      '<div class="seg">' + [["rm", "1RM"], ["peso", "Peso máx."], ["reps", "Reps máx."], ["tonelaje", "Peso total"]].filter(function (o) { return !(ej.asistido && o[0] === "tonelaje"); }).map(function (o) { return '<button data-act="metrica" data-a="' + o[0] + '" class="' + (metrica === o[0] ? "on" : "") + '">' + o[1] + '</button>'; }).join("") + '</div>' +
      (ej.asistido && metrica === "peso" ? "" : resumenEvolucion(fechas, valores, unidades[metrica], { fecha: mejor, valor: vista(mejor) })) +   // en los asistidos, menos peso es mejor
      graficaLinea(fechas.map(fechaBonita), valores, unidades[metrica], null, fechas.map(function (f) { return records.includes(f); }), diaTocado && fechas.includes(diaTocado) ? fechas.indexOf(diaTocado) : fechas.length - 1, fechas) +
      (fechas.length > 1 ? detalleGrafica(fechas, records, valores) : "") +
      (fechas.some(function (f) { return records.includes(f); }) ? '<p class="muted small"><span class="punto-oro"></span> Récord: ese día superaste todo lo anterior.</p>' : "") +
      (metrica === "rm" && fechas.length < 2 ? '<p class="muted small">1RM: el peso que podrías levantar una sola vez. Se calcula con la fórmula ' + FORMULAS_1RM[estado.ajustes.formula1RM || "epley"].nombre.replace(" (por defecto)", "") + '. Cámbiala en Ajustes.</p>' : "") +
      (metrica === "tonelaje" ? '<p class="muted small">Todo lo que has levantado ese día en este ejercicio: kg × repeticiones de cada serie, sumadas. ' + (ej.equipo === "corporal" ? "En este ejercicio no incluye tu peso corporal, así que puede ser 0." : "") + '</p>' : "") + '</div>';
  abrirHoja(cabeceraHoja(buscarEj(ejGrafica).nombre, "Evolución") + h);
}

// Gráfica de series por semana. Con un músculo elegido, cada barra lleva el color del mapa (poco, bien, mucho)
// y una línea marca el mínimo recomendado. La semana en curso va a rayas: aún puede crecer.
function graficaSeries(etiquetas, valores, g) {
  const tope = Math.max.apply(null, valores);
  if (!valores.length || tope === 0) return '<p class="muted">Todavía no hay datos en este periodo.</p>';
  const W = 340, H = 190, abajo = 164, arriba = 24;
  const minimo = g ? MINIMO_SEMANAL[g] || 6 : 0;
  const escala = (abajo - arriba) / Math.max(tope, minimo * 1.3);
  const ancho = W / valores.length, barra = Math.min(46, ancho * 0.66);
  const cada = Math.ceil(valores.length / 6);          // con muchas semanas no caben todas las fechas
  let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Gráfica de barras de ' + valores.length + ' semanas, máximo ' + miles(tope) + ' series">' +
    '<defs><pattern id="rayas" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="7" fill="var(--surface)" fill-opacity=".45"/></pattern></defs>' +
    '<line x1="0" x2="' + W + '" y1="' + abajo + '" y2="' + abajo + '" stroke="var(--line)"/>';
  let numeros = "";                                    // van encima de la línea, con borde, para que no los tape
  valores.forEach(function (v, i) {
    const x = i * ancho + (ancho - barra) / 2, medio = i * ancho + ancho / 2, alto = v * escala;
    const ahora = i === valores.length - 1;
    const color = g ? COLOR_NIVEL[nivelMusculo(g, v)] : "var(--accent)";
    if (v) {
      const caja = '<rect x="' + x + '" y="' + (abajo - alto) + '" width="' + barra + '" height="' + alto + '" rx="' + Math.min(6, barra / 3) + '" ';
      s += caja + 'fill="' + color + '"/>' + (ahora ? caja + 'fill="url(#rayas)"/>' : "");
    }
    if (valores.length <= 12) numeros += '<text x="' + medio + '" y="' + (abajo - alto - 6) + '" paint-order="stroke" stroke="var(--surface)" stroke-width="5" font-size="12" font-weight="700" text-anchor="middle" fill="' + (v ? "var(--fg)" : "var(--muted)") + '">' + v.toLocaleString(localeApp()) + '</text>';
    if ((valores.length - 1 - i) % cada === 0) s += '<text x="' + (ahora && ancho < 30 ? W : medio) + '" y="' + (H - 8) + '" font-size="10" text-anchor="' + (ahora && ancho < 30 ? "end" : "middle") + '" fill="' + (ahora ? "var(--fg)" : "var(--muted)") + '">' + etiquetas[i] + '</text>';
  });
  if (g) {
    const y = abajo - minimo * escala;
    s += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="var(--fg)" stroke-opacity=".55" stroke-dasharray="4 4"/>';
  }
  return s + numeros + '</svg>';
}

// Frase de arriba: la media del periodo (la misma que da el color al mapa) y lo que falta para «Bien»
function resumenSeries(g, media) {
  const nivel = nivelMusculo(g, media), minimo = MINIMO_SEMANAL[g] || 6;
  const texto = { poco: "Poco: apunta a " + minimo + " o más por semana.", bien: "Bien: sigue así.", mucho: "Mucho: más de 20 suele ser demasiado." }[nivel];
  return '<div class="row" style="gap:12px;align-items:center"><span class="big-num num" style="color:' + COLOR_NIVEL[nivel] + '">' + (Math.round(media * 10) / 10).toLocaleString(localeApp()) + '</span>' +
    '<span class="small"><span class="muted">series por semana de media</span><br><b>' + texto + '</b></span></div>';
}

// Ventana: series por semana de un músculo (se abre al tocar un músculo del mapa)
function hojaSeriesMusculo() {
  const ses = sesionesValidas().filter(function (x) { return enPeriodo(x.fecha, periodo); });
  let h = "";
  const desde = ses.length ? ses[0].fecha : hoy();
  const lunes = semanasEntre(periodo ? fechaTexto(periodo - 1) : desde, hoy());
  const porSemana = {};
  for (const l of lunes) porSemana[l] = 0;
  for (const s of sesionesValidas()) {                       // semanas enteras: la primera no sale a medias
    const l = lunesDe(s.fecha);
    if (porSemana[l] === undefined) continue;
    const g = seriesEfectivasPorGrupo([s]);
    if (grupoVolumen) porSemana[l] += g[grupoVolumen];
    else porSemana[l] += s.seriesEfectivas;
  }
  h += '<div class="stack"><select data-cambio="grupo-volumen" aria-label="Grupo muscular"><option value="">Todo el cuerpo</option>' +
    Object.keys(GRUPOS).map(function (g) { return '<option value="' + g + '"' + (g === grupoVolumen ? " selected" : "") + '>' + GRUPOS[g] + '</option>'; }).join("") + '</select>' +
    (grupoVolumen && ses.length ? resumenSeries(grupoVolumen, seriesEfectivasPorGrupo(ses)[grupoVolumen] / semanasDelPeriodo(ses)) : "") +
    graficaSeries(lunes.map(function (l) { return l === lunesDe(hoy()) ? "Esta" : fechaBonita(l); }), lunes.map(function (l) { return porSemana[l]; }), grupoVolumen) +
    '<p class="muted small">' + (grupoVolumen ? "<span>- - Mínimo recomendado.</span> " : "") + '<span>A rayas, esta semana: aún no ha terminado.</span></p></div>';

  abrirHoja(cabeceraHoja(grupoVolumen ? GRUPOS[grupoVolumen] : "Todo el cuerpo", "Series efectivas por semana") + h);
}

// Tarjeta de peso corporal (pestaña Cuerpo)
// «Principios / mediados / finales de marzo»: una fecha aproximada, sin prometer un día exacto
function cuandoAproximado(fecha) {
  const d = new Date(fecha + "T12:00:00");
  const mes = d.getFullYear() !== new Date().getFullYear() ? d.toLocaleDateString(localeApp(), { month: "long", year: "numeric" }) : d.toLocaleDateString(localeApp(), { month: "long" });
  const parte = d.getDate() <= 10 ? "principios" : (d.getDate() <= 20 ? "mediados" : "finales");
  return parte + " de " + mes;
}

// Tarjeta «Peso objetivo» (arriba de Progreso → Cuerpo)
function htmlPesoObjetivo() {
  const d = datosPesoObjetivo(cambioPesoMensual());
  if (!d) return "";      // sin objetivo: el enlace está dentro de la tarjeta de peso
  const u = unidadPeso();
  let texto;
  if (d.conseguido) texto = '🎉 <b>¡Lo has conseguido!</b> Puedes ponerte otro objetivo.';
  else if (d.sentido === "bien" && d.fecha) texto = 'A tu ritmo llegarías a ' + cuandoAproximado(d.fecha) + '.';
  else if (d.sentido === "bien") texto = 'Vas hacia tu objetivo, aunque a este ritmo tardarías más de 2 años.';
  else if (d.sentido === "contrario") texto = 'Ahora mismo tu peso va en la dirección contraria.';
  else texto = 'Pésate un par de veces por semana y te diré cuándo llegarías.';
  return '<div class="card stack"><div class="row between"><p class="label">Peso objetivo</p><button class="btn-txt small" data-act="abrir-peso-objetivo">Cambiar</button></div>' +
    '<div class="row between" style="align-items:baseline"><span><b class="num" style="font-size:1.6rem">' + numero(pesoVista(d.actual)) + '</b> <span class="muted">→ ' + numero(pesoVista(d.meta)) + ' ' + u + '</span></span>' +
    (d.conseguido ? "" : '<span class="muted small">Te faltan ' + numero(pesoVista(d.falta)) + ' ' + u + '</span>') + '</div>' +
    '<span class="barra-avance"><i style="width:' + d.pct + '%"></i></span><p class="small">' + texto + '</p></div>';
}

function hojaPesoObjetivo() {
  const o = estado.ajustes.pesoObjetivo;
  abrirHoja(cabeceraHoja("Peso objetivo", "") + '<div class="stack">' +
    '<p class="muted small">¿Qué peso quieres alcanzar? Te diré cuánto te falta y cuándo llegarías a tu ritmo.</p>' +
    '<label class="f">Tu peso objetivo (' + unidadPeso() + ')<input id="fPesoObjetivo" type="text" inputmode="decimal" autocomplete="off" value="' + (o ? numero(pesoVista(o.kg)) : "") + '"></label>' +
    '<p class="err" id="errPesoObjetivo"></p>' +
    '<button class="btn full" data-act="guardar-peso-objetivo">Guardar</button>' +
    (o ? '<button class="btn-txt" data-act="quitar-peso-objetivo">Quitar objetivo</button>' : "") + '</div>');
}

function htmlPesoCorporal() {
  let h = '';
  const pc = estado.pesoCorporal.filter(function (x) { return enPeriodo(x.fecha, periodo); });
  const valoresPeso = pc.map(function (x) { return pesoVista(x.kg); });
  const tendencia = pc.length >= 3 ? mediaMovil(valoresPeso, 5) : null;
  const enlaceObjetivo = datosPesoObjetivo(cambioPesoMensual()) ? "" : '<button class="btn-txt small" data-act="abrir-peso-objetivo">🎯 Poner objetivo</button>';
  h += '<div class="card stack"><div class="row between"><h3>Peso corporal</h3>' + enlaceObjetivo + '</div>' + graficaLinea(pc.map(function (x) { return fechaBonita(x.fecha); }), valoresPeso, unidadPeso(), tendencia) +
    (tendencia ? '<p class="muted small"><span style="color:var(--good)">- - -</span> Tendencia: la media de tus últimos pesos. El peso sube y baja cada día; la tendencia dice la verdad.</p>' : "") +
    consejoPesoHtml() +
    '<div class="row"><input id="nuevoPeso" type="text" inputmode="decimal" autocomplete="off" placeholder="Peso de hoy (' + unidadPeso() + ')" aria-label="Peso de hoy"><button class="btn auto" data-act="guardar-peso">Guardar</button></div><p class="err" id="errPeso"></p></div>';

  return h;
}

// Tarjeta de medidas corporales (pestaña Cuerpo)
function htmlMedidas() {
  let h = '';
  const meds = (estado.medidas || []).filter(function (m) { return enPeriodo(m.fecha, periodo) && typeof m[medidaGrafica] === "number"; });
  const ultimaMed = (estado.medidas || [])[(estado.medidas || []).length - 1] || {};
  h += '<div class="card stack"><h3>Medidas corporales</h3>' +
    ((estado.medidas || []).length ? '<div class="seg">' + CAMPOS_MEDIDAS.map(function (c) { return '<button data-act="medida-grafica" data-a="' + c[0] + '" class="' + (medidaGrafica === c[0] ? "on" : "") + '">' + c[1] + '</button>'; }).join("") + '</div>' : "") +
    (meds.length ? graficaLinea(meds.map(function (m) { return fechaBonita(m.fecha); }), meds.map(function (m) { return medVista(m[medidaGrafica]); }), unidadMedida()) : '<p class="muted small">Apunta tus medidas una vez al mes para ver cómo crecen.</p>') +
    '<div class="row wrap cambios-medidas">' + CAMPOS_MEDIDAS.map(function (c) {
      const d = cambioMedida(c[0]);
      return d === null ? "" : '<span class="pill ' + (d > 0 ? "up" : (d < 0 ? "down" : "keep")) + '">' + c[1] + ' ' + (d > 0 ? "+" : "") + String(medVista(d)).replace(".", ",") + ' ' + unidadMedida() + '</span>';
    }).join("") + '</div>' +
    '<div class="grid2 medidas-form">' + CAMPOS_MEDIDAS.map(function (c) {
      return '<label class="f small">' + c[1] + ' (' + unidadMedida() + ')<input id="med-' + c[0] + '" type="text" inputmode="decimal" autocomplete="off" placeholder="' + (ultimaMed[c[0]] ? String(medVista(ultimaMed[c[0]])).replace(".", ",") : "—") + '"></label>';
    }).join("") + '</div>' +
    '<button class="btn-sec" data-act="guardar-medidas">Guardar medidas de hoy</button><p class="err" id="errMedidas"></p>' +
    '<details><summary class="small">¿Cómo medir?</summary><p class="muted small">Mide siempre igual: por la mañana, sin bombear, brazo y muslo en su parte más ancha y cintura a la altura del ombligo.</p></details></div>';

  return h;
}

// Historial de entrenos agrupado por semanas (de lunes a domingo), con los totales de cada semana
let semanasHistorial = 8;
function historialSemanasHtml() {
  let h = '<div class="card"><h3>Mis entrenos</h3>';
  if (estado.sesiones.length === 0) return h + '<p class="muted" style="padding-top:8px">Tus entrenos completados aparecerán aquí.</p></div>';
  // 1) Agrupar: la clave de cada grupo es el lunes de esa semana
  const grupos = {};
  for (const s of estado.sesiones) {
    const lunes = lunesDe(s.fecha);
    if (!grupos[lunes]) grupos[lunes] = [];
    grupos[lunes].push(s);
  }
  const semanas = Object.keys(grupos).sort().reverse();       // la más reciente primero
  const estaSemana = lunesDe(hoy());
  // 2) Pintar cada semana
  for (const lunes of semanas.slice(0, semanasHistorial)) {
    const lista = grupos[lunes].slice().reverse();
    let series = 0, kg = 0, prs = 0;
    for (const s of lista) { series += s.seriesEfectivas; kg += s.volumen; prs += s.prs.length; }
    const titulo = lunes === estaSemana ? "Esta semana" : (lunes === sumarDias(estaSemana, -7) ? "Semana pasada" : "Semana del " + fechaBonita(lunes));
    h += '<div class="semana"><div class="row between semana-cab"><span class="name small">' + titulo + '</span><span class="muted small num">' +
      lista.length + (lista.length === 1 ? ' entreno · ' : ' entrenos · ') + series + plural(series, ' serie · ', ' series · ') + miles(kg) + ' kg' + (prs ? ' · 🏆 ' + prs : "") + '</span></div><div class="list">';
    for (const s of lista) {
      h += '<button class="item" data-act="ver-sesion" data-a="' + s.id + '"><div class="grow"><span class="name">' + esc(s.diaNombre) + '</span><span class="muted small num"><span>' + fechaBonita(s.fecha) + '</span> · ' + lineaSesion(s) + '</span></div>' +
        (s.prs.length ? '<span class="pill pr">' + s.prs.length + ' ' + plural(s.prs.length, "récord", "récords") + '</span>' : "") + '</button>';
    }
    h += '</div></div>';
  }
  if (semanas.length > semanasHistorial) h += '<button class="btn-sec full" data-act="historial-mas">Ver semanas anteriores (' + (semanas.length - semanasHistorial) + ' más)</button>';
  return h + '</div>';
}

// =====================================================
// PANTALLA: SOCIAL
// =====================================================
// Fuera del modo demo no hay otros usuarios (no hay servidor): Social es tu diario y tus retos.
// En modo demo, el contenido ficticio va siempre marcado como "Demo".

function usuarioDemo(uid) { return USUARIOS_DEMO.find(function (x) { return x.uid === uid; }); }

let perfilSocial = "yo";          // de quién es el perfil abierto ("yo" o el id de un amigo)

// ---------- Racha arriba a la derecha (solo en Inicio) ----------
// Naranja: esta semana ya cuenta, la racha está a salvo.
// Gris con un punto amarillo: aún te faltan entrenos esta semana para no perderla.
function estadoRacha() {
  const hechos = diasPorSemana()[lunesDe(hoy())] || 0;
  const minimo = minimoSemanal();
  return { dias: diasDeRacha(), semanas: rachaSemanas(), hechos: hechos, minimo: minimo, faltan: Math.max(0, minimo - hechos) };
}

function rachaArribaHtml() {
  const r = estadoRacha();
  let clase = "racha-chip";
  const llama = llamaDeRacha(r.dias).clase;      // color de la llama según los días
  if (llama) clase += " " + llama;
  if (r.faltan === 0) clase += " a-salvo";
  else if (r.semanas > 0) clase += " peligro";
  // Si el número ha subido desde la última vez que lo viste, hace una pequeña animación
  let visto = null;
  try { visto = localStorage.getItem("apix-racha-vista"); localStorage.setItem("apix-racha-vista", r.dias); } catch (e) { }
  if (visto !== null && r.dias > Number(visto)) clase += " sube";
  // También se anima la primera vez que ves la semana a salvo (justo después del entreno que la completa)
  if (r.faltan === 0) {
    let semanaVista = null;
    try { semanaVista = localStorage.getItem("apix-racha-salvo"); localStorage.setItem("apix-racha-salvo", lunesDe(hoy())); } catch (e) { }
    if (semanaVista !== lunesDe(hoy()) && clase.indexOf("sube") < 0) clase += " sube";
  }
  return '<button class="' + clase + '" data-act="ver-racha" aria-label="Racha: ' + r.dias + ' ' + plural(r.dias, "día", "días") + '"><span aria-hidden="true">🔥</span><b class="num">' + r.dias + '</b></button>';
}

function rachaAvisoHtml() {
  const r = estadoRacha();
  if (r.faltan === 0 || r.semanas === 0 || !rachaPosible()) return "";
  // De lunes a jueves ya te lo recuerda Apix: el aviso amarillo solo sale de viernes a domingo
  const diaSemana = (new Date().getDay() + 6) % 7;     // 0 = lunes … 6 = domingo
  if (diaSemana < 4) return "";
  return '<p class="racha-aviso small">Te ' + plural(r.faltan, "falta", "faltan") + ' ' + r.faltan + ' ' + plural(r.faltan, "entreno", "entrenos") + ' esta semana para no perder la racha.</p>';
}

// Ventana que se abre al tocar el fuego
function hojaRacha() {
  const r = estadoRacha();
  const fechas = estado.sesiones.map(function (s) { return s.fecha; });
  const hoyNum = (new Date().getDay() + 6) % 7;      // 0 = lunes
  const iniciales = { es: "LMXJVSD", en: "MTWTFSS", fr: "LMMJVSD", ary: "ثثرخجسح" }[typeof IDIOMA_ACTUAL !== "undefined" ? IDIOMA_ACTUAL : "es"] || "LMXJVSD";
  let semana = "";
  iniciales.split("").forEach(function (letra, i) {
    const hecho = fechas.includes(fechaTexto(hoyNum - i));
    semana += '<div>' + letra + '<i class="' + (hecho ? "on" : "") + (i === hoyNum ? " today" : "") + '">' + (hecho ? '<span style="color:var(--on-accent)">' + I.check + '</span>' : "") + '</i></div>';
  });
  let mensaje;
  if (r.faltan === 0) mensaje = "Esta semana ya cuenta. ¡Racha a salvo!";
  else mensaje = "Llevas " + r.hechos + " de " + r.minimo + " " + plural(r.minimo, "día", "días") + " esta semana. Con " + r.faltan + " más, la racha sigue.";
  if (r.dias === 0) mensaje = "Llevas " + r.hechos + " de " + r.minimo + " " + plural(r.minimo, "día", "días") + " esta semana.";
  if (r.faltan > 0 && !rachaPosible()) mensaje = SEMANA_SIN_TIEMPO;
  const llama = llamaDeRacha(r.dias);
  abrirHoja(cabeceraHoja("Tu racha", "Constancia") +
    '<div class="stack ' + llama.clase + '">' +
      '<div class="racha-hero" style="--c:' + llama.color + '"><span class="llama-gigante' + (r.dias ? "" : " apagada") + '" aria-hidden="true">🔥</span>' +
        '<div class="racha-numero num">' + r.dias + '</div><b class="racha-dias-txt">' + plural(r.dias, "día", "días") + '</b>' +
        (r.semanas ? '<p class="muted">' + r.semanas + ' ' + plural(r.semanas, "semana seguida", "semanas seguidas") + '</p>' : "") + '</div>' +
      siguienteLlamaHtml(r.dias) +
      '<div class="card stack tight"><h3>Esta semana</h3><div class="week semana-grande">' + semana + '</div>' +
        '<p' + (r.faltan === 0 ? ' style="color:var(--good);font-weight:700"' : "") + '>' + mensaje + '</p>' +
        '<p class="muted small">Una semana cuenta si entrenas al menos ' + r.minimo + ' ' + plural(r.minimo, "día", "días") + '. Dos entrenos el mismo día cuentan como uno.</p></div>' +
    '</div>');
}

// Lo que vas a conseguir: la siguiente llama, cuánto te falta y el camino de los 5 colores
function siguienteLlamaHtml(dias) {
  const actual = llamaDeRacha(dias);
  const siguiente = siguienteLlama(dias);
  let camino = "";
  LLAMAS.forEach(function (l) {
    let clase = "paso-llama", dato = '<small class="num">' + (l.dias || 1) + '</small>';
    if (dias > 0 && l === actual) { clase += " actual"; dato = '<small>Ahora</small>'; }
    else if (l.dias < actual.dias) dato = '<small>✓</small>';
    else clase += " por-llegar";
    camino += '<div class="' + clase + '"><span class="llama-emoji ' + (l.clase || "llama-naranja") + '" aria-hidden="true">🔥</span>' + dato + '</div>';
  });
  const pasos = '<div class="camino-racha">' + camino + '</div>';
  if (dias === 0) return '<div class="card stack"><p class="label">Lo próximo que consigues</p><h2>Enciende tu llama</h2>' +
    '<p>Entrena ' + minimoSemanal() + ' ' + plural(minimoSemanal(), "día", "días") + ' esta semana y empieza tu racha.</p>' + pasos + '</div>';
  if (!siguiente) return '<div class="card stack tight"><h3>Tienes la llama máxima</h3>' + pasos + '</div>';
  const faltan = siguiente.dias - dias;
  const parte = Math.round((dias - actual.dias) / (siguiente.dias - actual.dias) * 100);
  return '<div class="card stack siguiente-llama" style="--c:' + siguiente.color + '"><p class="label">Lo próximo que consigues</p>' +
    '<div class="row" style="gap:14px"><span class="llama-emoji premio-llama ' + siguiente.clase + '" aria-hidden="true">🔥</span>' +
      '<div class="grow"><h2>Llama ' + siguiente.nombre + '</h2><p>' + plural(faltan, "Te falta", "Te faltan") + ' ' + faltan + ' ' + plural(faltan, "día", "días") + '</p></div></div>' +
    '<div class="barra-llama"><i style="width:' + Math.max(4, parte) + '%"></i></div>' +
    '<p class="muted small">Si mantienes la racha, llegas el ' + fechaBonita(sumarDias(hoy(), faltan)) + '.</p>' + pasos + '</div>';
}

// ---------- Social: tu perfil con tus entrenos en cuadrícula ----------
let entrenosVisibles = 12;        // fichas que se ven; «Ver más» enseña 12 más


// Duración corta: «52 min» o «1 h 14 min»
function duracionCorta(min) {
  if (min < 60) return min + " min";
  const resto = min % 60;
  return Math.floor(min / 60) + " h" + (resto ? " " + resto + " min" : "");
}

// Silueta de un entreno: los músculos trabajados en color fuerte y los de apoyo en suave.
// Se dibuja de frente o de espalda según dónde haya más series.
function siluetaSesion(s) {
  const series = seriesEfectivasPorGrupo([s]);
  const acento = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#9B7EFF";
  function color(g) {
    if (series[g] >= 3) return acento;              // trabajado de verdad
    if (series[g] > 0) return acento + "59";        // solo de apoyo: el mismo color, más transparente
    return "none";
  }
  return mapaCorporal(color, "", ladoDeSesion(s));
}

// Silueta de un entreno solo de cardio: el cuerpo apagado y el corazón encendido
function siluetaCardio() {
  const cuerpo = mapaCorporal(function () { return "none"; }, "", "frente");
  const mujer = cuerpoElegido() === "mujer";       // su pecho está un poco más abajo y es más estrecho
  const alto = ALTO_CUERPO * (mujer ? 0.243 : 0.215);
  const corazon = '<g transform="translate(' + ANCHO_CUERPO * 0.51 + ' ' + alto + ') scale(' + (mujer ? 13 : 18) + ')" fill="var(--accent)">' +
    '<circle r="26" opacity=".16"/><circle r="17" opacity=".22"/>' +
    '<path transform="scale(.62)" d="M0 -5C-4 -13 -17 -11 -17 -1C-17 8 -7 14 0 20C7 14 17 8 17 -1C17 -11 4 -13 0 -5Z"/></g>';
  return cuerpo.replace("</svg>", corazon + "</svg>");
}

// Una ficha de la cuadrícula: fecha, silueta y duración. Al tocarla se abre el entreno.
function fichaEntreno(s) {
  const partes = s.fecha.split("-");               // "2026-10-28" → "28/10"
  const dibujo = soloCardio(s) ? siluetaCardio() : siluetaSesion(s);
  // Nombre corto del día («Lunes · Pecho» → «Pecho»; «Día 2 · Pierna» → «Pierna»)
  const trozos = (s.diaNombre || "").split("·");
  const nombre = trozos[trozos.length - 1].trim();
  return '<button class="ficha-ent" data-act="ver-sesion" data-a="' + esc(s.id) + '">' +
    '<span class="row between" style="width:100%"><span class="num small" data-no-traducir>' + partes[2] + '/' + partes[1] + '</span>' + '</span>' + dibujo +
    (nombre ? '<b class="small ficha-nombre">' + esc(nombre) + '</b>' : "") +
    '<span class="muted small num">' + (s.duracion ? duracionCorta(s.duracion) : "") + '</span></button>';
}

// Tu perfil arriba del todo: avatar, nombre y tres cifras
function cabeceraPerfilHtml(conCuenta) {
  const t = miTarjeta();
  const bio = conCuenta ? miPerfilSocial().bio : "";
  return '<div class="card perfil-social">' + avatarColor(estado.perfil.usuario, "grande", "yo") +
    '<div class="grow stack tight"><h3 data-no-traducir>' + esc(estado.perfil.nombre || "") + '</h3>' +
    (bio ? '<p class="muted small" data-no-traducir>' + esc(bio) + '</p>' : "") +
    '<div class="perfil-cifras"><div><b class="num">' + t.entrenos + '</b><span>entrenos</span></div>' +
    '<div><b class="num">' + t.racha + '</b><span>sem. de racha</span></div>' +
    '<div>' + insignia(t.rango, "sm") + '<span>' + nombreRango(t.rango) + '</span></div></div></div></div>' +
    (conCuenta ? '<button class="btn-sec small" data-act="editar-perfil-social">✏️ Editar perfil</button>' : "");
}

// Pestaña «Mis entrenos»: cuadrícula de 3 columnas, del más nuevo al más antiguo
function misEntrenosHtml() {
  const lista = sesionesValidas().slice().reverse();
  if (!lista.length) {
    return '<div class="card stack tight" style="text-align:center;padding:26px 18px">' + apixSVG("anima", "s") +
      '<h3>Aquí saldrán tus entrenos</h3><p class="muted small">Cada entreno que termines aparecerá como una ficha con los músculos que has trabajado.</p></div>';
  }
  let h = '<div class="rejilla-ent">' + lista.slice(0, entrenosVisibles).map(fichaEntreno).join("") + '</div>';
  if (lista.length > entrenosVisibles) h += '<button class="btn-sec" data-act="ver-mas-entrenos">Ver más</button>';
  return h;
}

function pintarSocial() {
  if (estado.perfil.edad < 16) {
    $("app").innerHTML = '<div class="head"><div><p class="label">Comunidad</p><h1>Social</h1></div></div><div class="card stack tight"><h3>No disponible</h3><p class="muted">La parte social está desactivada para menores de 16 años para proteger tu privacidad. El resto de la app funciona igual.</p></div>';
    return;
  }
  const demo = estado.modo === "demo";
  const nube_ = !demo && conectado();
  if (vistaSocial === "perfil" && !nube_) vistaSocial = "feed";
  const pendientes = nube_ ? socialNube.recibidas.length : 0;
  // Cabecera: en el feed, el título y tres iconos (amigos, retos y tu perfil); en lo demás, un botón para volver
  let h;
  if (vistaSocial === "feed") {
    // Arriba: tu @usuario y los iconos de amigos y retos. Debajo, tu perfil y dos pestañas.
    h = '<div class="head head-social"><div><p class="label">Social</p><h1 data-no-traducir>\u200E@' + esc(estado.perfil.usuario || "") + '</h1></div><div class="social-iconos">' + (demo ? '<span class="demo-tag">Demo</span>' : "") +
      '<button class="icono-social" data-act="vista-social" data-a="amigos" aria-label="Amigos">👥' + (pendientes ? '<span class="punto num">' + pendientes + '</span>' : "") + '</button></div></div><div class="stack">';
    h += cabeceraPerfilHtml(nube_);
  } else {
    const titulos = { amigos: "Amigos", perfil: "Perfil" };
    h = '<div class="head"><div><button class="btn-txt small volver" data-act="vista-social" data-a="feed">← Social</button><h1>' + titulos[vistaSocial] + '</h1></div></div><div class="stack">';
  }
  // Social es tu perfil con tus entrenos (la pestaña «Actividad» se quitó)
  if (vistaSocial === "feed") h += misEntrenosHtml();
  else if (demo) h += vistaSocial === "feed" ? feedHtml() : amigosHtml();
  else if (!conectado()) h += socialSinCuentaHtml();
  else if (vistaSocial === "perfil") h += perfilSocialHtml(perfilSocial);
  else h += vistaSocial === "feed" ? actividadNubeHtml() : amigosNubeHtml();
  $("app").innerHTML = h + '</div>';
  // Con cuenta, se leen los amigos y la actividad de la nube (y se vuelve a pintar al llegar)
  if (!demo && conectado() && !socialNube.cargado && !socialNube.cargando && !socialNube.error) {
    cargarSocialNube().then(function () { if (tab === "social") pintarSocial(); });
  }
}

// ---------- Social con cuenta en la nube ----------
function socialSinCuentaHtml() {
  return '<div class="card stack tight"><h3>☁️ Crea tu cuenta para tener amigos</h3>' +
    '<p class="small">Con una cuenta gratis puedes añadir a tus amigos por su nombre de usuario, ver su rango, su racha y sus entrenos, y competir en un ranking.</p>' +
    '<button class="btn full" data-act="abrir-cuenta" data-a="crear">Crear cuenta</button>' +
    '<button class="btn-sec full" data-act="abrir-cuenta" data-a="entrar">Ya tengo cuenta: iniciar sesión</button></div>';
}

function estadoCargaSocial() {
  if (socialNube.error) {
    // Sin sesión no sirve reintentar: mejor un botón para volver a entrar
    const boton = conectado() ? '<button class="btn-sec" data-act="social-recargar">Reintentar</button>' : '<button class="btn" data-act="abrir-cuenta" data-a="entrar">Iniciar sesión</button>';
    return '<div class="card stack tight"><p class="err small">' + esc(socialNube.error) + '</p>' + boton + '</div>';
  }
  if (!socialNube.cargado) return '<div class="card"><p class="muted">Cargando…</p></div>';
  return "";
}

function amigosNubeHtml() {
  const carga = estadoCargaSocial();
  let h = '<div class="card stack tight"><h3>Añadir amigo</h3><div class="row"><input id="nombreAmigo" placeholder="Su nombre de usuario" autocapitalize="off" maxlength="21" aria-label="Nombre de usuario de tu amigo"><button class="btn-sec" data-act="social-solicitar">Enviar</button></div>' +
    '<p class="err small" id="amigoError"></p>' +
    '<p class="muted small">Tu usuario es <b>\u200E@' + esc(estado.perfil.usuario) + '</b>. Pásaselo a tus amigos o envíales tu enlace:</p>' +
    '<button class="btn-sec full" data-act="social-invitar">Invitar a un amigo</button></div>';
  if (carga) return h + carga;
  if (socialNube.recibidas.length) {
    h += '<div class="card"><h3>Solicitudes recibidas (' + socialNube.recibidas.length + ')</h3><div class="list">';
    for (const s of socialNube.recibidas) h += '<div class="item" style="flex-wrap:wrap">' + insignia(s.perfil ? s.perfil.rango : null, "sm") + '<div class="grow"><span class="name">\u200E@' + esc(s.usuario || "?") + '</span><span class="muted small">Quiere ser tu amigo</span></div>' +
      '<div class="row" style="width:100%;justify-content:flex-end"><button class="btn-sec small" data-act="social-aceptar" data-a="' + esc(s.id) + '">Aceptar</button><button class="btn-txt small" data-act="social-borrar" data-a="' + esc(s.id) + '">Rechazar</button><button class="btn-txt small" style="min-width:44px;justify-content:center" data-act="social-moderar" data-a="' + esc(s.id) + '" data-b="' + esc(s.usuario || "?") + '" aria-label="Denunciar o bloquear">⋯</button></div></div>';
    h += '</div></div>';
  }
  const ranking = rankingAmigos();
  if (ranking.length >= 3) h += podioHtml(ranking);
  h += '<div class="card"><h3>Ranking de amigos</h3>' + (ranking.length > 1 ? '<p class="muted small">Toca a un amigo para ver su perfil y sus entrenos.</p>' : "") + '<div class="list">';
  if (ranking.length <= 1) h += '<p class="muted" style="padding-top:8px">Aún no tienes amigos. Añade a alguien por su usuario para competir en el ranking.</p>';
  ranking.forEach(function (a, i) {
    h += '<div class="item' + (a.yo ? '' : ' tocable') + '" style="align-items:flex-start"' + (a.yo ? '' : ' data-act="ver-amigo" data-a="' + esc(a.id) + '"') + '><span class="num" style="width:22px;font-weight:700">' + (i < 3 && ranking.length > 1 ? ["🥇", "🥈", "🥉"][i] : i + 1) + '</span>' + insignia(a.rango, "sm") + '<div class="grow bloque">' + (a.yo ? '<span class="name">\u200E@' + esc(a.usuario || "?") + ' (tú)</span>' : '<button class="link-nombre name" data-act="ver-amigo" data-a="' + esc(a.id) + '">\u200E@' + esc(a.usuario || "?") + ' ›</button>') +
      '<span class="muted small">' + nombreRango(a.rango) + ' · racha ' + a.racha + ' sem · ' + a.entrenos + ' entrenos</span>' +
      (a.marcas.length ? '<span class="small">' + a.marcas.map(function (r) { return esc(r.n) + ' ' + String(r.p).replace(".", ",") + '×' + r.r; }).join(" · ") + '</span>' : "") + '</div>' +
      (a.yo ? "" : '<button class="btn-txt small btn-danger" data-act="social-quitar" data-a="' + esc(a.id) + '">' + (confirmar === "social-quitar" + a.id ? "¿Seguro?" : "Quitar") + '</button>') + '</div>';
  });
  h += '</div></div>';
  if (socialNube.enviadas.length) {
    h += '<div class="card"><h3>Solicitudes enviadas</h3><div class="list">';
    for (const s of socialNube.enviadas) h += '<div class="item"><div class="grow"><span class="name">\u200E@' + esc(s.usuario || "…") + '</span><span class="muted small">Esperando a que acepte</span></div><button class="btn-txt small" data-act="social-borrar" data-a="' + esc(s.id) + '">Cancelar</button></div>';
    h += '</div></div>';
  }
  const bloq = bloqueadosNube();
  if (Object.keys(bloq).length) {
    h += '<div class="card"><h3>Usuarios bloqueados</h3><div class="list">' + Object.keys(bloq).map(function (id) {
      return '<div class="item"><div class="grow"><span class="name" data-no-traducir>\u200E@' + esc(bloq[id]) + '</span></div><button class="btn-txt small" data-act="social-desbloquear" data-a="' + esc(id) + '">Desbloquear</button></div>';
    }).join("") + '</div></div>';
  }
  if (estado.ajustes.privacidad === "privado") h += '<p class="muted small">Tu perfil es privado: nadie puede encontrarte ni ver tus datos. Cámbialo en Ajustes.</p>';
  return h;
}

// Podio: los tres primeros del ranking (el 1.º en el centro y más alto)
function podioHtml(ranking) {
  let h = '<div class="card podio">';
  for (const pos of [1, 0, 2]) {
    const a = ranking[pos];
    h += '<div class="podio-puesto p' + (pos + 1) + (a.yo ? '' : ' tocable') + '"' + (a.yo ? '' : ' data-act="ver-amigo" data-a="' + esc(a.id) + '"') + '>' +
      '<span class="podio-apix">' + apixSVG(pos === 0 ? "celebra" : "contento", "", a.yo ? etapaApix() : etapaAmigo(a)) + '</span>' +
      '<span class="name small podio-nombre">' + (a.yo ? "Tú" : '\u200E@' + esc(a.usuario || "?")) + '</span>' +
      '<span class="muted small">' + nombreRango(a.rango) + '</span>' +
      '<div class="escalon-podio"><b class="num">' + (pos + 1) + '</b></div></div>';
  }
  return h + '</div>';
}

// Feed: historias arriba y, debajo, los entrenos tuyos y de tus amigos, uno tras otro
function actividadNubeHtml() {
  const carga = estadoCargaSocial();
  if (carga) return carga;
  let h = historiasHtml();
  const ultima = estado.sesiones[estado.sesiones.length - 1];
  if (ultima && !ultima.publicadaNube && estado.ajustes.compartir !== false && diasEntre(ultima.fecha, hoy()) <= 2) {
    h += '<div class="card row compartir-ultimo"><div class="grow"><p class="label">Tu último entreno</p><p class="small"><b>' + esc(ultima.diaNombre) + '</b> · ' + fechaBonita(ultima.fecha) + '</p></div>' +
      '<button class="btn small" data-act="social-publicar">Publicar</button></div>';
  }
  h += semanaAmigosHtml();
  const posts = socialNube.posts;
  for (const x of posts) h += postNubeHtml(x);
  if (!posts.length) {
    h += '<div class="card stack tight" style="text-align:center;padding:26px 18px">' + apixSVG("anima", "s") + '<h3>Aquí saldrán vuestros entrenos</h3>' +
      '<p class="muted small">Cuando tú o tus amigos terminéis un entreno, aparecerá aquí con su tarjeta.</p></div>';
  }
  if (socialNube.amigos.length < 3) {
    h += '<div class="card stack tight"><h3>Esto es mejor con amigos</h3><p class="muted small">Invita a alguien y competid en el ranking. Verás sus entrenos aquí.</p>' +
      '<div class="grid2"><button class="btn" data-act="social-invitar">Invitar a un amigo</button><button class="btn-sec" data-act="vista-social" data-a="amigos">Añadir por usuario</button></div></div>';
  }
  return h + '<button class="btn-txt" data-act="social-recargar">Actualizar</button>';
}

// Historias: tú y tus amigos en círculos. El borde se enciende si esa persona ha entrenado hoy.
function historiasHtml() {
  const hoyF = hoy();
  const deHoy = function (id) { return socialNube.posts.find(function (x) { return x.autorId === id && x.fecha === hoyF && x.detalle; }); };
  const yo = deHoy(nube.id);
  let h = '<div class="historias">' +
    '<button class="historia' + (yo ? " activa" : "") + '" data-act="' + (yo ? "ver-post" : "ver-amigo") + '" data-a="' + (yo ? esc(yo.id) : "yo") + '">' + avatarColor(estado.perfil.usuario, "grande", "yo") + '<span class="small">Tú</span></button>';
  const amigos = socialNube.amigos.slice().sort(function (a, b) { return (deHoy(b.id) ? 1 : 0) - (deHoy(a.id) ? 1 : 0); });
  for (const a of amigos) {
    const p = deHoy(a.id);
    h += '<button class="historia' + (p ? " activa" : "") + '" data-act="' + (p ? "ver-post" : "ver-amigo") + '" data-a="' + esc(p ? p.id : a.id) + '">' + avatarColor(a.usuario, "grande", a.id) + '<span class="small" data-no-traducir>' + esc(a.usuario || "?") + '</span></button>';
  }
  h += '<button class="historia" data-act="social-invitar"><span class="avatar de-color grande mas">+</span><span class="small">Invitar</span></button>';
  return h + '</div>';
}

// «Esta semana»: quién ha entrenado más desde el lunes (tú y tus amigos)
function semanaAmigosHtml() {
  if (!socialNube.amigos.length) return "";
  const lunes = lunesDe(hoy());
  const filas = [{ id: "yo", nombre: estado.perfil.usuario, n: sesionesValidas().filter(function (x) { return x.fecha >= lunes; }).length, yo: true }];
  for (const a of socialNube.amigos) {
    filas.push({ id: a.id, nombre: a.usuario || "?", n: socialNube.posts.filter(function (x) { return x.autorId === a.id && x.fecha >= lunes && x.detalle; }).length, yo: false });
  }
  filas.sort(function (a, b) { return b.n - a.n; });
  const max = Math.max(1, filas[0].n);
  let h = '<div class="card semana-amigos"><div class="row between"><p class="label">🔥 Esta semana</p><span class="muted small">entrenos</span></div>';
  filas.slice(0, 5).forEach(function (f) {
    h += '<button class="sa-fila" data-act="ver-amigo" data-a="' + esc(f.id) + '">' + avatarColor(f.nombre, "mini", f.id) +
      '<span class="sa-nombre small" data-no-traducir>' + (f.yo ? tr("Tú") : esc(f.nombre)) + '</span>' +
      '<span class="sa-barra"><i style="width:' + Math.round(f.n / max * 100) + '%"' + (f.yo ? ' class="yo"' : "") + '></i></span><b class="num">' + f.n + '</b></button>';
  });
  return h + '</div>';
}

// Publicaciones abiertas (al tocar la tarjeta se despliega la lista de ejercicios)
const postsAbiertos = {};

// La tarjeta de un entreno, compacta: Apix, título, cifras en una línea y lo más destacado.
// Se pinta con el color del rango de su autor. Al tocarla se despliegan todos los ejercicios.
function tarjetaEntreno(x, mini) {
  const rango = x.mio ? (puntosGlobal() === null ? null : rangoDePuntos(puntosGlobal())) : x.rango;
  const color = rango === null || rango === undefined ? "#8A5CFF" : RANGOS[rango].color;
  const etapa = x.mio ? etapaApix() : (x.apix || 0);
  const d = x.detalle;
  if (mini) {
    return '<button class="tarjeta-entreno mini" style="--c:' + color + '" data-act="ver-post" data-a="' + esc(x.id) + '">' +
      '<span class="t-titulo">' + esc(d ? d.n : x.texto) + '</span>' + (d && d.p && d.p.length ? '<span class="t-record">🏆 ' + d.p.length + '</span>' : "") +
      '<span class="t-fecha">' + fechaBonita(x.fecha) + '</span></button>';
  }
  const abierto = !!postsAbiertos[x.id];
  let h = '<div class="tarjeta-entreno post-visual' + (abierto ? " abierta" : "") + '" style="--c:' + color + '" data-post-visual="' + esc(x.id) + '">';
  if (d && d.e) {
    const records = (d.p || []).length;
    const fila = function (e) {
      const ej = buscarEj(e.i), m = mejorDeLista(e.s);
      return '<div><span>' + ((d.p || []).indexOf(e.i) >= 0 ? '<i aria-hidden="true" style="font-style:normal">🏆 </i>' : "") + '<span>' + esc(ej ? ej.nombre : e.i) + '</span></span><span class="num">' + (m ? String(m[0]).replace(".", ",") + ' × ' + m[1] : "") + '</span></div>';
    };
    // Lo más destacado: el primer récord; si no hay, el primer ejercicio
    const destacado = d.e.find(function (e) { return (d.p || []).indexOf(e.i) >= 0; }) || d.e[0];
    h += '<div class="t-arriba"><div class="t-apix">' + apixSVG(records ? "celebra" : "orgulloso", "", etapa) + '</div>' +
      '<div class="grow"><span class="t-tipo">' + (records ? "🏆 " + (records === 1 ? "Nuevo récord" : records + " récords") : "Entreno completado") + '</span>' +
      '<h2 class="t-titulo">' + esc(d.n) + '</h2>' +
      '<p class="t-linea"><span class="num">' + d.d + '</span> min' + (d.e.length ? ' · <span class="num">' + d.e.length + '</span> ' + tr("ejercicios") + ' · <span class="num">' + miles(pesoVista(d.v)) + '</span> ' + unidadPeso() : "") + '</p></div>' +
      '<span class="t-flecha" aria-hidden="true">▾</span></div>' +
      '<div class="t-lista">' + (abierto ? d.e.map(fila).join("") : (destacado ? fila(destacado) : "")) +
      // Cardio del entreno: [id, minutos, km]
      ((abierto || !d.e.length) && d.c ? d.c.map(function (c) {
        const t = buscarCardio(c[0]);
        return t ? '<div><span>' + t.icono + ' <span>' + t.nombre + '</span></span><span class="num">' + c[1] + ' min' + (c[2] ? ' · ' + String(c[2]).replace(".", ",") + ' km' : "") + '</span></div>' : "";
      }).join("") : "") + '</div>';
  } else {
    h += '<div class="t-arriba"><div class="t-apix">' + apixSVG("celebra", "", etapa) + '</div><div class="grow"><span class="t-tipo">' + { record: "🏆 Récord", rango: "⬆️ Rango", entreno: "Entreno" }[x.tipo] + '</span>' +
      '<h2 class="t-titulo t-texto">' + esc(x.texto) + '</h2></div></div>';
  }
  return h + '</div>';
}

// Cada usuario tiene siempre el mismo color (sale de las letras de su nombre)
function colorUsuario(nombre) {
  let n = 0;
  for (const c of String(nombre || "?")) n = (n * 31 + c.charCodeAt(0)) % 360;
  return "hsl(" + n + " 62% 52%)";
}
// Avatar de una persona: su color e icono si los ha elegido; si no, su inicial con un color fijo.
// "de" es "yo", el id de un amigo, o nada (solo el nombre).
function avatarColor(nombre, extra, de) {
  let est = null;
  if (de === "yo" || (de && typeof nube !== "undefined" && de === nube.id)) est = miPerfilSocial();
  else if (de) { const a = socialNube.amigos.find(function (x) { return x.id === de; }); est = a && a.perfil ? a.perfil : null; }
  if (est && fotoValida(est.foto)) return '<span class="avatar de-color con-foto' + (extra ? " " + extra : "") + '"><img src="' + est.foto + '" alt=""></span>';
  const color = est && COLORES_PERFIL.includes(est.color) ? est.color : colorUsuario(nombre);
  const dentro = est && ICONOS_PERFIL.includes(est.icono) ? est.icono : esc((nombre || "?")[0]).toUpperCase();
  return '<span class="avatar de-color' + (extra ? " " + extra : "") + '" style="background:' + color + ';color:' + letraSobre(color) + '" data-no-traducir>' + dentro + '</span>';
}

// Una publicación de la nube: autor, resumen del entreno y reacciones
// Una publicación: quién, la tarjeta compacta y una fila con las reacciones
function postNubeHtml(x) {
  const idPerfil = x.mio ? "yo" : x.autorId;
  const rango = x.mio ? (puntosGlobal() === null ? null : rangoDePuntos(puntosGlobal())) : x.rango;
  let h = '<article class="insta"><div class="insta-cab"><button class="row" data-act="ver-amigo" data-a="' + esc(idPerfil) + '" aria-label="Ver perfil">' + avatarColor(x.autor, "", idPerfil) +
    '<span class="grow" style="text-align:left"><span class="name small" data-no-traducir>' + esc(x.autor) + '</span><span class="muted small" style="display:block">' + nombreRango(rango) + ' · ' + fechaBonita(x.fecha) + '</span></span></button>' +
    (x.mio ? '<button class="btn-txt small" data-act="social-borrar-post" data-a="' + esc(x.id) + '">' + (confirmar === "social-borrar-post" + x.id ? "Pulsa otra vez" : "Eliminar") + '</button>'
           : '<button class="btn-txt small" data-act="social-denunciar" data-a="' + esc(x.id) + '">Denunciar</button>') + '</div>' +
    tarjetaEntreno(x) +
    '<div class="insta-acciones">' + REACCIONES.map(function (r) {
      const n = x.reacciones.filter(function (y) { return y.r === r; }).length;
      const mia = x.reacciones.some(function (y) { return y.u === nube.id && y.r === r; });
      return '<button class="reaccion' + (mia ? " on" : "") + '" data-act="social-reaccion" data-a="' + esc(x.id) + '" data-b="' + r + '" aria-label="Reaccionar ' + r + '"><span class="emoji">' + r + '</span>' + (n ? '<span class="num">' + n + '</span>' : "") + '</button>';
    }).join("") +
    (x.detalle && x.detalle.e ? '<button class="btn-txt small ver-todo" data-act="ver-post" data-a="' + esc(x.id) + '">Ver todo</button>' : "") + '</div></article>';
  return h;
}

// Ventana para personalizar tu perfil: avatar (color e icono), frase y qué enseñas
let perfilEd = null;
function hojaEditarPerfil(nueva) {
  if (nueva || !perfilEd) perfilEd = miPerfilSocial();
  const usuario = estado.perfil.usuario;
  const colorVista = perfilEd.color || colorUsuario(usuario);
  let h = cabeceraHoja("Editar perfil", "\u200E@" + esc(usuario)) + '<div class="stack">' +
    '<div class="editar-vista">' + (perfilEd.foto ? '<span class="avatar de-color con-foto grande"><img src="' + perfilEd.foto + '" alt=""></span>'
      : '<span class="avatar de-color grande" style="background:' + colorVista + ';color:' + letraSobre(colorVista) + '" data-no-traducir>' + (perfilEd.icono || esc(usuario[0]).toUpperCase()) + '</span>') + '</div>' +
    '<div class="card stack tight"><h3>Foto de perfil</h3><div class="grid2">' +
      '<label class="btn-sec small boton-foto">📷 ' + (perfilEd.foto ? "Cambiar foto" : "Elegir o hacer foto") + '<input type="file" accept="image/*" data-foto-perfil hidden></label>' +
      (perfilEd.foto ? '<button class="btn-sec small" data-act="perfil-quitar-foto">Quitar foto</button>' : '<span></span>') + '</div>' +
      '<p class="muted small">Solo la ven tus amigos. Con foto, el color y el icono no se usan. No subas fotos de otras personas.</p></div>' +
    '<div class="card stack tight"><h3>Color</h3><div class="elegir-color">' + COLORES_PERFIL.map(function (c) {
      return '<button class="' + (perfilEd.color === c ? "on" : "") + '" style="background:' + c + '" data-act="perfil-color" data-a="' + c + '" aria-label="Color"></button>'; }).join("") + '</div></div>' +
    '<div class="card stack tight"><h3>Icono</h3><div class="elegir-icono"><button class="' + (!perfilEd.icono ? "on" : "") + '" data-act="perfil-icono" data-a="" data-no-traducir>' + esc(usuario[0]).toUpperCase() + '</button>' +
      ICONOS_PERFIL.map(function (e) { return '<button class="' + (perfilEd.icono === e ? "on" : "") + '" data-act="perfil-icono" data-a="' + e + '" data-no-traducir>' + e + '</button>'; }).join("") + '</div></div>' +
    '<div class="card stack tight"><label class="f">Tu frase <span class="muted small">(opcional, 80 letras)</span><input id="perfilBio" maxlength="80" value="' + esc(perfilEd.bio) + '" placeholder="Ej.: A por los 100 kg en banca"></label>' +
      '<p class="muted small">La ven tus amigos en tu perfil. No pongas datos personales.</p></div>' +
    '<div class="card stack tight"><label class="check"><input type="checkbox" id="perfilMarcas"' + (perfilEd.marcas ? " checked" : "") + '>Enseñar mis mejores marcas</label>' +
      '<p class="muted small">Para cambiar tu nombre de usuario o quién puede ver tu perfil, ve a Ajustes.</p></div>' +
    '<button class="btn" data-act="guardar-perfil-social">Guardar</button></div>';
  abrirHoja(h);
}

// ---------- Perfil (el tuyo o el de un amigo): página entera ----------
function perfilSocialHtml(id) {
  const mio = id === "yo";
  const a = mio ? null : socialNube.amigos.find(function (x) { return x.id === id; });
  if (!mio && !a) { vistaSocial = "feed"; return actividadNubeHtml(); }
  const t = mio ? miTarjeta() : null;
  const p = mio ? { rango: t.rango, racha: t.racha, entrenos: t.entrenos, marcas: t.records } : (a.perfil || {});
  const usuario = mio ? estado.perfil.usuario : (a.usuario || "?");
  const etapa = mio ? etapaApix() : etapaAmigo(p);
  const color = p.rango === null || p.rango === undefined ? "#8A5CFF" : RANGOS[p.rango].color;
  const bio = mio ? miPerfilSocial().bio : (typeof p.bio === "string" ? p.bio.slice(0, 80) : "");
  let h = '<div class="card perfil-cab" style="--c:' + color + '"><div class="perfil-apix">' + apixSVG("contento", "", etapa) + '<span class="perfil-avatar">' + avatarColor(usuario, "", mio ? "yo" : id) + '</span></div>' +
    '<h2 data-no-traducir>\u200E@' + esc(usuario) + '</h2><p class="muted small">Apix ' + ETAPAS_APIX[etapa].nombre + '</p>' +
    (bio ? '<p class="perfil-bio" data-no-traducir>' + esc(bio) + '</p>' : (mio ? '<p class="muted small">Añade una frase a tu perfil con «Editar perfil».</p>' : "")) +
    '<div class="perfil-cifras"><div><b class="num">' + (p.entrenos || 0) + '</b><span>entrenos</span></div><div><b class="num">' + (p.racha || 0) + '</b><span>sem. de racha</span></div>' +
    '<div>' + insignia(p.rango, "sm") + '<span>' + nombreRango(p.rango) + '</span></div></div>' +
    (mio ? '<div class="grid2" style="width:100%"><button class="btn small" data-act="editar-perfil-social">✏️ Editar</button><button class="btn-sec small" data-act="social-invitar">Compartir</button></div>' : "") + '</div>';
  const marcas = p.marcas || [];
  if (marcas.length) h += '<div class="card"><h3>' + (mio ? "Tus mejores marcas" : "Sus mejores marcas") + '</h3><div class="list">' + marcas.map(function (r) {
    return '<div class="item"><div class="grow"><span class="name small">' + esc(r.n) + '</span></div><span class="num">' + textoPesoReps(r.p, r.r) + '</span></div>';
  }).join("") + '</div></div>';
  // Cuadrícula con sus entrenos publicados
  const lista = mio ? socialNube.posts.filter(function (x) { return x.mio; }) : postsAmigo[id];
  h += '<h3 style="margin-top:4px">Entrenos</h3>';
  if (lista === undefined) h += '<p class="muted">Cargando…</p>';
  else if (lista === null) h += '<p class="err small">No se han podido cargar. Prueba otra vez más tarde.</p>';
  else if (!lista.length) h += '<p class="muted small">' + (mio ? "Aún no has publicado entrenos. Se publican solos al terminar si tienes activado «Mostrar mis entrenos» en Ajustes." : "Todavía no ha compartido ningún entreno.") + '</p>';
  else h += '<div class="perfil-rejilla">' + lista.map(function (x) { return tarjetaEntreno(x, true); }).join("") + '</div>';
  if (!mio) h += '<button class="btn-txt small btn-danger" data-act="social-quitar" data-a="' + esc(id) + '">' + (confirmar === "social-quitar" + id ? "¿Seguro?" : "Quitar de amigos") + '</button>' +
    '<button class="btn-txt small" data-act="social-moderar" data-a="' + esc(id) + '" data-b="' + esc(usuario) + '">Denunciar o bloquear</button>';
  if (!mio && lista === undefined) cargarPostsDe(id).then(function (r) {
    postsAmigo[id] = r;
    if (tab === "social" && vistaSocial === "perfil" && perfilSocial === id) pintarSocial();
  });
  return h;
}

// ---------- Perfil de un amigo y detalle de un entreno ----------
let hojaSocial = null;           // qué hoja social está abierta: { tipo: "amigo"|"post", id }
const postsAmigo = {};           // publicaciones de cada amigo ya cargadas

function postPorId(id) {
  let p = socialNube.posts.find(function (x) { return x.id === id; });
  if (p) return p;
  for (const k in postsAmigo) { p = (postsAmigo[k] || []).find(function (x) { return x.id === id; }); if (p) return p; }
  return null;
}
// Vuelve a pintar Social y la hoja abierta (por ejemplo tras reaccionar)
function repintarSocial() {
  if (tab === "social") pintarSocial();
  if (hojaSocial && !$("hoja").hidden) { if (hojaSocial.tipo === "amigo") hojaAmigo(hojaSocial.id, true); else hojaPost(hojaSocial.id, true); }
}

function hojaAmigo(id, mantener) {
  const a = socialNube.amigos.find(function (x) { return x.id === id; });
  if (!a) return;
  hojaSocial = { tipo: "amigo", id: id };
  const p = a.perfil || {};
  const eA = etapaAmigo(p);
  let h = cabeceraHoja('\u200E@' + esc(a.usuario || "?"), "Perfil de tu amigo") + '<div class="stack">' +
    '<div class="card row apix-amigo" style="gap:14px">' + apixSVG("contento", "s", eA) + '<div class="grow"><p class="label">Su Apix</p><h3>' + ETAPAS_APIX[eA].nombre + '</h3>' +
    '<p class="muted small">' + (eA === 4 ? "Etapa máxima. ¡Es una leyenda!" : "Etapa " + (eA + 1) + " de 5") + '</p></div></div>' +
    '<div class="card row" style="gap:14px">' + insignia(p.rango, "md") + '<div class="grow"><p class="name">' + nombreRango(p.rango) + '</p>' +
    '<p class="muted small">🔥 Racha de ' + (p.racha || 0) + (p.racha === 1 ? ' semana · ' : ' semanas · ') + (p.entrenos || 0) + (p.entrenos === 1 ? ' entreno' : ' entrenos') + '</p></div></div>';
  const marcas = p.marcas || [];
  if (marcas.length) h += '<div class="card"><h3>Sus mejores marcas</h3><div class="list">' + marcas.map(function (r) {
    return '<div class="item"><div class="grow"><span class="name small">' + esc(r.n) + '</span></div><span class="num">' + textoPesoReps(r.p, r.r) + '</span></div>';
  }).join("") + '</div></div>';
  h += '<div class="card"><h3>Actividad</h3><div>';
  const lista = postsAmigo[id];
  if (lista === undefined) h += '<p class="muted">Cargando…</p>';
  else if (lista === null) h += '<p class="err small">No se han podido cargar. Prueba otra vez más tarde.</p>';
  else if (!lista.length) h += '<p class="muted">Todavía no ha compartido ningún entreno.</p>';
  else for (const x of lista) h += postNubeHtml(x);
  h += '</div></div>' +
    '<button class="btn-txt small btn-danger" data-act="social-quitar" data-a="' + esc(id) + '">' + (confirmar === "social-quitar" + id ? "¿Seguro?" : "Quitar de amigos") + '</button></div>';
  if (mantener) { const c = $("hojaContenido"), y = c.scrollTop; c.innerHTML = h; c.scrollTop = y; } else abrirHoja(h);
  if (lista === undefined) cargarPostsDe(id).then(function (r) {
    postsAmigo[id] = r;
    if (hojaSocial && hojaSocial.tipo === "amigo" && hojaSocial.id === id && !$("hoja").hidden) hojaAmigo(id, true);
  });
}

// Mejor serie (por 1RM estimado) de una lista [[kg, reps], ...]
function mejorDeLista(series) {
  let mejor = null, valor = -1;
  for (const x of series) { const v = unaRM(x[0], x[1]); if (v > valor) { valor = v; mejor = x; } }
  return mejor;
}

function hojaPost(id, mantener) {
  const x = postPorId(id);
  if (!x || !x.detalle) return;
  hojaSocial = { tipo: "post", id: id };
  const d = x.detalle;
  let h = cabeceraHoja(esc(d.n), (x.mio ? "Tu entreno" : "\u200E@" + esc(x.autor)) + " · " + fechaBonita(x.fecha)) + '<div class="stack"><div class="grid3">' +
    '<div class="card"><p class="label">Duración</p><div class="big-num num">' + d.d + '</div><p class="muted small">min</p></div>' +
    '<div class="card"><p class="label">Ejercicios</p><div class="big-num num">' + d.e.length + '</div></div>' +
    '<div class="card"><p class="label">Peso total</p><div class="big-num num">' + miles(pesoVista(d.v)) + '</div><p class="muted small">' + unidadPeso() + '</p></div></div>';
  for (const e of d.e) {
    const ej = buscarEj(e.i);
    h += '<div class="card stack tight"><div class="row between"><h3>' + esc(ej ? ej.nombre : e.i) + '</h3>' + ((d.p || []).indexOf(e.i) >= 0 ? '<span class="pill pr">Récord</span>' : "") + '</div>';
    e.s.forEach(function (y, i) { h += '<div class="row between small"><span>Serie ' + (i + 1) + '</span><span class="num">' + textoPesoReps(y[0], y[1]) + '</span></div>'; });
    // Comparar su mejor serie con la tuya en ese ejercicio
    if (!x.mio && ej) {
      const suya = mejorDeLista(e.s);
      const tuya = mejorSerie(e.i);
      if (!tuya) h += '<p class="muted small comparar">Tú aún no has hecho este ejercicio.</p>';
      else if (suya) {
        const a = unaRM(suya[0], suya[1]), b = unaRM(tuya.peso, tuya.reps);
        const dif = a > 0 ? Math.round((b - a) / a * 100) : 0;
        h += '<p class="small comparar"><span class="muted">Su mejor serie hoy: ' + String(suya[0]).replace(".", ",") + ' × ' + suya[1] + ' · Tu mejor serie: ' + String(tuya.peso).replace(".", ",") + ' × ' + tuya.reps + '</span><br>' +
          (Math.abs(dif) < 3 ? '<b>🤝 Estáis muy igualados</b>' : (dif > 0 ? '<b style="color:var(--good)">💪 Tú vas un ' + dif + ' % por delante</b>' : '<b style="color:var(--warn)">🎯 Te saca un ' + (-dif) + ' %: ¡a por él!</b>')) + '</p>';
      }
    }
    h += '</div>';
  }
  if (!x.mio) h += '<p class="muted small">La comparación usa la fuerza estimada (1RM) de la mejor serie: así se pueden comparar series con distintas repeticiones.</p>';
  h += '</div>';
  if (mantener) { const c = $("hojaContenido"), y = c.scrollTop; c.innerHTML = h; c.scrollTop = y; } else abrirHoja(h);
}

function feedHtml() {
  const yo = miId();
  const posts = feedVisible();
  const permiso = puedePublicar();
  const ultima = estado.sesiones[estado.sesiones.length - 1];
  let h = '<div class="card stack tight"><h3>Tu último entreno</h3>';
  if (!ultima) h += '<p class="muted small">Cuando termines un entreno podrás guardarlo aquí y enviarlo a tus amigos.</p>';
  else {
    h += '<p class="small">' + esc(textoSesion(ultima)) + '</p><div class="grid2">' +
      (ultima.compartida ? '<button class="btn-sec" disabled>✓ En tu diario</button>' : '<button class="btn-sec" data-act="publicar-ultimo"' + (permiso.ok ? "" : " disabled") + '>Guardar en mi diario</button>') +
      '<button class="btn" data-act="compartir-fuera">Enviar a amigos</button></div>' +
      '<p class="muted small">«Enviar» abre WhatsApp, Instagram u otra app de tu móvil.</p>';
    if (!permiso.ok) h += '<p class="muted small">' + esc(permiso.msg) + '</p>';
  }
  h += '</div>';
  h += '<div class="card"><div>';
  if (posts.length === 0) h += '<p class="muted">Todavía no hay publicaciones.</p>';
  for (const x of posts) {
    const mio = x.autorId === yo;
    const autor = nombreDe(x.autorId, x.autorNombre);
    const gusta = x.likes.includes(yo);
    h += '<div class="post' + (x.id === postNuevo ? " nuevo" : "") + '"><div class="row">' + avatarColor(autor) +
      '<div class="grow"><span class="name small">\u200E@' + esc(autor) + (mio ? " (tú)" : "") + '</span><span class="muted small">' + fechaBonita(x.fecha) + (x.demo ? " · ficticio" : "") + '</span></div>' +
      '<span class="pill ' + (x.tipo === "record" ? "pr" : (x.tipo === "rango" ? "up" : "keep")) + '">' + { record: "Récord", rango: "Rango", entreno: "Entreno" }[x.tipo] + '</span></div>' +
      '<p>' + esc(x.texto) + '</p>' +
      '<div class="acts"><button class="reaccion' + (gusta ? " on" : "") + '" data-act="like" data-a="' + x.id + '"><span class="emoji">' + (gusta ? "♥" : "♡") + '</span><span class="num">' + x.likes.length + '</span></button>' +
      '<span>' + x.comentarios.length + ' ' + plural(x.comentarios.length, 'comentario', 'comentarios') + '</span>' +
      (mio ? '<button data-act="borrar-post" data-a="' + x.id + '">' + (confirmar === "borrar-post" + x.id ? "Pulsa otra vez" : "Eliminar") + '</button>'
           : '<button data-act="denunciar" data-a="' + x.id + '">Denunciar</button>') + '</div>';
    for (const c of x.comentarios) h += '<p class="comment"><b>\u200E@' + esc(nombreDe(c.autorId, c.autorNombre)) + '</b> ' + esc(c.texto) + '</p>';
    h += '<div class="row"><input placeholder="Escribe un comentario" id="com-' + x.id + '" maxlength="200" aria-label="Comentario"><button class="btn-sec" data-act="comentar" data-a="' + x.id + '">Enviar</button></div></div>';
  }
  return h + '</div></div>';
}

function amigosHtml() {
  const t = miTarjeta();
  const permiso = puedeCompartirTarjeta();
  let h = '<div class="card stack tight"><h3>Tu tarjeta de amigo</h3><div class="item" style="padding:4px 0">' + insignia(t.rango, "sm") +
    '<div class="grow"><span class="name">\u200E@' + esc(t.usuario) + '</span><span class="muted small">' + nombreRango(t.rango) + ' · racha ' + t.racha + ' sem · ' + t.entrenos + ' entrenos</span></div></div>' +
    '<button class="btn" data-act="compartir-tarjeta"' + (permiso.ok ? "" : " disabled") + '>Invitar a un amigo</button>' +
    '<p class="muted small">' + (permiso.ok ? "Le llega un enlace con tu rango, racha y 3 mejores marcas. Vuelve a enviarlo cuando mejores." : esc(permiso.msg)) + '</p></div>';
  h += '<div class="card stack tight"><h3>Añadir amigo</h3><div class="row"><input id="codigoAmigo" placeholder="Pega su enlace o código" aria-label="Enlace o código de tu amigo"><button class="btn-sec" data-act="anadir-amigo-real">Añadir</button></div>' +
    '<p class="muted small">Si abres su enlace en este móvil, se añade solo.</p></div>';
  const reales = estado.social.amigosReales || [];
  h += '<div class="card"><h3>Tus amigos' + (reales.length ? ' (' + reales.length + ')' : "") + '</h3><div class="list">';
  if (reales.length === 0) h += '<p class="muted" style="padding-top:8px">Aún no has añadido a nadie.</p>';
  for (const a of reales.slice().sort(function (x, y) { return (y.rango === null ? -1 : y.rango) - (x.rango === null ? -1 : x.rango); })) {
    h += '<div class="item" style="align-items:flex-start">' + insignia(a.rango, "sm") + '<div class="grow bloque"><span class="name">\u200E@' + esc(a.usuario) + '</span>' +
      '<span class="muted small">' + nombreRango(a.rango) + ' · racha ' + a.racha + ' sem · ' + a.entrenos + ' entrenos</span>' +
      (a.records.length ? '<span class="small">' + a.records.map(function (r) { return esc(r.n) + ' ' + String(r.p).replace(".", ",") + '×' + r.r; }).join(" · ") + '</span>' : "") +
      '<span class="muted small">Actualizado ' + fechaBonita(a.fecha) + '</span></div>' +
      '<button class="btn-txt small btn-danger" data-act="quitar-amigo-real" data-a="' + esc(a.uid) + '">' + (confirmar === "quitar-amigo-real" + a.uid ? "¿Seguro?" : "Quitar") + '</button></div>';
  }
  h += '</div></div>';
  if (estado.modo === "demo") h += amigosDemoHtml();
  return h;
}

function amigosDemoHtml() {
  let h = '<div class="card stack tight"><h3>Buscar usuarios (demo)</h3><div class="search">' + I.buscar + '<input id="buscarUsuario" placeholder="Nombre de usuario" aria-label="Buscar usuario"></div><div class="list" id="resultadosUsuarios"></div>' +
    '<p class="muted small">Los perfiles privados y los bloqueados no aparecen.</p></div>';
  h += '<div class="card"><h3>Amigos de la demo</h3><div class="list">';
  if (estado.social.amigos.length === 0) h += '<p class="muted" style="padding-top:8px">Todavía no has añadido ninguno.</p>';
  for (const u of estado.social.amigos) {
    const d = usuarioDemo(u);
    h += '<div class="item">' + insignia(d ? d.rango : null, "sm") + '<div class="grow"><span class="name">\u200E@' + esc(d ? d.usuario : u) + '</span><span class="muted small">Ficticio</span></div>' +
      '<button class="btn-txt small btn-danger" data-act="quitar-amigo" data-a="' + u + '">Eliminar</button><button class="btn-txt small" data-act="bloquear" data-a="' + u + '" style="color:var(--muted)">Bloquear</button></div>';
  }
  h += '</div></div>';
  if (estado.social.bloqueados.length) {
    h += '<div class="card"><h3>Bloqueados</h3><div class="list">';
    for (const u of estado.social.bloqueados) h += '<div class="item"><span class="grow">\u200E@' + esc(usuarioDemo(u) ? usuarioDemo(u).usuario : u) + '</span><button class="btn-txt small" data-act="desbloquear" data-a="' + u + '">Desbloquear</button></div>';
    h += '</div></div>';
  }
  return h;
}

function resultadosUsuarios(texto) {
  const cont = $("resultadosUsuarios");
  if (!cont) return;
  if (!texto.trim()) { cont.innerHTML = ""; return; }
  const lista = buscarUsuarios(texto);
  if (lista.length === 0) { cont.innerHTML = '<p class="muted small" style="padding-top:8px">No hay usuarios con ese nombre.</p>'; return; }
  cont.innerHTML = lista.map(function (u) {
    const ya = estado.social.amigos.includes(u.uid);
    return '<div class="item">' + insignia(u.rango, "sm") + '<span class="grow name">\u200E@' + esc(u.usuario) + '</span>' +
      (ya ? '<span class="muted small">Amigos</span>' : '<button class="btn-sec small" data-act="anadir-amigo" data-a="' + u.uid + '">Añadir</button>') + '</div>';
  }).join("");
}

// Retos personales: meta propia y progreso calculado solo con tus entrenos registrados
let retoAbierto = "";          // reto con el menú de los tres puntos abierto
function retosHtml() {
  // Los retos antiguos con datos inventados se ignoran
  const retos = estado.social.retos.filter(retoSano);
  const enCurso = retos.filter(function (r) { return r.fin >= hoy() && !r.archivado; });
  const terminados = retos.filter(function (r) { return r.fin < hoy() || r.archivado; });
  let h = '<div class="card" id="misRetos"><p class="label">Mis retos</p>';
  if (!enCurso.length) h += '<p class="muted" style="margin:10px 0 14px">Ponte una meta y la app la cuenta sola con tus entrenos.</p>';
  h += enCurso.map(retoHtml).join("") + '<button class="btn-sec full" data-act="nuevo-reto">Nuevo reto</button>';
  // Los terminados van plegados, en una línea, para no alargar Progreso. Si estás borrando uno, siguen abiertos
  const borrando = terminados.some(function (r) { return confirmar === "reto-" + r.id; });
  if (terminados.length) h += '<details class="retos-fin"' + (borrando ? " open" : "") + '><summary class="small">Retos terminados</summary>' + terminados.map(retoTerminadoHtml).join("") + '</details>';
  return h + '</div>';
}

// El nombre en trozos, para que el traductor reconozca el ejercicio
function tituloReto(r) {
  if (r.tipo === "marca") return '<span>' + esc(buscarEj(r.ejercicio).nombre) + '</span>: <span class="junto">' + textoPesoReps(r.meta, r.reps) + '</span>';
  if (r.tipo === "mejora") return '<span>' + esc(buscarEj(r.ejercicio).nombre) + '</span>: <span>+' + String(r.meta).replace(".", ",") + ' %</span>';
  return '<span>' + nombreReto(r) + '</span>';
}

// Cada frase en su <span>: así el traductor las reconoce una a una
function frasesSueltas(texto) { return '<span>' + texto.replace(/\. (?=[A-ZÁÉÍÓÚ])/g, '.</span> <span>') + '</span>'; }

// "42,5 kg de 45 kg", "7 de 16", "60,8 kg → 62 kg"
function cifraReto(r) {
  const v = progresoReto(r), u = unidadReto(r.tipo, r.meta), kilos = r.tipo === "marca" || r.tipo === "peso";
  const meta = kilos ? kgTexto(r.meta) + " kg" : numero(r.meta) + (r.tipo === "entrenos" ? "" : " " + u);
  // En una marca se enseña tu mejor serie entera: las repeticiones también son progreso
  const s = r.tipo === "marca" ? mejorSerieDelReto(r) : null;
  const ahora = s ? textoPesoReps(s.peso, s.reps) : kilos ? kgTexto(v) + " kg" : numero(v) + (u === "%" ? " %" : "");
  if (r.tipo === "marca") return '<b>' + (s ? ahora : "—") + '</b> <span>' + (s ? "tu mejor serie" : "aún sin hacer") + '</span>';
  return '<b>' + ahora + '</b> ' + (r.tipo === "peso" ? '<span dir="ltr">→</span> <span>' + meta + '</span>' : '<span>de ' + meta + '</span>');
}

// Un reto en marcha: qué es, cuánto llevas, la barra y si vas a tiempo
function retoHtml(r) {
  const conseguido = retoConseguido(r), abierto = retoAbierto === r.id;
  const ritmo = conseguido ? { texto: "Conseguido", nivel: "bien" } : ritmoReto(r);
  const color = { bien: "var(--good)", justo: "var(--warn)" }[ritmo.nivel] || "var(--muted)";
  let abajo = "";
  if (conseguido && retoSiguiente(r)) abajo = '<button class="btn-sec full" data-act="reto-siguiente" data-a="' + r.id + '">' + (r.tipo === "marca" ? "Ir a por más" : "Repetir reto") + '</button>';
  else if (r.tipo === "peso" && !conseguido && !pesadoHoy()) abajo = '<button class="btn-txt small" data-act="reto-pesarme">Apuntar mi peso de hoy</button>';
  if (abierto) abajo = '<div class="reto-chips" style="grid-template-columns:1fr 1fr">' + (conseguido || !r.semanas ? "" : '<button data-act="reto-cambiar" data-a="' + r.id + '">Cambiar la meta</button>') +
    '<button class="btn-danger" data-act="borrar-reto" data-a="' + r.id + '">' + (confirmar === "reto-" + r.id ? "Pulsa otra vez para eliminar" : "Eliminar reto") + '</button></div>';
  return '<div class="reto"><div class="row between"><h3>' + tituloReto(r) + '</h3>' +
    '<button class="reto-menu" data-act="reto-menu" data-a="' + r.id + '" aria-label="Opciones del reto" aria-expanded="' + abierto + '">⋯</button></div>' +
    '<p class="reto-cifra num">' + cifraReto(r) + '</p>' +
    '<span class="barra-avance"><i style="width:' + pctReto(r) + '%"></i></span>' +
    '<p class="small" style="color:' + color + '">' + frasesSueltas(ritmo.texto) + '</p>' + abajo + '</div>';
}
function pesadoHoy() { return estado.pesoCorporal.some(function (x) { return x.fecha === hoy(); }); }

// Al acabar un entreno: los retos que has hecho avanzar, primero los conseguidos
function retosResumenHtml(s) {
  const lista = retosDelEntreno(s);
  if (!lista.length) return "";
  return '<div class="card stack tight"><h3>Tus retos</h3>' + lista.map(function (x) {
    return '<div class="reto-res"><p class="row between"><b>' + tituloReto(x.reto) + '</b>' + (x.conseguido ? '<span class="pill up">Conseguido</span>' : "") + '</p>' +
      '<p class="small num">' + cifraReto(x.reto).replace(/<\/?b>/g, "") + '</p><span class="barra-avance"><i style="width:' + pctReto(x.reto) + '%"></i></span></div>';
  }).join("") + '</div>';
}

function retoTerminadoHtml(r) {
  const si = retoConseguido(r);
  return '<div class="row between small reto-fin"><span class="grow">' + tituloReto(r) + (si || r.tipo === "marca" ? "" : '<br><span class="muted">' + cifraReto(r).replace(/<\/?b>/g, "") + '</span>') + '</span><span class="pill ' + (si ? "up" : "keep") + '">' + (si ? "Conseguido" : "No conseguido") + '</span>' +
    '<button class="reto-menu" data-act="borrar-reto" data-a="' + r.id + '" aria-label="Eliminar reto">' + (confirmar === "reto-" + r.id ? "¿Borrar?" : "✕") + '</button></div>';
}

// =====================================================
// HOJAS (ventanas que suben desde abajo)
// =====================================================

// ---------- Duelo de entreno (modo de prueba: contra un bot) ----------
function textoResultadoDuelo(d) {
  if (d.tu > d.bot) return "¡Has ganado! " + d.tu + " contra " + d.bot + ".";
  if (d.tu < d.bot) return "Ha ganado el bot: " + d.bot + " contra " + d.tu + ".";
  return "Empate a " + d.tu + ".";
}

// Series de un ejercicio en texto: «60 kg × 8 · 60 kg × 8 · 60 kg × 7»
function textoSeriesDuelo(series) {
  return series.filter(function (s) { return s.hecha; }).map(function (s) {
    return s.peso ? kgTexto(s.peso) + " kg × " + s.reps : s.reps + " reps";
  }).join(" · ");
}

// Un ejercicio del duelo: rango, nombre, nota (o «?» si aún está oculta) y sus series
function ejercicioDuelo(x, fecha, oculta) {
  const p = mejorPuntos(x, fecha);
  if (p === null) return "";
  const ej = buscarEj(x.id);
  const icono = oculta ? '<span class="duelo-oculto">?</span>' : insignia(rangoDePuntos(p), "sm");
  return '<div class="duelo-ej"><div class="duelo-fila">' + icono + '<span>' + esc(ej.nombre) +
    (ej.compuesto ? ' <span class="muted small">×2</span>' : "") + '</span><b class="num">' + (oculta ? "?" : Math.round(p)) + '</b></div>' +
    '<p class="muted small duelo-series">' + textoSeriesDuelo(x.series) + '</p></div>';
}

// Tarjeta con el entreno completo de uno de los dos (tú o el rival)
function tarjetaEntrenoDuelo(titulo, sesion, oculta) {
  let h = '<div class="card stack tight"><div class="row between"><p class="label">' + esc(titulo) + '</p>' +
    '<span class="muted small">' + sesion.duracion + ' min</span></div>';
  for (const x of sesion.ejercicios) h += ejercicioDuelo(x, sesion.fecha, oculta);
  return h + '</div>';
}

function tarjetaDuelo() {
  const d = estado.duelo;
  const nivel = nivelEscalera();
  let h = '<div class="card stack tight"><div class="row between"><p class="label">⚔️ Duelo de entreno</p><span class="muted small">Prueba</span></div>';
  if (!d || dueloCaducado()) {
    if (d) h += '<p>El duelo ha caducado: pasaron ' + DIAS_DUELO + ' días sin entrenar.</p>';
    h += '<div class="duelo-escalon">' + insignia(nivel, "sm") + '<span><b>Vas por ' + nombreBot(nivel) + '</b>' +
      '<span class="muted small" style="display:block">Gana quien saque más nota en su próximo entreno.</span></span></div>' +
      '<div class="grid2"><button class="btn-sec small" data-act="duelo-empezar">⚔️ Retar</button>' +
      '<button class="btn-sec small" data-act="duelo-escalera">Ver escalera</button></div>';
  } else if (d.tu === null) {
    h += '<p><b>Tu próximo entreno contra ' + esc(d.rival) + '.</b> Su nota está oculta hasta que termines el tuyo.</p>';
    if (d.botSesion) {
      h += '<p class="muted small">Ya ha entrenado: ' + esc(d.botSesion.nombre) + ' · ' + d.botSesion.ejercicios.length + ' ejercicios · ' + d.botSesion.duracion + ' min</p>' +
        '<button class="btn-sec full" data-act="duelo-rival">👀 Ver su entreno</button>';
    }
  } else {
    h += '<p>' + textoResultadoDuelo(d) + '</p><div class="grid2">' +
      '<button class="btn-sec small" data-act="duelo-ver">Ver resultado</button>' +
      '<button class="btn-sec small" data-act="duelo-empezar">⚔️ ' + (d.subes ? "Retar a " + esc(nombreBot(nivel)) : "Revancha") + '</button></div>';
  }
  return h + '</div>';
}

// Escalera: un bot por rango, de Apex (arriba) a Hierro (abajo)
function hojaEscalera() {
  const nivel = nivelEscalera();
  let h = cabeceraHoja("Escalera de duelos", "Vas por " + nombreBot(nivel)) + '<div class="stack">' +
    '<p class="muted small" style="margin:0">Cada bot es más fuerte que el anterior. Si le ganas, subes un escalón.</p><div class="escalera">';
  for (let i = RANGOS.length - 1; i >= 0; i--) {
    let clase = "bloq", derecha = "🔒", texto = "Gana al anterior para desbloquearlo";
    if (i < nivel || (i === nivel && estado.escaleraCompleta)) { clase = "hecho"; derecha = '<span class="duelo-gana">✓ Ganado</span>'; texto = "Saca una nota de unos " + notaObjetivoBot(i); }
    else if (i === nivel) { clase = "ahora"; derecha = '<button class="btn-sec small" data-act="duelo-empezar">⚔️ Retar</button>'; texto = "Saca una nota de unos " + notaObjetivoBot(i); }
    h += '<div class="escalon ' + clase + '">' + insignia(i, "sm") + '<span><b>' + esc(nombreBot(i)) + '</b><span class="muted small" style="display:block">' + texto + '</span></span>' + derecha + '</div>';
  }
  h += '</div><button class="btn-txt btn-danger" data-act="duelo-reiniciar">' +
    (confirmar === "duelo-reiniciar" ? "Pulsa otra vez para reiniciar" : "Reiniciar escalera y duelos") + '</button>';
  return abrirHoja(h + '</div>');
}

// El entreno del rival mientras el duelo sigue abierto: ejercicios y series, con las notas ocultas
function hojaRival() {
  const d = estado.duelo;
  const oculta = d.tu === null;
  abrirHoja(cabeceraHoja("Entreno de " + d.rival, d.botSesion.nombre) + '<div class="stack">' +
    '<p class="muted small" style="margin:0">Ha hecho el día de tu rutina que te toca: así podréis compararos ejercicio a ejercicio.</p>' +
    tarjetaEntrenoDuelo("Sus ejercicios", d.botSesion, oculta) +
    (oculta ? '<p class="muted small">Sus notas se descubren cuando termines tu próximo entreno.</p>' : "") + '</div>');
}

// Una fila del cara a cara: tu nota y la del bot en el mismo ejercicio
function parDuelo(par, rival) {
  const ej = buscarEj(par.id);
  let estado = "";
  if (par.rival !== null) estado = par.tu > par.rival ? '<span class="duelo-gana">GANAS</span>' : (par.tu < par.rival ? '<span class="duelo-pierde">PIERDES</span>' : '<span class="muted small">EMPATE</span>');
  let h = '<div class="cc-par"><div class="cc-nom"><span>' + esc(ej.nombre) + (ej.compuesto ? ' <span class="muted small">×2</span>' : "") + '</span>' + estado + '</div>' +
    '<div class="cc-lado"><span class="cc-k">Tú</span><span class="cc-b"><i style="width:' + par.tu + '%;background:var(--accent)"></i></span><span class="cc-n">' + par.tu + '</span></div>';
  if (par.rival !== null) {
    const otro = par.rivalId !== par.id ? ' <span class="muted small">(' + esc(buscarEj(par.rivalId).nombre) + ')</span>' : "";
    h += '<div class="cc-lado"><span class="cc-k">Bot</span><span class="cc-b"><i style="width:' + par.rival + '%;background:#35C8FF"></i></span><span class="cc-n">' + par.rival + '</span></div>' + otro;
  } else {
    h += '<p class="muted small" style="margin:4px 0 0">' + esc(rival) + ' no hizo este ejercicio.</p>';
  }
  return h + '</div>';
}

function hojaDuelo() {
  const d = estado.duelo;
  const s = estado.sesiones.find(function (x) { return x.id === d.sesion; });
  const r = estado.duelos || { ganados: 0, perdidos: 0, empates: 0 };
  const gano = d.tu > d.bot;
  const titulo = gano ? "¡Has ganado el duelo!" : (d.tu < d.bot ? "Has perdido el duelo" : "Empate");
  let h = cabeceraHoja(titulo, "Contra " + d.rival) + '<div class="stack">' +
    '<div class="apix-resumen">' + apixSVG(gano ? "campeon" : "anima") +
    (gano ? '<div class="confeti" aria-hidden="true">' + "<i></i>".repeat(14) + '</div>' : "") +
    '<div class="duelo-marcador"><div><b>Tú</b><span class="num' + (gano ? " gana" : "") + '">' + d.tu + '</span></div>' +
    '<span class="muted">VS</span><div><b>' + esc(d.rival) + '</b><span class="num' + (d.bot > d.tu ? " gana" : "") + '">' + d.bot + '</span></div></div></div>';
  // Escalera: ¿has subido?
  if (d.subes) h += '<div class="card duelo-escalon">' + insignia(nivelEscalera(), "sm") + '<span><b>¡Subes un escalón!</b><span class="muted small" style="display:block">Tu siguiente rival es ' + esc(nombreBot(nivelEscalera())) + '.</span></span></div>';
  else if (gano && estado.escaleraCompleta && d.nivel === RANGOS.length - 1) h += '<div class="card"><b>🏆 ¡Has ganado a Bot Apex! Has completado la escalera.</b></div>';
  if (s) {
    // Por qué has ganado o perdido
    h += '<div class="card stack tight"><p class="label">' + (d.tu < d.bot ? "Por qué has perdido" : "Por qué has ganado") + '</p><ul class="duelo-motivos">';
    for (const m of motivosDuelo(d, s)) h += '<li>' + esc(m) + '</li>';
    h += '</ul></div>';
    // Cara a cara, ejercicio a ejercicio
    if (d.botSesion) {
      const cc = emparejarDuelo(d, s);
      const conPareja = cc.pares.filter(function (p) { return p.rival !== null; });
      const ganados = conPareja.filter(function (p) { return p.tu > p.rival; }).length;
      h += '<div class="card stack tight"><div class="row between"><p class="label">Cara a cara</p><span class="muted small">Le ganas ' + ganados + ' de ' + conPareja.length + '</span></div>';
      for (const p of cc.pares) h += parDuelo(p, d.rival);
      for (const y of cc.sobran) h += '<p class="muted small" style="margin:0">' + esc(d.rival) + ' también hizo ' + esc(buscarEj(y.id).nombre) + ' (' + y.p + ').</p>';
      h += '<p class="muted small" style="margin:0">Cuenta la mejor serie de cada ejercicio. Los grandes (×2) valen el doble.</p></div>';
      h += tarjetaEntrenoDuelo("Sus series", d.botSesion, false);
    }
  }
  const siguiente = d.subes ? "⚔️ Retar a " + esc(nombreBot(nivelEscalera())) : "⚔️ Revancha";
  h += '<div class="card"><span class="label">Tus duelos</span><p>' + r.ganados + (r.ganados === 1 ? ' ganado · ' : ' ganados · ') + r.perdidos + (r.perdidos === 1 ? ' perdido' : ' perdidos') +
    (r.empates ? ' · ' + r.empates + (r.empates === 1 ? ' empate' : ' empates') : "") + '</p></div>' +
    '<button class="btn" data-act="duelo-empezar">' + siguiente + '</button>' +
    '<button class="btn-sec full" data-act="duelo-escalera">Ver escalera</button></div>';
  abrirHoja(h);
}

// Cambiar el nombre de tu rutina
function hojaNombreRutina() {
  abrirHoja(cabeceraHoja("Nombre de la rutina", "Ponle un nombre que te guste.") + '<div class="stack">' +
    '<label class="f">Nombre<input id="fNombreRutina" value="' + esc(estado.rutina.nombre) + '" maxlength="40"></label>' +
    '<p class="err" id="nombreRutinaError"></p>' +
    '<button class="btn" data-act="guardar-nombre-rutina">Guardar</button></div>');
}

function abrirHoja(html) { if (pasoGuia >= 0) ocultarGuia();   // la guía no se queda encima de la ventana
  $("hojaContenido").innerHTML = html; $("hoja").hidden = false; $("hojaContenido").scrollTop = 0; }
function cerrarHoja() {
  $("hoja").hidden = true; $("hojaContenido").innerHTML = "";
  if (typeof eligiendoRutina !== "undefined") eligiendoRutina = false;
  // Perfil recién creado: después de ver la rutina, Apix enseña la app
  if (typeof tutorialTrasEnlace !== "undefined" && tutorialTrasEnlace) { tutorialTrasEnlace = false; setTimeout(function () { mostrarTutorial(0); }, 350); }
}
function cabeceraHoja(titulo, sub) {
  return '<div class="row between" style="margin-bottom:14px"><div class="grow">' + (sub ? '<p class="label">' + sub + '</p>' : "") + '<h2>' + titulo + '</h2></div><button class="icon-btn" data-act="cerrar-hoja" aria-label="Cerrar">' + I.cerrar + '</button></div>';
}

// ---------- Generador de rutinas ----------
// Generador guiado en 3 pasos. Las respuestas se guardan en "genOp" al pasar de un paso a otro.
let pasoGen = 1;
let genOp = null;
// Cada objetivo: dibujo y qué significa, para no elegir a ciegas
const OBJETIVO_INFO = { masa: ["💪", "Que tus músculos crezcan"], fuerza: ["🏋️", "Levantar cada vez más peso"], condicion: ["🔥", "Aguantar más y cansarte menos"], activo: ["🙂", "Moverte y sentirte bien"] };
function botonesObjetivo(actual, atributos) {
  return '<div class="grid2 opciones-grandes">' + OP_OBJETIVO.map(function (o) {
    return '<button type="button" class="opcion' + (actual === o[0] ? " on" : "") + '" ' + atributos + ' data-b="' + o[0] + '"><span class="ico">' + OBJETIVO_INFO[o[0]][0] + '</span><b>' + o[1] + '</b><span class="muted small">' + OBJETIVO_INFO[o[0]][1] + '</span></button>';
  }).join("") + '</div>';
}
function botonesNivel(actual, atributos) {
  return '<div class="stack tight">' + OP_EXPERIENCIA.map(function (o) {
    return '<button type="button" class="opcion fila' + (actual === o[0] ? " on" : "") + '" ' + atributos + ' data-b="' + o[0] + '">' + o[1] + '</button>';
  }).join("") + '</div>';
}

function hojaGenerador(reiniciar) {
  const p = estado.perfil;
  if (reiniciar || !genOp) {
    const nDias = Math.min(6, Math.max(2, p.dias));          // las rutinas que crea la app son de 2 a 6 días
    genOp = { objetivo: p.objetivo, nivel: p.experiencia, dias: nDias, duracion: p.duracion,
      calendario: (p.diasSemana && p.diasSemana.length === nDias) ? p.diasSemana.slice() : calendarioPorDefecto(nDias),
      equipo: p.equipo.slice(), tipo: "auto", prioridad: "", evitar: p.evitar || "" };
    pasoGen = 1;
  }
  const g = genOp;
  let h = cabeceraHoja("Generar rutina", "Paso " + pasoGen + " de 3") +
    '<div class="pasos-gen">' + [1, 2, 3].map(function (n) { return '<i class="' + (n <= pasoGen ? "on" : "") + '"></i>'; }).join("") + '</div><div class="stack">';
  if (pasoGen === 1) {
    h += '<h3>¿Qué quieres conseguir?</h3>' + botonesObjetivo(g.objetivo, 'data-act="gen-elegir" data-a="objetivo"') +
      '<h3>¿Cuánta experiencia tienes?</h3>' + botonesNivel(g.nivel, 'data-act="gen-elegir" data-a="nivel"');
  }
  if (pasoGen === 2) {
    h += '<h3>¿Cuántos días a la semana?</h3><div class="chips grandes">' + [2, 3, 4, 5, 6].map(function (n) {
      return '<button class="chip' + (g.dias === n ? " on" : "") + '" data-act="gen-elegir" data-a="dias" data-b="' + n + '">' + n + '</button>';
    }).join("") + '</div>' +
      '<h3>¿Qué días?</h3><div class="chips grandes dias-semana">' + NOMBRES_DIAS_SEMANA.map(function (n, i) {
      return '<button class="chip' + (g.calendario.includes(i) ? " on" : "") + '" data-act="gen-dia" data-a="' + i + '">' + n.slice(0, 2) + '</button>';
    }).join("") + '</div><p class="muted small">' + (g.calendario.length === g.dias ? "✓ " + g.dias + " días elegidos." : "Elige " + g.dias + " días (llevas " + g.calendario.length + ").") + '</p>' +
      '<h3>¿Cuánto tiempo por sesión?</h3><div class="chips grandes">' + OP_DURACION.map(function (o) {
      return '<button class="chip' + (g.duracion === o[0] ? " on" : "") + '" data-act="gen-elegir" data-a="duracion" data-b="' + o[0] + '">' + o[1] + '</button>';
    }).join("") + '</div>';
  }
  if (pasoGen === 3) {
    let eq = "";
    for (const k in EQUIPOS) eq += '<button class="opcion fila' + (g.equipo.includes(k) ? " on" : "") + '" data-act="gen-equipo" data-a="' + k + '">' + (g.equipo.includes(k) ? "✓ " : "") + EQUIPOS[k] + '</button>';
    h += '<h3>¿Qué material tienes?</h3><div class="grid2">' + eq + '</div>' +
      '<details class="mas-opciones"><summary>Opciones avanzadas (opcional)</summary><div class="stack tight" style="margin-top:8px">' +
      '<label class="f">Distribución<select id="gTipo">' + opciones(Object.keys(TIPOS_RUTINA).map(function (k) { return [k, TIPOS_RUTINA[k]]; }), g.tipo) + '</select></label>' +
      '<label class="f">Músculo prioritario<select id="gPrioridad"><option value="">Ninguno</option>' + Object.keys(GRUPOS).map(function (k) { return '<option value="' + k + '"' + (g.prioridad === k ? " selected" : "") + '>' + GRUPOS[k] + '</option>'; }).join("") + '</select></label>' +
      '<label class="f">Evitar ejercicios que contengan<input id="gEvitar" value="' + esc(g.evitar) + '"></label></div></details>' +
      (estado.evitados.length || estado.noDisponibles.length ? '<p class="muted small">Ejercicios que no salen porque no puedes hacerlos o no los hay en tu gimnasio: ' + (estado.evitados.length + estado.noDisponibles.length) + '. <button class="btn-txt small" data-act="abrir-gimnasio">Mi gimnasio</button></p>' : "");
  }
  h += '<p class="err" id="gError"></p><div class="grid2">' +
    (pasoGen > 1 ? '<button class="btn-sec" data-act="gen-paso" data-a="-1">← Atrás</button>' : '<button class="btn-sec" data-act="cerrar-hoja">Cancelar</button>') +
    (pasoGen < 3 ? '<button class="btn" data-act="gen-paso" data-a="1">Siguiente →</button>' : '<button class="btn" data-act="generar">Ver mi rutina</button>') + '</div>' +
    '<p class="muted small">Se crea con reglas de entrenamiento (sin IA). Luego puedes editarla.</p></div>';
  abrirHoja(h);
}

function hojaPropuesta() {
  const r = propuesta;
  if (r.famosa) { hojaFamosa(); return; }
  const obj = objetivoVolumen(r.objetivo, r.nivel);
  const v = volumenSemanal(r);
  // Perfil recién creado: solo los días y los ejercicios. Los detalles de series se ven al crear otra rutina
  const simple = eligiendoRutina && !r.compartida;
  const prob = simple ? [] : avisosRutina(r);
  const cortos = prob.filter(function (x) { return x.tipo === "volumen-bajo"; }).length;
  const cosas = prob.length - (cortos > 3 ? cortos - 1 : 0);          // muchos músculos cortos es un solo aviso
  let h = cabeceraHoja(r.compartida ? (r.autor ? esc(r.autor) + " te pasa su rutina" : "Te han pasado una rutina") : "Tu nueva rutina", esc(r.nombre)) + '<div class="stack">' +
    ((r.famosa || r.compartida) && cambiosFamosa.length ? '<div class="card" style="border-color:var(--warn)"><p class="small"><b>Adaptada a tu gimnasio:</b> ' + cambiosFamosa.map(esc).join(" · ") + '</p></div>' : "") +
    '<div class="card resumen-rutina ' + (prob.length ? "aviso" : "ok") + '"><p class="big-num">' + (prob.length ? "⚠ Casi lista" : "✓ Lista para usar") + '</p>' +
    '<p class="small">' + r.dias.length + ' ' + plural(r.dias.length, "día", "días") + ' · ' + r.dias.reduce(function (t, d) { return t + d.ejercicios.length; }, 0) + ' ejercicios · ~' + Math.round(r.dias.reduce(function (t, d) { return t + duracionDia(d, r.factorDuracion); }, 0) / r.dias.length) + ' min por día</p>' +
    (prob.length ? '<p class="muted small">' + cosas + ' ' + plural(cosas, "cosa", "cosas") + ' que mejorar, abajo. Puedes usarla igual y ajustarla después.</p>' : '<p class="muted small">' + (r.famosa || simple ? "Puedes usarla tal cual y cambiar lo que quieras después." : "Todo bien: series, tiempo y descanso entre días.") + '</p>') + '</div>';
  r.dias.forEach(function (d) {
    const di = r.dias.indexOf(d);
    h += '<div class="card stack tight"><div class="row between"><div><p class="label">' + NOMBRES_DIAS_SEMANA[r.calendario[di]] + '</p><h3>' + esc(d.nombre) + '</h3></div><span class="muted small num">~' + duracionDia(d, r.factorDuracion) + ' min</span></div>';
    for (const o of d.ejercicios) h += '<div class="row between small"><span>' + esc(buscarEj(o.id).nombre) + (sesionesCon(o.id) ? ' <span class="muted">· lo haces</span>' : "") + '</span><span class="muted num" style="white-space:nowrap">' + o.series + ' × ' + o.repMin + '-' + o.repMax + '</span></div>';
    h += '</div>';
  });
  const pr = prob, antesDeDetalles = h;
  let tipos = [["duracion", "Duración dentro de tu tiempo"], ["volumen-bajo", "Suficientes series por músculo"], ["volumen-alto", "Sin demasiadas series"], ["recuperacion", "Recuperación entre días"]];
  if (r.famosa) tipos = [["vacio", "Ejercicios en todos los días"]];
  h += '<div class="card stack tight"><h3>Comprobaciones de la rutina completa</h3>';
  for (const t of tipos) {
    const fallos = pr.filter(function (x) { return x.tipo === t[0]; });
    h += '<div class="row small"><span style="width:20px;color:' + (fallos.length ? "var(--warn)" : "var(--good)") + '">' + (fallos.length ? "⚠" : "✓") + '</span><span class="grow">' + t[1] + '</span></div>';
    const juntos = t[0] === "volumen-bajo" && fallos.length > 3;      // con muy poco tiempo saldrían ocho avisos iguales
    if (juntos) h += '<p class="muted small" style="padding-left:30px">Casi todos los músculos se quedan con pocas series.</p>';
    else for (const x of fallos) h += '<p class="muted small" style="padding-left:30px">' + esc(x.msg) + '</p>';
    if (t[0] === "volumen-bajo" && fallos.length && !r.compartida) h += '<p class="small" style="padding-left:30px">Si puedes, añade un día o más minutos por entreno.</p>';
  }
  if (!r.famosa) h += '<p class="muted small">La recuperación se comprueba con tu calendario: ' + r.calendario.map(function (x) { return NOMBRES_DIAS_SEMANA[x].toLowerCase(); }).join(", ") + '. Cuentan también los músculos que trabajan como secundarios.</p>';
  if (r.factorDuracion !== 1) h += '<p class="muted small">Los minutos están calculados con lo que tú sueles tardar.</p>';
  h += '</div>';
  h += '<div class="card"><h3 style="margin-bottom:6px">Series por semana</h3><p class="muted small" style="margin-bottom:6px"><span>Lo ideal para ti son unas ' + obj + ' por músculo.</span> <span>Con ' + Math.ceil(minimoVolumen(r.objetivo, r.nivel)) + ' o más ya progresas.</span></p>';
  for (const g of GRUPOS_PRINCIPALES) {
    const pct = Math.min(100, v[g] / obj * 100);
    h += '<div class="musculo"><span>' + GRUPOS[g] + '</span><div class="bar' + (v[g] < minimoVolumen(r.objetivo, r.nivel) ? " fire" : "") + '"><i style="width:' + pct + '%"></i></div><span class="num muted" style="text-align:right">' + Math.round(v[g]) + '</span></div>';
  }
  h += '<p class="muted small" style="margin-top:6px">Los músculos que solo ayudan cuentan media serie. En los minutos entran las series, los descansos, el calentamiento y cambiar de un ejercicio a otro.</p></div>';
  if (simple) h = antesDeDetalles;
  h += (estado.rutina && confirmar === "usar-propuesta" ? '<p class="small" style="color:var(--warn)"><b>Tu rutina actual «' + esc(estado.rutina.nombre) + '» se sustituirá.</b> Tus entrenos guardados no se borran.</p>' : "") +
    '<button class="btn" data-act="usar-propuesta">' + (estado.rutina ? (confirmar === "usar-propuesta" ? "Sí, sustituir mi rutina" : "Usar esta rutina") : "Usar esta rutina") + '</button>' +
    (r.compartida ? '</div>' : r.famosa ? '<button class="btn-sec full" data-act="abrir-famosas">← Ver otras rutinas famosas</button></div>' : '<button class="btn-sec full" data-act="' + (eligiendoRutina ? 'elegir-rutina">← Volver' : 'abrir-generador">← Cambiar respuestas') + '</button></div>');
  abrirHoja(h);
}

// ---------- Novedades ----------
// Al abrir la app después de una actualización con cosas nuevas, Apix las enseña una vez.
// Para añadir novedades: pon un bloque nuevo ARRIBA del todo con un id nuevo (la fecha).
const NOVEDADES = [
  { id: "2026-12-10", cosas: [
    ["🔥", "La llama cambia de color", "Roja a los 30 días, azul a los 100, morada a los 300 y dorada a los 500."],
    ["🟢", "Anillo de la semana más claro", "Ahora ves cuándo tu racha está a salvo."],
    ["💬", "Apix tiene frases nuevas", "Lunes, viernes, día de pierna, Navidad…"],
    ["🗓️", "Entrenos pendientes", "Si te saltas un día, Inicio te lo recuerda."]
  ] }
];
function revisarNovedades() {
  if (!estado || !estado.perfil || !$("hoja").hidden || !$("celebra").hidden) return false;
  const ultima = NOVEDADES[0];
  let vista = null;
  try { vista = localStorage.getItem("apix-novedades-vistas"); localStorage.setItem("apix-novedades-vistas", ultima.id); } catch (e) { return false; }
  if (vista === ultima.id) return false;
  // Si acabas de empezar (aún no has entrenado), todo es nuevo para ti: no hace falta enseñarlo
  if (vista === null && !sesionesValidas().length) return false;
  let lista = "";
  for (const c of ultima.cosas) {
    lista += '<div class="card row" style="gap:12px;align-items:flex-start"><span style="font-size:1.5rem" aria-hidden="true">' + c[0] + '</span><div><b>' + c[1] + '</b><p class="muted small">' + c[2] + '</p></div></div>';
  }
  abrirHoja(cabeceraHoja("Novedades", "Lo nuevo de Apix Gym") + '<div class="stack">' +
    (estado.ajustes.mascota !== false ? '<div class="apix-card" style="margin:0">' + apixSVG("contento") + '<div class="bocadillo"><p class="label">Apix</p><p>¡He aprendido cosas nuevas! Mira:</p></div></div>' : "") +
    '<div class="stack tight">' + lista + '</div><button class="btn" data-act="cerrar-hoja">¡Genial!</button></div>');
  return true;
}

// ---------- Rutinas famosas ----------
// Solo una vez, al crear el perfil: con qué rutina empiezas. La recomendada ya está puesta, por si cierras sin elegir
let eligiendoRutina = false;
function hojaElegirRutina() {
  const p = estado.perfil;
  const objetivo = OP_OBJETIVO.find(function (o) { return o[0] === p.objetivo; })[1];
  const op = [["elegir-recomendada", "⭐", "Rutina recomendada", "<span>La app te la hace con lo que has puesto:</span> <span>" + p.dias + plural(p.dias, " día", " días") + "</span> · <span>" + objetivo + "</span>"],
    ["abrir-famosas", "🏆", "Rutina famosa", "5×5, PPL, torso y pierna… Te digo cuál te va mejor."],
    ["elegir-crear", "✏️", "Crear mi rutina", "Tú eliges los ejercicios de cada día."]];
  abrirHoja(cabeceraHoja("¿Con qué rutina empiezas?", "Tu perfil está listo") + '<div class="stack tight">' + op.map(function (o) {
    return '<button class="accion-grande fila" data-act="' + o[0] + '"><span class="ico">' + o[1] + '</span><span><b>' + o[2] + '</b><span class="muted small" style="display:block">' + o[3] + '</span></span></button>'; }).join("") +
    '<p class="muted small">Podrás cambiarla cuando quieras en Entrenar.</p></div>');
}
let filtroFamosas = "todas";
const FILTROS_FAMOSAS = [["todas", "Todas"], ["2-3", "2-3 días"], ["4", "4 días"], ["5-6", "5-6 días"], ["casa", "Sin gimnasio"]];
function textoVeces(k) { return vecesFamosa(k).slice().sort().join(" o ") + " días"; }
function entraEnFiltro(k) {
  if (filtroFamosas === "todas") return true;
  if (filtroFamosas === "casa") return RUTINAS_FAMOSAS[k].lugar === "casa";
  return vecesFamosa(k).some(function (v) { return filtroFamosas.split("-").some(function (x) { return +x === v; }); });
}
// Una foto por ejercicio, del primer día
function fotosFamosa(k) {
  return '<div class="fotos-famosa">' + RUTINAS_FAMOSAS[k].plantilla[0].ejercicios.slice(0, 5).map(function (o) {
    return '<img src="' + fotosDe(o.id)[0] + '" alt="" loading="lazy">'; }).join("") + '</div>';
}
function tarjetaFamosa(x, destacada) {
  const r = RUTINAS_FAMOSAS[x.k], puesta = estado.rutina && estado.rutina.famosa === x.k;
  return '<button class="card famosa' + (destacada ? " para-ti" : "") + '" data-act="ver-famosa" data-a="' + x.k + '">' +
    (destacada ? '<p class="label" style="color:var(--accent)">Para ti</p>' : "") +
    '<div class="row between"><h3>' + esc(r.nombre) + '</h3>' + (puesta ? '<span class="pill keep">La tuya</span>' : "") + '</div>' +
    '<p class="muted small"><span>' + textoVeces(x.k) + '</span> · <span>~' + r.duracion + ' min</span> · <span>' + r.nivel + '</span></p>' +
    '<p class="small">' + esc(r.desc) + '</p>' +
    (destacada ? '<div class="razones">' + x.razones.map(function (t) { return '<span class="small">✓ <span>' + t + '</span></span>'; }).join("") + '</div>' : "") +
    fotosFamosa(x.k) + '</button>';
}
function hojaFamosas() {
  const orden = famosasParaTi();
  const primera = filtroFamosas === "todas" && orden[0].razones.length >= 2 ? orden[0] : null;
  const resto = orden.filter(function (x) { return x !== primera && entraEnFiltro(x.k); });
  abrirHoja(cabeceraHoja("Rutinas famosas", "Listas para usar") + '<div class="stack">' +
    '<div class="chips">' + FILTROS_FAMOSAS.map(function (f) {
      return '<button class="chip' + (f[0] === filtroFamosas ? " on" : "") + '" data-act="filtro-famosas" data-a="' + f[0] + '">' + f[1] + '</button>'; }).join("") + '</div>' +
    (primera ? tarjetaFamosa(primera, true) + '<p class="label" style="margin-top:4px">Las demás</p>' : "") +
    resto.map(function (x) { return tarjetaFamosa(x, false); }).join("") +
    '<p class="muted small">Si falta alguna máquina en tu gimnasio, se cambia sola por una parecida.</p>' +
    (eligiendoRutina ? '<button class="btn-txt" data-act="elegir-rutina">← Volver</button>' : "") + '</div>');
}
// La ficha de una famosa: qué es, cuántos días, qué se hace cada día y el botón siempre a mano
function hojaFamosa() {
  const r = propuesta, k = r.famosa, p = RUTINAS_FAMOSAS[k], n = r.diasSemana, d = r.dias.length, veces = vecesFamosa(k);
  const min = Math.round(r.dias.reduce(function (t, x) { return t + duracionDia(x, factorDuracion()); }, 0) / d);
  const puesta = estado.rutina && estado.rutina.famosa === k && estado.rutina.diasSemana === n;
  let h = cabeceraHoja(esc(r.nombre), "Rutina famosa") + '<div class="stack">' +
    '<p>' + esc(p.desc) + '</p>' +
    '<div class="grid3">' + [[n, "días/semana"], ["~" + min, "min por día"], [p.nivel.slice(0, 1).toUpperCase() + p.nivel.slice(1), "nivel"]].map(function (c, i) {
      return '<div class="card dato-famosa"><p class="' + (i < 2 ? "big-num" : "dato-texto") + '">' + c[0] + '</p><p class="muted small">' + c[1] + '</p></div>'; }).join("") + '</div>';
  if (veces.length > 1) h += '<div class="stack tight"><p class="label">¿Cuántos días puedes ir?</p><div class="seg">' + veces.slice().sort().map(function (v) {
    return '<button class="' + (v === n ? "on" : "") + '" data-act="veces-famosa" data-a="' + v + '">' + v + ' días</button>'; }).join("") + '</div>' +
    (n !== d ? '<p class="muted small">' + (n % d ? 'Los días se van turnando: una semana A-B-A y la siguiente B-A-B.' : 'Das dos vueltas a la semana: cada músculo, dos veces.') + '</p>' : "") + '</div>';
  if (cambiosFamosa.length) h += '<div class="card" style="border-color:var(--warn)"><p class="small"><b>Adaptada a tu gimnasio:</b> ' + cambiosFamosa.map(esc).join(" · ") + '</p></div>';
  r.dias.forEach(function (x, i) {
    h += '<details class="card dia-plegado"' + (i === 0 ? " open" : "") + '><summary><div class="grow"><p class="label"><span>Día ' + (i + 1) + '</span> · <span>~' + duracionDia(x, factorDuracion()) + ' min</span></p><h3>' + esc(x.nombre) + '</h3></div><span class="muted small">' +
      x.ejercicios.length + plural(x.ejercicios.length, ' ejercicio', ' ejercicios') + '</span><span class="flecha" aria-hidden="true">▾</span></summary><div class="stack tight" style="margin-top:10px">' +
      x.ejercicios.map(function (o) {
        return '<div class="row small ej-famosa"><img src="' + fotosDe(o.id)[0] + '" alt="" loading="lazy"><span class="grow">' + esc(buscarEj(o.id).nombre) + '</span><span class="muted num" style="white-space:nowrap">' + o.series + ' × ' + (o.repMin === o.repMax ? o.repMin : o.repMin + '-' + o.repMax) + '</span></div>'; }).join("") + '</div></details>';
  });
  const v = volumenSemanal(r), obj = objetivoVolumen(r.objetivo, r.nivel), tope = Math.max.apply(null, GRUPOS_PRINCIPALES.map(function (g) { return v[g] * n / d; }).concat(1));
  h += '<details class="card dia-plegado"><summary><div class="grow"><h3>Series por semana</h3></div><span class="flecha" aria-hidden="true">▾</span></summary><div style="margin-top:10px">' +
    GRUPOS_PRINCIPALES.map(function (g) { const s = Math.round(v[g] * n / d);
      return '<div class="musculo"><span>' + GRUPOS[g] + '</span><div class="bar"><i style="width:' + s / tope * 100 + '%"></i></div><span class="num muted" style="text-align:right">' + s + '</span></div>'; }).join("") +
    '<p class="muted small" style="margin-top:6px">Los músculos que solo ayudan cuentan media serie.</p></div></details>';
  const pide = estado.rutina && confirmar === "usar-propuesta";
  h += '<button class="btn-txt" data-act="abrir-famosas">← Ver otras rutinas</button><div class="pie-famosa">' + (pide ? '<p class="small"><b>Se cambiará por tu rutina actual.</b> Tus entrenos no se borran y podrás volver a la de antes.</p>' : "") +
    '<button class="btn full" data-act="usar-propuesta"' + (puesta ? " disabled" : "") + '>' + (puesta ? "Ya es tu rutina" : pide ? "Sí, cambiar mi rutina" : "Usar esta rutina") + '</button></div></div>';
  abrirHoja(h);
}

// ---------- Cambiar el orden arrastrando ----------
// Lista compacta: se mantiene pulsado el asa ⠿ y se arrastra. "orden" guarda las posiciones originales.
let ordenTemp = null;   // { titulo, sub, ids, orden, alGuardar, alCancelar, alCambiar }
// alCambiar (opcional): se llama en cada movimiento, para guardar al momento
function hojaOrdenar(titulo, sub, ids, alGuardar, alCancelar, alCambiar) {
  ordenTemp = { titulo: titulo, sub: sub, ids: ids, orden: ids.map(function (x, k) { return k; }), alGuardar: alGuardar, alCancelar: alCancelar, alCambiar: alCambiar };
  abrirHoja(cabeceraHoja(titulo, sub) + '<div class="stack">' +
    '<p class="muted small">Toca ▲ ▼ para subir o bajar un ejercicio, o mantén pulsado ⠿ y arrástralo.</p>' +
    '<div class="lista-orden" id="listaOrden"></div>' +
    '<button class="btn" data-act="orden-guardar">Listo</button>' +
    '<button class="btn-sec full" data-act="orden-cancelar">Dejarlo como estaba</button></div>');
  pintarListaOrden();
}

function pintarListaOrden(movido) {
  const ultima = ordenTemp.orden.length - 1;
  $("listaOrden").innerHTML = ordenTemp.orden.map(function (k, pos) {
    const ej = buscarEj(ordenTemp.ids[k]);
    const foto = miniaturaDe(ej.id);
    return '<div class="fila-orden' + (pos === movido ? " recien" : "") + '"><span class="orden num">' + (pos + 1) + '</span>' +
      (foto ? '<img class="foto-mini" src="' + foto + '" alt="">' : "") +
      '<span class="grow"><b class="small">' + esc(ej.nombre) + '</b><span class="muted small" style="display:block">' + GRUPOS[ej.grupo] + '</span>' + '</span>' +
      // Flechas para subir y bajar con un toque (más fácil que arrastrar)
      '<span class="flechas-orden"><button data-act="orden-mover" data-a="' + pos + ',-1" aria-label="Subir"' + (pos === 0 ? " disabled" : "") + '>▲</button>' +
      '<button data-act="orden-mover" data-a="' + pos + ',1" aria-label="Bajar"' + (pos === ultima ? " disabled" : "") + '>▼</button></span>' +
      '<span class="asa" aria-label="Arrastrar">⠿</span></div>';
  }).join("");
  $("listaOrden").querySelectorAll(".asa").forEach(function (asa) {
    asa.addEventListener("pointerdown", empezarArrastre);
    // En el iPhone, sin esto la ventana puede moverse en vez de arrastrar el ejercicio
    asa.addEventListener("touchstart", function (ev) { ev.preventDefault(); }, { passive: false });
  });
}

function empezarArrastre(ev) {
  ev.preventDefault();
  const asa = ev.currentTarget;
  const fila = asa.closest(".fila-orden");
  const filas = Array.prototype.slice.call($("listaOrden").children);
  const desde = filas.indexOf(fila);
  // Lo que ocupa cada fila (con el hueco entre filas)
  const alto = filas.length > 1 ? filas[1].offsetTop - filas[0].offsetTop : fila.offsetHeight;
  const y0 = ev.clientY + window.scrollY;
  let destino = desde;
  fila.classList.add("arrastrando");
  try { asa.setPointerCapture(ev.pointerId); } catch (e) { /* algunos navegadores no lo permiten */ }

  function mover(e) {
    const dy = e.clientY + window.scrollY - y0;
    fila.style.transform = "translateY(" + dy + "px)";
    destino = Math.max(0, Math.min(filas.length - 1, desde + Math.round(dy / alto)));
    // Las demás filas se apartan para dejar el hueco
    filas.forEach(function (f, k) {
      if (f === fila) return;
      let hueco = 0;
      if (desde < destino && k > desde && k <= destino) hueco = -alto;
      if (desde > destino && k < desde && k >= destino) hueco = alto;
      f.style.transform = hueco ? "translateY(" + hueco + "px)" : "";
    });
    // Cerca del borde de la pantalla, se desplaza sola
    if (e.clientY < 90) window.scrollBy(0, -12);
    else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 12);
  }
  function soltar() {
    asa.removeEventListener("pointermove", mover);
    asa.removeEventListener("pointerup", soltar);
    asa.removeEventListener("pointercancel", soltar);
    if (destino !== desde) {
      const k = ordenTemp.orden.splice(desde, 1)[0];
      ordenTemp.orden.splice(destino, 0, k);
      if (ordenTemp.alCambiar) ordenTemp.alCambiar(ordenTemp.orden);
      if (navigator.vibrate) navigator.vibrate(10);
    }
    pintarListaOrden();
  }
  asa.addEventListener("pointermove", mover);
  asa.addEventListener("pointerup", soltar);
  asa.addEventListener("pointercancel", soltar);
}

// ---------- Editor de un día ----------
function hojaEditarDia(i) {
  const d = estado.rutina.dias[i];
  let h = cabeceraHoja("Editar día", esc(estado.rutina.nombre)) + '<div class="stack">' +
    '<label class="f">Nombre del día<input data-in="nombre-dia" data-e="' + i + '" value="' + esc(d.nombre) + '" maxlength="40"></label>' +
    '<p class="muted small">Los cambios se guardan solos. ~' + duracionDia(d, factorDuracion()) + ' min con ' + d.ejercicios.length + ' ' + plural(d.ejercicios.length, "ejercicio", "ejercicios") + '.</p>';
  if (!d.ejercicios.length) h += '<div class="card" style="text-align:center"><p class="muted">Este día no tiene ejercicios.</p></div>';
  if (d.ejercicios.length > 1) h += '<button class="btn-reemplazar" data-act="ordenar-dia" data-a="' + i + '" style="margin-top:0">↕<span>Cambiar el orden</span></button>';
  d.ejercicios.forEach(function (o, k) {
    const ej = buscarEj(o.id);
    const foto = miniaturaDe(o.id);
    const resaltar = cambioEditor === i + "-" + k ? " recien" : "";
    h += '<div class="card editar-ej' + resaltar + '"><div class="row" style="gap:10px">' +
      '<span class="orden num">' + (k + 1) + '</span>' + (foto ? '<img class="foto-mini" src="' + foto + '" alt="" style="width:44px;height:44px">' : "") +
      '<div class="grow"><b class="small">' + esc(ej.nombre) + '</b><p class="muted small">' + GRUPOS[ej.grupo] + ' · ' + EQUIPOS[ej.equipo] + '</p>' + '</div></div>' +
      '<div class="steppers">' + [["series", "Series", 1], ["repMin", "Reps mín.", 1], ["repMax", "Reps máx.", 1], ["descanso", "Desc. (s)", 15]].map(function (c) {
        return '<div class="stepper"><span class="muted small">' + c[1] + '</span><div class="row"><button data-act="dia-paso" data-a="' + i + '" data-b="' + k + '" data-c="' + c[0] + ':-' + c[2] + '" aria-label="Menos">−</button>' +
          '<b class="num">' + o[c[0]] + '</b><button data-act="dia-paso" data-a="' + i + '" data-b="' + k + '" data-c="' + c[0] + ':' + c[2] + '" aria-label="Más">+</button></div></div>';
      }).join("") + '</div>' +
      '<div class="grid2"><button class="btn-sec small" data-act="dia-sustituir" data-a="' + i + '" data-b="' + k + '">' + I.cambiar + ' Cambiar</button>' +
      '<button class="btn-sec small btn-danger" data-act="dia-quitar" data-a="' + i + '" data-b="' + k + '">' + I.borrar + ' Quitar</button></div></div>';
  });
  cambioEditor = "";
  h += '<button class="btn-sec full" data-act="dia-anadir" data-a="' + i + '">+ Añadir ejercicio</button>' +
    '<div class="grid2"><button class="btn-sec" data-act="dia-duplicar" data-a="' + i + '">Duplicar día</button>' +
    '<button class="btn-sec btn-danger" data-act="dia-eliminar" data-a="' + i + '">' + (confirmar === "dia-eliminar" ? "¿Seguro? Pulsa otra vez" : "Eliminar día") + '</button></div>' +
    '<button class="btn" data-act="dia-listo">Listo</button></div>';
  abrirHoja(h);
}

// ---------- Biblioteca de ejercicios ----------
// modo: "ver", "sesion", "dia:i", "sust-sesion:k", "sust-dia:i:k"
let bibBase = null;
function hojaBiblioteca(modo, soloVariantesDe) {
  modoBib = modo;
  bibBase = soloVariantesDe || null;
  let titulo = modo === "ver" ? "Academia" : (modo.startsWith("sust") ? "Reemplazar ejercicio" : "Añadir ejercicio");
  let h = cabeceraHoja(titulo, EJERCICIOS.length + " ejercicios");
  if (soloVariantesDe) {
    const e = buscarEj(soloVariantesDe);
    h += '<p class="label" style="margin-bottom:6px">Equivalentes a ' + esc(e.nombre) + '</p><div class="list" style="margin-bottom:14px">' +
      e.variantes.map(function (id) { return filaEj(buscarEj(id)); }).join("") + '</div><p class="label">O elige cualquier otro</p>';
  }
  h += '<div class="stack tight" style="margin-top:8px"><div class="search">' + I.buscar + '<input id="bibTexto" placeholder="Buscar ejercicio" value="' + esc(filtroBib.texto) + '" aria-label="Buscar ejercicio"></div>' +
    '<div class="chips"><button class="chip' + (filtroBib.favoritos ? " on" : "") + '" data-act="bib-fav">★ Favoritos</button>' +
    '<button class="chip' + (!filtroBib.grupo ? " on" : "") + '" data-act="bib-grupo" data-a="">Todos</button>' +
    Object.keys(GRUPOS).map(function (g) { return '<button class="chip' + (filtroBib.grupo === g ? " on" : "") + '" data-act="bib-grupo" data-a="' + g + '">' + GRUPOS[g] + '</button>'; }).join("") + '</div>' +
    '<div class="chips"><button class="chip' + (!filtroBib.equipo ? " on" : "") + '" data-act="bib-equipo" data-a="">Todo el material</button>' +
    Object.keys(EQUIPOS).map(function (k) { return '<button class="chip' + (filtroBib.equipo === k ? " on" : "") + '" data-act="bib-equipo" data-a="' + k + '">' + EQUIPOS[k] + '</button>'; }).join("") + '</div></div>' +
    '<div class="list" id="bibLista" style="margin-top:8px"></div>';
  abrirHoja(h);
  pintarListaBib();
}

function filaEj(e) {
  const fav = estado.favoritos.includes(e.id);
  const accion = modoBib === "ver" ? "info-ej" : "elegir-ej";
  return '<button class="item" data-act="' + accion + '" data-a="' + e.id + '">' + (fotosDe(e.id) ? '<img class="gico foto" src="' + miniaturaDe(e.id) + '" alt="" loading="lazy" decoding="async">' : '<span class="gico">' + GRUPOS[e.grupo].slice(0, 3).toUpperCase() + '</span>') +
    '<span class="grow"><span class="name">' + esc(e.nombre) + (fav ? ' <span style="color:var(--warn)">★</span>' : "") + ((estado.noDisponibles || []).includes(e.id) ? ' <span class="muted small">· no hay en tu gimnasio</span>' : "") + '</span><span class="muted small">' + GRUPOS[e.grupo] + ' · ' + EQUIPOS[e.equipo] + ' · ' + ["", "Básico", "Medio", "Avanzado"][e.nivel] + '</span>' + '</span></button>';
}

// (normalizar y encajaBusqueda están en logica.js)

function pintarListaBib() {
  const lista = EJERCICIOS.filter(function (e) {
    return (!filtroBib.grupo || e.grupo === filtroBib.grupo) && (!filtroBib.equipo || e.equipo === filtroBib.equipo) &&
      (!filtroBib.favoritos || estado.favoritos.includes(e.id)) && encajaBusqueda(e, filtroBib.texto);
  });
  $("bibLista").innerHTML = lista.length ? lista.map(filaEj).join("") : '<p class="muted" style="padding:14px 0">No hay ejercicios con esos filtros.</p>';
}

// ---------- Ficha de la Academia ----------
// ---------- Ajustes fijos de cada máquina ("asiento 4, respaldo 2") ----------
const EQUIPO_CON_AJUSTES = ["maquina", "polea", "multipower"];
function ajusteMaquina(id) { return (estado.ajustesMaquina || {})[id] || ""; }

// Línea corta en la tarjeta del entreno: tu nota, o un enlace para apuntarla
function lineaAjusteMaquina(id) {
  const nota = ajusteMaquina(id);
  if (nota) return '<button class="link-nombre small banco-linea" data-act="editar-ajuste" data-a="' + id + '">⚙️ <span>' + esc(nota) + '</span></button>';
  const ej = buscarEj(id);
  // Se puede ocultar en Ajustes → Entrenamiento (las notas ya apuntadas se siguen viendo)
  if (estado.ajustes.avisoAjusteMaquina === false) return "";
  if (ej && EQUIPO_CON_AJUSTES.indexOf(ej.equipo) >= 0) return '<button class="btn-txt small banco-linea" data-act="editar-ajuste" data-a="' + id + '">⚙️ Apuntar ajustes de la máquina</button>';
  return "";
}

function hojaAjusteMaquina(id) {
  const ej = buscarEj(id);
  abrirHoja(cabeceraHoja("Ajustes de la máquina", esc(ej.nombre)) + '<div class="stack">' +
    '<p class="muted small">Apunta cómo dejas la máquina para no tener que acordarte: te saldrá cada vez que hagas este ejercicio.</p>' +
    '<label class="f">Tus ajustes<input id="ajusteTxt" maxlength="80" placeholder="Ej.: asiento 4, respaldo 2, agarre medio" value="' + esc(ajusteMaquina(id)) + '"></label>' +
    '<div class="grid2"><button class="btn-sec" data-act="borrar-ajuste" data-a="' + id + '">Borrar</button><button class="btn" data-act="guardar-ajuste" data-a="' + id + '">Guardar</button></div>' +
    (ajusteMaquina(id) ? "" : '<button class="btn-txt small" data-act="ocultar-aviso-ajuste">No mostrar más «Apuntar ajustes de la máquina»</button>') + '</div>');
  setTimeout(function () { const i = $("ajusteTxt"); if (i) i.focus(); }, 50);
}

function hojaEjercicio(id) {
  const e = buscarEj(id);
  const f = fichaEjercicio(id);
  const fav = estado.favoritos.includes(id);
  const p = puntosEjercicio(id);
  const rm = mejor1RM(id);
  const maquina = e.equipo === "maquina" || e.equipo === "polea";
  const noHay = (estado.noDisponibles || []).includes(id);
  function lista(items) { return '<ul class="pasos">' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul>'; }
  function bloque(num, titulo, color, cuerpo) {
    return '<div class="card stack tight"><div class="row"><span class="num-paso" style="background:' + color + '">' + num + '</span><h3>' + titulo + '</h3></div>' + cuerpo + '</div>';
  }

  let h = cabeceraHoja(esc(e.nombre), "Academia · " + GRUPOS[e.grupo]) + '<div class="stack">';

  // Fotos reales (dominio público), si hay una que muestre este mismo ejercicio
  const fotos = fotosDe(id);
  if (fotos) {
    h += '<div class="fotos">' + fotos.map(function (src, i) {
      return '<figure><img src="' + src + '" alt="' + esc(e.nombre) + ', posición ' + (i + 1) + ' de 2" loading="lazy" decoding="async"><figcaption>Posición ' + (i + 1) + '</figcaption></figure>';
    }).join("") + '</div><p class="muted small" style="margin-top:-6px">' + (FOTOS[id] === "IA" ? "Imágenes generadas por IA." : "Fotos: Free Exercise DB · dominio público.") + '</p>' +
      (FOTO_REFERENCIA[id] ? '<p class="small aviso-foto">ⓘ ' + FOTO_REFERENCIA[id] + '</p>' : "");
  }

  // Animación propia del patrón de movimiento
  const anim = animacionSVG(id, e.nombre);
  if (anim) {
    if (fotos) h += '<p class="label">Animación del movimiento</p>';
    h += '<div class="anim-caja">' + anim +
      '<div class="row between" style="padding:8px 12px 10px"><span class="muted small">Animación del patrón: ' + esc(e.patron.toLowerCase()) + '</span>' +
      '<button class="btn-txt small" data-act="pausar-anim">' + (animPausada ? "▶ Reproducir" : "❚❚ Pausar") + '</button></div></div>';
  }

  // Datos clave
  h += '<div class="card" style="padding:12px"><p class="label">Cómo apuntar el peso</p><p class="small">' + comoApuntar(e).largo + '</p></div>';
  h += '<div class="row wrap" style="gap:6px"><span class="pill keep">' + EQUIPOS[e.equipo] + '</span><span class="pill keep">Nivel: ' + ["", "básico", "medio", "avanzado"][e.nivel] + '</span><span class="pill keep">' + e.reps[0] + '-' + e.reps[1] + ' reps</span>' +
    (e.asistido ? '<span class="pill up">Asistido</span>' : "") + '</div>' +
    '<p class="small"><b>Músculo principal:</b> ' + GRUPOS[e.grupo] + (e.sec.length ? ' · <b>Secundarios:</b> ' + e.sec.map(function (g) { return GRUPOS[g]; }).join(", ") : "") + '</p>';
  if (e.asistido) h += '<p class="small" style="color:var(--warn)">En esta máquina los kg que escribes son <b>ayuda</b>: cuantos menos, más difícil.</p>';
  // Banco y su inclinación (cambia qué parte del músculo trabaja)
  if (BANCO[id]) h += '<div class="card" style="padding:12px"><p class="label">🪑 Banco</p><p class="small"><b>' + BANCO[id][0] + '</b></p>' +
    (BANCO[id][1] ? '<p class="small muted">' + BANCO[id][1] + '</p>' : "") + '</div>';

  // Tus ajustes de la máquina
  if (ajusteMaquina(id) || EQUIPO_CON_AJUSTES.indexOf(e.equipo) >= 0)
    h += '<div class="card row between" style="padding:12px;gap:10px"><div class="grow"><p class="label">⚙️ Mis ajustes</p><p class="small">' + (ajusteMaquina(id) ? "<b>" + esc(ajusteMaquina(id)) + "</b>" : '<span class="muted">Aún no has apuntado cómo dejas la máquina.</span>') + '</p></div>' +
      '<button class="btn-sec small" data-act="editar-ajuste" data-a="' + id + '">' + (ajusteMaquina(id) ? "Cambiar" : "Apuntar") + '</button></div>';
  // Agarre (dibujo de frente: cambia qué músculo trabaja más)
  if (AGARRE[id]) { const ag = TIPOS_AGARRE[AGARRE[id]];
    h += '<div class="card" style="padding:12px"><p class="label">✋ Agarre</p><p class="small"><b>' + ag.nombre + '</b></p>' +
      (FOTO_AGARRE[id] ? '<img src="fotos/' + id + '-agarre.jpg" alt="Detalle de las manos" loading="lazy" style="width:100%;border-radius:12px;margin:6px 0">' : "") + agarreSVG(id) + '<p class="small muted">' + ag.texto + '</p></div>'; }
  // Las cuatro partes de la ficha
  h += bloque("01", maquina ? "Preparación y ajuste de la máquina" : "Preparación", "var(--accent)", lista(f.preparacion));
  h += bloque("02", "Ejecución", "var(--accent)", '<ol class="pasos">' + f.ejecucion.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ol><p class="small" style="color:var(--good)"><b>Consejo:</b> ' + esc(f.consejo) + '</p>');
  h += bloque("03", "Errores que debes evitar", "var(--danger)", lista(f.errores));
  h += bloque("04", "Seguridad", "var(--warn)", lista(f.seguridad));

  if (f.alternativa) {
    h += '<div class="card row"><div class="grow"><p class="label">Alternativa para principiantes</p><p class="small">' + esc(f.alternativa.nombre) + '</p></div><button class="btn-sec small" data-act="info-ej" data-a="' + f.alternativa.id + '">Ver ficha</button></div>';
  }
  if (rm) {
    h += '<div class="card row">' + insignia(rangoDePuntos(p), "sm") + '<div class="grow"><p class="label">Tu marca</p><p><b class="num">' + kg(rm) + '</b> <span class="muted small">1RM estimada · ' + RANGOS[rangoDePuntos(p)].nombre + '</span></p></div></div>';
  }
  if (e.variantes.length) {
    h += '<div class="stack tight"><p class="label">Variantes equivalentes</p><div class="row wrap" style="gap:6px">' +
      e.variantes.map(function (v) { return '<button class="chip" data-act="info-ej" data-a="' + v + '">' + esc(buscarEj(v).nombre) + '</button>'; }).join("") + '</div></div>';
  }

  h += '<div class="grid2"><button class="btn-sec" data-act="fav" data-a="' + id + '">' + (fav ? "★ Quitar favorito" : "☆ Favorito") + '</button>' +
    '<button class="btn-sec" data-act="no-puedo" data-a="' + id + '">' + (estado.evitados.includes(id) ? "Sí puedo hacerlo" : "No puedo hacerlo") + '</button></div>';
  if (maquina) h += '<button class="btn-sec full" data-act="no-hay" data-a="' + id + '">' + (noHay ? "✓ Sí hay en mi gimnasio" : "No hay en mi gimnasio") + '</button>';
  if (estado.evitados.includes(id) || noHay) h += '<p class="muted small">Este ejercicio no aparecerá en las rutinas que generes.</p>';
  abrirHoja(h + '</div>');
  aplicarPausaAnim();
}

// Pausa las animaciones si el usuario lo pidió o si su sistema pide reducir el movimiento
let animPausada = false;
try { animPausada = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { }
function aplicarPausaAnim() {
  for (const s of document.querySelectorAll("svg.anim")) {
    try { if (animPausada) s.pauseAnimations(); else s.unpauseAnimations(); } catch (e) { }
  }
}

// ---------- Mi gimnasio: qué máquinas hay ----------
// Texto del buscador de Mi gimnasio (se vacía al abrir la hoja)
let textoGim = "";
function hojaMiGimnasio() {
  textoGim = "";
  const h = cabeceraHoja("Mi gimnasio", "Máquinas disponibles") + '<div class="stack">' +
    '<p class="muted small">Desmarca las máquinas que no hay en tu gimnasio. Las rutinas y las sugerencias solo usarán las que tengas.</p>' +
    '<div class="search">' + I.buscar + '<input id="gimTexto" placeholder="Buscar máquina" aria-label="Buscar máquina" autocomplete="off"></div>' +
    '<div class="grid2" id="gimBotones"><button class="btn-sec" data-act="gim-todas" data-a="1">Marcar todas</button><button class="btn-sec" data-act="gim-todas" data-a="0">Desmarcar todas</button></div>' +
    '<div class="stack" id="gimLista"></div>' +
    '<p class="muted small" id="gimCuenta"></p>' +
    '<button class="btn" data-act="cerrar-hoja">Listo</button></div>';
  abrirHoja(h);
  pintarListaGim();
}

// Lista de Mi gimnasio: solo las máquinas que encajan con lo buscado, por grupo muscular
function pintarCuentaGim() {
  const maquinas = EJERCICIOS.filter(function (e) { return e.equipo === "maquina" || e.equipo === "polea"; });
  const hay = maquinas.filter(function (e) { return !estado.noDisponibles.includes(e.id); }).length;
  $("gimCuenta").innerHTML = '<b>' + hay + ' de ' + maquinas.length + '</b> máquinas disponibles.';
}
function pintarListaGim() {
  pintarCuentaGim();
  const grupos = maquinasGimnasio(textoGim);
  // Mientras buscas se ocultan «Marcar/Desmarcar todas»: tocarían también las máquinas que no se ven
  $("gimBotones").hidden = !!textoGim.trim();
  $("gimLista").innerHTML = grupos.length ? grupos.map(function (x) {
    return '<div class="stack tight"><p class="label">' + GRUPOS[x.grupo] + '</p>' + x.ejercicios.map(function (e) {
      const hay = !estado.noDisponibles.includes(e.id);
      return '<label class="check"><input type="checkbox" data-in="gim" data-e="' + e.id + '"' + (hay ? " checked" : "") + '>' + esc(e.nombre) + '<span class="muted small" style="margin-left:auto">' + EQUIPOS[e.equipo] + '</span></label>';
    }).join("") + '</div>';
  }).join("") : '<p class="muted">No hay máquinas con ese nombre.</p>';
}

// ---------- Detalle de sesión ----------
function hojaSesion(id) {
  const s = estado.sesiones.find(function (x) { return x.id === id; });
  if (!s) return;
  const tc = totalCardio(s), unico = cardioUnico(s);
  const velocidad = unico ? velocidadVista(unico) : null;
  let h = cabeceraHoja(esc(s.diaNombre), fechaBonita(s.fecha)) + '<div class="stack">';
  if (s.ejercicios.length) {
    h += '<div class="grid3"><div class="card"><p class="label">Duración</p><div class="big-num num">' + s.duracion + '</div><p class="muted small">min</p></div>' +
      '<div class="card"><p class="label">Series efectivas</p><div class="big-num num">' + s.seriesEfectivas + '</div>' + (s.enRevision ? '<p class="muted small">+' + s.enRevision + ' en revisión</p>' : "") + '</div>' +
      '<div class="card"><p class="label">Peso total levantado</p><div class="big-num num">' + miles(pesoVista(s.volumen)) + '</div><p class="muted small">' + unidadPeso() + ' (sin peso corporal)</p></div></div>';
  } else {
    h += '<div class="' + (velocidad ? "grid3 cardio-casillas" : "grid2") + '"><div class="card"><p class="label">Cardio</p><div class="big-num num">' + tc.min + '</div><p class="muted small">min</p></div>' +
      '<div class="card"><p class="label">Distancia</p><div class="big-num num">' + (tc.km ? String(distVista(tc.km)).replace(".", ",") : "—") + '</div><p class="muted small">' + unidadDistancia() + '</p></div>' +
      (velocidad ? '<div class="card"><p class="label">Velocidad</p><div class="big-num num">' + String(velocidad).replace(".", ",") + '</div><p class="muted small">' + unidadDistancia() + '/h</p></div>' : "") + '</div>';
  }
  if (tc.min) {
    h += '<div class="card stack tight"><h3>🏃 Cardio</h3>' + s.cardio.map(function (c, i) {
      return '<div class="row between small"><span>' + cardioHtml(c, !unico) + '</span>' +
        (s.ejercicios.length || s.cardio.length > 1 ? '<button class="btn-txt small btn-danger" data-act="quitar-cardio-sesion" data-a="' + s.id + '" data-b="' + i + '">Quitar</button>' : "") + '</div>';
    }).join("") + '</div>';
  }
  for (const e of s.ejercicios) {
    h += '<div class="card stack tight"><div class="row between"><h3>' + esc(buscarEj(e.id).nombre) + '</h3>' + (s.prs.includes(e.id) ? '<span class="pill pr">Récord</span>' : "") + '</div>';
    e.series.forEach(function (x, i) {
      h += '<div class="row between small' + (x.hecha ? "" : " muted") + '"><span>Serie ' + (i + 1) + (x.hecha ? "" : " (no hecha)") + '</span><span class="num">' + textoMarca(e.id, x.peso, x.reps) + (x.rpe ? ' · esfuerzo ' + String(x.rpe).replace(".", ",") + ' de 10' : "") + '</span></div>';
      if (x.hecha && !serieValida(x)) h += '<div class="row small" style="color:var(--warn)"><span class="grow">⚠ En revisión: ' + esc(x.aviso || "") + '</span><button class="btn-txt small" data-act="confirmar-historial" data-a="' + s.id + '" data-b="' + e.id + '" data-c="' + i + '">Es correcto</button></div>';
    });
    if (e.nota) h += '<p class="muted small">Nota: ' + esc(e.nota) + '</p>';
    h += '</div>';
  }
  if (s.ejercicios.length) {
    h += '<button class="btn full" data-act="compartir-entreno" data-a="' + s.id + '">📤 Compartir este entreno</button>';
    h += '<button class="btn-sec full" data-act="editar-sesion" data-a="' + s.id + '">Corregir este entreno</button>';
  }
  h += '<button class="btn-txt btn-danger" data-act="borrar-sesion" data-a="' + s.id + '">' + (confirmar === "borrar-sesion" ? "Pulsa otra vez para eliminar" : "Eliminar esta sesión") + '</button></div>';
  abrirHoja(h);
}

// ---------- Corregir un entreno guardado ----------
// Corregir un entreno: se ve como al entrenar (kg, repeticiones y ✓)
let correccion = null;        // copia del entreno que estás corrigiendo
function hojaEditarSesion(id) {
  correccion = borradorCorreccion(estado.sesiones.find(function (x) { return x.id === id; }));
  pintarCorreccion();
}

function pintarCorreccion() {
  const s = estado.sesiones.find(function (x) { return x.id === correccion.id; });
  const altura = $("hojaContenido").scrollTop;
  const seguia = !!$("corrDuracion");               // al añadir o quitar algo, la pantalla no salta arriba
  let h = cabeceraHoja("Corregir entreno", esc(s.diaNombre) + " · " + fechaBonita(s.fecha)) + '<div class="stack corregir">' +
    '<div class="card row between"><label for="corrDuracion"><b>Duración</b></label><div class="row corr-tiempo">' +
      '<button class="icon-btn" data-act="corr-tiempo" data-a="-5" aria-label="5 minutos menos">−</button>' +
      '<input id="corrDuracion" type="number" inputmode="numeric" min="1" max="600" value="' + correccion.duracion + '"><span class="muted">min</span>' +
      '<button class="icon-btn" data-act="corr-tiempo" data-a="5" aria-label="5 minutos más">+</button></div></div>';
  correccion.ejercicios.forEach(function (e, ei) {
    const nombre = esc(buscarEj(e.id).nombre);
    if (e.quitado) {
      h += '<div class="card row between"><span class="muted grow corr-quitado">' + nombre + '</span><button class="btn-txt small" data-act="corr-quitar" data-a="' + ei + '">Deshacer</button></div>';
      return;
    }
    h += '<div class="card stack tight"><div class="row between"><h3 class="grow">' + nombre + '</h3><button class="btn-txt small btn-danger" data-act="corr-quitar" data-a="' + ei + '">Quitar</button></div>' +
      '<div class="corr-fila corr-cab"><span>Serie</span><span>' + unidadPeso() + '</span><span>Reps</span><span>Hecha</span></div>';
    e.series.forEach(function (x, si) {
      const lugar = ' data-e="' + ei + '" data-s="' + si + '"';
      h += '<div class="corr-fila' + (x.hecha ? " done" : "") + '"><b class="num">' + (si + 1) + '</b>' +
        '<input class="corr-peso" type="number" inputmode="decimal" step="0.5" min="0"' + lugar + ' value="' + pesoVista(x.peso) + '" aria-label="Peso de la serie ' + (si + 1) + '">' +
        '<input class="corr-reps" type="number" inputmode="numeric" min="0"' + lugar + ' value="' + x.reps + '" aria-label="Repeticiones de la serie ' + (si + 1) + '">' +
        '<button class="tick" data-act="corr-hecha" data-a="' + ei + '" data-b="' + si + '" aria-pressed="' + x.hecha + '" aria-label="Serie ' + (si + 1) + ' hecha">' + I.check + '</button></div>';
    });
    h += '<button class="btn-txt small" data-act="corr-serie" data-a="' + ei + '">+ Añadir serie</button></div>';
  });
  h += '<div class="corr-pie"><p class="err" id="edError" role="alert"></p><div class="row" style="gap:10px">' +
    '<button class="btn-sec" data-act="corr-cancelar">Cancelar</button><button class="btn grow" data-act="guardar-edicion">Guardar cambios</button></div></div></div>';
  abrirHoja(h);
  if (seguia) $("hojaContenido").scrollTop = altura;
}

// Lo que has escrito en las casillas pasa al borrador
function leerCorreccion() {
  correccion.duracion = Math.round(Number($("corrDuracion").value));
  $("hojaContenido").querySelectorAll(".corr-peso, .corr-reps").forEach(function (casilla) {
    if (casilla.value === casilla.defaultValue) return;                    // sin tocar: se queda el valor exacto
    const x = correccion.ejercicios[casilla.dataset.e].series[casilla.dataset.s];
    if (casilla.classList.contains("corr-peso")) x.peso = pesoDesdeVista(parseFloat(casilla.value));
    else x.reps = Number(casilla.value);
  });
}

// ---------- Importar ----------
let textoCopia = "";          // el archivo elegido. No se pone en la casilla: con fotos ocupa demasiado
function hojaImportar() {
  textoCopia = "";
  abrirHoja(cabeceraHoja("Restaurar copia", "Tus datos") + '<div class="stack"><p class="muted">Elige el archivo de copia (.json) o pega su texto. Sustituirá todos los datos de este móvil.</p>' +
    '<p class="small" id="importResumen" hidden></p>' +
    '<label class="btn-sec full" style="text-align:center;cursor:pointer">📂 Elegir archivo de copia<input type="file" id="importArchivo" accept=".json,application/json,text/plain" hidden></label>' +
    '<textarea id="importTxt" style="min-height:200px;font-family:ui-monospace,monospace;font-size:.75rem" placeholder="{ ... }"></textarea>' +
    '<p class="err" id="importError"></p><button class="btn" data-act="importar">' + (confirmar === "importar" ? "Pulsa otra vez para sustituir tus datos" : "Importar") + '</button></div>');
}

// ---------- Traer entrenos de Hevy o Strong ----------
let otraApp = null;   // { leido, mapa, libras } mientras se revisa el archivo

function hojaOtraApp(error) {
  otraApp = null;
  abrirHoja(cabeceraHoja("Traer tus entrenos", "Desde otra app") + '<div class="stack">' +
    '<p>Si apuntabas en Hevy o Strong, puedes traer todo tu historial. Tus rangos, récords y racha se calculan con él.</p>' +
    '<div class="card stack tight"><p class="label">1 · Exporta tus datos</p>' +
      '<p class="small"><b>Hevy</b> · <span>Perfil → ⚙ Ajustes → Exportar e importar datos → Exportar entrenos</span></p>' +
      '<p class="small"><b>Strong</b> · <span>Perfil → ⚙ Ajustes → Exportar datos</span></p>' +
      '<p class="muted small">Se crea un archivo .csv. Guárdalo en el móvil (Archivos, Drive o descargas).</p></div>' +
    '<div class="card stack tight"><p class="label">2 · Elígelo aquí</p>' +
      '<label class="btn full" style="text-align:center;cursor:pointer">📂 Elegir archivo .csv<input type="file" id="otraAppArchivo" accept=".csv,text/csv,text/plain" hidden></label></div>' +
    '<p class="err">' + esc(error || "") + '</p>' +
    '<p class="muted small">Se añaden a los entrenos que ya tienes. No se borra nada.</p></div>');
}

// Desplegable para elegir a qué ejercicio de Apix corresponde un nombre del archivo
function selectorOtraApp(nombre, lista) {
  const i = otraApp.leido.nombres.indexOf(nombre);
  return '<label class="f">' + esc(nombre) + '<select data-cambio="otra-mapa" data-a="' + i + '"><option value="">No importar</option>' +
    lista.map(function (e) { return '<option value="' + e.id + '"' + (otraApp.mapa[nombre] === e.id ? " selected" : "") + '>' + e.nombre + '</option>'; }).join("") + '</select></label>';
}

function hojaRevisarOtraApp() {
  const l = otraApp.leido;
  const reconocidos = l.nombres.filter(function (n) { return otraApp.mapa[n]; });
  const dudosos = l.nombres.filter(function (n) { return !ejercicioDeOtraApp(n); });
  const lista = EJERCICIOS.slice().sort(function (a, b) { return a.nombre.localeCompare(b.nombre, "es"); });
  const r = sesionesDeOtraApp(l, otraApp.mapa, otraApp.libras);
  let h = cabeceraHoja("Revisa antes de importar", l.app) + '<div class="stack">' +
    '<div class="card stack tight"><p><b>' + l.entrenos.length + plural(l.entrenos.length, ' entreno', ' entrenos') + '</b></p><p class="small num">' + fechaBonita(l.entrenos[0].fecha) + ' ' + l.entrenos[0].fecha.slice(0, 4) +
      ' → ' + fechaBonita(l.entrenos[l.entrenos.length - 1].fecha) + ' ' + l.entrenos[l.entrenos.length - 1].fecha.slice(0, 4) + '</p>' +
      '<p class="small">' + reconocidos.length + ' de ' + l.nombres.length + ' ejercicios reconocidos.</p></div>';
  if (l.unidad === "?") {
    h += '<label class="f">¿En qué unidad apuntabas los pesos?<select data-cambio="otra-unidad">' +
      opciones([["kg", "Kilos (kg)"], ["lb", "Libras (lb)"]], otraApp.libras ? "lb" : "kg") + '</select></label>';
  }
  if (dudosos.length) {
    h += '<div class="card stack tight"><p class="label">No los conozco: elige cuál es en Apix</p>' +
      '<p class="muted small">Si lo dejas en «No importar», ese ejercicio se salta.</p>';
    dudosos.forEach(function (n) { h += selectorOtraApp(n, lista); });
    h += '</div>';
  }
  const auto = l.nombres.filter(function (n) { return ejercicioDeOtraApp(n); });
  if (auto.length) {
    // Los reconocidos también se pueden cambiar (por si Apix ha elegido otro parecido)
    h += '<details class="card"' + (otraApp.verReconocidos ? " open" : "") + ' data-reconocidos><summary class="small">✓ Ver o cambiar los ' + auto.length + ' reconocidos</summary>' +
      '<div class="stack tight" style="margin-top:8px"><p class="muted small">Si alguno no es el que hacías, cámbialo.</p>' +
      auto.map(function (n) { return selectorOtraApp(n, lista); }).join("") + '</div></details>';
  }
  if (r.saltados) h += '<p class="muted small">' + r.saltados + (r.saltados === 1 ? ' entreno ya estaba en Apix: no se repite.</p>' : ' entrenos ya estaban en Apix: no se repiten.</p>');
  h += r.sesiones.length
    ? '<button class="btn" data-act="importar-otra-app">Importar ' + r.sesiones.length + plural(r.sesiones.length, ' entreno', ' entrenos') + '</button>'
    : '<p class="err">No hay nada nuevo que importar.</p>';
  h += '<button class="btn-sec full" data-act="abrir-otra-app">Elegir otro archivo</button></div>';
  abrirHoja(h);
}

// ---------- Denunciar una publicación ----------
// Denunciar o bloquear a una persona (desde su perfil o desde su solicitud de amistad)
function hojaModerar(id, usuario) {
  const u = '<b data-no-traducir>\u200E@' + esc(usuario) + '</b>';
  abrirHoja(cabeceraHoja("Denunciar o bloquear", "Seguridad") + '<div class="stack"><p>' + u + '</p>' +
    '<div class="card stack tight"><h3>Bloquear</h3><p class="muted small">Dejáis de ser amigos, no verá tus datos y no te llegarán sus solicitudes. No se le avisa.</p>' +
    '<button class="btn-sec full btn-danger" data-act="social-bloquear" data-a="' + esc(id) + '" data-b="' + esc(usuario) + '">Bloquear usuario</button></div>' +
    '<div class="card stack tight"><h3>Denunciar</h3><p class="muted small">Cuéntanos qué pasa: un nombre, una foto o unos entrenos que no deberían estar aquí.</p>' +
    '<button class="btn-sec full" data-act="social-denunciar-usuario" data-a="' + esc(id) + '" data-b="' + esc(usuario) + '">Denunciar usuario</button></div>' +
    '<a class="muted small" href="privacidad.html#condiciones" target="_blank" rel="noopener">Ver las normas de la comunidad</a></div>');
}
function hojaDenunciaUsuario(id, usuario) {
  let ops = "";
  for (const k in MOTIVOS_DENUNCIA) ops += '<label class="check"><input type="radio" name="motivo" value="' + k + '">' + MOTIVOS_DENUNCIA[k] + '</label>';
  abrirHoja(cabeceraHoja("Denunciar usuario", "Moderación") + '<div class="stack"><p><b data-no-traducir>\u200E@' + esc(usuario) + '</b></p><div class="stack tight">' + ops + '</div>' +
    '<label class="f">Detalles (opcional)<textarea id="denDetalle" maxlength="200"></textarea></label>' +
    '<label class="check"><input type="checkbox" id="denBloquear" checked>Bloquear también a este usuario</label>' +
    '<p class="muted small">La denuncia llegará al equipo de Apix Gym para revisarla.</p>' +
    '<p class="err" id="denError"></p><button class="btn" id="cBoton" data-act="social-enviar-denuncia-usuario" data-a="' + esc(id) + '" data-b="' + esc(usuario) + '">Enviar denuncia</button></div>');
}

function hojaDenunciaNube(postId) {
  let ops = "";
  for (const k in MOTIVOS_DENUNCIA) ops += '<label class="check"><input type="radio" name="motivo" value="' + k + '">' + MOTIVOS_DENUNCIA[k] + '</label>';
  abrirHoja(cabeceraHoja("Denunciar publicación", "Moderación") + '<div class="stack"><div class="stack tight">' + ops + '</div>' +
    '<label class="f">Detalles (opcional)<textarea id="denDetalle" maxlength="250"></textarea></label>' +
    '<p class="muted small">La publicación se ocultará para ti y la denuncia llegará al equipo de Apix Gym para revisarla.</p>' +
    '<p class="err" id="denError"></p><button class="btn" data-act="social-enviar-denuncia" data-a="' + postId + '">Denunciar</button></div>');
}

function hojaDenuncia(postId) {
  let ops = "";
  for (const k in MOTIVOS_DENUNCIA) ops += '<label class="check"><input type="radio" name="motivo" value="' + k + '">' + MOTIVOS_DENUNCIA[k] + '</label>';
  abrirHoja(cabeceraHoja("Denunciar publicación", "Moderación") + '<div class="stack"><div class="stack tight">' + ops + '</div>' +
    '<label class="f">Detalles (opcional)<textarea id="denDetalle" maxlength="300"></textarea></label>' +
    '<p class="muted small">La publicación se ocultará para ti. La denuncia queda guardada con su motivo y fecha, y se enviará al equipo de moderación cuando la app tenga servidor.</p>' +
    '<p class="err" id="denError"></p><button class="btn" data-act="enviar-denuncia" data-a="' + postId + '">Denunciar</button></div>');
}

// ---------- Prueba piloto: métricas e informes de problemas ----------
const MODO_DESARROLLO = location.search.indexOf("dev") >= 0;
const CORREO_SOPORTE = "apixgymsoporte@gmail.com";

function hojaPiloto() {
  const m = estado.metricas;
  const tasa = m.propuestas ? Math.round(m.aceptadas / m.propuestas * 100) + " %" : "—";
  const pendientes = estado.denuncias.filter(function (d) { return d.estado === "pendiente-envio"; }).length;
  let h = cabeceraHoja("Prueba piloto", "Datos para evaluar la app") + '<div class="stack">' +
    '<p class="muted small">Estos datos se quedan en tu dispositivo. Si participas en la prueba piloto, exporta tus datos y entrégalos: incluyen estas métricas.</p>' +
    '<div class="card"><div class="list">' +
      '<div class="item"><span class="grow">Entrenos válidos</span><b class="num">' + sesionesValidas().length + '</b></div>' +
      '<div class="item"><span class="grow">Cambios de peso propuestos</span><b class="num">' + m.propuestas + '</b></div>' +
      '<div class="item"><span class="grow">Propuestas aceptadas</span><b class="num">' + m.aceptadas + ' (' + tasa + ')</b></div>' +
      '<div class="item"><span class="grow">Avisos de datos raros</span><b class="num">' + m.avisos + '</b></div>' +
      '<div class="item"><span class="grow">Avisos confirmados como correctos</span><b class="num">' + m.avisosConfirmados + '</b></div>' +
      '<div class="item"><span class="grow">Series corregidas después de guardar</span><b class="num">' + m.correcciones + '</b></div>' +
      '<div class="item"><span class="grow">Denuncias pendientes de envío</span><b class="num">' + pendientes + '</b></div>' +
    '</div></div>' +
    '<div class="card stack tight"><h3>Informar de un problema</h3><p class="muted small">Una recomendación incorrecta, un rango injusto, algo difícil de usar…</p>' +
    '<select id="probTipo" aria-label="Tipo de problema"><option value="recomendacion">Recomendación incorrecta</option><option value="rango">Rango injusto</option><option value="uso">Difícil de usar</option><option value="error">Error o fallo</option><option value="otro">Otro</option></select>' +
    '<textarea id="probTexto" maxlength="500" placeholder="¿Qué ha pasado?"></textarea><p class="err" id="probError"></p>' +
    '<button class="btn" data-act="guardar-informe-piloto">Guardar informe</button></div>';
  if (m.problemas.length) {
    h += '<div class="card"><h3>Tus informes (' + m.problemas.length + ')</h3><div class="list">';
    for (const p of m.problemas.slice().reverse().slice(0, 10)) h += '<div class="item"><div class="grow"><span class="small" style="font-weight:700">' + esc(p.tipo) + ' · ' + fechaBonita(p.fecha.slice(0, 10)) + '</span><span class="muted small" style="display:block">' + esc(p.texto) + '</span></div></div>';
    h += '</div></div>';
  }
  abrirHoja(h + '</div>');
}

// ---------- Resumen al terminar ----------
// Apix al terminar: amarillo (campeón) solo si hiciste todas las series
function textoResumenApix(s, totalSeries) {
  let texto = "";
  if (s.prs.length) texto = s.prs.length + (s.prs.length > 1 ? " récords nuevos." : " récord nuevo.") + " ";
  if (!s.ejercicios.length) return totalCardio(s).min + " minutos de cardio. ¡Tu racha te lo agradece!";
  if (apixChulo()) { const burla = burlaResumen(s); if (burla) return texto + '<span>' + burla + '</span>'; }
  if (apixEntrenador()) {
    let kg = 0;
    for (const x of s.ejercicios) kg += volumenSeries(x.series.map(function (y) { return Object.assign({ hecha: true }, y); }));
    return texto + rellenar(sesionCompleta(s) ? FRASES_ENTRENADOR.resumenCompleto : FRASES_ENTRENADOR.resumenIncompleto, { series: totalSeries, kg: kg });
  }
  if (sesionCompleta(s)) return texto + "Has hecho todas las series. ¡Por eso estoy amarillo!";
  if (s.prs.length) return texto + "¡Eres una máquina!";
  return totalSeries + plural(totalSeries, " serie hecha. Si", " series hechas. Si") + " la próxima vez acabas todas, me pondré amarillo.";
}
function hojaResumen(r) {
  const s = r.sesion;
  const totalSeries = s.seriesEfectivas;
  let h = cabeceraHoja("Entreno completado", esc(s.diaNombre)) + '<div class="stack">' +
    (estado.ajustes.mascota !== false ? '<div class="apix-resumen">' + apixSVG(humorResumen(s)) + '<div class="confeti" aria-hidden="true">' + "<i></i>".repeat(14) + '</div>' +
      '<p><b>¡Entreno completado!</b> ' + textoResumenApix(s, totalSeries) + '</p></div>' : "") +
    (s.ejercicios.length ? '<div class="grid2">' +
    '<div class="card"><p class="label">Duración</p><div class="big-num num">' + s.duracion + ' min</div></div>' +
    '<div class="card"><p class="label">Ejercicios</p><div class="big-num num">' + s.ejercicios.filter(function (e) { return e.series.some(function (x) { return x.hecha; }); }).length + '</div></div>' +
    '<div class="card"><p class="label">Series efectivas</p><div class="big-num num">' + s.seriesEfectivas + '</div></div>' +
    '<div class="card"><p class="label">Peso total levantado</p><div class="big-num num">' + miles(pesoVista(s.volumen)) + '</div><p class="muted small">' + unidadPeso() + ' (sin peso corporal)</p></div></div>' : "") +
    (totalCardio(s).min ? '<div class="card stack tight"><div class="row between"><h3>🏃 Cardio</h3><span class="muted small num">' + totalCardio(s).min + ' min</span></div>' +
      s.cardio.map(function (c) { return '<p class="small">' + cardioHtml(c) + '</p>'; }).join("") + '</div>' : "");
  if (r.anterior && s.ejercicios.length) {
    const ds = s.seriesEfectivas - r.anterior.seriesEfectivas;
    h += '<div class="card"><p class="label">Frente a la última vez (' + fechaBonita(r.anterior.fecha) + ')</p><p class="num"><b style="color:' + (ds >= 0 ? "var(--good)" : "var(--danger)") + '">' + (ds >= 0 ? "+" : "") + ds + '</b> ' + plural(Math.abs(ds), "serie efectiva", "series efectivas") + '</p>' +
      '<p class="muted small">El peso total no se compara aquí, porque no cuesta lo mismo mover un kilo en prensa que en curl. Lo tienes ejercicio a ejercicio en Progreso.</p></div>';
  }
  if (r.etapaNueva !== null && r.etapaNueva !== undefined) {
    h += '<div class="card evolucion">' + apixSVG("celebra", "", r.etapaNueva) + '<div><p class="label">¡Apix ha evolucionado!</p><h3>Ahora es ' + ETAPAS_APIX[r.etapaNueva].nombre + '</h3>' +
      '<p class="muted small">' + (ETAPAS_APIX[r.etapaNueva + 1] ? "Muy poca gente llega hasta aquí. Siguiente etapa: " + ETAPAS_APIX[r.etapaNueva + 1].nombre + "." : "Ha llegado a la etapa máxima. ¡Eres una leyenda!") + '</p></div></div>';
  }
  h += retosResumenHtml(s);
  if (s.enRevision) h += '<div class="card" style="border-color:var(--warn)"><p class="small"><b>' + s.enRevision + ' ' + plural(s.enRevision, "serie", "series") + ' por confirmar.</b> El peso es muy raro. No cuenta para los rangos hasta que lo confirmes en el historial.</p></div>';
  if (s.prs.length) {
    h += '<div class="card"><h3>Récords</h3><div class="list">' + s.prs.map(function (id) { return '<div class="item"><span class="grow">' + esc(buscarEj(id).nombre) + '</span><span class="pill pr">Nuevo</span></div>'; }).join("") + '</div></div>';
  }
  if (r.ascensos.length) {
    h += '<div class="card"><h3>Ascensos</h3><div class="list">' + r.ascensos.map(function (a) { return '<div class="item">' + insignia(a.rango, "sm") + '<span class="grow">' + esc(a.nombre) + ' → <b>' + RANGOS[a.rango].nombre + '</b></span></div>'; }).join("") + '</div></div>';
  }
  // Un solo botón: la imagen, el texto y el enlace van juntos (antes eran tres botones)
  h += '<div class="card stack tight"><h3>Compartir</h3>' +
    '<button class="btn full" data-act="compartir-entreno" data-a="' + s.id + '">📤 Compartir mi entreno</button>' +
    '<p class="muted small">' + (s.ejercicios.length ? "Va la imagen con tu entreno, tu rango y Apix, con un texto y el enlace de la app. Para WhatsApp, Instagram o TikTok." : "Va un texto con tu entreno y el enlace de la app.") + '</p>' +
    '</div>' +
    '<button class="btn-sec full" data-act="cerrar-hoja">Cerrar</button></div>';
  abrirHoja(h);
}

// Tras el PRIMER entreno, al cerrar el resumen: se ofrece la cuenta (una sola vez).
// ofrecerCuenta se pone a true en "terminar-si" (eventos.js)
let ofrecerCuenta = false;
function hojaGuardaEntreno() {
  abrirHoja(cabeceraHoja("Guarda tu entreno", "") + '<div class="stack guarda-entreno">' +
    (estado.ajustes.mascota !== false ? '<div class="apix-guarda">' + apixSVG("feliz") + '</div>' : "") +
    '<p><b>Tu primer entreno solo está en este móvil.</b></p>' +
    '<p class="muted">Con una cuenta gratis se guarda en la nube. Si cambias de móvil o borras la app, lo recuperas todo.</p>' +
    '<button class="btn full" data-act="abrir-cuenta" data-a="crear">Crear cuenta gratis</button>' +
    '<button class="btn-sec full" data-act="cerrar-hoja">Ahora no</button>' +
    '<p class="muted small">También puedes hacerlo más adelante en Ajustes.</p></div>');
}

// ---------- Grupo muscular ----------
function hojaGrupo(g) {
  const p = puntosGrupo(g);
  const ri = p === null ? null : rangoDePuntos(p);
  const ids = ejerciciosHechos().filter(function (id) { return buscarEj(id).grupo === g; });
  let h = cabeceraHoja(GRUPOS[g], "Grupo muscular") + '<div class="stack"><div class="row">' + insignia(ri, "lg") +
    '<div class="grow stack tight"><h2>' + nombreRango(ri) + '</h2>' + (p !== null ? '<p class="muted num">' + numero(p.toFixed(1)) + ' puntos</p><div class="bar"><i style="width:' + progresoRango(p) + '%"></i></div>' : '<p class="muted">Aún no has registrado ejercicios de este grupo.</p>') + '</div></div>';
  if (ids.length) {
    h += '<div class="card"><h3>Ejercicios registrados</h3><div class="list">';
    for (const id of ids) {
      const pe = puntosEjercicio(id);
      h += '<button class="item" data-act="ver-rango-ej" data-a="' + id + '">' + insignia(rangoDePuntos(pe), "sm") + '<div class="grow"><span class="name">' + esc(buscarEj(id).nombre) + '</span><span class="muted small">' + RANGOS[rangoDePuntos(pe)].nombre + ' · ' + kg(mejor1RM(id)) + ' 1RM</span></div></button>';
    }
    h += '</div></div>';
  }
  const sugeridos = EJERCICIOS.filter(function (e) { return e.grupo === g && !ids.includes(e.id) && estado.perfil.equipo.includes(e.equipo); }).slice(0, 3);
  if (sugeridos.length) h += '<p class="muted small">Para tener más datos en este grupo puedes añadir: ' + sugeridos.map(function (e) { return esc(e.nombre); }).join(", ") + '.</p>';
  abrirHoja(h + '<p class="muted small">El rango refleja lo que registras al entrenar, no tu genética.</p></div>');
}

// ---------- Rango de un ejercicio ----------
function hojaRangoEj(id) {
  const e = buscarEj(id);
  const p = puntosEjercicio(id);
  // Sin series registradas (o ejercicio sin rango) todavía no hay puntos que enseñar
  if (p === null || p === undefined) {
    abrirHoja(cabeceraHoja(esc(e.nombre), "Rango por ejercicio") + '<div class="stack"><p>Aún no tienes series registradas de este ejercicio. Haz al menos una sesión para ver tu rango.</p><button class="btn-sec" data-act="info-ej" data-a="' + e.id + '">Ver ficha del ejercicio</button></div>');
    return;
  }
  const ri = rangoDePuntos(p);
  const n = sesionesCon(id);
  let falta = "";
  if (ri < RANGOS.length - 1) {
    const sig = RANGOS[ri + 1];
    if (sig.min > topePorSesiones(n)) {
      const mas = sesionesParaDesbloquear(n);
      falta = "Haz este ejercicio " + (mas === 1 ? "un día más" : mas + " días más") + " para poder subir a " + sig.nombre + ". Así nadie sube de rango por un solo día bueno.";
    } else {
      const rmN = rmParaPuntos(id, sig.min);
      const reps = e.reps[0] + 2;
      const peso = pesoParaAscender(id, rmN, reps);
      falta = "<span>Para " + sig.nombre + " necesitas una fuerza estimada de " + kg(rmN) + " a una repetición. Te vale, por ejemplo: " + textoAscenso(id, peso, reps) + ".</span> " +
        "<span>Hazlo varios días: cuenta la media de tus 3 mejores entrenos.</span>";
    }
  }
  const fechas = [];
  for (const s of seriesDe(id)) if (!fechas.includes(s.fecha)) fechas.push(s.fecha);
  fechas.sort();
  const valores = fechas.map(function (f) { return puntosEjercicio(id, f); });
  abrirHoja(cabeceraHoja(esc(e.nombre), "Rango por ejercicio") + '<div class="stack"><div class="row">' + insignia(ri, "lg") +
    '<div class="grow stack tight"><h2>' + RANGOS[ri].nombre + '</h2><p class="muted num">' + p.toFixed(1).replace(".", ",") + ' puntos · ' + n + plural(n, ' sesión', ' sesiones') + '</p><div class="bar"><i style="width:' + progresoRango(p) + '%"></i></div></div></div>' +
    (falta ? '<div class="card"><p class="label">Qué te falta</p><p>' + falta + '</p></div>' : "") +
    '<div class="card stack tight"><h3>Tu evolución (puntos)</h3>' + graficaLinea(fechas.map(fechaBonita), valores, "pts", null, true) + '</div>' +
    '<p class="muted small">Cada ejercicio tiene su propia escala (factor ' + String(Math.round(factorEj(e) * 100) / 100).replace(".", ",") + ', ajustado a tu perfil), así que dos máquinas distintas nunca se mezclan.</p></div>');
}

function hojaComoRangos() {
  let filas = "";
  RANGOS.forEach(function (r, i) { filas += '<div class="item">' + insignia(i, "sm") + '<span class="grow" style="font-weight:700">' + r.nombre + '</span></div>'; });
  const e = buscarEj("press-banca");
  const bw = pesoCorporalActual();
  function f(n) { return (Math.round(n * 10) / 10).toLocaleString(localeApp()); }
  function kg(puntos) { return Math.round(rmParaPuntos("press-banca", puntos) / (1 + 8 / 30) / 2.5) * 2.5; }   // peso para 8 repeticiones
  function paso(t, txt) { return '<div class="card stack tight"><h3>' + t + '</h3>' + txt + '</div>'; }
  abrirHoja(cabeceraHoja("Cómo funcionan los rangos", "En 3 ideas") + '<div class="stack">' +
    paso("💪 Cuánto levantas para tu peso", '<p class="small">Tu rango depende de cuánto levantas comparado con lo que pesas. Levantar 60 kg tiene más mérito pesando 60 que pesando 90.</p>') +
    paso("📅 Lo que haces normalmente", '<p class="small">Cuenta la media de tus 3 mejores entrenos de cada ejercicio, no un día suelto. Hacen falta varias sesiones para subir.</p>') +
    paso("🧍 Todo el cuerpo", '<p class="small">El rango global es la media de los 8 músculos principales. Si no entrenas alguno, te baja la media.</p>') +
    paso("Ejemplo con tu peso (" + f(bw) + " kg)", '<p class="small">Press de banca, haciendo 8 repeticiones:</p><div class="list">' +
      [3, 6, 8].map(function (r) { return '<div class="item" style="padding:6px 0">' + insignia(r, "sm") + '<span class="grow" style="font-weight:700">' + RANGOS[r].nombre + '</span><span class="num small">' + f(kg(RANGOS[r].min)) + ' kg × 8</span></div>'; }).join("") + '</div>') +
    '<div class="card"><p class="label">Los 9 rangos, de menor a mayor</p><div class="list">' + filas + '</div></div>' +
    '<details class="card dia-plegado"><summary><h3 class="grow">Ver las reglas exactas</h3><span class="flecha" aria-hidden="true">▾</span></summary><div class="stack tight" style="margin-top:10px">' +
      '<p class="small"><b>Fuerza estimada:</b> 1RM = peso × (1 + reps ÷ 30), hasta 12 repeticiones.</p>' +
      '<p class="small"><b>Peso corporal:</b> referencia = 75 × (peso ÷ 75)<sup>0,67</sup>. Se usa tu peso del día de cada serie.</p>' +
      '<p class="small"><b>Puntos de una serie:</b> ' + ESCALA_RANGOS + ' × 1RM ÷ (factor del ejercicio × referencia), máximo 100. Para mujeres, el factor baja: tren superior × 0,65 y tren inferior × 0,75 (el peso muerto cuenta como tren inferior).</p>' +
      '<p class="small"><b>Puntos por rango:</b> ' + RANGOS.map(function (r) { return '<span>' + r.nombre + '</span> ' + r.min; }).join(" · ") + '.</p>' +
      '<p class="small"><b>Topes por pocas sesiones:</b> con 1 sesión de un ejercicio, máximo ' + RANGOS[rangoDePuntos(35)].nombre + '; con 2-3, ' + RANGOS[rangoDePuntos(57)].nombre + '; con 4-5, ' + RANGOS[rangoDePuntos(77)].nombre + '. Global: menos de 5 entrenos, ' + RANGOS[rangoDePuntos(35)].nombre + '; menos de 15, ' + RANGOS[rangoDePuntos(67)].nombre + '.</p>' +
      '<p class="small"><b>Datos fiables:</b> los pesos imposibles se bloquean y los raros quedan en revisión hasta que los confirmas.</p>' +
      '<p class="muted small">Factores de dificultad: ' + FACTORES_VERSION + '. Mismos registros = mismo rango, siempre.</p></div></details></div>');
}

// ---------- Crear reto ----------
let formReto = null;           // el reto que se está preparando: { tipo, meta, semanas… }
let retoAnterior = "";         // el reto conseguido del que sale este («Ir a por más»)
let metaPintada = 0;           // los kg exactos que había al abrir la hoja (en libras, lo que se ve está redondeado)

// Paso 1: elegir. Primero los que propone la app con tus entrenos; con «Ver más retos», todos los tipos
function hojaReto(todos) {
  const lista = sugerenciasRetos();
  const fila = function (accion, dato, titulo, sub) {
    return '<button class="reto-op" data-act="' + accion + '" data-a="' + dato + '"><span class="grow"><b>' + titulo + '</b><small>' + sub + '</small></span><i aria-hidden="true">›</i></button>';
  };
  let h = cabeceraHoja("¿Qué quieres conseguir?", "Nuevo reto") + '<div class="stack">';
  if (!todos && lista.length) {
    h += '<p class="muted small">' + (sesionesValidas().length ? 'Elige uno. Están hechos con tus entrenos.' : 'Elige uno para empezar.') + '</p>' +
      lista.map(function (r, i) { return fila("reto-elegir", i, tituloReto(r), explicaReto(r)); }).join("") +
      '<button class="btn-sec full" data-act="nuevo-reto" data-a="todos">Ver más retos</button>';
  } else {
    h += (ejerciciosParaReto().length ? fila("reto-tipo", "marca", "Más peso en un ejercicio", "Elige el ejercicio, los kilos y las repeticiones") : "") +
      fila("reto-tipo", "peso", "Mi peso", puedeBajarPeso() ? "Subir o bajar de peso poco a poco" : "Subir de peso poco a poco") +
      fila("reto-tipo", "entrenos", "Entrenos", "Cuántos días vas a entrenar") +
      fila("reto-tipo", "constancia", "Semanas sin fallar", "Llegar al mínimo de la racha cada semana") +
      fila("reto-tipo", "cardio", "Cardio", "Minutos en total") +
      fila("reto-tipo", "record", "Récords", "Cuántos récords quieres batir");
  }
  abrirHoja(h + '</div>');
}

// La línea pequeña de cada propuesta: de dónde sales
function explicaReto(r) {
  if (r.tipo === "marca") { const s = mejorSerieHecha(r.ejercicio); return 'Tu mejor serie ahora: ' + textoPesoReps(s.peso, s.reps); }
  if (r.tipo === "peso") return 'Ahora pesas ' + kgTexto(r.desde) + ' kg';
  if (r.tipo === "entrenos") return 'Tus ' + r.meta / r.semanas + ' entrenos de cada semana';
  const min = cardioDelMes();
  return min ? 'En las últimas 4 semanas hiciste ' + min + ' min' : 'Unos ' + Math.ceil(r.meta / r.semanas) + ' min por semana';
}

// Paso 2: ajustar la meta con − y +, y elegir el tiempo
function hojaAjustarReto() {
  const f = formReto, u = unidadPeso();
  metaPintada = f.meta;
  const fila = function (id, texto, valor, unidad, paso) {
    return '<div><label class="label" for="' + id + '">' + texto + '</label><div class="cardio-paso">' +
      '<button data-act="reto-paso" data-a="' + id + '" data-b="-' + paso + '" aria-label="Menos">−</button>' +
      '<div><input id="' + id + '" class="num" data-reto type="text" inputmode="' + (paso % 1 ? "decimal" : "numeric") + '" maxlength="6" autocomplete="off" value="' + (valor > 0 ? numero(valor) : "") + '"><span class="muted small">' + unidad + '</span></div>' +
      '<button data-act="reto-paso" data-a="' + id + '" data-b="' + paso + '" aria-label="Más">+</button></div></div>';
  };
  const elegir = function (accion, opciones, actual) {
    return '<div class="reto-chips" style="grid-template-columns:repeat(' + opciones.length + ',1fr)">' + opciones.map(function (o) {
      return '<button data-act="' + accion + '" data-a="' + o[0] + '" class="' + (o[0] === actual ? "on" : "") + '" aria-pressed="' + (o[0] === actual) + '">' + o[1] + '</button>';
    }).join("") + '</div>';
  };
  const titulos = { marca: "Más peso en un ejercicio", peso: "Mi peso", entrenos: "Entrenos", constancia: "Semanas sin fallar", cardio: "Cardio", record: "Récords" };
  let h = cabeceraHoja(titulos[f.tipo], f.id ? "Cambiar la meta" : "Nuevo reto") + '<div class="stack">';
  if (f.tipo === "marca") {
    const s = mejorSerieHecha(f.ejercicio);
    h += f.id ? '<h3>' + esc(buscarEj(f.ejercicio).nombre) + '</h3>' : '<label class="f">Ejercicio<select id="rEj">' + ejerciciosParaReto().map(function (id) { return '<option value="' + id + '"' + (id === f.ejercicio ? " selected" : "") + '>' + esc(buscarEj(id).nombre) + '</option>'; }).join("") + '</select></label>';
    h += '<p class="muted small">Tu mejor serie ahora: ' + textoPesoReps(s.peso, s.reps) + '</p>' +
      fila("rMeta", "Peso", pesoVista(f.meta), u, usaLibras() ? 5 : incrementoDe(buscarEj(f.ejercicio))) + fila("rReps", "Repeticiones", f.reps, "reps", 1);
  } else if (f.tipo === "peso") {
    if (puedeBajarPeso() && !f.id) h += elegir("reto-sentido", [["1", "Subir de peso"], ["-1", "Bajar de peso"]], f.meta >= f.desde ? "1" : "-1");
    h += '<p class="muted small">Ahora pesas ' + kgTexto(f.desde) + ' kg</p>' + fila("rMeta", "Quiero llegar a", pesoVista(f.meta), u, usaLibras() ? 1 : 0.5);
  } else if (f.tipo === "constancia") {
    h += '<p class="muted">Llega cada semana al mínimo de tu racha: ' + minimoSemanal() + ' ' + plural(minimoSemanal(), "día", "días") + '.</p>';
  } else {
    const d = { entrenos: ["entrenos", 1], cardio: ["min", 10], record: ["récords", 1] }[f.tipo];
    h += fila("rMeta", "Mi meta", f.meta, d[0], d[1]);
  }
  const semanas = f.tipo === "peso" || f.tipo === "constancia" ? [4, 8, 12] : [2, 4, 8];
  h += '<div class="stack tight"><p class="label">¿En cuánto tiempo?</p>' + elegir("reto-semanas", semanas.map(function (n) { return [String(n), n + " semanas"]; }), String(f.semanas)) +
    '<p class="small" id="rAviso"></p></div><button class="btn full" data-act="crear-reto">' + (f.id ? "Guardar" : "Empezar reto") + '</button>';
  if (f.tipo === "peso") h += '<p class="muted small">Pésate 2 o 3 veces por semana, por la mañana. Se cuenta la media de la semana, no un día suelto.</p>';
  abrirHoja(h + '</div>');
  avisarReto();
}

// Lee lo que hay escrito en la hoja y lo guarda en formReto
function leerReto() {
  const f = formReto;
  if ($("rMeta")) f.meta = f.tipo === "marca" || f.tipo === "peso" ? pesoEscrito($("rMeta").value, $("rMeta").defaultValue, metaPintada) : Math.round(leerNumero($("rMeta").value));
  if ($("rReps")) {
    f.reps = Math.round(leerNumero($("rReps").value));
    f.desde = f.reps > 0 ? mejorPesoCon(f.ejercicio, f.reps, "", f.id ? sumarDias(f.inicio, -1) : hoy()) : 0;      // otras repeticiones, otro punto de partida
  }
  if (f.tipo === "constancia") f.meta = f.semanas;
}
// Debajo del tiempo: si la meta no vale, por qué; si vale, si es buen ritmo y hasta cuándo es
function avisarReto() {
  const p = $("rAviso"), v = revisarReto(formReto);
  if (!p) return;
  const fin = "Hasta el " + fechaBonita(formReto.id ? finDelReto(formReto) : prepararReto(formReto).fin);
  p.innerHTML = v.error ? frasesSueltas(v.error) : (v.aviso ? frasesSueltas(v.aviso) + ' ' : "") + '<span class="muted junto">' + fin + '</span>';
  p.style.color = v.error ? "var(--danger)" : ({ bien: "var(--good)", justo: "var(--warn)" }[v.nivel] || "var(--muted)");
}

// ---------- Ajustes ----------
// Iconos de línea para el menú de Ajustes (como los de Hevy). Son SVG: cogen el color del texto
const ICONOS_AJUSTES = {
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  nube: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.6 4.2 4.2 0 0 0 7 18z"/>',
  campana: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  pesa: '<path d="M6.5 7v10M17.5 7v10M3.5 10v4M20.5 10v4M6.5 12h11"/>',
  escudo: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><circle cx="12" cy="11" r="2"/><path d="M12 13v3"/>',
  regla: '<path d="M3.5 15.5 15.5 3.5l5 5-12 12z"/><path d="M7.5 11.5l2 2M10.5 8.5l2 2M13.5 5.5l2 2"/>',
  bandera: '<path d="M5 21V4h12l-2.5 4 2.5 4H5"/>',
  luna: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  altavoz: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  apix: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4 4 0 0 0 7 0M9 9.5v.5M15 9.5v.5"/>',
  exportar: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  copa: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  aviso: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  corazon: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  bombilla: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  mas: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  estrella: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  documento: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  movil: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M12 8v6M9.5 11.5 12 14l2.5-2.5"/>',
  llave: '<path d="M14.5 6.5a4 4 0 0 0 5 5L11 20l-3-3 8.5-8.5a4 4 0 0 0-2-2z"/>'
};
function iconoAjuste(nombre) {
  return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONOS_AJUSTES[nombre] || "") + '</svg>';
}

// Ajustes en forma de menú, como en Hevy: grupos con título y cada fila abre su pantalla.
// seccionAjustes: "" = el menú; si no, la pantalla abierta ("cuenta", "perfil", "entreno"...).
// Quien llama a hojaAjustes() sin nada vuelve a dibujar la pantalla que estaba abierta.
let seccionAjustes = "";
function hojaAjustes(seccion) {
  if (seccion !== undefined) seccionAjustes = seccion;
  if (seccionAjustes === "instalar" && appInstalada() && !MODO_DESARROLLO) seccionAjustes = "";
  const a = estado.ajustes;
  const n = a.notif;
  function chk(id, valor, texto) { return '<label class="check"><input type="checkbox" id="' + id + '"' + (valor ? " checked" : "") + '>' + texto + '</label>'; }
  // Cabecera de cada pantalla: botón para volver al menú y el título
  function cabeza(titulo) {
    return cabeceraHoja(titulo, "Perfil y ajustes") + '<button class="btn-txt volver-aj" data-act="ajustes-seccion" data-a="">← Volver</button>';
  }
  // Estas pantallas se guardan solas al cambiar algo (ver "change" en eventos.js)
  const guardado = '<p class="muted small" id="aOk" aria-live="polite"></p>';
  let h;

  if (seccionAjustes === "cuenta") {
    h = cabeza("Cuenta en la nube") + '<div class="stack">' + tarjetaNube() + '</div>';
  } else if (seccionAjustes === "datos") {
    const diasCopia = a.ultimaCopia ? diasEntre(a.ultimaCopia, hoy()) : null;
    h = cabeza("Exportar e importar datos") + '<div class="stack" data-ajustes>' +
      '<div class="card stack tight copia-ajustes"><h3>💾 Copia de seguridad</h3>' +
        '<p class="small">' + (diasCopia === null ? "<b>Aún no tienes ninguna copia.</b>" : "Última copia: <b>" + fechaBonita(a.ultimaCopia) + "</b> (hace " + diasCopia + " " + plural(diasCopia, "día", "días") + ").") + (conectado() ? ' Tus entrenos ya se guardan en la nube; esta copia es un extra por si acaso.' : ' Tus entrenos solo están en este móvil: si borras la app, se pierden.') + '</p>' +
        '<div id="copiaFotosZona" class="stack tight" hidden><label class="check"><input type="checkbox" id="copiaFotos" checked><span><span>Incluir mis fotos de progreso</span> (<span id="copiaFotosNum"></span>)</span></label>' +
          '<p class="muted small">Tus fotos no están en la nube. El archivo las llevará dentro: guárdalo en un sitio privado.</p></div>' +
        '<button class="btn full" data-act="hacer-copia">Hacer copia ahora</button>' +
        '<p class="muted small">Se crea un archivo. En el iPhone, elige «Guardar en Archivos», Drive o mándatelo por correo.</p>' +
        '<button class="btn-sec full" data-act="abrir-importar">Restaurar una copia</button>' +
        '<button class="btn-sec full" data-act="abrir-otra-app">📥 Traer entrenos de Hevy o Strong</button>' +
        // Con cuenta en la nube ya se guarda solo: el recordatorio no hace falta
        (conectado() ? "" : '<label class="f">Recordarme hacer copia<select id="aCopiaDias">' + opciones([[7, "Cada semana"], [14, "Cada 2 semanas"], [30, "Cada mes"], [0, "Nunca"]], a.copiaDias === undefined ? 14 : a.copiaDias) + '</select></label>') +
      '</div>' + tarjetaRescate() + guardado + '</div>';
  } else if (seccionAjustes === "perfil") {
    // El perfil es un formulario con datos que se comprueban: este sí tiene botón de guardar
    h = cabeza("Editar perfil") + '<div class="stack"><div class="card stack">' + formPerfil(estado.perfil) + '</div>' +
      '<button class="btn" data-act="guardar-perfil">Guardar cambios</button><p class="muted small" id="aOk"></p></div>';
  } else if (seccionAjustes === "entreno") {
    h = cabeza("Entrenamiento") + '<div class="stack" data-ajustes><div class="card stack">' +
      '<div class="grid2"><label class="f">Descanso en compuestos<select id="aDescComp">' + opciones([[90, "90 s"], [120, "2 min"], [150, "2:30"], [180, "3 min"], [240, "4 min"]], a.descansoCompuesto || 120) + '</select></label>' +
      '<label class="f">Descanso en aislamiento<select id="aDescanso">' + opciones([[45, "45 s"], [60, "60 s"], [75, "75 s"], [90, "90 s"], [120, "2 min"]], a.descansoAislamiento || 75) + '</select></label></div>' +
      '<p class="muted small" style="margin-top:-4px">Para ejercicios añadidos a mano. En la rutina, cada ejercicio guarda su propio descanso.</p>' +
      '<div class="grid2"><label class="f">Incremento barra y máquina<select id="aIncremento">' + (usaLibras() ? opciones([[1.25, "2,5 lb"], [2.5, "5 lb"], [5, "10 lb"]], a.incremento === 1 ? 1.25 : a.incremento)
        : opciones([[1, "1 kg"], [1.25, "1,25 kg"], [2.5, "2,5 kg"], [5, "5 kg"]], a.incremento)) + '</select></label>' +
      '<label class="f">Incremento de mancuernas<select id="aIncMancuernas">' + (usaLibras() ? opciones([[1, "2,5 lb"], [2, "5 lb"]], a.incrementoMancuernas === 1 ? 1 : 2)
        : opciones([[1, "1 kg"], [2, "2 kg"], [2.5, "2,5 kg"]], a.incrementoMancuernas)) + '</select></label></div>' +
      '</div>' +
      '<div class="card stack tight">' +
        chk("aCalentamiento", a.calentamiento !== false, "Proponer series de calentamiento") +
        '<p class="muted small">En los ejercicios grandes con peso (sentadilla, press banca, peso muerto…). No cuentan para récords ni rangos.</p>' +
        chk("aSugerencias", a.sugerencias !== false, "Mostrar consejos para tu rutina en Entrenar") +
        '<p class="muted small">Son propuestas para tu rutina según tu historial (por ejemplo, añadir una serie). Nunca se aplican solas.</p>' +
        chk("aAvisoAjusteMaq", a.avisoAjusteMaquina !== false, "Mostrar «Apuntar ajustes de la máquina»") +
        (("wakeLock" in navigator) ? chk("aPantalla", a.pantallaEncendida !== false, "No apagar la pantalla mientras entreno") : "") +
      '</div>' +
      '<button class="btn-sec full" data-act="abrir-gimnasio">Mi gimnasio (máquinas disponibles)</button>' + guardado + '</div>';
  } else if (seccionAjustes === "avisos") {
    h = cabeza("Notificaciones") + '<div class="stack" data-ajustes><div class="card stack tight">' +
      chk("nRec", n.recordatorios, "Recordatorio los días de entreno") + chk("nRacha", n.racha !== false, "Aviso si tu racha está en peligro") + chk("nReto", n.retos !== false, "Aviso del último día de un reto") +
      // Antes eran tres casillas (récords, ascensos y resumen semanal): ahora una sola
      chk("nLogros", n.records || n.rangos || n.semanal, "Avisos de récords, ascensos y resumen semanal") +
      '<label class="f">Hora del recordatorio<select id="nHora">' + opciones([[8, "8:00"], [10, "10:00"], [12, "12:00"], [16, "16:00"], [17, "17:00"], [18, "18:00"], [19, "19:00"], [20, "20:00"]], n.hora || 18) + '</select></label>' +
      '<button class="btn-sec" data-act="activar-avisos">' + (permisoAvisos() === "granted" ? "✓ Avisos activados en este móvil · Probar" : "Activar avisos en este móvil") + '</button>' +
      '<p class="muted small">' + (permisoAvisos() === "denied" ? "Has bloqueado los avisos. Actívalos en los ajustes del navegador." : (permisoAvisos() === "no" ? "Este navegador no permite avisos. En iPhone, instala la app en la pantalla de inicio." : (pushActivo() ? "Te llegan a esa hora aunque tengas la app cerrada. Máximo 1 al día." : "Llegan si abres la app ese día o la tienes en segundo plano. Máximo 1 al día."))) + '</p>' +
      '</div>' + guardado + '</div>';
  } else if (seccionAjustes === "unidades") {
    h = cabeza("Unidades") + '<div class="stack" data-ajustes><div class="card stack tight">' +
      '<label class="f">Peso<select id="aUnidad">' + opciones([["kg", "Kilogramos (kg)"], ["lb", "Libras (lb)"]], a.unidad || "kg") + '</select></label>' +
      '<label class="f">Distancia<select id="aUnidadDist">' + opciones([["km", "Kilómetros (km)"], ["mi", "Millas (mi)"]], usaMillas() ? "mi" : "km") + '</select></label>' +
      '<label class="f">Medidas corporales<select id="aUnidadMed">' + opciones([["cm", "Centímetros (cm)"], ["in", "Pulgadas (in)"]], usaPulgadas() ? "in" : "cm") + '</select></label>' +
      '<p class="muted small">Tus datos se guardan siempre igual: cambiar de unidad no pierde nada.</p></div>' + guardado + '</div>';
  } else if (seccionAjustes === "idioma") {
    h = cabeza("Idioma") + '<div class="stack" data-ajustes><div class="card stack tight"><h3>🌐 Idioma · Language · Langue</h3>' + selectorIdioma() + '</div>' + guardado + '</div>';
  } else if (seccionAjustes === "modo") {
    h = cabeza("Modo") + '<div class="stack"><div class="card stack tight"><p class="small">Elige si la app se ve oscura, clara o como tenga el móvil.</p><div class="seg">' +
      [["oscuro", "Oscuro"], ["claro", "Claro"], ["sistema", "Sistema"]].map(function (o) { return '<button data-act="tema" data-a="' + o[0] + '" class="' + (a.tema === o[0] ? "on" : "") + '">' + o[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="card stack tight"><h3>Estilo</h3><p class="small muted">Color principal de la app.</p><div class="estilos">' +
      ESTILOS_APP.map(function (o) {
        const elegido = estiloElegido() === o[0];
        return '<button data-act="estilo" data-a="' + o[0] + '" class="estilo-op' + (elegido ? " on" : "") + '" aria-pressed="' + elegido + '">' +
          '<span class="muestra" style="background:' + o[2] + '"></span><span>' + o[1] + '</span></button>';
      }).join("") + '</div></div>' +
      // El cuerpo de los mapas sale del perfil: solo lo elige quien prefiere no decir su sexo
      (["hombre", "mujer"].indexOf(estado.perfil.sexo) >= 0 ? "" : '<div class="card stack tight"><h3>Cuerpo de los mapas</h3><p class="small muted">El dibujo que sale en Rangos, Progreso y Social.</p><div class="seg">' +
        [["hombre", "Hombre"], ["mujer", "Mujer"]].map(function (o) { return '<button data-act="cuerpo" data-a="' + o[0] + '" class="' + (cuerpoElegido() === o[0] ? "on" : "") + '">' + o[1] + '</button>'; }).join("") + '</div></div>') + '</div>';
  } else if (seccionAjustes === "sonido") {
    h = cabeza("Sonido y vibración") + '<div class="stack" data-ajustes><div class="card stack tight">' + chk("aSonido", a.sonido !== false, "Efectos de sonido") +
      '<label class="f">Estilo de sonido<select id="aEstiloSonido">' + opciones([["clasico", "Clásico"], ["metal", "Metal de gimnasio"]], a.estiloSonido === "metal" ? "metal" : "clasico") + '</select></label>' +
      chk("aVibracion", a.vibracion !== false, "Vibración") + '</div>' + guardado + '</div>';
  } else if (seccionAjustes === "apix") {
    h = cabeza("Apix, la mascota") + '<div class="stack" data-ajustes><div class="card stack tight">' + chk("aMascota", a.mascota !== false, "Mostrar a Apix en Inicio") +
      '<label class="f">Carácter de Apix<select id="aCaracter">' + opciones(caracteresApix(), caracterElegido(a)) + '</select></label>' +
      '<p class="muted small" data-act="toque-pro">Te anima los días de entreno, se enfada si pierdes la racha y celebra tus récords. Tócalo en Inicio y te contestará.</p>' + (esPro() ? '<p class="muted small">⭐ Apix Pro (modo de prueba) activado.</p>' : '') + '</div>' + tarjetaMotivacion() + guardado + '</div>';
  } else if (seccionAjustes === "privacidad") {
    h = cabeza("Privacidad") + '<div class="stack" data-ajustes><div class="card stack tight">' +
      '<label class="f">Quién ve tu perfil<select id="aPrivacidad">' + opciones([["publico", "Todo el mundo"], ["amigos", "Solo amigos"], ["privado", "Solo yo"]], a.privacidad) + '</select></label>' +
      chk("aCompartir", a.compartir, "Mostrar mis entrenos a mis amigos") + '</div>' +
      '<button class="btn-sec full" data-act="abrir-privacidad">Privacidad y condiciones de uso</button>' + guardado + '</div>';
  } else if (seccionAjustes === "publicidad") {
    // Dos opciones: cada una abre el correo de soporte con un mensaje ya empezado (acción "contactar")
    const opcion = function (tipo, ico, titulo, texto) {
      return '<button class="card row opcion-publi" data-act="contactar" data-a="' + tipo + '"><span class="ico-publi" aria-hidden="true">' + ico + '</span>' +
        '<span class="grow"><b>' + titulo + '</b><span class="muted small">' + texto + '</span></span><span class="flecha" aria-hidden="true">›</span></button>';
    };
    h = cabeza("Publicidad y colaboraciones") + '<div class="stack">' +
      '<div class="card row" style="gap:12px">' + apixSVG("contento", "s") + '<p class="small grow">¿Quieres trabajar con Apix Gym? Elige qué eres y se abrirá tu correo con un mensaje ya empezado.</p></div>' +
      opcion("marca", "🏢", "Soy una marca", "Gimnasios, tiendas de suplementos, ropa deportiva… que quieran anunciarse en Apix Gym.") +
      opcion("creador", "🎬", "Soy creador", "Haz vídeos o publicaciones de Apix Gym en TikTok, Instagram o YouTube.") +
      '<p class="muted small">Te responderemos desde apixgymsoporte@gmail.com.</p></div>';
  } else if (seccionAjustes === "instalar") {
    // Se llega desde Soporte. Solo sale si aún no la tienes instalada (si ya lo está, no aporta nada)
    h = cabeza("Instalar en el móvil") + '<div class="stack">' +
      (appInstalada() ? "" : '<div class="card stack tight">' + textoInstalar() + '</div>') +
      // Herramientas para revisar la app: solo se ven abriendo la app con ?dev al final de la dirección
      (MODO_DESARROLLO ? '<button class="btn-sec full" data-act="exportar">Ver los datos como texto</button>' +
        '<button class="btn-sec full" data-act="pruebas">Ejecutar pruebas de calidad</button>' +
        '<button class="btn-sec full" data-act="abrir-piloto">Prueba piloto</button>' : "") +
      '</div>';
  } else {
    // El menú, al estilo de Hevy: grupos con título y filas con icono de línea y flecha.
    // Cada fila: [acción, dato, icono, texto]. "ajustes-seccion" abre una pantalla de arriba;
    // las de "contactar" abren el correo con el asunto ya escrito (eventos.js)
    seccionAjustes = "";
    const p = estado.perfil;
    const grupos = [
      ["Cuenta", [["ajustes-seccion", "perfil", "perfil", "Perfil"], ["ajustes-seccion", "cuenta", "nube", "Cuenta en la nube"],
        ["ajustes-seccion", "avisos", "campana", "Notificaciones"]]],
      ["Preferencias", [["ajustes-seccion", "entreno", "pesa", "Entrenamiento"], ["ajustes-seccion", "privacidad", "escudo", "Privacidad"],
        ["ajustes-seccion", "unidades", "regla", "Unidades"], ["ajustes-seccion", "idioma", "bandera", "Idioma"],
        ["ajustes-seccion", "modo", "luna", "Modo"], ["ajustes-seccion", "sonido", "altavoz", "Sonido y vibración"],
        ["ajustes-seccion", "apix", "apix", "Apix, la mascota"], ["ajustes-seccion", "datos", "exportar", "Exportar e importar datos"]]],
      ["Guías", [["ver-tutorial", "", "info", "Guía de inicio"], ["como-rangos", "", "copa", "Cómo funcionan los rangos"]]],
      ["Ayuda", [["recomendar-app", "", "corazon", "Recomienda Apix Gym"], ["contactar", "error", "aviso", "Informa de un error"], ["contactar", "idea", "bombilla", "Sugiere una funcionalidad"],
        ["contactar", "ejercicio", "mas", "Sugerir un ejercicio al catálogo"], ["contactar", "opinion", "estrella", "Déjanos una reseña"],
        ["ajustes-seccion", "publicidad", "perfil", "Publicidad y colaboraciones"],
        ["abrir-privacidad", "", "documento", "Privacidad y condiciones de uso"]]]
    ];
    if (!appInstalada()) grupos[2][1].push(["ajustes-seccion", "instalar", "movil", "Instalar en el móvil"]);
    // Herramientas para revisar la app: solo se ven abriendo la app con ?dev al final de la dirección
    else if (MODO_DESARROLLO) grupos[2][1].push(["ajustes-seccion", "instalar", "llave", "Herramientas"]);
    function fila(x) {
      return '<button data-act="' + x[0] + '" data-a="' + x[1] + '"><span class="ico" aria-hidden="true">' + iconoAjuste(x[2]) + '</span><span>' + x[3] + '</span><span class="flecha" aria-hidden="true">›</span></button>';
    }
    h = cabeceraHoja("Ajustes", estado.modo === "demo" ? "Modo demo" : "Perfil y ajustes") + '<div class="stack ajustes-hevy">' +
      // Arriba tu perfil: al tocarlo se edita
      '<button class="card row perfil-aj" data-act="ajustes-seccion" data-a="perfil"><span class="avatar">' + esc(p.nombre[0] || "?").toUpperCase() + '</span>' +
        '<span class="grow"><b>' + esc(p.nombre) + '</b><span class="muted small" data-no-traducir>\u200E@' + esc(p.usuario || "") + '</span></span><span class="flecha" aria-hidden="true">›</span></button>' +
      grupos.map(function (g) {
        return '<p class="titulo-grupo-aj">' + g[0] + '</p><div class="card menu-aj">' + g[1].map(fila).join("") + '</div>';
      }).join("") +
      '<button class="btn-sec full" data-act="cerrar-sesion">Cerrar sesión</button>' +
      '<button class="btn-sec full btn-danger" data-act="borrar-todo">' + (confirmar === "borrar-todo" ? "Pulsa otra vez: se borrará todo" : "Eliminar cuenta y datos") + '</button>' +
      '<p class="muted small" id="versionApp" style="text-align:center" hidden></p></div>';
  }
  abrirHoja(h);
  pintarVersion();
  if (seccionAjustes === "datos") esperaFotos = prepararFotosCopia().catch(function () { fotosCopia = []; });
}

// Escribe la versión al final de Ajustes: sirve para saber cuál tiene alguien cuando algo falla
async function pintarVersion() {
  if (!$("versionApp") || !window.caches) return;
  let version = "";
  try { version = versionDeCaches(await caches.keys()); } catch (e) { return; }
  const linea = $("versionApp");
  if (!linea || !version) return;
  linea.textContent = tr("Versión") + " " + version;
  linea.hidden = false;
}

// Guarda lo que haya en la pantalla de ajustes abierta (solo los campos que están en pantalla)
function guardarAjustesPantalla() {
  const a = estado.ajustes;
  function valor(id) { return $(id) ? $(id).value : null; }
  function marcado(id) { return $(id) ? $(id).checked : null; }
  if (valor("aDescComp") !== null) a.descansoCompuesto = parseInt(valor("aDescComp"));
  if (valor("aDescanso") !== null) { a.descanso = parseInt(valor("aDescanso")); a.descansoAislamiento = a.descanso; }
  if (valor("aIncremento") !== null) a.incremento = parseFloat(valor("aIncremento"));
  if (valor("aIncMancuernas") !== null) a.incrementoMancuernas = parseFloat(valor("aIncMancuernas"));
  if (valor("aUnidad") !== null) a.unidad = valor("aUnidad") === "lb" ? "lb" : "kg";
  if (valor("aUnidadDist") !== null) a.unidadDistancia = valor("aUnidadDist") === "mi" ? "mi" : "km";
  if (valor("aUnidadMed") !== null) a.unidadMedidas = valor("aUnidadMed") === "in" ? "in" : "cm";
  if (marcado("aCalentamiento") !== null) a.calentamiento = marcado("aCalentamiento");
  if (marcado("aSugerencias") !== null) a.sugerencias = marcado("aSugerencias");
  if (marcado("aAvisoAjusteMaq") !== null) a.avisoAjusteMaquina = marcado("aAvisoAjusteMaq");
  if (marcado("aPantalla") !== null) a.pantallaEncendida = marcado("aPantalla");
  if (valor("aCopiaDias") !== null) a.copiaDias = parseInt(valor("aCopiaDias"));
  if (marcado("aSonido") !== null) a.sonido = marcado("aSonido");
  if (valor("aEstiloSonido") !== null) a.estiloSonido = valor("aEstiloSonido") === "metal" ? "metal" : "clasico";
  if (marcado("aVibracion") !== null) a.vibracion = marcado("aVibracion");
  if (marcado("aMascota") !== null) a.mascota = marcado("aMascota");
  if (valor("aCaracter") !== null) a.apixCaracter = ["chulo", "entrenador"].includes(valor("aCaracter")) ? valor("aCaracter") : "amable";
  const motivoAntes = a.motivo || "", personaAntes = a.noDecepcionar || "";
  if (valor("aMotivo") !== null) { a.motivo = valor("aMotivo").trim().slice(0, 60); a.noDecepcionar = valor("aPersona").trim().slice(0, 40); $("ejemploMotivacion").innerHTML = ejemploMotivacion();
    if (a.motivo !== motivoAntes || a.noDecepcionar !== personaAntes) apuntarMotivacion(); }
  if (valor("aPrivacidad") !== null) a.privacidad = valor("aPrivacidad");
  if (marcado("aCompartir") !== null) a.compartir = marcado("aCompartir");
  if (marcado("nRec") !== null) {
    const logros = marcado("nLogros");
    a.notif = { recordatorios: marcado("nRec"), racha: marcado("nRacha"), retos: marcado("nReto"), hora: parseInt(valor("nHora")),
      records: logros, rangos: logros, amigos: a.notif.amigos, semanal: logros, ultimoAviso: a.notif.ultimoAviso || "" };
    sincronizarAvisosPush();                         // la hora o los avisos pueden haber cambiado
  }
  guardar(); pintar();
  if ($("aOk")) $("aOk").textContent = tr("Guardado");
  // Al contarle algo nuevo, Apix contesta
  if (a.motivo && a.motivo !== motivoAntes) mensajeTrato("motivo");
  else if (a.noDecepcionar && a.noDecepcionar !== personaAntes) mensajeTrato("persona");
}

// «Tu motivación» (Ajustes → Apix): dos preguntas opcionales. Apix lo recuerda una o dos veces por semana
const IDEAS_MOTIVO = ["Verme fuerte", "Superar una ruptura", "Tener más salud", "Demostrar que puedo"];
const IDEAS_PERSONA = ["A mí", "Mi madre", "Mi padre", "Mi pareja", "Mi familia"];
function tarjetaMotivacion() {
  if (!motivacionActiva()) return "";
  const a = estado.ajustes;
  const ideas = function (id, lista) {
    return '<div class="chips ideas-motivo">' + lista.map(function (x) { return '<button type="button" class="chip" data-act="idea-motivo" data-a="' + id + '">' + x + '</button>'; }).join("") + '</div>';
  };
  return '<div class="card stack"><div><h3>💜 Tu motivación</h3><p class="muted small">Si quieres, cuéntaselo a Apix. Te lo recordará una o dos veces por semana, antes o después de entrenar.</p></div>' +
    '<div class="stack tight"><label class="f">¿Por qué lo haces?<input id="aMotivo" maxlength="60" autocomplete="off" placeholder="Escríbelo con tus palabras" value="' + esc(a.motivo || "") + '"></label>' + ideas("aMotivo", IDEAS_MOTIVO) + '</div>' +
    '<div class="stack tight"><label class="f">¿A quién no quieres decepcionar?<input id="aPersona" maxlength="40" autocomplete="off" placeholder="Escríbelo con tus palabras" value="' + esc(a.noDecepcionar || "") + '"></label>' + ideas("aPersona", IDEAS_PERSONA) + '</div>' +
    '<div id="ejemploMotivacion">' + ejemploMotivacion() + '</div>' +
    '<p class="muted small">🔒 Solo lo ves tú: tus amigos no. Para quitarlo, borra el texto.</p></div>';
}
// Apix pregunta por qué entrenas: se abre una sola vez al entrar en la app tras la actualización
function presentarMotivacion() {
  // Quien lo contó antes de la versión 203 no tiene apuntado el día: se apunta hoy, una vez
  if (estado && estado.perfil && !estado.ajustes.motivacionFecha && fraseDelTrato()) { apuntarMotivacion(); guardar(); pintar(); return true; }
  if (!estado || !estado.perfil || !tocaPresentarMotivacion()) return false;
  if (!$("hoja").hidden || !$("celebra").hidden || !$("tutorial").hidden || !$("guia").hidden) return false;   // hay otra cosa en pantalla: otro día
  estado.ajustes.motivacionVista = true;
  guardar(); pantallaMotivacion(0);
  return true;
}
function pantallaMotivacion(paso) {
  const a = estado.ajustes;
  const ideas = function (id, lista) {
    return '<div class="chips ideas-motivo centrado">' + lista.map(function (x) { return '<button type="button" class="chip" data-act="motiva-idea" data-a="' + id + '">' + x + '</button>'; }).join("") + '</div>';
  };
  let h = "";
  if (paso === 0) h = '<div class="apix-grande">' + apixSVG("contento") + '</div><h2>Tengo una pregunta para ti</h2><p class="muted">Solo son dos cosas, y solo las verás tú.</p>' +
    '<button class="btn full" data-act="motiva-paso" data-a="1">Dime</button><button class="btn-txt" data-act="motiva-cerrar">Ahora no</button>';
  if (paso === 1) h = '<div class="apix-medio">' + apixSVG("contento") + '</div><h2>¿Por qué lo haces?</h2>' +
    '<input id="mMotivo" maxlength="60" autocomplete="off" placeholder="Escríbelo con tus palabras" value="' + esc(a.motivo || "") + '">' + ideas("mMotivo", IDEAS_MOTIVO) +
    '<button class="btn full" data-act="motiva-paso" data-a="2">Siguiente</button><button class="btn-txt" data-act="motiva-paso" data-a="2" data-b="saltar">Prefiero no decirlo</button>';
  if (paso === 2) h = '<div class="apix-medio">' + apixSVG("contento") + '</div><h2>¿A quién no quieres decepcionar?</h2>' +
    '<input id="mPersona" maxlength="40" autocomplete="off" placeholder="Escríbelo con tus palabras" value="' + esc(a.noDecepcionar || "") + '">' + ideas("mPersona", IDEAS_PERSONA) +
    '<button class="btn full" data-act="motiva-paso" data-a="3">Listo</button><button class="btn-txt" data-act="motiva-paso" data-a="3" data-b="saltar">Prefiero no decirlo</button>';
  $("celebraMsg").innerHTML = '<div class="motiva">' + h + '</div>';
  $("celebra").hidden = false;
}
// El mensaje de Apix al contárselo (aquí y en Ajustes → Apix)
function mensajeTrato(campo) {
  const t = tratoApix(campo);
  $("celebraMsg").innerHTML = '<div class="motiva"><div class="apix-grande">' + apixSVG("orgulloso") + '</div><p class="label" style="color:var(--accent)">Trato hecho</p><h2>' + esc(t[0]) + '</h2><p class="muted">' + esc(t[1]) + '</p>' +
    '<button class="btn full" data-act="motiva-cerrar">¡Vamos!</button></div>';
  $("celebra").hidden = false;
}
// Cómo sonará: una frase de antes y otra de después con lo que acaba de escribir
function ejemploMotivacion() {
  const antes = fraseMotivacion("antes", hoy()), despues = fraseMotivacion("despues", hoy());
  if (!antes) return "";
  return '<p class="label">Así te lo dirá</p><div class="row ejemplo-motivo">' + apixSVG("contento", "s") + '<div class="grow stack tight"><p class="small">' + esc(antes) + '</p><p class="small">' + esc(despues) + '</p></div></div>';
}

// ---------- Cuenta en la nube (la parte de internet está en nube.js) ----------
function tarjetaNube() {
  let h = '<div class="card stack tight copia-ajustes" id="aj-nube"><h3>☁️ Cuenta en la nube</h3>';
  if (estado.modo === "demo") return h + '<p class="muted small">No disponible en el modo demo. Crea tu perfil para usarla.</p></div>';
  if (!conectado()) {
    return h + '<p class="small">Crea una cuenta gratis y tus entrenos se guardarán solos en la nube. Si cambias de móvil, inicias sesión y lo recuperas todo.</p>' +
      (nube && nube.ultimoError ? '<p class="err small">' + esc(nube.ultimoError) + '</p>' : "") +
      '<button class="btn full" data-act="abrir-cuenta" data-a="crear">Crear cuenta</button>' +
      '<button class="btn-sec full" data-act="abrir-cuenta" data-a="entrar">Ya tengo cuenta: iniciar sesión</button></div>';
  }
  return h + '<p class="small">Conectado como <b>' + esc(nube.email) + '</b></p>' +
    '<p class="muted small" id="nubeEstado">' + esc(textoEstadoNube()) + '</p>' +
    '<button class="btn-sec full" data-act="nube-sync">Sincronizar ahora</button>' +
    '<button class="btn-txt" data-act="nube-salir">Cerrar sesión de la nube</button></div>';
}

// modo: "crear", "entrar", "olvido" o "nueva" (poner contraseña nueva al volver del correo)
function hojaCuenta(modo, aviso) {
  const titulos = { crear: "Crear cuenta", entrar: "Iniciar sesión", olvido: "Recuperar contraseña", nueva: "Nueva contraseña" };
  let h = cabeceraHoja(titulos[modo], "Cuenta en la nube") + '<div class="stack">';
  if (aviso) h += '<p class="small">' + esc(aviso) + '</p>';
  if (modo === "crear") h += '<label class="f">Nombre de usuario (único, lo verán tus amigos)<input id="cUsuario" autocapitalize="off" autocomplete="username" maxlength="20" placeholder="p. ej. abde.fit" value="' + esc(estado && estado.perfil ? estado.perfil.usuario : "") + '"></label>';
  if (modo !== "nueva") h += '<label class="f">Correo electrónico<input id="cEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="tucorreo@gmail.com"></label>';
  if (modo !== "olvido") h += '<label class="f">' + (modo === "entrar" ? "Contraseña" : "Contraseña (mínimo 8 caracteres)") +
    '<input id="cPass" type="password" autocomplete="' + (modo === "entrar" ? "current-password" : "new-password") + '"></label>';
  if (modo === "crear") h += '<label class="check priv-ok"><input type="checkbox" id="cAcepto"><span>Acepto que mis datos de Apix Gym (perfil, entrenos, medidas y, si las apunto, lesiones o molestias) se guarden en la nube, según la <a href="privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</span></label>';
  h += '<div id="cCaptcha"></div><p class="err" id="cError"></p>';
  if (CLAVE_CAPTCHA && modo !== "nueva") cargarCaptcha();
  const botones = { crear: ["cuenta-crear", "Crear cuenta"], entrar: ["cuenta-entrar", "Iniciar sesión"], olvido: ["cuenta-olvido", "Enviarme un código"], nueva: ["cuenta-nueva", "Guardar contraseña"] };
  h += '<button class="btn" id="cBoton" data-act="' + botones[modo][0] + '">' + botones[modo][1] + '</button>';
  if (modo === "entrar") h += '<button class="btn-txt" data-act="abrir-cuenta" data-a="olvido">¿Has olvidado la contraseña?</button>' +
    (estado ? '<button class="btn-txt" data-act="abrir-cuenta" data-a="crear">No tengo cuenta: crear una</button>' : "");
  if (modo === "crear") h += '<button class="btn-txt" data-act="abrir-cuenta" data-a="entrar">Ya tengo cuenta: iniciar sesión</button>';
  abrirHoja(h + '</div>');
}

// Escribir el código que llega por correo. tipo: "signup" (cuenta nueva) o "recovery" (contraseña olvidada)
// ---------- La app cambia de dirección: aviso que solo sale en la dirección vieja ----------
function avisoMudanzaHtml() {
  if (!enDireccionVieja() || estado.activa) return "";
  return '<div class="card stack tight"><p class="label" style="color:var(--accent)">Nos hemos mudado</p>' +
    '<p>Apix Gym tiene una dirección nueva. Pásate y llévate tus entrenos.</p>' +
    '<button class="btn-sec full" data-act="mudanza">Ver cómo</button></div>';
}

function hojaMudanza() {
  const pasos = ["Abre la app nueva y añádela a la pantalla de inicio.", "Ábrela desde su icono e inicia sesión con tu correo y tu contraseña. Tus entrenos aparecerán solos.", "Si tienes fotos de progreso, guárdalas en tu galería: al borrar esta app se pierden.", "Activa los avisos y, cuando lo tengas todo, borra esta app."];
  if (!conectado()) pasos.unshift("Crea una cuenta gratis aquí. Así tus entrenos se guardan en la nube y podrás llevártelos.");
  let lista = "";
  pasos.forEach(function (p, i) { lista += '<div class="row" style="align-items:flex-start;gap:12px"><b class="num" style="color:var(--accent)">' + (i + 1) + '</b><p class="grow">' + p + '</p></div>'; });
  abrirHoja(cabeceraHoja("Nos hemos mudado", "Dirección nueva") + '<div class="stack">' +
    '<p><b data-no-traducir>apixgym.pages.dev</b></p>' + lista +
    (conectado() ? '<button class="btn full" data-act="mudanza-ir">Abrir la app nueva</button>'
      : '<button class="btn full" data-act="abrir-cuenta" data-a="crear">Crear cuenta gratis</button><button class="btn-txt" data-act="ajustes-seccion" data-a="datos">Prefiero llevarme una copia en un archivo</button>') +
    '</div>');
}

function hojaCerrarSesion(fallo) {
  abrirHoja(cabeceraHoja("¿Cerrar sesión?", "Cuenta en la nube") + '<div class="stack">' +
    '<p>Tus entrenos, tu rutina y tus rangos se quedan guardados en tu cuenta <b>' + esc(nube.email) + '</b>.</p>' +
    '<p class="muted small">Para volver a verlos, inicia sesión con tu correo y tu contraseña. Las fotos de progreso no se suben: se quedan solo en este móvil.</p>' +
    (fallo ? '<p class="err">' + fallo + '</p>' : "") +
    '<button class="btn full" data-act="cerrar-sesion-si">Cerrar sesión</button>' +
    '<button class="btn-txt" data-act="cerrar-hoja">Cancelar</button></div>');
}

function hojaCodigo(email, tipo) {
  const frase = tipo === "recovery" ? "Si tienes cuenta, te llegará un código a" : "Te hemos enviado un código a";
  abrirHoja(cabeceraHoja("Escribe el código", "Cuenta en la nube") + '<div class="stack">' +
    '<p>' + frase + ' <b>' + esc(email) + '</b></p>' +
    '<input id="cCodigo" class="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="" aria-label="Código del correo">' +
    '<div id="cCaptcha"></div><p class="err" id="cError"></p>' +
    '<button class="btn full" id="cBoton" data-act="cuenta-codigo">Confirmar</button>' +
    '<p class="muted small">¿No lo ves? Mira en «Spam». Puede tardar un minuto.</p>' +
    '<button class="btn-txt" data-act="cuenta-reenviar">Enviar otro código</button>' +
    '<button class="btn-txt" data-act="cuenta-otro-correo">Me he equivocado de correo</button></div>');
}

function hojaElegirUsuario() {
  abrirHoja(cabeceraHoja("Elige tu nombre de usuario", "Cuenta en la nube") + '<div class="stack">' +
    '<p class="small">Tu cuenta aún no tiene nombre de usuario. Es único: nadie más podrá usarlo.</p>' +
    '<label class="f">Nombre de usuario<input id="cUsuario" autocapitalize="off" maxlength="20" value="' + esc(estado && estado.perfil ? estado.perfil.usuario : "") + '"></label>' +
    '<p class="muted small">De 3 a 20 letras minúsculas, números, puntos o guiones bajos.</p>' +
    '<p class="err" id="cError"></p><button class="btn" id="cBoton" data-act="cuenta-usuario">Guardar usuario</button></div>');
}

// Página sencilla cuando el enlace del correo se abre en el navegador y no en la app
function pantallaVueltaCorreo(titulo, texto) {
  cerrarHoja();
  $("tabs").hidden = true;
  $("app").innerHTML = '<div class="welcome">' + insignia(8, "logo") + '<h1>' + esc(titulo) + '</h1><p class="muted">' + esc(texto) + '</p></div>';
}

// Los datos han cambiado en la nube Y en este móvil: el usuario elige cuáles se quedan
let copiaEnEspera = null;
// ---------- Aviso de política de privacidad actualizada ----------
// Si el usuario aceptó una versión anterior de la política, se le avisa una vez al abrir la app.
function versionPrivacidadAceptada() {
  const texto = (estado && estado.ajustes && estado.ajustes.privacidadAceptada) || "";
  const m = texto.match(/ v(\d+)/);
  return m ? Number(m[1]) : 0;
}
function hayPoliticaNueva() {
  if (!estado || !estado.perfil || estado.modo === "demo" || estado.activa) return false;
  return versionPrivacidadAceptada() < VERSION_PRIVACIDAD;
}
function hojaPoliticaNueva() {
  abrirHoja(cabeceraHoja("Política de privacidad actualizada", "Aviso") + '<div class="stack">' +
    '<p>Hemos actualizado la política de privacidad. Lo más importante:</p>' +
    '<ul class="small" style="padding-left:20px;margin:0">' +
      '<li>Al crear una cuenta o iniciar sesión, Cloudflare comprueba que no eres un robot. No recibe tus entrenos ni tu contraseña.</li>' +
      (versionPrivacidadAceptada() >= 9 ? "" : '<li>Hay normas para la parte social y ahora puedes bloquear y denunciar a otros usuarios.</li>' +
        '<li>Explicamos mejor que, si tienes amigos, tus entrenos se comparten solos con ellos. Puedes apagarlo en Ajustes.</li>') +
      (versionPrivacidadAceptada() >= 8 ? "" : '<li>La edad mínima para crear un perfil pasa a ser de 16 años. Si ya usabas la app, no pierdes nada.</li>') +
      (versionPrivacidadAceptada() >= 7 ? "" : '<li>Puedes poner una foto de perfil (opcional). Se guarda en la nube y solo la ven tus amigos. Puedes quitarla cuando quieras.</li>') +
    '</ul>' +
    '<p class="muted small">Tus datos se siguen usando igual: solo para que la app funcione.</p>' +
    '<button class="btn-sec full" data-act="abrir-privacidad">Leer la política</button>' +
    '<button class="btn full" data-act="privacidad-vista">Entendido</button></div>');
}

// Ajustes → datos: volver a los datos de antes
function tarjetaRescate() {
  const r = leerRescate();
  if (!r) return "";
  return '<div class="card stack tight"><h3>🛟 Copia de rescate</h3>' +
    '<p class="small"><b>' + r.entrenos + ' ' + plural(r.entrenos, "entreno", "entrenos") + '</b> · <span>' + fechaBonita(r.fecha) + '</span></p>' +
    '<p class="muted small">La app la guarda sola. Sirve para volver atrás si pierdes entrenos.</p>' +
    '<button class="btn-sec full" data-act="usar-rescate">' + (confirmar === "usar-rescate" ? "Pulsa otra vez para recuperar" : "Recuperar esta copia") + '</button></div>';
}

function hojaConflictoNube(copia) {
  copiaEnEspera = copia;
  const enNube = (copia.datos && copia.datos.sesiones ? copia.datos.sesiones.length : 0);
  const fecha = new Date(copia.actualizado).toLocaleString(localeApp(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  abrirHoja(cabeceraHoja("¿Qué datos usamos?", "Cuenta en la nube") + '<div class="stack">' +
    '<p class="small">Hay datos distintos en la nube y en este móvil.</p>' +
    '<div class="card stack tight" style="border-color:var(--accent)"><h3>🔗 Juntar los dos</h3><p class="small">No se pierde ningún entreno. Es lo mejor si has entrenado con los dos.</p>' +
      '<button class="btn full" data-act="nube-juntar">Juntar los dos</button></div>' +
    '<div class="card stack tight"><h3>☁️ En la nube</h3><p class="small">' + enNube + ' ' + plural(enNube, "entreno", "entrenos") + ' · guardado el ' + esc(fecha) + '</p>' +
      '<button class="btn-sec full" data-act="nube-usar-nube">Usar solo los de la nube</button></div>' +
    '<div class="card stack tight"><h3>📱 En este móvil</h3><p class="small">' + estado.sesiones.length + ' ' + plural(estado.sesiones.length, "entreno", "entrenos") + '</p>' +
      '<button class="btn-sec full" data-act="nube-usar-movil">Usar solo los de este móvil</button></div>' +
    '<p class="muted small">Si te equivocas, los recuperas en Ajustes → Exportar e importar datos.</p></div>');
}

// pruebas.js no se carga al abrir la app (casi nadie lo usa): se descarga la primera vez que abres las pruebas
function hojaPruebas() {
  if (typeof ejecutarPruebas === "undefined") {
    const script = document.createElement("script");
    script.src = "pruebas.js";
    script.onload = hojaPruebas;                        // cuando termine de descargarse, se vuelve a llamar
    script.onerror = function () { toast("No se han podido cargar las pruebas. Revisa tu conexión.", "error"); };
    document.body.appendChild(script);
    return;
  }
  const r = ejecutarPruebas();
  const ok = r.filter(function (x) { return x.ok; }).length;
  let h = cabeceraHoja("Pruebas de calidad", ok + " de " + r.length + " superadas") + '<div class="stack"><p class="muted small">Se ejecutan sobre datos de ejemplo. Tus datos no se modifican.</p><div class="card"><div class="list">';
  let grupoActual = "";
  for (const x of r) {
    if (x.grupo !== grupoActual) { grupoActual = x.grupo; h += '<p class="label" style="padding-top:10px">' + esc(grupoActual) + '</p>'; }
    h += '<div class="item"><span style="width:22px;flex:none;color:' + (x.ok ? "var(--good)" : "var(--danger)") + '">' + (x.ok ? I.check : I.cerrar) + '</span><div class="grow"><span class="small" style="font-weight:700">' + esc(x.nombre) + '</span>' + (x.detalle ? '<span class="err small" style="display:block">' + esc(x.detalle) + '</span>' : "") + '</div></div>';
  }
  abrirHoja(h + '</div></div><p class="muted small">Pendientes de la versión con servidor: acceso a datos de otros usuarios, sincronización entre dispositivos y uso sin conexión con sincronización.</p></div>');
}

function hojaExportar() {
  abrirHoja(cabeceraHoja("Exportar datos", "Copia de seguridad") + '<div class="stack"><p class="muted">Copia este texto y guárdalo en un archivo. Contiene todo tu historial en formato JSON, con la versión del formato para poder importarlo en versiones futuras.</p>' +
    '<textarea id="exportTxt" aria-label="Tus datos en texto" readonly style="min-height:220px;font-family:ui-monospace,monospace;font-size:.75rem">' + esc(exportarDatos()) + '</textarea>' +
    '<button class="btn" data-act="copiar-export">Copiar</button><p class="muted small" id="copiaOk"></p></div>');
}

// =====================================================
// CELEBRACIÓN (récord o ascenso)
// =====================================================

// Al terminar un entreno: si subes de rango, una pantalla por cada subida (global y músculos);
// si solo hay récords, una pantalla con ellos.
let celebracion = null;            // { pasos: [...], i: paso actual }
function celebrar(resultado) {
  window._resumen = resultado;
  // Primero los músculos y, al final, el rango global (lo más importante se deja para el final)
  const pasos = resultado.ascensos.filter(function (a) { return a.tipo === "grupo"; }).concat(resultado.ascensos.filter(function (a) { return a.tipo === "global"; }));
  if (pasos.length) { celebracion = { pasos: pasos, i: 0 }; pintarAscenso(); return; }
  // Sin subida de músculo ni global: récords (o subida solo en un ejercicio)
  const asc = resultado.ascensos[0];
  const s = resultado.sesion;
  const rango = asc ? asc.rango : (puntosGlobal() !== null ? rangoDePuntos(puntosGlobal()) : 0);
  const conApix = estado.ajustes.mascota !== false && s.prs.length;
  $("celebraMsg").innerHTML = '<div class="insignia-ascenso' + (asc ? " sube" : "") + '" style="--c:' + RANGOS[rango].color + '"><span class="rayos" aria-hidden="true"></span>' + insignia(rango, "xl") + '</div>' +
    (conApix ? '<div class="row" style="gap:8px;text-align:left">' + apixSVG("celebra", "sm") + '<p class="small"><b>Apix:</b> ¡Eso antes no lo levantabas! Estoy orgulloso de ti.</p></div>' : "") +
    '<p class="label" style="color:var(--accent)">' + (asc ? "Subes de rango" : "Entreno completado") + '</p>' +
    '<h1>' + (asc ? esc(asc.nombre) + ' · ' + RANGOS[asc.rango].nombre : s.prs.length + " récord" + (s.prs.length > 1 ? "s" : "") + " nuevo" + (s.prs.length > 1 ? "s" : "")) + '</h1>' +
    '<p class="muted">' + (s.prs.length ? s.prs.map(function (id) { return esc(buscarEj(id).nombre); }).join(" · ") : "") + '</p>' +
    '<button class="btn" data-act="ver-resumen" style="margin-top:8px">Ver resumen</button>';
  $("celebra").hidden = false;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) destello(RANGOS[rango].color);
}

// Una subida de rango: la insignia vieja tiembla y se rompe, y aparece la nueva con rayos de luz.
// Si es de un músculo, debajo se ilumina ese músculo en el cuerpo.
function pintarAscenso() {
  const c = celebracion, a = c.pasos[c.i];
  const color = RANGOS[a.rango].color;
  const ultimo = c.i === c.pasos.length - 1;
  const habia = a.antes !== null && a.antes !== undefined;
  let h = '<p class="label" style="color:' + color + '">' + (a.tipo === "global" ? "¡Subes de rango global!" : "¡Subes de rango!") +
    (c.pasos.length > 1 ? ' <span class="num" data-no-traducir>' + (c.i + 1) + ' / ' + c.pasos.length + '</span>' : "") + '</p>' +
    '<div class="ascenso-insignias' + (habia ? "" : " sola") + '" style="--c:' + color + '"><span class="rayos" aria-hidden="true"></span>' +
      (habia ? '<div class="insignia-vieja">' + insignia(a.antes, "xl") + '</div>' : "") +
      '<div class="insignia-nueva">' + insignia(a.rango, "xl") + '</div></div>' +
    '<h1 class="ascenso-nombre">' + esc(a.nombre) + '</h1>' +
    '<p class="ascenso-cambio">' + (habia ? '<span class="muted">' + RANGOS[a.antes].nombre + '</span> <span aria-hidden="true" data-no-traducir>→</span> ' : "") + '<b style="color:' + color + '">' + RANGOS[a.rango].nombre + '</b></p>';
  if (a.tipo === "grupo" && a.grupo) {
    h += '<div class="ascenso-mapa">' + mapaCorporal(function (g) { return g === a.grupo ? color : SIN_COLOR; }, "sin-accion") + '</div>';
  }
  h += '<button class="btn ascenso-boton" data-act="' + (ultimo ? "ver-resumen" : "celebra-sig") + '" style="margin-top:6px;min-width:200px">' + (ultimo ? "Ver resumen" : "Siguiente") + '</button>';
  const msg = $("celebraMsg");
  msg.innerHTML = h;
  msg.style.animation = "none"; void msg.offsetWidth; msg.style.animation = "";      // repite la entrada en cada paso
  $("celebra").hidden = false;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(function () { if (!$("celebra").hidden) destello(color); }, habia ? 950 : 100);
  if (c.i > 0) sonar("rango");
  if (estado.ajustes.vibracion !== false && navigator.vibrate) setTimeout(function () { navigator.vibrate([40, 60, 90]); }, habia ? 950 : 100);
}

// ---------- Llama nueva ----------
// Cuando la racha llega a un color nuevo de llama (30, 100, 300 o 500 días), se celebra una vez,
// con la misma animación que una subida de rango: la llama vieja tiembla y se rompe y sale la nueva.
// Guardamos en el móvil los días del último color que ya has visto celebrado.
function revisarLlamaNueva() {
  if (!$("celebra").hidden || !$("hoja").hidden) return false;   // ya hay otra cosa en pantalla: lo dejamos para luego
  const dias = diasDeRacha();
  const llama = llamaDeRacha(dias);
  let vista = 0;
  try {
    vista = Number(localStorage.getItem("apix-llama-vista")) || 0;
    localStorage.setItem("apix-llama-vista", llama.dias);
  } catch (e) { return false; }
  if (llama.dias <= vista) return false;                  // es el mismo color (o has bajado al perder la racha)
  const pos = LLAMAS.indexOf(llama);
  const antes = LLAMAS[pos - 1];                          // la llama que tenías justo antes
  const siguiente = siguienteLlama(dias);
  let texto = "Es el color máximo. Eres una leyenda.";
  if (siguiente) texto = "Siguiente: " + siguiente.nombre + " a los " + siguiente.dias + " días.";
  // El camino de las 5 llamas: las conseguidas, la nueva (más grande) y las que faltan (en gris)
  let camino = "";
  LLAMAS.forEach(function (l, i) {
    let clase = "paso-llama";
    if (i === pos) clase += " actual";
    if (i > pos) clase += " bloqueada";
    camino += '<div class="' + clase + '"><span class="llama-emoji ' + l.clase + '">🔥</span><small class="num">' + l.dias + '</small></div>';
  });
  const conApix = estado.ajustes.mascota !== false;
  const msg = $("celebraMsg");
  msg.innerHTML =
    '<p class="label" style="color:' + llama.color + '">¡Llama nueva!</p>' +
    '<div class="ascenso-insignias" style="--c:' + llama.color + '"><span class="rayos" aria-hidden="true"></span>' +
      '<div class="insignia-vieja"><span class="llama-gigante ' + antes.clase + '" aria-hidden="true">🔥</span></div>' +
      '<div class="insignia-nueva"><span class="llama-gigante ' + llama.clase + '" aria-hidden="true">🔥</span></div></div>' +
    '<h1 class="ascenso-nombre">Llama ' + llama.nombre + '</h1>' +
    '<p class="ascenso-cambio">Llevas ' + dias + ' días de racha.</p>' +
    '<div class="camino-llamas">' + camino + '</div>' +
    '<p class="muted small camino-texto">' + texto + '</p>' +
    (conApix ? '<div class="row camino-texto" style="gap:8px;text-align:left">' + apixSVG("celebra", "sm") + '<p class="small"><b>Apix:</b> ¡Mira tu fuego! Cada vez arde más fuerte.</p></div>' : "") +
    '<button class="btn ascenso-boton" data-act="cerrar-llama" style="margin-top:6px;min-width:200px">¡Vamos!</button>';
  msg.style.animation = "none"; void msg.offsetWidth; msg.style.animation = "";      // repite la entrada
  $("celebra").hidden = false;
  // Cuando aparece la llama nueva (a los 0,95 s): sonido, vibración y chispas de su color
  setTimeout(function () {
    if ($("celebra").hidden) return;
    sonar("racha");
    if (estado.ajustes.vibracion !== false && navigator.vibrate) navigator.vibrate([40, 60, 90]);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) destello(llama.color);
  }, 950);
  return true;
}

// Anillos de luz y chispas dibujados en un canvas
function destello(color) {
  const c = $("destello"), ctx = c.getContext("2d");
  c.width = innerWidth; c.height = innerHeight;
  const cx = c.width / 2, cy = c.height / 2 - 90;
  const chispas = [];
  for (let i = 0; i < 60; i++) chispas.push({ a: Math.random() * Math.PI * 2, v: Math.random() * 6 + 3, d: 0, l: Math.random() * 14 + 6 });
  let f = 0;
  (function paso() {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.shadowBlur = 16; ctx.shadowColor = color; ctx.strokeStyle = color;
    for (let k = 0; k < 3; k++) {
      const t = f - k * 12;
      if (t > 0 && t < 70) { ctx.globalAlpha = 1 - t / 70; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 70 + t * 5, 0, Math.PI * 2); ctx.stroke(); }
    }
    ctx.lineWidth = 2;
    for (const s of chispas) {
      s.d += s.v; s.v *= 0.96;
      ctx.globalAlpha = Math.max(0, 1 - f / 90);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(s.a) * s.d, cy + Math.sin(s.a) * s.d); ctx.lineTo(cx + Math.cos(s.a) * (s.d + s.l), cy + Math.sin(s.a) * (s.d + s.l)); ctx.stroke();
    }
    ctx.globalAlpha = 1; f++;
    if (f < 100 && !$("celebra").hidden) requestAnimationFrame(paso); else ctx.clearRect(0, 0, c.width, c.height);
  })();
}

// =====================================================
// TEMPORIZADOR DE DESCANSO
// =====================================================

// Para que suene el final del descanso con la app cerrada hacen falta notificaciones.
// Si ya hay permiso, se apunta el móvil en el servidor; si no, se enseña un botón para pedirlo.
function prepararAvisoDescanso() {
  const boton = $("timerAviso");
  boton.hidden = true;
  if (typeof pushDisponible !== "function" || !pushDisponible() || estado.modo === "demo") return;
  if (Notification.permission === "granted") { if (!pushActivo()) sincronizarAvisosPush(); }
  else if (Notification.permission === "default") boton.hidden = false;
}

// La hora de fin se guarda en la sesión: sobrevive a bloquear el móvil y a recargar la página
let tRest = 0, tTotal = 0, tFin = 0, tIntervalo = null;
function empezarDescanso(seg, finGuardado) {
  tTotal = seg; tFin = finGuardado || Date.now() + seg * 1000; $("timer").hidden = false; document.body.classList.add("con-timer");
  $("timer").classList.toggle("grande", !!(estado && estado.ajustes.timerGrande));
  prepararAvisoDescanso();
  if (estado.activa && !finGuardado) { estado.activa.descanso = { fin: tFin, total: tTotal }; guardar(); }
  clearInterval(tIntervalo);
  let ultimoTic = null;
  tIntervalo = setInterval(function () {
    tRest = Math.ceil((tFin - Date.now()) / 1000);
    if (tRest <= 0) {
      pararDescanso();
      // Con el móvil bloqueado, el contador se congela: si al volver el descanso acabó hace rato,
      // se quita sin sonar (el aviso ya llegó por notificación o ya no sirve de nada)
      if (Date.now() - tFin < 5000) avisoFinDescanso();
      return;
    }
    if (tRest === 10 && tTotal > 15 && ultimoTic !== 10) { ultimoTic = 10; sonar("aviso10"); }   // quedan 10 s: ve cogiendo la barra
    if (tRest <= 3 && tRest !== ultimoTic) { ultimoTic = tRest; sonar("tic"); }     // 3, 2, 1…
    pintarTimer();
  }, 250);
  tRest = Math.max(1, Math.ceil((tFin - Date.now()) / 1000)); pintarTimer();
}
// Al abrir la app con un descanso en marcha, lo retoma donde iba
function reanudarDescanso() {
  if (estado && estado.activa && descansoRestante(estado.activa) > 0) empezarDescanso(estado.activa.descanso.total, estado.activa.descanso.fin);
}
function ajustarDescanso(seg) {
  tFin = Math.max(Date.now() + 1000, tFin + seg * 1000);
  const quedaban = tRest;
  tRest = Math.ceil((tFin - Date.now()) / 1000);
  tTotal = descansoEntero(tTotal, quedaban, tRest);
  if (estado.activa) { estado.activa.descanso = { fin: tFin, total: tTotal }; guardar(); }
  pintarTimer();
}
function pintarTimer() {
  $("timerTxt").textContent = Math.floor(tRest / 60) + ":" + String(tRest % 60).padStart(2, "0");
  $("timerBar").style.width = (tRest / tTotal * 100) + "%";
  $("timerAnillo").style.strokeDashoffset = (276.5 * (1 - tRest / tTotal)).toFixed(1);
  const sig = textoSiguiente();
  if ($("timerSig").textContent !== sig) $("timerSig").textContent = sig;
  apixDescanso();
}
// Apix en el descanso en grande: te acompaña con una frase según lo que queda
const FRASES_DESCANSO = ["Respira hondo… 🌬️", "Bebe un poco de agua 💧", "Sacude los brazos 👐", "Relaja los hombros", "Piensa en la técnica de la siguiente"];
let apixDescansoFrase = "";
function apixDescanso() {
  const caja = $("timerApix");
  if (!caja || !$("timer").classList.contains("grande") || (estado && estado.ajustes.mascota === false)) { if (caja) caja.innerHTML = ""; apixDescansoFrase = ""; return; }
  let humor = "descanso", frase;
  if (tRest <= 5) { humor = "anima"; frase = tr("¡Prepárate!") + " " + tRest + "…"; }
  else frase = tr(FRASES_DESCANSO[Math.floor((tTotal - tRest) / 15) % FRASES_DESCANSO.length]);   // cambia cada 15 s
  const clave = humor + frase;
  if (clave === apixDescansoFrase) return;
  apixDescansoFrase = clave;
  caja.innerHTML = apixSVG(humor, "") + '<p data-no-traducir>' + esc(frase) + '</p>';
}
// =====================================================
// MODO BOLSILLO (de prueba: solo sale con el modo Pro de prueba)
// Pantalla negra; Apix dice la serie en voz alta; dos toques = serie hecha;
// deslizar arriba/abajo = cambiar repeticiones; mantener 2 s = salir.
// =====================================================
const BOLSILLO_ACTIVO = false;           // apagado: hay que mejorarlo antes de volver a sacarlo
let bolsillo = false, tBolsillo = null, bolsilloFrase = "", bolsilloAviso10 = false;

// Voz del móvil (funciona sin internet). Por ahora habla en español.
function hablar(texto) {
  bolsilloFrase = texto;
  if (!texto || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = "es-ES"; u.rate = 1.05;
    speechSynthesis.speak(u);
  } catch (e) { }
}
function entrarBolsillo() {
  if (!estado.activa) return;
  bolsillo = true; bolsilloAviso10 = false;
  hablar("Modo bolsillo. " + fraseBolsillo(estado.activa));
  pintarBolsillo();
  clearInterval(tBolsillo);
  tBolsillo = setInterval(function () {
    if (!bolsillo || !estado.activa) { salirBolsillo(); return; }
    const quedan = descansoRestante(estado.activa);
    if (quedan === 10 && !bolsilloAviso10) { bolsilloAviso10 = true; hablar("Diez segundos."); }
    pintarBolsillo();
  }, 500);
}
function salirBolsillo() {
  bolsillo = false; clearInterval(tBolsillo);
  try { speechSynthesis.cancel(); } catch (e) { }
  const caja = $("bolsillo"); if (caja) caja.remove();
  if (estado.activa) pintarSesion();
}
// Al acabar el descanso (lo llama avisoFinDescanso): dice la serie que toca
function bolsilloFinDescanso() { if (bolsillo && estado.activa) { bolsilloAviso10 = false; hablar(fraseBolsillo(estado.activa)); } }

function pintarBolsillo() {
  let caja = $("bolsillo");
  if (!bolsillo || !estado.activa) { if (caja) caja.remove(); return; }
  if (!caja) { caja = document.createElement("div"); caja.id = "bolsillo"; caja.className = "bolsillo"; document.body.appendChild(caja); escucharBolsillo(caja); }
  const a = estado.activa, ei = ejercicioActual(), quedan = descansoRestante(a);
  let h = '<div class="bl-top"><span>🔊 Modo bolsillo</span><span class="bl-pill">' + (quedan > 0 ? "Descanso" : (ei + 1) + " / " + a.ejercicios.length) + '</span></div>';
  const e = ei >= 0 ? a.ejercicios[ei] : null, si = e ? serieEnFoco(e) : -1;
  if (quedan > 0) {
    const pct = a.descanso.total ? quedan / a.descanso.total : 0;
    h += '<div class="bl-zona sin-borde"><div class="bl-aro" style="--p:' + (pct * 360).toFixed(0) + 'deg"><b class="num">' + Math.floor(quedan / 60) + ":" + String(quedan % 60).padStart(2, "0") + '</b></div>' +
      '<p class="bl-sig">' + esc(textoSiguiente()) + '</p></div>';
  } else if (si < 0) {
    h += '<div class="bl-zona sin-borde"><b class="bl-grande">✓</b><p class="bl-sig">¡Todas las series hechas!</p><p class="bl-sig">Mantén pulsado 2 s para salir y pulsa Terminar.</p></div>';
  } else {
    const s = e.series[si];
    h += '<p class="bl-ej">' + esc(tr(buscarEj(e.id).nombre)) + '</p><p class="bl-grande num">' + esc(kgTexto(s.peso)) + ' kg × ' + s.reps + '</p>' +
      '<p class="bl-sub">Serie ' + (si + 1) + ' / ' + e.series.length + '</p>' +
      '<div class="bl-zona"><b>Toca dos veces</b><span>en cualquier sitio cuando acabes la serie</span><span>¿Otras repeticiones? Desliza ↑ o ↓</span></div>';
  }
  if (bolsilloFrase) h += '<div class="bl-voz">' + apixSVG(quedan > 0 ? "descanso" : "anima", "") + '<p data-no-traducir>🔊 ' + esc(bolsilloFrase) + '</p></div>';
  h += '<p class="bl-pie">Mantén pulsado 2 s para salir</p>';
  if (caja.innerHTML !== h) caja.innerHTML = h;
}
// Toques: dos seguidos = serie hecha · deslizar = ±1 repetición · mantener 2 s = salir
function escucharBolsillo(caja) {
  let ultimo = 0, y0 = null, tMantener = null, deslizado = false;
  caja.addEventListener("pointerdown", function (ev) {
    y0 = ev.clientY; deslizado = false;
    clearTimeout(tMantener);
    tMantener = setTimeout(function () { if (navigator.vibrate) navigator.vibrate(60); salirBolsillo(); }, 2000);
  });
  caja.addEventListener("pointermove", function (ev) {
    if (y0 === null || deslizado) return;
    const dy = ev.clientY - y0;
    if (Math.abs(dy) > 50) { deslizado = true; clearTimeout(tMantener); cambiarRepsBolsillo(dy < 0 ? 1 : -1); }
  });
  caja.addEventListener("pointerup", function () {
    clearTimeout(tMantener); y0 = null;
    if (deslizado || !bolsillo) return;
    const ahora = Date.now();
    if (ahora - ultimo < 450) { ultimo = 0; marcarBolsillo(); } else ultimo = ahora;
  });
  caja.addEventListener("pointercancel", function () { clearTimeout(tMantener); y0 = null; });
}
function cambiarRepsBolsillo(d) {
  const a = estado.activa; if (!a || descansoRestante(a) > 0) return;
  const ei = ejercicioActual(); if (ei < 0) return;
  const e = a.ejercicios[ei], si = serieEnFoco(e); if (si < 0) return;
  const reps = Math.max(1, Math.min(50, e.series[si].reps + d));
  cambiarSerie(e, si, "reps", reps); guardar(); pintarSesion();
  hablar(reps === 1 ? "1 repetición" : reps + " repeticiones");
  pintarBolsillo();
}
function marcarBolsillo() {
  const a = estado.activa; if (!a || descansoRestante(a) > 0) return;      // en el descanso los toques no apuntan nada
  const ei = ejercicioActual(); if (ei < 0) return;
  const si = serieEnFoco(a.ejercicios[ei]); if (si < 0) return;
  ACCIONES.marcar(String(ei), String(si));
  if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
  if (!estado.activa) return;
  const quedan = descansoRestante(estado.activa);
  bolsilloAviso10 = false;
  hablar(quedan > 0 ? fraseDescansoBolsillo(quedan) : "Apuntado. " + fraseBolsillo(estado.activa));
  pintarBolsillo();
}

// Pitido corto y vibración (si el dispositivo lo permite)
let tBurlaDescanso = null;
function seriesHechasAhora() {
  let n = 0;
  if (estado.activa) for (const e of estado.activa.ejercicios) for (const x of e.series) if (x.hecha) n++;
  return n;
}
function avisoFinDescanso() {
  sonar("descanso");                                    // timbre de campana
  // (Chulo) Si pasa minuto y medio sin hacer la siguiente serie, Apix vacila
  clearTimeout(tBurlaDescanso);
  if (apixChulo() && estado.activa) {
    const hechas = seriesHechasAhora();
    const sigueParado = function () { return estado.activa && seriesHechasAhora() === hechas; };
    tBurlaDescanso = setTimeout(function () {
      if (!sigueParado()) return;
      apixDice("descanso", BURLAS_APIX.descansoLargo[0], 4500);
      tBurlaDescanso = setTimeout(function () { if (sigueParado()) apixDice("descanso", BURLAS_APIX.siesta[0], 4500); }, 90000);
    }, 90000);
  }
  bolsilloFinDescanso();
  apixDice("anima", (apixEntrenador() ? FRASES_ENTRENADOR.finDescanso : (apixChulo() ? FRASES_CHULO_ENTRENO.finDescanso : "¡Descanso terminado! A por ella.")) + (textoSiguiente() ? "|Siguiente: " + textoSiguiente() : ""), 3500);
  document.body.classList.remove("destello-fin"); void document.body.offsetWidth; document.body.classList.add("destello-fin");
  // Si la app está en segundo plano y tienes los avisos activados, llega también una notificación
  // (si ya lo va a mandar el servidor por push, no se repite aquí)
  if (document.visibilityState === "hidden" && !descansoEnServidor && typeof mostrarAviso === "function") mostrarAviso("⏰ Descanso terminado", textoSiguiente() || "A por la siguiente serie.");
}
function pararDescanso() {
  clearInterval(tIntervalo); $("timer").hidden = true; document.body.classList.remove("con-timer");
  if (estado && estado.activa && estado.activa.descanso) { estado.activa.descanso = null; guardar(); }
}

// =====================================================
// NAVEGACIÓN Y PINTADO GENERAL
// =====================================================

// Estilos de color: [clave, nombre, color de la muestra]. Los que no son «violeta» tienen además esquinas más rectas.
const ESTILOS_APP = [["violeta", "Violeta", "#9B7EFF"], ["rojo", "Acero y rojo", "#E63B2E"], ["azul", "Negro y azul", "#2F8DFF"], ["lima", "Grafito y lima", "#B8F135"]];
// El estilo que has elegido. Si ya no existe (como el naranja, que se quitó), vuelve al violeta.
function estiloElegido() {
  const e = estado.ajustes.estilo;
  return ESTILOS_APP.some(function (x) { return x[0] === e; }) ? e : "violeta";
}
function aplicarTema() {
  const t = estado ? estado.ajustes.tema : "oscuro";
  if (t === "oscuro") document.documentElement.dataset.theme = "dark";
  else if (t === "claro") document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
  // Estilo de color (Ajustes → Modo). «violeta» es el de siempre: no lleva marca.
  const e = estado ? estiloElegido() : "violeta";
  if (e !== "violeta") document.documentElement.dataset.estilo = e;
  else delete document.documentElement.dataset.estilo;
}

function avisoGuardado() {
  const el = document.getElementById("avisoGuardado");
  if (el) el.hidden = !errorGuardado;
}

// Apix aparece un momento con una frase (al completar series, récords, fin del descanso…)
let tApix = null, fraseN = 0;
const FRASES_SERIE = ["¡Una menos! 💪", "¡Bien hecho!", "¡Buena serie!", "Así se hace.", "¡Sigue así!", "¡Eso es constancia!", "Respira y a por la siguiente.",
  "Una serie más cerca de tu objetivo.", "Ni una repetición regalada.", "Así se construye el cuerpo que quieres.",
  "Una menos. Las pesas ya te tienen miedo."];
function apixDice(humor, texto, ms, maximo) {
  if (!estado || estado.ajustes.mascota === false) return;
  const el = $("apixPop");
  if (!el) return;
  const partes = String(texto).split("|");          // "Frase principal|detalle opcional"
  el.innerHTML = apixSVG(humor, "pop") + '<p>' + esc(partes[0]) + (partes[1] ? '<span>' + esc(partes[1]) + '</span>' : "") + '</p>';
  el.className = "";
  el.hidden = false;
  void el.offsetWidth;                       // reinicia la animación si ya estaba en pantalla
  el.className = "entra humor-" + humor;
  clearTimeout(tApix);
  tApix = setTimeout(function () { el.hidden = true; }, tiempoMensaje(texto, ms, maximo));   // si lo tocas, se quita antes
}
function fraseSerie() { fraseN = (fraseN + 1) % FRASES_SERIE.length; return FRASES_SERIE[fraseN]; }

// Aviso breve que aparece abajo y se va solo. Sirve para confirmar que algo ha funcionado.
let tToast = null;
function toast(texto, tipo) {
  const t = $("toast");
  if (!t) return;
  t.textContent = texto;
  t.className = tipo || "";
  t.hidden = false;
  clearTimeout(tToast);
  tToast = setTimeout(function () { t.hidden = true; }, 2600);
}

// Compartir con otras apps del móvil (WhatsApp, Instagram…). Si no se puede, copia el texto.
function compartirTexto(titulo, texto, url) {
  titulo = tr(titulo); texto = tr(texto);
  const completo = texto + (url ? "\n" + url : "");
  if (navigator.share) {
    navigator.share({ title: titulo, text: texto, url: url || undefined }).then(function () { toast("✓ Enviado", "ok"); }).catch(function (e) {
      if (e && e.name === "AbortError") return;           // el usuario cerró el menú: no es un error
      copiarTexto(completo);
    });
  } else copiarTexto(completo);
}
function copiarTexto(texto) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(function () { toast("✓ Copiado. Pégalo en WhatsApp o donde quieras.", "ok"); }, function () { hojaCopiar(texto); });
  } else hojaCopiar(texto);
}
function hojaCopiar(texto) {
  abrirHoja(cabeceraHoja("Copia este texto", "Compartir") + '<textarea id="textoCopiar" readonly style="min-height:120px">' + esc(texto) + '</textarea><p class="muted small">Mantén pulsado el texto para copiarlo y pégalo en WhatsApp.</p>');
  const ta = $("textoCopiar"); if (ta) { ta.focus(); ta.select(); }
}

function mensaje(titulo, texto) {
  abrirHoja(cabeceraHoja(esc(titulo), "") + '<div class="stack"><p>' + esc(texto) + '</p><button class="btn" data-act="cerrar-hoja">Entendido</button></div>');
}

// =====================================================
// TUTORIAL DE BIENVENIDA: Apix enseña la app en 6 pasos la primera vez
// =====================================================
const PASOS_TUTORIAL = [
  { tab: "inicio", humor: "contento", titulo: "¡Hola! Soy Apix 👋", texto: "Estaré aquí para que cumplas tus objetivos. Te enseño la app en 30 segundos." },
  { tab: "inicio", humor: "anima", titulo: "Tu entreno de hoy", texto: "En Inicio ves qué te toca hoy. Pulsa «Empezar» y la app te guía ejercicio a ejercicio." },
  { tab: "entrenar", humor: "anima", titulo: "Apunta cada serie", texto: "Escribe los kg y las repeticiones y pulsa ✓. El descanso empieza solo y te aviso cuando acabe." },
  { tab: "rangos", humor: "contento", titulo: "Sube de rango", texto: "Cada músculo tiene su rango, de Hierro a Apex. Entrena equilibrado para subir tu rango global." },
  { tab: "progreso", humor: "contento", titulo: "Mira cómo mejoras", texto: "Aquí tienes tus récords, tus entrenos por semanas y las gráficas de cada ejercicio." },
  { tab: "social", humor: "anima", titulo: "Entrena con amigos", texto: "Si quieres, añade amigos, mira sus entrenos y reaccionad con 💪🔥. ¡A por ello!" }
];
let pasoTutorial = -1;

function mostrarTutorial(paso) {
  pasoTutorial = paso;
  const p = PASOS_TUTORIAL[paso];
  tab = p.tab; pintar(); window.scrollTo(0, 0);
  // Resaltar la pestaña de abajo de la que habla este paso
  for (const b of document.querySelectorAll("nav.tabs button")) b.classList.toggle("tuto-on", b.dataset.tab === p.tab);
  $("tutoApix").innerHTML = apixSVG(p.humor);
  $("tutoPaso").textContent = "Paso " + (paso + 1) + " de " + PASOS_TUTORIAL.length;
  $("tutoTitulo").textContent = p.titulo;
  $("tutoTexto").textContent = p.texto;
  $("tutoBoton").textContent = paso === PASOS_TUTORIAL.length - 1 ? "¡Vamos!" : "Siguiente";
  $("tutorial").hidden = false;
}

function cerrarTutorial() {
  pasoTutorial = -1;
  $("tutorial").hidden = true;
  for (const b of document.querySelectorAll("nav.tabs button")) b.classList.remove("tuto-on");
  estado.ajustes.tutorialVisto = true;
  guardar(); tab = "inicio"; pintar();
}

function pintar() {
  aplicarTema();
  avisoGuardado();
  pantallaEncendida();
  if (!estado) { pintarBienvenida(); return; }
  $("tabs").hidden = false;
  for (const b of document.querySelectorAll("nav.tabs button")) b.classList.toggle("on", b.dataset.tab === tab);
  // Medio segundo después de abrir Inicio, enseña UNA cosa pendiente (en este orden):
  // una llama nueva, la pregunta de Apix o las novedades de la app
  if (tab === "inicio") {
    pintarInicio();
    setTimeout(function () {
      if (!estado) return;
      if (revisarLlamaNueva()) return;
      if (presentarMotivacion()) return;
      revisarNovedades();
    }, 500);
  }
  if (tab === "entrenar") pintarEntrenar();
  if (tab === "rangos") pintarRangos();
  if (tab === "progreso") pintarProgreso();
  if (tab === "social") pintarSocial();
}

function irA(nuevo) {
  const cambia = nuevo !== tab;
  if (nuevo === "social" && cambia) vistaSocial = "feed";        // Social siempre se abre en el feed
  if (nuevo !== "entrenar" && pasoGuia >= 0) ocultarGuia();   // la guía de series solo tiene sentido en Entrenar
  tab = nuevo; confirmar = ""; window.scrollTo(0, 0); pintar();
  if (cambia) entradaSuave();
}

// Al cambiar de pestaña, el contenido entra con un fundido corto y las cifras grandes cuentan desde 0
function entradaSuave() {
  if (animacionesPausadas()) return;
  const app = $("app");
  app.classList.remove("entra-tab"); void app.offsetWidth; app.classList.add("entra-tab");
  contarNumeros(app);
}
function animacionesPausadas() {
  return !!(estado && estado.ajustes.animaciones === false) || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
// Hace que los números grandes suban desde 0 hasta su valor en medio segundo.
// Solo toca números sencillos (como 24, +7,5 o 74): los demás se dejan tal cual.
function contarNumeros(zona) {
  const lista = zona.querySelectorAll(".big-num, .cifra b, .anillo-num b");
  for (const el of lista) {
    if (el.children.length) continue;
    const texto = el.textContent.trim();
    const m = texto.match(/^([+−-]?)(\d{1,4})(?:([.,])(\d))?$/);
    if (!m) continue;
    const fin = parseFloat(m[2] + "." + (m[4] || "0"));
    if (!(fin > 0)) continue;
    const empieza = performance.now(), dura = 550;
    (function paso(ahora) {
      if (!el.isConnected) return;
      const t = Math.max(0, Math.min(1, (ahora - empieza) / dura));   // entre 0 y 1: el primer fotograma puede llegar "antes" y daría negativos
      const v = fin * (1 - Math.pow(1 - t, 3));                 // frena al final
      el.textContent = t >= 1 ? texto : m[1] + (m[4] ? v.toFixed(1).replace(".", m[3]) : String(Math.round(v)));
      if (t < 1) requestAnimationFrame(paso);
    })(empieza);
  }
}

// Para los botones de "pulsa otra vez": el primer toque solo avisa
function pideConfirmar(clave, repintar) {
  if (confirmar === clave) { confirmar = ""; return true; }
  confirmar = clave; repintar(); return false;
}

function textoSesion(s) {
  if (!s.ejercicios.length) return "Hizo " + totalCardio(s).min + " min de cardio";
  return "Completó " + s.diaNombre + " · " + s.seriesEfectivas + " " + plural(s.seriesEfectivas, "serie efectiva", "series efectivas") + (s.prs.length ? " · " + s.prs.length + " " + plural(s.prs.length, "récord", "récords") : "");
}

// ---------- Avisos locales (recordatorios) ----------
function permisoAvisos() {
  if (typeof Notification === "undefined") return "no";
  return Notification.permission;          // "default", "granted" o "denied"
}
function mostrarAviso(titulo, texto) {
  if (permisoAvisos() !== "granted") return false;
  titulo = tr(titulo); texto = tr(texto);          // los avisos no pasan por la pantalla: se traducen aquí
  const op = { body: texto, icon: "iconos/icono-192.png", badge: "iconos/aviso-96.png", tag: "apix-recordatorio" };
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready.then(function (reg) { reg.showNotification(titulo, op); });
  } else {
    try { new Notification(titulo, op); } catch (e) { return false; }
  }
  return true;
}
// Se llama al abrir la app, al volver a ella y cada 5 minutos mientras está abierta
function comprobarRecordatorios() {
  if (!estado || !estado.perfil || estado.modo === "demo") return;
  if (pushActivo()) return;                         // ya llegan por push (aunque la app esté cerrada)
  const aviso = recordatorioPendiente(new Date());
  if (!aviso) return;
  if (mostrarAviso(aviso.titulo, aviso.texto)) { estado.ajustes.notif.ultimoAviso = hoy(); guardar(); }
}

// ---------- Instalar la app (PWA) ----------
// Texto y botón de la tarjeta "Instalar en el móvil" de Ajustes
function textoInstalar() {
  if (appInstalada()) return '<p class="small">✓ Ya estás usando Apix Gym como app instalada.</p>';
  if (avisoInstalar) return '<button class="btn" data-act="instalar-app">Instalar Apix Gym</button><p class="muted small">Tendrás su icono en el móvil y funcionará sin internet.</p>';
  return '<p class="muted small">En Android (Chrome): menú ⋮ → «Instalar aplicación». En iPhone (Safari): botón Compartir → «Añadir a pantalla de inicio».</p>';
}
function appInstalada() {
  return window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
}
