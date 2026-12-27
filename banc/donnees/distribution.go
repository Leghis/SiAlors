package main

import "sialors/moteur"

func piste(x []int64) moteur.Decision {
	if x[0] != 0 {
		return decision(5, "Attendre")
	}
	if x[1] == 0 {
		return decision(6, "")
	}
	if x[2] == 0 {
		return decision(7, "Laisser passer")
	}
	return decision(8, "Se déporter")
}

func cible(x []int64) moteur.Decision {
	if x[0] == 0 {
		return decision(6, "?")
	}
	if x[1] != 0 || x[2] == 0 {
		return decision(7, "SIA2")
	}
	if x[3] == 0 {
		return decision(8, "Source C")
	}
	return decision(9, "")
}

func restaurer(x []int64) moteur.Decision {
	if x[0] == 0 {
		return decision(6, "Conserver le poste")
	}
	if x[1] == 0 {
		return decision(7, "?")
	}
	if x[2] != x[3] {
		return decision(8, "Revoir le lot")
	}
	return decision(9, "")
}
