# Suivre un colis sans donner les droits au modèle

Dans la [boutique fictive](https://sialors.ayinamaerik.workers.dev/formation?projet=vigilance), un client écrit « suivi du colis ». Le premier avis est enrichi, le second utilise le classifieur classique. Tous deux s’exécutent localement. Les fonctions typées ne font qu’additionner un nombre. Une proposition n’envoie rien.

## Rejouer depuis la racine du dépôt

Construire les exécutables avec `make executable`. Le script d’essai crée un registre temporaire et une clé éphémère. Il teste chaque étape dans un processus différent avec les deux terminaux. Les fichiers temporaires disparaissent à la fin.

```sh
./bin/siac tester projets/intelligence/retours
./bin/sialors executer projets/intelligence/retours
./bin/siac executer projets/intelligence/validation
./bin/siac supervision aide
python3 -B scripts/supervision.py
```

Pour reproduire manuellement l’accord sous macOS ou Linux, cet exemple utilise un sous-shell. Les noms « depot » et « lecture » désignent des rôles fictifs. Aucune clé ne doit être copiée dans un fichier de projet. Le registre est privé et disparaît en fin d’essai.

```sh
(
  set -eu
  umask 077
  registre=$(mktemp -d)
  trap 'rm -rf -- "$registre"' EXIT
  SIALORS_CLE_FLUX=$(python3 -c 'import secrets; print(secrets.token_hex(32))')
  export SIALORS_CLE_FLUX
  export SIALORS_RELECTEUR=lecture SIALORS_CAPACITE=escalade
  dossier=projets/intelligence/reclamation
  for operation in lancer valider reprendre etat; do
    ./bin/siac --json supervision "$operation" "$dossier/local.sialors" \
      "$dossier/second.sialors" "$registre" R14 r1 depot reclamations-1 60 300 \
      "message=suivi du colis" numero=14
  done
)
```

- À la ligne 35, les deux classements arrivent avant tout outil. Deux avis recevables placent le dossier en attente.
- La validation enregistre un visa. La reprise vérifie encore l’heure, les versions et le droit. La ligne 36 propose d’ouvrir le suivi. Une lecture ultérieure du reçu ne relance aucun outil.
- Avec « livraison colis suivi facture » ou « ne concerne pas la facture », seul le lancement puis la consultation conviennent. Une validation est refusée.
- Pour tester un retrait, après `valider`, supprimer la capacité dans le sous-shell avant `reprendre`. Une expiration à 300 secondes bloque également l’outil. Le script automatique couvre ces cas et les changements de sources.
- Les variables de démonstration ne remplacent pas une politique d’authentification. L’hôte doit protéger ses secrets et ses registres, limiter les délais, authentifier chaque acteur et dédupliquer ses effets.

## Ce que montrent les deux lots

Les fichiers [controle.csv](controle.csv) et [confirmation.csv](confirmation.csv) regroupent chacun 100 messages artificiels. Les exclusions et les sujets incompatibles sont prioritaires. Le modèle [local](local.sialors) partage ses exemples avec le [second avis prudent](second.sialors). Leurs erreurs ne sont donc pas indépendantes.

Sur le lot de confirmation, six avis prudents atteignent la demande de visa, tous corrects sur ce petit lot. Les 94 autres nécessitent une relecture. La [variante élargie](equilibre.sialors) autorise 25 demandes de visa, dont trois erronées. Une personne qui parle d’une livraison de romans dans un spectacle ne demande pas le suivi d’un colis.

[Mesures de prévision](../../../docs/mesures/vigilance-v2.json) · [Résultats par message](../../../docs/mesures/classement-v2.json) · [Temps de calcul](../../../docs/mesures/vigilance-temps-v2.json) · [Référence](../../../docs/langage.md)
