// =====================================================
// APIX GYM · SERVICE WORKER
// Es un pequeño programa que el navegador ejecuta aparte de la página.
// Guarda una copia de la app en el móvil (la "caché") para que funcione SIN internet.
// Si cambias algún archivo, sube el número de VERSION para que los móviles descarguen la nueva.
// =====================================================

const VERSION = "apix-gym-2.54.208";

// Archivos que se guardan nada más instalar la app
const ARCHIVOS = [
  "./", "./index.html", "./manifest.json", "./privacidad.html", "./borrar-cuenta.html",
  "./traductor.js", "./cargar-idioma.js", "./datos.js", "./logica.js", "./importar.js", "./cardio.js", "./estiramientos.js", "./academia.js", "./mascota.js", "./cuerpo.js", "./imagen.js", "./fotos.js", "./sonidos.js", "./captcha.js", "./app.js", "./nube.js", "./eventos.js",
  "./iconos/icono-192.png", "./iconos/icono-512.png", "./iconos/aviso-96.png",
  "./manrope.woff", "./chakra-petch-medium.woff", "./chakra-petch-semibold.woff", "./chakra-petch-bold.woff"
];

// 1. Instalar: descarga los archivos básicos SIEMPRE del servidor ("reload"),
//    nunca de la memoria del navegador, para no guardar una versión vieja.
self.addEventListener("install", function (evento) {
  evento.waitUntil(Promise.all([caches.open(VERSION), idiomasGuardados()]).then(function (x) {
    const cache = x[0];
    return Promise.all(ARCHIVOS.concat(x[1]).map(function (url) {
      return fetch(new Request(url, { cache: "reload" })).then(function (r) {
        if (!r.ok) throw new Error("No se ha podido descargar " + url);
        return cache.put(url, sinRedireccion(r));
      });
    }));
  }));
  self.skipWaiting();
});

// Si la versión anterior tenía guardado un idioma (inglés, francés…), la nueva también lo guarda.
// Si no, al abrir la app sin internet después de actualizarse saldría en español.
function idiomasGuardados() {
  return caches.keys().then(function (nombres) {
    const mias = nombres.filter(function (n) { return n.indexOf("apix-gym-") === 0; });
    return Promise.all(mias.map(function (n) { return caches.open(n).then(function (c) { return c.keys(); }); }));
  }).then(function (listas) {
    const idiomas = [];
    for (const lista of listas) for (const p of lista) {
      const m = p.url.match(/\/(idiomas-[a-z]+\.js)/);
      if (m && idiomas.indexOf("./" + m[1]) < 0) idiomas.push("./" + m[1]);
    }
    return idiomas;
  }).catch(function () { return []; });
}

// Algunos servidores mandan "index.html" a "/" (una redirección). El navegador no deja abrir una página
// con una copia redirigida, así que se guarda una copia limpia con el mismo contenido.
function sinRedireccion(r) {
  if (!r.redirected) return r;
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
}

// Las fotos de los ejercicios van en una caché aparte que NO se borra al actualizar la app:
// así no hay que volver a descargarlas en cada versión y siguen viéndose sin internet.
// OJO: si cambias una foto que ya existía, sube también este número.
// Si no, los móviles siguen enseñando la foto vieja que tienen guardada.
const FOTOS_CACHE = "apix-fotos-4";

// Las apps Apix (Gym, Study…) comparten este espacio en el móvil: aquí solo se borran las copias viejas de Apix Gym.
// Se incluyen los nombres de antes (apex-), de cuando la app se llamaba Apex Gym.
const NOMBRES_PROPIOS = ["apix-gym-", "apex-gym-", "apix-fotos-", "apex-fotos-"];
function esCopiaVieja(n) {
  if (n === VERSION || n === FOTOS_CACHE) return false;
  return NOMBRES_PROPIOS.some(function (p) { return n.indexOf(p) === 0; });
}

// 2. Activar: borra las copias de versiones antiguas y toma el control enseguida
self.addEventListener("activate", function (evento) {
  evento.waitUntil(caches.keys().then(function (nombres) {
    return Promise.all(nombres.filter(esCopiaVieja).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

// Pide un archivo a internet, pero si tarda más de "ms" se rinde (cobertura mala del gimnasio)
function pedirConLimite(peticion, ms) {
  return new Promise(function (resolver, rechazar) {
    const reloj = setTimeout(function () { rechazar(new Error("lento")); }, ms);
    fetch(peticion, { cache: "no-cache" }).then(function (r) {
      clearTimeout(reloj);
      guardarCopia(peticion, r, VERSION);      // aunque llegue tarde, se guarda para la próxima vez
      resolver(r);
    }, function (e) { clearTimeout(reloj); rechazar(e); });
  });
}

// 3. Cada vez que la app pide un archivo:
//    - Fotos, iconos y letras (no cambian): primero la copia guardada, así cargan al instante.
//    - El resto de archivos de la app (código y páginas): también la copia guardada de esta versión
//      (ver más abajo). Solo si no está guardado se pide a internet.
self.addEventListener("fetch", function (evento) {
  if (evento.request.method !== "GET") return;
  const url = new URL(evento.request.url);
  if (url.origin !== self.location.origin) return;
  const esImagen = /\.(jpg|png|webp|woff)$/.test(url.pathname);   // fotos, iconos y letras
  if (esImagen) {
    const esFoto = url.pathname.indexOf("/fotos/") >= 0;
    evento.respondWith(caches.match(evento.request).then(function (guardado) {
      return guardado || fetch(evento.request).then(function (r) { guardarCopia(evento.request, r, esFoto ? FOTOS_CACHE : VERSION); return r; });
    }));
    return;
  }
  // Archivos de la app (código, páginas): primero la copia guardada de ESTA versión, así la app abre al instante
  // aunque en el gimnasio no haya cobertura. Las versiones nuevas llegan solas: al abrir la app se comprueba
  // sw.js, y si el número de versión ha cambiado se descarga todo de nuevo y la app se recarga una vez.
  // (Se usan solo copias de la misma versión, para no mezclar archivos nuevos con viejos.)
  evento.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(evento.request, { ignoreSearch: true });
  }).then(function (guardado) {
    if (guardado) return guardado;
    // No está guardado (por ejemplo, el archivo de un idioma la primera vez): se pide a internet y se guarda
    return pedirConLimite(evento.request, 8000).catch(function () {
      return caches.match(evento.request, { ignoreSearch: true }).then(function (g) {
        return g || fetch(evento.request).catch(function () {
          return evento.request.mode === "navigate" ? caches.match("./index.html") : Response.error();      // un archivo de código nunca puede recibir una página
        });
      });
    });
  }));
});

function guardarCopia(peticion, respuesta, donde) {
  if (!respuesta || !respuesta.ok) return;
  const copia = sinRedireccion(respuesta.clone());
  caches.open(donde).then(function (cache) { cache.put(peticion, copia); });
}

// 4. Llega un aviso push (aunque la app esté cerrada): se muestra la notificación
self.addEventListener("push", function (evento) {
  let datos = {};
  try { datos = evento.data ? evento.data.json() : {}; } catch (e) { datos = { texto: evento.data ? evento.data.text() : "" }; }
  evento.waitUntil(self.registration.showNotification(datos.titulo || "Apix Gym", {
    body: datos.texto || "", icon: "iconos/icono-192.png", badge: "iconos/aviso-96.png", tag: "apix-recordatorio",
    renotify: true, vibrate: [300, 150, 300, 150, 300]   // vuelve a sonar y vibra aunque ya hubiera otro aviso
  }));
});

// 5. Al tocar un aviso, abre la app (o la trae al frente si ya estaba abierta)
self.addEventListener("notificationclick", function (evento) {
  evento.notification.close();
  evento.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (ventanas) {
    for (const v of ventanas) if ("focus" in v) return v.focus();
    return self.clients.openWindow("./index.html");
  }));
});
