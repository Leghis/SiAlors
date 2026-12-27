#!/bin/sh
# Depuis un dossier fraîchement extrait. Aucune modification du trousseau.
set -eu
umask 077
cd "$(dirname "$0")/.."
case "$(/usr/bin/uname -sm)" in
  "Darwin arm64") ;;
  *) echo "Essai destiné à macOS sur puce Apple." >&2; exit 2 ;;
esac
d=$(/usr/bin/mktemp -d)
trap '/bin/rm -rf "$d"' EXIT
trap 'exit 130' HUP INT TERM
root=$PWD
for f in bin/sialors bin/siac; do
  test -f "$f" && test ! -L "$f"
  /usr/bin/codesign --verify --strict "$f"
  /usr/bin/env -i PATH=/sans-outils "./$f" version
done
test "$(./bin/sialors version)" = "SiAlors 2.0.0-dev.8"
test "$(./bin/siac version)" = "SiAlors 2.0.0-dev.8 · SIA2"
cd "$d"
/usr/bin/env -i PATH=/sans-outils "$root/bin/siac" reconstruire "$root/compilateur/independant.sialors" C1
/usr/bin/env -i PATH=/sans-outils ./C1 reconstruire "$root/compilateur/independant.sialors" C2
/usr/bin/cmp C1 C2
/usr/bin/codesign --verify --strict ./C2
/usr/bin/env -i PATH=/sans-outils ./C2 compiler "$root/projets/programmes/devis" app
/bin/cp "$root/projets/programmes/devis/commandes.csv" .
if /usr/bin/env -i PATH=/sans-outils ./app >/dev/null 2>&1; then
  echo "Lecture sans accord" >&2
  exit 1
fi
test "$(/usr/bin/env -i PATH=/sans-outils ./app --lire commandes.csv)" = "24,00 EUR"
/usr/bin/env -i PATH=/sans-outils ./C2 compiler "$root/projets/achats/commande.sialors" achat
./achat quantite=10 prix=500 | /usr/bin/grep 'vérifier'
./achat quantite=10 prix=500 --autoriser engagement | /usr/bin/grep 'proposer'
/usr/bin/env -i PATH=/sans-outils ./C2 compiler "$root/projets/programmes/offres" tarif
test "$(/usr/bin/env -i PATH=/sans-outils ./tarif)" = '[{"Tarif":{"port.Centimes":290}},{"AVerifier":null}]'
/usr/bin/codesign --verify --strict ./tarif
/usr/bin/env -i PATH=/sans-outils ./C2 --jsonl avis comparer "$root/exemples/avis/regle.sialors" "$root/exemples/avis/inclusive.sialors" "$root/exemples/avis/retours.csv" > avis.jsonl
test "$(/usr/bin/grep -c '"nature":"identique"' avis.jsonl)" -eq 4
test "$(/usr/bin/grep -c '"nature":"action"' avis.jsonl)" -eq 1
for sujet in retours validation; do
 /usr/bin/env -i PATH=/sans-outils ./C2 tester "$root/projets/intelligence/$sujet"
 /usr/bin/env -i PATH=/sans-outils ./C2 compiler "$root/projets/intelligence/$sujet" "ia-$sujet"
 /usr/bin/codesign --verify --strict "ia-$sujet"
 /usr/bin/env -i PATH=/sans-outils "./ia-$sujet" >"resultat-$sujet.txt"
 /usr/bin/env -i PATH=/sans-outils "$root/bin/sialors" executer "$root/projets/intelligence/$sujet" >"attendu-$sujet.txt"
 /usr/bin/cmp "attendu-$sujet.txt" "resultat-$sujet.txt"
done
for modele in local second equilibre; do
 /usr/bin/env -i PATH=/sans-outils ./C2 tester "$root/projets/intelligence/reclamation/$modele.sialors"
done
/usr/bin/env -i PATH=/sans-outils ./C2 tester "$root/projets/programmes/calendrier"
/usr/bin/env -i PATH=/sans-outils ./C2 compiler "$root/projets/programmes/calendrier" calendrier
/usr/bin/env -i PATH=/sans-outils ./calendrier >calendrier.txt
/usr/bin/env -i PATH=/sans-outils "$root/bin/sialors" executer "$root/projets/programmes/calendrier" >temoin.txt
/usr/bin/cmp calendrier.txt temoin.txt
for projet in achats boutique envois retours echeances relais; do
 /usr/bin/env -i PATH=/sans-outils ./C2 compiler "$root/projets/services/$projet" "$projet"
 /usr/bin/codesign --verify --strict "$projet"
done
/usr/bin/sw_vers -productVersion
/usr/bin/shasum -a 256 C1 C2
echo "Contrôle local réussi. L’identité de distribution et la notarisation nécessitent une vérification séparée."
