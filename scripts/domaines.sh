#!/bin/sh
# Synchronise les exemples éditoriaux du site et les programmes hors ligne.
set -eu
cd "$(dirname "$0")/.."
for f in site/dist/exemples/*.csv; do
  id=$(basename "$f" .csv)
  mkdir -p "exemples/$id"
  if [ "$id" = support ]; then
    cp "site/dist/exemples/support.sialors" exemples/support/apres.sialors
  else
    cp "site/dist/exemples/$id.sialors" "exemples/$id/regle.sialors"
    cp "$f" "exemples/$id/lot.csv"
  fi
done
