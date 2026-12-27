# Une station de pluie sur deux hôtes

À midi, la station du Col mesure 6,25 mm. Atlas écrit le relevé et prépare le bulletin. La connexion tombe avant que la station ait reçu la réponse. Comment Orion peut-il rendre le bon reçu sans enregistrer la pluie deux fois ?

Ouvrir [l’atelier de reprise](https://sialors.ayinamaerik.workers.dev/formation?projet=relais) pour modifier trois règles, suivre la demande et comparer deux façons de traiter une réponse perdue. Dans « Relire les étapes », télécharger le suivi simulé en JSON, puis comparer les compteurs avec et sans déduplication. Les brouillons de code restent hors de ce fichier. Les règles tournent dans le navigateur. Le réseau y est simulé. Le [service](principal.sialors) et le [client Node.js](client.mjs) ci-dessous utilisent de vraies connexions.

## Lire et vérifier le service

```sh
siac creer station relais
siac verifier station
siac tester station
siac permissions station
```

Utiliser SiAlors 2.0.0-dev.8. La commande de création produit `principal.sialors` et `principal.verrou.json`. Ce verrou fixe les trois permissions du programme. Le client se trouve séparément dans ce dépôt. Avec le dépôt compilé, on peut aussi vérifier directement `bin/siac tester projets/services/relais`.

1. `recevable` accepte une hauteur positive ou nulle, une station de 1 à 32 caractères et un code court. Une valeur de zéro signifie qu’il a fait sec.
2. `identifiant()` fournit une référence opaque que la station pourra suivre. Le code du relevé appartient à la station, la référence appartient au service.
3. `releves.creer(recu)` et `bulletins.envoyer(recu)` participent à la même transaction que le reçu HTTP. Si la file pleine empêche l’écriture, le client conserve sa clé pour réessayer.
4. La file refuse de dépasser 10 000 messages et respecte l’ordre par station et par titulaire. Quatre consommateurs au plus travaillent sur chaque hôte. La déclaration `dédupliquer` suppose que l’observatoire reconnaît durablement la clé du message, même si l’hôte change.

## Préparer un réseau privé

Les adresses fictives du fichier correspondent au [banc à deux machines](../../../banc/relais/README.md). Sur un autre réseau, adapter les adresses, certificats, déclarations du service et permissions avant d’initialiser la base. Les deux hôtes et l’exploitant doivent partager le programme, les modules, la version et le lecteur. Employer une base neuve, dédiée à ce programme. L’installation ne convertit pas les données d’un service local.

- Sur PostgreSQL 16, créer trois rôles ordinaires de connexion `intendant`, `atlas` et `orion`. Confier la base à `intendant`, retirer les droits publics sur la base et la création dans le schéma public, puis donner `CONNECT` aux deux hôtes. L’initialisation crée le schéma et accorde les droits utiles. Voir [la configuration isolée du banc](../../../banc/relais/prive.py).
- Exiger TLS 1.3 et les certificats clients au niveau de PostgreSQL. Donner un certificat distinct à chaque rôle, avec le rôle comme nom commun. Chaque certificat d’hôte doit aussi couvrir le nom DNS exact de l’hôte et son adresse. Autoriser explicitement les adresses du réseau privé. Configurer le récepteur HTTPS de bulletins avec reconnaissance de la clé de livraison.
- Pour chaque processus, injecter `BASE_PRIVEE` avec son rôle et ses fichiers propres. Exemple de forme pour Atlas, sans mot de passe, `postgres://atlas@10.0.2.55:5432/relais?sslmode=verify-full&sslcert=/cles/atlas.crt&sslkey=/cles/atlas.key&sslrootcert=/cles/serveurs.crt`. Les chemins sont absolus. Ne pas enregistrer les variables d’environnement ou les en-têtes dans les journaux.
- Sur le poste de l’exploitant uniquement, fournir `SIALORS_COMPTES` par un canal privé. C’est un tableau JSON d’objets `nom`, `role` et `jeton`. Le rôle est `observation`. Générer un jeton aléatoire distinct par compte et le remettre à son titulaire en privé. Dans ce contexte, lancer une seule fois `siac administrer station initialiser atlas orion --base BASE_PRIVEE`.
- Sur chaque hôte, configurer `SIALORS_CERTIFICAT` et `SIALORS_CLE_TLS` avec les mêmes fichiers que la connexion PostgreSQL. Fournir les autorités des serveurs dans `SIALORS_AUTORITE` et celles des appelants dans `SIALORS_AUTORITE_CLIENTS`. Garder les clés privées hors du projet.

```sh
# Sur Atlas
siac lancer station --hote atlas --interface 10.0.2.15 \
  --ecouter https://127.0.0.1:9443 --base BASE_PRIVEE \
  --connecter https://10.0.2.56:9444/bulletins

# Sur Orion, avec sa propre identité
siac lancer station --hote orion --interface 10.0.2.16 \
  --ecouter https://127.0.0.1:9443 --base BASE_PRIVEE \
  --connecter https://10.0.2.56:9444/bulletins
```

L’écoute déclarée reste locale par défaut. `--interface` désigne ici l’adresse privée de l’hôte. Le bail de 15 secondes par défaut doit couvrir le travail prévu. Le banc le raccourcit à 1 500 ms pour provoquer une réponse tardive.

## Intégrer une application

Exemple ESM pour Node.js 24 dans le dossier du client. Fournir les trois chemins et le jeton depuis un stockage privé. Enregistrer durablement la mesure et sa clé **avant** le premier appel. Une mesure différente doit avoir sa propre clé.

```js
import { readFileSync } from "node:fs"
import { deposer, suivre } from "./client.mjs"

const identite = {
  jeton: process.env.JETON_STATION,
  ca: readFileSync(process.env.AUTORITE_SERVEURS),
  cert: readFileSync(process.env.CERTIFICAT_STATION),
  key: readFileSync(process.env.CLE_STATION)
}
const atlas = { nom: "atlas", ip: "10.0.2.15" }
const orion = { nom: "orion", ip: "10.0.2.16" }
const mesure = { code: "S17", station: "Col", pluie: "6.25" }
const recu = await deposer([atlas, orion], identite, "col-jour-17", mesure)
const etat = await suivre(orion, identite, recu.suivi)
console.log(etat.messages.map(m => m.etat))
```

Le client écrit le décimal en JSON à partir de son texte. Ainsi un millionième arrive sous la forme `0.000001`, avec au plus six décimales, sans exposant. À la lecture, le client Node.js 24 conserve le texte du nombre dans `recu.pluie` et vérifie la valeur en millionièmes entiers. Il accepte par exemple `1.25` et `1.250000` comme une même mesure. En cas de coupure ou de réponse 503 sur le premier hôte, le client essaie le deuxième une fois avec le même corps et la même clé. Après un nouvel échec, conserver les deux. Une erreur de certificat impose de vérifier l’identité du serveur. Un conflit 409 appelle une vérification de la mesure et de la clé.

Le reçu confirme le dépôt. Interroger ensuite `GET /_suivi/{suivi}` avec la même identité, à intervalles espacés et avec une limite d’attente. `GET /releves/{code}` relit la mesure. Le [contrat OpenAPI](../../../docs/mesures/relais-openapi.json) décrit les échanges.

## Intervenir en cas de réponse perdue

L’exploitant consulte `siac administrer station etat --base BASE_PRIVEE` puis `siac administrer station incidents --base BASE_PRIVEE`. Un élément `incertain` retient sa place et bloque les suivants du même groupe. Comparer sa clé distante au registre de l’observatoire. Garder l’élément en attente de preuve si un envoi antérieur peut encore aboutir.

**Lire les compteurs.** Dans le [relevé de contrôle](../../../docs/mesures/relais-v2.json), le cas `horsSerie.etatBloque` porte sur une file sans déduplication. Il donne `utilises = 2`, `incertains = 1`, `attente = 1` et `bloques = 1`. Le premier message attend une preuve. Le second est prêt mais ne peut pas le dépasser. Il figure déjà dans `attente`. On compte donc deux places occupées. La station fournie déclare `dédupliquer` pour son récepteur de test. Une réponse tronquée ou un simple accusé HTTP 202 ne suffit jamais à confirmer un envoi.

`plusAncienMs` mesure l’âge du plus ancien dépôt encore en file. `p99LivraisonMs` se calcule sur les seuls messages livrés depuis leur dépôt. Un P99 faible peut donc coexister avec une file bloquée. Lisez les deux valeurs avec `incertains`, `incidents` et `bloques`.

**Choisir une opération.** Dans la réponse de `incidents`, `numero` sert à demander la page suivante, par exemple `incidents 100` après le message 100. Utilisez `cleDistante` pour la recherche chez le destinataire et `suivi`, `rang` et `generation` pour l’intervention locale. Si `droitsActuels` est faux, un ancien accord ne suffit plus à relancer le message.

| Preuve obtenue | Opération avec le suivi, le rang et la génération courante |
| --- | --- |
| Le destinataire a le bulletin | `confirmer SUIVI RANG GENERATION recu` |
| L’effet est absent et tout envoi en vol est exclu | `reprendre SUIVI RANG GENERATION absent` pour renvoyer avec des droits valides |
| Même preuve d’absence, envoi abandonné | `classer SUIVI RANG GENERATION absent` |

Insérer une seule opération après `siac administrer station` et avant `--base BASE_PRIVEE`. Relire l’état après l’intervention. La génération empêche une deuxième décision sur une réservation périmée.

Pour remplacer les droits, fournir la nouvelle liste complète puis lancer `siac administrer station droits --base BASE_PRIVEE`. Un tableau vide retire tous les accès. Même une liste identique change de révision. Les deux hôtes consultent cette révision sans redémarrage. Un envoi déjà engagé peut néanmoins aboutir. La [référence](../../../docs/langage.md) précise les conditions d’emploi de `version_droits()` et `habilite` pour les accords métier.

Les deux hôtes dépendent de la même base. Une indisponibilité de PostgreSQL empêche la confirmation. La réception définitive par un système tiers dépend de son propre contrat et de la durée pendant laquelle il garde les clés.
