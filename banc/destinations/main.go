// Le transport des fichiers et des résultats, la compilation et la
// comparaison des décisions sont hors du chronomètre.
package main

import (
	"encoding/csv"
	"encoding/json"
	"io"
	"os"
	"runtime"
	"sialors/compilateur"
	"sialors/programme"
	"strconv"
	"strings"
	"time"
)

func verifier[T any](x T, e error) T {
	if e != nil {
		panic(e)
	}
	return x
}

type envoi struct {
	code, ville string
	masse       int64
}

func lire(s string) []envoi {
	r := csv.NewReader(strings.NewReader(s))
	r.ReuseRecord = true
	if strings.Join(verifier(r.Read()), ",") != "code,ville,grammes" {
		panic("entête")
	}
	lot := make([]envoi, 0, strings.Count(s, "\n"))
	for {
		l, e := r.Read()
		if e == io.EOF {
			return lot
		}
		if e != nil {
			panic(e)
		}
		lot = append(lot, envoi{l[0], l[1], verifier(strconv.ParseInt(l[2], 10, 64))})
	}
}
func trier(s string) string {
	lot := lire(s)
	index := make(map[string]envoi, len(lot))
	groupes := make(map[string][]string, 8)
	totaux := make(map[string]int64, 8)
	for _, c := range lot {
		if _, existe := index[c.code]; existe {
			return "doublon"
		}
		index[c.code] = c
		groupes[c.ville] = append(groupes[c.ville], c.code)
		totaux[c.ville] += c.masse
	}
	var b strings.Builder
	b.Grow(len(s))
	for _, ville := range []string{"Lyon", "Québec", "Liège", "Dakar", "Brest", "Sion", "Évry", ""} {
		g := groupes[ville]
		b.WriteString(ville + "|" + strconv.Itoa(len(g)) + "|" + strconv.FormatInt(totaux[ville], 10) + "\n")
		for _, cle := range g {
			c, ok := index[cle]
			if !ok {
				panic("référence absente")
			}
			b.WriteString(c.code)
			if c.masse <= 0 || c.masse > 2000 || ville == "" {
				b.WriteString("|vérifier\n")
			} else {
				b.WriteString("|conserver\n")
			}
		}
	}
	return b.String()
}

type prix struct {
	Valeur int `json:"port.Centimes"`
}
type offre struct {
	Tarif     *prix           `json:",omitempty"`
	Refus     string          `json:",omitempty"`
	AVerifier json.RawMessage `json:",omitempty"`
}

func tarifer(s string) string {
	lot := lire(s)
	offres := make([]offre, len(lot))
	for i, c := range lot {
		switch {
		case c.masse <= 0:
			offres[i].AVerifier = json.RawMessage("null")
		case c.masse > 2000:
			offres[i].Refus = "Plus de 2 kg"
		case c.masse <= 500:
			offres[i].Tarif = &prix{290}
		default:
			offres[i].Tarif = &prix{490}
		}
	}
	document := verifier(json.Marshal(offres))
	var retour []offre
	d := json.NewDecoder(strings.NewReader(string(document)))
	d.DisallowUnknownFields()
	if e := d.Decode(&retour); e != nil {
		panic(e)
	}
	for _, v := range retour {
		n := 0
		if v.Tarif != nil {
			n++
		}
		if v.Refus != "" {
			n++
		}
		if string(v.AVerifier) == "null" {
			n++
		}
		if n != 1 {
			panic("offre invalide")
		}
	}
	return string(verifier(json.Marshal(retour))) + "\n"
}

func preparer(nom, mode string) func(string) string {
	if mode == "Go" {
		if nom == "tarifs" {
			return tarifer
		}
		return trier
	}
	src := string(verifier(os.ReadFile(nom + ".sialors")))
	c := verifier(programme.Lier(programme.Image{Corps: compilateur.Amorce2()}))
	img, q, e := c.TraduireProjet(src, func(n string) (string, error) {
		if n != "port" {
			panic("module inattendu")
		}
		v, err := os.ReadFile("port.sialors")
		return string(v), err
	})
	if e != nil {
		panic(e)
	}
	p := verifier(programme.Lier(img))
	if mode == "Reference" {
		p = verifier(programme.Reference(src, q.Modules))
	}
	return func(s string) string {
		r, e := p.Executer(programme.Options{Acces: func(d, v string) (string, error) {
			if d != "lecture:colis.csv" || v != "" {
				panic("accès inattendu")
			}
			return s, nil
		}})
		if e != nil {
			if strings.Contains(e.Error(), "clé répétée dans series.indexer") {
				return "doublon"
			}
			panic(e)
		}
		return r.Sortie
	}
}
func main() {
	runtime.GOMAXPROCS(1)
	calcul := preparer(os.Args[1], os.Args[2])
	var lots []string
	if e := json.NewDecoder(os.Stdin).Decode(&lots); e != nil {
		panic(e)
	}
	out := json.NewEncoder(os.Stdout)
	for _, s := range lots {
		t := time.Now()
		resultat := calcul(s)
		ns := time.Since(t).Nanoseconds()
		if e := out.Encode([]any{ns, resultat}); e != nil {
			panic(e)
		}
	}
}
