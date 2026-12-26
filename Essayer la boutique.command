#!/bin/sh
# Essai isolé. Ne jamais modifier une base de l'utilisateur.
set -eu
umask 077
cd "$(dirname "$0")"
racine=$(mktemp -d "${TMPDIR:-/tmp}/sialors-boutique.XXXXXXXX")
nettoyer() {
  rm -rf -- "$racine"
}
trap nettoyer EXIT
trap 'exit 130' INT TERM HUP
./bin/sialors creer "$racine/demo" boutique
cle=$(./bin/sialors cle)
SIALORS_COMPTES=$(printf '[{"nom":"lea","role":"vente","jeton":"%s"}]' "$cle")
export SIALORS_COMPTES
printf '\nOuvrez http://127.0.0.1:9080 dès que le service est prêt.\nVotre clé de session privée pour cet essai\n%s\n\n' "$cle"
unset cle
printf 'Réservez une unité de la référence A. Recommencez pour voir le refus.\nCtrl + C arrête la démonstration et efface ses données temporaires.\n'
./bin/sialors lancer "$racine/demo" --ecouter http://127.0.0.1:9080 --base boutique.db
