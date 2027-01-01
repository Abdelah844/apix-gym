// Ejecuta las pruebas de Apix Gym sin navegador.
// Uso (desde la carpeta del proyecto):  node test/correr.js
// Devuelve código de salida 1 si alguna prueba falla (útil para integración continua).

const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Almacenamiento falso que se comporta como localStorage
class AlmacenFalso {
  constructor() { this._datos = {}; }
  getItem(k) { return Object.prototype.hasOwnProperty.call(this._datos, k) ? this._datos[k] : null; }
  setItem(k, v) { this._datos[k] = String(v); }
  removeItem(k) { delete this._datos[k]; }
}

const contexto = { console: console, localStorage: new AlmacenFalso(), Math: Math, Date: Date, JSON: JSON, btoa: btoa, atob: atob,
  CompressionStream: CompressionStream, DecompressionStream: DecompressionStream, Blob: Blob, Response: Response, TextEncoder: TextEncoder, TextDecoder: TextDecoder };   // btoa/atob: como en el navegador
vm.createContext(contexto);
// En Navidad y Año Nuevo Apix dice su frase de fiesta y no reacciona a nada más: esos días las pruebas usan el 22 de diciembre
const mesDia = new Date().toLocaleDateString("sv").slice(5);
const atras = { "12-24": 2, "12-25": 3, "12-31": 9, "01-01": 10 }[mesDia] || 0;
if (atras) vm.runInContext("(function (D, ms) { Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() - ms); } static now() { return D.now() - ms; } }; })(Date, " + atras * 86400000 + ")", contexto);

const raiz = path.join(__dirname, "..");
for (const archivo of ["idiomas-en.js", "idiomas-fr.js", "idiomas-ary.js", "traductor.js", "datos.js", "logica.js", "importar.js", "cardio.js", "estiramientos.js", "academia.js", "mascota.js", "cuerpo.js", "sonidos.js", "captcha.js", "nube.js", "pruebas.js"]) {
  vm.runInContext(fs.readFileSync(path.join(raiz, archivo), "utf8"), contexto, { filename: archivo });
}

const inicio = Date.now();
const resultados = vm.runInContext("ejecutarPruebas()", contexto);
let fallos = 0, grupo = "";
for (const r of resultados) {
  if (r.grupo !== grupo) { grupo = r.grupo; console.log("\n" + grupo); }
  console.log((r.ok ? "  ✓ " : "  ✗ ") + r.nombre + (r.ok ? "" : "\n      → " + r.detalle));
  if (!r.ok) fallos++;
}
// Comprobación que solo se puede hacer con acceso a disco: cada foto declarada existe
const faltan = vm.runInContext("Object.keys(FOTOS).map(fotosDe)", contexto).flat().filter(function (f) { return !fs.existsSync(path.join(raiz, f)); });
console.log("\nFotos");
console.log((faltan.length ? "  ✗ " : "  ✓ ") + "Todas las fotos declaradas existen en la carpeta fotos/" + (faltan.length ? "\n      → faltan " + faltan.length + ", p. ej. " + faltan[0] : ""));
if (faltan.length) fallos++;
resultados.push({ ok: !faltan.length });

// Las sombras de los cuerpos (hombre y mujer, por delante y por detrás) también existen
const sombras = vm.runInContext("typeof imagenesCuerpo === 'function' ? imagenesCuerpo('hombre').concat(imagenesCuerpo('mujer')) : []", contexto);
const sinSombra = sombras.filter(function (f) { return !fs.existsSync(path.join(raiz, f)); });
const sombrasBien = sombras.length === 4 && sinSombra.length === 0;
console.log((sombrasBien ? "  ✓ " : "  ✗ ") + "Existen las 4 imágenes de los cuerpos" + (sombrasBien ? "" : "\n      → faltan: " + (sinSombra.join(", ") || "todas")));
if (!sombrasBien) fallos++;
resultados.push({ ok: sombrasBien });

// App instalable (PWA): el manifest es correcto y todo lo que guarda sw.js existe
console.log("\nApp instalable");
function comprobar(nombre, ok, detalle) {
  console.log((ok ? "  ✓ " : "  ✗ ") + nombre + (ok ? "" : "\n      → " + detalle));
  if (!ok) fallos++;
  resultados.push({ ok: ok });
}
let manifest = null;
try { manifest = JSON.parse(fs.readFileSync(path.join(raiz, "manifest.json"), "utf8")); } catch (e) { /* se informa abajo */ }
comprobar("manifest.json se puede leer", manifest !== null, "el archivo falta o no es JSON válido");
if (manifest) {
  const tamanos = manifest.icons.map(function (i) { return i.sizes; });
  comprobar("El manifest tiene nombre, inicio y modo app", !!(manifest.name && manifest.start_url && manifest.display === "standalone"), "faltan name, start_url o display");
  comprobar("Hay iconos de 192 y 512 px (y uno maskable) y existen", tamanos.includes("192x192") && tamanos.includes("512x512") && manifest.icons.some(function (i) { return i.purpose === "maskable"; }) && manifest.icons.every(function (i) { return fs.existsSync(path.join(raiz, i.src)); }), "revisa la lista icons");
}
const sw = fs.readFileSync(path.join(raiz, "sw.js"), "utf8");
const lista = JSON.parse(sw.match(/const ARCHIVOS = (\[[\s\S]*?\]);/)[1].replace(/\s+/g, " "));
const noExisten = lista.filter(function (f) { return f !== "./" && !fs.existsSync(path.join(raiz, f)); });
comprobar("Todos los archivos que guarda sw.js existen", noExisten.length === 0, "faltan: " + noExisten.join(", "));
// Las imágenes van en la caché de fotos, que no se borra al actualizar (si no, habría que descargarlas en cada versión)
const patronFotos = new RegExp(sw.match(/const esImagen = \/(.+)\/\.test/)[1]);
comprobar("sw.js guarda como fotos las de ejercicios y las de los cuerpos", ["fotos/press-banca-inicio.jpg"].concat(sombras).every(function (f) { return patronFotos.test("/" + f); }), "añade el tipo de archivo a esImagen");
let scripts = (fs.readFileSync(path.join(raiz, "index.html"), "utf8").match(/src="([^"]+\.js)"/g) || []).map(function (t) { return "./" + t.slice(5, -1); });
// El archivo de idioma se elige al cargar (document.write): no va en ARCHIVOS, pero los 3 tienen que existir
scripts = scripts.filter(function (f) { return f.indexOf("'") < 0; });
// Todos los scripts de index.html comparten las mismas variables globales: si dos archivos declaran
// la misma con let/const, la app no arranca. Se juntan todos y se comprueba que se pueden compilar.
(function () {
  let todo = "";
  for (const f of scripts) todo += fs.readFileSync(path.join(raiz, f), "utf8") + "\n;\n";
  let error = "";
  try { new vm.Script(todo); } catch (e) { error = e.message; }
  comprobar("Los scripts de la app no repiten nombres de variables globales", error === "", error);
})();
comprobar("Existen los archivos de los 3 idiomas", ["en", "fr", "ary"].every(function (c) { return fs.existsSync(path.join(raiz, "idiomas-" + c + ".js")); }), "falta algún idiomas-xx.js");
comprobar("sw.js guarda todos los scripts de index.html", scripts.every(function (f) { return lista.includes(f); }), "añade a ARCHIVOS: " + scripts.filter(function (f) { return !lista.includes(f); }).join(", "));

// Una ✕ suelta es muy estrecha: sin un ancho mínimo cuesta acertar con el dedo
const equis = fs.readFileSync(path.join(raiz, "app.js"), "utf8").match(/<button[^>]*>✕<\/button>/g) || [];
const css = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
comprobar("Todos los botones ✕ tienen al menos 44 px de ancho", equis.every(function (b) { return b.includes("cerrar-x"); }) && /\.cerrar-x \{[^}]*min-width: 48px/.test(css), "falta la clase cerrar-x");

comprobar("Los nombres largos de ejercicios no se salen de la ficha en móviles estrechos", /\.chip\[data-act="info-ej"\] \{[^}]*white-space: normal/.test(css), "falta permitir varias líneas");

// Apix dice «frase|detalle» en dos trozos y cada uno se traduce por separado: los dos tienen que estar en la lista
(function () {
  const mal = [];
  for (const c of ["en", "fr", "ary"]) {
    const t = fs.readFileSync(path.join(raiz, "idiomas-" + c + ".js"), "utf8");
    for (const m of t.matchAll(/^"((?:[^"\\]|\\.)*\|(?:[^"\\]|\\.)*)":/gm)) for (const p of m[1].split("|")) if (!/\{/.test(p) && /[a-zñ]{3}/i.test(p) && t.indexOf('\n"' + p + '":') < 0) mal.push(c + ": " + p);
  }
  comprobar("Las frases de Apix en dos partes están traducidas", !mal.length, mal.join(" / "));
})();

// Pruebas que necesitan esperar (async): se hacen al final
(async function () {
  // Las apps Apix comparten el espacio sin internet: al actualizarse, cada una borra solo lo suyo
  console.log("\nSin internet");
  const funciones = {}, borradas = [], version = sw.match(/const VERSION = "([^"]+)"/)[1], fotosAhora = sw.match(/const FOTOS_CACHE = "([^"]+)"/)[1];
  const guardadas = [version, fotosAhora, "apix-gym-1.0.0", "apex-gym-1.0.0", "apix-fotos-1", "apex-study-5.0.0", "apix-study-6.0.0", "apix-diet-1.0.0"];
  vm.runInNewContext(sw, { self: { addEventListener: function (n, f) { funciones[n] = f; }, clients: { claim: function () {} } },
    caches: { keys: async function () { return guardadas; }, delete: async function (n) { borradas.push(n); } } });
  let espera; funciones.activate({ waitUntil: function (p) { espera = p; } }); await espera;
  comprobar("Al actualizarse borra sus copias viejas y no toca las de Apix Study ni Apix Diet", borradas.join() === "apix-gym-1.0.0,apex-gym-1.0.0,apix-fotos-1", "ha borrado: " + borradas.join(", "));
  // Quien usa la app en francés tiene guardado ese idioma: la versión nueva también tiene que guardarlo al instalarse
  const almacenes = { "apix-gym-1.0.0": { "https://x/idiomas-fr.js": 1, "https://x/app.js": 1 }, "apex-study-5.0.0": { "https://x/otra/idiomas-en.js": 1 } }, fs2 = {};
  const abrir = function (n) { const a = almacenes[n] = almacenes[n] || {}; return { keys: async function () { return Object.keys(a).map(function (u) { return { url: u }; }); }, put: async function (u) { a[u.url || u] = 1; }, match: async function () { return undefined; } }; };
  const errorRed = { error: true };
  vm.runInNewContext(sw, { self: { addEventListener: function (n, f) { fs2[n] = f; }, skipWaiting: function () {}, location: { origin: "https://x" }, clients: {} }, URL: URL, setTimeout: setTimeout, clearTimeout: clearTimeout,
    Request: function (u) { this.url = u; }, Response: { error: function () { return errorRed; } },
    fetch: async function (r) { if (typeof r === "object" && r.sinRed) throw new Error("sin red"); return { ok: true, clone: function () { return this; } }; },
    caches: { open: async function (n) { return abrir(n); }, keys: async function () { return Object.keys(almacenes); }, match: async function (r) { return r === "./index.html" ? "portada" : undefined; } } });
  fs2.install({ waitUntil: function (p) { espera = p; } }); await espera;
  comprobar("Al actualizarse guarda también el idioma que usas (para abrir sin internet)", Object.keys(almacenes[version]).some(function (u) { return /idiomas-fr\.js$/.test(u); }) && !Object.keys(almacenes[version]).some(function (u) { return /idiomas-en/.test(u); }), Object.keys(almacenes[version]).join());
  const pedir = async function (url, modo) { let p; fs2.fetch({ request: { method: "GET", url: url, mode: modo, sinRed: true }, respondWith: function (x) { p = x; } }); return p; };
  comprobar("Sin internet, una página que no está guardada abre la portada, pero un archivo de código no recibe una página", (await pedir("https://x/otra.html", "navigate")) === "portada" && (await pedir("https://x/idiomas-en.js", "no-cors")) === errorRed, "revisa el final de fetch en sw.js");
  console.log("\nEnlaces");
  const r = await vm.runInContext(`(async function () {
    estadoPrueba();
    const rut = generarRutina({ objetivo: "masa", nivel: "intermedio", dias: 6, duracion: 75, tipo: "auto", prioridad: "", equipo: TODO_EQUIPO.slice(), evitar: "" });
    rut.nombre = "Rutina ñ «prueba»";
    const corto = await codigoRutinaCorto(rut);
    const a = rutinaDesdeCodigo(codigoRutina(rut)), b = await rutinaDesdeEnlace(corto), viejo = await rutinaDesdeEnlace(codigoRutina(rut));
    const mensaje = "Te paso mi rutina «" + rut.nombre + "». Ábrela en Apix Gym:\\nhttps://apixgym.pages.dev/#rutina=" + corto;
    return { cabe: mensaje.length < 1000, largo: mensaje.length, igual: !!b && JSON.stringify(a.rutina.dias) === JSON.stringify(b.rutina.dias) && b.rutina.nombre === rut.nombre,
      viejo: !!viejo && JSON.stringify(viejo.rutina.dias) === JSON.stringify(a.rutina.dias), roto: (await rutinaDesdeEnlace("zbasura!!")) === null };
  })()`, contexto);
  comprobar("El enlace de una rutina de 6 días cabe en un mensaje de Instagram (menos de 1.000 letras)", r.cabe, "ocupa " + r.largo);
  comprobar("La rutina del enlace corto se abre igual que la original", r.igual, "los días no coinciden");
  comprobar("Los enlaces antiguos (sin comprimir) se siguen abriendo", r.viejo, "no se abre el enlace viejo");
  comprobar("Un enlace corto roto no rompe la app", r.roto, "debería devolver null");
  await require("./nube.js")(comprobar);
  console.log("\n" + (resultados.length - fallos) + " de " + resultados.length + " pruebas superadas en " + (Date.now() - inicio) + " ms");
  process.exit(fallos ? 1 : 0);
})();
