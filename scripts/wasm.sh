#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p site/compilation
GOOS=js GOARCH=wasm CGO_ENABLED=0 go build -buildvcs=false -trimpath -ldflags="-s -w" -o site/compilation/sialors.wasm ./cmd/navigateur
install -m 644 "$(go env GOROOT)/lib/wasm/wasm_exec.js" site/compilation/
install -m 644 "$(go env GOROOT)/LICENSE" site/compilation/LICENCE-Go.txt
mkdir -p services/web
# L'assemblage du serveur peut lire ces ressources pendant la préparation
# du site. Publier chaque fichier complet par renommage sur le même volume.
dossier=$(mktemp -d services/.wasm.XXXXXXXX)
trap 'case "$dossier" in services/.wasm.????????) rm -rf "$dossier" ;; esac' EXIT
gzip -9cn site/compilation/sialors.wasm > "$dossier/langage.bin"
chmod 644 "$dossier/langage.bin"
for nom in wasm_exec.js LICENCE-Go.txt; do
  install -m 644 "site/compilation/$nom" "$dossier/$nom"
done
for nom in wasm_exec.js LICENCE-Go.txt langage.bin; do
  mv -f "$dossier/$nom" "services/web/$nom"
done
