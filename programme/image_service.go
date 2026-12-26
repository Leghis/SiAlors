package programme

import (
	"net"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

func (l *liaison) route(f *fonction, role string, w []string) {
	l.exigeImage(!f.gen && len(f.params) <= 1 && len(w) == 3 && w[0] == "@route" && (w[1] == "GET" || MethodeEcriture(w[1])))
	a := &Action{Nom: f.nom, Role: role, Methode: w[1], Chemin: l.lit(w[2]), Sortie: f.sortie}
	if a.Ecriture() && role == "public" {
		l.err("une écriture exige un rôle authentifié")
	}
	if len(f.params) == 1 {
		a.Entree = f.params[0].t
		a.Champs = l.p.Champs(a.Entree)
		if len(a.Champs) == 0 {
			l.err("une structure d’entrée publique est attendue")
		}
	}
	l.service().Actions[f.nom] = a
}
func (l *liaison) uri(t string) string {
	u := l.lit(t)
	l.exigeImage(len(u) <= 140 && cheminSimple.MatchString(u) && !strings.HasPrefix(u, "/_"))
	return u
}
func (l *liaison) entier(t string, lo, hi int) int {
	v, e := strconv.Atoi(t)
	l.exigeImage(e == nil && v >= lo && v <= hi)
	return v
}

var deviseImage = regexp.MustCompile("^[A-Z]{3}$")

func (l *liaison) ressourceImage(v []string, ls *[]pasImage) {
	s := l.service()
	n := v[1]
	k := v[0]
	l.exigeImage(!Natif(n) && !l.imports[n] && s.Tables[n] == nil && s.Files[n] == nil)
	var table *Table
	var file *File
	var ecran *Ecran
	switch k {
	case "Hr":
		l.exigeImage(s.Nom == "" && len(v) == 2)
		s.Nom = n
	case "He":
		l.exigeImage(len(v) == 3)
		ecran = &Ecran{Nom: n, Chemin: l.uri(v[2]), Libelles: map[string]string{}, Monnaies: map[string]string{}}
	case "Hb":
		l.exigeImage(len(v) == 4 && (v[3] == "publique" || v[3] == "privée"))
		t := l.typeLie(v[2], 0)
		table = &Table{Nom: n, Type: t, Privee: v[3] == "privée", Champs: l.p.Champs(t)}
		l.exigeImage(len(table.Champs) > 0)
		s.Tables[n] = table
	case "Hq":
		l.exigeImage(len(v) == 3)
		file = &File{Nom: n, Type: l.typeLie(v[2], 0), Taches: 1, Essais: 3, Limite: 10000, Incidents: "incidents"}
		s.Files[n] = file
	}
	for i := 0; len(*ls) > 0; i++ {
		z := (*ls)[0]
		*ls = (*ls)[1:]
		l.placer(z.Ligne)
		u := z.Operandes
		if i == 0 {
			if k == "He" {
				l.exigeImage(u[0] == "@titre")
			}
			if k == "Hb" {
				l.exigeImage(u[0] == "@clé")
			}
			if k == "Hq" {
				l.exigeImage(u[0] == "@durable")
			}
		}
		a := len(u)
		if u[0] == "}" {
			l.exigeImage(a == 1)
			if ecran != nil {
				s.Ecrans = append(s.Ecrans, *ecran)
			}
			return
		}
		switch k {
		case "He":
			switch u[0] {
			case "@titre":
				l.exigeImage(i == 0 && a == 2)
				ecran.Titre = l.lit(u[1])
			case "@monnaie":
				l.exigeImage(a == 3)
				d := l.lit(u[2])
				l.exigeImage(deviseImage.MatchString(d))
				ecran.Monnaies[l.id(u[1])] = d
			case "@libellé":
				l.exigeImage(a == 3)
				ecran.Libelles[l.id(u[1])] = l.lit(u[2])
			case "@tableau", "@formulaire", "@graphique", "@bouton":
				l.exigeImage(a == 3 && u[0] != "@graphique" || a == 4 && u[0] == "@graphique")
				item := Vue{Genre: u[0][1:], Libelle: l.lit(u[1]), Action: l.id(u[2])}
				if a == 4 {
					item.Champ = l.id(u[3])
				}
				ecran.Vues = append(ecran.Vues, item)
			default:
				l.err("composant d’écran invalide")
			}
		case "Hb":
			switch u[0] {
			case "@clé":
				l.exigeImage(a == 2 && i == 0)
				table.Cle = l.id(u[1])
			case "@index":
				l.exigeImage(len(table.Initial) == 0 && (a == 2 || a == 6 && u[2] == "vers" && u[4] == "avec"))
				champ := l.id(u[1])
				table.Index = append(table.Index, champ)
				if a == 6 {
					table.Relations = append(table.Relations, Relation{champ, l.id(u[3]), l.id(u[5])})
				}
			case "@initial":
				l.exigeImage(!table.Privee && a == 1+len(table.Champs))
				row := map[string]any{}
				for j, c := range table.Champs {
					t := u[j+1]
					switch c.Type {
					case "date", "durée":
						s, err := TempsCanonique(c.Type, l.lit(t))
						if err != nil {
							l.err("%s", err)
						}
						row[c.Nom] = s
					case "texte":
						row[c.Nom] = l.lit(t)
					case "décimal":
						valeur, er := NombreDecimal(t)
						if er != nil {
							l.err("valeur initiale décimale invalide")
						}
						row[c.Nom] = valeur

					case "entier":
						row[c.Nom] = int64(l.entier(t, 0, 2147483647))
					case "booléen":
						l.exigeImage(t == "vrai" || t == "faux")
						row[c.Nom] = t == "vrai"
					default:
						l.err("type de colonne interdit")
					}
				}
				table.Initial = append(table.Initial, row)
			default:
				l.err("directive de table inconnue")
			}
		case "Hq":
			if i == 0 {
				l.exigeImage(a == 1)
				continue
			}
			l.exigeImage(a == 2 || u[0] == "@livrer" && a == 3 && u[2] == "dédupliquer")
			switch u[0] {
			case "@messages":
				file.Limite = l.entier(u[1], 1, 100000)
			case "@taches":
				file.Taches = l.entier(u[1], 1, 8)
			case "@essais":
				file.Essais = l.entier(u[1], 0, 10)
			case "@ordre":
				file.Ordre = l.id(u[1])
			case "@incidents":
				file.Incidents = l.id(u[1])
			case "@livrer":
				file.Cible = l.lit(u[1])
				l.exigeImage(Destination(file.Cible) && strings.HasPrefix(file.Cible, "https://"))
				file.Dedoublonne = a == 3
			case "@consommateur":
				file.Fonction = l.id(u[1])
			default:
				l.err("directive de file inconnue")
			}
		case "Hr":
			switch u[0] {
			case "@base":
				l.exigeImage(a == 3 && s.Base == "" && (u[1] == "postgres" || u[1] == "sqlite"))
				s.Pilote = u[1]
				s.Base = l.lit(u[2])
				l.exigeImage(NomLocal(s.Base) && (s.Pilote != "sqlite" || strings.HasSuffix(s.Base, ".db")))
			case "@connexions":
				l.exigeImage(a == 2)
				s.Limite = l.entier(u[1], 1, 256)
			case "@minuterie":
				l.exigeImage(a == 3)
				s.Minuteries = append(s.Minuteries, Minuterie{l.entier(u[1], 1, 86400), l.id(u[2])})
			case "@écouter":
				l.exigeImage(a >= 3)
				ec := Ecoute{Protocole: u[1]}
				if ec.Protocole == "websocket" {
					ec.Adresse = l.uri(u[2])
				} else {
					ec.Adresse = l.lit(u[2])
					h, port, e := net.SplitHostPort(ec.Adresse)
					l.exigeImage(e == nil && h == "127.0.0.1")
					l.entier(port, 1, 65535)
				}
				if ec.Protocole == "http" || ec.Protocole == "https" {
					l.exigeImage(a == 3)
				} else {
					l.exigeImage(a == 5 && slices.Contains([]string{"tls", "tcp", "udp", "websocket"}, ec.Protocole) && (u[3] == "vers" || u[3] == "appeler"))
					ec.File = u[3] == "vers"
					ec.Cible = l.id(u[4])
				}
				s.Ecoutes = append(s.Ecoutes, ec)
			default:
				l.err("directive de service inconnue")
			}
		}
	}
	l.err("ressource non terminée")
}
