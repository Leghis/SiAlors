#!/bin/sh
# Synchronise les exemples éditoriaux du site et les programmes hors ligne.
set -eu
cd "$(dirname "$0")/.."
for f in site/dist/exemples/*.csv; do
  id=$(basename "$f" .csv)
  if [ "$id" = retours ]; then
    cmp "$f" "exemples/avis/retours.csv"
    continue
  fi
  mkdir -p "exemples/$id"
  if [ "$id" = support ]; then
    cp "site/dist/exemples/support.sialors" exemples/support/apres.sialors
  else
    cp "site/dist/exemples/$id.sialors" "exemples/$id/regle.sialors"
    cp "$f" "exemples/$id/lot.csv"
  fi
done
