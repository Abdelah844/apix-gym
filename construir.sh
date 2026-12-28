#!/bin/sh
# Prepara la web para Cloudflare Pages: copia la app a la carpeta "publico"
# SIN los documentos y herramientas internas (los mismos que excluye _config.yml en GitHub Pages).
set -e
rm -rf publico
mkdir publico
for f in *.html *.js *.json *.woff *.txt CREDITOS.md fotos iconos; do cp -r "$f" publico/; done
rm -f publico/package.json
echo "Web preparada: $(find publico -type f | wc -l) archivos"
