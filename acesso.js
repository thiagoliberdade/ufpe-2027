/* Contagem de visitas para o painel de acessos (painel.html). Uma visita é um documento em `visitas`, sem nome, e-mail nem IP:
   v código aleatório deste navegador, i início, f último sinal, n 1ª visita?, g com conta?, o site de origem, l fuso horário,
   a aparelho, b navegador, e página de entrada, t segundos por página (a chave é a rota, sem o #).
   Só conta no endereço publicado. Não conta quem pede para não ser rastreado nem o navegador que já abriu o painel como dono. */
{
  const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, SEG = 5, PARADO = 3e5, NOVA = 18e5;
  const codigo = () => [...crypto.getRandomValues(new Uint8Array(20))].map(x => (x % 36).toString(36)).join("");
  const pode = location.hostname === "thiagoliberdade.github.io" && FIREBASE.chave && FIREBASE.projeto && !navigator.webdriver && !navigator.globalPrivacyControl && navigator.doNotTrack !== "1" && !ler("ufpe2027-dono");
  if (pode) {
    const MATS = ["especificos", "portugues", "legislacao", "logica"];
    const pagina = () => {
      const [b, s, z] = location.hash.slice(1).split("-");
      if (MATS.includes(b)) return s === "aula" && /^\w{1,8}$/.test(z) ? `${b}-aula-${z}` : ["visuais", "treinar", "cartoes", "dicas"].includes(s) ? `${b}-${s}` : b;
      return ["simulado", "desempenho", "conta"].includes(b) ? b : "dia";
    };
    const ua = navigator.userAgent, tablet = /iPad|Tablet/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Android/.test(ua) && !/Mobile/.test(ua));
    const origem = () => { const u = new URLSearchParams(location.search).get("utm_source"); if (u) return u.slice(0, 60); try { const h = new URL(document.referrer).hostname.replace(/^www\./, ""); return h === location.hostname || h === "accounts.google.com" ? "" : h.slice(0, 60); } catch (e) { return ""; } };
    const aparelho = tablet ? "tablet" : /Mobi|iPhone|Android/.test(ua) ? "celular" : "computador";
    const navegador = /Instagram/.test(ua) ? "Instagram" : /FBAN|FBAV/.test(ua) ? "Facebook" : /Edg/.test(ua) ? "Edge" : /OPR|OPT\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Outro";
    let quem = ler("ufpe2027-visita"), nova = !quem, id, V, mexeu = Date.now(), saiu = 0, enviado = 0, recusado = false;
    if (nova) { quem = codigo(); try { localStorage.setItem("ufpe2027-visita", quem); } catch (e) {} }
    const abre = o => { id = codigo(); V = { v: quem, i: Date.now(), f: Date.now(), n: nova, g: false, o, l: (Intl.DateTimeFormat().resolvedOptions().timeZone || "").slice(0, 60), a: aparelho, b: navegador, e: pagina(), t: {} }; nova = false; };
    const valor = x => typeof x === "string" ? { stringValue: x } : typeof x === "boolean" ? { booleanValue: x } : typeof x === "number" ? { integerValue: String(x) } : { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, v]) => [k, valor(v)])) } };
    const envia = () => {
      if (recusado) return; enviado = Date.now(); V.f = enviado; const c = ler("ufpe2027-conta"); V.g = !!c && !/"vencida":1/.test(c);
      fetch(`https://firestore.googleapis.com/v1/projects/${FIREBASE.projeto}/databases/(default)/documents/visitas/${id}?key=${FIREBASE.chave}`, { method: "PATCH", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(valor(V).mapValue) }).then(r => { if (r.status === 403) recusado = true; }).catch(() => {});
    };
    for (const e of ["pointerdown", "keydown", "scroll", "touchstart"]) addEventListener(e, () => { mexeu = Date.now(); }, { passive: true, capture: true });
    addEventListener("hashchange", () => { mexeu = Date.now(); });
    /* tempo só corre com a página à vista e alguém mexendo nela nos últimos 5 minutos */
    setInterval(() => {
      if (document.hidden || Date.now() - mexeu > PARADO) return;
      const p = pagina(); if (p in V.t || Object.keys(V.t).length < 60) V.t[p] = (V.t[p] || 0) + SEG;
      if (Date.now() - enviado > 12e4) envia();
    }, SEG * 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { saiu = Date.now(); envia(); }
      else { mexeu = Date.now(); if (saiu && Date.now() - saiu > NOVA) { abre(""); envia(); } }
    });
    abre(origem()); envia();
  }
}
