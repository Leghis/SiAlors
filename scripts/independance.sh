#!/bin/sh
# Contrôle réservé à la construction du socle, hors du chemin de l'utilisateur.
set -eu
cd "$(dirname "$0")/.."
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
trap 'exit 130' HUP INT TERM
go build -buildvcs=false -trimpath -tags sia2 -o "$d/machine" ./cmd/sialors
go tool nm "$d/machine" > "$d/symboles"
grep -Fq 'sialors/programme.Lier' "$d/symboles"
grep -Fq 'sialors/moteur.LierDecision' "$d/symboles"
if grep -E 'sialors/(programme\.(Compiler|compiler|Reference|Charger|analyser|\(\*analyse\)\.(expr|primaire|bloc|definitions))|moteur\.(Compiler|CompilerProjet|lignes|decouper))($|\.)' "$d/symboles"; then
    echo "Présence du lecteur de sources historique dans la machine SIA2." >&2
    exit 1
fi
"$d/machine" amorcer compilateur/independant.sia "$d/siac"
env -i PATH=/sans-outils "$d/siac" instructions compilateur/independant.sialors >"$d/a.sia"
cmp "$d/a.sia" compilateur/independant.sia
echo "Machine autonome vérifiée sans les symboles de l’ancien lecteur de sources."
