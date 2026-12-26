package moteur

import (
	"fmt"
	"reflect"
	"strings"
	"testing"
)

func TestLotsRC8(t *testing.T) {
	for _, cas := range []struct {
		nom, entete, avant, apres string
		valeurs                   []string
	}{
		{"colisage", "pieces,capacite", ">= 4", ">= 9", []string{"0,9", "-5,3", "9,0", "10,3", "56,7", "27,3", "9223372036854775807,4", "999999999999999999,2", "10000000000000,1001", "3,4,5", "-9223372036854775808,-1"}},
		{"qualite", "controlees,defauts", "* 2", "* 5", []string{"0,0", "100,2", "100,5", "5,6", "200000000000000000,10"}},
		{"tri", "message,urgent", ", 80)", ", 60)", []string{"facture,vrai", "livraison reçu,faux", "  colis  ,vrai", "\"colis, reçu\",faux", "a\xff,vrai", "a\x00,faux", "a\r,faux", "prix,vrai,non", "facture,vrai\nD-00000,avis,vrai"}},
	} {
		src := exempleFlux(t, cas.nom)
		a, e := Compiler(src)
		if e != nil {
			t.Fatal(e)
		}
		b, e := Compiler(strings.Replace(src, cas.avant, cas.apres, 1))
		if e != nil {
			t.Fatal(e)
		}
		var prefix strings.Builder
		fmt.Fprintf(&prefix, "id,%s\n", cas.entete)
		for i := range 4600 {
			fmt.Fprintf(&prefix, "D-%05d,%s\n", i, cas.valeurs[3%len(cas.valeurs)])
		}
		for _, fin := range cas.valeurs {
			s := prefix.String() + "D-04600," + fin
			r, e := a.Comparer(b, s)
			ref, d := a.Comparer(b, "\ufeff"+s)
			if fmt.Sprint(e) != fmt.Sprint(d) || !reflect.DeepEqual(r, ref) {
				t.Fatalf("%s %q %v / %v", cas.nom, fin, e, d)
			}
		}
	}
}
