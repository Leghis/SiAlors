package main

import (
	"bufio"
	"context"
	"crypto/rand"
	"encoding/json"
	"fmt"
	"io"
	"math/big"
	"os"
	"os/signal"
	"path/filepath"
	"sialors/compilateur"
	"sialors/programme"
	modeles "sialors/projets/services"
	"sialors/services"
	"slices"
	"strconv"
	"strings"
	"syscall"
	"time"
)

const aideProgrammes = `SiAlors 1.0 · Développer un programme en français

  sialors creer boutique
  sialors verifier boutique
  sialors tester boutique
  sialors executer boutique --lire commandes.csv
  sialors deboguer boutique --ligne 6 --lire commandes.csv
  sialors profiler boutique --lire commandes.csv
  sialors construire boutique ./devis
  sialors formater boutique
  sialors verrouiller boutique
  sialors publier tarif.sialors 1.0.0 tarif.paquet
  sialors ajouter boutique tarif.paquet
  sialors editeur
  sialors creer ma-boutique boutique
  sialors lancer ma-boutique --ecouter http://127.0.0.1:9080 --base boutique.db
  sialors messages ma-boutique expeditions --base boutique.db
  sialors sauvegarder ma-boutique copie.db --base boutique.db
  sialors cle
Modèles disponibles : boutique, achats, client, messagerie, echo, parallele.
Accordez chaque connexion avec --connecter URL et liez la clé de messagerie
à une seule destination avec --cle-reseau URL. Les secrets restent dans
SIALORS_COMPTES, SIALORS_CLE_RESEAU ou SIALORS_JETON_CLIENT à l’exécution.

Indiquez un dossier avec principal.sialors ou un fichier .sialors.
La commande formater affiche le résultat sans écraser l’original.
Le débogueur affiche l’état avant chaque passage sur la ligne indiquée.
Utilisez --ligne tarif.sialors:8 pour un module, --pas pour tout suivre.
Avec --pause, Entrée avance, c continue et q arrête le programme.
Les options --lire NOM, --ecrire NOM, --dossier NOM, --env NOM, --horloge,
--hasard et --arguments accordent un accès déclaré. --budget N abaisse la
limite. Après --, les mots sont les arguments du programme.
Un exécutable autonome lit dans son dossier de lancement.
La bibliothèque locale contient series, calculs, textes, fichiers, temps,
json, maths et compression. Les calculs n’accordent aucun droit.
Exemple
  programme bonjour
    pour chaque nom dans ["Ada", "Léon"]
      afficher "Bonjour " + nom
    fin
  fin
`

func commandeProgramme(args []string) bool {
	switch args[0] {
	case "cle", "lancer", "messages", "sauvegarder", "reprendre", "confirmer", "creer", "créer", "executer", "exécuter", "deboguer", "déboguer", "profiler", "formater", "verrouiller", "construire", "publier", "ajouter", "editeur", "éditeur", "documentation", "doc":
		return true
	case "permissions", "tester", "verifier", "vérifier":
		if len(args) != 2 {
			return false
		}
		chemin := fichierPrincipal(args[1])
		if chemin != args[1] {
			return true
		}
		if s, e := lire(chemin, programme.MaxSource); e == nil {
			return programme.EstProgramme(s)
		}
	}
	return false
}
func piloter(args []string, out, errout io.Writer, structure bool) int {
	fail := func(e any) int {
		if structure {
			_ = json.NewEncoder(out).Encode(programme.RapportErreur(e))
		} else {
			fmt.Fprintln(errout, "SiAlors ·", e)
		}
		return 2
	}
	msg := func(s string) int {
		if structure {
			_ = json.NewEncoder(out).Encode(map[string]any{"message": s})
		} else {
			fmt.Fprintln(out, s)
		}
		return 0
	}
	op := "executer"

	var e error
	path := ""
	{
		op = args[0]
		switch op {
		case "cle":
			return msg(cleService())
		case "doc", "documentation":
			return msg(aideProgrammes)
		case "editeur", "éditeur":
			if e = programme.Editeur(os.Stdin, out); e != nil {
				return fail(e)
			}
			return 0
		case "publier":
			if e = publier(args); e != nil {
				return fail(e)
			}
			return msg("Paquet local créé.")
		case "ajouter":
			s, e := ajouter(args)
			if e != nil {
				return fail(e)
			}
			return msg(s)
		}
		if len(args) < 2 {
			return fail("dossier ou fichier attendu · sialors doc")
		}
		if op == "creer" || op == "créer" {
			if len(args) == 3 {
				if !programme.NomLocal(args[2]) {
					return fail("nom de modèle invalide")
				}
				b, e := modeles.Sources.ReadFile(args[2] + "/principal.sialors")
				if e != nil {
					return fail("modèle inconnu")
				}
				if e = os.Mkdir(args[1], 0700); e != nil {
					return fail(e)
				}
				path := fichierPrincipal(args[1])
				if e = nouveau(path, b); e != nil {
					return fail(e)
				}
				fichiers, e := modeles.Sources.ReadDir(args[2])
				if e != nil {
					return fail(e)
				}
				for _, f := range fichiers {
					if f.Name() == "principal.sialors" || f.IsDir() || !strings.HasSuffix(f.Name(), ".sialors") {
						continue
					}
					data, err := modeles.Sources.ReadFile(args[2] + "/" + f.Name())
					if err != nil {
						return fail(err)
					}
					if err = nouveau(filepath.Join(args[1], f.Name()), data); err != nil {
						return fail(err)
					}
				}
				q, e := projetLocal(path)
				if e != nil {
					return fail(e)
				}
				p, e := q.Compiler()
				if e != nil {
					return fail(e)
				}
				if _, e = verrou(path, q, p, true); e != nil {
					return fail(e)
				}
				return msg("Projet créé. Droits demandés : " + listeDroits(p))
			}
			if len(args) != 2 {
				return fail("creer dossier [modèle]")
			}
			if e = creerProjet(args[1]); e != nil {
				return fail(e)
			}
			return msg("Projet créé. Essai : sialors executer " + args[1] + " --lire commandes.csv")
		}
		path = fichierPrincipal(args[1])

		args = args[2:]
		if op == "formater" {
			s, e := lire(path, programme.MaxSource)
			if e != nil {
				return fail(e)
			}
			v, e := programme.Formater(s)
			if e != nil {
				return fail(e)
			}
			fmt.Fprint(out, v)
			return 0
		}
	}
	// Conserver la voie historique pour les commandes de développement.
	// La construction distribuable utilise exclusivement SIA2, sans repli.
	if op != "construire" {
		q, e := projetLocal(path)
		if e != nil {
			return fail(programme.NommerDiagnostic(e, filepath.Base(path)))
		}
		p, e := q.Compiler()
		if e != nil {
			return fail(programme.NommerDiagnostic(e, filepath.Base(path)))
		}
		return suiteProgramme(programme.Image{}, q, p, op, path, args, out, errout, structure)
	}
	c, e := programme.Lier(programme.Image{Corps: compilateur.Amorce2()})
	if e != nil {
		return fail(e)
	}
	return actionCompilateur(c, op, path, args, out, errout, structure)
}
func demarrer(p *programme.Programme, op, dir string, args []string, out, errout io.Writer, structure bool) int {
	fail := func(e any) int {
		if structure {
			_ = json.NewEncoder(out).Encode(programme.RapportErreur(e))
		} else {
			fmt.Fprintln(errout, "SiAlors ·", e)
		}
		return 2
	}
	if p.Service != nil {
		if e := piloterService(p, op, dir, args, out); e != nil {
			return fail(e)
		}
		return 0
	}
	if op != "executer" && op != "exécuter" && op != "profiler" && op != "deboguer" && op != "déboguer" {
		return fail("service attendu")
	}
	root, e := os.OpenRoot(dir)
	if e != nil {
		return fail(e)
	}
	defer root.Close()
	accord := map[string]bool{}
	options := programme.Options{}
	var params []string
	client := services.Client{Accords: accord}
	pause := 0
	interactif := false
	fichier := "programme.sialors"
	for len(args) > 0 {
		flag := args[0]
		args = args[1:]
		if flag == "--" {
			params = args
			break
		}
		switch flag {
		case "--connecter", "--cle-reseau", "--jeton-client":
			if len(args) < 1 || !programme.Destination(args[0]) {
				return fail("destination réseau invalide")
			}
			target := args[0]
			args = args[1:]
			if flag == "--connecter" {
				accord["connexion:"+target] = true
			} else {
				if client.Destination != "" {
					return fail("un seul secret de connexion par lancement")
				}
				client.Destination = target
				if flag == "--cle-reseau" {
					client.Cle = os.Getenv("SIALORS_CLE_RESEAU")
				} else {
					client.Jeton = os.Getenv("SIALORS_JETON_CLIENT")
				}
			}
		case "--pause":
			interactif = true
		case "--pas":
			pause = -1
		case "--horloge", "--hasard", "--arguments":
			accord[flag[2:]] = true
		case "--lire", "--ecrire", "--dossier", "--env", "--budget", "--ligne":
			if len(args) == 0 {
				return fail("valeur manquante pour " + flag)
			}
			v := args[0]
			args = args[1:]
			if flag == "--ligne" || flag == "--budget" {
				if flag == "--ligne" && strings.Contains(v, ":") {
					fichier, v, _ = strings.Cut(v, ":")
				}
				x, e := strconv.Atoi(v)
				if e != nil || x <= 0 || x > programme.Budget {
					return fail("entier entre 1 et 10 000 000 attendu")
				}
				if flag == "--ligne" {
					pause = x
				} else {
					options.Budget = x
				}
			} else {
				k := map[string]string{"--lire": "lecture", "--ecrire": "écriture", "--env": "environnement", "--dossier": "répertoire"}[flag]
				accord[k+":"+v] = true
			}
		default:
			return fail("option inconnue : " + flag)
		}
	}
	for d := range accord {
		if !slices.Contains(p.Droits, d) {
			return fail("droit non déclaré : " + d)
		}
	}
	for _, d := range p.Droits {
		if !accord[d] {
			return fail("accès refusé, autorisation explicite requise : " + d)
		}
	}
	if client.Destination != "" && !accord["connexion:"+client.Destination] {
		return fail("accord de connexion absent")
	}
	if len(accord) > 0 {
		ctx, annuler := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
		defer annuler()
		options.Contexte = ctx
		options.Effet = func(n string, a []any) (any, error) { return client.Appel(ctx, n, a) }
	}
	options.Acces = func(d, v string) (string, error) {
		if !accord[d] {
			return "", fmt.Errorf("accès refusé : %s", d)
		}
		k, cible, _ := strings.Cut(d, ":")
		switch k {
		case "lecture":
			return contenuLocal(root, cible, programme.MaxFichier)
		case "écriture":
			if len(v) > programme.MaxFichier {
				return "", fmt.Errorf("fichier trop volumineux")
			}
			f, e := root.OpenFile(cible, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
			if e != nil {
				return "", e
			}
			_, e = f.WriteString(v)
			ferme := f.Close()
			if e != nil {
				return "", e
			}
			return "", ferme
		case "répertoire":
			st, e := root.Lstat(cible)
			if e != nil || !st.IsDir() {
				return "", fmt.Errorf("répertoire local attendu")
			}
			f, e := root.Open(cible)
			if e != nil {
				return "", e
			}
			defer f.Close()
			ns, e := f.Readdirnames(programme.MaxEntrees + 1)
			if e != nil && e != io.EOF {
				return "", e
			}
			if len(ns) > programme.MaxEntrees {
				return "", fmt.Errorf("répertoire trop grand")
			}
			slices.Sort(ns)
			b, e := json.Marshal(ns)
			return string(b), e
		case "horloge":
			return strconv.FormatInt(time.Now().Unix(), 10), nil
		case "hasard":
			n, _ := strconv.ParseInt(v, 10, 64)
			x, e := rand.Int(rand.Reader, big.NewInt(n))
			if e != nil {
				return "", e
			}
			return x.String(), nil
		case "environnement":
			s, ok := os.LookupEnv(cible)
			if !ok {
				return "", fmt.Errorf("variable d’environnement absente")
			}
			return s, nil
		case "arguments":
			b, e := json.Marshal(params)
			return string(b), e
		}
		return "", fmt.Errorf("accès refusé")
	}
	if op == "deboguer" || op == "déboguer" {
		compteur := 0
		lecteur := bufio.NewScanner(os.Stdin)
		fin := false
		options.Observer = func(f string, l int, vars map[string]string) {
			if fin || compteur >= 500 || pause > 0 && (f != fichier || l != pause) {
				return
			}
			compteur++
			b, _ := json.Marshal(vars)
			fmt.Fprintf(errout, "%s:%d  %s\n", f, l, b)
			if interactif {
				fmt.Fprint(errout, "Entrée pour avancer · c continuer · q quitter > ")
				if !lecteur.Scan() {
					panic("débogage interrompu")
				}
				switch strings.TrimSpace(lecteur.Text()) {
				case "c":
					fin = true
				case "q":
					panic("débogage interrompu")
				default:
					pause = -1
				}
			}
			if compteur == 500 {
				fmt.Fprintln(errout, "Limite de 500 observations atteinte.")
			}
		}
	} else if pause != 0 || interactif {
		return fail("--ligne et --pas sont réservés à deboguer")
	}
	debut := time.Now()
	r, e := p.Executer(options)
	duree := time.Since(debut)
	if e != nil {
		return fail(e)
	}
	if structure {
		_ = json.NewEncoder(out).Encode(r)
	} else {
		fmt.Fprint(out, r.Sortie)
	}
	if op == "profiler" {
		fmt.Fprintf(errout, "%d opérations · %d octets comptabilisés · %s hors compilation\n", r.Operations, r.Memoire, duree)
	}
	return 0
}
