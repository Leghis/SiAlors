# Deux colis, un prix et une pesée à refaire

Le fichier [port.sialors](port.sialors) définit les unités et les trois issues du calcul. Jusqu’à 500 g inclus, l’expédition coûte 290 centimes. De 501 à 2 000 g, elle en coûte 490. Au-delà, le transporteur refuse le colis. Une masse nulle ou négative demande une vérification.

Depuis la racine de la distribution, essayez les deux commandes avec `siac`, puis avec `sialors`.

```sh
./bin/siac tester projets/programmes/offres
./bin/siac executer projets/programmes/offres
```

[Le programme](principal.sialors) applique le tarif à 400 g puis à 0 g. Il passe la fonction générique `copier` à `series.appliquer`. Son argument et sa sortie sont ici de type `port.Offre`. Le programme encode, décode et réécrit cette liste.

```json
[{"Tarif":{"port.Centimes":290}},{"AVerifier":null}]
```

## Retrouver une erreur

1. Ouvrez une copie des deux fichiers dans le même dossier de l’éditeur. Tant que le module n’est pas ouvert, il est signalé comme absent.
2. Dans le module, remplacez `Tarif(Centimes(290))` par `Tarif(Grammes(290))`. Le tarif attend un prix. Relisez le diagnostic sur le constructeur fautif. Le programme qui importe ce module est lui aussi invalidé.
3. Rétablissez `Centimes`. Les diagnostics disparaissent. Relancez le test et comparez au [document de référence](../../../docs/mesures/offres.json).

Dans l’atelier autonome, ouvrez la sixième étape. Une modification annule l’export précédent. Après la correction et une nouvelle exécution, enregistrez les deux fichiers et la réponse JSON. Le [service Envois](../../services/envois/README.md) montre comment décrire les mêmes notions dans un contrat HTTP. Ses types sont déclarés dans le fichier principal, d’où l’absence du préfixe `port.`.
