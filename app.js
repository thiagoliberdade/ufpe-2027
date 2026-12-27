{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const CH = "ufpe2027", LET = "ABCDE", porId = Object.fromEntries(Q.map(x => [x.id, x]));
/* r: respostas {id:[acertos, erros, última certa?]}, t: tarefas {dia:[...]}, c: cartões {i:[caixa, data]}, s: simulado aberto, h: histórico */
let E = { r: {}, t: {}, c: {}, s: null, h: [] };
try { E = Object.assign(E, JSON.parse(localStorage.getItem(CH) || "{}")); } catch (e) {}
const salvar = () => { try { localStorage.setItem(CH, JSON.stringify(E)); } catch (e) {} };
const mistura = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dataDe = s => { const [a, m, d] = s.split("-"); return new Date(a, m - 1, d); };
const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const dias = (a, b) => Math.round((b - a) / 864e5);
const num = (v, c = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: c });
const chip = x => `<span class="chip ${MAT[x.m].tinta}">${MAT[x.m].nome}: ${esc(x.tema)}</span>`;
const marca = (id, ok) => { const r = E.r[id] || [0, 0, 0]; r[ok ? 0 : 1]++; r[2] = ok ? 1 : 0; E.r[id] = r; };

/* ---------- Hoje ---------- */
const BL = ["Revisão, 20 min", "Específicos, 70 min", "Matéria básica, 70 min", "Fechamento, 20 min"];
let dSel = Math.max(0, Math.min(19, dias(dataDe(PLANO[0][0]), hoje())));
function pintaHoje() {
  const f = dias(hoje(), dataDe("2027-01-24"));
  $("faltam").textContent = Math.max(0, f);
  $("faltamTxt").textContent = f > 1 ? "dias para a prova" : f === 1 ? "dia para a prova" : f === 0 ? "é hoje. Boa prova!" : "a prova já passou";
  const dom = m => { const b = Q.filter(x => x.m === m); return Math.round(100 * b.filter(x => E.r[x.id]?.[2]).length / b.length); };
  const pos = { es: [150, 135, "#e6007e", 100, 95], pt: [290, 135, "#00a3e0", 338, 95], rl: [220, 250, "#ffe500", 220, 300] };
  $("tintas").innerHTML = Object.entries(pos).map(([m, p]) => `<circle cx="${p[0]}" cy="${p[1]}" r="120" fill="${p[2]}"/>`).join("") +
    Object.entries(pos).map(([m, p]) => `<text x="${p[3]}" y="${p[4]}" text-anchor="middle" class="g">${dom(m)}%</text><text x="${p[3]}" y="${p[4] + 21}" text-anchor="middle">${MAT[m].nome}</text>`).join("") +
    `<rect x="165" y="130" width="110" height="68" fill="#111"/><text x="220" y="165" text-anchor="middle" class="g" style="fill:#fff;font-size:25px">${dom("lg")}%</text><text x="220" y="185" text-anchor="middle" style="fill:#fff">Legislação</text>`;
  $("tira").innerHTML = PLANO.map((p, i) => `<button data-d="${i}" aria-pressed="${i === dSel}" aria-label="Dia ${i + 1}" style="--h:${(E.t[i] || []).filter(Boolean).length * 25}%"><i></i><b>${i + 1}</b></button>`).join("");
  const p = PLANO[dSel];
  $("diaT").textContent = "Dia " + (dSel + 1);
  $("diaD").textContent = dataDe(p[0]).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) + (dSel === 0 && hoje() < dataDe(p[0]) ? ". O plano ainda não começou." : ".");
  const sub = ["Cartões vencidos e erros anteriores", p[1], p[2], "Anotar os erros e rever as explicações"];
  $("tarefas").innerHTML = BL.map((b, i) => `<li><label for="t${i}"><input type="checkbox" id="t${i}" data-t="${i}" ${(E.t[dSel] || [])[i] ? "checked" : ""}><span><b>${esc(sub[i])}</b><small>${b}</small></span></label></li>`).join("");
}
$("tira").onclick = e => { const b = e.target.closest("button"); if (b) { dSel = +b.dataset.d; pintaHoje(); } };
$("tarefas").onchange = e => { const a = E.t[dSel] || [0, 0, 0, 0]; a[e.target.dataset.t] = e.target.checked ? 1 : 0; E.t[dSel] = a; salvar(); const id = e.target.id; pintaHoje(); $(id).focus(); };
$("bCopiar").onclick = async () => { const s = JSON.stringify(E); $("codigo").value = s; try { await navigator.clipboard.writeText(s); $("bMsg").textContent = "Código copiado."; } catch (e) { $("codigo").select(); $("bMsg").textContent = "Copie o texto selecionado abaixo."; } };
$("bColar").onclick = () => { try { const n = JSON.parse($("codigo").value); if (!n || typeof n.r !== "object" || typeof n.t !== "object" || typeof n.c !== "object") throw 0; E = Object.assign({ r: {}, t: {}, c: {}, s: null, h: [] }, n); salvar(); pintaHoje(); $("bMsg").textContent = "Progresso carregado."; } catch (e) { $("bMsg").textContent = "Código inválido. Cole o texto completo."; } };

/* ---------- Questão ---------- */
const questao = (x, perm, marcada, revela) => `${chip(x)}${x.apoio ? `<p class="apoio">${esc(x.apoio)}</p>` : ""}<p class="enun">${esc(x.texto)}</p><div class="ops">${perm.map((o, i) => `<button data-o="${o}" ${revela ? "disabled" : ""} class="${revela ? (o === 0 ? "certa" : o === marcada ? "errada" : "") : o === marcada ? "sel" : ""}"><b>${LET[i]}</b><span>${esc(x.ops[o])}</span></button>`).join("")}</div>`;

/* ---------- Treino ---------- */
let filtro = "tudo", fila = [], at = null;
const FIL = { tudo: "Tudo", es: "Específicos", pt: "Português", lg: "Legislação", rl: "Lógica", erros: "Meus erros" };
const pega = () => Q.filter(x => filtro === "tudo" || (filtro === "erros" ? E.r[x.id] && !E.r[x.id][2] : x.m === filtro));
function proxima() {
  if (!fila.length) { const b = mistura(pega()); fila = [...b.filter(x => !E.r[x.id]), ...b.filter(x => E.r[x.id] && !E.r[x.id][2]), ...b.filter(x => E.r[x.id]?.[2])]; }
  const x = fila.shift(); at = x ? { x, perm: mistura([0, 1, 2, 3, 4]), m: null } : null; pintaTreino();
}
function pintaTreino() {
  $("filtros").innerHTML = Object.entries(FIL).map(([k, v]) => `<button data-f="${k}" aria-pressed="${k === filtro}">${v}</button>`).join("");
  if (!at) { $("tq").innerHTML = "<p>Nenhum erro pendente. Escolha outra matéria.</p>"; return; }
  const ok = at.m === 0;
  $("tq").innerHTML = questao(at.x, at.perm, at.m, at.m !== null) + (at.m === null ? "" : `<div class="porque" role="status"><b>${ok ? "Certo." : "Não foi desta vez."}</b>${esc(at.x.porque)}</div><button class="cheio" id="prox">Próxima</button>`);
}
$("filtros").onclick = e => { const b = e.target.closest("button"); if (b) { filtro = b.dataset.f; fila = []; proxima(); } };
$("tq").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.id === "prox") { proxima(); scrollTo(0, 0); return; } at.m = +b.dataset.o; marca(at.x.id, at.m === 0); salvar(); pintaTreino(); $("prox").focus({ preventScroll: true }); };

/* ---------- Simulado ---------- */
const TIPOS = { rapido: { n: { es: 6, pt: 5, lg: 3, rl: 1 }, min: 30 }, completo: { n: { es: 25, pt: 20, lg: 10, rl: 5 }, min: 240 } };
let rev = null, sair = false;
function comeca(t) {
  const ids = Object.entries(TIPOS[t].n).flatMap(([m, n]) => { const s = mistura(Q.filter(x => x.m === m)).slice(0, n); return s.sort((a, b) => (a.apoio || "").localeCompare(b.apoio || "")).map(x => x.id); });
  E.s = { t, ids, p: ids.map(() => mistura([0, 1, 2, 3, 4])), a: ids.map(() => null), i: 0, fim: Date.now() + TIPOS[t].min * 6e4 }; rev = null; sair = false; salvar(); pintaSim(); scrollTo(0, 0);
}
function termina() {
  const s = E.s, mm = {}; s.ids.forEach((id, i) => { const m = porId[id].m; mm[m] ??= [0, 0]; mm[m][1]++; if (s.a[i] === 0) mm[m][0]++; if (s.a[i] !== null) marca(id, s.a[i] === 0); });
  const c = s.a.filter(a => a === 0).length; E.h.unshift({ d: Date.now(), t: s.t, c, n: s.ids.length, mm }); E.h = E.h.slice(0, 20); rev = { ...s, c, mm }; E.s = null; salvar(); pintaSim(); scrollTo(0, 0);
}
const relogio = () => { const s = E.s; if (!s) return; const r = s.fim - Date.now(); if (r <= 0) return termina(); const e = $("tempo"), t = Math.floor(r / 1000); if (e) e.textContent = `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
setInterval(relogio, 1000);
const barras = mm => Object.entries(mm).map(([m, [c, n]]) => `<div class="bar"><b>${MAT[m].nome}</b><span><i style="width:${100 * c / n}%;background:var(--${MAT[m].tinta})"></i></span><b>${c}/${n}</b></div>`).join("");
function pintaSim() {
  const s = E.s, el = $("sim"); $("provas").hidden = !!s;
  if (s) {
    const x = porId[s.ids[s.i]], n = s.a.filter(a => a !== null).length;
    el.innerHTML = `<div class="rel"><span>Questão ${s.i + 1} de ${s.ids.length}</span><span id="tempo"></span></div><div class="q">${questao(x, s.p[s.i], s.a[s.i], false)}<div class="fila"><button data-n="-1" ${s.i ? "" : "disabled"}>Anterior</button><button class="cheio" data-n="1" ${s.i < s.ids.length - 1 ? "" : "disabled"}>Próxima</button><button data-fim>${sair ? `Confirmar: ${s.ids.length - n} em branco` : "Entregar"}</button></div><div class="grade">${s.a.map((a, i) => `<button data-i="${i}" aria-label="Questão ${i + 1}${a === null ? ", em branco" : ", respondida"}" class="${a === null ? "" : "f"} ${i === s.i ? "a" : ""}">${i + 1}</button>`).join("")}</div></div>`;
    relogio(); return;
  }
  if (rev) {
    el.innerHTML = `<h1>Resultado</h1><div class="placar">${num(100 * rev.c / rev.ids.length)}</div><p>pontos de 100, com ${rev.c} acertos em ${rev.ids.length} questões.</p>${barras(rev.mm)}<div class="fila" style="margin:22px 0 30px"><button class="cheio" data-novo>Novo simulado</button></div><h2>Correção</h2><div class="q">${rev.ids.map((id, i) => `<div style="margin-bottom:34px"><b>${i + 1}. ${rev.a[i] === 0 ? "Certa" : rev.a[i] === null ? "Em branco" : "Errada"}</b><br>${questao(porId[id], rev.p[i], rev.a[i], true)}<div class="porque">${esc(porId[id].porque)}</div></div>`).join("")}</div>`; return;
  }
  el.innerHTML = `<h1>Simulado</h1><p>As questões seguem a proporção do edital e são sorteadas do banco de ${Q.length} questões do site. O relógio continua se você sair da página.</p><div class="escolha"><div style="background:var(--c);color:#111"><b>15</b><p>questões em 30 minutos. Bom para o fim do dia.</p><button data-t="rapido" style="background:#111;color:#fff;border-color:#111">Começar o rápido</button></div><div style="background:var(--m);color:#fff"><b>60</b><p>questões em 4 horas, como na prova.</p><button data-t="completo" style="background:#fff;color:#111;border-color:#fff">Começar o completo</button></div></div>${E.h.length ? `<h2>Seus resultados</h2>${E.h.map(h => `<div class="bar"><b>${new Date(h.d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}, ${h.n}q</b><span><i style="width:${100 * h.c / h.n}%;background:var(--m)"></i></span><b>${num(100 * h.c / h.n)}</b></div>`).join("")}` : ""}`;
}
$("sim").onclick = e => {
  const b = e.target.closest("button"), s = E.s; if (!b) return; const d = b.dataset;
  if (d.t) return comeca(d.t); if ("novo" in d) { rev = null; pintaSim(); return scrollTo(0, 0); } if (!s) return;
  if ("fim" in d) { if (sair || !s.a.includes(null)) { sair = false; return termina(); } sair = true; return pintaSim(); }
  sair = false; if (d.o) s.a[s.i] = s.a[s.i] === +d.o ? null : +d.o; if (d.n) s.i += +d.n; if (d.i) s.i = +d.i; salvar(); pintaSim(); if (d.n || d.i) scrollTo(0, 0);
};
$("lp").innerHTML = PROVAS.map(p => `<li><b><a href="${p[2]}" target="_blank" rel="noopener">${p[0]}</a></b>${p[3] ? ` · <a href="${p[3]}" target="_blank" rel="noopener">gabarito</a>` : ""}<br><span class="nota">${p[1]}</span></li>`).join("");

/* ---------- Cartões: caixas de 1, 3 e 7 dias ---------- */
const INT = [0, 1, 3, 7]; let ci = null, vira = false;
const vencidos = () => CARTOES.map((_, i) => i).filter(i => !E.c[i] || E.c[i][1] <= hoje().getTime());
function pintaCartao() {
  const v = vencidos(); $("cInfo").textContent = v.length ? `${v.length} para rever hoje. Quem você lembra volta em 1, 3 e 7 dias.` : "Nada para rever hoje. Volte amanhã.";
  if (ci === null || !v.includes(ci)) { ci = v.length ? v[Math.random() * v.length | 0] : null; vira = false; }
  if (ci === null) { $("cc").innerHTML = ""; return; } const [m, p, r] = CARTOES[ci];
  $("cc").innerHTML = `<button class="carta ${MAT[m].tinta}" data-v><small>${MAT[m].nome}${vira ? ": " + esc(p) : ""}</small><span>${esc(vira ? r : p)}</span><small>${vira ? "Lembrou?" : "Tente responder e toque para ver"}</small></button>${vira ? '<div class="fila"><button data-r="0">Não lembrei</button><button class="cheio" data-r="1">Lembrei</button></div>' : ""}`;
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
  const z = +$("zoom").value, k = $("vb"), g = k.getContext("2d"), F = "Archivo, Arial"; $("zoomN").textContent = num(z) + "×"; g.fillStyle = cor("--soft"); g.fillRect(0, 0, 720, 380);
  const corpo = 60 * z, m = document.createElement("canvas"); m.width = m.height = 40; const h = m.getContext("2d"); h.font = `800 26px ${F}`; h.textAlign = "center"; h.textBaseline = "middle"; h.fillStyle = "#e6007e"; h.fillText("g", 20, 18);
  const lado = (x, f) => { g.save(); g.beginPath(); g.rect(x, 0, 352, 330); g.clip(); f(x + 176); g.restore(); };
  lado(0, x => { g.font = `800 ${corpo}px ${F}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#00a3e0"; g.fillText("g", x, 165); });
  lado(368, x => { g.imageSmoothingEnabled = false; const l = 40 * corpo / 26; g.drawImage(m, x - l / 2, 165 - 18 * corpo / 26, l, l); });
  g.fillStyle = cor("--ink"); g.font = `700 30px ${F}`; g.textAlign = "center"; g.fillText("Vetor", 176, 358); g.fillText("Bitmap", 544, 358);
}
$("zoom").oninput = vetor;
let sang = false;
function corte() {
  const d = +$("desv").value, e = 9; $("desvN").textContent = num(d) + " mm"; $("sanB").setAttribute("aria-pressed", sang);
  $("sanT").textContent = sang ? "Com 3 mm de arte além do corte, o desvio só remove sobra. Não aparece papel branco." : d ? "Sem sangria, a arte termina na linha de corte. Qualquer desvio deixa um filete branco na borda." : "Corte perfeito. Agora aumente o desvio e veja o que acontece sem sangria.";
  const x = 110, y = 55, w = 260, h = 210, b = sang ? 3 * e : 0, s = d * e;
  $("sanS").innerHTML = `<rect x="50" y="10" width="380" height="300" fill="#fff" stroke="#999"/><rect x="${x - b}" y="${y - b}" width="${w + 2 * b}" height="${h + 2 * b}" fill="#00a3e0"/><circle cx="240" cy="160" r="62" fill="#ffe500"/><text x="240" y="165" text-anchor="middle" style="fill:#111">Arte</text>${!sang && d ? `<path d="M${x + w} ${y + s}h${s}v${h}h${-w}v${-s}h${w - s}z" fill="#e6007e" opacity=".28"/>` : ""}<rect x="${x + s}" y="${y + s}" width="${w}" height="${h}" fill="none" stroke="#e6007e" stroke-width="3" stroke-dasharray="9 6"/><text x="${x + s + 8}" y="${y + s + 22}" style="fill:#111">Corte real</text>`;
}
$("desv").oninput = corte; $("sanB").onclick = () => { sang = !sang; corte(); };
const IMP = {
  Offset: ["Plano e indireto. A chapa passa a imagem para a blanqueta de borracha, e ela imprime no papel. Compensa em tiragens médias e grandes.", `<circle cx="150" cy="75" r="58" fill="var(--m)"/><circle cx="250" cy="150" r="58" fill="var(--c)"/><circle cx="350" cy="225" r="0"/><rect x="60" y="212" width="380" height="10" fill="var(--ink)"/><text x="150" y="80" text-anchor="middle" style="fill:#fff">Chapa</text><text x="250" y="155" text-anchor="middle" style="fill:#111">Blanqueta</text><text x="250" y="248" text-anchor="middle">Papel</text>`],
  Serigrafia: ["A tinta atravessa uma tela permeável, empurrada pelo rodo. Serve a tecido, vidro, plástico e pequenas tiragens.", `<path d="M215 50h50l-8 95h-34z" fill="var(--m)"/><path d="M60 155h360" stroke="var(--c)" stroke-width="12" stroke-dasharray="14 6"/><path d="M130 172v32M190 172v32M250 172v32M310 172v32" stroke="var(--m)" stroke-width="7"/><rect x="60" y="212" width="380" height="10" fill="var(--ink)"/><text x="240" y="38" text-anchor="middle">Rodo</text><text x="62" y="138">Tela</text><text x="240" y="248" text-anchor="middle">Suporte</text>`],
  Flexografia: ["O clichê flexível em alto-relevo recebe tinta e carimba o suporte. É comum em embalagens, rótulos e sacolas.", `<circle cx="250" cy="125" r="66" fill="var(--c)"/>${Array.from({ length: 12 }, (_, i) => `<rect x="238" y="45" width="24" height="16" fill="var(--m)" transform="rotate(${i * 30} 250 125)"/>`).join("")}<rect x="60" y="212" width="380" height="10" fill="var(--ink)"/><text x="250" y="130" text-anchor="middle" style="fill:#111">Clichê</text><text x="250" y="248" text-anchor="middle">Embalagem</text>`],
  Rotogravura: ["O cilindro é gravado com alvéolos em baixo-relevo, que guardam a tinta. O preparo é caro; vale em tiragens muito altas.", `<circle cx="250" cy="130" r="80" fill="var(--c)"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="250" cy="56" r="7" fill="var(--m)" transform="rotate(${i * 22.5} 250 130)"/>`).join("")}<rect x="60" y="212" width="380" height="10" fill="var(--ink)"/><text x="250" y="135" text-anchor="middle" style="fill:#111">Cilindro</text><text x="250" y="248" text-anchor="middle">Bobina</text>`]
};
function processo(k) { $("impB").innerHTML = Object.keys(IMP).map(n => `<button data-k="${n}" aria-pressed="${n === k}">${n}</button>`).join(""); $("impT").textContent = IMP[k][0]; $("impS").innerHTML = IMP[k][1]; }
$("impB").onclick = e => { const b = e.target.closest("button"); if (b) processo(b.dataset.k); };
function tipo() {
  const k = $("tipo"), g = k.getContext("2d"), v = +$("trk").value, F = "Archivo, Arial", T = "Tipografia"; $("trkN").textContent = v;
  g.clearRect(0, 0, 760, 380); let c = 124; const fonte = () => { g.font = `700 ${c}px ${F}`; }; fonte(); const larg = () => [...T].reduce((s, l) => s + g.measureText(l).width + v / 1000 * c, 0);
  while (larg() > 575) { c -= 2; fonte(); }
  const base = 225, md = l => g.measureText(l), X = md("x").actualBoundingBoxAscent, A = md("f").actualBoundingBoxAscent, C = md("T").actualBoundingBoxAscent, D = md("p").actualBoundingBoxDescent;
  let x = 10; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillStyle = cor("--ink"); for (const l of T) { g.fillText(l, x, base); x += md(l).width + v / 1000 * c; }
  const L = [["Ascendente", base - A, "#e6007e"], ["Altura-x", base - X, "#00a3e0"], ["Base", base, "#e6007e"], ["Descendente", base + D, "#00a3e0"]];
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
  $("dgS").innerHTML = `<circle cx="${b[0]}" cy="${b[1]}" r="${b[2]}" fill="var(--c)"/><circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" fill="var(--m)" fill-opacity=".85"/><text x="${a[0] - (k[0] === "A" ? 40 : 0)}" y="138" text-anchor="middle" style="font-size:26px;fill:#fff">A</text><text x="${dentro ? 318 : b[0] + (k[0] === "A" ? 40 : 0)}" y="138" text-anchor="middle" style="font-size:26px;fill:#111">B</text>`; }
$("dgB").onclick = e => { const b = e.target.closest("button"); if (b) diagrama(b.dataset.k); };
const PZ = [["Atos do processo (9.784)", 5], ["Manifestação após instrução (9.784)", 10], ["Recurso (9.784)", 10], ["Entrar em exercício (8.112)", 15], ["Posse (8.112)", 30], ["Decidir o processo (9.784)", 30], ["Sindicância (8.112)", 30], ["Processo disciplinar (8.112)", 60], ["Suspensão máxima (8.112)", 90]]; let esc2 = false;
const prazos = () => { $("pzB").setAttribute("aria-pressed", esc2); $("pzB").textContent = esc2 ? "Mostrar números" : "Esconder números"; $("pz").innerHTML = PZ.map(([n, d]) => `<span>${n}</span><div>${esc2 ? "<b>?</b>" : `<i style="width:${d / 90 * 78}%"></i><b>${d}</b>`}</div>`).join(""); };
$("pzB").onclick = () => { esc2 = !esc2; prazos(); };
const VS = [...document.querySelectorAll("[data-v]")]; $("irVis").innerHTML = "<option value=''>Ir para um infográfico</option>" + VS.map((v, i) => `<option value="${i}">${v.dataset.v}</option>`).join("");
$("irVis").onchange = e => { if (e.target.value !== "") VS[e.target.value].scrollIntoView({ block: "start" }); e.target.value = ""; };
const telas = () => { reticula(); vetor(); tipo(); };
sintese(false); corte(); processo("Offset"); contraste(); diedro(true); diagrama("Todo A é B"); prazos(); telas();
document.fonts?.load("800 40px Archivo").then(telas).catch(() => {}); new MutationObserver(telas).observe(document.documentElement, { attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme:dark)").addEventListener("change", telas);

/* ---------- Navegação ---------- */
const VISTAS = ["hoje", "visuais", "treino", "simulado", "cartoes"];
function rota() {
  const h = location.hash.slice(1), v = VISTAS.includes(h) ? h : "hoje";
  for (const n of VISTAS) $("v-" + n).hidden = n !== v;
  document.querySelectorAll("nav a").forEach(a => a.getAttribute("href") === "#" + v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (v === "hoje") pintaHoje(); if (v === "treino" && !at) proxima(); if (v === "simulado") pintaSim(); if (v === "cartoes") pintaCartao(); if (v === "visuais") telas(); scrollTo(0, 0);
}
addEventListener("hashchange", rota); rota();
}
