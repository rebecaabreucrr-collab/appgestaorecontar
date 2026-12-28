#!/bin/sh
# Gera o pacote de atualização em dist/:
#   dist/recontar-gestao.zip  -> plugin (sem src/ e sem os dados iniciais em data/)
#   dist/update.json          -> versão lida pelo WordPress para se atualizar sozinho
# Uso: ./release.sh "o que mudou"
set -e
cd "$(dirname "$0")"
./build.sh
VERSION=$(sed -n "s/.*define( 'RCG_VERSION', '\([^']*\)' );.*/\1/p" recontar-gestao.php)
CHANGELOG=${1:-"Melhorias no aplicativo."}
TMP=$(mktemp -d)
mkdir -p "$TMP/recontar-gestao" dist
tar --exclude=./src --exclude=./dist --exclude=./data --exclude=./.git --exclude=./build.sh --exclude=./scope-css.py --exclude=./release.sh --exclude=./tests -cf - . | (cd "$TMP/recontar-gestao" && tar -xf -)
mkdir -p "$TMP/recontar-gestao/data" && echo "<?php // Silence is golden." > "$TMP/recontar-gestao/data/index.php"
# Dados copiados do Notion (Escritório): entram no pacote para preencher o app na atualização.
cp data/compromissos.php data/controles.php data/paginas.php "$TMP/recontar-gestao/data/"
(cd "$TMP" && zip -rq recontar-gestao.zip recontar-gestao)
mv "$TMP/recontar-gestao.zip" dist/recontar-gestao.zip
python3 -c "import json,sys; json.dump({'version': sys.argv[1], 'requires': '6.0', 'changelog': sys.argv[2]}, open('dist/update.json','w'), ensure_ascii=False, indent=1)" "$VERSION" "$CHANGELOG"
echo "dist pronto: versão $VERSION"
