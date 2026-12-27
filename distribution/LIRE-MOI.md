# SiAlors · Version d’essai 2.0.0-dev.9

Ouvrez **Editeur.html** pour écrire un premier programme sans installer d’outils. Choisissez la conduite autonome, lancez le calcul et faites avancer le curseur. Changez ensuite `attente = 46` en `attente = 0`. Le feu est vert au départ. La voiture bleue n’arrive plus au même moment. Ce circuit inventé ne pilote aucun véhicule.

## Avant de lancer une commande

1. Choisissez le paquet correspondant à `uname -sm`. Les trois cibles sont Darwin arm64 (Mac avec puce Apple), Linux aarch64 et Linux x86_64. La compilation et les tests en terminal se font avec les outils inclus. Go et le compilateur C sont inutiles pour ces premiers essais. Les exécutables SiAlors et le mode SIA2 incluent du code Go.
2. Avant extraction, comparez **l’empreinte de l’archive entière** à celle obtenue par une voie de confiance dans `docs/mesures/paquets-v2.json` du dépôt. Utilisez `shasum -a 256 NOM_DU_ZIP` sur Mac ou `sha256sum NOM_DU_PAQUET` sur Linux. Si l’origine est incertaine, arrêtez-vous. Le manifeste signé localement ne prouve pas l’identité du diffuseur. La distribution Mac ne dispose ni de Developer ID ni de notarisation. Respectez les protections du poste.
3. Créez un dossier vide, par exemple `mkdir -m 700 reception`, puis décompressez le fichier avec `unzip NOM_DU_ZIP -d reception` ou `tar xzf NOM_DU_PAQUET -C reception`. Placez-vous dans ce dossier avec `cd reception`. Les fichiers de travail resteront à côté du paquet, dans deux nouveaux dossiers privés.

```sh
./installer verifier
./installer essayer
./installer activer ../mes-outils
../mes-outils/courant/siac version
```

La première commande vérifie la signature Ed25519 du manifeste, les fichiers, les permissions et la plateforme. La deuxième exécute le parcours complet dans un répertoire jetable, en ouvrant uniquement la boucle locale sur un port disponible. Dans le résultat JSON, cherchez `"ligneCorrigee":6`, cinq tests, deux droits et `"recuRestaure":true`. Les durées sont en nanosecondes. La troisième commande installe uniquement les deux outils et bascule le lien `courant`. La dernière doit afficher `SiAlors 2.0.0-dev.9 · SIA2`.

## Refaire le parcours à la main

Dans le même terminal, copiez le projet exemple. La copie sert à expérimenter. Modifier le paquet ferait échouer sa vérification.

```sh
mkdir -m 700 ../mon-projet
cp retours/*.sialors ../mon-projet/
cd ../mon-projet
outil=../mes-outils/courant/siac
"$outil" executer essai.sialors
```

À la ligne 6 de la copie de `principal.sialors`, remplacez `décimal` par `Inconnu`. Lancez `"$outil" verifier principal.sialors`. Le programme doit s’arrêter sur ce type. Rétablissez `champ montant : décimal` avant de poursuivre.

```sh
"$outil" verifier principal.sialors
"$outil" permissions principal.sialors
"$outil" tester principal.sialors
"$outil" verrouiller principal.sialors
"$outil" compiler principal.sialors mon-service
```

Vérifiez l’adresse locale `127.0.0.1:9086`, la base `retours.db` et les cinq tests. La compilation produit `mon-service`. Elle ne démarre aucune écoute. L’essai automatisé crée un compte temporaire dans une copie isolée, attend un refus sans autorisation, enregistre une seule demande fictive de 100,000001, sauvegarde la base, relit la copie avec la dev.8 et compare le reçu entier. Le service exige un compte configuré par son hôte. N’utilisez aucune donnée personnelle.

## Construire un calcul autonome

Depuis `mon-projet`, comparez une application portable dans l’écosystème SiAlors et une application native pour le système courant. Les noms de sortie doivent être libres.

```sh
"$outil" compiler ../reception/conduite.sialors circuit-sia2
./circuit-sia2 > temoin.txt
"$outil" emettre-c ../reception/conduite.sialors circuit.c
```

Vous pouvez examiner le fichier avant d’aller plus loin. La commande suivante demande `/usr/bin/cc` avec C11 et les entiers de 128 bits (Clang ou GCC). La bibliothèque C du système reste nécessaire. Un fichier produit pour un système ou un processeur ne doit pas être transféré tel quel à une autre cible.

```sh
"$outil" natif ../reception/conduite.sialors circuit
./circuit > obtenu.txt
cmp temoin.txt obtenu.txt
./circuit --json
```

Un `cmp` silencieux indique des sorties identiques. Essayez `./circuit --json --budget 1` pour obtenir un refus sans sortie partielle. Si le compilateur C manque, gardez `circuit-sia2`. La génération C couvre des calculs purs sur entiers, décimaux, booléens, textes, listes simples, intervalles, branches, boucles et fonctions. Les tests s’exécutent à la construction. Les services, l’IA, les règles liées, les fichiers, les autres accès système, les structures, les flottants, les dictionnaires et les tâches parallèles gardent SIA2. Un programme non pris en charge reçoit un diagnostic.

## Revenir à la version précédente

Arrêtez l’application avant un changement de version. Sauvegardez les données dans un emplacement distinct et testez la reprise sur cette copie. Conservez séparément les écritures survenues depuis la sauvegarde. Avec le projet d’essai, `../reception/installer essayer` refait ce contrôle sans toucher à vos fichiers.

```sh
../reception/installer retour ../mes-outils
"$outil" version
../reception/installer activer ../mes-outils
"$outil" version
```

Vous devez voir successivement la dev.8 et la dev.9. Le retour sélectionne la dev.8 incluse. Il ne modifie aucune base, aucune application déjà produite et aucun fichier de travail. Pour d’autres schémas, vérifier leur compatibilité et les reçus avant toute reprise. Les installations antérieures restent dans `mes-outils`. Vous pouvez déplacer le répertoire entier après avoir arrêté les programmes.

## Continuer

- **SiAlors.vsix** contient l’extension locale pour Visual Studio Code. Dans la vue Extensions, choisissez l’installation depuis un fichier VSIX. Ouvrez la copie du projet et tapez une lettre. Voir **Extension.md** pour ses commandes et ses limites.
- **Essai.html** contient un exercice autonome et une revue en lecture seule. Le guide **adoption/guide.md** précise comment lire les résultats. Le kit ne sollicite personne.
- **compilateur/** contient l’amorce SIA2 et son source. Depuis `mon-projet`, comparez les trois reconstructions sans installer Go.

```sh
../reception/bin/machine2 amorcer ../reception/compilateur/independant.sia C0
./C0 reconstruire ../reception/compilateur/independant.sialors C1
./C1 reconstruire ../reception/compilateur/independant.sialors C2
cmp C0 C1 && cmp C1 C2 && cmp C2 ../reception/bin/siac
```

Cette vérification part d’une machine déjà compilée. Pour reconstruire cette machine, ses pilotes et l’installateur depuis les sources, consultez la procédure du dépôt. Les dépendances redistribuées ont leurs notices dans **licences/**. Cette édition reste expérimentale.
