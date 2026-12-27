package programme

import (
	_ "embed"
	"fmt"
	"math"
	"slices"
	"strconv"
	"strings"
)

// Seule la représentation typée après liaison peut atteindre cette cible.
// Aucun identifiant du projet, même valable en SiAlors, ne devient un nom C.
//
//go:embed cible/socle.h
var socleC string

const MaxSourceC = 2 << 20
const limiteInstructionsC = 8192

type emissionC struct {
	strings.Builder
	f *fonction
}

func (c *emissionC) ecrire(format string, v ...any) {
	fmt.Fprintf(&c.Builder, format+"\n", v...)
}

// Trois chiffres octaux par octet hors de l'ASCII simple. Évite aussi les
// trigrammes C11, l'extension d'un échappement et les continuations de ligne.
func citerC(s string) string {
	var b strings.Builder
	b.WriteByte('"')
	for j := 0; j < len(s); j++ {
		x := s[j]
		if x >= ' ' && x < 127 && x != '"' && x != '\\' && x != '?' {
			b.WriteByte(x)
			continue
		}
		b.WriteByte('\\')
		b.WriteByte('0' + (x >> 6))
		b.WriteByte('0' + (x>>3)&7)
		b.WriteByte('0' + x&7)
	}
	b.WriteByte('"')
	return b.String()
}

func typeC(t string) string {
	switch t {
	case "entier":
		return "Entier"
	case "décimal":
		return "Decimal"
	case "booléen":
		return "Booleen"
	case "texte":
		return "Texte"
	}
	return ""
}

func typeCalcul(t string) bool {
	return typeC(t) != "" || est(t, "liste") && typeC(parts(t)[0]) != ""
}

func enteteC(id int, f *fonction) string {
	var b strings.Builder
	fmt.Fprintf(&b, "static V f%d(unsigned base, unsigned profondeur", id)
	for k := range f.params {
		fmt.Fprintf(&b, ", V x%d", k)
	}
	return b.String() + ")"
}

// SourceC produit uniquement du texte. Le serveur de langage, le navigateur et
// l'émetteur ne lancent jamais de compilateur ni d'application de l'utilisateur.
func (p *Programme) SourceC() (string, error) {
	if p == nil || p.Service != nil || p.main < 0 || len(p.Droits) != 0 || len(p.regles) != 0 || len(p.appelsRegles) != 0 {
		return "", fmt.Errorf("cible native réservée aux calculs sans droits, service ni règle liée. Utilisez la compilation SIA2")
	}
	largeur, total := 1, 0
	if len(p.fonctions) > 128 {
		return "", fmt.Errorf("cible native limitée à 128 fonctions et tests")
	}
	for _, f := range p.fonctions {
		total += len(f.code)
		if total > limiteInstructionsC || len(f.types) > 2048 || len(f.params) > 32 {
			return "", &Diagnostic{f.debut, "cible native limitée à 8 192 instructions, 2 048 registres et 32 paramètres par fonction"}
		}
		if f.gen || f.sortie != "" && !typeCalcul(f.sortie) {
			return "", &Diagnostic{f.debut, "type de fonction hors de la cible native. Utilisez la compilation SIA2"}
		}
		for _, t := range f.types {
			if !typeCalcul(t) {
				return "", &Diagnostic{f.debut, "type « " + t + " » hors de la cible native. Utilisez la compilation SIA2"}
			}
		}
		largeur = max(largeur, len(f.types))
	}
	var c emissionC
	c.WriteString(socleC)
	c.ecrire("\nstatic V pile[64*%d];", largeur)
	for id, f := range p.fonctions {
		if !slices.Contains(p.tests, id) {
			c.ecrire("%s;", enteteC(id, f))
		}
	}
	for id, f := range p.fonctions {
		// Contrôler le périmètre des tests même si le binaire n'en conserve
		// pas la source. Ils s'exécutent avec SIA2 à la construction.
		if slices.Contains(p.tests, id) {
			if err := new(emissionC).fonction(id, f); err != nil {
				return "", err
			}
			continue
		}
		if err := c.fonction(id, f); err != nil {
			return "", err
		}
	}
	c.ecrire(`int main(int argc, char **argv) {
    if (!parametres(argc,argv)) {
        fputs("SiAlors · options attendues : [--json] [--budget 1..10000000]\n",stderr);
        return 2;
    }
    f%d(0,0);
    free(zone);
    return terminer();
}`, p.main)
	if c.Len() > MaxSourceC {
		return "", fmt.Errorf("source C supérieure à 2 Mio")
	}
	if _, err := p.Tester(); err != nil {
		return "", err
	}
	return c.String(), nil
}

func (c *emissionC) fonction(id int, f *fonction) error {
	c.f = f
	c.ecrire("\n%s {", enteteC(id, f))
	c.ecrire("    const char *unite=%s, *nom=%s;", citerC(f.debut.Fichier), citerC(f.nom))
	c.ecrire("    fichier=unite; fonction=nom; ligne=%d;", f.debut.Ligne)
	c.ecrire("    entrer(base,%d,profondeur);", len(f.types))
	c.ecrire("    V *r=pile+base;")
	c.ecrire("    memset(r,0,%d*sizeof *r);", len(f.types))
	for k := range f.params {
		c.ecrire("    r[%d]=x%d;", k, k)
	}
	sauts := map[int]bool{}
	for _, i := range f.code {
		switch i.pas {
		case vmVrai, vmFaux, vmSaut, vmSuivant:
			sauts[i.b] = true
		}
	}
	for pc, i := range f.code {
		if sauts[pc] {
			c.ecrire("L%d:", pc)
		}
		c.ecrire("    ligne=%d; facturer(1);", i.n)
		if !c.instruction(pc, i) {
			detail := i.op
			if i.pas == vmOutil || i.pas == vmAcces {
				detail = i.k.s
			}
			return &Diagnostic{position{f.debut.Fichier, i.n, 1}, "opération « " + detail + " » hors de la cible native. Utilisez la compilation SIA2"}
		}
		if c.Len() > MaxSourceC {
			return fmt.Errorf("source C supérieure à 2 Mio")
		}
	}
	if sauts[len(f.code)] {
		c.ecrire("L%d:", len(f.code))
	}
	c.ecrire("    return nombre(0);\n}")
	return nil
}

func (c *emissionC) calcul(i instruction) bool {
	a, b := "r["+strconv.Itoa(i.a)+"].n", "r["+strconv.Itoa(i.b)+"].n"
	decimaux := c.f.types[i.a] == "décimal" && c.f.types[i.b] == "décimal"
	switch i.k.s {
	case "+", "-", "*":
		if i.k.s == "*" && decimaux {
			c.ecrire("    r[%d]=diviser((large)%s*%s,1000000,precision);", i.d, a, b)
		} else {
			c.ecrire("    r[%d]=borne((large)%s %s %s);", i.d, a, i.k.s, b)
		}
	case "/":
		refus := "precision"
		if c.f.types[i.d] == "entier" {
			refus = "inexact"
		}
		if decimaux {
			a = "(large)1000000*" + a
		}
		c.ecrire("    r[%d]=diviser(%s,%s,%s);", i.d, a, b, refus)
	case "%":
		c.ecrire("    r[%d]=reste(%s,%s);", i.d, a, b)
	default:
		return false
	}
	return true
}

func (c *emissionC) instruction(pc int, i instruction) bool {
	f := c.f
	put := c.ecrire
	switch i.pas {
	case vmVide:
	case vmConst:
		if f.types[i.d] == "texte" {
			put("    r[%d]=chaine(%s,%d);", i.d, citerC(i.k.s), len(i.k.s))
		} else if i.k.n == math.MinInt64 {
			put("    r[%d]=nombre(INT64_MIN);", i.d)
		} else {
			put("    r[%d]=nombre(%dLL);", i.d, i.k.n)
		}
	case vmCopie:
		put("    r[%d]=r[%d];", i.d, i.a)
	case vmRetour:
		put("    return r[%d];", i.a)
	case vmSaut:
		put("    goto L%d;", i.b)
	case vmVrai:
		put("    if (r[%d].n) goto L%d;", i.a, i.b)
	case vmFaux:
		put("    if (!r[%d].n) goto L%d;", i.a, i.b)
	case vmNon:
		put("    r[%d]=nombre(!r[%d].n);", i.d, i.a)
	case vmMoins:
		put("    r[%d]=opposer(r[%d].n);", i.d, i.a)
	case vmCalcul:
		return c.calcul(i)
	case vmConcat:
		put("    r[%d]=joindre(r[%d],r[%d]);", i.d, i.a, i.b)
	case vmEgal, vmDifferent, vmInferieur, vmSuperieur, vmPetitEgal, vmGrandEgal:
		op := []string{"==", "!=", "<", ">", "<=", ">="}[i.pas-vmEgal]
		if f.types[i.a] == "texte" {
			put("    r[%d]=nombre(comparer(r[%d],r[%d]) %s 0);", i.d, i.a, i.b, op)
		} else {
			put("    r[%d]=nombre(r[%d].n %s r[%d].n);", i.d, i.a, op, i.b)
		}
	case vmPlage:
		put("    r[%d]=intervalle(r[%d].n,r[%d].n,1);", i.d, i.args[0], i.args[1])
	case vmListe:
		if !est(f.types[i.d], "liste") {
			return false
		}
		put("    r[%d]=liste(%d);", i.d, len(i.args))
		for j, a := range i.args {
			put("    r[%d].liste[%d]=r[%d];", i.d, j, a)
		}
	case vmIndice:
		put("    r[%d]=element(r[%d],r[%d].n);", i.d, i.a, i.b)
	case vmLongueur:
		put("    r[%d]=nombre((int64_t)r[%d].longueur);", i.d, i.args[0])
	case vmSuivant:
		j := i.args[0]
		// La machine réserve une zone de registres numériques seulement si
		// son parcours compact peut entrer tout entier dans le budget.
		if i.iteration != nil && len(i.iteration.boucle) > 0 && i.k.n == 0 && i.iteration.tranches == nil {
			put("    if (!r[%d].n && r[%d].longueur*%d<=budget-operations) espace_entiers(%d);", j, i.a, i.b-pc, len(f.types))
		}
		put("    if ((uint64_t)r[%d].n>=r[%d].longueur) goto L%d;", j, i.a, i.b)
		put("    r[%d]=element(r[%d],r[%d].n++);", i.d, i.a, j)
	case vmAppel:
		fmt.Fprintf(&c.Builder, "    r[%d]=f%d(base+%d,profondeur+1", i.d, i.a, len(f.types))
		for _, x := range i.args {
			fmt.Fprintf(&c.Builder, ",r[%d]", x)
		}
		put("); fichier=unite; fonction=nom;")
	case vmAfficher:
		if typeC(f.types[i.a]) == "" {
			return false
		}
		put("    afficher(r[%d],%s);", i.a, typeC(f.types[i.a]))
	case vmVerifier:
		s := i.k.s
		if s == "" {
			s = "vérification échouée"
		}
		put("    if (!r[%d].n) diagnostic(%s,%d);", i.a, citerC(s), len(s))
	case vmOutil:
		switch i.k.s {
		case "quotient":
			put("    r[%d]=diviser(r[%d].n,r[%d].n,NULL);", i.d, i.args[0], i.args[1])
		case "texte":
			t := typeC(f.types[i.args[0]])
			if t == "" {
				return false
			}
			put("    r[%d]=convertir(r[%d],%s);", i.d, i.args[0], t)
		case "intervalle":
			put("    r[%d]=intervalle(r[%d].n,r[%d].n,0);", i.d, i.args[0], i.args[1])
		case "taille":
			if f.types[i.args[0]] != "texte" {
				return false
			}
			put("    r[%d]=caracteres(r[%d]);", i.d, i.args[0])
		default:
			return false
		}
	default:
		return false
	}
	return true
}
