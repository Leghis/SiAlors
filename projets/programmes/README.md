# Écrire un programme en SiAlors

Le langage se lit et s’écrit en français. Une instruction comme `afficher` produit une ligne de sortie. Une fonction reçoit des valeurs, effectue un calcul et renvoie une valeur du type annoncé. Le programme indique les instructions à exécuter. Les tests donnent des exemples que le moteur peut vérifier.

```sialors
fonction carre(n : entier) : entier = n * n

programme grille
  afficher carre(4)
fin

test "Cinq lignes de cinq points"
  vérifier carre(5) = 25
fin
```

À la ligne 4, `carre(4)` donne 16. Essayez `carre(6)` pour obtenir 36. Le test garde sa propre entrée. Vérifiez-le après avoir modifié la fonction.

## À essayer

Dans [l’éditeur libre](https://sialors.ayinamaerik.workers.dev/formation?projet=programmes#libre), tapez `p` et choisissez `programme`. Le bouton Compléter et Ctrl + Espace ouvrent la liste. Dans un bloc, Tab avance d’un champ et Maj + Tab revient au précédent. Essayez aussi `parallèle`, `calendrier`, `prévision` et `service` sur une page vide. Le serveur se lance depuis le terminal. Le navigateur en vérifie la déclaration.

| Pour apprendre à… | Source | Manipulation |
| --- | --- | --- |
| Appeler une fonction | [Premier projet](demarrage/principal.sialors) | Changez le nom donné à `saluer`. |
| Reconnaître un cycle | [Carte](trajet/principal.sialors) | Ajoutez un lien de C à D sur la carte. |
| Dessiner par le calcul | [Rosace](../../exemples/panorama/rosace.sialors) | Remplacez 5 par 3. Le programme calcule les points, la page les relie. |
| Traiter une série | [Production solaire](../../exemples/panorama/energie.sialors) | Changez un jour et observez le cumul. |
| Répartir un calcul | [Carrés](../services/parallele/principal.sialors) | Ajoutez 5 à la liste. Le total passe de 30 à 55. |
| Tester une prévision | [Locations de vélos](../../exemples/panorama/velos.sialors) | Remplacez 25 par 12 et lisez l’estimation. |
| Écrire une API | [Station](../../exemples/panorama/signal.sialors) | Vérifiez les droits avant de lancer le service. |
| Échanger des messages | [Écho](../services/echo/principal.sialors) | Comparez les déclarations TCP, UDP et WebSocket. |

## Sur la machine

Depuis la racine d’une copie du dépôt, après `make executable`, choisissez un nom de dossier qui n’existe pas.

```sh
./bin/siac creer mon-projet
./bin/siac tester mon-projet
./bin/siac executer mon-projet
./bin/sialors executer projets/programmes/trajet
./bin/siac executer projets/services/parallele
./bin/siac verifier exemples/panorama/signal.sialors
```

Le premier projet affiche « Bonjour SiAlors ». Les deux programmes suivants affichent `vrai` puis `faux`, et 30. La dernière commande vérifie le service sans le démarrer. Pour retrouver le modèle de calcul sur CSV des éditions précédentes, indiquez `sialors creer calcul devis`.

[Formation progressive](https://sialors.ayinamaerik.workers.dev/formation) · [Référence](../../docs/langage.md) · [Installation](../../docs/installation.md)
