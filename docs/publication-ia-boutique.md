# Du message à la règle de tri

La [comparaison des messages de la boutique](https://sialors.ayinamaerik.workers.dev/formation?aide=ia#demandes78) aide à comprendre pourquoi une règle peut demander une relecture malgré un vocabulaire familier. Les 78 messages fictifs et leurs classements enregistrés restent inchangés. Le lecteur peut choisir trois points de départ.

| Message | Indice dans le texte | Résultat de la règle au seuil de 60 |
| --- | --- | --- |
| 01 | La commande est en retard. | La ligne 35 propose la logistique. |
| 20 | Le paiement et la livraison demandent deux réponses. | La ligne 26 sépare les deux sujets. La ligne 37 demande une relecture. |
| 52 | La personne dit que son message ne parle pas de livraison. | La ligne 28 écarte cette expression. La ligne 37 demande une relecture. |

Les numéros proviennent de la [règle exécutée](../projets/tri/boutique.sialors). Le test [relecture.mjs](../site/tests/relecture.mjs) compare chaque décision au relevé, puis toute sa trace entre le moteur natif et WebAssembly. Les 78 traces concordent. La liste ouverte donne la phrase complète. Une fois le choix effectué, la commande indique le numéro du message et le texte reste visible en dessous.

Ces exemples montrent une limite du tri. Une exclusion explicite vise une formulation précise. Le score ne garantit ni la bonne interprétation d’une négation nouvelle ni l’autorisation d’agir. Le moteur intégré et le protocole des comparatifs conservent la version 2.0.0-dev.7. Cette mise à jour pédagogique n’ajoute aucun poids, téléchargement ou service d’inférence.

## Vérifications et publication

Le 26 décembre 2026 à 22 h 01 UTC, la version 46 du Worker statique existant a pris le relais de la [version 45](publication-site-2.0-dev.7.md). Le site complet a été publié à partir du manifeste public et de ses règles. Quatre ressources ont changé. Le déploiement utilise les mêmes règles de redirection, les mêmes en-têtes et la même page d’erreur.

- La commande `make verifier` a réussi sur une copie de travail isolée. Son manifeste final est identique à celui de la construction du dépôt. Les essais de rendu couvrent les deux thèmes, les mouvements réduits et les retours d’erreur. Le contrôle axe-core a parcouru 188 vues sans relever de violation.
- L’archive hors ligne a été reconstruite et testée, y compris les exports, la reprise et les refus. Le premier contrôle en ligne a reçu deux réponses de l’édition précédente pendant la propagation. Après actualisation, `PUBLIC_URL=https://sialors.ayinamaerik.workers.dev npm run test:publication` depuis `site` a réussi en entier. Les 428 ressources, soit 27 747 064 octets, correspondent aux fichiers locaux. Les 133 anciennes adresses, la page d’erreur, les quatre pieds de page, le journal, les ateliers et les 177 documents servis en GET et HEAD ont été vérifiés.
- Les trois raccourcis, la navigation en boucle et le clavier sont testés sur le domaine public. Les [huit vérifications de largeur](mesures/tri-ia-v46/parcours.json) couvrent 320, 390, 768 et 1 440 px en clair et en sombre. Les captures montrent le [téléphone](mesures/tri-ia-v46/tri-390-sombre.png) et le [bureau](mesures/tri-ia-v46/tri-1440-clair.png).

Les [empreintes et identifiants de diffusion](mesures/tri-ia-v46/publication.json) rattachent les preuves à cette publication. La relecture de la configuration confirme que le Worker dessert la version 46 sur 100 % du trafic.
