// =====================================================
// APIX GYM · EVENTOS (qué pasa al pulsar o escribir)
// Un solo "escuchador" para toda la página: mira el atributo data-act del botón.
// =====================================================

document.addEventListener("click", function (ev) {
  prepararAudio();                       // el navegador solo deja sonar tras un toque
  const b = ev.target.closest("[data-act], [data-tab]");
  if (!b || b.disabled) return;
  // Si el tutorial está abierto y la persona toca otra cosa de la app, el tutorial se da por visto
  // y se quita (si no, se quedaba encima de la pantalla siguiente)
  if (typeof pasoTutorial !== "undefined" && pasoTutorial >= 0 && estado && !b.closest("#tutorial")) {
    pasoTutorial = -1;
    $("tutorial").hidden = true;
    for (const t of document.querySelectorAll("nav.tabs button")) t.classList.remove("tuto-on");
    estado.ajustes.tutorialVisto = true;
    guardar();
  }
  if (b.dataset.tab) { cerrarHoja(); irA(b.dataset.tab); return; }

  const act = b.dataset.act;
  const a = b.dataset.a, bb = b.dataset.b, c = b.dataset.c;
  const accion = ACCIONES[act];
  if (accion) accion(a, bb, c, b);
});

// ---------- Botón Atrás de Android ----------
// Sin esto, Atrás sacaba de la app aunque hubiera una ventana abierta.
// Idea: por cada cosa abierta se añade un paso al historial del navegador. Al pulsar Atrás se quita
// un paso y se cierra lo de encima. Solo en Android: el iPhone no tiene ese botón.
const ES_ANDROID = /android/i.test(navigator.userAgent);
let pasosAtras = 0, atrasIgnorar = false;
function capasAhora() {
  return capasAtras({
    celebra: !$("celebra").hidden, tutorial: !$("tutorial").hidden, guia: !$("guia").hidden, hoja: !$("hoja").hidden,
    registro: !!document.querySelector('[data-act="crear-perfil"]'), tab: estado && estado.perfil ? tab : "inicio"
  });
}
// Se llama después de cada toque: deja tantos pasos como cosas abiertas
function ajustarAtras() {
  if (!ES_ANDROID || atrasIgnorar) return;
  const abiertas = capasAhora().length;
  while (pasosAtras < abiertas) { pasosAtras++; history.pushState({ apix: pasosAtras }, ""); }
  if (pasosAtras > abiertas) {                    // se cerró con un botón de la app: sobran pasos
    atrasIgnorar = true;
    const sobran = pasosAtras - abiertas;
    pasosAtras = abiertas;
    history.go(-sobran);
  }
}
function cerrarCapa(capa) {
  // El resumen solo sale tras un entreno: la llama nueva y las preguntas de Apix se cierran sin más
  if (capa === "celebra" && document.querySelector('#celebraMsg [data-act="ver-resumen"], #celebraMsg [data-act="celebra-sig"]')) ACCIONES["ver-resumen"]();
  else if (capa === "celebra") { $("celebra").hidden = true; pintar(); }
  else if (capa === "tutorial") ACCIONES["tuto-saltar"]();
  else if (capa === "guia") ACCIONES["guia-saltar"]();
  else if (capa === "hoja") ACCIONES["cerrar-hoja"]();
  else if (capa === "registro") { const v = document.querySelector('[data-act="volver-bienvenida"], [data-act="volver-a-entrar"]'); if (v) ACCIONES[v.dataset.act](); }
  else if (capa === "tab") irA("inicio");
}
if (ES_ANDROID) {
  // Al recargar, el navegador recuerda los pasos de antes: se empieza a contar desde ahí
  pasosAtras = (history.state && history.state.apix) || 0;
  document.addEventListener("click", function () { setTimeout(ajustarAtras, 0); });
  window.addEventListener("popstate", function (ev) {
    if (atrasIgnorar) { atrasIgnorar = false; setTimeout(ajustarAtras, 0); return; }
    pasosAtras = (ev.state && ev.state.apix) || 0;
    const capas = capasAhora();
    if (capas.length) cerrarCapa(capas[0]);
    setTimeout(ajustarAtras, 0);
  });
}

// Cerrar la hoja tocando el fondo oscuro
$("hoja").addEventListener("click", function (ev) { if (ev.target.id === "hoja") ACCIONES["cerrar-hoja"](); });

let toquesPro = 0, ultimoToquePro = 0;
const ACCIONES = {
  "tocar-apix": function (humor) {
    sonar(humor === "enfadado" ? "enfadado" : (humor === "celebra" || humor === "campeon" ? "record" : "racha"));
    // Saltito (se quita la clase y se vuelve a poner para que la animación se repita en cada toque)
    const boton = document.querySelector(".apix-card .apix-boton");
    if (boton) { boton.classList.remove("salta"); void boton.offsetWidth; boton.classList.add("salta"); }
    // Otra frase en el bocadillo
    const texto = document.querySelector(".apix-card .bocadillo p:not(.label)");
    if (texto) texto.textContent = fraseAlTocar(humor);
  },
  "probar-sonido": function (nombre) { sonar(nombre); },
  "instalar-app": function () {
    if (!avisoInstalar) return;
    avisoInstalar.prompt();
    avisoInstalar.userChoice.then(function () { avisoInstalar = null; hojaAjustes(); });
  },
  // ---------- Bienvenida y registro ----------
  "ir-registro": function () { pintarRegistro(); window.scrollTo(0, 0); },   // si no, el formulario se abría por la mitad
  "volver-bienvenida": function () { pintarBienvenida(); },
  // Invitado: primero se pregunta el nombre (se puede dejar vacío) y luego se entra empezando de cero
  "usar-demo": function () {
    abrirHoja(cabeceraHoja("Entrar como invitado", "") + '<div class="stack">' +
      '<label class="f">¿Cómo te llamas?<input id="fInvitado" maxlength="30" placeholder="Invitado" autocomplete="given-name"></label>' +
      // El sexo y el peso hacen falta para calcular bien tus rangos (si no, se usarían datos de ejemplo)
      '<div class="grid2"><label class="f">Sexo<select id="fInvSexo">' + opciones(OP_SEXO, "") + '</select></label>' +
      '<label class="f">Peso (kg)<input id="fInvPeso" type="number" inputmode="decimal" step="0.1"></label></div>' +
      '<p class="muted small">El sexo y el peso se usan para calcular tus rangos y elegir el dibujo del cuerpo.</p>' +
      '<p class="muted small">Empiezas de cero, como cualquier usuario nuevo. Puedes cambiar tu nombre cuando quieras en Ajustes → Perfil.</p>' +
      '<p class="err" id="fInvError"></p>' +
      '<button class="btn full" data-act="entrar-invitado">Entrar</button></div>');
  },
  "entrar-invitado": function () {
    const nombre = $("fInvitado") ? $("fInvitado").value.trim() : "";
    const sexo = $("fInvSexo") ? $("fInvSexo").value : "";
    const peso = $("fInvPeso") ? parseFloat(String($("fInvPeso").value).replace(",", ".")) : NaN;
    let error = "";
    if (!sexo) error = "Elige una opción en Sexo (puedes elegir «Prefiero no decirlo»).";
    else if (!(peso >= 35 && peso <= 250)) error = "El peso debe estar entre 35 y 250 kg.";
    if (error) { $("fInvError").textContent = error; return; }
    crearDemo();
    estado.perfil.sexo = sexo;           // tus datos, no los del ejemplo (chico de 74 kg)
    estado.perfil.peso = peso;
    // El progreso empieza de cero, como cualquier usuario nuevo: sin entrenos, sin racha, sin rangos ni retos.
    // (De la demo solo quedan los amigos ficticios de Social, para ver cómo funciona.)
    estado.sesiones = [];
    estado.ascensos = [];
    estado.social.retos = [];
    estado.pesoCorporal = [{ fecha: hoy(), kg: estado.perfil.peso }];
    estado.perfil.experiencia = "principiante";
    estado.perfil.dias = 3;
    estado.rutina = generarRutina({ objetivo: "masa", nivel: "principiante", dias: 3, duracion: 60, tipo: "auto",
      equipo: estado.perfil.equipo, prioridad: "", evitar: "" });
    recalcularHistorial();
    estado.perfil.nombre = nombre || (typeof tr === "function" ? tr("Invitado") : "Invitado");
    estado.bienvenidaApix = hoy();          // Apix se presenta también al invitado
    // El @usuario sale del nombre (sin tildes ni espacios), para que Social no muestre «@alex.demo» junto a otro nombre
    const usuario = usuarioDesdeNombre(nombre);
    estado.perfil.usuario = usuario.length >= 3 ? usuario : "invitado";
    cerrarHoja(); guardar(); tab = "inicio"; pintar();
  },
  "elegir-rutina": function () { eligiendoRutina = true; tutorialTrasEnlace = true; hojaElegirRutina(); },
  "elegir-recomendada": function () { propuesta = estado.rutina; confirmar = ""; hojaPropuesta(); },
  "elegir-crear": function () {
    estado.rutina = null; ponerRutina(rutinaVacia(estado.perfil.dias)); guardar();
    tab = "entrenar"; pintar(); hojaEditarDia(0);
  },
  // Objetivo y experiencia al crear el perfil: se marca el botón sin volver a pintar lo ya escrito
  "perfil-elegir": function (campo, valor) {
    const caja = $(campo);
    caja.dataset.valor = valor;
    caja.classList.remove("campo-mal");
    for (const b of caja.querySelectorAll(".opcion")) b.classList.toggle("on", b.dataset.b === valor);
  },
  "crear-perfil": function () {
    const p = leerPerfil();
    if (!p) return;
    // Sin aceptar la política de privacidad no se crea el perfil
    const acepta = $("fPrivacidad").checked;
    $("fPrivError").textContent = acepta ? "" : "Para continuar, marca la casilla de la política de privacidad.";
    if (!acepta) return;
    const invitado = (estado && estado.modo === "demo") ? estado : null;   // ¿viene del modo invitado?
    estado = estadoVacio(p);
    estado.ajustes.privacidadAceptada = hoy() + " v" + VERSION_PRIVACIDAD;
    estado.bienvenidaApix = hoy();          // Apix se presenta solo el día que creas tu perfil
    estado.rutina = generarRutina({ objetivo: p.objetivo, nivel: p.experiencia, dias: Math.min(6, p.dias), duracion: p.duracion,
      tipo: "auto", equipo: p.equipo, prioridad: "", evitar: p.evitar });
    if (p.dias > 6) estado.ajustes.diasEntreno = calendarioPorDefecto(7);   // la rutina tiene 6 días como mucho: se van turnando
    if (invitado) pasarDatosDeInvitado(invitado);   // sus entrenos, su rutina y su progreso se quedan
    guardar(); tab = "inicio"; pintar();
    const tutorial = !invitado || !estado.sesiones.length;           // la primera vez, Apix enseña la app
    const pendiente = leerEnlacePendiente();
    if (pendiente && pendiente.tipo === "rutina") { tutorialTrasEnlace = tutorial; abrirEnlacePendiente(); }   // primero, la rutina de tu amigo
    else {
      abrirEnlacePendiente();
      if (tutorial) ACCIONES["elegir-rutina"]();    // una sola vez: recomendada, famosa o propia. Al terminar, Apix enseña la app
    }
    setTimeout(guardarFotosRutina, 5000);           // fotos de la rutina nueva, para verlas sin internet
  },
  // Invitado → «Crear mi perfil»: NO se borra nada. Sus entrenos pasan al perfil nuevo al crearlo.
  "salir-demo": function () { cerrarHoja(); pintarRegistro(); },
  "reintentar-guardado": function () { if (!guardar()) mensaje("No se ha podido guardar", "El almacenamiento del navegador está lleno o bloqueado. Exporta tus datos desde Ajustes para no perderlos."); },

  // ---------- Hojas ----------
  "idioma": function (nuevo) { cambiarIdioma(nuevo); },
  "abrir-privacidad": function () { location.href = "privacidad.html"; },
  "privacidad-vista": function () {
    const antes = estado.ajustes.privacidadAceptada || "";
    estado.ajustes.privacidadAceptada = hoy() + " v" + VERSION_PRIVACIDAD + (antes.indexOf("nube") >= 0 ? " nube" : "");
    guardar(); cerrarHoja(); pintar();
  },
  "cerrar-hoja": function () {
    // Cerrar la pantalla de ordenar en mitad de un entreno también guarda el orden nuevo
    if ($("listaOrden") && ordenTemp && !ordenTemp.alCambiar && ordenTemp.orden.some(function (k, pos) { return k !== pos; })) { ordenTemp.alGuardar(ordenTemp.orden); return; }
    // Si estás corrigiendo un entreno y has cambiado algo, la primera vez avisa y no se cierra
    if ($("corrDuracion") && correccion) {
      leerCorreccion();
      if (hayCorrecciones(correccion) && !correccion.avisado) { correccion.avisado = true; $("edError").textContent = "Tienes cambios sin guardar. Pulsa otra vez para salir sin guardarlos."; return; }
      correccion = null;
    }
    cerrarHoja(); confirmar = ""; pintar();
    if (ofrecerCuenta) { ofrecerCuenta = false; hojaGuardaEntreno(); }   // acabas de cerrar el resumen de tu primer entreno
  },
  "abrir-ajustes": function () { confirmar = ""; hojaAjustes(""); },
  // Abre una pantalla de Ajustes ("cuenta", "perfil"...) o vuelve al menú (vacío)
  "ajustes-seccion": function (s) { confirmar = ""; hojaAjustes(s || ""); },
  // Modo de prueba de Apix Pro (oculto): 7 toques seguidos en el texto de Ajustes → Apix
  // Una idea de «Tu motivación»: se escribe en el campo (en el idioma que se ve) y se guarda
  "motiva-idea": function (campo, b, c, boton) { $(campo).value = boton.textContent.trim(); },
  "motiva-paso": function (paso, saltar) {
    if ($("mMotivo")) estado.ajustes.motivo = saltar ? "" : $("mMotivo").value.trim().slice(0, 60);
    if ($("mPersona")) estado.ajustes.noDecepcionar = saltar ? "" : $("mPersona").value.trim().slice(0, 40);
    guardar();
    if (paso !== "3") pantallaMotivacion(+paso);
    else if (estado.ajustes.motivo || estado.ajustes.noDecepcionar) { apuntarMotivacion(); guardar(); mensajeTrato("los dos"); }
    else ACCIONES["motiva-cerrar"]();
  },
  "motiva-cerrar": function () { $("celebra").hidden = true; pintar(); },
  "idea-motivo": function (campo, b, c, boton) {
    $(campo).value = boton.textContent.trim();
    guardarAjustesPantalla();
  },
  "toque-pro": function () {
    const ahora = Date.now();
    if (ahora - ultimoToquePro > 2000) toquesPro = 0;
    ultimoToquePro = ahora;
    toquesPro++;
    if (toquesPro < 7) return;
    toquesPro = 0;
    estado.ajustes.proPrueba = !esPro();
    if (!esPro() && estado.ajustes.apixCaracter === "entrenador") estado.ajustes.apixCaracter = "amable";
    guardar();
    toast(esPro() ? "Apix Pro activado (modo de prueba)" : "Apix Pro desactivado", "ok");
    hojaAjustes("apix");
  },
  "abrir-generador": function () { confirmar = ""; hojaGenerador(!genOp); },
  "gen-elegir": function (campo, valor) {
    leerOpcionesAvanzadas();
    genOp[campo] = campo === "dias" || campo === "duracion" ? parseInt(valor) : valor;
    if (campo === "dias") genOp.calendario = calendarioPorDefecto(genOp.dias);   // propone días repartidos
    hojaGenerador();
  },
  "gen-dia": function (d) {
    d = parseInt(d);
    const c = genOp.calendario;
    if (c.includes(d)) c.splice(c.indexOf(d), 1); else c.push(d);
    c.sort(); hojaGenerador();
  },
  // ---------- Mi semana: días, horas y aviso ----------
  "abrir-semana": function () { hojaSemana(true); },
  "semana-dia": function (d) {
    d = parseInt(d);
    leerHorasSemana();
    if (semOp.dias.includes(d)) semOp.dias.splice(semOp.dias.indexOf(d), 1); else semOp.dias.push(d);
    hojaSemana();
  },
  "guardar-semana": function () {
    leerHorasSemana();
    if (semOp.dias.length < 1) { $("semError").textContent = "Elige al menos 1 día."; return; }
    guardarSemana(semOp.dias, semOp.horas);
    estado.ajustes.notif.recordatorios = semOp.avisar;
    const pedir = semOp.avisar && permisoAvisos() === "default";
    semOp = null;
    guardar(); cerrarHoja(); pintar(); toast("✓ Semana guardada", "ok");
    if (pedir) {
      // Primera vez: el móvil pregunta si dejas que la app te mande avisos
      Notification.requestPermission().then(function (p) {
        if (p === "granted") { toast("✓ Avisos activados", "ok"); sincronizarAvisosPush(); }
        else toast("No se han activado los avisos", "error");
        pintar();
      });
    } else sincronizarAvisosPush();
  },
  "gen-equipo": function (k) {
    leerOpcionesAvanzadas();
    const l = genOp.equipo;
    if (l.includes(k)) l.splice(l.indexOf(k), 1); else l.push(k);
    hojaGenerador();
  },
  "gen-paso": function (dir) {
    leerOpcionesAvanzadas();
    if (parseInt(dir) > 0 && pasoGen === 2 && genOp.calendario.length !== genOp.dias) {
      $("gError").textContent = "Elige exactamente " + genOp.dias + " días (llevas " + genOp.calendario.length + ")."; return;
    }
    pasoGen = Math.max(1, Math.min(3, pasoGen + parseInt(dir)));
    hojaGenerador();
  },
  "abrir-biblioteca": function () { hojaBiblioteca("ver"); },
  "info-ej": function (id) { hojaEjercicio(id); },
  "bolsillo-entrar": function () { entrarBolsillo(); },
  "compartir-rutina": function () { if (estado.rutina) hojaCompartirRutina(); },
  "rutina-compartir-enlace": function () {
    if (!rutinaParaCompartir) return;
    compartirTexto("Mi rutina de Apix Gym", "Te paso mi rutina «" + estado.rutina.nombre + "». Ábrela en Apix Gym:", rutinaParaCompartir.url);
  },
  "rutina-compartir-imagen": function () {
    if (!rutinaParaCompartir) return;
    const texto = tr("Te paso mi rutina «" + estado.rutina.nombre + "». Ábrela en Apix Gym:") + "\n" + rutinaParaCompartir.url;
    compartirImagen(rutinaParaCompartir.blob, "apix-gym-rutina.png", tr("Mi rutina de Apix Gym"), texto);
  },
  // Un solo botón para compartir el entreno: imagen + texto + enlace
  "compartir-entreno": function (id) {
    const s = (id && estado.sesiones.find(function (z) { return z.id === id; })) || estado.sesiones[estado.sesiones.length - 1];
    if (!s) return;
    const texto = tr("💪 " + textoSesion(s) + " en Apix Gym") + (rachaSemanas() > 1 ? " · " + tr("racha de " + rachaSemanas() + " semanas") + " 🔥" : "") + "\n" + URL_APP;
    if (!s.ejercicios.length) { compartirTexto("Mi entreno", texto); return; }
    compartirImagenEntreno(s, texto);
  },
  "recomendar-app": function () {
    compartirTexto("Apix Gym", "Te recomiendo Apix Gym 💪 Te hace la rutina, te dice cuándo subir peso y tiene rangos por músculo. Gratis y sin anuncios:", URL_APP);
  },
  "renombrar-rutina": function () { if (estado.rutina) hojaNombreRutina(); },
  "guardar-nombre-rutina": function () {
    const nombre = $("fNombreRutina").value.trim();
    if (!nombre) { $("nombreRutinaError").textContent = "Escribe un nombre."; return; }
    estado.rutina.nombre = nombre;
    guardar(); cerrarHoja(); pintar();
    toast("Nombre cambiado.", "ok");
  },
  "ver-sesion": function (id) { confirmar = ""; hojaSesion(id); },
  "ver-grupo": function (g) { hojaGrupo(g); },
  "ver-rango-ej": function (id) { hojaRangoEj(id); },
  "como-rangos": function () { hojaComoRangos(); },

  // ---------- Generador y editor de rutina ----------
  "generar": function () {
    leerOpcionesAvanzadas();
    const g = genOp;
    if (g.equipo.length === 0) { $("gError").textContent = "Marca al menos un tipo de material."; return; }
    if (g.calendario.length !== g.dias) { pasoGen = 2; hojaGenerador(); $("gError").textContent = "Elige exactamente " + g.dias + " días."; return; }
    propuesta = generarRutina({ objetivo: g.objetivo, nivel: g.nivel, dias: g.dias, calendario: g.calendario.slice(),
      duracion: g.duracion, tipo: g.tipo, prioridad: g.prioridad, equipo: g.equipo.slice(), evitar: g.evitar.trim() });
    confirmar = ""; hojaPropuesta();
  },
  "usar-propuesta": function () {
    if (eligiendoRutina && propuesta !== estado.rutina) estado.rutina = null;       // perfil nuevo: aún no hay una rutina tuya que sustituir
    if (estado.rutina && !eligiendoRutina && !propuesta.sinConfirmar && !pideConfirmar("usar-propuesta", hojaPropuesta)) return;
    delete propuesta.sinConfirmar;
    const conTutorial = tutorialTrasEnlace;          // perfil recién creado: Apix lo explica, sin aviso encima
    if (propuesta !== estado.rutina) ponerRutina(propuesta);      // la recomendada ya está puesta
    propuesta = null; genOp = null;
    guardar(); cerrarHoja(); irA("entrenar");
    setTimeout(guardarFotosRutina, 5000);
    if (!conTutorial) toast("✓ Rutina guardada. ¡A entrenar!", "ok");
  },
  "aplicar-sugerencia": function (i) {
    const sug = sugerenciasRutina()[parseInt(i)];
    if (sug && sug.aplicar) { mensajeSugerencia = aplicarSugerencia(sug.aplicar); guardar(); }
    pintar();
  },
  "no-hay": function (id) {
    const i = estado.noDisponibles.indexOf(id);
    if (i >= 0) estado.noDisponibles.splice(i, 1); else estado.noDisponibles.push(id);
    guardar(); hojaEjercicio(id);
  },
  "abrir-gimnasio": function () { hojaMiGimnasio(); },
  "gim-todas": function (v) {
    estado.noDisponibles = v === "1" ? [] : EJERCICIOS.filter(function (e) { return e.equipo === "maquina" || e.equipo === "polea"; }).map(function (e) { return e.id; });
    guardar(); hojaMiGimnasio();
  },
  "pausar-anim": function (x, y, z, boton) {
    animPausada = !animPausada;
    aplicarPausaAnim();
    boton.textContent = animPausada ? "▶ Reproducir" : "❚❚ Pausar";
  },
  "no-puedo": function (id) {
    const i = estado.evitados.indexOf(id);
    if (i >= 0) estado.evitados.splice(i, 1); else estado.evitados.push(id);
    guardar(); hojaEjercicio(id);
  },
  "editar-dia": function (i) { confirmar = ""; hojaEditarDia(parseInt(i)); },
  "anadir-dia": function () {
    if (!cabeOtroDia()) { toast(AVISO_7_DIAS); return; }
    estado.rutina.dias.push({ nombre: "Día " + (estado.rutina.dias.length + 1), ejercicios: [] });
    cuadrarCalendario(estado.rutina);
    guardar(); hojaEditarDia(estado.rutina.dias.length - 1);
  },
  "anadir-dia-postura": function () {
    if (!cabeOtroDia()) { toast(AVISO_7_DIAS); return; }
    estado.rutina.dias.push(diaPostura());
    cuadrarCalendario(estado.rutina);
    guardar(); pintar(); hojaEditarDia(estado.rutina.dias.length - 1);
    toast("Día de postura añadido a tu rutina");
  },
  "ordenar-dia": function (i) {
    i = parseInt(i);
    const lista = estado.rutina.dias[i].ejercicios.slice();
    function aplicar(orden) { estado.rutina.dias[i].ejercicios = orden.map(function (k) { return lista[k]; }); guardar(); }
    hojaOrdenar("Cambiar el orden", estado.rutina.dias[i].nombre, lista.map(function (o) { return o.id; }),
      function (orden) { aplicar(orden); hojaEditarDia(i); },
      function () { aplicar(lista.map(function (x, k) { return k; })); hojaEditarDia(i); },
      aplicar);                                     // cada movimiento se guarda al momento
  },
  "ordenar-sesion": function () {
    const a = estado.activa;
    hojaOrdenar("Cambiar el orden", a.diaNombre, a.ejercicios.map(function (e) { return e.id; }),
      function (orden) {
        copiaSesion();
        const antes = a.ejercicios, actual = antes[a.actual];
        const siguiente = antes.map(function (e, k) { return antes[k + 1]; });   // con quién iba cada superserie
        a.ejercicios = orden.map(function (k) { return antes[k]; });
        // Una superserie solo sigue si su pareja sigue justo detrás
        a.ejercicios.forEach(function (e, k) {
          if (e.superserie && a.ejercicios[k + 1] !== siguiente[antes.indexOf(e)]) e.superserie = false;
        });
        a.actual = Math.max(0, a.ejercicios.indexOf(actual));
        guardar(); cerrarHoja(); pintarSesion();
        toast("Orden cambiado. Puedes deshacerlo arriba.");
      },
      function () { cerrarHoja(); });
  },
  // ▲ ▼ en la pantalla de ordenar: mueve el ejercicio un puesto arriba o abajo
  "orden-mover": function (a) {
    if (!ordenTemp) return;
    const partes = String(a).split(",");
    const desde = parseInt(partes[0]), hasta = desde + parseInt(partes[1]);
    if (hasta < 0 || hasta >= ordenTemp.orden.length) return;
    const k = ordenTemp.orden.splice(desde, 1)[0];
    ordenTemp.orden.splice(hasta, 0, k);
    if (ordenTemp.alCambiar) ordenTemp.alCambiar(ordenTemp.orden);
    if (navigator.vibrate) navigator.vibrate(10);
    pintarListaOrden(hasta);
  },
  "orden-guardar": function () { if (ordenTemp) ordenTemp.alGuardar(ordenTemp.orden); },
  "orden-cancelar": function () { if (ordenTemp) ordenTemp.alCancelar(); },
  "dia-mover": function (i, k, dir) {
    const lista = estado.rutina.dias[i].ejercicios;
    k = parseInt(k); const j = k + parseInt(dir);
    const tmp = lista[k]; lista[k] = lista[j]; lista[j] = tmp;
    cambioEditor = i + "-" + j;
    guardar(); hojaEditarDia(parseInt(i));
  },
  "dia-quitar": function (i, k) {
    const quitado = estado.rutina.dias[i].ejercicios.splice(parseInt(k), 1)[0];
    deshacerEditor = { i: parseInt(i), k: parseInt(k), o: quitado };
    guardar(); hojaEditarDia(parseInt(i));
    toast("Quitado: " + buscarEj(quitado.id).nombre + ". Pulsa «Deshacer» si fue sin querer.");
    const t = $("toast"); t.innerHTML += ' <button data-act="dia-deshacer" style="text-decoration:underline;font-weight:800;color:inherit">Deshacer</button>';
  },
  "dia-deshacer": function () {
    if (!deshacerEditor) return;
    estado.rutina.dias[deshacerEditor.i].ejercicios.splice(deshacerEditor.k, 0, deshacerEditor.o);
    cambioEditor = deshacerEditor.i + "-" + deshacerEditor.k;
    const i = deshacerEditor.i; deshacerEditor = null;
    guardar(); hojaEditarDia(i); toast("✓ Recuperado", "ok");
  },
  "dia-paso": function (i, k, c) {
    const o = estado.rutina.dias[i].ejercicios[k];
    const partes = c.split(":"), campo = partes[0];
    let v = o[campo] + parseInt(partes[1]);
    const limites = { series: [1, 10], repMin: [1, 50], repMax: [1, 50], descanso: [15, 600] }[campo];
    v = Math.max(limites[0], Math.min(limites[1], v));
    o[campo] = v;
    if (o.repMin > o.repMax) { if (campo === "repMin") o.repMax = o.repMin; else o.repMin = o.repMax; }
    cambioEditor = i + "-" + k;
    guardar(); hojaEditarDia(parseInt(i));
  },
  "dia-listo": function () { cerrarHoja(); pintar(); toast("✓ Cambios guardados", "ok"); },
  "dia-sustituir": function (i, k) { hojaBiblioteca("sust-dia:" + i + ":" + k, estado.rutina.dias[i].ejercicios[k].id); },
  "dia-anadir": function (i) { hojaBiblioteca("dia:" + i); },
  "dia-duplicar": function (i) {
    if (!duplicarDiaRutina(parseInt(i))) { toast(AVISO_7_DIAS); return; }
    cuadrarCalendario(estado.rutina);
    guardar(); hojaEditarDia(parseInt(i) + 1);
  },
  "dia-eliminar": function (i) {
    if (!pideConfirmar("dia-eliminar", function () { hojaEditarDia(parseInt(i)); })) return;
    quitarDiaRutina(parseInt(i)); deshacerEditor = null;
    if (estado.rutina.dias.length === 0) estado.rutina = null;
    else cuadrarCalendario(estado.rutina);
    guardar(); cerrarHoja(); pintar();
  },

  // ---------- Biblioteca ----------
  "bib-grupo": function (g) { filtroBib.grupo = g; refrescarBib(); },
  "bib-equipo": function (e) { filtroBib.equipo = e; refrescarBib(); },
  "bib-fav": function () { filtroBib.favoritos = !filtroBib.favoritos; refrescarBib(); },
  "fav": function (id) {
    const i = estado.favoritos.indexOf(id);
    if (i >= 0) estado.favoritos.splice(i, 1); else estado.favoritos.push(id);
    guardar(); hojaEjercicio(id);
  },
  "elegir-ej": function (id) {
    const partes = modoBib.split(":");
    if (partes[0] === "sesion") {
      copiaSesion(); estado.activa.ejercicios.push(ejercicioParaSesion(id));
      estado.activa.actual = estado.activa.ejercicios.length - 1;      // te lleva al ejercicio que acabas de añadir
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(descansoTrasAnadir, 0);
    }
    if (partes[0] === "sust-sesion") {
      copiaSesion();
      const cuantos = estado.activa.ejercicios.length;
      sustituirEnSesion(parseInt(partes[1]), id);                       // te lleva al nuevo
      if (estado.activa.ejercicios.length > cuantos) toast("Las series que ya habías hecho se quedan guardadas", "ok");
    }
    if (partes[0] === "dia") {
      const e = buscarEj(id);
      const p = parametros(estado.perfil.objetivo, estado.perfil.experiencia, e.compuesto);
      estado.rutina.dias[partes[1]].ejercicios.push({ id: id, series: p.series, repMin: p.repMin, repMax: p.repMax, descanso: p.descanso });
      guardar(); hojaEditarDia(parseInt(partes[1])); return;
    }
    if (partes[0] === "sust-dia") {
      estado.rutina.dias[partes[1]].ejercicios[partes[2]].id = id;
      cambioEditor = partes[1] + "-" + partes[2];
      guardar(); hojaEditarDia(parseInt(partes[1])); toast("✓ Cambiado por " + buscarEj(id).nombre, "ok"); return;
    }
    guardar(); cerrarHoja(); pintar();
  },

  // ---------- Sesión ----------
  "empezar-dia": function (i) {
    if (estado.activa) { irA("entrenar"); return; }
    pilaDeshacer = []; crearSesion(parseInt(i)); guardar(); irA("entrenar");
    if (!estado.ajustes.guiaSeriesVista) setTimeout(function () { mostrarGuia(0); }, 400);
  },
  "empezar-libre": function () { pilaDeshacer = []; crearSesionLibre(); guardar(); irA("entrenar"); hojaBiblioteca("sesion"); },
  "anadir-a-sesion": function () { hojaBiblioteca("sesion"); },
  "marcar": function (ei, si) {
    ei = parseInt(ei); si = parseInt(si);
    const a = estado.activa;
    const e = a.ejercicios[ei];
    const s = e.series[si];
    if (!s.hecha) {
      for (const campo of ["peso", "reps"]) {
        const inp = document.querySelector('input[data-in="' + campo + '"][data-e="' + ei + '"][data-s="' + si + '"]');
        const v = inp ? (campo === "peso" ? pesoEscrito(inp.value, inp.defaultValue, s.peso) : parseInt(inp.value)) : NaN;
        if (inp && !isNaN(v) && v !== s[campo]) cambiarSerie(e, si, campo, v);
      }
    }
    sesionRecuperada = false;
    if (s.hecha) {                         // desmarcar: vuelve a quedar pendiente
      copiaSesion(); s.hecha = false; s.prVivo = false; e.foco = si; a.actual = ei;
      guardar(); pintarSesion(); return;
    }
    const v = validarSerie(e.id, s.peso, s.reps, e.objetivo);
    if (v.nivel === "error") { s.error = v.msg; pintarSesion(); return; }
    copiaSesion();
    s.hecha = true;
    e.foco = null;
    serieMarcada = ei + "-" + si;
    // ¿Récord en directo?
    const record = serieValida(s) && esRecordEnVivo(ei, si);
    s.prVivo = record;
    const ejercicioAcabado = e.series.every(function (x) { return x.hecha; });
    if (record) {
      const marca = textoMarca(e.id, s.peso, s.reps);
      sonar("record");
      toast("🏆 ¡Récord personal! " + marca, "pr");
      if (apixEntrenador()) apixDice("celebra", rellenar(FRASES_ENTRENADOR.record, { marca: marca, rm: kgTexto(Math.round(unaRM(cargaSerie(buscarEj(e.id), s.peso, hoy()), s.reps))) }), 0, 4500);
      else if (apixChulo()) apixDice("celebra", FRASES_CHULO_ENTRENO.record + "|" + marca, 0, 4500);
      else apixDice("celebra", "¡RÉCORD PERSONAL!|" + marca + ". " + (s.peso > 0 && !buscarEj(e.id).asistido ? "Eso antes no lo levantabas." : "Eso antes no te salía."), 0, 4500);
      mensajeEntreno = "¡Eso es! Nuevo récord. Sigue así.";
    } else {
      sonar("serie");
      if (apixEntrenador()) apixDice(ejercicioAcabado ? "orgulloso" : "contento", ejercicioAcabado ? rellenar(FRASES_ENTRENADOR.ejercicio, { kg: volumenSeries(e.series), series: e.series.filter(function (x) { return x.hecha && !x.tipo; }).length }) : entrenadorSerie(e, si), 3500);
      else if (apixChulo()) apixDice(ejercicioAcabado ? "orgulloso" : "contento", ejercicioAcabado ? FRASES_CHULO_ENTRENO.ejercicio + "|" + buscarEj(e.id).nombre : fraseSerieChulo());
      else apixDice(ejercicioAcabado ? "orgulloso" : "contento", ejercicioAcabado ? "¡Ejercicio terminado! ✓|" + buscarEj(e.id).nombre : fraseSerie());
    }
    // Siguiente serie o ejercicio y descanso
    const paso = siguientePaso(ei);
    a.actual = paso.ir;
    guardar(); pintarSesion();
    const tarjeta = $("tarjetaEj"); if (tarjeta && paso.ir !== ei) tarjeta.scrollIntoView({ behavior: "smooth", block: "start" });
    const seg = segundosDescanso(e);      // también tras una descendente o un descanso-pausa: lo que viene es una serie normal
    // Se apunta cuándo acabó esta serie y cuánto tocaba descansar, por si luego añades una serie o un ejercicio
    a.ultimaSerie = { hora: Date.now(), seg: seg, id: e.id };
    if (paso.fin) { pararDescanso(); toast("✓ ¡Todas las series hechas! Pulsa Terminar.", "ok"); return; }
    if (!paso.descanso) { pararDescanso(); if (paso.ir !== ei) toast("Superserie: ahora " + buscarEj(a.ejercicios[paso.ir].id).nombre); return; }
    if (seg > 0) empezarDescanso(seg); else pararDescanso();
  },
  "paso": function (ei, si, c) {
    const e = estado.activa.ejercicios[ei];
    const partes = c.split(":"), campo = partes[0], delta = parseFloat(partes[1]);
    copiaSesion();
    const actual = e.series[si][campo];
    let nuevo = pasoNumero(actual, delta, 0, campo === "peso" ? 400 : 50);
    if (campo === "peso" && usaLibras()) {
      const pasoLb = pesoVista(Math.abs(delta));
      nuevo = Math.min(400, Math.max(0, pesoDesdeVista(pesoVista(actual) + (delta > 0 ? pasoLb : -pasoLb))));
    }
    cambiarSerie(e, parseInt(si), campo, nuevo);
    e.foco = parseInt(si);
    guardar(); pintarSesion();
  },
  "rpe": function (ei, si, v) {
    const s = estado.activa.ejercicios[ei].series[si];
    copiaSesion();
    s.rpe = s.rpe === parseFloat(v) ? null : parseFloat(v);    // tocar otra vez lo quita (es opcional)
    estado.activa.ejercicios[ei].foco = parseInt(si);
    guardar(); pintarSesion();
  },
  "foco-serie": function (ei, si) {
    const e = estado.activa.ejercicios[ei];
    if (e.series[si].hecha) { toast("Esta serie ya está hecha. Toca ✓ para desmarcarla y así editarla o borrarla."); return; }
    e.foco = parseInt(si); pintarSesion();
  },
  "ir-ej": function (i) {
    i = parseInt(i);
    if (i < 0 || i >= estado.activa.ejercicios.length) return;
    estado.activa.actual = i; guardar(); pintarSesion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },
  "drop-set": function (ei) {
    const e = estado.activa.ejercicios[ei];
    if (e.series.some(function (x) { return x.tipo && !x.hecha; })) { toast("Termina antes la serie descendente o de descanso-pausa que ya has añadido"); return; }
    const hechas = e.series.filter(function (s) { return s.hecha; });
    const base = hechas[hechas.length - 1], ej = buscarEj(e.id);
    const peso = pesoDescendente(ej, base.peso);
    if (peso === null) return;
    copiaSesion();
    const pos = e.series.indexOf(base) + 1;
    e.series.splice(pos, 0, { peso: peso, reps: base.reps, rpe: null, hecha: false, tipo: "drop" });
    e.foco = pos; estado.activa.actual = parseInt(ei);
    pararDescanso(); guardar(); pintarSesion();
    toast("Serie descendente: " + (ej.asistido ? "sube la ayuda" : "baja") + " a " + kgTexto(peso) + " kg y sigue sin descansar");
  },
  "rest-pause": function (ei) {
    const e = estado.activa.ejercicios[ei];
    if (e.series.some(function (x) { return x.tipo && !x.hecha; })) { toast("Termina antes la serie descendente o de descanso-pausa que ya has añadido"); return; }
    const hechas = e.series.filter(function (s) { return s.hecha; });
    const base = hechas[hechas.length - 1];
    copiaSesion();
    const pos = e.series.indexOf(base) + 1;
    e.series.splice(pos, 0, { peso: base.peso, reps: Math.max(1, Math.round(base.reps / 3)), rpe: null, hecha: false, tipo: "rp" });
    e.foco = pos; estado.activa.actual = parseInt(ei);
    guardar(); pintarSesion();
    empezarDescanso(15);
    toast("Descanso-pausa: 15 s y haz las que puedas con el mismo peso");
  },
  "superserie": function (ei) {
    const e = estado.activa.ejercicios[ei];
    copiaSesion();
    e.superserie = !e.superserie;
    guardar(); pintarSesion();
    toast(e.superserie ? "Superserie: harás una serie de cada uno y luego descansas" : "Superserie quitada");
  },
  "fijar-descanso": function () {
    const a = estado.activa;
    if (!a) return;
    const e = ejercicioDelDescanso();
    if (!e) return;
    if (enDescansoPausa(e)) { toast("Este descanso corto es solo para el descanso-pausa"); return; }
    const seg = limitarDescanso(tTotal);
    e.objetivo.descanso = seg;
    // También en la rutina, para las próximas veces
    if (a.diaIndex !== null && estado.rutina && estado.rutina.dias[a.diaIndex]) {
      const o = estado.rutina.dias[a.diaIndex].ejercicios.find(function (x) { return x.id === e.id; });
      if (o) o.descanso = seg;
    }
    guardar(); pintarTimer();
    toast("✓ Descanso de " + buscarEj(e.id).nombre + ": " + seg + " s", "ok");
  },
  "timer-fijo": function (seg) {
    seg = parseInt(seg);
    tFin = Date.now() + seg * 1000; tTotal = seg; tRest = seg;
    if (estado.activa) { estado.activa.descanso = { fin: tFin, total: tTotal }; guardar(); }
    pintarTimer();
  },
  "copiar-anterior": function (ei, si) {
    const e = estado.activa.ejercicios[ei];
    const antes = seriePrevia(e, parseInt(si));
    if (!antes) return;
    copiaSesion();
    cambiarSerie(e, parseInt(si), "peso", antes.peso);
    cambiarSerie(e, parseInt(si), "reps", antes.reps);
    guardar(); pintarSesion();
  },
  "confirmar-serie": function (ei, si) {
    copiaSesion();
    estado.activa.ejercicios[ei].series[si].confirmada = true;
    estado.metricas.avisosConfirmados++;
    guardar(); pintarSesion();
  },
  "confirmar-historial": function (sid, id, i) {
    const ses = estado.sesiones.find(function (x) { return x.id === sid; });
    const e = ses.ejercicios.find(function (x) { return x.id === id; });
    e.series[i].confirmada = true;
    recalcularHistorial();
    guardar(); hojaSesion(sid); pintar();
  },
  "serie-mas": function (ei) {
    copiaSesion();
    const series = estado.activa.ejercicios[ei].series;
    const normales = series.filter(function (x) { return !x.tipo; });
    const ult = normales[normales.length - 1] || series[series.length - 1];
    series.push({ peso: ult ? ult.peso : 0, reps: ult ? ult.reps : 10, rpe: null, hecha: false });
    estado.activa.actual = parseInt(ei);
    guardar(); pintarSesion(); toast("+1 serie (ahora " + series.length + ")");
    descansoTrasAnadir();
  },
  "borrar-serie": function (ei, si) {
    const e = estado.activa.ejercicios[ei];
    if (e.series.length <= 1) { toast("El ejercicio necesita al menos una serie"); return; }
    copiaSesion();
    e.series.splice(parseInt(si), 1);
    e.foco = null;
    guardar(); pintarSesion(); toast("Serie borrada. Puedes deshacerlo con ↩ arriba.");
  },
  "serie-menos": function (ei) {
    const series = estado.activa.ejercicios[ei].series;
    if (series.length <= 1) return;
    copiaSesion(); series.pop(); guardar(); pintarSesion(); toast("−1 serie (ahora " + series.length + ")");
  },
  "fav-sesion": function (id) {
    const i = estado.favoritos.indexOf(id);
    if (i >= 0) estado.favoritos.splice(i, 1); else estado.favoritos.push(id);
    guardar(); pintarSesion();
    toast(i >= 0 ? "Quitado de favoritos" : "★ Añadido a favoritos", i >= 0 ? "" : "ok");
  },
  "abrir-famosas": function () { confirmar = ""; hojaFamosas(); },
  "filtro-famosas": function (f) { filtroFamosas = f; hojaFamosas(); },
  "veces-famosa": function (v) {
    const r = rutinaDesdePlantilla(propuesta.famosa, parseInt(v));
    propuesta = r.rutina; cambiosFamosa = r.cambios; confirmar = ""; hojaFamosa();
  },
  "rutina-de-antes": function () {
    if (!pideConfirmar("rutina-de-antes", pintar)) return;
    if (!volverARutinaDeAntes()) return;
    guardar(); pintar(); window.scrollTo(0, 0); toast("✓ Has vuelto a tu rutina de antes", "ok");
  },
  "ver-famosa": function (k) {
    const dias = diasDeEntreno().length || estado.perfil.dias;
    const r = rutinaDesdePlantilla(k, dias);                          // si puede ir a tus días, sale ya así
    propuesta = r.rutina; cambiosFamosa = r.cambios; confirmar = "";
    hojaPropuesta();
  },
  "cal-marcar": function (ei, k) {
    const e = estado.activa.ejercicios[ei];
    if (!Array.isArray(e.calHecho)) e.calHecho = [];
    e.calHecho[k] = !e.calHecho[k];
    guardar(); pintarSesion();
    if (e.calHecho[k]) { sonar("serie"); const pendientes = seriesCalentamiento(e.id, (e.series.find(function (x) { return !x.tipo; }) || e.series[0]).peso).length - e.calHecho.filter(Boolean).length; if (!pendientes) apixDice("anima", "¡Calentamiento hecho!|Ahora, a por las series de verdad."); }
  },
  // Abre o pliega el calentamiento de este ejercicio
  "cal-plegar": function (ei) {
    const e = estado.activa.ejercicios[ei];
    const abierto = e.calAbierto === undefined ? sesionesValidas().length < 3 : e.calAbierto;
    e.calAbierto = !abierto; guardar(); pintarSesion();
  },
  "cal-ocultar": function (ei) { estado.activa.ejercicios[ei].sinCalentamiento = true; guardar(); pintarSesion(); },
  "hacer-copia": function () { hacerCopia(); },
  "posponer-copia": function () { estado.ajustes.copiaPospuesta = hoy(); guardar(); pintar(); toast("Vale, te lo recordaré más adelante. También está en Ajustes (⚙)."); },
  "medida-grafica": function (c) { medidaGrafica = c; pintarProgreso(); },
  "guardar-medidas": function () {
    const v = {};
    for (const c of CAMPOS_MEDIDAS) { const t = $("med-" + c[0]).value.trim(); v[c[0]] = t === "" ? null : medDesdeVista(leerNumero(t)); }   // se guarda en cm
    const r = guardarMedidas(v);
    if (!r.ok) { $("errMedidas").textContent = r.msg; return; }
    guardar(); pintarProgreso(); toast("✓ Medidas guardadas", "ok");
  },
  "guia-series": function () { mostrarGuia(0); },
  "guia-siguiente": function () {
    if (!pasosGuia().length) { ocultarGuia(); return; }
    if (pasoGuia >= pasosGuia().length - 1) { estado.ajustes.guiaSeriesVista = true; guardar(); mostrarGuia(-1); toast("¡Listo! Ya sabes registrar tus series 💪", "ok"); return; }
    mostrarGuia(pasoGuia + 1);
  },
  "guia-saltar": function () { estado.ajustes.guiaSeriesVista = true; guardar(); mostrarGuia(-1); },
  "cerrar-apix": function () { $("apixPop").hidden = true; },
  "mover-ej": function (ei, dir) {
    copiaSesion();
    const l = estado.activa.ejercicios; const i = parseInt(ei), j = i + parseInt(dir);
    const tmp = l[i]; l[i] = l[j]; l[j] = tmp;
    estado.activa.actual = j;
    guardar(); pintarSesion();
  },
  "quitar-ej": function (ei) {
    copiaSesion(); estado.activa.ejercicios.splice(parseInt(ei), 1);
    estado.activa.actual = Math.min(parseInt(ei), estado.activa.ejercicios.length - 1);
    if (!estado.activa.ejercicios.length) pararDescanso();      // sin ejercicios no hay nada de lo que descansar
    guardar(); pintarSesion(); toast("Ejercicio quitado. Puedes deshacerlo arriba.");
  },
  "sustituir-sesion": function (ei) { hojaBiblioteca("sust-sesion:" + ei, estado.activa.ejercicios[ei].id); },
  "aplicar-peso": function (ei, peso) {
    copiaSesion();
    const e = estado.activa.ejercicios[ei], distintos = pesosDistintos(ultimaVez(e.id));
    const pesos = pesosDeHoy(e.id, recomendar(e.id, e.objetivo), e.series.length);
    let n = 0;                                                     // número de serie normal: las descendentes no cuentan
    for (const s of e.series) { if (!s.hecha) s.peso = distintos ? pesos[n] : parseFloat(peso); if (!s.tipo) n++; }
    estado.metricas.aceptadas++;
    guardar(); pintarSesion(); toast(distintos ? "✓ Pesos recomendados en las series pendientes" : "✓ " + kgTexto(parseFloat(peso)) + " kg en las series pendientes", "ok");
  },
  "deshacer": function () {
    if (pilaDeshacer.length === 0) return;
    estado.activa = JSON.parse(pilaDeshacer.pop());
    guardar(); pintarSesion();
  },
  "terminar": function () {
    if (!estado.activa) return;
    if (!estado.activa.ejercicios.some(function (x) { return x.series.some(function (y) { return y.hecha; }); }) && !totalCardio(estado.activa).min) { toast("Completa al menos una serie para poder terminar"); return; }
    hojaTerminar();
  },
  "terminar-si": function () {
    cerrarHoja();
    pararDescanso();
    const semana = lunesDe(hoy());
    const rachaAntes = (diasPorSemana()[semana] || 0) >= minimoSemanal();
    const etapaAntes = etapaApix();
    const r = terminarSesion();
    r.etapaNueva = (!r.vacio && !r.duplicado && etapaApix() > etapaAntes) ? etapaApix() : null;   // ¿Apix ha evolucionado?
    guardar();                                       // guarda también la etapa nueva de Apix
    sincronizarAvisosPush();                         // hoy ya has entrenado: se quita el aviso de hoy
    const rachaAhora = (diasPorSemana()[semana] || 0) >= minimoSemanal();
    pilaDeshacer = []; sesionRecuperada = false;
    tab = "inicio"; pintar();
    if (r.vacio) { mensaje("Entreno vacío", "No hay ninguna serie completada, así que no se ha guardado."); return; }
    if (r.duplicado) { abrirHoja(cabeceraHoja("Ya estaba guardado", "") + '<p>Este entreno era idéntico al último que guardaste hoy, así que no se ha duplicado.</p>'); return; }
    sonar(r.ascensos.length ? "rango" : (r.sesion.prs.length ? "record" : "fin"));
    apixDice("celebra", apixEntrenador() ? FRASES_ENTRENADOR.fin : (apixChulo() ? FRASES_CHULO_ENTRENO.fin : "¡Entreno completado! Hoy has cumplido. 🔥"), 3000);
    if (!rachaAntes && rachaAhora) setTimeout(function () { sonar("racha"); }, duracionSonido(r.ascensos.length ? "rango" : "record") * 1000 + 300);
    ofrecerCuenta = tocaOfrecerCuenta();
    if (r.sesion.prs.length || r.ascensos.length) celebrar(r);
    else hojaResumen(r);
    compartirConAmigosAlTerminar(r.sesion);
    // Duelo de entreno: si había uno esperando, este entreno cuenta
    if (DUELOS_ACTIVOS && esPro() && apuntarDuelo(r.sesion)) {
      guardar(); pintar();
      const res = estado.duelo;
      setTimeout(function () { toast("⚔️ Duelo: " + textoResultadoDuelo(res), res.tu >= res.bot ? "ok" : ""); }, 3500);
    }
  },
  // Duelo de entreno contra el bot (modo de prueba)
  "duelo-empezar": function () {
    empezarDuelo(); guardar(); cerrarHoja(); pintar();
    toast("⚔️ Duelo lanzado: tu próximo entreno cuenta.", "ok");
  },
  "duelo-ver": function () { if (estado.duelo && estado.duelo.tu !== null) hojaDuelo(); },
  "duelo-rival": function () { if (estado.duelo && estado.duelo.botSesion) hojaRival(); },
  "duelo-escalera": function () { confirmar = ""; hojaEscalera(); },
  // Deja los duelos a cero: vuelves a Bot Hierro y se borra el recuento (tus entrenos no se tocan)
  "duelo-reiniciar": function () {
    if (!pideConfirmar("duelo-reiniciar", hojaEscalera)) return;
    delete estado.duelo; delete estado.duelos; delete estado.escalera; delete estado.escaleraCompleta;
    guardar(); cerrarHoja(); pintar();
    toast("Duelos reiniciados: vuelves a Bot Hierro.", "ok");
  },
  "cancelar-sesion": function () {
    if (!pideConfirmar("cancelar-sesion", pintarSesion)) return;
    estado.activa = null; pilaDeshacer = []; pararDescanso(); guardar(); pintar();
  },
  "ver-resumen": function () { $("celebra").hidden = true; celebracion = null; hojaResumen(window._resumen); },
  "cerrar-llama": function () { $("celebra").hidden = true; },
  "celebra-sig": function () { if (celebracion && celebracion.i < celebracion.pasos.length - 1) { celebracion.i++; pintarAscenso(); } },
  "sin-accion": function () { },
  "borrar-sesion": function (id) {
    if (!pideConfirmar("borrar-sesion", function () { hojaSesion(id); })) return;
    estado.sesiones = estado.sesiones.filter(function (s) { return s.id !== id; });
    recalcularHistorial();
    guardar(); cerrarHoja(); pintar();
    sincronizarAvisosPush();                         // si era el de hoy, el aviso de hoy vuelve a hacer falta
  },

  // ---------- Temporizador ----------
  "timer-menos": function () { ajustarDescanso(-15); },
  "timer-mas": function () { ajustarDescanso(15); },
  "timer-saltar": function () { pararDescanso(); },
  // Descanso en grande o en pequeño: se recuerda para la próxima vez
  "timer-grande": function () {
    estado.ajustes.timerGrande = !estado.ajustes.timerGrande; guardar();
    $("timer").classList.toggle("grande", !!estado.ajustes.timerGrande);
    apixDescanso();
  },

  // ---------- Progreso ----------
  "periodo": function (d) { periodo = parseInt(d); pintarProgreso(); },
  "borrar-foto": function (id) { pedirBorrarFoto(id); },
  "fotos-lado": function (lado) { ladoFotos = lado; borrarFotoId = null; refrescarFotos(); },
  "foto-espalda": function (id) { cambiarLadoFoto(parseInt(id)).catch(function () { toast("No se ha podido cambiar", "error"); }); },
  "fotos-galeria": function () { guardarFotosGaleria(); },
  "compartir-mes": function () { compartirImagenMes(); },
  "sub-progreso": function (sub) { subProgreso = sub; pintarProgreso(); scrollTo(0, 0); },
  // Ejercicio clave tocado: se enseña su gráfica de 1RM
  "ver-clave": function (id) { ejGrafica = id; metrica = "rm"; diaTocado = ""; hojaEvolucion(); },
  "punto-graf": function (dia) {
    const caja = $("hojaContenido"), altura = caja.scrollTop;
    diaTocado = dia; hojaEvolucion();
    caja.querySelector(".chart").classList.add("quieta");      // sin volver a dibujar la línea en cada toque
    caja.scrollTop = altura;
  },
  "ver-evolucion": function () { diaTocado = ""; hojaEvolucion(); },
  // Músculo tocado en el mapa: se enseñan sus series por semana
  "grupo-progreso": function (g) { grupoVolumen = g; hojaSeriesMusculo(); },
  "metrica": function (m) { metrica = m; hojaEvolucion(); },
  "abrir-peso-objetivo": function () { hojaPesoObjetivo(); },
  "guardar-peso-objetivo": function () {
    const v = pesoDesdeVista(leerNumero($("fPesoObjetivo").value));
    const o = estado.ajustes.pesoObjetivo;
    if (o && o.kg === v) { cerrarHoja(); return; }                       // no has cambiado nada
    const error = revisarPesoObjetivo(v);
    if (error) { $("errPesoObjetivo").innerHTML = frasesSueltas(error); return; }
    ponerPesoObjetivo(v);
    guardar(); cerrarHoja(); pintarProgreso();
  },
  "quitar-peso-objetivo": function () { delete estado.ajustes.pesoObjetivo; guardar(); cerrarHoja(); pintarProgreso(); },
  "guardar-peso": function () {
    const v = pesoDesdeVista(leerNumero($("nuevoPeso").value));
    if (!(v >= 35 && v <= 250)) { $("errPeso").textContent = "Escribe un peso entre 35 y 250 kg."; return; }
    // Por si con este peso llegas a una meta: hay que decirlo aquí, que es donde estás mirando
    const llegas = function () {
      const d = datosPesoObjetivo(null);
      return estado.social.retos.some(function (r) { return retoSano(r) && r.tipo === "peso" && !r.archivado && r.fin >= hoy() && retoConseguido(r); }) || !!(d && d.conseguido);
    };
    const antes = llegas();
    estado.pesoCorporal = estado.pesoCorporal.filter(function (x) { return x.fecha !== hoy(); });
    estado.pesoCorporal.push({ fecha: hoy(), kg: v });
    estado.perfil.peso = v;
    guardar(); pintarProgreso();
    if (!antes && llegas()) toast("🎉 ¡Has llegado a tu meta de peso!", "ok"); else toast("✓ Peso guardado", "ok");
  },

  // ---------- Social ----------
  // Primero se cambia de pestaña (eso abre Social en su pantalla principal) y luego se abre Amigos o Retos
  "ir-amigos": function () { irA("social"); ACCIONES["vista-social"]("amigos"); },
  // Lleva a la tarjeta «Mis retos», en Progreso → Resumen
  "ir-retos": function () {
    subProgreso = "resumen"; irA("progreso"); pintar();
    if ($("misRetos")) $("misRetos").scrollIntoView({ block: "center" });
  },
  // Botón del descanso: pide permiso de notificaciones para oír el final con la app cerrada
  // Soporte (Ajustes): abre el correo con el asunto ya escrito.
  // tipo: "error", "idea", "ejercicio" u "opinion". En los errores se añaden la versión y el móvil para poder arreglarlo.
  "contactar": async function (tipo) {
    const textos = {
      error: ["Error en Apix Gym", "Cuéntame qué ha pasado:"],
      idea: ["Idea para Apix Gym", "¿Qué te gustaría que tuviera la app?"],
      ejercicio: ["Ejercicio para el catálogo", "¿Qué ejercicio falta? Dime su nombre y, si puedes, la máquina o un enlace con un vídeo:"],
      opinion: ["Mi opinión sobre Apix Gym", "¿Qué te parece la app? ¿Qué es lo que más te gusta y qué cambiarías?"],
      marca: ["Publicidad en Apix Gym", "Hola, soy de (nombre de la empresa) y me interesa anunciarme en Apix Gym.\n\nQué vendemos:\nQué tipo de anuncio buscamos:"],
      creador: ["Colaboración como creador", "Hola, hago contenido en (TikTok / Instagram / YouTube) y me gustaría colaborar con Apix Gym.\n\nMi cuenta:\nSeguidores aproximados:"]
    };
    const t = textos[tipo] || textos.error;
    let cuerpo = t[1] + "\n\n\n";
    if (tipo === "error") {
      // La versión es el nombre de la caché del service worker (por ejemplo "apix-gym-2.54.8")
      let version = "?";
      try { const claves = await caches.keys(); version = claves.filter(function (k) { return k.indexOf("apix-gym-") === 0; }).join(", ") || "?"; } catch (err) {}
      cuerpo += "---\nVersión: " + version + "\nMóvil: " + navigator.userAgent;
      const errores = erroresRecientes();
      if (errores.length) {
        cuerpo += "\nErrores recientes:\n" + errores.map(function (x) { return x.f + " · " + x.p + " · " + x.m + " (" + x.d + ")"; }).join("\n");
      }
    }
    location.href = "mailto:" + CORREO_SOPORTE + "?subject=" + encodeURIComponent(t[0]) + "&body=" + encodeURIComponent(cuerpo);
  },
  // Imagen del entreno para redes sociales
  "compartir-imagen": function (id) {
    const s = (id && estado.sesiones.find(function (z) { return z.id === id; })) || estado.sesiones[estado.sesiones.length - 1];
    if (s) compartirImagenEntreno(s);
  },
  // Ajustes fijos de cada máquina
  "editar-ajuste": function (id) { hojaAjusteMaquina(id); },
  "ocultar-aviso-ajuste": function () {
    estado.ajustes.avisoAjusteMaquina = false;
    guardar(); cerrarHoja(); pintar();
    toast("Ya no saldrá. Puedes volver a activarlo en Ajustes → Entrenamiento.");
  },
  "guardar-ajuste": function (id) {
    const texto = $("ajusteTxt").value.trim().slice(0, 80);
    if (!estado.ajustesMaquina) estado.ajustesMaquina = {};
    if (texto) estado.ajustesMaquina[id] = texto; else delete estado.ajustesMaquina[id];
    guardar(); cerrarHoja(); pintar(); toast(texto ? "✓ Ajustes guardados" : "Ajustes borrados", "ok");
  },
  "borrar-ajuste": function (id) {
    if (estado.ajustesMaquina) delete estado.ajustesMaquina[id];
    guardar(); cerrarHoja(); pintar(); toast("Ajustes borrados", "ok");
  },
  // Tutorial de bienvenida
  "tuto-sig": function () { if (pasoTutorial < PASOS_TUTORIAL.length - 1) mostrarTutorial(pasoTutorial + 1); else cerrarTutorial(); },
  "tuto-saltar": function () { cerrarTutorial(); },
  "ver-etapas": function () { hojaEtapas(); },
  "cerrar-aviso-rangos": function () { estado.ajustes.rangosV3Visto = true; guardar(); pintar(); },
  "cerrar-mes-apix": function () { estado.ajustes.resumenMesVisto = mesParaCompartir(); guardar(); pintar(); },
  "cerrar-semana-apix": function () { estado.ajustes.resumenSemanaVisto = semanaDelResumen(hoy()); guardar(); pintar(); },
  "ver-tutorial": function () { cerrarHoja(); mostrarTutorial(0); },
  "aviso-descanso": function () {
    Notification.requestPermission().then(function (p) {
      $("timerAviso").hidden = true;
      if (p === "granted") { sincronizarAvisosPush(); toast("✓ Te avisaré al acabar el descanso", "ok"); }
      else toast("Sin permiso no puedo avisarte con la app cerrada", "error");
    });
  },
  "activar-avisos": function () {
    if (permisoAvisos() === "no") { mensaje("Avisos", "Este navegador no permite avisos. En iPhone, primero añade la app a la pantalla de inicio."); return; }
    if (permisoAvisos() === "granted") {
      // Prueba por push (llega aunque cierres la app). Si no se puede, aviso normal.
      probarAvisoPush("Apix Gym", "Así te llegarán los recordatorios, aunque la app esté cerrada. 💪").then(function (ok) {
        if (!ok) mostrarAviso("Apix Gym", "Así te llegarán los recordatorios. 💪");
      });
      return;
    }
    Notification.requestPermission().then(function (p) {
      if (p === "granted") { toast("✓ Avisos activados", "ok"); mostrarAviso("Apix Gym", "Avisos activados. Te recordaré tus entrenos. 💪"); sincronizarAvisosPush(); }
      else toast("No se han activado los avisos", "error");
      hojaAjustes();
    });
  },
  "vista-carga": function (v) { vistaCarga = v; pintarProgreso(); },
  // ---------- Editar mi perfil social ----------
  "editar-perfil-social": function () { hojaEditarPerfil(true); },
  "perfil-color": function (c) { leerPerfilEd(); perfilEd.color = perfilEd.color === c ? "" : c; hojaEditarPerfil(); },
  "perfil-icono": function (e) { leerPerfilEd(); perfilEd.icono = e; hojaEditarPerfil(); },
  "perfil-quitar-foto": function () { leerPerfilEd(); perfilEd.foto = ""; hojaEditarPerfil(); },
  "guardar-perfil-social": async function () {
    leerPerfilEd();
    estado.ajustes.perfilSocial = { bio: perfilEd.bio, color: perfilEd.color, icono: perfilEd.icono, marcas: perfilEd.marcas, foto: perfilEd.foto || "" };
    perfilEd = null;
    guardar(); cerrarHoja(); pintar(); toast("✓ Perfil guardado", "ok");
    await actualizarPerfilPublico();                 // tus amigos lo verán la próxima vez que entren
  },
  "ver-racha": function () { hojaRacha(); },
  "ver-mas-entrenos": function () { entrenosVisibles += 12; pintarSocial(); },
  "vista-social": function (v) { vistaSocial = v; confirmar = ""; window.scrollTo(0, 0); pintarSocial(); entradaSuave(); },

  // ---------- Social con cuenta en la nube ----------
  "social-recargar": async function () { socialNube.error = ""; socialNube.cargado = false; pintarSocial(); },
  "social-solicitar": async function () {
    const r = await solicitarAmistadNube($("nombreAmigo").value);
    if (!r.ok) { ponError("amigoError", r.msg); return; }
    toast(r.msg, "ok"); await cargarSocialNube(); pintarSocial();
  },
  "social-invitar": function () {
    compartirTexto("Añádeme en Apix Gym", "¡Añádeme como amigo en Apix Gym! Mi usuario es @" + estado.perfil.usuario + ". Abre el enlace:", URL_APP + "#u=" + encodeURIComponent(estado.perfil.usuario));
  },
  "social-aceptar": async function (id) {
    const r = await aceptarAmistadNube(id);
    if (!r.ok) { mensaje("No se ha podido aceptar", r.msg); return; }
    toast("✓ Ahora sois amigos", "ok"); await cargarSocialNube(); pintarSocial();
  },
  "social-borrar": async function (id) {
    const r = await borrarAmistadNube(id);
    if (!r.ok) { mensaje("No se ha podido borrar", r.msg); return; }
    await cargarSocialNube(); pintarSocial();
  },
  "social-quitar": async function (id) {
    if (!pideConfirmar("social-quitar" + id, repintarSocial)) return;
    const r = await borrarAmistadNube(id);
    if (!r.ok) { mensaje("No se ha podido quitar", r.msg); return; }
    if (hojaSocial && hojaSocial.id === id) { hojaSocial = null; cerrarHoja(); }
    if (vistaSocial === "perfil" && perfilSocial === id) vistaSocial = "amigos";
    toast("Amigo quitado", "ok"); await cargarSocialNube(); pintarSocial();
  },
  "social-publicar": async function () {
    const s = estado.sesiones[estado.sesiones.length - 1];
    if (!s) return;
    const r = await publicarNube(s.prs.length ? "record" : "entreno", textoSesion(s), detalleSesion(s));
    if (!r.ok) { mensaje("No se puede publicar", r.msg); return; }
    s.publicadaNube = true; guardar(); toast("✓ Compartido con tus amigos", "ok");
    await cargarSocialNube(); pintarSocial();
  },
  // Reaccionar a una publicación. Si pulsas la reacción que ya tenías, se quita.
  "social-reaccion": async function (id, emoji) {
    const p = postPorId(id);
    if (!p) return;
    const mia = p.reacciones.find(function (x) { return x.u === nube.id; });
    const quitar = mia && mia.r === emoji;
    p.reacciones = p.reacciones.filter(function (x) { return x.u !== nube.id; });
    if (!quitar) p.reacciones.push({ u: nube.id, r: emoji });          // se pinta al momento y luego se guarda
    repintarSocial();
    const r = await reaccionarNube(id, quitar ? "" : emoji);
    if (!r.ok) { toast("No se pudo guardar la reacción"); await cargarSocialNube(); repintarSocial(); }
  },
  // Abre el perfil (página entera) de un amigo o el tuyo ("yo")
  "ver-amigo": function (id) {
    if (estado.modo === "demo" || !conectado()) return;
    perfilSocial = id; vistaSocial = "perfil"; confirmar = ""; cerrarHoja();
    tab = "social"; window.scrollTo(0, 0); pintar(); entradaSuave();
  },
  "ver-post": function (id) { hojaPost(id); },
  "historial-mas": function () { semanasHistorial += 8; pintarProgreso(); },
  "social-borrar-post": async function (id) {
    if (!pideConfirmar("social-borrar-post" + id, repintarSocial)) return;
    const r = await borrarPublicacionNube(id);
    if (!r.ok) { mensaje("No se ha podido borrar", r.msg); return; }
    if (hojaSocial && hojaSocial.id === id) { hojaSocial = null; cerrarHoja(); }
    await cargarSocialNube(); repintarSocial();
  },
  "social-denunciar": function (id) { hojaDenunciaNube(id); },
  "social-moderar": function (id, usuario) { hojaModerar(id, usuario); },
  "social-bloquear": async function (id, usuario) {
    const r = await bloquearNube(id, usuario);
    if (!r.ok) { mensaje("No se ha podido bloquear", r.msg); return; }
    hojaSocial = null; cerrarHoja();
    if (vistaSocial === "perfil" && perfilSocial === id) vistaSocial = "amigos";
    toast("✓ Usuario bloqueado", "ok"); await cargarSocialNube(); if (tab === "social") pintarSocial();
  },
  "social-desbloquear": async function (id) { desbloquearNube(id); toast("Usuario desbloqueado"); await cargarSocialNube(); if (tab === "social") pintarSocial(); },
  "social-denunciar-usuario": function (id, usuario) { hojaDenunciaUsuario(id, usuario); },
  "social-enviar-denuncia-usuario": async function (id, usuario) {
    const marcado = document.querySelector('input[name="motivo"]:checked');
    if (!marcado) { ponError("denError", "Elige un motivo."); return; }
    const motivo = MOTIVOS_DENUNCIA[marcado.value] + ($("denDetalle").value.trim() ? ": " + $("denDetalle").value.trim() : ""), bloquear = $("denBloquear").checked;
    ocupado(true, "Enviando…");
    const r = await denunciarUsuarioNube(id, usuario, motivo);
    ocupado(false, "Enviar denuncia");
    if (!r.ok) { ponError("denError", r.msg); return; }
    if (bloquear) await ACCIONES["social-bloquear"](id, usuario); else cerrarHoja();
    toast("✓ Denuncia enviada. Gracias.", "ok");
  },
  "social-enviar-denuncia": async function (id) {
    const marcado = document.querySelector('input[name="motivo"]:checked');
    if (!marcado) { ponError("denError", "Elige un motivo."); return; }
    const motivo = MOTIVOS_DENUNCIA[marcado.value] + ($("denDetalle").value.trim() ? ": " + $("denDetalle").value.trim() : "");
    const r = await denunciarNube(id, motivo);
    if (!r.ok) { ponError("denError", r.msg); return; }
    ocultarPost(id); guardar();                                  // se oculta para ti, también la próxima vez
    cerrarHoja(); toast("✓ Denuncia enviada. Gracias.", "ok"); pintarSocial();
  },
  "like": function (id) {
    const p = estado.social.posts.find(function (x) { return x.id === id; });
    const i = p.likes.indexOf(miId());
    if (i >= 0) p.likes.splice(i, 1); else p.likes.push(miId());
    guardar(); pintarSocial();
  },
  "comentar": function (id) {
    const campo = $("com-" + id);
    const r = comentar(id, campo.value);
    if (!r.ok) { campo.value = ""; campo.placeholder = r.msg; campo.focus(); return; }
    guardar(); pintarSocial();
  },
  "borrar-post": function (id) {
    if (!pideConfirmar("borrar-post" + id, pintarSocial)) return;
    estado.social.posts = estado.social.posts.filter(function (x) { return x.id !== id; });
    guardar(); pintarSocial();
  },
  "denunciar": function (id) { hojaDenuncia(id); },
  "enviar-denuncia": function (id) {
    const marcado = document.querySelector('input[name="motivo"]:checked');
    const r = denunciar(id, marcado ? marcado.value : "", $("denDetalle").value);
    if (!r.ok) { ponError("denError", r.msg); return; }
    guardar(); cerrarHoja(); pintarSocial();
  },
  "publicar-ultimo": function () {
    const s = estado.sesiones[estado.sesiones.length - 1];
    if (s.compartida) { mensaje("Ya compartido", "Tu último entreno ya está publicado."); return; }
    const r = publicar("entreno", textoSesion(s));
    if (!r.ok) { mensaje("No se puede publicar", r.msg); return; }
    s.compartida = true; guardar();
    postNuevo = estado.social.posts[0].id;
    pintarSocial();
    toast("✓ Guardado en tu diario", "ok");
    setTimeout(function () { postNuevo = ""; }, 2000);
  },
  "compartir-fuera": function (id) {
    const s = (id && estado.sesiones.find(function (z) { return z.id === id; })) || estado.sesiones[estado.sesiones.length - 1];
    if (!s) return;
    const texto = "💪 " + textoSesion(s) + " en Apix Gym" + (rachaSemanas() > 1 ? " · racha de " + rachaSemanas() + " semanas 🔥" : "");
    compartirTexto("Mi entreno", texto, URL_APP);
  },
  "compartir-tarjeta": function () {
    const p = puedeCompartirTarjeta();
    if (!p.ok) { mensaje("No se puede compartir", p.msg); return; }
    compartirTexto("Añádeme en Apix Gym", "¡Añádeme como amigo en Apix Gym! Abre el enlace:", enlaceTarjeta());
  },
  "anadir-amigo-real": function () {
    const r = anadirAmigoReal($("codigoAmigo").value);
    if (!r.ok) { toast(r.msg, "error"); return; }
    guardar(); pintarSocial(); toast("✓ " + r.msg, "ok");
  },
  "quitar-amigo-real": function (uid) {
    if (!pideConfirmar("quitar-amigo-real" + uid, pintarSocial)) return;
    quitarAmigoReal(uid); guardar(); pintarSocial(); toast("Amigo quitado");
  },
  "anadir-amigo": function (u) {
    if (!estado.social.amigos.includes(u) && usuarioDemo(u)) estado.social.amigos.push(u);
    guardar(); const t = $("buscarUsuario").value; pintarSocial(); $("buscarUsuario").value = t; resultadosUsuarios(t);
  },
  "quitar-amigo": function (u) { estado.social.amigos = estado.social.amigos.filter(function (x) { return x !== u; }); guardar(); pintarSocial(); },
  "bloquear": function (u) {
    estado.social.amigos = estado.social.amigos.filter(function (x) { return x !== u; });
    if (!estado.social.bloqueados.includes(u)) estado.social.bloqueados.push(u);
    guardar(); pintarSocial();
  },
  "desbloquear": function (u) { estado.social.bloqueados = estado.social.bloqueados.filter(function (x) { return x !== u; }); guardar(); pintarSocial(); },
  "nuevo-reto": function (todos) { retoAnterior = ""; hojaReto(todos === "todos"); },
  "reto-elegir": function (i) { formReto = sugerenciasRetos()[Number(i)]; hojaAjustarReto(); },
  "reto-tipo": function (tipo) {
    if (tipo === "marca") {
      const lista = ejerciciosParaReto();      // el primero que no tenga ya un reto en marcha
      formReto = retoDeMarca(lista.find(function (id) { return !revisarReto(retoDeMarca(id)).error; }) || lista[0]);
    }
    else if (tipo === "peso") formReto = retoDePeso(sentidoPeso() || 1);
    else if (tipo === "entrenos") formReto = retoDeEntrenos();
    else if (tipo === "cardio") formReto = retoDeCardio();
    else formReto = { tipo: tipo, meta: 4, semanas: 4 };         // semanas sin fallar o récords
    hojaAjustarReto();
  },
  "reto-paso": function (id, paso) {
    const n = leerNumero($(id).value) || 0;
    $(id).value = numero(Math.round(Math.max(id === "rReps" ? 1 : 0, Math.min(id === "rReps" ? 30 : 9999, n + Number(paso))) * 100) / 100);
    leerReto(); avisarReto();
  },
  "reto-semanas": function (n) {
    leerReto();
    formReto.meta = metaParaSemanas(formReto, Number(n));
    formReto.semanas = Number(n);
    hojaAjustarReto();
  },
  "reto-sentido": function (s) { formReto = retoDePeso(Number(s)); hojaAjustarReto(); },
  "crear-reto": function () {
    leerReto();
    if (revisarReto(formReto).error) { avisarReto(); return; }
    if (formReto.id) {
      // Cambiar la meta: se conserva lo que llevas y el día en que empezó
      formReto.fin = finDelReto(formReto);
      estado.social.retos = estado.social.retos.map(function (r) { return r.id === formReto.id ? formReto : r; });
    } else {
      estado.social.retos.unshift(prepararReto(formReto));
      const viejo = estado.social.retos.find(function (r) { return r.id === retoAnterior; });
      if (viejo) viejo.archivado = true;      // el conseguido pasa a «Retos terminados»
    }
    formReto = null; retoAnterior = ""; retoAbierto = "";
    guardar(); cerrarHoja(); ACCIONES["ir-retos"]();
  },
  "reto-cambiar": function (id) { retoAnterior = ""; formReto = Object.assign({}, estado.social.retos.find(function (r) { return r.id === id; })); hojaAjustarReto(); },
  "reto-siguiente": function (id) { retoAnterior = id; formReto = retoSiguiente(estado.social.retos.find(function (r) { return r.id === id; })); hojaAjustarReto(); },
  "reto-pesarme": function () { subProgreso = "cuerpo"; pintar(); $("nuevoPeso").scrollIntoView({ block: "center" }); $("nuevoPeso").focus(); },
  "reto-menu": function (id) { retoAbierto = retoAbierto === id ? "" : id; confirmar = ""; pintar(); },
  "borrar-reto": function (id) {
    if (!pideConfirmar("reto-" + id, pintar)) return;
    estado.social.retos = estado.social.retos.filter(function (r) { return r.id !== id; });
    retoAbierto = ""; guardar(); pintar();
  },

  // ---------- Ajustes ----------
  "tema": function (t) { estado.ajustes.tema = t; guardar(); aplicarTema(); hojaAjustes(); },
  "estilo": function (x) { estado.ajustes.estilo = x; guardar(); aplicarTema(); pintar(); hojaAjustes(); },
  "cuerpo": function (x) { estado.ajustes.cuerpo = x; guardar(); guardarFotosRutina(); pintar(); hojaAjustes(); },
  // Pantalla «Editar perfil» de Ajustes (lo demás de Ajustes se guarda solo al cambiarlo)
  "guardar-perfil": async function () {
    const p = leerPerfil(estado.perfil.edad);
    if (!p) { $("fError").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    // Con cuenta en la nube, el usuario es único: se comprueba antes de cambiarlo
    if (conectado() && p.usuario !== estado.perfil.usuario) {
      const u = await ponerUsuarioNube(p.usuario);
      if (!u.ok) { if (!$("fError")) return; $("fError").textContent = u.msg; $("fError").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    }
    if (p.peso !== estado.perfil.peso) {
      estado.pesoCorporal = estado.pesoCorporal.filter(function (x) { return x.fecha !== hoy(); });
      estado.pesoCorporal.push({ fecha: hoy(), kg: p.peso });
    }
    p.uid = estado.perfil.uid;                       // el identificador nunca cambia
    // Si cambias los «días por semana», los días elegidos en «Mi semana» se recolocan para que coincidan
    p.diasSemana = Array.isArray(estado.perfil.diasSemana) && estado.perfil.diasSemana.length === p.dias ? estado.perfil.diasSemana : calendarioPorDefecto(p.dias);
    if (p.dias !== estado.perfil.dias) estado.ajustes.diasEntreno = p.diasSemana.slice();
    estado.perfil = p;
    guardar(); pintar();
    $("aOk").textContent = tr("Cambios guardados.");
  },
  "exportar": function () { hojaExportar(); },
  // Quita la tarjeta de ajustes recomendados (se puede volver a activar en Ajustes)
  "ocultar-sugerencias": function () {
    estado.ajustes.sugerencias = false; guardar(); pintar();
    toast("Listo. Puedes volver a activarlos en Ajustes.", "ok");
  },
  "pruebas": function () { pararDescanso(); hojaPruebas(); },
  "abrir-piloto": function () { hojaPiloto(); },
  // Informe de la prueba piloto (antes se llamaba igual que "informar-problema" y lo pisaba)
  "guardar-informe-piloto": function () {
    const t = $("probTexto").value.trim();
    if (t.length < 5) { $("probError").textContent = "Describe el problema en al menos 5 caracteres."; return; }
    estado.metricas.problemas.push({ fecha: new Date().toISOString(), tipo: $("probTipo").value, texto: t.slice(0, 500), pantalla: tab });
    guardar(); hojaPiloto();
  },
  "abrir-importar": function () { confirmar = ""; hojaImportar(); },
  "abrir-otra-app": function () { hojaOtraApp(); },
  // ----- Cardio -----
  "abrir-cardio": function (destino) { hojaCardio(destino); },
  // ----- Estiramientos -----
  "abrir-estiramientos": function () { hojaEstiramientos(); },
  "empezar-estiramientos": function () { empezarEstiramientos(); },
  "pausa-estiramientos": function () { if (!est) return; est.pausa = !est.pausa; pintarEstiramiento(); },
  "siguiente-estiramiento": function () { if (est) siguienteEstiramiento(); },
  "editar-cardio": function (i) {
    formCardio = { destino: "sesion", id: estado.activa.cardio[Number(i)].id, editar: Number(i) };
    hojaCardio();
  },
  "cardio-tipo": function (id) { formCardio.id = id; hojaCardio(); },
  // «Cambiar»: vuelve a la lista sin perder los minutos que ya has puesto
  "cardio-otra": function () { formCardio.min = leerCardio().min; formCardio.id = ""; hojaCardio(); },
  // Botones − y +
  "cardio-paso": function (id, paso) {
    const n = parseFloat($(id).value.replace(",", ".")) || 0;
    const minimo = id === "cMin" ? 1 : 0, maximo = { cMin: 300, cKm: usaMillas() ? 62 : 100, cNivel: 30, cInc: 30 }[id];
    const nuevo = pasoNumero(n, Number(paso), minimo, maximo);
    $(id).value = nuevo ? numero(nuevo) : "";           // en 0, el dato opcional se queda vacío
    actualizarRitmo();
  },
  "guardar-cardio": function () {
    const c = leerCardio();
    const error = errorCardio(c);
    if (error) { $("cardioError").textContent = tr(error); return; }
    if (formCardio.destino === "sesion" && estado.activa) {
      copiaSesion();
      if (formCardio.editar >= 0) estado.activa.cardio[formCardio.editar] = c;
      else estado.activa.cardio = (estado.activa.cardio || []).concat([c]);
      guardar(); cerrarHoja(); pintarSesion();
      toast(formCardio.editar >= 0 ? "Cardio actualizado" : "Cardio añadido al entreno");
      return;
    }
    // Entreno solo de cardio: se guarda ya, como un entreno terminado
    const etapaAntes = etapaApix();
    const sesion = guardarCardioSuelto(c);
    const r = { sesion: sesion, anterior: null, ascensos: [], etapaNueva: etapaApix() > etapaAntes ? etapaApix() : null };
    guardar(); sincronizarAvisosPush();
    tab = "inicio"; pintar();
    sonar("fin");
    hojaResumen(r);
    compartirConAmigosAlTerminar(sesion);
  },
  "quitar-cardio": function (i) {
    copiaSesion(); estado.activa.cardio.splice(Number(i), 1);
    guardar(); pintarSesion(); toast("Cardio quitado. Puedes deshacerlo arriba.");
  },
  "quitar-cardio-sesion": function (id, i) {
    const s = estado.sesiones.find(function (x) { return x.id === id; });
    if (!s || !s.cardio) return;
    s.cardio.splice(Number(i), 1);
    if (!s.cardio.length) delete s.cardio;
    else if (soloCardio(s)) s.duracion = Math.min(300, totalCardio(s).min);
    recalcularHistorial(); guardar(); hojaSesion(id); pintar();
  },
  "importar-otra-app": function () {
    if (!otraApp) return;
    const r = sesionesDeOtraApp(otraApp.leido, otraApp.mapa, otraApp.libras);
    // Si no queda ningún entreno que traer, se avisa en vez de decir «Se han traído 0 entrenos»
    if (!r.sesiones.length) {
      otraApp = null; cerrarHoja();
      mensaje("No se ha importado nada", "No había series válidas en el archivo o ya tenías esos entrenos.");
      return;
    }
    estado.sesiones = estado.sesiones.concat(r.sesiones);
    recalcularHistorial(); guardar();
    otraApp = null; cerrarHoja(); tab = "inicio"; pintar();
    mensaje("¡Entrenos importados!", r.sesiones.length === 1 ? "Se ha traído 1 entreno. Tus rangos, récords y racha ya lo tienen en cuenta." : "Se han traído " + r.sesiones.length + " entrenos. Tus rangos, récords y racha ya los tienen en cuenta.");
  },
  "importar": async function () {
    const r = validarImport(textoCopia || $("importTxt").value);
    if (!r.ok) { ponError("importError", r.msg); return; }
    if (!pideConfirmar("importar", function () { $("hojaContenido").querySelector('[data-act="importar"]').textContent = "Pulsa otra vez para sustituir tus datos"; })) return;
    guardarRescate(estado, "sustituido");
    estado = r.datos; recalcularHistorial(); guardar(); cerrarHoja(); tab = "inicio"; pintar();
    textoCopia = "";
    let fotos = "";
    if (r.fotos.length) {
      try { await restaurarFotos(r.fotos); fotos = " Tus fotos de progreso también están."; }
      catch (e) { fotos = " Las fotos no se han podido guardar: no borres el archivo."; }
    }
    mensaje("Datos importados", (estado.sesiones.length === 1 ? "Se ha importado 1 entreno." : "Se han importado " + estado.sesiones.length + " entrenos.") + fotos);
  },
  "editar-sesion": function (id) { hojaEditarSesion(id); },
  "corr-tiempo": function (min) { leerCorreccion(); correccion.duracion = Math.min(600, Math.max(5, (correccion.duracion || 0) + Number(min))); pintarCorreccion(); },
  "corr-hecha": function (ei, si) { leerCorreccion(); const x = correccion.ejercicios[ei].series[si]; x.hecha = !x.hecha; pintarCorreccion(); },
  "corr-serie": function (ei) { leerCorreccion(); anadirSerieBorrador(correccion, Number(ei)); pintarCorreccion(); },
  "corr-quitar": function (ei) { leerCorreccion(); const x = correccion.ejercicios[ei]; if (x.quitado) delete x.quitado; else x.quitado = true; pintarCorreccion(); },
  "corr-cancelar": function () { const id = correccion.id; correccion = null; hojaSesion(id); },
  "guardar-edicion": function () {
    leerCorreccion();
    const id = correccion.id;
    const fallo = aplicarCorreccion(estado.sesiones.find(function (x) { return x.id === id; }), correccion);
    if (fallo) { $("edError").textContent = fallo; return; }
    correccion = null;
    guardar(); hojaSesion(id); pintar(); toast("✓ Entreno corregido", "ok");
  },
  "copiar-export": function () {
    const t = $("exportTxt");
    navigator.clipboard.writeText(t.value).then(function () { $("copiaOk").textContent = "Copiado."; })
      .catch(function () { t.select(); $("copiaOk").textContent = "Texto seleccionado: cópialo con Ctrl+C o mantén pulsado."; });
  },
  "cerrar-sesion": function () {
    if (conectado()) { hojaCerrarSesion(""); return; }
    // Sin cuenta, los datos solo están en este móvil: no se borra nada
    cerrarHoja(); pararDescanso(); $("tabs").hidden = true;
    $("app").innerHTML = '<div class="welcome">' + insignia(8, "logo") + '<h1>Sesión cerrada</h1><p class="muted">Tus datos siguen guardados en este dispositivo.</p><button class="btn" data-act="volver-a-entrar">Volver a entrar</button></div>';
  },
  // Con cuenta: primero se guarda todo en la nube y, solo si ha ido bien, se vacía este móvil
  "cerrar-sesion-si": async function () {
    let fallo = estado.activa ? falloCerrarSesion({ ok: true }, estado, nube) : "";
    if (fallo) { hojaCerrarSesion(fallo); return; }
    const boton = document.querySelector('[data-act="cerrar-sesion-si"]');
    if (boton) { boton.disabled = true; boton.textContent = tr("Guardando tus entrenos…"); }
    // Al subir la copia se puede apuntar otro cambio pequeño: se repite hasta que no quede nada pendiente
    let r = await sincronizarNube();
    for (let i = 0; i < 3 && r.ok && r.hecho !== "elegir" && (nube.pendiente || nubeOcupada); i++) {
      await new Promise(function (ok) { setTimeout(ok, 400); });
      r = await sincronizarNube();
    }
    if (r.ok && r.hecho === "elegir") { hojaConflictoNube(r.copia); return; }
    fallo = nubeOcupada ? falloCerrarSesion({ ok: false }, estado, nube) : falloCerrarSesion(r, estado, nube);
    if (fallo) { hojaCerrarSesion(fallo); return; }
    await borrarAvisosPush();
    await salirNube();
    socialNube = { cargado: false, cargando: false, error: "", amigos: [], recibidas: [], enviadas: [], posts: [] };
    estado = null; borrarAlmacenamiento(); tab = "inicio";
    cerrarHoja(); pararDescanso(); pintar(); window.scrollTo(0, 0);
    toast("✓ Sesión cerrada", "ok");
  },
  "mudanza": function () { if (estado.modo === "demo") { location.href = URL_NUEVA; return; } hojaMudanza(); },   // el invitado no tiene nada que llevarse
  // Antes de ir a la app nueva se guarda lo último en la nube y se quitan los avisos de esta (para no recibirlos dos veces)
  "mudanza-ir": async function () {
    const r = await sincronizarNube();
    if (!r.ok) { mensaje("Nube", r.msg); return; }
    if (r.hecho === "elegir") { hojaConflictoNube(r.copia); return; }
    await borrarAvisosPush();
    location.href = URL_NUEVA;
  },
  "volver-a-entrar": function () { pintar(); },
  "borrar-todo": async function () {
    if (!pideConfirmar("borrar-todo", hojaAjustes)) return;
    // Si hay cuenta en la nube, se borra primero allí. Si falla, no se borra nada (así se puede reintentar).
    if (conectado()) {
      toast("Borrando tu cuenta de la nube…");
      const r = await borrarCuentaNube();
      if (!r.ok) { mensaje("No se ha podido borrar", r.msg + " No se ha borrado nada."); return; }
    }
    await borrarAvisosPush();
    // Las fotos de progreso también se borran (están aparte, en IndexedDB)
    try { indexedDB.deleteDatabase(FOTOS_BD); } catch (e) { }
    estado = null; borrarAlmacenamiento();
    cerrarHoja(); pararDescanso(); pintar();
  },

  // ---------- Cuenta en la nube ----------
  "abrir-cuenta": function (modo) { hojaCuenta(modo); },
  "cuenta-crear": async function () {
    const email = $("cEmail").value.trim().toLowerCase(), pass = $("cPass").value;
    const usuario = $("cUsuario").value.trim().toLowerCase();
    let fallo = revisarCuenta(email, pass, true);
    if (!fallo && !FORMATO_USUARIO.test(usuario)) fallo = "El usuario debe tener de 3 a 20 letras minúsculas, números, puntos o guiones bajos (sin espacios).";
    if (!fallo && !$("cAcepto").checked) fallo = "Para crear la cuenta, marca la casilla de la política de privacidad.";
    if (fallo) return errorCuenta(fallo);
    ocupado(true, "Comprobando el usuario…");
    const libre = await usuarioLibreNube(usuario);
    if (libre.ok && !libre.libre) { ocupado(false, "Crear cuenta"); return errorCuenta("El usuario «" + usuario + "» ya está cogido. Prueba con otro."); }
    ocupado(true, "Creando cuenta…");
    const r = await crearCuentaNube(email, pass, usuario);
    ocupado(false, "Crear cuenta");
    if (!r.ok) return errorCuenta(r.msg);
    if (estado) { estado.perfil.usuario = usuario; estado.ajustes.privacidadAceptada = hoy() + " v" + VERSION_PRIVACIDAD + " nube"; guardar(); }
    // Si repite el mismo correo con otra contraseña, el servidor se queda con la primera: se cambia al confirmar
    if (r.confirmar) {
      const otraPass = !!passAnterior[email] && passAnterior[email] !== pass;
      passAnterior[email] = passAnterior[email] || pass;
      cuentaEnEspera = { email: email, pass: pass, tipo: "signup", usuario: usuario, otraPass: otraPass };
      hojaCodigo(email, "signup"); return;
    }
    socialNube = { cargado: false, cargando: false, error: "", amigos: [], recibidas: [], enviadas: [], posts: [] };
    cerrarHoja(); toast("✓ Cuenta creada", "ok");
    await sincronizarYAvisar(true);
    invitacionPendienteNube();
  },
  // Escribe el código del correo: activa la cuenta nueva o deja elegir otra contraseña
  "cuenta-codigo": async function () {
    if (!cuentaEnEspera) { hojaCuenta("entrar"); return; }
    const espera = cuentaEnEspera, codigo = limpiarCodigo($("cCodigo").value);
    // Sin código y con cuenta nueva: puede que haya usado el enlace de un correo antiguo. Se prueba a entrar.
    const porEnlace = !codigo && !$("cCodigo").value.trim() && espera.pass;
    if (!codigo && !porEnlace) return errorCuenta("Escribe el código que te hemos enviado.");
    ocupado(true, "Comprobando…");
    const r = porEnlace ? await entrarNube(espera.email, espera.pass) : await comprobarCodigoNube(espera.email, codigo, espera.tipo);
    ocupado(false, "Confirmar");
    if (!r.ok) return errorCuenta(porEnlace ? "Escribe el código que te hemos enviado." : r.msg);
    cuentaEnEspera = null;
    if (espera.tipo === "recovery") { nuevaPorCodigo = true; hojaCuenta("nueva", "Escribe tu nueva contraseña."); return; }
    socialNube = { cargado: false, cargando: false, error: "", amigos: [], recibidas: [], enviadas: [], posts: [] };
    cerrarHoja(); toast("✓ Cuenta activada", "ok");
    if (espera.otraPass && !porEnlace) await cambiarContrasenaNube(espera.pass);
    // Si se registró dos veces, el servidor puede tener el primer usuario que escribió: vale el último
    if (espera.usuario) {
      const u = await leerUsuarioNube();
      if (u.ok && u.usuario !== espera.usuario) await ponerUsuarioNube(espera.usuario);
    }
    await sincronizarYAvisar(true);
    invitacionPendienteNube();
  },
  // Vuelve al formulario para escribir bien el correo (el usuario sigue puesto)
  "cuenta-otro-correo": function () {
    const espera = cuentaEnEspera || { email: "", tipo: "signup" };
    const modo = espera.tipo === "recovery" ? "olvido" : (espera.usuario ? "crear" : "entrar");
    cuentaEnEspera = null; hojaCuenta(modo);
    $("cEmail").value = espera.email; $("cEmail").focus();
  },
  "cuenta-reenviar": async function () {
    if (!cuentaEnEspera) return;
    const r = cuentaEnEspera.tipo === "recovery" ? await olvidoNube(cuentaEnEspera.email) : await reenviarNube(cuentaEnEspera.email);
    if (r.ok) toast("✓ Código enviado otra vez", "ok"); else errorCuenta(r.msg);
  },
  "cuenta-usuario": async function () {
    const usuario = $("cUsuario").value.trim().toLowerCase();
    ocupado(true, "Guardando…");
    const r = await ponerUsuarioNube(usuario);
    ocupado(false, "Guardar usuario");
    if (!r.ok) return errorCuenta(r.msg);
    if (estado) { estado.perfil.usuario = usuario; guardar(); }
    cerrarHoja(); toast("✓ Usuario guardado", "ok");
  },
  "cuenta-entrar": async function () {
    const email = $("cEmail").value.trim().toLowerCase(), pass = $("cPass").value;
    const fallo = revisarCuenta(email, pass, false);
    if (fallo) return errorCuenta(fallo);
    ocupado(true, "Entrando…");
    const r = await entrarNube(email, pass);
    ocupado(false, "Iniciar sesión");
    if (!r.ok) {
      // Si aún no ha confirmado el correo, le explicamos qué hacer
      if (r.msg.indexOf("confirmar tu correo") >= 0) { cuentaEnEspera = { email: email, pass: pass, tipo: "signup" }; hojaCodigo(email, "signup"); return; }
      return errorCuenta(r.msg);
    }
    socialNube = { cargado: false, cargando: false, error: "", amigos: [], recibidas: [], enviadas: [], posts: [] };
    cerrarHoja(); toast("✓ Sesión iniciada", "ok");
    await sincronizarYAvisar(true);
    sincronizarAvisosPush();                         // al cerrar sesión se quitaron los avisos de este móvil
    invitacionPendienteNube();
  },
  "cuenta-olvido": async function () {
    const email = $("cEmail").value.trim().toLowerCase();
    if (!correoValido(email)) return errorCuenta("Escribe tu correo electrónico.");
    ocupado(true, "Enviando…");
    const r = await olvidoNube(email);
    ocupado(false, "Enviarme un código");
    if (!r.ok) return errorCuenta(r.msg);
    cuentaEnEspera = { email: email, tipo: "recovery" };
    hojaCodigo(email, "recovery");
  },
  "cuenta-nueva": async function () {
    const pass = $("cPass").value;
    if (pass.length < 8) return errorCuenta("La contraseña necesita al menos 8 caracteres.");
    ocupado(true, "Guardando…");
    const r = await cambiarContrasenaNube(pass);
    ocupado(false, "Guardar contraseña");
    if (!r.ok) return errorCuenta(r.msg);
    if (!enAppInstalada() && !estado && !nuevaPorCodigo) {
      // Estamos en el navegador (enlace del correo): la sesión no sirve en la app instalada
      await salirNube();
      pantallaVueltaCorreo("✓ Contraseña cambiada", "Ahora abre la app Apix Gym e inicia sesión con tu nueva contraseña. Ya puedes cerrar esta pestaña.");
      return;
    }
    cerrarHoja(); toast("✓ Contraseña cambiada", "ok");
    const avisar = nuevaPorCodigo; nuevaPorCodigo = false;
    await sincronizarYAvisar(avisar);
  },
  "enlace-entrar": async function () { if (vueltaEnEspera) { cerrarHoja(); await entrarConEnlace(); } },
  "nube-sync": function () { sincronizarYAvisar(true); },
  "nube-salir": async function () {
    await salirNube();
    socialNube = { cargado: false, cargando: false, error: "", amigos: [], recibidas: [], enviadas: [], posts: [] };
    toast("Sesión de la nube cerrada. Tus datos siguen en este móvil.", "ok");
    if (estado) hojaAjustes();
  },
  "nube-usar-nube": function () {
    if (!copiaEnEspera) return;
    const r = usarCopiaNube(copiaEnEspera);
    copiaEnEspera = null; cerrarHoja();
    if (!r.ok) { mensaje("No se ha podido cargar", r.msg); return; }
    tab = "inicio"; pintar(); toast("✓ Datos cargados desde la nube", "ok");
  },
  "nube-juntar": async function () {
    if (!copiaEnEspera) return;
    const r = juntarConNube(copiaEnEspera);
    copiaEnEspera = null; cerrarHoja();
    if (!r.ok) { mensaje("No se han podido juntar", r.msg); return; }
    pintar();
    const s = await subirElegidoNube();
    if (s.ok) toast("✓ Juntados: " + estado.sesiones.length + " " + plural(estado.sesiones.length, "entreno", "entrenos"), "ok"); else mensaje("No se ha podido subir", s.msg);
  },
  "usar-rescate": function () {
    if (estado && !pideConfirmar("usar-rescate", function () { hojaAjustes(); })) return;
    const r = usarRescate();
    if (!r.ok) { mensaje("No se ha podido recuperar", r.msg); return; }
    try { localStorage.removeItem(CLAVE_DANADO); } catch (e) { }
    cerrarHoja(); tab = "inicio"; pintar();
    toast("✓ Recuperados: " + estado.sesiones.length + " " + plural(estado.sesiones.length, "entreno", "entrenos"), "ok");
  },
  "guardar-danado": function () { descargarCopia(localStorage.getItem(CLAVE_DANADO) || "", "apix-gym-danado-" + hoy() + ".txt"); },
  "nube-usar-movil": async function () {
    if (copiaEnEspera && datosValidos(copiaEnEspera.datos)) guardarRescate(copiaEnEspera.datos, "sustituido");      // lo que se va a pisar
    copiaEnEspera = null; cerrarHoja();
    toast("Subiendo los datos de este móvil…");
    const r = await subirElegidoNube();
    if (r.ok) toast("✓ Guardado en la nube", "ok"); else mensaje("No se ha podido subir", r.msg);
  }
};

// Al terminar un entreno: si tienes cuenta y «Mostrar mis entrenos» activado, tus amigos lo ven en Actividad
function puedeCompartirSolo() {
  return conectado() && estado.modo !== "demo" && estado.ajustes.compartir !== false && estado.perfil.edad >= 16 && estado.ajustes.privacidad !== "privado";
}
async function compartirConAmigosAlTerminar(s) {
  if (!s || s.publicadaNube || !puedeCompartirSolo()) return false;
  const r = await publicarNube(s.prs.length ? "record" : "entreno", textoSesion(s), detalleSesion(s));
  if (r.ok) { s.publicadaNube = true; guardar(); socialNube.cargado = false; }
  return r.ok;
}
// Si al terminar no había conexión (o la sesión de la nube había caducado), se vuelve a intentar
// después con los entrenos de los últimos 3 días que aún no se han compartido.
let reintentandoCompartir = false;
async function compartirPendientes() {
  if (reintentandoCompartir || !puedeCompartirSolo()) return;
  reintentandoCompartir = true;
  try {
    const desde = sumarDias(hoy(), -3);
    let alguno = false;
    for (const s of estado.sesiones) {
      if (s.fecha >= desde && !s.publicadaNube) { if (await compartirConAmigosAlTerminar(s)) alguno = true; else break; }
    }
    if (alguno) { await cargarSocialNube(); if (tab === "social") pintarSocial(); }
  } finally { reintentandoCompartir = false; }
}

// ---------- Ayudas para la cuenta ----------
let nuevaPorCodigo = false;    // true si la contraseña nueva se elige tras escribir el código (no con un enlace)
const passAnterior = {};       // primera contraseña que se envió con cada correo sin confirmar (solo en memoria)
let cuentaEnEspera = null;     // correo y contraseña mientras se confirma el correo (solo en memoria, nunca se guardan)
function correoValido(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function revisarCuenta(email, pass, nueva) {
  if (!correoValido(email)) return "Escribe un correo electrónico válido.";
  if (nueva && pass.length < 8) return "La contraseña necesita al menos 8 caracteres.";
  if (!pass) return "Escribe tu contraseña.";
  return "";
}
function errorCuenta(texto) { ponError("cError", texto); }
// Si mientras contestaba internet has cambiado de pantalla, el hueco del error ya no existe
function ponError(id, texto) { const e = $(id); if (e) e.textContent = texto; }
// Mientras se espera a internet, el botón se desactiva para no pulsarlo dos veces
function ocupado(si, texto) { const b = $("cBoton"); if (b) { b.disabled = si; b.textContent = texto; } }

// Sincroniza y cuenta al usuario lo que ha pasado. manual = true si ha pulsado un botón.
async function sincronizarYAvisar(manual) {
  if (!conectado()) return;
  const r = await sincronizarNube();
  const e = $("nubeEstado"); if (e) e.textContent = textoEstadoNube();
  if (!r.ok) { if (manual) mensaje("Nube", r.msg); return; }
  if (r.hecho === "elegir") { hojaConflictoNube(r.copia); return; }
  if (r.hecho === "bajar") { cerrarHoja(); tab = "inicio"; pintar(); toast("✓ Datos cargados desde la nube", "ok"); if (manual) await comprobarUsuarioNube(); return; }
  if (r.hecho === "nada" && !estado) {
    mensaje("Tu cuenta está vacía", "Todavía no hay datos guardados en esta cuenta. Crea tu perfil y se guardarán solos en la nube.");
    return;
  }
  if (manual) toast("✓ Todo guardado en la nube", "ok");
  if (manual) await comprobarUsuarioNube();
}

// Las cuentas creadas antes de la versión 2.8.1 no tienen nombre de usuario: se pide una vez
async function comprobarUsuarioNube() {
  const u = await leerUsuarioNube();
  if (!u.ok) return;
  if (u.usuario) { if (estado && estado.perfil.usuario !== u.usuario) { estado.perfil.usuario = u.usuario; guardar(); } return; }
  hojaElegirUsuario();
}

// Al volver del enlace del correo (activar cuenta o cambiar contraseña)
async function procesarVueltaCorreo() {
  const v = leerVueltaCorreo(location.hash);
  if (!v) return false;
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { }
  if (v.error) { mensaje("Enlace no válido", "El enlace ha caducado o ya se usó. Vuelve a pedirlo. (" + v.error + ")"); return true; }
  // Confirmar la cuenta desde el navegador: el correo ya queda confirmado; se entra desde la app
  if (v.tipo !== "recovery" && !enAppInstalada() && !estado) {
    pantallaVueltaCorreo("✓ Correo confirmado", "Tu cuenta ya está activada. Vuelve a la app Apix Gym e inicia sesión con tu correo y contraseña. Ya puedes cerrar esta pestaña.");
    return true;
  }
  // Si en este móvil ya hay datos u otra cuenta, no se cambia sin preguntar: el enlace podría ser de otra persona
  const u = await datosUsuarioNube(v.access_token);
  if (!u) { mensaje("Enlace no válido", "El enlace ha caducado o ya se usó, o no hay conexión. Vuelve a pedirlo."); return true; }
  vueltaEnEspera = { v: v, u: u };
  if ((estado || nube) && !mismaCuenta(u.id)) { hojaEnlaceCuenta(u.email); return true; }
  return entrarConEnlace();
}
let vueltaEnEspera = null;     // sesión que trae un enlace del correo, mientras el usuario decide si entra
function hojaEnlaceCuenta(email) {
  abrirHoja(cabeceraHoja("¿Entrar con esta cuenta?", "Enlace del correo") + '<div class="stack"><p><span>Este enlace es de la cuenta</span> <b data-no-traducir>' + esc(email) + '</b></p>' +
    '<p class="muted small">Si no es tu correo, no entres: tus datos se guardarían en la cuenta de otra persona.</p>' +
    '<button class="btn" data-act="enlace-entrar">Sí, es mi cuenta</button><button class="btn-sec" data-act="cerrar-hoja">No, dejarlo como está</button></div>');
}
async function entrarConEnlace() {
  const v = vueltaEnEspera.v, u = vueltaEnEspera.u;
  vueltaEnEspera = null;
  guardarSesionNube({ access_token: v.access_token, refresh_token: v.refresh_token, expires_in: v.expires_in, user: u });
  if (v.tipo === "recovery") { hojaCuenta("nueva", "Escribe tu nueva contraseña."); return true; }
  toast("✓ Cuenta activada", "ok");
  await sincronizarYAvisar(true);
  return true;
}

function refrescarBib() { hojaBiblioteca(modoBib, bibBase); }

// ---------- Cambios en campos de texto y desplegables ----------
document.addEventListener("input", function (ev) {
  const t = ev.target;
  // Registro: el usuario se rellena solo con el nombre, hasta que lo escribas tú
  if (t.id === "fUsuario") { t.dataset.mano = t.value ? "1" : ""; return; }
  if (t.id === "fNombre") {
    if ($("fPrivacidad") && !$("fUsuario").dataset.mano) $("fUsuario").value = usuarioDesdeNombre(t.value);
    return;
  }
  if (t.id === "bibTexto") { filtroBib.texto = t.value; pintarListaBib(); return; }
  if (t.id === "gimTexto") { textoGim = t.value; pintarListaGim(); return; }
  if (t.id === "buscarUsuario") { resultadosUsuarios(t.value); return; }
  if (t.dataset.in === "nota") { estado.activa.ejercicios[t.dataset.e].nota = t.value; guardar(); }
  if (t.dataset.in === "nombre-dia") { estado.rutina.dias[t.dataset.e].nombre = t.value.slice(0, 40) || "Día"; guardar(); }
});

document.addEventListener("change", function (ev) {
  if (ev.target.id === "fIdioma") {
    try { sessionStorage.setItem("apex-abrir-registro", "1"); } catch (e) { }
    cambiarIdioma(ev.target.value);
    return;
  }
  const t = ev.target, d = t.dataset;
  // Reto: otro ejercicio en el desplegable
  if (t.id === "rEj") { formReto = retoDeMarca(t.value, formReto.semanas); hojaAjustarReto(); return; }
  // Foto de progreso nueva elegida en el móvil
  if (t.hasAttribute("data-foto-nueva")) { anadirFotoProgreso(t.files && t.files[0]); t.value = ""; return; }
  // Foto de perfil: se recorta y se enseña en la ventana; se guarda al pulsar «Guardar»
  if (t.hasAttribute("data-foto-perfil")) {
    const archivo = t.files && t.files[0];
    t.value = "";
    if (!archivo) return;
    leerPerfilEd();
    fotoDePerfil(archivo).then(function (f) { perfilEd.foto = f; hojaEditarPerfil(); })
      .catch(function () { toast("No se ha podido usar esa foto. Prueba con otra.", "error"); });
    return;
  }
  if (d.in === "peso" || d.in === "reps" || d.in === "rpe") {
    copiaSesion();
    const e = estado.activa.ejercicios[d.e];
    if (d.in === "rpe") e.series[d.s].rpe = t.value ? parseFloat(t.value) : null;
    else cambiarSerie(e, parseInt(d.s), d.in, d.in === "peso" ? pesoDesdeVista(leerNumero(t.value)) : parseInt(t.value));
    guardar();
    // Actualiza solo los números de las series siguientes, sin redibujar la pantalla
    e.series.forEach(function (x, j) {
      for (const campo of ["peso", "reps"]) {
        const inp = document.querySelector('input[data-in="' + campo + '"][data-e="' + d.e + '"][data-s="' + j + '"]');
        if (inp && inp !== t) inp.value = campo === "peso" ? numero(pesoVista(x[campo])) : x[campo];
      }
    });
  }
  if (d.in === "gim") {
    const id = d.e;
    estado.noDisponibles = estado.noDisponibles.filter(function (x) { return x !== id; });
    if (!t.checked) estado.noDisponibles.push(id);
    guardar(); pintarCuentaGim();
  }
  if (d.in === "molestias" || d.in === "cambio") {
    copiaSesion();
    estado.activa.ejercicios[d.e][d.in] = t.checked;
    guardar(); pintarSesion();
  }
  if (d.in === "dia-campo") {
    const o = estado.rutina.dias[d.e].ejercicios[d.s];
    let v = parseInt(t.value) || 1;
    if (d.k === "series") v = Math.min(10, Math.max(1, v));
    if (d.k === "repMin" || d.k === "repMax") v = Math.min(50, Math.max(1, v));
    if (d.k === "descanso") v = Math.min(600, Math.max(15, v));
    o[d.k] = v;
    if (o.repMin > o.repMax) { if (d.k === "repMin") o.repMax = o.repMin; else o.repMin = o.repMax; }
    guardar(); hojaEditarDia(parseInt(d.e));
  }
  if (d.cambio === "ej-grafica") { ejGrafica = t.value; diaTocado = ""; hojaEvolucion(); }
  if (t.id === "importArchivo" && t.files && t.files[0]) {
    const lector = new FileReader();
    lector.onload = function () {
      const r = validarImport(lector.result), p = $("importResumen");
      textoCopia = lector.result;
      $("importTxt").value = ""; $("importTxt").hidden = true;
      ponError("importError", r.ok ? "" : r.msg);
      p.hidden = !r.ok;
      if (!r.ok) return;
      const n = r.datos.sesiones.length, f = r.fotos.length;
      p.innerHTML = '✓ <span>' + n + " " + plural(n, "entreno", "entrenos") + '</span>' + (f ? ' · <span>' + f + " " + plural(f, "foto", "fotos") + '</span>' : "");
      toast("Archivo cargado. Pulsa «Importar» para restaurar.");
    };
    lector.readAsText(t.files[0]);
  }
  if (t.id === "otraAppArchivo" && t.files && t.files[0]) {
    const lector = new FileReader();
    lector.onload = function () {
      const l = leerOtraApp(lector.result);
      if (!l.ok) { hojaOtraApp(l.msg); return; }
      const mapa = {};
      for (const n of l.nombres) mapa[n] = ejercicioDeOtraApp(n);
      otraApp = { leido: l, mapa: mapa, libras: l.unidad === "lb" };
      hojaRevisarOtraApp();
    };
    lector.readAsText(t.files[0]);
  }
  if ((d.cambio === "otra-mapa" || d.cambio === "otra-unidad") && otraApp) {
    const desplegado = $("hojaContenido").querySelector("[data-reconocidos]");
    otraApp.verReconocidos = !!(desplegado && desplegado.open);   // que no se cierre al repintar
    if (d.cambio === "otra-mapa") otraApp.mapa[otraApp.leido.nombres[Number(d.a)]] = t.value;
    else otraApp.libras = t.value === "lb";
    // Se vuelve a pintar la hoja sin perder por dónde ibas
    const arriba = [$("hoja").scrollTop, $("hojaContenido").scrollTop, window.scrollY];
    hojaRevisarOtraApp();
    $("hoja").scrollTop = arriba[0]; $("hojaContenido").scrollTop = arriba[1]; window.scrollTo(0, arriba[2]);
  }
  if (d.cambio === "grupo-volumen") { grupoVolumen = t.value; hojaSeriesMusculo(); }
  if (t.id === "gDias") {
    const cal = calendarioPorDefecto(parseInt(t.value));
    for (const c of document.querySelectorAll('input[name="gDia"]')) c.checked = cal.includes(parseInt(c.value));
  }
  if (d.cambio === "lugar") {
    // Al elegir dónde entrenas, marcamos el equipamiento típico
    const eq = { gimnasio: ["barra", "mancuernas", "maquina", "polea", "corporal"], casa: ["mancuernas", "corporal"], calistenia: ["corporal"] }[t.value];
    for (const c of document.querySelectorAll('input[name="equipo"]')) c.checked = eq.includes(c.value);
  }
});

// Cambia el peso o las reps de una serie, valida el dato y actualiza las series siguientes
// que aún no están hechas y tenían el mismo valor (así no hay que escribirlo en cada serie).
function cambiarSerie(e, si, campo, valor) {
  if (isNaN(valor)) valor = 0;
  const viejo = e.series[si][campo];
  e.series[si][campo] = valor;
  for (let j = si + 1; j < e.series.length; j++) {
    const s = e.series[j];
    if (!s.hecha && s[campo] === viejo) s[campo] = valor;
  }
  for (let j = si; j < e.series.length; j++) {
    const s = e.series[j];
    if (s.hecha && j !== si) continue;
    const v = validarSerie(e.id, s.peso, s.reps, e.objetivo);
    s.error = v.nivel === "error" ? v.msg : "";
    s.sospechosa = v.nivel === "aviso";
    if (v.nivel === "aviso" && !s.sospechosa) estado.metricas.avisos++;
    s.aviso = v.msg;
    s.confirmada = false;
  }
}


// Enter o espacio activan las zonas del mapa corporal (accesibilidad con teclado)
document.addEventListener("keydown", function (ev) {
  const t = ev.target;
  if ((ev.key === "Enter" || ev.key === " ") && t.dataset && t.dataset.act && t.tagName !== "BUTTON" && t.tagName !== "INPUT") {
    ev.preventDefault(); t.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  }
});

// Enter en las repeticiones marca la serie como hecha
document.addEventListener("keydown", function (ev) {
  const t = ev.target;
  if (ev.key === "Enter" && t.dataset && t.dataset.in === "reps") {
    t.blur();
    const s = estado.activa.ejercicios[t.dataset.e].series[t.dataset.s];
    if (!s.hecha) setTimeout(function () { ACCIONES.marcar(t.dataset.e, t.dataset.s); }, 0);
  }
});

// El cronómetro del entreno se actualiza cada segundo
setInterval(function () {
  const c = $("cronometro");
  if (c && estado && estado.activa) c.textContent = tiempoEntreno();
}, 1000);

// ---------- Pantalla encendida durante el entreno ----------
// Mientras hay un entreno en marcha, se pide al móvil que no apague la pantalla ("wake lock").
// El móvil suelta el permiso solo al salir de la app, así que se vuelve a pedir al volver.
let bloqueoPantalla = null;
function pantallaEncendida() {
  if (!("wakeLock" in navigator)) return;
  const hace = !!(estado && estado.activa && estado.ajustes.pantallaEncendida !== false && document.visibilityState === "visible");
  if (hace && !bloqueoPantalla) {
    bloqueoPantalla = "pidiendo";
    navigator.wakeLock.request("screen").then(function (b) {
      bloqueoPantalla = b;
      b.addEventListener("release", function () { if (bloqueoPantalla === b) bloqueoPantalla = null; });
      pantallaEncendida();                       // por si el entreno ha terminado mientras se pedía
    }).catch(function () { bloqueoPantalla = null; });   // p. ej. batería baja: no pasa nada
  }
  if (!hace && bloqueoPantalla && bloqueoPantalla !== "pidiendo") {
    const b = bloqueoPantalla; bloqueoPantalla = null;
    b.release().catch(function () { });
  }
}
document.addEventListener("visibilitychange", pantallaEncendida);

// Si una foto de ejercicio no se puede cargar (sin internet y aún no guardada), se oculta en vez de
// enseñar el icono de imagen rota con su texto: queda el hueco oscuro con «Posición 1/2»
document.addEventListener("error", function (e) {
  const img = e.target;
  if (img && img.tagName === "IMG" && img.src.indexOf("/fotos/") >= 0) img.classList.add("foto-fallida");
}, true);

// Si sales de la app con el teclado abierto, el número que escribías aún no se ha guardado
// (se guarda al salir del campo). Al ocultarse la app se quita el foco y así se guarda.
function guardarCampoAbierto() {
  const el = document.activeElement;
  if (el && el.tagName === "INPUT" && el.dataset && el.dataset.in) el.blur();
}
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") guardarCampoAbierto(); });
window.addEventListener("pagehide", guardarCampoAbierto);

// ---------- Tu cuerpo y las fotos de tu rutina, sin internet ----------
// Con internet, descarga en segundo plano las imágenes que vas a necesitar (ver fotosSinInternet en academia.js).
// El service worker las guarda, y así se ven en el gimnasio aunque no haya cobertura.
let fotosRutinaGuardadas = "";
function guardarFotosRutina() {
  if (!estado || !estado.perfil || !navigator.onLine || !("serviceWorker" in navigator) || !navigator.serviceWorker.controller) return;
  if (navigator.connection && navigator.connection.saveData) return;      // modo "ahorro de datos": no se descarga nada extra
  const lista = fotosSinInternet();
  const firma = lista.join(",");
  if (firma === fotosRutinaGuardadas) return;
  fotosRutinaGuardadas = firma;
  let i = 0;
  (function siguiente() {                       // de una en una, para no frenar la app
    if (i >= lista.length) return;
    fetch(lista[i++]).then(siguiente, siguiente);
  })();
}
setTimeout(guardarFotosRutina, 5000);
// Con entrenos guardados, se pide al navegador que no borre los datos de la app si el móvil se queda sin espacio
setTimeout(function () {
  if (estado && estado.sesiones.length && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
}, 6000);
window.addEventListener("online", function () { setTimeout(guardarFotosRutina, 3000); });

// ---------- Red de seguridad ----------
// Si algo falla de forma inesperada y la pantalla se queda vacía, se enseña un aviso con un botón
// para recargar. Los entrenos no se tocan: están guardados en el móvil.
function pantallaDeError() {
  const app = $("app");
  if (!app || app.innerHTML.trim() !== "") return;       // solo si no se ha podido pintar nada
  app.innerHTML = '<div class="welcome"><h1>Algo ha fallado</h1>' +
    '<p class="muted">Tus entrenos están a salvo: siguen guardados en este móvil. Recarga la app para continuar.</p>' +
    '<button class="btn" id="errRecargar">Recargar</button>' +
    '<button class="btn-sec" id="errInforme" style="margin-top:10px">Enviar informe del fallo</button></div>';
  // Los botones se conectan aquí (y no con onclick="…") porque la regla de seguridad CSP bloquea el código dentro del HTML
  $("errRecargar").addEventListener("click", function () { location.reload(); });
  $("errInforme").addEventListener("click", function () { try { ACCIONES.contactar("error"); } catch (e) { } });
}

// ---------- Registro de errores (para «Informa de un error») ----------
// Se guardan en este móvil los 5 últimos errores técnicos. Sin datos personales: solo el mensaje,
// el archivo y la línea, la pantalla y la fecha. Si informas de un error, se añaden solos al correo,
// así se sabe qué ha fallado aunque solo escribas «no funciona».
const CLAVE_ERRORES = "apix-errores";
function apuntarError(mensaje, donde) {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_ERRORES) || "[]");
    lista.push({
      m: String(mensaje || "?").slice(0, 200),
      d: String(donde || "").slice(0, 120),
      p: typeof tab !== "undefined" ? tab : "",
      f: fechaHoraAhora()
    });
    localStorage.setItem(CLAVE_ERRORES, JSON.stringify(lista.slice(-5)));
  } catch (e) { }
}
// "2026-12-12 18:15" con la hora de tu móvil
function fechaHoraAhora() {
  const d = new Date();
  return aTexto(d) + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
function erroresRecientes() {
  try { return JSON.parse(localStorage.getItem(CLAVE_ERRORES) || "[]"); } catch (e) { return []; }
}
window.addEventListener("error", function (ev) {
  apuntarError(ev.message, (ev.filename || "").split("/").pop() + ":" + ev.lineno);
  setTimeout(pantallaDeError, 0);
});
window.addEventListener("unhandledrejection", function (ev) {
  const r = ev.reason;
  apuntarError(r && r.message ? r.message : r, "promesa");
  setTimeout(pantallaDeError, 0);
});

// Si el último guardado falló, el navegador avisa antes de cerrar la página
window.addEventListener("beforeunload", function (ev) {
  if (errorGuardado) { ev.preventDefault(); ev.returnValue = ""; }
});

// ---------- App instalable (PWA) ----------
// Chrome avisa con "beforeinstallprompt" cuando la app se puede instalar. Guardamos ese aviso
// para lanzarlo cuando el usuario pulse el botón "Instalar Apix Gym" de Ajustes.
let avisoInstalar = null;
window.addEventListener("beforeinstallprompt", function (ev) {
  ev.preventDefault();
  avisoInstalar = ev;
});
window.addEventListener("appinstalled", function () { avisoInstalar = null; });

// El service worker (sw.js) solo funciona en una web con https o en localhost, y no dentro de un marco (iframe)
function registrarServiceWorker() {
  const seguro = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (!("serviceWorker" in navigator) || !seguro || window.top !== window.self) return;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
    reg.update();                                                     // busca versión nueva al abrir
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") reg.update(); });
  }).catch(function () { /* si falla, la app sigue funcionando con internet */ });
  // Cuando la versión nueva toma el control, recarga una vez. No se recarga:
  //  - la primera vez que se abre la app (ya es la última versión; si no, se perdería el registro a medio rellenar)
  //  - si estás escribiendo, con una ventana abierta o en el formulario de registro: se verá al volver a abrir la app
  const primeraVez = !navigator.serviceWorker.controller;
  let recargado = false;
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    const el = document.activeElement, escribiendo = !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if (recargado || primeraVez || escribiendo || $("fNombre") || !$("hoja").hidden) return;
    recargado = true; location.reload();
  });
}

// Copia de seguridad en un archivo. En el móvil se abre el menú de compartir (Archivos, Drive, correo…);
// si no se puede, se descarga el archivo.
async function hacerCopia() {
  const nombre = "apix-gym-copia-" + hoy() + ".json";
  if (fotosCopia === null && esperaFotos) await esperaFotos;       // si pulsas antes de que estén listas, se espera
  const conFotos = $("copiaFotos") && $("copiaFotos").checked && !$("copiaFotosZona").hidden;
  const texto = exportarDatos(conFotos ? fotosCopia : []);
  const marcar = function () { estado.ajustes.ultimaCopia = hoy(); estado.ajustes.copiaPospuesta = ""; guardar(); pintar(); };
  let archivo = null;
  try { archivo = new File([texto], nombre, { type: "application/json" }); } catch (e) { }
  if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    navigator.share({ files: [archivo], title: "Copia de Apix Gym" }).then(function () { marcar(); toast("✓ Copia guardada", "ok"); }).catch(function (e) {
      if (e && e.name === "AbortError") return;
      descargarCopia(texto, nombre); marcar();
    });
    return;
  }
  descargarCopia(texto, nombre); marcar();
  toast("✓ Copia descargada: " + nombre, "ok");
}
function descargarCopia(texto, nombre) {
  const url = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
}

// Lee un número escrito con coma o con punto ("52,5" o "52.5")
function leerNumero(texto) { return parseFloat(String(texto).replace(",", ".")); }

let deshacerEditor = null;      // último ejercicio quitado de un día (para poder recuperarlo)
// Lee las opciones avanzadas del paso 3 del generador (si están en pantalla)
function leerOpcionesAvanzadas() {
  if (!genOp) return;
  if ($("gTipo")) genOp.tipo = $("gTipo").value;
  if ($("gPrioridad")) genOp.prioridad = $("gPrioridad").value;
  if ($("gEvitar")) genOp.evitar = $("gEvitar").value;
}

// Si la app se abre con un enlace de amigo (…#amigo=código), lo añade
// ---------- Enlace pendiente ----------
// Si tu amigo aún no tiene perfil, el enlace (rutina, tarjeta o invitación) se guarda en el móvil:
// la bienvenida le dice quién le invita y, al crear el perfil, se abre solo. Caduca a los 7 días.
const CLAVE_ENLACE_PENDIENTE = "apix-enlace-pendiente";
let tutorialTrasEnlace = false;              // el tutorial de Apix espera a que mires la rutina
function sinPerfil() { return !estado || !estado.perfil || estado.modo === "demo"; }
function guardarEnlacePendiente(datos) {
  datos.hora = Date.now();
  try { localStorage.setItem(CLAVE_ENLACE_PENDIENTE, JSON.stringify(datos)); } catch (e) { }
}
function leerEnlacePendiente() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE_ENLACE_PENDIENTE));
    if (d && d.tipo && Date.now() - d.hora < 7 * 86400000) return d;
  } catch (e) { }
  return null;
}
function borrarEnlacePendiente() { try { localStorage.removeItem(CLAVE_ENLACE_PENDIENTE); } catch (e) { } }
// Al terminar el perfil: abre lo que te mandaron
function abrirEnlacePendiente() {
  const d = leerEnlacePendiente();
  if (!d || sinPerfil()) return;
  if (d.tipo === "rutina") { borrarEnlacePendiente(); abrirRutinaCompartida(d.codigo, true); return; }
  if (d.tipo === "amigo") {
    borrarEnlacePendiente();
    const r = anadirAmigoReal(d.codigo);
    if (r.ok) { guardar(); toast("✓ " + r.msg, "ok"); }
    return;
  }
  if (d.tipo === "u") invitacionPendienteNube();
}
// Invitación por usuario (#u=): hace falta cuenta en la nube. En cuanto la tienes, se manda la solicitud sola.
async function invitacionPendienteNube() {
  const d = leerEnlacePendiente();
  if (!d || d.tipo !== "u" || sinPerfil() || !conectado()) return;
  borrarEnlacePendiente();
  const r = await solicitarAmistadNube(d.usuario);
  if (r.ok) toast("✓ Solicitud enviada a @" + d.usuario, "ok");
  socialNube.cargado = false;
}
// Guarda el enlace para después y vuelve a pintar la bienvenida con el aviso
async function enlaceParaDespues(datos) {
  if (datos.tipo === "rutina") {
    const r = await resumenRutinaEnlace(datos.codigo);
    if (!r) { mensaje("Rutina compartida", "El enlace no funciona. Pide que te lo vuelvan a enviar."); return; }
    datos.nombre = r.nombre; datos.autor = r.autor; datos.dias = r.dias;
  }
  guardarEnlacePendiente(datos);
  if (!estado) { pintar(); return; }
  // Modo invitado: no hay pantalla de bienvenida, así que se lo decimos con un mensaje
  mensaje(datos.tipo === "rutina" ? "Rutina compartida" : "Invitación", "Crea tu perfil (Ajustes → Crear mi perfil) y se abrirá sola.");
}

function abrirEnlaceAmigo() {
  if (location.hash.indexOf("#u=") === 0) { abrirInvitacion(decodeURIComponent(location.hash.slice(3))); return; }
  if (location.hash.indexOf("#rutina=") === 0) { abrirRutinaCompartida(location.hash.slice(8)); return; }
  if (location.hash.indexOf("#amigo=") !== 0) return;
  const codigo = location.hash.slice(1);
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { }
  if (sinPerfil()) {
    const t = leerTarjeta(codigo);
    if (!t.ok) { mensaje("Enlace de amigo", t.msg); return; }
    enlaceParaDespues({ tipo: "amigo", codigo: codigo, usuario: t.tarjeta.usuario });
    return;
  }
  const r = anadirAmigoReal(codigo);
  if (r.ok) { guardar(); tab = "social"; vistaSocial = "amigos"; pintar(); toast("✓ " + r.msg, "ok"); }
  else mensaje("Enlace de amigo", r.msg);
}

// Enlace de rutina compartida (…#rutina=código): la enseña y puedes usarla
async function abrirRutinaCompartida(codigo, perfilNuevo) {
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { }
  if (sinPerfil()) { enlaceParaDespues({ tipo: "rutina", codigo: codigo }); return; }
  // Con un entreno a medias no se cambia la rutina: el entreno va unido al día de la rutina que tienes
  if (estado.activa) { mensaje("Rutina compartida", "Tienes un entreno a medias. Termínalo y vuelve a abrir el enlace."); return; }
  const r = await rutinaDesdeEnlace(codigo);
  if (!r) { mensaje("Rutina compartida", "El enlace no funciona. Pide que te lo vuelvan a enviar."); return; }
  propuesta = r.rutina; cambiosFamosa = r.cambios; confirmar = "";
  if (perfilNuevo) propuesta.sinConfirmar = true;          // perfil recién creado: su rutina aún no tiene nada que perder
  tab = "entrenar"; pintar(); hojaPropuesta();
}

// Enlace de invitación (Apix Gym/#u=usuario): envía la solicitud de amistad
async function abrirInvitacion(usuario) {
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { }
  if (sinPerfil()) { enlaceParaDespues({ tipo: "u", usuario: String(usuario).slice(0, 30) }); return; }
  if (!conectado()) {
    guardarEnlacePendiente({ tipo: "u", usuario: String(usuario).slice(0, 30) });
    mensaje("Invitación de @" + usuario, "Crea tu perfil y una cuenta en la nube (Ajustes → ☁️ Cuenta). Después, en Social → Amigos, escribe su usuario: @" + usuario);
    return;
  }
  const r = await solicitarAmistadNube(usuario);
  mensaje("Invitación de @" + usuario, r.msg);
  socialNube.cargado = false;
}

// Deslizar a izquierda o derecha durante el entreno cambia de ejercicio
let toqueX = null, toqueY = null;
document.addEventListener("touchstart", function (ev) {
  if (tab !== "entrenar" || !estado || !estado.activa || !$("hoja").hidden) { toqueX = null; return; }
  if (ev.target.closest("input, textarea, select, .chips")) { toqueX = null; return; }
  toqueX = ev.touches[0].clientX; toqueY = ev.touches[0].clientY;
}, { passive: true });
document.addEventListener("touchend", function (ev) {
  if (toqueX === null) return;
  const dx = ev.changedTouches[0].clientX - toqueX, dy = ev.changedTouches[0].clientY - toqueY;
  toqueX = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;     // solo gestos claramente horizontales
  const ei = ejercicioActual();
  ACCIONES["ir-ej"](dx < 0 ? ei + 1 : ei - 1);
}, { passive: true });

// Ajustes: las pantallas marcadas con data-ajustes se guardan solas al cambiar una opción
document.addEventListener("change", function (ev) {
  if (estado && ev.target.closest("#hoja [data-ajustes]")) guardarAjustesPantalla();
});

// ---------- Arranque ----------
iniciarTraductor();       // idiomas: traduce la pantalla si no es español (traductor.js)
cargar();
// Mudanza: en la dirección vieja, si no hay nada guardado, se abre la nueva (con el mismo enlace de rutina o de amigo)
let hayAlgoGuardado = !!estado || conectado() || !!leerRescate();
try { hayAlgoGuardado = hayAlgoGuardado || !!localStorage.getItem(CLAVE_DANADO); } catch (e) { }
const sitioNuevo = destinoMudanza(enDireccionVieja(), hayAlgoGuardado, location.hash);
if (sitioNuevo && navigator.onLine) location.replace(sitioNuevo);
rescateSemanal();
// Otra ventana de la app ha guardado algo: si aquí no hay nada a medias, se carga
window.addEventListener("storage", function (ev) {
  if (ev.key !== CLAVE || (estado && estado.activa) || !$("hoja").hidden || document.activeElement.matches("input, textarea, select")) return;
  cargar(); pintar();
});
if (estado && estado.activa) { sesionRecuperada = true; tab = "entrenar"; }
// Atajos del icono (manifest.json → shortcuts): "index.html?ir=progreso" abre esa pestaña.
// Si hay un entreno a medias, manda el entreno.
const atajo = new URLSearchParams(location.search).get("ir");
if (estado && estado.perfil && !estado.activa && (atajo === "entrenar" || atajo === "progreso")) tab = atajo;
pintar();
// Si se acaba de cambiar el idioma desde el registro, se vuelve a abrir el registro
try { if (!estado && sessionStorage.getItem("apex-abrir-registro")) { sessionStorage.removeItem("apex-abrir-registro"); pintarRegistro(); } } catch (e) { }
reanudarDescanso();
registrarServiceWorker();
abrirEnlaceAmigo();
if (hayPoliticaNueva() && $("hoja").hidden) hojaPoliticaNueva();
// Cuenta en la nube: al abrir la app, al recuperar internet y al volver a la app
procesarVueltaCorreo().then(function (hecho) { if (!hecho && conectado()) sincronizarYAvisar(false); });
window.addEventListener("online", function () { if (conectado()) { sincronizarYAvisar(false); compartirPendientes(); } });
let ultimaVueltaNube = 0;
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState !== "visible" || !conectado() || Date.now() - ultimaVueltaNube < 60000) return;
  ultimaVueltaNube = Date.now();
  sincronizarYAvisar(false);
  compartirPendientes();
});
// Al abrir la app: comparte los entrenos recientes que no se pudieron compartir al terminar
setTimeout(compartirPendientes, 3000);
// Avisos push: al abrir la app y al volver a ella (como mucho una vez cada 10 minutos)
sincronizarAvisosPush();
let ultimaSyncPush = Date.now();
// Descanso en marcha: al salir de la app se programa el aviso de fin en el servidor; al volver, se cancela
document.addEventListener("visibilitychange", function () {
  const hayDescanso = estado && estado.activa && tFin > Date.now() && !$("timer").hidden;
  if (document.visibilityState === "hidden" && hayDescanso) programarDescansoPush(tFin, textoSiguiente());
  if (document.visibilityState === "visible") cancelarDescansoPush();
});
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState !== "visible" || Date.now() - ultimaSyncPush < 10 * 60 * 1000) return;
  ultimaSyncPush = Date.now();
  sincronizarAvisosPush();
});
comprobarRecordatorios();
setInterval(comprobarRecordatorios, 5 * 60 * 1000);
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") comprobarRecordatorios(); });

// Nuevo reto: el aviso cambia mientras escribes la meta. Fotos: la barra se mueve mientras deslizas
document.addEventListener("input", function (ev) {
  if (ev.target.hasAttribute && ev.target.hasAttribute("data-comparar")) moverComparador(parseInt(ev.target.value));
  if (ev.target.hasAttribute && ev.target.hasAttribute("data-reto")) { leerReto(); avisarReto(); }
});

// Calculadora de discos: se actualiza mientras escribes el peso de la serie actual
document.addEventListener("input", function (ev) {
  const t = ev.target;
  if (!t || !t.dataset || t.dataset.in !== "peso") return;
  const linea = document.querySelector(".discos-linea");
  if (!linea || !t.closest(".ts-fila.foco")) return;
  linea.textContent = textoDiscos(parseFloat(String(t.value).replace(",", ".")));
});

// Si acabas todas las series y luego añades una serie o un ejercicio más, el descanso no había empezado
// (la app pensaba que habías terminado). Aquí se pone en marcha con el tiempo que queda desde tu última serie.
function descansoTrasAnadir() {
  const a = estado.activa;
  if (!a || !a.ultimaSerie || !$("timer").hidden) return;          // ya hay un descanso en marcha
  const quedan = Math.round(a.ultimaSerie.seg - (Date.now() - a.ultimaSerie.hora) / 1000);
  if (quedan >= 5) empezarDescanso(quedan);
}

// «Mi semana»: la pista «+ Hora» se quita en cuanto la casilla tiene una hora
document.addEventListener("input", function (ev) {
  const t = ev.target;
  if (t && t.dataset && t.dataset.horaDia !== undefined && t.parentElement) t.parentElement.classList.toggle("vacia", !t.value);
});

// Lo escrito en «Editar perfil» se recoge antes de volver a pintar la ventana
function leerPerfilEd() {
  if ($("perfilBio")) perfilEd.bio = $("perfilBio").value.trim().slice(0, 80);
  if ($("perfilMarcas")) perfilEd.marcas = $("perfilMarcas").checked;
}

// Social: un toque en la tarjeta despliega o pliega sus ejercicios; dos toques seguidos dan ánimo (💪)
let ultimoToque = { id: "", hora: 0, reloj: null };
document.addEventListener("click", function (ev) {
  const v = ev.target.closest ? ev.target.closest("[data-post-visual]") : null;
  if (!v) return;
  const id = v.dataset.postVisual, ahora = Date.now();
  if (ultimoToque.id !== id || ahora - ultimoToque.hora > 320) {
    // Primer toque: se espera un momento por si llega el segundo
    clearTimeout(ultimoToque.reloj);
    ultimoToque = { id: id, hora: ahora, reloj: setTimeout(function () {
      const p = postPorId(id);
      if (!p || !p.detalle || !p.detalle.e || p.detalle.e.length < 2) return;
      postsAbiertos[id] = !postsAbiertos[id];
      repintarSocial();
    }, 330) };
    return;
  }
  clearTimeout(ultimoToque.reloj);
  ultimoToque = { id: "", hora: 0, reloj: null };
  const p = postPorId(id);
  if (!p) return;
  const yaLaTiene = p.reacciones.some(function (x) { return x.u === nube.id && x.r === "💪"; });
  if (!yaLaTiene) ACCIONES["social-reaccion"](id, "💪");      // pinta la pantalla al momento y guarda en segundo plano
  // La pantalla se ha vuelto a pintar: el 💪 grande se pone sobre la tarjeta nueva
  const nueva = document.querySelector('[data-post-visual="' + CSS.escape(id) + '"]');
  if (!nueva) return;
  const s = document.createElement("span");
  s.className = "animo-grande"; s.textContent = "💪";
  nueva.appendChild(s);
  setTimeout(function () { s.remove(); }, 900);
  if (estado.ajustes.vibracion !== false && navigator.vibrate) navigator.vibrate(30);
});
// Al volver a la app (el móvil la deja abierta en segundo plano), Inicio se vuelve a pintar
// si ha cambiado la hora: así Apix dice una frase nueva y la fecha y la racha están al día.
let horaPintada = new Date().getHours() + "-" + hoy();
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState !== "visible") return;
  const ahora = new Date().getHours() + "-" + hoy();
  if (ahora === horaPintada) return;
  horaPintada = ahora;
  // Solo en Inicio, sin ventanas abiertas y sin entreno en marcha, para no cortarte nada
  if (tab === "inicio" && $("hoja").hidden && !(estado && estado.activa)) pintar();
});

// Cardio: la velocidad se calcula mientras escribes
document.addEventListener("input", function (ev) {
  if (ev.target.closest && ev.target.closest(".cardio-paso")) actualizarRitmo();
});
// Si dejas pulsado − o +, sigue sumando (para no tocar 20 veces)
let tPaso = null;
function soltarPaso() { clearTimeout(tPaso); clearInterval(tPaso); tPaso = null; }
document.addEventListener("pointerdown", function (ev) {
  const b = ev.target.closest ? ev.target.closest("[data-act='cardio-paso']") : null;
  if (!b) return;
  soltarPaso();
  tPaso = setTimeout(function () {
    tPaso = setInterval(function () { if (!b.isConnected) soltarPaso(); else ACCIONES["cardio-paso"](b.dataset.a, b.dataset.b); }, 90);
  }, 450);
});
for (const tipo of ["pointerup", "pointercancel", "blur"]) window.addEventListener(tipo, soltarPaso);
