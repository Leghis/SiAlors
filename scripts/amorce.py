"""Reconstruction par les seuls binaires fournis, sans chaîne de développement."""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
c0 = root / "bin/siac1"
source = root / "compilateur/compilateur.sialors"
env = {"PATH":"/aucun-outil", "LC_ALL":"C"}
def run(*cmd, stdin=b"", rc=0):
    r = subprocess.run(cmd, input=stdin, env=env, capture_output=True, timeout=30)
    assert r.returncode == rc, (cmd, r.stderr[:350])
    return (r.stdout if not rc else r.stderr).decode()

def controle(path):
    run("/usr/bin/codesign", "--verify", "--strict", path)
    return hashlib.sha256(path.read_bytes()).hexdigest()

with tempfile.TemporaryDirectory(prefix="siac-") as dossier:
    os.chdir(dossier)
    c1, c2, c3 = [Path(dossier) / n for n in ("C1","C2","C3")]
    run(c0,"reconstruire",source,c1)
    run(c1,"reconstruire",source,c2)
    assert controle(c0)==controle(c1)==controle(c2)
    print("C0 = C1 = C2", controle(c2))
    run(c2,"reconstruire",source,c2,rc=2)
    app=Path(dossier)/"app"
    programme = Path("calcul.sialors")
    programme.write_text('programme calcul\n  afficher (7 + 4) * 3 + 0\nfin\n')
    ir = run(c2,"instructions",programme)
    assert "n0|" not in ir
    run(c2,"compiler",programme,app)
    assert run(app) == "33\n"
    assert "afficher" not in ir
    controle(app)
    autre = Path("modifie.sialors")
    s = source.read_text().replace("fonction nombre(", 'fonction prefixe() : texte\n  retourner "Autorisation requise"\nfin\n\nfonction nombre(')
    autre.write_text(s.replace('"permission manquante · requiert', 'prefixe() + " · requiert'))
    run(c2,"reconstruire",autre,c3)
    assert controle(c3)!=controle(c2)
    run(c3,"reconstruire",autre,"C4")
    assert controle(Path("C4"))==controle(c3)
    mauvais = 'utiliser fichiers\nprogramme lecture_test\n  afficher fichiers.lire("stock.csv")\nfin\n'
    programme.write_text(mauvais)
    for cli,texte in [(c2,"permission manquante"),(c3,"Autorisation requise")]:
        message=run(cli,"compiler",programme,"refus",rc=2)
        assert texte in message and "stock.csv" in message and "ligne 3" in message and not Path("refus").exists()
        demande={"jsonrpc":"2.0","method":"textDocument/didOpen","params":{"textDocument":{"uri":"file:///calcul.sialors","text":mauvais}}}
        b=json.dumps(demande).encode()
        flux=run(cli,"editeur",stdin=f"Content-Length: {len(b)}\r\n\r\n".encode()+b)
        diag=json.loads(flux.split("\r\n\r\n",1)[1])["params"]["diagnostics"][0]
        assert diag["range"]["start"]["line"]==2 and diag["message"] in message
    programme.write_text(mauvais.replace("  afficher", '  requiert lecture "stock.csv"\n  afficher'))
    Path("stock.csv").write_text("quantite,12")
    run(c2,"compiler",programme,"lecture")
    run("./lecture",rc=2)
    assert run("./lecture","--lire","stock.csv")=="quantite,12\n"
    print("Optimisation, exécution, fonction et diagnostic modifiés, LSP, lecture et signature conformes.")
