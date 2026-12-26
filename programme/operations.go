package programme

// Les noms textuels restent disponibles pour l'optimiseur et le débogueur.
// Une opération est choisie après les contrôles du vérificateur, jamais à
// partir d'un numéro fourni par le programme.
type operationVM uint8

const (
	vmInconnue operationVM = iota
	vmVide
	vmConst
	vmCopie
	vmChamp
	vmRetour
	vmSaut
	vmVrai
	vmFaux
	vmNon
	vmMoins
	vmCalcul
	vmPlusReel
	vmMoinsReel
	vmProduitReel
	vmDivisionReel
	vmConcat
	vmEgal
	vmDifferent
	vmInferieur
	vmSuperieur
	vmPetitEgal
	vmGrandEgal
	vmListe
	vmOption
	vmDictionnaire
	vmEnsemble
	vmAjouter
	vmModifier
	vmIndice
	vmOctet
	vmPlage
	vmSuivant
	vmAppel
	vmIndirect
	vmAfficher
	vmVerifier
	vmEffet
	vmParallele
	vmOutil
	vmAcces
	vmElement
	vmInitiale
	vmCadre
	vmLongueur
	vmContient
	vmGroupe
	vmDebutDans
	vmGrouper
)

func (f *fonction) figer() {
	for j := range f.code {
		i := &f.code[j]
		switch i.op {
		case "vide":
			i.pas = vmVide
		case "const":
			i.pas = vmConst
		case "copie":
			i.pas = vmCopie
		case "champ":
			i.pas = vmChamp
		case "retour":
			i.pas = vmRetour
		case "saut":
			i.pas = vmSaut
		case "vrai":
			i.pas = vmVrai
		case "faux":
			i.pas = vmFaux
		case "non":
			i.pas = vmNon
		case "moins":
			i.pas = vmMoins
		case "calcul":
			i.pas = vmCalcul
		case "réel+":
			i.pas = vmPlusReel
		case "réel-":
			i.pas = vmMoinsReel
		case "réel*":
			i.pas = vmProduitReel
		case "réel/":
			i.pas = vmDivisionReel
		case "+":
			i.pas = vmConcat
		case "=":
			i.pas = vmEgal
		case "!=":
			i.pas = vmDifferent
		case "<":
			i.pas = vmInferieur
		case ">":
			i.pas = vmSuperieur
		case "<=":
			i.pas = vmPetitEgal
		case ">=":
			i.pas = vmGrandEgal
		case "liste":
			i.pas = vmListe
		case "option":
			i.pas = vmOption
		case "dictionnaire":
			i.pas = vmDictionnaire
		case "ensemble":
			i.pas = vmEnsemble
		case "grouper":
			i.pas = vmGrouper
		case "ajouter":
			i.pas = vmAjouter
		case "modifier":
			i.pas = vmModifier
		case "index":
			i.pas = vmIndice
		case "octet":
			i.pas = vmOctet
		case "plage":
			i.pas = vmPlage
		case "suivant":
			i.pas = vmSuivant
		case "appel":
			i.pas = vmAppel
		case "indirect":
			i.pas = vmIndirect
		case "afficher":
			i.pas = vmAfficher
		case "vérifier":
			i.pas = vmVerifier
		case "effet":
			i.pas = vmEffet
		case "parallèle":
			i.pas = vmParallele
		case "outil":
			i.pas = vmOutil
		case "accès":
			i.pas = vmAcces
		default:
			panic("instruction de machine inconnue")
		}
		if i.pas == vmOutil {
			switch i.k.s {
			case "textes.groupe":
				i.pas = vmGroupe
			case "textes.initialeDans":
				i.pas = vmDebutDans
			case "textes.element":
				i.pas = vmElement
			case "textes.initiale":
				i.pas = vmInitiale
			case "textes.cadre":
				i.pas = vmCadre
			case "textes.contient":
				i.pas = vmContient
			case "taille":
				if est(f.types[i.args[0]], "liste") {
					i.pas = vmLongueur
				}
			}
		}
	}
	f.preparerCles()
}
