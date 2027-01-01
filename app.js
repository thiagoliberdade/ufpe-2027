{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const CH = "ufpe2027", LET = "ABCDE", PQ = {};
/* Provas do site: guardam a alternativa certa na posição 0, como em Q. `p` devolve a ordem do PDF. */
for (const k in PROVA_Q) PQ[k] = PROVA_Q[k].map((x, i) => { const c = LET.indexOf(x.certa); const [pq, alerta] = [PROVA_PORQUE[k]?.[i] || x.porque].flat(); return { ...x, porque: pq, alerta, id: `p-${k}-${i + 1}`, n: i + 1, nula: x.certa === "X", ops: c < 0 ? x.ops : [x.ops[c], ...x.ops.filter((_, j) => j !== c)], p: x.ops.map((_, j) => j === c ? 0 : j < c ? j + 1 : j) }; }).filter(x => !x.nula);
/* Folha: as anuladas ficam fora da conta; `sec` é a parte da prova */
for (const k in PROVA_FOLHA) { const f = PROVA_FOLHA[k]; PQ[k] = [...f.gab].map((g, i) => { const c = LET.indexOf(g), ls = [...LET.slice(0, f.letras)], pt = f.partes.find(x => i < x[1]); return { id: `p-${k}-${i + 1}`, n: i + 1, folha: 1, sec: pt[0], m: pt[2], nula: g === "X", ops: ls, p: ls.map((_, j) => j === c ? 0 : j < c ? j + 1 : j) }; }).filter(x => !x.nula); }
const TODAS = [...Q, ...Object.values(PQ).flat()], porId = Object.fromEntries(TODAS.map(x => [x.id, x])), nomeProva = t => PROVAS.find(p => p[4] && "prova-" + p[4] === t)?.[0];
/* d: tarefas por data, r: respostas {id:[acertos, erros, última certa?]}, t: tarefas {dia:[...]}, c: cartões {i:[caixa, data]}, s: simulado aberto, h: histórico */
const vazio = () => ({ l: {}, d: {}, r: {}, t: {}, c: {}, s: null, h: [] });
let E = vazio(), gravado = null, CT = null; /* CT: a conta (conta.js), quando o Firebase está configurado */
/* reler o que outra aba deste navegador gravou, para uma não apagar a outra */
const reler = () => { try { const x = localStorage.getItem(CH); if (!x || x === gravado) return false; E = Object.assign(vazio(), JSON.parse(x)); gravado = x; return true; } catch (e) { return false; } };
reler();
const grava = () => { try { const x = JSON.stringify(E); localStorage.setItem(CH, x); gravado = x; } catch (e) {} };
const salvar = () => { acerta(); grava(); CT?.mudou(); };
const mistura = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dataDe = s => { const [a, m, d] = s.split("-"); return new Date(a, m - 1, d); };
const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const dias = (a, b) => Math.round((b - a) / 864e5);
const num = (v, c = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: c });
const chip = x => !MAT[x.m] ? "" : `<span class="chip ${MAT[x.m].tinta}">${MAT[x.m].nome}: ${esc(x.tema)}</span>`;
const marca = (id, ok) => { const r = E.r[id] || [0, 0, 0]; r[ok ? 0 : 1]++; r[2] = ok ? 1 : 0; E.r[id] = r; };

/* tarefas da versão antiga eram por número do dia: só as do diagnóstico continuam iguais */
if (E.t && E.t[0] && !E.d["2026-12-28"]) E.d["2026-12-28"] = E.t[0]; E.t = {};
const TEMA = {}; for (const m in TEMAS) for (const t of TEMAS[m]) TEMA[t[0]] = { id: t[0], m, nome: t[1], tags: t[2], pontos: t[3], cui: t[4] };
const doTema = t => Q.filter(x => x.m === t.m && t.tags.includes(x.tema));
/* um sinal geométrico por matéria: forma e traço, aspas, colunas e conjuntos */
const ICO = Object.fromEntries(Object.entries({ es: "M14 0a14 14 0 1 0 .01 0zM48 48H16A32 32 0 0 1 48 16z", pt: "M0 44V24A20 20 0 0 1 20 4v11a9 9 0 0 0-9 9h10v20zM27 44V24A20 20 0 0 1 47 4v11a9 9 0 0 0-9 9h10v20z", lg: "M24 0 48 14H0zM3 18h9v20H3zM19.5 18h9v20h-9zM36 18h9v20h-9zM0 42h48v6H0z", rl: "M16 8a16 16 0 1 0 .01 0zM32 8a16 16 0 1 0 .01 0z" }).map(([m, d]) => [m, `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`]));
const ROTA = { es: "especificos", pt: "portugues", lg: "legislacao", rl: "logica" }, DE = Object.fromEntries(Object.entries(ROTA).map(([a, b]) => [b, a]));

/* ---------- Dia a dia ---------- */
const PROVA = dataDe("2027-01-24"); let aberto = null;
/* cada tarefa: [texto, detalhe, destinos]. Os destinos viram links em destino() */
const tarefas = p => { if (p[1] !== "tema") return (p[3] || []).map(x => Array.isArray(x) ? [x[0], "", x[1]] : [x]);
  const a = TEMA[p[2]], b = TEMA[p[3]], est = t => [t.nome, MAT[t.m].nome + ", 70 min", "tema:" + t.id];
  return [["Cartões vencidos e erros anteriores", "Revisão, 20 min", "cartoes erros"], est(a), est(b), ["Anotar os erros e rever as explicações", "Fechamento, 20 min", [...new Set([a.m, b.m])].map(m => "erros:" + m).join(" ")]]; };
const FADE = "https://www.fadeconcursos.org.br/concursoufpe2026", SUF = { aulas: ["Aulas", ""], visuais: ["Visuais", "-visuais"], erros: ["Erros", "-treinar-erros"], cartoes: ["Cartões", "-cartoes"] };
const nErros = m => Q.filter(q => q.m === m && E.r[q.id] && !E.r[q.id][2]).length;
/* até cinco temas com menor acerto entre os já respondidos, abaixo do limite em % */
const fracos = lim => Object.values(TEMA).map(t => { const s = TODAS.filter(x => x.m === t.m && t.tags.includes(x.tema)).reduce((s, q) => { const r = E.r[q.id]; return r ? [s[0] + r[0], s[1] + r[0] + r[1]] : s; }, [0, 0]); return { t, n: s[1], v: s[1] ? 100 * s[0] / s[1] : 100 }; }).filter(x => x.n && x.v < lim).sort((a, b) => a.v - b.v).slice(0, 5);
/* um destino vira [rótulo do grupo, [[texto, endereço]]] */
function destino(x) {
  const [k, v] = x.split(":"), mats = Object.keys(ROTA);
  if (k === "tema") { const r = "#" + ROTA[TEMA[v].m]; return ["", [["Estudar", `${r}-aula-${v}`], ["Treinar", `${r}-treinar-${v}`]]]; }
  if (k === "simulado") return ["", [["Abrir simulado", "#simulado"]]];
  if (k === "fade") return ["", [["Site da FADE", FADE]]];
  if ((k === "prova" || k === "gabarito") && PROVAS[v][4]) return ["", k === "prova" ? [[PROVA_FOLHA[PROVAS[v][4]] ? "Marcar respostas" : "Resolver aqui", "#simulado-prova-" + PROVAS[v][4]], ...(PROVA_FOLHA[PROVAS[v][4]] ? [[/\.pdf$/.test(PROVAS[v][2]) ? "Abrir PDF" : "Baixar prova no PCI", PROVAS[v][2]]] : [])] : []];
  if (k === "prova") return ["", [[/\.pdf$/.test(PROVAS[v][2]) ? "Abrir prova" : "Página da prova no PCI", PROVAS[v][2]]]];
  if (k === "gabarito") return ["", [["Gabarito", PROVAS[v][3]]]];
  if (k === "fracos") { const l = fracos(+v || 100); return l.length ? ["Mais fracos até agora", l.map(x => [`${x.t.nome} (${num(x.v, 0)}%)`, `#${ROTA[x.t.m]}-aula-${x.t.id}`])] : Object.keys(E.r).length ? destino("aulas") : ["Responda questões para ver seus temas fracos", [["Abrir simulado", "#simulado"]]]; }
  if (v) return ["", [[`${SUF[k][0]} de ${MAT[v].nome}`, `#${ROTA[v]}${SUF[k][1]}`]]];
  return [SUF[k][0], mats.filter(m => k !== "erros" || nErros(m)).map(m => [MAT[m].nome + (k === "erros" ? ` (${nErros(m)})` : ""), `#${ROTA[m]}${SUF[k][1]}`])];
}
const links = s => { const g = s ? s.split(" ").map(destino).filter(x => x[1].length) : []; return g.length ? `<div class="ir">${g.map(([r, l]) => `<div>${r ? `<span>${r}:</span>` : ""}${l.map(([t, u]) => `<a href="${esc(u)}"${u[0] === "#" ? "" : ' target="_blank" rel="noopener"'}>${esc(t)}</a>`).join("")}</div>`).join("")}</div>` : ""; };
const chaveDia = p => p[4] || p[0], feitas = p => (E.d[chaveDia(p)] || []).filter(Boolean).length;
const pronto = p => p[1] !== "folga" && feitas(p) >= tarefas(p).length, EST = PLANO.filter(p => p[1] === "tema" || p[1] === "prova");
/* Dias de estudo que faltam no plano: cai quando todas as tarefas de um dia são marcadas, seja qual for a data.
   O ritmo compara os dias prontos com os que o calendário pede: até ontem para não atrasar, mais de hoje para adiantar */
function pintaPlano() {
  const h = hoje(), n = EST.filter(pronto).length, r = EST.length - n, ontem = EST.filter(p => dataDe(p[0]) < h).length, ate = EST.filter(p => dataDe(p[0]) <= h).length, d = x => x === 1 ? "1 dia" : x + " dias";
  $("restam").textContent = r; $("restamTxt").textContent = r === 1 ? "dia de estudo para concluir o plano" : r ? "dias de estudo para concluir o plano" : "dias de estudo: plano concluído";
  const falta = EST.find(p => dataDe(p[0]) < h && !pronto(p)), feito = EST.some(p => pronto(p) && dias(h, dataDe(p[0])) === 0), q = $("ritmo");
  const [c, t, x] = !r || h >= PROVA ? [] : n > ate ? ["frente", d(n - ate) + (n - ate === 1 ? " adiantado" : " adiantados"), "Você está à frente do plano."] : n < ontem ? ["atras", d(ontem - n) + " de atraso", `Comece pelo dia ${dataDe(falta[0]).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}.`] : ate ? ["", "Em dia", feito ? "O estudo de hoje está feito." : "Você está no ritmo do plano."] : [];
  q.hidden = !t; q.className = "ritmo " + c; q.innerHTML = t ? `<svg viewBox="0 0 40 40" aria-hidden="true">${c === "atras" ? '<path d="M20 3 39 37H1z"/><path class="v" d="M18 15h4v11h-4zM18 29h4v4h-4z"/>' : c ? '<path d="M20 3 38 21H27v16H13V21H2z"/>' : '<circle cx="20" cy="20" r="15"/>'}</svg><p><b>${t}</b><span>${x}</span></p>${c === "atras" ? `<button data-ir="${chaveDia(falta)}">Abrir esse dia</button>` : ""}` : "";
}
function pintaDia() {
  const h = hoje(), f = dias(h, PROVA), ini = dias(h, dataDe(PLANO[0][0])), est = EST; pintaPlano();
  $("faltam").textContent = Math.max(0, f); $("faltamTxt").textContent = f > 1 ? "dias para a prova" : f === 1 ? "dia para a prova" : f === 0 ? "é hoje. Boa prova!" : "a prova já passou";
  const p = PLANO.find(x => dias(h, dataDe(x[0])) === 0), prox = PLANO.find(x => dataDe(x[0]) > h && x[1] !== "folga");
  $("status").textContent = ini === 1 ? "O plano começa amanhã." : ini > 1 ? `O plano começa em ${ini} dias.` : p && p[1] === "folga" ? `Hoje é folga. Você volta em ${dataDe(prox[0]).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}.` : p && est.includes(p) ? `Dia ${est.indexOf(p) + 1} de ${est.length} do plano.` : f > 0 ? "Semana de revisão, sem tema novo." : "";
  $("tubos").innerHTML = Object.entries(MAT).map(([m, x]) => { const b = Q.filter(q => q.m === m), v = Math.round(100 * b.filter(q => E.r[q.id]?.[2]).length / b.length); return `<a href="#${ROTA[m]}" style="--t:var(--${x.tinta});--h:${v}%"><span class="nm">${x.nome}</span><b>${v}%<small>certas</small></b>${ICO[m]}<i></i></a>`; }).join("");
  $("regua").innerHTML = Array.from({ length: dias(dataDe(PLANO[0][0]), PROVA) + 1 }, (_, i) => { const d = dataDe(PLANO[0][0]); d.setDate(d.getDate() + i); const x = dias(d, PROVA) ? PLANO.find(y => dias(dataDe(y[0]), d) === 0) : null, t = x?.[1] === "tema" ? [x[2], x[3]].map(y => `var(--${MAT[TEMA[y].m].tinta})`) : x?.[1] === "folga" ? ["none", "none"] : x ? ["var(--line)", "var(--line)"] : ["var(--ink)", "var(--ink)"], n = dias(h, d); return `<i class="${n < 0 ? "ido" : n ? "" : "hj"}" style="--a:${t[0]};--b:${t[1]}"></i>`; }).join("");
  if (aberto === null) { aberto = (PLANO.find(x => dataDe(x[0]) >= h && x[1] !== "folga" && !pronto(x)) || p || PLANO[0]); aberto = chaveDia(aberto); /* hoje ou, se já estiver pronto, o próximo dia com tarefa pendente */ }
  $("lista").innerHTML = PLANO.map(p => {
    const d = dataDe(p[0]), n = dias(d, PROVA), quando = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }).replace("-feira", ""), hj = dias(h, d) === 0;
    if (p[1] === "folga") return `<div class="folga"><span class="n">Folga</span><span>${quando}</span></div>`;
    const t = tarefas(p), k = feitas(p), i = est.indexOf(p), tit = p[1] === "tema" ? [p[2], p[3]].map(x => `<span style="--t:var(--${MAT[TEMA[x].m].tinta})">${esc(TEMA[x].nome)}</span>`).join("") : esc(p[2]);
    return `<details data-d="${chaveDia(p)}" ${chaveDia(p) === aberto ? "open" : ""}><summary class="${hj ? "hj" : ""}"><span class="n">${n}</span><span><span class="d">${hj ? "Hoje, " : ""}${quando}${i >= 0 ? `, dia ${i + 1}` : ""}</span><span class="tt">${tit}</span></span><span class="fe">${k}/${t.length}</span></summary><ul class="tar">${t.map((x, j) => `<li><label for="t-${chaveDia(p)}-${j}"><input type="checkbox" id="t-${chaveDia(p)}-${j}" data-j="${j}" ${(E.d[chaveDia(p)] || [])[j] ? "checked" : ""}><span><b>${esc(x[0])}</b>${x[1] ? `<small>${x[1]}</small>` : ""}</span></label>${links(x[2])}</li>`).join("")}</ul></details>`;
  }).join("");
}
$("lista").onchange = e => { const de = e.target.closest("details"), k = de.dataset.d, p = PLANO.find(x => chaveDia(x) === k), a = E.d[k] || []; for (let i = 0; i < tarefas(p).length; i++) a[i] = a[i] || 0; a[e.target.dataset.j] = e.target.checked ? 1 : 0; E.d[k] = a; salvar(); de.querySelector(".fe").textContent = feitas(p) + "/" + tarefas(p).length; pintaPlano(); };
$("ritmo").onclick = e => { const b = e.target.closest("[data-ir]"); if (!b) return; aberto = b.dataset.ir; pintaDia(); const x = $("lista").querySelector(`[data-d="${aberto}"]`); x.scrollIntoView({ block: "center" }); x.querySelector("summary").focus({ preventScroll: true }); };
$("lista").onclick = e => { const s = e.target.closest("summary"); if (s) aberto = s.parentNode.dataset.d; };
$("bCopiar").onclick = async () => { const s = JSON.stringify(E); $("codigo").value = s; try { await navigator.clipboard.writeText(s); $("bMsg").textContent = "Código copiado."; } catch (e) { $("codigo").select(); $("bMsg").textContent = "Copie o texto selecionado abaixo."; } };
$("bColar").onclick = () => { try { let n = JSON.parse($("codigo").value); if (!n || typeof n.r !== "object" || typeof n.c !== "object") throw 0; n = Object.assign(vazio(), n); const na = CT?.entrou(); E = na ? JUNTA(E, n).e : n; salvar(); aberto = null; pintaDia(); $("bMsg").textContent = na ? "Progresso juntado ao da sua conta." : "Progresso carregado."; } catch (e) { $("bMsg").textContent = "Código inválido. Cole o texto completo."; } };

/* ---------- Questão ---------- */
/* provas: __trecho__ sai sublinhado; o texto de leitura abre inteiro só na primeira questão que o usa */
const sub = s => esc(s).replace(/__(.+?)__/g, "<u>$1</u>");
/* alternativa de prova que é figura: "img/arquivo|descrição", com "|larga" no fim se não for um ícone */
const alt = s => { const m = /^(img\/[^|]+)\|([^|]+)(\|larga)?$/.exec(s); return m ? `<img src="${esc(m[1])}" alt="${esc(m[2])}"${m[3] ? ' class="larga"' : ""}>` : sub(s); };
const leitura = (x, repete) => { if (!x.apoio) return ""; const t = `${x.figApoio || ""}<div class="apoio">${sub(x.apoio)}</div>`; return repete ? `<details class="reler"><summary>Reler o texto</summary>${t}</details>` : t; };
const mesmoTexto = x => { const a = x.n > 1 && porId[x.id.replace(/\d+$/, x.n - 1)]; return !!a && (a.apoio === x.apoio || !!x.figApoio && a.figApoio === x.figApoio); };
const nuncia = (x, revela) => `${leitura(x, x.n && (revela || mesmoTexto(x)))}<p class="enun">${sub(x.texto)}</p>${x.fig ? `<div class="fig">${x.fig}</div>` : ""}${x.depois ? `<p class="enun">${sub(x.depois)}</p>` : ""}`;
/* título de cada parte da prova e aviso de questão anulada */
const abre = (ids, i) => { const x = porId[ids[i]], a = i ? porId[ids[i - 1]] : null, pulou = x.n - (a ? a.n : 0) === 2 ? `<p class="nota">Questão ${x.n - 1}: anulada pela banca, fora da conta.</p>` : ""; return pulou + (x.sec && a?.sec !== x.sec ? `<h2 class="parte">${esc(x.sec)}</h2>` : ""); };
const questao = (x, perm, marcada, revela) => `${x.n && !revela ? "" : chip(x)}${nuncia(x, revela)}<div class="ops">${perm.map((o, i) => `<button data-o="${o}" ${revela ? "disabled" : ""} class="${revela ? (o === 0 ? "certa" : o === marcada ? "errada" : "") : o === marcada ? "sel" : ""}"><b>${LET[i]}</b><span>${alt(x.ops[o])}</span></button>`).join("")}</div>`;

/* correção: o que a pessoa marcou, a alternativa certa e a explicação */
const motivo = (x, perm, a) => { const letra = o => LET[perm.indexOf(o)], certa = /^img\//.test(x.ops[0]) ? "" : `: ${sub(x.ops[0])}`;
  return `<div class="porque"><b>${a === 0 ? "Certo" : a === null ? "Você deixou em branco" : `Por que você errou: marcou a ${letra(a)}`}</b>${a === 0 ? "" : `<p>A certa é a <strong>${letra(0)}</strong>${certa}</p>`}${x.porque ? `<p>${esc(x.porque)}</p>` : ""}${x.alerta ? `<p><strong>Atenção:</strong> ${esc(x.alerta)}</p>` : ""}</div>`; };

/* ---------- Contador numérico: cada número leva à etapa (data-i) ---------- */
/* n etapas, i a atual, max a última liberada, cls a classe de cada uma, nome o número mostrado */
const ESTADO = { f: ", respondida", ce: ", certa", er: ", errada" };
const numero = (k, i, { max = Infinity, cls = () => "", nome = k => k + 1, oque = "Questão" }) => `<button data-i="${k}" ${k > max ? "disabled" : ""} ${k === i ? 'aria-current="step"' : ""} aria-label="${oque} ${nome(k)}${ESTADO[cls(k)] || ""}" class="${cls(k)} ${k === i ? "a" : ""}">${nome(k)}</button>`;
const todos = (n, i, o = {}) => Array.from({ length: n }, (_, k) => numero(k, i, o)).join("");
const numeros = (n, i, o) => `<div class="nums" role="group" aria-label="Etapas">${todos(n, i, o)}</div>`;
/* em listas longas, cinco números por vez entre as setas */
const cinco = (n, i, o = {}) => { const de = Math.max(0, Math.min(i - 2, n - 5)), seta = (k, t, r) => `<button data-i="${k}" data-seta ${k < 0 || k >= n || k > (o.max ?? n) ? "disabled" : ""} aria-label="${r}">${t}</button>`;
  return `<div class="num5" role="group" aria-label="Ir para a questão">${seta(i - 1, "‹", "Questão anterior")}${Array.from({ length: Math.min(5, n) }, (_, k) => numero(de + k, i, o)).join("")}${seta(i + 1, "›", "Próxima questão")}</div>`; };
const focaNum = (el, i) => el.querySelector(`[data-i="${i}"]:not([data-seta])`)?.focus({ preventScroll: true });

/* ---------- Matéria: estudar, visuais, treinar, cartões ---------- */
let M = "es", filtro = "tudo", rod = [], ri = 0, rmax = 0; /* rod: rodada do treino, com as respostas; ri: questão na tela; rmax: até onde já foi */
function pintaEstudar() {
  const l = TEMAS[M].map(t => TEMA[t[0]]), n = l.filter(t => E.l[t.id]).length;
  $("p-estudar").innerHTML = `${M === "rl" ? `<div class="dicas"><h2>${TEMAS.rl.flatMap(t => AULAS[t[0]].b).filter(b => b[0] === "d").length} dicas do prof. Sormany</h2><p>Atalhos para resolver mais rápido, com exemplo e o ponto do vídeo em que cada um é ensinado.</p><a href="#logica-dicas">Ver todas as dicas</a></div>` : ""}<h2>Aulas por tema</h2><p>${n} de ${l.length} concluídas. Juntas, elas cobrem todos os itens desta matéria no edital.</p><ol>${l.map(t => { const b = doTema(t), ok = b.filter(x => E.r[x.id]?.[2]).length; return `<li><a href="#${ROTA[M]}-aula-${t.id}"><b>${esc(t.nome)}</b><small>${esc(AULAS[t.id].ed)}</small><small>${ok}/${b.length} questões certas</small><span class="lida ${E.l[t.id] ? "ok" : ""}">${E.l[t.id] ? "Concluída" : "Abrir →"}</span></a></li>`; }).join("")}</ol>`;
}
/* Todas as dicas das aulas de Lógica em uma página, por tema */
function pintaDicas() {
  devolve(); fechaTm(); aulaId = null; const l = TEMAS.rl.map(t => [TEMA[t[0]], AULAS[t[0]].b.filter(b => b[0] === "d")]);
  $("aula").innerHTML = `<p><a href="#logica">Todas as aulas de Lógica</a></p><h1>Dicas do prof. Sormany</h1><p class="ed">${l.reduce((n, x) => n + x[1].length, 0)} atalhos do canal <a href="https://www.youtube.com/@exataspragabaritar" target="_blank" rel="noopener">Exatas pra Gabaritar</a>, reescritos para os assuntos do edital. Cada um leva ao vídeo de onde saiu.</p>${BLOCO.a(["a", "Comece por aqui: aulas sobre a UFPE", UFPE_VIDEO])}${l.map(([t, d]) => `<h2>${esc(t.nome)}</h2><p><a href="#logica-aula-${t.id}">Abrir a aula</a></p>${d.map(b => BLOCO.d(b)).join("")}`).join("")}`;
}
/* Aula: transforma os blocos de aulas-*.js em página */
const rico = s => { const i = s.indexOf("::"); return i < 0 ? esc(s) : `<b>${esc(s.slice(0, i))}:</b>${esc(s.slice(i + 2)).replace(/([.:] )([^.:]{2,48})::/g, "$1<b>$2:</b>")}`; };
const tit = t => t ? `<h2>${esc(t)}</h2>` : "";
const video = (id, s) => `href="https://www.youtube.com/watch?v=${esc(id)}${s ? `&amp;t=${s}s` : ""}" target="_blank" rel="noopener"`, minuto = s => `${s / 60 | 0}min${String(s % 60).padStart(2, "0")}`;
const BLOCO = {
  s: b => tit(b[1]) + `<p>${esc(b[2])}</p>`,
  l: b => tit(b[1]) + `<ul class="pts">${b[2].map(x => `<li>${rico(x)}</li>`).join("")}</ul>`,
  p: b => tit(b[1]) + `<ol class="fluxo">${b[2].map(x => `<li><b>${esc(x[0])}</b>${esc(x[1])}</li>`).join("")}</ol>`,
  t: b => tit(b[1]) + `<table><thead><tr>${b[2].map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${b[3].map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`,
  c: b => tit(b[1]) + `<button data-mem aria-pressed="false">Testar memória</button><div class="mem">${b[2].map(x => `<button data-vira><b>${esc(x[0])}</b><span>${esc(x[1])}</span></button>`).join("")}</div>`,
  e: b => `<p class="exe">${b[1].split(" | ").map(esc).join("<br><br>")}</p>`,
  v: b => `<div data-slot="${esc(b[1])}"></div>`,
  d: b => `<aside class="dica"><small>Dica do prof. Sormany</small><h3>${esc(b[1])}</h3><p>${esc(b[2])}</p><p class="dex"><b>Exemplo:</b> ${esc(b[3])}</p><a ${video(b[4], b[5])}>Ver no vídeo${b[5] ? b[6] ? `, por volta de ${minuto(b[5])}` : `, em ${minuto(b[5])}` : ""}</a></aside>`,
  a: b => tit(b[1]) + `<ul class="pts">${b[2].map(x => `<li><a ${video(x[1])}>${esc(x[0])}</a></li>`).join("")}</ul>${b[3] ? `<p class="nota">${esc(b[3])}</p>` : ""}`,
  r: (b, i) => `<div class="res" data-res="${i}" data-n="0"></div>`,
  o: (b, i) => tit(b[1]) + `<div class="jogo" data-jogo="${i}"></div>`
};
/* "Entender melhor" (mais-*.js): abre embaixo do bloco. O termo que aparece na lista ou na tabela ganha também uma janela (#tm), ao passar o mouse ou tocar */
const maisDe = b => MAIS[aulaId]?.b[b[1]], semLink = k => esc(FONTES[k][0]), linkFonte = k => `<a href="${esc(FONTES[k][1])}" target="_blank" rel="noopener">${semLink(k)}</a>`;
const exemplo = x => x ? `<span class="ex"><b>Exemplo:</b> ${esc(x)}</span>` : "";
const mais = (b, i) => { const m = maisDe(b); return !m ? "" : `<details class="mais" id="mais-${i}"><summary>Entender melhor</summary>${m.slice(1).map((x, k) => `<div id="mais-${i}-${k}">${x[0] ? `<h3>${esc(x[0])}</h3>` : ""}<p>${esc(x[1])}</p>${exemplo(x[2])}</div>`).join("")}<p class="nota">${m[0] ? `Fontes: ${m[0].split(" ").map(linkFonte).join("; ")}.` : "Explicação escrita para o site, a partir do resumo da aula."}</p></details>`; };
const termos = (html, b, i) => { const m = maisDe(b); if (!m) return html;
  return m.slice(1).reduce((h, x, k) => { if (!x[0]) return h; const t = esc(x[0]), bt = `<button class="tm" data-tm="${i}-${k}" aria-haspopup="dialog">${t}</button>`;
    return h.replaceAll(`<tr><td>${t}</td>`, `<tr><td>${bt}</td>`).replaceAll(`<th>${t}</th>`, `<th>${bt}</th>`).replaceAll(`<li><b>${t}</b>`, `<li><b>${bt}</b>`).replaceAll(`<b>${t}:</b>`, `<b>${bt}:</b>`); }, html); };
const fontesDaAula = id => { const l = [...new Set(Object.values(MAIS[id]?.b || {}).flatMap(m => m[0] ? m[0].split(" ") : []))]; return l.length ? `<details class="mais"><summary>Fontes desta aula, comparadas</summary><ul class="pts">${l.map(k => `<li>${linkFonte(k)}. ${esc(FONTES[k][2])}</li>`).join("")}</ul><p class="nota">Os textos foram escritos para o site, com exemplos próprios. Quando as fontes divergem, a explicação avisa.</p></details>` : ""; };
const VIS = [...document.querySelectorAll("[data-v]")], devolve = () => VIS.forEach(v => { $("p-visuais").append(v); });
let aulaId = null, jogos = {};
function resolve(el) {
  const b = AULAS[aulaId].b[el.dataset.res], n = +el.dataset.n, fim = n > b[2].length, max = Math.max(n, +el.dataset.max || 0); el.dataset.max = max;
  el.innerHTML = `<p class="en">${esc(b[1])}</p>${numeros(b[2].length + 1, n - 1, { max: max - 1, oque: "Passo", nome: k => k < b[2].length ? k + 1 : "R", cls: k => k < n ? "f" : "" }).replace('aria-label="Passo R', 'aria-label="Resposta')}${n ? `<ol>${b[2].slice(0, n).map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}${fim ? `<p class="rf">Resposta: ${esc(b[3])}</p><button data-passo="0">Refazer</button>` : `<button data-passo="${n + 1}">${n === 0 ? "Tentei. Ver o 1º passo" : n < b[2].length ? "Próximo passo" : "Ver a resposta"}</button>`}`;
}
function joga(el) {
  const i = el.dataset.jogo, b = AULAS[aulaId].b[i], j = jogos[i] ??= { q: mistura(b[3]), n: 0, a: [] }, certo = k => j.a[k] === j.q[k][1];
  const cont = numeros(j.q.length, j.n, { max: j.a.length, oque: "Item", cls: k => k >= j.a.length ? "" : certo(k) ? "ce" : "er" });
  if (j.n >= j.q.length) { el.innerHTML = `${cont}<p class="it">${j.a.filter((_, k) => certo(k)).length} de ${j.q.length} certas</p><button data-denovo>Jogar de novo</button>`; return; }
  const x = j.q[j.n], r = j.a[j.n]; el.innerHTML = `<span class="nota">${j.n + 1} de ${j.q.length}</span>${cont}<p class="it">${esc(x[0])}</p>${r === undefined ? `<div class="fila">${b[2].map((k, z) => `<button data-cat="${z}">${esc(k)}</button>`).join("")}</div>` : `<p role="status"><b>${r === x[1] ? "Certo:" : `Você marcou ${esc(b[2][r])}. É:`}</b> ${esc(b[2][x[1]])}</p><button class="cheio" data-segue>Seguir</button>`}`;
}
function pintaAula(id) {
  devolve(); fechaTm(); aulaId = id; jogos = {}; const t = TEMA[id], A = AULAS[id], l = TEMAS[M].map(x => x[0]), i = l.indexOf(id);
  $("aula").innerHTML = `<p><a href="#${ROTA[M]}">Todas as aulas de ${MAT[M].nome}</a></p><h1>${esc(t.nome)}</h1><p class="ed"><b>No edital:</b> ${esc(A.ed)}</p>
  <div class="rap"><h2>Em um minuto</h2><ul class="pts">${t.pontos.map(p => `<li>${esc(p)}</li>`).join("")}</ul><p><b>Atenção:</b> ${esc(t.cui)}</p></div>${MAIS[id] ? `<button data-tudo aria-pressed="false">Abrir todas as explicações</button>` : ""}${A.b.map((b, k) => termos(BLOCO[b[0]](b, k), b, k) + mais(b, k)).join("")}${fontesDaAula(id)}
  <div class="pe fila"><button class="cheio" data-lida>${E.l[id] ? "Concluída. Desmarcar" : "Marcar como concluída"}</button><button data-treina="${id}">Treinar ${doTema(t).length} questões</button>${i < l.length - 1 ? `<a href="#${ROTA[M]}-aula-${l[i + 1]}">Próxima: ${esc(TEMA[l[i + 1]].nome)}</a>` : ""}</div>`;
  $("aula").querySelectorAll("[data-slot]").forEach(s => { const v = VIS.find(x => x.dataset.v === s.dataset.slot); v.hidden = false; s.append(v); });
  $("aula").querySelectorAll("[data-res]").forEach(resolve); $("aula").querySelectorAll("[data-jogo]").forEach(joga); telas();
}
$("aula").onclick = e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset, foco = (el, s) => el.querySelector(s)?.focus({ preventScroll: true });
  if (d.tm) { const x = tmDe === b && tmFixo; x ? fechaTm() : abreTm(b, true); }
  else if ("tudo" in d) { const x = b.getAttribute("aria-pressed") !== "true"; $("aula").querySelectorAll("details.mais").forEach(m => { m.open = x; }); b.setAttribute("aria-pressed", x); b.textContent = x ? "Fechar todas as explicações" : "Abrir todas as explicações"; }
  else if ("mem" in d) { const m = b.nextElementSibling, x = m.classList.toggle("esc"); m.querySelectorAll(".vi").forEach(v => v.classList.remove("vi")); b.setAttribute("aria-pressed", x); b.textContent = x ? "Mostrar tudo" : "Testar memória"; }
  else if ("vira" in d) { if (b.parentNode.classList.contains("esc")) b.classList.toggle("vi"); }
  else if (d.passo) { const r = b.closest("[data-res]"); if (d.passo === "0") r.dataset.max = 0; r.dataset.n = d.passo; resolve(r); foco(r, "[data-passo]"); }
  else if (d.i && b.closest("[data-res]")) { const r = b.closest("[data-res]"); r.dataset.n = +d.i + 1; resolve(r); focaNum(r, d.i); }
  else if (d.cat || "segue" in d || "denovo" in d) { const g = b.closest("[data-jogo]"), j = jogos[g.dataset.jogo]; if (d.cat) j.a[j.n] = +d.cat; else if ("segue" in d) j.n++; else delete jogos[g.dataset.jogo]; joga(g); foco(g, "[data-segue],[data-cat],[data-denovo]"); }
  else if (d.i && b.closest("[data-jogo]")) { const g = b.closest("[data-jogo]"); jogos[g.dataset.jogo].n = +d.i; joga(g); focaNum(g, d.i); }
  else if ("lida" in d) { if (E.l[aulaId]) delete E.l[aulaId]; else E.l[aulaId] = 1; salvar(); b.textContent = E.l[aulaId] ? "Concluída. Desmarcar" : "Marcar como concluída"; }
  else if (d.treina) { filtro = d.treina; rod = []; location.hash = ROTA[M] + "-treinar"; }
};
/* Janela do termo: com o mouse, abre ao passar e fecha ao sair; com clique, toque ou teclado, fica até fechar */
let tmDe = null, tmFixo = false, tmRel = 0;
const tmEl = document.createElement("div"); tmEl.id = "tm"; tmEl.hidden = true; tmEl.setAttribute("role", "dialog"); tmEl.setAttribute("aria-label", "Explicação do termo");
function fechaTm(volta) { clearTimeout(tmRel); const d = tmDe; tmDe = null; tmFixo = false; tmEl.hidden = true; d?.removeAttribute("aria-expanded"); if (volta) d?.focus({ preventScroll: true }); }
function abreTm(b, fixo) {
  clearTimeout(tmRel); if (tmDe !== b) tmDe?.removeAttribute("aria-expanded"); tmDe = b; tmFixo = fixo; b.setAttribute("aria-expanded", "true");
  const [i, k] = b.dataset.tm.split("-"), x = maisDe(AULAS[aulaId].b[i])[+k + 1];
  tmEl.innerHTML = `<b>${esc(x[0])}</b><p>${esc(x[1])}</p>${exemplo(x[2])}<div class="fila"><button data-ver="${i}-${k}">Ver com as fontes</button><button data-fecha>Fechar</button></div>`;
  b.after(tmEl); tmEl.hidden = false; tmEl.style.cssText = "left:0;top:0";
  const o = tmEl.offsetParent.getBoundingClientRect(), r = b.getBoundingClientRect(), w = tmEl.offsetWidth, h = tmEl.offsetHeight, baixo = innerHeight - (innerWidth <= 640 ? 64 : 8), sobe = r.bottom + h + 6 > baixo && r.top - h - 6 > 60;
  tmEl.style.left = Math.max(12, Math.min(r.left, document.documentElement.clientWidth - w - 12)) - o.left + "px"; tmEl.style.top = (sobe ? r.top - h - 6 : r.bottom + 6) - o.top + "px";
  if (fixo && !sobe && r.bottom + h + 6 > baixo) scrollBy(0, Math.min(r.bottom + h + 12 - baixo, r.top - 70));
}
$("aula").addEventListener("pointerover", e => { if (e.pointerType !== "mouse") return; if (e.target.closest("#tm")) return clearTimeout(tmRel); const b = e.target.closest("[data-tm]"); if (b && !tmFixo && b !== tmDe) abreTm(b, false); else if (b === tmDe) clearTimeout(tmRel); });
$("aula").addEventListener("pointerout", e => { if (e.pointerType === "mouse" && tmDe && !tmFixo && e.target.closest("#tm,[data-tm]")) { clearTimeout(tmRel); tmRel = setTimeout(fechaTm, 250); } });
addEventListener("keydown", e => { if (e.key === "Escape" && tmDe) fechaTm(true); });
addEventListener("click", e => { const b = e.target.closest?.("#tm button");
  if (b && "fecha" in b.dataset) fechaTm(true);
  else if (b) { const [i] = b.dataset.ver.split("-"), alvo = $("mais-" + b.dataset.ver); $("mais-" + i).open = true; fechaTm(); alvo.scrollIntoView({ block: "center" }); }
  else if (tmDe && !e.target.closest?.("#tm,[data-tm]")) fechaTm(); });
const pega = () => Q.filter(x => x.m === M && (filtro === "tudo" || (filtro === "erros" ? E.r[x.id] && !E.r[x.id][2] : doTema(TEMA[filtro]).includes(x))));
function rodada() {
  const b = mistura(pega()); ri = rmax = 0;
  rod = [...b.filter(x => !E.r[x.id]), ...b.filter(x => E.r[x.id] && !E.r[x.id][2]), ...b.filter(x => E.r[x.id]?.[2])].map(x => ({ x, perm: mistura([0, 1, 2, 3, 4]), m: null })); pintaTreino();
}
function pintaTreino() {
  $("tema").innerHTML = `<option value="tudo">Tudo de ${MAT[M].nome}</option><option value="erros">Meus erros</option>` + TEMAS[M].map(t => `<option value="${t[0]}">${esc(t[1])}</option>`).join(""); $("tema").value = filtro;
  const at = rod[ri]; if (!at) { $("tq").innerHTML = "<p>Nenhum erro pendente nesta matéria.</p>"; return; }
  $("tq").innerHTML = `<div class="rel"><span>Questão ${ri + 1} de ${rod.length}</span>${cinco(rod.length, ri, { max: rmax, cls: k => rod[k].m === null ? "" : rod[k].m === 0 ? "ce" : "er" })}</div>` + questao(at.x, at.perm, at.m, at.m !== null) + (at.m === null ? "" : `<div class="porque" role="status"><b>${at.m === 0 ? "Certo." : "Não foi desta vez."}</b>${esc(at.x.porque)}</div><button class="cheio" id="prox">${ri < rod.length - 1 ? "Próxima" : "Começar outra rodada"}</button>`);
}
$("tema").onchange = e => { filtro = e.target.value; rodada(); };
$("tq").onclick = e => {
  const b = e.target.closest("button"); if (!b) return; const at = rod[ri], topo = () => $("tema").scrollIntoView({ block: "center" });
  if (b.id === "prox") { if (ri < rod.length - 1) { ri++; rmax = Math.max(rmax, ri); pintaTreino(); } else rodada(); return topo(); }
  if (b.dataset.i) { ri = +b.dataset.i; pintaTreino(); focaNum($("tq"), ri); return topo(); }
  at.m = +b.dataset.o; marca(at.x.id, at.m === 0); salvar(); pintaTreino(); $("prox").focus({ preventScroll: true });
};

/* ---------- Simulado ---------- */
const AN = ANALISE({ esc, num, TEMA, ROTA, nomeProva, dono: () => CT?.nome() || "" });
const TIPOS = { rapido: { n: { es: 6, pt: 5, lg: 3, rl: 1 }, min: 30 }, completo: { n: { es: 25, pt: 20, lg: 10, rl: 5 }, min: 240 }, "prova-final": { min: 240 } }; /* prova de PROVA_Q com entrada aqui tem relógio e mostra uma questão por vez */
let rev = null, sair = false, larga = false, pedida = null, fora = false, avisa = false; /* fora: a pessoa fechou a prova sem entregar e está na página dos simulados */
/* prova sem relógio: fim fica nulo e as respostas esperam até a pessoa submeter */
function comecaProva(k) { const l = PQ[k]; E.s = { t: "prova-" + k, ids: l.map(x => x.id), p: l.map(x => x.p), a: l.map(() => null), i: 0, fim: TIPOS["prova-" + k] ? Date.now() + TIPOS["prova-" + k].min * 6e4 : null, k: { g: 0, p: 0 } }; rev = null; pos = 0; sair = larga = fora = false; salvar(); pintaSim(); scrollTo(0, 0); }
function comeca(t) {
  const ids = Object.entries(TIPOS[t].n).flatMap(([m, n]) => { const s = mistura(Q.filter(x => x.m === m)).slice(0, n); return s.sort((a, b) => (a.apoio || "").localeCompare(b.apoio || "")).map(x => x.id); });
  E.s = { t, ids, p: ids.map(() => mistura([0, 1, 2, 3, 4])), a: ids.map(() => null), i: 0, fim: Date.now() + TIPOS[t].min * 6e4, k: { g: 0, p: 0 } }; rev = null; sair = larga = fora = false; salvar(); pintaSim(); scrollTo(0, 0);
}
/* só aqui um resultado entra no histórico e na análise: ao submeter ou quando o tempo acaba */
function termina() {
  acerta(); const s = E.s, mm = {}; if (s.fim && s.a.every(a => a === null) && falta(s) <= 0) { E.s = null; fora = larga = false; salvar(); return pintaSim(); }
  s.ids.forEach((id, i) => { const m = porId[id].sec || porId[id].m; mm[m] ??= [0, 0]; mm[m][1]++; if (s.a[i] === 0) mm[m][0]++; if (s.a[i] !== null) marca(id, s.a[i] === 0); });
  const c = s.a.filter(a => a === 0).length, u = s.fim ? { u: Math.min(TIPOS[s.t].min, Math.max(1, Math.ceil(TIPOS[s.t].min - falta(s) / 6e4))) } : s.k.x ? {} : { u: Math.max(1, Math.ceil(s.k.g / 6e4)) };
  E.h.unshift({ d: Date.now(), t: s.t, c, n: s.ids.length, mm, ...AN.resume(s.ids.map(id => porId[id]), s.a), ...u }); E.h = E.h.slice(0, 100); rev = { ...s, h: E.h[0] }; E.s = null; fora = larga = false; salvar(); pintaSim(); scrollTo(0, 0);
}
/* Cronômetro no canto (#crono). O simulado com limite mostra quanto falta; a prova sem limite, quanto já passou.
   s.k = { g, p }. Com limite: g são os milissegundos já pausados e p, a hora em que pausou (0 se está correndo).
   Sem limite: g é o tempo contado e p é 1 se está pausado; x marca prova começada antes de existir o cronômetro.
   O trecho em andamento fica em `desde`, fora do estado, para o relógio não gerar um envio à conta por segundo. */
let desde = 0, aVista = false;
const falta = s => s.fim + (s.k ? s.k.g : 0) - (s.k?.p || Date.now());
const acerta = () => { const s = E.s, t = Date.now(); if (s && !s.fim) { s.k ??= { g: 0, p: 0, x: 1 }; if (desde) s.k.g += Math.max(0, t - desde); } desde = emProva() && !s.k.p ? t : 0; };
const gasto = s => (s.k?.g || 0) + (desde ? Math.max(0, Date.now() - desde) : 0);
const hms = ms => { const t = Math.floor(ms / 1000); return `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
function relogio() {
  const s = E.s; $("crono").hidden = !s || fora; if (!s) return;
  if (s.fim && falta(s) <= 0) return CT?.espera() ? undefined : termina();
  if (!desde && emProva()) acerta();
  const t = hms(s.fim ? falta(s) : gasto(s)), p = !!s.k?.p; document.querySelectorAll("[data-tempo]").forEach(e => { e.textContent = t; });
  $("cTempo").hidden = $("cPausa").hidden = !aVista; $("cVer").setAttribute("aria-expanded", aVista); $("cVer").title = `${aVista ? "Esconder" : "Mostrar"} cronômetro${p ? " (pausado)" : ""}`;
  $("crono").classList.toggle("pausado", p); $("cPausa").textContent = p ? "Continuar" : "Pausar";
}
$("cVer").onclick = () => { aVista = !aVista; relogio(); };
$("cPausa").onclick = () => {
  const s = E.s, t = Date.now(); if (!s) return;
  if (s.fim) { s.k ??= { g: 0, p: 0 }; if (s.k.p) { s.k.g += t - s.k.p; s.k.p = 0; } else s.k.p = t; } else { acerta(); s.k.p = s.k.p ? 0 : 1; }
  salvar(); relogio();
};
setInterval(relogio, 1000);
/* guarda o tempo antes de a página sumir; em outra aba (o PDF da prova, por exemplo) ele continua contando */
document.addEventListener("visibilitychange", () => { if (document.hidden && desde) { acerta(); grava(); } });
addEventListener("pagehide", () => { if (desde) { acerta(); desde = 0; grava(); } });
const avisaAberta = s => pedida && "prova-" + pedida !== s.t ? `<p class="porque">${s.fim ? "Este simulado" : "Esta prova"} ainda está em andamento. Termine ou feche e descarte para começar outra.</p>` : "";
const CRONO = "O cronômetro fica no canto da tela: clique nele para mostrar ou esconder.", FECHA = '<button data-fecha>Fechar</button>', nomeAberta = s => nomeProva(s.t) || (s.t === "rapido" ? "Simulado rápido" : "Simulado completo");
const cartaoAberta = s => `<div class="aberta"><h2>${esc(nomeAberta(s))}</h2><p>Em andamento: ${s.a.filter(a => a !== null).length} de ${s.ids.length} respondidas.${s.fim ? ` ${s.k?.p ? "Cronômetro pausado" : "O relógio continua"}: <b data-tempo></b>` : ""}</p><div class="fila"><button class="cheio" data-continua>Continuar</button><button data-larga>${larga ? "Confirmar: apagar respostas" : "Descartar"}</button></div><p role="status">${avisa ? "Continue ou descarte antes de começar outro." : ""}</p></div>`;
const opc = s => ({ cls: k => s.a[k] === null ? "" : "f", nome: k => porId[s.ids[k]].n || k + 1 });
/* prova em página única: o contador acompanha a rolagem. `trava` segura o número tocado até a rolagem acabar */
let pos = 0, trava = 0;
const emProva = () => E.s && !E.s.fim && !fora && !$("v-simulado").hidden, pq = i => $("sim").querySelector(`[data-q="${i}"]`);
const pintaPos = () => { const f = document.activeElement?.closest?.("#contP"); $("contP").innerHTML = cinco(E.s.ids.length, pos, opc(E.s)); $("gradeP").innerHTML = todos(E.s.ids.length, pos, opc(E.s)); if (f) focaNum($("contP"), pos); };
const irPara = i => { pos = i; trava = Date.now() + 250; pintaPos(); pq(i).scrollIntoView(); };
addEventListener("scroll", () => { if (!emProva() || Date.now() < trava) return; const y = $("contP").parentNode.getBoundingClientRect().bottom + 40; let i = 0; for (const q of $("sim").querySelectorAll("[data-q]")) { if (q.getBoundingClientRect().top > y) break; i = +q.dataset.q; } if (i !== pos) { pos = i; pintaPos(); } }, { passive: true });
const contador = (s, n) => `<div class="rel"><span id="feitasP">${n} de ${s.ids.length} respondidas</span>${FECHA}<div id="contP" style="flex:1 0 100%">${cinco(s.ids.length, pos, opc(s))}</div></div>`;
const botoesProva = (s, n) => `<div class="grade" id="gradeP" role="group" aria-label="Todas as questões">${todos(s.ids.length, pos, opc(s))}</div><div class="fila" style="margin-top:22px"><button class="cheio" data-fim>${sair ? `Confirmar com ${s.ids.length - n} em branco` : "Submeter e conferir gabarito"}</button><button data-larga>${larga ? "Confirmar: apagar respostas" : "Descartar prova"}</button></div><p class="nota" role="status">${sair ? "Faltam: " + s.a.map((a, i) => a === null ? porId[s.ids[i]].n : 0).filter(Boolean).join(", ") + "." : ""}</p>`;
function pintaSim() { telaSim(); relogio(); }
function telaSim() {
  const ab = E.s, s = fora ? null : ab, el = $("sim"); $("provas").hidden = !!s;
  if (s && !s.fim && porId[s.ids[0]].folha) {
    const n = s.a.filter(a => a !== null).length, pv = PROVAS.find(p => "prova-" + p[4] === s.t), anu = [...PROVA_FOLHA[pv[4]].gab].map((g, i) => g === "X" ? i + 1 : 0).filter(Boolean);
    el.innerHTML = `${avisaAberta(s)}<h1>${esc(pv[0])}</h1><p>Leia as questões no PDF e marque as respostas aqui. Sem limite de tempo: elas ficam salvas neste aparelho. ${CRONO}</p><p><a class="bt" href="${esc(pv[2])}" target="_blank" rel="noopener">Abrir a prova em PDF</a></p>${anu.length ? `<p class="nota">Questão ${anu.join(", ")}: anulada pela banca, fora da conta.</p>` : ""}${contador(s, n)}
    <div class="q folha">${s.ids.map((id, i) => { const x = porId[id], ant = i && porId[s.ids[i - 1]]; return `${ant && ant.sec === x.sec ? "" : `<h2 class="parte">${esc(x.sec)}</h2>`}<div class="pq" data-q="${i}"><h2>${x.n}</h2><div class="ops">${s.p[i].map((o, j) => `<button data-o="${o}" aria-pressed="${o === s.a[i]}" aria-label="Questão ${x.n}, letra ${LET[j]}" class="${o === s.a[i] ? "sel" : ""}"><b>${LET[j]}</b></button>`).join("")}</div></div>`; }).join("")}${botoesProva(s, n)}</div>`; return;
  }
  if (s && !s.fim) {
    const n = s.a.filter(a => a !== null).length;
    el.innerHTML = `${avisaAberta(s)}<h1>${esc(nomeProva(s.t))}</h1><p>Sem limite de tempo. ${CRONO} Suas respostas ficam salvas neste aparelho. Toque de novo em uma alternativa para desmarcar.</p>${contador(s, n)}
    <div class="q">${s.ids.map((id, i) => `${abre(s.ids, i)}<div class="pq" id="pq-${i}" data-q="${i}"><h2>Questão ${porId[id].n}</h2>${questao(porId[id], s.p[i], s.a[i], false)}</div>`).join("")}
    ${botoesProva(s, n)}</div>`; return;
  }
  if (s) {
    const x = porId[s.ids[s.i]], n = s.a.filter(a => a !== null).length;
    el.innerHTML = `${avisaAberta(s)}<div class="rel"><span>Questão ${s.i + 1} de ${s.ids.length}</span>${FECHA}${cinco(s.ids.length, s.i, opc(s))}</div><div class="q">${questao(x, s.p[s.i], s.a[s.i], false)}<div class="fila"><button data-n="-1" ${s.i ? "" : "disabled"}>Anterior</button><button class="cheio" data-n="1" ${s.i < s.ids.length - 1 ? "" : "disabled"}>Próxima</button><button data-fim>${sair ? `Confirmar: ${s.ids.length - n} em branco` : "Entregar"}</button></div><div class="grade" role="group" aria-label="Todas as questões">${todos(s.ids.length, s.i, opc(s))}</div></div>`; return;
  }
  if (rev && !ab) {
    el.innerHTML = `<h1>Resultado</h1>${nomeProva(rev.t) ? `<p><b>${esc(nomeProva(rev.t))}</b></p>` : ""}${AN.um(rev.h, E.h.filter(h => h.d < rev.h.d))}<p style="margin-top:28px"><a class="bt" href="#desempenho">Ver desempenho geral</a></p><div class="fila" style="margin:16px 0 30px">${nomeProva(rev.t) ? `<button class="cheio" data-prova="${rev.t.slice(6)}">Refazer</button><button data-novo>Voltar aos simulados</button>` : "<button class=\"cheio\" data-novo>Novo simulado</button>"}</div>${rev.ids[0].startsWith("p-") ? `<h2>Gabarito</h2>${PROVA_NOSSA[rev.t.slice(6)] ? '<p class="porque"><b>Gabarito não oficial</b>Não encontramos o da banca. As respostas foram resolvidas para este site e podem ter erro. As mais duvidosas trazem “Atenção” na correção.</p>' : ""}${porId[rev.ids[0]].folha ? "<p>A letra grande é a do gabarito oficial. Nas erradas, a sua vem embaixo.</p>" : ""}<div class="grade gab">${rev.ids.map((id, i) => `<a href="#" data-vai="${i}" class="${rev.a[i] === 0 ? "ce" : "er"}" aria-label="Questão ${porId[id].n}, gabarito ${LET[rev.p[i].indexOf(0)]}, ${rev.a[i] === 0 ? "certa" : rev.a[i] === null ? "em branco" : "errada"}"><small>${porId[id].n}</small>${LET[rev.p[i].indexOf(0)]}${porId[id].folha && rev.a[i] !== 0 ? `<small>${rev.a[i] === null ? "–" : LET[rev.p[i].indexOf(rev.a[i])]}</small>` : ""}</a>`).join("")}</div>` : ""}${porId[rev.ids[0]].folha ? `<p><a class="bt" href="${esc(PROVAS.find(p => "prova-" + p[4] === rev.t)[2])}" target="_blank" rel="noopener">Rever no PDF</a></p>` : `<h2>Correção</h2>${PROVA_PORQUE[rev.t.slice(6)] ? "<p>As explicações foram escritas para este site, não são da banca. Onde aparece “Atenção”, o gabarito ou o enunciado tem um ponto discutível.</p>" : ""}<div class="q">${rev.ids.map((id, i) => `<div id="cor-${i}" style="margin-bottom:34px;scroll-margin-top:60px"><b>${porId[id].n || i + 1}. ${rev.a[i] === 0 ? "Certa" : rev.a[i] === null ? "Em branco" : "Errada"}</b><br>${questao(porId[id], rev.p[i], rev.a[i], true)}${motivo(porId[id], rev.p[i], rev.a[i])}</div>`).join("")}</div>`}`; return;
  }
  if (pedida === "final" && !ab) {
    el.innerHTML = `<h1>Simulado final</h1><p>60 questões em 4 horas, na proporção do edital: 20 de Português, 5 de Lógica, 10 de Legislação e 25 de Específicos. Nível difícil.</p><p>As questões foram escritas para este site e não aparecem no treino. Português, Lógica e Legislação seguem os moldes que a FADE usou nas provas da UFPE de 2023. Em Específicos não há prova da FADE para comparar, então as questões seguem os temas do edital.</p><p>Faça de uma vez, sem consulta. O relógio começa quando você tocar no botão e continua se você fechar a página, a não ser que você pause. ${CRONO} Ao entregar, você vê a nota, o gabarito e a explicação de cada questão.</p><div class="fila"><button class="cheio" data-prova="final">Começar o simulado final</button><a href="#simulado">Voltar aos simulados</a></div>`; return;
  }
  if (pedida && !ab) {
    const p = PROVAS.find(x => x[4] === pedida);
    el.innerHTML = `<h1>${esc(p[0])}</h1><p>${PQ[pedida].length} questões${PROVA_FOLHA[pedida] ? "" : ", na ordem do original"}. ${esc(p[1])}</p><p>${PROVA_FOLHA[pedida] ? "As questões ficam no PDF e as respostas você marca aqui. " : "Marque as alternativas e, "}${PROVA_FOLHA[pedida] ? "No fim," : "no fim,"} toque em “Submeter e conferir gabarito”. Não há limite de tempo.</p><div class="fila"><button class="cheio" data-prova="${pedida}">Começar a prova</button><a href="#simulado">Voltar aos simulados</a></div>`; return;
  }
  el.innerHTML = `<h1>Simulado</h1>${ab ? cartaoAberta(ab) : ""}<p>As questões seguem a proporção do edital e são sorteadas do banco de ${Q.length} questões do site. O relógio continua se você sair da página, a não ser que você pause.</p><div class="escolha"><div class="ra"><b>15</b><p>questões em 30 minutos. Bom para o fim do dia.</p><button data-t="rapido">Começar o rápido</button></div><div class="co"><b>60</b><p>questões em 4 horas, como na prova.</p><button data-t="completo">Começar o completo</button></div></div><div class="aberta"><h2>Simulado final</h2><p>60 questões inéditas e difíceis em 4 horas, nos moldes da FADE. Guarde para 17/01.</p><p style="margin:10px 0 0"><a class="bt" href="#simulado-prova-final">Ver o simulado final</a></p></div>${AN.previa(E.h)}`;
}
$("sim").onclick = e => {
  const g = e.target.closest("[data-vai]"); if (g) { e.preventDefault(); return $("cor-" + g.dataset.vai)?.scrollIntoView(); }
  const b = e.target.closest("button"), s = E.s; if (!b) return; const d = b.dataset;
  if ("fecha" in d) { fora = true; sair = larga = avisa = false; if (pedida) location.hash = "simulado"; else { pintaSim(); scrollTo(0, 0); } return; }
  if (s && fora) {
    if ("continua" in d) { fora = larga = false; pintaSim(); return s.fim ? scrollTo(0, 0) : irPara(pos); }
    if ("larga" in d) { avisa = false; if (larga) { E.s = null; fora = larga = false; salvar(); } else larga = true; return pintaSim(); }
    if (d.t) { avisa = true; larga = false; pintaSim(); $("sim").querySelector(".aberta").scrollIntoView({ block: "center" }); }
    return;
  }
  if (d.prova) return comecaProva(d.prova);
  if (s && !s.fim) {
    if ("larga" in d) { if (!larga) { larga = true; sair = false; return pintaSim(); } E.s = null; larga = false; salvar(); pintaSim(); return scrollTo(0, 0); }
    if (d.i) return irPara(+d.i);
    if (d.o) { const c = b.closest("[data-q]"), i = +c.dataset.q; s.a[i] = s.a[i] === +d.o ? null : +d.o; salvar(); c.querySelectorAll("[data-o]").forEach(o => { const on = +o.dataset.o === s.a[i]; o.classList.toggle("sel", on); o.setAttribute("aria-pressed", on); }); $("feitasP").textContent = `${s.a.filter(a => a !== null).length} de ${s.ids.length} respondidas`; pintaPos(); if (sair || larga) { sair = larga = false; const y = scrollY; pintaSim(); scrollTo(0, y); } return; }
  }
  if (d.t) return comeca(d.t); if ("novo" in d) { rev = null; if (pedida) location.hash = "simulado"; else { pintaSim(); scrollTo(0, 0); } return; } if (!s) return;
  if ("fim" in d) { if (sair || !s.a.includes(null)) { sair = false; return termina(); } sair = true; larga = false; return pintaSim(); }
  sair = false; if (d.o) s.a[s.i] = s.a[s.i] === +d.o ? null : +d.o; if (d.n) s.i += +d.n; if (d.i) s.i = +d.i; salvar(); pintaSim(); if (d.n || d.i) scrollTo(0, 0); if (d.i) focaNum($("sim"), s.i);
};
/* primeiro as que abrem aqui; a posição em PROVAS não muda */
$("lp").innerHTML = [...PROVAS].sort((a, b) => !!b[4] - !!a[4]).map(p => `<li><b>${p[4] ? esc(p[0]) : `<a href="${p[2]}" target="_blank" rel="noopener">${esc(p[0])}</a>`}</b>${p[3] && !p[4] ? ` · <a href="${p[3]}" target="_blank" rel="noopener">gabarito</a>` : ""}<br><span class="nota">${esc(p[1])}</span>${p[4] ? `<br><a class="bt" href="#simulado-prova-${p[4]}">${PROVA_FOLHA[p[4]] ? "Marcar respostas" : "Resolver aqui"}</a>${PROVA_FOLHA[p[4]] ? ` <a href="${p[2]}" target="_blank" rel="noopener">${/\.pdf$/.test(p[2]) ? "Abrir PDF" : "Baixar prova no PCI"}</a>` : ""}` : ""}</li>`).join("");

/* ---------- Desempenho: geral, por matéria ou um resultado guardado (pela data) ---------- */
function pintaDes(x) {
  const m = DE[x], um = !m && E.h.some(h => h.d === +x);
  $("subD").innerHTML = [["", "Geral"], ...Object.entries(ROTA).map(([k, r]) => ["-" + r, MAT[k].nome])].map(([r, n]) => `<a href="#desempenho${r}" aria-current="${!um && r === (m ? "-" + x : "")}">${n}</a>`).join("");
  $("des").innerHTML = m ? AN.materia(E.h, m) : AN.guardado(E.h, x);
}
const ponto = e => { const b = e.target.closest?.("[data-ponto]"); if (!b) return; $("des").querySelectorAll("[data-ponto]").forEach(x => x.classList.toggle("a", x === b)); $("pontoT").innerHTML = b.dataset.ponto; };
for (const v of ["pointerover", "focusin", "click"]) $("des").addEventListener(v, ponto);

/* ---------- Cartões: caixas de 1, 3 e 7 dias ---------- */
const INT = [0, 1, 3, 7]; let ci = null, vira = false;
const vencidos = () => CARTOES.map((_, i) => i).filter(i => CARTOES[i][0] === M).filter(i => !E.c[i] || E.c[i][1] <= hoje().getTime());
function pintaCartao() {
  const v = vencidos(); $("cInfo").textContent = v.length ? `${v.length} para rever hoje. Quem você lembra volta em 1, 3 e 7 dias.` : "Nada para rever hoje nesta matéria.";
  if (ci === null || !v.includes(ci)) { ci = v.length ? v[Math.random() * v.length | 0] : null; vira = false; }
  if (ci === null) { $("cc").innerHTML = ""; return; } const [m, p, r] = CARTOES[ci];
  $("cc").innerHTML = `<button class="carta ${MAT[m].tinta}" data-v><small>${MAT[m].nome}${vira ? ": " + esc(p) : ""}${ICO[m]}</small><span class="${(vira ? r : p).length > 60 ? "lg" : ""}">${esc(vira ? r : p)}</span><small>${vira ? "Lembrou?" : "Tente responder e toque para ver"}</small></button>${vira ? '<div class="fila"><button data-r="0">Não lembrei</button><button class="cheio" data-r="1">Lembrei</button></div>' : ""}`;
}
$("cc").onclick = e => { const b = e.target.closest("button"); if (!b) return; if ("v" in b.dataset) { vira = !vira; return pintaCartao(); }
  const ok = b.dataset.r === "1"; if (ok) { const cx = Math.min(3, (E.c[ci]?.[0] || 0) + 1), d = hoje(); d.setDate(d.getDate() + INT[cx]); E.c[ci] = [cx, d.getTime()]; } else E.c[ci] = [0, 0]; const ant = ci, v = vencidos().filter(i => i !== ant); ci = v.length ? v[Math.random() * v.length | 0] : ok ? null : ant; vira = false; salvar(); pintaCartao(); };

/* ---------- Infográficos ---------- */
const cor = n => { const p = document.createElement("i"); p.style.color = `var(${n})`; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; };
const liga = (a, b, x) => { $(a).setAttribute("aria-pressed", x); $(b).setAttribute("aria-pressed", !x); };
function sintese(luz) {
  liga("corA", "corS", luz);
  $("corTxt").textContent = luz ? "Telas emitem luz. Vermelho, verde e azul somados dão branco; dois a dois, dão ciano, magenta e amarelo." : "Tintas absorvem luz. Ciano com amarelo dá verde; ciano com magenta, azul; magenta com amarelo, vermelho. O preto (K) entra para dar profundidade.";
  const c = luz ? ["#f00", "#0f0", "#00f"] : ["#0ff", "#f0f", "#ff0"], n = luz ? ["Vermelho", "Verde", "Azul"] : ["Ciano", "Magenta", "Amarelo"], d = luz ? ["Amarelo", "Magenta", "Ciano", "Branco"] : ["Azul", "Verde", "Vermelho", "Preto"], f = luz ? "#fff" : "#111", g = luz ? "#111" : "#fff";
  const T = (x, y, t, k) => `<text x="${x}" y="${y}" text-anchor="middle" style="fill:${k}">${t}</text>`;
  $("corP").innerHTML = `<svg viewBox="0 0 480 390" style="isolation:isolate" role="img" aria-label="Mistura de cores"><rect width="480" height="390" fill="${luz ? "#000" : "#fff"}"/>${[[175, 145], [305, 145], [240, 255]].map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="115" fill="${c[i]}" style="mix-blend-mode:${luz ? "screen" : "multiply"}"/>`).join("")}${T(115, 115, n[0], "#111")}${T(365, 115, n[1], "#111")}${T(240, 340, n[2], luz ? "#fff" : "#111")}${T(240, 100, d[0], luz ? "#111" : "#fff")}${T(172, 228, d[1], "#111")}${T(308, 228, d[2], "#111")}${T(240, 187, d[3], g)}</svg>`;
}
$("corA").onclick = () => sintese(true); $("corS").onclick = () => sintese(false);
function reticula() {
  const v = +$("lpi").value, k = $("ret"), g = k.getContext("2d"), p = 1500 / v; $("lpiN").textContent = v + " lpi";
  $("lpiT").innerHTML = `Imagem recomendada: <b>${v * 2} dpi</b>, o dobro da lineatura. ${v <= 100 ? "Faixa comum em jornal." : v <= 150 ? "Faixa comum em papel não revestido e couchê." : "Exige papel revestido e bom controle."}`;
  g.fillStyle = "#fff"; g.fillRect(0, 0, 720, 360); g.fillStyle = "#e6007e"; const a = Math.PI / 4, co = Math.cos(a), se = Math.sin(a);
  for (let i = -720; i < 1100; i += p) for (let j = -720; j < 720; j += p) { const x = i * co - j * se, y = i * se + j * co; if (x < -p || x > 720 + p || y < -p || y > 360 + p) continue; const t = Math.max(0, Math.min(1, x / 720)); g.beginPath(); g.arc(x, y, p * .72 * Math.sqrt(t), 0, 7); g.fill(); }
}
$("lpi").oninput = reticula;
function vetor() {
  const z = +$("zoom").value, k = $("vb"), g = k.getContext("2d"), F = "Inter Tight, Arial"; $("zoomN").textContent = num(z) + "×"; g.fillStyle = cor("--soft"); g.fillRect(0, 0, 720, 380);
  const corpo = 60 * z, m = document.createElement("canvas"); m.width = m.height = 40; const h = m.getContext("2d"); h.font = `800 26px ${F}`; h.textAlign = "center"; h.textBaseline = "middle"; h.fillStyle = "#f0562b"; h.fillText("g", 20, 18);
  const lado = (x, f) => { g.save(); g.beginPath(); g.rect(x, 0, 352, 330); g.clip(); f(x + 176); g.restore(); };
  lado(0, x => { g.font = `800 ${corpo}px ${F}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#4d6dff"; g.fillText("g", x, 165); });
  lado(368, x => { g.imageSmoothingEnabled = false; const l = 40 * corpo / 26; g.drawImage(m, x - l / 2, 165 - 18 * corpo / 26, l, l); });
  g.fillStyle = cor("--ink"); g.font = `700 30px ${F}`; g.textAlign = "center"; g.fillText("Vetor", 176, 358); g.fillText("Bitmap", 544, 358);
}
$("zoom").oninput = vetor;
let sang = false;
function corte() {
  const d = +$("desv").value, e = 9; $("desvN").textContent = num(d) + " mm"; $("sanB").setAttribute("aria-pressed", sang);
  $("sanT").textContent = sang ? "Com 3 mm de arte além do corte, o desvio só remove sobra. Não aparece papel branco." : d ? "Sem sangria, a arte termina na linha de corte. Qualquer desvio deixa um filete branco na borda." : "Corte perfeito. Agora aumente o desvio e veja o que acontece sem sangria.";
  const x = 110, y = 55, w = 260, h = 210, b = sang ? 3 * e : 0, s = d * e;
  $("sanS").innerHTML = `<rect x="50" y="10" width="380" height="300" fill="#fff" stroke="#999"/><rect x="${x - b}" y="${y - b}" width="${w + 2 * b}" height="${h + 2 * b}" fill="#4d6dff"/><circle cx="240" cy="160" r="62" fill="#ffd257"/><text x="240" y="165" text-anchor="middle" style="fill:#111">Arte</text>${!sang && d ? `<path d="M${x + w} ${y + s}h${s}v${h}h${-w}v${-s}h${w - s}z" fill="#f0562b" opacity=".28"/>` : ""}<rect x="${x + s}" y="${y + s}" width="${w}" height="${h}" fill="none" stroke="#f0562b" stroke-width="3" stroke-dasharray="9 6"/><text x="${x + s + 8}" y="${y + s + 22}" style="fill:#111">Corte real</text>`;
}
$("desv").oninput = corte; $("sanB").onclick = () => { sang = !sang; corte(); };
const IMP = {
  Offset: ["Plano e indireto. A chapa passa a imagem para a blanqueta de borracha, e ela imprime no papel. Compensa em tiragens médias e grandes.", `<circle cx="150" cy="75" r="58" fill="var(--m)"/><circle cx="250" cy="150" r="58" fill="var(--c)"/><circle cx="350" cy="225" r="0"/><rect x="60" y="212" width="380" height="10" fill="var(--ink)"/><text x="150" y="80" text-anchor="middle" style="fill:#111">Chapa</text><text x="250" y="155" text-anchor="middle" style="fill:#111">Blanqueta</text><text x="250" y="248" text-anchor="middle">Papel</text>`],
  Serigrafia: ["A tinta atravessa uma tela permeável, empurrada pelo rodo. Serve a tecido, vidro, plástico e pequenas tiragens.", `<path d="M215 50h50l-8 95h-34z" fill="var(--m)"/><path d="M60 155h360" stroke="var(--c)" stroke-width="12" stroke-dasharray="14 6"/><path d="M130 172v32M190 172v32M250 172v32M310 172v32" stroke="var(--m)" stroke-width="7"/><rect x="60" y="212" width="380" height="10" fill="var(--ink)"/><text x="240" y="38" text-anchor="middle">Rodo</text><text x="62" y="138">Tela</text><text x="240" y="248" text-anchor="middle">Suporte</text>`],
  Flexografia: ["O clichê flexível em alto-relevo recebe tinta e carimba o suporte. É comum em embalagens, rótulos e sacolas.", `<circle cx="250" cy="125" r="66" fill="var(--c)"/>${Array.from({ length: 12 }, (_, i) => `<rect x="238" y="45" width="24" height="16" fill="var(--m)" transform="rotate(${i * 30} 250 125)"/>`).join("")}<rect x="60" y="212" width="380" height="10" fill="var(--ink)"/><text x="250" y="130" text-anchor="middle" style="fill:#111">Clichê</text><text x="250" y="248" text-anchor="middle">Embalagem</text>`],
  Rotogravura: ["O cilindro é gravado com alvéolos em baixo-relevo, que guardam a tinta. O preparo é caro; vale em tiragens muito altas.", `<circle cx="250" cy="130" r="80" fill="var(--c)"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="250" cy="56" r="7" fill="var(--m)" transform="rotate(${i * 22.5} 250 130)"/>`).join("")}<rect x="60" y="212" width="380" height="10" fill="var(--ink)"/><text x="250" y="135" text-anchor="middle" style="fill:#111">Cilindro</text><text x="250" y="248" text-anchor="middle">Bobina</text>`]
};
function processo(k) { $("impB").innerHTML = Object.keys(IMP).map(n => `<button data-k="${n}" aria-pressed="${n === k}">${n}</button>`).join(""); $("impT").textContent = IMP[k][0]; $("impS").innerHTML = IMP[k][1]; }
$("impB").onclick = e => { const b = e.target.closest("button"); if (b) processo(b.dataset.k); };
function tipo() {
  const k = $("tipo"), g = k.getContext("2d"), v = +$("trk").value, F = "Inter Tight, Arial", T = "Tipografia"; $("trkN").textContent = v;
  g.clearRect(0, 0, 760, 380); let c = 124; const fonte = () => { g.font = `700 ${c}px ${F}`; }; fonte(); const larg = () => [...T].reduce((s, l) => s + g.measureText(l).width + v / 1000 * c, 0);
  while (larg() > 575) { c -= 2; fonte(); }
  const base = 225, md = l => g.measureText(l), X = md("x").actualBoundingBoxAscent, A = md("f").actualBoundingBoxAscent, C = md("T").actualBoundingBoxAscent, D = md("p").actualBoundingBoxDescent;
  let x = 10; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillStyle = cor("--ink"); for (const l of T) { g.fillText(l, x, base); x += md(l).width + v / 1000 * c; }
  const L = [["Ascendente", base - A, "#f0562b"], ["Altura-x", base - X, "#4d6dff"], ["Base", base, "#f0562b"], ["Descendente", base + D, "#4d6dff"]];
  g.lineWidth = 2; g.font = `700 25px ${F}`; for (const [n, y, q] of L) { g.strokeStyle = q; g.beginPath(); g.moveTo(0, y); g.lineTo(592, y); g.stroke(); g.fillStyle = cor("--ink"); g.fillText(n, 600, y + 8); }
}
$("trk").oninput = tipo;
function contraste() {
  const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4), l = s => { const [r, g, b] = h(s); return .2126 * r + .7152 * g + .0722 * b; };
  const t = $("cT").value, f = $("cF").value, a = l(t), b = l(f), r = Math.floor((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 100) / 100;
  $("ctr").style.background = f; $("ctr").style.color = t; $("ctrN").textContent = num(r, 2) + ":1"; $("ctrT").textContent = r >= 7 ? "Passa no AA e no AAA." : r >= 4.5 ? "Passa no AA para qualquer texto." : r >= 3 ? "Só passa no AA em texto grande." : "Não passa nem em texto grande.";
}
$("cT").oninput = $("cF").oninput = contraste;
function diedro(um) {
  liga("d1", "d3", um); $("dieT").textContent = um ? "Padrão no Brasil: a vista superior fica abaixo da frontal, e a lateral esquerda fica à direita." : "Padrão nos Estados Unidos: a vista superior fica acima da frontal, e a lateral esquerda fica à esquerda.";
  const st = `fill="none" stroke="var(--ink)" stroke-width="3"`, fx = um ? 90 : 270, fy = um ? 40 : 210, sy = um ? 210 : 40, lx = um ? 290 : 90;
  $("dieS").innerHTML = `<g transform="translate(${fx} ${fy})"><path d="M0 0h50v50h70v50H0z" ${st} fill-opacity="1" style="fill:var(--c)"/><text x="60" y="122" text-anchor="middle">Frontal</text></g><g transform="translate(${fx} ${sy})"><path d="M0 0h120v80H0zM50 0v80" ${st} style="fill:var(--m)"/><text x="60" y="102" text-anchor="middle">Superior</text></g><g transform="translate(${lx} ${fy})"><path d="M0 0h80v100H0z" ${st} style="fill:var(--y)"/><path d="M0 50h80" stroke="#111" stroke-width="3" stroke-dasharray="8 5"/><text x="40" y="122" text-anchor="middle">Lateral esquerda</text></g>`;
}
$("d1").onclick = () => diedro(true); $("d3").onclick = () => diedro(false);
const DG = { "Todo A é B": ["Todo A está dentro de B. Não se conclui que todo B é A. Negação: algum A não é B.", [215, 130, 55], [250, 130, 112]], "Algum A é B": ["Há pelo menos um elemento em comum. Nada se afirma sobre o restante. Negação: nenhum A é B.", [180, 130, 95], [300, 130, 95]], "Nenhum A é B": ["Os conjuntos não se tocam. Vale nos dois sentidos: nenhum B é A. Negação: algum A é B.", [125, 130, 90], [355, 130, 90]] };
function diagrama(k) { const [t, a, b] = DG[k]; $("dgT").textContent = t; $("dgB").innerHTML = Object.keys(DG).map(n => `<button data-k="${n}" aria-pressed="${n === k}">${n}</button>`).join(""); const dentro = k[0] === "T";
  $("dgS").innerHTML = `<circle cx="${b[0]}" cy="${b[1]}" r="${b[2]}" fill="var(--c)"/><circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" fill="var(--m)" fill-opacity=".85"/><text x="${a[0] - (k[0] === "A" ? 40 : 0)}" y="138" text-anchor="middle" style="font-size:26px;fill:#111">A</text><text x="${dentro ? 318 : b[0] + (k[0] === "A" ? 40 : 0)}" y="138" text-anchor="middle" style="font-size:26px;fill:#111">B</text>`; }
$("dgB").onclick = e => { const b = e.target.closest("button"); if (b) diagrama(b.dataset.k); };
const PZ = [["Atos do processo (9.784)", 5], ["Manifestação após instrução (9.784)", 10], ["Recurso (9.784)", 10], ["Entrar em exercício (8.112)", 15], ["Posse (8.112)", 30], ["Decidir o processo (9.784)", 30], ["Sindicância (8.112)", 30], ["Processo disciplinar (8.112)", 60], ["Suspensão máxima (8.112)", 90]]; let esc2 = false;
const prazos = () => { $("pzB").setAttribute("aria-pressed", esc2); $("pzB").textContent = esc2 ? "Mostrar números" : "Esconder números"; $("pz").innerHTML = PZ.map(([n, d]) => `<span>${n}</span><div>${esc2 ? "<b>?</b>" : `<i style="width:${d / 90 * 78}%"></i><b>${d}</b>`}</div>`).join(""); };
$("pzB").onclick = () => { esc2 = !esc2; prazos(); };
const telas = () => { reticula(); vetor(); tipo(); };
sintese(false); corte(); processo("Offset"); contraste(); diedro(true); diagrama("Todo A é B"); prazos(); telas();
document.fonts?.load("800 40px Archivo").then(telas).catch(() => {}); new MutationObserver(telas).observe(document.documentElement, { attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme:dark)").addEventListener("change", telas);

/* Português */
const VB = [["Fui", 1], ["Visitei", 0], ["Refiro-me", 1], ["Conheço", 0]], NM = [["escola", "a"], ["parque", "o"], ["Bahia", "a"], ["Recife", ""], ["uma feira", ""]];
$("crV").innerHTML = VB.map((v, i) => `<option value="${i}">${v[0]}${v[1] ? " (pede a)" : " (sem preposição)"}</option>`).join(""); $("crN").innerHTML = NM.map((n, i) => `<option value="${i}">${n[1] ? n[1] + " " : ""}${n[0]}</option>`).join("");
function crase() { const [v, p] = VB[$("crV").value], [n, g] = NM[$("crN").value], r = p ? g === "a" ? "à" : g === "o" ? "ao" : "a" : g;
  $("crP").innerHTML = `<p class="frase">${v} ${r ? `<mark>${r}</mark> ` : ""}${n}.</p><p class="soma">${p ? "preposição a" : "sem preposição"} + ${g ? "artigo " + g : "sem artigo"} = ${r || "nada"}</p><p>${r === "à" ? "Dois “a” se fundem: há crase." : p && g === "o" ? "Com artigo masculino, a soma dá “ao”. É o teste para saber se há crase." : p ? "O nome não traz artigo “a”. Fica só a preposição, sem acento." : "O verbo não pede preposição. Não há o que fundir."}</p>`; }
$("crV").onchange = $("crN").onchange = crase;
const CN = { "Oposição": ["O prazo é curto, <mark>mas</mark> o projeto será entregue.", "Contraria a expectativa. Também: porém, contudo, entretanto."], "Concessão": ["<mark>Embora</mark> o prazo seja curto, o projeto será entregue.", "Admite um obstáculo que não impede. O verbo vai ao subjuntivo."], "Causa": ["<mark>Como</mark> o prazo é curto, o projeto será simplificado.", "Dá o motivo. Também: porque, já que, visto que."], "Consequência": ["O prazo é <mark>tão</mark> curto <mark>que</mark> o projeto será simplificado.", "Mostra o resultado. Também: de modo que, de forma que."], "Condição": ["<mark>Caso</mark> o prazo seja curto, o projeto será simplificado.", "Traz uma hipótese. Também: se, desde que, contanto que."], "Finalidade": ["O projeto será simplificado <mark>para que</mark> caiba no prazo.", "Mostra o objetivo. Também: a fim de que."] };
const VZ = { "Direto": ["Zefa disse: <mark>“O ônibus não vem hoje.”</mark>", "A personagem fala com suas palavras, marcadas por aspas ou travessão."], "Indireto": ["Zefa disse que <mark>o ônibus não viria naquele dia</mark>.", "O narrador relata a fala. Mudam o tempo verbal e o advérbio: vem vira viria, hoje vira naquele dia."], "Indireto livre": ["Zefa olhou a rua. <mark>E esse ônibus que não vinha?</mark>", "O pensamento dela entra na voz do narrador, sem “disse que” e sem aspas."] };
const abas = (O, B, F, T, k) => { $(B).innerHTML = Object.keys(O).map(n => `<button data-k="${n}" aria-pressed="${n === k}">${n}</button>`).join(""); $(F).innerHTML = O[k][0]; $(T).textContent = O[k][1]; };
const conec = k => abas(CN, "cnB", "cnF", "cnT", k), vozes = k => abas(VZ, "vzB", "vzF", "vzT", k);
$("cnB").onclick = e => { const b = e.target.closest("button"); if (b) conec(b.dataset.k); }; $("vzB").onclick = e => { const b = e.target.closest("button"); if (b) vozes(b.dataset.k); };
function virgula(c) { liga("vi1", "vi0", c); $("viF").innerHTML = c ? "Os candidatos<mark>,</mark> que chegaram cedo<mark>,</mark> entraram." : "Os candidatos que chegaram cedo entraram."; $("viT").textContent = c ? "Explicativa: todos chegaram cedo e todos entraram." : "Restritiva: só entraram os que chegaram cedo. Os outros ficaram de fora.";
  $("viS").innerHTML = Array.from({ length: 8 }, (_, i) => { const x = 32 + i * 59, on = c || i < 5; return `<g fill="${on ? "var(--c)" : "none"}" stroke="${on ? "var(--c)" : "var(--sub)"}" stroke-width="3"><circle cx="${x}" cy="34" r="16"/><path d="M${x - 21} 112v-26a21 21 0 0 1 42 0v26z"/></g>`; }).join(""); }
$("vi1").onclick = () => virgula(true); $("vi0").onclick = () => virgula(false);
/* Legislação */
const SP = [["Cadastrar o processo", "Na Mesa Virtual, informe origem, tipo, assunto detalhado e natureza: ostensivo, restrito ou sigiloso."], ["Adicionar documentos", "Escreva no editor ou anexe um arquivo. Informe tipo, assunto e natureza de cada documento."], ["Indicar assinantes e assinar", "Você, um servidor da unidade ou de outra unidade. A assinatura usa a senha do sistema."], ["Informar interessados", "São as pessoas ou unidades a quem o processo diz respeito."], ["Enviar", "Escolha a unidade de destino. Dá para cancelar o envio só enquanto o destino não recebeu."], ["Receber", "A unidade de destino confirma o recebimento. Só então o processo fica sob sua responsabilidade."], ["Despachar", "Despacho informativo dá andamento. Despacho decisório resolve a questão, a favor ou contra."]]; let sp = 0;
const sipac = () => { $("spS").innerHTML = `${numeros(SP.length, sp, { oque: "Passo", cls: k => k <= sp ? "f" : "" })}<p class="passo">${sp + 1}. ${SP[sp][0]}</p><p>${SP[sp][1]}</p>`; $("spA").disabled = !sp; $("spP").disabled = sp === SP.length - 1; };
$("spA").onclick = () => { sp--; sipac(); }; $("spP").onclick = () => { sp++; sipac(); }; $("spS").onclick = e => { const b = e.target.closest("[data-i]"); if (b) { sp = +b.dataset.i; sipac(); focaNum($("spS"), sp); } };
/* Lógica */
function pombos() { const k = +$("pbK").value, n = +$("pbN").value; $("pbKn").textContent = k; $("pbNn").textContent = n; $("pbN2").textContent = n; $("pbT").innerHTML = `Pior caso: ${n - 1} de cada cor, ${k} × ${n - 1} = ${k * (n - 1)}. O próximo completa ${n} iguais: <b>${k * (n - 1) + 1} lápis</b>.`; $("pbG").innerHTML = Array.from({ length: k }, (_, i) => `<div>${"<i></i>".repeat(n - 1)}${i ? "" : '<i class="u"></i>'}</div>`).join(""); }
$("pbK").oninput = $("pbN").oninput = pombos;
function mmc() { const a = +$("mcA").value, b = +$("mcB").value, g = (x, y) => y ? g(y, x % y) : x, m = a * b / g(a, b), X = t => 16 + t / m * 448; $("mcAn").textContent = a; $("mcBn").textContent = b; $("mcT").innerHTML = `MMC(${a}, ${b}) = <b>${m}</b>. Piscam juntas de novo em ${m} segundos.`;
  const linha = (s, y, c) => `<path d="M16 ${y}H464" stroke="var(--line)" stroke-width="3"/>` + Array.from({ length: m / s + 1 }, (_, i) => `<circle cx="${X(i * s)}" cy="${y}" r="7" fill="${c}"/>`).join("");
  $("mcS").innerHTML = `<path d="M16 25V125M464 25V125" stroke="var(--ink)" stroke-width="3" stroke-dasharray="6 5"/>${linha(a, 45, "var(--c)")}${linha(b, 105, "var(--m)")}<text x="16" y="155">0 s</text><text x="464" y="155" text-anchor="end">${m} s</text>`; }
$("mcA").oninput = $("mcB").oninput = mmc;
crase(); conec("Oposição"); vozes("Direto"); virgula(true); sipac(); pombos(); mmc();

/* ---------- Navegação ---------- */
const ABAS = { estudar: "Estudar", visuais: "Visuais", treinar: "Treinar", cartoes: "Cartões" };
function rota() {
  const [b, s, z] = location.hash.slice(1).split("-"), m = DE[b], v = m ? "mat" : b === "simulado" || b === "desempenho" || (b === "conta" && CT) ? b : "dia", aula = m && s === "aula" && TEMA[z]?.m === m ? z : null, dicas = m === "rl" && s === "dicas", ab = aula || dicas ? "aula" : ABAS[s] ? s : "estudar";
  for (const n of ["dia", "mat", "simulado", "desempenho", "conta"]) $("v-" + n).hidden = n !== v;
  if (desde && !emProva()) salvar(); /* saiu da prova: o cronômetro para */
  document.querySelectorAll("nav a:not(.marca)").forEach(a => a.getAttribute("href") === "#" + (m ? b : v) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.querySelectorAll("[data-volta]").forEach(x => { x.hidden = v === "dia"; });
  if (v === "dia") { if (PLANO.some(p => chaveDia(p) === aberto && pronto(p))) aberto = null; pintaDia(); } if (v === "conta") CT.pinta(); if (v === "desempenho") pintaDes(s); if (v === "simulado") { const k = s === "prova" && PQ[z] ? z : null; if (k !== pedida) rev = null; if (k) fora = false; pedida = k; if (!fora) pos = 0; sair = larga = avisa = false; pintaSim(); }
  if (m) {
    if (m !== M) { M = m; if (!TEMAS[M].some(t => t[0] === filtro)) filtro = "tudo"; rod = []; ci = null; }
    if (s === "treinar" && (z === "erros" || TEMA[z]?.m === M)) { filtro = z; rod = []; }
    $("topo").style.cssText = `--t:var(--${MAT[M].tinta})`; $("mI").innerHTML = ICO[M]; $("mT").textContent = M === "rl" ? "Raciocínio Lógico" : M === "es" ? "Conhecimentos Específicos" : MAT[M].nome; $("mD").textContent = `${MAT[M].peso} das 60 questões, ${num(MAT[M].peso / 60 * 100)} pontos de 100`;
    $("sub").innerHTML = Object.entries(ABAS).map(([k, n]) => `<a href="#${b}${k === "estudar" ? "" : "-" + k}" aria-current="${k === ab || (ab === "aula" && k === "estudar")}">${n}</a>`).join("");
    devolve(); for (const k of ["aula", ...Object.keys(ABAS)]) $("p-" + k).hidden = k !== ab; $("v-mat").style.cssText = $("topo").style.cssText; $("topo").hidden = ab === "aula";
    if (aula) pintaAula(aula); if (dicas) pintaDicas();
    if (ab === "estudar") pintaEstudar(); if (ab === "treinar") rod.length ? pintaTreino() : rodada(); if (ab === "cartoes") pintaCartao();
    if (ab === "visuais") { document.querySelectorAll(".info").forEach(x => { x.hidden = x.dataset.m !== M; }); telas(); }
  }
  scrollTo(0, 0);
}
/* a conta trouxe algo de outro aparelho: atualiza a tela sem tirar a pessoa do lugar. Resultado, aula, treino e cartão abertos ficam como estão */
function repinta() {
  const y = scrollY; if (!$("v-dia").hidden) pintaDia(); if (!$("v-desempenho").hidden) pintaDes(location.hash.slice(1).split("-")[1]);
  if (!$("v-simulado").hidden && !rev) pintaSim(); if (!$("v-mat").hidden && !$("p-estudar").hidden) pintaEstudar(); scrollTo(0, y);
}
if (FIREBASE.chave && FIREBASE.projeto) CT = CONTA({ $, esc, ler: () => E, trocar: e => { E = e; grava(); }, reler, vazio, repinta, nomeSim: nomeAberta });
/* O navegador pode guardar a página antiga por alguns minutos depois de uma publicação. Aqui ele busca a atual e, se o número
   de versão mudou, recarrega uma vez. Só no início ou ao voltar para uma página em que nada fica pela metade. */
const VER = /app\.js\?v=(\d+)/, versao = VER.exec(document.querySelector('script[src^="app.js"]').src)?.[1]; let vista = Date.now();
async function confereVersao() {
  if (!/^http/.test(location.protocol)) return;
  try { const v = VER.exec(await (await fetch(location.pathname, { cache: "reload" })).text())?.[1]; if (+v > +versao && sessionStorage.getItem("ufpe2027-versao") !== v && $("v-conta").hidden && !E.s) { sessionStorage.setItem("ufpe2027-versao", v); location.reload(); } } catch (e) {}
}
if (!/[?&]state=/.test(location.search)) confereVersao();
document.addEventListener("visibilitychange", () => { if (document.hidden || Date.now() - vista < 6e5 || ($("v-dia").hidden && $("v-desempenho").hidden)) return; vista = Date.now(); confereVersao(); });
CT?.inicia(); addEventListener("hashchange", rota); rota();
}
