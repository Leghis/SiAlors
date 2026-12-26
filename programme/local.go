package programme

// TexteLocalCourt prouve que la fonction liée est un traitement borné de
// texte, sans branche arrière, autre appel, accès hôte ni effet. Seule une
// première tentative réussie peut être enregistrée avec le dépôt.
func (p *Programme) TexteLocalCourt(nom string) bool {
	j, ok := p.index[nom]
	if !ok {
		return false
	}
	f := p.fonctions[j]
	if f.prive || f.gen || len(f.params) != 1 || f.params[0].t != "texte" || f.sortie != "texte" && f.sortie != "booléen" || len(f.code) > 32 {
		return false
	}
	for _, t := range f.types {
		if t != "texte" && t != "booléen" && t != "entier" {
			return false
		}
	}
	copies, conversions := 0, 0
	for pc, i := range f.code {
		switch i.pas {
		case vmConst, vmVide, vmCopie, vmRetour, vmNon, vmContient, vmDebutDans, vmInitiale, vmGroupe, vmEgal, vmDifferent, vmInferieur, vmSuperieur, vmPetitEgal, vmGrandEgal:
		case vmVrai, vmFaux, vmSaut:
			if i.b <= pc {
				return false
			}
		case vmConcat:
			copies++
		case vmOutil:
			switch i.k.s {
			case "textes.majuscules", "textes.minuscules":
				conversions++
			case "taille", "texte":
			default:
				return false
			}
		default:
			return false
		}
	}
	return copies <= 3 && conversions <= 1
}

// RestitueTexte ne retient que le retour immédiat du paramètre public.
// L’appelant doit encore valider la taille, l’encodage et l’annulation.
func (p *Programme) RestitueTexte(nom string) bool {
	j, ok := p.index[nom]
	if !ok {
		return false
	}
	f := p.fonctions[j]
	return !f.prive && !f.gen && len(f.params) == 1 && f.params[0].t == "texte" && f.sortie == "texte" && len(f.code) == 1 && f.code[0].pas == vmRetour && f.code[0].a == 0
}
