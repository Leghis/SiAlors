# Simuler un envoi

Le [service](principal.sialors) additionne les masses d’un même envoi, compare le tarif à un plafond facultatif et renvoie une simulation. Il ne commande aucun transport. L’exemple utilise uniquement des données fictives.

Depuis la racine, lancez le test du langage. Le second contrôle démarre successivement les deux lecteurs et un exécutable autonome sur des ports de boucle locale, avec des bases SQLite et des identités temporaires. Il les ferme à la fin.

```sh
./bin/siac tester projets/services/envois
python3 -B scripts/envois.py
```

## Exemple sur la route POST `/envois/A17`

Le rôle `gestion` et une clé de reprise sont nécessaires. Le code A17 vient du chemin. Le corps contient une liste de colis, avec une note facultative par colis et un plafond facultatif pour l’ensemble.

```json
{"colis":[{"masse":{"Grammes":400}},{"masse":{"Grammes":100},"note":null}],"plafond":{"Centimes":300}}
```

Le poids total atteint 500 g. Le tarif est inférieur au plafond de 300 centimes. Le service renvoie le document suivant.

```json
{"code":"A17","masse":{"Grammes":500},"offre":{"Tarif":{"Centimes":290}}}
```

Pour 501 g au même plafond, l’offre devient `{"Refus":"Plafond dépassé"}`. Une liste vide ou une masse non positive produit `{"AVerifier":null}`. Une masse indiquée en centimes ou un code répété dans le corps entraîne un refus HTTP 400 avant l’action. La reprise à l’identique rend la réponse d’origine. Une autre demande sous la même clé est refusée avec le code 409.

[Contrat OpenAPI 3.1](../../../docs/mesures/envois-openapi.json) · [Essai des deux fichiers](../../programmes/offres/README.md) · [Référence du langage](../../../docs/langage.md)

Les champs inconnus et les clés répétées sont refusés par le lecteur JSON. Un validateur de schéma qui reçoit déjà un objet ne peut pas repérer une clé écrasée pendant la lecture. Le moteur vérifie également la forme littérale des entiers.
