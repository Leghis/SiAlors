# Relier une boutique existante à SiAlors

Une personne souhaite retourner un sac payé 120 € il y a douze jours. La boutique connaît déjà la commande, le compte, le prix payé et la date de livraison. Elle garde son interface, son catalogue, ses paiements et son stock. Elle demande au [service de retours](../../projets/services/echeances) comment orienter la demande.

[Essayer quatre retours dans le navigateur](https://sialors.ayinamaerik.workers.dev/formation?projet=echeances#retour-boutique) · [Client Node.js](boutique.mjs) · [Essai HTTP](essai.mjs) · [Règle](../../projets/services/echeances/garantie.sialors) · [Contrat HTTP](../../docs/mesures/echeances-openapi.json)

## Où placer la règle

```sialors
règle garantie
  entrée montant : décimal
  entrée jours : entier
  si jours > 30 alors proposer "Hors délai"
  si montant > 100.00 alors vérifier
  sinon proposer "Revue simplifiée"
fin
```

Le jour de la livraison compte pour zéro. Le délai de 30 jours et le plafond de 100 € sont des choix fictifs pour l’exercice. La première condition vraie l’emporte. Cliquer sur « Retourner » n’autorise aucun remboursement.

| Retour | Prix payé | Jours | Ligne | Traitement par l’application |
| --- | ---: | ---: | ---: | --- |
| R12 | 120,00 € | 12 | 5 | Ouvrir un dossier pour le support |
| R6 | 100,00 € | 30 | 6 | Ouvrir la revue simplifiée |
| R5 | 100,01 € | 30 | 5 | Ouvrir un dossier pour le support |
| R4 | 120,00 € | 31 | 4 | Examiner le dépassement du délai |

## Du bouton au reçu

1. À la livraison, le serveur de la boutique enregistre une référence de commande avec `POST /commandes`. Le compte SiAlors de cet exemple représente le magasin. L’autorisation du client final reste à la charge de la boutique.
2. Au clic, le serveur relit la commande du client connecté. Il vérifie son propriétaire, les articles et la part encore éligible au retour. Pour ce cas d’un seul article, il prépare un identifiant stable et enregistre la date de la première demande avec le prix en centimes. Seules des données du serveur entrent dans le calcul. Ne pas reprendre le prix, l’identité ou le nombre de jours d’un formulaire public.
3. Le [client de démonstration](boutique.mjs) envoie `POST /retours` avec une clé liée à cet identifiant. L’exemple emploie un serveur Node.js 24 et le service SiAlors sur la même machine. Le secret est réservé au serveur. Le jour civil est calculé sans dépendre de l’heure locale.

```js
import { serviceRetours } from "./boutique.mjs";

const magasin = serviceRetours({ jeton: process.env.SIALORS_JETON });
// Valeurs fictives déjà contrôlées et conservées par le serveur.
const client = "client-demo";
const commande = {
  code: "C12", client, article: "Sac en toile",
  centimes: 12000, livraison: "2028-02-17"
};
await magasin.inscrireCommande(commande);

const demande = { code: "R12", commande: "C12", jour: "2028-02-29" };
const { suite, recu } = await magasin.demanderRetour(client, commande, demande);
```

Le corps de la demande contient uniquement les faits nécessaires au service.

```json
{"code":"R12","commande":"C12","montant":120,"jours":12}
```

L’[action enregistrer](../../projets/services/echeances/principal.sialors) vérifie la commande du magasin, appelle `garantie.consigner` et enregistre le dossier, son avis, le reçu et le message dans la même transaction. Le programme de la boutique reçoit ce résultat.

```json
{"code":"R12","action":"vérifier","motif":"","ligne":5}
```

Le champ `motif` est vide pour `vérifier`. La ligne 5 indique la condition qui exige une vérification. La boutique utilise l’action et la proposition pour décider de la suite. Elle peut présenter au support la règle enregistrée avec l’avis. Les numéros de ligne peuvent changer à chaque édition.

## Faire tourner le cas complet

Depuis la racine du dépôt, avec les [outils de développement](../../docs/installation.md) et Node.js 24 disponibles, exécuter les deux commandes suivantes.

```sh
make executable
python3 -B scripts/boutique_retours.py
```

Le [lanceur](../../scripts/boutique_retours.py) démarre le service sur une adresse locale disponible. Il crée un compte éphémère et une base temporaire. Il fait appeler le service depuis Node.js, vérifie les résultats, arrête le service, vérifie la réaction à la panne puis supprime la copie privée. Il refait le parcours avec le second lecteur. L’option `--postgres-temporaire` utilise aussi l’instance de test isolée décrite dans le [protocole](../../banc/README.md).

- Deux clics qui utilisent le même identifiant et le même contenu obtiennent le même reçu. Le serveur de la boutique doit réserver cet identifiant une seule fois et dédupliquer aussi sa propre file de support.
- Un prix ou une date différents avec la même clé provoquent un conflit. Le serveur demande un examen. Une demande d’un autre client échoue avant l’appel.
- Si la réponse manque, conserver la demande durablement et réessayer plus tard à l’identique. L’exemple rend un état d’attente. Le stockage de la file de reprise de la boutique reste à réaliser dans l’application hôte.
- Pour une intégration durable, employer des codes de traitement stables et versionnés. Ici les deux propositions sont des libellés français. Une proposition inconnue appelle le support. L’exemple ne traite ni les retours partiels, ni les devises multiples, ni les remboursements.

## Quand cela vaut-il le coût ?

Si les trois conditions évoluent rarement et qu’une seule application les applique, une fonction locale avec ses tests est souvent plus économique. Un service séparé ajoute un appel, des droits, une sauvegarde et un mode de panne.

Si le support, la boutique et les points de vente appliquent la même politique, une seule règle testable et une trace de chaque décision deviennent utiles. Essayez 150 € dans l’atelier. R12 et R5 passent à la revue simplifiée. R4 reste hors délai, R6 reste en revue simplifiée. Une équipe peut vérifier ces conséquences avant de décider si elle souhaite appliquer le changement.

Pour un premier essai sur une boutique existante, comparer les réponses sur des dossiers fictifs ou des cas de test préparés. Vérifier chaque désaccord, les heures de relecture et la reprise après une coupure avant toute délégation d’action réelle.
