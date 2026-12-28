/* Conta por e-mail: guarda a evolução no Firebase e devolve em qualquer navegador. Fala direto com a API do Firebase
   por fetch, sem biblioteca. O site continua gravando primeiro no navegador; a conta é uma cópia que se mantém em dia.
   No banco há um documento por conta: `e` é o estado E em texto e `ws` são os códigos dos últimos envios.
   No navegador: "ufpe2027-conta" é a sessão N, "ufpe2027-sem-conta" o progresso separado de quem usava sem conta e
   "ufpe2027-conta-<uid>" o que ainda não tinha subido quando a pessoa saiu.
   N: uid, email, nome (guardado na própria conta; "" se não há, null se ainda não se sabe), por (formas de entrar: "password", "google.com"), rt (renova o acesso), base (último texto igual ao da conta), ut (versão na conta), ws,
   env (envio sem resposta confirmada), dono (true se abre o painel de acessos), outro (simulado aberto da conta, se diferente do daqui) e vencida. */
const CONTA = ({ $, esc, ler, trocar, reler, vazio, repinta, nomeSim }) => {
  const K = "ufpe2027-conta", SEM = "ufpe2027-sem-conta", txt = JSON.stringify;
  const AUTH = "https://identitytoolkit.googleapis.com/v1/accounts:", TOKEN = "https://securetoken.googleapis.com/v1/token";
  const NOME = `projects/${FIREBASE.projeto}/databases/(default)/documents`, BANCO = "https://firestore.googleapis.com/v1/";
  const pega = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const poe = (k, v) => { try { v ? localStorage.setItem(k, txt(v)) : localStorage.removeItem(k); } catch (e) {} };
  const cheio = e => !!e && (["l", "d", "r", "c"].some(k => Object.keys(e[k] || {}).length) || !!e.s || !!e.h?.length);
  let N = pega(K), tk = null, ocupada = false, puxando = false, denovo = false, aba = false, parada = false, timer = 0, est = "", modo = "entrar", feito = "";
  const guardaN = () => poe(K, N);
  /* o que vai para a conta. Com um simulado diferente em cada aparelho, o da conta fica como está até a pessoa escolher */
  const corpo = () => txt(N.outro ? { ...ler(), s: N.outro } : ler()), falta = () => corpo() !== N.base;

  /* ---------- Rede ---------- */
  async function api(url, opc = {}) {
    let r, j = {};
    try { r = await fetch(url, { ...opc, signal: AbortSignal.timeout(20000) }); j = await r.json().catch(() => ({})); } catch (e) { throw { rede: true }; }
    return { ok: r.ok, n: r.status, j, erro: String(j.error?.message || ""), cod: j.error?.status || "" };
  }
  const auth = (acao, dados) => api(`${AUTH}${acao}?key=${FIREBASE.chave}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Firebase-Locale": "pt-BR" }, body: txt(dados) });
  const fichaDe = (id, uid, s) => ({ id, uid, ate: Date.now() + (s - 120) * 1000 });
  async function acesso(novo) {
    if (!novo && tk && tk.uid === N.uid && Date.now() < tk.ate) return tk.id;
    const uid = N.uid, r = await api(`${TOKEN}?key=${FIREBASE.chave}`, { method: "POST", body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: N.rt }) });
    if (N?.uid !== uid) throw { mudou: true };
    if (!r.ok) { if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(r.erro)) { N.vencida = 1; tk = null; guardaN(); throw { vencida: true }; } throw { servico: r.erro }; }
    if (r.j.refresh_token && r.j.refresh_token !== N.rt) { N.rt = r.j.refresh_token; guardaN(); }
    tk = fichaDe(r.j.id_token, uid, +r.j.expires_in); return tk.id;
  }
  /* GET e DELETE no documento da pessoa; POST grava por documents:commit, com a versão esperada */
  async function banco(metodo, dados) {
    const uid = N.uid, corpoTxt = dados && txt(dados), manter = document.hidden && (!corpoTxt || new Blob([corpoTxt]).size < 6e4), id = await acesso();
    const r = await api(BANCO + NOME + (dados ? ":commit" : "/progresso/" + uid), { method: metodo, keepalive: manter, headers: { Authorization: "Bearer " + id, ...(dados && { "Content-Type": "application/json" }) }, body: corpoTxt });
    if (N?.uid !== uid) throw { mudou: true };
    if (r.n === 401) tk = null;
    return r;
  }

  /* ---------- Sincronização ---------- */
  async function baixa() {
    const r = await banco("GET");
    if (r.n === 404) { if (N.ut) await acesso(true); /* sumiu: se a conta foi apagada em outro aparelho, para aqui */ N.base = N.ut = N.env = null; N.ws = []; return guardaN(); }
    if (!r.ok) throw { servico: r.erro };
    const f = r.j.fields, novo = f.e.stringValue, ws = (f.ws?.arrayValue?.values || []).map(x => x.stringValue);
    /* o envio chegou, mas a resposta se perdeu: a base é o que foi enviado, senão as respostas contariam em dobro */
    const base = N.env && ws.includes(N.env.id) ? N.env.e : N.base, antes = txt(ler()), meu = ler().s, tinha = !!N.outro;
    const { e: x, outro } = JUNTA(JSON.parse(corpo()), JSON.parse(novo), base && JSON.parse(base)), e = Object.assign(vazio(), x);
    if (tinha) { const da = outro || e.s; if (!meu || !da) { e.s = meu || da; N.outro = null; } else { const s = JUNTA({ s: meu }, { s: da }); e.s = s.e.s; N.outro = s.outro; } } else N.outro = outro;
    Object.assign(N, { base: novo, ut: r.j.updateTime, ws, env: null }); guardaN();
    if (txt(e) !== antes) { trocar(e); repinta(); }
  }
  async function envia() {
    const e = corpo(), id = Math.random().toString(36).slice(2, 12), ws = [...(N.ws || []), id].slice(-20);
    N.env = { id, e }; guardaN();
    const r = await banco("POST", { writes: [{ update: { name: `${NOME}/progresso/${N.uid}`, fields: { e: { stringValue: e }, ws: { arrayValue: { values: ws.map(x => ({ stringValue: x })) } } } }, currentDocument: N.ut ? { updateTime: N.ut } : { exists: false } }] });
    if (r.ok) { Object.assign(N, { base: e, ut: r.j.writeResults[0].updateTime, ws, env: null }); guardaN(); return true; }
    if (r.n === 409 || r.n === 404 || r.cod === "FAILED_PRECONDITION") return false; /* outro aparelho gravou antes */
    throw { servico: r.erro };
  }
  const daqui = (s, puxa) => { clearTimeout(timer); timer = setTimeout(() => { timer = 0; sincroniza(puxa); }, s * 1000); };
  async function sincroniza(puxa = false) {
    if (!N || N.vencida || parada) return pinta();
    if (ocupada) { denovo = denovo || puxa; return; }
    ocupada = true; clearTimeout(timer); timer = 0; let volta = 0; if (est !== "salvo") est = "enviando"; pinta();
    try {
      for (let i = 0; i < 6 && N && !parada; i++) {
        if (puxa || !N.ut) { puxando = true; await baixa(); puxando = puxa = false; }
        if (!falta()) break;
        if (!await envia()) puxa = true;
      }
      est = N && falta() ? (volta = 30, "erro") : "salvo";
    } catch (x) {
      if (x.rede) { est = "rede"; volta = 30; } else if (x.servico !== undefined) { est = "erro"; volta = 300; console.warn("Conta:", x.servico); } else if (!x.vencida && !x.mudou) { est = "erro"; console.error(x); }
    }
    ocupada = puxando = false; pinta();
    if (aba) { aba = false; outraAba(); }
    if (denovo) { denovo = false; return sincroniza(true); }
    if (volta && N && !N.vencida && !document.hidden) daqui(volta, true);
  }
  const mudou = () => { if (!N || N.vencida || !falta()) return; if (est === "salvo") { est = "enviando"; pinta(); } if (!timer) daqui(4); };

  /* ---------- Nome ---------- */
  const limpa = s => s.trim().replace(/\s+/g, " ").slice(0, 40);
  const poeNome = (n, por = N?.por) => { if (!N || (N.nome === n && txt(N.por) === txt(por))) return; N.nome = n; N.por = por; guardaN(); repinta(); pinta(); };
  /* o nome pode ter mudado em outro aparelho. Sem resposta, fica o que já estava */
  async function buscaNome() { if (!N || N.vencida) return; const uid = N.uid; try { const r = await auth("lookup", { idToken: await acesso() }); const u = r.j?.users?.[0]; if (r.ok && N?.uid === uid) { poeNome(u?.displayName || "", (u?.providerUserInfo || []).map(x => x.providerId)); if (u) await registra(u); await veDono(uid); } } catch (e) {} }
  /* só a conta dona do painel consegue listar `pessoas`: a resposta do banco diz se o atalho aparece, sem e-mail escrito no código. Pergunta uma vez por entrada */
  async function veDono(uid) { if (N.dono !== undefined) return; const r = await api(`${BANCO}${NOME}/pessoas?pageSize=1`, { headers: { Authorization: "Bearer " + await acesso() } }); if ((r.ok || r.n === 403) && N?.uid === uid) { N.dono = r.ok; guardaN(); pinta(); } }
  /* ficha da conta para o painel de quem faz o site (painel.html): nome, e-mail, criação e último acesso */
  const ficha = async (metodo, campos) => api(`${BANCO}${NOME}/pessoas/${N.uid}`, { method: metodo, headers: { Authorization: "Bearer " + await acesso(), "Content-Type": "application/json" }, body: campos && txt({ fields: campos }) });
  const registra = u => ficha("PATCH", { n: { stringValue: (u.displayName || "").slice(0, 100) }, m: { stringValue: u.email }, c: { integerValue: String(+u.createdAt || 0) }, f: { integerValue: String(Date.now()) } });
  async function mudaNome(n) { const uid = N.uid; certo(await auth("update", { idToken: await acesso(), displayName: n })); if (N?.uid === uid) { poeNome(n); buscaNome(); } }

  /* ---------- Entrar, sair, apagar ---------- */
  const guardaResto = () => { if (falta()) { const { base, ut, ws, env, outro } = N; poe(`${K}-${N.uid}`, { e: ler(), base, ut, ws, env, outro }); return true; } return false; };
  function abre(r, juntar) {
    const uid = r.localId, sessao = { uid, email: r.email, nome: r.displayName || null, rt: r.refreshToken };
    if (N?.uid === uid) { Object.assign(N, sessao); delete N.vencida; guardaN(); }
    else {
      let e = vazio(); if (N) guardaResto(); else if (juntar) e = ler(); else if (cheio(ler())) poe(SEM, ler());
      N = { ...sessao, base: null, ut: null, ws: [], env: null, outro: null };
      const g = pega(`${K}-${uid}`); if (g) { const j = JUNTA(g.e, e); e = Object.assign(vazio(), j.e); Object.assign(N, { base: g.base, ut: g.ut, ws: g.ws, env: g.env, outro: g.outro || j.outro }); }
      guardaN(); trocar(e); poe(`${K}-${uid}`, null);
    }
    tk = fichaDe(r.idToken, uid, +r.expiresIn); est = ""; feito = ""; repinta(); return sincroniza(true).then(buscaNome).then(voltaAoPainel);
  }

  /* quem veio do painel sem ter entrado volta para lá */
  const voltaAoPainel = () => { try { if (N && sessionStorage.getItem("ufpe2027-painel")) { sessionStorage.removeItem("ufpe2027-painel"); location.assign("painel.html"); } } catch (e) {} };

  /* Google: a própria aba vai ao Google e volta para cá com um código, que o Firebase troca pela conta. Sem janela extra
     e sem passar pelo domínio do Firebase, que o Safari do iPhone bloqueia. O endereço de volta precisa estar no cliente
     OAuth do projeto (Google Cloud, Credenciais) e o domínio, nos autorizados do Firebase. IDA guarda o pedido até a volta. */
  const IDA = "ufpe2027-google", VOLTA = location.origin + location.pathname.replace(/index\.html$/, "");
  async function google(fim, juntar) {
    const r = certo(await auth("createAuthUri", { providerId: "google.com", continueUri: VOLTA, authFlowType: "CODE_FLOW", oauthScope: "profile", customParameter: { prompt: "select_account" } }));
    sessionStorage.setItem(IDA, txt({ sessao: r.sessionId, estado: new URL(r.authUri).searchParams.get("state"), fim, juntar })); location.assign(r.authUri);
  }
  function voltaDoGoogle() {
    const q = new URLSearchParams(location.search), url = location.href.split("#")[0]; if (!q.has("state") || !(q.has("code") || q.has("error"))) return;
    let ida = null; try { ida = JSON.parse(sessionStorage.getItem(IDA)); sessionStorage.removeItem(IDA); } catch (e) {}
    history.replaceState(null, "", location.pathname + "#conta");
    return async () => {
      if (q.has("error")) return diz("Você não concluiu a entrada com o Google.");
      if (!ida || ida.estado !== q.get("state")) return diz("A entrada com o Google expirou. Tente de novo.");
      diz("Um momento…");
      try {
        const r = certo(await auth("signInWithIdp", { requestUri: url, sessionId: ida.sessao, returnSecureToken: true }));
        if (r.needConfirmation || !r.idToken) return diz("Este e-mail já tem conta com senha. Entre com a senha.");
        if (ida.fim === "apagar") { if (r.localId !== N?.uid) return diz("Você escolheu outra conta do Google. Nada foi apagado."); return await apaga(r); }
        await abre(r, ida.juntar);
      } catch (x) { diz(falha(x)); }
    };
  }
  function fecha(e) { N = null; tk = null; est = ""; clearTimeout(timer); timer = 0; guardaN(); if (e) { trocar(e); poe(SEM, null); } modo = "entrar"; repinta(); pinta(); }
  async function sai() {
    await sincroniza(); if (!N) return; const resto = guardaResto();
    fecha(pega(SEM) || vazio()); diz(resto ? "Você saiu. O que ainda não tinha subido ficou guardado neste navegador e entra na conta no seu próximo acesso por aqui." : "Você saiu. Sua evolução está guardada na conta.");
  }
  const ERROS = [[/EMAIL_EXISTS/, "Este e-mail já tem conta. Toque em “Já tenho conta” ou entre com o Google."], [/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND/, "E-mail ou senha incorretos. Se você já entrou com o Google, use o botão do Google."], [/INVALID_EMAIL|MISSING_EMAIL/, "Confira o e-mail digitado."], [/WEAK_PASSWORD|PASSWORD_DOES_NOT_MEET/, "Senha fraca. Use pelo menos 6 caracteres."], [/TOO_MANY_ATTEMPTS|QUOTA_EXCEEDED|RESET_PASSWORD_EXCEED/, "Muitas tentativas. Espere alguns minutos e tente de novo."], [/USER_DISABLED/, "Esta conta foi desativada."], [/OPERATION_NOT_ALLOWED|ADMIN_ONLY|CONFIGURATION_NOT_FOUND/, "Esta forma de entrar está desligada no momento."]];
  const falha = x => x.nome ? "Escreva seu nome." : x.vencida ? "Seu acesso expirou. Entre de novo." : x.rede ? "Sem conexão. Tente de novo quando a internet voltar." : ERROS.find(e => e[0].test(x.servico))?.[1] || (console.warn("Conta:", x), "Não deu certo agora. Tente de novo em alguns minutos.");
  const certo = r => { if (!r.ok) throw { servico: r.erro }; return r.j; };
  /* `r` é uma entrada recém-feita, com senha ou Google: apagar exige confirmar quem é */
  async function apaga(r) {
    const uid = N.uid;
    if (N?.uid !== uid || r.localId !== uid) return;
    parada = true;
    try {
      while (ocupada) await new Promise(ok => setTimeout(ok, 100));
      tk = fichaDe(r.idToken, uid, +r.expiresIn); const d = await banco("DELETE"); if (!d.ok && d.n !== 404) throw { servico: d.erro };
      const f = await ficha("DELETE"); if (!f.ok && f.n !== 404 && f.n !== 403) throw { servico: f.erro }; /* 403: regras do banco anteriores à ficha */
      certo(await auth("delete", { idToken: r.idToken }));
      poe(`${K}-${uid}`, null); const antes = pega(SEM); fecha(antes); diz(antes ? "Conta e dados apagados." : "Conta e dados apagados da nuvem. Sua evolução continua só neste navegador.");
    } finally { parada = false; }
  }

  /* ---------- Tela ---------- */
  const diz = m => { const e = $("ctM"); if (e) e.textContent = m; };
  const campo = (id, tipo, rot, auto, val = "") => `<label for="${id}">${rot}<input id="${id}" type="${tipo}" autocomplete="${auto}" required ${tipo === "email" ? 'autocapitalize="none" spellcheck="false"' : modo === "criar" ? 'minlength="6"' : ""} value="${esc(val)}"></label>`;
  const FRASE = { enviando: "Salvando na conta…", salvo: "Tudo salvo na conta.", rede: "Sem conexão. Está salvo neste navegador e sobe quando a internet voltar.", erro: "Não consegui salvar na conta agora. Está salvo neste navegador e vou tentar de novo." };
  function pinta() {
    const lk = $("linkConta"), dentro = N && !N.vencida, tela = !N ? modo : N.vencida ? "vencida" : modo === "apagar" ? "apagar" : modo === "nome" || N.nome === "" ? "nome" : "dentro", chave = tela + (N ? N.uid + N.nome + N.por + N.dono : cheio(ler()));
    $("notaCodigo").textContent = dentro ? "Você entrou na sua conta, então não precisa do código. Ele serve como cópia extra. Um código colado aqui é juntado ao progresso da conta." : "Sem conta, o progresso fica salvo só neste navegador. Copie o código aqui e cole no outro aparelho.";
    $("login").hidden = false; $("loginT").textContent = dentro ? N.nome?.split(" ")[0] || "Minha conta" : "Login"; $("login").title = dentro ? "Sua conta: " + N.email : "";
    /* no Dia a dia, só o que pede atenção */
    lk.hidden = !N || (dentro && est !== "rede" && est !== "erro"); lk.innerHTML = lk.hidden ? "" : dentro ? esc(FRASE[est]) : '<a class="bt" href="#conta">Entrar de novo para continuar salvando</a>';
    const av = $("aviso"), o = dentro && N.outro, meu = ler().s; av.hidden = !(o && meu);
    if (o && meu) { const d = s => `${esc(nomeSim(s))}, ${s.a.filter(a => a !== null).length} de ${s.ids.length} respondidas`, h = `<div class="aberta"><h2>Há um simulado aberto em cada aparelho</h2><p>Neste: ${d(meu)}.<br>No outro: ${d(o)}.</p><p style="font-weight:400">Escolha qual continuar. O outro será descartado.</p><div class="fila"><button data-fica>Continuar o deste</button><button data-troca>Continuar o do outro</button></div></div>`; if (av.innerHTML !== h) av.innerHTML = h; }
    if (chave !== feito) {
      feito = chave; const form = (corpo, bt) => `<form>${corpo}<button class="cheio" type="submit">${bt}</button></form>`, esq = '<button type="button" data-ct="senha">Esqueci a senha</button>', msg = '<p class="msg" id="ctM" role="status"></p>';
      const gg = t => /^http/.test(location.protocol) ? `<button type="button" class="gg" data-ct="google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>${t}</button>` : "";
      const priv = '<p class="nota">Guardamos só o seu nome, o seu e-mail e a sua evolução, no Firebase, que é do Google. Ao entrar com o Google, recebemos dele seu nome, e-mail e foto do perfil, e não a sua senha. O site não usa a foto. O responsável pelo site pode ver seu nome, e-mail, evolução e resultados. Você pode apagar a conta e os dados quando quiser. Sem conta, o site funciona igual e salva só neste navegador.</p>';
      $("conta").innerHTML = "<h1>Sua conta</h1>" + (tela === "dentro" || tela === "nome" ? `${N.nome ? `<p class="quem">${esc(N.nome)}</p>` : ""}<p style="overflow-wrap:anywhere">${esc(N.email)}</p>${N.dono ? '<a class="painel" href="painel.html"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 28h10v18H2zM19 16h10v30H19zM36 2h10v44H36z"/></svg>Painel de acessos</a>' : ""}${tela === "nome" ? form(`<label for="ctN">Como quer ser chamado?<input id="ctN" type="text" autocomplete="name" maxlength="40" required value="${esc(N.nome || "")}"></label>`, "Salvar nome") : ""}<p id="ctS" role="status"></p><p>Entre com este e-mail em outro navegador e continue de onde parou.</p><p class="nota">O responsável pelo site pode ver seu nome, e-mail, último acesso, evolução e resultados. Ao apagar a conta, tudo isso é apagado.</p>${msg}<div class="fila">${tela === "dentro" ? '<button data-ct="nome">Mudar nome</button>' : N.nome ? '<button data-ct="dentro">Cancelar</button>' : ""}<button data-ct="sair">Sair</button><button data-ct="apagar">Apagar conta</button></div>`
        : tela === "apagar" ? `<p>Isso apaga sua conta e a evolução guardada nela. Não dá para desfazer. ${N.por && !N.por.includes("password") ? "Confirme com o Google." : "Digite sua senha para confirmar."}</p>${N.por?.includes("google.com") ? gg("Confirmar com Google e apagar") : ""}${N.por && !N.por.includes("password") ? "" : form(`<input type="email" autocomplete="username" value="${esc(N.email)}" hidden>` + campo("ctP", "password", "Senha", "current-password"), "Apagar conta e dados")}${msg}<p></p><button data-ct="dentro">Cancelar</button>`
        : tela === "vencida" ? `<p>Seu acesso expirou, o que acontece depois de trocar a senha ou apagar a conta em outro aparelho. Entre de novo para continuar salvando. Nada se perdeu neste navegador.</p>${gg("Entrar com Google")}${form(campo("ctE", "email", "E-mail", "username", N.email) + campo("ctP", "password", "Senha", "current-password"), "Entrar")}${msg}<div class="fila">${esq}<button data-ct="sair">Sair desta conta</button></div>`
        : `<p>Com uma conta, sua evolução fica guardada e você continua de qualquer navegador.</p>${cheio(ler()) ? '<label class="junta"><input type="checkbox" id="ctJ" checked><span>Levar para a conta o progresso que já está neste navegador. Desmarque se ele for de outra pessoa.</span></label>' : ""}${gg("Entrar com Google")}<p class="ou">ou com e-mail e senha</p><div class="fila modo"><button data-ct="entrar" aria-pressed="${modo === "entrar"}">Já tenho conta</button><button data-ct="criar" aria-pressed="${modo === "criar"}">Criar conta</button></div>${form((modo === "criar" ? '<label for="ctN">Como quer ser chamado?<input id="ctN" type="text" autocomplete="name" maxlength="40" required></label>' : "") + campo("ctE", "email", "E-mail", "username") + campo("ctP", "password", modo === "criar" ? "Crie uma senha (6 caracteres ou mais)" : "Senha", modo === "criar" ? "new-password" : "current-password"), modo === "criar" ? "Criar conta" : "Entrar")}${msg}${modo === "criar" ? '<p class="nota">Confira o e-mail: é por ele que você troca a senha se esquecer.</p>' : `<p>${esq}</p>`}${priv}`);
    }
    if ($("ctS")) $("ctS").textContent = FRASE[est] || "";
  }
  $("conta").onsubmit = async ev => {
    ev.preventDefault(); const b = ev.target.querySelector("[type=submit]"), senha = $("ctP")?.value, nome = limpa($("ctN")?.value || ""), email = $("ctE")?.value.trim(), juntar = $("ctJ")?.checked ?? true; b.disabled = true; diz("Um momento…");
    try { if ($("ctN") && !nome) throw { nome: true }; if (N && modo === "apagar") await apaga(certo(await auth("signInWithPassword", { email: N.email, password: senha, returnSecureToken: true }))); else if (N && $("ctN")) { await mudaNome(nome); modo = "dentro"; pinta(); diz("Nome salvo."); } else { const novo = !N && modo === "criar"; const r = certo(await auth(novo ? "signUp" : "signInWithPassword", { email, password: senha, returnSecureToken: true })); if (novo) try { certo(await auth("update", { idToken: r.idToken, displayName: nome })); r.displayName = nome; } catch (x) {} /* sem o nome a conta vale: a página pede de novo */
      modo = "entrar"; await abre({ email, ...r }, juntar); scrollTo(0, 0); } } catch (x) { diz(falha(x)); }
    b.disabled = false;
  };
  $("conta").onclick = async ev => {
    const a = ev.target.closest("[data-ct]")?.dataset.ct; if (!a) return;
    if (a === "sair") { ev.target.disabled = true; diz("Um momento…"); return sai(); }
    if (a === "google") { const b = ev.target.closest("button"); b.disabled = true; diz("Abrindo o Google…"); try { await google(modo, $("ctJ")?.checked ?? true); } catch (x) { diz(falha(x)); } b.disabled = false; return; }
    if (a === "senha") {
      const email = $("ctE").value.trim(); if (!email) { diz("Escreva seu e-mail acima e toque de novo."); return $("ctE").focus(); }
      try { const r = await auth("sendOobCode", { requestType: "PASSWORD_RESET", email }); if (!r.ok && !/EMAIL_NOT_FOUND/.test(r.erro)) throw { servico: r.erro }; diz("Se houver conta com este e-mail, o link para trocar a senha chega em alguns minutos. Olhe também o spam."); } catch (x) { diz(falha(x)); } return;
    }
    const email = $("ctE")?.value; modo = a; pinta(); if (email && $("ctE")) $("ctE").value = email;
  };
  $("aviso").onclick = ev => { const d = ev.target.dataset; if (!("fica" in d || "troca" in d) || !N?.outro) return; const o = N.outro; N.outro = null; guardaN(); if ("troca" in d) { trocar({ ...ler(), s: o }); repinta(); } pinta(); sincroniza(); };

  /* voltou do Google pelo botão Voltar: libera o botão */
  addEventListener("pageshow", e => { if (e.persisted) { feito = ""; pinta(); } });
  /* outra aba gravou, a página voltou a aparecer ou a internet voltou */
  const outraAba = () => { const n = pega(K); if ((n?.uid !== N?.uid) || n?.vencida !== N?.vencida || n?.nome !== N?.nome) feito = ""; N = n; if (reler()) repinta(); pinta(); };
  addEventListener("storage", e => { if (e.key !== K && e.key !== "ufpe2027") return; if (ocupada) aba = true; else outraAba(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (N && !N.vencida && falta()) sincroniza(); } else { if (!ocupada) outraAba(); sincroniza(true); } });
  addEventListener("online", () => sincroniza(true));
  return { mudou, pinta, entrou: () => !!N, nome: () => N && !N.vencida ? N.nome : "", espera: () => puxando, inicia: () => { const v = voltaDoGoogle(); pinta(); const s = sincroniza(true).then(buscaNome); if (v) s.then(v); } };
};
