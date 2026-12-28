#!/bin/sh
# Junta os arquivos de src/ em assets/app.js
cd "$(dirname "$0")" && python3 scope-css.py && export LC_ALL=C && cat src/0*.js src/99-boot.js > assets/app.js && node --check assets/app.js && echo "assets/app.js ok ($(wc -l < assets/app.js) linhas)"
