#!/bin/sh
# Installation locale optionnelle sur Mac, dans un répertoire privé.
# Appeler après vérification de l'archive provenant d'une source de confiance.
set -eu
umask 077
test "$#" = 2 || { printf 'Usage : activer.sh distribution installation\n' >&2; exit 2; }
src=$(cd "$1" && pwd -P)
test ! -L "$2" || exit 2
test -d "$2" || mkdir -m 700 "$2"
cd "$2"
test "$(/usr/bin/stat -f %u .)" = "$(id -u)" && test "$(/usr/bin/stat -f %Lp .)" = 700 || { echo "Répertoire privé de mode 700 attendu." >&2;exit 2; }
test ! -e courant || test -L courant || exit 2
test ! -L versions || exit 2
mkdir -p versions
stage=$(mktemp -d ./versions/edition.XXXXXXXX)
liaison=./activation-${stage##*/}
trap 'rm -f "$liaison"' EXIT
trap 'exit 130' INT HUP TERM
for nom in sialors siac; do
  f=$src/bin/$nom
  if test "$nom" = siac && test ! -f "$f";then continue;fi
  test -f "$f" && test ! -L "$f" || exit 2
  /usr/bin/install -m 700 "$f" "$stage/$nom"
  cmp "$f" "$stage/$nom"
  /usr/bin/codesign --verify --strict "$stage/$nom"
done
version=$("$stage/sialors" version)
case "$version" in
 "SiAlors 1.0.1-rc.1") test "$("$stage/siac" version)" = "SiAlors 1.0.1-rc.1 · SIA2" ;;
 "SiAlors 1.0.1-rc.2") test "$("$stage/siac" version)" = "SiAlors 1.0.1-rc.2 · SIA2" ;;
 "SiAlors 1.0.1-rc.3") test "$("$stage/siac" version)" = "SiAlors 1.0.1-rc.3 · SIA2" ;;
 "SiAlors 1.0.1-rc.4") test "$("$stage/siac" version)" = "SiAlors 1.0.1-rc.4 · SIA2" ;;
 "SiAlors 1.0.1-rc.5") test "$("$stage/siac" version)" = "SiAlors 1.0.1-rc.5 · SIA2" ;;
 "SiAlors 1.0.1-rc.6") test "$("$stage/siac" version)" = "SiAlors 1.0.1-rc.6 · SIA2" ;;
 "SiAlors 1.0.1-rc.7") test "$("$stage/siac" version)" = "SiAlors 1.0.1-rc.7 · SIA2" ;;
 "SiAlors 1.0.1-rc.8") test "$("$stage/siac" version)" = "SiAlors 1.0.1-rc.8 · SIA2" ;;
 "SiAlors 2.0.0-dev.1") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.1 · SIA2" ;;
 "SiAlors 2.0.0-dev.2") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.2 · SIA2" ;;
 "SiAlors 2.0.0-dev.3") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.3 · SIA2" ;;
 "SiAlors 2.0.0-dev.4") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.4 · SIA2" ;;
 "SiAlors 2.0.0-dev.9") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.9 · SIA2" ;;
 "SiAlors 2.0.0-dev.8") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.8 · SIA2" ;;
 "SiAlors 2.0.0-dev.7") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.7 · SIA2" ;;
 "SiAlors 2.0.0-dev.6") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.6 · SIA2" ;;
 "SiAlors 2.0.0-dev.5") test "$("$stage/siac" version)" = "SiAlors 2.0.0-dev.5 · SIA2" ;;
 "SiAlors 1.0.0") case "$("$stage/siac" version)" in "SiAlors 1.0.0 · cœur SIA1"|"SiAlors 1.0.0 · SIA2") ;; *) exit 1 ;; esac ;;
 "SiAlors 0.9.0") test ! -f "$stage/siac" ;;
 *) echo "Version non prise en charge." >&2;exit 2;;
esac
ln -s "$stage" "$liaison"
# -h empêche de suivre le lien courant vers l'ancien répertoire sur macOS.
mv -fh "$liaison" courant
printf '%s · %s\n' "$version" "$stage"
