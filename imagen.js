// =====================================================
// IMAGEN PARA COMPARTIR EL ENTRENO (para Instagram, TikTok o WhatsApp)
// Se dibuja en un <canvas> de 1080 × 1350 (formato vertical de Instagram).
// =====================================================

// Convierte un SVG (texto) en una imagen que se puede pintar en el canvas
function svgAImagen(svg, ancho, alto) {
  return new Promise(function (ok, mal) {
    const conTamano = svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="' + ancho + '" height="' + alto + '" ');
    const img = new Image();
    img.onload = function () { ok(img); };
    img.onerror = mal;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(conTamano);
  });
}

// Rectángulo con las esquinas redondeadas
function rectRedondo(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Título de la tarjeta: solo el nombre de la rutina («Martes · Espalda y bíceps» → «Espalda y bíceps»).
// Se quita el día de la rutina porque puede no coincidir con el día real; la fecha ya sale arriba.
function tituloTarjeta(s) {
  const trozos = (s.diaNombre || "").split("·");
  return tr(trozos[trozos.length - 1].trim());
}

// Ejercicios del entreno para la imagen: nombre, mejor serie y si fue récord
function ejerciciosImagen(s) {
  return s.ejercicios.map(function (e) {
    const hechas = e.series.filter(function (x) { return x.hecha && x.reps > 0; });
    if (!hechas.length) return null;
    const mejor = mejorSerieDe(e, s.fecha) || hechas[0];
    const ej = buscarEj(e.id);
    return { nombre: tr(ej.nombre), series: hechas.length, mejor: decimales(convertirUnidades(tr(textoMarca(e.id, mejor.peso, mejor.reps)))) };
  }).filter(Boolean);
}

async function crearImagenEntreno(s) {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  // La lista de ejercicios hace crecer la imagen hacia abajo (de 1350 a 1920 como mucho)
  const lista = ejerciciosImagen(s), MAX_EJ = 8;
  const filas = Math.min(lista.length, MAX_EJ) + (lista.length > MAX_EJ ? 1 : 0);
  const W = 1080, H = Math.min(1920, Math.max(1350, 1322 + filas * 58));   // 862 = donde empieza la lista con el título en 2 líneas
  const lienzo = document.createElement("canvas");
  lienzo.width = W; lienzo.height = H;
  const ctx = lienzo.getContext("2d");
  const TITULO = '"Chakra Petch", sans-serif', TEXTO = '"Manrope", sans-serif';

  // 1. Fondo oscuro con un brillo morado
  const fondo = ctx.createLinearGradient(0, 0, W, H);
  fondo.addColorStop(0, "#0E0E16"); fondo.addColorStop(1, "#24194A");
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  const brillo = ctx.createRadialGradient(W * 0.8, 260, 0, W * 0.8, 260, 520);
  brillo.addColorStop(0, "rgba(138,92,255,.45)"); brillo.addColorStop(1, "rgba(138,92,255,0)");
  ctx.fillStyle = brillo; ctx.fillRect(0, 0, W, H);

  // 2. Cabecera: nombre de la app y fecha
  ctx.fillStyle = "#9A7CFF"; ctx.font = "700 44px " + TITULO; ctx.textBaseline = "top";
  ctx.fillText("APIX GYM", 80, 80);
  ctx.fillStyle = "#A8A8BC"; ctx.font = "500 34px " + TEXTO;
  ctx.fillText(tr(fechaBonita(s.fecha)), 80, 140);

  // 3. Apix celebrando (amarillo si has completado el entreno)
  const apix = await svgAImagen(apixSVG(humorResumen(s)), 300, 300);
  ctx.drawImage(apix, W - 380, 60, 300, 300);

  // 4. Título: el nombre de la rutina (en dos líneas si es largo)
  ctx.fillStyle = "#FFFFFF"; ctx.font = "700 84px " + TITULO;
  const palabras = tituloTarjeta(s).toUpperCase().split(" ");
  let linea = "", y = 400; const lineas = [];
  for (const p of palabras) { const prueba = linea ? linea + " " + p : p; if (ctx.measureText(prueba).width > W - 160 && linea) { lineas.push(linea); linea = p; } else linea = prueba; }
  lineas.push(linea);
  for (const l of lineas.slice(0, 2)) { ctx.fillText(l, 80, y); y += 96; }

  // 5. Tres cifras: duración, series y kg
  const cifras = [[s.duracion, tr("min")], [s.seriesEfectivas, tr("series")], [miles(pesoVista(s.volumen)), unidadPeso()]];
  const anchoCaja = (W - 160 - 40) / 3; y += 30;
  cifras.forEach(function (c, i) {
    const x = 80 + i * (anchoCaja + 20);
    ctx.fillStyle = "rgba(255,255,255,.07)"; rectRedondo(ctx, x, y, anchoCaja, 190, 28); ctx.fill();
    ctx.fillStyle = "#FFFFFF"; ctx.font = "700 72px " + TITULO; ctx.textAlign = "center";
    ctx.fillText(String(c[0]), x + anchoCaja / 2, y + 36);
    ctx.fillStyle = "#A8A8BC"; ctx.font = "600 32px " + TEXTO;
    ctx.fillText(c[1], x + anchoCaja / 2, y + 126);
    ctx.textAlign = "left";
  });
  y += 240;

  // 6. Ejercicios del entreno con la mejor serie de cada uno (sin trofeos ni colores de récord: más sobrio)
  if (lista.length) {
    ctx.fillStyle = "#FFFFFF"; ctx.font = "700 40px " + TITULO;
    ctx.fillText(tr("Ejercicios") + " (" + lista.length + ")", 80, y); y += 70;
    for (const x of lista.slice(0, MAX_EJ)) {
      ctx.font = "700 32px " + TEXTO; ctx.textAlign = "right";
      ctx.fillStyle = "#C9C2FF";
      ctx.fillText(x.mejor, W - 80, y + 2);
      const anchoDato = ctx.measureText(x.mejor).width;
      ctx.textAlign = "left"; ctx.fillStyle = "#FFFFFF"; ctx.font = "600 34px " + TEXTO;
      ctx.fillText(textoQueCabe(ctx, x.nombre, W - 160 - anchoDato - 30), 80, y);
      y += 58;
    }
    if (lista.length > MAX_EJ) { ctx.fillStyle = "#A8A8BC"; ctx.font = "600 30px " + TEXTO; ctx.fillText(tr("y " + (lista.length - MAX_EJ) + " más"), 80, y); y += 58; }
    y += 20;
  }

  // 7. Rango global con su insignia y la racha
  const pg = puntosGlobal();
  const rg = pg === null ? null : rangoDePuntos(pg);
  const yRango = H - 330;
  ctx.fillStyle = "rgba(255,255,255,.07)"; rectRedondo(ctx, 80, yRango, W - 160, 180, 28); ctx.fill();
  if (rg !== null) { const ins = await svgAImagen(insignia(rg, "lg"), 150, 146); ctx.drawImage(ins, 100, yRango + 17, 150, 146); }
  ctx.fillStyle = "#A8A8BC"; ctx.font = "600 30px " + TEXTO;
  ctx.fillText(tr("Rango global"), 280, yRango + 38);
  ctx.fillStyle = "#FFFFFF"; ctx.font = "700 56px " + TITULO;
  ctx.fillText(tr(nombreRango(rg)).toUpperCase(), 280, yRango + 80);
  const racha = rachaSemanas();
  if (racha > 0) { ctx.fillStyle = "#FF9F43"; ctx.font = "700 34px " + TEXTO; ctx.textAlign = "right"; ctx.fillText("🔥 " + racha, W - 110, yRango + 38); ctx.textAlign = "left"; }

  // 8. Pie: dónde descargar la app
  ctx.fillStyle = "#A8A8BC"; ctx.font = "600 30px " + TEXTO; ctx.textAlign = "center";
  ctx.fillText(tr("Entrena conmigo en Apix Gym"), W / 2, H - 110);
  ctx.fillStyle = "#9A7CFF"; ctx.font = "700 30px " + TEXTO;
  ctx.fillText(URL_APP.replace(/^https?:\/\//, "").replace(/\/$/, ""), W / 2, H - 66);
  ctx.textAlign = "left";

  return new Promise(function (ok) { lienzo.toBlob(ok, "image/png"); });
}

// Comparte una imagen con su texto (WhatsApp la manda con el texto debajo). Si el móvil no puede
// compartir imágenes, comparte solo el texto con el enlace.
async function compartirImagen(blob, nombre, titulo, texto) {
  const archivo = blob ? new File([blob], nombre, { type: "image/png" }) : null;
  if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: titulo, text: texto }); toast("✓ Enviado", "ok"); }
    catch (e) { /* el usuario ha cancelado */ }
    return;
  }
  compartirTexto(titulo, texto);
}

// Comparte la imagen (WhatsApp, Instagram...) o, si el móvil no puede, la descarga
async function compartirImagenEntreno(s, texto) {
  toast("Creando la imagen…");
  let blob;
  try { blob = await crearImagenEntreno(s); } catch (e) { toast("No se ha podido crear la imagen", "error"); return; }
  const archivo = new File([blob], "apix-gym-entreno.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: tr("Mi entreno"), text: texto || (tr("Entrena conmigo en Apix Gym") + " " + URL_APP) }); }
    catch (e) { /* el usuario ha cancelado */ }
    return;
  }
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob); enlace.download = "apix-gym-entreno.png";
  document.body.appendChild(enlace); enlace.click(); enlace.remove();
  setTimeout(function () { URL.revokeObjectURL(enlace.href); }, 4000);
  toast("✓ Imagen descargada", "ok");
}

// =====================================================
// IMAGEN DEL RESUMEN DEL MES (como el "Wrapped" de Spotify, pero del gym)
// =====================================================
async function crearImagenMes(d) {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const W = 1080, H = 1350;
  const lienzo = document.createElement("canvas");
  lienzo.width = W; lienzo.height = H;
  const ctx = lienzo.getContext("2d");
  const TITULO = '"Chakra Petch", sans-serif', TEXTO = '"Manrope", sans-serif';

  // 1. Fondo: igual que la imagen del entreno
  const fondo = ctx.createLinearGradient(0, 0, W, H);
  fondo.addColorStop(0, "#0E0E16"); fondo.addColorStop(1, "#24194A");
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  const brillo = ctx.createRadialGradient(W * 0.75, 300, 0, W * 0.75, 300, 560);
  brillo.addColorStop(0, "rgba(138,92,255,.5)"); brillo.addColorStop(1, "rgba(138,92,255,0)");
  ctx.fillStyle = brillo; ctx.fillRect(0, 0, W, H);

  // 2. Cabecera y título del mes
  ctx.textBaseline = "top";
  ctx.fillStyle = "#9A7CFF"; ctx.font = "700 44px " + TITULO;
  ctx.fillText("APIX GYM", 80, 80);
  ctx.fillStyle = "#A8A8BC"; ctx.font = "600 38px " + TEXTO;
  ctx.fillText(tr("Mi mes de"), 80, 200);
  ctx.fillStyle = "#FFFFFF"; ctx.font = "700 110px " + TITULO;
  ctx.fillText(nombreMes(d.mes).toUpperCase(), 80, 250);

  // 3. Apix celebrando
  const apix = await svgAImagen(apixSVG(d.entrenos ? "celebra" : "descanso"), 280, 280);
  ctx.drawImage(apix, W - 360, 60, 280, 280);

  // 4. Cuatro cifras en dos filas
  const cifras = [[d.entrenos, tr(plural(d.entrenos, "entreno", "entrenos"))], [d.series, tr(plural(d.series, "serie efectiva", "series efectivas"))], [d.prs, tr(plural(d.prs, "récord", "récords"))], [rachaSemanas(), tr(plural(rachaSemanas(), "semana de racha", "semanas de racha"))]];
  const anchoCaja = (W - 160 - 30) / 2;
  let y = 420;
  cifras.forEach(function (c, i) {
    const x = 80 + (i % 2) * (anchoCaja + 30);
    const yy = y + Math.floor(i / 2) * 230;
    ctx.fillStyle = "rgba(255,255,255,.07)"; rectRedondo(ctx, x, yy, anchoCaja, 200, 28); ctx.fill();
    ctx.fillStyle = i === 2 ? "#FF5C8A" : "#FFFFFF"; ctx.font = "700 88px " + TITULO; ctx.textAlign = "center";
    ctx.fillText(String(c[0]), x + anchoCaja / 2, yy + 30);
    ctx.fillStyle = "#A8A8BC"; ctx.font = "600 32px " + TEXTO;
    ctx.fillText(c[1], x + anchoCaja / 2, yy + 138);
    ctx.textAlign = "left";
  });
  y += 480;

  // 5. Peso total y su comparación divertida
  ctx.fillStyle = "#A8A8BC"; ctx.font = "600 32px " + TEXTO;
  ctx.fillText(tr("Peso total levantado"), 80, y);
  ctx.fillStyle = "#FFFFFF"; ctx.font = "700 64px " + TITULO;
  ctx.fillText(miles(pesoVista(d.volumen)) + " " + unidadPeso(), 80, y + 44);
  const eq = equivalenciaPeso(d.volumen);
  if (eq) { ctx.fillStyle = "#FFD23F"; ctx.font = "700 36px " + TEXTO; ctx.fillText(tr(eq), 80, y + 124); }
  y += 190;

  // 6. Mejor avance del mes
  if (d.mejor) {
    ctx.fillStyle = "#3DDC97"; ctx.font = "700 36px " + TEXTO;
    const txt = "▲ +" + (Math.round(pesoVista(d.mejor.sube) * 10) / 10).toLocaleString(localeApp()) + " " + unidadPeso() + " · " + tr(buscarEj(d.mejor.id).nombre);
    ctx.fillText(txt.length > 46 ? txt.slice(0, 45) + "…" : txt, 80, y);
  }

  // 7. Pie
  ctx.fillStyle = "#A8A8BC"; ctx.font = "600 30px " + TEXTO; ctx.textAlign = "center";
  ctx.fillText(tr("Entrena conmigo en Apix Gym"), W / 2, H - 110);
  ctx.fillStyle = "#9A7CFF"; ctx.font = "700 30px " + TEXTO;
  ctx.fillText(URL_APP.replace(/^https?:\/\//, "").replace(/\/$/, ""), W / 2, H - 66);
  ctx.textAlign = "left";

  return new Promise(function (ok) { lienzo.toBlob(ok, "image/png"); });
}

async function compartirImagenMes() {
  const d = datosDelMes(mesParaCompartir());
  if (!d.entrenos) { toast("Aún no hay entrenos este mes", "error"); return; }
  toast("Creando la imagen…");
  let blob;
  try { blob = await crearImagenMes(d); } catch (e) { toast("No se ha podido crear la imagen", "error"); return; }
  const archivo = new File([blob], "apix-gym-mi-mes.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: tr("Mi mes en el gym"), text: tr("Entrena conmigo en Apix Gym") + " " + URL_APP }); }
    catch (e) { /* el usuario ha cancelado */ }
    return;
  }
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob); enlace.download = "apix-gym-mi-mes.png";
  document.body.appendChild(enlace); enlace.click(); enlace.remove();
  setTimeout(function () { URL.revokeObjectURL(enlace.href); }, 4000);
  toast("✓ Imagen descargada", "ok");
}

// =====================================================
// IMAGEN DE LA RUTINA (para enseñarla en historias, Reddit o TikTok)
// 1080 de ancho; el alto crece con los días (de 1350 hacia arriba).
// =====================================================
// Corta un texto con "…" si no cabe en el ancho
function textoQueCabe(ctx, texto, ancho) {
  if (ctx.measureText(texto).width <= ancho) return texto;
  while (texto.length > 1 && ctx.measureText(texto + "…").width > ancho) texto = texto.slice(0, -1);
  return texto.trim() + "…";
}
// Parte un texto en líneas que quepan en el ancho (como mucho "max" líneas; la última con "…")
function lineasQueCaben(ctx, texto, ancho, max) {
  const palabras = String(texto).split(" "), lineas = [];
  let linea = "";
  for (const p of palabras) {
    const prueba = linea ? linea + " " + p : p;
    if (ctx.measureText(prueba).width > ancho && linea) { lineas.push(linea); linea = p; } else linea = prueba;
  }
  lineas.push(linea);
  if (lineas.length > max) { const resto = lineas.slice(max - 1).join(" "); lineas.length = max - 1; lineas.push(textoQueCabe(ctx, resto, ancho)); }
  return lineas;
}
async function crearImagenRutina(r) {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const TITULO = '"Chakra Petch", sans-serif', TEXTO = '"Manrope", sans-serif';
  const W = 1080, cols = r.dias.length > 2 ? 2 : 1, hueco = 24;
  const anchoCol = (W - 160 - hueco * (cols - 1)) / cols;
  // Cada ejercicio ocupa 1 o 2 líneas (los nombres largos no se cortan, bajan a la línea de abajo)
  const medir = document.createElement("canvas").getContext("2d");
  medir.font = "600 26px " + TEXTO;
  const anchoNombre = anchoCol - 56 - 96;
  const lineasEj = function (o) { const ej = buscarEj(o.id); return lineasQueCaben(medir, tr(ej ? ej.nombre : o.id), anchoNombre, 2); };
  const altoDia = function (d) { return 92 + d.ejercicios.reduce(function (n, o) { return n + lineasEj(o).length * 32 + 14; }, 0) + 20; };
  // Alto: cabecera + filas de tarjetas (cada fila tan alta como su tarjeta más alta) + pie
  let altoDias = 0;
  for (let i = 0; i < r.dias.length; i += cols) altoDias += Math.max.apply(null, r.dias.slice(i, i + cols).map(altoDia)) + hueco;
  const H = Math.max(1350, 470 + altoDias + 190);
  const lienzo = document.createElement("canvas");
  lienzo.width = W; lienzo.height = H;
  const ctx = lienzo.getContext("2d");
  // Fondo como el de la imagen del entreno
  const fondo = ctx.createLinearGradient(0, 0, W, H);
  fondo.addColorStop(0, "#0E0E16"); fondo.addColorStop(1, "#24194A");
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  const brillo = ctx.createRadialGradient(W * 0.8, 220, 0, W * 0.8, 220, 520);
  brillo.addColorStop(0, "rgba(138,92,255,.40)"); brillo.addColorStop(1, "rgba(138,92,255,0)");
  ctx.fillStyle = brillo; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "top";
  // Cabecera
  ctx.fillStyle = "#9A7CFF"; ctx.font = "700 44px " + TITULO; ctx.fillText("APIX GYM", 80, 80);
  ctx.fillStyle = "#A8A8BC"; ctx.font = "500 34px " + TEXTO;
  const autor = estado.perfil && estado.perfil.nombre ? tr("Rutina de") + " " + estado.perfil.nombre : tr("Mi rutina");
  ctx.fillText(textoQueCabe(ctx, autor, W - 480), 80, 140);
  const apix = await svgAImagen(apixSVG("anima"), 260, 260);
  ctx.drawImage(apix, W - 340, 50, 260, 260);
  // Nombre de la rutina (hasta 2 líneas)
  ctx.fillStyle = "#FFFFFF"; ctx.font = "700 72px " + TITULO;
  const palabras = String(r.nombre).toUpperCase().split(" ");
  let linea = "", y = 250; const lineas = [];
  for (const p of palabras) { const prueba = linea ? linea + " " + p : p; if (ctx.measureText(prueba).width > W - 400 && linea) { lineas.push(linea); linea = p; } else linea = prueba; }
  lineas.push(linea);
  for (const l of lineas.slice(0, 2)) { ctx.fillText(textoQueCabe(ctx, l, W - 160), 80, y); y += 80; }
  const total = r.dias.reduce(function (n, d) { return n + d.ejercicios.length; }, 0);
  ctx.fillStyle = "#C9C2FF"; ctx.font = "600 32px " + TEXTO;
  ctx.fillText(r.dias.length + " " + tr(r.dias.length === 1 ? "día" : "días") + " · " + total + " " + tr("ejercicios"), 80, y + 6);
  // Tarjetas de los días
  let yFila = 470;
  for (let i = 0; i < r.dias.length; i += cols) {
    const fila = r.dias.slice(i, i + cols);
    const alto = Math.max.apply(null, fila.map(altoDia));
    fila.forEach(function (d, k) {
      const x = 80 + k * (anchoCol + hueco);
      ctx.fillStyle = "rgba(255,255,255,.07)"; rectRedondo(ctx, x, yFila, anchoCol, alto, 26); ctx.fill();
      ctx.fillStyle = "#9A7CFF"; ctx.font = "700 34px " + TITULO;
      ctx.fillText(textoQueCabe(ctx, tr(d.nombre).toUpperCase(), anchoCol - 56), x + 28, yFila + 28);
      let yE = yFila + 92;
      for (const o of d.ejercicios) {
        const esquema = o.series + "×" + (o.repMin === o.repMax ? o.repMin : o.repMin + "-" + o.repMax);
        ctx.font = "700 24px " + TEXTO; ctx.fillStyle = "#C9C2FF"; ctx.textAlign = "right";
        ctx.fillText(esquema, x + anchoCol - 28, yE + 2);
        ctx.textAlign = "left"; ctx.fillStyle = "#FFFFFF"; ctx.font = "600 26px " + TEXTO;
        for (const l of lineasEj(o)) { ctx.fillText(l, x + 28, yE); yE += 32; }
        yE += 14;
      }
    });
    yFila += alto + hueco;
  }
  // Pie
  ctx.textAlign = "center";
  ctx.fillStyle = "#A8A8BC"; ctx.font = "600 30px " + TEXTO;
  ctx.fillText(tr("Hazla tú también en Apix Gym"), W / 2, H - 120);
  ctx.fillStyle = "#9A7CFF"; ctx.font = "700 30px " + TEXTO;
  ctx.fillText(URL_APP.replace(/^https?:\/\//, "").replace(/\/$/, ""), W / 2, H - 76);
  ctx.textAlign = "left";
  return new Promise(function (ok) { lienzo.toBlob(ok, "image/png"); });
}
