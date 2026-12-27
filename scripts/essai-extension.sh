#!/bin/sh
# Vérifier l’extension déjà assemblée dans un hôte d’essai isolé.
set -eu
cd "$(dirname "$0")/.."
umask 077
test -s bin/SiAlors.vsix
app=${SIALORS_CODE_APP:-/Applications/Visual Studio Code.app}
CODE="${SIALORS_CODE_CLI:-$app/Contents/Resources/app/bin/code}"
hote="${SIALORS_CODE_HOTE:-$app/Contents/MacOS/Code}"
test -x "$CODE" && test -x "$hote" || { echo "Indiquer le chemin de VS Code avec SIALORS_CODE_APP ou SIALORS_CODE_CLI et SIALORS_CODE_HOTE." >&2; exit 2; }
d=$(mktemp -d /tmp/si-code.XXXXXXXX)
trap 'rm -rf "$d"' EXIT
trap 'exit 130' HUP INT TERM
installerExtensionSiAlors(){
  dossier="$1"
  mkdir -p "$dossier/profil/User" "$dossier/extensions" "$dossier/controle" "$dossier/projet";
  printf '%s\n' '{"telemetry.telemetryLevel":"off","extensions.autoCheckUpdates":false,"extensions.autoUpdate":false,"extensions.ignoreRecommendations":true,"update.mode":"none","workbench.startupEditor":"none","editor.wordBasedSuggestions":"off","workbench.settings.enableNaturalLanguageSearch":false}' > "$dossier/profil/User/settings.json";
  "$CODE" --user-data-dir "$dossier/profil" --extensions-dir "$dossier/extensions" --install-extension "$PWD/bin/SiAlors.vsix"
  "$CODE" --user-data-dir "$dossier/profil" --extensions-dir "$dossier/extensions" --list-extensions --show-versions
}

essayerExtensionSiAlors(){
  dossier="$1"
  printf '%s\n' '{"name":"controle","publisher":"controle","version":"1.0.0","engines":{"vscode":"^1.96.0"},"main":"./test.js"}' > "$dossier/controle/package.json"
  cp editeur/essai-vscode.cjs "$dossier/controle/test.js"
  "$hote" --user-data-dir "$dossier/profil" --extensions-dir "$dossier/extensions" --new-window --skip-welcome --skip-release-notes --disable-telemetry --disable-updates --extensionDevelopmentPath="$dossier/controle" --extensionTestsPath="$dossier/controle/test.js"
}

installerExtensionSiAlors "$d"
if ! essayerExtensionSiAlors "$d" > "$d/rapport" 2>&1; then
  tail -n 25 "$d/rapport" >&2
  exit 1
fi
grep 'SIALORS-VSCODE-OK' "$d/rapport"
