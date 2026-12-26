"""Rejouer le même espace en mémoire, sans accès à un projet sur le disque via LSP."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def message(methode, params=None, numero=None):
    d = {"jsonrpc": "2.0", "method": methode, "params": params or {}}
    if numero is not None:
        d["id"] = numero
    corps = json.dumps(d, ensure_ascii=False).encode()
    return f"Content-Length: {len(corps)}\r\n\r\n".encode()+corps


def modifier(nom, source=None, operation="didOpen"):
    doc = {"uri": nom}
    p = {"textDocument": doc}
    if operation == "didOpen":
        doc.update(text=source, languageId="sialors", version=1)
    if operation == "didChange":
        p["contentChanges"] = [{"text": source}]
    return message("textDocument/"+operation, p)


def diagnostics(cli, actions):
    # Une requête initialize supplémentaire n'est pas nécessaire pour séparer
    # les notifications. Une requête inconnue sans effet sert de barrière.
    flux = [message("initialize", numero=0)]
    for i, m in enumerate(actions, 1):
        flux.extend((m, message("sialors/controle", numero=i)))
    flux += [message("shutdown", numero=len(actions)+1), message("exit")]
    b = subprocess.check_output([cli, "editeur"], input=b"".join(flux), timeout=30)
    courant, etats = {}, []
    while b:
        entete, b = b.split(b"\r\n\r\n", 1)
        taille = int(entete.split(b": ")[1])
        d, b = json.loads(b[:taille]), b[taille:]
        if "params" in d:
            assert d["method"] == "textDocument/publishDiagnostics"
            obj = d["params"]
            courant[obj["uri"]] = obj["diagnostics"]
        elif 0 < d.get("id", 0) <= len(actions):
            etats.append(courant.copy())
    assert len(etats) == len(actions)
    return etats


def verifier(binaires):
    sources = sorted((ROOT / "projets").rglob("principal.sialors"))
    assert len(sources) >= 21
    for outil in ["sialors", "siac"]:
        cli = binaires / outil
        for src in sources:
            fichiers = sorted(x for x in src.parent.glob("*.sialors") if x != src) + [src]
            subprocess.check_output([cli, "verifier", src], timeout=8)
            for ordre in (fichiers, fichiers[::-1]):
                etat = diagnostics(cli, [modifier(f.as_uri(), f.read_text()) for f in ordre])[-1]
                for f in fichiers:
                    assert not etat[f.as_uri()], (outil, f, etat[f.as_uri()])
        print(outil, len(sources), "projets du terminal reconnus, dans les deux ordres.")
        for projet, nom, ligne, old, new in [
            ("programmes/devis", "tarif", 12, "retourner montant", 'retourner "x"'),
            ("services/retours", "garantie", 4, "montant > 100.00", "prix_absent > 100.00"),
        ]:
            dossier = ROOT/"projets"/projet
            principal = (dossier/"principal.sialors").as_uri()
            module = (dossier/(nom+".sialors")).as_uri()
            contenu = (dossier/(nom+".sialors")).read_text()
            faux = contenu.replace(old, new)
            assert faux != contenu
            # Le module existe sur le disque et dans un autre dossier ouvert.
            actions = [modifier("file:///ailleurs/"+nom+".sialors", contenu),
                       modifier(principal, (dossier/"principal.sialors").read_text()),
                       modifier(module, contenu), modifier(module, faux, "didChange"),
                       modifier(module, contenu, "didChange"), modifier(module, None, "didClose"),
                       modifier(module, contenu)]
            e = diagnostics(cli, actions)
            assert e[1][principal] and e[5][principal] and not e[5][module], e[5]
            assert all(not e[i][principal] and not e[i][module] for i in (2, 4, 6)), e
            assert e[3][principal] and e[3][module], (outil, e[3])
            assert e[3][module][0]["range"]["start"]["line"] == ligne, e[3]
        # Des modules valides, dont la signature modifiée invalide l’appelant.
        for projet, module, repere, mot in [
            ("programmes/devis", "tarif", "tarif.total(lignes)", "lignes"),
            ("services/retours", "garantie", "garantie.decider(faits)", "decider"),
            ("programmes/offres", "port", "port.Grammes(400)", "Centimes"),
        ]:
            dossier=ROOT/"projets"/projet
            src=(dossier/"principal.sialors").read_text()
            bibli=(dossier/(module+".sialors")).read_text()
            if module=="tarif":
                remplace=bibli[:bibli.index("fonction total")] + "fonction total(lignes : liste(texte)) : entier = taille(lignes)\nfin\n"
            elif module=="garantie":
                remplace=bibli.replace("jours : entier","jours : décimal").replace("jours > 30","jours > 30.00")
            else:
                remplace=bibli.replace("Tarif(Centimes(290))","Tarif(Grammes(290))")
                repere,mot="Tarif(Grammes(290))","Grammes"
            cible=remplace if module=="port" else src
            ligne=next(i for i,x in enumerate(cible.splitlines()) if repere in x)
            col=cible.splitlines()[ligne].index(mot)
            with tempfile.TemporaryDirectory() as tmp:
                principal=Path(tmp)/"principal.sialors"
                dep=Path(tmp)/(module+".sialors")
                principal.write_text(src)
                dep.write_text(remplace)
                resultat=subprocess.run([cli,"--json","verifier",principal],text=True,capture_output=True,timeout=8)
                assert resultat.returncode==2, resultat
                r=json.loads(resultat.stdout)
                cible_fichier=dep if module=="port" else principal
                assert (r["fichier"],r["ligne"],r["colonne"])==(cible_fichier.name,ligne+1,col+1), r
                autre=(principal.parent/"second.sialors").as_uri()
                pr,mi=principal.as_uri(),dep.as_uri()
                e=diagnostics(cli,[modifier(mi,bibli),modifier(pr,src),modifier(autre,src),
                    modifier(mi,remplace,"didChange"),modifier(mi,bibli,"didChange"),
                    modifier(pr,None,"didClose"),modifier(mi,remplace,"didChange")])
                assert e[3][pr] and e[3][autre] and bool(e[3][mi])==(module=="port"), e[3]
                diag=e[3][cible_fichier.as_uri()][0]
                assert diag["message"]==r["erreur"] and diag["range"]["start"]=={"line":ligne,"character":col}, diag
                assert not any(e[4].values()) and not e[5][pr] and not e[6][pr] and e[6][autre], e[4:]
                dep.write_text(bibli)
                subprocess.check_output([cli,"tester",principal],timeout=8)
        print(outil, "signatures modifiées, deux appelants, correction puis tests des trois projets.")
        nom = "file:///atelier/prix.sialors"
        src = 'type Grammes = entier\ntype Centimes = entier\nfonction lire(x:Grammes):entier=x.valeur\nprogramme essai\n  vérifier "📦" = "📦" et lire(Centimes(1)) = 1\nfin'
        erreur = diagnostics(cli, [modifier(nom, src)])[0][nom][0]
        debut = src.splitlines()[4].split("Centimes")[0]
        assert erreur["range"]["start"] == {"line": 4, "character":len(debut.encode("utf-16-le"))//2}, erreur
        assert "Grammes attendu, reçu Centimes" in erreur["message"], erreur
        print(outil, "modification, fermeture, isolement, réouverture et colonnes UTF-16 contrôlés.")


if __name__ == "__main__":
    verifier(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT/"bin")

