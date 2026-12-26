package programme

// On reconnaît un parcours complet, après typage et résolution des sauts.
// Aucun nom de fonction, y compris celui de la bibliothèque, n'est une preuve.
func (f *fonction) preparerCles() {
	if len(f.params) != 2 || len(f.code) != 10 && len(f.code) != 13 || f.code[4].iteration == nil {
		return
	}
	mode := byte('g')
	if len(f.code) == 13 {
		mode = 'i'
	}
	l := preuveLot{f: f, reg: 2}
	l.associer(mode)
	if l.terminer() {
		f.code[4].iteration.parTexte = mode
	}
}

// Projection sans effet d'un champ de type texte. Même appel et même
// mémoire logique que la boucle, y compris pour le premier doublon.
// Une clé longue, une limite proche, le pas à pas ou une annulation
// possible gardent le parcours ordinaire avant toute modification.
func (m *machine) regrouperTexte(f *fonction, pc int, r []valeur, fin int, src *objet, ligne *int) bool {
	n := len(src.seq)
	if n < 16 || n > MaxEntrees || src.plage || m.op.Observer != nil || m.op.Contexte != nil || m.profondeur >= 64 || m.colonne != nil || m.p.reference {
		return false
	}
	h := m.p.fonctions[r[1].n]
	if len(h.params) != 1 || h.sortie != "texte" || len(h.types) != 2 || len(h.code) != 2 || h.code[0].pas != vmChamp || h.code[0].a != 0 || h.code[0].d != 1 || h.code[1].pas != vmRetour || h.code[1].a != 1 {
		return false
	}
	col := h.code[0].b
	it := f.code[pc]
	index := it.iteration.parTexte == 'i'
	// Suivant, rappel (champ et retour), corps, saut. Les deux lectures
	// possibles de la clé ajoutent chacune au plus quatre opérations.
	cout := it.b - pc + len(h.code)
	extra := max(0, fin+len(h.types)-len(m.pile))
	dest := f.code[it.b-2].d
	if len(r[dest].p.seq) != 0 || (cout+8)*n > m.op.Budget-m.res.Operations || extra*32+96+360*n > 64<<20-m.res.Memoire {
		return false
	}
	for _, v := range src.seq {
		if v.p == nil || col < 0 || col >= len(v.p.seq) || len(v.p.seq[col].s) > 64 {
			return false
		}
	}
	if extra > 0 {
		m.reserve(extra * 32)
		m.pile = append(m.pile, make([]valeur, extra)...)
		r = m.pile[fin-len(r) : fin]
	}
	dst := m.mutable(&r[dest])
	dst.index = nil
	if index {
		dst.textes = make(map[string]valeur, n)
		dst.seq = make([]valeur, 0, n)
		for _, v := range src.seq {
			k := v.p.seq[col]
			surplus := len(k.s) / 16
			if _, ok := dst.textes[k.s]; ok {
				// S'arrêter sur vérifier, avant l'affectation, le saut et le suivant.
				m.facture(cout - 3 + surplus)
				verif := &f.code[it.b-3]
				*ligne = verif.n
				m.refuser(f, verif)
			}
			m.facture(cout + surplus*2)
			m.reserve(192)
			dst.seq = append(dst.seq, k)
			dst.textes[k.s] = v.partager()
		}
	} else {
		dst.textes = make(map[string]valeur)
		// Compter avant de ranger. Les clés sont énumérées à la première
		// rencontre et chaque groupe reçoit exactement sa place, même
		// lorsque presque tous les colis ont la même destination.
		for _, v := range src.seq {
			k := v.p.seq[col]
			m.facture(cout + len(k.s)/16)
			g := dst.textes[k.s].p
			if g == nil {
				m.reserve(192)
				g = m.objet(0, false)
				dst.textes[k.s] = valeur{p: g}
				dst.seq = append(dst.seq, k)
			}
			g.nombre++
		}
		m.reserve(72 * n)
		espace := make([]valeur, n)
		for _, k := range dst.seq {
			g := dst.textes[k.s].p
			g.seq, espace = espace[:0:g.nombre], espace[g.nombre:]
			g.nombre = 0
		}
		for _, v := range src.seq {
			g := dst.textes[v.p.seq[col].s].p
			g.seq = append(g.seq, v.partager())
		}
	}
	return true
}
