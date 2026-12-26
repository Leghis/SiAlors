# Mandat de revue externe · SiAlors 1.0.1-rc.8

**État · revue à commander.** Ce document décrit ce que l’équipe de développement a vérifié et ce qui doit être évalué par un tiers indépendant. Il ne vaut ni audit tiers ni certification. Les vérifications automatisées couvrent uniquement le code et les versions examinés. Les bases de vulnérabilités évoluent.

## Dossier remis au responsable de la revue

- Comparer le dernier paquet à son empreinte obtenue auprès du propriétaire. Le manifeste séparé est à transmettre par un canal de confiance. Conserver les preuves et toute divergence de version. L’archive contient les sources, les licences, les mesures brutes agrégées et le manifeste `docs/mesures/distribution-sia2.json`.
- Le compilateur candidat est dans `compilateur/independant.sialors`. La frontière de confiance comprend `programme/generation_test.go`, `programme/natif.go`, `programme/natif_gen.go`, `programme/image*.go`, `programme/traduire.go`, `programme/decisions.go`, `moteur/image.go` et les lanceurs de `cmd/sialors`. Les règles de reprise persistante sont dans `conduite`. Les pilotes de stockage et les sessions résident dans `services`.
- Les observations recueillies sur les jeux réels, les secrets, les identifiants Colab et les bases de clients sont exclus du paquet. N’utiliser que des projets et des identités de test dans une installation privée.
- Le responsable de la revue fixe le périmètre et le format de restitution avec le propriétaire avant tout transfert. Aucune mission externe n’a été déclenchée.

## Contrôles de la RC8

1. Vérifier que la traduction des compositions simples donne les mêmes octets, coûts et positions que la machine de référence. Rejouer sur image modifiée, limite de budget et interruption. Une image importée doit suivre les validations ordinaires.
2. Comparer les calculs sur colonnes et les parcours de fichiers au calcul séquentiel. Inclure zéro, le minimum signé, les doublons de part et d’autre d’une frontière et les entrées texte non valides.
3. Examiner la transaction par lots et le seuil de 128 pages pour les fichiers admissibles. Refaire les essais de capacité, refus SQLite, réutilisation de clé avec un texte différent et reprise. Ajouter une vraie panne du support sur une machine dédiée. Le plafond de pages ne simule pas une perte d’alimentation.
4. Relire les limites JSON, les doublons jusque dans les données écartées, les textes Unicode, les clés de gabarit HTTP, le codage des paramètres et le refus des redirections. Vérifier la distinction des droits GET et POST sur une même adresse.
5. Rejouer le parcours en navigateur sans permission, vérifier l’isolation du travailleur et l’absence de données privées dans les exports.

## Contrôles de la RC7

1. Confronter `programme/formes_plan.go` et le code généré à la grammaire exacte. Déplacer une ligne, changer les permissions, abaisser le budget et rouvrir le document. Vérifier que la réutilisation s’arrête au bon endroit et qu’aucun résultat d’exécution n’est conservé.
2. Envoyer des lots hétérogènes de messages, y compris des contenus échappés ou contradictoires. Observer la validation SQLite avant les accusés. Couper le processus et vérifier le nombre de clés uniques à la reprise. Confirmer le maintien de la synchronisation FULL avant et après le point de contrôle des 256 pages.
3. Saturer les assistants du calcul parallèle. Comparer le premier diagnostic et les détails du bilan au lecteur séquentiel, notamment avec des identifiants identiques entre tranches, des dépassements d’entiers et la dernière ligne sans fin de ligne.

## Contrôles attendus

| Risque | Comportement à vérifier | Preuve attendue |
|---|---|---|
| Amorce non reproductible | L’image livrée doit provenir du code publié. Reconstruire indépendamment la machine et le compilateur. | Empreintes du socle, de C0, C1 et C2 par plateforme. Le fichier d’instructions doit être identique. |
| Divergence de traduction native | Régénérer les instructions de la grammaire, comparer la sortie et les budgets à la machine de référence. Vérifier le retour à l’interpréteur pour une autre grammaire. | Répéter `TestImageNative`, `TestTraductionNative` et `scripts/autonomie.py` depuis un dossier neuf. |
| Confirmation ou conflit prématuré | Répéter les dépôts entre 1 et 128 éléments, les rejeux purs et mixtes, la coupure TCP, l’échec de validation et l’annulation. | État SQLite, contenus initiaux et résultats, traces de refus et absence de confirmation en cas d’échec du commit. |
| Image invalide ou programme trop coûteux | Arrêt borné sans action. Les diagnostics doivent préserver les secrets. | Tests d’entrées invalides, budgets de calcul, mémoire et taille des fichiers. |
| Lecture ou écriture injustifiée | Un droit est déclaré puis accordé par l’hôte. Les noms restent confinés au dossier autorisé. | Rejets explicites et démonstration de l’absence d’écriture externe. |
| Confusion de rôle ou de dossier | Un utilisateur ne voit que ses données. La validation porte sur un contenu et des droits encore valides. | Tests de concurrence, révocation, changement de révision et reprise. |
| Duplications et pertes | Une commande locale idempotente et un événement pour le dernier article. Pas de promesse de livraison unique à un tiers. | Rapprochement exhaustif des 10 000 clés et valeurs, arrêt puis restauration. |
| Mise à jour | Une interruption préserve l’installation précédente. Un état déjà validé n’est pas migré. | Rejeu isolé depuis 0.9.0 et 1.0.0, restaurations SQLite et vérifications des reçus. |
| Données et IA | Un refus est prioritaire, une ambiguïté remonte à une personne. Aucun modèle tiers actif. | Jeux séparés, relevé des erreurs par classe, relectures et revue des dépendances. |
| Diffusion | Vérifier identité de signature, notarisation et comportement du premier lancement. | Mac distinct du poste de développement, provenance du fichier, version de macOS et verdict d’ouverture. |

## Procédure locale

Sur un Mac avec puce Apple, `./scripts/verification-mac.sh` contrôle les deux commandes, la reconstruction, la compilation et les permissions dans un dossier temporaire sans kit de développement dans le chemin de recherche. Le test ne demande aucune modification des réglages de sécurité. Conserver la sortie avec la version du système. Ne pas désactiver Gatekeeper.

Avec les outils de développement du projet, `make qualifier` ajoute les tests de concurrence, les contrôles web et les deux chemins de compilation. L’essai PostgreSQL est optionnel dans cette cible. Définir `SIALORS_PG_ESSAI` uniquement pour une base jetable dédiée. La vérification crée et supprime un schéma de test. Pour la campagne de décembre 2026, le serveur 16.16 était limité à un répertoire de socket Unix privé et arrêté après chaque essai.

Pour la signature de diffusion, `scripts/signature-mac.sh` exige une identité Developer ID Application présente dans le trousseau et un dossier inexistant. Il prépare deux copies signées et demande un horodatage Apple. Seul le refus en l’absence d’identité a été exercé. Les binaires fournis actuellement ont une signature locale. Avant diffusion, réexaminer les lanceurs et les outils complémentaires, signer chaque binaire destiné au public, vérifier leurs droits, reconditionner la distribution et renouveler toutes les empreintes. Suivre la [procédure officielle de notarisation Apple](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution). Une application générée avec SiAlors reçoit sa propre signature locale. La signature de son compilateur ne certifie pas l’application générée.

## Restitution

Pour chaque observation, noter la version, la plateforme, l’impact, la preuve sans donnée personnelle, le responsable et la date du contrôle après correction. Le tiers fournit ses propres limites de couverture et sa décision. Pour les usages à enjeux, documenter les incidents, le retour arrière et les seuils métier avant l’ouverture. Référence de préparation, [NIST SSDF](https://csrc.nist.gov/pubs/sp/800/218/final).

## Pilote métier

Définir avec le métier la décision attendue, les erreurs les plus coûteuses et le volume maximal de relectures. Conserver un lot chronologique séparé et anonymisé, représentatif des cas courants, rares et ambigus. Rejouer sans modifier les commandes, confronter chaque décision avec celle du responsable et mesurer aussi les temps aux pics d’activité. Décider de l’ouverture après revue des écarts et de la restauration. Les deux corpus publics ne remplacent pas cette étape.
