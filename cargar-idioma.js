// Solo se descarga la lista de traducciones del idioma elegido (en español no hace falta ninguna).
// document.write la carga aquí mismo, antes que el resto de archivos.
// (Está en un archivo aparte y no dentro de index.html porque la regla de seguridad
// Content-Security-Policy solo deja ejecutar código que venga en archivos de la propia web.)
if (IDIOMA_ACTUAL !== "es") document.write('<script src="idiomas-' + IDIOMA_ACTUAL + '.js"><\/script>');
