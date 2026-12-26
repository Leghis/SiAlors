#!/bin/zsh -l
set -eu
cd -- "${0:A:h}"
if ! command -v node >/dev/null 2>&1; then
  for executable in "$HOME"/.nvm/versions/node/*/bin/node(Nom) /opt/homebrew/bin/node /usr/local/bin/node; do
    if [[ -x "$executable" ]]; then
      export PATH="${executable:h}:$PATH"
      break
    fi
  done
fi
if ! command -v node >/dev/null 2>&1; then
  print "Le site local nécessite Node.js. Vous pouvez aussi ouvrir directement les deux ateliers HTML de l’archive."
  exit 1
fi
exec node serveur.mjs --ouvrir
