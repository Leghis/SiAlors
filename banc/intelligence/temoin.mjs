import { hrtime } from "node:process";
function calcul(n) {
  const resultats = [];
  for (let i = 0; i < 10000; i++) {
    if (n === "rythme" || n === "stable") {
      const d=i%47, xs=[d+3,d+25,d+7,d+26,d+6,d+26,d+8,d+22,d+12,d+28,d+5,d+23,d+4,d+24,d+9,d+27+i%21];
      if (Math.min(...xs)<0 || Math.max(...xs)>1e9) throw Error();
      if (n==="stable"){
        const med=j=>{
          const v=xs.slice(j-12,j).sort((a,b)=>a-b);
          return Math.floor((v[5]+v[6]+1)/2);
        };
        const erreurs=[];
        for(let j=12;j<16;j++) erreurs.push(Math.abs(xs[j]-med(j)));
        const m=med(16), r=erreurs.sort((a,b)=>a-b)[3];
        const intervalle=[Math.max(0,m-r),m+r,2*r>m || Math.abs(xs[15]-m)>r];
        resultats.push(String(m*1000+Math.floor(erreurs.reduce((s,e)=>s+e,0)/4)));
      }else{
        const ecarts=[];
        let centre;
        for(let j=0;j<2;j++){
          const v=xs.filter((_,k)=>k%2===j).sort((a,b)=>a-b);
          const m=Math.floor((v[3]+v[4]+1)/2);
          if(j===0)centre=m;
          for(const x of v)ecarts.push(Math.abs(x-m));
        }
        const r=Math.max(2,5*ecarts.sort((a,b)=>a-b)[8]);
        resultats.push(Math.abs(d+i*11%37-centre)>r?"1":"0");
      }
    } else if (n === "seuils" || n === "derive") {
      const d = n === "seuils" ? i % 53 : i * 13,
        xs = [d+3,d+5,d+4,d+6,d+1,d+7,d+2];
      if (Math.min(...xs)<0 || Math.max(...xs)>1e9) throw Error();
      const m = xs.sort((a,b)=>a-b)[3];
      const r = Math.max(4, 5 * xs.map(x => Math.abs(x-m)).sort((a,b)=>a-b)[3]);
      resultats.push(Math.abs(d + (i*11%31) - m)>r ? String(m) : "-1");
    } else if (n === "offres") {
      const q = 1 + (i % 50),
        propositions = [
          ["A", 85, 9, 50],
          ["B", 100 + (i % 31), 4, 35],
          ["C", 118, 6, 45],
        ];
      let montant = 0;
      for (const [f, p, j, c] of propositions) {
        if (!f || p <= 0 || j < 0 || c < 0) throw Error();
        if (q <= c && j <= 7 && q * p <= 4900)
          montant = Math.min(montant || q * p, q * p);
      }
      resultats.push(montant);
    } else {
      const d = i % 47,
        xs = [d + 3, d + 5, d + 4, d + 6, d + 1, d + 7, d + 2];
      if (Math.min(...xs) < 0 || Math.max(...xs) > 1e9) throw Error();
      const m = xs.sort((x, y) => x - y)[3],
        r = Math.max(
          3,
          5 * xs.map((x) => Math.abs(x - m)).sort((x, y) => x - y)[3],
        );
      resultats.push(Math.abs(d + ((i * 13) % 19) - m) > r ? 1 : 0);
    }
  }
  return resultats.join("\n") + "\n";
}
const sortie = calcul(process.argv[2]),
  temps = [];
for (let i = 0; i < 35; i++) {
  const a = hrtime.bigint(),
    s = calcul(process.argv[2]),
    t = Number(hrtime.bigint() - a);
  if (s !== sortie) throw Error("écart");
  if (i >= 10) temps.push(t);
}
console.log(JSON.stringify([sortie, temps]));
