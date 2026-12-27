package main

import "sialors/moteur"

func depot(x []int64) moteur.Decision {
	if x[0] == 0 {
		return decision(5, "Refuser")
	}
	if x[1] == 0 {
		return decision(6, "Enregistrer")
	}
	if x[2] == 0 {
		return decision(7, "?")
	}
	return decision(8, "")
}

func reservation(x []int64) moteur.Decision {
	if x[0] == 0 {
		return decision(7, "?")
	}
	if x[1] != x[2] {
		return decision(8, "Écarter la réponse")
	}
	if x[3] >= x[4] {
		return decision(9, "Libérer la place")
	}
	return decision(10, "")
}

func transmission(x []int64) moteur.Decision {
	if x[0] != 0 || x[1] != 0 {
		return decision(7, "")
	}
	if x[2] != 0 && (x[3] == 0 || x[4] == 0) {
		return decision(8, "?")
	}
	if x[4] == 0 {
		return decision(9, "Suspendre")
	}
	if x[2] != 0 {
		return decision(10, "Renvoyer avec la même clé")
	}
	return decision(11, "Envoyer")
}
