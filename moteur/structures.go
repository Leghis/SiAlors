package moteur

import "strings"

// Un type composé est résolu en champs scalaires ou listes au moment
// de la compilation. Le nombre de feuilles est contrôlé avant expansion.
type schemas map[string][]champ

func structures(ls []*ligne) (schemas, []*ligne, error) {
	var types schemas
	for len(ls) > 0 && ls[0].prend("structure") {
		debut := ls[0]
		ls = ls[1:]
		nom, err := debut.ident()
		if err != nil {
			return nil, nil, err
		}
		switch nom {
		case "texte", "entier", "décimal", "durée", "date", "booléen", "choix", "liste":
			return nil, nil, debut.erreur("type réservé « %s »", nom)
		}
		if err = debut.termine(); err != nil {
			return nil, nil, err
		}
		if types == nil {
			types = make(schemas)
		}
		if types[nom] != nil || len(types) >= 16 {
			return nil, nil, debut.erreur("structure répétée ou limite de 16 structures")
		}
		var champs []champ
		vus := map[string]bool{}
		for len(ls) > 0 && ls[0].prend("champ") {
			l := ls[0]
			ls = ls[1:]
			n, e := l.ident()
			if e != nil {
				return nil, nil, e
			}
			if vus[n] {
				return nil, nil, l.erreur("champ « %s » répété", n)
			}
			vus[n] = true
			if e = l.exige(":"); e != nil {
				return nil, nil, e
			}
			if sous := types[l.voir()]; sous != nil {
				l.pos++
				if len(sous)+len(champs) > maxEntrees {
					return nil, nil, l.erreur("plus de 32 champs dépliés")
				}
				for _, c := range sous {
					if strings.Count(c.nom, ".") >= 3 {
						return nil, nil, l.erreur("plus de quatre niveaux de structure")
					}
					champs = append(champs, champ{n + "." + c.nom, c.dom})
				}
			} else {
				d, e := l.typeValeur()
				if e != nil {
					return nil, nil, e
				}
				if len(champs) >= maxEntrees {
					return nil, nil, l.erreur("plus de 32 champs dépliés")
				}
				champs = append(champs, champ{n, d})
			}
			if e = l.termine(); e != nil {
				return nil, nil, e
			}
		}
		if len(champs) == 0 || len(ls) == 0 || !ls[0].prend("fin") {
			return nil, nil, debut.erreur("structure « %s » vide ou incomplète", nom)
		}
		if err = ls[0].termine(); err != nil {
			return nil, nil, err
		}
		ls = ls[1:]
		types[nom] = champs
	}
	return types, ls, nil
}

func (l *ligne) chemin() (string, error) {
	nom, err := l.ident()
	if err != nil {
		return "", err
	}
	for i := 0; l.prend("."); i++ {
		if i >= 4 {
			return "", l.erreur("chemin de champ trop profond")
		}
		n, err := l.ident()
		if err != nil {
			return "", err
		}
		nom += "." + n
	}
	return nom, nil
}
func (p *Programme) entree(t table, n string, d domaine) {
	if d.typeNom == "liste" {
		p.calculs = true
		p.cout += maxListe
	}
	t[n] = symbole{len(p.champs), d}
	p.champs = append(p.champs, champ{n, d})
}
func (p *Programme) racine(n string) bool {
	for _, c := range p.champs {
		if len(c.nom) > len(n) && c.nom[len(n)] == '.' && strings.HasPrefix(c.nom, n) {
			return true
		}
	}
	return false
}
