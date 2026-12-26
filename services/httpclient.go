package services

import (
	"crypto/tls"
	"net/http"
	"time"
)

var transport = &http.Transport{TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS12}, MaxIdleConns: 32, IdleConnTimeout: 10 * time.Second}
var clientHTTP = &http.Client{Transport: transport, Timeout: 5 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}

// Pour une livraison, la file décide elle-même des tentatives. Un POST
// portant Idempotency-Key ne doit pas être relancé par le transport si une
// connexion réutilisée se coupe avant de renvoyer la réponse.
var clientLivraison = &http.Client{
	Transport: &http.Transport{
		TLSClientConfig:   &tls.Config{MinVersion: tls.VersionTLS12},
		DisableKeepAlives: true,
	},
	Timeout: 5 * time.Second, CheckRedirect: clientHTTP.CheckRedirect,
}
