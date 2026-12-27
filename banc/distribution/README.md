# Refaire les essais de poste et de compilation

La [fiche de construction](../../docs/calcul-natif.md) définit le sous-ensemble accepté. Le [manuel du paquet](../../distribution/LIRE-MOI.md) décrit les gestes de l’utilisateur. Les commandes suivantes servent à **reproduire** l’édition 2.0.0-dev.9 à partir de ses sources. Les exécuter dans une copie de travail privée sur Mac Apple Silicon. Conserver les relevés publiés à part. Utiliser seulement les projets fictifs du dépôt.

## Vérifier le relevé conservé

```sh
make executable extension installateur
go test -count=1 ./cmd/installer ./programme ./cmd/sialors
python3 -B scripts/cible_c.py
python3 -B banc/distribution/verifier.py
python3 -B banc/distribution/conduite.py
python3 -B banc/distribution/mesurer.py
go build -buildvcs=false -trimpath -o bin/donnees ./banc/donnees
python3 -B banc/distribution/decisions.py --verifier
python3 -B banc/distribution/decisions.py --verifier --sortie docs/mesures/dev.9-confirmation/decisions-distribution-v2.json
```

Le contrôle des signatures reconstruit le JSON canonique et vérifie les trois manifestes avec la clé **publique** intégrée. Les empreintes du code source et du guide sont comparées au dépôt. Les lectures du fichier de mesures ne remplacent pas une nouvelle installation.

## Recréer les mesures de calcul

La construction a utilisé Go 1.27.5 sur arm64, Python 3.14.6, Node.js 24.19.0, Apple Clang 17, OpenSSL 3 et Zig 0.14.1. Les compilations vers Linux utilisent musl et interdisent le chargement d’extensions SQLite. Le compilateur système dans les invités est GCC 14.2. Pour retrouver les octets, reproduire également le SDK, les outils de liaison, la compression et les versions de modules enregistrées. Les temps varieront.

```sh
umask 077
d=$(mktemp -d)
python3 -B scripts/cible_c.py --exporter "$d/calculs" --releve "$d/calculs.json"
python3 -B scripts/cible_c.py --sanitizers --releve "$d/instrumente.json"
cmp "$d/calculs.json" "$d/instrumente.json"
cmp "$d/calculs.json" docs/mesures/calculs-v2.json
python3 -B banc/distribution/conduite.py --mesurer
python3 -B banc/distribution/mesurer.py --mesurer --dossier "$d/couts"
make decisions-distribution
```

- [Calculs](../../scripts/cible_c.py) compare les réponses JSON des deux commandes et du calcul compilé, les textes et les codes de retour. Les 46 programmes incluent 24 succès et 22 refus à l’exécution. Les 226 comparaisons couvrent les budgets de travail. Les 19 formes hors cible sont vérifiées séparément. L’instrumentation sur ce Mac emploie UndefinedBehaviorSanitizer et la vérification des bornes. Le contrôle d’adresses de la chaîne Apple est resté indisponible lors de l’essai local, y compris sur un programme C minimal.
- [Conduite](conduite.py) vérifie 51 durées du rouge et deux valeurs hors bornes. Il contrôle les 6 999 positions et relit les garde-fous de la simulation. Les 0,2 s par tour représentent le temps du modèle. Les temps de calcul sont mesurés à part.
- [Applications](mesurer.py) effectue deux campagnes dans les deux ordres sur énergie, conduite et ondes. Deux préchauffages précèdent 12 constructions puis 60 démarrages par chemin et par programme. L’ordre alterne, les octets de chaque reconstruction et la sortie entière sont contrôlés hors chronomètre. Le temps de lancement comprend le processus, le calcul et la lecture de la sortie. Les chiffres sont locaux et ne prédisent pas les performances d’un serveur.
- [Décisions](decisions.py) compare SiAlors, Go, Python et JavaScript. Les trois questions concernent le choix d’une voie sur une piste fictive, le choix d’une cible et le contrôle d’une copie. Les combinaisons des deux premières familles sont équilibrées. La dernière alterne absence de copie, refus de lecture, valeur manquante, excédent et égalité. Chaque langage reçoit les mêmes 10 000 lignes par situation. Les huit rotations de la campagne donnent 120 mesures retenues après trois passages de chauffe par rotation. Les décisions, refus, lignes et résultats inchangés sont comparés après mesure. Il s’agit du coût des règles seules.

## Assembler deux exemplaires

Placer dans `REF` une extraction propre de la révision `26731d71c3ed199dd2c6afdda0d8c994f597cf13` et y lancer `make executable`. Dans la copie courante, préparer les pages hors ligne après l’installation des dépendances de `site`. Aucune extension n’est envoyée à une place de marché.

```sh
(cd site && npm ci && node hors-ligne.mjs ../bin/editeur.html --editeur && node hors-ligne.mjs ../bin/essai.html --essai)
bin/siac --json executer exemples/panorama/conduite.sialors > "$d/temoin"
for serie in a b
do
  make executable extension installateur
  python3 -B scripts/outils-linux.py "$d/linux-$serie"
  python3 -B scripts/outils-linux.py "$d/avant-$serie" --sources "$REF" --precedente
  python3 -B scripts/paquets.py "$d/$serie" --mac "$REF/bin" --linux "$d/linux-$serie" --linux-avant "$d/avant-$serie" --reproduire docs/mesures/paquets-v2.json
done
diff -qr "$d/a" "$d/b"
```

La reproduction réemploie la signature existante **uniquement si** le manifeste recalculé est identique. Une autre chaîne peut produire des octets différents. Ne jamais copier une empreinte attendue à la place d’un résultat. Un nouvel éditeur doit définir sa propre clé publique et son propre numéro d’édition. La clé privée d’une édition reste hors du dépôt et du site. Le [contrôle VS Code](../../scripts/essai-extension.sh) se lance séparément dans une session graphique avec `./scripts/essai-extension.sh`. Il utilise un profil éphémère.

## Essayer les paquets extraits

Préparer les deux noyaux Linux Alpine 3.22 `vmlinuz-virt` sous `$NOYAUX/aarch64/kernel` et `$NOYAUX/x86_64/kernel`. Leurs empreintes sont dans [qualification_linux.py](../../scripts/qualification_linux.py). Les images, archives et index du [manifeste Alpine](../../scripts/alpine-calculs.json) doivent être présents dans les sous-dossiers `aarch64` et `x86_64` de `$SYSTEMES`. L’option `--telecharger` peut remplir les fichiers absents depuis le miroir Alpine. Si l’index a changé, utiliser la copie contrôlée d’origine. Les invités n’ont aucune carte réseau. Les paquets GCC et musl-dev sont installés hors ligne par le système jetable après le contrôle sans compilateur C. Les outils SiAlors s’exécutent sous un compte sans privilèges.

```sh
for serie in a b
do
  p="$d/$serie"
  python3 -B scripts/poste-mac.py "$p/"*-mac-arm64.zip "$d/temoin" "$p/mac.json"
  for processeur in aarch64 x86_64
  do
    case "$processeur" in
      aarch64) cible=arm64 ;;
      x86_64) cible=amd64 ;;
    esac
    set --
    if [ "$serie" = a ]
    then
      set -- --calculs "$d/calculs"
    fi
    python3 -B scripts/poste-linux.py "$processeur" "$NOYAUX" "$SYSTEMES" "$p/"*-linux-"$cible".tar.gz "$d/temoin" "$p/lin-$cible.json" "$@"
  done
done
python3 -B banc/distribution/verifier.py --reunir "$d/a" "$d/b"
```

Les six essais vérifient correction, droits, tests, fabrication, activation et récupération du même reçu avec l’ancienne version. Trois générations du compilateur doivent se confondre sur chaque cible. La première série Linux ajoute tout le corpus de calcul aux deux départs depuis des systèmes vides. La deuxième série refait le parcours complet avec le circuit et son refus de budget. Le contrôle combine les deux lectures du poste et compare les empreintes de l’application par architecture. Le Mac utilise un profil propre sur l’ordinateur de développement. Les deux processeurs Linux sont émulés sur ce même Mac. Aucun autre ordinateur physique ni aucune durée humaine ne sont certifiés.

## Participation volontaire

Ouvrir le [guide d’essai](../../distribution/guide-essai.md). Le [compteur](essais.py) ne lit que des relevés exportés volontairement. Sans entrée, l’évaluation reste indéterminée. Les données de test de l’interface sont jetables. Ne pas les réunir avec des réponses humaines.
