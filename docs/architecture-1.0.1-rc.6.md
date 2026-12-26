# RC6 · Du texte au reçu durable

## Choix de départ

La référence est la RC5, révision `7f7da33`. Trois petites décisions perdent contre le lecteur Go. Le temps de la traduction seule explique mal le délai de la commande. En SQLite, les nouveaux dépôts restent 4,4 % derrière le témoin à insertions multiples et les délais extrêmes des reprises sont plus longs.

1. Mesurer le coût de la lecture, des fragments, du codage, du décodage et de la liaison. Éliminer les passages redondants et préparer le vocabulaire fixe du langage. Le texte de la grammaire en SiAlors reste la référence. Aucune mémorisation de programme, de ligne ou de résultat entre deux compilations complètes. Écarter les chemins rapides si une hypothèse de validité manque. Vérifier la production exacte des instructions, la sémantique, les droits, l’origine des modèles, les budgets et les refus. Refaire les comparaisons à source identique et ajouter des cas inédits.
2. Mesurer le temps de commande, du démarrage à la signature incluse, séparément du travail en mémoire. Étudier une copie privée à écriture différée sur Mac avec une voie portable. Délimiter et vérifier la capsule complète avant remplacement. Interdire tout écrasement. Conserver la signature système et la reconstruction identique. Rejouer les essais sur les deux distributions, ordre alterné, et mesurer les retards en plus des médianes.
3. Isoler le coût du pilote SQLite et des dépôts en concurrence. Amortir les liaisons et les écritures sans ajouter de temporisation fixe à un dépôt isolé. Garder le même format, les clés, l’ordre, la capacité, la vérification des doublons, WAL et FULL. Un reçu suit toujours la validation de la transaction. Couvrir les limites, les annulations, les erreurs de validation, le rejeu contradictoire et la reprise après arrêt.

Les comparaisons finales conservent les témoins RC5, les neuf fichiers, les cent vingt sources changeantes, les quatre langages et les six ordres de passage du stockage. Les nouvelles épreuves doivent apparaître séparément. Publier les régressions, les séries brutes et la dispersion. Le site doit distinguer le temps du compilateur, la commande locale et la réception d’un message déjà présent. Un seul Mac ne donne pas de garantie de délai ni de résistance à une panne physique.

## Réalisation et critères de repli

### Petites règles

Le générateur des mainteneurs évalue les mots fixes de la fonction `plan` de la grammaire, sans fichier d’utilisateur. Les expressions utilisent toujours les fonctions générées. Le raccourci ne s’active que pour l’image officielle intégralement identique, hors édition, sans import ou module, pour au plus 4 096 octets et 128 lignes. La spécialisation de la boucle dépend de la version des registres et des coûts de l’image qualifiée. Une autre image désactive la fusion. Une variante reconstruite dans le langage passe par la machine interprétée.

Le calcul simule aussi la pile, les concaténations et le coût des cadres qui ne sont plus alloués physiquement. Le premier test différentiel a relevé un coût manquant pour `textes.initiale`. Après correction, comparer octets, opérations, mémoire logique, succès au budget exact et refus une unité en dessous fait partie de la vérification. La fonction `planCourt` revient à la voie générale en cas de doute. La réserve de huit tampons au maximum est vidée à chaque restitution. Elle ne conserve aucun fragment de source.

Le récepteur du moteur reçoit des instructions SIA2. Il relit aussi les images extraites d’un fichier non fiable. La liaison compacte borne les tailles, les lignes et les opérandes. Elle vérifie les types de jetons, l’encodage et les chaînes, puis appelle les contrôles communs de sémantique, permissions et ressources. Elle reconstitue la même origine canonique pour la traçabilité et la comparaison. Les tests comparent cette liaison à la voie complète, y compris après troncature et altération.

### Construction de l’exécutable

Le prototype Mac par clonage a été abandonné. Lors du profilage sur ce volume, la médiane de la copie passait de 10,1 à 6,1 ms, celle de la signature de 25,4 à 33,7 ms. Autres pistes essayées, la copie système et les écritures concurrentes. La dispersion observée et le coût en complexité ont conduit à choisir une copie séquentielle portable. Aucune nouvelle dépendance native ne reste dans la distribution.

La commande lit uniquement le corps utilisé de l’image au démarrage. Elle construit la nouvelle capsule de taille constante en mémoire, ouvre une sortie privée exclusive et parcourt le lanceur par blocs en conservant 31 octets aux jonctions. La comparaison intégrale de la capsule précède l’écriture de sa remplaçante. La taille est vérifiée avant fermeture. Sur macOS, la signature locale par le programme système reste obligatoire avant création du lien final sans écrasement. La permission du fichier produit est limitée au propriétaire. Source tronquée, cible existante, lien, emplacement incorrect ou panne de signature doivent empêcher la publication.

### Journal

Quand cinq à soixante-dix-neuf autres dépôts attendent déjà, une file SQLite locale admissible peut céder le processeur pendant 30 microsecondes supplémentaires avant de grouper les insertions. Le réveil effectif dépend du système. Ni une demande seule, ni un lot identifié comme majoritairement rejoué, ni une file ordonnée ou externe ne déclenchent cette pause. Elle ne remplace aucun délai maximal de connexion. Les arguments SQL temporaires sont réutilisés puis effacés. Le journal et les contrôles de capacité, de clé et de texte conservent leur format.

Les essais avec le clone Mac et la première série de stockage sont archivés séparément dans `docs/mesures/essai-clonage-rc6.json` et `docs/mesures/pilote-stockage-rc6.json`. Les mesures finales de construction, de service et de reprise correspondent aux exécutables diffusés. La traduction en mémoire et les calculs n’emploient pas la fonction d’assemblage.

### Passage depuis la RC5

Le premier essai a refusé le transfert d’un dossier de la RC5. Cette version manquait à la liste explicite des éditions migrables. Elle y figure désormais. Les contrôles d’origine, d’identité, de délai et d’absence de visa préalable restent les mêmes. Le banc vérifie le refus de la validation directe, du transfert d’une demande modifiée, de la relecture par l’auteur et d’un deuxième transfert. Après reconstruction des exécutables, les essais qui les chronomètrent sont relancés. Le fichier `avant-migration-rc6.json` conserve séparément les séries précédant la correction.
