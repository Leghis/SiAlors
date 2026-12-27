"""Comparer la cible native à SIA2, y compris les refus et les limites."""

import argparse
import hashlib
import json
from pathlib import Path
import random
import shutil
import subprocess
import tempfile
import sys

RACINE = Path(__file__).resolve().parents[1]
NATIFS = ("conduite", "energie", "ondes", "relief", "rosace", "tournesol", "trajectoire", "triangle")
ISOLE = {"PATH": "/sans-outils", "LC_ALL": "C"}


def empreinte(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()


def commande(*args, accepte=(0,), **options):
    r = subprocess.run(list(map(str, args)), capture_output=True, timeout=60, **options)
    if r.returncode not in accepte:
        raise RuntimeError((str(args)[:180], r.returncode, r.stderr[:400], r.stdout[:180]))
    return r


def script(*lignes):
    return "programme calcul\n  " + "\n  ".join(lignes) + "\nfin\n"


def modeles():
    exemples = RACINE / "exemples/panorama"
    for nom in NATIFS:
        yield nom, (exemples / (nom + ".sialors")).read_text()
    yield "voie_libre", (exemples / "conduite.sialors").read_text().replace("attente = 46", "attente = 0")
    yield "saluer", (RACINE / "projets/programmes/demarrage/principal.sialors").read_text()
    yield (
        "recursion",
        """fonction sommeDescendante(n : entier) : entier
  si n = 0 alors
    retourner 0
  fin
  retourner n + sommeDescendante(n - 1)
fin
programme calcul
  afficher sommeDescendante(62)
fin
""",
    )
    yield (
        "tests",
        """fonction quart(n : entier) : entier = quotient(n + 3, 4)

programme calcul
  afficher quart(7)
fin

test "Deux rangs"
  vérifier quart(8) = 2
fin
""",
    )
    yield (
        "ordre",
        script(
            'soit texteA = "un écho : ??/ 100% <&> — 🛶"',
            "afficher texteA",
            "afficher taille(texteA)",
            'afficher texteA < "été sur le canal"',
            'afficher texteA != "un écho : ??/ 100% <&> — 🛶"',
            'afficher "côte " + texte(9)',
            "afficher texte(vrai)",
        ),
    )
    yield (
        "listes",
        script(
            'soit villes = ["Lac", "Forêt", "Île"]',
            "afficher villes[2]",
            "afficher taille(villes)",
            "pour chaque lieu dans villes",
            '  afficher "- " + lieu',
            "fin",
            "soit xs = intervalle(-8, 9)",
            "afficher xs[1]",
            "afficher taille(xs)",
        ),
    )
    yield (
        "exact",
        script(
            "afficher -1.55 * 3.0",
            "afficher 1.0 / -8.0",
            "afficher texte(-1.300001)",
            "afficher 1.000001 - 0.000001",
            "afficher 9223372036854.775807 * 1.0",
            "afficher 2 * -1.8",
            "afficher 0.8 / 2",
            'afficher "A" + "bc"',
        ),
    )
    yield (
        "bornes",
        script(
            "soit m = -9223372036854775807 - 1",
            "afficher m",
            "afficher m % -1",
            "afficher m / 1",
            "afficher -18 % 7",
            "afficher quotient(-9, 2)",
            "afficher faux et 1 / 0 = 1",
            "afficher vrai ou 1 / 0 = 1",
        ),
    )
    yield (
        "conditions",
        script(
            "variable total = 0",
            "pour chaque k dans intervalle(-60, 60)",
            "  si k % 3 = 0 alors",
            "    total devient total + k",
            "  sinon",
            "    total devient total - k",
            "  fin",
            "fin",
            "afficher total",
        ),
    )
    yield (
        "extremes",
        script(
            "variable somme = 0",
            "pour chaque i dans intervalle(0, 100000)",
            "  somme devient somme + i",
            "fin",
            "afficher somme",
        ),
    )
    yield "vide", script("pour chaque x dans intervalle(8, 8)", '  afficher "jamais"', "fin")
    yield "unicode", script('afficher "guillemets \\" et barre \\\\ ?"', 'afficher taille("a🦀z")')
    # Entrées différentes dans chaque branche. Les deux lanceurs et le C
    # reçoivent exactement le même programme, sans accès aux fichiers.
    rng = random.Random(8127)
    for serie in range(4):
        ops = []
        for _ in range(60):
            a, b = rng.randint(-99999999, 99999999), rng.randint(1, 99999)
            ops += [
                f"afficher {a} {rng.choice(['+', '-', '*', '%', '<', '>', '<=', '>=', '!=', '='])} {b}",
                f"afficher quotient({a}, {b})",
            ]
        yield "expressions" + str(serie), script(*ops)


def refus():
    m = "(-9223372036854775807 - 1)"
    tests = [
        ("addition", "9223372036854775807 + 1", "64 bits"),
        ("produit", "-9223372036854775807 * 2", "64 bits"),
        ("soustraction", m + " - 1", "64 bits"),
        ("oppose", "-" + m, "capacité"),
        ("zero", "7 / 0", "zéro"),
        ("reste", "8 % 0", "zéro"),
        ("minimum", m + " / -1", "64 bits"),
        ("quotient", "quotient(" + m + ", -1)", "capacité"),
        ("entier", "3 / 2", "division inexacte"),
        ("fraction", "2.0 / 3.0", "aucun arrondi"),
        ("million", "0.000001 * 0.000001", "aucun arrondi"),
        ("centimes", "0.000001 / 2", "aucun arrondi"),
        ("tropgrand", "9223372036854.775807 * 2.5", "64 bits"),
        ("indice", "[1, 2][2]", "indice hors limites"),
        ("intervalle", "taille(intervalle(1, -1))", "intervalle"),
        ("collection", "taille(intervalle(0, 100001))", "intervalle"),
    ]
    for nom, expr, raison in tests:
        yield nom, script('afficher "aucune sortie partielle"', "afficher " + expr), raison
    yield "verifier", script('vérifier faux sinon "Pas de place · 100 % ?"'), "Pas de place"
    yield (
        "profondeur",
        """fonction boucle(n : entier) : entier
  retourner boucle(n + 1)
fin
programme calcul
  afficher boucle(1)
fin
""",
        "64 appels",
    )
    yield (
        "volume",
        script(
            'variable x = "abcdefgh"',
            "pour chaque k dans intervalle(0, 18)",
            "  x devient x + x",
            "fin",
            "afficher x",
        ),
        "sortie supérieure",
    )
    yield (
        "memoire",
        script(
            'variable x = "abcdefgh"',
            "pour chaque k dans intervalle(0, 23)",
            "  x devient x + x",
            "fin",
            "afficher taille(x)",
        ),
        "budget mémoire",
    )
    yield "temps", script("tant que vrai", "  vérifier vrai", "fin"), "budget d’opérations"
    yield "borne", script("pour chaque k dans intervalle(-1, 100000)", "  afficher k", "fin"), "intervalle"


def comparer(base, mode, compiler=True, controles=None):
    bin = RACINE / "bin"
    source = base / "calcul.sialors"
    app, c = base / "application", base / "calcul.c"
    total = comparaisons = variantes = 0
    temoin = {}
    for nom, code, raison in [*((n, s, "") for n, s in modeles()), *refus()]:
        total += 1
        print(nom, flush=True)
        source.write_text(code, encoding="utf-8")
        commande(bin / "siac", "emettre-c", source, c, cwd=base, env=ISOLE)
        if compiler:
            commande(bin / "siac", "natif", source, app, cwd=base, env=ISOLE)
        else:
            commande("/usr/bin/cc", "-std=c11", *mode, c, "-o", app, cwd=base)

        if controles:
            dossier = controles / nom
            dossier.mkdir()
            shutil.copy2(source, dossier / source.name)
            (dossier / "source.sha256").write_text(empreinte(c) + "\n")

        def controle(*args):
            nonlocal comparaisons
            a = commande(
                bin / "siac", "--json", "executer", source, *args, accepte=(0, 2), cwd=base, env=ISOLE
            )
            b = commande(app, "--json", *args, accepte=(0, 2), cwd=base, env=ISOLE)
            ref = json.loads(a.stdout)
            fourni = json.loads(b.stdout)
            if controles:
                n = str(args[-1]) if args else "defaut"
                (dossier / (n + "-" + str(a.returncode) + ".json")).write_bytes(a.stdout)
            if (
                a.stdout != b.stdout
                or ref != fourni
                or a.returncode != b.returncode
                or a.stderr
                or b.stderr
            ):
                raise AssertionError((nom, args, str(ref)[-320:], str(fourni)[-320:]))
            comparaisons += 1
            return ref

        r = controle()
        temoin[nom] = dict(
            sourceC=empreinte(c), reponse=hashlib.sha256(json.dumps(r, sort_keys=True).encode()).hexdigest()
        )
        brut = commande(app, cwd=base, env=ISOLE, accepte=(0, 2))
        copie = commande(bin / "siac", "executer", source, cwd=base, env=ISOLE, accepte=(0, 2))
        if (brut.returncode, brut.stdout, brut.stderr) != (copie.returncode, copie.stdout, copie.stderr):
            raise AssertionError((nom, brut.stderr[:200], copie.stderr[:200]))
        if raison:
            assert raison in r["erreur"] and brut.returncode == 2 and not brut.stdout, (nom, r)
        else:
            assert not brut.returncode and brut.stdout.decode() == r["sortie"]
            n = r["operations"]
            exact = controle("--budget", n)
            assert exact["sortie"] == r["sortie"] and exact["operations"] == n
            if n > 1:
                assert "budget d’opérations" in controle("--budget", n - 1)["erreur"]
            for limite in {1, 2, 3, 7, 15, max(1, n // 2)}:
                if limite < n - 1:
                    controle("--budget", limite)
            variantes += 1
        c.unlink()
        app.unlink()
    return dict(
        programmes=total, calculs=variantes, refus=total - variantes, comparaisons=comparaisons, cas=temoin
    )


def limites(base):
    bin = RACINE / "bin"
    source = base / "calcul.sialors"
    app = base / "programme"
    refuse = []
    for f in sorted((RACINE / "exemples/panorama").glob("*.sialors")):
        if f.stem not in NATIFS:
            refuse.append(f)
    refuse.extend([RACINE / "projets/services/relais", RACINE / "exemples/support/avant.sialors"])
    for f in refuse:
        p = commande(bin / "siac", "natif", f, app, accepte=(2,), cwd=base)
        assert "native" in p.stderr.decode() and not app.exists(), (f, p.stderr[:130])
    for code in [
        script("afficher 1") + 'test "Erreur"\n  vérifier faux\nfin\n',
        script("afficher inconnu"),
        script('afficher "a" + 2'),
        script("requiert horloge", "afficher horloge()"),
        "fonction jamais(s : entier) : flottant = flottant(s)\n" + script("afficher 4"),
    ]:
        source.write_text(code)
        commande(bin / "sialors", "emettre-c", source, app, accepte=(2,), cwd=base)
        assert not app.exists()
    code = script("afficher 42")
    source.write_text(code)
    cible = base / "garder"
    cible.write_text("inchangé")
    app.symlink_to(cible)
    for op in ("emettre-c", "natif"):
        for existant in (app, cible):
            commande(bin / "siac", op, source, existant, accepte=(2,), cwd=base)
            assert cible.read_text() == "inchangé" and app.is_symlink()
    app.unlink()
    for nom in ["cc", "gcc", "clang"]:
        (base / nom).write_text("#!/bin/sh\nexit 1\n")
        (base / nom).chmod(0o700)
    commande(
        bin / "sialors", "natif", source, app, cwd=base, env={"PATH": str(base), "CC": str(base / "cc")}
    )
    assert commande(app, env=ISOLE, cwd=base).stdout == b"42\n"
    for option in ["-1", "0", "10000001", "9999999999999999999", "1.0", "1x", ""]:
        assert not commande(app, "--budget", option, env=ISOLE, cwd=base, accepte=(2,)).stdout
    assert not commande(app, "--budget", "18", "--budget", "1", env=ISOLE, cwd=base, accepte=(2,)).stdout
    return len(refuse)


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Conserver les assertions de validation.")
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--releve", type=Path)
    p.add_argument("--exporter", type=Path)
    p.add_argument("--sanitizers", action="store_true")
    a = p.parse_args()
    if a.exporter:
        a.exporter.mkdir()
    with tempfile.TemporaryDirectory(prefix="si calcul ") as t:
        stats = comparer(
            Path(t),
            [
                "-O1",
                "-g",
                "-fsanitize=undefined,bounds"
                if sys.platform == "darwin"
                else "-fsanitize=address,undefined",
                "-fno-sanitize-recover=all",
            ],
            not a.sanitizers,
            a.exporter,
        )
        stats["horsCible"] = limites(Path(t))
    if not a.releve:
        assert stats == json.loads(
            (Path(__file__).resolve().parents[1] / "docs/mesures/calculs-v2.json").read_bytes()
        )
    else:
        a.releve.write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n")
    print({k: v for k, v in stats.items() if k != "cas"})
