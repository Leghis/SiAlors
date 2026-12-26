// Protocole commun de mesure en boucle locale. Les réponses sont comparées
// après l'arrêt des chronomètres, sans inclure le démarrage du service.
package main

import (
	"crypto/subtle"
	"database/sql"
	"encoding/json"
	"fmt"
	_ "github.com/mattn/go-sqlite3"
	"math/bits"
	"net"
	"os"
	"runtime"
	"sialors/services"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

func verifier(e error) {
	if e != nil {
		panic(e)
	}
}
func temoin(addr string, durable bool) {
	type depot struct {
		id, corps string
		termine   chan struct{}
		conflit   *bool
	}
	var groupe chan depot
	var insertion *sql.Stmt
	if durable {
		db, e := sql.Open("sqlite3", "file:essai.db?_journal_mode=WAL&_synchronous=FULL")
		verifier(e)
		db.SetMaxOpenConns(1)
		_, e = db.Exec("CREATE TABLE messages(cle TEXT PRIMARY KEY,corps TEXT NOT NULL)")
		verifier(e)
		insertion, e = db.Prepare("INSERT INTO messages VALUES(?,?)")
		verifier(e)
		rejeu := len(os.Args) > 4 && os.Args[4] == "rejeu"
		multiple := rejeu || len(os.Args) > 4 && os.Args[4] == "multiple"
		var lectures [8]*sql.Stmt
		var lots [8]*sql.Stmt
		if multiple {
			for i := range lots {
				suite := ""
				if rejeu {
					suite = " ON CONFLICT(cle) DO NOTHING"
					lectures[i], e = db.Prepare("SELECT cle,corps FROM messages WHERE cle IN (" + strings.Repeat("?,", (1<<i)-1) + "?)")
					verifier(e)
				}
				lots[i], e = db.Prepare("INSERT INTO messages VALUES" + strings.TrimSuffix(strings.Repeat("(?,?),", 1<<i), ",") + suite)
				verifier(e)
			}
		}
		if multiple || len(os.Args) > 4 && os.Args[4] == "groupe" {
			groupe = make(chan depot, 256)
			go func() {
				var tampon [128]depot
				for v := range groupe {
					ms := []depot{v}
					if multiple {
						ms = tampon[:1]
						ms[0] = v
						if len(groupe) < 4 {
							runtime.Gosched()
						}
					}
				boucle:
					for len(ms) < 128 {
						select {
						case x := <-groupe:
							ms = append(ms, x)
						default:
							break boucle
						}
					}
					tx, e := db.Begin()
					verifier(e)
					if multiple {
						args := make([]any, 0, 2*len(ms))
						for r := ms; len(r) > 0; {
							j := bits.Len(uint(len(r))) - 1
							n := 1 << j
							args = args[:0]
							for _, m := range r[:n] {
								args = append(args, m.id, m.corps)
							}
							resultat, err := tx.Stmt(lots[j]).Exec(args...)
							verifier(err)
							if rejeu {
								nb, err := resultat.RowsAffected()
								verifier(err)
								if nb != int64(n) {
									args = args[:0]
									for _, m := range r[:n] {
										args = append(args, m.id)
									}
									rows, err := tx.Stmt(lectures[j]).Query(args...)
									verifier(err)
									stock := make(map[string]string, n)
									for rows.Next() {
										var cle, val string
										verifier(rows.Scan(&cle, &val))
										stock[cle] = val
									}
									verifier(rows.Err())
									verifier(rows.Close())
									for _, m := range r[:n] {
										v, ok := stock[m.id]
										if !ok {
											panic("clé absente")
										}
										*m.conflit = v != m.corps
									}
								}
							}
							r = r[n:]
						}
					} else {
						stmt := tx.Stmt(insertion)
						for _, m := range ms {
							_, e = stmt.Exec(m.id, m.corps)
							verifier(e)
						}
					}
					verifier(tx.Commit())
					for _, m := range ms {
						close(m.termine)
					}
					if multiple {
						clear(ms)
					}
				}
			}()
		}
	}
	token := os.Getenv("SIALORS_CLE_RESEAU")
	ln, e := net.Listen("tcp4", addr)
	verifier(e)
	fmt.Println("prêt")
	for {
		c, e := ln.Accept()
		verifier(e)
		go func() {
			defer c.Close()
			for {
				c.SetDeadline(time.Now().Add(5 * time.Second))
				s, e := services.Lire(c)
				if e != nil || !utf8.ValidString(s) {
					return
				}
				if durable {
					args := strings.SplitN(s, "\t", 3)
					if len(args) != 3 || subtle.ConstantTimeCompare([]byte(args[0]), []byte(token)) != 1 {
						return
					}
					if groupe != nil {
						d := depot{id: args[1], corps: args[2], termine: make(chan struct{})}
						if len(os.Args) > 4 && os.Args[4] == "rejeu" {
							d.conflit = new(bool)
						}
						groupe <- d
						<-d.termine
						if d.conflit != nil && *d.conflit {
							if services.Ecrire(c, "CONFLIT") != nil {
								return
							}
							continue
						}
					} else if _, e := insertion.Exec(args[1], args[2]); e != nil {
						return
					}
					s = "OK " + args[1]
				} else {
					s = "Reçu : " + s
				}
				if services.Ecrire(c, s) != nil {
					return
				}
			}
		}()
	}
}

const N = 10000

func mesure(addr string, durable bool) {
	var conns [100]net.Conn
	req, attendu, sortie := make([]string, N), make([]string, N), make([]string, N)
	for i := 0; i < N; i++ {
		id := fmt.Sprintf("%08d", i)
		req[i] = id + strings.Repeat("a", 56)
		attendu[i] = "Reçu : " + req[i]
		if durable {
			req[i] = os.Getenv("SIALORS_CLE_RESEAU") + "\t" + id + "\t" + id + strings.Repeat("x", 14)
			attendu[i] = "OK " + id
			if os.Args[3] == "rejeu" && i%10 == 0 {
				req[i] = req[i][:len(req[i])-1] + "y"
				attendu[i] = "CONFLIT"
			}
		}
		if len(req[i]) != 64 {
			panic("taille")
		}
	}
	for j := range conns {
		c, e := net.DialTimeout("tcp4", addr, 3*time.Second)
		verifier(e)
		conns[j] = c
		defer c.Close()
	}
	var wg sync.WaitGroup
	start := make(chan struct{})
	temps := make([]int64, N)
	for j, c := range conns {
		wg.Go(func() {
			<-start
			for i := j; i < N; i += len(conns) {
				c.SetDeadline(time.Now().Add(5 * time.Second))
				ts := time.Now()
				verifier(services.Ecrire(c, req[i]))
				recu, e := services.Lire(c)
				temps[i] = time.Since(ts).Nanoseconds()
				verifier(e)
				sortie[i] = recu
			}
		})
	}
	debut := time.Now()
	close(start)
	wg.Wait()
	elapsed := time.Since(debut).Nanoseconds()
	for i := range sortie {
		if sortie[i] != attendu[i] {
			panic(fmt.Sprintf("réponse incorrecte ligne %d", i))
		}
	}
	json.NewEncoder(os.Stdout).Encode([]any{elapsed, temps})
}
func main() {
	durable := os.Args[3] == "file" || os.Args[3] == "rejeu"
	if os.Args[1] == "client" && os.Args[3] == "rafales" {
		rafales(os.Args[2])
		return
	}
	if os.Args[1] == "serveur" {
		temoin(os.Args[2], durable)
	} else {
		mesure(os.Args[2], durable)
	}
}

// Cent connexions ouvertes du début à la fin. Seul le nombre de clients
// actifs change. Chaque phase exige tous ses reçus avant la suivante.
func rafales(addr string) {
	var conns [100]net.Conn
	for j := range conns {
		c, e := net.DialTimeout("tcp4", addr, 3*time.Second)
		verifier(e)
		conns[j] = c
		defer c.Close()
	}
	temps := make([]int64, N)
	req, attendu, sortie := make([]string, N), make([]string, N), make([]string, N)
	for i := range req {
		id := fmt.Sprintf("%08d", i)
		req[i] = os.Getenv("SIALORS_CLE_RESEAU") + "\t" + id + "\t" + id + strings.Repeat("x", 14)
		attendu[i] = "OK " + id
		if len(req[i]) != 64 {
			panic("taille")
		}
	}
	debut := time.Now()
	base := 0
	for _, phase := range [][2]int{{1, 40}, {8, 40}, {32, 40}, {100, 80}, {8, 40}, {1, 40}} {
		n, tours := phase[0], phase[1]
		var groupe sync.WaitGroup
		depart := make(chan struct{})
		for j, c := range conns[:n] {
			groupe.Go(func() {
				<-depart
				for k := range tours {
					i := base + j + k*n
					verifier(c.SetDeadline(time.Now().Add(5 * time.Second)))
					ts := time.Now()
					verifier(services.Ecrire(c, req[i]))
					lu, err := services.Lire(c)
					temps[i] = time.Since(ts).Nanoseconds()
					verifier(err)
					sortie[i] = lu
				}
			})
		}
		close(depart)
		groupe.Wait()
		base += n * tours
	}
	duree := time.Since(debut).Nanoseconds()
	if base != N {
		panic("volume")
	}
	for i, v := range sortie {
		if v != attendu[i] {
			panic("accusé incorrect")
		}
	}
	verifier(json.NewEncoder(os.Stdout).Encode([]any{duree, temps}))
}
