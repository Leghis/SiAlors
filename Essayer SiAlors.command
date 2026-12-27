#!/bin/sh
set -eu
cd "$(dirname "$0")"
./bin/sialors version
echo "Écrire des programmes en français"
echo
echo "01 · Une fonction et son test"
./bin/siac tester projets/programmes/demarrage
./bin/siac executer projets/programmes/demarrage
echo
echo "02 · Métro. Durée du trajet en minutes, puis stations de l’arrivée au départ"
metro=$(./bin/siac executer exemples/panorama/metro.sialors)
# Les sept premiers triplets décrivent le réseau dessiné par l’éditeur.
printf '%s\n' "$metro" | awk 'NR > 21'
echo
echo "03 · Ciel ou mer. Le classifieur local propose un sujet, puis affiche son score"
./bin/siac executer exemples/panorama/ciel.sialors
echo
echo "04 · Compression. Taille du texte en octets, puis taille après compression"
./bin/siac executer exemples/panorama/archive.sialors
echo
echo "05 · Février. Jour de la semaine du 1er, nombre de jours, année"
./bin/siac executer exemples/panorama/fevrier.sialors
echo
echo "06 · Réseau. Vérification d’un service HTTP sans ouvrir de port"
./bin/siac verifier exemples/panorama/signal.sialors
echo
echo "07 · Conduite en circuit fictif. À quel moment la consigne change-t-elle ?"
trajet=$(./bin/siac executer exemples/panorama/conduite.sialors)
printf '%s\n' "$trajet" | LC_ALL=C awk '
  NR > 3 {
    champ = (NR - 4) % 6
    if (champ == 0) position = $1
    if (champ == 2) vitesse = $1
    if (champ == 5 && dernier != $0) {
      printf "%5.1f s  %6.2f m  %4.1f km/h  %s\n", (NR - 3) / 30, position / 100, vitesse * 0.18, $0
      dernier = $0
    }
  }
'
echo
echo "Les programmes sont dans exemples/panorama. Essayez-les aussi dans Editeur.html."
echo "Pour retrouver les démonstrations historiques, lancez la commande avec --historique."
choix=${1:-}
if [ -z "$choix" ] && [ -t 0 ]; then
  printf '\nEntrée pour quitter, ou h puis Entrée pour les démonstrations historiques. '
  read -r choix || true
fi
case "$choix" in
  h|H|--historique) ;;
  *) exit 0 ;;
esac
echo "Historique · Une journée à 200 demandes suffit-elle pour changer le planning ?"
./bin/siac executer projets/intelligence/retours
./bin/siac tester projets/intelligence/retours
echo "Deux avis ne donnent aucun droit"
./bin/siac executer projets/intelligence/validation
./bin/siac tester projets/intelligence/validation
echo "Un retour à 100 €, au trentième jour"
./bin/siac avis comparer exemples/avis/regle.sialors exemples/avis/inclusive.sialors exemples/avis/retours.csv
echo "Numéro de colis, ville et masse en grammes"
./bin/siac executer projets/programmes/expedition
./bin/siac tester projets/programmes/expedition
echo "Un tarif, un refus ou une pesée à vérifier"
./bin/siac executer projets/programmes/affranchissement
./bin/siac tester projets/programmes/affranchissement
echo "Un tarif avec son unité, calculé par deux fichiers"
./bin/siac tester projets/programmes/offres
./bin/siac executer projets/programmes/offres
./bin/siac tester projets/services/envois
echo "Une règle, une demande de retour et une prévision"
./bin/siac executer projets/services/retours/essai.sialors
./bin/siac tester projets/services/retours
./bin/siac permissions projets/services/retours
./bin/siac executer projets/intelligence/suivi
echo "Prévoir, comparer deux offres et vérifier le compilateur"
./bin/sialors executer projets/intelligence/prevision
./bin/sialors tester projets/intelligence/approvisionnement
./bin/sialors executer projets/intelligence/approvisionnement
./bin/siac verifier compilateur/independant.sialors
echo "0.9.0 · Vérifier la boutique sans ouvrir de port et calculer quatre carrés en parallèle"
./bin/sialors verifier projets/services/boutique
./bin/sialors executer projets/services/parallele
echo "0.8.0 · Calculer 500 lignes à deux articles de trois euros"
./bin/sialors tester projets/programmes/panier
./bin/sialors executer projets/programmes/panier
echo "Lire les deux lignes du devis avec votre autorisation de lecture"
./bin/sialors executer projets/programmes/devis --lire commandes.csv
echo "0.7.1 · Comprendre une faute de frappe puis laisser les sujets mixtes à une personne"
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=imprimnte"
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=imprimante et wifi"
echo
./bin/sialors tester exemples/support/apres.sialors
echo
echo "Effet du passage de quatre à deux heures"
./bin/sialors comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
echo
echo "Version 0.7 · un agent choisit l’outil de calcul"
./bin/sialors --trace evaluer exemples/recours/regle.sialors "message=montant du paiement" heures=30
echo "Le premier agent choisit le délai, le second mesure l’impact"
./bin/sialors --trace evaluer exemples/relais/regle.sialors "incident=logiciel application panne totale" heures=12
echo "Un seul message, deux sujets. La boutique demande une relecture."
./bin/sialors --trace evaluer projets/tri/boutique.sialors "message=Le colis et la facture"
echo "Version 0.6 · classement local avec une règle et quatre phrases"
./bin/sialors --trace evaluer exemples/tri/regle.sialors "message=Mon colis est en retard" urgent=faux
./bin/sialors --trace evaluer exemples/tri/regle.sialors "message=colis facture" urgent=vrai
echo "Une commande à la limite, avec son module tarif"
./bin/sialors --module projets/achats/tarif.sialors tester projets/achats/commande.sialors
echo "Version 0.5 · contrats arrivant à échéance"
./bin/sialors simuler exemples/echeance/regle.sialors exemples/echeance/lot.csv
echo "Contrôle de fabrication et test du refus COMPTAGE"
./bin/sialors tester exemples/qualite/regle.sialors
echo "Relecture de 120 lignes avec une capacité simulée"
./bin/sialors --trace --autoriser partage evaluer exemples/export/regle.sialors masque=vrai lignes=120
echo "Une pièce jointe destinée à un client"
echo "Sans capacité"
./bin/sialors --trace evaluer exemples/diffusion/regle.sialors message.externe=vrai message.fichiers=1
echo "Avec la capacité de relecture"
./bin/sialors --trace --autoriser diffusion_externe evaluer exemples/diffusion/regle.sialors message.externe=vrai message.fichiers=1
echo "Cadence sans durée connue"
./bin/sialors --trace evaluer exemples/rendement/regle.sialors lot.pieces=44 lot.heures=0
echo
echo "Deux interventions, une garantie et 5 € de frais"
atelier=projets/reparation
./bin/sialors --module "$atelier/atelier.sialors" tester "$atelier/devis.sialors"
echo "Comparer les deux règles qui utilisent le module atelier"
./bin/sialors --module "$atelier/atelier.sialors" comparer "$atelier/devis.sialors" "$atelier/suivi.sialors" "$atelier/lot.csv"
echo
echo "La même règle pour deux capacités de salle"
for places in 12 14; do
  printf '13 personnes et %s places… ' "$places"
  ./bin/sialors evaluer exemples/reservation/regle.sialors invités=13 "capacité=$places"
done
for cas in ia donnees boutique devops apprendre devis assistant reservation; do
 printf '\n%s\n' "$cas"
 ./bin/sialors tester "exemples/$cas/regle.sialors"
done
printf '\nAppuyez sur Entrée pour quitter. '
read -r fin || true
