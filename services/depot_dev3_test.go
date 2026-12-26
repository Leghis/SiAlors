package services

import (
	"context"
	"errors"
	"fmt"
	"testing"
)

// Un reliquat de neuf demandes donne deux instructions SQL. La première
// ne peut engager huit messages si la capacité de neuf manque.
func TestLotCourtCapacite(t *testing.T) {
	ctx := context.Background()
	p := compiler(t, exemple(t, "messagerie"))
	b, err := Ouvrir(ctx, p, t.TempDir(), "")
	if err != nil {
		t.Fatal(err)
	}
	defer b.Fermer()
	q := p.Service.Files["messages"]
	q.Limite = 8
	creer := func(n int) []depot {
		lot := make([]depot, n)
		for j := range lot {
			lot[j] = depot{q: q, cle: fmt.Sprintf("num-%d", j), message: "texte"}
		}
		return lot
	}
	if e := b.validerLot(ctx, creer(1)); e != nil {
		t.Fatal(e)
	}
	lots := creer(10)
	if e := b.validerLot(ctx, lots); e != nil {
		t.Fatal(e)
	}
	var attente, utilises int
	if e := b.db.QueryRow("SELECT count(*) FROM sa_messages WHERE etat='attente'").Scan(&attente); e != nil {
		t.Fatal(e)
	}
	if e := b.db.QueryRow("SELECT utilises FROM sa_capacite WHERE nom='messages'").Scan(&utilises); e != nil {
		t.Fatal(e)
	}
	if attente != 8 || utilises != 8 || lots[0].refus != nil || !errors.Is(lots[9].refus, ErrPlein) {
		t.Fatal(attente, utilises, lots)
	}
	lots = creer(10)
	lots[1].message = "différent"
	if e := b.validerLot(ctx, lots); e != nil || lots[0].refus != nil || lots[1].refus != ErrConflit || lots[9].refus != ErrPlein {
		t.Fatal(e, lots)
	}
	verifierJournal(t, b)
}
