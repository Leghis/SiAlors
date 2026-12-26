# Obtenir la température d’une ville

On part d’un nom, par exemple « Paris ». La première recherche renvoie des coordonnées. La seconde utilise ces coordonnées pour donner la température. Cette séparation évite d’avoir à connaître la latitude et la longitude au départ.

## 1. Voir ce que le programme demande

Dans le dossier SiAlors extrait sur Mac, ouvrez un terminal et lancez ces deux commandes.

```sh
./bin/siac permissions projets/programmes/meteo
./bin/siac tester projets/programmes/meteo
```

La première lit les permissions sans lancer le programme. La seconde essaie deux réponses fictives hors ligne. Une température négative est une valeur acceptable. Si la mesure manque, le programme doit pouvoir détecter l’erreur. Remplacer `siac` par `sialors` permet d’essayer le lecteur historique.

## 2. Autoriser les deux requêtes

Cette exécution transmet le nom saisi au service de recherche et les coordonnées retenues au service météo. Choisissez une ville de démonstration. Évitez les adresses personnelles. Recopiez les trois lignes dans le même terminal. Les guillemets simples autour des deux adresses gardent chaque emplacement `{valeur}` intact.

```sh
recherche='https://geocoding-api.open-meteo.com/v1/search?name={valeur}&count=1&language=fr'
meteo='https://api.open-meteo.com/v1/forecast?latitude={valeur}&longitude={valeur}&current=temperature_2m'
./bin/siac executer projets/programmes/meteo --arguments --connecter "$recherche" --connecter "$meteo" -- Paris
```

Lisez le nom de la ville retenue et la valeur suivie de °C. Une ville composée s’écrit entre guillemets comme `"La Rochelle"`. Si plusieurs villes portent le même nom, cette démonstration choisit la première. Un service destiné au public devrait demander à la personne de confirmer le lieu.

## 3. Comprendre le fichier

1. Dans [le programme](principal.sialors), `requiert` déclare les adresses nécessaires. Chaque `--connecter` accorde un accès pour cette exécution. Retirez le second accord pour vérifier le refus.
2. `réseau.interroger` encode les valeurs dans les emplacements prévus. Le texte fourni en argument ne choisit ni le serveur ni le chemin.
3. `json.projeter` vérifie les champs utiles du [géocodage Open-Meteo](https://open-meteo.com/en/docs/geocoding-api). `results` est une option. Le programme vérifie sa présence et la taille de la liste avant d’en prendre le premier élément.
4. Les coordonnées servent à demander `current.temperature_2m` à [Open-Meteo](https://open-meteo.com/en/docs). Ce champ est déclaré décimal dans `Mesure`. Une donnée absente ou illisible déclenche un message précis. La valeur dépend du lieu et de l’heure.

**Exercice.** Remplacez le nom de la ville par une suite de lettres inventée. Comparez le message obtenu à celui d’une connexion interrompue et retrouvez dans le fichier la vérification associée. Le service extérieur est nécessaire uniquement pour l’essai en direct. Consultez les conditions du fournisseur avant une utilisation commerciale.
