import sys, json, time

def traiter(s,nom):
    resultat=[]
    for ligne in s.splitlines():
        v=int(ligne)
        if nom=="tarifs":
            resultat.append("-1" if v>2000 else "290" if v<=500 else "490")
        elif nom=="plafond":
            resultat.append(str(min(v,24)))
        elif nom=="alerte":
            resultat.append("vrai" if v>=45 else "faux")
        elif nom=="franchise":
            resultat.append(str(max(0,v-1000)))
        elif nom=="capteurs":
            if not 0 <= v <= 10**9:raise ValueError()
            xs=sorted([101,104,98,100,105,96,102])
            m=xs[3]
            r=max(10,5*sorted(abs(x-m) for x in xs)[3])
            resultat.append("1" if abs(v-m)>r else "0")
        elif nom=="attente":
            resultat.append("0" if v<32 else "1" if v<80 else "2" if v<128 else "3")
        elif nom=="equipes":
            resultat.append("0" if v==0 else "1" if v<=20 else "2" if v<=60 else "4")
        elif nom=="palettes":
            resultat.append(str(v//24))
        elif nom=="garantie":
            resultat.append(str(max(0,30-v)))
        elif nom=="cartons":
            resultat.append(str(v%12))
        elif nom=="thermostat":
            resultat.append(str(max(0,20-v,v-80)))
        elif nom=="report":
            resultat.append(str(v-128 if v>128 else 0))
        elif nom=="stock":
            resultat.append(str(48-v if v<12 else 36-v if v<36 else 0))
        elif nom=="retards":
            resultat.append("0" if v<15 else "1" if v<60 else "2" if v<180 else "3")
        elif nom=="energie":
            resultat.append(str(500+12*v if v<=100 else 1700+(v-100)*18 if v<=600 else 10700+(v-600)*25))
        elif nom=="froid":
            resultat.append("1" if v<2 else "0" if v<=8 else "2" if v<25 else "3")
        elif nom=="expeditions":
            resultat.append(str(290 if v<=50 else 240+v if v<=500 else 740+(v-500)*2 if v<=3000 else 5740+(v-3000)*3))
        else:
            resultat.append(str(0 if v==0 else v*125+490 if v<20 else v*110+250 if v<200 else v*95))
    return "\n".join(resultat)+"\n"

for s in json.load(sys.stdin):
    a=time.perf_counter_ns()
    v=traiter(s,sys.argv[1])
    print(json.dumps([time.perf_counter_ns()-a,v]))
