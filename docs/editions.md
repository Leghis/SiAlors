# Préparer une édition de SiAlors

1. Repartir d’une copie propre de la dernière étiquette Git et garder les anciens jeux de données. Fixer les critères et les plafonds dans `docs/architecture-X.Y.md` avant les changements du moteur.
2. Ajouter les scénarios à la bibliothèque, à la formation quand ils introduisent une notion et aux quatre témoins de `banc/`. Les nouvelles règles de contrôle et leurs données sont dans `projets/controles`. Lier ces scénarios au catalogue dans `site/contenu/projets.mjs` avec leur édition, leurs explications et trois exemples. Ajouter les situations formulées en français et synchroniser `exemples/`.
3. Lancer `make comparer` sur un Mac au repos. Examiner `banc/resultats-complets.json` avant d’enregistrer les données publiques dans `docs/mesures/comparatif.json`. Actualiser le résumé texte et archiver les anciens relevés. Vérifier que les identifiants de scénario restent stables et que les comptes et les lignes concordent. Les mesures historiques restent attribuées à leur version.
4. Mesurer les programmes Go avec `make mesure`. Pour départager deux versions, compiler les tests séparément avec `go test -c ./moteur` dans chaque copie, puis compter cinq cycles ancienne, nouvelle, nouvelle, ancienne depuis leurs dossiers `moteur`. Chaque passage utilise `-test.run='^$' -test.bench=. -test.benchtime=500ms -test.benchmem`. Conserver les dix valeurs par moteur et par scénario. Actualiser la référence dans `site/contenu/mesures.mjs` et `site/build.mjs`.
5. Mettre à jour le moteur, les deux fichiers du paquet npm, `site/contenu/edition.mjs`, les chapitres et les textes de toutes les pages. Vérifier en particulier les liens des menus, du pied de page et des anciens exercices. La construction vérifie les versions, les séries, les médianes, les exemples et les solutions des leçons.
6. Lancer `make site`, `./scripts/domaines.sh`, puis `make verifier`. Depuis `site`, `CAPTURES=1 node tests/edition.mjs` produit des vues des pages. Contrôler les écarts de mise en page, les thèmes, les navigateurs, les refus et les parcours clavier. Exécuter les contrôles de dépendances pour le terminal et le navigateur.
7. Contrôler le manifeste statique, reconstruire une archive locale depuis les fichiers suivis, l’exécutable et `site/dist`, puis la décompresser séparément. Après chaque tâche, sauf consigne contraire, déployer l’intégralité du site validé sur le Worker existant selon [le protocole du site](site.md#publication-à-la-fin-de-chaque-tâche). Avant le bilan, contrôler les octets servis, les programmes, les liens de formation, le moteur, les mesures et les documents LLM. Le pied de page des quatre documents doit ouvrir le journal sur la version du moteur. Vérifier le retour à cette version après consultation d’une édition historique. Séparer les mesures locales des mesures du navigateur.
8. Conserver les numéros des exercices enregistrés. Pour le site, vérifier aussi la lettre S animée du premier écran, la règle des douze places, la fiche du service client, la démonstration d’accord, le tableau des lots préparés et les mini-projets. Tester les anciens liens. Contrôler les légendes, les chiffres et les mots qui pourraient déborder sur 320 px.

9. Rejouer `python3 scripts/flux.py` et `python3 scripts/evaluer_ia.py` avec le nouveau binaire. Le premier charge des clients Python et Node locaux, sans envoi externe. Le second compare avec les attentes enregistrées. Examiner chaque changement de tri et réserver `--ecrire` à un renouvellement volontaire de la référence.
10. Vérifier la correspondance avec [les objectifs confirmés](feuille-de-route.md). Les changements du site, de la formation et des mesures accompagnent le périmètre fonctionnel. Les agents et workflows de la 0.7 sont à maintenir. Appliquer le canevas révisé en fin de document.
11. Rejouer `python3 scripts/workflow.py` et `python3 scripts/evaluer_boutique.py`. Garder les 78 phrases de contrôle séparées des données d’apprentissage. Associer toute évolution de la précision à son coût en relectures. Rejouer `node tests/agents.mjs` dans le site. Les seize scénarios actuels restent dans la campagne comparative.
12. Rejouer `make duel` en plus de `make comparer`. Garder la comparaison à ressources égales distincte des quatre programmes historiques. Vérifier les cas difficiles et les tests hors distribution. Pour l’IA, figer tout réglage avant une nouvelle évaluation sur une partition encore inédite. Garder les résultats négatifs. [Protocole linguistique](classement.md).

## Périmètre révisé à partir de la 0.8

Le canevas validé associe deux chantiers à chaque jalon. La [feuille de route](feuille-de-route.md) précise les objectifs, avec le langage et les outils pour la 0.8. Les vérifications concernant règles, sécurité, mesures, site et formation sont conservées.

En plus de la campagne des 16 décisions, lancer `make programmes` pour les boucles sans fichier, puis `python3 scripts/compatibilite.py /chemin/vers/sialors-0.8.0`. Lancer `python3 scripts/programmes.py` sur la plateforme cible. La suite `make verifier` couvre également la distribution, les paquets locaux, les opérations LSP et l’atelier de programmes. Les quatre nouvelles séries sont séparées des mesures CSV. Relancer la vérification de la signature locale sur macOS et ouvrir une archive extraite dans un nouveau dossier.

## Services à partir de la 0.9

Rejouer `make services`, puis `python3 -B banc/services/repos.py` sur macOS, avec lsof. Conserver les séries par moteur et les lectures après repos. Vérifier les 10 000 réponses et les contenus en base. Inclure les scénarios durables et directs même si les résultats deviennent moins favorables.

Le test de PostgreSQL est activé avec `SIALORS_PG_ESSAI`, une URL vers une base **jetable** dédiée au test avec sslmode déjà renseigné. Le test crée puis supprime son schéma temporaire. Sans cette variable, le test PostgreSQL est explicitement ignoré. Le reste fonctionne avec SQLite. Lancer `make verifier`, contrôler les essais de coupure forcée et de réponse HTTPS perdue. Contrôler aussi le raccourci temporaire, les droits du binaire et les deux sessions du navigateur.

Le site copie les six modèles publics dans `exemples09`. Vérifier les contrastes du reçu et du prix sur téléphone, les quatre scénarios de l’atelier, la persistance des exercices et les deux onglets de mesure. Seuls les fichiers du manifeste statique sont destinés à Cloudflare.

## Intelligence et compilateur à partir de la 1.0

Rejouer `make intelligence`, `make verifier`, `python3 -B scripts/migration.py /chemin/vers/sialors-0.9.0` et `python3 -B scripts/compatibilite.py /chemin/vers/sialors-0.9.0`. Le fichier fourni doit être le binaire vérifié de la dernière archive. Conserver une copie des anciennes mesures avant chaque nouvelle campagne. Tester la reprise à reçu inchangé et le refus de tout visa antérieur.

Pour reconstruire le point de départ, créer un dossier privé neuf et y copier `compilateur/compilateur.sialors` sous le nom `source.sialors`. Depuis ce dossier, exécuter le binaire de la 0.9 avec `executer source.sialors --lire source.sialors`. Comparer la sortie à `compilateur/amorce.sio`. Une différence exige une revue du changement et la reproduction des générations suivantes. Refaire `make coeur` et `python3 -B scripts/amorce.py` sur Mac. Le premier exécutable de départ dépend de la machine Go et de l’image initiale. Le second et le troisième se reconstruisent à partir du précédent, sans chaîne de développement dans le PATH.

Livrer les deux exécutables et les trois lanceurs avec les sources et les licences. Conserver les empreintes à part et essayer les trois applications dans un répertoire fraîchement extrait. Contrôler les refus de fichiers liés, le non-écrasement des sorties, la version du service et les réponses sur le site public. Les détails du passage entre versions figurent dans [la procédure d’installation](installation.md).

## Candidat 1.0.1 · SIA2

- `make qualifier` vérifie la distribution 1.0.1 sur Mac, les deux chaînes applicatives, le point fixe, les sorties de la machine, les sites et les contrôles d’indépendance. Le premier noyau historique est conservé sous `bin/siac1`. Le compilateur courant est `bin/siac`. Sa machine d’amorce est `bin/machine2`.
- `bin/machine2 amorcer compilateur/independant.sia C0` reconstruit le premier exécutable à partir de l’image. Les commandes `C0 reconstruire` puis `C1 reconstruire` doivent produire le même résultat pour une même machine. Pour auditer l’amorce depuis la version précédente, placer `compilateur/independant.sialors` sous le nom `source.sialors` dans un dossier neuf, lancer `sialors-1.0.0 executer source.sialors --lire source.sialors` et comparer sa sortie octet pour octet à l’image. Aucune classe déléguée au compilateur historique en cas d’erreur.
- `python3 -B scripts/qualification_linux.py "$NOYAUX"` construit en mémoire deux invités réseau désactivé, à partir des fichiers locaux `aarch64/kernel` et `x86_64/kernel`. Les noyaux Alpine 3.22, chemin `releases/ARCH/netboot/vmlinuz-virt`, sont identifiés par leurs empreintes dans le script. Les hôtes invités ne voient que les exemples synthétiques et le socle Linux construit avec CGO désactivé.
- `python3 -B scripts/migration.py chemin/vers/sialors-1.0.0 chemin/vers/siac-1.0.0` complète le test depuis la 0.9.0. Conserver les anciennes versions, les résultats originaux et les nouvelles séries séparément.
- `go test -race ./...`, `go vet ./...`, `go mod verify`, les analyses Go natif et WebAssembly, les analyses des quatre binaires livrés et `npm audit` font partie du dossier de préparation. Les analyses outillées restent distinctes de la [revue externe](revue-independante.md). Toute publication Apple reste séparée des essais locaux.

### Trois contrôles ajoutés en RC3

1. Lancer `make flux` puis `python3 -B banc/autonomie/repliquer.py ../SiAlors-rc2 .` avec les deux arbres préparés selon `banc/README.md`. Préserver la première série des deux éditions, les huit répétitions et le P95 des nouvelles données. Une répétition reprend les mêmes 40 points de départ.
2. Rejouer `FuzzZonesAffines` et `FuzzPetitsDomaines` en complément des vérifications de la traduction et de la liaison. Comparer les rapports complets des chemins accéléré et ordinaire sur la même image. Contrôler les erreurs en fin de lot et la remise à zéro entre deux documents.
3. Pour la file SQLite, ajouter `python3 -B banc/services/alternance.py ../SiAlors-rc2/bin/sialors` après la campagne réseau. Une médiane sur quatre essais locaux appelle une comparaison alternée avant d’attribuer une variation au moteur.

### Contrôles supplémentaires en RC7

Rejouer les mesures de `banc/README.md` pour les documents ouverts, les deux processeurs logiques, la montée de 1 à 100 connexions actives et la dispersion des délais. Les séries de stockage doivent porter sur les exécutables de la distribution. Une nouvelle compilation des services impose de reprendre aussi la fabrication signée, les migrations et les contrôles de reprise. Les séries intermédiaires restent explicitement identifiées. Dans le navigateur, contrôler les six phases du graphique, les temps à deux processeurs et les deux exercices du guide. Le rapport autonome doit fonctionner hors ligne jusque sur 320 pixels.

### Contrôles supplémentaires en RC8

1. Conserver les mesures de la RC7 et la base de travail au commit `16cb361`. [Reproduire les campagnes](../banc/README.md). Contrôler le nombre d’entrées, les sorties, les refus et les témoins communs avant chaque publication.
2. Exécuter `CAPTURES=1 make qualifier` avec les dépendances du site installées. Ajouter les huit cibles aléatoires dont `FuzzJSONType`, les pilotes PostgreSQL avec les deux lecteurs, la compatibilité des neuf états antérieurs et la reconstruction sur les deux architectures Linux. Documenter l’environnement réel.
3. Contrôler que l’exemple météo passe hors ligne puis, séparément, autoriser les deux requêtes pour une ville de test. Vérifier le refus d’un accord incomplet. Un incident fournisseur ne doit pas masquer un test local en échec.
4. Relire les 18 étapes, les 24 leçons conservées et le passage du parcours à la page blanche. Vérifier les types de contenu des fichiers de référence sur le site servi. Comparer chaque fichier au manifeste. Exclure les rapports transmis, bases de travail et archives privées.
5. Actualiser `distribution-sia2.json` avec les empreintes et preuves de la campagne. Recréer le comparatif hors ligne. Sur une extraction vierge, revérifier les empreintes, les permissions, les programmes et les services, puis régénérer le comparatif et vérifier son identité.

## Aperçu de la 2.0

L’archive privée et la page autonome sont des artefacts d’essai. Garder le dossier 1.0 et son site public distincts. Après `make all`, exécuter `make qualifier` et `make verifier-v2`. L’atelier se construit aussi avec `cd site && node hors-ligne.mjs ../bin/atelier.html`. La version native requiert macOS sur puce Apple. La page embarque ses polices, les deux fichiers SiAlors et la machine WebAssembly.

La commande `make traduction-native` régénère les instructions spécialisées en deux passes à partir de l’amorce. Après un changement de grammaire, créer d’abord la nouvelle image avec le dernier compilateur vérifié. Réexaminer les numéros de fonction, la profondeur, les coûts logiques, les registres et le contrat de forme avant d’autoriser la spécialisation de cette image. Une image inconnue conserve la traduction générale. Contrôler ensuite les trois générations et le refus des images modifiées.

Lancer séparément les tests de migration et de compatibilité depuis les exécutables archivés de la RC8, sur des copies temporaires. Le retour à la version précédente rétablit la sauvegarde d’avant migration. Il ne transfère pas automatiquement les écritures intervenues depuis. La RC8 reste la référence historique de `scripts/preuves.py` et le compilateur utilisé pour ses mesures réside dans `docs/mesures/independant-rc8.sialors`.

## 2.0.0-dev.2

La dev.1 est conservée dans `docs/mesures/dev.1` et dans sa distribution privée. Vérifier la compatibilité avec cette version, y compris la migration en aller-retour. Pour produire la nouvelle page autonome depuis `site`, utiliser `node hors-ligne.mjs ../bin/types.html --types`. Le mode sans option conserve l’atelier des retours. Vérifier les deux avec `tests/types.mjs` et `tests/retours.mjs`. Lancer les deux séries de compilation et conserver les deux synthèses, même si les rangs changent. Les exécutables officiels de la RC8 ne sont pas remplacés.

## 2.0.0-dev.3

Lancer la migration dev.2 vers dev.3 puis la restauration sur copie. Les accords antérieurs ne doivent pas être transférés. Vérifier les grands identifiants, les doublons, l’exhaustivité et les droits. Les relevés des quatre distributions de colis doivent accompagner toute comparaison avec Go.

Chaque changement de version met à jour le paquet du site, la grammaire, le journal, `docs/langage.md` et `docs/guide-llm.md`. Exécuter `npm run build` et `npm test` depuis `site`. Contrôler les cinq ressources LLM du site et du paquet. Toute divergence de version, de ligne, d’empreinte ou d’exemple bloque la vérification. La publication d’une documentation anticipée distingue la version des ateliers et celle des exemples. Voir [la procédure du site](site.md).

Le 26 décembre 2026, la [refonte publique et ses ateliers](publication-site-2.0-dev.3.md) ont rejoint la dev.3 à la demande du propriétaire. La référence des distributions natives reste la RC8. Cette publication concerne le site statique et sa machine WebAssembly. Les exécutables distribués et les résultats des campagnes historiques restent inchangés.

## 2.0.0-dev.4

1. Conserver les [relevés dev.3](mesures/dev.3/) et la refonte. Refaire les essais de compatibilité et de migration sur des copies, de la 0.9 à la dev.3.
2. Lancer `CAPTURES=1 make qualifier`, puis `make verifier-v2`. La seconde commande confronte les deux éditeurs, les projets web, les ateliers extraits, la simulation d’envoi et les relevés. Depuis un environnement Python distinct muni de `openapi-spec-validator` et `jsonschema`, lancer aussi `python3 -B scripts/valider-openapi.py`. Le moteur ne dépend pas de ces deux paquets.
3. Suivre [le protocole comparatif](../banc/README.md) sur des dossiers de mesure isolés. Les outils de contrôle ne doivent jamais prendre la place des exécutables en service. Lancer aussi `python3 -B banc/destinations/confirmer.py ../reference-dev3` hors des autres essais pour la répétition sur les mêmes entrées. Utiliser les fichiers finaux pour reconstruire le site. Vérifier le manifeste, les ressources LLM et les formulaires dans les deux thèmes. Dans `site`, lancer `npm run test:langages`, `npm run test:rendus`, `npm run archive` puis `npm run test:archive`. Contrôler séparément les moteurs de navigation.
4. Refaire le [bilan](bilan-2.0-dev.4.md), l’inventaire de distribution et l’archive pour macOS sur puce Apple. Les observations de qualification sont réunies dans un JSON local avec `date`, `plateforme`, `signature` et `validations`. `python3 -B scripts/inventaire-v2.py --ecrire /chemin/preuves.json` y ajoute les empreintes et contrôle la concordance des exécutables et des ressources. En lecture seule, relancer ce script sans argument après extraction. Contrôler les signatures et empreintes après extraction, l’exécution des deux pilotes, les deux fichiers de l’exercice, les refus HTTP et la réouverture sans réseau. Conserver les applications, les sources du projet et les relevés détaillés dans le paquet privé. Le site statique a son propre manifeste.
5. Depuis le 26 décembre 2026, le propriétaire demande la mise en ligne complète du site à l’issue de chaque tâche. La [publication dev.4](publication-site-2.0-dev.4.md) inclut le correctif de lecture des documents livré séparément sur la dev.3. Consigner la date, l’édition active, les essais HTTPS et les limites avant de rendre le bilan. Une autre tâche ou une diffusion des exécutables privés requiert son propre mandat.
