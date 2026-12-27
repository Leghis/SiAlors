#!/bin/sh
# Deux machines, une base et un récepteur éphémères. Écriture uniquement
# dans un nouveau dossier de relevés et dans les répertoires de compilation.
set -eu
umask 077
if [ "$#" -lt 2 ] || [ "$#" -gt 3 ] || { [ "$#" -eq 3 ] && [ "$3" != "--client-fixe" ]; }; then
  echo "Usage : $0 DOSSIER_ALPINE NOUVEAU_DOSSIER_DE_RELEVES [--client-fixe]" >&2
  exit 2
fi
alpine=$(cd "$1" && pwd -P)
mkdir "$2"
sortie=$(cd "$2" && pwd -P)
shift 2
cd "$(dirname "$0")/../.."
for outil in python3 node make go nc openssl initdb pg_ctl psql qemu-system-aarch64; do
  command -v "$outil" >/dev/null || { echo "Outil introuvable · $outil" >&2; exit 1; }
done
python3 -B -c 'import jsonschema, openapi_spec_validator, sys
assert sys.flags.optimize == 0 and sys.version_info >= (3, 10)'
travail=$(mktemp -d)
trap 'rm -rf "$travail"' EXIT
trap 'exit 1' HUP INT TERM
mkdir "$sortie/dev.8-controle" "$sortie/dev.8-confirmation"
make executable
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -buildvcs=false -trimpath -ldflags='-s -w' -o "$travail/moteur" ./cmd/sialors
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -buildvcs=false -tags sia2 -trimpath -ldflags='-s -w' -o "$travail/moteur2" ./cmd/sialors
python3 -Bu banc/relais/observatoire.py --alpine "$alpine" --cli bin/sialors --moteur "$travail/moteur"
python3 -Bu banc/relais/observatoire.py --alpine "$alpine" --cli bin/siac --moteur "$travail/moteur2" --sia2
mesurer() {
  destination=$1
  shift
  python3 -Bu banc/relais/mesurer.py --alpine "$alpine" --schemas "$@" "$destination/relais-v2.json"
}
mesurer "$sortie" --cli bin/sialors --moteur "$travail/moteur" "$@"
mesurer "$sortie/dev.8-controle" --cli bin/sialors --moteur "$travail/moteur" --liaisons-courtes "$@"
mesurer "$sortie/dev.8-confirmation" --cli bin/siac --moteur "$travail/moteur2" --sia2 "$@"
python3 -B banc/relais/verifier.py --reseau "$sortie" "$@"
