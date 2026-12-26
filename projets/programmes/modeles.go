package programmes

import "embed"

//go:embed demarrage/principal.sialors trajet/principal.sialors calendrier/principal.sialors devis/*.sialors devis/commandes.csv
var Modele embed.FS
