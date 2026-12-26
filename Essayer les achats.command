#!/bin/sh
# Les clés ne sont affichées que dans ce terminal de démonstration.
set -eu
umask 077
cd "$(dirname "$0")"
racine=$(mktemp -d "${TMPDIR:-/tmp}/sialors-achats.XXXXXXXX")
nettoyer() { rm -rf -- "$racine"; }
trap nettoyer EXIT
trap 'exit 130' INT TERM HUP
./bin/sialors creer "$racine/demo" achats
a=$(./bin/sialors cle)
b=$(./bin/sialors cle)
c=$(./bin/sialors cle)
SIALORS_COMPTES=$(printf '[{"nom":"lea","role":"acheteur","jeton":"%s"},{"nom":"tom","role":"responsable","jeton":"%s"},{"nom":"ines","role":"controle","jeton":"%s"}]' "$a" "$b" "$c")
export SIALORS_COMPTES
printf '\nOuvrez http://127.0.0.1:9085 dans un navigateur une fois le service prêt.\nClés privées pour cet essai uniquement. Déconnectez-vous entre les étapes.\n\n'
printf '1. Léa prépare le dossier A1 avec une réserve de 5.\n%s\n' "$a"
printf '2. Tom reprend le dossier et donne le premier accord.\n%s\n' "$b"
printf '3. Inès reprend le dossier et donne le second accord.\n%s\n' "$c"
printf '4. Léa reprend le dossier et confirme en local.\nAucun achat réel. Ctrl + C arrête le service et efface les essais.\n'
unset a b c
./bin/sialors lancer "$racine/demo" --ecouter http://127.0.0.1:9085 --base achats.db
