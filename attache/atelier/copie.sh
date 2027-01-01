#!/bin/sh
# Remet src/ dans site/ sans tout reconstruire, et vérifie chaque script
cd "$(dirname "$0")" && cp src/index.html src/atelier.css site/ && cp src/pont.css site/vue/ || exit 1
for f in outils etat shopify panneaux commandes chat atelier; do node --check src/$f.js && cp src/$f.js site/js/ || exit 1; done
node -e "const fs=require('fs');const v=fs.readFileSync('site/vue/pont.js','utf8').match(/const ICONES = (\{.*?\});\n/)[1];fs.writeFileSync('site/vue/pont.js',fs.readFileSync('src/pont.js','utf8').replace('/*ICONES*/{}',()=>v))" && node --check site/vue/pont.js
