/* Junta o progresso de dois aparelhos sem perder nada. `a` é o deste aparelho, `b` é o da conta e `base` é a última
   versão que os dois tinham em comum (null se nunca se encontraram). Com a base dá para saber quem mudou o quê:
   só um mudou, vale a mudança; os dois mudaram, as respostas somam. Sem base, fica o maior número, para que juntar
   duas vezes a mesma cópia não dobre a conta.
   Devolve { e, outro }: `outro` é o simulado aberto da conta quando há um diferente em cada aparelho. */
const JUNTA = (() => {
  const txt = x => JSON.stringify(x ?? null), igual = (x, y) => txt(x) === txt(y);
  const mesma = (x, y) => !!x && !!y && x.t === y.t && x.fim === y.fim && igual(x.ids, y.ids) && igual(x.p, y.p);
  /* valor simples: quem mudou em relação à base vence; se os dois mudaram, decide `ambos` */
  const tres = (x, y, z, ambos) => igual(x, y) || igual(y, z) ? x : igual(x, z) ? y : ambos(x, y);
  /* `soma`: mudança igual nos dois lados ainda conta duas vezes, porque foram duas respostas */
  const mapa = (x = {}, y = {}, z = {}, ambos, soma) => { const r = {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const v = soma && x[k] && igual(x[k], y[k]) && !igual(x[k], z[k]) ? ambos(x[k], y[k], z[k], k) : tres(x[k], y[k], z[k], (p, q) => p === undefined ? q : q === undefined ? p : ambos(p, q, z[k], k)); if (v !== undefined) r[k] = v; } return r; };

  /* r: [acertos, erros, última certa?]. `teto` marca questões entregues nos dois aparelhos: contam uma vez só */
  const resposta = (teto, tem) => (x, y, z, id) => {
    if (tem) z = z || [0, 0, 0];
    const n = i => z && !teto.has(id) ? Math.max(0, x[i] + y[i] - z[i]) : Math.max(x[i], y[i]), tot = v => v[0] + v[1];
    return [n(0), n(1), x[2] === y[2] ? x[2] : z || tot(x) === tot(y) ? 0 : tot(x) > tot(y) ? x[2] : y[2]];
  };
  const tarefas = (x, y, z) => Array.from({ length: Math.max(x.length, y.length) }, (_, i) => tres(x[i] || 0, y[i] || 0, z?.[i] || 0, () => 1));
  /* cartão: vale a revisão que vence mais tarde */
  const cartao = (x, y) => x[1] === y[1] ? (x[0] < y[0] ? x : y) : x[1] > y[1] ? x : y;

  /* `k`, o cronômetro: vale o do aparelho que mexeu nele; se os dois mexeram, o que contou mais */
  function simulado(x, y, z) {
    if (igual(x, y) || igual(y, z)) return [x, null];
    if (igual(x, z)) return [y, null];
    if (mesma(x, y)) { const b = mesma(x, z) ? z.a : []; return [{ ...x, a: x.a.map((v, i) => v === (b[i] ?? null) ? y.a[i] : v), ...(x.k || y.k ? { k: tres(x.k, y.k, mesma(x, z) ? z.k : undefined, (p, q) => (q?.g || 0) > (p?.g || 0) ? q : p) } : {}) }, null]; }
    if (!x || !y) return [mesma(x || y, z) ? null : x || y, null]; /* encerrado em um aparelho está encerrado nos dois */
    if (mesma(x, z)) return [y, null];
    if (mesma(y, z)) return [x, null];
    return [x, y];
  }

  /* h: item novo de qualquer lado entra. Se os dois entregaram o mesmo simulado, fica um só, o menos em branco */
  const chave = h => h.d + h.t;
  function historico(a, b, base) {
    const x = a.h || [], y = b.h || [], z = new Set((base?.h || []).map(chave)), kx = new Set(x.map(chave)), ky = new Set(y.map(chave)), s = base?.s;
    let l = [...x.filter(h => ky.has(chave(h)) || !z.has(chave(h))), ...y.filter(h => !kx.has(chave(h)) && !z.has(chave(h)))], teto = new Set;
    const novo = (de, fora, e) => s && !mesma(e.s, s) ? de.filter(h => h.t === s.t && !z.has(chave(h)) && !fora.has(chave(h))).pop() : null, nx = novo(x, ky, a), ny = novo(y, kx, b);
    if (nx && ny) { const sai = (nx.b || 0) < (ny.b || 0) ? ny : nx; l = l.filter(h => h !== sai); teto = new Set(s.ids); }
    return [l.sort((p, q) => q.d - p.d).slice(0, 100), teto];
  }

  return (a, b, base = null) => {
    if (igual(b, base) || igual(a, b)) return { e: a, outro: null };
    if (base && igual(a, base)) return { e: b, outro: null };
    const z = base || {}, [h, teto] = historico(a, b, base), [s, outro] = simulado(a.s || null, b.s || null, z.s || null);
    return { e: { ...b, ...a, l: mapa(a.l, b.l, z.l, x => x), d: mapa(a.d, b.d, z.d, tarefas), r: mapa(a.r, b.r, z.r, resposta(teto, !!base), !!base), c: mapa(a.c, b.c, z.c, cartao), s, h }, outro };
  };
})();
