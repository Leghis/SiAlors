package main

import (
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"crypto/x509"
	"encoding/json"
	"encoding/pem"
	"fmt"
	"os"
	"path/filepath"
	"sialors/moteur"
	"strings"
	"testing"
)

func doit(t *testing.T, e error) {
	t.Helper()
	if e != nil {
		t.Fatal(e)
	}
}

// Signer seulement une maquette avec une nouvelle clé à chaque test.
func paquetTest(t *testing.T) (string, []byte, distribution) {
	t.Helper()
	pub, prive, e := ed25519.GenerateKey(rand.Reader)
	doit(t, e)
	bloc, e := x509.MarshalPKIXPublicKey(pub)
	doit(t, e)
	pemCle := pem.EncodeToMemory(&pem.Block{Type: "PUBLIC KEY", Bytes: bloc})
	rep := t.TempDir()
	d := distribution{moteur.Version, plateforme(), precedente, map[string]string{}}
	for _, nom := range []string{"installer", "bin/sialors", "bin/siac", "bin/machine2", "repli/siac", "repli/sialors", "SiAlors.vsix", "LIRE-MOI.md",
		"compilateur/independant.sia", "compilateur/independant.sialors", "conduite.sialors",
		"retours/principal.sialors", "retours/garantie.sialors", "retours/essai.sialors"} {
		p := filepath.Join(rep, nom)
		doit(t, os.MkdirAll(filepath.Dir(p), 0700))
		mode := os.FileMode(0600)
		if nom == "installer" || strings.HasPrefix(nom, "bin/") || strings.HasPrefix(nom, "repli/") {
			mode = 0700
		}
		doit(t, os.WriteFile(p, []byte(nom), mode))
		d.Fichiers[nom] = fmt.Sprintf("%x", sha256.Sum256([]byte(nom)))
	}
	texte, e := json.Marshal(d)
	doit(t, e)
	doit(t, os.WriteFile(filepath.Join(rep, "edition.json"), texte, 0600))
	doit(t, os.WriteFile(filepath.Join(rep, "edition.sig"), ed25519.Sign(prive, texte), 0600))
	return rep, pemCle, d
}

func TestControleDistribution(t *testing.T) {
	for _, nom := range []string{"signature", "cle", "manifeste", "modification", "droit", "lien", "intrus", "absent"} {
		t.Run(nom, func(t *testing.T) {
			rep, k, _ := paquetTest(t)
			_, e := verifier(rep, k)
			doit(t, e)
			p := filepath.Join(rep, "bin/siac")
			switch nom {
			case "signature":
				doit(t, os.WriteFile(filepath.Join(rep, "edition.sig"), make([]byte, 64), 0600))
			case "cle":
				k = cle
			case "manifeste":
				doit(t, os.WriteFile(filepath.Join(rep, "edition.json"), []byte("{}"), 0600))
			case "modification":
				doit(t, os.WriteFile(p, []byte("variation"), 0700))
			case "droit":
				doit(t, os.Chmod(p, 0777))
			case "lien":
				doit(t, os.Remove(p))
				doit(t, os.Symlink("sialors", p))
			case "intrus":
				doit(t, os.WriteFile(filepath.Join(rep, "ajout"), []byte("test"), 0600))
			case "absent":
				doit(t, os.Remove(p))
			}
			if _, e = verifier(rep, k); e == nil {
				t.Fatal("paquet irrégulier accepté")
			}
		})
	}
}

func TestRetourDistribution(t *testing.T) {
	rep, k, d := paquetTest(t)
	_, e := verifier(rep, k)
	doit(t, e)
	dest := t.TempDir()
	doit(t, os.Chmod(dest, 0700))
	alias := filepath.Join(dest, "alias")
	doit(t, os.Symlink(rep, alias))
	for _, mauvais := range []string{rep, filepath.Join(rep, "nouveau"), alias, filepath.Join(alias, "nouveau")} {
		if e = activer(rep, mauvais, d, false); e == nil {
			t.Fatal("le paquet serait altéré")
		}
	}
	if _, e = os.Lstat(filepath.Join(rep, "nouveau")); !os.IsNotExist(e) {
		t.Fatal("écriture dans le paquet")
	}
	courant := filepath.Join(dest, "courant")
	doit(t, os.WriteFile(courant, []byte("tiers"), 0600))
	if e = activer(rep, dest, d, false); e == nil {
		t.Fatal("fichier tiers remplacé")
	}
	doit(t, os.Remove(courant))
	doit(t, activer(rep, dest, d, false))
	actif, e := os.Readlink(courant)
	doit(t, e)
	doit(t, os.WriteFile(filepath.Join(rep, "repli/siac"), []byte("variation"), 0700))
	if e = activer(rep, dest, d, true); e == nil {
		t.Fatal("repli après modification de la source")
	}
	apres, e := os.Readlink(courant)
	doit(t, e)
	if actif != apres {
		t.Fatal("installation précédente perdue")
	}
	doit(t, os.WriteFile(filepath.Join(rep, "repli/siac"), []byte("repli/siac"), 0700))
	doit(t, activer(rep, dest, d, true))
	for _, bin := range []string{"siac", "sialors"} {
		b, e := os.ReadFile(filepath.Join(courant, bin))
		doit(t, e)
		if string(b) != "repli/"+bin {
			t.Fatal("version inattendue")
		}
	}
}

// L'ordre des clés du JSON canonique est celui de scripts/paquets.py.
// L'essai de la signature ne nécessite ni les archives ni la clé de signature.
func TestSignaturesPubliees(t *testing.T) {
	var meta struct {
		Version, Retour, Algorithme, ClePublique string
		Postes                                   map[string]struct {
			Manifeste string
			Signature []byte
			Pieces    map[string]string
		}
	}
	b, e := os.ReadFile("../../docs/mesures/paquets-v2.json")
	doit(t, e)
	doit(t, json.Unmarshal(b, &meta))
	somme := func(b []byte) string { return fmt.Sprintf("%x", sha256.Sum256(b)) }
	if meta.Algorithme != "Ed25519" || meta.ClePublique != somme(cle) || meta.Version != moteur.Version || meta.Retour != precedente || len(meta.Postes) != 3 {
		t.Fatal("Inventaire de l’édition incorrect")
	}
	bloc, reste := pem.Decode(cle)
	if bloc == nil || len(reste) != 0 {
		t.Fatal("Clé illisible")
	}
	p, e := x509.ParsePKIXPublicKey(bloc.Bytes)
	doit(t, e)
	pub, ok := p.(ed25519.PublicKey)
	if !ok {
		t.Fatal("Clé incompatible")
	}
	for _, cible := range []string{"darwin-arm64", "linux-arm64", "linux-amd64"} {
		paquet := meta.Postes[cible]
		texte, e := json.Marshal(map[string]any{"version": moteur.Version, "retour": precedente, "plateforme": cible, "fichiers": paquet.Pieces})
		doit(t, e)
		texte = append(texte, '\n')
		if somme(texte) != paquet.Manifeste || !ed25519.Verify(pub, texte, paquet.Signature) || paquet.Pieces["edition.pub"] != somme(cle) {
			t.Fatalf("Manifeste incorrect pour %s", cible)
		}
	}
}
