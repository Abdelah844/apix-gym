// =====================================================
// FOTOS DE PROGRESO
// Se guardan SOLO en este móvil (IndexedDB, una base de datos del navegador).
// No se suben a la nube: son privadas. Solo salen del móvil si tú las guardas en la galería
// o las incluyes en la copia de seguridad en archivo.
// Cada foto: { id, fecha, blob, lado: "frente" o "espalda" }
// =====================================================

const FOTOS_BD = "apix-fotos";        // nombre de la base de datos
const FOTOS_ALMACEN = "fotos";        // "tabla" donde van las fotos
let urlsFotos = [];                   // direcciones temporales de las miniaturas (se liberan al repintar)
let borrarFotoId = null;              // foto que espera la segunda pulsación para borrarse
let ladoFotos = "frente";             // lo que se está viendo: "frente" o "espalda"
let fotosCompartir = [];              // archivos preparados para guardarlos en la galería

// Abre (o crea la primera vez) la base de datos de fotos
function abrirFotosBD() {
  return new Promise(function (ok, mal) {
    if (!window.indexedDB) { mal(new Error("sin IndexedDB")); return; }
    const pet = indexedDB.open(FOTOS_BD, 1);
    pet.onupgradeneeded = function () {
      pet.result.createObjectStore(FOTOS_ALMACEN, { keyPath: "id", autoIncrement: true });
    };
    pet.onsuccess = function () { ok(pet.result); };
    pet.onerror = function () { mal(pet.error); };
  });
}

// Hace una operación en el almacén de fotos y devuelve el resultado
async function operacionFotos(modo, accion) {
  const bd = await abrirFotosBD();
  return new Promise(function (ok, mal) {
    const tx = bd.transaction(FOTOS_ALMACEN, modo);
    const pet = accion(tx.objectStore(FOTOS_ALMACEN));
    tx.oncomplete = function () { ok(pet ? pet.result : undefined); bd.close(); };
    tx.onerror = function () { mal(tx.error); bd.close(); };
  });
}

function listarFotos() {
  return operacionFotos("readonly", function (al) { return al.getAll(); }).then(function (lista) {
    return (lista || []).sort(function (a, b) { return a.fecha < b.fecha ? -1 : (a.fecha > b.fecha ? 1 : a.id - b.id); });
  });
}
function guardarFotoBD(blob, lado) { return operacionFotos("readwrite", function (al) { return al.add({ fecha: hoy(), blob: blob, lado: lado }); }); }
// Las fotos de antes de enero de 2027 no tienen lado: cuentan como de frente y se pueden pasar a espalda
function ladoDeFoto(f) { return f.lado === "espalda" ? "espalda" : "frente"; }
async function cambiarLadoFoto(id) {
  const f = (await listarFotos()).find(function (x) { return x.id === id; });
  if (!f) return;
  f.lado = "espalda";
  await operacionFotos("readwrite", function (al) { return al.put(f); });
  ladoFotos = "espalda";
  refrescarFotos();
}
function borrarFotoBD(id) { return operacionFotos("readwrite", function (al) { return al.delete(id); }); }

// Reduce la foto (lado largo de 1080 px, JPEG) para que no ocupe tanto en el móvil
async function reducirFoto(archivo) {
  const bmp = await createImageBitmap(archivo);
  const escala = Math.min(1, 1080 / Math.max(bmp.width, bmp.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(bmp.width * escala);
  lienzo.height = Math.round(bmp.height * escala);
  lienzo.getContext("2d").drawImage(bmp, 0, 0, lienzo.width, lienzo.height);
  return new Promise(function (ok) { lienzo.toBlob(ok, "image/jpeg", 0.82); });
}

// Tarjeta de la pestaña Cuerpo (las fotos se cargan después, porque leerlas tarda un poco)
function htmlFotosProgreso() {
  return '<div class="card stack" id="tarjetaFotos">' + dentroFotosHtml() + '</div>';
}
function dentroFotosHtml() {
  const boton = function (lado, texto) {
    return '<button data-act="fotos-lado" data-a="' + lado + '" class="' + (ladoFotos === lado ? "on" : "") + '" aria-pressed="' + (ladoFotos === lado) + '">' + texto + '</button>';
  };
  return '<h3>Fotos de progreso</h3>' +
    '<div class="reto-chips" style="grid-template-columns:1fr 1fr">' + boton("frente", "De frente") + boton("espalda", "De espalda") + '</div>' +
    '<div id="zonaFotos"><p class="muted small">Cargando fotos…</p></div>' +
    '<label class="btn-sec">📷 <span>' + (ladoFotos === "frente" ? "Añadir foto de frente" : "Añadir foto de espalda") + '</span><input type="file" accept="image/*" data-foto-nueva hidden></label>' +
    '<button class="btn-txt" id="fotosGuardar" data-act="fotos-galeria" hidden>Guardar mis fotos en la galería</button>' +
    '<p class="muted small">Una foto al mes, con la misma luz y postura. Solo se guardan en este móvil: si borras la app, se pierden.</p>';
}
function refrescarFotos() {
  if (!$("tarjetaFotos")) return;
  $("tarjetaFotos").innerHTML = dentroFotosHtml();
  pintarFotos();
}

// Rellena la zona de fotos: el comparador de ese lado y debajo todas sus fotos
async function pintarFotos() {
  const zona = $("zonaFotos");
  if (!zona) return;
  let todas;
  try { todas = await listarFotos(); }
  catch (e) { zona.innerHTML = '<p class="muted small">Este navegador no deja guardar fotos.</p>'; return; }
  if (!zona.isConnected) return;         // mientras se leían, has cambiado de pestaña o de lado
  // Se preparan ya los archivos: el iPhone solo deja compartir si se hace justo al pulsar el botón
  fotosCompartir = todas.map(function (f, i) { return new File([f.blob], "apix-" + f.fecha + "-" + ladoDeFoto(f) + "-" + (i + 1) + ".jpg", { type: "image/jpeg" }); });
  $("fotosGuardar").hidden = !todas.length;
  for (const u of urlsFotos) URL.revokeObjectURL(u);
  const fotos = todas.filter(function (f) { return ladoDeFoto(f) === ladoFotos; });
  urlsFotos = fotos.map(function (f) { return URL.createObjectURL(f.blob); });
  if (!fotos.length) {
    zona.innerHTML = '<p class="muted small">' + (ladoFotos === "frente" ? "Aún no tienes fotos de frente." : "Aún no tienes fotos de espalda.") + '</p>';
    return;
  }

  function figura(i, titulo) {
    const f = fotos[i], pidiendo = borrarFotoId === f.id;
    return '<figure><img src="' + urlsFotos[i] + '" alt="' + fechaBonita(f.fecha) + '">' +
      '<figcaption>' + (titulo ? '<span>' + titulo + '</span> · ' : "") + '<span>' + fechaBonita(f.fecha) + '</span></figcaption>' +
      '<button class="foto-borrar' + (pidiendo ? " pidiendo" : "") + '" data-act="borrar-foto" data-a="' + f.id + '" aria-label="Borrar foto">' + (pidiendo ? "¿Borrar?" : "✕") + '</button>' +
      (f.lado ? "" : '<button class="btn-txt small" data-act="foto-espalda" data-a="' + f.id + '">Es de espalda</button>') + '</figure>';
  }
  let h = "";
  if (fotos.length === 1) {
    h = '<div class="fotos-dos">' + figura(0, "") + '<div class="foto-hueco"><p class="muted small">Aquí irá la próxima</p></div></div>';
  } else {
    // Comparador: la primera foto (antes) y la última (ahora), una encima de otra. La barra destapa una u otra
    const ultima = fotos.length - 1;
    h = '<div class="comparador"><img src="' + urlsFotos[ultima] + '" alt="Ahora">' +
      '<div class="comparador-antes" id="comparadorAntes"><img src="' + urlsFotos[0] + '" alt="Antes"></div>' +
      '<div class="comparador-linea" id="comparadorLinea"></div>' +
      '<span class="comparador-etiqueta izq"><span>Antes</span> · <span>' + fechaBonita(fotos[0].fecha) + '</span></span>' +
      '<span class="comparador-etiqueta der"><span>Ahora</span> · <span>' + fechaBonita(fotos[ultima].fecha) + '</span></span></div>' +
      '<input type="range" min="0" max="100" value="50" data-comparar aria-label="Antes y después">' +
      '<p class="muted small" style="text-align:center">Mueve la barra para ver el cambio</p>' +
      '<div class="fotos-lista">' + fotos.map(function (f, k) { return figura(k, ""); }).join("") + '</div>';
  }
  zona.innerHTML = h;
  moverComparador(50);
}

// Mueve la línea del comparador (0 = todo «ahora», 100 = todo «antes»)
function moverComparador(valor) {
  const antes = $("comparadorAntes"), linea = $("comparadorLinea");
  if (!antes || !linea) return;
  antes.style.clipPath = "inset(0 " + (100 - valor) + "% 0 0)";
  linea.style.left = valor + "%";
}

// Abre el menú de compartir del móvil: ahí sale «Guardar imagen». Si no se puede, se descargan
function guardarFotosGaleria() {
  if (!fotosCompartir.length) return;
  if (navigator.canShare && navigator.canShare({ files: fotosCompartir })) {
    navigator.share({ files: fotosCompartir }).catch(function (e) {
      if (!e || e.name !== "AbortError") toast("No se han podido guardar. Prueba otra vez.", "error");
    });
    return;
  }
  fotosCompartir.forEach(function (archivo) {
    const a = document.createElement("a"), url = URL.createObjectURL(archivo);
    a.href = url; a.download = archivo.name; a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  });
  toast("✓ Fotos descargadas", "ok");
}

// Se ha elegido una foto nueva en el móvil
async function anadirFotoProgreso(archivo) {
  if (!archivo) return;
  toast("Guardando la foto…");
  try {
    const reducida = await reducirFoto(archivo);
    await guardarFotoBD(reducida, ladoFotos);
    // Pide al navegador que no borre las fotos aunque el móvil vaya justo de espacio
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
    toast("✓ Foto guardada", "ok");
  } catch (e) {
    toast("No se ha podido guardar la foto", "error");
  }
  pintarFotos();
}

// Primera pulsación: pregunta. Segunda pulsación: borra.
async function pedirBorrarFoto(id) {
  id = parseInt(id);
  if (borrarFotoId !== id) { borrarFotoId = id; pintarFotos(); return; }
  borrarFotoId = null;
  try { await borrarFotoBD(id); toast("Foto borrada", "ok"); } catch (e) { toast("No se ha podido borrar", "error"); }
  pintarFotos();
}

// ---------- Fotos en la copia de seguridad ----------
let fotosCopia = null;                // las fotos ya convertidas en texto (null = todavía no)
let esperaFotos = null;               // termina cuando están preparadas

// La imagen → texto (base64), a trozos para que no se quede corto de memoria
async function fotoATexto(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let texto = "";
  for (let i = 0; i < bytes.length; i += 30000) texto += String.fromCharCode.apply(null, bytes.subarray(i, i + 30000));
  return btoa(texto);
}
function textoAFoto(texto) {
  const letras = atob(texto), bytes = new Uint8Array(letras.length);
  for (let i = 0; i < letras.length; i++) bytes[i] = letras.charCodeAt(i);
  return new Blob([bytes], { type: "image/jpeg" });
}
// Se preparan al abrir la pantalla de copias: el iPhone solo abre el menú de compartir justo al pulsar el botón
async function prepararFotosCopia() {
  fotosCopia = null;
  const lista = [];
  for (const f of await listarFotos()) lista.push({ fecha: f.fecha, lado: ladoDeFoto(f), jpg: await fotoATexto(f.blob) });
  fotosCopia = lista;
  const zona = $("copiaFotosZona");
  if (!zona) return;
  zona.hidden = !lista.length;
  $("copiaFotosNum").textContent = lista.length;
}
// Añade las fotos de una copia a las que ya hay, sin repetir ninguna. Devuelve cuántas ha añadido
async function restaurarFotos(lista) {
  const clave = function (fecha, lado, blob) { return fecha + lado + blob.size; };
  const hay = (await listarFotos()).map(function (f) { return clave(f.fecha, ladoDeFoto(f), f.blob); });
  let nuevas = 0;
  for (const f of lista) {
    const blob = textoAFoto(f.jpg);
    if (hay.includes(clave(f.fecha, f.lado, blob))) continue;
    await operacionFotos("readwrite", function (al) { return al.add({ fecha: f.fecha, lado: f.lado, blob: blob }); });
    nuevas++;
  }
  return nuevas;
}
