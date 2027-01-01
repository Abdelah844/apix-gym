// Pruebas de la cuenta en la nube con un servidor falso: nada sale a internet.
// Las llama test/correr.js al final.
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = path.join(__dirname, "..");
const ARCHIVOS = ["idiomas-en.js", "traductor.js", "datos.js", "logica.js", "importar.js", "cardio.js", "estiramientos.js", "academia.js", "mascota.js", "cuerpo.js", "sonidos.js", "captcha.js", "nube.js", "pruebas.js"];

// Un móvil nuevo, con su memoria (que se puede llenar) y su servidor falso
function movil() {
  const memoria = { datos: {}, tope: Infinity };
  const largo = function () { let n = 0; for (const k in memoria.datos) n += k.length + memoria.datos[k].length; return n; };
  const almacen = {
    getItem: function (k) { return k in memoria.datos ? memoria.datos[k] : null; },
    setItem: function (k, v) {
      v = String(v);
      if (largo() - (k in memoria.datos ? k.length + memoria.datos[k].length : 0) + k.length + v.length > memoria.tope) throw new Error("QuotaExceededError");
      memoria.datos[k] = v;
    },
    removeItem: function (k) { delete memoria.datos[k]; }
  };
  const servidor = { peticiones: [], responder: function () { return [200, null]; } };
  const c = { console: console, localStorage: almacen, Math: Math, Date: Date, JSON: JSON, btoa: btoa, atob: atob, AbortController: AbortController,
    setTimeout: function (f, ms) { const t = setTimeout(f, ms >= 20000 ? 60 : ms); t.unref && ms < 20000 && ms > 1000 && t.unref(); return t; },      // los 20 y 60 segundos de espera, en corto
    clearTimeout: clearTimeout, TextEncoder: TextEncoder, TextDecoder: TextDecoder,
    fetch: async function (url, op) {
      const pet = { metodo: op.method, ruta: url.replace(/^https:\/\/[^/]+/, ""), cuerpo: op.body ? JSON.parse(op.body) : null, token: op.headers.Authorization || "" };
      servidor.peticiones.push(pet);
      const r = await servidor.responder(pet);
      return { ok: r[0] < 400, status: r[0], text: function () {
        if (r[2] !== "colgada") return Promise.resolve(r[1] === null ? "" : JSON.stringify(r[1]));
        return new Promise(function (ok, mal) { op.signal.addEventListener("abort", function () { mal(new Error("cortada")); }); });      // las cabeceras llegan y el resto no
      } };
    } };
  vm.createContext(c);
  for (const a of ARCHIVOS) vm.runInContext(fs.readFileSync(path.join(raiz, a), "utf8"), c, { filename: a });
  const js = function (t) { return vm.runInContext(t, c); };
  js("estadoPrueba(); estado.modo = 'real'; nube = { email: 'ana@x.es', id: 'ana', token: 't-ana', refresco: 'r-ana', expira: Date.now() + 3600000, ultimaSync: '', pendiente: true, ultimoError: '' }; guardarNube();");
  return { js: js, servidor: servidor, memoria: memoria, largo: largo };
}
const esperar = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
const conTope = function (p, ms) { return Promise.race([p, esperar(ms).then(function () { return "COLGADA"; })]); };

module.exports = async function (comprobar) {
  console.log("\nNube (servidor falso)");
  let m = movil(), r;

  m.servidor.responder = function () { return [200, [], "colgada"]; };
  r = await conTope(m.js("sincronizarNube()"), 1500);
  comprobar("Si la respuesta se queda a medias, se corta y no bloquea las siguientes", r !== "COLGADA" && !r.ok && m.js("nubeOcupada") === false, JSON.stringify(r));

  m = movil(); m.js("nube = null");
  m.servidor.responder = function () { return [500, { msg: "Error sending confirmation email" }]; };
  r = await m.js("crearCuentaNube('a@x.es', '12345678', 'ana')");
  comprobar("Si falla el envío del correo no dice que el usuario está cogido", !r.ok && r.msg.indexOf("cogido") < 0 && r.msg.indexOf("correo") >= 0, r.msg);
  m.servidor.responder = function () { return [500, { msg: "Database error saving new user" }]; };
  r = await m.js("crearCuentaNube('a@x.es', '12345678', 'ana')");
  comprobar("Si el usuario está cogido, lo dice", !r.ok && r.msg.indexOf("cogido") > 0, r.msg);
  m.servidor.responder = function () { return [200, { id: "x", email: "a@x.es", identities: [] }]; };
  r = await m.js("crearCuentaNube('a@x.es', '12345678', 'ana')");
  comprobar("Si el correo ya tiene cuenta lo dice, y no espera un código que no llega", !r.ok && /Ya existe una cuenta/.test(r.msg), JSON.stringify(r));
  m.servidor.responder = function () { return [200, { id: "x", email: "a@x.es", identities: [{ id: "1" }] }]; };
  r = await m.js("crearCuentaNube('a@x.es', '12345678', 'ana')");
  comprobar("Una cuenta nueva de verdad pide el código", r.ok && r.confirmar, JSON.stringify(r));

  // Comprobación contra robots (Cloudflare Turnstile)
  const mandado = function (x) { const p = x.servidor.peticiones[x.servidor.peticiones.length - 1]; return p && p.cuerpo.gotrue_meta_security ? p.cuerpo.gotrue_meta_security.captcha_token : "nada"; };
  const LLAMADAS = { "crear cuenta": "crearCuentaNube('a@x.es', '12345678', 'ana')", "iniciar sesión": "entrarNube('a@x.es', '12345678')", "recuperar contraseña": "olvidoNube('a@x.es')", "reenviar código": "reenviarNube('a@x.es')" };
  m = movil(); m.js("nube = null"); m.servidor.responder = function () { return [400, { error_code: "captcha_failed", msg: "captcha protection: request disallowed" }]; };
  let apagado = "", encendido = "", sinPrueba = "", cancelado = "", texto = "";
  m.js("CLAVE_CAPTCHA = ''"); for (const k in LLAMADAS) { await m.js(LLAMADAS[k]); if (mandado(m) !== "nada") apagado += k + " "; }
  m.js("CLAVE_CAPTCHA = '0xPRUEBA'; var nPrueba = 0; pedirCaptcha = async function () { return { token: 'tok' + (++nPrueba) }; }");
  let i = 0; for (const k in LLAMADAS) { r = await m.js(LLAMADAS[k]); i++; if (mandado(m) !== "tok" + i) encendido += k + " "; if (!/robot/.test(r.msg)) texto += k + ": " + r.msg + " "; }
  comprobar("Con la comprobación contra robots apagada no cambia nada", apagado === "", apagado);
  comprobar("Encendida, las 4 acciones de la cuenta mandan su prueba (una nueva cada vez)", encendido === "", encendido);
  comprobar("Si el servidor no acepta la prueba, se explica", texto === "", texto);
  m.js("pedirCaptcha = async function () { return { error: true }; }"); for (const k in LLAMADAS) { const n = m.servidor.peticiones.length; await m.js(LLAMADAS[k]); if (m.servidor.peticiones.length !== n + 1 || mandado(m) !== "nada") sinPrueba += k + " "; }
  comprobar("Si la comprobación no carga, decide el servidor (no se bloquea la entrada)", sinPrueba === "", sinPrueba);
  m.js("pedirCaptcha = async function () { return { cancelado: true }; }"); for (const k in LLAMADAS) { const n = m.servidor.peticiones.length; r = await m.js(LLAMADAS[k]); if (m.servidor.peticiones.length !== n || r.ok) cancelado += k + " "; }
  comprobar("Si cierras la ventana durante la comprobación, no se manda nada", cancelado === "", cancelado);
  m.js("nube = { email: 'a', id: 'ana', token: 't', refresco: 'r', expira: 0, pendiente: false }; pedirCaptcha = async function () { throw new Error('no toca'); }");
  await m.js("tokenAlDia()"); comprobar("Renovar la sesión no pide la comprobación", mandado(m) === "nada", "");

  // Cerrar sesión (o cambiar de cuenta) mientras el servidor contesta
  m = movil(); m.js("nube.expira = 0");
  m.servidor.responder = async function () { m.js("nube = null; guardarNube()"); return [200, { access_token: "nuevo", refresh_token: "r2", expires_in: 3600, user: { id: "ana", email: "ana@x.es" } }]; };
  r = await m.js("tokenAlDia()").catch(function (e) { return e.message; });
  comprobar("Salir mientras se renueva la sesión: sigue fuera", r === false && m.js("nube") === null, r + " / " + JSON.stringify(m.js("nube")));
  for (const cual of ["null", "{ email: 'leo@x.es', id: 'leo', token: 't-leo', refresco: 'r', expira: Date.now() + 3600000, ultimaSync: '', pendiente: false, ultimoError: '' }"]) {
    m = movil();
    m.servidor.responder = async function (p) { if (p.metodo === "POST" && p.ruta.indexOf("copias") > 0) { m.js("nube = " + cual + "; guardarNube()"); return [201, [{ actualizado: "2026-01-01" }]]; } return [200, []]; };
    r = await m.js("sincronizarNube()").catch(function (e) { return e.message; });
    comprobar(cual === "null" ? "Salir mientras se sube la copia no da error" : "Cambiar de cuenta mientras se sube la copia no mezcla las dos", typeof r === "object" && !r.ok && (cual === "null" ? m.js("nube") === null : m.js("nube.ultimaSync") === ""), JSON.stringify(r) + JSON.stringify(m.js("nube")));
  }
  m = movil();
  m.servidor.responder = async function (p) { if (p.metodo === "GET") { m.js("nube = { email: 'leo@x.es', id: 'leo', token: 't-leo', refresco: 'r', expira: Date.now() + 3600000, ultimaSync: '', pendiente: false, ultimoError: '' }"); return [200, [{ datos: JSON.parse(m.js("JSON.stringify(estado)")), version: 1, actualizado: "2026-01-01" }]]; } return [201, []]; };
  r = await m.js("sincronizarNube()").catch(function (e) { return e.message; });
  comprobar("Los datos de la cuenta anterior no se usan en la nueva", typeof r === "object" && !r.ok && m.js("nube.ultimaSync") === "", JSON.stringify(r).slice(0, 200));

  m = movil(); m.js("nube.expira = 0");
  m.servidor.responder = function (p) {
    if (p.ruta.indexOf("refresh_token") > 0) return [200, { access_token: "fresco", refresh_token: "r2", expires_in: 3600, user: { id: "ana", email: "ana@x.es" } }];
    return p.token === "Bearer fresco" ? [201, [{ actualizado: "2026-01-01" }]] : [401, { message: "JWT expired" }];
  };
  r = await m.js("subirCopiaNube()");
  comprobar("Al elegir qué datos usar se renueva antes la sesión caducada", r.ok, r.msg);

  m = movil();
  for (const h of ["#access_token=abc%&type=signup", "#error=%E0%A4%A"]) {
    try { r = m.js("leerVueltaCorreo(" + JSON.stringify(h) + ")"); } catch (e) { r = "ERROR " + e.message; }
    comprobar("Un enlace del correo mal copiado no rompe la app (" + h.slice(0, 7) + "…)", typeof r !== "string", r);
  }

  // Lo que denuncias no vuelve a salir al recargar
  m = movil(); m.js("nube.id = 'ana'");
  m.servidor.responder = function (p) {
    if (p.ruta.indexOf("publicaciones") > 0) return [200, ["p1", "p2"].map(function (i) { return { id: i, autor: "leo", tipo: "entreno", texto: i, creado: "2026-01-01T10:00:00Z", me_gusta: [] }; })];
    return [200, []];
  };
  await m.js("cargarSocialNube()"); m.js("ocultarPost('p1'); guardar(); cargar()"); await m.js("cargarSocialNube()");
  comprobar("Una publicación denunciada sigue oculta al recargar", m.js("socialNube.posts.map(function (x) { return x.id; }).join()") === "p2" && (await m.js("cargarPostsDe('leo')")).length === 1, m.js("socialNube.posts.length"));

  // Un «amigo» podría mandar datos inventados (a mano, sin la app): no pueden romper la pantalla de Social
  m = movil();
  const X = '<img src=x onerror=1>';
  const perfilMalo = { usuario: "leo", nombre_usuario: null, rango: 99, puntos: X, racha: X, entrenos: -4, marcas: [null, { n: X, p: X, r: X }, 5, { n: "Press", p: 60, r: 8 }], apix: 77, bio: 5, color: X, icono: X, foto: X };
  const detalles = [null, { n: 5, e: "x" }, { n: null, e: null, p: null, c: null }, { n: X, d: X, v: X, p: [X, {}], e: [{ i: X, s: [[X, X], null, 5] }, null, 7, { i: "press-banca", s: [[60, 8], [70]] }], c: [[X, X, X], null] }, [], "hola", 7, { e: [{ i: "press-banca", s: "no" }] }];
  m.servidor.responder = function (p) {
    if (p.ruta.indexOf("amistades") > 0) return [200, [{ de: "leo", a: "ana", aceptada: true }]];
    if (p.ruta.indexOf("perfiles") > 0) return [200, [perfilMalo]];
    if (p.ruta.indexOf("publicaciones") > 0) return [200, detalles.map(function (d, i) { return { id: "p" + i, autor: "leo", tipo: X, texto: null, creado: "mal", detalle: d, me_gusta: null }; })];
    return [200, []];
  };
  r = await m.js("cargarSocialNube()").then(function () { return ""; }, function (e) { return e.message; });
  const am = m.js("JSON.parse(JSON.stringify(socialNube.amigos))")[0], pf = am && am.perfil, ps = m.js("JSON.parse(JSON.stringify(socialNube.posts))");
  comprobar("Un perfil con datos inventados se limpia", r === "" && pf && pf.rango === null && pf.puntos === 0 && pf.racha === 0 && pf.entrenos === 0 && pf.apix === 0 && pf.bio === "" && pf.color === "" && pf.icono === "" && pf.foto === "" && JSON.stringify(pf.marcas) === '[{"n":"Press","p":60,"r":8}]', r + JSON.stringify(pf));
  comprobar("Un entreno con datos inventados se limpia", ps.length === 8 && ps.every(function (x) {
    const d = x.detalle; return typeof x.texto === "string" && /^\d{4}-\d\d-\d\d$/.test(x.fecha) && (d === null || (typeof d.n === "string" && Number.isFinite(d.d) && Number.isFinite(d.v) && Array.isArray(d.p) && Array.isArray(d.c) &&
      d.e.every(function (e) { return /^[a-z0-9-]+$/.test(e.i) && e.s.length && e.s.every(function (s) { return s.length === 2 && Number.isFinite(s[0]) && Number.isFinite(s[1]); }); })));
  }) && ps.some(function (x) { return x.detalle && x.detalle.e.length === 1 && x.detalle.e[0].s.length === 1; }), JSON.stringify(ps).slice(0, 500));

  // Bloquear: deja de ser tu amigo, no ves nada suyo y sus solicitudes no te llegan
  m = movil();
  let borradas = 0, amistad = { de: "leo", a: "ana", aceptada: true };
  m.servidor.responder = function (p) {
    if (p.ruta.indexOf("amistades") > 0) { if (p.metodo === "DELETE") { borradas++; return [204, null]; } return [200, [amistad]]; }
    if (p.ruta.indexOf("perfiles") > 0) return [200, [{ usuario: "leo", nombre_usuario: "leo.dos", marcas: [] }]];
    if (p.ruta.indexOf("publicaciones") > 0) return [200, [{ id: "p1", autor: "leo", tipo: "entreno", texto: "x", creado: "2026-01-01T10:00:00Z", me_gusta: [] }]];
    return [201, null];
  };
  await m.js("cargarSocialNube()"); r = await m.js("bloquearNube('leo', 'leo.dos')");
  amistad = { de: "leo", a: "ana", aceptada: false }; m.js("guardar(); cargar()"); await m.js("cargarSocialNube()");
  comprobar("Al bloquear a alguien se quita la amistad y no llegan sus solicitudes ni sus entrenos", r.ok && borradas === 1 && m.js("socialNube.amigos.length + socialNube.recibidas.length + socialNube.posts.length") === 0, JSON.stringify(r) + borradas);
  r = await m.js("solicitarAmistadNube('leo.dos')");
  comprobar("No se puede pedir amistad a alguien que tienes bloqueado", !r.ok && /bloqueado/.test(r.msg), r.msg);
  m.js("desbloquearNube('leo')"); await m.js("cargarSocialNube()");
  comprobar("Al desbloquear vuelven a llegar sus solicitudes", m.js("socialNube.recibidas.length") === 1, "");
  m.servidor.peticiones.length = 0; r = await m.js("denunciarUsuarioNube('leo', 'leo.dos', 'Spam')");
  const den = m.servidor.peticiones.find(function (p) { return p.ruta.indexOf("denuncias") > 0; });
  comprobar("Denunciar a un usuario guarda quién es y el motivo", r.ok && den && !den.cuerpo.publicacion && /leo\.dos/.test(den.cuerpo.motivo) && /Spam/.test(den.cuerpo.motivo), JSON.stringify(den));

  // Memoria del móvil llena
  m = movil(); m.js("nubeCambio = (function (f) { return function () { avisosNube++; f(); }; })(nubeCambio); var avisosNube = 0; guardar(); guardarRescate(estado, 'semanal')");
  m.memoria.tope = m.largo() + 50;
  m.js("avisosNube = 0; estado.perfil.nombre = 'N'.repeat(400)");
  r = m.js("guardar()");
  comprobar("Con la memoria llena quita las copias de más y guarda igual", r === true && m.memoria.datos["apexgym-v1"].indexOf("NNNN") > 0, "devuelve " + r);
  comprobar("Con la memoria llena la nube se entera del cambio", m.js("avisosNube") === 1, m.js("avisosNube"));
  m.memoria.tope = 100; m.js("avisosNube = 0; estado.perfil.nombre = 'otro'");
  const antes = m.memoria.datos["apexgym-v1"];
  m.js("guardar()");
  comprobar("Si no cabe de ninguna forma, avisa, conserva lo anterior y lo manda a la nube", m.js("errorGuardado") === true && m.memoria.datos["apexgym-v1"] === antes && m.js("avisosNube") === 1, m.js("errorGuardado") + " " + m.js("avisosNube"));
};
