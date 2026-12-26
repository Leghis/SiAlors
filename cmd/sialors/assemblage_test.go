package main

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestLocaliserCapsule(t *testing.T) {
	motif := []byte("abcdefghijklmnopqrstuvwxyz0123456789-zone-verifiee")
	for _, pos := range []int{0, 1, 512<<10 - 1, 512 << 10, 512<<10 + 1, 2 << 20} {
		b := append(make([]byte, pos), motif...)
		var sortie bytes.Buffer
		if err := copierCapsule(&sortie, bytes.NewReader(b), int64(len(b)), string(motif), motif); err != nil || !bytes.Equal(sortie.Bytes(), b) {
			t.Fatal(pos, err)
		}
		b[len(b)-1] ^= 1
		if err := copierCapsule(&sortie, bytes.NewReader(b), int64(len(b)), string(motif), motif); err == nil {
			t.Fatal("préfixe seul accepté")
		}
		if err := copierCapsule(&sortie, bytes.NewReader(b[:len(b)-1]), int64(len(b)), string(motif), motif); err == nil {
			t.Fatal("lecture tronquée acceptée")
		}
	}
}

func TestAssemblerSansModifierSource(t *testing.T) {
	for _, longueur := range []int{5, len(capsule), len(capsule)*2 + 1} {
		debut := strings.Repeat("a", longueur)
		d := t.TempDir()
		entree := filepath.Join(d, "source")
		cible := filepath.Join(d, "application")
		modele := []byte(debut + capsule + "après")
		if err := os.WriteFile(entree, modele, 0700); err != nil {
			t.Fatal(err)
		}
		donnees := bytes.Repeat([]byte("Z"), len(capsule))
		if e := assembler(entree, cible, donnees); e != nil {
			t.Fatal(e)
		}

		lire := func(n string) []byte {
			b, e := os.ReadFile(n)
			if e != nil {
				t.Fatal(e)
			}
			return b
		}
		if !bytes.Equal(lire(entree), modele) || string(lire(cible)) != debut+string(donnees)+"après" {
			t.Fatal("mauvaise zone écrite")
		}
		if st, e := os.Stat(cible); e != nil || st.Mode().Perm()&0077 != 0 {
			t.Fatal(st, e)
		}
		if e := assembler(entree, cible, donnees); e == nil {
			t.Fatal("écrasement")
		}
		if e := os.Remove(cible); e != nil {
			t.Fatal(e)
		}
		if e := os.Symlink(entree, cible); e != nil {
			t.Fatal(e)
		}
		if e := assembler(entree, cible, donnees); e == nil || !bytes.Equal(lire(entree), modele) {
			t.Fatal("écriture via un lien")
		}
	}
}
