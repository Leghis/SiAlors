package main

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"os"
	"runtime"
	"sialors/moteur"
	"sialors/programme"
	"slices"
	"strconv"
	"strings"
)

// Un témoin Go avec la même préparation et un autre qui calcule directement.
// Tous deux réservent la sortie. La table Go ne paie aucun coût de VM.
func emballage(p, k int64) int64 {
	if p <= 0 || k <= 0 {
		return -1
	}
	if p/k >= 4 {
		return 2
	}
	if p%k != 0 {
		return 1
	}
	return 0
}
func mediane(d, v int64) int64 {
	xs := [12]int64{d + 3, d + 25, d + 7, d + 26, d + 6, d + 26, d + 8, d + 22, d + 12, d + 28, d + 5, d + 23 + v}
	for _, x := range xs {
		if x < 0 || x > 1_000_000_000 {
			panic("série invalide")
		}
	}
	slices.Sort(xs[:])
	return (xs[5] + xs[6] + 1) / 2
}
func preparer(nom string) []int64 {
	if nom == "colis" {
		t := make([]int64, 130*31)
		for j := range t {
			t[j] = emballage(int64(j/31), int64(j%31))
		}
		return t
	}
	t := make([]int64, 47*21)
	for j := range t {
		t[j] = mediane(int64(j/21), int64(j%21))
	}
	return t
}

// Le format court est disponible aux trois témoins, comme dans la VM.
var nombres = func() [110]string {
	var t [110]string
	for i := range t {
		t[i] = strconv.Itoa(i-10) + "\n"
	}
	return t
}()

func direct(nom string, depart int64, table []int64) string {
	var b strings.Builder
	b.Grow(30000)
	for i := depart; i < depart+10000; i++ {
		var v int64
		if nom == "colis" {
			x, y := i*17%130, i*11%31
			if table == nil {
				v = emballage(x, y)
			} else {
				v = table[x*31+y]
			}
		} else {
			x, y := i%47, i%21
			if table == nil {
				v = mediane(x, y)
			} else {
				v = table[x*21+y]
			}
		}
		b.WriteString(nombres[v+10])
	}
	return b.String()
}

// Témoin poussé plus loin. Même remplissage par blocs et progression
// des indices que dans la VM, avec une table Go spécialisée pour ce format.
func encoder(t []int64) []uint32 {
	r := make([]uint32, len(t))
	for i, v := range t {
		var b [4]byte
		copy(b[:], nombres[v+10])
		r[i] = binary.LittleEndian.Uint32(b[:])
	}
	return r
}
func compact(nom string, depart int64, t []uint32) string {
	x, y, ax, ay, m := depart%47*21, depart%21, int64(21), int64(1), int64(21)
	if nom == "colis" {
		x, y, ax, ay, m = depart*17%130*31, depart*11%31, 17*31, 11, 31
	}
	var b strings.Builder
	b.Grow(30000)
	var buf [512*3 + 4]byte
	for reste := 10000; reste > 0; reste -= 512 {
		pos := 0
		for j := 0; j < min(reste, 512); j++ {
			code := t[x+y]
			binary.LittleEndian.PutUint32(buf[pos:], code)
			pos += 2
			if code>>16 != 0 {
				pos++
			}
			x += ax
			if x >= int64(len(t)) {
				x -= int64(len(t))
			}
			y += ay
			if y >= m {
				y -= m
			}
		}
		b.Write(buf[:pos])
	}
	return b.String()
}

type etape struct {
	Nom       string
	Mesures   map[string]*mesure
	Empreinte string
	Lignes    int `json:",omitempty"`
}

func lier(c *programme.Programme, src string) *programme.Programme {
	img, _, e := c.TraduireProjet(src, nil)
	if e != nil {
		panic(e)
	}
	return ok(programme.Lier(img))
}
func series(c *programme.Programme, nom string, variable bool) etape {
	dir := "intelligence"
	if variable {
		dir = "autonomie"
	}
	s := fichier("banc/" + dir + "/" + nom + ".sialors")
	if variable {
		debut := "programme " + nom + "\n"
		s = "utiliser textes\n" + strings.Replace(s, debut, debut+"  requiert arguments\n  soit depart = valeur(textes.entier(arguments()[0]))\n", 1)
		s = strings.Replace(s, "intervalle(0, 10000)", "intervalle(depart, depart + 10000)", 1)
	}
	chaud := lier(c, s)
	var options programme.Options
	var depart int64
	var argument string
	if variable {
		options.Acces = func(d, s string) (string, error) {
			if d != "arguments" {
				panic(d)
			}
			return argument, nil
		}
		argument = `["0"]`
	}
	exe := func(p *programme.Programme) operation { return func() any { return ok(p.Executer(options)).Sortie } }
	initial := exe(chaud)().(string)
	if len(strings.Split(initial, "\n")) != 10001 {
		panic("lot incomplet")
	}
	schema := []string{"SIA2Premier", "SIA2Suivant"}
	var table []int64
	var codes []uint32
	if variable {
		schema = append(schema, "GoDirect", "GoPremier", "GoSuivant", "GoCompactPremier", "GoCompact")
		table = preparer(nom)
		codes = encoder(table)
		if initial != natif(nom) {
			panic(nom)
		}
	}
	e := etape{Nom: nom, Mesures: map[string]*mesure{}}
	for _, k := range schema {
		e.Mesures[k] = &mesure{}
	}
	hash := sha256.New()
	for j := 0; j < tours; j++ {
		attendu := initial
		if variable {
			depart = int64(101 + j*104729)
			argument = fmt.Sprintf(`["%d"]`, depart)
			attendu = direct(nom, depart, nil)
		}
		hash.Write([]byte(attendu))
		for k := range schema {
			id := schema[(j+k)%len(schema)]
			var fn operation
			switch id {
			case "SIA2Premier":
				fn = exe(lier(c, s))
			case "SIA2Suivant":
				fn = exe(chaud)
			case "GoDirect":
				fn = func() any { return direct(nom, depart, nil) }
			case "GoPremier":
				fn = func() any { return direct(nom, depart, preparer(nom)) }
			case "GoCompact":
				fn = func() any { return compact(nom, depart, codes) }
			case "GoCompactPremier":
				fn = func() any { return compact(nom, depart, encoder(preparer(nom))) }
			case "GoSuivant":
				fn = func() any { return direct(nom, depart, table) }
			}
			runtime.GC()
			e.Mesures[id].prendre(fn)
			if puits.(string) != attendu {
				panic(fmt.Sprintf("écart %s %d %s", nom, j, id))
			}
		}
	}
	e.Empreinte = fmt.Sprintf("%x", hash.Sum(nil))
	for _, k := range schema {
		m := e.Mesures[k]
		m.finir()
		fmt.Fprint(os.Stderr, k, " ", m.P50, " ")
	}
	fmt.Fprintln(os.Stderr, nom)
	return e
}
func retouches(c *programme.Programme) etape {
	base := fichier("projets/services/achats/principal.sialors")
	doc := c.Document()
	defer doc.Oublier()
	_ = ok(doc.Valider(base))
	e := etape{Nom: "achats", Mesures: map[string]*mesure{"Go": {}, "SIA2": {}, "Edition": {}}}
	ids := []string{"Go", "SIA2", "Edition"}
	h := sha256.New()
	for i := 0; i < tours; i++ {
		s := strings.Replace(base, ":9085", ":"+strconv.Itoa(9400+i), 1)
		if s == base {
			panic("modification attendue")
		}
		h.Write([]byte(s))
		for k := range ids {
			id := ids[(i+k)%3]
			runtime.GC()
			switch id {
			case "Go":
				e.Mesures[id].prendre(func() any { return ok(ok(programme.Charger(s, nil)).Compiler()) })
			case "SIA2":
				e.Mesures[id].prendre(func() any { return lier(c, s) })
			case "Edition":
				e.Mesures[id].prendre(func() any { return ok(doc.Valider(s)) })
				e.Lignes = puits.(int)
				if e.Lignes == 0 {
					panic("réutilisation absente")
				}
			}
		}
	}
	e.Empreinte = fmt.Sprintf("%x", h.Sum(nil))
	for _, id := range ids {
		m := e.Mesures[id]
		m.finir()
		fmt.Fprint(os.Stderr, id, " ", m.P50, " ")
	}
	fmt.Fprintln(os.Stderr, "édition", e.Lignes)
	return e
}
func testerEtapes(c *programme.Programme) {
	tests := []etape{series(c, "colis", true), series(c, "previsions", true), retouches(c)}
	for _, n := range []string{"anomalies", "offres", "stable", "rythme", "seuils", "derive"} {
		tests = append(tests, series(c, n, false))
	}
	enc := json.NewEncoder(os.Stdout)
	enc.SetIndent("", "  ")
	if err := enc.Encode(map[string]any{"version": moteur.Version, "go": runtime.Version(), "cpu": runtime.GOARCH, "tours": tours, "cas": tests}); err != nil {
		panic(err)
	}
}
