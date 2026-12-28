/* Painel de acessos: só abre para a conta que tem um documento em `donos`, no banco (firestore.rules). Lê `visitas` (acesso.js),
   `pessoas` (conta.js) e `progresso`, e não grava nada no banco. Tudo o que vem do banco pode ter sido escrito por qualquer pessoa:
   texto passa por esc() e número por int(). Usa a sessão que o site guardou neste navegador. */
{
const $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const int = x => { x = Number(x); return Number.isFinite(x) && x > 0 ? Math.floor(x) : 0; }, num = (v, c = 0) => v.toLocaleString("pt-BR", { maximumFractionDigits: c }), s = (n, um, mais) => `${num(n)} ${n === 1 ? um : mais}`;
const NOME = `projects/${FIREBASE.projeto}/databases/(default)/documents`, BANCO = "https://firestore.googleapis.com/v1/" + NOME, K = "ufpe2027-conta", LIM = 5000;
const pega = () => { try { return JSON.parse(localStorage.getItem(K)); } catch (e) { return null; } };
const ROTA = { especificos: "es", portugues: "pt", legislacao: "lg", logica: "rl" }, TEMA = {};
for (const m in TEMAS) for (const t of TEMAS[m]) TEMA[t[0]] = { m, nome: t[1], tags: t[2] };
const temaDe = (m, tag) => Object.keys(TEMA).find(k => TEMA[k].m === m && TEMA[k].tags.includes(tag));
/* questão → matéria e tema, com os mesmos códigos do progresso salvo */
const QUE = {}; for (const x of Q) QUE[x.id] = x; for (const k in PROVA_Q) PROVA_Q[k].forEach((x, i) => { QUE[`p-${k}-${i + 1}`] = x; });

/* ---------- Banco ---------- */
let ficha = null;
async function acesso() {
  if (ficha && Date.now() < ficha.ate) return ficha.id;
  const n = pega(); if (!n || n.vencida) throw { entrar: true };
  const r = await fetch("https://securetoken.googleapis.com/v1/token?key=" + FIREBASE.chave, { method: "POST", body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: n.rt }) });
  const j = await r.json(); if (!r.ok) throw r.status === 400 ? { entrar: true } : { servico: j.error?.message };
  if (j.refresh_token && j.refresh_token !== n.rt) { const a = pega(); if (a?.uid === n.uid) { a.rt = j.refresh_token; localStorage.setItem(K, JSON.stringify(a)); } }
  ficha = { id: j.id_token, ate: Date.now() + (j.expires_in - 120) * 1000 }; return ficha.id;
}
async function pede(url, corpo) {
  const r = await fetch(BANCO + url, { method: corpo ? "POST" : "GET", headers: { Authorization: "Bearer " + await acesso(), "Content-Type": "application/json" }, body: corpo && JSON.stringify(corpo) }), j = await r.json();
  if (r.status === 403) throw { dono: false }; if (!r.ok) throw { servico: j.error?.message }; return j;
}
const solta = v => !v ? null : "stringValue" in v ? v.stringValue : "integerValue" in v ? int(v.integerValue) : "doubleValue" in v ? int(v.doubleValue) : "booleanValue" in v ? v.booleanValue : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, solta(x)])) : null;
const doc = d => ({ ...solta({ mapValue: { fields: d.fields } }), id: d.name.split("/").pop(), cria: Date.parse(d.createTime), muda: Date.parse(d.updateTime) });
async function todos(col) { const l = []; let t = ""; do { const j = await pede(`/${col}?pageSize=300${t && "&pageToken=" + encodeURIComponent(t)}`); l.push(...(j.documents || []).map(doc)); t = j.nextPageToken || ""; } while (t); return l; }
async function visitas(desde) {
  const j = await pede(":runQuery", { structuredQuery: { from: [{ collectionId: "visitas" }], where: { fieldFilter: { field: { fieldPath: "i" }, op: "GREATER_THAN_OR_EQUAL", value: { integerValue: String(desde) } } }, orderBy: [{ field: { fieldPath: "i" }, direction: "DESCENDING" }], limit: LIM } });
  /* segundos nunca passam da duração da própria visita: descarta número inventado */
  return j.filter(x => x.document).map(x => doc(x.document)).map(v => { const max = (v.f - v.i) / 1000 + 10; let resta = max; v.t = Object.fromEntries(Object.entries(v.t || {}).map(([k, n]) => { n = Math.min(int(n), resta); resta -= n; return [k, n]; })); v.s = max - resta; return v; });
}

/* ---------- Contas ---------- */
const soma = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; }, ordem = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
const lista = x => Array.isArray(x) ? x : [], obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
function pessoa(uid, p, g) {
  let e = {}; try { e = obj(JSON.parse(g?.e || "{}")); } catch (x) {}
  const mat = {}, te = {}; let c = 0, n = 0;
  for (const [id, r] of Object.entries(obj(e.r))) { const x = QUE[id], a = int(r?.[0]), b = int(r?.[1]); c += a; n += a + b; if (!MAT[x?.m] || !(a + b)) continue; for (const [o, k] of [[mat, x.m], [te, temaDe(x.m, x.tema)]]) if (k) { o[k] ??= [0, 0]; o[k][0] += a; o[k][1] += a + b; } }
  const h = lista(e.h).map(x => ({ d: int(x?.d), t: String(x?.t), c: int(x?.c), n: int(x?.n) })).filter(x => x.n && x.c <= x.n);
  const dias = PLANO.filter(x => x[1] === "tema" || x[1] === "prova"), feitos = dias.filter(x => { const d = lista(obj(e.d)[x[4] || x[0]]).filter(Boolean).length; return d >= (x[1] === "tema" ? 4 : (x[3] || []).length) && d; }).length;
  return { uid, nome: p?.n || "", email: p?.m || "", criou: p?.c || g?.cria || 0, visto: Math.max(p?.f || 0, g?.muda || 0), aulas: Object.keys(obj(e.l)).filter(k => TEMA[k]).length, feitos, dias: dias.length, c, n, mat, te, h, media: h.length ? 100 * h.reduce((a, x) => a + x.c, 0) / h.reduce((a, x) => a + x.n, 0) : null };
}

/* ---------- Desenho ---------- */
const tempo = x => { x = Math.round(x); return x < 60 ? `${x} s` : x < 3600 ? `${Math.round(x / 60)} min` : `${Math.floor(x / 3600)}h${String(Math.floor(x % 3600 / 60)).padStart(2, "0")}`; };
const dm = t => new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), quando = t => t ? new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "sem registro";
const meiaNoite = (atras = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - atras); return +d; };
const barra = (rot, v, max, txt, cor = "lil") => `<div class="bar"><b>${esc(rot)}</b><span aria-hidden="true"><i style="width:${max ? Math.min(100, 100 * v / max) : 0}%;background:var(--${cor})"></i></span><em>${txt}</em></div>`;
const fichaH = (r, v, d) => `<div><small>${r}</small><b>${v}</b><small>${d}</small></div>`;
/* contagem com participação em % do total */
const partes = (o, rot = k => k, cor) => { const l = ordem(o), tot = l.reduce((a, x) => a + x[1], 0), ver = l.slice(0, 7), resto = l.slice(7).reduce((a, x) => a + x[1], 0); if (resto) ver.push(["\0", resto]); return ver.map(([k, n]) => barra(k === "\0" ? "Outros" : rot(k), n, tot, `${num(n)} (${num(100 * n / tot)}%)`, cor)).join("") || "<p>Sem visitas no período.</p>"; };
/* colunas: [rótulo, valor, leitura]; tocar ou passar o mouse mostra a leitura embaixo */
const colunas = (l, eixo, ini) => { const max = Math.max(1, ...l.map(x => x[1])); return `<div class="grupo"><div class="cols">${l.map(x => `<button data-le="${esc(x[2])}" aria-label="${esc(x[2])}"><i style="height:${100 * x[1] / max}%"></i></button>`).join("")}</div><div class="eixo" aria-hidden="true">${eixo.map(x => `<span>${x}</span>`).join("")}</div><p class="lido" role="status">${esc(ini)}</p></div>`; };
const FIXAS = { dia: "Dia a dia", simulado: "Simulado", desempenho: "Desempenho", conta: "Conta" }, ABA = { visuais: "Visuais", treinar: "Treino", cartoes: "Cartões", dicas: "Dicas" };
const nomePag = k => { const [b, a, z] = k.split("-"), m = MAT[ROTA[b]]; return FIXAS[k] || (m ? a === "aula" ? `Aula: ${TEMA[z]?.nome || z}` : `${m.nome}${ABA[a] ? ", " + ABA[a] : ", lista de aulas"}` : k); };
const REGIAO = { "America/Recife": "Pernambuco", "America/Sao_Paulo": "Sul, Sudeste, DF ou Goiás", "America/Fortaleza": "Ceará, RN, Paraíba, Piauí ou Maranhão", "America/Maceio": "Alagoas ou Sergipe", "America/Bahia": "Bahia", "America/Belem": "Pará ou Amapá", "America/Manaus": "Amazonas", "America/Araguaina": "Tocantins", "America/Cuiaba": "Mato Grosso", "America/Campo_Grande": "Mato Grosso do Sul", "America/Porto_Velho": "Rondônia", "America/Boa_Vista": "Roraima", "America/Rio_Branco": "Acre", "America/Santarem": "Oeste do Pará", "America/Noronha": "Fernando de Noronha" };
const maiuscula = t => t[0].toUpperCase() + t.slice(1), pc = (a, b) => b ? `${num(100 * a / b)}%` : "0%";
const nomeRes = t => ({ rapido: "Simulado rápido", completo: "Simulado completo" })[t] || PROVAS.find(p => p[4] && "prova-" + p[4] === t)?.[0] || "Simulado";

let P = 7, VIS = [], GENTE = [], carregou = 0;
function acessos() {
  const ini = meiaNoite(P - 1), V = VIS.filter(v => v.i >= ini), nav = new Set(V.map(v => v.v)), vezes = {}, seg = V.reduce((a, v) => a + v.s, 0), agora = V.filter(v => Date.now() - v.f < 18e4).length;
  const pag = {}, or = {}, re = {}, ap = {}, br = {}, en = {}, hora = Array(24).fill(0), dia = {}; let novas = 0, rapidas = 0, comConta = 0;
  for (const v of V) { soma(vezes, v.v); for (const k in v.t) soma(pag, k, v.t[k]); soma(or, v.o || "\1"); soma(re, v.l); soma(ap, v.a); soma(br, v.b); soma(en, v.e); hora[new Date(v.i).getHours()]++; const d = new Date(v.i).setHours(0, 0, 0, 0); (dia[d] ??= [0, new Set()])[0]++; dia[d][1].add(v.v); if (v.n) novas++; if (v.s < 10) rapidas++; if (v.g) comConta++; }
  const voltou = Object.values(vezes).filter(n => n > 1).length, area = {}; for (const k in pag) soma(area, k.split("-")[0], pag[k]);
  const aulas = ordem(pag).filter(([k]) => /-aula-/.test(k)).slice(0, 8), outras = ordem(pag).filter(([k]) => !/-aula-/.test(k)).slice(0, 8), cor = k => MAT[ROTA[k.split("-")[0]]]?.tinta || "lil";
  const D = Array.from({ length: P }, (_, i) => meiaNoite(P - 1 - i)), pico = hora.indexOf(Math.max(...hora));
  return `<div class="fichas">${fichaH("No site agora", num(agora), "nos últimos 3 minutos")}${fichaH("Visitas", num(V.length), P === 1 ? "hoje" : `em ${P} dias`)}${fichaH("Visitantes", num(nav.size), "navegadores diferentes")}${fichaH("Tempo por visita", V.length ? tempo(seg / V.length) : "0 s", `${tempo(seg)} no total`)}${fichaH("Pela primeira vez", num(novas), "visitantes novos")}${fichaH("Voltaram", pc(voltou, nav.size), "abriram mais de uma vez no período")}${fichaH("Saíram logo", pc(rapidas, V.length), "ficaram menos de 10 segundos")}${fichaH("Com login", pc(comConta, V.length), "das visitas")}</div>
  ${VIS.length >= LIM ? `<p><b>Mostrando só as ${num(LIM)} visitas mais recentes.</b></p>` : ""}
  ${P > 1 ? `<section class="larga"><h2>Visitas por dia</h2>${colunas(D.map(d => { const [n, q] = dia[d] || [0, new Set()]; return ["", n, `${dm(d)}: ${s(n, "visita", "visitas")} de ${s(q.size, "visitante", "visitantes")}`]; }), [dm(D[0]), dm(D.at(-1))], "Toque em uma coluna para ver o dia.")}</section>` : ""}
  <div class="duas"><section><h2>Onde ficam mais tempo</h2>${ordem(area).map(([k, n]) => barra(MAT[ROTA[k]]?.nome || FIXAS[k] || k, n, seg, `${tempo(n)} (${pc(n, seg)})`, cor(k))).join("") || "<p>Sem visitas no período.</p>"}</section>
  <section><h2>Páginas</h2>${outras.map(([k, n]) => barra(nomePag(k), n, outras[0][1], tempo(n), cor(k))).join("") || "<p>Sem visitas no período.</p>"}</section>
  <section><h2>Aulas mais estudadas</h2>${aulas.map(([k, n]) => barra(TEMA[k.split("-")[2]]?.nome || k, n, aulas[0][1], tempo(n), cor(k))).join("") || "<p>Nenhuma aula aberta no período.</p>"}</section>
  <section><h2>Horário de chegada</h2>${colunas(hora.map((n, h) => ["", n, `Das ${h}h às ${h + 1}h: ${s(n, "visita", "visitas")}`]), ["0h", "6h", "12h", "18h", "23h"], V.length ? `Pico das ${pico}h às ${pico + 1}h: ${s(hora[pico], "visita", "visitas")}` : "Sem visitas no período.")}</section>
  <section><h2>De que site vieram</h2>${partes(or, k => k === "\1" ? "Direto ou por aplicativo de mensagem" : k)}</section>
  <section><h2>De que região</h2>${partes(re, k => REGIAO[k] || k || "Não informada")}<p class="nota">Pelo fuso horário do aparelho. É aproximado e não mostra a cidade.</p></section>
  <section><h2>Aparelho</h2>${partes(ap, maiuscula)}<h3>Navegador</h3>${partes(br)}</section>
  <section><h2>Página de entrada</h2>${partes(en, nomePag)}</section></div>`;
}
function contas() {
  const te = {}, H = GENTE.flatMap(p => p.h), ini = meiaNoite(P - 1);
  for (const p of GENTE) for (const k in p.te) { te[k] ??= [0, 0, 0]; te[k][0] += p.te[k][0]; te[k][1] += p.te[k][1]; te[k][2]++; }
  const dif = Object.entries(te).filter(([, x]) => x[1] >= 5).map(([k, x]) => [k, 100 * (x[1] - x[0]) / x[1], x]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const materias = p => Object.keys(MAT).filter(m => p.mat[m]).map(m => barra(MAT[m].nome, p.mat[m][0], p.mat[m][1], `${pc(...p.mat[m])} de ${num(p.mat[m][1])}`, MAT[m].tinta)).join("");
  return `<section class="larga"><h2>Contas e resultados</h2><div class="fichas">${fichaH("Contas", num(GENTE.length), `${num(GENTE.filter(p => p.criou >= ini).length)} no período escolhido`)}${fichaH("Ativas", num(GENTE.filter(p => p.visto >= ini).length), "usaram no período")}${fichaH("Provas e simulados", num(H.length), "concluídos, desde o começo")}${fichaH("Média geral", H.length ? num(100 * H.reduce((a, x) => a + x.c, 0) / H.reduce((a, x) => a + x.n, 0), 1) : "–", "de 100 pontos")}</div>
  <p>Do acesso mais recente para o mais antigo. Toque em uma pessoa para ver os resultados.</p>
  <div class="gente">${GENTE.map(p => `<details data-u="${esc(p.uid)}"><summary><b>${esc(p.nome || p.email || "Conta sem nome")}</b><small>${p.nome && p.email ? esc(p.email) + "<br>" : ""}Último acesso: ${quando(p.visto)}</small><span class="nt">${p.media === null ? "–" : num(p.media, 1)}<small>${p.media === null ? "sem prova" : "média"}</small></span></summary><div class="den">
    ${p.email ? "" : "<p class=\"nota\">O nome e o e-mail aparecem depois que a pessoa abrir o site de novo.</p>"}<p>Conta criada em ${p.criou ? new Date(p.criou).toLocaleDateString("pt-BR") : "data desconhecida"}. ${s(p.aulas, "aula concluída", "aulas concluídas")} de ${Object.keys(TEMA).length}, ${s(p.feitos, "dia do plano pronto", "dias do plano prontos")} de ${p.dias} e ${s(p.n, "resposta", "respostas")}${p.n ? `, com ${pc(p.c, p.n)} de acerto` : ""}.</p>
    ${p.n ? `<h3>Acerto por matéria</h3>${materias(p)}` : ""}<h3>Provas e simulados</h3>${p.h.length ? `<ul class="res">${p.h.slice(0, 20).map(x => `<li><span>${esc(nomeRes(x.t))}<br><small>${dm(x.d)}, ${num(x.c)} de ${num(x.n)} questões</small></span><b>${num(100 * x.c / x.n, 1)}</b></li>`).join("")}</ul>${p.h.length > 20 ? `<p class="nota">Mostrando os 20 mais recentes de ${p.h.length}.</p>` : ""}` : "<p>Nenhum concluído ainda.</p>"}</div></details>`).join("") || "<p>Nenhuma conta ainda.</p>"}</div></section>
  <section class="larga"><h2>Temas em que mais erram</h2>${dif.length ? `<p>Porcentagem de erro, somando todas as contas. Só entram temas com pelo menos 5 respostas.</p>${dif.map(([k, v, x]) => barra(TEMA[k].nome, v, 100, `${num(v)}% de ${num(x[1])}`, MAT[TEMA[k].m].tinta)).join("")}` : "<p>Aparece quando houver pelo menos 5 respostas em um tema.</p>"}</section>`;
}
function pinta() {
  const ab = [...document.querySelectorAll("details[open]")].map(x => x.dataset.u);
  document.querySelectorAll("[data-p]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.p === P));
  $("tela").innerHTML = acessos() + contas(); document.querySelectorAll("details").forEach(x => { x.open = ab.includes(x.dataset.u); });
  $("tela").hidden = $("filtros").hidden = false;
}

let vez = 0;
async function abre(novo) {
  const eu = ++vez, p = P; $("msg").textContent = "Buscando os dados…"; $("porta").innerHTML = ""; $("denovo").disabled = true;
  try {
    if (!FIREBASE.chave) throw { servico: "sem Firebase" };
    const [V, G] = await Promise.all([visitas(meiaNoite(p - 1)), novo ? Promise.all([todos("pessoas"), todos("progresso")]) : null]);
    if (eu !== vez) return;
    VIS = V; carregou = p; if (G) { const a = Object.fromEntries(G[0].map(x => [x.id, x])), b = Object.fromEntries(G[1].map(x => [x.id, x])); GENTE = [...new Set([...Object.keys(a), ...Object.keys(b)])].map(u => pessoa(u, a[u], b[u])).sort((x, y) => y.visto - x.visto); }
    try { localStorage.setItem("ufpe2027-dono", "1"); } catch (e) {} /* as visitas de quem faz o site não entram na conta */
    $("msg").textContent = `Atualizado às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. As suas visitas neste navegador não são contadas.`; pinta();
  } catch (x) {
    if (eu !== vez) return;
    if (x.entrar || x.dono === false) { $("tela").hidden = $("filtros").hidden = true; $("tela").innerHTML = ""; }
    if (x.entrar) { $("msg").textContent = "Entre com a sua conta para abrir o painel."; $("porta").innerHTML = '<a class="bt" href="./#conta" id="entrar">Entrar</a>'; $("entrar").onclick = () => sessionStorage.setItem("ufpe2027-painel", "1"); }
    else if (x.dono === false) { const n = pega(); $("msg").textContent = "Esta conta não tem acesso ao painel."; $("porta").innerHTML = `<p>Você entrou como ${esc(n?.email)}. Se o site é seu, este é o código da sua conta, que libera o acesso no Firebase:</p><p style="overflow-wrap:anywhere"><b id="uid">${esc(n?.uid)}</b></p><div class="fila"><button id="copia">Copiar código</button><a class="bt" href="./">Ir para o site</a></div>`; $("copia").onclick = async () => { try { await navigator.clipboard.writeText(n.uid); $("copia").textContent = "Copiado"; } catch (e) { getSelection().selectAllChildren($("uid")); } }; }
    else { console.warn("Painel:", x); $("msg").textContent = "Não consegui buscar os dados agora. Confira a internet e toque em Atualizar."; $("filtros").hidden = false; }
  }
  if (eu === vez) $("denovo").disabled = false;
}
$("filtros").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.id === "denovo") return abre(true); P = +b.dataset.p; if (P <= carregou && VIS.length < LIM) { vez++; $("denovo").disabled = false; pinta(); } else abre(!GENTE.length); };
for (const t of ["pointerover", "focusin", "click"]) $("tela").addEventListener(t, e => { const b = e.target.closest?.("[data-le]"); if (!b) return; const g = b.closest(".grupo"); g.querySelectorAll(".a").forEach(x => x.classList.remove("a")); b.classList.add("a"); g.querySelector(".lido").textContent = b.dataset.le; });
abre(true);
}
