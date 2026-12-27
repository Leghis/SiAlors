# Reprendre un service après l’arrêt d’un hôte

Le [projet de station](../../projets/services/relais/) permet de prendre en main les commandes. Le [service du banc](service/principal.sialors) reprend le scénario des retours fictifs. Il sait envoyer une archive à un destinataire qui reconnaît sa clé, ou un bordereau à un destinataire qui ne le fait pas. Les déclarations du programme fixent ce choix, avant tout essai.

## Refaire les essais privés

L’essai complet utilise un Mac avec puce Apple, QEMU 11.0.3 avec le réseau utilisateur et HVF, PostgreSQL 16.16 avec prise en charge de TLS, OpenSSL 3, Node.js 24, Python 3.13 avec `jsonschema` et `openapi-spec-validator`, Go 1.27.5, un compilateur C et Make. Les commandes `nc`, `openssl`, `initdb`, `pg_ctl`, `psql` et `qemu-system-aarch64` doivent être disponibles. L’exécution emploie un compte utilisateur ordinaire. Les deux invités disposent chacun de 512 Mio de mémoire et de deux processeurs virtuels.

Placer `vmlinuz-virt` et `initramfs-virt` de [l’image de démarrage Alpine 3.22 aarch64](https://dl-cdn.alpinelinux.org/alpine/v3.22/releases/aarch64/netboot/) dans un même dossier. Les dépôts de distribution peuvent actualiser leur noyau. Le banc épingle les deux empreintes du noyau 6.12.115-0-virt dans [invites.py](invites.py) et s’arrête si les fichiers diffèrent. Les images et binaires de l’essai restent locaux.

Depuis la racine du dépôt, exécuter ces commandes dans une copie de travail. Définir ALPINE avec le chemin absolu du dossier qui contient les deux fichiers. Chaque répertoire de relevés doit être neuf.

```sh
essai=$(mktemp -d)
python3 -m venv "$essai/outils"
. "$essai/outils/bin/activate"
python3 -m pip install jsonschema openapi-spec-validator
banc/relais/qualifier.sh "$ALPINE" "$essai/releves"
python3 -B banc/relais/verifier.py --reseau "$essai/releves"
banc/relais/qualifier.sh "$ALPINE" "$essai/fixe" --client-fixe
python3 -B banc/relais/verifier.py --reseau "$essai/fixe" --client-fixe
```

[qualifier.sh](qualifier.sh) construit le moteur local et les deux variantes Linux ARM64. Le second lecteur utilise l’amorce SIA2. Il vérifie la station avec les deux lecteurs, puis enchaîne les trois séries ci-dessous. Il écrit uniquement les trois relevés dans le dossier indiqué. Les clés, données du récepteur et images d’amorçage de travail sont propres à chaque invocation. Éviter les autres mesures de vitesse pendant l’essai.

| Fichier du dossier de relevés | Conditions |
| --- | --- |
| `relais-v2.json` | `sialors` avec réutilisation des connexions au récepteur qui déduplique |
| `dev.9-controle/relais-v2.json` | Même exécutable, récepteur fermant chaque connexion après la réponse |
| `dev.9-confirmation/relais-v2.json` | `siac` et son lecteur SIA2, avec réutilisation possible |

Le premier appel fait alterner les huit clients entre les deux machines. Le banc contrôle 9 990 changements d’hôte pour 9 998 dépôts. Le second appel garde quatre clients sur chaque machine et constate zéro changement pendant la charge. Dans les deux cas, toutes les relectures utilisent l’autre hôte. La version du moteur Linux et le programme chargé doivent être identiques entre les deux profils d’un lecteur. Les six séries reprennent les mêmes demandes fictives.

La première et la troisième série comparent deux chaînes complètes, une fois chacune, dans cet ordre autour du contrôle. Ces trois passages ne suffisent pas pour attribuer au lecteur la différence de vitesse. Les fluctuations du Mac et le délai de visite du dernier état entrent dans les résultats.

## Vérifier le pic du P99 de siac

Dans la dev.8, l’essai à hôte fixe avait donné un P99 de dépôt particulièrement élevé. Pour vérifier s’il se reproduit, les deux expériences `siac` sont répétées en ordre inverse, avec le même exécutable. Les deux dossiers du [contrôle](../../docs/mesures/dev.8-repetition) conservent les mêmes vérifications d’effets et d’accès. Les résultats initiaux restent à leur emplacement.

```sh
mkdir -p "$essai/bis/fixe" "$essai/bis/alternance"
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -buildvcs=false -tags sia2 -trimpath -ldflags='-s -w' -o "$essai/lecteur" ./cmd/sialors
python3 -Bu banc/relais/mesurer.py --cli bin/siac --moteur "$essai/lecteur" --alpine "$ALPINE" --sia2 --schemas --client-fixe "$essai/bis/fixe/relais-v2.json"
python3 -Bu banc/relais/mesurer.py --cli bin/siac --moteur "$essai/lecteur" --alpine "$ALPINE" --sia2 --schemas "$essai/bis/alternance/relais-v2.json"
```

## Ce qui est isolé

[prive.py](prive.py) crée une base dédiée et des certificats temporaires, des rôles séparés pour l’installation et chaque serveur, ainsi que deux titulaires fictifs de même rôle. Le service exige un certificat du client et un jeton. Les certificats de PostgreSQL, des deux services et du récepteur sont vérifiés. Le profil du banc ne donne aucun droit sur une base de l’utilisateur.

[observatoire.py](observatoire.py) transmet cinq relevés dans les deux hôtes avec chacun des deux lecteurs. Le [test du client](client.mjs) relit la mesure de 0,000001 après le refus d’une connexion et vérifie aussi le suivi, les conflits et le nom du certificat. Un serveur HTTPS éphémère distinct renvoie deux valeurs que JavaScript arrondirait au même nombre, mais qui diffèrent d’un millionième. Le client vérifie le texte des nombres avec des entiers exacts. Ces derniers essais ne créent aucune observation dans la base et restent hors chronomètre.

[invites.py](invites.py) prépare deux machines Linux indépendantes, sans disque, partage de fichiers ni route par défaut. Chaque port de transfert entrant écoute sur la boucle locale. Les seules liaisons sortantes passent vers la base et le récepteur du test. Dans le noyau invité, Atlas a l’adresse `10.0.2.15` et Orion `10.0.2.16`. La base et le récepteur occupent les adresses de test `10.0.2.55` et `10.0.2.56`. Les deux machines virtuelles partagent néanmoins le même matériel, la même alimentation et la même base.

[destinataire.py](destinataire.py) utilise son propre registre SQLite en mode WAL avec synchronisation complète. Le récepteur contrôle l’identité de l’expéditeur, compte les tentatives et enregistre les effets. La clé distante est distincte de la clé du dépôt. Pour les bordereaux sans déduplication, un renvoi imprudent peut réellement produire un deuxième appel. Le récepteur sait fermer une connexion, retarder une réponse, annoncer une taille supérieure au corps reçu, répondre 202 ou proposer une redirection.

## Déroulement d’une série

1. **Réponse perdue.** Un relais TCP intercepte la réponse chiffrée. La base contient le reçu et le destinataire a déjà enregistré un effet. Atlas est arrêté. Le client n’a reçu aucun octet de réponse HTTP exploitable. Orion démarre à froid, rend le reçu conservé et reprend le message avec la même clé après le bail. Le récepteur compte deux tentatives et un effet. Atlas redémarre.
2. **Deux requêtes concurrentes.** Deux hôtes reçoivent la même demande avec la même clé au même instant. Ils doivent rendre les mêmes octets avec deux références de requête distinctes. La première réponse de livraison est retenue au-delà du bail. La génération suivante confirme. L’ancienne réponse arrive ensuite et doit être écartée.
3. **Charge.** Huit clients déposent les 9 998 autres demandes. Chaque titulaire peut employer les mêmes codes et clés que l’autre. Une barrière lance l’horloge commune juste avant de libérer les clients, après la première connexion aux deux machines. Le délai d’un dépôt se mesure du départ de la requête au retour de la réponse. Les valeurs P50, P95 et P99 prennent le rang arrondi vers le haut dans la série triée. Le débit de livraison divise 9 998 par la durée jusqu’à ce que le compteur de places occupées tombe à zéro, avec une interrogation toutes les 150 ms. Les deux premiers dépôts sont exclus de cette fenêtre.
4. **Relecture exhaustive.** Hors chronomètre, [mesurer.py](mesurer.py) demande les 10 000 reçus depuis l’autre hôte et compare leurs octets. Il vérifie le résultat attendu, le contenu privé, le suivi et chaque effet, vérifie l’ordre par groupe et recoupe les compteurs de PostgreSQL avec le registre du récepteur. Il réemploie chaque clé avec une seule valeur modifiée et tente chaque consultation de suivi avec l’autre titulaire. Le P99 de livraison vient de PostgreSQL sur les 10 000 messages, attente incluse, du dépôt à la confirmation. L’heure du client et celle du serveur ne sont jamais soustraites l’une de l’autre.
5. **Essais hors série.** Contrôler les certificats, les permissions, le contrat et la transaction annulée. Simuler une panne sans déduplication, une réponse 202 et une réponse incomplète. Un cas incertain bloque la suite de son groupe. Le récepteur permet de distinguer un reçu existant d’une absence d’effet. Vérifier les trois interventions, le curseur des incidents, la génération et le compteur de capacité.
6. **Révocation.** Retirer le rôle et refaire les requêtes sur les mêmes connexions aux deux hôtes. Rétablir les droits et rejeter l’accord ancien. Deux demandes avec des clés différentes tentent d’utiliser le nouvel accord. Une seule doit réussir. Vérifier la suspension de l’envoi resté bloqué, sans rappel d’une opération déjà engagée.
7. **Panne commune.** Arrêter PostgreSQL, obtenir deux refus puis retrouver les reçus après redémarrage. Examiner les sorties d’Atlas et Orion et le journal PostgreSQL. La recherche de quinze témoins connus inclut les deux jetons, les noms fictifs, des codes, les en-têtes et les marqueurs de clés. Seuls les totaux sont conservés. Ce contrôle ne garantit pas le contenu des journaux d’une autre installation.

Le temps de reprise part de la commande d’arrêt d’Atlas. Il comprend le démarrage d’Orion et l’appel de lecture du reçu. Le bail de 1 500 ms, choisi pour le test, diffère des 15 secondes par défaut. La livraison observée dépend aussi de la disponibilité de PostgreSQL et du destinataire. Une entrée dans le registre du récepteur ne prouve aucun effet métier ultérieur.

## Calcul sur les mêmes entrées

`make decisions-relais` régénère les deux campagnes des trois règles dans une copie de travail. [decisions.py](decisions.py) énumère les combinaisons, produit séparément la réponse attendue et mélange les cas selon une graine fixe. Les programmes reçoivent les mêmes 10 000 entrées par règle. Les implémentations se trouvent dans [les règles](../../projets/controles/), [Go](../donnees/relais.go), [Python](../donnees/temoin.py) et [JavaScript](../donnees/temoin.mjs). Les huit ordres de passage comportent chacun trois chauffes puis quinze mesures. Chaque ligne est comparée hors du chronomètre, même lorsque la règle conserve l’état. Les contrôles de génération et de livraison ici sont des calculs isolés. Ils ne mesurent aucune connexion.

Après `make executable` et la construction des outils de mesure, `python3 -B banc/relais/verifier.py` vérifie les invariants réseau et les deux jeux de résultats conservés. Les [décisions d’architecture](../../docs/architecture-2.0-dev.8.md) expliquent les compromis et le [bilan](../../docs/bilan-2.0-dev.8.md) présente les mesures et les régressions.
