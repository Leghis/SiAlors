package main

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/signal"
	"sialors/programme"
	"sialors/services"
	"slices"
	"strconv"
	"strings"
	"syscall"
)

func piloterService(p *programme.Programme, op, dir string, args []string, out io.Writer) error {
	var cfg services.Config
	cfg.Dossier = dir
	cfg.Sortie = out
	permis := map[string]bool{}
	var autres []string
	for len(args) > 0 {
		x := args[0]
		args = args[1:]
		if !strings.HasPrefix(x, "--") {
			autres = append(autres, x)
			continue
		}
		if len(args) == 0 {
			return fmt.Errorf("valeur manquante pour %s", x)
		}
		v := args[0]
		args = args[1:]
		if x == "--hote" || x == "--interface" || x == "--bail-ms" {
			if op != "lancer" || v == "" {
				return services.ErrEntree
			}
			switch x {
			case "--hote":
				if cfg.Hote != "" {
					return services.ErrEntree
				}
				cfg.Hote = v
			case "--interface":
				if cfg.Interface != "" {
					return services.ErrEntree
				}
				cfg.Interface = v
			case "--bail-ms":
				n, e := strconv.Atoi(v)
				if cfg.BailMS != 0 || e != nil || n < 100 || n > 300000 {
					return services.ErrEntree
				}
				cfg.BailMS = n
			}
			continue
		}
		k := map[string]string{"--ecouter": "écoute", "--base": "base", "--connecter": "connexion"}[x]
		if k == "" || !slices.Contains(p.Droits, k+":"+v) {
			return fmt.Errorf("autorisation non déclarée pour %s", x)
		}
		permis[k+":"+v] = true
	}
	app := p.Service
	if app.Base != "" && !permis["base:"+app.Base] {
		return fmt.Errorf("base refusée, accordez --base %s", app.Base)
	}
	ctx, fin := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer fin()
	if app.Pilote == "postgres" {
		cfg.DSN = os.Getenv(app.Base)
	}
	if op == "administrer" {
		if app.Pilote != "postgres" || len(permis) != 1 || len(autres) == 0 {
			return services.ErrEntree
		}
		return administrerService(ctx, p, cfg.DSN, autres, out)
	}
	if (cfg.Interface != "" || cfg.BailMS != 0) && cfg.Hote == "" {
		return services.ErrEntree
	}
	if op == "migration" {
		if len(autres) == 0 || len(autres) > 3 || len(autres) == 3 && autres[0] != "relire" || len(permis) != 1 || app.Base == "" {
			return fmt.Errorf("migration projet plan|essayer|etat|appliquer|rapprocher|relire|retour [lot] [apres] --base nom")
		}
		var id string
		var apres int64
		if len(autres) > 1 {
			id = autres[1]
			if id == "" {
				return services.ErrEntree
			}
		}
		if len(autres) == 3 {
			n, e := strconv.ParseInt(autres[2], 10, 64)
			if e != nil || n < 0 {
				return services.ErrEntree
			}
			apres = n
		}
		r, e := services.Migrer(ctx, p, dir, cfg.DSN, autres[0], id, apres)
		if e != nil {
			return e
		}
		return json.NewEncoder(out).Encode(r)
	}
	if op == "sauvegarder" || op == "messages" || op == "reprendre" || op == "confirmer" {
		b, e := services.Ouvrir(ctx, p, dir, cfg.DSN)
		if e != nil {
			return e
		}
		defer b.Fermer()
		switch op {
		case "sauvegarder":
			if len(autres) != 1 {
				return fmt.Errorf("sauvegarder projet copie.db --base nom.db")
			}
			return b.Sauvegarder(ctx, autres[0])
		case "messages":
			if len(autres) < 1 || len(autres) > 2 {
				return fmt.Errorf("messages projet file [identifiant] --base nom.db")
			}
			key := ""
			if len(autres) == 2 {
				key = autres[1]
			}
			return b.Journal(ctx, autres[0], key, out)
		default:
			if len(autres) != 2 {
				return fmt.Errorf("file et clé attendues")
			}
			return b.Decider(ctx, autres[0], autres[1], op)
		}
	}
	if op != "executer" && op != "exécuter" && op != "lancer" || len(autres) > 0 {
		return fmt.Errorf("lancer projet --ecouter protocole://127.0.0.1:port [--base nom.db]")
	}
	for _, d := range p.Droits {
		if !permis[d] {
			return fmt.Errorf("accès refusé : %s", d)
		}
	}
	for _, v := range app.Ecoutes {
		if v.File {
			cfg.Cle = os.Getenv("SIALORS_CLE_RESEAU")
		}
		if v.Protocole == "tls" || v.Protocole == "https" {
			cfg.Certificat = os.Getenv("SIALORS_CERTIFICAT")
			cfg.CleTLS = os.Getenv("SIALORS_CLE_TLS")
		}
	}
	if j := os.Getenv("SIALORS_AVIS_JOURS"); p.ConsigneAvis() && j != "" {
		n, e := strconv.Atoi(j)
		if e != nil || n < 1 || n > 3650 {
			return fmt.Errorf("SIALORS_AVIS_JOURS doit être compris entre 1 et 3650")
		}
		cfg.JoursAvis = n
	}
	if cfg.Hote != "" {
		cfg.Autorite = os.Getenv("SIALORS_AUTORITE")
		cfg.AutoriteClients = os.Getenv("SIALORS_AUTORITE_CLIENTS")
		if os.Getenv("SIALORS_COMPTES") != "" {
			return fmt.Errorf("les comptes partagés se modifient avec administrer projet droits")
		}
		cfg.Pret = func() { fmt.Fprintln(out, "Service privé prêt") }
		return services.Lancer(ctx, p, cfg)
	}
	if len(app.Actions) > 0 {
		if s := os.Getenv("SIALORS_COMPTES"); s != "" {
			cs, e := services.Comptes(s)
			if e != nil {
				return e
			}
			cfg.Comptes = cs
		} else {
			for _, a := range app.Actions {
				if a.Role != "public" {
					return fmt.Errorf("renseignez SIALORS_COMPTES pour les actions privées")
				}
			}
		}
	}
	cfg.Pret = func() { fmt.Fprintf(out, "Service %s prêt · %s\n", app.Nom, listeDroits(p)) }
	return services.Lancer(ctx, p, cfg)
}
func cleService() string { return rand.Text() + rand.Text() }

func administrerService(ctx context.Context, p *programme.Programme, dsn string, args []string, out io.Writer) error {
	cmd := services.Administration{Operation: args[0]}
	switch cmd.Operation {
	case "initialiser", "droits":
		if cmd.Operation == "initialiser" {
			if len(args) < 3 || len(args) > 17 {
				return services.ErrEntree
			}
			cmd.Hotes = args[1:]
		} else if len(args) != 1 {
			return services.ErrEntree
		}
		s := os.Getenv("SIALORS_COMPTES")
		if strings.TrimSpace(s) == "[]" {
			cmd.Comptes = []services.Compte{}
		} else {
			cs, e := services.Comptes(s)
			if e != nil {
				return e
			}
			cmd.Comptes = cs
		}
	case "etat":
		if len(args) != 1 {
			return services.ErrEntree
		}
	case "incidents":
		if len(args) > 2 {
			return services.ErrEntree
		}
		if len(args) == 2 {
			n, e := strconv.ParseInt(args[1], 10, 64)
			if e != nil || n < 0 {
				return services.ErrEntree
			}
			cmd.Apres = n
		}
	case "confirmer", "reprendre", "classer":
		if len(args) != 5 || (cmd.Operation == "confirmer" && args[4] != "recu") || (cmd.Operation != "confirmer" && args[4] != "absent") {
			return fmt.Errorf("vérifiez le reçu distant ou l’absence de l’effet avant le rapprochement")
		}
		rang, e := strconv.Atoi(args[2])
		if e != nil {
			return services.ErrEntree
		}
		g, e := strconv.ParseInt(args[3], 10, 64)
		if e != nil {
			return services.ErrEntree
		}
		cmd.Suivi, cmd.Rang, cmd.Generation = args[1], rang, g
	default:
		return services.ErrEntree
	}
	r, e := services.Administrer(ctx, p, dsn, cmd)
	if e != nil {
		return e
	}
	return json.NewEncoder(out).Encode(r)
}
