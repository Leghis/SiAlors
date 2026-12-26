"""Lancer depuis banc/intelligence, après la construction du témoin."""
import os, sys, subprocess, json
from statistics import median
from pathlib import Path

temoins = ["SiAlors", "Go", "JavaScript", "Python"]
bilan = {"version": subprocess.check_output(["../../bin/sialors", "version"], text=True).strip(),
         "unite": "ns", "series": 100, "cas": []}
for cas in ["anomalies","offres","stable","rythme","seuils","derive"]:
    mesures = {t: [] for t in temoins}
    attendu = None
    for i in range(4):
        for nom in temoins[i:] + temoins[:i]:
            cmd = {"JavaScript": ["node", "temoin.mjs", cas], "Python": [sys.executable, "temoin.py", cas]}.get(nom, ["../../bin/mesurer-ia", cas, nom])
            s, temps = json.loads(subprocess.check_output(cmd, env={**os.environ, "GOMAXPROCS": "1"}))
            if attendu is None:
                attendu = s
            if attendu != s or len(s.splitlines())!=10000 or len(temps)!=25 or min(temps)<=0:
                raise ValueError((cas, nom, "résultat incohérent"))
            mesures[nom].extend(temps)
    stats = {k: {"p50": median(v), "p95": sorted(v)[94]} for k, v in mesures.items()}
    print(cas,stats)
    bilan["cas"].append(dict(id=cas, dossiers=len(attendu.splitlines()),somme=sum(map(int,attendu.splitlines())), stats=stats, mesures=mesures))
Path("../../docs/mesures/intelligence.json").write_text(json.dumps(bilan, ensure_ascii=False, indent=2)+"\n")
