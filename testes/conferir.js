const fs=require("fs");process.chdir(__dirname+"/..");
eval(["dados","provas","final","porques","conteudo","aulas-es","aulas-pt","aulas-lg","aulas-rl","mais-pt","mais-lg","mais-rl","mais-es"].map(x=>fs.readFileSync(x+".js","utf8")).join("\n")+";globalThis.P=PLANO;globalThis.PV=PROVAS;globalThis.PQ=PROVA_Q;globalThis.PF=PROVA_FOLHA;globalThis.PP=PROVA_PORQUE;globalThis.A=AULAS;globalThis.T=TEMAS;globalThis.MM=MAIS;globalThis.FO=FONTES");
const ids=Object.values(T).flat().map(t=>t[0]);console.log(ids.filter(i=>!A[i]),Object.keys(A).length);
const h=fs.readFileSync("index.html","utf8"),vs=[...h.matchAll(/data-v="([^"]+)"/g)].map(m=>m[1]);const c={},us=new Set;
for(const k in A)for(const b of A[k].b){c[b[0]]=(c[b[0]]||0)+1;if(b[0]=="v"){us.add(b[1]);if(!vs.includes(b[1]))console.log("visual?",k,b[1])}
if(b[0]=="t"&&b[3].some(r=>r.length!=b[2].length))console.log("tabela",k,b[1]);if(b[0]=="o"&&b[3].some(i=>!b[2][i[1]]))console.log("classif",k);if(b[0]=="r"&&(!Array.isArray(b[2])||!b[3]))console.log("r",k)
if(b[0]=="d"&&(!b[1]||!b[2]||!b[3]||!/^[\w-]{11}$/.test(b[4])||!Number.isInteger(b[5])))console.log("dica?",k,b[1]);if(b[0]=="a"&&b[2].some(x=>!x[0]||!/^[\w-]{11}$/.test(x[1])))console.log("vídeo?",k,b[1])}
console.log(c,"visuais sem aula:",vs.filter(v=>!us.has(v)));
for(const p of P)for(const t of Array.isArray(p[3])?p[3]:[])if(Array.isArray(t))for(const d of t[1].split(" ")){const[k,v]=d.split(":");
if(!(/^(simulado|fade|fracos(:\d+)?|(aulas|visuais|erros|cartoes)(:(es|pt|lg|rl))?)$/.test(d)||(k=="prova"&&(PV[v]?.[2]||PV[v]?.[4]))||(k=="gabarito"&&PV[v]?.[3])))console.log("link do plano?",p[0],d)}

for(const p of PV)if(p[4]&&!PQ[p[4]]&&!PF[p[4]])console.log("prova sem questões?",p[0]);
const tags=m=>T[m].flatMap(t=>t[2]);
for(const k in PQ){if(!PV.some(p=>p[4]==k))console.log("prova fora de PROVAS?",k);PQ[k].forEach((q,i)=>{if((q.m?!T[q.m]||!tags(q.m).includes(q.tema):!q.sec)||!q.texto||q.ops.some(o=>!o)||q.ops.length!=PQ[k][0].ops.length||!/^[A-EX]$/.test(q.certa)||(q.certa!="X"&&!q.ops["ABCDE".indexOf(q.certa)]))console.log("questão de prova?",k,i+1)})}
for(const k in PF){const f=PF[k];if(PQ[k]||!PV.some(p=>p[4]==k&&p[2])||f.partes.at(-1)[1]!=f.gab.length||!new RegExp("^["+"ABCDE".slice(0,f.letras)+"X]+$").test(f.gab))console.log("folha de prova?",k)}
for(const k in PP)if(PP[k].length!=PQ[k]?.length||PP[k].some((x,i)=>[x].flat().some(t=>!t)!=(PQ[k][i].certa=="X")))console.log("explicação de prova?",k,PP[k].length,PQ[k]?.length);

/* todo arquivo do site leva o mesmo ?v= para o navegador não misturar versões */
{const l=[...h.matchAll(/(?:src|href)="[\w-]+\.(?:js|css)(\?v=\d+)?"/g)].map(m=>m[1]);if(l.length<15||new Set(l).size!=1||!l[0])console.log("versão dos arquivos?",l.join())}
{const k=P.map(p=>p[4]),t=P.filter(p=>p[1]=="tema").flatMap(p=>[p[2],p[3]]);if(k.some(x=>!x)||new Set(k).size!=k.length)console.log("chave do plano repetida ou ausente");
if(P.some((p,i)=>i&&p[0]<P[i-1][0]))console.log("plano fora de ordem");if(ids.some(i=>t.filter(x=>x==i).length!=1))console.log("tema fora do plano ou repetido",ids.filter(i=>t.filter(x=>x==i).length!=1))}

/* "Entender melhor": cada título existe na aula, cada fonte existe e nenhum texto está vazio. Blocos s, l, c, p e t têm explicação */
{const us=new Set;for(const k in A){const m=MM[k]?.b;if(!m){console.log("aula sem explicação longa?",k);continue}
for(const t in m){if(A[k].b.filter(b=>b[1]==t&&"slcpt".includes(b[0])).length!=1)console.log("título não encontrado?",k,t);const[f,...x]=m[t];for(const c of f?f.split(" "):[]){us.add(c);if(!FO[c])console.log("fonte?",k,t,c)}if(!x.length||x.some(i=>i.length<2||i.length>3||!i[1]||i[2]===""))console.log("explicação vazia?",k,t)}
for(const b of A[k].b)if("slcpt".includes(b[0])&&!m[b[1]])console.log("bloco sem explicação?",k,b[1])}
for(const k in MM)if(!A[k])console.log("explicação de aula que não existe?",k);for(const c in FO)if(!us.has(c)||FO[c].length!=3||!/^https:/.test(FO[c][1]))console.log("fonte sem uso ou incompleta?",c)}
