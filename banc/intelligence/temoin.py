import sys, json, time

def calcul(n):
    resultats=[]
    for i in range(10000):
        if n in ("stable","rythme"):
            d=i%47
            xs=[d+3,d+25,d+7,d+26,d+6,d+26,d+8,d+22,d+12,d+28,d+5,d+23,d+4,d+24,d+9,d+27+i%21]
            if min(xs)<0 or max(xs)>10**9:raise ValueError
            if n=="stable":
                def med(j):
                    v=sorted(xs[j-12:j])
                    return (v[5]+v[6]+1)//2
                erreurs=[abs(xs[j]-med(j)) for j in range(12,16)]
                m=med(16)
                r=sorted(erreurs)[-1]
                intervalle=(max(0,m-r),m+r,2*r>m or abs(xs[-1]-m)>r)
                resultats.append(str(m*1000+sum(erreurs)//4))
            else:
                ecarts=[]
                for j in range(2):
                    v=sorted(xs[j::2])
                    m=(v[3]+v[4]+1)//2
                    if not j:centre=m
                    ecarts.extend(abs(x-m) for x in v)
                r=max(2,5*sorted(ecarts)[8])
                resultats.append("1" if abs(d+i*11%37-centre)>r else "0")
        elif n in ("seuils","derive"):
            d=i%53 if n=="seuils" else i*13
            xs=[d+3,d+5,d+4,d+6,d+1,d+7,d+2]
            if min(xs)<0 or max(xs)>10**9:raise ValueError
            m=sorted(xs)[3]
            r=max(4,5*sorted(abs(x-m) for x in xs)[3])
            resultats.append(str(m) if abs(d+i*11%31-m)>r else "-1")
        elif n=="offres":
            q=1+i%50
            propositions=[("A",85,9,50),("B",100+i%31,4,35),("C",118,6,45)]
            montant=0
            for fournisseur,prix,delai,capacite in propositions:
                if not fournisseur or prix<=0 or delai<0 or capacite<0:raise ValueError
                if q<=capacite and delai<=7 and q*prix<=4900:
                    montant=min(montant or q*prix,q*prix)
            resultats.append(str(montant))
        else:
            d=i%47
            xs=[d+3,d+5,d+4,d+6,d+1,d+7,d+2]
            if min(xs)<0 or max(xs)>10**9:raise ValueError
            m=sorted(xs)[3]
            r=max(3,5*sorted(abs(x-m) for x in xs)[3])
            resultats.append("1" if abs(d+i*13%19-m)>r else "0")
    return "\n".join(resultats)+"\n"
sortie = calcul(sys.argv[1])
temps = []
for k in range(35):
    a = time.perf_counter_ns()
    v = calcul(sys.argv[1])
    dt = time.perf_counter_ns()-a
    if v != sortie:
        raise ValueError("écart")
    if k >= 10:
        temps.append(dt)
print(json.dumps([sortie, temps]))
