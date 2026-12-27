#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
for f in exemples/*/*.sialors; do
 ./bin/sialors verifier "$f"
 ./bin/sialors tester "$f"
done
./bin/sialors comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
cmp exemples/support/apres.sialors site/dist/exemples/support.sialors
cmp exemples/support/avant.sialors site/dist/exemples/support-avant.sialors
cmp exemples/support/tickets.csv site/dist/exemples/support.csv
for f in exemples/*/lot.csv;do
 dir=$(dirname "$f")
 id=$(basename "$dir")
 cmp "$dir/regle.sialors" "site/dist/exemples/$id.sialors"
 cmp "$f" "site/dist/exemples/$id.csv"
 ./bin/sialors simuler "$dir/regle.sialors" "$f"
done
for f in retours.csv controle.sialors inclusive.sialors; do
 cmp "exemples/avis/$f" "site/dist/exemples/$f"
done
cmp exemples/avis/regle.sialors projets/services/retours/garantie.sialors
cmp projets/services/achats/approbation.sialors site/dist/exemples09/approbation.sialors
cmp projets/services/relais/principal.sialors site/dist/exemples/station-relais.sialors
cmp projets/services/relais/client.mjs site/dist/exemples/station-client.txt
cmp docs/mesures/relais-openapi.json site/dist/exemples/relais-openapi.json
for regle in depot reservation transmission; do
 for ext in sialors csv; do
  cmp "projets/controles/$regle.$ext" "site/dist/exemples/relais-$regle.$ext"
 done
 for outil in bin/siac bin/sialors; do
  "./$outil" tester "projets/controles/$regle.sialors"
  "./$outil" simuler "projets/controles/$regle.sialors" "projets/controles/$regle.csv"
 done
done
# Les deux fichiers principaux consomment le même module fourni par l'hôte.
atelier=projets/reparation
for f in atelier.sialors devis.sialors suivi.sialors lot.csv;do
 cmp "$atelier/$f" "site/dist/projet/$f"
done
cat "$atelier/atelier.sialors" "$atelier/devis.sialors" | cmp - exemples/reparation/regle.sialors
cmp "$atelier/lot.csv" exemples/reparation/lot.csv
./bin/sialors --module "$atelier/atelier.sialors" tester "$atelier/devis.sialors"
./bin/sialors --module "$atelier/atelier.sialors" tester "$atelier/suivi.sialors"
./bin/sialors --module "$atelier/atelier.sialors" comparer "$atelier/devis.sialors" "$atelier/suivi.sialors" "$atelier/lot.csv"
for id in reserve diffusion rendement echeance export qualite location entretien achats tri recours colisage relais echeancier periode rapprochement; do
 cmp "projets/controles/$id.sialors" "exemples/$id/regle.sialors"
 cmp "projets/controles/$id.csv" "exemples/$id/lot.csv"
done
./bin/sialors --trace evaluer exemples/diffusion/regle.sialors message.externe=vrai message.fichiers=1
./bin/sialors --trace --autoriser diffusion_externe evaluer exemples/diffusion/regle.sialors message.externe=vrai message.fichiers=1
./bin/sialors --trace evaluer exemples/rendement/regle.sialors lot.pieces=44 lot.heures=0
for f in tarif.sialors commande.sialors; do
 cmp "projets/achats/$f" "site/dist/projet/$f"
done
cat projets/achats/tarif.sialors projets/achats/commande.sialors | cmp - exemples/achats/regle.sialors
./bin/sialors --module projets/achats/tarif.sialors tester projets/achats/commande.sialors
./bin/sialors tester projets/tri/boutique.sialors
cmp projets/tri/boutique.sialors site/dist/boutique-modele.sialors
./bin/sialors tester projets/assistance/tri.sialors
cmp projets/assistance/tri.sialors site/dist/assistance.sialors
