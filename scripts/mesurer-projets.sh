#!/bin/sh
# Appeler sur deux copies locales de mesure. L'ancien moteur reste intact.
set -eu
cd "$(dirname "$0")/.."
ref=$(cd "${1:?Dossier de mesure dev.5 requis}" && pwd)
test "$ref" != "$PWD"
test "$("$ref/bin/siac" version)" = 'SiAlors 2.0.0-dev.5 · SIA2'
test "$(bin/siac version)" = 'SiAlors 2.0.0-dev.6 · SIA2'
go build -trimpath -o bin/destinations ./banc/destinations
ici=$PWD
(cd "$ref" && go build -trimpath -o "$ici/bin/destinations-avant" "$ici/banc/destinations/main.go")
python3 -Bu banc/destinations/mesurer.py
python3 -Bu banc/destinations/editeurs.py "$ref"
python3 -Bu banc/destinations/memoire.py "$ref"
