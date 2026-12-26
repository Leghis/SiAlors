package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"sialors/moteur"
	"sialors/passerelle"
	"strconv"
	"strings"
	"syscall"
	"time"
)

func exploiter(args []string, modules map[string]string, w io.Writer, structure bool) error {
	op := args[0]
	if len(args) != 4 && op != "livrer" || op == "livrer" && (len(args) != 3 || modules != nil) {
		return fmt.Errorf("commande incomplète, consultez sialors aide")
	}
	var cible *passerelle.Webhook
	var err error
	if op == "livrer" || op == "servir" && os.Getenv("SIALORS_WEBHOOK") != "" {
		secret := os.Getenv("SIALORS_WEBHOOK_JETON")
		if secret != "" && secret == os.Getenv("SIALORS_JETON") {
			return fmt.Errorf("le jeton du relais doit être distinct de celui du service")
		}
		cible, err = passerelle.NouveauWebhook(os.Getenv("SIALORS_WEBHOOK"), secret)
		if err != nil {
			return err
		}
	}
	if op == "livrer" {
		r, e := os.OpenRoot(args[1])
		if e != nil {
			return e
		}
		defer r.Close()
		x, e := passerelle.Lire(r, args[2])
		if e != nil {
			return e
		}
		if e = cible.Envoyer(context.Background(), x); e != nil {
			return e
		}
		if structure {
			return json.NewEncoder(w).Encode(map[string]string{"id": x.ID, "livraison": "confirmée"})
		}
		_, e = fmt.Fprintln(w, "Livraison confirmée pour", x.ID)
		return e
	}
	p, e := compiler(args[1], modules)
	if e != nil {
		return e
	}
	for _, t := range p.Tester() {
		if !t.OK {
			return fmt.Errorf("exemple en échec : %s", t.Nom)
		}
	}
	r, e := os.OpenRoot(args[3])
	if e != nil {
		return e
	}
	defer r.Close()
	if op == "automatiser" {
		src, e := lire(args[2], moteur.MaxCSV)
		if e != nil {
			return e
		}
		lot, e := passerelle.Preparer(p, strings.TrimPrefix(filepath.Ext(args[2]), "."), src)
		if e != nil {
			return e
		}
		for i, x := range lot {
			if e = passerelle.Enregistrer(r, x); e != nil {
				return fmt.Errorf("%d décision(s) enregistrée(s), arrêt sur %s : %w", i, x.ID, e)
			}
		}
		if structure {
			return json.NewEncoder(w).Encode(map[string]any{"total": len(lot), "regle": p.Nom()})
		}
		_, e = fmt.Fprintf(w, "%d décision(s) enregistrée(s) dans %s\n", len(lot), args[3])
		return e
	}
	port, e := strconv.ParseUint(args[2], 10, 16)
	if e != nil {
		return fmt.Errorf("port local de 0 à 65535 attendu")
	}
	handler, e := passerelle.Service(p, r, os.Getenv("SIALORS_JETON"), cible)
	if e != nil {
		return e
	}
	l, e := net.Listen("tcp4", "127.0.0.1:"+strconv.Itoa(int(port)))
	if e != nil {
		return e
	}
	defer l.Close()
	server := &http.Server{Handler: handler, ReadHeaderTimeout: 3 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 15 * time.Second, IdleTimeout: 30 * time.Second, MaxHeaderBytes: 16384}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	url := "http://" + l.Addr().String() + "/v1"
	if structure {
		e = json.NewEncoder(w).Encode(map[string]string{"api": url, "version": moteur.Version})
	} else {
		_, e = fmt.Fprintln(w, "SiAlors", moteur.Version, "· API locale", url)
	}
	if e != nil {
		return e
	}
	termine := make(chan error, 1)
	go func() { termine <- server.Serve(l) }()
	select {
	case err := <-termine:
		if !errors.Is(err, http.ErrServerClosed) {
			return err
		}
		return nil
	case <-ctx.Done():
		fin, annuler := context.WithTimeout(context.Background(), 10*time.Second)
		defer annuler()
		if e = server.Shutdown(fin); e != nil {
			_ = server.Close()
			return e
		}
		return nil
	}
}
