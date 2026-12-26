import sys, json, time

def calcul(n):
    total = 0
    if n == "cumul":
        for i in range(10000):
            total += i
    elif n == "energie":
        for i in range(-5000, 5000):
            total += i*i
    elif n == "remises":
        promotions = 0
        for i in range(10000):
            prix = i*37 % 9700 + 300
            if prix >= 5000:
                total += prix - 200
                promotions += 1
            else:
                total += prix
        return f"{total}\n{promotions}\n"
    else:
        compte = {}
        for i in range(10000):
            compte[i % 97] = compte.get(i % 97, 0)+1
        return "".join(str(compte[i])+"\n" for i in range(97))
    return str(total)+"\n"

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
