.PHONY: all executable test mesure site atelier verifier comparer
all: executable site

executable: coeur
	mkdir -p bin
	go build -buildvcs=false -trimpath -ldflags="-s -w" -o bin/sialors ./cmd/sialors

test:
	go vet ./...
	go test -race -cover ./...

mesure:
	go test ./moteur -run='^$$' -bench=. -benchmem -benchtime=500ms -count=10

comparer: executable
	go build -trimpath -o bin/mesurer ./banc
	cd banc && python3 experience.py

atelier:
	./scripts/wasm.sh

site: executable
	cd site && npm ci && npm run build

verifier: all test
	./scripts/verifier.sh
	python3 scripts/flux.py
	python3 scripts/workflow.py
	python3 scripts/evaluer_boutique.py
	python3 scripts/evaluer_ia.py
	python3 scripts/assistance.py
	python3 scripts/preuves.py
	python3 scripts/programmes.py
	python3 scripts/services.py
	python3 -B scripts/achats.py
	python3 -B scripts/avis.py
	python3 -B scripts/supervision.py
	python3 -B scripts/amorce.py
	python3 -B scripts/autonomie.py
	python3 -B scripts/parite_editeurs.py
	cd site && node tests/projets.mjs
	cd site && npm test && node tests/animation.mjs && node tests/atelier.mjs && node tests/parcours.mjs && node tests/edition.mjs && node tests/natif.mjs && node tests/agents.mjs && node tests/relecture.mjs && node tests/defis.mjs && node tests/programmes.mjs && node tests/bases.mjs && node tests/retours.mjs && node tests/types.mjs && node tests/services.mjs && node tests/boutique.mjs && node tests/achats.mjs && node tests/edition10.mjs && node tests/pages.mjs

.PHONY: duel
duel: executable
	go build -trimpath -o bin/mesurer ./banc
	cd banc && python3 -B duel.py
	SIALORS_DUEL=1 go test -count=1 ./banc -run '^TestDuel$$'

.PHONY: programmes
programmes: executable
	go build -trimpath -o bin/programmes ./banc/programmes
	cd banc/programmes && python3 mesurer.py

.PHONY: services
services: executable
	go build -trimpath -o bin/mesurer-services ./banc/services
	python3 -B banc/services/mesurer.py

.PHONY: coeur
coeur: atelier
	mkdir -p bin
	go build -buildvcs=false -trimpath -ldflags="-s -w" -o bin/machine ./cmd/siac
	@d=$$(mktemp -d bin/amorce.XXXXXXXX) && trap 'rm -rf "$$d"' EXIT && bin/machine amorcer compilateur/amorce.sio "$$d/siac" && mv -f "$$d/siac" bin/siac1
	go build -buildvcs=false -tags sia2 -trimpath -ldflags="-s -w" -o bin/machine2 ./cmd/sialors
	@d=$$(mktemp -d bin/amorce.XXXXXXXX) && trap 'rm -rf "$$d"' EXIT && bin/machine2 amorcer compilateur/independant.sia "$$d/siac" && mv -f "$$d/siac" bin/siac

.PHONY: intelligence
intelligence: executable
	go build -trimpath -o bin/mesurer-ia ./banc/intelligence
	cd banc/intelligence && python3 -B mesurer.py

.PHONY: qualifier comparer-compilateurs
qualifier: verifier
	SIALORS_TEST_SIA2=1 go test -race -count=1 ./services
	SIALORS_TEST_SIA2=1 python3 -B scripts/services.py
	SIALORS_TEST_SIA2=1 python3 -B scripts/achats.py
	./scripts/verification-mac.sh
	./scripts/independance.sh

comparer-compilateurs: comparer
	@d=$$(mktemp -d bin/mesure.XXXXXXXX) && trap 'rm -rf "$$d"' EXIT && go run ./banc/autonomie > "$$d/interne.json" && mv -f "$$d/interne.json" docs/mesures/autonomie.json && go run ./banc/autonomie phases > "$$d/phases.json" && mv -f "$$d/phases.json" docs/mesures/phases.json

.PHONY: flux
flux: executable
	go build -trimpath -o bin/mesurer-flux ./banc/flux
	cd banc/flux && python3 -B mesurer.py

.PHONY: traduction-native
traduction-native:
	@# Première passe pour la grammaire, seconde pour ses profils vérifiés.
	SIALORS_GENERER_SOCLE=1 go test ./programme -count=1 -run '^TestImageNative$$'
	SIALORS_GENERER_SOCLE=1 go test ./programme -count=1 -run '^TestImageNative$$'
	go test ./programme -count=1 -run '^Test(ImageNative|TraductionNative)'

.PHONY: verifier-v2
verifier-v2: executable extension installateur
	python3 -B scripts/cible_c.py
	python3 -B scripts/supervision.py
	python3 -B scripts/retours.py
	python3 -B scripts/avis.py
	python3 -B scripts/avis_lot.py
	python3 -B scripts/envois.py
	python3 -B scripts/echeances.py
	python3 -B scripts/boutique_retours.py
	go build -buildvcs=false -trimpath -o bin/donnees ./banc/donnees
	go build -buildvcs=false -trimpath -o bin/vigilance ./banc/vigilance
	python3 -B scripts/preuves-v2.py
	python3 -B banc/destinations/confirmer.py
	python3 -B scripts/parite_editeurs.py
	cd site && npm run build && node tests/projets.mjs
	SIALORS_TEST_SIA2=1 go test -race -count=1 -run 'V2|Relais' ./services
	cd site && node guide-depot.mjs && python3 -B ../scripts/verifier-llms.py && node tests/retours.mjs && node hors-ligne.mjs ../bin/atelier.html && node tests/retours.mjs ../bin/atelier.html && node tests/types.mjs && node hors-ligne.mjs ../bin/types.html --types && node tests/types.mjs ../bin/types.html
	cd site && node tests/avis.mjs && node hors-ligne.mjs ../bin/avis.html --avis && node tests/avis.mjs ../bin/avis.html
	cd site && node tests/vigilance.mjs && node hors-ligne.mjs ../bin/vigilance.html --vigilance && node tests/vigilance.mjs ../bin/vigilance.html
	cd site && node tests/echeances.mjs && node hors-ligne.mjs ../bin/echeances.html --echeances && node tests/echeances.mjs ../bin/echeances.html
	cd site && node tests/relais.mjs && node hors-ligne.mjs ../bin/relais.html --relais && node tests/relais.mjs ../bin/relais.html
	cd site && node hors-ligne.mjs ../bin/essai.html --essai && node tests/essai.mjs ../bin/essai.html
	cd site && node hors-ligne.mjs ../bin/editeur.html --editeur && node tests/local.mjs ../bin/editeur.html
	cd site && npm run test:completion && node tests/completion.mjs ../bin/types.html ../bin/atelier.html ../bin/avis.html ../bin/echeances.html ../bin/relais.html

.PHONY: decisions-distribution
decisions-distribution: executable
	go build -buildvcs=false -trimpath -o bin/donnees ./banc/donnees
	mkdir -p docs/mesures/dev.9-confirmation
	python3 -Bu banc/distribution/decisions.py
	python3 -Bu banc/distribution/decisions.py --sortie docs/mesures/dev.9-confirmation/decisions-distribution-v2.json
	python3 -B banc/distribution/decisions.py --verifier
	python3 -B banc/distribution/decisions.py --verifier --sortie docs/mesures/dev.9-confirmation/decisions-distribution-v2.json

.PHONY: decisions-relais
decisions-relais: executable
	go build -buildvcs=false -trimpath -o bin/donnees ./banc/donnees
	mkdir -p docs/mesures/dev.9-confirmation
	python3 -Bu banc/relais/decisions.py
	python3 -Bu banc/relais/decisions.py --sortie docs/mesures/dev.9-confirmation/decisions-relais-v2.json
	python3 -B banc/relais/verifier.py

.PHONY: donnees requetes
donnees: executable
	go build -buildvcs=false -trimpath -o bin/donnees ./banc/donnees
	mkdir -p docs/mesures/dev.9-confirmation
	python3 -Bu banc/donnees/mesurer.py
	python3 -Bu banc/donnees/mesurer.py --sortie docs/mesures/dev.9-confirmation/donnees-v2.json
	python3 -B banc/donnees/verifier.py

requetes:
	test -n "$$SIALORS_PG_ESSAI"
	mkdir -p docs/mesures/dev.9-confirmation
	SIALORS_MESURES_DONNEES="$(CURDIR)/docs/mesures/requetes-v2.json" go test -count=1 -v -run '^TestChronoRequetesV2$$' ./services
	SIALORS_MESURES_RETOUR=1 SIALORS_MESURES_DONNEES="$(CURDIR)/docs/mesures/dev.9-confirmation/requetes-v2.json" go test -count=1 -v -run '^TestChronoRequetesV2$$' ./services

.PHONY: avis
avis: executable
	go build -buildvcs=false -trimpath -o bin/avis ./banc/avis
	mkdir -p docs/mesures/dev.9-confirmation
	python3 -Bu banc/avis/mesurer.py
	python3 -Bu banc/avis/mesurer.py --sortie docs/mesures/dev.9-confirmation/avis-v2.json
	python3 -B banc/avis/mesurer.py --verifier
	python3 -B banc/avis/mesurer.py --verifier --sortie docs/mesures/dev.9-confirmation/avis-v2.json

.PHONY: vigilance
vigilance: executable
	go build -buildvcs=false -trimpath -o bin/vigilance ./banc/vigilance
	mkdir -p docs/mesures/dev.9-confirmation
	python3 -B banc/vigilance/qualifier.py --reprendre
	python3 -B banc/vigilance/tri.py
	python3 -Bu banc/vigilance/mesurer.py
	python3 -B banc/vigilance/tri.py --sortie docs/mesures/dev.9-confirmation/classement-v2.json
	python3 -Bu banc/vigilance/mesurer.py --sortie docs/mesures/dev.9-confirmation/vigilance-temps-v2.json
	python3 -B banc/vigilance/verifier.py

.PHONY: installateur
installateur:
	mkdir -p bin
	go build -buildvcs=false -trimpath -ldflags="-s -w" -o bin/installer ./cmd/installer

.PHONY: extension
extension: atelier
	mkdir -p bin
	python3 -B scripts/extension.py bin/SiAlors.vsix
