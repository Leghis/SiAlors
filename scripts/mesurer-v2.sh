#!/bin/sh
# Depuis un dossier de mesure de la 2.0 et une copie de référence Dev4.
set -eu
cd "$(dirname "$0")/.."
ref=$(cd "${1:?Dossier de mesure Dev4 requis}" && pwd)
test "$ref" != "$PWD"
test "$("$ref/bin/siac" version)" = 'SiAlors 2.0.0-dev.4 · SIA2'
make executable
for cible in mesurer:banc mesurer-services:banc/services mesurer-flux:banc/flux; do
  go build -trimpath -o "bin/${cible%:*}" "./${cible#*:}"
done
# Le lanceur est commun. Le moteur et le compilateur de la référence restent intacts.
cp banc/flux/*.sialors banc/flux/main.go "$ref/banc/flux/"
(cd "$ref" && go build -trimpath -o bin/mesurer-flux ./banc/flux)
(cd banc/flux && python3 -Bu mesurer.py)
echo "Comparaison à quatre langages terminée"
(cd banc && python3 -Bu experience.py && python3 -Bu duel.py && python3 -Bu duel.py --deux)
cp banc/resultats-duel.json docs/mesures/duel-v2.json
cp banc/resultats-complets.json docs/mesures/comparatif-v2.json
cp banc/*.csv "$ref/banc/"
echo "Comparaison multicœur terminée"
python3 -Bu banc/autonomie/repliquer.py "$ref" .
echo "Compilation terminée"
python3 -Bu banc/flux/latences.py "$ref/bin/mesurer-flux"
echo "Série longue terminée"
python3 -Bu banc/services/rafales.py "$ref/bin/siac"
python3 -Bu banc/services/rafales.py "$ref/bin/siac" --continu
echo "Stockage terminé"
python3 -B banc/v2/previsions.py
python3 -Bu banc/v2/confirmer.py "$ref"
go build -trimpath -o bin/quais ./banc/v2
ici=$PWD
(cd "$ref" && go build -trimpath -o "$ici/bin/quais-avant" ./banc/v2)
python3 -B banc/v2/quais.py
go test ./banc/v2 -run '^$' -bench '^BenchmarkQuais$' -benchmem -benchtime=20x -count=5 -cpu=1 >bin/allocations-quais.txt
python3 -B banc/v2/memoire.py <bin/allocations-quais.txt
./scripts/mesurer-projets.sh "$ref"
