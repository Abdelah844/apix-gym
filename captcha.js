// =====================================================
// COMPROBACIÓN CONTRA ROBOTS (Cloudflare Turnstile)
// Evita que un programa cree miles de cuentas o pruebe contraseñas sin parar.
// Casi nadie la ve: solo enseña una casilla si Cloudflare duda.
// La usan la app (nube.js) y la página borrar-cuenta.html.
//
// Está APAGADA mientras CLAVE_CAPTCHA esté vacía. Para encenderla, en este orden:
//   1. (hecho el 2 de enero de 2027) poner aquí la «clave del sitio» de Cloudflare (es pública, se puede ver) y publicar la app
//   2. esperar un par de días a que los móviles tengan esta versión
//   3. activar el CAPTCHA en Supabase con la clave secreta (esa nunca se escribe aquí)
// =====================================================
let CLAVE_CAPTCHA = "0x4AAAAAAHN91d3nlbS0_wkw";
const URL_CAPTCHA = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let cargandoCaptcha = null, cancelarCaptcha = null;

// Carga el programa de Cloudflare una sola vez, y solo cuando hace falta. Devuelve true si está listo
function cargarCaptcha() {
  if (typeof turnstile !== "undefined") return Promise.resolve(true);
  if (!cargandoCaptcha) {
    cargandoCaptcha = new Promise(function (ok) {
      const s = document.createElement("script");
      const fin = function (bien) { clearTimeout(reloj); if (!bien) { cargandoCaptcha = null; s.remove(); } ok(bien); };      // si falla, se puede volver a intentar
      const reloj = setTimeout(function () { fin(false); }, 10000);
      s.src = URL_CAPTCHA; s.async = true;
      s.onload = function () { fin(typeof turnstile !== "undefined"); };
      s.onerror = function () { fin(false); };
      document.head.appendChild(s);
    });
  }
  return cargandoCaptcha;
}

// Hace la comprobación dentro de «hueco». Cada prueba sirve una sola vez, así que se pide una nueva en cada intento.
// Devuelve { token }, { error: true } (no carga o no se puede) o { cancelado: true } (se ha cerrado la ventana)
async function pedirCaptcha(hueco, idioma, tema) {
  if (cancelarCaptcha) cancelarCaptcha();
  if (!hueco || !(await cargarCaptcha())) return { error: true };
  if (!hueco.isConnected) return { cancelado: true };
  return new Promise(function (ok) {
    let widget = null, acabado = false;
    const caja = document.createElement("div");
    hueco.textContent = ""; hueco.appendChild(caja);
    const fin = function (r) {
      if (acabado) return;
      acabado = true; cancelarCaptcha = null;
      clearTimeout(reloj); clearInterval(vigila);
      try { if (widget !== null) turnstile.remove(widget); } catch (e) { }
      caja.remove(); ok(r);
    };
    let reloj = setTimeout(function () { fin({ error: true }); }, 20000);
    const vigila = setInterval(function () { if (!hueco.isConnected || !hueco.offsetParent) fin({ cancelado: true }); }, 400);
    cancelarCaptcha = function () { fin({ cancelado: true }); };
    try {
      widget = turnstile.render(caja, {
        sitekey: CLAVE_CAPTCHA, appearance: "interaction-only", retry: "never",
        language: idioma === "ary" ? "ar" : idioma, theme: tema, size: hueco.clientWidth < 300 ? "compact" : "flexible",
        callback: function (t) { fin({ token: t }); },
        "error-callback": function () { fin({ error: true }); return true; },
        "unsupported-callback": function () { fin({ error: true }); },
        // Cloudflare pide marcar la casilla: se enseña y se da tiempo de sobra
        "before-interactive-callback": function () {
          clearTimeout(reloj); reloj = setTimeout(function () { fin({ error: true }); }, 180000);
          hueco.scrollIntoView({ block: "center" });
        }
      });
    } catch (e) { fin({ error: true }); }
  });
}
