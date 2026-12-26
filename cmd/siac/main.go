// Terminal autonome de la machine SIA1. Ne dépend ni de programme ni de moteur.
package main

import (
	"bufio"
	"bytes"
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sialors/coeur"
	"strconv"
	"strings"
	"syscall"
)

const b = "................................................................"
const k = b + b + b + b + b + b + b + b + b + b + b + b + b + b + b + b
const paquet = k + k + k + k + k + k + k + k + k + k + k + k + k + k + k + k
const bande = paquet + paquet + paquet + paquet + paquet + paquet + paquet + paquet

var zone = "SIA1-AMORCE:" + bande + bande + bande + bande + k

func lire(path string, lim int) (string, error) {
	f, e := os.OpenFile(path, os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if e != nil {
		return "", e
	}
	defer f.Close()
	st, e := f.Stat()
	if e != nil || !st.Mode().IsRegular() || st.Size() > int64(lim) {
		return "", fmt.Errorf("fichier ordinaire limité à %d octets", lim)
	}
	data, e := io.ReadAll(io.LimitReader(f, int64(lim+1)))
	if e != nil || len(data) > lim {
		return "", fmt.Errorf("lecture interrompue")
	}
	return string(data), nil
}
func produire(code, dest string, comp bool) error {
	p, e := coeur.Charger(code)
	if e != nil {
		return e
	}
	if comp && (p.Nom != "compilateur" || p.Lecture != "source.sialors") {
		return fmt.Errorf("amorce invalide")
	}
	if len(code) > coeur.MaxImage {
		return fmt.Errorf("image trop grande")
	}
	moi, e := os.Executable()
	if e != nil {
		return e
	}
	data, e := os.ReadFile(moi)
	if e != nil {
		return e
	}
	i := bytes.Index(data, []byte(zone))
	if i < 0 {
		return fmt.Errorf("conteneur invalide")
	}
	dst := data[i : i+len(zone)]
	clear(dst)
	dst[0] = 1
	if comp {
		dst[0] = 2
	}
	binary.LittleEndian.PutUint32(dst[1:5], uint32(len(code)))
	empreinte := sha256.Sum256([]byte(code))
	copy(dst[5:37], empreinte[:])
	copy(dst[37:], code)
	d, e := os.MkdirTemp(filepath.Dir(dest), ".siac-")
	if e != nil {
		return e
	}
	defer os.RemoveAll(d)
	tmp, e := filepath.Abs(filepath.Join(d, "programme"))
	if e != nil {
		return e
	}
	if e = os.WriteFile(tmp, data, 0755); e != nil {
		return e
	}
	if runtime.GOOS == "darwin" {
		s := exec.Command("/usr/bin/codesign", "--force", "--sign", "-", "--identifier", "org.sialors.coeur", "--timestamp=none", tmp)
		s.Env = []string{"PATH=/usr/bin:/bin"}
		if out, e := s.CombinedOutput(); e != nil {
			return fmt.Errorf("signature locale impossible · %s", out)
		}
	}
	return os.Link(tmp, dest)
}
func lancer(args []string) error {
	if zone[0] == 'S' {
		if len(args) != 3 || args[0] != "amorcer" {
			return fmt.Errorf("amorce requise")
		}
		c, e := lire(args[1], coeur.MaxImage)
		if e != nil {
			return e
		}
		return produire(c, args[2], true)
	}
	n := int(binary.LittleEndian.Uint32([]byte(zone[1:5])))
	if n <= 0 || n > coeur.MaxImage || zone[0] > 2 {
		return fmt.Errorf("taille d’image invalide")
	}
	code := zone[37 : 37+n]
	h := sha256.Sum256([]byte(code))
	if zone[5:37] != string(h[:]) {
		return fmt.Errorf("image altérée")
	}
	p, e := coeur.Charger(code)
	if e != nil {
		return e
	}
	if zone[0] == 1 {
		var entree *string
		if p.Lecture != "" {
			if len(args) != 2 || args[0] != "--lire" || args[1] != p.Lecture || filepath.Base(args[1]) != args[1] {
				return fmt.Errorf("lecture refusée · %s", p.Lecture)
			}
			s, e := lire(args[1], coeur.MaxSource)
			if e != nil {
				return e
			}
			entree = &s
		} else if len(args) != 0 {
			return fmt.Errorf("aucun droit demandé")
		}
		s, e := p.Executer(entree)
		if e == nil {
			fmt.Print(s)
		}
		return e
	}
	if len(args) == 1 && args[0] == "editeur" {
		return editeur(p, os.Stdin, os.Stdout)
	}
	if len(args) == 1 && args[0] == "version" {
		fmt.Println("SiAlors 1.0.0 · cœur SIA1")
		return nil
	}
	if len(args) < 2 || len(args) > 3 {
		return fmt.Errorf("siac compiler source.sialors sortie · siac reconstruire compilateur.sialors C1 · siac verifier source.sialors · siac editeur")
	}
	source, e := lire(args[1], coeur.MaxSource)
	if e != nil {
		return e
	}
	ir, e := p.Compiler(source)
	if e != nil {
		return e
	}
	switch args[0] {
	case "verifier":
		fmt.Println("Programme du cœur valide.")
		return nil
	case "instructions":
		fmt.Print(ir)
		return nil
	case "compiler", "reconstruire":
		if len(args) == 3 {
			return produire(ir, args[2], args[0] == "reconstruire")
		}
	}
	return fmt.Errorf("commande ou chemin de sortie manquant")
}
func main() {
	if err := lancer(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, "SiAlors ·", err)
		os.Exit(2)
	}
}

type objet = map[string]any

func editeur(p *coeur.Image, in io.Reader, out io.Writer) error {
	envoyer := func(v objet) error {
		v["jsonrpc"] = "2.0"
		b, _ := json.Marshal(v)
		_, e := fmt.Fprintf(out, "Content-Length: %d\r\n\r\n%s", len(b), b)
		return e
	}
	r := bufio.NewReader(in)
	for {
		n := 0
		for i := 0; ; i++ {
			h, e := r.ReadSlice('\n')
			if i == 0 && e == io.EOF {
				return nil
			}
			if e != nil || i > 12 {
				return fmt.Errorf("en-tête LSP invalide")
			}
			s := strings.TrimSpace(string(h))
			if s == "" {
				break
			}
			if k, v, ok := strings.Cut(s, ":"); ok && strings.EqualFold(k, "Content-Length") {
				n, _ = strconv.Atoi(strings.TrimSpace(v))
			}
		}
		if n <= 0 || n > 512<<10 {
			return fmt.Errorf("taille LSP invalide")
		}
		raw := make([]byte, n)
		if _, e := io.ReadFull(r, raw); e != nil {
			return e
		}
		var q struct {
			ID     json.RawMessage
			Method string
			Params struct {
				TextDocument   struct{ URI, Text string }
				ContentChanges []struct{ Text string }
			}
		}
		if e := json.Unmarshal(raw, &q); e != nil {
			return e
		}
		rep := objet{"id": q.ID, "result": nil}
		switch q.Method {
		case "initialize":
			rep["result"] = objet{"capabilities": objet{"textDocumentSync": 1}}
		case "exit":
			return nil
		case "textDocument/didOpen", "textDocument/didChange", "textDocument/didClose":
			d := q.Params.TextDocument
			diags := []objet{}
			if len(q.Params.ContentChanges) > 0 {
				d.Text = q.Params.ContentChanges[len(q.Params.ContentChanges)-1].Text
			}
			if q.Method != "textDocument/didClose" {
				if _, e := p.Compiler(d.Text); e != nil {
					l := 0
					if diag, ok := e.(*coeur.Diagnostic); ok {
						l = max(0, diag.Ligne-1)
					}
					diags = append(diags, objet{"message": e.Error(), "severity": 1, "source": "SiAlors · cœur", "range": objet{"start": objet{"line": l, "character": 0}, "end": objet{"line": l, "character": 1}}})
				}
			}
			rep = objet{"method": "textDocument/publishDiagnostics", "params": objet{"uri": d.URI, "diagnostics": diags}}
		default:
			if q.ID == nil {
				continue
			}
		}
		if e := envoyer(rep); e != nil {
			return e
		}
	}
}
