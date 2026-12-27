# Essais de mise au point

Ces neuf sorties décrivent les étapes antérieures au protocole définitif de la dev.8. Chaque ligne porte sur 10 000 demandes fictives. Les deux demandes avec incident précèdent le lot chronométré de 9 998 dépôts. Le délai de livraison porte sur l’ensemble des 10 000 messages. Les fichiers contiennent les empreintes, les durées, les contrôles et les comptes du récepteur.

| Essai | Dépôts/s | P99 dépôt en ms | Livraisons/s | P99 livraison en s |
| --- | ---: | ---: | ---: | ---: |
| [A](relais-a.json) | 283,92 | 99,396 | 159,33 | 27,537 |
| [B](relais-b.json) | 442,49 | 116,113 | 314,28 | 9,208 |
| [C](relais-c.json) | 750,53 | 30,837 | 621,73 | 4,434 |
| [D · sialors](relais-d-sialors.json) | 737,12 | 32,360 | 612,45 | 4,475 |
| [D · connexions courtes](relais-d-courtes.json) | 201,18 | 147,204 | 158,83 | 13,739 |
| [D · siac](relais-d-siac.json) | 678,53 | 36,732 | 571,12 | 5,040 |
| [E · sialors](relais-e-sialors.json) | 579,14 | 42,368 | 478,40 | 5,922 |
| [E · connexions courtes](relais-e-courtes.json) | 187,85 | 135,375 | 137,82 | 20,261 |
| [E · siac](relais-e-siac.json) | 636,93 | 36,777 | 521,32 | 5,506 |

- A ferme les connexions après la livraison. B réutilise une connexion uniquement avec un récepteur capable de reconnaître le doublon. L’attente de livraison baisse et le P99 du dépôt augmente. C regroupe les réservations et réduit le nombre d’allers-retours à PostgreSQL. Les essais A à C utilisent des binaires intermédiaires non distribués. Les chiffres illustrent le diagnostic. Leur différence ne permet pas d’isoler l’effet d’une seule optimisation.
- D conserve le premier contrôle à connexion courte et les deux lecteurs avant la correction de reprise des anciens workflows et l’enrichissement du contrat. E inclut ces modifications et confronte deux clés différentes au même nouvel accord.
- Dans ces essais, le parcours des tickets par pas de huit laissait un client sur le même hôte pendant la charge. L’autre hôte a bien servi chaque relecture. L’horloge du lot était lue par le pilote juste après le passage de la barrière. Une requête pouvait donc partir avant sa lecture. Le protocole définitif déclenche l’horloge pendant la barrière et contrôle les changements d’hôte d’après les réponses.

Les six séries et les deux répétitions du [bilan](../../bilan-2.0-dev.8.md) utilisent le [protocole publié](../../../banc/relais/README.md). Elles séparent l’alternance des clients, les connexions courtes du récepteur et le choix du lecteur. Le même ordinateur physique peut avoir une charge différente d’un essai à l’autre. Ne pas sélectionner le meilleur chiffre de cette page comme estimation de production.
