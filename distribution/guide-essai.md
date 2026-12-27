# Essayer le langage à son rythme

**SiAlors 2.0.0-dev.9** · Le kit est prêt pour une utilisation personnelle ou une future participation volontaire. Il ne contient aucun résultat d’utilisateur. Les essais automatisés ne comptent jamais comme participants.

## Découvrir seul

Ouvrez `Essai.html` dans un navigateur récent, même sans réseau. Le choix initial prépare deux manches. Vous pouvez commencer par l’outil de votre choix. Lisez la consigne, lancez le minuteur et changez le seuil de priorité. Une vérification compare 50 cas fictifs, dont six sont présentés dans la file du club. Une manche sans abandon s’arrête à la première soumission correcte. Le chronomètre continue au-delà de dix minutes pour laisser le temps de comprendre. Il inclut la vérification.

« Afficher un indice » enregistre une aide. Cochez aussi la case en cas d’aide extérieure. Les suggestions ordinaires de l’éditeur sont une fonction de l’outil. Une soumission invalide ou donnant un résultat incorrect compte pour une erreur, quelle que soit la quantité de messages concernés. Une erreur technique de chargement se traite séparément. Si vous arrêtez, utilisez « Abandonner cette manche » pour le signaler et passez à la suivante.

La feuille est un tableur simplifié. Sa cellule B1 indique un nombre d’heures. Les branches correspondant à une réponse inconnue ou humaine sont déjà écrites. Dans SiAlors, toute la règle reste modifiable. La comparaison mesure cet exercice précis. Elle ne représente ni la maîtrise d’un tableur complet ni la productivité générale en programmation.

Vous pouvez essayer souvent et effacer le relevé. Le code, les choix et le temps ne sont envoyés à aucun tiers. Un fichier JSON n’est créé que si vous le demandez. N’ajoutez ni nom, ni coordonnées. Un document téléchargé doit être supprimé séparément. Le réglage des suggestions peut persister dans le navigateur.

## Une première série éventuelle

Si cinq débutants se proposent spontanément, utiliser un essai initial par personne et la même édition. Prévoir les ordres SiAlors, feuille, SiAlors, feuille, SiAlors. L’alternance limite le biais d’apprentissage. Elle ne le supprime pas. Demander aux personnes si elles souhaitent exporter leur relevé anonyme. Un refus laisse une mesure manquante. Aucun envoi automatique, aucune inscription et aucun moyen d’identifier les doublons entre personnes.

Conserver uniquement les relevés nécessaires, dans un répertoire privé hors du dépôt. Depuis celui-ci, avec Python 3.10 ou plus récent, lire les fichiers choisis explicitement. Adaptez le chemin du script si vous utilisez la copie du dépôt, située dans `banc/distribution/essais.py`.

```sh
python3 ../reception/adoption/essais.py essai-solo*.json
```

Les objectifs du premier essai sont quatre réussites sur cinq en SiAlors en dix minutes ou moins sans aide, moins de soumissions incorrectes au total que dans la feuille et deux souhaits de recommencer. Les abandons comptent parmi les personnes ayant commencé. Une paire incomplète ne permet pas de conclure sur les erreurs comparées. Le champ `objectifComplet` reste donc indéterminé (`null`) tant qu’il manque cinq paires complètes réparties dans les deux ordres à raison de trois et deux. Le lecteur refuse les enregistrements strictement identiques et les champs supplémentaires. Il ne vérifie ni l’identité, ni la bonne foi, ni la provenance des relevés. Une si petite série ne suffit pas à établir une supériorité ou la stabilité du produit.

## Une revue en équipe

Sur le même fichier, choisissez « Ouvrir la revue ». Une personne lit les deux règles. Une autre examine les six messages et vérifie les résultats attendus, y compris ceux qui ne changent pas. Chacun doit pouvoir expliquer le cas à deux heures exactement, le traitement des messages automatiques et l’effet d’une réponse inconnue. Consignez les désaccords sans importer de dossier réel.

Si une décision reste ambiguë, choisissez « Revoir une règle ou une donnée » ou arrêtez l’essai. La revue n’accorde aucun droit d’écriture et ne déclenche aucune action métier. Le lecteur accepte aussi les fichiers `essai-equipe*.json` et sépare les avis d’équipe des exercices individuels. Aucun de ces fichiers n’a vocation à être déposé sur GitHub.
