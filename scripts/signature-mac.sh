#!/bin/sh
# Prépare une copie des deux terminaux. L'horodatage contacte Apple.
# Ne modifie ni l’original ni le trousseau. Aucun envoi à la notarisation.
set -eu
umask 077
test "$#" -eq 2 || { echo "Usage · signature-mac.sh 'Developer ID Application: …' dossier-neuf" >&2; exit 2; }
identite=$1
dest=$2
case "$identite" in
 "Developer ID Application: "*) ;;
 *) echo "Une identité Developer ID Application est requise." >&2; exit 2 ;;
esac
/usr/bin/security find-identity -v -p codesigning | /usr/bin/grep -Fq "\"$identite\"" || {
 echo "Identité indisponible. Aucune signature créée." >&2
 exit 2
}
test ! -e "$dest" && test ! -L "$dest"
racine=$(cd "$(dirname "$0")/.." && pwd -P)
mkdir -m 700 -- "$dest"
for nom in sialors siac; do
 /usr/bin/install -m 755 "$racine/bin/$nom" "$dest/$nom"
 /usr/bin/codesign --force --sign "$identite" --options runtime --timestamp --identifier "org.sialors.$nom" "$dest/$nom"
 /usr/bin/codesign --verify --strict --verbose=2 "$dest/$nom"
 /usr/bin/codesign -d --verbose=4 "$dest/$nom" 2>&1 | /usr/bin/grep -Fx "Authority=$identite"
 "$dest/$nom" version
done
echo "Copies signées. La notarisation et sa vérification restent à effectuer."
