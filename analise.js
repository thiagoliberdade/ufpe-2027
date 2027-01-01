/* Análise de desempenho: infográfico de cada prova ou simulado concluído, o quadro geral e o de cada matéria (aba Desempenho).
   Só lê o histórico `E.h`, gravado em termina(). Cada item: d data, t tipo, c acertos, n questões, mm por parte da prova
   e, desde a criação desta análise, mt por matéria, te por tema, b em branco e u minutos usados.
   Itens antigos não têm os quatro últimos: tudo aqui precisa funcionar sem eles. */
const ANALISE = ({ esc, num, TEMA, ROTA, nomeProva, dono }) => {
  const SEC = { "Específicos": "es", "Português": "pt" }, NOME = { rapido: "Simulado rápido", completo: "Simulado completo" };
  const nome = h => nomeProva(h.t) || NOME[h.t] || "Simulado", nota = h => 100 * h.c / h.n, s = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
  const data = h => new Date(h.d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const porMat = h => h.mt || Object.fromEntries(Object.entries(h.mm || {}).map(([k, v]) => [MAT[k] ? k : SEC[k], v]).filter(x => x[0] !== undefined && x[0] !== "undefined"));
  const soma = l => { const r = {}; for (const o of l) for (const k in o) { r[k] ??= [0, 0]; r[k][0] += o[k][0]; r[k][1] += o[k][1]; } return r; };
  const media = l => 100 * l.reduce((a, h) => a + h.c, 0) / l.reduce((a, h) => a + h.n, 0);
  /* tema do site em que a questão se encaixa. Aulas com as mesmas etiquetas (Lei 8.112) viram um tema só, o da primeira aula */
  const mesmo = t => Object.values(TEMA).filter(x => x.m === t.m && x.tags.join() === t.tags.join()), rot = t => mesmo(t).length > 1 ? t.tags[0] : t.nome;
  const temaDe = x => Object.values(TEMA).find(t => t.m === x.m && t.tags.includes(x.tema))?.id;
  /* o que termina() acrescenta ao item do histórico */
  const resume = (qs, a) => {
    const mt = {}, te = {};
    qs.forEach((x, i) => { for (const [o, k] of [[mt, MAT[x.m] && x.m], [te, temaDe(x)]]) if (k) { o[k] ??= [0, 0]; o[k][1]++; if (a[i] === 0) o[k][0]++; } });
    return { mt, te, b: a.filter(x => x === null).length };
  };

  const ficha = (r, v, d = "") => `<div><small>${r}</small><b>${v}</b>${d ? `<small>${d}</small>` : ""}</div>`;
  const linha = (rotulo, [c, n], tinta, med) => `<div class="bar"><b>${esc(rotulo)}</b><span><i style="width:${100 * c / n}%;background:var(--${tinta})"></i>${med === undefined ? "" : `<em style="left:${med}%"></em>`}</span><b>${c}/${n}</b></div>`;
  const temas = te => Object.entries(te || {}).filter(([k]) => TEMA[k]).map(([k, [c, n]]) => ({ t: TEMA[k], c, n, p: n - c }));
  const irTema = t => `<span class="ir2"><a href="#${ROTA[t.m]}-aula-${t.id}">Estudar</a><a href="#${ROTA[t.m]}-treinar-${t.id}">Treinar</a></span>`;
  const itemTema = (x, corpo) => `<li><b>${esc(rot(x.t))}</b><small>${MAT[x.t.m].nome}, ${s(x.c, "certa", "certas")} de ${x.n}</small>${corpo}${irTema(x.t)}</li>`;
  const bolas = x => `<span class="bolas" aria-hidden="true">${'<i class="ce"></i>'.repeat(x.c)}${"<i></i>".repeat(x.p)}</span>`;
  const trilho = x => `<span class="trilho" aria-hidden="true"><i style="width:${100 * x.c / x.n}%;background:var(--${MAT[x.t.m].tinta})"></i></span>`;
  const taxa = x => x.c / x.n, piores = (a, b) => taxa(a) - taxa(b) || b.p - a.p;

  /* tema mais fraco e mais forte. Com menos de MIN questões o tema não recebe rótulo: um erro só mudaria tudo */
  const MIN = 5;
  function destaques(tm) {
    if (!tm.length) return "";
    const l = tm.filter(x => x.n >= MIN).sort(piores), pior = l.find(x => x.p), melhor = [...l].sort((a, b) => taxa(b) - taxa(a) || b.n - a.n).find(x => x.c && x !== pior && (!pior || taxa(x) > taxa(pior)));
    const cartao = (tit, x, cls, falta) => `<div class="${cls}"><small>${tit}</small>${x ? `<b>${esc(rot(x.t))}</b><p>${num(100 * taxa(x), 0)}% de acerto: ${s(x.c, "certa", "certas")} de ${x.n}. ${MAT[x.t.m].nome}.</p>${irTema(x.t)}` : `<p>${falta}</p>`}</div>`;
    return `<h2>Seu ponto fraco e seu ponto forte</h2><div class="dest">${cartao("Onde você mais erra", pior, "fr", l.length ? "Nenhum erro nos temas com respostas suficientes." : "Ainda não dá para dizer.")}${cartao("Onde você vai melhor", melhor, "fo", "Ainda não dá para dizer.")}</div><p class="nota">Pela porcentagem de acerto. Só entram temas com pelo menos ${MIN} questões respondidas em provas e simulados${l.length < 2 ? `. Por enquanto, ${l.length ? "só um chegou" : "nenhum chegou"} lá` : ""}.</p>`;
  }

  /* ---------- Uma prova ou simulado ---------- */
  /* antes: resultados mais antigos que este, do mais novo para o mais velho */
  function um(h, antes) {
    const igual = antes.find(x => x.t === h.t), base = igual ? nota(igual) : antes.length ? media(antes) : null, dif = base === null ? 0 : Math.round((nota(h) - base) * 10) / 10;
    const compara = base === null ? "" : `${dif ? `${num(Math.abs(dif))} ${Math.abs(dif) === 1 ? "ponto" : "pontos"} ${dif > 0 ? "acima" : "abaixo"} d` : "Igual à "}${dif ? "a " : ""}${igual ? `última vez, em ${data(igual)}` : "sua média até aqui"}.`;
    const b = h.b || 0, e = h.n - h.c - b, fatias = [["Certas", h.c, "ce"], [h.b === undefined ? "Erradas ou em branco" : "Erradas", e, "er"], ["Em branco", b, "bc"]].filter(x => x[1]);
    const partes = Object.entries(h.mm || {}), pior = partes.map(([k, [c, n]]) => [MAT[k]?.nome || k, n - c]).sort((x, y) => y[1] - x[1]), med = soma(antes.map(porMat));
    const mediaDe = k => { const m = med[MAT[k] ? k : SEC[k]]; return m && 100 * m[0] / m[1]; }, temMedia = partes.some(([k]) => mediaDe(k) !== undefined);
    const tm = temas(h.te), rever = tm.filter(x => x.p).sort((x, y) => y.p - x.p || x.c / x.n - y.c / y.n), ok = tm.filter(x => !x.p);
    return `<div class="placar">${num(nota(h))}</div><p>pontos de 100, com ${s(h.c, "acerto", "acertos")} em ${h.n} questões.${compara ? ` <b>${compara}</b>` : ""}</p>
    <h2>Suas respostas</h2><div class="fatias" aria-hidden="true">${fatias.map(x => `<i class="${x[2]}" style="flex:${x[1]}"></i>`).join("")}</div><ul class="leg">${fatias.map(x => `<li><i class="${x[2]}"></i>${x[0]}: <b>${x[1]}</b></li>`).join("")}</ul>${h.u ? `<p>Tempo usado: <b>${h.u} min</b>${h.t === "rapido" ? ", de 30" : h.t === "completo" || h.t === "prova-final" ? ", de 240" : ""}.</p>` : ""}
    <h2>Acertos por ${partes.some(([k]) => !MAT[k]) ? "parte da prova" : "matéria"}</h2>${partes.length > 1 && pior[0][1] ? `<p>${pior[1][1] === pior[0][1] ? "As maiores perdas ficaram em" : "A maior perda ficou em"} <b>${pior.filter(x => x[1] === pior[0][1]).map(x => esc(x[0])).join(", ").replace(/, ([^,]+)$/, " e $1")}</b>: ${s(pior[0][1], "questão", "questões")}${pior[1][1] === pior[0][1] ? " em cada" : ""}.</p>` : ""}${partes.map(([k, v]) => linha(MAT[k]?.nome || k, v, MAT[k]?.tinta || MAT[SEC[k]]?.tinta || "sub", mediaDe(k))).join("")}${temMedia ? '<p class="nota"><span class="tique"></span> Sua média antes desta.</p>' : ""}
    ${rever.length ? `<h2>Revise primeiro</h2><p>Os temas em que você mais perdeu questões. Cada bolinha é uma questão, e as cheias são as certas.</p><ol class="rev">${rever.slice(0, 5).map(x => itemTema(x, bolas(x))).join("")}</ol>${rever.length > 5 ? `<details class="reler"><summary>Ver os outros ${rever.length - 5} temas com erro</summary><ol class="rev">${rever.slice(5).map(x => itemTema(x, bolas(x))).join("")}</ol></details>` : ""}` : ""}
    ${ok.length ? `<h2>Sem erros</h2><p>${ok.map(x => `${esc(rot(x.t))} (${x.c}/${x.n})`).join(", ")}.</p>` : ""}${h.te ? "" : '<p class="nota">Este resultado é anterior à análise por tema, então só traz a nota e as partes.</p>'}`;
  }

  /* ---------- Aba Desempenho ---------- */
  /* `dono` devolve o nome de quem entrou na conta, ou vazio */
  const titulo = () => dono() ? `Desempenho de ${esc(dono())}` : "Desempenho geral";
  /* pontos: [{h, v}] do mais novo para o mais velho; v é a nota da prova ou o acerto na matéria, de 0 a 100 */
  const legenda = p => `<b>${num(p.v)}${p.m ? "%" : ""}</b> em ${data(p.h)}, ${esc(nome(p.h))}`;
  function curva(P, med, oque) {
    const l = P.slice(0, 12).reverse(), X = i => 4 + 92 * i / (l.length - 1);
    if (l.length < 2) return "<h2>Evolução</h2><p>O gráfico aparece a partir do segundo resultado.</p>";
    return `<h2>Evolução</h2><div class="curva"><div class="eixo" aria-hidden="true"><span style="bottom:100%">100</span><span style="bottom:50%">50</span><span style="bottom:0">0</span></div><div class="plano"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M0 0H100M0 50H100M0 100H100"/><path class="m" d="M0 ${100 - med}H100"/><path class="l" d="M${l.map((p, i) => `${X(i)} ${100 - p.v}`).join("L")}"/></svg>${l.map((p, i) => `<button data-ponto="${esc(legenda(p))}" style="left:${X(i)}%;bottom:${p.v}%" aria-label="${legenda(p).replace(/<\/?b>/g, "")}" ${i === l.length - 1 ? 'class="a"' : ""}></button>`).join("")}</div></div><p id="pontoT" role="status">${legenda(P[0])}</p><p class="nota"><span class="traco"></span> ${oque}: ${num(med)}${P[0].m ? "%" : ""}. ${P.length > 12 ? "O gráfico mostra os 12 resultados mais recentes. " : ""}Toque em um ponto para ver qual é.</p>`;
  }
  const historico = l => `<ul class="hs">${l.map(h => `<li><a href="#desempenho-${h.d}"><span><b>${esc(nome(h))}</b><small>${data(h)}, ${s(h.c, "acerto", "acertos")} em ${h.n}</small></span><b>${num(nota(h))}</b></a></li>`).join("")}</ul>`;
  const vazio = '<p><a class="bt" href="#simulado">Escolher prova ou simulado</a></p>', temasDe = H => temas(soma(H.map(h => h.te || {})));
  function geral(H) {
    if (!H.length) return `<h1>${titulo()}</h1><p>Conclua uma prova ou um simulado para ver sua análise aqui.</p>${vazio}`;
    const mt = soma(H.map(porMat)), ms = Object.keys(MAT).filter(m => mt[m]), tm = temasDe(H), base = tm.some(x => x.n >= MIN) ? tm.filter(x => x.n >= MIN) : tm, fr = base.filter(x => x.p).sort(piores).slice(0, 5);
    const bons = tm.filter(x => x.n >= MIN && taxa(x) >= .8 && !fr.includes(x)).sort((a, b) => taxa(b) - taxa(a) || b.n - a.n).slice(0, 5);
    const est = ms.length === 4 ? Object.keys(MAT).reduce((a, m) => a + MAT[m].peso / 60 * 100 * mt[m][0] / mt[m][1], 0) : null, melhor = H.reduce((a, h) => nota(h) > nota(a) ? h : a);
    return `<h1>${titulo()}</h1><p>Soma de tudo o que você concluiu: ${s(H.length, "resultado", "resultados")} e ${H.reduce((a, h) => a + h.n, 0)} questões. Prova em andamento ou abandonada não entra.</p>
    <div class="fichas">${ficha("Média geral", num(media(H)), "de 100 pontos")}${ficha("Último", num(nota(H[0])), data(H[0]))}${ficha("Melhor", num(nota(melhor)), data(melhor))}${est === null ? "" : ficha("Com os pesos do edital", num(est), "estimativa")}</div>
    ${destaques(tm)}
    ${curva(H.map(h => ({ h, v: nota(h) })), media(H), "Média geral")}
    ${ms.length ? `<h2>Acertos por matéria</h2><p>Toque em uma matéria para ver os temas dela.</p>${ms.map(m => `<a class="lm" href="#desempenho-${ROTA[m]}">${linha(MAT[m].nome, mt[m], MAT[m].tinta)}</a>`).join("")}<p class="nota">As partes das provas antigas que não correspondem a uma das quatro matérias do site, como Informática, contam só na nota da prova.</p>` : ""}
    ${fr.length ? `<h2>Temas para revisar</h2><p>Do menor para o maior acerto, entre todas as matérias.</p><ol class="rev">${fr.map(x => itemTema(x, trilho(x))).join("")}</ol>` : ""}${bons.length ? `<h2>Temas mais fortes</h2><p>${bons.map(x => `${esc(rot(x.t))} (${x.c}/${x.n})`).join(", ")}.</p>` : ""}
    <h2>Todos os resultados</h2><p>Toque em um deles para abrir a análise.</p>${historico(H)}`;
  }
  function materia(H, m) {
    const P = H.map(h => ({ h, m, r: porMat(h)[m] })).filter(p => p.r).map(p => ({ ...p, v: 100 * p.r[0] / p.r[1] })), tit = `${dono() ? `<p class="nota">Desempenho de ${esc(dono())}</p>` : ""}<h1>${m === "rl" ? "Raciocínio Lógico" : MAT[m].nome}</h1>`;
    const unicos = Object.values(TEMA).filter(t => t.m === m && mesmo(t)[0] === t);
    if (!P.length) return `${tit}<p>Nenhuma prova ou simulado concluído trouxe questões desta matéria ainda.</p>${vazio}`;
    const [c, n] = soma(P.map(p => ({ x: p.r }))).x, med = 100 * c / n, tm = temasDe(H).filter(x => x.t.m === m).sort(piores), falta = unicos.filter(t => !tm.some(x => x.t === t)), perdas = tm.reduce((a, x) => a + x.p, 0);
    return `${tit}<p>Suas respostas nesta matéria em ${s(P.length, "resultado", "resultados")}. Ela vale ${MAT[m].peso} das 60 questões da prova.</p>
    <div class="fichas">${ficha("Acerto na matéria", num(med, 0) + "%", `${c} de ${n} questões`)}${ficha("Último resultado", num(P[0].v, 0) + "%", data(P[0].h))}${ficha("Nesse ritmo, na prova", num(MAT[m].peso * c / n, 0), `de ${MAT[m].peso} questões`)}</div>
    ${destaques(tm)}
    ${curva(P, med, "Média na matéria")}
    ${tm.length ? `<h2>Acertos por tema</h2><p>${perdas ? `Do menor para o maior acerto. Ao todo, ${s(perdas, "questão perdida", "questões perdidas")}.` : "Nenhuma questão perdida até aqui."}</p><ol class="rev">${tm.map(x => itemTema(x, trilho(x))).join("")}</ol>` : '<h2>Acertos por tema</h2><p>A divisão por tema começa no próximo resultado que você concluir.</p>'}
    ${falta.length && tm.length ? `<h2>Ainda não apareceram</h2><p>Temas sem nenhuma questão nas provas e simulados que você concluiu.</p><ol class="rev">${falta.map(t => `<li><b>${esc(rot(t))}</b>${irTema(t)}</li>`).join("")}</ol>` : ""}`;
  }
  const guardado = (H, d) => { const i = H.findIndex(h => h.d === +d); return i < 0 ? geral(H) : `<h1>${esc(nome(H[i]))}</h1><p>Concluído em ${data(H[i])}.</p>${um(H[i], H.slice(i + 1))}`; };
  const previa = H => H.length ? `<h2>Últimos resultados</h2>${historico(H.slice(0, 3))}<p><a class="bt" href="#desempenho">Ver desempenho geral</a></p>` : "";
  return { resume, um, geral, materia, guardado, previa };
};
